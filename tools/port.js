// Convierte el prototipo visual (un solo index.html) en la ventana de la app de Windows.
// Turns the visual prototype (one index.html) into the Windows app's window.
//
// Uso / usage:  node tools/port.js prototipo/index.html
// Cada cambio verifica que encontró su lugar, para que una versión nueva del prototipo no se
// pase a la app a medias. Every change checks it found its place.
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = process.argv[2] || path.join(root, 'prototipo', 'index.html');
const out = path.join(root, 'app', 'renderer', 'index.html');
let html = fs.readFileSync(src, 'utf8');

function once(label, find, repl) {
  const n = typeof find === 'string' ? html.split(find).length - 1 : (html.match(new RegExp(find.source, find.flags.includes('g') ? find.flags : find.flags + 'g')) || []).length;
  if (n !== 1) throw new Error(`${label}: se esperaba 1 coincidencia, hay ${n}`);
  html = html.replace(find, repl);
}
function all(label, find, repl, min = 1) {
  const n = html.split(find).length - 1;
  if (n < min) throw new Error(`${label}: no encontrado`);
  html = html.split(find).join(repl);
  return n;
}
function soft(label, find, repl) {
  if (html.includes(find)) html = html.split(find).join(repl);
  else console.warn('aviso, no encontrado:', label);
}

// 1. Título y metadatos del visor / title and viewer metadata
once('title', /<title>[^<]*<\/title>/, "<title>Books' Castle</title>");
html = html.replace(/<meta name="claude:[^"]*" content="[^"]*">\s*/g, '');

// 2. El puente va antes que cualquier otro script / the bridge goes before any other script
once('bridge', '<script>window.BCLANG=', '<script src="bridge.js"></script>\n<script>window.BCLANG=');

// 3. Fuentes dentro de la app / bundled fonts
html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '');
once('fonts', /<link href="https:\/\/fonts\.googleapis\.com[^"]*" rel="stylesheet">/, '<link rel="stylesheet" href="vendor/fonts.css">');

// 4. Almacenamiento cifrado / encrypted storage
const nLS = all('localStorage', 'localStorage', 'bcLS');
if (/indexedDB\.open\('bookscastle'/.test(html)) {
  once('BDB', /const BDB=\{db:null[\s\S]*?async del\(k\)\{[^\n]*\}\}\};/,
    "const BDB={mem:new Map(),ok:true,open(){return Promise.resolve(true)},\n" +
    "  async put(k,v){this.mem.set(k,v);try{return !!(await window.bcVault.bookPut(k,v))}catch(e){return false}},\n" +
    "  async get(k){if(this.mem.has(k))return this.mem.get(k);let v=null;try{v=await window.bcVault.bookGet(k)}catch(e){}if(v!=null)this.mem.set(k,v);return v},\n" +
    "  async del(k){this.mem.delete(k);try{await window.bcVault.bookDel(k)}catch(e){}}};");
}
if (/indexedDB/.test(html)) throw new Error('queda un uso de indexedDB sin pasar a la bóveda');

// 5. PDF.js y jsPDF dentro de la app / bundled PDF.js and jsPDF
once('pdfjs', /'https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/[0-9.]+\/'/, "'vendor/pdfjs/'");
once('jspdf', /'https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/jspdf\/[0-9.]+\/jspdf\.umd\.min\.js'/, "'vendor/jspdf/jspdf.umd.min.js'");
html = html.replace("s.crossOrigin='anonymous';", '');

// 6. Textos que en la app cambian / texts that change in the app
soft('restore-pw-es', 'Al volver, las puertas se abren con la contraseña del castillo que tenías cuando hiciste la copia.', 'Tu contraseña del castillo sigue siendo la misma de ahora.');
soft('restore-pw-en', 'When you come back, the gates open with the castle password you had when you made the backup.', 'Your castle password stays the same as now.');
soft('restore-browser-es', 'reemplaza todo lo que hay ahora en este navegador', 'reemplaza todo lo que hay ahora en la app');
soft('restore-browser-en', 'it replaces everything that is in this browser now', 'it replaces everything that is in the app now');

soft('book-missing-es', '» en este navegador.', '» en la app.');
soft('book-missing-en', '" in this browser.', '" in the app.');
soft('bk-missing-es', 'sin su archivo porque este navegador ya no lo tenía', 'sin su archivo porque la app ya no lo tenía');
soft('bk-missing-en', 'left without their file because this browser no longer had it', 'left without their file because the app no longer had it');

