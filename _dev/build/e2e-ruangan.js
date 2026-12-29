// Uji Tambah Ruangan (Admin) pada visit yang sudah ada, termasuk visit terkunci yang ruangannya kosong.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099, jalankan ulang dulu). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const fs=require('fs');const U='http://localhost:8099/';
(async()=>{
// server: ruangan baru dari Admin tetap ada walau HP teknisi mengirim versi lama
const src=fs.readFileSync(require('path').join(__dirname,'../server/App2.gs'),'utf8'),gs=['a2KeepEq_','a2KeepNewer_'].map(n=>src.match(new RegExp('function '+n+'[\\s\\S]*?\\n}\\n'))[0]).join('');const keep=new Function(gs+'return a2KeepNewer_')();
const doc={areas:[{id:'a0',res:{x:{s:'ok'}}}]};keep({areas:[{id:'a0',res:{}},{id:'a1',name:'Baru',res:{}}]},doc);assert.deepEqual(doc.areas.map(a=>a.id),['a0','a1']);assert.equal(doc.areas[0].res.x.s,'ok');
const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const st=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await st();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/'+n+'.png'})};
const A=await mk(1280,860),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Uji Coba');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(s=>s.areas.length===1,'proyek');
const set=(status,empty)=>A.evaluate(([s,e])=>{const v=__itm.DB.visits[0];v.status=s;if(e)v.areas=[];v.finish='2026-01-09';__itm.SYNC.mark(v.id);Object.assign(__itm.S,{vid:v.id,view:'ahome'});__itm.SYNC.flush()},[status,empty]);
const review=async()=>{await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.id=__itm.DB.visits[0].id;document.querySelector('#app').appendChild(x);x.click()});await A.waitForFunction(()=>__itm.S.view==='review')};
// 1 visit berjalan: nama kosong & nama sama ditolak, lalu 1 ruangan ditambah
await review();await A.click('[data-a=aradd]');await A.click('[data-a=araddok]');assert.equal((await A.evaluate(()=>__itm.DB.visits[0].areas.length)),1);
await A.fill('[data-nar="0:n"]',' ruang  SERVER ');await A.click('[data-a=araddok]');assert.equal((await A.evaluate(()=>__itm.DB.visits[0].areas.length)),1);
await A.fill('[data-nar="0:n"]','Ruang UPS');await A.selectOption('[data-nar="0:g"]','CO2');await A.click('[data-a=araddok]');
let s=await until(s=>s.areas.length===2,'tambah saat berjalan');assert.equal(s.areas[1].name,'Ruang UPS');assert.equal(s.areas[1].agent,'CO2');assert.equal(s.status,'progress');
// 2 submitted dengan ruangan: status tidak berubah
await set('submitted');await review();await A.click('[data-a=tab][data-v=sum]');await A.click('[data-a=aradd]');await A.fill('[data-nar="0:n"]','Ruang Arsip');await A.click('[data-a=araddok]');s=await until(s=>s.areas.length===3,'tambah saat submitted');assert.equal(s.status,'submitted');assert.equal(new Set(s.areas.map(a=>a.id)).size,3);
// 3 terbit dengan ruangan: tombol tidak ada
await set('issued');await review();await A.click('[data-a=tab][data-v=sum]');assert.equal(await A.locator('[data-a=aradd]').count(),0);
// 4 terkunci dan kosong: tambah 2 ruangan, terbuka lagi untuk teknisi
for(const lock of ['submitted','issued']){await set(lock,true);await until(s=>s.status===lock&&!s.areas.length,'kosong '+lock);await review();await shot(A,'1-visit-kosong');
await A.click('[data-a=aradd]');await A.fill('[data-nar="0:n"]','Ruang Server');await A.click('[data-a=arrow]');await A.fill('[data-nar="1:n"]','Ruang Baterai');assert.equal(await A.inputValue('[data-nst]'),await A.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}));await A.fill('[data-nst]','2026-02-03');assert.equal(await A.inputValue('[data-nar="0:n"]'),'Ruang Server');await shot(A,'2-isi-ruangan');
await A.click('[data-a=araddok]');s=await until(s=>s.areas.length===2,'tambah '+lock);assert.equal(s.status,'progress');assert.equal(s.finish,'');assert.equal(s.start,'2026-02-03');await A.waitForTimeout(300);await shot(A,'3-setelah-disimpan')}
// 5 visit kosong yang statusnya In Progress (kasus nyata): bisa dibuka dari tab Equipment, lalu equipment diisi Admin
await set('progress',true);await until(s=>s.status==='progress'&&!s.areas.length,'kosong progress');await review();await shot(A,'6-kosong-progress');await A.click('[data-a=tab][data-v=eq]');await A.click('[data-a=aradd]');await A.fill('[data-nar="0:n"]','Ruang Server');await A.click('[data-a=arrow]');await A.fill('[data-nar="1:n"]','Ruang Baterai');await shot(A,'7-isi-progress');await A.click('[data-a=araddok]');
await A.locator('[data-a=eqadm]').first().click();await A.click('[data-a=eqi][data-k=A1]');await A.click('[data-a=eqsave]');s=await until(s=>s.areas.length===2&&s.areas[0].eq,'isi ulang');assert.equal(s.finish,'');assert.equal(s.areas[0].eqAdm,1);await A.click('[data-a=tab][data-v=sum]');
await A.setViewportSize({width:390,height:844});await A.waitForTimeout(200);await A.click('[data-a=aradd]');assert(await A.evaluate(()=>{const e=document.querySelector('.sheet');return e.scrollWidth<=e.clientWidth}));await shot(A,'4-admin-ponsel');
// 6 teknisi bisa membuka dan mengisi, tanpa tombol tambah
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);await T.evaluate(()=>{const x=document.createElement('button');x.dataset.a='openv';x.dataset.id=__itm.DB.visits[0].id;document.querySelector('#app').appendChild(x);x.click()});
await T.waitForSelector('[data-a=opena]');assert.equal(await T.locator('main [data-a=opena]').count(),2);assert.equal(await T.locator('[data-a=aradd]').count(),0);await shot(T,'5-teknisi');
await T.locator('main [data-a=opena]').first().click();await T.waitForFunction(()=>__itm.S.view==='area');assert.equal(await T.locator('[data-a=arename]').count(),1);
assert.deepEqual(errs,[]);console.log('Tambah Ruangan: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
