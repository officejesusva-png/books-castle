/* ================= Books' Castle para Windows ================= */
/* Este bloque se agrega al final del prototipo (dentro de su mismo bloque de código) y cambia el
   candado simulado por el real: la contraseña abre la bóveda cifrada del proceso principal.
   This block is added at the end of the prototype and swaps the simulated lock for the real one. */
const BCV=window.bcVault;
LOCK=BCV.exists()?{v:2}:null;
function bcLoad(){
  try{projects=store.get('grimorio.v1.projects',null)||SAMPLE}catch(e){}
  try{DAYS=store.get(DK,{})||{}}catch(e){}
  try{READS=store.get('bookscastle.v1.reads',[]);if(!Array.isArray(READS))READS=[]}catch(e){}
  try{READMIN=store.get('bookscastle.v1.readmin',{})||{}}catch(e){}
  try{vCache={}}catch(e){}
  try{cur=null}catch(e){}
  try{BDB.mem.clear()}catch(e){}
  try{renderLibrary()}catch(e){}}
function bcSaveAll(){if(!BCV.unlocked())return;
  try{if(scene==='desk'&&cur)save(false)}catch(e){}
  try{closeRead(true)}catch(e){}
  try{store.set(DK,DAYS)}catch(e){}
  try{saveReads();store.set('bookscastle.v1.readmin',READMIN)}catch(e){}
  try{BCV.flush()}catch(e){}}
function bcLock(msg){bcSaveAll();BCV.lockAndReload(msg||'')}
const bcWait=w=>BCEN?`Too many tries. Wait ${w} ${w===1?'second':'seconds'} and try again.`:`Demasiados intentos. Espera ${w} ${w===1?'segundo':'segundos'} y vuelve a intentarlo.`;
$('#unlock').onsubmit=async e=>{e.preventDefault();if(opening||lockBusy)return;const v=$('#pw').value,err=$('#pwErr');
  if(!v){err.textContent=gateMode==='make'?(BCEN?'Type the password you want to use.':'Escribe la contraseña que quieres usar.'):(BCEN?'Type your password to open the gates.':'Escribe tu contraseña para abrir las puertas.');$('#pw').focus();return}
  if(gateMode==='make'){
    if(v.length<6){err.textContent=(BCEN?'Use at least 6 characters.':'Usa al menos 6 caracteres.');$('#pw').focus();return}
    if(v!==$('#pw2').value){err.textContent=(BCEN?'The two passwords don\'t match.':'Las dos contraseñas no coinciden.');$('#pw2').focus();return}
    lockBusy=true;err.textContent=(BCEN?'Forging the lock…':'Forjando la cerradura…');let r;try{r=await BCV.create(v)}catch(x){r=null}lockBusy=false;
    if(!r||!r.ok){err.textContent=(BCEN?'I couldn\'t create the lock. Try again.':'No pude crear la cerradura. Inténtalo otra vez.');return}
    $('#pw').value='';$('#pw2').value='';err.textContent='';LOCK={v:2};bcLoad();
    showCode(r.code,false,()=>{setGate();openDoors()});return}
  lockBusy=true;err.textContent=(BCEN?'Opening…':'Abriendo…');let r;try{r=await BCV.unlock(v)}catch(x){r=null}lockBusy=false;
  if(!r||!r.ok){err.textContent=r&&r.wait?bcWait(r.wait):(BCEN?'That password doesn\'t open these gates.':'Esa contraseña no abre estas puertas.');shakeGate();$('#pw').select();return}
  err.textContent='';bcLoad();openDoors()};
