// Books' Castle · bóveda cifrada / encrypted vault
//
// Todo lo que va en Escritos (escritos, personajes, plantillas, notas, versiones, metas)
// y los libros importados se guardan cifrados en el disco.
// Everything in Writings and the imported books is stored encrypted on disk.
//
// Diseño / Design
// - Clave maestra al azar de 32 bytes (MK). Nunca se escribe sin cifrar.
//   Random 32-byte master key (MK). Never written in the clear.
// - La MK se guarda envuelta dos veces con AES-256-GCM:
//     1) con una clave derivada de la contraseña (scrypt, N=2^17, r=8, p=1, sal al azar)
//     2) con una clave derivada del código de recuperación (mismo scrypt, otra sal)
//   The MK is stored wrapped twice with AES-256-GCM, under a key derived with scrypt
//   from the password, and under a key derived from the recovery code.
// - De la MK salen, con HKDF-SHA256, una clave para cifrar y otra para los nombres de archivo.
//   HKDF-SHA256 derives an encryption key and a file-name key from the MK.
// - Cada dato va en su propio archivo AES-256-GCM con IV de 12 bytes al azar. El nombre del
//   archivo es un HMAC del nombre del dato, así que ni los títulos ni las claves quedan a la vista.
//   Each item is its own AES-256-GCM file with a random 12-byte IV; file names are HMACs.
// - Solo se usa el módulo crypto de Node (OpenSSL/BoringSSL). No hay cifrado hecho a mano.
//   Only Node's crypto module is used. No hand-rolled cryptography.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const FORMAT = 'bookscastle-vault';
const SCRYPT = { N: 1 << 17, r: 8, p: 1, keyLen: 32 };
const MAXMEM = 512 * 1024 * 1024;
const MAGIC = Buffer.from('BCV1');
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function scrypt(secret, salt, params) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(Buffer.from(secret, 'utf8'), salt, params.keyLen, { N: params.N, r: params.r, p: params.p, maxmem: MAXMEM },
      (err, key) => (err ? reject(err) : resolve(key)));
  });
}

function gcmEncrypt(key, plain, aad) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(aad, 'utf8'));
  const ct = Buffer.concat([c.update(plain), c.final()]);
  return { iv, ct, tag: c.getAuthTag() };
}

function gcmDecrypt(key, iv, ct, tag, aad) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAAD(Buffer.from(aad, 'utf8'));
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]);
}

function hkdf(mk, info) {
  return Buffer.from(crypto.hkdfSync('sha256', mk, Buffer.alloc(0), Buffer.from(info, 'utf8'), 32));
}

/** Código de recuperación: 16 caracteres (80 bits) en cuatro grupos. Recovery code: 16 chars, 80 bits. */
function newRecoveryCode() {
  const b = crypto.randomBytes(16);
  let s = '';
  for (let i = 0; i < 16; i++) {
    s += CODE_ALPHABET[b[i] % 32]; // 256 es múltiplo de 32: sin sesgo / no bias
    if (i % 4 === 3 && i < 15) s += '-';
  }
  return s;
}
const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function writeAtomic(file, data) {
  const tmp = file + '.' + crypto.randomBytes(4).toString('hex') + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, data);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  // En Windows un antivirus puede tener el archivo abierto un momento: se reintenta.
  // On Windows an antivirus may hold the file briefly: retry.
  for (let i = 0; ; i++) {
    try {
      fs.renameSync(tmp, file);
      return;
    } catch (e) {
      if (i >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) {
        fs.rmSync(tmp, { force: true });
        throw e;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * (i + 1));
    }
  }
}

const b64 = b => Buffer.from(b).toString('base64');
const unb64 = s => Buffer.from(String(s), 'base64');

class Vault {
  constructor(dir) {
    this.dir = dir;
    this.metaFile = path.join(dir, 'vault.json');
    this.itemsDir = path.join(dir, 'items');
    this.booksDir = path.join(dir, 'books');
    this.encKey = null;
    this.nameKey = null;
    this.items = new Map(); // nombre → texto / name → string
    this.pending = new Map(); // nombre → temporizador / name → timer
    this.failures = 0;
    this.nextTry = 0;
  }

  exists() {
    return fs.existsSync(this.metaFile);
  }

  get unlocked() {
    return !!this.encKey;
  }

  _readMeta() {
    const m = JSON.parse(fs.readFileSync(this.metaFile, 'utf8'));
    if (!m || m.format !== FORMAT || m.v !== 1) throw new Error('format');
    return m;
  }

