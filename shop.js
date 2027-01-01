{
const CFG=window.SHOP_FIREBASE;
const DEMO=window.SHOP_DEMO===true;
const CLOUD=!DEMO&&!!CFG?.config?.apiKey;
const K=DEMO?'uigo_demo_v2':'uigo_carts_v2';
const readLocal=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
let warnedStorage=false;
const putLocal=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{if(!warnedStorage){warnedStorage=true;toast('Хранилище недоступно. Изменения только в памяти')}return false}};
const digits=s=>String(s||'').replace(/\D/g,'');
const normPh=ph=>{let d=digits(ph);if(d.length===10&&d[0]==='0')d='996'+d.slice(1);else if(d.length===9)d='996'+d;return d};
const WA_DEF='+996509522100';
const waNum=()=>{const d=normPh(S.settings.wa==null?WA_DEF:S.settings.wa);return d.length>=10?d:''};
const waUrl=t=>'https://wa.me/'+waNum()+(t?'?text='+encodeURIComponent(t):'');
const TGI='<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="fill:#2AABEE;stroke:none"><path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm5.56 8.16-1.97 9.28c-.15.66-.54.82-1.09.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.61.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.84.95z"/></svg>';
const WAI='<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="fill:#25D366;stroke:none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
const fmtPh=p=>{const d=String(p||'');return /^996\d{9}$/.test(d)?'+996 '+d.slice(3,6)+' '+d.slice(6,9)+' '+d.slice(9):d};
// Firebase хранит вход по номеру как служебный адрес. SAFE — домен самого проекта Firebase, OLD — чужой домен, от него уходим
const SAFE='@uigo-b6535.firebaseapp.com',OLD='@phone.uyut.app';
const mailOf=(ph,dom=SAFE)=>'p'+normPh(ph)+dom;
const mailPh=e=>{const m=/^p(\d+)(@.+)$/.exec(e||'');return m&&(m[2]===SAFE||m[2]===OLD)?m[1]:''};
let FB=null, synced=null, authVersion=0;
// На устройстве остаются корзины и избранное гостя: данные покупателя лежат в его профиле
const localPart=()=>({carts:S.carts,...(S.favs?.guest?.length?{favs:{guest:S.favs.guest}}:{})});
function save(){
 if(DEMO){putLocal(K,JSON.stringify(S));return}
 if(!CLOUD)return;
 putLocal(K,JSON.stringify(localPart()));
 const user=S.session;
 if(!synced||user?.role!=='user'||synced.uid!==user.uid||FB?.auth.currentUser?.uid!==user.uid)return;
 const state=synced, patch={};
 for(const k of ['addrs','favs','recent']){
  const value=S[k][user.phone]||[], encoded=JSON.stringify(value);
  if(encoded!==state[k]){patch[k]=JSON.parse(encoded);state[k]=encoded}
 }
 if(!Object.keys(patch).length)return;
 FB.db.collection('users').doc(user.uid).set(patch,{merge:true}).catch(()=>{
  if(synced!==state)return;
  for(const k of Object.keys(patch))if(state[k]===JSON.stringify(patch[k]))delete state[k];
  toast('Профиль не сохранён. Повторите попытку',save,'Повторить');
 });
}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS=[
 {id:'kitchen',n:'Кухня',c:'#ffd9c7'},{id:'textile',n:'Текстиль',c:'#dfe6ff'},{id:'storage',n:'Хранение',c:'#e6f0d8'},
 {id:'clean',n:'Уборка',c:'#d6f1f4'},{id:'decor',n:'Декор',c:'#f6dcef'},{id:'light',n:'Освещение',c:'#fff1bf'},{id:'bath',n:'Ванная',c:'#d9ecff'},{id:'beauty',n:'Косметика',c:'#fde2e4'}];
const G={
 kitchen:'<path fill="#FFC72C" d="M12 20.500a12 7.500 0 0 1 24 0z"/><path d="M9.500 20.500h29M12 20.500V33a5 5 0 0 0 5 5h14a5 5 0 0 0 5-5V20.500M12 26.500H7.500M36 26.500h4.500"/><circle cx="24" cy="10.500" r="2"/>',
 textile:'<rect x="10" y="29" width="28" height="9" rx="4.500"/><rect fill="#FFC72C" x="10" y="20" width="28" height="9" rx="4.500"/><rect x="12" y="11" width="24" height="9" rx="4.500"/><path d="M30 20v9M34 20v9M10.500 33.500H33M12.500 15.500H31"/>',
 storage:'<path d="M15 20a9 10.500 0 0 1 18 0"/><path d="M12 25l2.400 11.500A3 3 0 0 0 17.300 39h13.400a3 3 0 0 0 2.900-2.500L36 25M20 25l1 14M28 25l-1 14M13.300 32h21.400"/><rect fill="#FFC72C" x="9" y="20" width="30" height="5" rx="2.500"/>',
 clean:'<path d="M18 21h8l4 6v10a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V27z"/><path fill="#FFC72C" d="M14 29h16v7H14z"/><path d="M19 21v-5h6v5M16 9h11l4 3.500V16H16zM28.500 16l2 4.500M36 9.500l2.500-1M36.500 13h2.700M36 16.500l2.500 1"/>',
 decor:'<path fill="#FFC72C" d="M19.500 25h9c-.4 3 5 5 5 9 0 3.500-2.700 6-5.500 6h-8c-2.800 0-5.500-2.500-5.500-6 0-4 5.400-6 5-9z"/><path d="M24 25V9M24 19c-4 0-7-2-7.500-6 4 0 7 2 7.500 6zM24 15.500c.3-4 3-6 7-6.500 0 4-3 6.500-7 6.500z"/>',
 light:'<path d="M24 6v9M20 28a4 4 0 0 0 8 0M24 36v3.500M15.500 34.500l-2 3M32.500 34.500l2 3"/><path fill="#FFC72C" d="M11 28a13 13 0 0 1 26 0z"/>',
 beauty:'<path fill="#FFC72C" d="M12.500 24v-8.500l6-4.500v13z"/><path d="M10.500 24h10v15h-10zM10.500 28.500h10M27 29.500h10.500V36a3 3 0 0 1-3 3H30a3 3 0 0 1-3-3z"/><rect x="25.500" y="24" width="13.500" height="5.500" rx="2"/>',
 bath:'<path d="M12.500 25V13a4.500 4.500 0 0 1 9 0M18.500 13h6M16 37l-1.500 3M32 37l1.500 3"/><path fill="#FFC72C" d="M8.500 25h31v3a9.500 9.500 0 0 1-9.500 9.500H18A9.500 9.500 0 0 1 8.500 28z"/><circle cx="31" cy="18.500" r="2.500"/><circle cx="36" cy="13.500" r="1.500"/>'};
const catOf=id=>CATS.find(c=>c.id===id)||CATS[0];
const glyph=id=>`<svg class="g" viewBox="0 0 48 48" fill="none" stroke="#111" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[id]||G.decor}</svg>`;
const daysAgo=d=>Date.now()-d*864e5;

const SHIP=[{id:'pick',n:'Самовывоз',d:'Сегодня, из магазина',p:0},{id:'std',n:'Обычная доставка',d:'1–2 дня',p:150},{id:'exp',n:'Экспресс',d:'за 3 часа',p:350}];
// Блок «Доставка и оплата»: тексты (settings.terms) и цены доставки (settings.shipP, ключ — название способа) владелец меняет в Настройках.
// Пустое поле — стандартный текст. Цену доставки правила базы сверяют с meta/prices.ship (okOrder), названия способов менять нельзя.
const TERMS={dT:'Доставка по Бишкеку',dD:'1–2 дня',eD:'за 3 часа',pT:'Самовывоз бесплатно',pX:'Можно забрать сегодня',oT:'Оплата при получении',oX:'Наличными, картой или переводом',wX:'Цена снижается сама, цвета можно смешивать'};
const term=k=>String((S.settings.terms||{})[k]||'').trim()||TERMS[k];
const shipOf=(id,settings=S.settings)=>{const x=SHIP.find(s=>s.id===id)||SHIP[1],n=(settings.shipP||{})[x.n];return{...x,p:x.id!=='pick'&&Number.isInteger(n)&&n>=0?n:x.p,d:x.id==='pick'?term('pX'):x.id==='std'?term('dD'):term('eD').replace(/^./,c=>c.toUpperCase())}};
const shipM=id=>{const p=shipOf(id).p;return p?money(p):'бесплатно'};
const shipTx=()=>`${esc(term('dD'))}, ${shipM('std')}. Экспресс ${esc(term('eD'))}, ${shipM('exp')}`;
const PAY=[{id:'cash',n:'Наличными при получении'},{id:'card',n:'Картой курьеру'},{id:'transfer',n:'Переводом на карту'}];
const seed=()=>{
 return{settings:{name:'UiGo',cur:'сом',th:10,newDays:14,promos:'ДОМ10 10 Скидка 10% на первый заказ\nОПТ5 5 Дополнительно 5% для оптовиков'},
  owner:DEMO?{login:'admin',pass:'Admin123'}:null,users:DEMO?[{phone:'0555000111',name:'Айгерим',pass:'User1234'}]:[],
  products:[],orders:[],carts:{},favs:{},addrs:{},recent:{},session:null,v2:1,v3:1};
};
let S=(DEMO&&readLocal(K))||seed();
function restoreCarts(){
 const old=readLocal('uyut_shop_v1'), stored=readLocal(K);
 const carts=stored?.carts||{};
 if(old?.carts){
  if(old.carts.guest)carts.guest??=old.carts.guest;
  const u=old.session;
  if(u?.uid&&u.role==='user'&&old.carts[u.phone])carts['uid:'+u.uid]??=old.carts[u.phone];
 }
 S.carts=carts;
 if(Array.isArray(stored?.favs?.guest))S.favs={...S.favs,guest:stored.favs.guest.filter(x=>typeof x==='string')};
 if(old&&putLocal(K,JSON.stringify(localPart())))try{localStorage.removeItem('uyut_shop_v1')}catch{}
}
if(!S.carts)S.carts={};
if(!S.v3){S.favs=S.favs||{};S.addrs=S.addrs||{};S.recent=S.recent||{};if(S.settings.promos==null)S.settings.promos='ДОМ10 10 Скидка 10% на первый заказ\nОПТ5 5 Дополнительно 5% для оптовиков';S.v3=1}
if(!S.v4){if(S.settings.name==='Уютный дом')S.settings.name='UiGo';S.v4=1}
if(!S.sups)S.sups=[];
if(!S.reviews)S.reviews=[];
if(!S.costs)S.costs={};

const src=p=>p.img||'';
const MAX_PICS=10,MAX_PICB=950e3,picC={},picRef=id=>FB.db.collection('meta').doc('photos_'+id);
const okPics=a=>(Array.isArray(a)?a:[]).filter(x=>x&&typeof x.img==='string'&&x.img).map(x=>({img:x.img,c:typeof x.c==='string'?x.c:''}));
function loadPics(p){
 if(!p.pics)return Promise.resolve([]);if(!CLOUD)return Promise.resolve(okPics((S.pics||{})[p.id]));
 const c=picC[p.id];if(c&&c.at===p.picsAt)return c.pr;
 const n=picC[p.id]={at:p.picsAt,list:c?c.list:[]};
 n.pr=picRef(p.id).get().then(d=>{n.list=okPics(d.exists&&d.data().pics);picsReady(p.id);return n.list});
 n.pr.catch(e=>{console.error('photos',e);setTimeout(()=>{if(picC[p.id]===n)delete picC[p.id]},5000)});
 return n.pr;
}
const picsOf=p=>{if(!p.pics)return[];if(!CLOUD)return okPics((S.pics||{})[p.id]);loadPics(p);return picC[p.id].list};
const photosOf=p=>[...(src(p)?[{img:src(p),c:p.imgColor||''}]:[]),...picsOf(p)];
const photoFor=(p,c)=>{if(!c||p.imgColor===c)return src(p);const x=picsOf(p).find(x=>x.c===c);return x?x.img:src(p)};
// Дополнительные фото догрузились: обновляем только картинки, чтобы не сбить ввод и прокрутку
function picsReady(id){const p=P(id);if(!p)return;
 document.querySelectorAll('[data-cph]').forEach(b=>{const k=b.dataset.cph;if(pidOf(k)===id)b.innerHTML=phIn(p,colOf(k))});
 const g=document.getElementById('galw');if(g&&cur().v==='product'&&cur().id===id){g.innerHTML=gal(p);galGo()}}
const money=n=>Math.round(n).toLocaleString('ru-RU')+' '+S.settings.cur;
const retail=p=>Math.round(p.price*(1-(p.disc||0)/100));
const unitFor=(p,q)=>q>=S.settings.th&&p.whole>0?Math.min(Math.round(p.whole),retail(p)):retail(p);
const isNew=p=>Date.now()-p.created<S.settings.newDays*864e5;
const P=id=>S.products.find(p=>p.id===id);
const me=()=>S.session;
const owner=()=>me()&&me().role==='owner';
const sups=()=>(S.sups||[]).slice().sort((a,b)=>a.name.localeCompare(b.name,'ru'));
const supOf=pid=>(S.sups||[]).find(s=>(s.pids||[]).includes(pid));
const supLine=p=>{if(!owner())return'';const s=supOf(p.id);return`<div class="supl">${ic('truck')}${s?`<b>${esc(s.name)}</b>`:'<span>свой товар</span>'}</div>`};
// Себестоимость видит только владелец. В products её класть нельзя (товары читают все),
// поэтому она лежит в закрытой коллекции suppliers, служебный документ COSTS: costs[id товара] = {время: цена}.
// История по времени нужна, чтобы новая закупочная цена не меняла прибыль старых заказов.
const COSTS='costs-book';
// Ноль начинает период без известной цены. Не пересчитываем прошлые заказы при изменении цены.
function costVersion(history,until=Infinity){
 let last=-1;
 for(const t of Object.keys(history||{}).map(Number))if(t>last&&t<=until)last=t;
 return {at:last,value:last<0?0:history[last]};
}
const costAt=(pid,t)=>costVersion(S.costs?.[pid],t).value;
const costOf=pid=>costAt(pid,Infinity);
function saveCost(pid,c,history=S.costs?.[pid],tr=null,ref=null){
 const prev=costVersion(history);
 if(prev.value===c)return;
 const at=Math.max(Date.now(),prev.at+1);
 if(tr){
  tr.set(ref,{name:'Себестоимость (служебное)',pids:[],costs:{[pid]:{[at]:c}}},{merge:true});
 }else{
  S.costs ||= {};
  S.costs[pid]={...history,[at]:c};
 }
}
const pct=n=>(Math.round(n*10)/10).toLocaleString('ru-RU')+'%';
const markup=(price,cost)=>cost>0?(price/cost-1)*100:0;
const wholeOf=p=>p.whole>0?Math.min(p.whole,retail(p)):0;
// Итог продаж: выручка за товары без доставки, себестоимость и прибыль. Товары без себестоимости в прибыль не входят.
// from и to — границы по дате заказа, без них считается всё время.
function profitSum(from=0,to=Infinity){let rev=0,cost=0,miss=0;const no=new Set();
 S.orders.filter(o=>o.status!=='cancel'&&o.date>=from&&o.date<to).forEach(o=>{const k=o.goods>0?1-(o.disc||0)/o.goods:1;(o.items||[]).forEach(i=>{const c=costAt(i.pid,o.date),v=i.unit*i.qty*k;if(c){rev+=v;cost+=c*i.qty}else{miss+=v;no.add(i.pid)}})});
 return{rev,cost,profit:rev-cost,miss,no:no.size}}
// Садака: 10% от прибыли за неделю, с понедельника по воскресенье. ago — сколько недель назад. При убытке садака 0.
const SADAKA=.1;
function weekOf(ago){const a=new Date();a.setHours(0,0,0,0);a.setDate(a.getDate()-(a.getDay()+6)%7-ago*7);const b=new Date(a);b.setDate(b.getDate()+7);return[a,b]}
function sadaka(ago){const[a,b]=weekOf(ago),x=profitSum(+a,+b);return{...x,a,b,sum:Math.round(Math.max(0,x.profit)*SADAKA)}}
const costLine=p=>{const c=costOf(p.id);if(!c)return'<div class="cst none">Себестоимость не указана</div>';const a=retail(p)-c,w=wholeOf(p);
 return`<div class="cst">Себестоимость: <b>${money(c)}</b></div><div class="cst">Прибыль: <b class="${a<0?'neg':'pos'}">${money(a)}</b>${w?`, опт <b class="${w<c?'neg':'pos'}">${money(w-c)}</b>`:''}</div>`};
const prof=()=>CLOUD?(S.profile||{}):(S.users.find(x=>x.phone===(me()||{}).phone)||{});
const key=()=>me()&&me().role==='user'?me().phone:'guest';
const cartKey=()=>CLOUD?(me()?.role==='user'&&me().uid?'uid:'+me().uid:'guest'):key();
const cart=()=>{const k=cartKey();return S.carts[k]||(S.carts[k]={})};
const favs=()=>S.favs[key()]||(S.favs[key()]=[]);
const addrs=()=>S.addrs[key()]||(S.addrs[key()]=[]);
const recent=()=>S.recent[key()]||(S.recent[key()]=[]);
// Отзывы: один отзыв от покупателя на товар, оставить можно после доставленного заказа с этим товаром
const revs=pid=>(S.reviews||[]).filter(r=>r.pid===pid).sort((a,b)=>b.date-a.date);
const rstat=pid=>{const a=revs(pid),c=[0,0,0,0,0];a.forEach(r=>c[r.stars-1]++);return{n:a.length,r:a.length?a.reduce((x,r)=>x+r.stars,0)/a.length:0,c}};
const meId=()=>me()?(CLOUD?me().uid:me().phone):'';
const myRev=pid=>me()&&me().role==='user'?(S.reviews||[]).find(r=>r.id===pid+'_'+meId()):null;
const myOrders=()=>me()&&me().role==='user'?S.orders.filter(o=>CLOUD?o.uid===me().uid:o.phone===me().phone):[];
// Отмена не удаляет orderLocks. Даже отменённый заказ считается первым.
const firstPromoAvailable=()=>!me()||owner()||(!st.loadingOrders&&!myOrders().length&&st.usedFirstBy!==meId());
const availablePromos=()=>promos().filter(x=>!firstOnly(x)||firstPromoAvailable());
const boughtIn=pid=>myOrders().filter(o=>o.status==='done'&&(o.items||[]).some(i=>i.pid===pid)).sort((a,b)=>b.date-a.date)[0]||null;
const starRow=(v,cls='')=>`<span class="srow ${cls}" aria-label="Оценка ${(+v).toFixed(1)} из 5">${[1,2,3,4,5].map(i=>`<i class="${v>=i-.25?'on':v>=i-.75?'half':''}">★</i>`).join('')}</span>`;
// Улицы и микрорайоны Бишкека для подсказок в адресе
const DISTR=['Ленинский','Октябрьский','Первомайский','Свердловский'];
const STREETS=['пр. Чуй','пр. Манаса','пр. Жибек Жолу','пр. Чынгыза Айтматова','пр. Дэн Сяопина','пр. Юнусалиева','бул. Эркиндик','бул. Молодой Гвардии','Южная магистраль','ул. Абая','ул. Абдрахманова','ул. Абдымомунова','ул. Айни','ул. Ахунбаева','ул. Алма-Атинская','ул. Анкара','ул. Ауэзова','ул. Байтик Баатыра','ул. Бакаева','ул. Баялинова','ул. Бейшеналиевой','ул. Белинская','ул. Боконбаева','ул. Валиханова','ул. Ватутина','ул. Гагарина','ул. Гоголя','ул. Горького','ул. Гражданская','ул. Жукеева-Пудовкина','ул. Жумабека','ул. Ибраимова','ул. Интергельпо','ул. Исанова','ул. Калыка Акиева','ул. Карасаева','ул. Киевская','ул. Кулатова','ул. Кулиева','ул. Курманжан Датка','ул. Ленинградская','ул. Лермонтова','ул. Логвиненко','ул. Льва Толстого','ул. Малдыбаева','ул. Масалиева','ул. Матыева','ул. Медерова','ул. Мичурина','ул. Московская','ул. Огонбаева','ул. Орозбекова','ул. Осмонкула','ул. Панфилова','ул. Профсоюзная','ул. Пушкина','ул. Раззакова','ул. Садырбаева','ул. Скрябина','ул. Суеркулова','ул. Суюмбаева','ул. Табышалиева','ул. Тимирязева','ул. Тоголок Молдо','ул. Токомбаева','ул. Токтогула','ул. Токтоналиева','ул. Турусбекова','ул. Тыныстанова','ул. Уметалиева','ул. Усенбаева','ул. Фрунзе','ул. Чокморова','ул. Шабдан Баатыра','ул. Шевченко','ул. Шопокова','ул. Элебаева','мкр. Асанбай','мкр. Аламедин-1','мкр. Восток-5','мкр. Джал','мкр. Джал-23','мкр. Джал-29','мкр. Джал-30','мкр. Верхний Джал','мкр. Средний Джал','мкр. Нижний Джал','мкр. Кок-Жар','мкр. Магистраль','мкр. Тунгуч','мкр. Улан','мкр. Улан-2','мкр. Учкун','мкр. Юг-2','мкр. Пишпек','мкр. 3','мкр. 4','мкр. 5','мкр. 6','мкр. 7','мкр. 8','мкр. 9','мкр. 10','мкр. 11','мкр. 12','ж/м Ак-Орго','ж/м Ак-Ордо','ж/м Ала-Тоо','ж/м Арча-Бешик','ж/м Бакай-Ата','ж/м Дордой','ж/м Калыс-Ордо','ж/м Кара-Жыгач','ж/м Келечек','ж/м Колмо','ж/м Кызыл-Аскер','ж/м Рухий Мурас'];
const stBase=x=>x.toLowerCase().replace(/^(ул|пр|мкр|бул|ж\/м)\.?\s*/,'');
const stFind=q=>{q=stBase(q.trim());if(!q)return[];const sc=x=>{const b=stBase(x);return b.startsWith(q)?0:b.split(/[\s-]+/).some(w=>w.startsWith(q))?1:b.includes(q)?2:9};return STREETS.map(x=>[sc(x),x]).filter(a=>a[0]<9).sort((a,b)=>a[0]-b[0]).slice(0,8).map(a=>a[1])};
const okQty=q=>Number.isInteger(q)&&q>0;
// Цвета товара: p.colors — список названий, его задаёт владелец. Нет списка — товар без выбора цвета.
// Остаток, оптовая цена и строка заказа общие на товар: правила базы проверяют заказ по товарам, а не по цветам.
const COLORS=[['Белый','#ffffff'],['Чёрный','#1b1b1b'],['Серый','#9a9a9a'],['Бежевый','#e3cfae'],['Коричневый','#7a4a2b'],['Красный','#d92d20'],['Бордовый','#7d1328'],['Розовый','#f59bb8'],['Оранжевый','#f5821f'],['Жёлтый','#fdd017'],['Зелёный','#2f9e44'],['Голубой','#7cc4f0'],['Синий','#2257c4'],['Фиолетовый','#7b3fb5'],['Золотой','#c9a227'],['Серебристый','#c6cbd1']];
const MAX_COL=20;
const colorsOf=p=>Array.isArray(p&&p.colors)?p.colors.filter(c=>c&&typeof c==='string'):[];
const dot=n=>{const c=COLORS.find(x=>x[0]===n);return c?`<i style="background:${c[1]}"></i>`:''};
// Ключ в корзине: «товар» или «товар|цвет»
const pidOf=k=>k.split('|')[0],colOf=k=>k.slice(pidOf(k).length+1),keyOf=(pid,c)=>c?pid+'|'+c:pid;
const cardKey=p=>{const c=colorsOf(p);return keyOf(p.id,c.length===1?c[0]:'')};
// Строки корзины. q — сколько войдёт в заказ с учётом общего остатка; pick — цвет не выбран или его больше нет
const lines=()=>{const c=cart(),left={};return Object.keys(c).filter(k=>P(pidOf(k))).map(k=>{const p=P(pidOf(k)),cs=colorsOf(p),col=colOf(k),pick=cs.length>0&&!cs.includes(col);
 if(!(p.id in left))left[p.id]=Math.max(0,Math.floor(p.stock));const q=pick?0:Math.max(0,Math.min(Math.floor(c[k])||0,left[p.id]));left[p.id]-=q;return{k,p,col:cs.length?col:'',pick,q}})};
const inCart=pid=>lines().filter(l=>l.p.id===pid).reduce((a,l)=>a+l.q,0);
const noColor=()=>lines().find(l=>l.pick&&l.p.stock>0);
const cartCount=()=>lines().reduce((a,l)=>a+(l.pick?Math.min(cart()[l.k],Math.max(0,l.p.stock)):l.q),0);
const colTx=i=>(i.colors||[]).length?'Цвет: '+(i.colors.length===1?i.colors[0].n:i.colors.map(c=>c.n+' '+c.q+' шт').join(', ')):'';
// Заказ из базы мог прислать кто угодно: числа приводим к числам, чтобы вместо них нельзя было подсунуть код страницы
const cleanOrd=o=>{const n=x=>typeof x==='number'&&isFinite(x)?x:0;return{...o,goods:n(o.goods),disc:n(o.disc),ship:n(o.ship),total:n(o.total),date:n(o.date),
 // в новых заказах количество и цену берём из карт q и u: их проверили правила базы
 items:(Array.isArray(o.items)?o.items:[]).filter(i=>i&&typeof i==='object').map(i=>({...i,qty:n(o.at&&o.q?o.q[i.pid]:i.qty),unit:n(o.at&&o.u?o.u[i.pid]:i.unit),
  colors:(Array.isArray(i.colors)?i.colors:[]).filter(c=>c&&typeof c.n==='string'&&okQty(c.q)).slice(0,MAX_COL).map(c=>({n:c.n.slice(0,40),q:c.q}))}))}};
// Покупателю видны только его заказы, по ним нельзя судить, что продаётся лучше
const sold=id=>CLOUD&&!owner()?0:S.orders.filter(o=>o.status!=='cancel').reduce((a,o)=>a+o.items.filter(i=>i.pid===id&&okQty(i.qty)).reduce((x,i)=>x+i.qty,0),0);
const promos=(settings=S.settings)=>String(settings.promos||'').split('\n').map(l=>l.trim().match(/^(\S+)\s+(\d+)\s*(.*)$/)).filter(Boolean).map(m=>({code:m[1].toUpperCase(),pct:Math.min(90,+m[2]),d:m[3]||''}));
// c — цвет: если у него есть своё фото, покажем его
const phIn=(p,c)=>{const u=photoFor(p,c);return u?`<img src="${esc(u)}" alt="" loading="lazy">`:glyph(p.cat)};
const img=(p,cls='ph',c='')=>`<div class="${cls}"${c?` data-cph="${esc(keyOf(p.id,c))}"`:''}>${phIn(p,c)}</div>`;

const I={back:'<path d="M15 5l-7 7 7 7"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',filter:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',home:'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',cart:'<path d="M3 4h2l2.4 11h10.8L21 8H7"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
orders:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',pin:'<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
sort:'<path d="M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5"/>',tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',wallet:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h5M3 9h18"/>',chev:'<path d="M9 5l7 7-7 7"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',warn:'<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>',redo:'<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4"/>',clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',plus:'<path d="M12 5v14M5 12h14"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',logout:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',truck:'<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',phone:'<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>'};
// полка с вещами: кнопка «Каталог», одна вещь залита жёлтым
I.grid='<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.500" y="13.5" width="6.5" height="6.5" rx="1.8"/>';
I.shelf='<rect x="5" y="4" width="6" height="7" fill="#FFC72C"/><path d="M3 11h18M3 20h18M15 11V6h4v5M6 20v-4h5v4M14.500 20a2.500 3 0 0 1 5 0"/>';
const ic=(k,c='i')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
let toastT;function toast(t,undo,action='Вернуть'){let d=document.querySelector('.toast');if(!d){d=document.createElement('div');d.className='toast';document.body.appendChild(d)}d.setAttribute('role','status');d.textContent=t;st.undo=undo||null;if(undo){const b=document.createElement('button');b.textContent=action;b.dataset.undo='';d.appendChild(b)}clearTimeout(toastT);toastT=setTimeout(()=>d.remove(),undo?5000:2200)}

