// Books' Castle · proceso principal / main process
// Sin internet: todo se sirve desde la app y cualquier pedido a la red se cancela.
// Offline: everything is served from inside the app and every network request is cancelled.
'use strict';
const { app, BrowserWindow, protocol, session, ipcMain, dialog, shell, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const { Vault } = require('./vault');

const SCHEME = 'bcastle';
const ROOT = path.join(__dirname, 'renderer');
const ICONS = path.join(__dirname, 'icons');
const ICON_FILES = { castle: 'castillo', book: 'libro', candle: 'vela', moon: 'luna', orb: 'bola-de-cristal', sealed: 'grimorio-sellado' };
const DEV = !app.isPackaged && process.env.BC_DEV === '1';

// Nada de red, ni siquiera en segundo plano. No network, not even in the background.
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('no-pings');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const APP_ID = 'com.jesusfazza.bookscastle';
app.setAppUserModelId(APP_ID);

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

if (process.env.BC_DATA) app.setPath('userData', path.resolve(process.env.BC_DATA));
if (!app.requestSingleInstanceLock()) app.quit();

const vault = new Vault(path.join(app.getPath('userData'), 'vault'));
const prefsFile = () => path.join(app.getPath('userData'), 'prefs.json');
let win = null;

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-src 'none'",
].join('; ');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
};

