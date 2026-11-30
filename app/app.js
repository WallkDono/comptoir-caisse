{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=c=>((c||0)/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const e2=c=>((c||0)/100).toFixed(2).replace('.',',');
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const fmtD=d=>new Date(d).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const fmtDay=d=>new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'});
const fmtH=d=>new Date(d).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const pct=v=>String(v).replace('.',',')+' %';
const PAY=[{k:'cb',l:'Carte bancaire'},{k:'esp',l:'Espèces'},{k:'tr',l:'Titre-resto'},{k:'chq',l:'Chèque'}];
const payL=k=>(PAY.find(p=>p.k===k)||{l:k}).l;
const VATS=[5.5,10,20];
const NOTES=['Saignant','À point','Bien cuit','Sans oignon','Sans gluten','Sauce à part','À emporter','En suite'];
const TICKET_WINDOW=500;

const SAMPLE={
  shop:{name:'Le Comptoir des Halles',address:'12 rue des Halles, 69001 Lyon',siret:'000 000 000 00000',footer:'Merci et à bientôt !'},
  categories:[
    {id:'ent',name:'Entrées',color:'#e0a63a',kitchen:true,course:1},{id:'pla',name:'Plats',color:'#d9402a',kitchen:true,course:2},{id:'des',name:'Desserts',color:'#c2588f',kitchen:true,course:3},
    {id:'cha',name:'Boissons chaudes',color:'#8a5a3c',kitchen:false},{id:'sof',name:'Softs',color:'#2f8fbf',kitchen:false},{id:'vin',name:'Vins & bières',color:'#7a2f4f',kitchen:false}],
  products:[
    {id:'p1',name:'Œuf mayonnaise',cat:'ent',price:650,vat:10},{id:'p2',name:'Soupe à l\'oignon',cat:'ent',price:850,vat:10},{id:'p3',name:'Salade lyonnaise',cat:'ent',price:950,vat:10},
    {id:'p4',name:'Plat du jour',cat:'pla',price:1450,vat:10},{id:'p5',name:'Quenelle sauce Nantua',cat:'pla',price:1750,vat:10},{id:'p6',name:'Burger maison',cat:'pla',price:1650,vat:10},{id:'p7',name:'Croque-monsieur',cat:'pla',price:1150,vat:10},{id:'p8',name:'Risotto aux cèpes',cat:'pla',price:1800,vat:10},
    {id:'p9',name:'Tarte aux pralines',cat:'des',price:750,vat:10},{id:'p10',name:'Mousse au chocolat',cat:'des',price:700,vat:10},{id:'p11',name:'Café gourmand',cat:'des',price:890,vat:10},
    {id:'p12',name:'Expresso',cat:'cha',price:220,vat:10},{id:'p13',name:'Café crème',cat:'cha',price:380,vat:10},{id:'p14',name:'Thé',cat:'cha',price:350,vat:10},
    {id:'p15',name:'Eau pétillante 50 cl',cat:'sof',price:450,vat:10},{id:'p16',name:'Jus de pomme',cat:'sof',price:420,vat:10},{id:'p17',name:'Limonade',cat:'sof',price:400,vat:10},
    {id:'p18',name:'Verre de côtes-du-rhône',cat:'vin',price:550,vat:20},{id:'p19',name:'Pot lyonnais 46 cl',cat:'vin',price:1900,vat:20},{id:'p20',name:'Demi pression',cat:'vin',price:450,vat:20},{id:'p21',name:'Pinte IPA',cat:'vin',price:800,vat:20}],
  tables:[
    {id:'t1',name:'1',zone:'Salle'},{id:'t2',name:'2',zone:'Salle'},{id:'t3',name:'3',zone:'Salle'},{id:'t4',name:'4',zone:'Salle'},{id:'t5',name:'5',zone:'Salle'},{id:'t6',name:'6',zone:'Salle'},
    {id:'t7',name:'7',zone:'Salle'},{id:'t8',name:'8',zone:'Salle'},{id:'t9',name:'T1',zone:'Terrasse'},{id:'t10',name:'T2',zone:'Terrasse'},{id:'t11',name:'T3',zone:'Terrasse'},{id:'t12',name:'T4',zone:'Terrasse'},{id:'t13',name:'Bar',zone:'Bar'}],
  staff:[{id:'admin',name:'Administrateur',role:'admin',pin:'10'},{id:'s1',name:'Léa',role:'serveur',pin:'1111'},{id:'s2',name:'Karim',role:'barman',pin:'2222'},{id:'s3',name:'Inès',role:'serveur',pin:'3333'}],
  notes:NOTES
};

const S={view:'salle',cat:null,q:'',cur:null,catalog:null,catLoaded:false,orders:{},tickets:[],closures:[],bons:{},stock:{},session:{},
  sheet:false,pay:null,lineEdit:null,move:null,staffPick:false,done:null,ticketSel:null,tfilter:'open',tshow:60,draft:null,dirty:false,online:false,arm:null,zOpen:null,downloads:null,me:''};
try{S.me=localStorage.getItem('comptoir-staff')||''}catch(e){}
let store=null;
S.printers=null;S.jobs={};S.isAdmin=false;S.desktop=null;S.installState='unavailable';S.pdraft=null;S.pdirty=false;
try{const _ps=localStorage.getItem('comptoir-print-station');S.station=_ps==null?!!window.comptoirDesktop:_ps==='1';S.deviceId=localStorage.getItem('comptoir-device')||('d'+rid());localStorage.setItem('comptoir-device',S.deviceId)}catch(e){S.station=false;S.deviceId='d'+rid()}

/* ---- local fallback store (same shape as db, kept in this browser) ---- */
function localDB(){
  const KEY='comptoir-caisse-v1';let data={};
  try{data=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
  const subs=new Set();
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}};
  const snap=p=>({id:p.split('/').pop(),exists:p in data,data:()=>data[p],metadata:{fromCache:false,hasPendingWrites:false}});
  const col=c=>{const n=c.split('/').length+1;const docs=Object.keys(data).filter(k=>k.startsWith(c+'/')&&k.split('/').length===n).sort().map(snap);return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}};
  let fq=0;const fire=()=>{if(fq)return;fq=setTimeout(()=>{fq=0;subs.forEach(s=>s.fn(s.doc?snap(s.p):col(s.p)))})};
  const ref=p=>({id:p.split('/').pop(),path:p,get:async()=>snap(p),
    set:async d=>{data[p]=JSON.parse(JSON.stringify(d));persist();fire()},
    update:async d=>{if(!(p in data))throw{code:'invalid_argument'};Object.assign(data[p],JSON.parse(JSON.stringify(d)));persist();fire()},
    delete:async()=>{delete data[p];persist();fire()},
    onSnapshot:fn=>{const s={doc:1,p,fn};subs.add(s);setTimeout(()=>fn(snap(p)));return()=>subs.delete(s)}});
  const q=c=>({path:c,doc:id=>ref(c+'/'+(id||rid())),orderBy(){return q(c)},limit(){return q(c)},
    get:async()=>col(c),onSnapshot:fn=>{const s={doc:0,p:c,fn};subs.add(s);setTimeout(()=>fn(col(c)));return()=>subs.delete(s)}});
  return{doc:ref,collection:q};
}

/* ---- writes: one at a time per document, coalesced ---- */
const wq={};
function queueWrite(path,getData){
  const q=wq[path]||(wq[path]={busy:false,again:false});
  if(q.busy){q.again=true;return}
  q.busy=true;
  (async()=>{
    do{q.again=false;const d=getData();
      try{if(d==null)await store.doc(path).delete();else await store.doc(path).set(d)}
      catch(e){toast(e&&e.code==='quota_exceeded'?'Base de données pleine : clôturez et exportez':'Enregistrement impossible ('+(e&&e.code||'erreur')+')')}
    }while(q.again);
    q.busy=false;
  })();
}
const busyW=p=>wq[p]&&wq[p].busy;
const saveOrder=id=>queueWrite('orders/'+id,()=>S.orders[id]||null);
const saveStock=pid=>queueWrite('stock/'+pid,()=>S.stock[pid]||null);

/* ---- totals & TVA ---- */
const up=l=>l.free?0:l.price;
function totals(lines,disc){
  const brut=lines.reduce((s,l)=>s+up(l)*l.qty,0);
  const remise=Math.round(brut*(disc||0)/100);
  const ttc=brut-remise;const f=brut?ttc/brut:0;const by={};
  lines.forEach(l=>{by[l.vat]=(by[l.vat]||0)+up(l)*l.qty*f});
  const vat=Object.entries(by).map(([r,t])=>{const ht=t/(1+r/100);return{rate:+r,ttc:Math.round(t),ht:Math.round(ht),tva:Math.round(t-ht)}}).filter(v=>v.ttc).sort((a,b)=>a.rate-b.rate);
  const offert=lines.reduce((s,l)=>s+(l.free?l.price*l.qty:0),0);
  return{brut,remise,ttc,vat,offert,tva:vat.reduce((s,v)=>s+v.tva,0),ht:vat.reduce((s,v)=>s+v.ht,0)};
}
const paidOf=o=>(o.payments||[]).reduce((s,p)=>s+p.a,0);
function netPay(t){const m={};(t.payments||[]).forEach(p=>{m[p.m]=(m[p.m]||0)+p.a});if(t.rendu)m.esp=(m.esp||0)-t.rendu;return m}
function report(tks){
  const r={ttc:0,ht:0,tva:0,n:0,covers:0,vat:{},pay:{},prods:{},hours:{},staff:{},remises:0,offerts:0,avoirs:0,nAvoirs:0};
  tks.forEach(t=>{
    r.ttc+=t.ttc;r.ht+=t.ht;r.tva+=t.tva;r.remises+=t.remise||0;r.offerts+=t.offert||0;
    if(t.refundOf){r.avoirs+=t.ttc;r.nAvoirs++}else{r.n++;r.covers+=t.covers||0}
    (t.vat||[]).forEach(v=>{const x=r.vat[v.rate]||(r.vat[v.rate]={ht:0,tva:0,ttc:0});x.ht+=v.ht;x.tva+=v.tva;x.ttc+=v.ttc});
    Object.entries(netPay(t)).forEach(([k,v])=>{r.pay[k]=(r.pay[k]||0)+v});
    const f=t.brut?t.ttc/t.brut:1;
    (t.lines||[]).forEach(l=>{const x=r.prods[l.name]||(r.prods[l.name]={qty:0,ttc:0});x.qty+=l.qty;x.ttc+=Math.round(up(l)*l.qty*f)});
    const h=new Date(t.date).getHours();r.hours[h]=(r.hours[h]||0)+t.ttc;
    const s=t.staff||'Sans serveur';r.staff[s]=(r.staff[s]||0)+t.ttc;
  });
  r.avg=r.n?Math.round(r.ttc/r.n):0;r.perCover=r.covers?Math.round(r.ttc/r.covers):0;
  return r;
}

/* ---- helpers ---- */
/* ---- codes d'accès (mode sans compte Supabase) ---- */
const ROLES={admin:'Administrateur',barman:'Barman',serveur:'Serveur'};
const ADMIN_DEFAULT={id:'admin',name:'Administrateur',role:'admin',pin:'10'};
function users(){const st=cat().staff.filter(u=>u&&u.name);return st.some(u=>u.role==='admin'&&u.pin)?st:[ADMIN_DEFAULT,...st]}
const pinMode=()=>!(S.sb&&!S.open);
const VIEWS_STAFF=['salle','caisse','cuisine','tickets'];
const canView=v=>S.isAdmin||VIEWS_STAFF.includes(v);
const cat=()=>{const c=S.catalog||{};return{shop:c.shop||{},categories:c.categories||[],products:c.products||[],tables:c.tables||[],staff:c.staff||[],notes:c.notes||NOTES}};
let pIdx={},cIdx={};
function indexCatalog(){pIdx={};cIdx={};const c=cat();c.products.forEach(p=>pIdx[p.id]=p);c.categories.forEach(x=>cIdx[x.id]=x)}
const isKitchen=pid=>{const p=pIdx[pid];return!!(p&&cIdx[p.cat]&&cIdx[p.cat].kitchen)};
/* Suites : 0 = direct (boissons), 1 = entrées, 2 = plats, 3 = desserts */
const COURSES=['Direct','Entrées','Plats','Desserts'];
const isDrink=pid=>!isKitchen(pid); // boissons et tout ce qui ne part pas en cuisine : toujours en direct
const COURSE1=['Direct','Entrée','Plat','Dessert'];
const PRINT_COURSE=['DIRECT','ENTREES','PLATS','DESSERTS'];
function catCourse(c){if(!c)return 0;if(c.course!=null&&c.course!=='')return +c.course;if(!c.kitchen)return 0;const n=(c.name||'').toLowerCase();
  return /entr[ée]e|starter|tapas|ap[ée]ro/.test(n)?1:/dessert|sucr[ée]|glace|caf[ée] gourmand/.test(n)?3:2}
const defCourse=pid=>0;
const lineCourse=l=>l.course!=null?l.course:defCourse(l.pid);
const courseLabel=(n,called)=>n>0&&called!=null&&n>called?COURSES[n]+' (à suivre)':COURSES[n];
// prochaine suite à réclamer : la plus petite suite envoyée au-delà de celle déjà lancée
function nextCourse(o){if(o.called==null)return null;const cs=o.lines.filter(l=>(l.sent||0)>0&&isSendable(l.pid)).map(lineCourse).filter(c=>c>o.called);return cs.length?Math.min(...cs):null}
const printerList=()=>(S.printers&&S.printers.list)||[];
const routed=pid=>{const p=pIdx[pid];return!!p&&printerList().some(pr=>(pr.cats||[]).includes(p.cat))};
const isSendable=pid=>isKitchen(pid)||routed(pid);
const orderList=()=>Object.values(S.orders).sort((a,b)=>(a.openedAt||'').localeCompare(b.openedAt||''));
const orderFor=t=>orderList().find(o=>o.table===t);
const orderName=o=>o.table?('Table '+o.table):(o.label||'Comptoir');
const tName=t=>t.table?'Table '+t.table:(t.label||'Comptoir');
const mins=d=>Math.max(0,Math.round((Date.now()-new Date(d))/60000));
const unsent=o=>o.lines.filter(l=>isSendable(l.pid)&&(l.qty-(l.sent||0))>0);
const openBons=()=>Object.values(S.bons).filter(b=>!b.done).sort((a,b)=>a.at.localeCompare(b.at));
const stockOf=pid=>S.stock[pid];
const avail=pid=>{const s=stockOf(pid);if(!s)return Infinity;if(s.out)return 0;return s.qty==null?Infinity:s.qty};
function newOrder(table){
  const n=orderList().filter(o=>!o.table).length+1;
  const o={id:rid(),table:table||null,label:table?null:'Comptoir '+n,lines:[],covers:table?2:1,disc:0,payments:[],openedAt:new Date().toISOString(),staff:S.me||null};
  S.orders[o.id]=o;saveOrder(o.id);return o;
}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2800)}
function arm(key){if(S.arm===key){S.arm=null;return true}S.arm=key;clearTimeout(arm.t);arm.t=setTimeout(()=>{S.arm=null;render()},3500);render();return false}