$('#rcGo').onclick=async()=>{if(!LOCK||lockBusy)return;const c=normCode($('#rcIn').value),np=$('#rcPw').value,err=$('#pwErr');
  if(c.length!==16){err.textContent=(BCEN?'The code has 16 letters and numbers, in four groups.':'El código tiene 16 letras y números, en cuatro grupos.');$('#rcIn').focus();return}
  if(np.length<6){err.textContent=(BCEN?'The new password needs at least 6 characters.':'La contraseña nueva necesita al menos 6 caracteres.');$('#rcPw').focus();return}
  lockBusy=true;err.textContent=(BCEN?'Checking the code…':'Revisando el código…');let r;try{r=await BCV.recover(c,np)}catch(x){r=null}lockBusy=false;
  if(!r||!r.ok){err.textContent=r&&r.wait?bcWait(r.wait):(BCEN?'That code doesn\'t match the one for these gates.':'Ese código no coincide con el de estas puertas.');shakeGate();return}
  $('#rcIn').value='';$('#rcPw').value='';err.textContent='';
  showCode(r.code,true,()=>{setGate();toast((BCEN?'Done. You can now enter with your new password.':'Listo. Ya puedes entrar con tu contraseña nueva.'));$('#pw').focus()})};
autoLock=function(){const m=lockMin();
  bcLock(BCEN?`I closed the gates because ${m} ${m===1?'minute':'minutes'} passed with no activity.`:`Cerré las puertas porque pasaron ${m} ${m===1?'minuto':'minutos'} sin actividad.`)};
$('#lockBtn').onclick=()=>bcLock('');
addEventListener('beforeunload',()=>bcSaveAll());
{const _ia=icoApply;icoApply=function(){_ia();try{BCV.setIcon(icoKey())}catch(e){}}}
/* Borrar un escrito, con dos pasos. Deleting a writing, in two steps. */
let bcDelStep=0,bcDelT=null;
function bcDelReset(){bcDelStep=0;clearTimeout(bcDelT);bcDelDraw()}
function bcDelDraw(){const b=$('#pDel'),n=$('#pDelNote'),no=$('#pDelNo'),box=$('#pDelBox');if(!b)return;const t=cur?cur.title:'';
  box.classList.toggle('sure',bcDelStep>0);no.textContent=BCEN?'No, keep it':'No, dejarlo';
  if(!bcDelStep){b.textContent=BCEN?'Delete this writing':'Borrar este escrito';b.disabled=false;no.hidden=true;
    n.textContent=BCEN?'If you no longer want this writing, you can delete it from this computer.':'Si ya no quieres este escrito, puedes borrarlo de este computador.';return}
  b.textContent=BCEN?'Yes, delete it forever':'Sí, borrarlo para siempre';no.hidden=false;
  n.textContent=BCEN?`"${t}" will be deleted with all its versions and characters. It can't be undone: neither your password nor your recovery code can bring it back. If you saved a .bcastle backup earlier, it's still inside that backup.`
    :`Se borrará «${t}» con todas sus versiones y personajes. No se puede deshacer: ni tu contraseña ni tu código de recuperación lo traen de vuelta. Si antes guardaste una copia .bcastle, el escrito sigue dentro de esa copia.`}
function bcDelete(){if(!cur)return;const id=cur.id,t=cur.title;save(false);
  projects=projects.filter(p=>p.id!==id);persist();
  try{bcLS.removeItem(VK(id))}catch(e){}try{delete vCache[id]}catch(e){}
  cur=null;bcDelReset();$('#verM').classList.remove('on');
  try{setFocus(false,true)}catch(e){}try{closePanel(true)}catch(e){}try{pv=null}catch(e){}
  try{BCV.flush()}catch(e){}
  show('library',900);renderLibrary();try{snd.page()}catch(e){}
  toast(BCEN?`You deleted "${t}". It's no longer on this computer.`:`Borraste «${t}». Ya no está en este computador.`)}
$('#pDel').onclick=()=>{if(!cur)return;
  if(!bcDelStep){bcDelStep=1;bcDelDraw();const b=$('#pDel');b.disabled=true;clearTimeout(bcDelT);bcDelT=setTimeout(()=>{b.disabled=false},1500);return}
  bcDelete()};
$('#pDelNo').onclick=()=>{bcDelReset();try{$('#pDel').focus()}catch(e){}};
bcDelDraw();
setGate();
setTimeout(()=>{let m='';try{m=sessionStorage.getItem('bc.lockmsg')||'';sessionStorage.removeItem('bc.lockmsg')}catch(e){}
  if(BCV.unlocked()){show('library',1);renderLibrary()}else if(m)$('#pwErr').textContent=m},0);
/* ================= fin / end ================= */
