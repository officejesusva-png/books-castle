// Prueba de punta a punta en Electron (Linux con xvfb). End-to-end test.
//   BC_DATA=/tmp/bc-e2e BC_STEP=1 xvfb-run -a npx electron --no-sandbox test/e2e-main.js
// Paso 1 crea la contraseña y guarda datos; paso 2 abre de nuevo (otra ejecución) y revisa todo.
'use strict';
const { app, BrowserWindow, dialog } = require('electron');
// En la prueba, el diálogo Guardar escribe en /tmp sin preguntar. In tests, Save writes to /tmp.
const SAVED = [];
dialog.showSaveDialog = async (_w, o) => {
  const p = path.join('/tmp', 'bc-saved-' + path.basename(o.defaultPath));
  SAVED.push(p);
  return { canceled: false, filePath: p };
};
const fs = require('fs');
const path = require('path');
require(process.env.BC_MAIN || '../app/main.js');

const STEP = process.env.BC_STEP || '1';
const SHOTS = process.env.BC_SHOTS || '/tmp/bc-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log('[e2e]', ...a);
let fails = 0;
const check = (ok, what) => {
  log(ok ? 'OK  ' : 'FALLA', what);
  if (!ok) fails++;
};

app.on('browser-window-created', (_e, win) => {
  const wc = win.webContents;
  const js = s => wc.executeJavaScript(s, true);
  const shot = async n => fs.writeFileSync(path.join(SHOTS, `${STEP}-${n}.png`), (await win.capturePage()).toPNG());
  const until = async (expr, ms = 15000) => {
    const t = Date.now();
    while (Date.now() - t < ms) {
      if (await js(expr).catch(() => false)) return true;
      await sleep(150);
    }
    return false;
  };
  wc.on('console-message', (e) => { const m = e.message || ''; if (/error|bloq|blocked/i.test(m) || e.level === 'error' || e.level === 3) log('consola:', m.slice(0, 300)); });
  wc.on('render-process-gone', (_e, d) => log('renderer murió', d.reason));

  wc.once('did-finish-load', async () => {
    try {
      await sleep(4500);
      await js("document.querySelector('#welcome.on #welGo') && document.querySelector('#welGo').click()");
      await sleep(1500);
      await shot('a-puertas');
      if (STEP === '1') {
        check(await js("!document.querySelector('#pw2Row').hidden"), 'primera vez: pide crear contraseña');
        check(await js("getComputedStyle(document.body).fontFamily.length>0 && document.fonts.check('16px VT323')"), 'fuente VT323 cargada sin internet');
        const net = await js("fetch('https://example.com').then(()=>'abrió',e=>'bloqueado')");
        check(net === 'bloqueado', 'la red está bloqueada');
        await js("document.querySelector('#pw').value='mi-clave-1';document.querySelector('#pw2').value='mi-clave-1';document.querySelector('#unlock').requestSubmit()");
        check(await until("document.querySelector('#codeM').classList.contains('on')"), 'muestra el código de recuperación');
        const code = await js("document.querySelector('#codeV').textContent");
        fs.writeFileSync(path.join(process.env.BC_DATA, 'code-for-test.txt'), code);
        log('código', code);
        await shot('b-codigo');
        await js("document.querySelector('#codeOk').click()");
        check(await until("document.querySelector('#library').classList.contains('on')", 12000), 'entra a la biblioteca');
        await sleep(1500);
        await shot('c-biblioteca');
        await js(`bcLS.setItem('grimorio.v1.projects', JSON.stringify([{id:'p9',title:'Diario del dragón',kind:'Novela',color:'#7a2a22',sheets:{},updated:Date.now(),text:'Texto secreto de prueba'}]))`);
        const put = await js("bcVault.bookPut('b123', new Uint8Array([1,2,3,250]).buffer)");
        check(put === true, 'guarda un libro cifrado');
        await js("document.querySelector('#lockBtn').click()");
        await sleep(5000);
        check(await js("!!document.querySelector('#gate.on') && document.querySelector('#pw2Row').hidden"), 'cerrar las puertas vuelve al candado');
        check(await js("bcLS.getItem('grimorio.v1.projects')===null"), 'con las puertas cerradas no hay escritos en memoria');
        await js("document.querySelector('#pw').value='mala-clave';document.querySelector('#unlock').requestSubmit()");
        await sleep(2500);
        check(/no abre/.test(await js("document.querySelector('#pwErr').textContent")), 'contraseña mala no abre');
        await shot('d-mala');
      } else if (STEP === '2') {
        check(await js("document.querySelector('#pw2Row').hidden"), 'segunda vez: pide la contraseña');
        await js("document.querySelector('#pw').value='mi-clave-1';document.querySelector('#unlock').requestSubmit()");
        check(await until("document.querySelector('#library').classList.contains('on')", 15000), 'la contraseña abre');
        await sleep(1800);
        await shot('e-abierta');
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects'))[0].title==='Diario del dragón'"), 'los escritos siguen ahí');
        wc.focus();
        wc.sendInputEvent({ type: 'keyDown', keyCode: 'F1' });
        wc.sendInputEvent({ type: 'keyUp', keyCode: 'F1' });
        await sleep(1500);
        check(await js("!!document.querySelector('#gdQ')&&document.querySelector('#gdQ').offsetParent!==null"), 'F1 abre la guía Cómo funciona');
        await js("const q=document.querySelector('#gdQ');q.value='contraseña';q.dispatchEvent(new Event('input',{bubbles:true}))");
        await sleep(900);
        await shot('e2-guia');
        wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
        wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
        await sleep(800);
        check(await js("bcVault.bookGet('b123').then(b=>Array.from(new Uint8Array(b)).join(','))") === '1,2,3,250', 'el libro se descifra');
        check(await js("document.body.innerText.includes('Diario del dragón') || !!document.querySelector('#library')"), 'biblioteca visible');
        // idioma: recarga y sigue abierta / language switch reloads and stays open
        await js("document.querySelector('#langDk').click()");
        await sleep(5000);
        check(await js("document.documentElement.lang==='en' && document.querySelector('#library').classList.contains('on')"), 'cambia a inglés sin cerrar las puertas');
        await shot('f-ingles');
        await js("document.querySelector('#langDk').click()");
        await sleep(4000);
      } else if (STEP === '4') {
        await js("document.querySelector('#pw').value='clave-nueva-2';document.querySelector('#unlock').requestSubmit()");
        check(await until("document.querySelector('#library').classList.contains('on')", 15000), 'abre para la prueba 4');
        await sleep(1500);
        // Traer un PDF hecho con jsPDF / import a PDF made with jsPDF
        await js("new Promise(r=>{const s=document.createElement('script');s.src='vendor/jspdf/jspdf.umd.min.js';s.onload=r;document.head.appendChild(s)})");
        await js(`(()=>{const d=new jspdf.jsPDF();d.text('Pagina uno',20,20);d.addPage();d.text('Pagina dos',20,20);d.addPage();d.text('Pagina tres',20,20);
          const f=new File([d.output('arraybuffer')],'Mi libro de prueba.pdf',{type:'application/pdf'});const dt=new DataTransfer();dt.items.add(f);
          const i=document.querySelector('#bookIn');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        check(await until("(JSON.parse(bcLS.getItem('bookscastle.v1.reads')||'[]')[0]||{}).pages===3", 15000), 'PDF importado y leído con PDF.js sin internet (3 páginas)');
        await shot('h-libro');
        // Exportar un escrito a PDF / export a writing to PDF
        await js("document.querySelector('#expBtn').click()");
        await sleep(600);
        await js("document.querySelector('#eFmt [data-f=pdf]').click()");
        await sleep(200);
        await js("document.querySelector('#eGo').click()");
        check(await until("/Listo|Done/.test(document.querySelector('#eErr').textContent)", 15000), 'exportar a PDF');
        const pdf = SAVED.find(f => f.endsWith('.pdf'));
        check(!!pdf && fs.readFileSync(pdf).subarray(0, 4).toString() === '%PDF', 'el PDF exportado es válido');
        await js("document.querySelector('#eCancel').click()");
        // Copia de seguridad / backup
        await js("document.querySelector('#bkBtn').click()");
        await sleep(500);
        await js("document.querySelector('#bkP1').value='copia-segura-1';document.querySelector('#bkP2').value='copia-segura-1';document.querySelector('#bkGo').click()");
        check(await until("/Listo|Done/.test(document.querySelector('#bkErr').textContent)", 20000), 'guarda la copia .bcastle');
        const bk = SAVED.find(f => f.endsWith('.bcastle'));
        const bkBytes = bk && fs.readFileSync(bk);
        check(!!bkBytes && !bkBytes.includes('Diario') && bkBytes.subarray(0, 8).toString() === 'BCASTLE1', 'la copia está cifrada');
        // Borrar y restaurar / delete and restore
        await js("bcLS.setItem('grimorio.v1.projects','[]')");
        await js("document.querySelector('#bkSeg [data-b=load]').click()");
        await sleep(300);
        await js(`(()=>{const f=new File([Uint8Array.from(atob('${bkBytes ? bkBytes.toString('base64') : ''}'),c=>c.charCodeAt(0))],'copia.bcastle');const dt=new DataTransfer();dt.items.add(f);
          const i=document.querySelector('#bkIn');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        await sleep(800);
        await js("document.querySelector('#bkP3').value='copia-segura-1';document.querySelector('#bkGo').click()");
        check(await until("!document.querySelector('#bkSum').hidden", 20000), 'abre la copia y muestra el resumen');
        await shot('i-copia');
        await js("document.querySelector('#bkGo').click()");
        await sleep(6000);
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects'))[0].title==='Diario del dragón' && document.querySelector('#library').classList.contains('on')"), 'la copia restaura los escritos y la app sigue abierta');
        check(await js("bcVault.bookGet(JSON.parse(bcLS.getItem('bookscastle.v1.reads'))[0].id).then(b=>b&&b.byteLength>500)"), 'el libro vuelve con la copia');
      } else if (STEP === '5') {
        // Borrar un escrito / deleting a writing
        const items = () => fs.readdirSync(path.join(process.env.BC_DATA, 'vault', 'items')).length;
        const unlock = async () => {
          await js("document.querySelector('#pw').value='clave-nueva-2';document.querySelector('#unlock').requestSubmit()");
          return until("document.querySelector('#library').classList.contains('on')", 15000);
        };
        check(await unlock(), 'abre para la prueba 5');
        await js(`(()=>{const L=JSON.parse(bcLS.getItem('grimorio.v1.projects'));L.unshift({id:'p77',title:'Borrador para borrar',kind:'Cuento',color:'#3a4a7a',sheets:{},updated:Date.now(),text:'Texto que se va a borrar'});
          bcLS.setItem('grimorio.v1.projects',JSON.stringify(L));bcLS.setItem('grimorio.v1.ver.p77',JSON.stringify([{t:Date.now(),label:'a mano',w:5,text:'Texto que se va a borrar'}]))})()`);
        await js("bcVault.flush()");
        await js("document.querySelector('#lockBtn').click()");
        await sleep(5000);
        check(await unlock(), 'vuelve a abrir con el escrito nuevo');
        await sleep(1500);
        const before = items();
        await js("document.querySelector('#tabEsc').click()");
        if (!(await until("!!document.querySelector('#libHits .hit.book[data-id=p77]')", 8000))) log('lomos:', await js("Array.from(document.querySelectorAll('#libHits .hit')).map(b=>b.className+':'+(b.dataset.id||'')).join(' ')"), await js("JSON.parse(bcLS.getItem('grimorio.v1.projects')).map(p=>p.id).join(',')"));
        await js("document.querySelector('#libHits .hit.book[data-id=p77]').click()");
        check(await until("document.querySelector('#desk').classList.contains('on') && document.querySelector('#ptitle').value==='Borrador para borrar'", 8000), 'abre el escrito');
        await sleep(1500);
        await js("document.querySelector('#verBtn').click()");
        await sleep(600);
        check(await js("document.querySelector('#pDel').textContent==='Borrar este escrito' && document.querySelector('#pDel').offsetParent!==null"), 'Versiones muestra Borrar este escrito');
        await js("document.querySelector('#pDel').click()");
        await sleep(300);
        check(await js("document.querySelector('#pDel').disabled && /papelera/.test(document.querySelector('#pDelNote').textContent) && /30 días/.test(document.querySelector('#pDelNote').textContent)"), 'primer toque: aviso claro y botón en espera');
        await shot('j-borrar-aviso');
        await js("document.querySelector('#pDel').click()");
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects')).some(p=>p.id==='p77')"), 'un doble clic rápido no borra');
        await js("document.querySelector('#pDelNo').click()");
        check(await js("document.querySelector('#pDel').textContent==='Borrar este escrito' && document.querySelector('#pDelNo').hidden"), 'No, dejarlo cancela');
        await js("document.querySelector('#pDel').click()");
        await sleep(1800);
        await js("document.querySelector('#pDel').click()");
        check(await until("document.querySelector('#library').classList.contains('on')", 6000), 'después de borrar vuelve a la biblioteca');
        await sleep(1500);
        check(await js("!JSON.parse(bcLS.getItem('grimorio.v1.projects')).some(p=>p.id==='p77') && bcLS.getItem('grimorio.v1.ver.p77')===null"), 'el escrito sale del estante');
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects')).some(p=>p.title==='Diario del dragón')"), 'los demás escritos siguen');
        check(await js("(t=>t.length===1&&t[0].kind==='esc'&&t[0].p.id==='p77'&&t[0].v.length===1)(JSON.parse(bcLS.getItem('bookscastle.v1.trash')))"), 'el escrito y sus versiones quedan en la papelera');
        check(await js("/Papelera \\(1\\)/.test(document.querySelector('#trashBtn').textContent)"), 'el botón Papelera muestra 1');
        await js("document.querySelector('#trashBtn').click()");
        check(await until("document.querySelector('#trashM').classList.contains('on') && document.querySelector('#trashL').innerText.includes('Borrador para borrar')", 6000), 'la papelera lista el escrito');
        await shot('k-papelera');
        await js("document.querySelector('#trashL [data-tr]').click()");
        await sleep(800);
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects')).some(p=>p.id==='p77') && JSON.parse(bcLS.getItem('grimorio.v1.ver.p77')).length===1 && JSON.parse(bcLS.getItem('bookscastle.v1.trash')).length===0"), 'Restaurar devuelve el escrito con sus versiones');
        // Otra vez a la papelera y borrar para siempre / to the trash again, then delete forever
        await js("document.querySelector('#trashM [data-close]').click()");
        await sleep(400);
        await js("bcTrashAdd({kind:'esc',title:'Borrador para borrar',p:JSON.parse(bcLS.getItem('grimorio.v1.projects')).find(p=>p.id==='p77'),v:JSON.parse(bcLS.getItem('grimorio.v1.ver.p77'))});bcLS.setItem('grimorio.v1.projects',JSON.stringify(JSON.parse(bcLS.getItem('grimorio.v1.projects')).filter(p=>p.id!=='p77')));bcLS.removeItem('grimorio.v1.ver.p77');bcVault.flush()");
        await js("document.querySelector('#trashBtn').click()");
        await sleep(600);
        await js("document.querySelector('#trashL [data-tk]').click()");
        await sleep(200);
        check(await js("JSON.parse(bcLS.getItem('bookscastle.v1.trash')).length===1 && /otra vez|again/.test(document.querySelector('#trashL [data-tk]').textContent)"), 'Borrar para siempre pide un segundo toque');
        await js("document.querySelector('#trashL [data-tk]').click()");
        await sleep(800);
        check(await js("JSON.parse(bcLS.getItem('bookscastle.v1.trash')).length===0 && !JSON.parse(bcLS.getItem('grimorio.v1.projects')).some(p=>p.id==='p77')"), 'el segundo toque lo borra para siempre');
        await js("bcVault.flush()");
        await sleep(600);
        check(items() === before, `en disco: sale el archivo de las versiones y entra el de la papelera (${before} → ${items()})`);
        await js("document.querySelector('#trashM [data-close]').click()");
        // Un libro quitado va a la papelera / a removed book goes to the trash
        const bookId = await js("JSON.parse(bcLS.getItem('bookscastle.v1.reads'))[0].id");
        await js("document.querySelector('#tabLib').click()");
        await until(`!!document.querySelector('#libHits .hit.book[data-id="${bookId}"]')`, 8000);
        await js(`document.querySelector('#libHits .hit.book[data-id="${bookId}"]').click()`);
        check(await until("!document.querySelector('#readV').hidden", 10000), 'abre el libro para quitarlo');
        await sleep(1500);
        await js("document.querySelector('#rLs').click()");
        await until("!!document.querySelector('#rDel')", 5000);
        await js("document.querySelector('#rDel').click()");
        await sleep(200);
        await js("document.querySelector('#rDel').click()");
        await sleep(1500);
        check(await js(`!JSON.parse(bcLS.getItem('bookscastle.v1.reads')).some(r=>r.id==='${bookId}') && JSON.parse(bcLS.getItem('bookscastle.v1.trash'))[0].rec.id==='${bookId}'`), 'el libro quitado va a la papelera');
        check(await js(`bcVault.bookGet('${bookId}').then(b=>!!b)`), 'el archivo del libro sigue guardado mientras está en la papelera');
        await js("document.querySelector('#trashBtn').click()");
        await sleep(600);
        await js("document.querySelector('#trashL [data-tr]').click()");
        await sleep(800);
        check(await js(`JSON.parse(bcLS.getItem('bookscastle.v1.reads')).some(r=>r.id==='${bookId}')`), 'Restaurar devuelve el libro al estante');
        await js("document.querySelector('#trashM [data-close]').click()");
        // Lo de más de 30 días se borra solo / older than 30 days is purged
        await js("bcLS.setItem('bookscastle.v1.trash',JSON.stringify([{tid:'tviejo',kind:'esc',at:Date.now()-31*864e5,title:'Muy viejo',p:{id:'pv',title:'Muy viejo',text:'x'},v:null},{tid:'tnuevo',kind:'esc',at:Date.now()-2*864e5,title:'Reciente',p:{id:'pn',title:'Reciente',text:'y'},v:null}]));bcVault.flush()");
        await js("document.querySelector('#tabEsc').click()");
        await sleep(400);
        await js("document.querySelector('#lockBtn').click()");
        await sleep(5000);
        check(await unlock(), 'abre otra vez');
        check(await js("!JSON.parse(bcLS.getItem('grimorio.v1.projects')).some(p=>p.id==='p77')"), 'el escrito borrado no vuelve al abrir');
        check(await until("(t=>t.length===1&&t[0].tid==='tnuevo')(JSON.parse(bcLS.getItem('bookscastle.v1.trash')))", 6000), 'al abrir se borra lo que lleva más de 30 días en la papelera');
        await js("bcLS.setItem('bookscastle.v1.trash','[]');bcVault.flush()");
        wc.focus();
        wc.sendInputEvent({ type: 'keyDown', keyCode: 'F1' });
        wc.sendInputEvent({ type: 'keyUp', keyCode: 'F1' });
        await sleep(1200);
        await js("const q=document.querySelector('#gdQ');q.value='borrar';q.dispatchEvent(new Event('input',{bubbles:true}))");
        await sleep(900);
        check(await js("document.querySelector('#guide').innerText.includes('Borrar un escrito') && document.querySelector('#guide').innerText.includes('Quitar un libro del estante') && document.querySelector('#guide').innerText.includes('La papelera')"), 'la guía encuentra Borrar un escrito, Quitar un libro y La papelera');
        await shot('l-guia-borrar');
      } else if (STEP === '6') {
        // Comodidades / comforts
        const unlock = async pw => {
          await js(`document.querySelector('#pw').value=${JSON.stringify(pw)};document.querySelector('#unlock').requestSubmit()`);
          return until("document.querySelector('#library').classList.contains('on')", 15000);
        };
        const key = (k, mods) => { wc.sendInputEvent({ type: 'keyDown', keyCode: k, modifiers: mods || [] }); wc.sendInputEvent({ type: 'keyUp', keyCode: k, modifiers: mods || [] }); };
        // Recordatorio: 8 días sin copia / reminder: 8 days without a backup
        await js("(p=>{p.bkStart=Date.now()-8*864e5;delete p.bkLast;delete p.bkSnooze;p.bkRemind=true;bcLS.setItem('grimorio.v1.prefs',JSON.stringify(p));setTimeout(()=>location.reload(),300)})(JSON.parse(bcLS.getItem('grimorio.v1.prefs')||'{}'))");
        await sleep(6000);
        await js("document.querySelector('#welcome.on #welGo') && document.querySelector('#welGo').click()");
        await sleep(1000);
        check(await unlock('clave-nueva-2'), 'abre para la prueba 6');
        check(await until("!!document.querySelector('#bxRem')", 8000), 'después de 7 días sin copia aparece el recordatorio');
        await shot('m-recordatorio');
        await js("document.querySelector('#bxRem [data-rm=later]').click()");
        await sleep(300);
        check(await js("!document.querySelector('#bxRem') && JSON.parse(bcLS.getItem('grimorio.v1.prefs')).bkSnooze>Date.now()-60000"), 'En una semana lo esconde y lo pospone');
        // Abrir el escrito / open the writing
        await js("document.querySelector('#tabEsc').click()");
        await sleep(600);
        await js("document.querySelector('#libHits .hit.book').click()");
        check(await until("document.querySelector('#desk').classList.contains('on')", 8000), 'abre un escrito');
        await sleep(1800);
        await js("{const t=document.querySelector('#txt');t.focus();t.setSelectionRange(0,0);t.value='Capítulo 1\\nuno dos uno tres Uno. Esta es una prueva sencilla.\\nCapítulo 2\\nOtro <texto> & más.';t.dispatchEvent(new Event('input',{bubbles:true}));t.setSelectionRange(0,0)}");
        await sleep(300);
        // Buscar y reemplazar / find and replace
        wc.focus();
        key('F', ['control']);
        check(await until("!document.querySelector('#frBox').hidden && document.activeElement.id==='frQ'", 4000), 'Ctrl+F abre Buscar');
        await js("{const q=document.querySelector('#frQ');q.value='uno';q.dispatchEvent(new Event('input',{bubbles:true}))}");
        await sleep(300);
        check(await js("document.querySelector('#frN').textContent==='1 de 3' && document.querySelectorAll('#spBack .m-find,#spBack .m-findcur').length===3"), 'cuenta y marca 3 coincidencias');
        await js("{const c=document.querySelector('#frCase');c.checked=true;c.dispatchEvent(new Event('change'))}");
        await sleep(200);
        check(await js("/de 2$/.test(document.querySelector('#frN').textContent)"), 'Distinguir mayúsculas deja 2');
        await js("{const c=document.querySelector('#frCase');c.checked=false;c.dispatchEvent(new Event('change'))}");
        await shot('n-buscar');
        await js("document.querySelector('#txt').focus()");
        key('H', ['control']);
        check(await until("!document.querySelector('#frRep').hidden", 3000), 'Ctrl+H abre Reemplazar');
        await js("document.querySelector('#frR').value='UNO';document.querySelector('#frAll').click()");
        await sleep(300);
        check(await js("document.querySelector('#txt').value.startsWith('Capítulo 1\\nUNO dos UNO tres UNO.')"), 'Reemplazar todo cambia las 3');
        await js("document.querySelector('#txt').focus();document.execCommand('undo')");
        await sleep(300);
        check(await js("document.querySelector('#txt').value.startsWith('Capítulo 1\\nuno dos uno tres Uno.')"), 'Ctrl+Z deshace el reemplazo');
        await js("document.querySelector('#frQ').value='dos';document.querySelector('#frQ').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#frR').value='DOS';document.querySelector('#frOne').click()");
        await sleep(200);
        check(await js("document.querySelector('#txt').value.includes('uno DOS uno')"), 'Reemplazar cambia una');
        await js("document.querySelector('#frQ').focus()");
        key('Escape');
        check(await until("document.querySelector('#frBox').hidden && document.querySelector('#desk').classList.contains('on')", 3000), 'Esc cierra Buscar sin salir del escritorio');
        // Corrector / spellcheck
        await js("document.querySelector('#spBtn').click()");
        await sleep(300);
        check(await js("!document.querySelector('#spPop').hidden && document.querySelectorAll('#spPop [data-sp]').length===4"), 'el menú del corrector muestra 4 opciones');
        await js("document.querySelector('#spPop [data-sp=es]').click()");
        check(await until("[...document.querySelectorAll('#spBack .m-sp')].some(m=>m.textContent==='prueva')", 12000), 'el corrector en español subraya «prueva» sin internet');
        check(await js("![...document.querySelectorAll('#spBack .m-sp')].some(m=>/^(uno|dos|esta|sencilla|Capítulo|Otro|texto|más)$/i.test(m.textContent))"), 'no marca palabras correctas ni con mayúscula');
        await shot('o-corrector');
        await js("(()=>{const m=[...document.querySelectorAll('#spBack .m-sp')].find(m=>m.textContent==='prueva');const r=m.getClientRects()[0];document.querySelector('#txt').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2}))})()");
        check(await until("!document.querySelector('#spSug').hidden && !!document.querySelector('#spSug [data-rep=prueba]')", 8000), 'clic derecho sugiere «prueba»');
        await shot('p-sugerencias');
        await js("document.querySelector('#spSug [data-rep=prueba]').click()");
        await sleep(400);
        check(await js("document.querySelector('#txt').value.includes('una prueba sencilla')"), 'elegir la sugerencia corrige la palabra');
        await js("document.querySelector('#spBtn').click()");await sleep(200);await js("document.querySelector('#spPop [data-sp=en]').click()");
        await js("{const t=document.querySelector('#txt');t.value=t.value+'\\nThe quick brwn fox.';t.dispatchEvent(new Event('input',{bubbles:true}))}");
        check(await until("[...document.querySelectorAll('#spBack .m-sp')].some(m=>m.textContent==='brwn')", 12000), 'el corrector en inglés subraya «brwn»');
        await js("document.querySelector('#spBtn').click()");await sleep(200);await js("document.querySelector('#spPop [data-sp=off]').click()");
        await sleep(300);
        check(await js("document.querySelectorAll('#spBack .m-sp').length===0"), 'Apagado quita las marcas');
        await js("document.querySelector('#saveBtn').click()");
        await sleep(500);
        // Word
        await js("document.querySelector('#toLib').click()");
        await until("document.querySelector('#library').classList.contains('on')", 6000);
        await sleep(1200);
        await js("document.querySelector('#expBtn').click()");
        await sleep(600);
        check(await js("!!document.querySelector('#eFmt [data-f=docx]')"), 'Exportar ofrece Word (.docx)');
        await js("document.querySelector('#eFmt [data-f=docx]').click()");
        await sleep(200);
        await js("document.querySelector('#eGo').click()");
        check(await until("/Listo|Done/.test(document.querySelector('#eErr').textContent)", 15000), 'exportar a Word');
        const docx = SAVED.find(f => f.endsWith('.docx'));
        const db = docx && fs.readFileSync(docx);
        check(!!db && db.subarray(0, 2).toString() === 'PK' && db.includes('word/document.xml') && db.includes('w:val="Heading1"') && db.includes('&lt;texto&gt; &amp; m'), 'el .docx es un zip de Word con capítulos como títulos');
        if (docx) fs.copyFileSync(docx, '/tmp/bc-e2e-test.docx');
        await js("document.querySelector('#eCancel').click()");
        // Copia desde la pestaña Escritos con libros / backup from Writings tab keeps books
        await js("document.querySelector('#tabEsc').click()");
        await sleep(500);
        SAVED.length = 0;
        await js("document.querySelector('#bkBtn').click()");
        await sleep(500);
        check(await js("!!document.querySelector('#bkRem') && document.querySelector('#bkRem').checked"), 'la copia tiene la casilla Recordarme cada semana');
        await js("document.querySelector('#bkP1').value='copia-segura-2';document.querySelector('#bkP2').value='copia-segura-2';document.querySelector('#bkGo').click()");
        check(await until("/Listo|Done/.test(document.querySelector('#bkErr').textContent)", 20000), 'guarda una copia desde Escritos');
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.prefs')).bkLast>Date.now()-60000"), 'guardar la copia reinicia el recordatorio');
        const bk = SAVED.find(f => f.endsWith('.bcastle'));
        const bkBytes = bk && fs.readFileSync(bk);
        await js("document.querySelector('#bkSeg [data-b=load]').click()");
        await sleep(300);
        await js(`(()=>{const f=new File([Uint8Array.from(atob('${bkBytes ? bkBytes.toString('base64') : ''}'),c=>c.charCodeAt(0))],'copia.bcastle');const dt=new DataTransfer();dt.items.add(f);
          const i=document.querySelector('#bkIn');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        await sleep(800);
        await js("document.querySelector('#bkP3').value='copia-segura-2';document.querySelector('#bkGo').click()");
        await until("!document.querySelector('#bkSum').hidden", 20000);
        await js("document.querySelector('#bkGo').click()");
        await sleep(6000);
        check(await js("bcVault.bookGet(JSON.parse(bcLS.getItem('bookscastle.v1.reads'))[0].id).then(b=>b&&b.byteLength>500)"), 'una copia hecha desde Escritos también trae los libros');
        // Cambiar la contraseña / change password
        await until("document.querySelector('#library').classList.contains('on')", 8000);
        await js("document.querySelector('.modal.on [data-close]') && document.querySelector('.modal.on [data-close]').click()");
        await sleep(400);
        await js("document.querySelector('#cpwBtn').click()");
        check(await until("document.querySelector('#cpwM').classList.contains('on')", 3000), 'abre Cambiar la contraseña');
        await shot('q-cambiar-clave');
        await js("document.querySelector('#cpOld').value='mala-mala';document.querySelector('#cpNew').value='clave-nueva-3';document.querySelector('#cpNew2').value='clave-nueva-3';document.querySelector('#cpGo').click()");
        check(await until("/actual|current/.test(document.querySelector('#cpErr').textContent)", 15000), 'sin la contraseña actual no cambia');
        await sleep(1500);
        await js("document.querySelector('#cpOld').value='clave-nueva-2';document.querySelector('#cpNew').value='clave-nueva-3';document.querySelector('#cpNew2').value='otra';document.querySelector('#cpGo').click()");
        check(await js("/no coinciden|don't match/.test(document.querySelector('#cpErr').textContent)"), 'avisa si las nuevas no coinciden');
        await js("document.querySelector('#cpNew2').value='clave-nueva-3';document.querySelector('#cpGo').click()");
        check(await until("!document.querySelector('#cpwM').classList.contains('on') && /recuperación sigue igual/.test(document.querySelector('#toast').textContent)", 20000), 'cambia la contraseña y dice que el código sigue igual');
        await js("document.querySelector('#lockBtn').click()");
        await sleep(5000);
        await js("document.querySelector('#pw').value='clave-nueva-2';document.querySelector('#unlock').requestSubmit()");
        await sleep(3500);
        check(await js("!document.querySelector('#library').classList.contains('on')"), 'la contraseña vieja ya no abre');
        await sleep(2500);
        check(await unlock('clave-nueva-3'), 'la contraseña nueva abre');
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects'))[0].title==='Diario del dragón'"), 'los escritos siguen después del cambio');
        await js("document.querySelector('#lockBtn').click()");
        await sleep(5000);
        const code2 = fs.readFileSync(path.join(process.env.BC_DATA, 'code-for-test-2.txt'), 'utf8');
        await js("document.querySelector('#recBtn').click()");
        await js(`document.querySelector('#rcIn').value=${JSON.stringify(code2)};document.querySelector('#rcPw').value='clave-nueva-4';document.querySelector('#rcGo').click()`);
        check(await until("document.querySelector('#codeM').classList.contains('on')", 15000), 'el código de recuperación sigue sirviendo después del cambio');
      } else if (STEP === '3') {
        const code = fs.readFileSync(path.join(process.env.BC_DATA, 'code-for-test.txt'), 'utf8');
        await js("document.querySelector('#recBtn').click()");
        await js(`document.querySelector('#rcIn').value=${JSON.stringify(code)};document.querySelector('#rcPw').value='clave-nueva-2';document.querySelector('#rcGo').click()`);
        check(await until("document.querySelector('#codeM').classList.contains('on')", 15000), 'el código cambia la contraseña y da otro');
        const c2 = await js("document.querySelector('#codeV').textContent");
        check(c2 !== code, 'el código nuevo es distinto');
        fs.writeFileSync(path.join(process.env.BC_DATA, 'code-for-test-2.txt'), c2);
        await js("document.querySelector('#codeOk').click()");
        await js("document.querySelector('#pw').value='clave-nueva-2';document.querySelector('#unlock').requestSubmit()");
        check(await until("document.querySelector('#library').classList.contains('on')", 15000), 'la contraseña nueva abre');
        check(await js("JSON.parse(bcLS.getItem('grimorio.v1.projects'))[0].title==='Diario del dragón'"), 'los escritos siguen después del cambio');
        await sleep(1500);
        await shot('g-tras-cambio');
      }
    } catch (e) {
      log('error', e && e.stack);
      fails++;
    }
    log(fails ? `${fails} fallas` : 'todo bien');
    app.exit(fails ? 1 : 0);
  });
});