/* ---- views ---- */
function vWelcome(){
  return `<div class="scroll"><div class="welcome card">
  <h1>Bienvenue dans votre caisse</h1>
  <p class="muted">Aucune carte n'est encore enregistrée. Chargez la carte d'exemple d'un bistrot pour essayer tout de suite, ou partez d'une carte vide et saisissez vos produits dans Réglages.</p>
  <div class="chips" style="gap:10px"><button class="btn primary" data-a="sample">Charger la carte d'exemple</button><button class="btn" data-a="blank">Partir d'une carte vide</button><label class="btn" for="importf" style="cursor:pointer">Importer une sauvegarde</label><input type="file" id="importf" accept=".json,application/json" hidden></div></div></div>`;
}
function vSalle(){
  const c=cat();const open=S.tickets.filter(t=>!t.z);const rep=report(open);
  const zones=[...new Set(c.tables.map(t=>t.zone||'Salle'))];
  const busy=c.tables.filter(t=>orderFor(t.name)).length;
  const kc=o=>{const n=openBons().filter(b=>b.orderId===o.id).length;const w=unsent(o).length;return n?`<span class="kc">${n} bon${n>1?'s':''} en cuisine</span>`:w?`<span class="kc">${w} à envoyer</span>`:''};
  const tile=t=>{const o=orderFor(t.name);
    if(!o)return `<button class="table" data-a="table" data-t="${esc(t.name)}"><span class="tn">${esc(t.name)}</span><span class="ti">Libre</span></button>`;
    const tt=totals(o.lines,o.disc);
    return `<button class="table busy ${S.cur===o.id?'cur':''}" data-a="open" data-id="${esc(o.id)}"><span class="tn">${esc(t.name)}</span><span class="ti">${o.covers} couv. · ${mins(o.openedAt)} min${o.staff?' · '+esc(o.staff):''}</span>${kc(o)}<span class="tt num">${eur(tt.ttc)}</span></button>`};
  const counter=orderList().filter(o=>!o.table);
  return `<div class="scroll"><div class="head"><div><h1>Salle</h1><p class="muted" style="margin:6px 0 0">Touchez une table pour prendre la commande.</p></div>
  <div class="kpis"><div class="kpi"><b class="num">${busy} / ${c.tables.length}</b><span>tables occupées</span></div><div class="kpi"><b class="num">${eur(rep.ttc)}</b><span>CA du service (TTC)</span></div><div class="kpi"><b class="num">${rep.covers}</b><span>couverts servis</span></div><div class="kpi"><b class="num">${openBons().length}</b><span>bons en cuisine</span></div></div>
  <button class="btn primary" data-a="direct">+ Vente au comptoir</button></div>
  ${zones.map(z=>`<h2>${esc(z)}</h2><div class="floor">${c.tables.filter(t=>(t.zone||'Salle')===z).map(tile).join('')}</div>`).join('')}
  ${counter.length?`<h2>Ventes au comptoir en cours</h2><div class="floor">${counter.map(o=>`<button class="table busy ${S.cur===o.id?'cur':''}" data-a="open" data-id="${esc(o.id)}"><span class="tn" style="font-size:18px">${esc(o.label)}</span><span class="ti">${fmtH(o.openedAt)}${o.staff?' · '+esc(o.staff):''}</span>${kc(o)}<span class="tt num">${eur(totals(o.lines,o.disc).ttc)}</span></button>`).join('')}</div>`:''}
  ${c.tables.length?'':`<p class="muted">Aucune table. Ajoutez-en dans Réglages, ou faites des ventes au comptoir.</p>`}
  </div>`;
}
function prodTile(p){
  const col=(cIdx[p.cat]||{}).color||'#888';const a=avail(p.id);const s=stockOf(p.id);
  const lab=a===0?'<em class="low">Rupture</em>':(s&&s.qty!=null)?`<em class="${a<=3?'low':''}">${a} en stock</em>`:'';
  return `<button class="prod ${a===0?'out':''}" style="--c:${esc(col)}" data-a="add" data-p="${esc(p.id)}"><b>${esc(p.name)}</b><span class="pp"><span class="num">${eur(p.price)}</span>${lab}</span></button>`;
}
function vCaisse(){
  const c=cat();if(!S.cat||!cIdx[S.cat])S.cat=c.categories[0]?.id||null;
  const q=S.q.trim().toLowerCase();
  const prods=q?c.products.filter(p=>p.name.toLowerCase().includes(q)):c.products.filter(p=>p.cat===S.cat);
  const o=S.cur&&S.orders[S.cur];const lines=o?o.lines:[];const t=totals(lines,o?.disc);
  const n=lines.reduce((s,l)=>s+l.qty,0);const paid=o?paidOf(o):0;const us=o?unsent(o):[];
  const usN=us.reduce((s,l)=>s+l.qty-(l.sent||0),0);
  return `<div class="pos"><section class="menu">
    <div class="search"><input type="text" id="q" placeholder="Rechercher un produit" value="${esc(S.q)}" aria-label="Rechercher un produit" autocomplete="off">${S.q?'<button class="btn sm" data-a="clearq">Effacer</button>':''}</div>
    ${q?'':`<div class="cats">${c.categories.map(x=>`<button class="${x.id===S.cat?'on':''}" data-a="cat" data-c="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`}
    <div class="prods" id="prods">${prods.map(prodTile).join('')||`<p class="muted">${q?'Aucun produit ne correspond.':'Aucun produit dans cette catégorie. Ajoutez-en dans Réglages.'}</p>`}</div>
  </section>
  <aside class="ticket ${S.sheet?'open':''}">
    <button class="sheetbar" data-a="sheet"><span>${S.sheet?'Fermer le ticket':(o?esc(orderName(o)):'Ticket')} · ${n} art.</span><span class="num">${eur(t.ttc-paid)}</span></button>
    <div class="t-head"><div><h3>${o?esc(orderName(o)):'Nouvelle vente'}</h3><span class="muted" style="font-size:13px">${o?'Ouvert à '+fmtH(o.openedAt)+(o.staff?' · '+esc(o.staff):''):'Touchez un produit pour commencer'}</span></div>
    ${o?`<div class="stepper" title="Couverts"><button data-a="cov" data-d="-1" aria-label="Moins de couverts">−</button><span>${o.covers}</span><button data-a="cov" data-d="1" aria-label="Plus de couverts">+</button></div>`:''}</div>
    <div class="lines">${lines.length?lines.map((l,i)=>[l,i]).sort((a,b)=>lineCourse(a[0])-lineCourse(b[0])||a[1]-b[1]).map(([l,i],j,arr)=>{const k=isSendable(l.pid);const lc=lineCourse(l);
      const hd=(j===0||lineCourse(arr[j-1][0])!==lc)?`<div class="chead">${esc(courseLabel(lc,o&&o.called))}</div>`:'';const sent=l.sent||0;
      const st=k?(sent>=l.qty?'<span class="st">envoyé</span>':sent?`<span class="st w">${l.qty-sent} à envoyer</span>`:'<span class="st w">à envoyer</span>'):'';
      return hd+`<div class="line"><div class="stepper"><button data-a="qty" data-i="${i}" data-d="-1" aria-label="Retirer">−</button><span>${l.qty}</span><button data-a="qty" data-i="${i}" data-d="1" aria-label="Ajouter">+</button></div><button class="nm" data-a="ledit" data-i="${i}">${esc(l.name)}${st}${l.note?`<i>${esc(l.note)}</i>`:''}<small class="num">${l.free?'Offert · ':''}${eur(l.price)} · TVA ${pct(l.vat)}</small></button><b class="num">${l.free?'0,00 €':eur(l.price*l.qty)}</b></div>`}).join(''):`<div class="empty">Le ticket est vide.</div>`}</div>
    <div class="t-foot">
      ${o?`<div class="chips"><span class="muted" style="font-size:13px;margin-right:4px">Remise</span>${[0,5,10,15,20,50].map(p=>`<button class="${(o.disc||0)===p?'on':''}" data-a="disc" data-p="${p}">${p?p+' %':'Aucune'}</button>`).join('')}</div>`:''}
      <div class="sum">${t.remise?`<span>Sous-total</span><span class="num">${eur(t.brut)}</span><span>Remise ${o.disc} %</span><span class="num">− ${eur(t.remise)}</span>`:''}
      ${t.offert?`<span class="muted">Offert</span><span class="num muted">${eur(t.offert)}</span>`:''}
      <span class="muted">dont TVA</span><span class="num muted">${eur(t.tva)}</span>
      ${paid?`<span>Déjà réglé</span><span class="num">− ${eur(paid)}</span>`:''}
      <span style="align-self:end;font-weight:700">${paid?'Reste à payer':'Total TTC'}</span><span class="tot num">${eur(t.ttc-paid)}</span></div>
      ${o?`<div class="chips coursebar"><span class="muted" style="font-size:13px;margin-right:4px">Suite</span>${COURSES.map((c,n)=>`<button class="${(o.cur||0)===n?'on':''}" data-a="course" data-c="${n}">${c}</button>`).join('')}${(o.cur||0)<3?`<button class="next" data-a="nextcourse">Suivant ›</button>`:''}</div>`:''}
      <div class="acts">${usN?`<button class="btn primary wide" data-a="send">Envoyer la commande (${usN})</button>`:''}
      ${o&&nextCourse(o)!=null?`<button class="btn primary wide" data-a="claim">Réclamer : ${esc(COURSES[nextCourse(o)].toLowerCase())}</button>`:''}
      ${o&&o.lines.some(l=>(l.sent||0)>0&&isSendable(l.pid))?`<button class="btn" data-a="reprint">Réimprimer les bons</button>`:''}
      ${o&&lines.length&&S.printers&&S.printers.receipt?`<button class="btn" data-a="note">Fiche repas</button>`:''}<button class="btn" data-a="move" ${o?'':'disabled'}>Table…</button><button class="btn" data-a="hold" ${o?'':'disabled'}>Attente</button><button class="btn warn" data-a="cancel" ${o&&!paid?'':'disabled'}>${S.arm==='cancel'?'Confirmer ?':'Annuler'}</button>
      <button class="btn pay wide" data-a="pay" ${lines.length?'':'disabled'}>Encaisser ${eur(t.ttc-paid)}</button></div>
    </div>
  </aside></div>`;
}
function slip(b){
  const m=mins(b.at);const cls=b.done?'':m>=20?'late':m>=10?'mid':'';
  if(b.cancel)return `<div class="slip cx ${b.done?'done':''}"><header class="cx"><span>ANNULATION · ${esc(b.where)}</span><span class="num">${fmtH(b.at)}</span></header>
  <ul>${b.items.map(i=>`<li><b>−${i.qty} ×</b> ${esc(i.name)}${i.note?`<i>${esc(i.note)}</i>`:''}</li>`).join('')}</ul>${jobStatus(b.id)}
  <button data-a="${b.done?'bonundo':'bondone'}" data-id="${esc(b.id)}">${b.done?'Remettre':'Vu'}</button></div>`;
  return `<div class="slip ${b.done?'done':''}"><header class="${cls}"><span>${esc(b.where)}</span><span class="num">${b.done?'prêt '+fmtH(b.doneAt):m+' min'}</span></header>
  <ul>${(()=>{const o=S.orders[b.orderId];const called=o?o.called:null;let prev=-1;return b.items.slice().sort((x,y)=>(x.course||0)-(y.course||0)).map(i=>{const c=i.course||0;const wait=c>0&&called!=null&&c>called;
    const h=c!==prev&&b.items.some(x=>(x.course||0)!==(b.items[0].course||0))?`<li class="ch${wait?' wait':''}">${esc(courseLabel(c,called))}</li>`:(c!==prev&&wait?`<li class="ch wait">${esc(courseLabel(c,called))}</li>`:'');prev=c;
    return h+`<li class="${wait?'wait':''}"><b>${i.qty} ×</b> ${esc(i.name)}${i.note?`<i>${esc(i.note)}</i>`:''}</li>`}).join('')})()}</ul>
  <footer>Envoyé à ${fmtH(b.at)}${b.staff?' par '+esc(b.staff):''}</footer>${jobStatus(b.id)}
  <button data-a="${b.done?'bonundo':'bondone'}" data-id="${esc(b.id)}">${b.done?'Remettre en préparation':'Prêt à servir'}</button>${printerList().length?`<button class="re" data-a="bonreprint" data-id="${esc(b.id)}">Réimprimer</button>`:''}</div>`;
}
function vCuisine(){
  const open=openBons();const done=Object.values(S.bons).filter(b=>b.done).sort((a,b)=>(b.doneAt||'').localeCompare(a.doneAt||'')).slice(0,8);
  const tot={};open.forEach(b=>b.items.forEach(i=>{tot[i.name]=(tot[i.name]||0)+(b.cancel?-i.qty:i.qty)}));Object.keys(tot).forEach(k=>{if(tot[k]<=0)delete tot[k]});
  return `<div class="scroll"><div class="head"><div><h1>Cuisine</h1><p class="muted" style="margin:6px 0 0">${open.length} bon${open.length>1?'s':''} en préparation, du plus ancien au plus récent. Ouvrez cet écran sur la tablette de la cuisine.</p></div></div>
  ${Object.keys(tot).length?`<div class="chips" style="margin-top:16px"><span class="muted" style="font-size:13px">À produire :</span>${Object.entries(tot).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span class="tag" style="font-size:14px;color:var(--ink)">${v} × ${esc(k)}</span>`).join('')}</div>`:''}
  <div class="rail">${open.map(slip).join('')||`<div class="card muted">Aucun bon en attente. Les plats envoyés depuis la caisse arrivent ici.</div>`}</div>
  ${done.length?`<h2>Prêts récemment</h2><div class="rail" style="margin-top:0">${done.map(slip).join('')}</div>`:''}</div>`;
}
function receipt(t){
  const sh=cat().shop;
  return `<div class="receipt"><div class="c big">${esc(sh.name||'Comptoir')}</div>${sh.address?`<div class="c">${esc(sh.address)}</div>`:''}${sh.siret?`<div class="c">SIRET ${esc(sh.siret)}</div>`:''}
  <hr>${t.refundOf?`<div class="stamp">AVOIR sur ticket n° ${esc(t.refundOf)}</div>`:''}<div class="r"><span>Ticket n° ${String(t.no).padStart(6,'0')}</span><span>${esc(fmtD(t.date))}</span></div><div class="r"><span>${esc(tName(t))}</span><span>${t.covers||1} couv.</span></div>${t.staff?`<div>Serveur : ${esc(t.staff)}</div>`:''}<hr>
  ${(t.lines||[]).map(l=>`<div class="r"><span>${l.qty} × ${esc(l.name)}</span><span>${l.free?'OFFERT':eur(l.price*l.qty)}</span></div>${l.note?`<div class="note">${esc(l.note)}</div>`:''}`).join('')}
  <hr>${t.remise?`<div class="r"><span>Sous-total</span><span>${eur(t.brut)}</span></div><div class="r"><span>Remise ${t.disc} %</span><span>-${eur(t.remise)}</span></div>`:''}
  <div class="r tt"><span>TOTAL TTC</span><span>${eur(t.ttc)}</span></div>
  <table><tr><th>TVA</th><th>HT</th><th>TVA</th><th>TTC</th></tr>${(t.vat||[]).map(v=>`<tr><td>${pct(v.rate)}</td><td>${eur(v.ht)}</td><td>${eur(v.tva)}</td><td>${eur(v.ttc)}</td></tr>`).join('')}</table><hr>
  ${(t.payments||[]).map(p=>`<div class="r"><span>${esc(payL(p.m))}</span><span>${eur(p.a)}</span></div>`).join('')}
  ${t.rendu?`<div class="r"><span>Rendu monnaie</span><span>${eur(t.rendu)}</span></div>`:''}
  ${t.refunded?`<div class="stamp">Annulé par avoir n° ${esc(t.refunded)}</div>`:''}
  ${t.z?`<div class="c" style="margin-top:6px">Clôture Z n° ${esc(t.z)}</div>`:''}
  <hr><div class="c">${esc(sh.footer||'Merci de votre visite')}</div></div>`;
}
function vTickets(){
  const all=S.tickets.filter(t=>S.tfilter==='all'||!t.z);const list=all.slice(0,S.tshow);
  const sel=S.tickets.find(t=>t.id===S.ticketSel)||list[0];
  return `<div class="scroll"><div class="head"><h1>Tickets</h1><div class="chips"><button class="${S.tfilter==='open'?'on':''}" data-a="tf" data-f="open">Service en cours</button><button class="${S.tfilter==='all'?'on':''}" data-a="tf" data-f="all">Tous</button>${S.downloads?`<button data-a="csvt">Exporter CSV</button>`:''}</div></div>
  <div class="split" style="margin-top:20px"><div><div class="list">${list.map(t=>`<button class="row ${sel&&sel.id===t.id?'on':''}" data-a="tk" data-id="${esc(t.id)}"><span class="num muted">n° ${t.no}</span><span><b>${esc(tName(t))}</b> <span class="muted" style="font-size:13px">${esc(fmtD(t.date))}${t.staff?' · '+esc(t.staff):''}</span><br>${t.refundOf?'<span class="tag r">Avoir</span>':''}${t.refunded?'<span class="tag r">Annulé</span>':''}${(t.payments||[]).map(p=>`<span class="tag">${esc(payL(p.m))}</span>`).join('')}${t.z?`<span class="tag">Z ${esc(t.z)}</span>`:''}</span><b class="num">${eur(t.ttc)}</b></button>`).join('')||`<div class="empty">Aucun ticket pour l'instant. Les ventes encaissées apparaîtront ici.</div>`}</div>
  ${all.length>list.length?`<p style="text-align:center"><button class="btn" data-a="tmore">Afficher ${Math.min(60,all.length-list.length)} de plus</button></p>`:''}
  ${S.tickets.length>=TICKET_WINDOW?`<p class="muted" style="font-size:13px">Seuls les ${TICKET_WINDOW} derniers tickets sont chargés ici. Les clôtures Z gardent tout l'historique chiffré.</p>`:''}</div>
  <div>${sel&&S.printers&&S.printers.receipt?`<p style="text-align:center;margin:0 0 16px"><button class="btn" data-a="ptk" data-id="${esc(sel.id)}">Imprimer ce ticket</button></p>`:''}${sel?receipt(sel)+(!sel.refundOf&&!sel.refunded&&!sel.z?`<p style="text-align:center;margin-top:24px"><button class="btn warn" data-a="refund" data-id="${esc(sel.id)}">${S.arm==='refund'?'Confirmer l\'avoir de '+eur(sel.ttc):'Annuler ce ticket par un avoir'}</button></p>`:''):''}</div></div></div>`;
}
function bars(obj,cls,label){
  const e=Object.entries(obj).filter(([,v])=>v);const max=Math.max(1,...e.map(([,v])=>Math.abs(v)));
  return `<div class="bars">${e.map(([k,v])=>`<div class="bar ${cls||''}"><span>${esc(label?label(k):k)}</span><div class="tr"><i style="width:${(Math.abs(v)/max*100).toFixed(1)}%"></i></div><b class="num">${eur(v)}</b></div>`).join('')||'<p class="muted">Rien à afficher.</p>'}</div>`;
}
function reportHTML(r){
  const top=Object.entries(r.prods).filter(([,v])=>v.qty>0).sort((a,b)=>b[1].ttc-a[1].ttc).slice(0,8);
  const hs=Object.keys(r.hours).map(Number);const h0=hs.length?Math.min(...hs):11,h1=hs.length?Math.max(...hs):15;
  const hmax=Math.max(1,...Object.values(r.hours));const hours=[];for(let h=h0;h<=h1;h++)hours.push(h);
  return `<div class="big-kpis"><div class="lead"><b class="num">${eur(r.ttc)}</b><span>CA TTC</span></div><div><b class="num">${eur(r.ht)}</b><span>CA HT</span></div><div><b class="num">${eur(r.tva)}</b><span>TVA collectée</span></div><div><b class="num">${r.n}</b><span>tickets</span></div><div><b class="num">${r.covers}</b><span>couverts</span></div><div><b class="num">${eur(r.avg)}</b><span>ticket moyen</span></div><div><b class="num">${eur(r.perCover)}</b><span>par couvert</span></div></div>
  <div class="grid2"><div class="card"><h2>Par moyen de paiement</h2>${bars(r.pay,'g',payL)}</div>
  <div class="card"><h2>TVA par taux</h2><div class="tw"><table class="t"><tr><th>Taux</th><th class="n">HT</th><th class="n">TVA</th><th class="n">TTC</th></tr>${Object.entries(r.vat).sort((a,b)=>a[0]-b[0]).map(([k,v])=>`<tr><td>${pct(k)}</td><td class="n">${eur(v.ht)}</td><td class="n">${eur(v.tva)}</td><td class="n">${eur(v.ttc)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="n"><b>${eur(r.ht)}</b></td><td class="n"><b>${eur(r.tva)}</b></td><td class="n"><b>${eur(r.ttc)}</b></td></tr></table></div>
  <p class="muted" style="margin-bottom:0;font-size:14px">Remises ${eur(r.remises)} · Offerts ${eur(r.offerts||0)} · Avoirs ${r.nAvoirs||0} (${eur(r.avoirs||0)})</p></div>
  <div class="card"><h2>Meilleures ventes</h2>${bars(Object.fromEntries(top.map(([k,v])=>[k+' ×'+v.qty,v.ttc])))}</div>
  <div class="card"><h2>Par serveur</h2>${bars(r.staff||{})}</div>
  <div class="card"><h2>CA par heure</h2><div class="hours">${hours.map(h=>`<div><i style="height:${(Math.max(0,r.hours[h]||0)/hmax*85).toFixed(1)}%"></i>${h}h</div>`).join('')}</div></div></div>`;
}
function vRapports(){
  const open=S.tickets.filter(t=>!t.z);const r=report(open);
  const since=open.length?open[open.length-1].date:null;
  const fond=S.session.fond||0;const espNet=r.pay.esp||0;const expected=fond+espNet;
  const counted=S.session.counted;const ecart=counted==null?null:counted-expected;
  const hist=S.closures.slice(0,20).reverse();const hmax=Math.max(1,...hist.map(z=>z.report.ttc));
  return `<div class="scroll"><div class="head"><div><h1>Rapport X du service en cours</h1><p class="muted" style="margin:6px 0 0">${since?'Depuis le '+esc(fmtD(since))+' · ':''}${open.length} ticket${open.length>1?'s':''} non clôturé${open.length>1?'s':''}${orderList().length?' · '+orderList().length+' commande(s) encore ouverte(s)':''}</p></div>
  <div class="chips" style="gap:8px">${repPrinter()?`<button class="btn" data-a="xprint" ${open.length?'':'disabled'}>Imprimer le X</button>`:''}<button class="btn primary" data-a="zclose" ${open.length&&!orderList().length&&(!repPrinter()||S.xKey===xKeyOf(open))?'':'disabled'}>${S.arm==='z'?'Confirmer la clôture Z':'Clôturer la journée (Z)'}</button></div></div>
  ${orderList().length?`<div class="card" style="margin-top:12px;border-color:var(--red)"><b class="ko">Clôture Z impossible : ${orderList().length} table(s) ou ticket(s) encore ouvert(s).</b><p class="muted" style="margin:6px 0 0">Encaissez ou annulez : ${orderList().map(o=>esc(orderName(o))).join(', ')}.</p></div>`:''}
  ${open.length&&repPrinter()&&S.xKey!==xKeyOf(open)?`<p class="muted" style="margin:8px 0 0">Imprimez d'abord le rapport X pour vérifier la journée. La clôture Z sera ensuite possible.</p>`:''}
  ${reportHTML(r)}
  <div class="grid2" style="margin-top:16px"><div class="card"><h2>Caisse espèces</h2><div class="cash">
    <label for="fond">Fond de caisse à l'ouverture</label><input type="text" inputmode="decimal" id="fond" data-sess="fond" value="${e2(fond)}" style="width:120px;text-align:right">
    <span>Espèces encaissées (net du rendu)</span><b class="num">${eur(espNet)}</b>
    <span>Attendu dans le tiroir</span><b class="num">${eur(expected)}</b>
    <label for="counted">Espèces comptées</label><input type="text" inputmode="decimal" id="counted" data-sess="counted" value="${counted==null?'':e2(counted)}" placeholder="à compter" style="width:120px;text-align:right">
    ${ecart==null?'':`<span>Écart</span><span class="ecart num ${ecart===0?'ok':'ko'}">${ecart>0?'+':''}${eur(ecart)}</span>`}</div>
    <p class="muted" style="font-size:13px;margin-bottom:0">Le comptage et l'écart sont enregistrés dans la clôture Z.</p></div>
  <div class="card"><h2>Historique des clôtures</h2>${hist.length?`<div class="hours g">${hist.map(z=>`<div title="${esc(fmtD(z.date))}"><i style="height:${(z.report.ttc/hmax*85).toFixed(1)}%"></i>${esc(fmtDay(z.date))}</div>`).join('')}</div>`:'<p class="muted">Le CA de chaque clôture Z s\'affichera ici.</p>'}
  ${S.downloads&&S.closures.length?'<p style="margin-bottom:0"><button class="btn sm" data-a="csvz">Exporter les Z en CSV</button></p>':''}</div></div>
  <h2>Clôtures passées</h2><div class="list">${S.closures.map(z=>`<button class="row" data-a="zopen" data-id="${esc(z.id)}"><span class="num muted">Z ${z.no}</span><span><b>${esc(fmtD(z.date))}</b> <span class="muted" style="font-size:13px">${z.report.n} tickets · ${z.report.covers} couverts${z.ecart!=null?' · écart '+eur(z.ecart):''}</span></span><b class="num">${eur(z.report.ttc)}</b></button>${S.zOpen===z.id?`<div style="padding:0 16px 16px">${repPrinter()?`<p style="margin:0 0 12px"><button class="btn sm" data-a="zprint" data-id="${esc(z.id)}">Imprimer ce Z</button></p>`:''}${reportHTML(z.report)}</div>`:''}`).join('')||`<div class="empty">Aucune clôture pour l'instant.</div>`}</div></div>`;
}
function vStock(){
  const c=cat();const low=c.products.filter(p=>{const a=avail(p.id);return a!==Infinity&&a<=3});
  return `<div class="scroll"><div class="head"><div><h1>Stock</h1><p class="muted" style="margin:6px 0 0">Laissez vide pour ne pas suivre un produit. Le stock baisse à chaque vente et remonte en cas d'avoir.</p></div>
  <div class="kpis"><div class="kpi"><b class="num ${low.length?'ko':''}">${low.length}</b><span>en rupture ou stock bas</span></div></div></div>
  <div class="grid2" style="margin-top:20px;align-items:start">${c.categories.map(x=>`<div class="card"><h2>${esc(x.name)}</h2>${c.products.filter(p=>p.cat===x.id).map(p=>{const s=stockOf(p.id)||{};const a=avail(p.id);
    return `<div class="erow k ${a<=3?'low':''}"><b style="font-weight:600">${esc(p.name)}</b><input type="text" inputmode="numeric" id="st-${esc(p.id)}" data-stock="${esc(p.id)}" value="${s.qty==null?'':s.qty}" placeholder="non suivi" aria-label="Stock de ${esc(p.name)}" style="text-align:right"><button class="toggle ${s.out?'on':''}" data-a="out" data-p="${esc(p.id)}">${s.out?'En rupture':'Disponible'}</button></div>`}).join('')||'<p class="muted">Aucun produit.</p>'}</div>`).join('')}</div></div>`;
}
function vReglages(){
  const d=S.draft||(S.draft=JSON.parse(JSON.stringify(cat())));
  const catOpts=sel=>d.categories.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?'selected':''}>${esc(c.name)}</option>`).join('');
  return `<div class="scroll"><h1>Réglages</h1>
  <div class="grid2" style="margin-top:20px;align-items:start">
  <div class="card form"><h2 style="margin:0">Établissement</h2>
    <div class="field"><label for="s-name">Nom affiché sur les tickets</label><input type="text" id="s-name" data-f="shop.name" value="${esc(d.shop.name)}"></div>
    <div class="field"><label for="s-addr">Adresse</label><input type="text" id="s-addr" data-f="shop.address" value="${esc(d.shop.address)}"></div>
    <div class="field"><label for="s-siret">SIRET</label><input type="text" id="s-siret" data-f="shop.siret" value="${esc(d.shop.siret)}"></div>
    <div class="field"><label for="s-foot">Message en bas du ticket</label><input type="text" id="s-foot" data-f="shop.footer" value="${esc(d.shop.footer)}"></div>
    <div class="field"><label for="s-notes">Notes rapides de commande (séparées par des virgules)</label><input type="text" id="s-notes" data-f="notes" data-list="1" value="${esc(d.notes.join(', '))}"></div>
    ${pinMode()?`<h2 style="margin:8px 0 0">Utilisateurs et codes d'accès</h2><p class="muted" style="margin:0">Administrateur : tous les réglages, rapports et stock. Barman et serveur : salle, caisse, cuisine et tickets.</p>${d.staff.map((u,i)=>`<div class="erow s"><input type="text" id="st-${esc(u.id)}-nm" data-f="staff.${i}.name" value="${esc(u.name)}" aria-label="Prénom"><select id="st-${esc(u.id)}-r" data-f="staff.${i}.role" aria-label="Rôle">${Object.entries(ROLES).map(([k,v])=>`<option value="${k}" ${(u.role||'serveur')===k?'selected':''}>${v}</option>`).join('')}</select><input type="text" inputmode="numeric" id="st-${esc(u.id)}-p" data-f="staff.${i}.pin" value="${esc(u.pin||'')}" placeholder="Code" aria-label="Code d'accès" style="max-width:90px"><button class="del" data-a="del" data-k="staff" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')}
    ${d.staff.some(u=>u.role==='admin'&&u.pin)?'':`<p class="muted" style="margin:0">Tant qu'aucun administrateur n'a de code, le code administrateur est <b>10</b>.</p>`}
    <div><button class="btn" data-a="addstaff">+ Utilisateur</button></div>`:''}</div>
  <div class="card"><h2 style="margin:0 0 8px">Catégories</h2>${d.categories.map((c,i)=>`<div class="erow c"><input type="color" id="c-${esc(c.id)}-col" data-f="categories.${i}.color" value="${esc(c.color||'#888888')}" aria-label="Couleur"><input type="text" id="c-${esc(c.id)}-nm" data-f="categories.${i}.name" value="${esc(c.name)}" aria-label="Nom de la catégorie"><label class="chk"><input type="checkbox" id="c-${esc(c.id)}-k" data-f="categories.${i}.kitchen" data-bool="1" ${c.kitchen?'checked':''}>Cuisine</label><button class="del" data-a="del" data-k="categories" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')}
    <button class="btn" style="margin-top:12px" data-a="addcat">+ Catégorie</button>
    <h2>Tables</h2>${d.tables.map((t,i)=>`<div class="erow tb"><input type="text" id="t-${esc(t.id)}-nm" data-f="tables.${i}.name" value="${esc(t.name)}" aria-label="Nom de la table"><input type="text" id="t-${esc(t.id)}-z" data-f="tables.${i}.zone" value="${esc(t.zone)}" aria-label="Zone" placeholder="Zone (Salle, Terrasse…)"><button class="del" data-a="del" data-k="tables" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')}
    <button class="btn" style="margin-top:12px" data-a="addtable">+ Table</button></div></div>
  <div class="card" style="margin-top:16px"><h2 style="margin:0 0 8px">Produits (${d.products.length})</h2>
    <div class="erow p muted" style="font-size:13px;font-weight:600"><span>Nom</span><span class="pc">Catégorie</span><span>Prix TTC (€)</span><span class="pv">TVA</span><span></span></div>
    ${d.products.map((p,i)=>`<div class="erow p"><input type="text" id="p-${esc(p.id)}-nm" data-f="products.${i}.name" value="${esc(p.name)}" aria-label="Nom"><select class="pc" id="p-${esc(p.id)}-cat" data-f="products.${i}.cat" aria-label="Catégorie">${catOpts(p.cat)}</select><input type="text" inputmode="decimal" id="p-${esc(p.id)}-px" data-f="products.${i}.price" data-money="1" value="${e2(p.price)}" aria-label="Prix TTC"><select class="pv" id="p-${esc(p.id)}-vat" data-f="products.${i}.vat" data-num="1" aria-label="TVA">${VATS.map(v=>`<option value="${v}" ${v===p.vat?'selected':''}>${pct(v)}</option>`).join('')}</select><button class="del" data-a="del" data-k="products" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')}
    <button class="btn" style="margin-top:12px" data-a="addprod" ${d.categories.length?'':'disabled'}>+ Produit</button></div>
  ${vTeam()}${vPrinters()}<div class="card" style="margin-top:16px"><h2 style="margin:0 0 8px">Données</h2><div class="chips" style="margin-bottom:12px"><button class="btn" data-a="backup">Exporter une sauvegarde</button><label class="btn" for="importf" style="cursor:pointer">Importer une sauvegarde</label><input type="file" id="importf" accept=".json,application/json" hidden></div><p class="muted" style="margin-top:0">Les ventes, tickets et clôtures ne sont jamais effacés d'ici. Recharger la carte d'exemple remplace seulement la carte, les tables, l'équipe et les infos de l'établissement.</p><button class="btn warn" data-a="sample2">${S.arm==='sample'?'Confirmer le remplacement':'Recharger la carte d\'exemple'}</button></div>
  <div class="savebar" id="savebar" ${S.dirty?'':'hidden'}><span class="muted">Modifications non enregistrées</span><button class="btn" data-a="discard">Annuler</button><button class="btn primary" data-a="save">Enregistrer</button></div></div>`;
}
/* ---- modals ---- */
function vPay(){
  const p=S.pay,o=S.orders[p.id];if(!o){S.pay=null;return ''}
  const t=totals(o.lines,o.disc);const pays=o.payments||[];const paid=paidOf(o);const rest=t.ttc-paid;
  const rendu=Math.max(0,-rest);
  const items=[];o.lines.forEach(l=>{if(!l.free)for(let k=0;k<l.qty;k++)items.push(l)});
  const f=t.brut?t.ttc/t.brut:1;
  return `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="payt"><h2 id="payt">Encaisser · ${esc(orderName(o))}</h2><span class="muted">Total ${eur(t.ttc)} · ${o.lines.reduce((s,l)=>s+l.qty,0)} articles · les paiements partiels sont gardés si vous fermez</span>
  <div class="due"><span>${rest>0?'Reste à payer':'Réglé'}</span><b class="num">${eur(Math.max(0,rest))}</b></div>
  ${rest>0?`<div class="methods">${PAY.map(m=>`<button class="${p.m===m.k?'on':''}" data-a="pm" data-m="${m.k}">${m.l}</button>`).join('')}</div>
  <div class="payg"><div><div class="amtrow"><input type="text" inputmode="decimal" id="amt" value="${esc(p.amt)}" aria-label="Montant en euros"><button class="btn pay" data-a="addpay">Ajouter</button></div>
  <div class="quick"><button data-a="qa" data-v="${rest}">Exact</button>${[2,3,4].map(n=>`<button data-a="qa" data-v="${Math.ceil(rest/n)}">÷ ${n}</button>`).join('')}${p.m==='esp'?[500,1000,2000,5000].map(v=>`<button data-a="qa" data-v="${v}">${v/100} €</button>`).join(''):''}</div>
  ${items.length>1?`<p class="muted" style="font-size:13px;margin:10px 0 0">Payer par articles : touchez ce que la personne a pris</p><div class="items">${o.lines.filter(l=>!l.free).map(l=>`<button data-a="qitem" data-v="${Math.round(l.price*f)}"><span>${esc(l.name)}</span><b class="num">+ ${eur(Math.round(l.price*f))}</b></button>`).join('')}</div>`:''}</div>
  <div class="keypad">${['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(k=>`<button data-a="key" data-k="${k}">${k}</button>`).join('')}</div></div>`:''}
  <ul class="paid">${pays.map((x,i)=>`<li><span>${esc(payL(x.m))}${x.at?` <span class="muted" style="font-size:13px">${fmtH(x.at)}</span>`:''}</span><span><b class="num">${eur(x.a)}</b> <button class="del" style="height:32px;width:32px" data-a="rmpay" data-i="${i}" aria-label="Retirer">×</button></span></li>`).join('')}</ul>
  ${rendu?`<div class="change"><span>Rendu monnaie</span><span class="num">${eur(rendu)}</span></div>`:''}
  <div class="mfoot"><button class="btn" data-a="closepay">Fermer</button><button class="btn pay" data-a="validate" ${rest<=0&&!p.busy?'':'disabled'}>Valider la vente</button></div></div></div>`;
}
function vLine(){
  const o=S.orders[S.cur];const l=o&&o.lines[S.lineEdit];if(!l){S.lineEdit=null;return ''}
  return `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="lt"><h2 id="lt">${esc(l.name)}</h2><span class="muted">${eur(l.price)} · TVA ${pct(l.vat)}${l.sent?' · '+l.sent+' déjà envoyé(s) en cuisine':''}</span>
  <div class="form" style="margin-top:16px"><div class="field"><label>Quantité</label><div class="stepper" style="width:max-content"><button data-a="lq" data-d="-1" aria-label="Moins">−</button><span>${l.qty}</span><button data-a="lq" data-d="1" aria-label="Plus">+</button></div></div>
  ${isSendable(l.pid)?`<div class="field"><label>Suite</label><div class="chips">${COURSES.map((c,n)=>`<button class="${lineCourse(l)===n?'on':''}" data-a="lcourse" data-c="${n}">${c}</button>`).join('')}</div></div>`:''}
  <div class="field"><label for="lnote">Note pour la cuisine</label><input type="text" id="lnote" value="${esc(l.note)}" placeholder="Ex. sans sel, allergie…"></div>
  <div class="chips">${cat().notes.map(n=>`<button class="${(l.note||'').includes(n)?'on':''}" data-a="lnq" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
  <div class="field"><label for="lprice">Prix unitaire TTC (€)</label><input type="text" inputmode="decimal" id="lprice" value="${e2(l.price)}" style="max-width:160px"></div>
  <div class="chips"><button class="toggle ${l.free?'on':''}" data-a="lfree">${l.free?'Offert (retirer)':'Offrir cet article'}</button></div></div>
  <div class="mfoot"><button class="btn warn" data-a="ldel">Supprimer la ligne</button><button class="btn primary" data-a="lclose">Terminé</button></div></div></div>`;
}
function vMove(){
  const o=S.orders[S.cur];if(!o){S.move=null;return ''}
  return `<div class="modal-bg"><div class="modal"><h2>Changer de table</h2><span class="muted">${esc(orderName(o))} vers une table libre, ou vers une table occupée pour fusionner les deux additions.</span>
  <div class="pickgrid">${cat().tables.map(t=>{const x=orderFor(t.name);return `<button class="${x?'busy':''} ${o.table===t.name?'on':''}" data-a="moveto" data-t="${esc(t.name)}" ${o.table===t.name?'disabled':''}>${esc(t.name)}</button>`}).join('')}<button data-a="moveto" data-t="" ${o.table?'':'disabled'}>Comptoir</button></div>
  <div class="mfoot"><button class="btn" data-a="moveclose">Fermer</button></div></div></div>`;
}
function vStaff(){
  if(pinMode()&&S.user)return `<div class="modal-bg"><div class="modal"><h2>${esc(S.me)}</h2><span class="muted">${esc(ROLES[S.role]||'')} · ${MODE==='mobile'?'télécommande':'caisse'}</span><div class="mfoot"><button class="btn warn" data-a="lock">Changer d'utilisateur</button><button class="btn" data-a="staffclose">Fermer</button></div></div></div>`;
  if(S.sb&&!S.open)return `<div class="modal-bg"><div class="modal"><h2>${esc(S.me)}</h2><span class="muted">${S.isAdmin?'Administrateur':'Serveur'} · ${MODE==='mobile'?'télécommande':'caisse'}</span><div class="mfoot"><button class="btn warn" data-a="logout">Se déconnecter</button><button class="btn" data-a="staffclose">Fermer</button></div></div></div>`;
  const c=cat();
  return `<div class="modal-bg"><div class="modal"><h2>Qui est en caisse ?</h2><span class="muted">Ce choix reste sur cet appareil. Les commandes et ventes portent le prénom.</span>
  <div class="pickgrid">${c.staff.map(s=>`<button class="${S.me===s.name?'on':''}" data-a="staffset" data-n="${esc(s.name)}">${esc(s.name)}</button>`).join('')}</div>
  <div class="mfoot"><button class="btn" data-a="staffset" data-n="">Personne</button><button class="btn" data-a="staffclose">Fermer</button></div></div></div>`;
}
function vLock(){
  const n=(S.pin||'').length;
  return `<div class="scroll"><div class="lock card"><h1>${esc(cat().shop.name||'Comptoir')}</h1><p class="muted">Entrez votre code d'accès</p>
  <div class="pindots">${n?'●'.repeat(n):'<span class="muted">—</span>'}</div>${S.pinErr?`<p class="ko" style="margin:0">Code inconnu</p>`:''}
  <div class="pinpad">${[1,2,3,4,5,6,7,8,9].map(d=>`<button data-a="pin" data-d="${d}">${d}</button>`).join('')}<button data-a="pinclr" aria-label="Effacer">C</button><button data-a="pin" data-d="0">0</button><button class="ok" data-a="pinok">OK</button></div></div></div>`;
}
function login(u){S.user=u.id;S.me=u.name;S.role=u.role||'serveur';S.isAdmin=S.role==='admin';S.pin='';S.pinErr=false;
  try{localStorage.setItem('comptoir-user',u.id)}catch(e){}if(!canView(S.view))S.view='salle';render()}
function lock(){S.user=null;S.me='';S.isAdmin=false;S.role=null;S.pin='';S.staffPick=false;try{localStorage.removeItem('comptoir-user')}catch(e){}render()}
function vDone(t){
  return `<div class="modal-bg"><div class="modal"><h2>Vente enregistrée</h2><p class="muted" style="margin-top:0">${t.rendu?'Rendez '+eur(t.rendu)+' au client.':'Ticket n° '+t.no+'.'}</p>${receipt(t)}<div class="mfoot" style="margin-top:26px"><button class="btn" data-a="closedone" data-v="salle">Retour à la salle</button>${S.printers&&S.printers.receipt?`<button class="btn" data-a="ptk" data-id="${esc(t.id)}">Imprimer le ticket</button>`:''}<button class="btn primary" data-a="closedone" data-v="caisse">Nouvelle vente</button></div></div></div>`;
}

/* ---- render (batched once per frame) ---- */
let rq=0,lastView=null;
function render(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;draw()})}
function draw(){
  const nOrders=orderList().length,nBons=openBons().length;
  document.querySelectorAll('#nav button').forEach(b=>{const v=b.dataset.v;b.classList.toggle('on',v===S.view);
    const n=v==='salle'?nOrders:v==='cuisine'?nBons:0;const lab={salle:'Salle',cuisine:'Cuisine'}[v];
    if(lab){const h=lab+(n?`<span class="badge ${v==='cuisine'?'a':''}">${n}</span>`:'');if(b.innerHTML!==h)b.innerHTML=h}});
  $('#shopName').textContent=cat().shop.name||'Comptoir';
  const sb=$('#staffBtn');sb.hidden=pinMode()?!S.user:!(S.sb&&!S.open);sb.textContent=S.user?S.me+(S.me!==ROLES[S.role]?' · '+ROLES[S.role]:''):(S.me||'Serveur ?');
  $('#sync').className='sync'+(S.online?'':' off');$('#sync').title=S.online?'Données enregistrées en ligne':'Données enregistrées dans ce navigateur seulement';
  const m=$('#main');
  if(S.catLoaded&&pinMode()&&!S.user){document.querySelector('nav').hidden=true;sb.hidden=true;$('#modal').hidden=true;m.innerHTML=vLock();lastView='lock';return}
  if(S.user){document.querySelector('nav').hidden=false;document.querySelectorAll('#nav button').forEach(b=>{b.hidden=!canView(b.dataset.v)})}
  if(!S.catLoaded){m.innerHTML=`<div class="scroll"><p class="muted">${S.slow?'Les données ne sont pas encore joignables. La page réessaie toute seule.':'Chargement de la caisse…'}</p></div>`;return}
  const editing=document.activeElement&&m.contains(document.activeElement)&&document.activeElement.matches('input[data-f],input[data-stock],input[data-sess],input[data-pf]');
  if(!(S.view==='reglages'&&S.dirty&&$('#savebar'))&&!editing){
    const same=lastView===S.view;const sc=m.querySelector('.scroll,#prods');const top=sc?sc.scrollTop:0;
    const qFocus=document.activeElement&&document.activeElement.id==='q';
    m.innerHTML=!S.catalog&&S.view!=='reglages'?vWelcome():({salle:vSalle,caisse:vCaisse,cuisine:vCuisine,tickets:vTickets,rapports:vRapports,stock:vStock,reglages:vReglages}[S.view])();
    const sc2=m.querySelector('.scroll,#prods');if(sc2&&same)sc2.scrollTop=top;
    if(qFocus){const q=$('#q');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}
    lastView=S.view;
  }
  drawModal();
}
function drawModal(){
  const md=$('#modal');const h=S.done?vDone(S.done):S.pay?vPay():S.lineEdit!=null?vLine():S.move?vMove():S.staffPick?vStaff():'';
  if(!h){if(!md.hidden){md.hidden=true;md.innerHTML=''}return}
  const ae=document.activeElement;const fid=ae&&md.contains(ae)&&ae.id;
  if(fid==='lnote'||fid==='lprice')return;
  md.innerHTML=h;md.hidden=false;
  if(fid){const a=document.getElementById(fid);if(a&&a.setSelectionRange){a.focus();try{a.setSelectionRange(a.value.length,a.value.length)}catch(e){}}}
}
function go(v){if(MODE==='mobile'&&!['salle','caisse'].includes(v))v='salle';if(!canView(v))v='salle';S.view=v;S.arm=null;if(v!=='reglages'){S.draft=null;S.dirty=false}render()}

/* ---- business actions ---- */
const parseEur=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isFinite(n)?Math.round(n*100):NaN};
function addLine(o,p){
  if(avail(p.id)<=0){toast(p.name+' est en rupture');return false}
  const c=isDrink(p.id)?0:(o.cur||0);
  const l=o.lines.find(x=>x.pid===p.id&&x.price===p.price&&!x.note&&!x.free&&lineCourse(x)===c);
  if(l)l.qty++;else o.lines.push({k:rid(),pid:p.id,name:p.name,price:p.price,vat:p.vat,qty:1,sent:0,course:c});
  return true;
}
function jobStatus(bonId){
  return Object.values(S.jobs).filter(j=>j.bonId===bonId).map(j=>{const c=j.status==='done'?'':j.status==='error'?'e':'w';
    const t=j.status==='done'?'Imprimé sur '+j.printerName:j.status==='error'?'Erreur '+j.printerName+' : '+(j.err||''):(j.status==='printing'?'Impression en cours (':'Impression en attente (')+j.printerName+')';
    return '<div class="pst '+c+'">'+esc(t)+'</div>'}).join('');
}
function queueJob(j){S.jobs[j.id]=j;store.doc('printq/'+j.id).set(j).catch(e=>toast('Bon non transmis à l\'imprimante ('+(e&&e.code||'erreur')+')'))}
// Fiche repas (addition provisoire) pour une table pas encore encaissée.
function printNote(o){const pr=printerList().find(p=>p.id===(S.printers&&S.printers.receipt));if(!pr){toast('Choisissez une imprimante des tickets clients dans Réglages > Imprimantes réseau');return}
  if(!o.lines.length){toast('La commande est vide');return}
  const t=totals(o.lines,o.disc);const paid=paidOf(o);
  queueJob({id:rid(),kind:'note',printer:pr.id,printerName:pr.name,at:new Date().toISOString(),where:orderName(o),staff:S.me||null,
    note:{where:orderName(o),covers:o.covers||1,staff:o.staff||S.me||null,openedAt:o.openedAt,lines:o.lines.map(l=>({name:l.name,qty:l.qty,price:l.price,free:!!l.free,note:l.note||''})),disc:o.disc||0,brut:t.brut,remise:t.remise,ttc:t.ttc,vat:t.vat,paid},status:'pending'});
  toast('Fiche repas envoyée à '+pr.name);render()}
function printTicket(t){const pr=printerList().find(p=>p.id===(S.printers&&S.printers.receipt));if(!pr){toast('Aucune imprimante de tickets dans Réglages');return}
  queueJob({id:rid(),kind:'ticket',printer:pr.id,printerName:pr.name,at:new Date().toISOString(),where:tName(t),ticket:t,status:'pending'});toast('Ticket envoyé à '+pr.name);render()}
async function sendKitchen(o){
  const at=new Date().toISOString();const all=unsent(o).map(l=>({name:l.name,qty:l.qty-(l.sent||0),note:l.note||'',cat:(pIdx[l.pid]||{}).cat||'',screen:isKitchen(l.pid),course:lineCourse(l)}));
  if(!all.length)return;
  if(o.called==null){const cs=all.map(i=>i.course).filter(c=>c>0);if(cs.length)o.called=Math.min(...cs)}
  const called=o.called;
  const scr=all.filter(i=>i.screen);let bonId=null;
  if(scr.length){const b={id:rid(),orderId:o.id,where:orderName(o),at,items:scr.map(({name,qty,note,cat,course})=>({name,qty,note,cat,course})),staff:S.me||null,done:false};S.bons[b.id]=b;bonId=b.id;queueWrite('bons/'+b.id,()=>S.bons[b.id]||null)}
  let np=0;printerList().forEach(pr=>{const its=all.filter(i=>(pr.cats||[]).includes(i.cat));if(its.length){np++;queueJob({id:rid(),kind:'bon',printer:pr.id,printerName:pr.name,bonId,orderId:o.id,where:orderName(o),at,staff:S.me||null,called,items:its.map(({name,qty,note,course})=>({name,qty,note,course})),status:'pending'})}});
  unsent(o).forEach(l=>{l.sent=l.qty;if(l.course==null)l.course=lineCourse(l)});saveOrder(o.id);
  toast(all.reduce((s,i)=>s+i.qty,0)+' article(s) envoyé(s)'+(np?' · '+np+' bon(s) à imprimer':''));render();
}
// Annulation d'articles déjà envoyés : bon « ANNULATION » regroupé après 3 s sans autre retrait.
const cxBuf={};
function cancelSent(o,l,n){
  if(!(n>0)||!isSendable(l.pid))return;
  const b=cxBuf[o.id]||(cxBuf[o.id]={orderId:o.id,where:orderName(o),items:{}});b.where=orderName(o);
  const k=l.pid+'|'+(l.note||'')+'|'+lineCourse(l);const it=b.items[k]||(b.items[k]={name:l.name,qty:0,note:l.note||'',cat:(pIdx[l.pid]||{}).cat||'',course:lineCourse(l),screen:isKitchen(l.pid)});it.qty+=n;
  clearTimeout(b.t);b.t=setTimeout(()=>flushCancel(o.id),3000);
}
function flushCancel(id){
  const b=cxBuf[id];if(!b)return;delete cxBuf[id];clearTimeout(b.t);
  const all=Object.values(b.items).filter(i=>i.qty>0);if(!all.length)return;
  const at=new Date().toISOString();const scr=all.filter(i=>i.screen);let bonId=null;
  if(scr.length){const x={id:rid(),orderId:id,where:b.where,at,cancel:true,items:scr.map(({name,qty,note,cat,course})=>({name,qty,note,cat,course})),staff:S.me||null,done:false};S.bons[x.id]=x;bonId=x.id;queueWrite('bons/'+x.id,()=>S.bons[x.id]||null)}
  let np=0;printerList().forEach(pr=>{const its=all.filter(i=>(pr.cats||[]).includes(i.cat));if(its.length){np++;queueJob({id:rid(),kind:'annul',printer:pr.id,printerName:pr.name,bonId,orderId:id,where:b.where,at,staff:S.me||null,items:its.map(({name,qty,note})=>({name,qty,note})),status:'pending'})}});
  toast('Annulation envoyée en cuisine'+(np?' · '+np+' bon(s) à imprimer':''));render();
}
// Réimprime tout ce qui a déjà été envoyé pour cette commande (duplicata).
function reprintOrder(o){
  const at=new Date().toISOString();const sent=o.lines.filter(l=>isSendable(l.pid)&&(l.sent||0)>0).map(l=>({name:l.name,qty:l.sent,note:l.note||'',cat:(pIdx[l.pid]||{}).cat||'',course:lineCourse(l)}));
  if(!sent.length){toast('Rien n\'a encore été envoyé pour cette commande');return}
  if(!printerList().length){toast('Aucune imprimante dans Réglages > Imprimantes réseau');return}
  let np=0;printerList().forEach(pr=>{const its=sent.filter(i=>(pr.cats||[]).includes(i.cat));if(its.length){np++;queueJob({id:rid(),kind:'bon',dup:true,printer:pr.id,printerName:pr.name,orderId:o.id,where:orderName(o),at,staff:S.me||null,called:o.called,items:its.map(({name,qty,note,course})=>({name,qty,note,course})),status:'pending'})}});
  toast(np?np+' bon(s) renvoyé(s) à l\'impression':'Aucune imprimante ne reçoit ces catégories');render();
}
// Réclame la suite suivante : la cuisine peut lancer les plats (ou les desserts).
function claimCourse(o){
  const n=nextCourse(o);if(n==null)return;
  const at=new Date().toISOString();o.called=n;saveOrder(o.id);
  const its=o.lines.filter(l=>(l.sent||0)>0&&isSendable(l.pid)&&lineCourse(l)===n).map(l=>({name:l.name,qty:l.sent,note:l.note||'',cat:(pIdx[l.pid]||{}).cat||'',course:n}));
  let np=0;printerList().forEach(pr=>{const x=its.filter(i=>(pr.cats||[]).includes(i.cat));if(x.length){np++;queueJob({id:rid(),kind:'reclame',course:n,printer:pr.id,printerName:pr.name,orderId:o.id,where:orderName(o),at,staff:S.me||null,items:x.map(({name,qty,note})=>({name,qty,note})),status:'pending'})}});
  toast(COURSES[n]+' réclamé(e)s'+(np?' · '+np+' bon(s) à imprimer':''));render();
}
function moveStock(lines,sign){lines.forEach(l=>{const s=S.stock[l.pid];if(s&&s.qty!=null){s.qty=s.qty+sign*l.qty;saveStock(l.pid)}})}
function csv(rows){return '﻿'+rows.map(r=>r.map(v=>{const s=String(v??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(';')).join('\r\n')}
async function download(name,data){try{await S.downloads.save({filename:name,data})}catch(e){if(e&&e.code!=='declined')toast('Export impossible ('+(e.code||'erreur')+')')}}

const A={
  nav:e=>{if(S.view==='reglages'&&S.dirty&&e.dataset.v!=='reglages'&&!arm('leave')){toast('Modifications non enregistrées : touchez à nouveau pour quitter');return}go(e.dataset.v)},
  sample:async()=>{await store.doc('config/catalog').set(SAMPLE);toast('Carte d\'exemple chargée')},
  blank:async()=>{await store.doc('config/catalog').set({shop:{name:'Mon commerce',address:'',siret:'',footer:'Merci de votre visite'},categories:[],products:[],tables:[],staff:[],notes:NOTES});go('reglages')},
  sample2:async()=>{if(!arm('sample'))return;S.draft=null;S.dirty=false;await store.doc('config/catalog').set(SAMPLE);toast('Carte d\'exemple rechargée');render()},
  staffpick:()=>{S.staffPick=true;drawModal()},
  pin:e=>{if((S.pin||'').length>=6)return;S.pin=(S.pin||'')+e.dataset.d;S.pinErr=false;const u=users().find(x=>String(x.pin||'')===S.pin);if(u&&!users().some(x=>x!==u&&String(x.pin||'').startsWith(S.pin)))return login(u);render()},
  pinclr:()=>{S.pin='';S.pinErr=false;render()},
  pinok:()=>{const u=users().find(x=>String(x.pin||'')===S.pin);if(u)login(u);else{S.pin='';S.pinErr=true;render()}},
  lock:()=>lock(),
  staffset:e=>{S.me=e.dataset.n;try{localStorage.setItem('comptoir-staff',S.me)}catch(x){}S.staffPick=false;render()},
  staffclose:()=>{S.staffPick=false;drawModal()},
  table:e=>{const t=e.dataset.t;const o=orderFor(t)||newOrder(t);S.cur=o.id;S.sheet=false;go('caisse')},
  open:e=>{S.cur=e.dataset.id;S.sheet=false;go('caisse')},
  direct:()=>{S.cur=newOrder(null).id;S.sheet=false;go('caisse')},
  cat:e=>{S.cat=e.dataset.c;render()},
  clearq:()=>{S.q='';render()},
  add:e=>{const p=pIdx[e.dataset.p];if(!p)return;
    let o=S.cur&&S.orders[S.cur];if(!o){o=newOrder(null);S.cur=o.id}
    if(addLine(o,p)){saveOrder(o.id);render()}},
  qty:e=>{const o=S.orders[S.cur];const i=+e.dataset.i;const l=o.lines[i];if(!l)return;
    if(+e.dataset.d>0&&avail(l.pid)<=l.qty&&avail(l.pid)!==Infinity){toast('Stock insuffisant');return}
    l.qty+=+e.dataset.d;const nq=Math.max(0,l.qty);if((l.sent||0)>nq){cancelSent(o,l,l.sent-nq);l.sent=nq}if(l.qty<=0)o.lines.splice(i,1);saveOrder(o.id);render()},
  cov:e=>{const o=S.orders[S.cur];o.covers=Math.max(1,(o.covers||1)+ +e.dataset.d);saveOrder(o.id);render()},
  disc:e=>{const o=S.orders[S.cur];o.disc=+e.dataset.p;saveOrder(o.id);render()},
  send:()=>{const o=S.orders[S.cur];if(o)sendKitchen(o)},
  note:()=>{const o=S.orders[S.cur];if(o)printNote(o)},
  reprint:()=>{const o=S.orders[S.cur];if(o)reprintOrder(o)},
  claim:()=>{const o=S.orders[S.cur];if(o)claimCourse(o)},
  course:e=>{const o=S.orders[S.cur];if(!o)return;o.cur=+e.dataset.c;saveOrder(o.id);render()},
  nextcourse:()=>{const o=S.orders[S.cur];if(!o)return;o.cur=Math.min(3,(o.cur||0)+1);saveOrder(o.id);toast('Les prochains produits iront en '+COURSES[o.cur].toLowerCase()+' (sauf boissons)');render()},
  lcourse:e=>{const o=S.orders[S.cur];const l=o&&o.lines[S.lineEdit];if(!l)return;l.course=+e.dataset.c;saveOrder(o.id);render()},
  bonreprint:e=>{const b=S.bons[e.dataset.id];if(!b)return;const o=S.orders[b.orderId];
    if(!printerList().length){toast('Aucune imprimante dans Réglages > Imprimantes réseau');return}
    let np=0;printerList().forEach(pr=>{const its=b.items.filter(i=>(pr.cats||[]).includes(i.cat));if(its.length){np++;queueJob({id:rid(),kind:'bon',dup:true,printer:pr.id,printerName:pr.name,bonId:b.id,orderId:b.orderId,where:b.where,at:new Date().toISOString(),staff:S.me||null,called:o?o.called:null,items:its.map(({name,qty,note,course})=>({name,qty,note,course})),status:'pending'})}});
    toast(np?'Bon renvoyé à l\'impression':'Aucune imprimante ne reçoit ces catégories');render()},
  hold:()=>{const o=S.orders[S.cur];if(o&&!o.lines.length&&!paidOf(o)){delete S.orders[o.id];saveOrder(o.id)}else if(o&&unsent(o).length)toast('Pensez à envoyer en cuisine');S.cur=null;go('salle')},
  cancel:()=>{if(!arm('cancel'))return;const id=S.cur;const co=S.orders[id];if(co){co.lines.forEach(l=>cancelSent(co,l,l.sent||0));flushCancel(id)}delete S.orders[id];saveOrder(id);S.cur=null;toast('Commande annulée');go('salle')},
  sheet:()=>{S.sheet=!S.sheet;render()},
  ledit:e=>{S.lineEdit=+e.dataset.i;drawModal()},
  lq:e=>{const o=S.orders[S.cur];const l=o.lines[S.lineEdit];l.qty=Math.max(1,l.qty+ +e.dataset.d);if((l.sent||0)>l.qty){cancelSent(o,l,l.sent-l.qty);l.sent=l.qty}saveOrder(o.id);render()},
  lnq:e=>{const o=S.orders[S.cur];const l=o.lines[S.lineEdit];const n=e.dataset.n;const parts=(l.note||'').split(',').map(s=>s.trim()).filter(Boolean);
    const i=parts.indexOf(n);if(i>=0)parts.splice(i,1);else parts.push(n);l.note=parts.join(', ');saveOrder(o.id);render()},
  lfree:()=>{const o=S.orders[S.cur];const l=o.lines[S.lineEdit];l.free=!l.free;saveOrder(o.id);render()},
  ldel:()=>{const o=S.orders[S.cur];const dl=o.lines[S.lineEdit];if(dl)cancelSent(o,dl,dl.sent||0);o.lines.splice(S.lineEdit,1);S.lineEdit=null;saveOrder(o.id);render()},
  lclose:()=>{S.lineEdit=null;document.activeElement&&document.activeElement.blur();render()},
  move:()=>{S.move=true;drawModal()},
  moveclose:()=>{S.move=null;drawModal()},
  moveto:e=>{const o=S.orders[S.cur];const t=e.dataset.t||null;const tgt=t&&orderFor(t);
    if(tgt&&tgt.id!==o.id){tgt.lines.push(...o.lines);tgt.covers=(tgt.covers||0)+(o.covers||0);tgt.payments=[...(tgt.payments||[]),...(o.payments||[])];
      Object.values(S.bons).forEach(b=>{if(b.orderId===o.id){b.orderId=tgt.id;b.where=orderName(tgt);queueWrite('bons/'+b.id,()=>S.bons[b.id]||null)}});
      delete S.orders[o.id];saveOrder(o.id);saveOrder(tgt.id);S.cur=tgt.id;toast('Additions fusionnées sur la table '+t)}
    else{o.table=t;if(!t)o.label=o.label||'Comptoir';saveOrder(o.id);toast(t?'Commande déplacée sur la table '+t:'Commande passée au comptoir')}
    S.move=null;render()},
  pay:()=>{const o=S.orders[S.cur];if(!o)return;if(unsent(o).length)toast('Des plats ne sont pas encore envoyés en cuisine');
    S.pay={id:o.id,m:'cb',amt:e2(totals(o.lines,o.disc).ttc-paidOf(o))};drawModal()},
  pm:e=>{S.pay.m=e.dataset.m;drawModal()},
  qa:e=>{S.pay.amt=e2(+e.dataset.v);S.pay.fresh=true;drawModal()},
  qitem:e=>{const cur=S.pay.fresh?0:(parseEur(S.pay.amt)||0);S.pay.amt=e2((S.pay.itemMode?cur:0)+ +e.dataset.v);S.pay.itemMode=true;S.pay.fresh=false;drawModal()},
  key:e=>{const k=e.dataset.k;let v=S.pay.fresh||S.pay.itemMode?'':S.pay.amt;S.pay.fresh=false;S.pay.itemMode=false;
    if(k==='⌫')v=v.slice(0,-1);else if(k===','){if(!v.includes(','))v=(v||'0')+','}else{if(/,\d\d$/.test(v))return;v=(v==='0'?'':v)+k}
    S.pay.amt=v;drawModal()},
  addpay:()=>{const p=S.pay,o=S.orders[p.id];const t=totals(o.lines,o.disc);const rest=t.ttc-paidOf(o);
    let a=parseEur($('#amt')?$('#amt').value:p.amt);if(!(a>0)){toast('Montant invalide');return}
    if(p.m!=='esp'&&a>rest){a=rest;toast('Montant ramené au reste dû (seules les espèces donnent du rendu)')}
    o.payments=[...(o.payments||[]),{m:p.m,a,at:new Date().toISOString(),staff:S.me||null}];saveOrder(o.id);
    const r2=rest-a;p.amt=r2>0?e2(r2):'';p.fresh=true;p.itemMode=false;render()},
  rmpay:e=>{const o=S.orders[S.pay.id];o.payments.splice(+e.dataset.i,1);saveOrder(o.id);render()},
  closepay:()=>{S.pay=null;render()},
  validate:async()=>{const p=S.pay;if(p.busy)return;const o=S.orders[p.id];const t=totals(o.lines,o.disc);const paid=paidOf(o);if(paid<t.ttc)return;
    p.busy=true;drawModal();
    const no=Math.max(0,...S.tickets.map(x=>x.no||0))+1;
    const tk={id:rid(),no,date:new Date().toISOString(),table:o.table,label:o.label,covers:o.covers,staff:o.staff||S.me||null,
      lines:o.lines.map(l=>({pid:l.pid,name:l.name,price:l.price,vat:l.vat,qty:l.qty,note:l.note||'',free:!!l.free})),
      disc:o.disc||0,brut:t.brut,remise:t.remise,offert:t.offert,ttc:t.ttc,ht:t.ht,tva:t.tva,vat:t.vat,payments:o.payments.map(x=>({m:x.m,a:x.a})),rendu:paid-t.ttc,z:null};
    try{await store.collection('tickets').doc(tk.id).set(tk)}catch(err){p.busy=false;toast('Vente non enregistrée ('+(err&&err.code||'erreur')+'). Réessayez.');drawModal();return}
    moveStock(tk.lines,-1);
    delete S.orders[o.id];saveOrder(o.id);S.cur=null;S.pay=null;S.sheet=false;S.done=tk;if(S.printers&&S.printers.autoReceipt&&S.printers.receipt)printTicket(tk);render()},
  ptk:e=>{const t=S.tickets.find(x=>x.id===e.dataset.id)||(S.done&&S.done.id===e.dataset.id?S.done:null);if(t)printTicket(t)},
  closedone:e=>{S.done=null;S.ticketSel=null;go(e.dataset.v)},
  bondone:e=>{const b=S.bons[e.dataset.id];if(!b)return;b.done=true;b.doneAt=new Date().toISOString();queueWrite('bons/'+b.id,()=>S.bons[b.id]||null);render()},
  bonundo:e=>{const b=S.bons[e.dataset.id];if(!b)return;b.done=false;b.doneAt=null;queueWrite('bons/'+b.id,()=>S.bons[b.id]||null);render()},
  tf:e=>{S.tfilter=e.dataset.f;S.tshow=60;render()},
  tmore:()=>{S.tshow+=60;render()},
  tk:e=>{S.ticketSel=e.dataset.id;S.arm=null;render()},
  refund:async e=>{if(!arm('refund'))return;const t=S.tickets.find(x=>x.id===e.dataset.id);if(!t||t.refunded)return;
    const no=Math.max(0,...S.tickets.map(x=>x.no||0))+1;const neg=v=>-(v||0);
    const av={id:rid(),no,date:new Date().toISOString(),table:t.table,label:t.label,covers:0,staff:S.me||t.staff||null,refundOf:t.no,
      lines:t.lines.map(l=>({...l,qty:-l.qty})),disc:t.disc,brut:neg(t.brut),remise:neg(t.remise),offert:neg(t.offert),ttc:neg(t.ttc),ht:neg(t.ht),tva:neg(t.tva),
      vat:(t.vat||[]).map(v=>({rate:v.rate,ht:neg(v.ht),tva:neg(v.tva),ttc:neg(v.ttc)})),payments:Object.entries(netPay(t)).filter(([,v])=>v).map(([m,a])=>({m,a:-a})),rendu:0,z:null};
    try{await store.collection('tickets').doc(av.id).set(av);await store.doc('tickets/'+t.id).update({refunded:no});
      moveStock(t.lines,1);S.ticketSel=av.id;toast('Avoir n° '+no+' créé : rendez '+eur(t.ttc))}catch(err){toast('Avoir impossible ('+(err&&err.code||'erreur')+')')}
    render()},
  csvt:()=>{const list=S.tickets.filter(t=>S.tfilter==='all'||!t.z);
    const rows=[['N°','Date','Table','Serveur','Couverts','Total TTC','HT','TVA','Remise','Paiements','Avoir de','Z']].concat(list.map(t=>[t.no,fmtD(t.date),tName(t),t.staff||'',t.covers||0,e2(t.ttc),e2(t.ht),e2(t.tva),e2(t.remise),(t.payments||[]).map(p=>payL(p.m)+' '+e2(p.a)).join(' + '),t.refundOf||'',t.z||'']));
    download('tickets-'+new Date().toISOString().slice(0,10)+'.csv',csv(rows))},
  csvz:()=>{const rows=[['Z','Date','Tickets','Couverts','CA TTC','CA HT','TVA','CB','Espèces','Titre-resto','Chèque','Fond','Compté','Écart']].concat(S.closures.map(z=>{const r=z.report;return[z.no,fmtD(z.date),r.n,r.covers,e2(r.ttc),e2(r.ht),e2(r.tva),e2(r.pay.cb),e2(r.pay.esp),e2(r.pay.tr),e2(r.pay.chq),e2(z.fond),z.counted==null?'':e2(z.counted),z.ecart==null?'':e2(z.ecart)]}));
    download('clotures-z.csv',csv(rows))},
  xprint:()=>{const open=S.tickets.filter(t=>!t.z);if(!open.length)return;const r=report(open);const fond=S.session.fond||0;const expected=fond+(r.pay.esp||0);const counted=S.session.counted;
    if(printReport('X',{date:new Date().toISOString(),from:open[open.length-1].date,report:r,fond,expected,counted:counted==null?null:counted,ecart:counted==null?null:counted-expected,staff:S.me||null})){S.xKey=xKeyOf(open);toast('Rapport X envoyé à l\'impression');render()}},
  zprint:e=>{const z=S.closures.find(x=>x.id===e.dataset.id);if(z&&printReport('Z',{...z,from:z.from}))toast('Clôture Z envoyée à l\'impression')},
  zopen:e=>{S.zOpen=S.zOpen===e.dataset.id?null:e.dataset.id;render()},
  zclose:async()=>{const open=S.tickets.filter(t=>!t.z);if(!open.length)return;if(orderList().length){toast('Clôture impossible : il reste '+orderList().length+' table(s) ou ticket(s) ouvert(s)');return}if(repPrinter()&&S.xKey!==xKeyOf(open)){toast('Imprimez d\'abord le rapport X');return}if(!arm('z'))return;
    const no=Math.max(0,...S.closures.map(z=>z.no||0))+1;const r=report(open);const id='Z'+String(no).padStart(5,'0');
    const fond=S.session.fond||0;const expected=fond+(r.pay.esp||0);const counted=S.session.counted;
    try{await store.collection('closures').doc(id).set({no,date:new Date().toISOString(),from:open[open.length-1].date,to:open[0].date,report:r,fond,expected,counted:counted==null?null:counted,ecart:counted==null?null:counted-expected,staff:S.me||null});
      for(const t of open)await store.doc('tickets/'+t.id).update({z:no});
      for(const b of Object.values(S.bons))if(b.done)await store.doc('bons/'+b.id).delete();
      for(const j of Object.values(S.jobs))if(j.status==='done')await store.doc('printq/'+j.id).delete();
      await store.doc('session/current').set({fond:counted==null?fond:counted,counted:null});
      toast('Clôture Z n° '+no+' enregistrée');S.zOpen=id;S.xKey=null;
      if(repPrinter())printReport('Z',{no,date:new Date().toISOString(),from:open[open.length-1].date,report:r,fond,expected,counted:counted==null?null:counted,ecart:counted==null?null:counted-expected,staff:S.me||null})}catch(err){toast('Clôture interrompue ('+(err&&err.code||'erreur')+'). Relancez-la.')}
    render()},
  out:e=>{const pid=e.dataset.p;const s=S.stock[pid]||(S.stock[pid]={qty:null,out:false});s.out=!s.out;saveStock(pid);render()},
  addcat:()=>{S.draft.categories.push({id:'c'+rid(),name:'Nouvelle catégorie',color:'#3a7bd5',kitchen:false});dirty(true);rerenderSettings()},
  addprod:()=>{S.draft.products.push({id:'p'+rid(),name:'Nouveau produit',cat:S.draft.categories[0].id,price:0,vat:10});dirty(true);rerenderSettings()},
  addtable:()=>{S.draft.tables.push({id:'t'+rid(),name:String(S.draft.tables.length+1),zone:'Salle'});dirty(true);rerenderSettings()},
  addstaff:()=>{S.draft.staff.push({id:'s'+rid(),name:'Nouvel utilisateur',role:'serveur',pin:''});dirty(true);rerenderSettings()},
  del:e=>{const k=e.dataset.k,i=+e.dataset.i;if(k==='categories'&&S.draft.products.some(p=>p.cat===S.draft.categories[i].id)){toast('Videz d\'abord les produits de cette catégorie');return}S.draft[k].splice(i,1);dirty(true);rerenderSettings()},
  save:async()=>{if(!S.isAdmin){toast('Réservé aux administrateurs');return}
    if(pinMode()&&S.draft){const pins=S.draft.staff.map(u=>String(u.pin||'').trim());
      if(S.draft.staff.some(u=>u.pin&&!/^\d{2,6}$/.test(String(u.pin).trim()))){toast('Les codes doivent faire 2 à 6 chiffres');return}
      if(S.draft.staff.some(u=>!u.pin)){toast('Chaque utilisateur doit avoir un code');return}
      if(new Set(pins).size!==pins.length){toast('Deux utilisateurs ont le même code');return}
      if(!S.draft.staff.some(u=>u.role==='admin')&&pins.includes('10')){toast('Le code 10 est réservé à l\'administrateur');return}
      S.draft.staff.forEach(u=>u.pin=String(u.pin).trim())}try{await store.doc('config/catalog').set(S.draft);S.dirty=false;S.draft=null;toast('Réglages enregistrés');render()}catch(err){toast('Enregistrement impossible ('+(err&&err.code||'erreur')+')')}},
  discard:()=>{S.draft=null;S.dirty=false;render()}
};

/* ---- network printers (ESC/POS over TCP 9100, sent by the installed desktop app) ---- */
const CP={'Ç':0x80,'ü':0x81,'é':0x82,'â':0x83,'ä':0x84,'à':0x85,'ç':0x87,'ê':0x88,'ë':0x89,'è':0x8A,'ï':0x8B,'î':0x8C,'É':0x90,'ô':0x93,'ö':0x94,'û':0x96,'ù':0x97,'×':0x9E,'Â':0xB6,'À':0xB7,'Ê':0xD2,'È':0xD4,'€':0xD5,'Ô':0xE2,'°':0xF8};
function escpos(){const b=[27,64,27,116,19];const api={
  raw(...x){b.push(...x);return api},
  text(t){for(const ch of String(t??'').replace(/œ/g,'oe').replace(/Œ/g,'OE').replace(/[’‘]/g,"'").replace(/[«»“”]/g,'"').replace(/[  ]/g,' ').replace(/[–—]/g,'-')){const c=ch.charCodeAt(0);
    if(c>=32&&c<127)b.push(c);else if(CP[ch])b.push(CP[ch]);else{const n=ch.normalize('NFD').replace(/[̀-ͯ]/g,'');b.push(n&&n.charCodeAt(0)<127&&n.charCodeAt(0)>=32?n.charCodeAt(0):63)}}return api},
  line(t=''){return api.text(t).raw(10)},align(n){return api.raw(27,97,n)},size(n){return api.raw(29,33,n)},bold(on){return api.raw(27,69,on?1:0)},
  cut(){return api.raw(27,100,4,29,86,66,0)},bytes(){return new Uint8Array(b)}};return api}
const wrapT=(t,w)=>{const out=[];let cur='';String(t).split(/\s+/).forEach(x=>{while(x.length>w){if(cur){out.push(cur);cur=''}out.push(x.slice(0,w));x=x.slice(w)}if(!cur)cur=x;else if((cur+' '+x).length<=w)cur+=' '+x;else{out.push(cur);cur=x}});if(cur)out.push(cur);return out.length?out:['']};
const lr=(l,r,w)=>{l=String(l);r=String(r).replace(/ /g,' ');const sp=w-r.length-1;if(l.length>sp)l=l.slice(0,Math.max(0,sp));return l+' '.repeat(Math.max(1,w-l.length-r.length))+r};
function bonBytes(j,pr){const w=pr.width||42;const e=escpos();
  if(j.kind==='annul'){e.align(1).raw(29,66,1).size(0x11).bold(1).line(' ANNULATION ').raw(29,66,0).line(j.where).size(0).bold(0).line(pr.name+' - '+fmtH(j.at)+(j.staff?' - '+j.staff:'')).align(0).line('-'.repeat(w));
    j.items.forEach(i=>{e.size(0x01).bold(1).raw(29,66,1);wrapT('-'+i.qty+' x '+i.name,w).forEach(x=>e.line(' '+x.padEnd(w-1)));e.raw(29,66,0).size(0).bold(0);if(i.note)wrapT(i.note,w-4).forEach(x=>e.line('  > '+x))});
    return e.line('-'.repeat(w)).raw(10,10,10).cut().bytes()}
  if(j.kind==='reclame'){e.align(1).size(0x11).bold(1).line('RECLAME').line(PRINT_COURSE[j.course]||'SUITE').line(j.where).size(0).bold(0).line(fmtH(j.at)+(j.staff?' - '+j.staff:'')).align(0).line('-'.repeat(w));
    j.items.forEach(i=>{wrapT(i.qty+' x '+i.name,w).forEach(x=>e.line(x));if(i.note)wrapT(i.note,w-4).forEach(x=>e.line('  > '+x))});
    return e.line('-'.repeat(w)).raw(10,10,10).cut().bytes()}
  e.align(1);if(j.dup)e.bold(1).line('*** DUPLICATA ***').bold(0);
  e.size(0x11).bold(1).line(j.where).size(0).bold(0).line(pr.name+' - '+fmtH(j.at)+(j.staff?' - '+j.staff:'')).align(0).line('-'.repeat(w));
  const its=j.items.slice().sort((a,b)=>(a.course||0)-(b.course||0));const multi=its.some(i=>(i.course||0)!==(its[0].course||0));let prev=-1;
  its.forEach(i=>{const c=i.course||0;const wait=c>0&&j.called!=null&&c>j.called;
    if(c!==prev&&(multi||wait)){e.bold(1).line(('-- '+(PRINT_COURSE[c]||'')+(wait?' (A SUIVRE)':'')+' ').padEnd(w,'-')).bold(0)}prev=c;
    e.size(wait?0:0x01).bold(wait?0:1);wrapT(i.qty+' x '+i.name,w).forEach(x=>e.line(x));e.size(0).bold(0);if(i.note)wrapT(i.note,w-4).forEach(x=>e.line('  > '+x))});
  return e.line('-'.repeat(w)).raw(10,10,10).cut().bytes()}
function ticketBytes(t,pr){const w=pr.width||42;const sh=cat().shop;const e=escpos();const m=c=>eur(c).replace(/ /g,' ');
  e.align(1).size(0x11).bold(1).line(sh.name||'Comptoir').size(0).bold(0);if(sh.address)wrapT(sh.address,w).forEach(x=>e.line(x));if(sh.siret)e.line('SIRET '+sh.siret);
  e.align(0).line('-'.repeat(w));if(t.refundOf)e.bold(1).line('AVOIR sur ticket n° '+t.refundOf).bold(0);
  e.line(lr('Ticket n° '+String(t.no).padStart(6,'0'),fmtD(t.date),w)).line(lr(tName(t),(t.covers||1)+' couv.',w));if(t.staff)e.line('Serveur : '+t.staff);e.line('-'.repeat(w));
  (t.lines||[]).forEach(l=>{e.line(lr(l.qty+' x '+l.name,l.free?'OFFERT':m(l.price*l.qty),w));if(l.note)wrapT(l.note,w-3).forEach(x=>e.line('   '+x))});
  e.line('-'.repeat(w));if(t.remise)e.line(lr('Sous-total',m(t.brut),w)).line(lr('Remise '+t.disc+' %','-'+m(t.remise),w));
  e.size(0x11).bold(1).line(lr('TOTAL',m(t.ttc),Math.floor(w/2))).size(0).bold(0);
  (t.vat||[]).forEach(v=>e.line(lr('TVA '+pct(v.rate)+' sur '+m(v.ht),m(v.tva),w)));e.line('-'.repeat(w));
  (t.payments||[]).forEach(p=>e.line(lr(payL(p.m),m(p.a),w)));if(t.rendu)e.line(lr('Rendu monnaie',m(t.rendu),w));
  return e.align(1).line('').line(sh.footer||'Merci de votre visite').raw(10,10,10).cut().bytes()}
function noteBytes(n,pr){const w=pr.width||42;const sh=cat().shop;const e=escpos();const m=c=>eur(c).replace(/ /g,' ');
  e.align(1).size(0x11).bold(1).line(sh.name||'Comptoir').size(0).bold(0);if(sh.address)wrapT(sh.address,w).forEach(x=>e.line(x));
  e.line('').bold(1).line('FICHE REPAS').bold(0).line('Note provisoire - non valable comme ticket').align(0).line('-'.repeat(w));
  e.line(lr(n.where,(n.covers||1)+' couv.',w)).line(lr(fmtD(new Date()),n.staff?'Serveur : '+n.staff:'',w)).line('-'.repeat(w));
  n.lines.forEach(l=>{e.line(lr(l.qty+' x '+l.name,l.free?'OFFERT':m(l.price*l.qty),w));if(l.qty>1&&!l.free)e.line('   '+m(l.price)+' l\'unité')});
  e.line('-'.repeat(w));if(n.remise)e.line(lr('Sous-total',m(n.brut),w)).line(lr('Remise '+n.disc+' %','-'+m(n.remise),w));
  e.size(0x11).bold(1).line(lr('TOTAL',m(n.ttc),Math.floor(w/2))).size(0).bold(0);
  (n.vat||[]).forEach(v=>e.line(lr('dont TVA '+pct(v.rate),m(v.tva),w)));
  if(n.paid)e.line(lr('Déjà réglé','-'+m(n.paid),w)).bold(1).line(lr('RESTE A PAYER',m(n.ttc-n.paid),w)).bold(0);
  if((n.covers||1)>1)e.line(lr('Soit par personne ('+n.covers+')',m(Math.ceil((n.ttc-(n.paid||0))/n.covers)),w));
  return e.line('-'.repeat(w)).align(1).line(sh.footer||'Merci de votre visite').raw(10,10,10).cut().bytes()}
const repPrinter=()=>printerList().find(p=>p.id===(S.printers&&S.printers.receipt))||null;
const xKeyOf=open=>open.length+':'+(open[0]?open[0].id:'');
function printReport(kind,z){const pr=repPrinter();if(!pr){toast('Choisissez une imprimante des tickets clients dans Réglages > Imprimantes réseau');return false}
  queueJob({id:rid(),kind:'report',printer:pr.id,printerName:pr.name,at:new Date().toISOString(),where:(kind==='X'?'Rapport X':'Clôture Z n° '+z.no),rep:{kind,...JSON.parse(JSON.stringify(z))},status:'pending'});return true}
function reportBytes(z,pr){const w=pr.width||42;const sh=cat().shop;const e=escpos();const m=c=>eur(c).replace(/ /g,' ');const r=z.report;
  e.align(1).size(0x11).bold(1).line(sh.name||'Comptoir').size(0).bold(0);if(sh.siret)e.line('SIRET '+sh.siret);
  e.line('').raw(29,66,1).size(0x11).bold(1).line(z.kind==='X'?' RAPPORT X ':' CLOTURE Z N° '+z.no+' ').raw(29,66,0).size(0).bold(0);
  if(z.kind==='X')e.line('Lecture intermédiaire - non clôturée');e.align(0).line('-'.repeat(w));
  if(z.from)e.line(lr('Du',fmtD(z.from),w));e.line(lr(z.kind==='X'?'Édité le':'Clôturé le',fmtD(z.date),w));if(z.staff)e.line(lr('Par',z.staff,w));e.line('-'.repeat(w));
  e.bold(1).line(lr('CA TTC',m(r.ttc),w)).bold(0).line(lr('CA HT',m(r.ht),w)).line(lr('TVA',m(r.tva),w));
  e.line(lr('Tickets',String(r.n),w)).line(lr('Couverts',String(r.covers),w)).line(lr('Panier moyen',m(r.avg||0),w));if(r.covers)e.line(lr('Moyenne par couvert',m(r.perCover||0),w));
  e.line('-'.repeat(w)).bold(1).line('TVA').bold(0);Object.entries(r.vat||{}).sort((a,b)=>a[0]-b[0]).forEach(([k,v])=>e.line(lr(pct(+k)+' HT '+m(v.ht),'TVA '+m(v.tva),w)));
  e.line('-'.repeat(w)).bold(1).line('Règlements').bold(0);PAY.forEach(p=>{if(r.pay&&r.pay[p.k])e.line(lr(p.l,m(r.pay[p.k]),w))});
  e.line('-'.repeat(w));if(r.remises)e.line(lr('Remises',m(r.remises),w));if(r.offerts)e.line(lr('Offerts',m(r.offerts),w));if(r.nAvoirs)e.line(lr('Avoirs ('+r.nAvoirs+')',m(r.avoirs),w));
  e.bold(1).line('Espèces').bold(0).line(lr('Fond de caisse',m(z.fond||0),w)).line(lr('Attendu',m(z.expected||0),w));
  if(z.counted!=null)e.line(lr('Compté',m(z.counted),w)).bold(1).line(lr('Écart',(z.ecart>0?'+':'')+m(z.ecart),w)).bold(0);
  const st=Object.entries(r.staff||{});if(st.length){e.line('-'.repeat(w)).bold(1).line('Par serveur').bold(0);st.sort((a,b)=>b[1]-a[1]).forEach(([k,v])=>e.line(lr(k,m(v),w)))}
  const pr2=Object.entries(r.prods||{}).sort((a,b)=>b[1].ttc-a[1].ttc);if(pr2.length){e.line('-'.repeat(w)).bold(1).line('Produits vendus').bold(0);pr2.forEach(([k,v])=>e.line(lr(v.qty+' x '+k,m(v.ttc),w)))}
  return e.line('-'.repeat(w)).raw(10,10,10).cut().bytes()}
function testBytes(pr){const w=pr.width||42;return escpos().align(1).size(0x11).bold(1).line('TEST').size(0).bold(0).line(pr.name).line(pr.ip+':'+(pr.port||9100)).line(fmtD(new Date())).line('Éèàçù ô € ok').line('-'.repeat(w)).raw(10,10,10).cut().bytes()}
const toB64=u=>{let x='';for(let i=0;i<u.length;i+=0x8000)x+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(x)};
async function sendBytes(pr,bytes){
  const ip=String(pr.ip||'').trim(),port=parseInt(pr.port||9100,10);
  if(!/^[A-Za-z0-9][A-Za-z0-9.\-]{0,252}$/.test(ip)||!(port>0&&port<65536))throw new Error('adresse IP ou port invalide');
  const d=window.comptoirDesktop;if(!d)throw new Error('seule l\'app PC peut imprimer');
  await d.print({ip,port,data:toB64(bytes)});
}
const stationOn=()=>!!(S.station&&window.comptoirDesktop&&S.printers);
let pumping=false;
async function pump(){
  if(pumping||!stationOn())return;pumping=true;
  try{
    const todo=Object.values(S.jobs).filter(j=>j.status==='pending').sort((a,b)=>(a.at||'').localeCompare(b.at||''));
    for(const j of todo){
      const ref=store.doc('printq/'+j.id);
      if(store.claim){try{if(!(await store.claim(j.id,S.deviceId)))continue}catch(e){continue}}
      const pr=printerList().find(p=>p.id===j.printer);let upd;
      try{if(!pr)throw new Error('imprimante supprimée');const by=j.kind==='ticket'?ticketBytes(j.ticket,pr):j.kind==='note'?noteBytes(j.note,pr):j.kind==='report'?reportBytes(j.rep,pr):bonBytes(j,pr);for(let k=0;k<Math.max(1,pr.copies||1);k++)await sendBytes(pr,by);upd={status:'done',doneAt:new Date().toISOString(),err:null}}
      catch(e){upd={status:'error',doneAt:new Date().toISOString(),err:String(e&&e.message||e).slice(0,200)};toast('Impression impossible ('+(pr?pr.name:'?')+') : '+upd.err)}
      if(S.jobs[j.id])Object.assign(S.jobs[j.id],upd);try{await ref.update(upd)}catch(e){}
    }
  }finally{pumping=false;render()}
}
function vPrinters(){
  const st=window.comptoirDesktop?`<p style="margin:0">Ce PC peut imprimer.</p><p><button class="toggle ${S.station?'go':''}" data-a="station">${S.station?'Poste d\'impression actif : touchez pour arrêter':'Faire de ce PC un poste d\'impression'}</button></p>`
    :`<p style="margin:0" class="muted">Les bons sont imprimés par l'app PC de la caisse (poste d'impression actif), qui doit rester ouverte pendant le service.</p>`;
  const jobs=Object.values(S.jobs).sort((a,b)=>(b.at||'').localeCompare(a.at||'')).slice(0,8);
  const jobsH=jobs.length?`<div class="jobs">${jobs.map(j=>`<div><span>${fmtH(j.at)} · ${esc(j.kind==='ticket'?'Ticket':j.kind==='note'?'Fiche repas':j.kind==='report'?'Rapport':j.kind==='annul'?'Annulation':j.kind==='reclame'?'Réclame':'Bon')} ${esc(j.where)} → ${esc(j.printerName)}</span><span class="${j.status==='done'?'ok':j.status==='error'?'ko':''}">${j.status==='done'?'imprimé':j.status==='error'?'erreur'+(S.isAdmin?` <button class="btn sm" data-a="jretry" data-id="${esc(j.id)}">Relancer</button>`:''):'en attente'}</span></div>`).join('')}</div>`:'';
  const station=`<h2 style="margin:18px 0 6px">Poste d'impression</h2>${st}${jobsH}`;
  if(!S.isAdmin)return `<div class="card" style="margin-top:16px"><h2 style="margin:0 0 8px">Imprimantes</h2><p class="muted" style="margin-top:0">${printerList().length?printerList().map(p=>esc(p.name)).join(', ')+'. ':''}Le paramétrage des imprimantes est réservé aux administrateurs.</p>${station}</div>`;
  const d=S.pdraft||(S.pdraft=JSON.parse(JSON.stringify(S.printers||{list:[],receipt:'',autoReceipt:false})));
  const cats=cat().categories;
  return `<div class="card admin" style="margin-top:16px"><h2 style="margin:0 0 4px">Imprimantes réseau <span class="tag">Administrateur</span></h2>
  <p class="muted" style="margin-top:0">Imprimantes ticket ESC/POS (Epson, Star, Bixolon…) reliées en réseau, port 9100 en général. Cochez les catégories dont les bons sortent sur chaque imprimante.</p>
  ${d.list.map((p,i)=>`<div class="prow"><div class="g"><input type="text" id="pr-${esc(p.id)}-nm" data-pf="${i}.name" value="${esc(p.name)}" aria-label="Nom de l'imprimante" placeholder="Nom (Cuisine, Bar…)"><input type="text" id="pr-${esc(p.id)}-ip" data-pf="${i}.ip" value="${esc(p.ip)}" aria-label="Adresse IP" placeholder="192.168.1.50" inputmode="decimal"><input type="text" id="pr-${esc(p.id)}-port" data-pf="${i}.port" value="${esc(p.port||9100)}" aria-label="Port" inputmode="numeric"><select id="pr-${esc(p.id)}-w" data-pf="${i}.width" aria-label="Largeur du papier"><option value="42" ${(p.width||42)==42?'selected':''}>80 mm</option><option value="32" ${p.width==32?'selected':''}>58 mm</option></select><button class="del" data-a="delpr" data-i="${i}" aria-label="Supprimer">×</button></div>
    <div class="catchk">${cats.map(c=>`<label class="chk"><input type="checkbox" id="pr-${esc(p.id)}-c-${esc(c.id)}" data-pf="${i}.cat" value="${esc(c.id)}" ${(p.cats||[]).includes(c.id)?'checked':''}>${esc(c.name)}</label>`).join('')}</div>
    <div class="chips"><label class="chk">Copies <select id="pr-${esc(p.id)}-cp" data-pf="${i}.copies" style="width:70px;min-height:36px">${[1,2,3].map(n=>`<option ${(p.copies||1)==n?'selected':''}>${n}</option>`).join('')}</select></label><button class="btn sm" data-a="ptest" data-i="${i}">Imprimer un test</button></div></div>`).join('')||'<p class="muted">Aucune imprimante.</p>'}
  <p><button class="btn" data-a="addpr">+ Imprimante</button></p>
  <div class="form"><div class="field"><label for="pr-receipt">Imprimante des tickets clients</label><select id="pr-receipt" data-pg="receipt"><option value="">Aucune</option>${d.list.map(p=>`<option value="${esc(p.id)}" ${d.receipt===p.id?'selected':''}>${esc(p.name||'Sans nom')}</option>`).join('')}</select></div>
  <label class="chk"><input type="checkbox" id="pr-auto" data-pg="autoReceipt" ${d.autoReceipt?'checked':''}>Imprimer le ticket client automatiquement après chaque vente</label></div>
  <div class="chips" id="prsave" style="margin-top:12px" ${S.pdirty?'':'hidden'}><button class="btn" data-a="prdiscard">Annuler</button><button class="btn primary" data-a="prsave">Enregistrer les imprimantes</button></div>
  ${station}</div>`;
}
function pdirty(v){S.pdirty=v;const b=$('#prsave');if(b)b.hidden=!v}
Object.assign(A,{
  addpr:()=>{S.pdraft.list.push({id:'pr'+rid(),name:'Cuisine',ip:'',port:9100,width:42,copies:1,cats:[]});pdirty(true);rerenderSettings()},
  delpr:e=>{const i=+e.dataset.i;const id=S.pdraft.list[i].id;S.pdraft.list.splice(i,1);if(S.pdraft.receipt===id)S.pdraft.receipt='';pdirty(true);rerenderSettings()},
  prdiscard:()=>{S.pdraft=null;pdirty(false);rerenderSettings()},
  prsave:async()=>{const bad=S.pdraft.list.find(p=>!/^[A-Za-z0-9][A-Za-z0-9.\-]{0,252}$/.test(String(p.ip||'').trim()));if(bad){toast('Adresse IP invalide pour '+(bad.name||'une imprimante'));return}
    S.pdraft.list.forEach(p=>{p.ip=String(p.ip).trim();p.port=p.port||9100});
    try{await store.doc('admin/printers').set(S.pdraft);S.pdirty=false;S.pdraft=null;toast('Imprimantes enregistrées');render()}catch(err){toast('Enregistrement refusé : réservé aux administrateurs ('+(err&&err.code||'erreur')+')')}},
  ptest:e=>{const p=(S.pdraft||S.printers).list[+e.dataset.i];if(!p||!p.ip){toast('Indiquez l\'adresse IP');return}
    if(window.comptoirDesktop){sendBytes(p,testBytes(p)).then(()=>toast('Test envoyé à '+p.name),err=>toast('Test impossible : '+(err&&err.message||err)))}
    else if(S.printers&&S.printers.list.some(x=>x.id===p.id)){queueJob({id:rid(),kind:'bon',printer:p.id,printerName:p.name,where:'TEST',at:new Date().toISOString(),items:[{name:'Test d\'impression',qty:1,note:'Éèàçù € ok'}],status:'pending'});toast('Test envoyé au poste d\'impression');render()}
    else toast('Enregistrez d\'abord l\'imprimante')},
  station:async()=>{S.station=!S.station;try{localStorage.setItem('comptoir-print-station',S.station?'1':'0')}catch(e){}render();pump()},
  jretry:async e=>{const j=S.jobs[e.dataset.id];if(!j)return;j.status='pending';j.err=null;try{await store.doc('printq/'+j.id).update({status:'pending',err:null})}catch(x){}render();pump()}
});
function dirty(v){S.dirty=v;const b=$('#savebar');if(b)b.hidden=!v}
function rerenderSettings(){const sc=$('#main .scroll');const top=sc?sc.scrollTop:0;$('#main').innerHTML=vReglages();$('#main .scroll').scrollTop=top}

document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.disabled)return;const f=A[el.dataset.a];if(f){e.preventDefault();f(el)}});
let noteT=0;
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='amt'&&S.pay){S.pay.amt=el.value;S.pay.fresh=false;S.pay.itemMode=false;return}
  if(el.id==='q'){S.q=el.value;const c=$('#prods');if(c){const q=S.q.trim().toLowerCase();const ps=q?cat().products.filter(p=>p.name.toLowerCase().includes(q)):cat().products.filter(p=>p.cat===S.cat);c.innerHTML=ps.map(prodTile).join('')||'<p class="muted">Aucun produit ne correspond.</p>'}
    const cs=$('.cats');if(cs)cs.hidden=!!S.q.trim();return}
  if(el.id==='lnote'){const o=S.orders[S.cur];const l=o&&o.lines[S.lineEdit];if(!l)return;l.note=el.value;clearTimeout(noteT);noteT=setTimeout(()=>{saveOrder(o.id);render()},500);return}
  if(el.dataset.pf&&S.pdraft){const [i,k]=el.dataset.pf.split('.');const pr=S.pdraft.list[+i];
    if(k==='cat'){const c=el.value;pr.cats=pr.cats||[];if(el.checked){if(!pr.cats.includes(c))pr.cats.push(c)}else pr.cats=pr.cats.filter(x=>x!==c)}
    else if(k==='port'||k==='width'||k==='copies')pr[k]=parseInt(el.value,10)||0;else pr[k]=el.value;pdirty(true);return}
  if(el.dataset.pg&&S.pdraft){const k=el.dataset.pg;S.pdraft[k]=el.type==='checkbox'?el.checked:el.value;pdirty(true);return}
  if(!el.dataset.f||!S.draft)return;
  const ks=el.dataset.f.split('.');let o=S.draft;for(let i=0;i<ks.length-1;i++)o=o[ks[i]];
  let v=el.value;if(el.dataset.money){const c=parseEur(v);if(isNaN(c))return;v=c}else if(el.dataset.num)v=+v;else if(el.dataset.bool)v=el.checked;else if(el.dataset.list)v=v.split(',').map(s=>s.trim()).filter(Boolean);
  o[ks[ks.length-1]]=v;dirty(true);
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='lprice'){const o=S.orders[S.cur];const l=o&&o.lines[S.lineEdit];const c=parseEur(el.value);if(l&&c>=0){l.price=c;saveOrder(o.id);el.blur();render()}return}
  if(el.dataset.stock){const pid=el.dataset.stock;const v=el.value.trim();const s=S.stock[pid]||(S.stock[pid]={qty:null,out:false});
    if(v===''){s.qty=null}else{const n=parseInt(v,10);if(isNaN(n)){toast('Nombre invalide');return}s.qty=n}saveStock(pid);el.blur();render();return}
  if(el.dataset.sess){const k=el.dataset.sess;const v=el.value.trim();const c=v===''?null:parseEur(v);if(v!==''&&isNaN(c)){toast('Montant invalide');return}
    S.session={...S.session,[k]:c};queueWrite('session/current',()=>S.session);el.blur();render()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='amt'){e.preventDefault();A.addpay()}
  if(e.key==='Enter'&&(e.target.dataset.stock||e.target.dataset.sess||e.target.id==='lprice'))e.target.blur();
  if(e.key==='Escape'){if(S.pay&&!S.pay.busy)S.pay=null;else if(S.lineEdit!=null)S.lineEdit=null;else if(S.move)S.move=null;else if(S.staffPick)S.staffPick=false;render()}
});

