// Pruebas de la bóveda / vault tests:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Vault, normCode } = require('../app/vault');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bcv-'));
const allFiles = d => fs.readdirSync(d, { recursive: true }).map(f => path.join(d, f)).filter(f => fs.statSync(f).isFile());

test('crear, guardar, cerrar y volver a abrir', async () => {
  const dir = tmp();
  const v = new Vault(dir);
  assert.equal(v.exists(), false);
  const code = await v.create('clave-secreta');
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  v.set('grimorio.v1.projects', JSON.stringify([{ title: 'Mi novela secreta', text: 'Había una vez un dragón' }]));
  await v.bookPut('b1', new Uint8Array([37, 80, 68, 70, 1, 2, 3]), false);
  await v.bookPut('b2', 'texto del libro', true);
  v.lock();
  assert.equal(v.unlocked, false);

  // Nada legible en el disco / nothing readable on disk
  for (const f of allFiles(dir)) {
    const s = fs.readFileSync(f).toString('latin1');
    for (const needle of ['secreta', 'dragón', 'drag', 'novela', 'projects', 'grimorio', 'texto del libro', 'clave']) assert.ok(!s.includes(needle), `${needle} visible en ${f}`);
  }

  const v2 = new Vault(dir);
  assert.equal((await v2.unlock('otra')).ok, false);
  assert.equal(v2.set('x', 'y'), false, 'no escribe cerrada');
  assert.equal((await v2.unlock('clave-secreta')).ok, true);
  assert.equal(JSON.parse(v2.snapshot()['grimorio.v1.projects'])[0].title, 'Mi novela secreta');
  assert.deepEqual([...v2.bookGet('b1').bytes], [37, 80, 68, 70, 1, 2, 3]);
  assert.equal(v2.bookGet('b2').text, 'texto del libro');
  v2.remove('grimorio.v1.projects');
  v2.bookDel('b2');
  v2.lock();
  const v3 = new Vault(dir);
  await v3.unlock('clave-secreta');
  assert.equal(v3.snapshot()['grimorio.v1.projects'], undefined);
  assert.equal(v3.bookGet('b2'), null);
});

test('con el código se cambia la contraseña, y el código viejo deja de servir', async () => {
  const dir = tmp();
  const v = new Vault(dir);
  const code = await v.create('primera1');
  v.set('k', 'valor');
  v.lock();
  assert.equal((await v.recover('AAAA-AAAA-AAAA-AAAA', 'nueva22')).ok, false);
  const r = await v.recover(code.toLowerCase().replace(/-/g, ' '), 'nueva22');
  assert.equal(r.ok, true);
  assert.notEqual(normCode(r.code), normCode(code));
  assert.equal((await v.unlock('primera1')).ok, false);
  assert.equal((await new Vault(dir).recover(code, 'otra333')).ok, false, 'el código viejo ya no sirve');
  const v2 = new Vault(dir);
  assert.equal((await v2.unlock('nueva22')).ok, true);
  assert.equal(v2.snapshot().k, 'valor');
});

test('un archivo alterado no se acepta', async () => {
  const dir = tmp();
  const v = new Vault(dir);
  await v.create('clave123');
  v.set('a', 'uno');
  v.set('b', 'dos');
  v.lock();
  const items = fs.readdirSync(path.join(dir, 'items'));
  const f = path.join(dir, 'items', items[0]);
  const buf = fs.readFileSync(f);
  buf[buf.length - 1] ^= 1;
  fs.writeFileSync(f, buf);
  const v2 = new Vault(dir);
  assert.equal((await v2.unlock('clave123')).ok, true);
  assert.equal(Object.keys(v2.snapshot()).length, 1);
});

test('muchos intentos fallidos hacen esperar', async () => {
  const v = new Vault(tmp());
  await v.create('correcta');
  v.lock();
  let r;
  for (let i = 0; i < 5; i++) r = await v.unlock('mala' + i);
  assert.ok(r.wait > 0);
  assert.equal((await v.unlock('correcta')).ok, false, 'espera aunque la contraseña sea buena');
});

test('cambiar la contraseña desde adentro: pide la actual y el código de recuperación sigue sirviendo', async () => {
  const dir = tmp();
  const v = new Vault(dir);
  const code = await v.create('vieja11');
  v.set('k', 'valor');
  assert.equal((await v.changePassword('equivocada', 'nueva22')).ok, false, 'sin la actual no cambia');
  await assert.rejects(() => v.changePassword('vieja11', 'abc'), /short/);
  assert.equal((await v.changePassword('vieja11', 'nueva22')).ok, true);
  v.lock();
  assert.equal((await v.changePassword('nueva22', 'otra333')).ok, false, 'cerrada no cambia');
  const v2 = new Vault(dir);
  assert.equal((await v2.unlock('vieja11')).ok, false, 'la vieja ya no abre');
  assert.equal((await v2.unlock('nueva22')).ok, true);
  assert.equal(v2.snapshot().k, 'valor');
  v2.lock();
  const v3 = new Vault(dir);
  const r = await v3.recover(code, 'otra333');
  assert.equal(r.ok, true, 'el código de recuperación sigue sirviendo');
  const v4 = new Vault(dir);
  assert.equal((await v4.unlock('otra333')).ok, true);
  assert.equal(v4.snapshot().k, 'valor');
});
