const APP_VERSION = "6.1.4";
function preferenceSwitch(label, checked, handler){return `<label class="preference-switch"><input type="checkbox" role="switch" aria-label="${esc(label)}" ${checked?"checked":""} onchange="${handler}(this.checked)"><span class="switch-track" aria-hidden="true"></span></label>`}
const versionLabel=document.getElementById("app-version");
versionLabel.querySelector(".version-full").textContent=`Versão ${APP_VERSION}`;
versionLabel.querySelector(".version-short").textContent=`v${APP_VERSION}`;
// Shared native submission path for application forms.
const submittingForms=new WeakSet();
function bindForm(form,handler){
 form.dataset.saveForm='true';
 form.onsubmit=async e=>{
  e.preventDefault();
  if(submittingForms.has(form)||busyCount||swalActive()||form.closest('dialog')!==topDialog())return;
  checkFormFields(form);if(!form.reportValidity())return;
  submittingForms.add(form);
  const buttons=[...form.querySelectorAll('button[type="submit"],button:not([type])')].filter(b=>!b.disabled);
  buttons.forEach(b=>b.disabled=true);
  try{await handler(e)}catch(err){notice(err.message||String(err))}finally{submittingForms.delete(form);buttons.forEach(b=>b.disabled=false)}
 };
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.isComposing||e.defaultPrevented)return;
 const input=e.target;if(!(input instanceof HTMLInputElement))return;
 const form=input.form;if(!form?.dataset.saveForm||input.closest('.swal2-container')||input.classList.contains('combo-input'))return;
 if(['date','month','time','datetime-local'].includes(input.getAttribute('type')))return; // native date picker retains its keyboard behavior
 if(['search','button','submit','reset','checkbox','radio','file','hidden'].includes(input.type))return;
 e.preventDefault();
 if(e.repeat||activeCombo||busyCount||swalActive()||submittingForms.has(form)||form.closest('dialog')!==topDialog())return;
 requestFormSubmit(form);
});
// Native constraints plus field-level validation for masked amounts and whitespace.
document.addEventListener('input',e=>{const t=e.target;if(t.form?.dataset.saveForm){if(t.form.id!=='savingForm'||!t.form.elements.type||t.form.elements.type.value!=='Aporte'||!(t.name==='value'||t.hasAttribute('data-aporte-percent')))t.setCustomValidity?.('');t.removeAttribute('aria-invalid')} });
document.addEventListener('invalid',e=>{const t=e.target;if(!t.form?.dataset.saveForm)return;t.setAttribute('aria-invalid','true');if(t.classList.contains('combo-native')){const visible=t.parentElement.querySelector('.combo-input');visible?.setAttribute('aria-invalid','true');const first=[...t.form.elements].find(x=>x.willValidate&&!x.validity.valid);if(first===t){e.preventDefault();visible?.focus();}}},true);
function checkFormFields(form){for(const t of form.querySelectorAll('input[name="title"],input[name="value"]')){if(t.disabled)continue;const valid=t.name==='title'?!!t.value.trim():Number.isSafeInteger(Number(t.value.replace(/\D/g,'')))&&Number(t.value.replace(/\D/g,''))>0;t.setCustomValidity(valid?'':t.name==='title'?'Informe um título.':'Informe um valor maior que zero.')}}
function shortcutSettings(){add(`<section class="panel"><div class="between preference-row"><div><h2>Atalhos de teclado</h2><p class="muted">Navegue e execute ações pelo teclado.</p></div>${preferenceSwitch("Ativar atalhos",shortcutsEnabled(),"setShortcuts")}</div><button onclick="showShortcuts()"><i class="bi bi-keyboard"></i> Consultar atalhos</button></section>`)}
function showShortcuts(){let d=document.createElement('dialog');d.className='shortcut-dialog';d.innerHTML='<div class="between"><h2>Atalhos de teclado</h2><button type="button" aria-label="Fechar">✕</button></div><input placeholder="Pesquisar atalhos..." aria-label="Pesquisar atalhos"><div class="shortcut-results"></div>';document.body.append(d);d.querySelector('button').onclick=()=>dismissDialog(d);let input=d.querySelector('input');function draw(){let q=normalizeCombo(input.value);let rows=shortcuts.filter(x=>normalizeCombo(x.keys+' '+x.desc+' '+x.category).includes(q));d.querySelector('.shortcut-results').innerHTML=[...new Set(rows.map(x=>x.category))].map(c=>`<h3>${esc(c)}</h3>${rows.filter(x=>x.category===c).map(x=>`<div class="shortcut-row"><span>${esc(x.desc)}</span><span class="shortcut-keys">${x.keys.split(' + ').map(k=>`<kbd>${esc(k)}</kbd>`).join('')}</span></div>`).join('')}`).join('')||'<p>Nenhum resultado encontrado</p>'}input.oninput=draw;draw();d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();input.focus()}
document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.isComposing||e.repeat)return;if(e.key==='Escape'){if(activeCombo){e.preventDefault();e.stopImmediatePropagation();activeCombo.close();return}if(swalActive())return;let d=topDialog();if(d&&(d===modal||d.classList.contains('shortcut-dialog'))){e.preventDefault();e.stopImmediatePropagation();dismissDialog(d)}return}if(!shortcutsEnabled()||swalActive())return;let typing=e.target.closest?.('input,textarea,[contenteditable=true],select');for(let x of shortcuts){if(!x.match||!x.match(e)||!x.when())continue;if(typing&&!['Ctrl + S','Ctrl + Enter'].includes(x.keys))return;if(e.getModifierState?.('AltGraph'))return;e.preventDefault();e.stopImmediatePropagation();x.run();return}},true);
function shortcutHints(){const hints=[['[onclick="edit()"]','Ctrl + Alt + N'],['[onclick="collapse()"]','Ctrl + Alt + B'],['[onclick="backup()"]','Ctrl + Alt + E'],['[onclick="syncFiles()"]','Ctrl + Alt + R'],['[onclick*="importFile"]','Ctrl + Alt + I'],['[onclick^="setTheme"]','Ctrl + Alt + T'],['[onclick="showShortcuts()"]','Ctrl + Alt + H'],['#modal form button.primary','Ctrl + S']];for(let [sel,k] of hints)document.querySelectorAll(sel).forEach(e=>{if(!e.dataset.keyHint){e.dataset.keyHint=k;e.title=(e.title||e.textContent.trim()||'Ação')+' — '+k;e.setAttribute('aria-keyshortcuts',k.replace(/ \+ /g,'+').replace('Ctrl','Control'))}});let f=searchField();if(f)f.title='Pesquisar — Ctrl + Alt + F';}
new MutationObserver(shortcutHints).observe(document.body,{childList:true,subtree:true});shortcutHints();

