'use strict';
// Shared list controls; only page-size preferences are persisted.
const listSizes=[20,50,100], listCollator=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
const listStates=Object.fromEntries(['entries','savings'].map(k=>{let size=20;try{const n=Number(localStorage.getItem('financas-list-size-'+k));if(listSizes.includes(n))size=n}catch{}return [k,{size,page:1,key:'date',dir:-1,query:'',signature:null}]}));
function listCompare(a,b){return typeof a==='number'&&typeof b==='number'?a-b:listCollator.compare(String(a??''),String(b??''))}
function listSlice(records,s,access){const ordered=[...records].sort((a,b)=>s.dir*listCompare(access(a,s.key),access(b,s.key))||listCollator.compare(a.id,b.id));const pages=Math.max(1,Math.ceil(ordered.length/s.size));s.page=Math.min(pages,Math.max(1,s.page));const start=(s.page-1)*s.size;return {rows:ordered.slice(start,start+s.size),total:ordered.length,pages,start};}
function listRefresh(k){if(k==='entries')refreshTable();else refreshSavingsList()}
function listSize(k,v){const s=listStates[k];if(!listSizes.includes(Number(v)))return;s.size=Number(v);s.page=1;try{db.preferences['size-'+k]=s.size;save()}catch{}listRefresh(k)}
function listOrder(k,key){const s=listStates[k];s.dir=s.key===key?-s.dir:1;s.key=key;s.page=1;listRefresh(k);document.querySelector(`[data-list-sort="${k}-${key}"]`)?.focus()}
function listPage(k,n){const s=listStates[k];s.page=Number(n)||1;listRefresh(k)}
function listHead(k,key,label){const s=listStates[k],active=s.key===key;return `<th aria-sort="${active?(s.dir===1?'ascending':'descending'):'none'}"><button type="button" class="list-sort" data-list-sort="${k}-${key}" onclick="listOrder('${k}','${key}')">${label}<span aria-hidden="true">${active?(s.dir===1?'↑':'↓'):'↕'}</span></button></th>`}
function listTop(k){const s=listStates[k];return `<div class="list-top"><label>Registros por página <select data-native-list onchange="listSize('${k}',this.value)">${listSizes.map(n=>`<option ${n===s.size?'selected':''}>${n}</option>`).join('')}</select></label></div>`}
function listBottom(k,r){const s=listStates[k],p=s.page;const btn=(n,label,icon,disabled)=>`<button type="button" title="${label}" aria-label="${label}" ${disabled?'disabled':''} onclick="listPage('${k}',${n})"><i class="bi bi-${icon}" aria-hidden="true"></i></button>`;return `<div class="list-bottom"><span>Exibindo ${r.total?r.start+1:0}–${r.start+r.rows.length} de ${r.total} registros</span><div class="list-nav">${btn(1,'Primeira página','chevron-bar-left',p===1)}${btn(p-1,'Página anterior','chevron-left',p===1)}<label>Página <input type="number" min="1" max="${r.pages}" value="${p}" aria-label="Página" onchange="listPage('${k}',this.value)"> de ${r.pages}</label>${btn(p+1,'Próxima página','chevron-right',p===r.pages)}${btn(r.pages,'Última página','chevron-bar-right',p===r.pages)}</div></div>`}
function entryAccess(x,k){switch(k){case 'done':return effectiveEntryDate(x);case 'banks':return bankName(x.banks);case 'category':return lookup('categories',x.categories);case 'method':return lookup('methods',x.methods);case 'person':return lookup('people',x.people);case 'status':return statusName(state(x),x.nature);case 'nature':return typeName(x.nature);case 'value':return x.nature==='Despesa'?-x.value:x.value;default:return x[k]}}
function savingAccess(x,k){return k==='banks'?bankName(x.banks):k==='person'?lookup('people',x.people):k==='value'?(x.type==='Resgate'?-x.value:x.value):x[k]}
function refreshSavingsList(){const el=$('#savingRows');if(!el)return;const s=listStates.savings,q=s.query;const a=db.savings.filter(x=>bankMatches('savings',x)&&(!s.type||x.type===s.type)&&listSearchMatch(x,q,[x.title,x.type,x.notes,lookup('people',x.people),bankName(x.banks)]));const r=listSlice(a,s,savingAccess);el.innerHTML=listTop('savings')+`<div class="scroll"><table><thead><tr>${[['title','Título'],['type','Tipo'],['date','Data'],['person','Responsável'],['banks','Banco'],['value','Valor']].map(([k,l])=>listHead('savings',k,l)).join('')}<th>Ações</th></tr></thead><tbody>${r.rows.map(x=>`<tr><td>${esc(x.title)}<div class="muted">${esc(x.notes)}</div></td><td>${esc(x.type)}</td><td>${fmt(x.date)}</td><td>${esc(lookup('people',x.people))}</td><td>${bankBadge(x.banks)}</td><td class="${x.type==='Resgate'?'red':'green'}">${money(x.value,x.type==='Resgate'?'expense':'income')}</td><td><button onclick="savingEdit('${esc(x.id)}')">Editar</button> <button onclick="savingRemove('${esc(x.id)}')">Excluir</button></td></tr>`).join('')}</tbody></table></div>`+(r.total?'':empty('Nenhuma movimentação encontrada.'))+listBottom('savings',r)+listSummary(a,'savings')}

function listSearchMatch(x,query,fields){
 const q=String(query).trim().toLocaleLowerCase('pt-BR');if(!q)return true;
 const raw=q.replace(/r\$|\s/g,'');
 if(/^[+-]?\d[\d.,]*$/.test(raw)){
  const sign=raw[0]==='-'?-1:raw[0]==='+'?1:0;
  const negative=x.nature==='Despesa'||x.type==='Resgate';
  if(sign&&((sign<0)!==negative))return false;
  let n=raw.replace(/^[+-]/,'');
  if(n.includes(','))n=n.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(\.\d{3})+$/.test(n))n=n.replace(/\./g,'');
  if(/^\d+(\.\d{1,2})?$/.test(n)&&Math.round(Number(n)*100)===x.value)return true;
  if(sign||q.includes('r$')||/[.,]/.test(raw))return false;
 }
 return fields.join(' ').toLocaleLowerCase('pt-BR').includes(q);
}
function listSummary(records,k){
 const active=records.filter(x=>x.status!=='Cancelado');
 const gains=active.filter(x=>k==='entries'?x.nature==='Receita':x.type==='Rendimento');
 const expenses=active.filter(x=>k==='entries'&&x.nature==='Despesa');
 const total=a=>a.reduce((v,x)=>v+x.value,0);
 const part=(label,value,cls='')=>`<span>${label}: <strong class="${cls}">${value}</strong></span>`;
 let parts=[part('Total de itens',records.length),part('Ganhos',gains.length),part('Gastos',expenses.length),part('Total de gastos',money(total(expenses),'expense'),'red'),part('Total de ganhos',money(total(gains),'income'),'green')];
 if(k==='savings')for(const t of ['Aporte','Resgate']){const a=active.filter(x=>x.type===t);parts.push(part(t==='Aporte'?'Aportes':'Resgates',`${a.length} · ${money(total(a))}`))}
 if(k==='entries'&&records.length!==active.length)parts.push(part('Cancelados (fora dos totais)',records.length-active.length));
 return `<div class="list-summary" aria-live="polite">${parts.join('')}</div>`;
}