  async _wrap(mk, secret, label, params) {
    const salt = crypto.randomBytes(16);
    const kek = await scrypt(secret, salt, params);
    const w = gcmEncrypt(kek, mk, 'bcastle-wrap-' + label + '-v1');
    kek.fill(0);
    return { salt: b64(salt), iv: b64(w.iv), ct: b64(w.ct), tag: b64(w.tag) };
  }

  async _unwrap(w, secret, label, params) {
    const kek = await scrypt(secret, unb64(w.salt), params);
    try {
      return gcmDecrypt(kek, unb64(w.iv), unb64(w.ct), unb64(w.tag), 'bcastle-wrap-' + label + '-v1');
    } catch (e) {
      return null;
    } finally {
      kek.fill(0);
    }
  }

  _useKey(mk) {
    this.encKey = hkdf(mk, 'bcastle-data-v1');
    this.nameKey = hkdf(mk, 'bcastle-names-v1');
    mk.fill(0);
  }

  _fileName(kind, name) {
    return crypto.createHmac('sha256', this.nameKey).update(kind + '\u0000' + name).digest('hex').slice(0, 40) + '.bin';
  }

  _seal(kind, fname, plain) {
    const w = gcmEncrypt(this.encKey, plain, kind + ':' + fname);
    return Buffer.concat([MAGIC, w.iv, w.tag, w.ct]);
  }

  _open(kind, fname, buf) {
    if (buf.length < 32 || !buf.subarray(0, 4).equals(MAGIC)) throw new Error('format');
    return gcmDecrypt(this.encKey, buf.subarray(4, 16), buf.subarray(32), buf.subarray(16, 32), kind + ':' + fname);
  }

  _throttle() {
    const now = Date.now();
    if (now < this.nextTry) return Math.ceil((this.nextTry - now) / 1000);
    return 0;
  }

  _failed() {
    this.failures++;
    if (this.failures >= 5) this.nextTry = Date.now() + Math.min(60, 5 * (this.failures - 4)) * 1000;
  }

  /** Primera vez: crea la bóveda. First run: creates the vault. Returns the recovery code. */
  async create(password) {
    if (this.exists()) throw new Error('exists');
    if (typeof password !== 'string' || password.length < 6) throw new Error('short');
    fs.mkdirSync(this.itemsDir, { recursive: true });
    fs.mkdirSync(this.booksDir, { recursive: true });
    const mk = crypto.randomBytes(32);
    const code = newRecoveryCode();
    const meta = {
      format: FORMAT,
      v: 1,
      kdf: { alg: 'scrypt', ...SCRYPT },
      cipher: 'aes-256-gcm',
      pw: await this._wrap(mk, password, 'pw', SCRYPT),
      rc: await this._wrap(mk, normCode(code), 'rc', SCRYPT),
      created: new Date().toISOString(),
    };
    writeAtomic(this.metaFile, JSON.stringify(meta, null, 1));
    this._useKey(mk);
    this.items = new Map();
    return code;
  }

  /** Abre la bóveda con la contraseña. Opens the vault. */
  async unlock(password) {
    const wait = this._throttle();
    if (wait) return { ok: false, wait };
    const meta = this._readMeta();
    const mk = await this._unwrap(meta.pw, String(password || ''), 'pw', meta.kdf);
    if (!mk) {
      this._failed();
      return { ok: false, wait: this._throttle() };
    }
    this.failures = 0;
    this._useKey(mk);
    this._loadItems();
    return { ok: true };
  }

  /** Cambia la contraseña con el código de recuperación y entrega un código nuevo. */
  async recover(code, newPassword) {
    const wait = this._throttle();
    if (wait) return { ok: false, wait };
    if (typeof newPassword !== 'string' || newPassword.length < 6) throw new Error('short');
    const meta = this._readMeta();
    const mk = await this._unwrap(meta.rc, normCode(code), 'rc', meta.kdf);
    if (!mk) {
      this._failed();
      return { ok: false, wait: this._throttle() };
    }
    this.failures = 0;
    const newCode = newRecoveryCode();
    const next = {
      ...meta,
      kdf: { alg: 'scrypt', ...SCRYPT },
      pw: await this._wrap(mk, newPassword, 'pw', SCRYPT),
      rc: await this._wrap(mk, normCode(newCode), 'rc', SCRYPT),
      changed: new Date().toISOString(),
    };
    mk.fill(0);
    writeAtomic(this.metaFile, JSON.stringify(next, null, 1));
    return { ok: true, code: newCode };
  }