/* навигация */
const st={tab:'home',stack:[{v:'home'}],f:{cats:[],min:'',max:'',sort:'pop',sale:false,whole:false,neu:false,stock:false},q:'',ck:{addr:null,ship:'std',promo:'',pay:'cash'},adm:'sum',ordF:'all',myF:'active',lm:'in',edit:null};
if(CLOUD)restoreCarts();
const cur=()=>st.stack[st.stack.length-1];
// Каждый экран — отдельная запись в истории браузера: системная кнопка «Назад» листает экраны, а не закрывает магазин.
// Вместе с экраном храним фильтры и прокрутку, чтобы вернуться на то же место.
const snap=y=>({nav:1,n:st.n||0,tab:st.tab,stack:st.stack,f:{...st.f,cats:[...st.f.cats]},q:st.q,y});
const hist=(m,y)=>{try{history[m](snap(y),'')}catch(e){}};
const go=(fn,rep)=>{if(!rep){hist('replaceState',scrollY);st.n=(st.n||0)+1}fn();hist(rep?'replaceState':'pushState',0);render();scrollTo(0,0)};
const push=(v,o={},pre)=>go(()=>{pre&&pre();st.stack=[...st.stack,{v,...o}]});
const back=()=>{if(st.n>0)history.back();else if(st.stack.length>1)go(()=>{st.stack=st.stack.slice(0,-1)},true);else tab('home',true)};
const tab=(t,rep)=>{if(!rep&&st.tab===t&&st.stack.length===1){render();scrollTo({top:0,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return}go(()=>{st.tab=t;st.stack=[{v:t}]},rep)};
try{history.scrollRestoration='manual'}catch(e){}
addEventListener('popstate',e=>{const h=e.state;if(!h||!h.nav)return;
 if(L.innerHTML){st.n=h.n+1;hist('pushState',scrollY);if(!st.lock)closeS();return}
 Object.assign(st,{n:h.n,tab:h.tab,stack:h.stack,f:h.f,q:h.q});
 if(['checkout','addr','promo'].includes(cur().v)&&(!me()||owner())||cur().v==='checkout'&&!calc().items.length){st.tab=owner()?'adm':'home';st.stack=[{v:st.tab}]}
 render();scrollTo(0,h.y||0)});
const A=document.getElementById('app');

const more=(attr,t='Все')=>`<button class="more" ${attr}>${t}${ic('chev')}</button>`;
// Крупная цена: число большое, валюта маленькая
const mny=n=>`${Math.round(n).toLocaleString('ru-RU')}<sup> ${esc(S.settings.cur)}</sup>`;
// Цена товара: со скидкой — красная, рядом старая
const priceOf=p=>p.disc?`<span class="tag big">${mny(retail(p))}</span><s class="old">${Math.round(p.price).toLocaleString('ru-RU')}</s>`:`<span class="big">${mny(p.price)}</span>`;
const bar=(title,right='')=>`<div class="bar"><button class="ib" data-back aria-label="Назад">${ic('back')}</button><h1>${title}</h1>${right}</div>`;

const stars=p=>{const x=rstat(p.id);return x.n?`<span class="stars"><em>★</em><b>${x.r.toFixed(1)}</b> (${x.n})</span>`:''};
function card(p){
 const r=retail(p),f=favs().includes(p.id),s=sold(p.id);
 const w=wholeOf(p),nc=colorsOf(p).length;
 const bulk=['list','search'].includes(cur().v) && st.f.whole && availableWholesale(p);
 const bulkLabel='от '+S.settings.th+' шт.';
 return`<div class="card ${p.stock>0?'':'soldout'}"><button class="cbody" data-open="${p.id}" aria-label="${esc(p.name)}, ${bulk?money(w)+' '+bulkLabel:money(r)}">
 <div class="ph">${src(p)?`<img src="${esc(src(p))}" alt="" loading="lazy">`:glyph(p.cat)}${p.disc?`<span class="badge">−${p.disc}%</span>`:isNew(p)?'<span class="badge n">Новинка</span>':s>5?'<span class="badge hit">Хит</span>':''}</div>
 <div class="stk">${stockTx(p)}</div>
 <div class="nm">${esc(p.name)}</div>
 ${nc>1||rstat(p.id).n?`<div class="meta">${stars(p)}${nc>1?`<span>${nc} ${plural(nc,'цвет','цвета','цветов')}</span>`:''}</div>`:''}${supLine(p)}
 ${bulk?`<div class="opt">В розницу ${money(r)}</div>`:availableWholesale(p)?`<div class="opt"><b>${money(w)}</b> от ${S.settings.th} шт.</div>`:''}
 <div class="pr">${bulk?`<span class="big bulk">${mny(w)}</span><span class="bulk-min">${bulkLabel}</span>`:priceOf(p)}</div></button>
 ${p.stock>0&&!owner()?`<div class="qa">${bulk?`<button class="btn view-price" data-open="${p.id}">Выбрать ${ic('chev')}</button>`:addBtn(cardKey(p))}</div>`:''}<button class="heart ${f?'on':''}" data-fav="${p.id}" aria-label="${f?'Удалить из избранного':'В избранное'}" aria-pressed="${f}">${ic('heart')}</button></div>`;
}
// Покупателю важно, когда товар заканчивается, владельцу — точный остаток
const stockTx=p=>!(p.stock>0)?'<span class="zero">Нет в наличии</span>':!owner()&&p.stock<10?`<span class="low">Осталось ${p.stock} шт</span>`:`<span>В наличии${owner()?' '+p.stock+' шт':''}</span>`;
const addIn=t=>`${ic('plus','i p')}<span class="t">${t}</span>`;
const addBtn=id=>{const k=esc(id),p=P(id);
 // у товара несколько цветов: «+» открывает выбор, на кнопке видно, сколько уже в корзине
 if(p&&colorsOf(p).length>1){const n=inCart(id);return`<span class="adw" data-adw="${k}"><button class="addc ${n?'in':''}" data-cols="${k}" aria-label="Выбрать цвет${n?`, в корзине ${n} шт`:''}">${n?`<span class="t">В корзине</span>${n}`:addIn('Выбрать цвет')}</button></span>`}
 const n=cart()[id]||0;return`<span class="adw" data-adw="${k}">${n?`<button data-dec="${k}" aria-label="Убрать одну штуку">−</button><b aria-label="В корзине ${n} шт">${n}</b><button data-add="${k}" aria-label="Добавить ещё">+</button>`:`<button class="addc" data-add="${k}" aria-label="Добавить в корзину">${addIn('В корзину')}</button>`}</span>`};
const syncAdd=id=>{tabs();new Set([id,pidOf(id)]).forEach(x=>document.querySelectorAll(`[data-adw="${CSS.escape(x)}"]`).forEach(b=>{b.outerHTML=addBtn(x)}));if(cur().v==='cart')render()};
function colSheet(p){sheet(`<div><h3>Выберите цвет</h3><p class="muted">${esc(p.name)}</p></div><div>${colorsOf(p).map(c=>`<div class="crow">${p.pics||p.imgColor?img(p,'ph',c):''}${dot(c)}<span>${esc(c)}</span>${addBtn(keyOf(p.id,c))}</div>`).join('')}</div><button class="btn" data-close>Готово</button>`)}
const grid=a=>a.length?`<div class="grid">${a.map(card).join('')}</div>`:'';

// логотип: картинка владельца, разрезанная на слои (свет, буквы, лампа без света, лампа со светом), чтобы лампа качалась и мигала
const LOGO=(im=>im('glow','hl-glow')+im('letters')+`<span class="hl-lamp">${im('lamp-off')}${im('lamp','hl-glow')}</span>`)((n,c='')=>`<img class="${c}" src="logo/${n}.webp" alt="" decoding="sync" draggable="false">`);
const hLogo=(c='')=>`<span class="hlogo ${c}" role="img" aria-label="UiGo" style="--t:-${Math.round(performance.now())}ms">${LOGO}</span>`;
const skel=()=>`<div class="grid skel" aria-label="Загружаем товары">${'<div class="card"><i></i><u></u><u></u></div>'.repeat(4)}</div>`;
// Акции: товары со скидкой, промокод на первый заказ и цена от N штук. Всё берётся из товаров и настроек,
// поэтому раздел не пустеет, когда скидок на товары нет.
const LAMP='<svg class="lamp" viewBox="0 0 180 204" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><defs><linearGradient id="lcone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g><path d="M62 92h72l42 112H20z" fill="url(#lcone)"/><path d="M98-10v52" stroke="#111" stroke-width="2.5"/><circle cx="98" cy="91" r="11" fill="#fff"/><path d="M58 91a40 46 0 0 1 80 0z" fill="#111"/><path d="M91 38h14v8H91z" fill="#111"/></g></svg>';
function deals(){
 const live=S.products.filter(p=>p.stock>0);
 const pic=p=>src(p)?`<img src="${esc(src(p))}" alt="">`:`<i>${glyph(p.cat)}</i>`;
 const sale=live.filter(p=>p.disc>0).sort((a,b)=>b.disc-a.disc).slice(0,4).map(p=>`<button class="ban" data-open="${p.id}"><div class="bt"><small>Скидка</small><b class="red">−${p.disc}%</b><h3>${esc(p.name)}</h3><p>${money(retail(p))}<s>${money(p.price)}</s></p></div>${pic(p)}</button>`);
 const used=!firstPromoAvailable()||(CLOUD&&!seen.s);
 const code=used?[]:promos().filter(firstOnly).slice(0,1).map(x=>{const on=st.ck.promo===x.code;return`<button class="ban promo" ${owner()?'data-adm="set"':`data-akpromo="${esc(x.code)}"`}><div class="bt"><small>На первый заказ</small><b>−${x.pct}%</b><h3>${on?'Промокод применён':'Применить промокод'}</h3><span class="code">${on?ic('ok'):''}${esc(x.code)}</span></div>${LAMP}</button>`});
 return [...sale,...code];
}
// Условия магазина одним блоком: те же цены доставки и порог опта, что и при оформлении
const terms=()=>`<div class="sec"><h2>Доставка и оплата</h2></div><div class="terms"><div>${ic('truck')}<span><b>${esc(term('dT'))}</b><small>${shipTx()}</small></span></div><div>${ic('box')}<span><b>${esc(term('pT'))}</b><small>${esc(term('pX'))}</small></span></div><div>${ic('wallet')}<span><b>${esc(term('oT'))}</b><small>${esc(term('oX'))}</small></span></div><div>${ic('tag')}<span><b>Опт от ${S.settings.th} ${plural(S.settings.th,'штуки','штук','штук')}</b><small>${esc(term('wX'))}</small></span></div></div>${waNum()?`<button class="btn ghost ask" data-wa>${WAI}Написать в магазин</button>`:''}`;
// Избранное: сердечко в шапке, на нём число товаров
const favBtn=()=>{if(owner())return'';const n=favs().filter(P).length;return`<button class="ib fvb" data-go="favs" aria-label="Избранное${n?`, ${n}`:''}">${ic('heart')}${n?`<span class="cnt">${n}</span>`:''}</button>`};
// разделы, в которых есть товары: главная, фильтры, ленты. В каталоге показаны все разделы
const shopSections = () => {
 const populated = new Set(S.products.map(p => p.cat));
 return CATS.filter(c => populated.has(c.id));
};
const availableWholesale = p => p.stock >= S.settings.th && wholeOf(p) > 0 && wholeOf(p) < retail(p);
function arrivalCarousel(items) {
 if (!items.length) return '';
 const many=items.length>1;
 return `<section class="arrivals" aria-label="Новинки" aria-roledescription="карусель">
 <div class="banners">${items.map((p,i)=>`<button class="arrival a${i%3}" data-open="${esc(p.id)}" ${i?'inert':''}>
 <span class="arrival-copy"><small>Новинка</small><strong>${esc(p.name)}</strong><b>${esc(money(retail(p)))}</b><em>Смотреть</em></span>
 <span class="arrival-photo">${src(p)?`<img alt="" src="${esc(src(p))}" ${i?'loading="lazy"':'fetchpriority="high"'}>`:glyph(p.cat)}</span>
 </button>`).join('')}</div>
 <div class="arrival-nav"><button class="more" data-list="neu" aria-label="Все новинки">Все новинки</button>
 ${many?`<div class="arrival-ctl" role="group" aria-label="Прокрутка новинок">
 <button data-slide="-1" aria-label="Предыдущая новинка">${ic('back')}</button>
 ${items.length>7?'':`<span class="dots" aria-hidden="true">${items.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</span>`}
 <span class="arrival-count ${items.length>7?'':'sr'}"><span>1</span> / ${items.length}</span>
 <button data-slide="1" aria-label="Следующая новинка">${ic('chev')}</button></div>
 <button data-rotate aria-label="Остановить прокрутку">
  <svg viewBox="0 0 36 36" aria-hidden="true">
   <circle class="countdown" cx="18" cy="18" r="15" pathLength="100"/>
   <path class="playback-icon"/>
  </svg>
 </button>`:''}</div></section>`;
}
let unmountArrivals;
function mountArrivals() {
 unmountArrivals?.();
 unmountArrivals=null;
 const box=document.querySelector('.arrivals');
 if(!box)return;
 const rail=box.querySelector('.banners'), slides=[...rail.children], n=slides.length;
 if(n<2)return;
 const count=box.querySelector('.arrival-count span'), toggle=box.querySelector('[data-rotate]');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const delay=5000;
 const ring=toggle.querySelector('.countdown');
 const progress=reduced.matches?null:ring.animate?.([{strokeDashoffset:'100'},{strokeDashoffset:'0'}],{duration:delay,fill:'forwards'});
 const page=cur();
 let index=0, touching=false, timer, snapTimer;
 // шаг прокрутки: слайд с промежутком, справа виден край следующего
 const width=()=>slides[1].offsetLeft-slides[0].offsetLeft;
 const end=()=>rail.scrollWidth-rail.clientWidth;
 const at=i=>Math.min(i*width(),end());
 const dots=box.querySelectorAll('.dots i');
 const align=()=>{
  if(rail.isConnected&&!touching && Math.abs(rail.scrollLeft-at(index))>1)
   rail.scrollLeft=at(index);
 };
 const observer=window.ResizeObserver && new ResizeObserver(align);
 observer?.observe(rail);
 unmountArrivals=()=>{
  clearTimeout(timer);
  clearTimeout(snapTimer);
  observer?.disconnect();
  progress?.cancel();
 };
 const paused=()=>page.stopRotation ?? reduced.matches;
 function update(i) {
  index=i;
  // на широком экране рядом с последним слайдом целиком виден и предыдущий, его тоже можно открыть
  slides.forEach((s,j)=>{s.inert=j!==i&&(j>i||j*width()<at(i)-1)});
  page.arrival=slides[i].dataset.open;
  count.textContent=String(i+1);
  dots.forEach((d,j)=>d.classList.toggle('on',i===j));
 }
 function move(delta) {
  clearTimeout(snapTimer);
  let next=index;
  // на широком экране последние слайды видны вместе: лишние остановки пропускаем
  do next=(next+delta+n)%n; while(next!==index&&at(next)===at(index));
  const smooth=!reduced.matches && Math.abs(index-next)===1;
  rail.scrollTo({left:at(next),behavior:smooth?'smooth':'instant'});
  schedule();
 }
 function schedule() {
  if(!box.isConnected)return;
  clearTimeout(timer);
  if(paused()||touching){progress?.cancel();return}
  if(progress){progress.currentTime=0;progress.play()}
  timer=setTimeout(()=>{
   const rect=box.getBoundingClientRect();
   if(document.hidden||document.querySelector('#splash,#mbg')||
      box.querySelector('.arrival:focus-visible')||rect.bottom<=0||rect.top>=innerHeight){schedule();return}
   move(1);
  },delay);
 }
 function playback() {
  toggle.setAttribute('aria-label',paused()?'Включить прокрутку':'Остановить прокрутку');
  toggle.querySelector('.playback-icon').setAttribute('d',paused()?'M14 11.5v13L25 18Z':'M13 12h3.5v12H13zM19.5 12H23v12h-3.5z');
  schedule();
 }
 const saved=slides.findIndex(s=>s.dataset.open===page.arrival);
 if(saved>0){rail.scrollLeft=at(saved);update(saved)}
 rail.addEventListener('scroll',()=>{
  if(!rail.clientWidth)return;
  const i=rail.scrollLeft>=end()-1?n-1:Math.max(0,Math.min(n-1,Math.round(rail.scrollLeft/width())));
  if(i!==index)update(i);
  clearTimeout(snapTimer);
  snapTimer=setTimeout(align,220);
  schedule();
 },{passive:true});
 rail.addEventListener('pointerdown',()=>{touching=true;schedule()});
 const release=()=>{if(touching){touching=false;schedule()}};
 for(const event of ['pointerup','pointercancel','pointerleave'])rail.addEventListener(event,release);
 box.querySelectorAll('[data-slide]').forEach(btn=>btn.onclick=()=>move(Number(btn.dataset.slide)));
 toggle.onclick=()=>{page.stopRotation=!paused();playback()};
 box.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();
  const dir=e.key==='ArrowRight'?1:-1;
  box.querySelector('[data-slide="'+dir+'"]').focus({preventScroll:true});
  move(dir);
 });
 playback();
}
// Новинок нет: на их месте товары со скидкой и промокод
const saleRow=()=>{const a=deals();return a.length?`<div class="banners ${a.length<2?'bans1':''}">${a.join('')}</div>`:''};
function storeHighlights() {
 if(CLOUD && !st.ready) return '';
 const items=S.products.filter(p=>p.stock>0 && isNew(p)).sort((a,b)=>b.created-a.created);
 const cats=shopSections();
 if(!items.length&&!cats.length)return '';
 return `<div class="highlights">
 ${items.length?arrivalCarousel(items):saleRow()}
 ${cats.length?`<div class="cats n${catCols(cats.length)}" role="group" aria-label="Категории">${cats.map(c=>`<button data-list="cat:${c.id}" class="cat"><i>${cPic(c.id)}</i>${c.n}</button>`).join('')}</div>`:''}</div>`;
}
const storeSearch = () => `<button class="sbox" data-go="search" aria-label="Найти товар">${ic('search')}<span>Найти товар</span></button>`;
const popular = () => [...S.products].sort((a,b)=>(b.stock>0)-(a.stock>0)||sold(b.id)-sold(a.id));
// Подборки на цветном фоне: раздел попадает сюда, когда в нём хотя бы два товара с фото в наличии
// сколько плиток в ряд, чтобы в последнем ряду не висела одна
const catCols=n=>n<5?n:n%4&&n%4<3?3:4;
const COLLS=[['Для кухни','kitchen'],['Тёплая спальня','textile'],['Порядок в доме','storage']];
const colls=pop=>COLLS.map(([t,c],i)=>{const a=pop.filter(p=>p.cat===c&&p.stock>0&&src(p)).slice(0,6);
 return a.length<2?'':`<section class="coll k${i}"><div class="sec"><h2>${t}</h2>${more(`data-list="cat:${c}" aria-label="Все: ${t}"`)}</div><div class="crowl">${a.map(card).join('')}</div></section>`}).join('');
function home(){
 const ao=myOrders().filter(actOrd).sort((a,b)=>b.date-a.date)[0];
 const pop=popular();
 return`<div class="bar hbar">${hLogo()}${me()?.role==='user'&&prof().name?`<div class="hello"><small>Здравствуйте</small><b>${esc(prof().name)}</b></div>`:''}${favBtn()}</div><div class="hsearch">${storeSearch()}</div>
 ${ao?`<button class="ostrip" data-tabgo="orders">${ic('truck')}<span class="tx"><b>Заказ №${esc(ao.num)}</b><small>${ao.status==='new'?'Принят':esc(STAT[ao.status])}, ${money(ao.total)}</small></span>${ic('chev')}</button>`:''}
 ${storeHighlights()}
 ${pop.length>4?colls(pop):''}
 ${pop.length?`<div class="sec"><h2>${pop.length>8?'Популярное':'Все товары'}</h2>${pop.length>8?more('data-list="all"','Все товары'):`<button class="more" data-browse>${ic('filter')}Фильтры</button>`}</div>${grid(pop.slice(0,8))}`:CLOUD&&!st.ready?`<div class="sec"><h2>Товары</h2></div>${skel()}`:st.off?`<div class="empty">${ic('box')}<h3>Нет связи с магазином</h3><p>Проверьте подключение. Товары появятся, когда связь восстановится.</p></div>`:`<div class="empty">${ic('box')}<h3>Товаров пока нет</h3>${owner()?'<button class="btn" data-adm="prod">Добавить товар</button>':waNum()?`<button class="btn ghost" data-wa>${WAI}Уточнить наличие</button>`:''}</div>`}
 ${reelsHome()}
 ${owner()?'':terms()}`;
}
// Поиск: все слова запроса, «ё» = «е», последняя буква длинных слов не важна («пледы» найдёт «плед»)
const nrm=x=>String(x||'').toLowerCase().replace(/ё/g,'е');
const words=q=>nrm(q).split(/[\s,.]+/).filter(Boolean).map(w=>w.length>4?w.slice(0,-1):w);
const hit=(p,w)=>{const t=nrm(p.name+' '+p.desc+' '+catOf(p.cat).n+' '+colorsOf(p).join(' '));return w.every(x=>t.includes(x))};
function filtered(q,f=st.f){
 const w=words(q), price=f.whole?wholeOf:retail;
 const a=S.products.filter(p=>(!f.cats.length||f.cats.includes(p.cat))&&(!f.whole||availableWholesale(p))&&(!f.sale||p.disc>0)&&(!f.neu||isNew(p))&&(!f.stock||p.stock>0)
  &&(f.min===''||price(p)>=+f.min)&&(f.max===''||price(p)<=+f.max)&&hit(p,w));
 const s={pop:(x,y)=>sold(y.id)-sold(x.id)||(y.stock>0)-(x.stock>0),new:(x,y)=>y.created-x.created,cheap:(x,y)=>price(x)-price(y),exp:(x,y)=>price(y)-price(x),disc:(x,y)=>(y.disc||0)-(x.disc||0)}[f.sort];
 return a.sort(s);
}
const fCount=()=>{const f=st.f;return(f.cats.length>1?f.cats.length:0)+[f.sale,f.whole,f.neu,f.stock,f.min!=='',f.max!==''].filter(Boolean).length};
const SORTS=[['pop','Популярные'],['new','Новые'],['cheap','Дешевле'],['exp','Дороже'],['disc','Скидка']];
const EMPTY_F=()=>({cats:[],min:'',max:'',sort:'pop',sale:false,whole:false,neu:false,stock:false});
// Полоса над товарами: фильтры, сортировка и включённые условия, каждое снимается касанием
const tools=n=>{const f=st.f,c=fCount(),on=[...(f.cats.length>1?f.cats.map(x=>['cat:'+x,catOf(x).n]):[]),...(f.sale?[['sale','Скидки']]:[]),...(f.whole?[['whole','Оптовые цены']]:[]),...(f.neu?[['neu','Новинки']]:[]),...(f.stock?[['stock','В наличии']]:[]),...(f.min!==''?[['min','от '+money(+f.min)]]:[]),...(f.max!==''?[['max','до '+money(+f.max)]]:[])];
 return`<div class="lbar"><button class="tool" data-filter>${ic('filter')}Фильтры${c?`<em>${c}</em>`:''}</button><label class="tool">${ic('sort')}<select data-sort aria-label="Сортировка">${SORTS.map(([k,t])=>`<option value="${k}" ${f.sort===k?'selected':''}>${t}</option>`).join('')}</select></label></div><div class="fon"><span aria-live="polite">${n} ${plural(n,'товар','товара','товаров')}</span>${on.map(([k,t])=>`<button data-unf="${k}" aria-label="Убрать фильтр: ${t}">${t}${ic('x')}</button>`).join('')}</div>`};
const unF=k=>{const f=st.f;if(k.startsWith('cat:'))f.cats=f.cats.filter(x=>x!==k.slice(4));else f[k]=k==='min'||k==='max'?'':false};
function list(){
 const f=st.f,a=filtered('');
 const ak=f.sale&&!f.cats.length&&!f.whole&&!f.neu&&!f.stock&&f.min===''&&f.max===''?deals():[];
 const title=f.whole?'Оптовые цены':f.sale&&!f.cats.length?'Акции':f.neu&&!f.cats.length?'Новинки':f.cats.length===1?catOf(f.cats[0]).n:'Все товары';
 return bar(title,`<button class="ib" data-go="search" aria-label="Поиск">${ic('search')}</button>`)+
 `<div class="chips"><button class="chip ${!f.cats.length?'on':''}" data-fc="">Все</button>${CATS.filter(c=>f.cats.includes(c.id)||shopSections().includes(c)).map(c=>`<button class="chip ${f.cats.includes(c.id)?'on':''}" data-fc="${c.id}">${c.n}</button>`).join('')}</div>
 ${ak.length?`<div class="aks">${ak.join('')}</div>`:''}
 ${ak.length&&!a.length&&(fCount()===1)?(owner()?'<div class="note">Чтобы здесь появились товары со скидкой, откройте товар в панели и заполните поле «Скидка, %».</div>':''):`${tools(a.length)}
 ${a.length?grid(a):CLOUD&&!st.ready?skel():fCount()?notFound('Ничего не подошло','Попробуйте убрать часть фильтров.')+'<button class="btn ghost" data-freset>Сбросить фильтры</button>':notFound('Здесь пока пусто','В этом разделе ещё нет товаров.')+'<button class="btn ghost" data-fc="">Показать все товары</button>'+offer()}`}`;
}
const notFound=(t,d)=>`<div class="empty"><svg viewBox="0 0 140 140"><rect x="30" y="20" width="70" height="90" rx="8" fill="var(--tile)" stroke="currentColor" stroke-width="2"/><rect x="44" y="12" width="42" height="16" rx="6" fill="var(--ink)"/><path d="M44 50h42M44 64h42M44 78h26" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="96" cy="96" r="18" fill="var(--bg)" stroke="var(--ink)" stroke-width="4"/><path d="M109 109l14 14" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/></svg><h3>${t}</h3><p>${d}</p></div>`;

function search(){
 return`<div class="bar"><button class="ib" data-back aria-label="Назад">${ic('back')}</button><div class="sbox" style="flex:1">${ic('search')}<input id="sq" type="search" placeholder="Поиск товаров" value="${esc(st.q)}" aria-label="Поиск" enterkeyhint="search"><button data-qx aria-label="Очистить">${ic('x')}</button></div></div><div id="sres">${sBody()}</div>`;
}
// популярные товары с фото: из поиска сразу открывается товар
const searchHints=()=>popular().filter(p=>p.stock>0).slice(0,6);
function sBody(){
 const q=st.q,r=recent(),res=q.trim()?filtered(q):null,pop=res?[]:searchHints();
 if(res)return`${tools(res.length)}${res.length?grid(res):notFound('Ничего не нашли',fCount()?'Попробуйте убрать фильтры или изменить запрос.':'Проверьте, нет ли опечатки, или спросите у нас.')+(waNum()&&!owner()?`<button class="btn ghost" data-waq>${WAI}Спросить в WhatsApp</button>`:'')}`;
 return`${r.length?`<div class="recent"><h3>Недавние</h3><button class="more" data-rclear>Очистить</button></div>`+r.map((t,i)=>`<div class="rrow"><button class="t" data-rq="${esc(t)}">${esc(t)}</button><button class="ib" data-rqdel="${i}" aria-label="Удалить">${ic('x')}</button></div>`).join(''):''}
 ${pop.length?`<div class="sec"><h2>Быстрый поиск</h2></div><div class="chips qs">${pop.map(p=>`<button data-open="${p.id}">${img(p)}<span><b>${esc(p.name)}</b><small>${money(retail(p))}</small></span></button>`).join('')}</div>`:''}
 <div class="sec"><h2>Разделы</h2></div>${cTiles()}`;
}
function addRecent(q){q=q.trim();if(!q)return;const r=recent();const i=r.indexOf(q);if(i>=0)r.splice(i,1);r.unshift(q);r.length=Math.min(r.length,8);save()}

