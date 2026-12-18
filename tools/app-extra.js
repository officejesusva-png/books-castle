/* ================= Books' Castle · comodidades / comforts ================= */
/* Papelera, buscar y reemplazar, cambiar contraseña, corrector sin internet, Word y recordatorio de copia.
   Trash, find and replace, change password, offline spellcheck, Word export and backup reminder.
   Va dentro del bloque del prototipo, después de app-patch.js. Lives inside the prototype's block. */
const BX={T:(es,en)=>BCEN?en:es,day:864e5};
function bxPrefs(){store.set('grimorio.v1.prefs',prefs)}
function bxEl(html){const d=document.createElement('div');d.innerHTML=html.trim();return d.firstElementChild}
const BX_X='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
document.head.appendChild(bxEl(`<style>
#spBack{position:absolute;inset:0;color:transparent;pointer-events:none}
#spBack mark{color:transparent;background:none}
#spBack .m-sp{text-decoration:underline wavy #d0402e;text-decoration-skip-ink:none;text-underline-offset:4px;text-decoration-thickness:1.5px}
#spBack .m-find{background:rgba(242,190,74,.38);border-radius:2px}
#spBack .m-findcur{background:rgba(242,150,40,.75);outline:2px solid #b4471f;border-radius:2px}
.bxPop{position:fixed;z-index:80;max-width:min(320px,calc(100vw - 16px));background:var(--panel);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:3px;padding:10px;min-width:210px;box-shadow:var(--shadow);color:var(--text)}
.bxPop h6{margin:0 0 8px;font:600 12px var(--f-code);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.bxPop button{display:block;width:100%;text-align:left;background:none;border:0;color:var(--text);padding:8px 10px;font:14px var(--f-ui);min-height:36px}
.bxPop button:hover,.bxPop button:focus-visible{background:rgba(242,165,74,.14);outline:none}
.bxPop button[aria-pressed=true]{color:var(--fire)}.bxPop button[aria-pressed=true]::before{content:'> '}
.bxPop .sep{border-top:1px dashed var(--line);margin:6px 0}
.bxPop .mut{color:var(--muted);font-size:13px;padding:6px 10px}
#frBox{position:fixed;right:22px;top:66px;z-index:60;background:var(--panel);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:3px;padding:12px;width:min(430px,calc(100vw - 30px));box-shadow:var(--shadow);color:var(--text);font:14px var(--f-ui)}
#frBox .frRow{display:flex;gap:6px;align-items:center;margin-bottom:8px}
#frBox input[type=text]{flex:1;min-width:0;min-height:38px;font:15px var(--f-ui);padding:6px 9px;border:0;border-bottom:1px dashed var(--fire);background:rgba(0,0,0,.25);color:inherit;outline:none}
#frBox .ib{min-height:36px;min-width:36px;padding:0 6px}
#frBox #frN{font:13px var(--f-code);color:var(--muted);min-width:62px;text-align:center}
#frBox .frFoot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
#frBox label{font-size:13px;color:var(--muted);display:flex;gap:6px;align-items:center}
#frBox .btn{width:auto;margin:0;padding:8px 6px;min-height:36px}
#trashM .card{width:min(620px,100%)}
#trashM .tl{max-height:52vh;overflow:auto;margin:6px 0 10px}
#trashM .ti{display:flex;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px dashed var(--line);padding:10px 2px;flex-wrap:wrap}
#trashM .ti b{display:block;font-weight:600}#trashM .ti small{color:var(--muted);font-size:13px}
#trashM .ti .acts{display:flex;gap:10px}
#trashM .btn{width:auto;margin:0;padding:8px 6px;min-height:36px}
.btn.del{color:#e0705c}
#bxRem{position:absolute;left:50%;top:52px;transform:translateX(-50%);z-index:4;background:var(--panel);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:3px;padding:12px 16px;width:min(680px,calc(100vw - 30px));box-shadow:var(--shadow);color:var(--text);font:14px/1.45 var(--f-ui)}
#bxRem p{margin:0 0 6px}#bxRem .acts{display:flex;gap:2px 16px;flex-wrap:wrap;align-items:center}#bxRem .btn{width:auto;margin:0;padding:6px 4px;min-height:34px}
#cpwBtn{display:block;margin-top:6px}
.bkRemOpt{display:flex!important;gap:8px;align-items:center;font-weight:400!important;font-size:14px;color:var(--muted)}
</style>`));

