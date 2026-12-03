const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const safe=(s)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// Keep existing visitors' selections when upgrading the brand storage keys.
// Referral codes are no longer collected; clear any left over from earlier visits.
try { sessionStorage.removeItem('aurex-referral'); sessionStorage.removeItem('vexronpeptides-referral'); } catch {}
for (const [storageName, oldKey, newKey] of [['localStorage', 'aurex-shortlist', 'vexronpeptides-shortlist']]) {
 try { const storage = window[storageName]; if (storage.getItem(newKey) === null && storage.getItem(oldKey) !== null) storage.setItem(newKey, storage.getItem(oldKey)); } catch {}
}
let items=[];
const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2});
try {const saved=JSON.parse(localStorage.getItem('vexronpeptides-shortlist')||'[]');if(Array.isArray(saved))items=saved.filter(i=>i&&typeof i.sku==='string'&&typeof i.name==='string'&&typeof i.spec==='string');}catch{}
function count(){all('.quote-count').forEach(e=>e.textContent=items.length);const show=items.length>0&&!location.pathname.startsWith('/inquiry');if($('.enquiry-dock'))$('.enquiry-dock').hidden=!show;document.body.classList.toggle('has-shortlist',show);}
function save(){try{localStorage.setItem('vexronpeptides-shortlist',JSON.stringify(items));}catch{toast('Browser storage is unavailable. Keep this page open to prepare your enquiry.');}count();}
let timer;function hideToast(){$('#toast').classList.remove('visible')}
function toast(message,link){const t=$('#toast');t.textContent=message;if(link&&location.pathname!==link.href){const a=document.createElement('a');a.href=link.href;a.textContent=link.text;t.append(' ',a);}t.classList.add('visible');clearTimeout(timer);timer=setTimeout(hideToast,link?6000:3500)}
$('#toast')?.addEventListener('mouseenter',()=>clearTimeout(timer));$('#toast')?.addEventListener('focusin',()=>clearTimeout(timer));$('#toast')?.addEventListener('mouseleave',()=>{timer=setTimeout(hideToast,2500)});$('#toast')?.addEventListener('focusout',()=>{timer=setTimeout(hideToast,2500)});
count();
$('.menu-toggle')?.addEventListener('click',e=>{const nav=$('header nav'),open=nav.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open));e.currentTarget.setAttribute('aria-label',open?'Close navigation':'Open navigation')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('header nav')?.classList.remove('open');$('.menu-toggle')?.setAttribute('aria-expanded','false')}});
if($('#product-search')){
 const cards=all('.product-card'),original=[...cards],query=$('#product-search'),select=$('#product-filter'),sort=$('#product-sort');
 const params=new URLSearchParams(location.search);
 query.value=(params.get('q')||'').slice(0,160);
 if([...select.options].some(o=>o.value===params.get('filter')))select.value=params.get('filter');
 if([...sort.options].some(o=>o.value===params.get('sort')))sort.value=params.get('sort');
 const classIds=all('[data-class-filter]').map(b=>b.dataset.classFilter);let cls=classIds.includes(params.get('class'))?params.get('class'):'';
 function filter(){
  const q=query.value.trim().toLowerCase(),type=select.value;let n=0;
  cards.forEach(c=>{const visible=c.dataset.search.includes(q)&&(!cls||(c.dataset.class||'').split(' ').includes(cls))&&(type==='all'||type==='reports'&&c.dataset.report==='true'||c.dataset.category===type);c.hidden=!visible;if(visible)n++});
  $('#product-count').textContent=`${n} of ${cards.length} products`;$('#product-empty').hidden=n>0;
  $('#clear-search').hidden=!q&&!cls&&type==='all'&&sort.value==='source';all('[data-class-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.classFilter===cls)));
  all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===type)));
  const url=new URL(location.href);for(const [key,value,blank] of [['q',query.value.trim(),''],['filter',type,'all'],['sort',sort.value,'source'],['class',cls,'']]){if(value===blank)url.searchParams.delete(key);else url.searchParams.set(key,value);}
  try{history.replaceState(null,'',url);}catch{}
 }
 function reorder(){const order=sort.value;const list=order==='source'?original:[...cards].sort((a,b)=>{if(order.startsWith('price')){const d=Number(a.dataset.price)-Number(b.dataset.price);return order==='price-asc'?d:-d;}const v=a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent);return order==='az'?v:-v;});list.forEach(c=>$('#product-grid').append(c));filter();}
 function reset(){cls='';query.value='';select.value='all';sort.value='source';reorder();query.focus();}
 query.addEventListener('input',filter);select.addEventListener('change',filter);sort.addEventListener('change',reorder);
 $('#reset-products').addEventListener('click',reset);$('#clear-search').addEventListener('click',reset);
 all('[data-filter]').forEach(b=>b.addEventListener('click',()=>{select.value=b.dataset.filter;filter();}));all('[data-class-filter]').forEach(b=>b.addEventListener('click',()=>{cls=b.dataset.classFilter;filter();}));reorder();
}
$('#report-search')?.addEventListener('input',e=>{const q=e.target.value.toLowerCase().trim();let n=0;all('.report-table tbody tr').forEach(row=>{row.hidden=!row.dataset.search.includes(q);if(!row.hidden)n++});$('#report-count').textContent=`${n} report${n===1?'':'s'}`;$('#report-empty').hidden=n>0});
let siteData;
async function getData(){if(!siteData){const r=await fetch('/data.json');if(!r.ok)throw new Error('Catalogue unavailable');siteData=await r.json()}return siteData;}
const viewLink={href:'/inquiry/',text:'View enquiry'};
const inList=(slug,sku)=>items.some(i=>i.sku===sku&&i.slug===slug);
function bump(){all('.quote-nav').forEach(n=>{n.classList.remove('bump');void n.offsetWidth;n.classList.add('bump')})}
async function addToEnquiry(slug,sku){const d=await getData();const p=d.products.find(p=>p.slug===slug);const v=p?.variants.find(v=>v.sku===sku);if(!v)throw new Error('Unknown specification');if(inList(slug,sku)){toast(`${p.name} ${v.sku} is already in your enquiry.`,viewLink);return false;}items.push({slug:p.slug,name:p.name,sku:v.sku,spec:v.spec,price:v.price});save();bump();toast(`Added ${p.name} · ${v.sku}.`,viewLink);return true;}
function syncQuick(btn){const sel=btn.parentElement.querySelector('.quick-variant');const sku=sel?sel.value:btn.dataset.sku;btn.dataset.sku=sku;const added=inList(btn.dataset.product,sku);btn.classList.toggle('added',added);btn.querySelector('span').textContent=added?'In enquiry':'Add to enquiry';btn.setAttribute('aria-pressed',String(added));}
all('.quick-add-btn').forEach(btn=>{syncQuick(btn);btn.parentElement.querySelector('.quick-variant')?.addEventListener('change',()=>syncQuick(btn));btn.addEventListener('click',async()=>{if(btn.classList.contains('added')){toast('Already in your enquiry.',viewLink);return;}btn.disabled=true;try{await addToEnquiry(btn.dataset.product,btn.dataset.sku);}catch{toast('Unable to add this specification. Please try again.');}finally{btn.disabled=false;syncQuick(btn);}});});
$('#add-to-enquiry')?.addEventListener('click',async e=>{const button=e.currentTarget;button.disabled=true;try{await addToEnquiry(button.dataset.product,$('#variant-select').value);}catch{toast('Unable to load this specification. Please try again.');}finally{button.disabled=false;}});
window.addEventListener('pageshow',()=>{try{const saved=JSON.parse(localStorage.getItem('vexronpeptides-shortlist')||'[]');if(Array.isArray(saved))items=saved.filter(i=>i&&typeof i.sku==='string'&&typeof i.name==='string'&&typeof i.spec==='string');}catch{}count();all('.quick-add-btn').forEach(syncQuick);renderItems();});
function renderItems(){const target=$('#enquiry-items');if(!target)return;target.innerHTML=items.length?items.map((i,n)=>`<div class="enquiry-item"><div><strong>${safe(i.name)}</strong><span>${safe(i.sku)} · ${safe(i.spec)}</span>${typeof i.price==='number'?`<span class="item-price">${fxPrice(i.price)} / kit</span>`:''}</div><button type="button" class="remove-item" data-index="${n}" aria-label="Remove ${safe(i.name)} ${safe(i.sku)}">✕</button></div>`).join(''):'<p class="muted small">Your shortlist is empty. Browse the catalogue to add specifications, or describe your requirements in the form.</p>';all('.remove-item').forEach(b=>b.addEventListener('click',()=>{items.splice(Number(b.dataset.index),1);save();renderItems()}));}
renderItems();
all('[data-partner-type]').forEach(a=>a.addEventListener('click',()=>{$('select[name="type"]').value=a.dataset.partnerType}));
const form=$('#enquiry-form');
const formStarted=Date.now();
function composeEnquiry(f){const partner=f.dataset.mode==='partner',d=new FormData(f),v=k=>String(d.get(k)||'').trim();const subject=partner?'Vexron Peptides partnership enquiry':'Vexron Peptides procurement enquiry';const lines=[subject,'',`Name: ${v('name')}`,`Email: ${v('email')}`,`Company: ${v('company')}`,`Country / region: ${v('country')}`];if(partner){lines.push(`Type: ${v('type')}`,`Company website: ${v('website')}`)}else{lines.push(`Estimated quantity: ${v('quantity')||'To discuss'}`,'','Selected specifications:',...(items.length?items.map(i=>`${i.name} | ${i.sku} | ${i.spec}${typeof i.price==='number'?` | ${money(i.price)}/kit listed`:''}`):['See requirements below']));}lines.push('',partner?'Proposal:':'Research application and requirements:',v('message'));return {subject,body:lines.join('\n'),partner,v};}
function legacyCopy(text){const t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;top:0;left:-9999px;opacity:0';document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy');}catch{}t.remove();return ok;}
async function copyText(text,status,done){try{await navigator.clipboard.writeText(text);status.textContent=done;}catch{if(legacyCopy(text)){status.textContent=done;return;}status.textContent='Copy is unavailable here. Select the text and copy it with your keyboard or device menu.';}}
function showSendError(message){$('#email-result-copy').textContent=message;$('#email-result').hidden=false;$('#email-result').focus({preventScroll:true});$('#email-result').scrollIntoView({behavior:'smooth',block:'center'});}
$('#copy-address')?.addEventListener('click',async()=>{const email=$('.direct-email').textContent;await copyText(email,$('#direct-status'),`Copied ${email}`);});
$('#copy-enquiry')?.addEventListener('click',async()=>{const {body}=composeEnquiry(form);await copyText(body,$('#direct-status'),'Enquiry copied. Paste it into an email to us.');});
$('#send-another')?.addEventListener('click',()=>{$('#sent-result').hidden=true;form.reset();form.querySelector('input[name="name"]').focus();});
form?.addEventListener('submit',async e=>{e.preventDefault();if(!form.reportValidity())return;const button=form.querySelector('[type="submit"]'),label=button.textContent;button.disabled=true;form.setAttribute('aria-busy','true');$('#sent-result').hidden=true;$('#email-result').hidden=true;let email=$('.direct-email').textContent;try{const {subject,body,partner,v}=composeEnquiry(form);const endpoint=form.dataset.endpoint;if(!endpoint){showSendError('Sending is temporarily unavailable. Please try again later.');return;}button.textContent='Sending…';const payload={mode:partner?'partner':'quote',name:v('name'),email:v('email'),company:v('company'),country:v('country'),type:v('type'),quantity:v('quantity'),website:v('website'),message:v('message'),consent:form.querySelector('[name="consent"]').checked,terms:!!form.querySelector('[name="terms"]')?.checked,items:partner?[]:items,fax:v('fax'),elapsed:Date.now()-formStarted};let res,out={};try{const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),15000);res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:ctrl.signal});clearTimeout(t);out=await res.json().catch(()=>({}));}catch{showSendError('The connection was interrupted. If you retry, please note that the earlier request may still arrive.');return;}if(!res.ok||!out.ok||!out.messageId){if(res.status===400&&out.error){toast(out.error);return;}showSendError(out.error||'Our enquiry service is unavailable right now.');return;}if(!partner){items=[];save();renderItems();}$('#sent-copy').textContent=`Your enquiry has been sent to our team. We will reply to ${v('email')}.`;form.reset();$('#sent-result').hidden=false;$('#sent-result').focus({preventScroll:true});$('#sent-result').scrollIntoView({behavior:'smooth',block:'center'});}finally{button.disabled=false;button.textContent=label;form.removeAttribute('aria-busy');}});
$('#copy-email')?.addEventListener('click',()=>copyText($('#email-copy').value,$('#copy-status'),'Enquiry copied. Paste it into an email to send.'));