/* ---- boot ---- */
function keepLocal(prefix,next,local){Object.keys(local).forEach(id=>{if(busyW(prefix+id))next[id]=local[id]});Object.keys(next).forEach(id=>{if(busyW(prefix+id)&&!local[id])delete next[id]});return next}
function subscribe(){
  store.doc('admin/printers').onSnapshot(s=>{S.printers=s.exists?JSON.parse(JSON.stringify(s.data())):null;if(!S.pdirty)S.pdraft=null;render();pump()},()=>{});
  store.collection('printq').onSnapshot(q=>{const next={};q.docs.forEach(d=>{next[d.id]={...JSON.parse(JSON.stringify(d.data())),id:d.id}});S.jobs=next;render();pump()},()=>{});
  const slow=setTimeout(()=>{S.slow=true;render()},10000);
  const err=e=>{toast('Données indisponibles ('+(e&&e.code||'erreur')+')')};
  store.doc('config/catalog').onSnapshot(s=>{clearTimeout(slow);S.catLoaded=true;S.catalog=s.exists?s.data():null;indexCatalog();
    if(pinMode()){let saved=null;try{saved=localStorage.getItem('comptoir-user')}catch(x){}const id=S.user||saved;const u=id&&users().find(x=>x.id===id);
      if(u){S.user=u.id;S.me=u.name;S.role=u.role||'serveur';S.isAdmin=S.role==='admin'}else if(S.user){S.user=null;S.isAdmin=false;S.me=''}}
    render()},e=>{clearTimeout(slow);S.catLoaded=true;err(e);render()});
  store.collection('orders').onSnapshot(q=>{const next={};q.docs.forEach(d=>{next[d.id]=JSON.parse(JSON.stringify(d.data()))});
    S.orders=keepLocal('orders/',next,S.orders);if(S.cur&&!S.orders[S.cur]){S.cur=null;S.pay=null;S.lineEdit=null;S.move=null}render()},err);
  store.collection('tickets').orderBy('no','desc').limit(TICKET_WINDOW).onSnapshot(q=>{S.tickets=q.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.no||0)-(a.no||0));render()},err);
  store.collection('closures').onSnapshot(q=>{S.closures=q.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.no||0)-(a.no||0));render()},err);
  store.collection('bons').onSnapshot(q=>{const next={};q.docs.forEach(d=>{next[d.id]={...JSON.parse(JSON.stringify(d.data())),id:d.id}});S.bons=keepLocal('bons/',next,S.bons);render()},err);
  store.collection('stock').onSnapshot(q=>{const next={};q.docs.forEach(d=>{next[d.id]=JSON.parse(JSON.stringify(d.data()))});S.stock=keepLocal('stock/',next,S.stock);render()},err);
  store.doc('session/current').onSnapshot(s=>{if(!busyW('session/current'))S.session=s.exists?{...s.data()}:{};render()},err);
}
/* ---- connexion Supabase, équipe, sauvegardes ---- */
const MODE=document.body.dataset.mode||'pc';
window.addEventListener('unhandledrejection',e=>{const r=e.reason;toast('Action refusée : '+(r&&r.message||r||'erreur'))});
S.downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:filename.endsWith('.json')?'application/json':'text/csv;charset=utf-8'}));a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}};
S.profiles=[];
function showLogin(msg){
  document.querySelector('nav').hidden=true;$('#staffBtn').hidden=true;
  $('#main').innerHTML=`<div class="scroll"><form class="welcome card form" id="login" style="max-width:420px"><h1>Connexion</h1>
  <p class="muted" style="margin:0">${MODE==='mobile'?'Télécommande de prise de commande.':'Caisse Comptoir.'} Connectez-vous avec le compte donné par votre responsable.</p>
  <div class="field"><label for="lg-mail">E-mail</label><input type="text" id="lg-mail" autocomplete="username" inputmode="email" required></div>
  <div class="field"><label for="lg-pass">Mot de passe</label><input type="password" id="lg-pass" autocomplete="current-password" required style="min-height:42px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel);font-size:16px;width:100%"></div>
  ${msg?`<p class="ko" style="margin:0">${esc(msg)}</p>`:''}<button class="btn primary" type="submit">Se connecter</button></form></div>`;
  $('#login').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
    const {data,error}=await S.sb.auth.signInWithPassword({email:$('#lg-mail').value.trim(),password:$('#lg-pass').value});
    if(error){showLogin(error.message==='Invalid login credentials'?'E-mail ou mot de passe incorrect.':error.message);return}
    startOnline(data.session)});
}
async function loadProfiles(){const {data}=await S.sb.from('profiles').select('id,name,email,role,created_at').order('created_at');S.profiles=data||[]}
async function startOnline(session){
  const {data:me,error}=await S.sb.from('profiles').select('id,name,role').eq('id',session.user.id).maybeSingle();
  if(error||!me){showLogin(error?'Lecture du profil impossible : '+(error.message||error.code||'erreur')+(error.code?' ('+error.code+')':''):'Profil introuvable pour '+(session.user.email||'ce compte')+'. Relancez supabase/schema.sql dans Supabase.');return}
  if(me.role==='pending'){document.querySelector('nav').hidden=true;$('#main').innerHTML=`<div class="scroll"><div class="welcome card"><h1>Compte en attente</h1><p class="muted">Un administrateur doit vous donner un rôle (serveur ou administrateur) dans Réglages > Équipe.</p><button class="btn" data-a="logout">Se déconnecter</button></div></div>`;return}
  S.uid=me.id;S.me=me.name;S.role=me.role;S.isAdmin=me.role==='admin';
  document.querySelector('nav').hidden=false;
  store=window.createSupabaseStore(S.sb);S.online=true;
  if(S.isAdmin)await loadProfiles();
  subscribe();render();
}
function vTeam(){
  if(!S.sb||!S.isAdmin||S.open)return '';
  return `<div class="card admin" style="margin-top:16px"><h2 style="margin:0 0 4px">Équipe et accès <span class="tag">Administrateur</span></h2>
  <p class="muted" style="margin-top:0">Les serveurs prennent les commandes et encaissent. Les administrateurs modifient aussi la carte, les imprimantes et l'équipe.</p>
  ${S.profiles.map(p=>`<div class="erow k"><span><b style="font-weight:600">${esc(p.name)}</b><br><span class="muted" style="font-size:13px">${esc(p.email||'')}</span></span><select id="role-${esc(p.id)}" data-role="${esc(p.id)}" ${p.id===S.uid?'disabled':''} aria-label="Rôle de ${esc(p.name)}"><option value="pending" ${p.role==='pending'?'selected':''}>En attente</option><option value="serveur" ${p.role==='serveur'?'selected':''}>Serveur</option><option value="admin" ${p.role==='admin'?'selected':''}>Admin</option></select><span></span></div>`).join('')}
  <h2 style="margin:18px 0 8px">Ajouter un membre</h2><div class="grid2" style="gap:8px"><input type="text" id="nm-name" placeholder="Prénom" aria-label="Prénom"><input type="text" id="nm-mail" placeholder="E-mail" inputmode="email" aria-label="E-mail"><input type="text" id="nm-pass" placeholder="Mot de passe (8 caractères min.)" aria-label="Mot de passe"><select id="nm-role" aria-label="Rôle"><option value="serveur">Serveur</option><option value="admin">Admin</option></select></div>
  <p><button class="btn primary" data-a="newmember">Créer le compte</button></p></div>`;
}
Object.assign(A,{
  logout:async()=>{try{await S.sb.auth.signOut()}catch(e){}location.reload()},
  newmember:async()=>{const name=$('#nm-name').value.trim(),email=$('#nm-mail').value.trim(),pw=$('#nm-pass').value,role=$('#nm-role').value;
    if(!name||!/^\S+@\S+\.\S+$/.test(email)||pw.length<8){toast('Prénom, e-mail valide et mot de passe de 8 caractères minimum');return}
    const cfg=window.COMPTOIR_CONFIG;const tmp=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:false,autoRefreshToken:false,storageKey:'comptoir-tmp'}});
    const {data,error}=await tmp.auth.signUp({email,password:pw,options:{data:{name}}});
    if(error||!data.user){toast('Création impossible : '+(error?error.message:'inconnue'));return}
    const {error:e2}=await S.sb.from('profiles').update({role,name}).eq('id',data.user.id);
    if(e2)toast('Compte créé, rôle à régler : '+e2.message);else toast('Compte créé pour '+name+(data.session?'':' (confirmation par e-mail requise)'));
    await loadProfiles();rerenderSettings()},
  backup:async()=>{const out={app:'comptoir',version:1,date:new Date().toISOString(),docs:[]};
    for(const c of ['config','admin','orders','tickets','closures','bons','stock','session','printq']){try{const q=await store.collection(c).get();q.docs.forEach(d=>out.docs.push({col:c,id:d.id,data:d.data()}))}catch(e){}}
    download('comptoir-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(out))}
});
document.addEventListener('change',async e=>{
  const el=e.target;
  if(el.dataset.role&&S.sb){const {error}=await S.sb.from('profiles').update({role:el.value}).eq('id',el.dataset.role);toast(error?'Refusé : '+error.message:'Rôle mis à jour');await loadProfiles();rerenderSettings();return}
  if(el.id==='importf'&&el.files&&el.files[0]){try{const j=JSON.parse(await el.files[0].text());if(!j||!Array.isArray(j.docs))throw new Error('fichier non reconnu');
    let n=0;for(const d of j.docs){if(!d.col||!d.id||typeof d.data!=='object')continue;if(!S.isAdmin&&['config','admin'].includes(d.col))continue;await store.doc(d.col+'/'+d.id).set(d.data);n++}
    toast(n+' éléments importés')}catch(x){toast('Import impossible : '+(x.message||x))}el.value=''}
});
if(window.comptoirDesktop&&window.comptoirDesktop.onUpdate)window.comptoirDesktop.onUpdate(()=>{const b=document.createElement('button');b.className='staff';b.style.background='#1d7f47';b.textContent='Mise à jour prête : redémarrer';b.onclick=()=>window.comptoirDesktop.installUpdate();document.querySelector('.top').insertBefore(b,document.querySelector('.clock'))});
function tick(){$('#clock').textContent=new Date().toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
tick();setInterval(()=>{tick();if((S.view==='salle'||S.view==='cuisine')&&!$('#modal').innerHTML)render()},30000);
(async()=>{
  const cfg=window.COMPTOIR_CONFIG||{};
  if(cfg.supabaseUrl&&cfg.supabaseKey&&window.supabase){
    S.sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'comptoir-auth'}});
    if(cfg.login===false){ // mode sans connexion : tout le monde est administrateur
      S.open=true;S.role=null;S.isAdmin=false;store=window.createSupabaseStore(S.sb);S.online=true;subscribe();render();return}
    const {data:{session}}=await S.sb.auth.getSession();
    if(!session){showLogin();return}
    await startOnline(session);
  }else{store=localDB();S.online=false;S.isAdmin=false;subscribe();render()}
})();
}