/* ---------------- papelera / trash ---------------- */
const BXTK='bookscastle.v1.trash',BXTD=30;
function bxTrash(){const t=store.get(BXTK,[]);return Array.isArray(t)?t:[]}
function bxTrashSave(t){store.set(BXTK,t)}
function bxLeft(it){return Math.max(0,BXTD-Math.floor((Date.now()-it.at)/BX.day))}
function bcBookRecs(){const out=(READS||[]).slice();bxTrash().forEach(it=>{if(it.kind==='lib'&&it.rec&&!out.some(r=>r.id===it.rec.id))out.push(it.rec)});return out}
function bcTrashAdd(it){if(!it)return;const t=bxTrash();t.unshift(Object.assign({tid:'t'+Date.now()+Math.floor(Math.random()*1e4),at:Date.now()},it));bxTrashSave(t);bxTrashCount()}
async function bxPurgeOne(it){if(it.kind==='lib'&&it.rec&&!(READS||[]).some(r=>r.id===it.rec.id)){try{await BDB.del(it.rec.id)}catch(e){}}}
async function bxTrashPurge(){const t=bxTrash(),keep=[],gone=[];t.forEach(it=>(Date.now()-it.at>BXTD*BX.day?gone:keep).push(it));
  if(!gone.length)return 0;bxTrashSave(keep);for(const it of gone)await bxPurgeOne(it);try{BCV.flush()}catch(e){}bxTrashCount();return gone.length}
function bxLibRefresh(){try{renderLibrary()}catch(e){}try{if(scene==='library'){setScene('library',RM?1:700);syncLibBar()}}catch(e){}}
function bxTrashRestore(tid){const t=bxTrash(),it=t.find(x=>x.tid===tid);if(!it)return;
  if(it.kind==='esc'&&it.p){const p=Object.assign({},it.p);if(projects.some(q=>q.id===p.id))p.id='p'+Date.now();p.updated=Date.now();
    projects.unshift(p);persist();if(Array.isArray(it.v)&&it.v.length){bcLS.setItem(VK(p.id),JSON.stringify(it.v));try{delete vCache[p.id]}catch(e){}}}
  else if(it.kind==='lib'&&it.rec){if(!READS.some(r=>r.id===it.rec.id))READS.unshift(it.rec);saveReads()}
  bxTrashSave(t.filter(x=>x.tid!==tid));try{BCV.flush()}catch(e){}bxLibRefresh();bxTrashCount();snd.page&&snd.page();
  toast(it.kind==='esc'?BX.T(`«${it.title}» volvió a Escritos.`,`"${it.title}" is back in Writings.`):BX.T(`«${it.title}» volvió a Libros.`,`"${it.title}" is back in Books.`))}
async function bxTrashKill(tid){const t=bxTrash(),it=t.find(x=>x.tid===tid);if(!it)return;bxTrashSave(t.filter(x=>x.tid!==tid));await bxPurgeOne(it);try{BCV.flush()}catch(e){}bxTrashCount();
  toast(BX.T(`«${it.title}» se borró para siempre.`,`"${it.title}" was deleted forever.`))}
async function bxTrashEmpty(){const t=bxTrash();bxTrashSave([]);for(const it of t)await bxPurgeOne(it);try{BCV.flush()}catch(e){}bxTrashCount();
  toast(BX.T('Vaciaste la papelera. Lo que había se borró para siempre.','You emptied the trash. What was in it was deleted forever.'))}
let bxSure=null,bxSureT=null;
function bxTrashDraw(){const t=bxTrash(),L=$('#trashL');
  L.innerHTML=t.length?t.map(it=>{const d=bxLeft(it),k=it.kind==='esc'?BX.T('Escrito','Writing'):BX.T('Libro','Book'),sure=bxSure===it.tid;
    return `<div class="ti"><div><b class="nocap">${esc(it.title||'')}</b><small>${k} · ${BX.T(`se borra en ${d} ${d===1?'día':'días'}`,`deleted in ${d} ${d===1?'day':'days'}`)}</small></div>
      <div class="acts"><button type="button" class="btn main" data-tr="${esc(it.tid)}">${BX.T('Restaurar','Restore')}</button><button type="button" class="btn del" data-tk="${esc(it.tid)}">${sure?BX.T('¿Seguro? Toca otra vez','Sure? Tap again'):BX.T('Borrar para siempre','Delete forever')}</button></div></div>`}).join('')
    :`<p class="cdt">${BX.T('La papelera está vacía.','The trash is empty.')}</p>`;
  const e=$('#trashE');e.hidden=!t.length;e.textContent=bxSure==='*'?BX.T('¿Seguro? Toca otra vez para vaciarla','Sure? Tap again to empty it'):BX.T('Vaciar la papelera','Empty the trash')}
