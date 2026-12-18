// Books' Castle · puente seguro entre la ventana y la bóveda.
// Safe bridge between the window and the vault. The page never gets Node or Electron.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const u8 = v => (v instanceof Uint8Array ? v : new Uint8Array(v));

contextBridge.exposeInMainWorld('bcNative', {
  snapshot: () => ipcRenderer.sendSync('bc:snapshot'),
  prefsSet: (k, v) => ipcRenderer.sendSync('bc:prefs-set', String(k), v == null ? null : String(v)),
  set: (k, v) => ipcRenderer.sendSync('bc:set', String(k), String(v)),
  remove: k => ipcRenderer.sendSync('bc:remove', String(k)),
  flush: () => ipcRenderer.sendSync('bc:flush'),
  lock: () => ipcRenderer.sendSync('bc:lock'),
  create: pw => ipcRenderer.invoke('bc:create', String(pw)),
  unlock: pw => ipcRenderer.invoke('bc:unlock', String(pw)),
  recover: (code, pw) => ipcRenderer.invoke('bc:recover', String(code), String(pw)),
  changePw: (oldPw, newPw) => ipcRenderer.invoke('bc:change-pw', String(oldPw), String(newPw)),
  bookPut: (id, data, isText) => ipcRenderer.invoke('bc:book-put', String(id), isText ? String(data) : u8(data), !!isText),
  bookGet: id => ipcRenderer.invoke('bc:book-get', String(id)),
  bookDel: id => ipcRenderer.invoke('bc:book-del', String(id)),
  setIcon: k => ipcRenderer.invoke('bc:icon', String(k)),
  saveFile: (name, bytes) => ipcRenderer.invoke('bc:save-file', String(name), u8(bytes)),
});