// Фото на странице товара. st.gi — какое открыто; пока покупатель не листал, показываем фото выбранного цвета
const galI=(p,a)=>{const g=st.gi;if(g&&g.p===p.id&&g.i<a.length)return g.i;const c=colOf(dqKey(p)||'');return Math.max(0,c?a.findIndex(x=>x.c===c):0)};
function gal(p){
 const a=photosOf(p);if(a.length<2)return`<div class="hero">${a[0]?`<img src="${esc(a[0].img)}" alt="">`:glyph(p.cat)}</div>`;
 const n=galI(p,a);
 return`<div class="hero gal"><div class="gt" id="gt">${a.map((x,i)=>`<div><img src="${esc(x.img)}" alt="${esc(p.name)}, фото ${i+1}${x.c?', '+esc(x.c):''}"></div>`).join('')}</div><span class="gc" id="gc" ${a[n].c?'':'hidden'}>${esc(a[n].c)}</span></div>
 <div class="gth" id="gth">${a.map((x,i)=>`<button data-gi="${i}" class="${i===n?'on':''}" aria-label="Фото ${i+1}${x.c?', '+esc(x.c):''}"><div class="ph"><img src="${esc(x.img)}" alt=""></div></button>`).join('')}</div>`;
}
function galMark(p,a,n){
 const c=document.getElementById('gc'),h=document.getElementById('gth');if(!c||!h||!a[n])return;c.hidden=!a[n].c;c.textContent=a[n].c;
 [...h.children].forEach((b,i)=>b.classList.toggle('on',i===n));const b=h.children[n];h.scrollLeft=b.offsetLeft-h.offsetLeft-(h.clientWidth-b.offsetWidth)/2;
}
function galGo(smooth){
 const g=document.getElementById('gt'),p=P(cur().id);if(!g||!p)return;const a=photosOf(p),n=galI(p,a);
 g.scrollTo({left:n*g.clientWidth,behavior:smooth?'smooth':'instant'});galMark(p,a,n);
 if(!g.dataset.on){g.dataset.on='1';let t;g.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{if(!g.isConnected)return;const i=Math.round(g.scrollLeft/g.clientWidth),b=photosOf(p);if(i!==galI(p,b)){st.gi={p:p.id,i};galMark(p,b,i)}},90)},{passive:true})}
}

// «Каталог» и разделы над товаром. Раздел открытого товара стоит первым
const catStrip=id=>`<div class="chips cstrip"><button class="chip cbtn" data-catalog aria-haspopup="dialog">${ic('shelf')}Каталог</button>${shopSections().sort((a,b)=>(b.id===id)-(a.id===id)).map(c=>`<button class="chip" data-list="cat:${c.id}">${c.n}</button>`).join('')}</div>`;
const cPic=id=>`<img src="cat/${id}.webp?v=2" alt="" width="165" height="120" decoding="async">`;
function cTiles() {
 const offers=deals().length>0;
 const wholesale=S.products.some(availableWholesale);
 return `<div class="ctiles">${offers?`<button class="hot" data-list="sale"><b>Акции</b>${cPic('sale')}</button>`:''}${CATS.map(c=>`<button data-list="cat:${c.id}"><b>${c.n}</b>${cPic(c.id)}</button>`).join('')}</div>
 ${wholesale?`<button class="whl" data-list="whole">${ic('tag')}<span class="tx"><b>Оптовые цены</b><small>От ${S.settings.th} ${plural(S.settings.th,'штуки','штук','штук')} дешевле</small></span>${ic('chev')}</button>`:''}`;
}
function catView(){
 const items=popular();
 return `<div class="bar hbar"><button class="ib" data-back aria-label="Назад">${ic('back')}</button><h1>Каталог</h1>${favBtn()}</div><div class="hsearch">${storeSearch()}</div>${cTiles()}
 ${items.length?`<div class="sec"><h2>${items.length>8?'Популярное':'Все товары'}</h2><button class="more" data-browse>${ic('filter')}Фильтры</button></div>${grid(items.slice(0,8))}${items.length>8?'<button class="btn ghost all" data-list="all">Показать все товары</button>':''}`:CLOUD&&!st.ready?skel():notFound('Товаров пока нет','Загляните позже.')}`;
}
function catSheet(){sheet(`<h3>Каталог</h3>${cTiles()}<button class="btn ghost" data-list="all">Все товары</button>`)}
// Другие товары того же раздела, сначала те, что есть в наличии
const same=p=>{const a=S.products.filter(x=>x.cat===p.cat&&x.id!==p.id).sort((x,y)=>(y.stock>0)-(x.stock>0)||sold(y.id)-sold(x.id)).slice(0,4);return a.length?`<div class="sec"><h2>Ещё в разделе «${esc(catOf(p.cat).n)}»</h2>${more(`data-list="cat:${p.cat}"`)}</div>${grid(a)}`:''};
function detail(){
 const p=P(cur().id);if(!p)return bar('Товар')+(CLOUD&&!st.ready?skel():notFound('Товара больше нет','Возможно, его сняли с продажи.'));
 const r=retail(p),w=availableWholesale(p)?wholeOf(p):0,cs=colorsOf(p),k=dqKey(p),inC=k&&cart()[k]||0,f=favs().includes(p.id),s=sold(p.id);
 return`<div class="bar pbar"><button class="ib" data-back aria-label="Назад">${ic('back')}</button><button class="sbox" data-go="search">${ic('search')}<span>Найти товар</span></button><button class="heart ${f?'on':''}" data-fav="${p.id}" aria-label="${f?'Удалить из избранного':'В избранное'}" aria-pressed="${f}">${ic('heart')}</button></div>
 ${catStrip(p.cat)}
 <div class="pd"><div class="pdl">
 <div id="galw">${gal(p)}</div></div>
 <div class="pdr"><h1>${esc(p.name)}</h1>
 ${(()=>{const x=rstat(p.id);return x.n?`<button class="prate" data-torev>${starRow(x.r)}<b>${x.r.toFixed(1)}</b><span>${x.n} ${plural(x.n,'отзыв','отзыва','отзывов')}</span></button>`:''})()}
 <div class="pr bigpr">${p.disc?`<span class="tag">${mny(r)}</span><span><s class="old">${money(p.price)}</s><span class="off">−${p.disc}%</span></span>`:`<span class="big">${mny(r)}</span>`}</div>
 <div class="meta pst">${p.stock>0?`<span class="instock">${ic('ok')}В наличии ${p.stock} шт</span>`:'<span class="zero">Нет в наличии</span>'}${isNew(p)?'<span class="nw">Новинка</span>':''}${s?`<span>Продано ${s} шт</span>`:''}</div>
 ${w?`<div class="tiers" id="tiers"><div><small>1–${S.settings.th-1} шт</small><b>${money(r)}</b></div><div><small>от ${S.settings.th} шт</small><b>${money(w)}</b></div></div>`:''}
 ${cs.length?`<div class="lbl" id="cols">Цвет${k?': '+esc(colOf(k)):''}</div><div class="chips wrap" role="radiogroup" aria-label="Цвет">${cs.map(c=>{const n=cart()[keyOf(p.id,c)]||0,on=k===keyOf(p.id,c);return`<button class="chip clr ${on?'on':''}" data-col="${esc(c)}" role="radio" aria-checked="${on}">${dot(c)}${esc(c)}${n&&!owner()?`, ${n} шт`:''}</button>`}).join('')}</div>`:''}
 <div class="qrow"><span>Количество</span><div class="qty"><button data-dq="-1" aria-label="Меньше">−</button><input id="dq" type="number" inputmode="numeric" value="${inC||1}" min="1" aria-label="Количество"><button data-dq="1" aria-label="Больше">+</button></div></div><div id="dqn"></div>
 <div class="foot"><div class="in"><div class="tot"><small>Итого</small><b id="dqt"></b></div>${owner()?`<button class="btn" data-ep="${p.id}">${ic('edit')}Изменить товар</button>`:`<button class="btn buy" id="dqb" data-addq="${p.id}" ${p.stock>0?'':'disabled'}>${p.stock>0?'В корзину':'Нет в наличии'}</button>`}</div></div>
 ${owner()?(()=>{const s=supOf(p.id);return`<div class="note row2"><span>Поставщик: <b>${s?esc(s.name):'нет, свой товар'}</b><br><small class="muted">Видите только вы</small></span>${s?`<button class="sm" data-sup="${s.id}">Открыть</button>`:''}</div>`})():''}
 ${p.desc?`<div class="lbl">Описание</div><p class="desc">${esc(p.desc)}</p>`:''}
 ${owner()?'':`<div class="info"><div>${ic('truck')}<span>${esc(term('dT'))}: ${shipTx()}</span></div><div>${ic('box')}<span>${esc(term('pT'))}</span></div><div>${ic('wallet')}<span>${esc(term('oT'))}: ${esc(term('oX').replace(/^./,c=>c.toLowerCase()))}</span></div></div>`}
 ${waNum()&&!owner()?`<button class="btn ghost" data-wa="${p.id}" style="margin-top:22px">${WAI}Спросить о товаре</button>`:''}
 ${reelsForProduct(p)}</div></div><div class="revw">${revBlock(p)}</div>${same(p)}<div class="fgap"></div>`;
}
function revBlock(p){
 const x=rstat(p.id),a=revs(p.id),mine=myRev(p.id),cust=me()&&me().role==='user',ok=cust&&boughtIn(p.id),all=st.revAll===p.id;
 const act=owner()?'':mine?`<button class="btn ghost" data-rev="${p.id}">${ic('edit')}Изменить мой отзыв</button>`:ok?`<button class="btn ghost" data-rev="${p.id}">Оценить товар</button>`:`<div class="note">${cust?'Оценить товар можно после того, как заказ с ним будет доставлен.':'Отзывы оставляют покупатели после доставки заказа.'}</div>`;
 return`<div id="revs"></div><div class="lbl">Отзывы${x.n?` (${x.n})`:''}</div>
 ${x.n?`<div class="rsum"><div class="big"><b>${x.r.toFixed(1)}</b>${starRow(x.r)}<small>${x.n} ${plural(x.n,'оценка','оценки','оценок')}</small></div><div class="bars">${[5,4,3,2,1].map(i=>`<div><span>${i}</span><i><u style="width:${Math.round(x.c[i-1]/x.n*100)}%"></u></i><small>${x.c[i-1]}</small></div>`).join('')}</div></div>`:'<p class="muted" style="margin-bottom:10px">Отзывов пока нет.</p>'}
 ${act}
 ${(all?a:a.slice(0,3)).map(r=>revItem(r,r===mine)).join('')}
 ${a.length>3&&!all?`<button class="btn ghost" data-revall="${p.id}">Показать все ${a.length} ${plural(a.length,'отзыв','отзыва','отзывов')}</button>`:''}`;
}
function revItem(r,mine){
 return`<div class="rev"><div class="h"><div class="av">${esc((r.name||'?')[0])}</div><div><b>${esc(r.name||'Покупатель')}${mine?' <span class="pill">ваш отзыв</span>':''}</b><small>${new Date(r.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})} · покупка в UiGo</small></div></div>
 ${starRow(r.stars,'ss')}${r.text?`<p>${esc(r.text)}</p>`:''}
 ${owner()||mine?`<button class="sm" data-revdel="${esc(r.id)}">${ic('trash')}Удалить</button>`:''}</div>`;
}
function revSheet(pid){
 const p=P(pid),m=myRev(pid),o=boughtIn(pid);if(!p||!o&&!m){toast('Оценить можно после доставки заказа');return}
 st.rs=m?m.stars:0;
 sheet(`<form class="form" id="fRev" data-pid="${p.id}"><h3>${m?'Ваш отзыв':'Оцените товар'}</h3>
 <div class="row" style="border:0;padding:0;align-items:center;grid-template-columns:72px minmax(0,1fr)">${img(p)}<div><b>${esc(p.name)}</b></div></div>
 <div class="spick" role="radiogroup" aria-label="Оценка">${[1,2,3,4,5].map(i=>`<button type="button" data-rs="${i}" class="${st.rs>=i?'on':''}" aria-label="${i} из 5">★</button>`).join('')}</div>
 <div class="muted" id="rsTx">${RSTX[st.rs]}</div>
 <label>Отзыв — необязательно<textarea id="rvT" maxlength="1000" placeholder="Что понравилось, что нет? Это поможет другим покупателям">${m?esc(m.text||''):''}</textarea></label>
 <button class="btn">${m?'Сохранить':'Отправить отзыв'}</button><button type="button" class="btn ghost" data-close>Отмена</button></form>`);
}
const RSTX=['Нажмите на звезду','Очень плохо','Плохо','Нормально','Хорошо','Отлично!'];
function revSave(pid){
 const o=boughtIn(pid),m=myRev(pid),u=prof();if(!st.rs){toast('Поставьте оценку от 1 до 5 звёзд');return}
 const r={pid,uid:CLOUD?me().uid:'',name:String(u.name||'Покупатель').trim().split(/\s+/)[0].slice(0,40),stars:st.rs,text:(document.getElementById('rvT').value||'').trim().slice(0,1000),date:Date.now(),oid:o?o.id:(m&&m.oid)||''};
 const id=pid+'_'+meId();
 const fin=()=>{S.reviews=[...(S.reviews||[]).filter(x=>x.id!==id),{...r,id}];save();closeS();render();toast(m?'Отзыв обновлён':'Спасибо за отзыв!')};
 if(CLOUD){FB.db.collection('reviews').doc(id).set(r).then(fin).catch(cErr)}else fin();
}
function histView(){
 if(!me()||owner())return bar('История покупок')+`<div class="empty">${ic('orders')}<h3>Войдите, чтобы видеть покупки</h3><button class="btn" data-tabgo="me">Войти</button></div>`;
 const done=myOrders().filter(o=>o.status==='done').sort((a,b)=>b.date-a.date),m={};
 done.forEach(o=>(o.items||[]).forEach(i=>{const x=m[i.pid]||(m[i.pid]={pid:i.pid,name:i.name,qty:0,times:0,last:o.date,sum:0});x.qty+=i.qty;x.times++;x.sum+=i.qty*i.unit}));
 const a=Object.values(m).sort((x,y)=>y.last-x.last),spent=done.reduce((s,o)=>s+o.total,0);
 if(!a.length)return bar('История покупок')+`<div class="empty">${ic('orders')}<h3>Покупок пока нет</h3><p>Здесь появятся товары из доставленных заказов. Их можно будет купить снова в одно касание и оценить.</p><button class="btn" data-tabgo="cats">В каталог</button></div>`;
 return bar('История покупок')+`<div class="hstat"><div><b>${done.length}</b><small>${plural(done.length,'заказ','заказа','заказов')}</small></div><div><b>${a.length}</b><small>${plural(a.length,'товар','товара','товаров')}</small></div><div><b>${money(spent)}</b><small>потрачено</small></div></div>`+
 a.map(x=>{const p=P(x.pid),rv=myRev(x.pid);return`<div class="row">${p?img(p):'<div class="ph"></div>'}<div>
  <b class="an">${p?`<button data-open="${p.id}" style="text-align:left">${esc(p.name)}</button>`:esc(x.name)}</b>
  <div class="meta">Последний раз ${new Date(x.last).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}, всего ${esc(x.qty)} шт</div>
  ${p?`<div class="hbtn"><button class="sm" data-again="${p.id}" ${p.stock>0?'':'disabled'}>${p.stock>0?'Купить снова':'Нет в наличии'}</button><button class="sm ${rv?'':'hl'}" data-rev="${p.id}">${rv?`Оценка ${rv.stars}`:'Оценить'}</button></div>`:'<div class="muted">Товара больше нет в магазине</div>'}
 </div></div>`}).join('');
}
// Что кладём в корзину со страницы товара; null — покупатель ещё не выбрал цвет
const dqKey=p=>{const cs=colorsOf(p),c=cs.length===1?cs[0]:(st.col||{})[p.id];return!cs.length?p.id:cs.includes(c)?keyOf(p.id,c):null};
const dqOther=(p,k)=>lines().filter(l=>l.p.id===p.id&&l.k!==k).reduce((a,l)=>a+l.q,0);
function dqSum(){const p=P(cur().id),i=document.getElementById('dq');if(!p||!i)return;const k=dqKey(p),oth=dqOther(p,k),q=Math.max(1,Math.floor(+i.value)||1),u=unitFor(p,q+oth);
 document.getElementById('dqt').textContent=money(u*q);
 const b=document.getElementById('dqb'),n=k&&cart()[k]||0;if(b&&p.stock>0)b.textContent=!k?'Выберите цвет':!n?'В корзину':n===q?'Открыть корзину':`Изменить на ${q} шт`;if(b)b.classList.toggle('in',!!k&&n>0&&n===q);
 const left=S.settings.th-q-oth,w=wholeOf(p),cheap=availableWholesale(p),t=document.getElementById('tiers');
 if(t)[...t.children].forEach((x,i)=>x.classList.toggle('on',i===(left>0?0:1)));
 document.getElementById('dqn').textContent=!cheap?'':left>0?(q+oth>1?`Ещё ${left} шт, и каждая будет по ${money(w)}${colorsOf(p).length>1?'. Цвета можно смешивать':''}`:''):`Оптовая цена: экономия ${money((retail(p)-u)*q)}`}


// На пустых экранах сразу есть что выбрать
const offer=(skip=[])=>{const a=popular().filter(p=>p.stock>0&&!skip.includes(p)).slice(0,4);return a.length?`<div class="sec"><h2>Популярное</h2>${more('data-list="all"')}</div>${grid(a)}`:''};
function cartView(){
 const ls=lines();
 const head=`<div class="bar"><h1>Корзина</h1><button class="ib" data-go="search" aria-label="Поиск">${ic('search')}</button></div>`;
 if(!ls.length)return head+`<div class="empty">${ic('cart')}<h3>Корзина пуста</h3><p>Выберите товары в каталоге.</p><button class="btn" data-tabgo="cats">В каталог</button></div>`+offer();
 let tot=0;
 const rows=ls.map(({k,p,col,pick,q})=>{const id=p.id,key=esc(k);
  const top=`<div class="row"><button data-open="${id}" aria-label="Открыть товар">${img(p,'ph',pick?'':col)}</button><div><div class="top"><button data-open="${id}"><b>${esc(p.name)}</b></button><button class="ib" data-rmask="${key}" aria-label="Удалить">${ic('trash')}</button></div>`;
  if(pick&&p.stock>0)return top+`<div class="meta neg">${col?`Цвета «${esc(col)}» больше нет, выберите другой`:'Выберите цвет'}</div><div class="chips wrap" style="margin-top:8px">${colorsOf(p).map(c=>`<button class="chip clr" data-ccol="${esc(c)}" data-k="${key}">${dot(c)}${esc(c)}</button>`).join('')}</div></div></div>`;
  const ct=col?`<div class="meta clr">${dot(col)}${esc(col)}</div>`:'';
  if(q<=0)return top+ct+`<div class="meta neg">Закончился, в заказ не попадёт</div></div></div>`;
  const all=inCart(id),u=unitFor(p,all),opt=all>=S.settings.th&&p.whole&&u<retail(p),left=S.settings.th-all;tot+=u*q;
  return top+ct+`
  <div class="meta">${money(u)} за шт${opt?'<span class="okt">оптовая цена</span>':''}</div>
  ${!opt&&availableWholesale(p)&&left>0?`<div class="hint">Добавьте ещё ${left} шт, и каждая будет по ${money(wholeOf(p))}</div>`:''}
  <div class="bot"><b class="pr">${money(u*q)}</b><div class="qty"><button data-cq="${key}" data-d="-1" aria-label="Меньше">−</button><input type="number" inputmode="numeric" data-ci="${key}" value="${q}" aria-label="Количество"><button data-cq="${key}" data-d="1" aria-label="Больше">+</button></div></div></div></div>`}).join('');
 const n=ls.reduce((a,l)=>a+Math.max(0,l.q),0);
 return head+`<div class="cols2"><div>${rows}</div><aside><p class="cnote">${ic('truck')}<span>${esc(term('dT'))}: ${shipM('std')}, самовывоз бесплатно. Способ и адрес выберете на следующем шаге.</span></p><div class="foot up"><div class="in"><div class="tot"><small>${n} ${plural(n,'товар','товара','товаров')}</small><b>${money(tot)}</b></div><button class="btn buy" data-checkout ${tot>0||noColor()?'':'disabled'}>Оформить заказ</button></div></div></aside></div><div class="fgap"></div>`;
}

function calc(){
 let goods=0;const items=[],by={};
 // одна строка на товар, цвета внутри неё
 lines().forEach(({p,col,q})=>{if(!(q>0))return;let i=by[p.id];if(!i)items.push(i=by[p.id]={pid:p.id,name:p.name,qty:0});i.qty+=q;if(col)(i.colors||(i.colors=[])).push({n:col,q})});
 items.forEach(i=>{const p=P(i.pid);i.unit=unitFor(p,i.qty);i.opt=i.qty>=S.settings.th&&p.whole>0&&i.unit<retail(p);goods+=i.unit*i.qty});
 const sh=shipOf(st.ck.ship),pr=availablePromos().find(x=>x.code===st.ck.promo);
 goods=Math.round(goods);const disc=pr?Math.round(goods*pr.pct/100):0;
 return{items,goods,ship:sh.id==='pick'?0:sh.p,sh,pr,disc,total:goods-disc+(sh.id==='pick'?0:sh.p)};
}
const optRow=(attr,on,title,sub,right='')=>`<button class="orow ${on?'on':''}" ${attr} role="radio" aria-checked="${on}"><span class="radio ${on?'on':''}"></span><span class="tx"><b>${title}</b>${sub?`<small>${sub}</small>`:''}</span>${right?`<b>${right}</b>`:''}</button>`;
function checkout(){
 const a=addrs(),ad=a.find(x=>x.id===st.ck.addr)||a[0],k=calc(),pick=k.sh.id==='pick',n=k.items.reduce((x,i)=>x+i.qty,0);
 if(ad)st.ck.addr=ad.id;
 return bar('Оформление')+`<div class="cols2"><div><div class="lbl" style="margin-top:4px">Как получить</div>
 <div class="ocard" role="radiogroup" aria-label="Доставка">${SHIP.map(y=>shipOf(y.id)).map(x=>optRow(`data-ship="${x.id}"`,k.sh.id===x.id,x.n,esc(x.d),x.p?money(x.p):'Бесплатно')).join('')}</div>
 ${pick?'':`<div class="lbl">Куда привезти</div><div class="ocard"><button class="orow" data-go="addr">${ic('pin')}<span class="tx">${ad?`<b>${esc(ad.name)}</b><small>${esc(ad.text)}</small>`:'<b>Добавить адрес</b><small>Улица, дом, квартира</small>'}</span>${ic('chev','i chev')}</button></div>`}
 <div class="lbl">Оплата</div>
 <div class="ocard" role="radiogroup" aria-label="Оплата">${PAY.map(x=>optRow(`data-pay="${x.id}"`,st.ck.pay===x.id,x.n)).join('')}</div>
 <div class="lbl">Заказ, ${n} шт</div>
 <div class="ocard">${k.items.map(i=>`<div class="oline">${img(P(i.pid),'ph',i.colors&&i.colors[0]?i.colors[0].n:'')}<span class="tx">${esc(i.name)}<small>${i.qty} шт × ${money(i.unit)}${i.opt?', опт':''}</small>${colTx(i)?`<small>${esc(colTx(i))}</small>`:''}</span><b>${money(i.qty*i.unit)}</b></div>`).join('')}
 <button class="orow" data-go="promo">${ic('tag')}<span class="tx">${k.pr?`<b>Промокод ${esc(k.pr.code)}</b><small>Скидка ${k.pr.pct}%</small>`:'<b>Есть промокод?</b>'}</span>${ic('chev','i chev')}</button></div></div>
 <aside><div class="sum"><div><span>Товары</span><b>${money(k.goods)}</b></div>${k.disc?`<div><span>Скидка по промокоду</span><b>−${money(k.disc)}</b></div>`:''}<div><span>${pick?'Самовывоз':'Доставка'}</span><b>${k.ship?money(k.ship):'Бесплатно'}</b></div><div class="big"><span>Итого</span><b>${money(k.total)}</b></div></div>
 <div class="foot"><div class="in"><div class="tot"><small>К оплате</small><b>${money(k.total)}</b></div>${pick||ad?`<button class="btn buy" data-confirm ${k.items.length&&!placing?'':'disabled'}>${placing?'Оформляем…':'Заказать'}</button>`:'<button class="btn buy" data-go="addr">Указать адрес</button>'}</div></div></aside></div><div class="fgap"></div>`;
}
const inCk=()=>st.stack.some(x=>x.v==='checkout');
function addrView(){
 const a=addrs(),ck=inCk(),add=!a.length||st.addNew;
 return bar(ck?'Адрес доставки':'Мои адреса')+(a.length?`<div class="ocard">${a.map(x=>`<div class="orow">${ck?`<button class="oin" data-addr="${x.id}" role="radio" aria-checked="${st.ck.addr===x.id}"><span class="radio ${st.ck.addr===x.id?'on':''}"></span><span class="tx"><b>${esc(x.name)}</b><small>${esc(x.text)}</small></span></button>`:`${ic('pin')}<span class="tx"><b>${esc(x.name)}</b><small>${esc(x.text)}</small></span>`}<button class="ib" data-adel="${x.id}" aria-label="Удалить адрес">${ic('trash')}</button></div>`).join('')}</div>`:'')+
 (add?`<form class="form" id="fAddr" style="margin-top:8px" autocomplete="off">${a.length?'<div class="lbl" style="margin:12px 0 0">Новый адрес</div>':''}
 <p class="muted">Доставляем по Бишкеку. Начните вводить улицу или микрорайон и выберите из списка.</p>
 <label>Улица или микрорайон<input type="text" id="aS" placeholder="Например, Киевская или Джал" required autocomplete="off" autocapitalize="words"></label>
 <div id="aSL" class="stl"></div>
 <div class="f2"><label>Дом<input type="text" id="aH" placeholder="120" required></label><label>Квартира, офис<input type="text" id="aA"></label></div>
 <label>Район<select id="aD"><option value="">Не знаю</option>${DISTR.map(x=>`<option>${x}</option>`).join('')}</select></label>
 <label>Комментарий курьеру<input type="text" id="aC" placeholder="Подъезд, этаж, ориентир"></label>
 <label>Как назвать адрес<input type="text" id="aN" value="${a.length?'':'Дом'}" placeholder="Дом, работа" required></label>
 <button class="btn">Сохранить адрес</button></form>`:`<button class="btn ghost" data-addnew style="margin-top:14px">${ic('plus')}Добавить адрес</button>`);
}
function promoView(){
 const ps=availablePromos();
 return bar('Промокод')+(ps.length?ps.map(x=>`<button class="opt-row" data-promo="${esc(x.code)}"><div class="ico"><span>${ic('tag')}</span></div><div class="tx"><b>${esc(x.code)}, −${x.pct}%</b><small>${esc(x.d)}</small></div><span class="radio ${st.ck.promo===x.code?'on':''}"></span></button>`).join(''):'<p class="muted">Сейчас промокодов нет.</p>')+
 `<form class="form" id="fPromo" style="margin-top:8px"><label>Ввести вручную<input type="text" id="pc" value="${esc(st.ck.promo)}" placeholder="Например, ДОМ10" autocapitalize="characters"></label></form>
 ${st.ck.promo?'<button class="btn ghost" data-promo="" style="margin-top:12px">Убрать промокод</button>':''}
 <div class="fgap"></div><div class="foot"><div class="in"><button class="btn" data-promoapply>Применить</button></div></div>`;
}
const STAT={new:'Новый',work:'Собирается',ship:'В пути',done:'Доставлен',cancel:'Отменён'};
const statusPending=new Set();
function inventoryError(message){throw Object.assign(new Error(message),{inventory:true})}
function orderQuantities(o){
 const qty=new Map();
 function add(pid,n){
  if(typeof pid!=='string'||!pid||pid.includes('/')||!okQty(n))inventoryError('Проверьте состав заказа');
  qty.set(pid,(qty.get(pid)||0)+n);
 }
 // В новых заказах склад списан по карте q, в старых — по строкам items.
 if(o.at&&o.q)Object.entries(o.q).forEach(([id,n])=>add(id,n));
 else for(const i of o.items||[])add(i?.pid,i?.qty);
 if(!qty.size)inventoryError('В заказе нет товаров');
 return qty;
}
function nextStock(p,delta){
 if(!p)inventoryError('Товар удалён. Проверьте состав заказа');
 const stock=p.stock+delta;
 if(!Number.isSafeInteger(p.stock)||!Number.isSafeInteger(stock))inventoryError('Проверьте остаток товара');
 if(stock<0)inventoryError('Не хватает на складе: '+p.name);
 return stock;
}
async function cloudStatus(id,was,status){
 const db=FB.db,ref=db.collection('orders').doc(id);
 return db.runTransaction(async tr=>{
  const doc=await tr.get(ref);
  if(!doc.exists)inventoryError('Заказ удалён');
  const o=doc.data();
  if(o.status===status)return false;
  if(o.status!==was)inventoryError('Статус уже изменён. Проверьте заказ');
  const patch={status,stAt:firebase.firestore.FieldValue.serverTimestamp()};
  if((status==='cancel')!==(was==='cancel')){
   const cancel=status==='cancel';
   let release=null;
   if(o.at&&o.promo){
    // Владелец может вернуть одноразовый код, но повторно занять его может только покупатель.
    if(!cancel&&o.promoReleased!==false)inventoryError('Для повторного применения промокода нужен новый заказ');
    if(cancel){
     const prices=await tr.get(db.collection('meta').doc('prices'));
     const once=prices.exists?prices.data().promo?.[o.promo]?.once:undefined;
     patch.promoReleased=typeof once==='boolean'?once:null;
     if(once===true)release=db.collection('promoUses').doc(o.uid+'_'+o.promo);
    }
   }
   const changes=await Promise.all([...orderQuantities(o)].map(async ([pid,n])=>{
    const product=db.collection('products').doc(pid),p=await tr.get(product);
    return {product,stock:nextStock(p.exists&&p.data(),cancel?n:-n)};
   }));
   for(const {product,stock} of changes)tr.update(product,{stock});
   if(release)tr.delete(release);
  }
  tr.update(ref,patch);
  return true;
 });
}
async function changeOrderStatus(t){
 const id=t.dataset.ost,o=S.orders.find(x=>x.id===id),status=t.value;
 if(!owner()||!o||!Object.hasOwn(STAT,status)||statusPending.has(id)){render();return}
 const was=o.status;
 t.value=was;
 if(was===status)return;
 statusPending.add(id);t.disabled=true;
 try{
  if(CLOUD){
   if(!await cloudStatus(id,was,status)){toast('Этот статус уже установлен');return}
  }else{
   if((status==='cancel')!==(was==='cancel')){
    const changes=[...orderQuantities(o)].map(([pid,n])=>{
     const p=P(pid);
     return {p,stock:nextStock(p,status==='cancel'?n:-n)};
    });
    changes.forEach(({p,stock})=>{p.stock=stock});
   }
   o.status=status;save();
  }
  toast('Статус: '+STAT[status]);
 }catch(e){if(e.inventory)toast(e.message);else cErr(e)}
 finally{statusPending.delete(id);t.disabled=false;if(cur().v==='adm')render()}
}
// Удаляем только отменённый заказ: его товар уже вернулся на склад, поэтому остатки здесь не трогаем
async function deleteOrder(id){
 const o=S.orders.find(x=>x.id===id);
 if(!owner()||!o||o.status!=='cancel'||statusPending.has(id)){render();return}
 statusPending.add(id);
 try{
  if(CLOUD){
   const db=FB.db,ref=db.collection('orders').doc(id);
   await db.runTransaction(async tr=>{
    const doc=await tr.get(ref);
    if(doc.exists&&doc.data().status!=='cancel')inventoryError('Статус уже изменён. Проверьте заказ');
    if(doc.exists)tr.delete(ref);
   });
  }
  S.orders=S.orders.filter(x=>x.id!==id);save();
  toast('Заказ №'+o.num+' удалён');
 }catch(e){if(e.inventory)toast(e.message);else cErr(e)}
 finally{statusPending.delete(id);if(cur().v==='adm'||cur().v==='orders')render()}
}
const NEXT={new:['work','Начать сборку'],work:['ship','Передать в доставку'],ship:['done','Отметить доставленным']};
const actOrd=o=>!['done','cancel'].includes(o.status);
function ordWarn(o){const w=[],sum=(o.items||[]).reduce((a,i)=>a+i.unit*i.qty,0);
 if(Math.abs(sum-o.goods)>1)w.push('сумма товаров не сходится ('+money(sum)+' вместо '+money(o.goods)+')');
 const low=(o.items||[]).filter(i=>{const p=P(i.pid);return p&&i.unit<unitFor(p,i.qty)-1});if(low.length)w.push('цена ниже текущей: '+low.map(i=>esc(i.name)).join(', '));
 if((o.items||[]).some(i=>!okQty(i.qty)))w.push('странное количество товара');
 if((o.items||[]).some(i=>(i.colors||[]).length&&i.colors.reduce((a,c)=>a+c.q,0)!==i.qty))w.push('количество по цветам не сходится');
 if(actOrd(o)){const no=(o.items||[]).filter(i=>!P(i.pid));if(no.length)w.push('таких товаров нет в магазине: '+no.map(i=>esc(i.name)).join(', '))}
 if(!o.promo&&(o.disc||0)>0)w.push('скидка '+money(o.disc)+' без промокода');
 if(o.promo){const pr=promos().find(x=>x.code===o.promo);if(!pr)w.push('промокода '+esc(o.promo)+' нет в настройках');else if((o.disc||0)>Math.round(o.goods*pr.pct/100)+1)w.push('скидка больше, чем даёт промокод')}
 if(o.total!==o.goods-(o.disc||0)+(o.ship||0))w.push('итог не равен товары − скидка + доставка');
 return w.length?`<div class="warn">${ic('warn')}<b>Проверьте заказ:</b> ${w.join('; ')}. Возможно, цены изменили после заказа или заказ подделан.</div>`:''}