function bxSureSet(v){bxSure=v;clearTimeout(bxSureT);if(v)bxSureT=setTimeout(()=>{bxSure=null;if($('#trashM').classList.contains('on'))bxTrashDraw()},4000);bxTrashDraw()}
async function bxTrashOpen(){await bxTrashPurge();bxSure=null;bxTrashDraw();$('#trashM').classList.add('on');setTimeout(()=>{const b=$('#trashM [data-tr]')||$('#trashM [data-close]');if(b)b.focus()},40)}
function bxTrashCount(){const b=$('#trashBtn');if(!b)return;const n=bxTrash().length;b.textContent=BX.T('Papelera','Trash')+(n?` (${n})`:'')}
document.body.appendChild(bxEl(`<div class="modal" id="trashM" role="dialog" aria-modal="true" aria-labelledby="trashH"><div class="card"><div class="mh"><h3 id="trashH">${BX.T('papelera','trash')}</h3><button type="button" class="ib" data-close title="${BX.T('Cerrar (Esc)','Close (Esc)')}">${BX_X}</button></div>
  <p class="cdt">${BX.T('Lo que borras se queda aquí 30 días, cifrado como todo lo demás. Después se borra para siempre.','What you delete stays here for 30 days, encrypted like everything else. Then it is deleted forever.')}</p>
  <div class="tl" id="trashL"></div>
  <div class="row"><button type="button" class="btn del" id="trashE"></button><button type="button" class="btn" data-close>${BX.T('Cerrar','Close')}</button></div></div></div>`));
$('#trashL').addEventListener('click',async e=>{const r=e.target.closest('[data-tr]');if(r){bxTrashRestore(r.dataset.tr);bxSure=null;bxTrashDraw();return}
  const k=e.target.closest('[data-tk]');if(k){if(bxSure!==k.dataset.tk){bxSureSet(k.dataset.tk);return}bxSure=null;await bxTrashKill(k.dataset.tk);bxTrashDraw()}});
$('#trashE').onclick=async()=>{if(bxSure!=='*'){bxSureSet('*');return}bxSure=null;await bxTrashEmpty();bxTrashDraw()};
{const tools=$('#library .tools');if(tools){const b=bxEl(`<button class="btn" id="trashBtn" title="${BX.T('Lo que borraste, durante 30 días','What you deleted, for 30 days')}">${BX.T('Papelera','Trash')}</button>`);tools.appendChild(b);b.onclick=bxTrashOpen}}
/* borrar un escrito ahora lo manda a la papelera / deleting a writing now sends it to the trash */
bcDelDraw=function(){const b=$('#pDel'),n=$('#pDelNote'),no=$('#pDelNo'),box=$('#pDelBox');if(!b)return;const t=cur?cur.title:'';
  box.classList.toggle('sure',bcDelStep>0);no.textContent=BX.T('No, dejarlo','No, keep it');
  if(!bcDelStep){b.textContent=BX.T('Borrar este escrito','Delete this writing');b.disabled=false;no.hidden=true;
    n.textContent=BX.T('Si ya no quieres este escrito, puedes mandarlo a la papelera.','If you no longer want this writing, you can send it to the trash.');return}
  b.textContent=BX.T('Sí, a la papelera','Yes, to the trash');no.hidden=false;
  n.textContent=BX.T(`«${t}» irá a la papelera con sus versiones y personajes. Puedes restaurarlo durante 30 días; después se borra para siempre.`,
    `"${t}" will go to the trash with its versions and characters. You can restore it for 30 days; after that it is deleted forever.`)};
bcDelete=function(){if(!cur)return;save(false);const id=cur.id,t=cur.title,p=projects.find(q=>q.id===id);let v=null;try{v=store.get(VK(id),null)}catch(e){}
  bcTrashAdd({kind:'esc',title:t,p:JSON.parse(JSON.stringify(p||cur)),v});
  projects=projects.filter(q=>q.id!==id);persist();try{bcLS.removeItem(VK(id))}catch(e){}try{delete vCache[id]}catch(e){}
  cur=null;bcDelReset();$('#verM').classList.remove('on');bxFindClose();
  try{setFocus(false,true)}catch(e){}try{closePanel(true)}catch(e){}try{pv=null}catch(e){}try{BCV.flush()}catch(e){}
  show('library',900);renderLibrary();try{snd.page()}catch(e){}
  toast(BX.T(`«${t}» está en la papelera. Puedes restaurarlo durante 30 días.`,`"${t}" is in the trash. You can restore it for 30 days.`))};
bcDelDraw();