// Copias .bcastle nuevas con más vueltas de PBKDF2 (las viejas se siguen abriendo: el número va en el archivo).
// New .bcastle backups use more PBKDF2 rounds (old ones still open: the count is stored in the file).
once('bkiter', 'BKITER=250000', 'BKITER=600000');
soft('bkiter-doc', '250 000 vueltas', '600 000 vueltas');

// 6b. Borrar un escrito: zona en Versiones, comando y temas de la guía.
// Deleting a writing: a section in Versions, a command and guide topics.
once('verM-del', '<div class="vgrid"><div class="vlist" id="vList"></div><div class="vdet" id="vDet"></div></div>\n  </div>',
  '<div class="vgrid"><div class="vlist" id="vList"></div><div class="vdet" id="vDet"></div></div>\n' +
  '    <div class="pdel" id="pDelBox"><p class="cdt" id="pDelNote"></p><div class="pdelb"><button type="button" class="btn" id="pDelNo" hidden></button><button type="button" class="btn del" id="pDel"></button></div></div>\n  </div>');
once('css-del', '.vnew{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}',
  '.vnew{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}\n' +
  '.pdel{border-top:1px dashed rgba(201,74,58,.45);margin-top:12px;padding-top:10px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between}\n' +
  '.pdel .cdt{margin:0;flex:1 1 320px;font-size:15px}.pdel.sure .cdt{color:#e8b4a8}.pdelb{display:flex;gap:10px}\n' +
  '.pdel .btn{width:auto;margin:0;padding:10px 8px}.btn.del{color:#e0705c}.btn.del:disabled{opacity:.45;cursor:default}');
once('openVer-reset', 'function openVer(){if(!cur)return;save(false);', 'function openVer(){if(!cur)return;save(false);bcDelReset();');
once('cmd-del', "{n:(BCEN?'Save a version now':'Guardar una versión ahora'),k:'',f:()=>{openVer();$('#vName').focus()}},",
  "{n:(BCEN?'Save a version now':'Guardar una versión ahora'),k:'',f:()=>{openVer();$('#vName').focus()}},\n" +
  " {n:(BCEN?'Delete this writing':'Borrar este escrito'),k:'',f:()=>{openVer();setTimeout(()=>{try{$('#pDel').focus()}catch(e){}},60)}},");
once('guide-d_del', " {id:'d_hg',ch:'desk'",
  " {id:'d_del',ch:'desk',tg:'#verBtn',t:GL('Borrar un escrito','Deleting a writing'),k:GL('borrar eliminar quitar escrito proyecto libro novela basura papelera deshacer','delete remove erase writing project book novel trash bin undo'),\n" +
  "  s:GL('Un escrito que ya no quieres va a la papelera desde Versiones.','A writing you no longer want goes to the trash from Versions.'),\n" +
  "  b:GL(`<ol class=\"gs\"><li>Abre el escrito y presiona <b>Versiones</b>.</li><li>Abajo, presiona <b>Borrar este escrito</b>.</li><li>Lee el aviso y presiona <b>Sí, a la papelera</b>.</li></ol><p>Va a la <b>Papelera</b> con sus versiones y personajes, y ahí lo puedes restaurar durante 30 días. Después se borra para siempre.</p>`,\n" +
  "   `<ol class=\"gs\"><li>Open the writing and press <b>Versions</b>.</li><li>At the bottom, press <b>Delete this writing</b>.</li><li>Read the warning and press <b>Yes, to the trash</b>.</li></ol><p>It goes to the <b>Trash</b> with its versions and characters, and you can restore it there for 30 days. After that it is deleted forever.</p>`),rel:['l_trash','d_ver']},\n" +
  " {id:'d_hg',ch:'desk'");
once('guide-r_del', " {id:'r_candle',ch:'read'",
  " {id:'r_del',ch:'read',tg:'#rLs',t:GL('Quitar un libro del estante','Removing a book from the shelf'),k:GL('quitar borrar eliminar libro estante pdf epub leer papelera','remove delete book shelf pdf epub read trash'),\n" +
  "  s:GL('Un libro que trajiste se quita desde su panel de Notas.','A book you brought in is removed from its Notes panel.'),\n" +
  "  b:GL(`<ol class=\"gs\"><li>Abre el libro en la pestaña <b>Libros</b>.</li><li>Presiona <b>Notas</b>, arriba en la barra de lectura.</li><li>Al final, presiona <b>Quitar este libro del estante</b> dos veces.</li></ol><p>Va a la <b>Papelera</b> con sus notas y lo puedes restaurar durante 30 días. El archivo original sigue en tu carpeta.</p>`,\n" +
  "   `<ol class=\"gs\"><li>Open the book in the <b>Books</b> tab.</li><li>Press <b>Notes</b>, at the top of the reading bar.</li><li>At the end, press <b>Remove this book from the shelf</b> twice.</li></ol><p>It goes to the <b>Trash</b> with its notes and you can restore it for 30 days. The original file stays in your folder.</p>`),rel:['l_trash','r_open']},\n" +
  " {id:'r_candle',ch:'read'");