// Этапы заказа полосой
const steps=o=>`<div class="steps">${[['new','Принят'],['work','Собирается'],['ship','В пути'],['done','Доставлен']].map(([k,n],i,a)=>`<span class="${i<=a.findIndex(x=>x[0]===o.status)?'on':''}">${n}</span>`).join('')}</div>`;
function ordCard(o,adm){
 const ph=normPh(o.contact||o.phone),inf=[['pin',o.addr],['truck',o.shipName],['wallet',o.payName],['edit',o.comment]].filter(x=>x[1]);
 return`<div class="ord"><div class="h"><div><b>Заказ №${esc(o.num)}</b><small>${new Date(o.date).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</small></div><span class="st ${esc(o.status)}">${esc(STAT[o.status]||o.status)}</span></div>
 ${!adm&&actOrd(o)?steps(o):''}
 ${adm?`<div class="ocus"><div><b>${esc(o.name)}</b><small>${esc(fmtPh(ph))}${o.phoneOk===true?', номер подтверждён':''}</small></div>${actOrd(o)&&ph.length>=10?`<a class="ib" href="tel:+${ph}" aria-label="Позвонить">${ic('phone')}</a><a class="ib" href="https://wa.me/${ph}" target="_blank" rel="noopener" aria-label="Написать в WhatsApp">${WAI}</a>`:''}</div>${ordWarn(o)}`:''}
 <div class="oits">${(o.items||[]).map(i=>{const p=P(i.pid),rv=!adm&&o.status==='done'&&p?myRev(i.pid):null,nm=esc(adm&&p?p.name:i.name);
  return`<div class="oline">${p?img(p,'ph',(i.colors||[])[0]?i.colors[0].n:''):'<div class="ph"></div>'}<span class="tx">${p?`<button data-open="${esc(i.pid)}">${nm}</button>`:nm}<small>${esc(i.qty)} шт × ${money(i.unit)}${i.opt?', опт':''}</small>${colTx(i)?`<small>${esc(colTx(i))}</small>`:''}${!adm&&o.status==='done'&&p?`<button class="sm ${rv?'':'hl'}" data-rev="${esc(i.pid)}">${rv?'Ваша оценка '+rv.stars:'Оценить'}</button>`:''}</span><b>${money(i.qty*i.unit)}</b></div>`}).join('')}</div>
 ${inf.length?`<div class="oinf">${inf.map(([k,t])=>`<div>${ic(k)}<span>${esc(t)}</span></div>`).join('')}</div>`:''}
 ${o.promo?`<div class="muted">Промокод ${esc(o.promo)}: −${money(o.disc||0)}</div>`:''}
 <div class="ot"><span>Итого${o.ship?`<small>с доставкой ${money(o.ship)}</small>`:''}</span><b>${money(o.total)}</b></div>
 ${!adm?(actOrd(o)?(waNum()?`<button class="btn ghost" data-wao="${esc(o.num)}">${WAI}Вопрос по заказу</button>`:''):`<button class="btn ghost" data-rep="${esc(o.id)}">${ic('redo')}Повторить заказ</button>`):''}
 ${adm&&NEXT[o.status]?`<button class="btn" data-next="${esc(o.id)}">${NEXT[o.status][1]}</button>`:''}
 ${adm?`<label class="ost">Статус<select data-ost="${esc(o.id)}">${Object.entries(STAT).map(([k,t])=>`<option value="${k}" ${o.status===k?'selected':''}>${t}</option>`).join('')}</select></label>`:''}
 ${adm&&o.status==='cancel'?`<button class="btn red" data-odel="${esc(o.id)}">Удалить заказ</button>`:''}</div>`;
}
function ordersView(){
 if(!me()||owner())return bar('Мои заказы')+`<div class="empty">${ic('orders')}<h3>Войдите, чтобы видеть заказы</h3><button class="btn" data-tabgo="me">Войти</button></div>`;
 const my=myOrders().sort((a,b)=>b.date-a.date);
 const act=my.filter(o=>!['done','cancel'].includes(o.status)),fin=my.filter(o=>['done','cancel'].includes(o.status));
 const a=st.myF==='active'?act:fin;
 return bar('Мои заказы')+`${notifCard(1)}<div class="seg"><button data-myf="active" class="${st.myF==='active'?'on':''}">Активные (${act.length})</button><button data-myf="done" class="${st.myF==='done'?'on':''}">Завершённые (${fin.length})</button></div>
 ${st.myF==='done'&&fin.some(o=>o.status==='done')?`<button class="opt-row" data-go="hist" style="margin-bottom:12px"><div class="ico"><span>${ic('box')}</span></div><div class="tx"><b>История покупок</b><small>Купить снова и оценить товары</small></div>${ic('chev','i chev')}</button>`:''}${a.length?a.map(o=>ordCard(o,false)).join(''):`<div class="empty">${ic('orders')}<h3>Заказов нет</h3><p>${st.myF==='active'?'Оформите заказ, и он появится здесь.':'Здесь будут доставленные и отменённые заказы.'}</p></div>`}`;
}
function favsView(){
 const a=favs().map(P).filter(Boolean);
 return`<div class="bar">${st.stack.length>1?`<button class="ib" data-back aria-label="Назад">${ic('back')}</button>`:''}<h1>Избранное</h1></div>`+(a.length?grid(a)+(a.length<5?offer(a):''):`<div class="empty">${ic('heart')}<h3>Пока пусто</h3><p>Нажмите на сердечко у товара, чтобы сохранить его.</p></div>`+offer());
}

function profile(){
 const s=me();
 if(!s)return '<div class="account-entry">'+login()+'</div>';
 if(s.role==='owner')return`<div class="bar"><h1>Профиль</h1></div><div class="who"><div class="av">${ic('chart')}</div><div><b>Владелец</b><span class="muted">${esc(S.settings.name)}</span></div></div>
 <div class="menu"><button data-tabgo="adm">${ic('chart')}<span>Панель владельца</span>${ic('chev','i chev')}</button>${standalone()?'':`<button data-install>${ic('plus')}<span>Установить на телефон</span>${ic('chev','i chev')}</button>`}<button data-logout>${ic('logout')}<span>Выйти</span></button></div>`;
 const u=prof();
 const mi=(at,i,t,x='')=>`<button ${at}>${i}<span>${t}</span>${x}${ic('chev','i chev')}</button>`,my=myOrders().filter(actOrd).sort((a,b)=>b.date-a.date),o=my[0],nf=favs().filter(P).length;
 return`<div class="bar"><h1>Профиль</h1></div><div class="who"><div class="av">${esc((u.name||'?')[0])}</div><div><b>${esc(u.name)}</b><span class="muted">${esc(fmtPh(normPh(s.phone)))}</span></div></div>
 ${o?`<button class="pord" data-tabgo="orders"><span class="h"><b>Заказ №${esc(o.num)}</b><span>${money(o.total)}</span></span>${steps(o)}</button>`:''}
 <div class="menu">${mi('data-tabgo="orders"',ic('orders'),'Мои заказы',my.length?`<em>${my.length} ${plural(my.length,'активный','активных','активных')}</em>`:'')}${mi('data-go="hist"',ic('redo'),'История покупок')}${mi('data-go="favs"',ic('heart'),'Избранное',nf?`<small>${nf}</small>`:'')}${mi('data-go="addr"',ic('pin'),'Мои адреса',addrs().length?`<small>${addrs().length}</small>`:'')}</div>
 ${waNum()||!standalone()?`<div class="menu">${waNum()?mi('data-wa',WAI,'Поддержка в WhatsApp'):''}${standalone()?'':mi('data-install',ic('plus'),'Установить на телефон')}</div>`:''}
 <div class="menu"><button data-logout>${ic('logout')}<span>Выйти</span></button></div>`;
}
const EYE='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
// Код из SMS шлёт наш сервис (sms-worker, Cloudflare + SMSPRO Nikita). Адрес сервиса владелец вписывает в Настройки; пусто — без SMS
const smsApi=()=>String(S.settings.smsApi||'').trim().replace(/\/+$/,'');
const SMS=()=>!CLOUD||!!smsApi();
const pwF=(lab,id,ac,min,req=true)=>`<label>${lab}<span class="pw"><input type="password" id="${id}" autocomplete="${ac}"${min?` minlength="${min}"`:''}${req?' required':''}><button type="button" class="eye" data-eye aria-label="Показать пароль">${EYE}<span>Показать</span></button></span></label>`;
const PW_HINT='Минимум 8 символов. Первый символ — заглавная буква. Без пробелов по краям.';
const validPassword=p=>typeof p==='string'&&p===p.trim()&&[...p].length>=8&&/^\p{Lu}/u.test(p);
const pw2=(a,b)=>pwF('Пароль',a,'new-password',8)+'<small class="muted">'+PW_HINT+'</small>'+pwF('Повторите пароль',b,'new-password',8)+`<div class="pmatch" aria-live="polite" data-pm="${a},${b}"></div>`;
function pwOk(a,b){
 const x=document.getElementById(a).value,y=document.getElementById(b).value;
 if(!validPassword(x)){toast(PW_HINT);return null}
 if(x!==y){toast('Пароли не совпадают');return null}
 return x
}
function login(){
 const seg=`<div class="seg"><button data-lm="in" class="${st.lm==='in'?'on':''}">Вход</button><button data-lm="reg" class="${st.lm==='reg'?'on':''}">Регистрация</button></div>`,back=`<button type="button" class="link mid" data-lm="in">Вход для покупателей</button>`;
 const h=`<div class="login">${hLogo('big')}</div>`;
 if(st.lm==='own'&&CLOUD)return h+`<form class="form" id="fOwnC"><h2>Вход для владельца</h2><label>Телефон владельца<input type="tel" id="oPh" inputmode="tel" autocomplete="username" required></label>${pwF('Пароль','oPw','current-password')}<button class="btn">Войти</button><p class="muted">Используйте номер, привязанный к магазину.</p></form>${back}`;
 if(st.lm==='own')return h+`<form class="form" id="fOwn"><h2>Вход для владельца</h2><label>Логин<input type="text" id="oL" autocomplete="username" required></label>${pwF('Пароль','oP','current-password')}<button class="btn">Войти</button><p class="muted">Для демо: логин admin, пароль Admin123. Смените их в панели → Настройки.</p></form>${back}`;
 if(st.lm==='reg')return h+seg+`<form class="form" id="fReg"><h2>Создать аккаунт</h2><label>Имя<input type="text" id="rN" required></label><label>Телефон<input type="tel" id="rP" inputmode="tel" autocomplete="tel" placeholder="0555 123 456" required></label>${pw2('rW','rW2')}${SMS()?'<button class="btn">Подтвердить номер</button><p class="muted">Номер нужен для входа и восстановления пароля.</p>':'<button class="btn">Создать аккаунт</button><p class="muted">Для входа понадобятся телефон и пароль. По этому же номеру мы свяжемся с вами по заказу.</p>'}</form>`;
 return h+seg+`<form class="form" id="fIn"><h2>Вход в аккаунт</h2><label>Телефон<input type="tel" id="iP" inputmode="tel" autocomplete="username" placeholder="0555 123 456" required></label>${pwF('Пароль','iW','current-password')}<button class="btn">Войти</button><button type="button" class="link" data-forgot>Забыли пароль?</button>${CLOUD?'':'<p class="muted">Для демо: телефон 0555000111, пароль User1234.</p>'}<button type="button" class="link owl" data-lm="own">Вход для владельца</button></form>${waNum()?`<button type="button" class="btn ghost" data-wa style="margin-top:14px">${WAI}Поддержка в WhatsApp</button>`:''}${standalone()?'':`<button type="button" class="link mid" data-install>Установить приложение на телефон</button>`}`;
}