/* ---------------- capa de marcas: corrector y búsqueda / mark layer: spelling and search ---------------- */
const spBack=document.createElement('div');spBack.id='spBack';spBack.setAttribute('aria-hidden','true');$('#ed').insertBefore(spBack,txt);
const WRE=/\p{L}[\p{L}\p{M}'’]*\p{L}|\p{L}/gu;
let spBad=new Set(),spCache=new Map(),spKey='',spT=null,spSeq=0,spWorker=null,spWait=new Map(),spExtra=new Set(store.get('bookscastle.v1.spellwords',[])||[]);
function spMode(){const m=prefs.spell;return m==='off'||m==='es'||m==='en'||m==='both'?m:(BCEN?'en':'es')}
function spLangs(){const m=spMode();return m==='off'?[]:m==='both'?['es','en']:[m]}
function spW(){if(!spWorker){spWorker=new Worker('spell-worker.js');spWorker.onmessage=e=>{const m=e.data||{},f=spWait.get(m.id);if(f){spWait.delete(m.id);f(m)}};spWorker.postMessage({type:'words',words:[...spExtra]})}return spWorker}
function spAsk(msg){return new Promise(res=>{const id=++spSeq;spWait.set(id,res);spW().postMessage(Object.assign({id},msg))})}
function spSkip(w){return w.length<2||/\p{Lu}/u.test(w)||spExtra.has(w.toLowerCase())}
let fr={on:false,q:'',cs:false,list:[],i:-1};
function bxPaint(scroll){if(!$('#desk').classList.contains('on')||!cur){spBack.innerHTML='';return}
  const t=txt.value,segs=[];
  if(fr.on&&fr.list.length)fr.list.forEach((m,k)=>segs.push({s:m[0],e:m[1],c:k===fr.i?'m-findcur':'m-find'}));
  if(spLangs().length&&spBad.size){WRE.lastIndex=0;let m;while((m=WRE.exec(t))){const w=m[0].replace(/['’]+$/,'');if(spBad.has(w))segs.push({s:m.index,e:m.index+w.length,c:'m-sp',w})}}
  segs.sort((a,b)=>a.s-b.s||(a.c==='m-sp'?1:-1));let h='',p=0;
  for(const g of segs){if(g.s<p)continue;h+=esc(t.slice(p,g.s))+`<mark class="${g.c}"${g.w?` data-s="${g.s}"`:''}>${esc(t.slice(g.s,g.e))}</mark>`;p=g.e}
  h+=esc(t.slice(p))+'\n ';spBack.innerHTML=h;
  if(scroll){const c=spBack.querySelector('.m-findcur');if(c){const sc=$('#scroller'),r=c.getBoundingClientRect(),R=sc.getBoundingClientRect();
    if(r.top<R.top+60||r.bottom>R.bottom-60)sc.scrollTop+=r.top-R.top-R.height/3}}}
async function spCheck(){const langs=spLangs(),key=langs.join('+')+'|'+spExtra.size;if(key!==spKey){spKey=key;spCache=new Map()}
  if(!langs.length||!cur){spBad=new Set();bxPaint();return}
  const t=txt.value,words=new Set();WRE.lastIndex=0;let m;while((m=WRE.exec(t))){const w=m[0].replace(/['’]+$/,'');if(!spSkip(w))words.add(w)}
  const ask=[...words].filter(w=>!spCache.has(w));
  if(ask.length){const r=await spAsk({type:'check',langs,words:ask});if(r.type!=='check')return;const bad=new Set(r.bad);ask.forEach(w=>spCache.set(w,bad.has(w)))}
  if(spLangs().join('+')!==langs.join('+'))return;
  spBad=new Set([...words].filter(w=>spCache.get(w)));bxPaint()}
function spSoon(ms){clearTimeout(spT);spT=setTimeout(()=>spCheck().catch(()=>{}),ms==null?450:ms)}
txt.addEventListener('input',()=>{if(fr.on)frCompute(false);bxPaint();spSoon()});
{const _op=openProject;openProject=function(id){_op(id);spBad=new Set();bxFindClose();bxPaint();spSoon(150)}}
new ResizeObserver(()=>{}).observe(txt);
/* sugerencias con clic derecho / right-click suggestions */
const spPop=bxEl('<div class="bxPop" id="spSug" hidden role="menu"></div>');document.body.appendChild(spPop);
function spHide(){spPop.hidden=true}
function spAt(x,y){for(const m of spBack.querySelectorAll('mark.m-sp'))for(const r of m.getClientRects())if(x>=r.left-1&&x<=r.right+1&&y>=r.top-2&&y<=r.bottom+2)return m;return null}
function bxReplace(s,e,rep){txt.focus();txt.setSelectionRange(s,e);if(!document.execCommand('insertText',false,rep)){txt.setRangeText(rep,s,e,'end');txt.dispatchEvent(new Event('input',{bubbles:true}))}}
txt.addEventListener('contextmenu',async e=>{if(!spLangs().length)return;const m=spAt(e.clientX,e.clientY);if(!m)return;e.preventDefault();e.stopPropagation();
  const s=+m.dataset.s,w=m.textContent,x=e.clientX,y=e.clientY;
  const put=list=>{spPop.innerHTML=`<h6>${esc(w)}</h6>`+(list==null?`<div class="mut">${BX.T('Buscando…','Looking…')}</div>`:list.length?list.map(q=>`<button type="button" data-rep="${esc(q)}">${esc(q)}</button>`).join(''):`<div class="mut">${BX.T('Sin sugerencias','No suggestions')}</div>`)+
    `<div class="sep"></div><button type="button" data-add="1">${BX.T('Agregar al diccionario','Add to dictionary')}</button>`;
    spPop.hidden=false;const W=spPop.offsetWidth,H=spPop.offsetHeight;spPop.style.left=Math.min(x,innerWidth-W-8)+'px';spPop.style.top=Math.min(y+6,innerHeight-H-8)+'px'};
  put(null);spPop.dataset.s=s;spPop.dataset.w=w;const r=await spAsk({type:'suggest',langs:spLangs(),word:w});if(!spPop.hidden&&spPop.dataset.s==String(s))put(r.list||[]);const f=spPop.querySelector('button');if(f)f.focus()});
spPop.addEventListener('click',e=>{const s=+spPop.dataset.s,w=spPop.dataset.w;const b=e.target.closest('button');if(!b)return;spHide();
  if(b.dataset.add){spExtra.add(w.toLowerCase());store.set('bookscastle.v1.spellwords',[...spExtra]);spW().postMessage({type:'words',words:[...spExtra]});spBad.delete(w);bxPaint();spSoon(0);toast(BX.T(`Agregué «${w}» a tu diccionario.`,`I added "${w}" to your dictionary.`));return}
  if(txt.value.slice(s,s+w.length)===w)bxReplace(s,s+w.length,b.dataset.rep)});
addEventListener('pointerdown',e=>{if(!spPop.hidden&&!spPop.contains(e.target))spHide();if(!$('#spPop').hidden&&!$('#spPop').contains(e.target)&&!e.target.closest('#spBtn'))$('#spPop').hidden=true},true);
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!spPop.hidden){e.stopImmediatePropagation();spHide();txt.focus()}else if(!$('#spPop').hidden){e.stopImmediatePropagation();$('#spPop').hidden=true}}},true);
$('#scroller').addEventListener('scroll',spHide,{passive:true});
/* botón y menú del corrector / spellcheck button and menu */
{const ver=$('#verBtn');
  const sb=bxEl(`<button class="ib" id="spBtn" title="${BX.T('Corrector ortográfico','Spellcheck')}" aria-haspopup="true"><svg viewBox="0 0 24 24"><path d="M4 16l3-9 3 9M5 13h4M13 7h3a2 2 0 010 4h-3zM13 11h3.5a2 2 0 010 4H13zM14 19l2 2 4-5"/></svg><span class="hide-s hide-m">${BX.T('Ortografía','Spelling')}</span></button>`);
  const fb=bxEl(`<button class="ib" id="frBtn" title="${BX.T('Buscar y reemplazar (Ctrl+F)','Find and replace (Ctrl+F)')}"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/></svg><span class="hide-s hide-m">${BX.T('Buscar','Find')}</span></button>`);
  ver.after(sb);sb.after(fb);fb.onclick=()=>bxFindOpen(false)}
document.body.appendChild(bxEl('<div class="bxPop" id="spPop" hidden role="menu"></div>'));
function spPopDraw(){const m=spMode(),O=[['off',BX.T('Apagado','Off')],['es','Español'],['en','English'],['both',BX.T('Español e inglés','Spanish and English')]];
  $('#spPop').innerHTML=`<h6>${BX.T('Corrector ortográfico','Spellcheck')}</h6>`+O.map(([k,l])=>`<button type="button" data-sp="${k}" aria-pressed="${k===m}">${l}</button>`).join('')+`<div class="mut">${BX.T('Sin internet. Clic derecho en una palabra subrayada para ver sugerencias.','No internet. Right-click an underlined word for suggestions.')}</div>`}
function spSet(k){prefs.spell=k;bxPrefs();spPopDraw();spBad=new Set();bxPaint();spSoon(0);
  toast(k==='off'?BX.T('Corrector apagado.','Spellcheck off.'):BX.T('Corrector encendido: ','Spellcheck on: ')+({es:'español',en:'English',both:BX.T('español e inglés','Spanish and English')})[k]+'.')}
$('#spBtn').onclick=()=>{const p=$('#spPop');if(!p.hidden){p.hidden=true;return}spPopDraw();p.hidden=false;const r=$('#spBtn').getBoundingClientRect();p.style.left=Math.max(8,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';p.style.top=(r.bottom+8)+'px';const f=p.querySelector('[aria-pressed=true]');if(f)f.focus()};
$('#spPop').addEventListener('click',e=>{const b=e.target.closest('[data-sp]');if(b){spSet(b.dataset.sp);$('#spPop').hidden=true}});

/* ---------------- buscar y reemplazar / find and replace ---------------- */
document.body.appendChild(bxEl(`<div id="frBox" hidden role="search" aria-label="${BX.T('Buscar y reemplazar','Find and replace')}">
  <div class="frRow"><input type="text" id="frQ" placeholder="${BX.T('Buscar en el escrito','Find in the writing')}" aria-label="${BX.T('Buscar','Find')}" spellcheck="false"><span id="frN" aria-live="polite"></span>
    <button type="button" class="ib" id="frPrev" title="${BX.T('Anterior (Mayús+Enter)','Previous (Shift+Enter)')}"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="ib" id="frNext" title="${BX.T('Siguiente (Enter)','Next (Enter)')}"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button><button type="button" class="ib" id="frX" title="${BX.T('Cerrar (Esc)','Close (Esc)')}">${BX_X}</button></div>
  <div class="frRow" id="frRep" hidden><input type="text" id="frR" placeholder="${BX.T('Reemplazar con','Replace with')}" aria-label="${BX.T('Reemplazar con','Replace with')}" spellcheck="false"><button type="button" class="btn" id="frOne">${BX.T('Reemplazar','Replace')}</button><button type="button" class="btn main" id="frAll">${BX.T('Todo','All')}</button></div>
  <div class="frFoot"><label><input type="checkbox" id="frCase"> ${BX.T('Distinguir mayúsculas','Match case')}</label><button type="button" class="linkish" id="frTog">${BX.T('Reemplazar…','Replace…')}</button></div></div>`));
function frCompute(keepNear){const q=$('#frQ').value;fr.q=q;fr.cs=$('#frCase').checked;fr.list=[];
  if(q){const t=fr.cs?txt.value:txt.value.toLowerCase(),n=fr.cs?q:q.toLowerCase();let i=0;while((i=t.indexOf(n,i))>=0&&fr.list.length<5000){fr.list.push([i,i+n.length]);i+=n.length||1}}
  if(!fr.list.length)fr.i=-1;else if(keepNear!==false||fr.i<0||fr.i>=fr.list.length){const c=txt.selectionStart||0;let k=fr.list.findIndex(m=>m[0]>=c);fr.i=k<0?0:k}
  frCount()}
function frCount(){const n=fr.list.length;$('#frN').textContent=fr.q?(n?`${fr.i+1} ${BX.T('de','of')} ${n}`:BX.T('0 de 0','0 of 0')):'';$('#frN').style.color=fr.q&&!n?'#e0705c':''}
function frGo(d){if(!fr.list.length)return;fr.i=(fr.i+d+fr.list.length)%fr.list.length;frCount();bxPaint(true)}
function bxFindOpen(rep){if(!$('#desk').classList.contains('on')||!cur)return;try{spHide()}catch(e){}fr.on=true;$('#frBox').hidden=false;if(rep)$('#frRep').hidden=false;
  $('#frTog').textContent=$('#frRep').hidden?BX.T('Reemplazar…','Replace…'):BX.T('Solo buscar','Find only');
  const sel=txt.value.slice(txt.selectionStart,txt.selectionEnd);if(sel&&sel.length<80&&!sel.includes('\n'))$('#frQ').value=sel;
  frCompute();bxPaint(true);const q=$('#frQ');q.focus();q.select()}
function bxFindClose(){if(!fr.on)return;fr.on=false;fr.list=[];fr.i=-1;$('#frBox').hidden=true;bxPaint()}
$('#frQ').addEventListener('input',()=>{frCompute();bxPaint(true)});
$('#frCase').onchange=()=>{frCompute();bxPaint(true)};
$('#frNext').onclick=()=>frGo(1);$('#frPrev').onclick=()=>frGo(-1);
$('#frX').onclick=()=>{bxFindClose();txt.focus()};
$('#frTog').onclick=()=>{const r=$('#frRep');r.hidden=!r.hidden;$('#frTog').textContent=r.hidden?BX.T('Reemplazar…','Replace…'):BX.T('Solo buscar','Find only');if(!r.hidden)$('#frR').focus()};
$('#frOne').onclick=()=>{if(fr.i<0||!fr.list.length)return;const [s,e]=fr.list[fr.i],k=fr.i;bxReplace(s,e,$('#frR').value);frCompute(false);fr.i=fr.list.length?Math.min(k,fr.list.length-1):-1;frCount();bxPaint(true);$('#frR').focus()};
$('#frAll').onclick=()=>{if(!fr.list.length)return;const t=txt.value,rep=$('#frR').value;let o='',p=0;fr.list.forEach(([s,e])=>{o+=t.slice(p,s)+rep;p=e});o+=t.slice(p);const n=fr.list.length;
  bxReplace(0,t.length,o);frCompute(false);bxPaint();$('#frR').focus();
  toast(BX.T(`Reemplacé ${n} ${n===1?'vez':'veces'}. Con Ctrl+Z lo deshaces.`,`Replaced ${n} ${n===1?'time':'times'}. Ctrl+Z undoes it.`))};
['#frQ','#frR'].forEach(s=>$(s).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(s==='#frR'&&(e.ctrlKey||e.metaKey))$('#frAll').click();else if(s==='#frR')$('#frOne').click();else frGo(e.shiftKey?-1:1)}}));
addEventListener('keydown',e=>{const onDesk=$('#desk').classList.contains('on')&&!$('.modal.on')&&$('#readV').hidden;
  if(onDesk&&(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.code==='KeyF'||e.code==='KeyH')){e.preventDefault();e.stopImmediatePropagation();bxFindOpen(e.code==='KeyH');return}
  if(e.key==='Escape'&&fr.on&&$('#frBox').contains(document.activeElement)){e.preventDefault();e.stopImmediatePropagation();bxFindClose();txt.focus()}},true);
{const _tl=$('#toLib').onclick;$('#toLib').onclick=function(){bxFindClose();spBack.innerHTML='';return _tl.apply(this,arguments)}}

/* ---------------- cambiar la contraseña / change password ---------------- */
document.body.appendChild(bxEl(`<div class="modal" id="cpwM" role="dialog" aria-modal="true" aria-labelledby="cpwH"><div class="card"><div class="mh"><h3 id="cpwH">${BX.T('cambiar la contraseña','change the password')}</h3><button type="button" class="ib" data-close title="${BX.T('Cerrar (Esc)','Close (Esc)')}">${BX_X}</button></div>
  <p class="cdt">${BX.T('Necesitas la contraseña que usas ahora. Tu código de recuperación sigue siendo el mismo y sigue sirviendo.','You need the password you use now. Your recovery code stays the same and still works.')}</p>
  <label for="cpOld">${BX.T('Contraseña actual','Current password')}</label><input type="password" id="cpOld" autocomplete="current-password">
  <label for="cpNew">${BX.T('Contraseña nueva','New password')}</label><input type="password" id="cpNew" autocomplete="new-password">
  <label for="cpNew2">${BX.T('Repítela','Repeat it')}</label><input type="password" id="cpNew2" autocomplete="new-password">
  <div class="err" id="cpErr" role="status"></div>
  <div class="row"><button type="button" class="btn" data-close>${BX.T('Cerrar','Close')}</button><button type="button" class="btn main" id="cpGo">${BX.T('Cambiar la contraseña','Change the password')}</button></div></div></div>`));
function bxCpwOpen(){['#cpOld','#cpNew','#cpNew2'].forEach(s=>$(s).value='');$('#cpErr').textContent='';$('#cpwM').classList.add('on');setTimeout(()=>$('#cpOld').focus(),40)}
let cpBusy=false;
$('#cpGo').onclick=async()=>{if(cpBusy)return;const o=$('#cpOld').value,a=$('#cpNew').value,b=$('#cpNew2').value,er=$('#cpErr');
  if(!o){er.textContent=BX.T('Escribe tu contraseña actual.','Type your current password.');$('#cpOld').focus();return}
  if(a.length<6){er.textContent=BX.T('La contraseña nueva necesita al menos 6 caracteres.','The new password needs at least 6 characters.');$('#cpNew').focus();return}
  if(a!==b){er.textContent=BX.T('Las dos contraseñas nuevas no coinciden.','The two new passwords don\'t match.');$('#cpNew2').focus();return}
  if(a===o){er.textContent=BX.T('La contraseña nueva es igual a la actual.','The new password is the same as the current one.');$('#cpNew').focus();return}
  cpBusy=true;er.textContent=BX.T('Cambiando la cerradura…','Changing the lock…');let r=null;try{r=await BCV.changePw(o,a)}catch(e){}cpBusy=false;
  if(!r||!r.ok){er.textContent=r&&r.wait?bcWait(r.wait):BX.T('Esa no es tu contraseña actual.','That isn\'t your current password.');$('#cpOld').select();return}
  ['#cpOld','#cpNew','#cpNew2'].forEach(s=>$(s).value='');$('#cpwM').classList.remove('on');try{snd.chime()}catch(e){}
  toast(BX.T('Listo. Desde ahora las puertas se abren con tu contraseña nueva. Tu código de recuperación sigue igual.','Done. From now on the gates open with your new password. Your recovery code stays the same.'))};
['#cpOld','#cpNew','#cpNew2'].forEach(s=>$(s).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#cpGo').click()}}));
{const lb=$('#lockBtn');if(lb){const c=bxEl(`<button class="linkish" id="cpwBtn">${BX.T('Cambiar la contraseña','Change the password')}</button>`);lb.after(c);c.onclick=bxCpwOpen}}

/* ---------------- Word (.docx) sin internet / offline Word export ---------------- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function bxCrc(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function bxZip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1)),dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate());
  for(const [name,str] of files){const nb=enc.encode(name),data=enc.encode(str),crc=bxCrc(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nb.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nb,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+data.length}
  const cl=cen.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);
  const all=parts.concat(cen,[new Uint8Array(e.buffer)]),out=new Uint8Array(all.reduce((a,b)=>a+b.length,0));let p=0;all.forEach(b=>{out.set(b,p);p+=b.length});return out}
const xe=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function bxRun(t){return t.split('\t').map((s,i)=>(i?'<w:tab/>':'')+(s?`<w:t xml:space="preserve">${xe(s)}</w:t>`:'')).join('')}
function bxPara(t,style,brk){return `<w:p>${style||brk?`<w:pPr>${style?`<w:pStyle w:val="${style}"/>`:''}${brk?'<w:pageBreakBefore/>':''}</w:pPr>`:''}<w:r>${bxRun(t)}</w:r></w:p>`}
function bcDocx(p){const lang=BCEN?'en-US':'es-CO';let body=bxPara(p.title,'Title')+bxPara(p.kind||'','Subtitle'),first=true;
  (p.text||'').replace(/\r/g,'').split('\n').forEach(ln=>{if(isHead(ln)){body+=bxPara(ln.trim().replace(/^#+\s*/,''),'Heading1');first=false;return}if(!ln.trim())return;body+=bxPara(ln,null,first);first=false});
  const W='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',R='xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W} ${R}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const sty=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia" w:eastAsia="Georgia"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="${lang}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:firstLine="425"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Subtitle"/><w:qFormat/><w:pPr><w:spacing w:before="3600" w:after="240"/><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="56"/><w:szCs w:val="56"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pageBreakBefore/><w:spacing w:before="480" w:after="360"/><w:ind w:firstLine="0"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style></w:styles>`;
  const now=new Date().toISOString().replace(/\.\d+Z$/,'Z');
  return bxZip([
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['word/document.xml',doc],['word/styles.xml',sty],
    ['docProps/core.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(p.title)}</dc:title><dc:creator>Books' Castle</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created></cp:coreProperties>`]])}

/* ---------------- recordatorio de copia / backup reminder ---------------- */
document.body.addEventListener('change',e=>{if(e.target&&e.target.id==='bkRem'){prefs.bkRemind=e.target.checked;bxPrefs();if(prefs.bkRemind)prefs.bkSnooze=Date.now();bxPrefs()}});
{const bs=$('#bkSave');if(bs)bs.appendChild(bxEl(`<label class="bkRemOpt"><input type="checkbox" id="bkRem"> ${BX.T('Recordarme cada semana que guarde una copia','Remind me every week to save a backup')}</label>`))}
function bxRemSync(){const c=$('#bkRem');if(c)c.checked=prefs.bkRemind!==false}
$('#bkBtn').addEventListener('click',bxRemSync);
function bxRemHide(){const r=$('#bxRem');if(r)r.remove()}
function bxRemCheck(){bxRemSync();if(prefs.bkRemind===false||!BCV.unlocked())return;const now=Date.now();
  if(!prefs.bkStart){prefs.bkStart=now;bxPrefs();return}
  if(!(projects.length||(READS||[]).length))return;
  const base=Math.max(prefs.bkLast||0,prefs.bkStart||0,prefs.bkSnooze||0);if(now-base<7*BX.day||$('#bxRem'))return;
  const days=prefs.bkLast?Math.floor((now-prefs.bkLast)/BX.day):0;
  const r=bxEl(`<div id="bxRem" role="status"><p>${prefs.bkLast?BX.T(`Hace ${days} días que no guardas una copia de seguridad cifrada.`,`It's been ${days} days since your last encrypted backup.`):BX.T('Todavía no has guardado una copia de seguridad cifrada.','You haven\'t saved an encrypted backup yet.')} ${BX.T('Guárdala en una memoria USB por si algo le pasa a este computador.','Keep it on a USB stick in case something happens to this computer.')}</p>
    <div class="acts"><button type="button" class="btn main" data-rm="go">${BX.T('Guardar una copia ahora','Save a backup now')}</button><button type="button" class="btn" data-rm="later">${BX.T('En una semana','In a week')}</button><button type="button" class="btn" data-rm="off">${BX.T('No recordarme más','Don\'t remind me again')}</button></div></div>`);
  $('#library').appendChild(r);
  r.onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;const k=b.dataset.rm;bxRemHide();
    if(k==='go'){prefs.bkSnooze=Date.now();bxPrefs();$('#bkBtn').click()}
    else if(k==='later'){prefs.bkSnooze=Date.now();bxPrefs();toast(BX.T('Te lo recuerdo en una semana.','I\'ll remind you in a week.'))}
    else{prefs.bkRemind=false;bxPrefs();bxRemSync();toast(BX.T('No te lo recordaré más. Puedes volver a activarlo en Copia de seguridad.','I won\'t remind you again. You can turn it back on in Backup.'))}}}
addEventListener('bc-backup-saved',()=>{prefs.bkLast=Date.now();bxPrefs();bxRemHide()});

/* ---------------- al abrir las puertas / when the gates open ---------------- */
function bxAfterUnlock(){bxTrashCount();bxTrashPurge().catch(()=>{});setTimeout(bxRemCheck,2500)}
{const _bl=bcLoad;bcLoad=function(){_bl();bxAfterUnlock()}}
if(BCV.unlocked())setTimeout(bxAfterUnlock,0);
bxTrashCount();
/* ================= fin de comodidades / end of comforts ================= */