  /** Cambia la contraseña desde adentro con la actual. El código de recuperación sigue igual.
   *  Changes the password from inside with the current one. The recovery code stays the same. */
  async changePassword(oldPassword, newPassword) {
    if (!this.unlocked) return { ok: false };
    const wait = this._throttle();
    if (wait) return { ok: false, wait };
    if (typeof newPassword !== 'string' || newPassword.length < 6) throw new Error('short');
    const meta = this._readMeta();
    const mk = await this._unwrap(meta.pw, String(oldPassword || ''), 'pw', meta.kdf);
    if (!mk) {
      this._failed();
      return { ok: false, wait: this._throttle() };
    }
    this.failures = 0;
    const next = { ...meta, pw: await this._wrap(mk, newPassword, 'pw', meta.kdf), changed: new Date().toISOString() };
    mk.fill(0);
    writeAtomic(this.metaFile, JSON.stringify(next, null, 1));
    return { ok: true };
  }

  _loadItems() {
    this.items = new Map();
    fs.mkdirSync(this.itemsDir, { recursive: true });
    fs.mkdirSync(this.booksDir, { recursive: true });
    for (const f of fs.readdirSync(this.itemsDir)) {
      if (!f.endsWith('.bin')) continue;
      try {
        const o = JSON.parse(this._open('item', f, fs.readFileSync(path.join(this.itemsDir, f))).toString('utf8'));
        if (o && typeof o.k === 'string' && typeof o.v === 'string' && this._fileName('item', o.k) === f) this.items.set(o.k, o.v);
      } catch (e) {
        // Un archivo dañado o ajeno no detiene la apertura. A damaged file doesn't stop the vault.
      }
    }
  }

  snapshot() {
    if (!this.unlocked) return null;
    return Object.fromEntries(this.items);
  }

  set(name, value) {
    if (!this.unlocked) return false;
    name = String(name);
    this.items.set(name, String(value));
    this._schedule(name);
    return true;
  }

  remove(name) {
    if (!this.unlocked) return false;
    name = String(name);
    this.items.delete(name);
    this._schedule(name);
    return true;
  }

  _schedule(name) {
    clearTimeout(this.pending.get(name));
    this.pending.set(name, setTimeout(() => this._writeItem(name), 250));
  }

  _writeItem(name) {
    clearTimeout(this.pending.get(name));
    this.pending.delete(name);
    if (!this.unlocked) return;
    const f = this._fileName('item', name);
    const file = path.join(this.itemsDir, f);
    if (!this.items.has(name)) {
      fs.rmSync(file, { force: true });
      return;
    }
    const plain = Buffer.from(JSON.stringify({ k: name, v: this.items.get(name) }), 'utf8');
    writeAtomic(file, this._seal('item', f, plain));
  }

  /** Escribe en disco todo lo pendiente. Writes everything pending to disk. */
  flush() {
    for (const name of [...this.pending.keys()]) {
      try {
        this._writeItem(name);
      } catch (e) {
        console.error('flush', e);
      }
    }
  }

  bookPut(id, data, isText) {
    if (!this.unlocked) return false;
    const f = this._fileName('book', String(id));
    const body = isText ? Buffer.from(String(data), 'utf8') : Buffer.from(data);
    const plain = Buffer.concat([Buffer.from([isText ? 0 : 1]), body]);
    writeAtomic(path.join(this.booksDir, f), this._seal('book', f, plain));
    return true;
  }

  bookGet(id) {
    if (!this.unlocked) return null;
    const f = this._fileName('book', String(id));
    const file = path.join(this.booksDir, f);
    if (!fs.existsSync(file)) return null;
    const plain = this._open('book', f, fs.readFileSync(file));
    return plain[0] === 0 ? { text: plain.subarray(1).toString('utf8') } : { bytes: plain.subarray(1) };
  }

  bookDel(id) {
    if (!this.unlocked) return false;
    fs.rmSync(path.join(this.booksDir, this._fileName('book', String(id))), { force: true });
    return true;
  }

  /** Guarda lo pendiente y olvida las claves. Saves what's pending and forgets the keys. */
  lock() {
    this.flush();
    if (this.encKey) this.encKey.fill(0);
    if (this.nameKey) this.nameKey.fill(0);
    this.encKey = null;
    this.nameKey = null;
    this.items = new Map();
  }
}

module.exports = { Vault, newRecoveryCode, normCode, SCRYPT };