function admin(){
 if(!owner())return login();
 const seg=`<div class="bar"><h1>Панель владельца</h1></div><div class="seg">${[['sum','Сводка'],['prod','Товары'],['ord','Заказы'],['sup','Поставщики'],['set','Настройки']].map(([k,t])=>`<button data-adm="${k}" class="${st.adm===k?'on':''}">${t}${k==='ord'&&nNew()?`<em>${nNew()}</em>`:''}</button>`).join('')}</div>`;
 if(st.adm==='prod')return seg+`<button class="btn" data-newp>${ic('plus')}Добавить товар</button><div class="sbox" style="margin:14px 0 6px">${ic('search')}<input id="aq" type="search" placeholder="Найти товар" aria-label="Найти товар" value="${esc(st.aq||'')}"></div><div id="alist">${admList()}</div>`;
 if(st.adm==='sup'){const a=sups(),fromS=S.products.filter(p=>supOf(p.id)).length;
  return seg+`<button class="btn" data-newsup>${ic('plus')}Добавить поставщика</button><p class="muted" style="margin:12px 0 4px">Этот раздел видите только вы, покупатели поставщиков не видят.</p>
  ${a.length?`<div class="kpis" style="margin:10px 0 6px"><div class="kpi"><b>${a.length}</b><span>${plural(a.length,'поставщик','поставщика','поставщиков')}</span></div><div class="kpi"><b>${fromS}</b><span>${plural(fromS,'товар','товара','товаров')} от них</span></div></div>`+a.map(supRow).join(''):`<div class="empty">${ic('truck')}<h3>Поставщиков пока нет</h3><p>Добавьте фирму или человека, у которого берёте товары.</p></div>`}`}
 if(st.adm==='ord'){const a=S.orders.filter(o=>st.ordF==='all'||o.status===st.ordF).sort((x,y)=>y.date-x.date);
  return seg+`<div class="chips" style="margin-bottom:14px">${[['all','Все'],...Object.entries(STAT)].map(([k,t])=>`<button class="chip ${st.ordF===k?'on':''}" data-of="${k}">${t} (${k==='all'?S.orders.length:S.orders.filter(o=>o.status===k).length})</button>`).join('')}</div>${a.length?a.map(o=>ordCard(o,true)).join(''):'<div class="empty"><h3>Заказов нет</h3></div>'}`}
 if(st.adm==='set'){const s=S.settings,lock=CLOUD&&!st.shipOk,tf=(k,l)=>`<label>${l}<input type="text" data-term="${k}" maxlength="80" value="${esc(term(k))}" placeholder="${esc(TERMS[k])}"></label>`,pf=(id,l)=>`<label>${l}, ${esc(s.cur)}<input type="number" id="sh_${id}" min="0" max="100000" step="1" inputmode="numeric" value="${shipOf(id).p}" required ${lock?'disabled':''}></label>`;
  return seg+`<form class="form" id="fSet"><label>Название магазина<input type="text" id="sN" value="${esc(s.name)}" required></label><label>Валюта<input type="text" id="sC" value="${esc(s.cur)}" required></label>
  <label>Новинка (дней)<input type="number" id="sD" min="1" value="${s.newDays}" required></label>
  <h2 style="margin-top:10px">Доставка и оплата</h2><p class="muted" style="margin:-6px 0 0">Этот блок покупатель видит внизу главной. Цены и сроки сразу меняются и при оформлении заказа. Пустое поле вернёт стандартный текст.</p>
  <div class="lbl" style="margin:4px 0 -4px">Доставка</div>${tf('dT','Заголовок')}<div class="f2">${tf('dD','Срок')}${pf('std','Цена')}</div><div class="f2">${tf('eD','Срок экспресса')}${pf('exp','Цена экспресса')}</div>
  ${lock?`<div class="ncard"><b>Цены доставки пока закрыты</b><span class="muted">База принимает только 150 и 350. Чтобы менять цены, вставьте в Firebase → Firestore → Правила новые правила, затем откройте сайт заново. Тексты и сроки можно менять уже сейчас.</span></div>`:''}
  <div class="lbl" style="margin:4px 0 -4px">Самовывоз</div>${tf('pT','Заголовок')}${tf('pX','Текст')}
  <div class="lbl" style="margin:4px 0 -4px">Оплата</div>${tf('oT','Заголовок')}${tf('oX','Текст')}
  <div class="lbl" style="margin:4px 0 -4px">Опт</div><label>Опт от (шт)<input type="number" id="sT" min="2" value="${s.th}" required></label>${tf('wX','Текст')}
  <h2 style="margin-top:10px">Остальное</h2>
  ${CLOUD?`<label>Адрес сервиса подтверждения номера<input type="url" id="sSms" value="${esc(s.smsApi||'')}" placeholder="Пусто — регистрация без подтверждения"></label><p class="muted" style="margin-top:-6px">Вставьте адрес вида https://uigo-sms.….workers.dev, когда сервис развернут (папка sms-worker). С ним при регистрации и в «Забыли пароль?» покупатель подтверждает номер через Telegram, WhatsApp или SMS — что включено в сервисе.</p>`:''}
  <label>WhatsApp для поддержки (номер, например 0700 123 456)<input type="tel" id="sW" inputmode="tel" value="${esc(s.wa==null?WA_DEF:s.wa)}" placeholder="Пусто — кнопка поддержки скрыта"></label>${waNum()?`<a class="link" href="${waUrl('')}" target="_blank" rel="noopener" style="display:block;margin:-4px 0 6px">Ссылка: ${waUrl('')}</a>`:''}
  <label>Промокоды (по одному в строке: КОД процент описание)<textarea id="sPr">${esc(s.promos||'')}</textarea></label>
  ${CLOUD?'':`<label>Логин владельца<input type="text" id="sL" value="${esc(S.owner.login)}" required></label><label>Новый пароль<span class="pw"><input type="password" id="sP" minlength="8" autocomplete="new-password" placeholder="Оставьте пустым, чтобы не менять" title="${PW_HINT}"><button type="button" class="eye" data-eye aria-label="Показать пароль">${EYE}<span>Показать</span></button></span></label>`}
  <button class="btn">Сохранить</button>${CLOUD?'':'<button type="button" class="btn ghost" data-reset>Очистить все данные</button>'}</form>`}
 const act=S.orders.filter(o=>o.status!=='cancel'),rev=act.reduce((a,o)=>a+o.total,0),low=S.products.filter(p=>p.stock<10).sort((a,b)=>a.stock-b.stock);
 const top=S.products.map(p=>[p,sold(p.id)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,5),mx=top[0]?top[0][1]:1;
 return seg+`${(n=>`<div class="kpis"><button class="kpi ${n?'hot':''}" data-adm="ord"><b>${n}</b><span>${plural(n,'новый заказ','новых заказа','новых заказов')}</span></button><button class="kpi" data-adm="ord"><b>${act.length}</b><span>${plural(act.length,'заказ','заказа','заказов')} всего</span></button><div class="kpi"><b>${money(rev)}</b><span>выручка</span></div><button class="kpi" data-adm="prod"><b>${S.products.length}</b><span>${plural(S.products.length,'товар','товара','товаров')}</span></button></div>`)(S.orders.filter(o=>o.status==='new').length)}${profCard()}
 <div class="notifications">${notifCard()}</div>
 <div class="sec"><h2>Заканчиваются</h2>${more('data-adm="prod"','Все товары')}</div>${low.length?low.map(admRow).join(''):'<p class="muted">Все товары в достатке.</p>'}
 <div class="sec"><h2>Лидеры продаж</h2></div>${top.length?top.map(([p,q])=>`<div class="tbar"><div><span>${esc(p.name)}</span><b>${q} шт</b></div><i><u style="width:${q/mx*100}%"></u></i></div>`).join(''):'<p class="muted">Продаж пока нет.</p>'}
 <div class="fgap"></div><div class="foot up"><div class="in"><div class="tot"><small>За эту неделю</small><b>${money(sadaka(0).sum)}</b></div><button class="btn" data-sad="0">${ic('heart')}Садака 10%</button></div></div>`;
}
function sadIn(){const n=st.sad,x=sadaka(n),e=new Date(x.b);e.setDate(e.getDate()-1);const f=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}),old=S.orders.some(o=>o.date<+x.a);
 return`<div class="wk"><button data-sad="${n+1}" aria-label="Предыдущая неделя" ${old?'':'disabled'}>${ic('back')}</button><div aria-live="polite"><b>${n===0?'Эта неделя':n===1?'Прошлая неделя':`${n} ${plural(n,'неделю','недели','недель')} назад`}</b><span>${f(x.a)} – ${f(e)}</span></div><button data-sad="${n-1}" aria-label="Следующая неделя" ${n?'':'disabled'}>${ic('back')}</button></div>
 <div class="pcalc"><div><span>Продано товаров на</span><b>${money(x.rev)}</b></div><div><span>Себестоимость</span><b>${money(x.cost)}</b></div><div><span>Прибыль</span><b class="${x.profit<0?'neg':'pos'}">${money(x.profit)}</b></div><div class="tot"><span>Садака 10%</span><b>${money(x.sum)}</b></div></div>
 <p class="muted" style="font-size:14px;margin:0">${n?'':'Неделя ещё идёт, сумма обновляется с каждым заказом. '}${x.profit<0?'За неделю убыток, поэтому садака 0. ':''}Без доставки и отменённых заказов.${x.no?` Не посчитано: ${money(x.miss)} — у ${x.no} ${plural(x.no,'товара','товаров','товаров')} не указана себестоимость.`:''}</p>`}
function sadSheet(n){st.sad=Math.max(0,n);const b=document.getElementById('sad');if(b){b.innerHTML=sadIn();return}
 sheet(`<h3>Садака</h3><div id="sad">${sadIn()}</div><button class="btn ghost" data-close>Закрыть</button>`)}
function profCard(){const x=profitSum();
 return`<div class="sec"><h2>Прибыль</h2></div><div class="pcalc"><div><span>Продано товаров на</span><b>${money(x.rev)}</b></div><div><span>Себестоимость</span><b>${money(x.cost)}</b></div><div class="tot"><span>Прибыль</span><b class="${x.profit<0?'neg':'pos'}">${money(x.profit)}</b></div></div>
 <p class="muted" style="font-size:14px;margin:10px 0 0">Со скидками по промокодам, без доставки и отменённых заказов.${x.no?` Не посчитано: ${money(x.miss)} — у ${x.no} ${plural(x.no,'товара','товаров','товаров')} не указана себестоимость.`:''}</p>`}
const stk=p=>`<span class="stock ${p.stock===0?'zero':p.stock<10?'low':''}">${p.stock===0?'Нет в наличии':p.stock+' шт'}</span>`;
const edB=p=>`<button class="ib edb" data-ep="${p.id}" aria-label="Изменить: ${esc(p.name)}">${ic('edit')}</button>`;
const admRow=p=>`<div class="adm">${img(p)}<div><div class="an">${esc(p.name)}</div><div class="ap"><b>${money(retail(p))}</b>${p.disc?`<i>−${p.disc}%</i>`:''}${p.whole?`<span>опт ${money(p.whole)}</span>`:''}</div>${costLine(p)}${colorsOf(p).length?`<div class="cst">Цвета: ${esc(colorsOf(p).join(', '))}</div>`:''}<div class="af">${stk(p)}${supLine(p)}</div></div>${edB(p)}</div>`;
const initials=n=>String(n||'?').replace(/[«»"]/g,'').replace(/^(ОсОО|ООО|ОАО|ЗАО|ИП)\s+/i,'').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
const supRow=s=>{const n=(s.pids||[]).filter(P).length;return`<button class="adm" data-sup="${s.id}" style="width:100%;text-align:left"><div class="sav">${esc(initials(s.name))}</div><div style="min-width:0"><div class="an">${esc(s.name)}</div><div class="muted" >${[s.person,s.phone&&fmtPh(normPh(s.phone))].filter(Boolean).map(esc).join(', ')||'Контакты не указаны'}</div><div class="muted" >${n?n+' '+plural(n,'товар','товара','товаров'):'Товары не привязаны'}</div></div>${ic('chev','i chev')}</button>`};
const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c};
function supSheet(s){
 const ps=(s.pids||[]).map(P).filter(Boolean),d=normPh(s.phone);
 sheet(`<div class="form"><div style="display:flex;gap:12px;align-items:center"><div class="sav">${esc(initials(s.name))}</div><b style="font:700 22px/1.25 var(--disp)">${esc(s.name)}</b></div>
 <div class="sinfo">${s.person?`<div><span>Контакт</span><b>${esc(s.person)}</b></div>`:''}${s.phone?`<div><span>Телефон</span><a href="tel:+${d}">${esc(fmtPh(d))}</a></div>`:''}${s.addr?`<div><span>Адрес</span><b>${esc(s.addr)}</b></div>`:''}${s.note?`<div><span>Заметки</span><b style="font-weight:500;white-space:pre-wrap">${esc(s.note)}</b></div>`:''}</div>
 ${s.phone?`<div class="f2"><a class="btn ghost" href="tel:+${d}">${ic('phone')}Позвонить</a><a class="btn ghost" href="https://wa.me/${d}" target="_blank" rel="noopener">${WAI}WhatsApp</a></div>`:''}
 <div class="lbl">Товары от поставщика (${ps.length})</div>${ps.length?ps.map(p=>`<div class="adm">${img(p)}<div><div class="an">${esc(p.name)}</div><div class="af">${stk(p)}</div></div>${edB(p)}</div>`).join(''):'<p class="muted">Пока ни один товар не привязан. Нажмите «Изменить», чтобы выбрать товары.</p>'}
 <button class="btn" data-esup="${s.id}">${ic('edit')}Изменить</button><button type="button" class="btn ghost" data-close>Закрыть</button></div>`)}
function supForm(s){
 const n=!s;s=s||{name:'',person:'',phone:'',addr:'',note:'',pids:[]};
 sheet(`<form class="form" id="fSup" data-id="${n?'':s.id}"><h3>${n?'Новый поставщик':'Изменить поставщика'}</h3>
 <label>Имя или фирма<input type="text" id="uN" value="${esc(s.name)}" placeholder="Например, ОсОО «Кухня Плюс»" required></label>
 <label>Контактное лицо<input type="text" id="uP" value="${esc(s.person)}" placeholder="Имя менеджера"></label>
 <label>Телефон<input type="tel" id="uT" value="${esc(s.phone)}" placeholder="0700 123 456"></label>
 <label>Адрес<input type="text" id="uA" value="${esc(s.addr)}" placeholder="Город, рынок, склад"></label>
 <label>Заметки<textarea id="uM" placeholder="Условия, сроки, оплата">${esc(s.note)}</textarea></label>
 <div class="lbl" style="margin:4px 0 0">Какие товары берём у него</div>
 <div class="plist">${S.products.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(p=>{const o=supOf(p.id),on=(s.pids||[]).includes(p.id);return`<label><input type="checkbox" name="uPid" value="${p.id}" ${on?'checked':''}><span>${esc(p.name)}${o&&!on?`<small>сейчас: ${esc(o.name)}</small>`:''}</span></label>`}).join('')||'<p class="muted">Товаров пока нет.</p>'}</div>
 <button class="btn">Сохранить</button>${n?'':`<button type="button" class="btn red" data-dsup="${s.id}">Удалить поставщика</button>`}<button type="button" class="btn ghost" data-close>Отмена</button></form>`)}
function supSave(s,pids){
 const list=S.sups||(S.sups=[]);if(!list.includes(s))list.push(s);s.pids=[...new Set(pids)];
 const ch=[s];list.forEach(o=>{if(o!==s&&(o.pids||[]).some(x=>s.pids.includes(x))){o.pids=o.pids.filter(x=>!s.pids.includes(x));ch.push(o)}});
 if(CLOUD){const b=FB.db.batch();ch.forEach(o=>b.set(FB.db.collection('suppliers').doc(o.id),clean(o)));b.commit().catch(cErr)}save()}
function linkSup(pid,sid){const cur=supOf(pid);if((cur?cur.id:'')===(sid||''))return;
 const ch=[];if(cur){cur.pids=cur.pids.filter(x=>x!==pid);ch.push(cur)}const t=(S.sups||[]).find(x=>x.id===sid);if(t){t.pids=[...(t.pids||[]),pid];ch.push(t)}
 if(CLOUD&&ch.length){const b=FB.db.batch();ch.forEach(o=>b.set(FB.db.collection('suppliers').doc(o.id),clean(o)));b.commit().catch(cErr)}}
function admList(){const q=nrm(st.aq).trim();return S.products.filter(p=>!q||nrm(p.name).includes(q)).sort((a,b)=>a.stock-b.stock).map(admRow).join('')||'<p class="muted">Ничего не найдено.</p>'}

/* рилсы */
Object.assign(I,{play:'<path d="M8 5v14l11-7z"/>',vol:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',mute:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',film:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/>'});
const REEL_MAX_ST=200*1048576,REEL_MAX_FS=40*1048576,PART=950000;
const reels=()=>(S.reels||[]).slice().sort((a,b)=>b.created-a.created);
const rsig=()=>reels().map(r=>r.id+'|'+r.title+'|'+r.pid+(P(r.pid)?'+':'')+'|'+(r.url||r.parts||r.local||'')).join(';')+(owner()?'o':'');
const rIdx=id=>Math.max(0,reels().findIndex(r=>r.id===id));
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('uigo_reels',1);q.onupgradeneeded=()=>q.result.createObjectStore('v');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const idbDo=(m,...a)=>idb().then(db=>new Promise((ok,no)=>{const t=db.transaction('v',m==='get'?'readonly':'readwrite'),q=t.objectStore('v')[m](...a);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
const rc={};
function rUrl(r){if(rc[r.id])return rc[r.id];
 return rc[r.id]=(async()=>{
  if(r.url)return r.url;
  if(r.local){const b=await idbDo('get',r.id);return b?URL.createObjectURL(b):''}
  if(r.parts&&FB){const q=await FB.db.collection('reels').doc(r.id).collection('parts').get();
   const ds=q.docs.slice().sort((a,b)=>a.id.localeCompare(b.id));if(ds.length<r.parts)throw new Error('incomplete');
   return URL.createObjectURL(new Blob(ds.map(d=>d.data().d.toUint8Array()),{type:r.type||'video/mp4'}))}
  return''})().catch(e=>{delete rc[r.id];throw e})}
const rTile=r=>`<button class="rtile" data-reel="${r.id}" aria-label="${esc(r.title||'Видео')}">${r.poster?`<img src="${esc(r.poster)}" alt="" loading="lazy">`:''}<i class="pl">${ic('play')}</i><span>${esc(r.title||'')}</span></button>`;
function reelsHome(){const a=reels();if(!a.length)return'';
 return`<div class="sec"><h2>Рилсы</h2>${more('data-tab="reels"')}</div><div class="reelrow">${a.slice(0,12).map(rTile).join('')}</div>`}
function reelsForProduct(p){const a=reels().filter(r=>r.pid===p.id);if(!a.length)return'';
 return`<button class="vbtn" data-reel="${a[0].id}">${a[0].poster?`<img src="${esc(a[0].poster)}" alt="">`:''}${ic('play')}<span style="flex:1">Смотреть видео о товаре${a.length>1?' ('+a.length+')':''}</span>${ic('chev')}</button>`}
function reelsView(){
 const a=reels(),o=owner();st.rSig=rsig();
 const top=`<div class="rtop"><h1>Рилсы</h1>${o?`<button class="rbtn" data-rnew>${ic('plus')}Загрузить</button>`:''}</div>`;
 if(!a.length)return`<div class="rvw">${top}<div class="rempty">${ic('film','i')}<h3>${o?'Пока нет ни одного рилса':'Скоро здесь появятся видео'}</h3><p>${o?'Загрузите короткое вертикальное видео о товаре. Покупатели увидят его здесь и на главной.':'Здесь будут короткие видео о наших товарах.'}</p>${o?`<button class="rbtn" data-rnew>${ic('plus')}Загрузить рилс</button>`:''}</div></div>`;
 return`<div class="rvw">${top}<div class="rv" id="rv">${a.map((r,i)=>{const p=r.pid&&P(r.pid),rt=p?retail(p):0;
  return`<section class="rs" data-ri="${i}" data-rid="${r.id}"><video playsinline loop muted preload="none" ${r.poster?`poster="${esc(r.poster)}"`:''}></video>
  <button class="rtap" data-rtap aria-label="Пауза или воспроизведение"></button><div class="rpi">${ic('play')}</div><div class="rld"></div>
  <div class="rside"><button data-rsnd aria-label="Звук">${ic(st.snd?'vol':'mute')}</button>${o?`<button data-redit="${r.id}" aria-label="Изменить">${ic('edit')}</button>`:''}</div>
  <div class="rinfo">${r.title?`<h3>${esc(r.title)}</h3>`:''}${p?`<button class="rprod" data-open="${p.id}">${src(p)?`<img src="${esc(src(p))}" alt="">`:`<span class="g">${glyph(p.cat)}</span>`}<div><b>${esc(p.name)}</b><em>${money(rt)}</em>${p.disc?`<s>${money(p.price)}</s>`:''}</div><span class="go">Купить</span></button>`:''}</div>
  <div class="rbar"><i></i></div></section>`}).join('')}</div></div>`;
}
let rObs=null;
function reelsMount(){
 if(rObs){rObs.disconnect();rObs=null}
 const box=document.getElementById('rv');if(!box)return;
 const ss=[...box.querySelectorAll('.rs')],i0=Math.min(st.ri||0,ss.length-1);
 box.scrollTop=i0*box.clientHeight;
 ss.forEach(s=>{const v=s.querySelector('video'),b=s.querySelector('.rbar i');v.addEventListener('timeupdate',()=>{if(v.duration)b.style.width=(v.currentTime/v.duration*100)+'%'})});
 rObs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&e.intersectionRatio>=.6)rAct(e.target);else{const v=e.target.querySelector('video');v.pause();e.target.classList.remove('paused')}}),{root:box,threshold:[0,.6]});
 ss.forEach(s=>rObs.observe(s));
}
async function rLoad(s){const v=s.querySelector('video');if(v.dataset.ok)return v;const r=reels()[+s.dataset.ri];if(!r)return v;
 const ld=s.querySelector('.rld');const t=setTimeout(()=>{ld.textContent='Загрузка видео…'},400);
 try{const u=await rUrl(r);if(u){v.src=u;v.dataset.ok=1}else ld.textContent='Видео не найдено'}catch(e){console.error(e);ld.textContent='Не удалось загрузить видео'}
 clearTimeout(t);if(v.dataset.ok)ld.textContent='';return v}
async function rAct(s){
 st.ri=+s.dataset.ri;const v=await rLoad(s);
 const nx=s.nextElementSibling;if(nx)rLoad(nx).then(w=>{if(w.preload==='none')w.preload='auto'});
 if(!document.body.contains(s)||st.ri!==+s.dataset.ri||s.classList.contains('paused')||!v.dataset.ok)return;
 v.muted=!st.snd;v.play().catch(()=>{v.muted=true;if(st.snd){st.snd=false;rSndIcons()}v.play().catch(()=>{s.classList.add('paused')})});
}
function rSndIcons(){document.querySelectorAll('[data-rsnd]').forEach(b=>b.innerHTML=ic(st.snd?'vol':'mute'))}
document.addEventListener('visibilitychange',()=>{if(document.hidden)document.querySelectorAll('.rs video').forEach(v=>v.pause());else{const s=document.querySelector(`.rs[data-ri="${st.ri||0}"]`);if(s&&!s.classList.contains('paused'))rAct(s)}});
function rFormSheet(r){
 const n=!r;r=r||{title:'',pid:''};st.rup=n?{file:null,poster:'',dur:0}:null;
 const opts=S.products.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(p=>`<option value="${p.id}" ${r.pid===p.id?'selected':''}>${esc(p.name)}</option>`).join('');
 sheet(`<form class="form" id="${n?'fRl':'fRe'}" data-id="${n?'':r.id}"><h3>${n?'Новый рилс':'Изменить рилс'}</h3>
 ${n?`<label>Видео<input type="file" id="rlF" accept="video/*" required></label><div class="rprev" id="rlPv"><span class="muted">Лучше вертикальное видео 9:16, до 1–2 минут.</span></div>`:''}
 <label>Подпись<input type="text" id="rlT" maxlength="120" value="${esc(r.title)}" placeholder="Например: как раскладывается сушилка"></label>
 <label>Товар из видео<select id="rlP"><option value="">Без товара</option>${opts}</select></label>
 ${n?'<div id="rlPg" style="display:none;gap:6px"><div class="prog"><i id="rlPb"></i></div><span class="muted" id="rlPt">Загрузка…</span></div>':''}
 <button class="btn" id="rlGo">${n?'Опубликовать':'Сохранить'}</button>${n?'':`<button type="button" class="btn red" data-rdel="${r.id}">Удалить рилс</button>`}<button type="button" class="btn ghost" data-close id="rlCx">Отмена</button></form>`);
}
function rPoster(file){return new Promise(res=>{const v=document.createElement('video'),u=URL.createObjectURL(file);let done=false;
 const fin=(p,d)=>{if(done)return;done=true;URL.revokeObjectURL(u);res({poster:p,dur:d||0})};
 v.muted=true;v.playsInline=true;v.preload='auto';
 v.onloadedmetadata=()=>{const d=v.duration;v.onseeked=()=>{try{const W=270,H=480,c=document.createElement('canvas');c.width=W;c.height=H;const k=Math.max(W/v.videoWidth,H/v.videoHeight),w=v.videoWidth*k,h=v.videoHeight*k;c.getContext('2d').drawImage(v,(W-w)/2,(H-h)/2,w,h);fin(c.toDataURL('image/jpeg',.72),d)}catch(e){fin('',d)}};v.currentTime=Math.min(1,(d||2)/3)};
 v.onerror=()=>fin('',0);setTimeout(()=>fin('',v.duration),8000);v.src=u})}
async function rUpload(file,meta,onp){
 if(!CLOUD){const id='l'+uid();await idbDo('put',file,id);onp(1);return{id,...meta,local:1}}
 const ref0=FB.db.collection('reels').doc(),id=ref0.id,type=file.type||'video/mp4',ext=(file.name.match(/\.\w+$/)||['.mp4'])[0].toLowerCase();
 let data={...meta,type,size:file.size};
 try{if(file.size>REEL_MAX_ST)throw Object.assign(new Error('big'),{big:1});
  if(!firebase.storage)await loadJs('https://cdn.jsdelivr.net/npm/firebase@13.4.0/firebase-storage-compat.js');
  const sto=firebase.storage();if(CFG.emulator&&!sto._emu){sto.useEmulator('127.0.0.1',9199);sto._emu=1}sto.setMaxUploadRetryTime(20000);sto.setMaxOperationRetryTime(20000);
  const ref=sto.ref('reels/'+id+ext),task=ref.put(file,{contentType:type,cacheControl:'public,max-age=31536000'});
  task.on('state_changed',s=>onp(s.totalBytes?s.bytesTransferred/s.totalBytes:0));
  await task;data.url=await ref.getDownloadURL();data.path=ref.fullPath}
 catch(e){if(e.big)throw e;console.warn('storage → firestore',e);
  if(file.size>REEL_MAX_FS)throw Object.assign(new Error('bigfs'),{bigfs:1});
  const n=Math.ceil(file.size/PART);onp(0);
  for(let i=0;i<n;i++){const b=new Uint8Array(await file.slice(i*PART,(i+1)*PART).arrayBuffer());
   await ref0.collection('parts').doc(String(i).padStart(3,'0')).set({d:firebase.firestore.Blob.fromUint8Array(b)});onp((i+1)/n)}
  data.parts=n}
 await ref0.set(data);return{id,...data}}
async function rDelete(r){delete rc[r.id];
 if(!CLOUD){if(r.local)idbDo('delete',r.id).catch(()=>{});return}
 const d=FB.db.collection('reels').doc(r.id);
 if(r.parts){const q=await d.collection('parts').get();const b=FB.db.batch();q.docs.forEach(x=>b.delete(x.ref));await b.commit()}
 if(r.path){try{if(!firebase.storage)await loadJs('https://cdn.jsdelivr.net/npm/firebase@13.4.0/firebase-storage-compat.js');await firebase.storage().ref(r.path).delete()}catch(e){console.warn(e)}}
 await d.delete()}

/* шторки */
const L=document.getElementById('layer');
const sheet=h=>{L.innerHTML=`<div class="modal" id="mbg"><div class="sheet" role="dialog" aria-modal="true">${h}</div></div>`};
let filterDraft=null;
const closeS=()=>{filterDraft=null;L.innerHTML=''};
addEventListener('keydown',e=>{if(e.key==='Escape'&&L.innerHTML&&!st.lock)closeS()});
// На кнопке сразу видно, сколько товаров подойдёт
const fgo=()=>{const n=filtered(cur().v==='search'?st.q:'',filterDraft||st.f).length;return n?`Показать ${n} ${plural(n,'товар','товара','товаров')}`:'Ничего не подходит'};
const fgoUp=()=>{
 const b=document.getElementById('fgo');
 if(!b||!filterDraft)return;
 filterDraft.min=document.getElementById('fmin').value;
 filterDraft.max=document.getElementById('fmax').value;
 b.textContent=fgo();
};
function filterSheet(start=st.f){
 const f=filterDraft={...start,cats:[...start.cats]},rs=S.products.map(retail).filter(x=>x>0),lo=rs.length?Math.min(...rs):'',hi=rs.length?Math.max(...rs):'';
 sheet(`<div class="sheet-title"><h3>Фильтры</h3><button type="button" class="ib" data-close aria-label="Закрыть фильтры">${ic('x')}</button></div>
 <div class="lbl" style="margin:0">Категории</div><div class="chips wrap">${CATS.filter(c=>f.cats.includes(c.id)||shopSections().includes(c)).map(c=>`<button class="chip ${f.cats.includes(c.id)?'on':''}" data-sfc="${c.id}">${c.n}</button>`).join('')}</div>
 <div class="lbl" style="margin:0">Цена</div><div class="f2"><label>от<input type="number" inputmode="numeric" id="fmin" placeholder="${lo}" value="${esc(f.min)}"></label><label>до<input type="number" inputmode="numeric" id="fmax" placeholder="${hi}" value="${esc(f.max)}"></label></div>
 <div class="lbl" style="margin:0">Сортировка</div><div class="chips wrap">${SORTS.map(([k,t])=>`<button class="chip ${f.sort===k?'on':''}" data-ssort="${k}">${t}</button>`).join('')}</div>
 <div class="lbl" style="margin:0">Показать</div><div class="chips wrap">${[['sale','Скидки'],['whole','Оптовые цены'],['neu','Новинки'],['stock','В наличии']].map(([k,t])=>`<button class="chip ${f[k]?'on':''}" data-sflag="${k}">${t}</button>`).join('')}</div>
 <div class="two fend"><button class="btn ghost" data-freset>Сбросить</button><button class="btn" data-fapply id="fgo">${fgo()}</button></div>`);
}
function editSheet(p){
 const n=!p;p=p||{name:'',cat:'kitchen',price:'',whole:'',stock:'',disc:0,desc:'',img:''};const e=st.edit={base:{...p},sup0:supOf(p.id)?.id||'',photos:src(p)?[{img:p.img,c:p.imgColor||''}]:[],sel:0,more:p.pics?'load':'ok',pid:p.id,colors:colorsOf(p)};
 sheet(`<form class="form" id="fP" data-id="${n?'':p.id}"><h3>${n?'Новый товар':'Изменить товар'}</h3>
 <label>Название<input type="text" id="pN" value="${esc(p.name)}" required></label>
 <label>Категория<select id="pC">${CATS.map(c=>`<option value="${c.id}" ${p.cat===c.id?'selected':''}>${c.n}</option>`).join('')}</select></label>
 <label>Себестоимость за 1 шт<input type="number" id="pCo" min="0" step="any" inputmode="decimal" value="${n?'':costOf(p.id)||''}" placeholder="Сколько вы платите за товар"></label>
 <div class="fs tight">Видите только вы. Введите процент наценки, и цена посчитается сама. Или введите цену, и посчитается процент.</div>
 <div class="f2"><label>Наценка розница, %<input type="number" id="pPrM" step="any" inputmode="decimal" placeholder="Например, 50"></label><label>Розничная цена<input type="number" id="pPr" min="1" value="${p.price}" required></label></div>
 <div class="f2"><label>Наценка опт, %<input type="number" id="pWM" step="any" inputmode="decimal" placeholder="Например, 25"></label><label>Оптовая цена<input type="number" id="pW" min="0" value="${p.whole||''}" placeholder="от ${S.settings.th} шт"></label></div>
 <div class="f2"><label>Остаток, шт<input type="number" id="pS" min="0" value="${p.stock}" required></label><label>Скидка, %<input type="number" id="pD" min="0" max="90" value="${p.disc||0}"></label></div>
 <div id="pCalc"></div>
 <label>Поставщик<select id="pSup"><option value="">Свой товар (без поставщика)</option>${sups().map(s=>`<option value="${s.id}" ${!n&&supOf(p.id)===s?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>${S.sups&&S.sups.length?'':'<div class="fs tight">Поставщиков можно добавить в панели: «Поставщики».</div>'}
 <div><div class="fh">Цвета, если товар бывает разных цветов</div><div class="fs">Отметьте, какие есть в наличии. Ничего не отмечено — товар продаётся без выбора цвета. Остаток общий на все цвета.</div><div class="chips wrap" id="pCols">${colPick()}</div>
 <div class="arow" style="margin-top:8px"><input type="text" id="pCol" maxlength="30" placeholder="Другой цвет, например мятный" aria-label="Другой цвет"><button type="button" class="sm" data-ecadd>Добавить</button></div></div>
 <label>Описание<textarea id="pDs">${esc(p.desc)}</textarea></label>
 <div style="position:relative"><div class="fh">Фото</div><div class="fs">До ${MAX_PICS} штук, можно выбрать сразу несколько. Главное фото видно в каталоге. Если отметить цвет на фото, покупатель увидит его, когда выберет этот цвет.</div><input type="file" id="pI" accept="image/*" multiple aria-label="Добавить фото"><div id="pIprev"></div></div>
 ${n?'':`<label class="ck"><input type="checkbox" id="pNew" ${isNew(p)?'checked':''}>Показывать в новинках</label>`}
 <button class="btn">Сохранить</button>${n?'':`<button type="button" class="btn red" data-del="${p.id}">Удалить товар</button>`}<button type="button" class="btn ghost" data-close>Отмена</button></form>`);
 st.edit.c0=document.getElementById('pCo').value;calcForm('');photoForm();if(e.more==='load')photoMore();
}
// Фото в форме товара: показываем результат сразу, фон убираем сами, исходное фото можно вернуть.
// st.edit.photos = [{img, c — цвет на фото, ph:{orig, im, cut, cut2, now, plain}}], первое — главное; sel — открытое в форме.
// more: 'load' или 'err', пока не получены остальные фото товара: тогда их не трогаем, чтобы случайно не стереть.
const PHBG='#FFFFFF';
async function photoMore(){
 const e=st.edit,p=P(e.pid);e.more='load';photoForm();
 try{const a=await loadPics(p);e.photos.push(...a.map(x=>({...x})));e.more='ok'}catch(x){delete picC[e.pid];e.more='err'}
 if(st.edit===e)photoForm();
}
function photoForm(){
 const el=document.getElementById('pIprev'),e=st.edit;if(!el)return;
 const a=e.photos,x=a[e.sel],h=x&&x.ph||{},dis=e.busy?'disabled':'',col=y=>e.colors.includes(y.c)?y.c:'',b=(k,t)=>`<button type="button" class="chip ${h.now===k?'on':''}" data-pv="${k}" ${dis}>${t}</button>`;
 el.innerHTML=`<div class="pstrip">${a.map((y,i)=>`<button type="button" class="pt ${i===e.sel?'on':''}" data-psel="${i}" aria-label="Фото ${i+1}${col(y)?', '+esc(col(y)):''}"><span class="ph"><img src="${esc(y.img)}" alt=""></span><small>${i?esc(col(y))||'&nbsp;':'Главное'}</small></button>`).join('')}${a.length<MAX_PICS&&e.more==='ok'&&!e.busy?`<label class="pt add" for="pI"><span class="ph">${ic('plus')}</span><small>Добавить</small></label>`:''}</div>
 ${e.more==='load'?'<div class="muted">Загружаю остальные фото…</div>':e.more==='err'?'<div class="muted">Остальные фото не загрузились. <button type="button" class="sm" data-pmore>Повторить</button></div>':''}
 ${x?`<div class="pf ${e.busy?'busy':''}"><div class="ph"><img src="${esc(x.img)}" alt="Фото товара"></div><div class="pbtn">${e.busy?`<div class="muted">${e.busy}</div>`:
  x.ph?b('cut','Без фона')+(h.plain?b('cut2','Без фона, другой способ'):'')+b('orig','Исходное фото'):
  /cut=1/.test(x.img.slice(0,40))?'<div class="muted">Фон уже убран</div>':'<button type="button" class="chip" data-pv="cut">Убрать фон</button>'}</div></div>
 ${e.colors.length?`<div class="fh" style="margin:14px 0 8px">Какой цвет на этом фото</div><div class="chips wrap">${['',...e.colors].map(c=>`<button type="button" class="chip clr ${col(x)===c?'on':''}" data-pcol="${esc(c)}" aria-pressed="${col(x)===c}">${c?dot(c)+esc(c):'Не указан'}</button>`).join('')}</div>`:''}
 <div class="arow" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${e.sel?`<button type="button" class="sm" data-pmain ${dis}>Сделать главным</button>`:''}<button type="button" class="sm" data-pdel ${dis}>Удалить фото</button></div>`:
 `<div class="muted">${e.busy||(e.more==='ok'?'Без фото будет показан значок категории':'')}</div>`}`;
}
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
let fonJs;const cutter=()=>fonJs=fonJs||new Promise((ok,no)=>{const s=document.createElement('script');s.src='fon.js';s.onload=ok;s.onerror=()=>{fonJs=null;no(new Error('fon.js'))};document.head.append(s)});
async function photoCut(k){
 const e=st.edit,x=e&&e.photos[e.sel];if(!x||e.busy)return;
 const h=x.ph=x.ph||{orig:x.img,now:'orig'},n=e.q||'';
 if(!h[k]){e.busy=n+'Убираю фон…';photoForm();
  const slow=setTimeout(()=>{if(e.busy){e.busy=n+'Убираю фон… В первый раз это может занять до минуты';if(st.edit===e)photoForm()}},4000);
  try{await cutter();const r=await cutPhoto(h.im||await loadImg(h.orig),PHBG,k==='cut2'?'plain':'auto');
   if(r){h[k]=r.url;if(k==='cut')h.plain=r.plain}else toast('Товар не отделился от фона, оставил исходное фото')}
  catch(x){toast('Не удалось убрать фон. Проверьте интернет и попробуйте ещё раз')}
  clearTimeout(slow);e.busy=''}
 if(h[k]){h.now=k;x.img=h[k]}
 if(st.edit===e)photoForm();
}
async function photoPick(files){
 const e=st.edit,free=MAX_PICS-e.photos.length;if(e.busy||e.more!=='ok')return;
 const extra=files.length>free;files=files.slice(0,free);
 for(let i=0;i<files.length;i++){
  // форму закрыли, пока фото обрабатывались
  if(st.edit!==e||!document.getElementById('pIprev'))break;
  e.q=files.length>1?`Фото ${i+1} из ${files.length}. `:'';e.busy=e.q+'Открываю фото…';photoForm();
  const url=URL.createObjectURL(files[i]);
  try{const im=await loadImg(url),draw=(m,bg)=>{const k=Math.min(1,m/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,im.naturalWidth*k);c.height=Math.max(1,im.naturalHeight*k);
    const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}g.drawImage(im,0,0,c.width,c.height);return c};
   /* прозрачный фон в JPEG стал бы чёрным, поэтому под ним подложка; для удаления фона храним уменьшенную копию, иначе десяток снимков не поместится в память телефона */
   const orig=draw(600,PHBG).toDataURL('image/jpeg',.8);e.photos.push({img:orig,c:'',ph:{orig,im:draw(900),now:'orig'}});e.sel=e.photos.length-1}
  catch(x){e.busy='';if(st.edit===e)photoForm();toast('Не удалось открыть фото');continue}finally{URL.revokeObjectURL(url)}
  e.busy='';await photoCut('cut');
 }
 e.q='';if(extra&&st.edit===e)toast(`У товара может быть до ${MAX_PICS} фото, остальные не добавлены`);
}
const colPick=()=>[...COLORS.map(c=>c[0]),...st.edit.colors.filter(c=>!COLORS.some(x=>x[0]===c))].map(c=>{const on=st.edit.colors.includes(c);return`<button type="button" class="chip clr ${on?'on':''}" data-ecol="${esc(c)}" aria-pressed="${on}">${dot(c)}${esc(c)}</button>`}).join('');
function colToggle(c,add){const a=st.edit.colors,i=a.indexOf(c);if(i>=0){if(!add)a.splice(i,1)}else if(a.length>=MAX_COL)toast('Не больше '+MAX_COL+' цветов');else a.push(c);document.getElementById('pCols').innerHTML=colPick();photoForm()}
// Свой цвет из поля ввода: «|» занят под ключ корзины, регистр не важен
function colAdd(){const i=document.getElementById('pCol');let c=i.value.replace(/\|/g,' ').replace(/\s+/g,' ').trim();if(!c)return;c=c[0].toUpperCase()+c.slice(1);
 c=[...COLORS.map(x=>x[0]),...st.edit.colors].find(x=>nrm(x)===nrm(c))||c;i.value='';colToggle(c,true)}
// Связь себестоимости, процента и цены в форме товара. st.edit.by помнит, что владелец ввёл сам: процент (m) или цену (p).
function calcForm(id){
 const el=x=>document.getElementById(x),num=x=>+el(x).value||0,c=num('pCo'),by=st.edit.by||(st.edit.by={pPr:'p',pW:'p'});
 if(id==='pPrM'||id==='pWM')by[id.slice(0,-1)]=el(id).value===''?'p':'m';
 if(id==='pPr'||id==='pW')by[id]='p';
 for(const k of['pPr','pW']){const m=el(k+'M');
  if(by[k]==='m'){if(c>0&&id!==k)el(k).value=Math.max(0,Math.round(c*(1+num(k+'M')/100)))}
  else if(id!==k+'M')m.value=c>0&&num(k)>0?Math.round(markup(num(k),c)*10)/10:''}
 const d=Math.min(90,Math.max(0,num('pD'))),p=num('pPr'),r=Math.round(p*(1-d/100)),w=num('pW')>0?Math.min(num('pW'),r):0;
 const col=(t,v)=>`<div class="pcalc"><h4>${t}</h4><div><span>Цена</span><b>${money(v)}</b></div><div><span>Себестоимость</span><b>${money(c)}</b></div><div class="tot"><span>Прибыль</span><b class="${v<c?'neg':'pos'}">${money(v-c)}</b></div><div><span>Наценка</span><b>${pct(markup(v,c))}</b></div></div>`;
 el('pCalc').innerHTML=c>0&&(p>0||w>0)?`<div class="lbl" style="margin:0 0 8px">Прибыль с 1 шт</div><div class="f2">${p>0?col('Розница'+(d?` (−${d}%)`:''),r):''}${w?col('Опт',w):''}</div>${(p>0&&r<c)||(w&&w<c)?'<p class="neg" style="font-size:13px;margin:8px 0 0">Цена ниже себестоимости: вы продаёте в убыток.</p>':''}`:'';
}

/* рендер */
function tabs(){
 const t=owner()?[['adm','Панель','chart'],['home','Витрина','home'],['reels','Рилсы','film'],['orders','Заказы','orders'],['me','Профиль','user']]:[['home','Главная','home'],['cats','Каталог','grid'],['reels','Рилсы','film'],['cart','Корзина','cart'],['me','Профиль','user']];
 const n=cartCount(),bump=st.cn!==undefined&&n>st.cn?' bump':'';st.cn=n;
 const at=st.tab==='orders'&&!owner()?'me':st.tab;
 document.getElementById('tabs').innerHTML=`<div class="in"><button class="nlogo" data-tab="home" aria-label="На главную">${hLogo()}</button>${cur().v==='home'?storeSearch():''}${t.map(([k,l,i])=>`<button data-tab="${k}" class="${at===k?'on':''}" ${at===k?'aria-current="page"':''}>${ic(i)}${l}${k==='cart'&&n?`<span class="cnt${bump}">${n}</span>`:''}${k==='adm'&&nNew()?`<span class="cnt">${nNew()}</span>`:''}</button>`).join('')}${cur().v==='home'?favBtn():''}</div>`;
}
const V={home,cats:catView,list,search,product:detail,cart:cartView,checkout,addr:addrView,promo:promoView,orders:()=>owner()?(st.adm='ord',admin()):ordersView(),favs:favsView,hist:histView,me:profile,adm:admin,reels:reelsView};

function render(){
 const v=cur().v;
 A.innerHTML=V[v]();A.dataset.v=v==='orders'&&owner()?'adm':v;
 const hideTabs=['product','checkout','promo'].includes(v)||v==='addr'&&inCk();
 document.getElementById('tabs').style.display=hideTabs?'none':'';
 tabs();
 document.querySelectorAll('#app .seg,#app>.chips:not(.wrap):not(.cstrip)').forEach(x=>{const o=x.querySelector('.on');if(o)x.scrollLeft=o.offsetLeft-x.offsetLeft-(x.clientWidth-o.offsetWidth)/2});
 if(v==='product'){dqSum();galGo()}
 if(v==='reels')reelsMount();else if(rObs){rObs.disconnect();rObs=null}
 if(v==='search'){const i=document.getElementById('sq');if(i&&!st.q)i.focus()}
 mountArrivals();
}

// id — ключ корзины: товар или товар|цвет
function setCart(id,q){
 const p=P(pidOf(id));if(!p)return;
 if(owner()){toast('Владелец не оформляет заказы. Войдите как покупатель.');return}
 q=Math.floor(q)||0;st.oid='';const c=cart(),oth=dqOther(p,id),mx=Math.max(0,Math.floor(p.stock)-oth),nq=Math.max(0,Math.min(mx,q));
 if(nq<=0)delete c[id];else c[id]=nq;save();
 if(q>mx){toast(`На складе только ${p.stock} шт${oth?`, других цветов в корзине ${oth}`:''}`);return false}return true;
}

// Убираем сразу, без лишнего вопроса: в сообщении есть «Вернуть»
function dropCart(id){const q=cart()[id];if(!q)return;setCart(id,0);render();toast('Убрали из корзины',()=>{st.oid='';cart()[id]=q;save();render()})}

document.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t){if(e.target.id==='mbg'&&!st.lock)closeS();return}const d=t.dataset;
 if('eye' in d){const w=t.parentElement,i=w.querySelector('input'),on=i.type==='password';i.type=on?'text':'password';w.classList.toggle('on',on);t.querySelector('span').textContent=on?'Скрыть':'Показать';t.setAttribute('aria-label',on?'Скрыть пароль':'Показать пароль');return}
 if(d.reel){closeS();st.ri=rIdx(d.reel);tab('reels');return}
 if(d.tab==='reels')st.ri=0;
 if('rtap' in d){const s=t.closest('.rs'),v=s.querySelector('video');if(!v.paused){v.pause();s.classList.add('paused')}else{s.classList.remove('paused');rAct(s)}return}
 if('rsnd' in d){st.snd=!st.snd;rSndIcons();const s=t.closest('.rs'),v=s&&s.querySelector('video');if(v&&v.dataset.ok){v.muted=!st.snd;if(v.paused&&!s.classList.contains('paused'))v.play().catch(()=>{})}return}
 if('rnew' in d){if(owner())rFormSheet(null);return}
 if(d.redit){const r=reels().find(x=>x.id===d.redit);if(r&&owner())rFormSheet(r);return}
 if(d.rdel){if(!t.dataset.sure){t.dataset.sure='1';t.textContent='Нажмите ещё раз, чтобы удалить';return}const r=reels().find(x=>x.id===d.rdel);if(!r)return;t.disabled=true;
  rDelete(r).then(()=>{S.reels=(S.reels||[]).filter(x=>x.id!==r.id);save();closeS();st.ri=Math.max(0,(st.ri||0)-1);render();toast('Рилс удалён')}).catch(e=>{t.disabled=false;cErr(e)});return}
 if('wa' in d){if(!waNum())return;const p=d.wa&&P(d.wa);window.open(waUrl(p?'Здравствуйте! Вопрос по товару «'+p.name+'»':'Здравствуйте! Вопрос по магазину '+(S.settings.name||'UiGo')),'_blank','noopener');return}
 if(d.tab){tab(d.tab);return}
 if(d.tabgo){closeS();tab(d.tabgo);return}
 if('back' in d){back();return}
 if(d.fav){const f=favs(),i=f.indexOf(d.fav);if(i>=0)f.splice(i,1);else f.push(d.fav);save();t.classList.toggle('on');t.setAttribute('aria-pressed',i<0);t.setAttribute('aria-label',i<0?'Удалить из избранного':'В избранное');document.querySelectorAll('.fvb').forEach(b=>b.outerHTML=favBtn());toast(i>=0?'Убрано из избранного':'Добавлено в избранное');if(cur().v==='favs')render();return}
 if('undo' in d){const f=st.undo;st.undo=null;const x=document.querySelector('.toast');x&&x.remove();f&&f();return}
 if(d.gi){st.gi={p:cur().id,i:+d.gi};galGo(true);return}
 if(d.cols){const p=P(d.cols);if(p)colSheet(p);return}
 if(d.col){const p=P(cur().id),i=document.getElementById('dq');if(!p||!i)return;const had=dqKey(p),was=had&&cart()[had],v=i.value;(st.col||(st.col={}))[p.id]=d.col;st.gi=null;render();const n=cart()[dqKey(p)];document.getElementById('dq').value=n||(was?1:v);dqSum();return}
 if(d.ccol){const n=cart()[d.k];if(!n)return;delete cart()[d.k];const k=keyOf(pidOf(d.k),d.ccol);setCart(k,(cart()[k]||0)+n);render();return}
 if(d.ecol){colToggle(d.ecol);return}
 if('ecadd' in d){colAdd();return}
 if(d.add){const n=cart()[d.add]||0;if(!P(pidOf(d.add)))return;if(setCart(d.add,n+1)){if(!n)toast('Добавлено в корзину');syncAdd(d.add)}return}
 if(d.dec){setCart(d.dec,(cart()[d.dec]||0)-1);syncAdd(d.dec);return}
 if(d.open){push('product',{id:d.open});return}
 if(d.st){const i=document.getElementById('aS');i.value=d.st;document.getElementById('aSL').innerHTML='';const f=document.getElementById('fAddr');if(f)delete f.dataset.sure;document.getElementById('aH').focus();return}
 if(d.adel){const a=addrs(),i=a.findIndex(x=>x.id===d.adel);if(i>=0){a.splice(i,1);if(st.ck.addr===d.adel)st.ck.addr=null;save();render();toast('Адрес удалён')}return}
 if(d.rev){if(!me()){toast('Войдите, чтобы оставить отзыв');return}revSheet(d.rev);return}
 if(d.rs){st.rs=+d.rs;document.querySelectorAll('[data-rs]').forEach(b=>b.classList.toggle('on',+b.dataset.rs<=st.rs));document.getElementById('rsTx').textContent=RSTX[st.rs];return}
 if(d.revall){st.revAll=d.revall;render();return}
 if('torev' in d){const h=document.getElementById('revs');h&&h.scrollIntoView({behavior:'smooth'});return}
 if(d.revdel){if(!t.dataset.sure){t.dataset.sure='1';t.textContent='Нажмите ещё раз, чтобы удалить';return}const id=d.revdel,fin=()=>{S.reviews=(S.reviews||[]).filter(x=>x.id!==id);save();render();toast('Отзыв удалён')};if(CLOUD)FB.db.collection('reviews').doc(id).delete().then(fin).catch(cErr);else fin();return}
 if(d.again){const p=P(d.again);if(!owner()&&p&&colorsOf(p).length>1){colSheet(p);return}if(p)d.again=cardKey(p);const r=setCart(d.again,(cart()[d.again]||0)+1);if(!owner()){if(r)toast('Добавлено в корзину');render()}return}
 if(d.go){push(d.go,{},d.go==='search'?()=>{st.q='';st.f=EMPTY_F()}:d.go==='addr'?()=>{st.addNew=false}:null);return}
 if('qx' in d){st.q='';render();document.getElementById('sq').focus();return}
 if('waq' in d){window.open(waUrl('Здравствуйте! Есть ли у вас «'+st.q.trim()+'»?'),'_blank','noopener');return}
 if('addnew' in d){st.addNew=true;render();document.getElementById('aS').focus();return}
 if('catalog' in d){catSheet();return}
 if('browse' in d){filterSheet(EMPTY_F());return}
 if(d.list){closeS();push('list',{},()=>{st.f={...EMPTY_F(),sale:d.list==='sale',whole:d.list==='whole',neu:d.list==='neu',cats:d.list.startsWith('cat:')?[d.list.slice(4)]:[]}});return}
 if(d.fc!==undefined){st.f.cats=d.fc?[d.fc]:[];render();return}
 if('filter' in d){filterSheet();return}
 if(d.sfc&&filterDraft){const c=filterDraft.cats,i=c.indexOf(d.sfc);if(i>=0)c.splice(i,1);else c.push(d.sfc);t.classList.toggle('on');fgoUp();return}
 if(d.unf){unF(d.unf);render();return}
 if(d.pv){const x=st.edit.photos[st.edit.sel];if(d.pv==='orig'){x.ph.now='orig';x.img=x.ph.orig;photoForm()}else photoCut(d.pv);return}
 if(d.psel){st.edit.sel=+d.psel;photoForm();return}
 if('pcol'in d){st.edit.photos[st.edit.sel].c=d.pcol;photoForm();return}
 if('pmain'in d){const e=st.edit;e.photos.unshift(...e.photos.splice(e.sel,1));e.sel=0;photoForm();return}
 if('pdel'in d){const e=st.edit;e.photos.splice(e.sel,1);e.sel=Math.max(0,Math.min(e.sel,e.photos.length-1));photoForm();return}
 if('pmore'in d){photoMore();return}
 if(d.ssort&&filterDraft){filterDraft.sort=d.ssort;document.querySelectorAll('[data-ssort]').forEach(x=>x.classList.toggle('on',x===t));return}
 if(d.sflag&&filterDraft){filterDraft[d.sflag]=!filterDraft[d.sflag];t.classList.toggle('on');fgoUp();return}
 if('freset' in d){if(filterDraft){filterSheet(EMPTY_F());return}st.f=EMPTY_F();closeS();render();return}
 if('fapply' in d&&filterDraft){
  fgoUp();
  const next=filterDraft;
  if(next.min!==''&&next.max!==''&&+next.min>+next.max){toast('Минимальная цена выше максимальной');return}
  closeS();
  if(cur().v!=='list'&&!(cur().v==='search'&&st.q.trim()))push('list',{},()=>{st.f=next});
  else{st.f=next;render()}
  return
 }
 if(d.rq){st.q=d.rq;addRecent(d.rq);render();return}
 if(d.rqdel!==undefined){recent().splice(+d.rqdel,1);save();render();return}
 if('rclear' in d){recent().length=0;save();render();return}
 if(d.dq){const i=document.getElementById('dq'),p=P(cur().id),mx=p?Math.max(1,p.stock-dqOther(p,dqKey(p))):1,nv=(+i.value||1)+(+d.dq);if(nv>mx)toast(`На складе только ${mx} шт`);i.value=Math.max(1,Math.min(mx,nv));dqSum();return}
 if(d.addq){const p=P(d.addq),k=p&&dqKey(p);if(!p)return;if(!k){toast('Выберите цвет');document.getElementById('cols').scrollIntoView({behavior:'smooth',block:'center'});return}
  const q=Math.max(1,Math.floor(+document.getElementById('dq').value)||1),n=cart()[k]||0;if(n&&n===q){tab('cart');return}if(setCart(k,q))toast(n?'Количество изменено':'Добавлено в корзину');if(colorsOf(p).length)render();document.getElementById('dq').value=cart()[k]||1;dqSum();return}
 if(d.cq){const l=lines().find(x=>x.k===d.cq),n=(l?l.q:0)+(+d.d);if(n<=0)dropCart(d.cq);else{setCart(d.cq,n);render()}return}
 if(d.rmask){dropCart(d.rmask);return}
 if('close' in d){closeS();return}
 if('checkout' in d){if(needColor())return;if(!me()){toast('Войдите, чтобы оформить заказ');st.lm='in';tab('me');st.toCk=true;return}push('checkout');return}
 if(d.addr){st.ck.addr=d.addr;back();return}
 if(d.ship){st.ck.ship=d.ship;render();return}
 if(d.akpromo){st.ck.promo=d.akpromo;render();toast('Промокод '+d.akpromo+' применится при оформлении');return}
 if(d.promo!==undefined){st.ck.promo=d.promo;render();return}
 if('promoapply' in d){const c=(document.getElementById('pc').value||'').trim().toUpperCase();if(c&&!availablePromos().some(x=>x.code===c)){toast('Такого промокода нет');return}st.ck.promo=c;back();if(c)toast('Промокод применён');return}
 if(d.pay){st.ck.pay=d.pay;render();return}
 if('confirm' in d){t.disabled=true;t.textContent='Оформляем…';Promise.resolve(placeOrder()).finally(()=>{if(cur().v==='checkout')render()});return}
 if(d.next){const o=S.orders.find(x=>x.id===d.next),s=[...document.querySelectorAll('[data-ost]')].find(x=>x.dataset.ost===d.next);if(o&&s&&NEXT[o.status]){t.disabled=true;s.value=NEXT[o.status][0];s.dispatchEvent(new Event('change',{bubbles:true}))}return}
 if(d.odel){if(t.dataset.sure){t.disabled=true;deleteOrder(d.odel)}else{t.dataset.sure='1';t.textContent='Нажмите ещё раз, чтобы удалить'}return}
 if(d.wao){window.open(waUrl('Здравствуйте! Вопрос по заказу №'+d.wao),'_blank','noopener');return}
 if(d.rep){const o=myOrders().find(x=>x.id===d.rep);if(!o)return;let miss=0,ok=0;(o.items||[]).forEach(i=>{const p=P(i.pid);if(!p||!(p.stock>0)){miss++;return}const c=cart();st.oid='';((i.colors||[]).length&&colorsOf(p).length?i.colors:[{n:'',q:i.qty}]).forEach(x=>{const k=x.n?keyOf(p.id,x.n):cardKey(p);const before=c[k]||0;setCart(k,before+x.q);if((c[k]||0)<before+x.q)miss++});ok++});save();if(!ok){toast('Этих товаров сейчас нет в наличии');return}tab('cart');toast(miss?'Добавили только доступное количество':'Товары из заказа в корзине');return}
 if(d.myf){st.myF=d.myf;render();return}
 if(d.lm){st.lm=d.lm;render();return}
 if('notif' in d)return pushReg(true);
 if('tgoff' in d){t.disabled=true;return tgLoad('off').then(ok=>{
  if(!ok){toast('Отключить Telegram не удалось. Повторите попытку');return}
  toast('Уведомления в Telegram выключены');return tgLoad()
 }).finally(()=>{t.disabled=false})}
 if('retryprofile' in d){closeS();return onUser(FB.auth.currentUser)}
 if('logout' in d){pendReg=null;closeS();st.lm='in';if(CLOUD){FB&&pushWait(pushOff(),3000).catch(()=>{}).then(()=>FB.auth.signOut());return}S.session=null;save();tab('home',true);toast('Вы вышли');return}
 if('install' in d){installApp();return}
 if('waf' in d){if(waNum())window.open(waUrl('Здравствуйте! Не помню пароль от аккаунта на этот номер. Помогите восстановить вход'),'_blank','noopener');return}
 if('ccancel' in d){const c=codeP;codeP=null;clearInterval(codeT);st.lock=false;closeS();c&&c.rej({code:'cancel'});return}
 if('resend' in d){const c=codeP;if(!c)return;t.disabled=true;smsSend(c.ph,c.purpose).then(x=>{c.s=x;c.t=Date.now();toast('Код отправлен ещё раз');codeTick()}).catch(e=>{t.disabled=false;toast(authMsg(e))});return}
 if('vcancel' in d){const c=vP;vP=null;clearInterval(vT);st.lock=false;closeS();c&&c.rej({code:'cancel'});return}
 if('vsms' in d){const c=vP;if(!c)return;vP=null;clearInterval(vT);askCode(c.ph,c.purpose).then(code=>c.res({code}),c.rej);return}
 if('npcancel' in d){st.lock=false;closeS();return}
 if('goreg' in d){closeS();st.lm='reg';render();return}
 if('forgot' in d&&SMS()){sheet(`<form class="form" id="fFg"><h2>Восстановить пароль</h2><p class="muted">Подтвердите номер, с которым вы регистрировались, и задайте новый пароль.</p><label>Телефон<input type="tel" id="fgP" inputmode="tel" autocomplete="tel" placeholder="0555 123 456" required></label><button class="btn">Подтвердить номер</button><button type="button" class="btn ghost" data-close>Отмена</button></form>`);return}
 if('forgot' in d){sheet(`<h2 >Забыли пароль?</h2><p>Напишите нам в WhatsApp с того номера, на который зарегистрирован аккаунт. Так мы убедимся, что номер ваш.</p><p>Поддержка подскажет, как восстановить доступ. Не отправляйте пароли и коды подтверждения в чат.</p>${waNum()?`<button class="btn" data-waf>${WAI}Написать в WhatsApp</button>`:''}<button class="btn ghost" data-close>Закрыть</button>`);return}
 if(d.adm){st.adm=d.adm;if(st.tab!=='adm')tab('adm');else{render();scrollTo(0,0)}const o=document.querySelector('.seg .on');if(o)o.scrollIntoView({block:'nearest',inline:'nearest'});return}
 if(d.of){st.ordF=d.of;render();return}
 if(d.sad){if(owner())sadSheet(+d.sad);return}
 if('newp' in d){editSheet(null);return}
 if(d.ep){editSheet(P(d.ep));return}
 if('newsup' in d){supForm(null);return}
 if(d.sup){const s=(S.sups||[]).find(x=>x.id===d.sup);if(s&&owner())supSheet(s);return}
 if(d.esup){const s=(S.sups||[]).find(x=>x.id===d.esup);if(s&&owner())supForm(s);return}
 if(d.dsup){if(t.dataset.sure){S.sups=(S.sups||[]).filter(x=>x.id!==d.dsup);if(CLOUD)FB.db.collection('suppliers').doc(d.dsup).delete().catch(cErr);save();closeS();render();toast('Поставщик удалён. Товары остались в магазине.')}else{t.dataset.sure='1';t.textContent='Нажмите ещё раз, чтобы удалить'}return}
 if(d.del){if(t.dataset.sure){if(CLOUD){const b=FB.db.batch(),x=P(d.del);b.delete(FB.db.collection('products').doc(d.del));if(x&&x.pics)b.delete(picRef(d.del));b.commit().catch(cErr)}else if(S.pics)delete S.pics[d.del];S.products=S.products.filter(p=>p.id!==d.del);linkSup(d.del,'');for(const k in S.carts)for(const x of Object.keys(S.carts[k]))if(pidOf(x)===d.del)delete S.carts[k][x];save();closeS();render();toast('Товар удалён')}else{t.dataset.sure='1';t.textContent='Нажмите ещё раз, чтобы удалить'}return}
 if(DEMO&&'reset' in d){if(t.dataset.sure){S=seed();save();tab('home');toast('Все данные очищены')}else{t.dataset.sure='1';t.textContent='Нажмите ещё раз: все заказы и товары удалятся'}return}
});
// Цвет не выбран: показываем корзину, выбрать можно прямо в ней
const needColor=()=>{const l=noColor();if(l)toast('Выберите цвет: '+l.p.name);return!!l};
document.addEventListener('click',e=>{if(e.target.id==='mbg'&&!st.lock)closeS()});