// 6c. Comodidades: papelera, buscar y reemplazar, cambiar contraseña, corrector, Word, recordatorio.
// Comforts: trash, find and replace, change password, spellcheck, Word, backup reminder.
once('rDel-trash', 'const id=RK.id,t=RK.rec.title;READS=READS.filter(q=>q.id!==id);saveReads();BDB.del(id);closeRead(true);',
  'const id=RK.id,t=RK.rec.title;bcTrashAdd({kind:\'lib\',title:t,rec:READS.find(q=>q.id===id)});READS=READS.filter(q=>q.id!==id);saveReads();closeRead(true);');
once('rDel-toast', '`You removed "${t}" from the shelf. The original file is still in your folder.`:`Quitaste «${t}» del estante. El archivo original sigue en tu carpeta.`',
  '`"${t}" went to the trash; you can restore it for 30 days. The original file is still in your folder.`:`«${t}» fue a la papelera; puedes restaurarlo durante 30 días. El archivo original sigue en tu carpeta.`');
// Una copia hecha desde la pestaña Escritos también lleva los libros. A backup made from the Writings tab also carries the books.
once('bkGather-books', 'for(const r of shelf()){const d=await BDB.get(r.id);', 'for(const r of bcBookRecs()){const d=await BDB.get(r.id);');
once('bkRestore-books', 'async function bkRestore(pl){const old=shelf().map(r=>r.id);', 'async function bkRestore(pl){const old=bcBookRecs().map(r=>r.id);');
once('exp-docx-fmt', "[['txt',(BCEN?'Text (.txt)':'Texto (.txt)')],['pdf','PDF']]", "[['txt',(BCEN?'Text (.txt)':'Texto (.txt)')],['pdf','PDF'],['docx','Word (.docx)']]");
once('exp-docx-go', "fn=fname(p.title,'pdf')}else{", "fn=fname(p.title,'pdf')}else if(eFmt==='docx'){data=bcDocx(p);fn=fname(p.title,'docx')}else{");
all('css-spBack', '#back,#txt{', '#back,#spBack,#txt{', 2);
once('cap-skip', "const CAP_SKIP='script,style,textarea,#back,", "const CAP_SKIP='script,style,textarea,#back,#spBack,#frBox,#spSug,");
once('cmd-extra', " {n:(BCEN?'Book map: timeline':'Mapa del libro: línea de tiempo')",
  " {n:(BCEN?'Find in the writing':'Buscar en el escrito'),k:'Ctrl F',f:()=>setTimeout(()=>bxFindOpen(false),30)},\n" +
  " {n:(BCEN?'Find and replace':'Buscar y reemplazar'),k:'Ctrl H',f:()=>setTimeout(()=>bxFindOpen(true),30)},\n" +
  " {n:(BCEN?'Spellcheck: ':'Corrector ortográfico: ')+({off:(BCEN?'off':'apagado'),es:'español',en:'English',both:(BCEN?'Spanish and English':'español e inglés')})[spMode()]+(BCEN?' (change)':' (cambiar)'),k:'',f:()=>setTimeout(()=>$('#spBtn').click(),30)},\n" +
  " {n:(BCEN?'Book map: timeline':'Mapa del libro: línea de tiempo')");
soft('g_rec-pw', '<p>La contraseña solo se puede cambiar con ese código. Si pierdes los dos,',
  '<p>Si recuerdas tu contraseña, también la puedes cambiar desde la biblioteca con <b>Cambiar la contraseña</b>. Si pierdes la contraseña y el código,');
soft('g_rec-pw-en', "<p>The password can only be changed with that code. If you lose both,",
  "<p>If you remember your password, you can also change it from the library with <b>Change the password</b>. If you lose the password and the code,");
