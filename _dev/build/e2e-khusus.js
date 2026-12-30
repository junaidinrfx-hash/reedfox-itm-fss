// Uji visit khusus Admin: disembunyikan dari HP teknisi, diisi dan diselesaikan Admin sampai terbit.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const docs=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs);
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=(await docs()).find(x=>x.client==='PT KHUSUS');if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const mk=async(w,h)=>{const p=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2})).newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const shot=async(p,n)=>{if(process.env.SHOT){await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.waitForTimeout(300);await p.screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
const isi=p=>p.locator('#app').innerText();
const A=await mk(1190,1000),T=await mk(390,844);let tanya=[];A.on('dialog',d=>{tanya.push(d.message());d.accept()});await A.goto(U);await pin(A,'8888');
const proyek=async(c,s)=>{await A.click('[data-a=newproj]');await A.fill('[data-np=client]',c);await A.fill('[data-np=site]',s);await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]')};
await proyek('PT BIASA','Gedung Biasa');await proyek('PT KHUSUS','Gedung Khusus');await until(()=>true,'proyek');
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===2);
const lihat=async()=>{const o=[];for(const v of ['home','jadwal','akun']){await T.evaluate(v=>{const x=document.createElement('button');x.dataset.a='nav';x.dataset.v=v;document.querySelector('#app').appendChild(x);x.click()},v);o.push((await isi(T)).includes('Gedung Khusus'))}return o};
assert((await lihat()).some(Boolean),'sebelum disembunyikan tampil');
// equipment diisi dulu, lalu disembunyikan: tidak menunggu dicek teknisi
const buka=()=>A.evaluate(()=>{const v=__itm.DB.visits.find(x=>x.client==='PT KHUSUS'),x=document.createElement('button');x.dataset.a='review';x.dataset.id=v.id;document.querySelector('#app').appendChild(x);x.click()});
await buka();const tab=v=>A.click(`[data-a=tab][data-v=${v}]`);await tab('eq');await A.click('[data-a=eqadm]');await A.click('[data-a=eqi][data-k=A1]');await A.click('[data-a=eqsave]');let d=await until(s=>s.areas[0].eq,'equipment');assert.equal(d.areas[0].eqOk,false);
await tab('sum');assert.equal(await A.locator('[data-a=hiddone]').count(),0);await A.click('[data-a=vhid][data-v="1"]');d=await until(s=>s.hid,'sembunyi');assert.equal(d.areas[0].eqOk,true);assert.match(await isi(A),/Khusus Admin/);assert.match(await isi(A),/Diisi oleh Admin/);
await A.fill('[data-vf=finish]','2026-12-27');await A.locator('main').evaluate(e=>e.scrollTop=0);await shot(A,'khusus-review');
// hilang dari semua layar teknisi, visit lain tetap ada
await T.evaluate(()=>__itm.SYNC.pull());await T.waitForFunction(()=>__itm.DB.visits.some(v=>v.hid));assert.deepEqual(await lihat(),[false,false,false]);await T.evaluate(()=>{__itm.S.view='home'});await lihat();
await T.evaluate(()=>{const x=document.createElement('button');x.dataset.a='nav';x.dataset.v='home';document.querySelector('#app').appendChild(x);x.click()});assert.match(await isi(T),/Gedung Biasa/);await shot(T,'khusus-teknisi');
// perubahan yang ditulis server tepat saat HP teknisi menarik data (upd sedikit lebih tua dari tarikan terakhir) tetap sampai
await T.evaluate(async()=>{const v=__itm.DB.visits.find(x=>x.hid);delete v.hid;v._rev--;localStorage.setItem('itm-since',JSON.stringify(v._upd+5000));await __itm.SYNC.pull()});assert(await T.evaluate(()=>__itm.DB.visits.some(v=>v.hid)),'perubahan terlewat');
// salinan lama teknisi tidak memunculkannya lagi
await T.evaluate(async()=>{const v=__itm.DB.visits.find(x=>x.hid);delete v.hid;__itm.SYNC.mark(v.id);await __itm.SYNC.flush()});d=await until(()=>true,'');assert.equal(d.hid,1);
await A.evaluate(()=>__itm.SYNC.pull());
// tampilkan lagi: teknisi wajib mencocokkan equipment
await buka();await A.click('[data-a=vhid][data-v=""]');d=await until(s=>!s.hid,'tampil');assert.equal(d.areas[0].eqOk,false);await A.click('[data-a=vhid][data-v="1"]');await until(s=>s.hid&&s.areas[0].eqOk,'sembunyi lagi');
// Daftar Hadir Klien: Admin menambah, mengubah, menghapus peserta; urutan tim ReedFOX yang berubah tidak menukar isian; teknisi tidak terdampak
await A.click('[data-a=akadd]');await A.keyboard.type('budi contoh');await A.fill('[data-ak="0:j"]','building manager');await A.click('[data-a=akadd]');await A.fill('[data-ak="1:n"]','Sari Contoh');await A.click('[data-a=akadd]');await A.fill('[data-ak="2:n"]','Salah Isi');await A.locator('[data-a=akdel]').nth(2).click();
await A.click('[data-a=tmadd]');await A.locator('[data-tm$=":n"]').last().fill('Teknisi Tambahan');await A.fill('[data-ak="1:j"]','Engineering');await shot(A,'hadir-klien');if(process.env.SHOT)await A.locator('[data-attkl]').screenshot({path:process.env.SHOT+'/hadir-kartu.png'});
d=await until(s=>(s.att||[]).some(a=>a.j==='Engineering'),'hadir klien');assert.deepEqual(d.att.filter(a=>!/ReedFOX$/.test(a.j)).map(a=>[a.n,a.j]),[['Budi Contoh','Building Manager'],['Sari Contoh','Engineering']]);assert(d.att.some(a=>a.n==='Teknisi Tambahan'&&/ReedFOX$/.test(a.j)));
// Admin bisa mengisi, menyelesaikan, membuka lagi, dan menerbitkan
await A.click('[data-a=opena]');await A.waitForFunction(()=>__itm.S.view==='area');await buka();tanya=[];
await A.click('[data-a=hiddone]');assert.match(tanya[0],/belum lengkap/);d=await until(s=>s.status==='submitted','selesai');assert.equal(d.finish,'2026-12-27');
await A.click('[data-a=return]');await until(s=>s.status==='progress','buka lagi');await A.click('[data-a=hiddone]');await until(s=>s.status==='submitted','selesai 2');await A.evaluate(()=>{const v=__itm.DB.visits[0];v.lamp={...(v.lamp||{}),bast:[{id:'f:UJI',n:'BAST.pdf',pg:1}]};__itm.SYNC.mark(v.id)});/* BAST wajib sebelum terbit */assert(await A.locator('[data-a=issue]').isDisabled());await A.evaluate(()=>{const v=__itm.DB.visits[0];for(const a of v.areas){a.eqOk=true;for(const s of __itm.secsOf(a))for(const i of s.items){const k=s.kind+':'+i.k;if(!(a.res[k]||{}).s)a.res[k]={s:'na',rm:'Uji'}}}__itm.S.vid=v.id;__itm.SYNC.mark(v.id);__itm.render();window.__kurang=__itm.missing(v).map(x=>[x.t,x.d])});assert.deepEqual(await A.evaluate(()=>__kurang),[]);await A.click('[data-a=issue]');d=await until(s=>s.status==='issued','terbit');assert.equal(d.hid,1);
await T.evaluate(()=>__itm.SYNC.pull());await T.waitForFunction(()=>__itm.DB.visits.some(v=>v.status==='issued'));assert.deepEqual(await lihat(),[false,false,false]);
await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='go';x.dataset.v='ahome';document.querySelector('#app').appendChild(x);x.click()});assert.match(await isi(A),/Gedung Khusus/);
assert.deepEqual(errs,[]);console.log('Visit khusus Admin: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