function placeOrder(){
 if(!CLOUD&&!DEMO){toast('Магазин временно недоступен');return}
 if(!me()||owner()||CLOUD&&FB?.auth.currentUser?.uid!==me().uid){toast('Войдите как покупатель');return}
 if(st.ck.promo&&!availablePromos().some(x=>x.code===st.ck.promo)){st.ck.promo='';render();toast('Промокод недоступен. Проверьте сумму заказа');return}
 const a=st.ck.ship==='pick'?{name:'Самовывоз',text:'покупатель заберёт сам'}:addrs().find(x=>x.id===st.ck.addr)||addrs()[0];
 if(!a){toast('Добавьте адрес доставки');push('addr');return}
 if(needColor()){tab('cart');return}
 const k=calc();if(!k.items.length){toast('Товаров нет в наличии');return}
 if(CLOUD)return cloudPlace(k,a);
 k.items.forEach(i=>P(i.pid).stock-=i.qty);
 const u=prof();
 const num=String(S.orders.reduce((a,o)=>Math.max(a,+o.num||0),1000)+1);
 S.orders.push({id:uid(),num,phone:me().phone,name:u.name||'',contact:me().phone,addr:a.name+': '+a.text,items:k.items,goods:k.goods,ship:k.ship,shipName:k.sh.n,promo:k.pr?k.pr.code:'',disc:k.disc,payName:(PAY.find(x=>x.id===st.ck.pay)||PAY[0]).n,total:k.total,status:'new',date:Date.now()});
 S.carts[key()]={};st.ck.promo='';save();
 st.myF='active';tab('orders',true);
 sheet(`<div class="empty" style="padding:10px"><div class="av okc">${ic('ok')}</div><h3>Демонстрационный заказ №${num}</h3><p>Заказ сохранён только на этом устройстве.</p></div><button class="btn" data-close>Понятно</button>`);
}