once('guide-g_cpw', " /* II. la biblioteca */",
  " {id:'g_cpw',ch:'gate',tg:'#cpwBtn',sc:'library',t:GL('Cambiar la contraseña','Changing the password'),k:GL('cambiar contraseña nueva clave cerradura código recuperación seguridad','change password new lock recovery code security'),\n" +
  "  s:GL('Cambia tu contraseña sin perder nada; el código de recuperación sigue igual.','Change your password without losing anything; the recovery code stays the same.'),\n" +
  "  b:GL(`<ol class=\"gs\"><li>En la biblioteca, arriba, presiona <b>Cambiar la contraseña</b>.</li><li>Escribe la contraseña que usas ahora.</li><li>Escribe la nueva dos veces y presiona <b>Cambiar la contraseña</b>.</li></ol><p>Tus escritos no se vuelven a cifrar: solo cambia la cerradura. Tu <b>código de recuperación</b> sigue siendo el mismo y sigue sirviendo.</p>`,\n" +
  "   `<ol class=\"gs\"><li>At the top of the library, press <b>Change the password</b>.</li><li>Type the password you use now.</li><li>Type the new one twice and press <b>Change the password</b>.</li></ol><p>Your writing isn't re-encrypted: only the lock changes. Your <b>recovery code</b> stays the same and still works.</p>`),rel:['g_rec','g_lock']},\n" +
  " /* II. la biblioteca */");
once('guide-lib-extra', " /* III. el escritorio */",
  " {id:'l_trash',ch:'library',tg:'#trashBtn',t:GL('La papelera','The trash'),k:GL('papelera basura borrar restaurar recuperar deshacer eliminar vaciar 30 días','trash bin delete restore recover undo empty 30 days'),\n" +
  "  s:GL('Lo que borras se queda aquí 30 días, por si cambias de idea.','What you delete stays here for 30 days, in case you change your mind.'),\n" +
  "  b:GL(`<p>Los escritos que borras y los libros que quitas del estante van a la <b>Papelera</b>, cifrados como todo lo demás.</p><ul class=\"gs\"><li><b>Restaurar:</b> vuelve a su estante.</li><li><b>Borrar para siempre:</b> tócalo dos veces y desaparece.</li><li><b>Vaciar la papelera:</b> borra todo lo que hay, también con dos toques.</li></ul><p>A los 30 días, lo que quede se borra solo.</p>`,\n" +
  "   `<p>Writings you delete and books you remove from the shelf go to the <b>Trash</b>, encrypted like everything else.</p><ul class=\"gs\"><li><b>Restore:</b> it goes back to its shelf.</li><li><b>Delete forever:</b> tap it twice and it's gone.</li><li><b>Empty the trash:</b> deletes everything in it, also with two taps.</li></ul><p>After 30 days, whatever is left is deleted on its own.</p>`),rel:['d_del','r_del']},\n" +
  " {id:'l_rem',ch:'library',tg:'#bkBtn',t:GL('Recordatorio de copia','Backup reminder'),k:GL('recordatorio recordar semana copia seguridad respaldo usb aviso','reminder remind week backup copy usb notice'),\n" +
  "  s:GL('Una vez por semana te recuerdo guardar una copia cifrada.','Once a week I remind you to save an encrypted backup.'),\n" +
  "  b:GL(`<p>Si pasan 7 días sin una copia <b>.bcastle</b>, aparece un aviso en la biblioteca.</p><ul class=\"gs\"><li><b>Guardar una copia ahora:</b> abre la copia de seguridad.</li><li><b>En una semana:</b> te lo vuelvo a recordar en 7 días.</li><li><b>No recordarme más:</b> lo apaga.</li></ul><p>Lo vuelves a encender en <b>Copia de seguridad</b>, con la casilla <b>Recordarme cada semana</b>.</p>`,\n" +
  "   `<p>If 7 days go by without a <b>.bcastle</b> backup, a notice shows up in the library.</p><ul class=\"gs\"><li><b>Save a backup now:</b> opens the backup.</li><li><b>In a week:</b> I remind you again in 7 days.</li><li><b>Don't remind me again:</b> turns it off.</li></ul><p>Turn it back on in <b>Backup</b>, with the <b>Remind me every week</b> box.</p>`),rel:['l_bk']},\n" +
  " /* III. el escritorio */");
