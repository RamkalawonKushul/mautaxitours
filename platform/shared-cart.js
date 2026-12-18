/* MauTaxi shared My Trip cart. This is the single cart implementation used by home and tour pages. */
function cartToast(message){const el=document.getElementById('toast');if(el){el.textContent=message;el.classList.add('show');clearTimeout(window.mautaxiCartToastTimer);window.mautaxiCartToastTimer=setTimeout(()=>el.classList.remove('show'),2600)}else console.info(message)}
function saveCart(){cart=window.MAUTAXI_CART_STATE.save(cart);const count=document.getElementById('cartCount');if(count)count.textContent=cart.length;const homeTripCount=document.getElementById('homeTripCount');if(homeTripCount)homeTripCount.textContent='('+cart.length+')';document.getElementById('openCart')?.setAttribute('aria-label','Open your itinerary cart, '+cart.length+' '+(cart.length===1?'experience':'experiences'));renderCart()}
function addTour(id){const t=tours.find(x=>x.id===id);if(cart.some(x=>x.id===id)){cartToast(t.name+' is already in your trip');document.getElementById('openCart')?.click();return}const date=document.getElementById('searchDate')?.value||'';if(cartDateConflict(cart,date,null)){cartToast('You can only add one tour per date. Choose a different date.');return}cart.push({id,qty:1,date,passengers:{adults:2,children:0,babies:0}});saveCart();showMyTripAdded(t.name+' added to My Trip')}
function money(value,sourceCurrency='EUR'){return window.MAUTAXI_CURRENCY?window.MAUTAXI_CURRENCY.format(value,sourceCurrency):new Intl.NumberFormat('en-US',{style:'currency',currency:sourceCurrency||'EUR',minimumFractionDigits:0,maximumFractionDigits:0}).format(Number(value||0))}
function currencyTotal(totals){const entries=Object.entries(totals).filter(([,value])=>value>0),display=window.MAUTAXI_CURRENCY?.getCurrency()||'EUR',converted=entries.map(([code,value])=>window.MAUTAXI_CURRENCY?.convert(value,code)??null);if(!entries.length)return {label:'—',converted:true,currency:display};if(converted.some(value=>value===null))return {label:entries.map(([code,value])=>money(value,code)).join(' · '),converted:false,currency:display};return {label:money(converted.reduce((sum,value)=>sum+value,0),display),converted:true,currency:display}}function currencySummary(totals){return currencyTotal(totals).label}
function amount(value){const n=Number.parseFloat(String(value||'').replace(/[^0-9.,]/g,'').replace(',','.'));return Number.isFinite(n)?n:0}

