// Books' Castle · almacén de la ventana / window storage
// Reemplaza localStorage e IndexedDB del prototipo. Las preferencias (idioma, sonido, ícono,
// rendimiento, tiempo del candado) se guardan sin cifrar para poder mostrar las puertas en tu
// idioma. Todo lo demás vive cifrado en la bóveda y solo llega aquí cuando abres las puertas.
// Replaces the prototype's localStorage and IndexedDB. Preferences stay unencrypted so the
// gates show in your language; everything else lives encrypted in the vault.
(function () {
  'use strict';
  const N = window.bcNative;
  const PLAIN = new Set(['grimorio.v1.prefs']);
  const LOCKK = 'grimorio.v1.lock';
  const snap = N.snapshot() || { exists: false, unlocked: false, prefs: {}, items: {} };
  let exists = !!snap.exists;
  let unlocked = !!snap.unlocked;
  const plain = new Map(Object.entries(snap.prefs || {}));
  let sec = new Map(Object.entries(snap.items || {}));

  const keys = () => [...plain.keys(), ...sec.keys()];
  const bcLS = {
    getItem(k) {
      k = String(k);
      if (k === LOCKK) return exists ? '{"v":2,"vault":true}' : null;
      if (plain.has(k)) return plain.get(k);
      return sec.has(k) ? sec.get(k) : null;
    },
    setItem(k, v) {
      k = String(k);
      v = String(v);
      if (k === LOCKK) return; // el candado lo maneja la bóveda / the vault owns the lock
      if (PLAIN.has(k)) {
        plain.set(k, v);
        N.prefsSet(k, v);
        return;
      }
      // Con las puertas cerradas no se escribe nada: así nunca se pisa lo que está cifrado.
      // Nothing is written while locked, so encrypted data can never be overwritten.
      if (!unlocked) return;
      sec.set(k, v);
      N.set(k, v);
    },
    removeItem(k) {
      k = String(k);
      if (PLAIN.has(k)) {
        plain.delete(k);
        N.prefsSet(k, null);
        return;
      }
      if (!unlocked || !sec.has(k)) return;
      sec.delete(k);
      N.remove(k);
    },
    key(i) {
      const a = keys();
      return i >= 0 && i < a.length ? a[i] : null;
    },
    get length() {
      return plain.size + sec.size;
    },
    clear() {},
  };
  Object.defineProperty(window, 'bcLS', { value: bcLS });

  const toBuf = u => (u ? u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) : null);
  const bytesOf = async d => {
    if (d == null) return new Uint8Array(0);
    if (typeof d === 'string') return new TextEncoder().encode(d);
    if (d instanceof Blob) return new Uint8Array(await d.arrayBuffer());
    if (d instanceof ArrayBuffer) return new Uint8Array(d);
    if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    return new TextEncoder().encode(String(d));
  };

  const bcVault = {
    exists: () => exists,
    unlocked: () => unlocked,
    async create(pw) {
      const r = await N.create(pw);
      if (r && r.ok) {
        exists = true;
        unlocked = true;
        sec = new Map();
      }
      return r;
    },
    async unlock(pw) {
      const r = await N.unlock(pw);
      if (r && r.ok) {
        unlocked = true;
        sec = new Map(Object.entries(r.items || {}));
      }
      return r;
    },
    recover: (code, pw) => N.recover(code, pw),
    changePw: (oldPw, newPw) => (unlocked ? N.changePw(oldPw, newPw) : Promise.resolve({ ok: false })),
    flush: () => N.flush(),
    /** Guarda, cierra la bóveda y recarga la ventana para borrar todo de la memoria. */
    lockAndReload(msg) {
      try {
        N.flush();
      } catch (e) {}
      N.lock();
      unlocked = false;
      sec = new Map();
      try {
        if (msg) sessionStorage.setItem('bc.lockmsg', msg);
      } catch (e) {}
      location.reload();
    },
    async bookPut(id, data) {
      if (!unlocked) return false;
      const isText = typeof data === 'string';
      return N.bookPut(id, isText ? data : await bytesOf(data), isText);
    },
    async bookGet(id) {
      if (!unlocked) return null;
      const r = await N.bookGet(id);
      if (!r) return null;
      return 'text' in r ? r.text : toBuf(r.bytes);
    },
    bookDel: id => (unlocked ? N.bookDel(id) : false),
    setIcon: k => N.setIcon(k),
  };
  Object.defineProperty(window, 'bcVault', { value: bcVault });

  // Descargas: el prototipo pide claude.use('downloads'); aquí abre el diálogo de Guardar de Windows.
  // Downloads: the prototype asks for claude.use('downloads'); here it opens Windows' Save dialog.
  const downloads = {
    async save({ filename, data }) {
      const r = await N.saveFile(filename, await bytesOf(data));
      if (!r || !r.ok) {
        const e = new Error('declined');
        e.code = 'declined';
        throw e;
      }
      // Aviso para el recordatorio de copia. Signal for the backup reminder.
      if (/\.bcastle$/i.test(String(filename))) {
        try {
          window.dispatchEvent(new CustomEvent('bc-backup-saved'));
        } catch (e) {}
      }
      return r;
    },
  };
  Object.defineProperty(window, 'claude', {
    value: Object.freeze({ use: n => (n === 'downloads' ? Promise.resolve(downloads) : Promise.reject(new Error('unavailable'))) }),
  });
})();