once('guide-desk-extra', " {id:'d_hg',ch:'desk'",
  " {id:'d_find',ch:'desk',tg:'#frBtn',t:GL('Buscar y reemplazar','Find and replace'),k:GL('buscar encontrar reemplazar cambiar palabra nombre todo ctrl f h','find search replace change word name all ctrl f h'),\n" +
  "  s:GL('Encuentra una palabra en el escrito y cámbiala, una vez o todas.','Find a word in the writing and change it, once or everywhere.'),\n" +
  "  b:GL(`<ol class=\"gs\"><li>Presiona ${K('Ctrl+F')} o <b>Buscar</b> y escribe lo que buscas. Verás cuántas veces aparece.</li><li>Muévete con ${K('Enter')} y ${K('Mayús+Enter')}.</li><li>Para cambiarlo, presiona ${K('Ctrl+H')} o <b>Reemplazar…</b>, escribe el texto nuevo y elige <b>Reemplazar</b> o <b>Todo</b>.</li></ol><p>Marca <b>Distinguir mayúsculas</b> si «Ana» y «ana» no son lo mismo. Si te equivocas, ${K('Ctrl+Z')} lo deshace.</p>`,\n" +
  "   `<ol class=\"gs\"><li>Press ${K('Ctrl+F')} or <b>Find</b> and type what you're looking for. You'll see how many times it appears.</li><li>Move with ${K('Enter')} and ${K('Shift+Enter')}.</li><li>To change it, press ${K('Ctrl+H')} or <b>Replace…</b>, type the new text and choose <b>Replace</b> or <b>All</b>.</li></ol><p>Tick <b>Match case</b> if \"Ana\" and \"ana\" aren't the same. If you make a mistake, ${K('Ctrl+Z')} undoes it.</p>`),rel:['d_write']},\n" +
  " {id:'d_spell',ch:'desk',tg:'#spBtn',t:GL('Corrector ortográfico','Spellcheck'),k:GL('ortografía corrector faltas errores palabras diccionario español inglés subrayado','spelling spellcheck typos mistakes words dictionary spanish english underline'),\n" +
  "  s:GL('Subraya las palabras mal escritas, en español, inglés o los dos, sin internet.','Underlines misspelled words, in Spanish, English or both, without internet.'),\n" +
  "  b:GL(`<ol class=\"gs\"><li>Presiona <b>Ortografía</b> y elige <b>Español</b>, <b>English</b>, los dos o <b>Apagado</b>.</li><li>Las palabras que no conoce quedan con una línea ondulada roja.</li><li>Haz clic derecho sobre una para ver sugerencias, o elige <b>Agregar al diccionario</b>.</li></ol><p>Los diccionarios vienen dentro de la app, así que funciona sin internet. No revisa palabras con mayúscula, para no marcar nombres de personajes. Las palabras que agregas se guardan cifradas.</p>`,\n" +
  "   `<ol class=\"gs\"><li>Press <b>Spelling</b> and choose <b>Español</b>, <b>English</b>, both or <b>Off</b>.</li><li>Words it doesn't know get a wavy red line.</li><li>Right-click one to see suggestions, or choose <b>Add to dictionary</b>.</li></ol><p>The dictionaries come inside the app, so it works without internet. It skips words with capital letters, so character names aren't flagged. Words you add are stored encrypted.</p>`),rel:['d_find','d_write']},\n" +
  " {id:'d_hg',ch:'desk'");
soft('l_exp-es', "Elige el libro y el formato: <b>Texto (.txt)</b> o <b>PDF</b>.", "Elige el libro y el formato: <b>Texto (.txt)</b>, <b>PDF</b> o <b>Word (.docx)</b>. En Word cada capítulo queda como título.");
soft('l_exp-en', "Choose the book and the format: <b>Text (.txt)</b> or <b>PDF</b>.", "Choose the book and the format: <b>Text (.txt)</b>, <b>PDF</b> or <b>Word (.docx)</b>. In Word each chapter becomes a heading.");
soft('l_exp-k', "k:GL('exportar descargar sacar pdf txt archivo compartir imprimir','export download pdf txt file share print')", "k:GL('exportar descargar sacar pdf txt word docx archivo compartir imprimir','export download pdf txt word docx file share print')");
soft('l_exp-s', "s:GL('Aquí sacas un libro como PDF o texto.','Take a book out as PDF or text here.')", "s:GL('Aquí sacas un libro como PDF, Word o texto.','Take a book out as PDF, Word or text here.')");

// 7. El candado real, al final del bloque del prototipo / the real lock, at the end of the prototype's block
const patch = fs.readFileSync(path.join(__dirname, 'app-patch.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'app-extra.js'), 'utf8');
once('boot', /\nboot\(\);\n\}\n<\/script>/, '\n' + patch + '\nboot();\n}\n</script>');

// 8. Nada de red / no network
// Los nombres de espacio XML del .docx no son direcciones que se visiten. The .docx XML namespaces are never visited.
const left = (html.match(/https?:\/\/(?!www\.w3\.org\/|schemas\.openxmlformats\.org\/|purl\.org\/dc\/)[^"'\s)<>]+/g) || []);
if (left.length) throw new Error('quedan direcciones de internet: ' + left.join(', '));

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`listo: ${path.relative(root, out)} (${(html.length / 1024).toFixed(0)} KB, ${nLS} usos de almacenamiento)`);
