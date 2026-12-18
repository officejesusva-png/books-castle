// Copia al proyecto todo lo que la app necesita sin internet: fuentes, PDF.js y jsPDF.
// Copies everything the app needs offline: fonts, PDF.js and jsPDF.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const nm = path.join(root, 'node_modules');
const out = path.join(root, 'app', 'renderer', 'vendor');

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

fs.rmSync(out, { recursive: true, force: true });

// PDF.js 3.11.174 (Apache-2.0)
// Corrector sin internet: nspell (JS puro) y diccionarios Hunspell de LibreOffice/SCOWL.
// Offline spellcheck: nspell (pure JS) and Hunspell dictionaries.
{
  const sp = path.join(out, 'spell');
  fs.mkdirSync(sp, { recursive: true });
  require(path.join(nm, 'esbuild')).buildSync({ entryPoints: [path.join(nm, 'nspell/lib/index.js')], bundle: true, format: 'iife',
    globalName: 'nspell', minify: true, platform: 'browser', outfile: path.join(sp, 'nspell.js') });
  copy(path.join(nm, 'nspell/license'), path.join(sp, 'LICENSE-nspell.txt'));
  for (const l of ['es', 'en']) {
    copy(path.join(nm, `dictionary-${l}/index.aff`), path.join(sp, `${l}.aff`));
    copy(path.join(nm, `dictionary-${l}/index.dic`), path.join(sp, `${l}.dic`));
    copy(path.join(nm, `dictionary-${l}/license`), path.join(sp, `LICENSE-${l}.txt`));
  }
}
for (const f of ['pdf.min.js', 'pdf.worker.min.js']) copy(path.join(nm, 'pdfjs-dist/build', f), path.join(out, 'pdfjs', f));
copy(path.join(nm, 'pdfjs-dist/LICENSE'), path.join(out, 'pdfjs', 'LICENSE'));
// jsPDF 2.5.1 (MIT)
copy(path.join(nm, 'jspdf/dist/jspdf.umd.min.js'), path.join(out, 'jspdf', 'jspdf.umd.min.js'));
copy(path.join(nm, 'jspdf/LICENSE'), path.join(out, 'jspdf', 'LICENSE'));

// Fuentes (SIL Open Font License) / Fonts
const FONTS = [
  ['alegreya', 'Alegreya', [[400, 'normal'], [500, 'normal'], [700, 'normal'], [400, 'italic']]],
  ['ibm-plex-mono', 'IBM Plex Mono', [[400, 'normal'], [500, 'normal'], [600, 'normal']]],
  ['pirata-one', 'Pirata One', [[400, 'normal']]],
  ['vt323', 'VT323', [[400, 'normal']]],
];
const RANGES = {
  latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
};
let css = '/* Fuentes incluidas en la app (SIL Open Font License 1.1). Bundled fonts. */\n';
for (const [pkg, family, styles] of FONTS) {
  const dir = path.join(nm, '@fontsource', pkg, 'files');
  for (const [w, st] of styles) {
    for (const sub of ['latin-ext', 'latin']) {
      const name = `${pkg}-${sub}-${w}-${st}.woff2`;
      const src = path.join(dir, name);
      if (!fs.existsSync(src)) continue;
      copy(src, path.join(out, 'fonts', name));
      css += `@font-face{font-family:'${family}';font-style:${st};font-weight:${w};font-display:swap;src:url(fonts/${name}) format('woff2');unicode-range:${RANGES[sub]}}\n`;
    }
  }
  const lic = ['LICENSE', 'LICENSE.md'].map(f => path.join(nm, '@fontsource', pkg, f)).find(f => fs.existsSync(f));
  if (lic) copy(lic, path.join(out, 'fonts', `LICENSE-${pkg}.txt`));
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);

// Íconos de escritorio hechos en el prototipo / Desktop icons from the prototype
const iconSrc = process.env.BC_ICONS || path.join(root, 'assets', 'iconos');
const iconOut = path.join(root, 'app', 'icons');
fs.mkdirSync(iconOut, { recursive: true });
for (const f of fs.readdirSync(iconSrc)) if (/\.(ico|png)$/.test(f)) copy(path.join(iconSrc, f), path.join(iconOut, f));
copy(path.join(iconSrc, 'castillo.ico'), path.join(root, 'build', 'icon.ico'));
console.log('vendor listo:', fs.readdirSync(path.join(out, 'fonts')).length, 'archivos de fuentes');