let sqT;
function stList(q){const l=document.getElementById('aSL');if(!l)return;const a=q.trim()?stFind(q):[];l.innerHTML=a.filter(x=>x!==q).map(x=>`<button type="button" data-st="${esc(x)}">${ic('pin')}<span>${esc(x)}</span></button>`).join('')}
document.addEventListener('input',e=>{
 const pm=e.target.id&&document.querySelector(`[data-pm^="${e.target.id},"],[data-pm$=",${e.target.id}"]`);if(pm){const [a,b]=pm.dataset.pm.split(',').map(x=>document.getElementById(x).value);if(a&&!validPassword(a)){pm.className='pmatch no';pm.textContent=PW_HINT;return}pm.className='pmatch'+(b?a===b?' ok':' no':'');pm.textContent=b?a===b?'Пароли совпадают':'Пароли не совпадают':''}
 const t=e.target;
 if(t.id==='dq'){dqSum();return}
 if(t.id==='fmin'||t.id==='fmax'){fgoUp();return}
 if(t.id==='sq'){st.q=t.value;clearTimeout(sqT);sqT=setTimeout(()=>{if(document.querySelector('#sres .card'))addRecent(st.q)},1200);document.getElementById('sres').innerHTML=sBody();return}
 if(['pCo','pPrM','pPr','pWM','pW','pD'].includes(t.id)){calcForm(t.id);return}
 if(t.id==='aq'){st.aq=t.value;document.getElementById('alist').innerHTML=admList();return}
 if(t.id==='aS'){stList(t.value);return}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pCol'){e.preventDefault();colAdd()}});
document.addEventListener('change',e=>{
 const t=e.target;
 if('sort' in t.dataset){st.f.sort=t.value;render();return}
 if(t.dataset.ci){if(t.value.trim()&&+t.value<=0){dropCart(t.dataset.ci);return}if(t.value.trim())setCart(t.dataset.ci,+t.value);render();return}
 if(t.dataset.ost)return changeOrderStatus(t);
 if(t.id==='rlF'&&t.files[0]&&st.rup){const f=t.files[0];
  if(!/^video\//.test(f.type)&&!/\.(mp4|mov|webm|m4v|3gp)$/i.test(f.name)){toast('Выберите видеофайл');t.value='';return}
  if(f.size>REEL_MAX_ST){toast('Видео больше 200 МБ. Обрежьте или сожмите его.');t.value='';return}
  const pv=document.getElementById('rlPv');st.rup={file:f,poster:'',dur:0};pv.innerHTML='<span class="muted">Готовим обложку…</span>';
  st.rup.pp=rPoster(f).then(x=>{if(!st.rup||st.rup.file!==f)return;st.rup.poster=x.poster;st.rup.dur=x.dur;const m=Math.floor(x.dur/60),s=Math.round(x.dur%60);
   pv.innerHTML=(x.poster?`<img src="${x.poster}" alt="">`:'')+`<span class="muted">${esc(f.name)}<br>${(f.size/1048576).toFixed(1)} МБ${x.dur?` · ${m}:${String(s).padStart(2,'0')}`:''}</span>`});return}
 if(t.id==='pI'&&t.files[0]&&st.edit){const a=[...t.files];t.value='';photoPick(a);return}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,v=id=>document.getElementById(id).value.trim();
 if(CLOUD&&['fOwnC','fIn','fReg','fFg'].includes(f.id)&&!FB){toast('Подождите, идёт подключение');return}
 if(f.id==='fOwnC'){cloudLogin(v('oPh'),v('oPw'),true);return}
 if(f.id==='fIn'&&CLOUD){cloudLogin(v('iP'),v('iW'));return}
 if(f.id==='fReg'&&CLOUD&&SMS()){const ph=normPh(v('rP')),nm=v('rN');if(!/^996\d{9}$/.test(ph)){toast('Введите номер полностью');return}const pw=pwOk('rW','rW2');if(!pw)return;
  const b=f.querySelector('.btn');b.disabled=true;
  (async()=>{
   const pr=await askProof(ph,'reg');
   await smsCall('/register',{phone:ph,password:pw,...pr});
   holdAuth=true;pendReg={ph,nm};
   const {user}=await FB.auth.signInWithEmailAndPassword(mailOf(ph),pw);
   await FB.db.collection('users').doc(user.uid).set({name:nm,phone:ph,favs:S.favs.guest||[],addrs:[],recent:[]},{merge:true}).catch(e=>console.error(e));
   st.lock=false;closeS();release();toast('Аккаунт создан')
  })().catch(e=>{b.disabled=false;smsFail(e)});return}
 if(f.id==='fFg'){const ph=normPh(v('fgP'));if(!/^996\d{9}$/.test(ph)){toast('Введите номер полностью');return}
  if(!CLOUD&&!S.users.some(x=>normPh(x.phone)===ph)){toast('Аккаунт с этим номером не найден');return}
  const b=f.querySelector('.btn');b.disabled=true;
  askProof(ph,'reset').then(pr=>newPw(ph,pr)).catch(e=>{b.disabled=false;smsFail(e)});return}
 if(f.id==='fCode'){const c=codeP,code=v('cC').replace(/\D/g,'');if(!c)return;if(code.length<6){toast('Введите 6 цифр из SMS');return}const b=f.querySelector('.btn');b.disabled=true;
  c.s.confirm(code).then(u=>{codeP=null;clearInterval(codeT);st.lock=false;c.res(u)}).catch(e=>{b.disabled=false;toast(authMsg(e))});return}
 if(f.id==='fNp'){const pw=pwOk('nW','nW2');if(!pw)return;
  if(!CLOUD){const u=S.users.find(x=>normPh(x.phone)===st.npPh);if(u){u.pass=pw;save()}st.lock=false;closeS();st.lm='in';render();toast('Пароль изменён. Войдите с новым паролем');return}
  const b=f.querySelector('.btn');b.disabled=true;smsCall('/reset',{phone:st.npPh,password:pw,...st.npPr}).then(()=>{st.lock=false;closeS();toast('Пароль изменён');return cloudLogin(st.npPh,pw)}).catch(e=>{b.disabled=false;if(/code_expired|too_many_tries|not_verified/.test(e.code)){st.lock=false;closeS()}toast(authMsg(e))});return}
 if(f.id==='fReg'&&CLOUD){const ph=normPh(v('rP')),nm=v('rN');if(!/^996\d{9}$/.test(ph)){toast('Введите номер полностью');return}const pw=pwOk('rW','rW2');if(!pw)return;
  const b=f.querySelector('.btn');b.disabled=true;holdAuth=true;
  (async()=>{

   const {user}=await FB.auth.createUserWithEmailAndPassword(mailOf(ph),pw);pendReg={ph,nm};
   await FB.db.collection('users').doc(user.uid).set({name:nm,phone:ph,favs:S.favs.guest||[],addrs:[],recent:[]},{merge:true}).catch(e=>console.error(e));
   release();toast('Аккаунт создан')
  })().catch(e=>{holdAuth=false;b.disabled=false;toast(authMsg(e))});return}
 if(f.id==='fIn'){const u=S.users.find(x=>normPh(x.phone)===normPh(v('iP'))&&x.pass===v('iW'));if(!u){toast('Неверный телефон или пароль');return}
  const g=S.carts.guest||{},gf=S.favs.guest||[];S.session={role:'user',phone:u.phone};const c=cart();for(const k in g)c[k]=(c[k]||0)+g[k];gf.forEach(x=>{if(!favs().includes(x))favs().push(x)});delete S.carts.guest;delete S.favs.guest;save();tab(cartCount()&&st.toCk?'cart':'home',true);st.toCk=false;toast('Здравствуйте, '+u.name+'!');return}
 if(f.id==='fReg'){const ph=v('rP').replace(/\s/g,'');if(normPh(ph).length<11){toast('Введите номер полностью');return}if(S.users.some(x=>normPh(x.phone)===normPh(ph))){toast('Этот телефон уже зарегистрирован');return}const pw=pwOk('rW','rW2');if(!pw)return;const nm=v('rN');
  askCode(normPh(ph)).then(()=>{closeS();S.users.push({phone:ph,name:nm,pass:pw});S.session={role:'user',phone:ph};S.carts[ph]=S.carts.guest||{};S.favs[ph]=S.favs.guest||[];delete S.carts.guest;delete S.favs.guest;save();tab(cartCount()&&st.toCk?'cart':'home',true);st.toCk=false;toast('Аккаунт создан')}).catch(e=>{if(e.code!=='cancel')toast(authMsg(e))});return}
 if(f.id==='fOwn'){if(v('oL')===S.owner.login&&v('oP')===S.owner.pass){S.session={role:'owner'};save();st.adm='sum';tab('adm');toast('Вход выполнен')}else toast('Неверный логин или пароль');return}
 if(f.id==='fAddr'){const street=v('aS').trim(),known=STREETS.some(x=>x.toLowerCase()===street.toLowerCase());
  if(!known&&!f.dataset.sure){f.dataset.sure='1';toast('Такой улицы нет в списке Бишкека. Проверьте и нажмите ещё раз');return}
  const d=v('aD'),h=v('aH').trim(),ap=v('aA').trim(),c=v('aC').trim();
  const text='г. Бишкек'+(d?', '+d+' р-н':'')+', '+street+', д. '+h+(ap?', кв. '+ap:'')+(c?' ('+c+')':'');
  const a={id:uid(),name:v('aN'),text,city:'Бишкек',district:d,street,house:h,apt:ap,note:c};addrs().push(a);st.ck.addr=a.id;st.addNew=false;save();if(inCk())back();else render();toast('Адрес сохранён');return}
 if(f.id==='fRev'){revSave(f.dataset.pid);return}
 if(f.id==='fPromo'){document.querySelector('[data-promoapply]').click();return}
 if(f.id==='fSet'){
  const password=!CLOUD&&document.getElementById('sP').value;
  if(password&&!validPassword(password)){toast(PW_HINT);return}
  const s={...S.settings};s.name=v('sN');s.cur=v('sC');s.th=Math.max(2,+v('sT')||10);s.newDays=Math.max(1,+v('sD')||14);s.promos=document.getElementById('sPr').value;s.wa=v('sW');
  s.terms={};f.querySelectorAll('[data-term]').forEach(i=>{const x=i.value.trim();if(x&&x!==TERMS[i.dataset.term])s.terms[i.dataset.term]=x});
  const pr=id=>Math.min(100000,Math.max(0,Math.round(+v('sh_'+id)||0)));if(!document.getElementById('sh_std').disabled)s.shipP={[SHIP[1].n]:pr('std'),[SHIP[2].n]:pr('exp')};
  if(CLOUD){s.smsApi=v('sSms');if(s.smsApi&&!/^https:\/\//i.test(s.smsApi)){toast('Адрес сервиса должен начинаться с https://');return}delete s.sms;const m=FB.db.collection('meta'),b=FB.db.batch();b.set(m.doc('settings'),{...s});if(seen.p&&seen.s)b.set(m.doc('prices'),priceBook(s));return b.commit().then(()=>{S.settings=s;render();toast('Настройки сохранены')}).catch(cErr)}
  S.settings=s;S.owner.login=v('sL');if(password)S.owner.pass=password;save();render();toast('Настройки сохранены');return}
 if(f.id==='fRl'){const u=st.rup;if(!u||!u.file){toast('Выберите видео');return}if(u.busy)return;u.busy=true;st.lock=true;
  const go=document.getElementById('rlGo'),pg=document.getElementById('rlPg'),cx=document.getElementById('rlCx'),pb=document.getElementById('rlPb'),pt=document.getElementById('rlPt');
  go.disabled=true;go.textContent='Загружаем…';cx.style.display='none';pg.style.display='grid';
  (async()=>{await u.pp;
   const meta={title:v('rlT'),pid:document.getElementById('rlP').value,created:Date.now(),poster:u.poster||'',dur:Math.round(u.dur||0)};
   const r=await rUpload(u.file,meta,p=>{pb.style.width=Math.round(p*100)+'%';pt.textContent='Загружено '+Math.round(p*100)+'%'});
   if(!(S.reels||[]).some(x=>x.id===r.id))S.reels=[...(S.reels||[]),r];save();
   st.lock=false;st.rup=null;closeS();st.ri=rIdx(r.id);tab('reels');toast('Рилс опубликован')})()
  .catch(e=>{console.error(e);u.busy=false;st.lock=false;go.disabled=false;go.textContent='Опубликовать';cx.style.display='';pg.style.display='none';
   toast(e.big?'Видео больше 200 МБ. Обрежьте или сожмите его.':e.bigfs?'Видео больше 40 МБ. Пока хранилище не подключено, можно до 40 МБ: обрежьте или сожмите видео.':/permission/i.test(e.message)?'Нет прав: обновите правила базы':'Не удалось загрузить видео. Проверьте интернет.')});return}
 if(f.id==='fRe'){const r=(S.reels||[]).find(x=>x.id===f.dataset.id);if(!r)return;r.title=v('rlT');r.pid=document.getElementById('rlP').value;
  if(CLOUD)FB.db.collection('reels').doc(r.id).update({title:r.title,pid:r.pid}).catch(cErr);save();closeS();render();toast('Сохранено');return}
 if(f.id==='fP'){if(!owner()||!st.edit)return;if(st.edit.busy){toast('Подождите, фото ещё обрабатывается');return}const id=f.dataset.id,p=id?{...st.edit.base}:{id:uid(),created:Date.now()},e=st.edit;
  colAdd();
  const [m,...pics]=e.photos.map(x=>({img:x.img,c:e.colors.includes(x.c)?x.c:''})),had=p.pics||0;
  if(e.more==='ok'&&JSON.stringify(pics).length>MAX_PICB){toast('Фото занимают слишком много места. Удалите одно или два');return}
  Object.assign(p,{name:v('pN'),cat:v('pC'),price:+v('pPr'),whole:+v('pW')||0,stock:Math.max(0,+v('pS')||0),disc:Math.min(90,Math.max(0,+v('pD')||0)),desc:v('pDs'),img:m?m.img:'',imgColor:m?m.c:'',colors:[...e.colors]});
  if(e.more==='ok'&&(pics.length||had)){p.pics=pics.length;p.picsAt=Date.now()}
  const nb=document.getElementById('pNew');if(nb){if(nb.checked&&!isNew(p))p.created=Date.now();if(!nb.checked&&isNew(p))p.created=daysAgo(S.settings.newDays+1)}
  const costChanged=v('pCo')!==e.c0,cost=Math.max(0,+v('pCo')||0),supplier=v('pSup');
  const finish=()=>{
   if(supplier!==(e.sup0||''))linkSup(p.id,supplier);
   save();if(st.edit===e)closeS();render();toast(id?'Товар сохранён':'Товар добавлен');
  };
  if(!CLOUD){
   if(id)Object.assign(P(id),p);else S.products.push(p);
   if(pics.length||had){(S.pics||(S.pics={}))[p.id]=pics;if(!pics.length)delete S.pics[p.id]}
   if(costChanged)saveCost(p.id,cost);
   return finish()
  }
  const db=FB.db,ref=db.collection('products').doc(p.id),costRef=db.collection('suppliers').doc(COSTS);
  const patch=clean(p),eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  if(id)for(const field of Object.keys(patch))if(eq(patch[field],e.base[field]))delete patch[field];
  e.busy=true;
  return db.runTransaction(async tr=>{
   const current=await tr.get(ref);
   if(!!id!==current.exists)inventoryError('Карточка изменилась. Откройте её заново');
   if(id)for(const field of Object.keys(patch)){
    if(!eq(current.data()[field],e.base[field]))inventoryError('Данные изменились. Откройте карточку заново');
   }
   if(costChanged){
    const costs=await tr.get(costRef),h=costs.exists?costs.data().costs?.[p.id]:null;
    if(costVersion(h).value!==Number(e.c0))inventoryError('Себестоимость изменилась. Откройте карточку заново');
    saveCost(p.id,cost,h||{},tr,costRef);
   }
   // цена для проверки заказов уходит той же записью: иначе, пока она не дошла, заказы отклоняются
   if(seen.p&&seen.s&&(!id||['price','whole','disc'].some(x=>x in patch)))tr.set(db.collection('meta').doc('prices'),priceBook(S.settings,[...S.products.filter(x=>x.id!==p.id),{...(P(p.id)||{}),...patch,id:p.id}]));
   if(!id)tr.set(ref,patch);else if(Object.keys(patch).length)tr.update(ref,patch);
   if(e.more==='ok'&&(pics.length||had)){
    if(pics.length)tr.set(picRef(p.id),{pics});else tr.delete(picRef(p.id))
   }
  }).then(()=>{delete picC[p.id];finish()}).catch(err=>{e.busy=false;if(err.inventory)toast(err.message);else cErr(err)})
 }
 if(f.id==='fSup'){const id=f.dataset.id,s=id?(S.sups||[]).find(x=>x.id===id):{id:CLOUD?FB.db.collection('suppliers').doc().id:uid(),created:Date.now(),pids:[]};if(!s)return;
  Object.assign(s,{name:v('uN'),person:v('uP'),phone:v('uT'),addr:v('uA'),note:document.getElementById('uM').value.trim()});
  supSave(s,[...f.querySelectorAll('input[name=uPid]:checked')].map(x=>x.value));closeS();st.adm='sup';render();toast(id?'Поставщик сохранён':'Поставщик добавлен');return}
});

let pendReg=null;
// Сначала пробуем новый адрес номера, потом старый; владелец — наоборот: на новом адресе его номер мог занять чужой.
// Самые старые аккаунты заведены на настоящий email: если ввести его в поле телефона, вход сработает, а дальше будет по номеру
async function cloudLogin(id,pw,own){if(!FB){toast('Подождите, идёт подключение');return}const a=id.includes('@')?[id]:[mailOf(id),mailOf(id,OLD)];if(own)a.reverse();
 for(let i=0;i<a.length;i++)try{await FB.auth.signInWithEmailAndPassword(a[i],pw);return}catch(e){if(i===a.length-1||!/invalid-(login-)?cred|wrong-password|user-not-found/.test(e.code)){toast(authMsg(e));return}}}

/* уведомления владельцу о новых заказах */
const nNew=()=>owner()?S.orders.filter(o=>o.status==='new').length:0;
let actx=null;document.addEventListener('pointerdown',()=>{try{if(!actx){actx=new (window.AudioContext||window.webkitAudioContext)()}if(actx.state==='suspended')actx.resume()}catch(e){}},{passive:true});
function beep(){try{if(!actx)return;const t=actx.currentTime;[0,0.18].forEach((d,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=i?1320:880;g.gain.setValueAtTime(0.0001,t+d);g.gain.exponentialRampToValueAtTime(0.3,t+d+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+d+0.16);o.connect(g).connect(actx.destination);o.start(t+d);o.stop(t+d+0.17)})}catch(e){}}
function badge(){const n=nNew();try{n?navigator.setAppBadge&&navigator.setAppBadge(n):navigator.clearAppBadge&&navigator.clearAppBadge()}catch(e){}document.title=(n?'('+n+') ':'')+(S.settings.name||'UiGo')}
function sysNote(t,body,tag){if(!(window.Notification&&Notification.permission==='granted'))return;const opt={body,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag,renotify:true,data:{url:location.href.split('#')[0]}};
 (navigator.serviceWorker&&navigator.serviceWorker.controller?navigator.serviceWorker.ready.then(r=>r.showNotification(t,opt)):Promise.reject()).catch(()=>{try{new Notification(t,opt)}catch(e){}})}
function buzz(){beep();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function notifyNew(o){buzz();toast('Новый заказ №'+o.num+' на '+money(o.total));sysNote('Новый заказ №'+o.num,'Откройте панель магазина, чтобы посмотреть заказ.','order-'+o.num)}
const SMSG={work:'Мы собираем ваш заказ',ship:'Заказ передан в доставку',done:'Заказ доставлен. Спасибо за покупку!',cancel:'Заказ отменён',new:'Заказ принят'};
function notifyStatus(o){buzz();toast('Заказ №'+o.num+': '+STAT[o.status]);sysNote('Заказ №'+o.num+': '+STAT[o.status],SMSG[o.status]||'','order-'+o.num)}
const actOrders=()=>S.orders.filter(o=>!['done','cancel'].includes(o.status));
function remindOwner(){if(!owner())return;const a=actOrders();if(!a.length)return;const n=a.filter(o=>o.status==='new').length;
 buzz();toast('Незавершённых заказов: '+a.length);sysNote('Напоминание: незавершённых заказов '+a.length,(n?'Новых: '+n+'. ':'')+'Откройте панель, чтобы обработать их.','remind')}
setInterval(()=>{if(!owner())return;const k='uigo_remind',l=+readLocal(k)||0;if(Date.now()-l>=3600e3){putLocal(k,Date.now());if(l)remindOwner()}},60e3);
let pushState = { phase: 'idle' };
function pushSupported() {
  return !!(window.Notification && typeof window.Notification.requestPermission === 'function'
    && 'PushManager' in window && navigator.serviceWorker && window.isSecureContext !== false);
}
function pushCard(cust) {
  const p = window.Notification?.permission;
  const state = pushState.phase;
  const help = 'Откройте магазин в обычном браузере. На iPhone добавьте его через Safari на экран «Домой» и откройте с иконки.';
  let label = '', message;
  if (!pushSupported() || state === 'unsupported') {
    message = 'Здесь push-уведомления недоступны. ' + help;
  } else if (p === 'denied' || (p !== 'granted' && state === 'denied')) {
    message = 'Браузер заблокировал уведомления. Разрешите их для этого сайта в настройках браузера и обновите страницу.';
  } else if (state === 'asking') {
    message = 'Нажмите «Разрешить» в запросе браузера. Если запроса нет, проверьте разрешения сайта.';
  } else if (state === 'saving') {
    message = 'Подключаем это устройство…';
  } else if (state === 'ready' && p === 'granted') {
    message = 'Уведомления включены на этом устройстве.';
  } else if (state === 'dismissed' && p !== 'granted') {
    message = 'Браузер не подтвердил разрешение. ' + help;
    label = 'Попробовать снова';
  } else if (state === 'failed') {
    message = 'Не удалось подтвердить подключение устройства. Проверьте интернет и разрешения сайта.';
    label = 'Повторить подключение';
  } else {
    message = cust ? 'Узнавайте, когда заказ собирают, отправляют и доставляют.' : 'Получайте уведомления о заказах, даже когда магазин закрыт.';
    label = 'Включить уведомления';
  }
  return `<div class="ncard" id="push-card"><b>${cust ? 'Уведомления о заказе' : 'Уведомления о новых заказах'}</b><span class="muted" role="status">${message}</span>${label ? `<button type="button" class="btn" data-notif>${label}</button>` : ''}</div>`;
}
function notifCard(cust) {
  return CLOUD ? tgCard(cust) + pushCard(cust) : '';
}
function showPushState(state, phase) {
  if (pushState !== state) return;
  state.phase = phase;
  const card = document.getElementById('push-card');
  if (card) card.outerHTML = pushCard(!owner());
}
/* Уведомления в Telegram приходят и при закрытом магазине. Их шлёт sms-worker, ссылка на бота привязана к аккаунту */
let tgN=null,tgT=null,tgWait=0,tgTry=0;
async function tgLoad(op){const u=FB&&FB.auth.currentUser;if(!u||!smsApi())return;
 const was=tgN&&tgN.uid===u.uid?tgN:null;tgN={...(was||{}),uid:u.uid,t:Date.now()};
 try{const j=await smsCall('/notify',{idToken:await u.getIdToken(),op:op||'link'});if(!FB.auth.currentUser||FB.auth.currentUser.uid!==u.uid)return;
  tgN={uid:u.uid,on:j.on,link:j.link||'',t:Date.now()};if(j.on&&was&&was.on===false){tgWait=0;toast('Уведомления придут в Telegram')}
  if(!was||was.on!==j.on||was.link!==tgN.link)refresh();return op!=='off'||j.on===false}catch(e){
  // первый запрос не прошёл: ссылки ещё нет, пробуем снова
  if(tgN&&!tgN.link&&!tgN.on&&tgTry<4)setTimeout(()=>{if(tgN&&tgN.uid===u.uid&&!tgN.link&&!tgN.on)tgLoad()},15e3*2**tgTry++);
  return false}}
function tgCard(cust){const u=FB&&FB.auth.currentUser;if(!u||!smsApi())return'';
 if(!tgN||tgN.uid!==u.uid){setTimeout(tgLoad,0);tgN={uid:u.uid,t:Date.now()};tgTry=0;return''}
 if(!tgT)tgT=setInterval(()=>{if(document.hidden||!tgN||!document.getElementById('tgN'))return;const a=Date.now()-tgN.t;if(a>240e3||(Date.now()<tgWait&&a>2500))tgLoad()},1000);
 if(tgN.on)return`<div class="ncard" id="tgN"><b>Telegram подключён</b><span class="muted">${cust?'Статус каждого заказа придёт сообщением от бота UiGo.':'Каждый новый заказ придёт сообщением от бота UiGo.'}</span><button class="link" data-tgoff>Выключить</button></div>`;
 return tgN.link?`<div class="ncard" id="tgN"><b>${cust?'Статус заказа в Telegram':'Новые заказы в Telegram'}</b><span class="muted">Сообщения приходят, даже когда магазин закрыт. Откроется бот UiGo: нажмите «Старт».</span><a class="btn" href="${esc(tgN.link)}" target="_blank" rel="noopener" data-tgon>${TGI}Получать в Telegram</a></div>`:''}
document.addEventListener('click',e=>{if(e.target.closest('[data-tgon]'))tgWait=Date.now()+180e3});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()<tgWait)tgLoad()});
function pushWait(promise, ms) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('push-timeout')), ms);
  })]).finally(() => clearTimeout(timer));
}
async function pushReg(manual = false) {
  if (!CLOUD || !pushSupported() || !manual && window.Notification.permission !== 'granted') return;
  const uid = me()?.uid;
  if (!uid || uid !== FB?.auth.currentUser?.uid) {
    if (manual) toast('Войдите в аккаунт заново');
    return;
  }
  if (['asking', 'saving'].includes(pushState.phase)) return;
  const state = pushState = { phase: 'idle' };
  const current = () => pushState === state && me()?.uid === uid && FB.auth.currentUser?.uid === uid;
  const N = window.Notification;
  try {
    if (N.permission !== 'granted') {
      // Запрос должен запускаться в том же нажатии, до любых сетевых вызовов.
      state.phase = 'asking';
      const permission = N.requestPermission();
      showPushState(state, 'asking');
      const choice = await pushWait(permission, 30000);
      if (!current()) return;
      if (choice !== 'granted') {
        showPushState(state, choice === 'denied' ? 'denied' : 'dismissed');
        return;
      }
    }
    showPushState(state, 'saving');
    const register = async () => {
      if (!FB.msg) {
        if (!firebase.messaging) await loadJs(FBJS + 'firebase-messaging-compat.js');
        if (!await firebase.messaging.isSupported()) return 'unsupported';
        FB.msg = firebase.messaging();
      }
      const reg = await navigator.serviceWorker.ready;
      if (!current()) return;
      const token = await FB.msg.getToken({ serviceWorkerRegistration: reg });
      if (!current()) return;
      if (!token) throw new Error('push-token');
      const ref = FB.db.collection('users').doc(uid);
      const write = ref.set({ fcm: firebase.firestore.FieldValue.arrayUnion(token), isOwner: owner() }, { merge: true });
      putLocal('uigo_fcm', token);
      await write;
      return 'ready';
    };
    const phase = await pushWait(register(), 25000);
    if (!current()) return;
    showPushState(state, phase);
    if (manual && phase === 'ready') toast('Уведомления включены');
  } catch (e) {
    if (!current()) return;
    const phase = state.phase === 'asking' && N.permission !== 'granted' ? 'dismissed' : 'failed';
    showPushState(state, phase);
    pushState = { phase };
    console.warn('push', e?.code || e?.name || 'unavailable');
  }
}
async function pushOff(){pushState={phase:'idle'};try{const t=localStorage.getItem('uigo_fcm');if(t&&me())await FB.db.collection('users').doc(me().uid).update({fcm:firebase.firestore.FieldValue.arrayRemove(t)});localStorage.removeItem('uigo_fcm')}catch(e){}}
/* установка на телефон */
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e});
const standalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
function installApp(){if(instEv){instEv.prompt();instEv.userChoice.then(r=>{if(r.outcome==='accepted')toast('Приложение установлено');instEv=null;render()});return}
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 sheet(`<h2 >Установить на телефон</h2>${ios?'<p>1. Откройте сайт в Safari.<br>2. Нажмите «Поделиться» (квадрат со стрелкой внизу экрана).<br>3. Выберите «На экран Домой» и нажмите «Добавить».</p>':'<p>Откройте меню браузера (⋮ справа вверху) и выберите «Установить приложение» или «Добавить на главный экран».</p>'}<p class="muted">На телефоне появится значок UiGo, магазин откроется как приложение.</p><button class="btn" data-close>Понятно</button>`)}
/* Пока идёт регистрация, смену пользователя обрабатываем сами, а потом release() */
let holdAuth=false,onUser=null,codeP=null,codeT=null,vP=null,vT=null,vCfg=null;
/* SMS-код: регистрация и восстановление пароля через наш сервис (sms-worker). В демо-версии код 123456 */
async function smsCall(path,body){let r,j={};
 try{r=await fetch(smsApi()+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});j=await r.json()}catch(e){throw {code:'sms/network'}}
 if(!j.ok)throw {code:'sms/'+(j.error||r.status)};return j}
