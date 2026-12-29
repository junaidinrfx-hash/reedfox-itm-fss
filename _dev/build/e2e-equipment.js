// Uji Admin mengisi Equipment List lebih dulu, teknisi tinggal mencocokkan.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const doc=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const mk=async(w,h)=>{const p=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2})).newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const shot=async(p,n)=>{if(process.env.SHOT){await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.waitForTimeout(300);await p.screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
const plus=async(p,k,n)=>{for(let i=0;i<n;i++)await p.click(`[data-a=eqi][data-k=${k}]`)};
const teks=p=>p.locator('main').last().innerText();
const A=await mk(1190,900),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Contoh');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.selectOption('[data-np=no]',{index:0}).catch(()=>{});await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');
await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npadd]').catch(()=>{});if(await A.locator('[data-npa="1:n"]').count())await A.fill('[data-npa="1:n"]','Ruang Utilitas');await A.click('[data-a=npnext]');
let d=await until(s=>s.areas.length>0,'proyek');const dua=d.areas.length>1;
// tab Equipment: ruangan kosong punya tombol isi, tanpa tabel kosong
await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.id=x.dataset.v=__itm.DB.visits[0].id;document.querySelector('#app').appendChild(x);x.click()});
const tab=()=>A.click('[data-a=tab][data-v=eq]');await tab();
assert.equal(await A.locator('main table').count(),0);assert.match(await teks(A),/Equipment belum diisi/);
const isi=()=>A.locator('[data-a=eqadm]').first();await isi().click();
assert.equal(await A.locator('[data-a=eqc]').count(),0);assert(await A.locator('[data-a=eqsave]').isDisabled());
await plus(A,'A1',1);await plus(A,'A3',4);await plus(A,'B1',1);await plus(A,'B9',2);for(const x of [/Detection & Control Systems/i,/Notification Devices/i,/Extinguishing & Auxiliary Components/i,/2 types/])assert.match(await teks(A),x);assert(!/deteksi & kontrol|sistem pemadam/i.test(await teks(A)));await shot(A,'eq');await A.fill('[data-csn="a:0"]','TBG-01');
// belum disimpan: tidak ikut terkirim, dan ada tandanya
await A.click('header [data-a=go]');assert.match(await teks(A),/belum disimpan/);await A.waitForTimeout(2200);d=await doc();assert.equal(d.areas[0].eq,null);assert(!d.areas[0].eqd);
await isi().click();assert.equal(await A.locator('.eqr:has([data-k=A3]) .qs span').innerText(),'4');await shot(A,'eq-admin-isi');await A.click('[data-a=eqsave]');
assert.equal(await A.locator('main table tbody tr').count(),4);assert.match(await teks(A),/Menunggu dicek teknisi/);
await A.locator('[data-br$=":A1:m"]').fill('Notifier');await A.locator('[data-br$=":A1:pn"]').fill('RP-2002');await shot(A,'eq-admin-tab');
d=await until(s=>s.areas[0].eq&&((s.areas[0].br||{}).A1||{}).pn==='RP-2002','isian admin');let a=d.areas[0];
assert.equal(a.eqOk,false);assert.equal(a.eqAdm,1);assert.equal(a.weigh.length,1);assert.equal(a.cyls.a[0].pv,'TBG-01');assert.equal(a.weigh[0].sn,'TBG-01');
// teknisi: data sudah ada, wajib dicek sebelum lanjut
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length&&__itm.DB.visits[0].areas[0].eq);
const buka=async v=>{await T.evaluate(v=>{const x=document.createElement('button');x.dataset.a='opena';x.dataset.vid=__itm.DB.visits[0].id;x.dataset.id=__itm.DB.visits[0].areas[0].id;document.querySelector('#app').appendChild(x);x.click()},v)};
await buka();assert.match(await teks(T),/Cocokkan dengan data Admin/);await T.locator('[data-a=equip]').first().click();
assert.match(await teks(T),/Data sudah diisi Admin/);assert.match(await teks(T),/0 dari 5 sudah dicek/);assert.match(await teks(T),/Notifier/);assert(await T.locator('[data-a=eqsave]').isDisabled());await shot(T,'eq-teknisi');
await plus(T,'A3',1);assert.match(await teks(T),/Data Admin 4/);
// Admin menambah lagi sementara HP teknisi masih memegang salinan lama yang belum dicek: isian Admin tidak hilang
await A.click('main >> text=Edit Equipment');await A.click('[data-a=eqmore]');await plus(A,'A8',2);await A.click('[data-a=eqsave]');await until(s=>+s.areas[0].eq.A8===2,'admin tambah');
await T.evaluate(async()=>{const v=__itm.DB.visits[0];v._rev=1;__itm.SYNC.mark(v.id);await __itm.SYNC.flush()});d=await doc();a=d.areas[0];assert.equal(a.eq.A8,2);assert.equal(a.eqAdm,1);assert(!a.eqd);
await T.evaluate(()=>__itm.SYNC.pull());await T.waitForFunction(()=>+__itm.DB.visits[0].areas[0].eq.A8===2);
await buka();await T.locator('[data-a=equip]').first().click();assert.match(await teks(T),/0 dari 6 sudah dicek/);await plus(T,'A3',1);await T.click('[data-a=eqall]');await T.click('[data-a=eqsave]');
d=await until(s=>s.areas[0].eqOk,'teknisi cek');assert.equal(+d.areas[0].eq.A3,5);assert.equal(d.areas[0].br.A1.m,'Notifier');
// salinan lama Admin (belum dicek) tidak membatalkan hasil cek teknisi
await A.evaluate(async()=>{const v=__itm.DB.visits[0];v._rev=1;__itm.SYNC.mark(v.id);await __itm.SYNC.flush()});d=await doc();assert.equal(d.areas[0].eqOk,true);assert.equal(+d.areas[0].eq.A3,5);
await A.evaluate(()=>__itm.SYNC.pull());await A.waitForFunction(()=>__itm.DB.visits[0].areas[0].eqOk);
// sesudah dicek, Admin memperbaiki: status dicek tetap
await A.evaluate(()=>{__itm.S.view='review'});await tab();assert.match(await teks(A),/Sudah dicek teknisi/);await A.click('main >> text=Edit Equipment');await A.locator('[data-a=eqd][data-k=B9]').click();await A.click('[data-a=eqsave]');
d=await until(s=>+s.areas[0].eq.B9===1,'admin perbaiki');assert.equal(d.areas[0].eqOk,true);
assert.equal(dua,true,'dua ruangan');assert.equal(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
await A.setViewportSize({width:390,height:844});await shot(A,'eq-admin-hp');assert.equal(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
// panel / tabung dipakai bersama: ruangan yang tidak mencatatnya tidak ditanya lagi, yang sudah diisi tetap tampil
await T.evaluate(()=>__itm.SYNC.pull());
const buka2=async(o,act)=>{await T.evaluate(([o,act])=>{const v=__itm.DB.visits[0],[a,b]=v.areas,cfg=o.multi?'Multiple Hazards, Multiple Cylinders':'Single Hazard, Single Cylinder';v.status='progress';a.sys={...(a.sys||{}),cfg};b.sys={...(b.sys||{}),cfg};
 a.eq={...a.eq,A1:1,B1:1};b.eq={A3:1,B9:1,...(o.panel?{A1:1}:{}),...(o.tabung?{B1:1}:{})};b.eqOk=!0;delete b.eqd;b.res=o.isi?{'F:P1':{s:'ok'}}:{};a.cyls.a[0].to=[a.id,b.id];Object.assign(__itm.S,{vid:v.id,aid:b.id,eqMore:false});const x=document.createElement('button');x.dataset.a=act;document.querySelector('#app').appendChild(x);x.click()},[o,act]);await T.waitForTimeout(150);return teks(T)};
{let t=await buka2({tabung:1},'openP');assert.match(t,/awal tabung/i);assert.doesNotMatch(t,/awal panel/i);
 assert.match(await buka2({tabung:1,panel:1},'openP'),/awal panel/i);assert.match(await buka2({tabung:1,isi:1},'openP'),/awal panel/i,'yang sudah diisi tetap tampil');
 t=await buka2({multi:1},'openP');assert.doesNotMatch(t,/awal (panel|tabung)/i);assert.match(t,/Solenoid/i);assert.match(await buka2({},'openP'),/awal tabung/i,'Single Hazard: tabung tetap ditanya');
 t=await buka2({multi:1},'equip');await T.click('[data-a=eqmore]');assert.match(await teks(T),/Selector Valve/);assert.match(t,/Tabung untuk ruangan ini ada di Ruang Server/);await buka2({tabung:1},'equip');await T.click('[data-a=eqmore]');t=await teks(T);assert.match(t,/Annunciator/);assert.doesNotMatch(t,/Selector Valve/)}
// Panel Event History: satu per panel
const ev=o=>T.evaluate(o=>{const v=__itm.DB.visits[0],[a,b]=v.areas,P='Addressable Systems';a.sys={...a.sys,pnl:P};b.sys={...b.sys,pnl:P};a.eq={...a.eq,A1:1};b.eq=o.kosong?undefined:{A3:1,...(o.panel?{A1:1}:{})};v.lamp={ev:{[a.id]:[{id:'f:a',n:'a.pdf',pg:1}],...(o.file?{[b.id]:[{id:'f:b',n:'b.pdf',pg:1}]}:{})}};
 return [lampRows(v).filter(r=>r[0].startsWith('ev:')).map(r=>r[1]),lampAtt(v).filter(r=>r.role==='history').map(r=>r.title)]},o);
{const n=await T.evaluate(()=>__itm.DB.visits[0].areas.map(a=>a.name)),R=l=>l.map(x=>'Panel Event History · '+x);
 assert.deepEqual(await ev({}),[['Panel Event History'],['Panel Event History']]);assert.deepEqual(await ev({panel:1}),[R(n),['Panel Event History - '+n[0]]]);
 assert.deepEqual((await ev({kosong:1}))[0],R(n),'equipment belum diisi: tetap ditanya');assert.deepEqual(await ev({file:1}),[R(n),n.map(x=>'Panel Event History - '+x)],'yang sudah diunggah tetap tampil')}
assert.deepEqual(errs,[]);console.log('Equipment Admin: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
