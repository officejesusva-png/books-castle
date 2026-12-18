// Arma la app de Windows y su instalador desde Linux o Windows, sin Wine.
// Builds the Windows app and its installer from Linux or Windows, without Wine.
//   npm run dist
// 1) electron-builder deja la app en dist/win-unpacked
// 2) resedit pone el ícono y los datos de versión en BooksCastle.exe
// 3) NSIS (makensis) arma dist/BooksCastle-Setup-<versión>.exe con build/installer.nsi
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const dist = path.join(root, 'dist');
const unpacked = path.join(dist, 'win-unpacked');
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', cwd: root, ...opts });

async function main() {
  fs.rmSync(dist, { recursive: true, force: true });
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  run(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['electron-builder', '--win', 'dir', '--x64'], { env });

  // Ícono y versión / icon and version info
  const ResEdit = await import('resedit');
  const PELibrary = await import('pe-library');
  const exePath = path.join(unpacked, 'BooksCastle.exe');
  const exe = PELibrary.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = PELibrary.NtExecutableResource.from(exe);
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(root, 'build', 'icon.ico')));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const gid = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, lang, ico.icons.map(i => i.data));
  const vers = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  const vi = vers.length ? vers[0] : ResEdit.Resource.VersionInfo.createEmpty();
  const [a, b, c] = pkg.version.split('.').map(Number);
  vi.setFileVersion(a, b, c, 0, 1033);
  vi.setProductVersion(a, b, c, 0, 1033);
  const lng = vi.getAllLanguagesForStringValues()[0] || { lang: 1033, codepage: 1200 };
  vi.setStringValues(lng, {
    FileDescription: "Books' Castle",
    ProductName: "Books' Castle",
    CompanyName: 'Jesús Fazza',
    LegalCopyright: 'Copyright (c) 2026 Jesús Fazza. MIT License.',
    OriginalFilename: 'BooksCastle.exe',
    InternalName: 'BooksCastle',
    FileVersion: pkg.version,
    ProductVersion: pkg.version,
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('ícono y versión listos en', path.relative(root, exePath));

  // Instalador NSIS / NSIS installer
  const sizeKb = Math.ceil(dirSize(unpacked) / 1024);
  const out = path.join(dist, `BooksCastle-Setup-${pkg.version}.exe`);
  const defs = [`-DVERSION=${pkg.version}`, `-DSRC=${unpacked}`, `-DOUTFILE=${out}`, `-DSIZE_KB=${sizeKb}`];
  const nsis = findMakensis();
  run(nsis.bin, ['-V2', '-INPUTCHARSET', 'UTF8', ...defs, path.join(root, 'build', 'installer.nsi')], { env: { ...env, ...(nsis.dir ? { NSISDIR: nsis.dir } : {}) }, cwd: path.join(root, 'build') });
  console.log('instalador listo:', path.relative(root, out), (fs.statSync(out).size / 1048576).toFixed(1), 'MB');
}

function dirSize(d) {
  let n = 0;
  for (const f of fs.readdirSync(d, { withFileTypes: true })) n += f.isDirectory() ? dirSize(path.join(d, f.name)) : fs.statSync(path.join(d, f.name)).size;
  return n;
}

// Usa el NSIS que electron-builder ya descargó, o el que tengas instalado.
// Uses the NSIS electron-builder already downloaded, or your own.
function findMakensis() {
  if (process.env.MAKENSIS) return { bin: process.env.MAKENSIS, dir: process.env.NSISDIR };
  const cache = process.env.ELECTRON_BUILDER_CACHE || (process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache') : path.join(require('os').homedir(), '.cache', 'electron-builder'));
  if (fs.existsSync(cache)) {
    for (const v of fs.readdirSync(cache).filter(n => /^nsis-\d/.test(n))) {
      for (const sub of fs.readdirSync(path.join(cache, v))) {
        const dir = path.join(cache, v, sub);
        const bin = process.platform === 'win32' ? path.join(dir, 'makensis.exe') : path.join(dir, process.platform === 'darwin' ? 'mac' : 'linux', 'makensis');
        if (fs.existsSync(bin)) return { bin, dir };
      }
    }
  }
  return { bin: 'makensis' };
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