function smsSend(ph,purpose){
 if(!CLOUD)return Promise.resolve({demo:true,confirm:c=>c==='123456'?Promise.resolve(c):Promise.reject({code:'sms/bad_code'})});
 return smsCall('/send',{phone:ph,purpose}).then(()=>({confirm:c=>smsCall('/check',{phone:ph,code:c}).then(()=>c)}))}
function askCode(ph,purpose){return smsSend(ph,purpose).then(x=>new Promise((res,rej)=>{codeP={s:x,res,rej,ph,purpose,t:Date.now()};st.lock=true;
 sheet(`<form class="form" id="fCode"><h2>Код из SMS</h2><p class="muted">Мы отправили SMS с кодом на ${esc(fmtPh(ph))}.${x.demo?' В демо-версии код: <b>123456</b>.':''}</p><label>Код<input id="cC" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required></label><button class="btn">Подтвердить</button><button type="button" class="link" data-resend disabled>Отправить снова через 60 с</button><button type="button" class="btn ghost" data-ccancel>Отмена</button></form>`);codeTick();setTimeout(()=>{const i=document.getElementById('cC');i&&i.focus()},50)}))}
/* Подтверждение номера: бесплатно через Telegram-бота или WhatsApp (покупатель сам отправляет нам код), запасной путь — SMS.
   Даёт {sid} (сеанс подтверждён в мессенджере) или {code} (код из SMS) для /register и /reset */
async function vConfig(){if(vCfg&&Date.now()-vCfg.t<300e3)return vCfg;let j;try{j=await (await fetch(smsApi()+'/config')).json()}catch(e){throw {code:'sms/network'}}vCfg={sms:!!j.sms,tg:!!j.tg,wa:!!j.wa,t:Date.now()};return vCfg}
async function askProof(ph,purpose){
 if(!CLOUD)return {code:await askCode(ph,purpose)};
 const cf=await vConfig();
 if(!cf.tg&&!cf.wa)return {code:await askCode(ph,purpose)};
 const x=await smsCall('/start',{phone:ph,purpose});
 return new Promise((res,rej)=>{vP={ph,purpose,sid:x.sid,res,rej};st.lock=true;
  sheet(`<div class="form"><h2>Подтвердите номер</h2><p class="muted">Так мы убедимся, что ${esc(fmtPh(ph))} — ваш номер. Это бесплатно и займёт полминуты.</p>
  ${x.tg?`<a class="btn" href="${esc(x.tg)}" target="_blank" rel="noopener">${TGI}Подтвердить в Telegram</a><p class="muted" style="margin-top:-6px">Откроется бот UiGo: нажмите «Старт», затем «Отправить мой номер».</p>`:''}
  ${x.wa?`<a class="btn${x.tg?' ghost':''}" href="${esc(x.wa)}" target="_blank" rel="noopener">${WAI}Подтвердить в WhatsApp</a><p class="muted" style="margin-top:-6px">Откроется WhatsApp с готовым сообщением «UiGo ${esc(x.code)}». Просто отправьте его.</p>`:''}
  <p class="muted" id="vSt" role="status">Потом вернитесь сюда — вход продолжится сам.</p>
  ${cf.sms?'<button type="button" class="link" data-vsms>Получить код по SMS</button>':''}<button type="button" class="btn ghost" data-vcancel>Отмена</button></div>`);
  clearInterval(vT);vT=setInterval(vTick,2500)})}
async function vTick(){const c=vP;if(!c){clearInterval(vT);return}
 try{const j=await smsCall('/status',{phone:c.ph,sid:c.sid});if(vP!==c)return;
  if(j.verified){vP=null;clearInterval(vT);st.lock=false;c.res({sid:c.sid});return}
  const e=document.getElementById('vSt');if(e&&j.error==='other_number')e.innerHTML='<b>В мессенджере другой номер.</b> Подтвердите с номера '+esc(fmtPh(c.ph))+' или выберите другой способ.'}
 catch(e){if(vP===c&&/code_expired/.test(e.code)){vP=null;clearInterval(vT);st.lock=false;closeS();c.rej(e)}}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vP)vTick()});
function codeTick(){clearInterval(codeT);const go=()=>{const b=document.querySelector('[data-resend]'),c=codeP;if(!b||!c){clearInterval(codeT);return}const left=60-Math.floor((Date.now()-c.t)/1000);if(left>0){b.disabled=true;b.textContent='Отправить снова через '+left+' с'}else{b.disabled=false;b.textContent='Отправить код ещё раз';clearInterval(codeT)}};go();codeT=setInterval(go,1000)}
function newPw(ph,pr){st.npPh=ph;st.npPr=pr;st.lock=true;sheet(`<form class="form" id="fNp"><h2>Новый пароль</h2><p class="muted">Номер ${esc(fmtPh(ph))} подтверждён. Придумайте новый пароль и введите его два раза.</p>${pw2('nW','nW2')}<button class="btn">Сохранить пароль</button><button type="button" class="btn ghost" data-npcancel>Отмена</button></form>`)}
function smsFail(e){if(!FB?.auth.currentUser)pendReg=null;st.lock=false;holdAuth=false;const c=e&&e.code||'';if(c==='cancel')return;
 if(c==='sms/no_account')return sheet(`<div class="empty" style="padding:10px"><h3>Аккаунт не найден</h3><p>С этим номером никто не регистрировался. Создайте аккаунт — это займёт минуту.</p></div><button class="btn" data-goreg>Зарегистрироваться</button>`);
 closeS();if(FB&&FB.auth.currentUser)release();toast(authMsg(e))}
const release=()=>{holdAuth=false;const u=FB.auth.currentUser;if((u||me())&&onUser)onUser(u)};
function cErr(e){console.error(e);toast(/permission/i.test(e&&e.message)?'Нет прав на это действие':'Ошибка сети, попробуйте ещё раз')}
const AUTHM=[['sms/bad_code','Неверный код из SMS'],['sms/code_expired','Время на подтверждение вышло, начните заново'],['sms/too_many_tries','Слишком много неверных попыток. Запросите новый код'],['sms/wait','Новый код можно запросить через минуту'],['sms/too_many','Слишком много кодов на этот номер. Попробуйте завтра'],['sms/daily_limit','Сегодня коды закончились. Напишите нам в WhatsApp'],['sms/exists','Этот номер уже зарегистрирован. Войдите или восстановите пароль'],['sms/bad_phone','Введите номер полностью'],['sms/weak_password',PW_HINT],['sms/nikita_4','SMS не отправлено: пополните счёт SMSPRO'],['sms/nikita_5','SMS не отправлено: имя отправителя ещё не согласовано'],['sms/nikita','SMS не отправлено, попробуйте позже'],['sms/no_messenger','Подтверждение через мессенджеры не настроено'],['sms/not_verified','Номер ещё не подтверждён'],['sms/network','Нет связи с сервисом подтверждения. Проверьте интернет'],['sms/','Сервис подтверждения не ответил, попробуйте позже'],['requires-recent-login','Выйдите и войдите снова, затем повторите'],['token-expired','Войдите снова'],['unauthorized-domain','Добавьте домен сайта в Firebase → Authentication → Authorized domains'],['operation-not-allowed','Вход по паролю не включён в Firebase (Email/Password)'],['email-already','Этот номер уже зарегистрирован. Войдите или восстановите пароль'],['weak-password',PW_HINT],['password-does-not-meet-requirements',PW_HINT],['too-many','Слишком много попыток, подождите'],['network','Нет соединения с интернетом'],['invalid-email','Проверьте номер телефона'],['invalid','Неверный телефон или пароль'],['wrong-password','Неверный телефон или пароль'],['user-not-found','Неверный телефон или пароль']];
function authMsg(e){const c=(e&&e.code)||'';for(const [k,m] of AUTHM)if(c.includes(k))return m;return 'Не получилось: '+(c||e&&e.message||'ошибка')}
const clean=p=>{const o={...p};delete o.id;return JSON.parse(JSON.stringify(o))};
// Пришли новые данные. Набранное в полях сохраняем: снимок может прийти в любой момент, даже от чужого заказа
const dirty=e=>e.tagName==='SELECT'?[...e.options].some(o=>o.selected!==o.defaultSelected):/^(checkbox|radio)$/.test(e.type)?e.checked!==e.defaultChecked:e.type!=='file'&&e.value!==e.defaultValue;
function renderKeep(){
 const path=e=>e.id?'#'+CSS.escape(e.id):'[data-term="'+e.dataset.term+'"]';
 const keep=[...A.querySelectorAll('input[id],textarea[id],select[id],input[data-term]')].filter(dirty).map(e=>[path(e),e.value,e.checked]);
 render();
 for(const [q,v,c] of keep){const e=A.querySelector(q);if(e){e.value=v;if('checked' in e)e.checked=c}}
 if(cur().v==='product')dqSum();
}
let reT=null;
function refresh(){const sd=document.getElementById('sad');if(sd&&owner())sd.innerHTML=sadIn();if(cur().v==='reels'&&st.rSig===rsig())return;
 const a=document.activeElement;
 if(a&&A.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)){
  // в поиске меняем только список под строкой, клавиатура остаётся
  if(a.id==='sq'){tabs();document.getElementById('sres').innerHTML=sBody();return}
  // после ввода ждём немного: иначе кнопка исчезнет под пальцем раньше, чем сработает нажатие
  if(!a._re){a._re=1;a.addEventListener('blur',()=>{a._re=0;clearTimeout(reT);reT=setTimeout(refresh,300)},{once:true})}
  return}
 // форма отправляется: её кнопка ждёт ответа
 if(A.querySelector('form .btn:disabled')){clearTimeout(reT);reT=setTimeout(refresh,500);return}
 renderKeep()}

// Старые фото сохранены с бежевой подложкой внутри. Когда владелец открывает магазин, меняем её на белую и сохраняем:
// так фото белые и на сайте, и в приложении. Проверенные фото помним на этом устройстве, чтобы не разбирать их каждый раз.
let whiteOn=false;
async function whitenAll(){
 if(!CLOUD||!owner()||whiteOn)return;whiteOn=true;
 let mem={},n=0;try{mem=JSON.parse(localStorage.getItem('uigo_white'))||{}}catch(e){}
 const sig=p=>(p.img||'').length+'.'+(p.picsAt||0);
 const fix=async u=>{if(!u||!u.startsWith('data:'))return null;return whitePhoto(await loadImg(u),u.slice(0,40).includes('cut=1'))};
 try{await cutter();
  for(const {id} of [...S.products]){const p=P(id);if(!p||mem[id]===sig(p)||(st.edit&&st.edit.pid===id))continue;
   try{const old=p.img,img=await fix(old),pics=(await loadPics(p)).map(x=>({...x})),was=JSON.stringify(pics);let k=0;
    for(const x of pics){const u=await fix(x.img);if(u){x.img=u;k++}}
    if(!img&&!k){mem[id]=sig(p);continue}
    if(k&&JSON.stringify(pics).length>MAX_PICB)continue;
    const ref=FB.db.collection('products').doc(id),at=Date.now();
    // товар могли изменить, пока фото обрабатывались: тогда ничего не пишем, попробуем в следующий раз
    const done=await FB.db.runTransaction(async t=>{const a=await t.get(ref),b=k?await t.get(picRef(id)):null;
     if(!a.exists||(a.data().img||'')!==(old||'')||(b&&JSON.stringify(okPics(b.exists&&b.data().pics))!==was))return false;
     // прежние фото остаются в meta/bezh_<товар> и bezhp_<товар>: у товара такого же бежевого цвета мог пострадать край
     const m=x=>FB.db.collection('meta').doc(x+id);if(img)t.set(m('bezh_'),{img:old,at});if(k)t.set(m('bezhp_'),{pics:JSON.parse(was),at});
     if(k)t.set(picRef(id),{pics});t.update(ref,{...(img?{img}:{}),...(k?{picsAt:at}:{})});return true});
    if(done)n+=k+(img?1:0);
   }catch(e){console.error('white',id,e)}}
  try{localStorage.setItem('uigo_white',JSON.stringify(mem))}catch(e){}
  if(n)toast('Фон стал белым, фото: '+n);
 }catch(e){console.error('white',e)}finally{whiteOn=false}
}
// Заказ проверяют правила базы (firestore.rules.example): цены и промокоды они сверяют с документом meta/prices,
// который ведёт приложение владельца (syncPrices), а остаток можно уменьшить только вместе с заказом.
// st.oid — номер попытки: повторная отправка того же заказа не создаст второй.
const MAX_QTY=1000,MAX_LINES=14; // больше разных товаров правила базы за один раз проверить не могут
let placing=false;
const placedNum=(oid,uid)=>pushWait((async()=>{const d=await FB.db.collection('orders').doc(oid).get({source:'server'});return d.exists&&d.data().uid===uid?d.data().num:''})(),6000).catch(()=>'');
async function cloudPlace(k,a){
 if(placing)return;
 if(k.items.length>MAX_LINES){toast('В одном заказе может быть до '+MAX_LINES+' разных товаров. Остальные оформите вторым заказом');return}
 if(k.items.some(i=>i.qty>MAX_QTY)){toast('Не больше '+MAX_QTY+' шт одного товара в заказе. Для большей партии напишите нам');return}
 const who=me().uid,session=authVersion,ckey=cartKey(),reserved=lines().filter(x=>x.q>0);
 placing=true;const oid=st.oid||(st.oid=FB.db.collection('orders').doc().id);
 try{
  // ответ мог потеряться, хотя заказ уже записан: тогда это успех, а не ошибка
  const num=await safePlace(k,a,oid).catch(async e=>{const n=await placedNum(oid,who);if(n)return n;throw e});
  const c=S.carts[ckey]||{};
  for(const {k:id,q} of reserved){if(c[id]>q)c[id]-=q;else delete c[id]}
  save();
  if(me()?.uid!==who||authVersion!==session)return;
  st.usedFirstBy=who;st.oid='';st.ck.promo='';st.myF='active';tab('orders',true);
  sheet(`<div class="empty" style="padding:10px"><div class="av okc">${ic('ok')}</div><h3>Заказ №${esc(num)} оформлен</h3><p>Мы свяжемся с вами по номеру ${esc(fmtPh(normPh(me().phone)))}.</p></div><button class="btn" data-close>Понятно</button>`)
 }catch(e){const m=String(e&&e.message||'');console.error(e);
  toast(m.startsWith('stock:')?'Не хватает на складе: '+m.slice(6):m.startsWith('say:')?m.slice(4):/permission/i.test((e&&e.code)+' '+m)?'Магазин не принял заказ: цены могли измениться. Обновите страницу и попробуйте ещё раз':'Не удалось оформить заказ. Проверьте интернет')}
 finally{placing=false}
}
const HOUR=3600e3,ORD_PER_HOUR=10;
const once=pr=>pr&&!/многораз/i.test(pr.d),firstOnly=pr=>!!pr&&once(pr)&&/перв\S*\s+заказ/i.test(pr.d);
async function safePlace(k,a,oid){
 const buyer=me(),pay=st.ck.pay,db=FB.db,u=prof(),ref=db.collection('orders').doc(oid),lock=db.collection('orderLocks').doc(buyer.uid),now=firebase.firestore.FieldValue.serverTimestamp();
 const code=k.pr?k.pr.code:'',use=once(k.pr)?db.collection('promoUses').doc(buyer.uid+'_'+code):null,num=String(Date.now()).slice(-6);
 const tel=(FB.auth.currentUser.phoneNumber||'').replace(/\D/g,'');
 if(firstOnly(k.pr)&&!firstPromoAvailable())throw new Error('say:Промокод '+code+' действует только на первый заказ. Уберите его и оформите снова');
 await db.runTransaction(async tr=>{
  if(me()?.uid!==buyer.uid||FB.auth.currentUser?.uid!==buyer.uid)throw new Error('say:Войдите снова');
  const refs=k.items.map(i=>db.collection('products').doc(i.pid)),[lk,us,...snaps]=await Promise.all([tr.get(lock),use?tr.get(use):null,...refs.map(r=>tr.get(r))]);
  if(us&&us.exists)throw new Error('say:Вы уже использовали промокод '+code+'. Уберите его и оформите снова');
  if(firstOnly(k.pr)&&lk.exists)throw new Error('say:Промокод '+code+' действует только на первый заказ. Уберите его и оформите снова');
  const L=lk.exists?lk.data():null,same=L&&Date.now()-L.start.toMillis()<HOUR;
  if(same&&L.n>=ORD_PER_HOUR)throw new Error('say:Слишком много заказов подряд. Попробуйте через час');
  snaps.forEach((s,j)=>{if(!(s.exists&&s.data().stock>=k.items[j].qty))throw new Error('stock:'+k.items[j].name)});
  snaps.forEach((s,j)=>tr.update(refs[j],{stock:s.data().stock-k.items[j].qty,lastOrder:oid}));
  tr.set(lock,same?{start:L.start,n:L.n+1,oid}:{start:now,n:1,oid});
  if(use)tr.set(use,{uid:buyer.uid,oid});
  // те же строки картами: по ним правила базы сверяют цены и количество (w — только опт)
  const q={},u1={},wq={},wu={};k.items.forEach(i=>{q[i.pid]=i.qty;u1[i.pid]=i.unit;if(i.qty>=S.settings.th&&P(i.pid)&&P(i.pid).whole>0){wq[i.pid]=i.qty;wu[i.pid]=i.unit}});
  tr.set(ref,{num,uid:buyer.uid,phone:tel||buyer.phone,contact:tel||buyer.phone,phoneOk:!!tel,name:String(u.name||'').slice(0,60),addr:(a.name+': '+a.text).slice(0,500),items:k.items,pids:k.items.map(i=>i.pid),q,u:u1,wq,wu,goods:k.goods,ship:k.ship,shipName:k.sh.n,promo:code,disc:k.disc,payName:(PAY.find(x=>x.id===pay)||PAY[0]).n,total:k.total,status:'new',date:Date.now(),at:now});
 });
 return num;
}
// Владелец: держим meta/prices в точности как витрина. Правила базы считают по нему сумму заказа.
let prT=null;const seen={p:false,s:false};
function priceBook(settings=S.settings,products=S.products){const r={},w={},promo={};products.forEach(p=>{if(p.price>0){r[p.id]=retail(p);if(p.whole>0)w[p.id]=Math.min(Math.round(p.whole),retail(p))}});
 promos(settings).forEach(x=>{if(!x.code.includes('/')&&!promo[x.code])promo[x.code]={pct:x.pct,once:!!once(x),first:firstOnly(x)}});const th=Math.min(MAX_QTY,+settings.th||10),qn=Array.from({length:MAX_QTY},(_,i)=>i+1);return{r,w,th,qn,big:qn.slice(th-1),promo,ship:Object.fromEntries(SHIP.map(x=>[x.n,shipOf(x.id,settings).p]))}}
const sortJ=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
function syncPrices(){if(!CLOUD||!owner()||!seen.p||!seen.s)return;clearTimeout(prT);prT=setTimeout(async()=>{if(!owner())return;
 try{const ref=FB.db.collection('meta').doc('prices'),b=priceBook(),d=await ref.get({source:'server'});if(!d.exists||sortJ(d.data())!==sortJ(b))await ref.set(b)}catch(e){console.error('prices',e)}},500)}

const loadJs=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const FBJS='https://cdn.jsdelivr.net/npm/firebase@13.4.0/';
async function cloudInit(){
 const b=FBJS;
 try{await loadJs(b+'firebase-app-compat.js');await loadJs(b+'firebase-auth-compat.js');await loadJs(b+'firebase-firestore-compat.js');}catch(e){A.innerHTML='<div class="empty"><h3>Нет соединения</h3><p>Не удалось загрузить приложение. Проверьте интернет и обновите страницу.</p></div>';return}
 firebase.initializeApp(CFG.config);
 if(CFG.appCheckSiteKey&&!CFG.emulator){
  await loadJs(b+'firebase-app-check-compat.js');
  firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(CFG.appCheckSiteKey),true);
 }
 FB={auth:firebase.auth(),db:firebase.firestore()};
 if(CFG.emulator){FB.auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});FB.auth.settings.appVerificationDisabledForTesting=true;FB.db.useEmulator('127.0.0.1',8080)}
 const isOwn=async user=>{
  const d=await FB.db.collection('meta').doc('owner').get({source:'server'});
  return d.exists&&d.data().uid===user.uid
 };
 FB.db.collection('products').onSnapshot(q=>{S.products=q.docs.map(d=>({...d.data(),id:d.id}));st.off=q.metadata.fromCache&&!q.size;st.ready=true;if(!q.metadata.fromCache)seen.p=true;syncPrices();refresh()},e=>{console.error(e);st.ready=st.off=true;refresh()});
 FB.db.collection('reels').onSnapshot(q=>{S.reels=q.docs.map(d=>({...d.data(),id:d.id}));refresh()},e=>console.error(e));
 FB.db.collection('reviews').onSnapshot(q=>{S.reviews=q.docs.map(d=>({...d.data(),id:d.id}));refresh()},e=>console.error('reviews',e));
 FB.db.collection('meta').doc('settings').onSnapshot(d=>{if(d.exists){Object.assign(S.settings,d.data());if(S.settings.name==='Уютный дом')S.settings.name='UiGo'}if(!d.metadata.fromCache)seen.s=true;syncPrices();if(d.exists)refresh()},()=>{});
 let unsubO=null,unsubS=null;
 FB.auth.languageCode='ru';
 FB.auth.onAuthStateChanged(onUser=async user=>{if(holdAuth)return;
  pushState={phase:'idle'};
  const version=++authVersion,alive=()=>version===authVersion;
  synced=null;st.oid='';st.loadingOrders=false;st.safe='';
  // промокод и доставка, выбранные до входа, остаются в силе
  const had=!!S.session;
  if(had){st.ck={addr:null,ship:'std',pay:'cash',promo:''};S.addrs={};S.recent={};S.favs={};closeS();st.edit=null;st.q='';st.toCk=false}
  S.session=null;S.profile=null;
  if(unsubO){unsubO();unsubO=null}if(unsubS){unsubS();unsubS=null}S.orders=[];S.sups=[];S.costs={};
  if(had&&(st.tab==='adm'||st.tab==='orders'))tab('home',true);
  if(!user){pendReg=null;S.session=null;S.profile=null;save();badge();if(had)tab('home',true);else refresh();return}
const em=user.email||'';
  let x={},isO=false;
  try{
   isO=await isOwn(user);
   const d=await FB.db.collection('users').doc(user.uid).get({source:'server'});
   if(d.exists)x=d.data();
  }catch(e){
   if(!alive())return;
   tab('home',true);sheet('<h3>Не удалось загрузить профиль</h3><p>Проверьте интернет. Данные не изменены.</p><button class="btn" data-retryprofile>Повторить</button><button class="btn ghost" data-logout>Выйти</button>');return
  }
  if(!alive())return;
  st.shipOk=false;if(isO)FB.db.collection('shipCheck').doc('x').get({source:'server'}).then(()=>{if(alive()){st.shipOk=true;refresh()}}).catch(()=>{});
  if(!isO&&!x.phone&&!pendReg&&!mailPh(em)){FB.auth.signOut();toast('Войдите по номеру телефона');return}
  const phone=mailPh(em)||x.phone||(pendReg&&pendReg.ph)||'';
  if(!x.name&&pendReg)x.name=pendReg.nm;pendReg=null;
  S.session={role:isO?'owner':'user',phone,uid:user.uid};
  S.profile={name:x.name||'',phone};st.loadingOrders=true;
  if(!isO){
   synced={uid:user.uid};
   for(const field of ['favs','addrs','recent']){
    const list=Array.isArray(x[field])?x[field]:[];
    S[field][phone]=list;synced[field]=JSON.stringify(list);
   }
   S.favs[phone]=[...new Set([...S.favs[phone],...(S.favs.guest||[])])];
   const g=S.carts.guest||{},c=cart();for(const k in g)c[k]=(c[k]||0)+g[k];
   delete S.carts.guest;delete S.favs.guest;
  }
  if(isO){setTimeout(()=>{if(alive())whitenAll()},4000);syncPrices()}
  if(isO)unsubS=FB.db.collection('suppliers').onSnapshot(q=>{if(!alive())return;const a=q.docs.map(d=>({...d.data(),id:d.id})),b=a.find(x=>x.id===COSTS);S.sups=a.filter(x=>x.id!==COSTS);S.costs=(b&&b.costs)||{};refresh()},e=>console.error(e));
  const oq=isO?FB.db.collection('orders'):FB.db.collection('orders').where('uid','==',user.uid);
  let first=true;
  unsubO=oq.onSnapshot(q=>{if(!alive())return;st.loadingOrders=false;S.orders=q.docs.map(d=>cleanOrd({...d.data(),id:d.id}));
   if(isO){if(!first)q.docChanges().forEach(c=>{if(c.type==='added'&&c.doc.data().status==='new')notifyNew(c.doc.data())});
    else{const n=nNew(),a=actOrders().length;if(a)setTimeout(()=>toast('Незавершённых заказов: '+a+(n?' (новых: '+n+')':'')),1200);if(!readLocal('uigo_remind'))putLocal('uigo_remind',Date.now())}badge()}
   else if(!first)q.docChanges().forEach(c=>{if(c.type==='modified'){const o=cleanOrd({...c.doc.data(),id:c.doc.id});notifyStatus(o)}});
   first=false;refresh()},e=>console.error(e));
  save();
  pushReg();
  // вход восстановился сам, а человек уже что-то открыл: не уводим его со страницы
  const stay=!had&&!st.toCk&&st.tab!=='me'&&cur().v!=='home';
  if(stay)refresh();else if(isO){st.adm='sum';tab('adm',true)}else tab(cartCount()&&st.toCk?'cart':'home',true);st.toCk=false;
  toast(isO?'Вы вошли как владелец':'Здравствуйте'+(S.profile.name?', '+S.profile.name:'')+'!');
 });
}
try{if('serviceWorker' in navigator&&/^https:|^http:\/\/(localhost|127\.)/.test(location.href))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
const unavailable=()=>{A.innerHTML='<div class="empty"><h3>Магазин временно недоступен</h3><p>Не удалось подключиться к магазину. Корзина сохранена на устройстве.</p><button class="btn" data-reload>Повторить</button></div>';A.querySelector('[data-reload]').onclick=()=>location.reload()};
if(!CLOUD&&!DEMO)unavailable();
else if(CLOUD){S.products=[];S.orders=[];S.reels=[];S.sups=[];S.costs={};S.reviews=[];S.session=null;hist('replaceState',0);render();cloudInit().catch(unavailable)}
else{document.body.insertAdjacentHTML('afterbegin','<p style="text-align:center">Деморежим · Заказы учебные</p>');if(owner()){st.tab='adm';st.stack=[{v:'adm'}]}hist('replaceState',0);render()}
}