function serve(request) {
  const u = new URL(request.url);
  if (u.host !== 'app') return new Response('', { status: 404 });
  let rel = decodeURIComponent(u.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return new Response('', { status: 404 });
  return new Response(fs.readFileSync(file), {
    headers: { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff' },
  });
}

function readPrefs() {
  try {
    const o = JSON.parse(fs.readFileSync(prefsFile(), 'utf8'));
    return o && typeof o === 'object' ? o : {};
  } catch (e) {
    return {};
  }
}
function writePrefs(o) {
  fs.mkdirSync(path.dirname(prefsFile()), { recursive: true });
  const tmp = prefsFile() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(o));
  fs.renameSync(tmp, prefsFile());
}

function iconPath(key) {
  return path.join(ICONS, (ICON_FILES[key] || 'castillo') + (process.platform === 'win32' ? '.ico' : '-256.png'));
}

// Windows no puede leer un ícono que está dentro de app.asar, así que el acceso directo usa la copia
// desempacada (asarUnpack en package.json). Windows can't read an icon inside app.asar, so the
// shortcut uses the unpacked copy.
function shellIconPath(key) {
  const p = iconPath(key);
  const real = p.replace(/app\.asar([\\/])/, 'app.asar.unpacked$1');
  return real !== p && fs.existsSync(real) ? real : process.execPath;
}

function ourShortcuts() {
  const dirs = [app.getPath('desktop')];
  if (process.env.PUBLIC) dirs.push(path.join(process.env.PUBLIC, 'Desktop'));
  if (process.env.APPDATA) dirs.push(path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs'));
  const exe = path.resolve(process.execPath).toLowerCase();
  const out = [];
  for (const lnk of dirs.flatMap(d => ["Books' Castle.lnk", 'Books Castle.lnk'].map(n => path.join(d, n)))) {
    try {
      if (!fs.existsSync(lnk)) continue;
      const t = shell.readShortcutLink(lnk);
      // Solo los accesos que abren esta misma app. Only shortcuts that open this very app.
      if (t && t.target && path.resolve(t.target).toLowerCase() === exe) out.push(lnk);
    } catch (e) {}
  }
  return out;
}

function applyIcon(key) {
  if (win && !win.isDestroyed()) win.setIcon(iconPath(key));
  // También cambia el ícono de los accesos directos de la app. Also updates the app's shortcuts.
  if (process.platform !== 'win32' || !app.isPackaged) return;
  const icon = shellIconPath(key);
  for (const lnk of ourShortcuts()) {
    try {
      shell.writeShortcutLink(lnk, 'update', {
        target: process.execPath,
        cwd: path.dirname(process.execPath),
        icon,
        iconIndex: 0,
        appUserModelId: APP_ID,
      });
    } catch (e) {}
  }
}

function senderOk(e) {
  return win && e.sender === win.webContents && String(e.senderFrame && e.senderFrame.url).startsWith(SCHEME + '://app/');
}
function handle(ch, fn) {
  ipcMain.handle(ch, async (e, ...a) => {
    if (!senderOk(e)) throw new Error('denied');
    return fn(...a);
  });
}
function on(ch, fn) {
  ipcMain.on(ch, (e, ...a) => {
    if (!senderOk(e)) {
      e.returnValue = null;
      return;
    }
    try {
      e.returnValue = fn(...a);
    } catch (err) {
      console.error(ch, err);
      e.returnValue = null;
    }
  });
}

// ---- puente con la ventana / bridge with the window ----
on('bc:snapshot', () => ({ exists: vault.exists(), unlocked: vault.unlocked, prefs: readPrefs(), items: vault.snapshot() || {} }));
on('bc:prefs-set', (k, v) => {
  const p = readPrefs();
  if (v === null) delete p[k];
  else p[k] = String(v);
  writePrefs(p);
  return true;
});
on('bc:set', (k, v) => vault.set(k, v));
on('bc:remove', k => vault.remove(k));
on('bc:flush', () => {
  vault.flush();
  return true;
});
on('bc:lock', () => {
  vault.lock();
  return true;
});
handle('bc:create', async pw => {
  try {
    return { ok: true, code: await vault.create(pw) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
handle('bc:unlock', async pw => {
  const r = await vault.unlock(pw);
  return r.ok ? { ok: true, items: vault.snapshot() } : r;
});
handle('bc:recover', async (code, pw) => {
  try {
    return await vault.recover(code, pw);
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
handle('bc:book-put', (id, data, isText) => vault.bookPut(id, data, isText));
handle('bc:book-get', id => vault.bookGet(id));
handle('bc:book-del', id => vault.bookDel(id));
handle('bc:icon', key => {
  applyIcon(String(key));
  return true;
});
handle('bc:change-pw', async (oldPw, newPw) => {
  if (typeof newPw !== 'string' || newPw.length < 6) return { ok: false, short: true };
  return vault.changePassword(String(oldPw), newPw);
});
handle('bc:save-file', async (filename, bytes) => {
  const safe = String(filename || 'books-castle').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').slice(0, 120) || 'books-castle';
  const ext = path.extname(safe).slice(1);
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), safe),
    filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : [],
  });
  if (r.canceled || !r.filePath) return { ok: false, declined: true };
  fs.writeFileSync(r.filePath, Buffer.from(bytes));
  return { ok: true, path: r.filePath };
});

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#07060a',
    title: "Books' Castle",
    icon: iconPath(readPrefsIcon()),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      devTools: DEV,
      navigateOnDragDrop: false,
      safeDialogs: true,
    },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(SCHEME + '://app/')) e.preventDefault();
  });
  win.webContents.on('will-attach-webview', e => e.preventDefault());
  // Menú del clic derecho para cortar, copiar y pegar. Right-click menu to cut, copy and paste.
  win.webContents.on('context-menu', (_e, p) => {
    if (!p.isEditable && !p.selectionText) return;
    let en = false;
    try {
      en = JSON.parse(readPrefs()['grimorio.v1.prefs'] || '{}').lang === 'en';
    } catch (e) {}
    const f = p.editFlags || {};
    const items = p.isEditable
      ? [
          { label: en ? 'Undo' : 'Deshacer', role: 'undo', enabled: !!f.canUndo },
          { label: en ? 'Redo' : 'Rehacer', role: 'redo', enabled: !!f.canRedo },
          { type: 'separator' },
          { label: en ? 'Cut' : 'Cortar', role: 'cut', enabled: !!f.canCut },
          { label: en ? 'Copy' : 'Copiar', role: 'copy', enabled: !!f.canCopy },
          { label: en ? 'Paste' : 'Pegar', role: 'paste', enabled: !!f.canPaste },
          { type: 'separator' },
          { label: en ? 'Select all' : 'Seleccionar todo', role: 'selectAll' },
        ]
      : [{ label: en ? 'Copy' : 'Copiar', role: 'copy' }];
    Menu.buildFromTemplate(items).popup({ window: win });
  });

  win.webContents.on('before-input-event', (e, input) => {
    // Sin recargar ni abrir herramientas de desarrollador por teclado. No reload/devtools shortcuts.
    const k = String(input.key).toLowerCase();
    if (!DEV && ((input.control && (k === 'r' || (input.shift && k === 'i'))) || k === 'f5' || k === 'f12')) e.preventDefault();
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.loadURL(SCHEME + '://app/index.html');
}

function readPrefsIcon() {
  try {
    return JSON.parse(readPrefs()['grimorio.v1.prefs'] || '{}').icon || 'castle';
  } catch (e) {
    return 'castle';
  }
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle(SCHEME, serve);
  const ses = session.defaultSession;
  ses.setSpellCheckerEnabled(false);
  try {
    ses.setSpellCheckerDictionaryDownloadURL(SCHEME + '://app/no-dictionaries/');
    ses.setSpellCheckerLanguages([]);
  } catch (e) {}
  ses.webRequest.onBeforeRequest((details, cb) => {
    const u = details.url;
    const ok = u.startsWith(SCHEME + '://') || u.startsWith('data:') || u.startsWith('blob:') || (DEV && u.startsWith('devtools://'));
    if (!ok) console.warn('bloqueado / blocked:', u.slice(0, 80));
    cb({ cancel: !ok });
  });
  const allowed = new Set(['clipboard-sanitized-write', 'fullscreen']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allowed.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => allowed.has(perm));
  ses.on('will-download', e => e.preventDefault());
  createWindow();
  applyIcon(readPrefsIcon());
});

app.on('before-quit', () => vault.lock());
app.on('window-all-closed', () => {
  vault.lock();
  app.quit();
});