function sharedPassengers(){try{return JSON.parse(localStorage.getItem('mautaxi_passengers_v1')||'{"adults":2,"children":0,"babies":0}')}catch(e){return {adults:2,children:0,babies:0}}}
function itemPassengers(item){const p=item?.passengers||sharedPassengers();return {adults:Math.max(1,Number(p.adults??2)),children:Math.max(0,Number(p.children??0)),babies:Math.max(0,Number(p.babies??0))}}
function cartDateConflict(items,date,exceptId){const selected=String(date||'').slice(0,10);return !!selected&&items.some(x=>String(x.id)!==String(exceptId)&&String(x.date||'').slice(0,10)===selected)}
function passengerEditor(item){const p=itemPassengers(item);return '<div class="tour-cart-inline-edit '+(item.editorOpen?'open':'')+'" data-inline-editor="'+item.id+'"><div class="tour-cart-pax">'+[['Adults','adults',1],['Children','children',0],['Babies','babies',0]].map(([label,key,min])=>'<label>'+label+'<select data-item-pax="'+item.id+'" data-pax-type="'+key+'">'+Array.from({length:23-min},(_,i)=>i+min).map(n=>'<option value="'+n+'" '+(n===p[key]?'selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('')+'</div><small>Up to 22 travellers per experience. Changes apply to this experience only.</small></div>'}
function vehicleFor(item,people){const tour=tours.find(x=>x.id===item.id),options=tour?.vehiclePrices||[];let selected=options.find(v=>v.vehicle_name===item.transportation_type&&Number(v.capacity)>=people);if(!selected){selected=options.filter(v=>Number(v.capacity)>=people).sort((a,b)=>Number(a.capacity)-Number(b.capacity))[0]||null;if(selected){item.transportation_type=selected.vehicle_name;item.vehicle_price_cents=selected.price_cents;item.vehicle_currency=selected.currency}}if(!selected&&item.transportation_type&&item.vehicle_price_cents!=null&&Number(item.last_group_size)===people){selected={vehicle_name:item.transportation_type,capacity:people,price_cents:Number(item.vehicle_price_cents),currency:item.vehicle_currency||tour?.currency||'EUR'}}item.last_group_size=people;return selected}
function vehiclePrice(t,vehicle){return vehicle?Number(vehicle.price_cents)/100:0}
function renderCart(){
 const box=document.getElementById('cartItems'),summary=document.getElementById('cartSummary');
 const homeTripCount=document.getElementById('homeTripCount');
 if(homeTripCount)homeTripCount.textContent='('+cart.length+')';
 if(!cart.length){box.innerHTML='<div class="tour-cart-empty">Your trip is empty. Add an experience to get started.</div>';summary.innerHTML='';document.getElementById('checkoutBtn').disabled=true;document.getElementById('cartGroupControl').innerHTML='';return}
 const transportTotals={},activityTotals={},capacityWarnings=[],transportWarnings=[],activityWarnings=[];
 box.innerHTML=cart.map(item=>{
  const tour=tours.find(x=>x.id===item.id);if(!tour)return '';
  if(item.date&&item.date<mautaxiToday())item.date='';
  const pax=itemPassengers(item),people=pax.adults+pax.children+pax.babies;
  const adult=amount(tour.adult),child=amount(tour.child),hasAdultPrice=!!tour.adult&&adult>0,hasChildPrice=!!tour.child&&child>0,hasActivityPrice=hasAdultPrice||hasChildPrice,babyLabel=String(tour.baby||'').trim();
  if(hasActivityPrice&&((pax.adults>0&&!hasAdultPrice)||(pax.children>0&&!hasChildPrice)||(pax.babies>0&&/quote|separately|on request|tbc/i.test(babyLabel))))activityWarnings.push(tour.name+': some activity tickets are unpriced and will be confirmed separately.');
  const vehicle=vehicleFor(item,people),transport=vehicle?vehiclePrice(tour,vehicle):0,activity=(hasAdultPrice?adult*pax.adults:0)+(hasChildPrice?child*pax.children:0);
  const transportCurrency=vehicle?.currency||tour.currency||'EUR',activityCurrency=tour.currency||'EUR';
  if(vehicle&&transport>0)transportTotals[transportCurrency]=(transportTotals[transportCurrency]||0)+transport;
  if(hasActivityPrice&&activity>0)activityTotals[activityCurrency]=(activityTotals[activityCurrency]||0)+activity;
  if(!vehicle){if((tour.vehiclePrices||[]).length)capacityWarnings.push(tour.name+': no listed vehicle can carry '+people+' travellers. Please contact us for a multiple-vehicle quote.');else transportWarnings.push(tour.name+': transport price is not available yet.')}
  const priceLines=[vehicle?'Transport: '+money(transport,transportCurrency):'Transport: Quote required'];
  if(hasActivityPrice){const parts=[];if(hasAdultPrice)parts.push(money(adult,activityCurrency)+' / adult');if(hasChildPrice)parts.push(money(child,activityCurrency)+' / child');priceLines.push('Activity tickets: '+money(activity,activityCurrency)+' ('+parts.join(' · ')+')')}
  if(hasActivityPrice&&pax.babies>0)priceLines.push('Baby activity ticket: '+(babyLabel||'FREE'));
  const itemTotals={};if(vehicle&&transport>0)itemTotals[transportCurrency]=(itemTotals[transportCurrency]||0)+transport;if(hasActivityPrice&&activity>0)itemTotals[activityCurrency]=(itemTotals[activityCurrency]||0)+activity;
  const itemTotal=Object.keys(itemTotals).length?currencyTotal(itemTotals).label:'Price to be confirmed';
  return '<article class="tour-cart-row"><div class="tour-cart-row-main"><div class="tour-cart-row-title"><button class="tour-cart-row-open" type="button" data-edit-tour="'+item.id+'" aria-expanded="'+(item.editorOpen?'true':'false')+'"><b>'+tour.name+'</b><small>'+tour.duration+' · '+tour.area+'<br>'+(vehicle?.vehicle_name||'Vehicle to be confirmed')+' · '+people+' travellers · Edit details ⌄</small></button>'+passengerEditor(item)+'<label class="cart-date-label" for="trip-date-'+item.id+'">Tour date</label><div class="tour-date-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg><input type="date" id="trip-date-'+item.id+'" data-tour-date="'+item.id+'" min="'+mautaxiToday()+'" value="'+(item.date||'')+'" aria-label="Date for '+tour.name+'"></div><small style="margin-top:7px">'+priceLines.join('<br>')+'</small><div class="tour-cart-row-tools"><button class="row-remove" type="button" data-remove-tour="'+item.id+'">Remove</button></div></div><b>'+itemTotal+'</b></div></article>';
 }).join('');
 const transportSummary=currencySummary(transportTotals),activitySummary=currencySummary(activityTotals),bookingCurrencies=new Set(cart.map(item=>tours.find(t=>t.id===item.id)?.currency||'EUR')),mixedCurrencies=bookingCurrencies.size>1;
 const combinedTotals={...transportTotals};Object.entries(activityTotals).forEach(([code,value])=>{combinedTotals[code]=(combinedTotals[code]||0)+value});
 const grandTotal=currencyTotal(combinedTotals),currencyBreakdown=Object.entries(combinedTotals).filter(([,value])=>value>0).map(([code,value])=>'<div class="tour-cart-summary-line"><span>Subtotal ('+code+')</span><strong>'+money(value,code)+'</strong></div>').join('');
 const estimateBlock=mixedCurrencies?'<div class="trip-price-breakdown"><div class="trip-currency-heading">Subtotals by booking currency</div>'+currencyBreakdown+'</div>':'<div class="trip-price-breakdown">'+(Object.keys(transportTotals).length?'<div class="tour-cart-summary-line"><span>Private transport</span><strong>'+transportSummary+'</strong></div>':'')+(Object.keys(activityTotals).length?'<div class="tour-cart-summary-line"><span>Activity tickets</span><strong>'+activitySummary+'</strong></div>':'')+'<div class="trip-grand-total"><div><span>Total</span><small>Daily rates · original booking currency retained</small></div><strong>'+grandTotal.label+'</strong></div></div>';
 summary.innerHTML=estimateBlock+(transportWarnings.length?'<small class="trip-cart-warning">'+transportWarnings.join('<br>')+'</small>':'')+(capacityWarnings.length?'<small class="trip-cart-warning">'+capacityWarnings.join('<br>')+'</small>':'')+(activityWarnings.length?'<small class="trip-cart-warning">'+[...new Set(activityWarnings)].join('<br>')+'</small>':'')+(mixedCurrencies?'<small class="trip-cart-warning">Please submit separate bookings for each original currency group.</small>':'');
 document.getElementById('cartGroupControl').innerHTML='';
 document.getElementById('checkoutBtn').disabled=mixedCurrencies;
 box.querySelectorAll('[data-edit-tour]').forEach(button=>button.addEventListener('click',()=>{const item=cart.find(x=>String(x.id)===button.dataset.editTour);if(item){item.editorOpen=!item.editorOpen;renderCart()}}));
 box.querySelectorAll('[data-item-pax]').forEach(select=>select.addEventListener('change',()=>{const item=cart.find(x=>String(x.id)===select.dataset.itemPax);if(!item)return;const p=itemPassengers(item);p[select.dataset.paxType]=Number(select.value);if(p.adults+p.children+p.babies>22){select.value=String(itemPassengers(item)[select.dataset.paxType]);return}item.passengers=p;item.last_group_size=p.adults+p.children+p.babies;const tour=tours.find(x=>x.id===item.id),fit=(tour?.vehiclePrices||[]).filter(v=>Number(v.capacity)>=item.last_group_size).sort((a,b)=>Number(a.capacity)-Number(b.capacity))[0];if(fit){item.transportation_type=fit.vehicle_name;item.vehicle_price_cents=fit.price_cents;item.vehicle_currency=fit.currency}saveCart()}));
 box.querySelectorAll('[data-remove-tour]').forEach(button=>button.addEventListener('click',()=>{cart=cart.filter(item=>String(item.id)!==button.dataset.removeTour);saveCart()}));
 box.querySelectorAll('[data-tour-date]').forEach(input=>input.addEventListener('change',()=>{const item=cart.find(x=>String(x.id)===input.dataset.tourDate);if(!item)return;if(cartDateConflict(cart,input.value,item.id)){cartToast('You can only add one tour per date. Choose a different date.');input.value=item.date||'';return}item.date=input.value;saveCart()}));
}
function changeQty(id,d){if(d<0)removeTour(id)}
function removeTour(id){cart=cart.filter(x=>x.id!==id);saveCart()}



let modalReturnFocus=null,cartLockedScrollY=0;
function lockCartPage(){if(document.body.classList.contains('modal-open'))return;cartLockedScrollY=window.scrollY||window.pageYOffset||0;document.body.dataset.cartScrollY=String(cartLockedScrollY);document.body.classList.add('modal-open');document.body.style.position='fixed';document.body.style.top='-'+cartLockedScrollY+'px';document.body.style.left='0';document.body.style.right='0';document.body.style.width='100%'}
function unlockCartPage(){if(!document.body.classList.contains('modal-open'))return;const y=Number(document.body.dataset.cartScrollY||cartLockedScrollY||0);document.body.classList.remove('modal-open');document.body.style.removeProperty('position');document.body.style.removeProperty('top');document.body.style.removeProperty('left');document.body.style.removeProperty('right');document.body.style.removeProperty('width');delete document.body.dataset.cartScrollY;window.scrollTo(0,y)}
function showModal(id){const backdrop=document.getElementById(id);if(!document.querySelector('.modal-backdrop.open'))modalReturnFocus=document.activeElement;if(!document.body.classList.contains('modal-open'))lockCartPage();backdrop.classList.add('open');if(id==='cartBackdrop')document.getElementById('openCart')?.setAttribute('aria-expanded','true');const close=backdrop.querySelector('.close');if(close)close.focus()}
function hideModal(id){const backdrop=document.getElementById(id);if(!backdrop?.classList.contains('open'))return;backdrop.classList.remove('open');if(id==='cartBackdrop')document.getElementById('openCart')?.setAttribute('aria-expanded','false');if(!document.querySelector('.modal-backdrop.open')){unlockCartPage();const target=id==='cartBackdrop'?modalReturnFocus:document.getElementById('openCart');if(target&&document.contains(target))target.focus();modalReturnFocus=null}}
document.getElementById('openCart').onclick=()=>showModal('cartBackdrop');
// Keep the existing cart control outside the header so fixed positioning works reliably.
document.body.appendChild(document.getElementById('openCart'));
document.getElementById('closeCart').onclick=()=>hideModal('cartBackdrop');
document.getElementById('continueCart').onclick=()=>hideModal('cartBackdrop');
document.getElementById('closeCheckout').onclick=()=>hideModal('checkoutBackdrop');
['cartBackdrop','checkoutBackdrop'].forEach(id=>{const backdrop=document.getElementById(id);backdrop.addEventListener('click',event=>{if(event.target===backdrop)hideModal(id)})});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const open=document.querySelector('.modal-backdrop.open');if(open)hideModal(open.id)}});

/* One reliable mobile sheet gesture controller shared by homepage and tour pages. */
(function(){
 const backdrop=document.getElementById('cartBackdrop'),modal=backdrop?.querySelector('.tour-cart-modal');
 if(!backdrop||!modal)return;
 let active=false,pointerId=null,startY=0,lastY=0,startAt=0;
 const isMobile=()=>window.matchMedia('(max-width: 600px)').matches;
 modal.addEventListener('pointerdown',event=>{
  if(!isMobile()||!backdrop.classList.contains('open'))return;
  const target=event.target;
  if(!target.closest('.cart-sheet-grip,.tour-cart-head-main')||target.closest('button,select,input,a'))return;
  active=true;pointerId=event.pointerId;startY=lastY=event.clientY;startAt=performance.now();
  modal.classList.add('is-dragging');
  try{target.setPointerCapture?.(event.pointerId)}catch(_){}
  event.preventDefault();
 },{passive:false});
 document.addEventListener('pointermove',event=>{
  if(!active||event.pointerId!==pointerId)return;
  lastY=event.clientY;
  modal.style.setProperty('transform','translate3d(0,'+Math.max(0,lastY-startY)+'px,0)','important');
  event.preventDefault();
 },{passive:false});
 const finish=event=>{
  if(!active||(event&&event.pointerId!==pointerId))return;
  const distance=Math.max(0,lastY-startY),velocity=distance/Math.max(1,performance.now()-startAt);
  active=false;pointerId=null;modal.classList.remove('is-dragging');
  if(distance>90||(distance>28&&velocity>.5)){modal.style.removeProperty('transform');modal.style.removeProperty('transition');hideModal('cartBackdrop');return}
  modal.style.setProperty('transition','transform .24s cubic-bezier(.2,.75,.25,1)','important');
  modal.style.setProperty('transform','translate3d(0,0,0)','important');
  window.setTimeout(()=>{modal.style.removeProperty('transform');modal.style.removeProperty('transition')},260);
 };
 document.addEventListener('pointerup',finish);
 document.addEventListener('pointercancel',finish);
})();

document.getElementById('checkoutBtn').onclick=()=>{if(!cart.length)return;const missingDate=cart.find(item=>!item.date);if(missingDate){const field=document.querySelector('[data-tour-date="'+missingDate.id+'"]');if(field){field.closest('.tour-date-field')?.classList.add('tour-date-missing');field.focus();field.scrollIntoView({behavior:'smooth',block:'center'});}cartToast('Please choose a date for each experience before continuing.');return}const duplicateDates=cart.filter((item,index)=>cart.findIndex(other=>other.date&&other.date===item.date)!==index);if(duplicateDates.length){cartToast('Only one tour can be booked per date. Please choose different dates.');const field=document.querySelector('[data-tour-date="'+duplicateDates[0].id+'"]');field?.focus();return}const tooLarge=cart.some(item=>{const p=itemPassengers(item);return p.adults+p.children+p.babies>22});if(tooLarge){cartToast('A tour has more than 22 passengers. Please contact us for a multiple-vehicle quote.');return}hideModal('cartBackdrop');showModal('checkoutBackdrop');document.getElementById('checkoutDate').value=cart[0]?.date||document.getElementById('searchDate')?.value||'';const paxTotal=cart.reduce((sum,item)=>{const p=itemPassengers(item);return sum+p.adults+p.children+p.babies},0);document.getElementById('checkoutPassengers').value=paxTotal};
document.getElementById('checkoutForm').onsubmit=async e=>{
 e.preventDefault();if(!cart.length)return;
 const data=Object.fromEntries(new FormData(e.target));data.date=data.date||cart[0]?.date||'';
 const items=cart.map(x=>{const t=tours.find(y=>y.id===x.id),p=itemPassengers(x),people=p.adults+p.children+p.babies,vehicle=vehicleFor(x,people);return {tour:t?.name||x.id,tour_id:x.id,travel_date:x.date||data.date,quantity:1,adults:p.adults,children:p.children,babies:p.babies,vehicle_name:vehicle?.vehicle_name||''}});
 const apiBase=(window.MAUTAXI_API_URL||'').replace(/\/$/,'');
 if(apiBase){
  const bookingKey=e.target.dataset.bookingKey||(window.crypto?.randomUUID?window.crypto.randomUUID():'mt-'+Date.now()+'-'+Math.random().toString(36).slice(2));
  e.target.dataset.bookingKey=bookingKey;
  try{
   const response=await fetch(apiBase+'/api/v1/bookings',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':bookingKey},body:JSON.stringify({booking:{customer_name:data.name,customer_email:data.email,customer_phone:data.phone,travel_date:data.date,pickup_details:data.pickup,special_requests:data.notes},items})});
   const result=await response.json();if(!response.ok)throw new Error((result.errors||[result.error||'Unable to save booking']).join(', '));
   const saved={...result,created_at:new Date().toISOString(),customer:data};localStorage.setItem('mautaxi_last_request',JSON.stringify(saved));
   cart=[];saveCart();hideModal('checkoutBackdrop');cartToast('Request received. Your reference is '+result.reference+'. Our team will confirm availability.');e.target.reset();delete e.target.dataset.bookingKey;return
  }catch(error){cartToast('We could not save your booking online: '+error.message);return}
 }
 const reference='MT-'+Date.now().toString().slice(-8);
 const summary={reference,createdAt:new Date().toISOString(),customer:data,items:items.map(x=>({...x,status:'Awaiting availability and secure SBM payment link'})),status:'Awaiting availability and secure SBM payment link'};
 localStorage.setItem('mautaxi_last_request',JSON.stringify(summary));
 const lines=['Hello MauTaxi Tours, I would like to make a booking and pay securely by card through SBM.','Booking enquiry reference: '+reference,'Name: '+data.name,'Email: '+data.email,'Mobile: '+data.phone,'Travel date: '+data.date,'Pickup: '+data.pickup,'Special requests: '+(data.notes||'None'),'Selected experiences:'];
 items.forEach(x=>lines.push('- '+x.tour+' | Date: '+x.travel_date+' | '+x.adults+' adults, '+x.children+' children, '+x.babies+' babies | vehicle '+x.vehicle_name));
 lines.push('Please confirm availability and send me the secure SBM payment link for the final amount.');
 const url='https://wa.me/23058224412?text='+encodeURIComponent(lines.join(String.fromCharCode(10)));
 window.open(url,'_blank','noopener');document.getElementById('checkoutBackdrop').classList.remove('open');cartToast('Booking enquiry prepared. Please send the WhatsApp message to receive your SBM payment link.');
};


/* Synchronise the same cart when another MauTaxi tab changes it. */
window.addEventListener('storage',event=>{
 if(event.key!==window.MAUTAXI_CART_STATE.key)return;
 cart=window.MAUTAXI_CART_STATE.load();
 const count=document.getElementById('cartCount');if(count)count.textContent=cart.length;
 const tripCount=document.getElementById('homeTripCount');if(tripCount)tripCount.textContent='('+cart.length+')';
 renderCart();
});

/* Initialise once all page data and the shared cart shell are available. */
if(typeof renderTours==='function')renderTours();
saveCart();
const cartCurrency=document.getElementById('cartCurrencySelect');
if(cartCurrency&&window.MAUTAXI_CURRENCY){cartCurrency.value=window.MAUTAXI_CURRENCY.getCurrency();cartCurrency.addEventListener('change',()=>{window.MAUTAXI_CURRENCY.setCurrency?.(cartCurrency.value);renderCart()})}
document.addEventListener('mautaxi:currencychange',()=>{const selector=document.getElementById('cartCurrencySelect');if(selector&&window.MAUTAXI_CURRENCY)selector.value=window.MAUTAXI_CURRENCY.getCurrency();renderCart()});