window.addEventListener('DOMContentLoaded',cloudStart);


function mobileMenu(open){let on=open??!document.body.classList.contains('menu-open');document.body.classList.toggle('menu-open',on);document.querySelector('.mobile-menu')?.setAttribute('aria-expanded',String(on));}
window.addEventListener('resize',()=>{if(innerWidth>800)mobileMenu(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-open'))mobileMenu(false)});
// Whole-card drag; controls never initiate a drag.
const dragControl='button,select,input,textarea,a,.combo,[contenteditable]';
let dragId=null,touchDrag=null,blockedDrag=false;
function clearDrag(){document.querySelectorAll('.touch-target,.dragging').forEach(x=>x.classList.remove('touch-target','dragging'));dragId=null;touchDrag=null}
function targetLane(x,y){let lane=document.elementFromPoint(x,y)?.closest('[data-lane]');return lane?.dataset.lane!=='Vencido'?lane:null}
function markLane(lane){document.querySelectorAll('.touch-target').forEach(x=>x.classList.remove('touch-target'));lane?.classList.add('touch-target')}
function dropCard(id,lane){let item=db.items.find(x=>x.id===id);if(item&&lane&&lane.dataset.lane!=='Vencido'&&state(item)!==lane.dataset.lane)change(id,lane.dataset.lane)}
document.addEventListener('pointerdown',e=>{let card=e.target.closest('.ticket');blockedDrag=!!e.target.closest(dragControl);if(!card||blockedDrag||e.pointerType==='mouse')return;touchDrag={id:card.dataset.moveId,card,pointer:e.pointerId,x:e.clientX,y:e.clientY,active:false};try{card.setPointerCapture?.(e.pointerId)}catch{}});
document.addEventListener('dragstart',e=>{let card=e.target.closest('.ticket');if(!card)return;if(blockedDrag||e.target.closest(dragControl)){e.preventDefault();return}dragId=card.dataset.moveId;e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move';card.classList.add('dragging')});
document.addEventListener('dragover',e=>{if(!dragId)return;let lane=e.target.closest('[data-lane]');if(lane&&lane.dataset.lane!=='Vencido'){e.preventDefault();e.dataTransfer.dropEffect='move';markLane(lane)}else markLane(null)});
document.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();let id=dragId,lane=e.target.closest('[data-lane]');clearDrag();dropCard(id,lane)});document.addEventListener('dragend',clearDrag);
document.addEventListener('pointermove',e=>{let t=touchDrag;if(!t||t.pointer!==e.pointerId)return;if(!t.active&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<10)return;t.active=true;t.card.classList.add('dragging');let board=document.querySelector('.board');if(board){let r=board.getBoundingClientRect();if(e.clientX>r.right-35)board.scrollLeft+=16;else if(e.clientX<r.left+35)board.scrollLeft-=16}markLane(targetLane(e.clientX,e.clientY))});
function endTouch(e){let t=touchDrag;if(!t||t.pointer!==e.pointerId)return;let lane=targetLane(e.clientX,e.clientY);clearDrag();if(e.type==='pointerup'&&t.active)dropCard(t.id,lane)}document.addEventListener('pointerup',endTouch);document.addEventListener('pointercancel',endTouch);