$('#variant-select')?.addEventListener('change',e=>{const o=e.target.selectedOptions[0];if(o?.dataset.price){$('#variant-price').dataset.usd=o.dataset.price;$('#variant-price').textContent=fxPrice(Number(o.dataset.price));}});



// Close mobile navigation on an outside tap; Escape returns keyboard focus.
document.addEventListener('click',e=>{if(!e.target.closest('header')){$('header nav')?.classList.remove('open');$('.menu-toggle')?.setAttribute('aria-expanded','false');$('.menu-toggle')?.setAttribute('aria-label','Open navigation');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.activeElement?.closest('header nav'))$('.menu-toggle')?.focus();});
if($('#peptide-canvas'))import('/molecule.js').catch(()=>{ /* Keep the static molecular illustration. */ });

// Display currency. Prices are listed and quoted in USD; other currencies are approximate conversions
// using the exchange rates baked in at build time (body[data-rates]). Enquiry text always stays in USD.
var fx=(()=>{try{return JSON.parse(document.body.dataset.rates||'{}');}catch{return {};}})();
var currency='USD';
try{currency=localStorage.getItem('vexronpeptides-currency')||'USD';}catch{}
if(currency!=='USD'&&!fx.rates?.[currency])currency='USD';
function fxPrice(n){if(currency==='USD'||!fx?.rates?.[currency])return money(n);return '≈ '+new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'symbol',maximumFractionDigits:0}).format(n*fx.rates[currency]);}
function applyCurrency(){
  document.querySelectorAll('[data-usd]').forEach(el=>{const n=Number(el.dataset.usd);el.textContent=el.tagName==='OPTION'?(el.dataset.label||'')+fxPrice(n):fxPrice(n);});
  document.querySelectorAll('.currency-note').forEach(el=>{el.textContent=currency==='USD'?'USD':`approx. in ${currency}, quoted in USD`;});
  document.querySelectorAll('.currency-select').forEach(s=>{s.value=currency;});
  renderItems();
}
document.querySelectorAll('.currency-select').forEach(s=>s.addEventListener('change',()=>{currency=s.value;try{localStorage.setItem('vexronpeptides-currency',currency);}catch{}applyCurrency();}));
if(currency!=='USD')applyCurrency();else document.querySelectorAll('.currency-select').forEach(s=>{s.value='USD';});

// Count up the home stats once they scroll into view (final values are already in the HTML).
{const els=all('[data-count]');if(els.length&&'IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const el=e.target,txt=el.textContent,m=txt.match(/[\d,]+/);if(!m)return;const end=Number(m[0].replace(/,/g,'')),t0=performance.now(),fmt=n=>txt.replace(m[0],Math.round(n).toLocaleString('en-US'));const step=t=>{const k=Math.min(1,(t-t0)/1100);el.textContent=fmt(end*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step);else el.textContent=txt;};requestAnimationFrame(step);}),{threshold:.6});els.forEach(el=>io.observe(el));}}
