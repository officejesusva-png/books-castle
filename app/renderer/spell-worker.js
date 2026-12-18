// Books' Castle · corrector ortográfico sin internet (nspell + diccionarios Hunspell), en un hilo aparte.
// Offline spellchecker (nspell + Hunspell dictionaries) in its own thread so typing never waits.
'use strict';
importScripts('vendor/spell/nspell.js');

const dicts = {}; // 'es' | 'en' → nspell
const loading = {};
let extra = new Set(); // palabras que la persona agregó / words the person added

function load(l) {
  if (dicts[l]) return Promise.resolve(dicts[l]);
  if (!loading[l]) {
    loading[l] = Promise.all([
      fetch(`vendor/spell/${l}.aff`).then(r => r.text()),
      fetch(`vendor/spell/${l}.dic`).then(r => r.text()),
    ]).then(([aff, dic]) => (dicts[l] = nspell(aff, dic)));
  }
  return loading[l];
}

function ok(w, langs) {
  if (extra.has(w.toLowerCase())) return true;
  for (const l of langs) {
    const d = dicts[l];
    if (d && (d.correct(w) || d.correct(w.replace(/’/g, "'")))) return true;
  }
  return false;
}

self.onmessage = async ev => {
  const m = ev.data || {};
  try {
    if (m.type === 'words') {
      extra = new Set((m.words || []).map(w => String(w).toLowerCase()));
      return;
    }
    const langs = (m.langs || []).filter(l => l === 'es' || l === 'en');
    await Promise.all(langs.map(load));
    if (m.type === 'check') {
      const bad = (m.words || []).filter(w => !ok(w, langs));
      self.postMessage({ id: m.id, type: 'check', bad });
    } else if (m.type === 'suggest') {
      const out = [];
      for (const l of langs) for (const s of dicts[l].suggest(m.word)) if (!out.includes(s)) out.push(s);
      self.postMessage({ id: m.id, type: 'suggest', list: out.slice(0, 6) });
    } else if (m.type === 'load') {
      self.postMessage({ id: m.id, type: 'load', ok: true });
    }
  } catch (e) {
    self.postMessage({ id: m.id, type: 'error', error: String((e && e.message) || e) });
  }
};
