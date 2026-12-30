// Uji pilihan "Visit yang mau diisi sekarang" saat Admin membuat proyek yang kontraknya sudah berjalan.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const fs=require('fs');const path=require('path');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const docs=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs);
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await docs();if(f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const mk=async(w,h)=>{const p=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2})).newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const A=await mk(1190,900),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
const awal=async(client)=>{await A.click('[data-a=newproj]');await A.fill('[data-np=client]',client);await A.fill('[data-np=site]','Gedung '+client);await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji')};
const jadi=async()=>{await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]')};
const opsi=()=>A.locator('[data-np=no] option').allInnerTexts();
// bawaan: visit 1
await awal('Satu');assert.equal(await A.inputValue('[data-np=no]'),'1');assert.deepEqual(await opsi(),[1,2,3,4].map(i=>`Visit ${i} dari 4`));assert.equal(await A.locator('[data-nplama]').count(),0);await jadi();
let d=(await until(s=>s.length===1,'proyek 1'))[0];assert.equal(d.no,1);assert.equal(d.of,4);assert.equal(!!d.weighing,false);
// kontrak sudah berjalan: visit 4 dari 4, puff ikut jadwal
await awal('Dua');await A.selectOption('[data-np=no]','4');assert.match(await A.locator('tr:has-text("Sekarang")').innerText(),/Visit 4/);assert.equal(await A.locator('[data-nplam]').count(),3);
if(process.env.SHOT){await A.evaluate(()=>document.activeElement.blur());await A.setViewportSize({width:1190,height:1000});await A.screenshot({path:process.env.SHOT+'/visit.png'});await A.setViewportSize({width:390,height:844});await A.screenshot({path:process.env.SHOT+'/visit-hp.png'});assert(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await A.setViewportSize({width:1190,height:900})}
// ganti jumlah visit: nomor tidak boleh melewati total, nama tim tidak hilang
await A.selectOption('[data-np=per]','2');assert.equal(await A.inputValue('[data-np=no]'),'2');assert.equal(await A.inputValue('[data-tm="np:0:n"]'),'Lead Uji');
await A.selectOption('[data-np=yr]','2');assert.equal((await opsi()).length,4);await A.selectOption('[data-np=no]','4');await A.fill('[data-np=start]','');await A.click('[data-a=npnext]');assert.equal(await A.evaluate(()=>__itm.S.np.step),1,'tanggal wajib');await A.fill('[data-np=start]','2026-06-10');await jadi();await A.click('.snav [data-v=ahome]');
d=(await until(s=>s.length===2,'proyek 2')).find(x=>x.client==='DUA');d=(await until(s=>s.some(x=>x.client==='DUA'&&x.status==='progress'),'mulai')).find(x=>x.client==='DUA');assert.equal(d.no,4);assert.equal(d.of,4);assert.equal(d.yr,2);assert.equal(!!d.puff,true);assert.equal(!!d.weighing,false);assert.equal(d.plan.length,4);
// visit berikutnya di lokasi yang sama: MOP, sertifikat, SLD SPK ikut tanpa unggah ulang (file sama); Panel Event History & BAST tidak; klien lain tidak
await A.evaluate(()=>{const v=__itm.DB.visits.find(x=>x.client==='DUA');v.lamp={spk:[{id:'f:K',n:'spk.pdf',pg:1}],mop:[{id:'f:M',n:'mop.pdf',pg:2}],cal:[{id:'f:C1',n:'c1.pdf',pg:1},{id:'f:C2',n:'c2.pdf',pg:1}],sld:[{id:'f:S',n:'sld.pdf',pg:1}],ev:{x:[{id:'f:E',n:'ev.pdf',pg:1}]},bast:[{id:'f:B',n:'bast.pdf',pg:1}],ttd:[{id:'f:T',n:'t.pdf',pg:1}]};__itm.SYNC.mark(v.id);__itm.SYNC.flush()});await until(s=>s.some(x=>x.lamp),'lampiran');
{const n0=Object.keys(JSON.parse(await (await fetch(U+'__state')).text()).photos).length;await awal('Dua');await jadi();const v2=(await until(s=>s.length===3,'visit berikutnya')).find(x=>x.client==='DUA'&&!(x.lamp||{}).bast);assert.deepEqual(v2.lamp,{spk:[{id:'f:K',n:'spk.pdf',pg:1,dr:4}],mop:[{id:'f:M',n:'mop.pdf',pg:2,dr:4}],cal:[{id:'f:C1',n:'c1.pdf',pg:1,dr:4},{id:'f:C2',n:'c2.pdf',pg:1,dr:4}],sld:[{id:'f:S',n:'sld.pdf',pg:1,dr:4}]});assert.equal(Object.keys(JSON.parse(await (await fetch(U+'__state')).text()).photos).length,n0,'tanpa salinan');
await awal('Tiga');await jadi();assert(!(await until(s=>s.length===4,'klien lain')).find(x=>x.client==='TIGA').lamp);
// hapus di visit baru tidak mengubah visit lama
await A.evaluate(()=>{const f=__itm.DB.visits.filter(x=>x.client==='DUA'),n=f.find(x=>!x.lamp.bast);n.lamp.mop.splice(0,1);if(f.find(x=>x.lamp.bast).lamp.mop.length!==1)throw new Error('visit lama berubah');__itm.DB.visits=__itm.DB.visits.filter(x=>x!==n&&x.client!=='Tiga');delete f.find(x=>x.lamp.bast).lamp})}
// teknisi melihat nomor dan kegiatan yang benar
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===4);assert.match(await T.evaluate(()=>{const v=__itm.DB.visits.find(x=>x.client==='DUA'&&x.no===4);__itm.S.vid=v.id;return `${v.no} dari ${v.of} ${v.puff}`}),/4 dari 4 true/);
// Report & Form Checklist
const baca=async f=>require('child_process').execFileSync('pdftotext',['-layout',f,'-']).toString().replace(/\s+/g,' ');
await A.evaluate(()=>{__itm.S.vid=__itm.DB.visits.find(x=>x.client==='DUA').id;const x=document.createElement('button');x.dataset.a='odoc';x.dataset.v='report';document.querySelector('#app').appendChild(x);x.click()});
await A.waitForSelector('[data-rpdf] iframe, [data-rpdf] .rpst:not(:has(.spin))',{timeout:60000});assert(await A.locator('[data-rpdf] iframe').count(),await A.locator('[data-rpdf]').innerText());
const u=await A.evaluate(async()=>{const r=new Uint8Array(await (await fetch(document.querySelector('[data-rpdf] iframe').src)).arrayBuffer());let s='';for(let i=0;i<r.length;i+=32768)s+=String.fromCharCode.apply(null,r.subarray(i,i+32768));return btoa(s)});
const f=path.join(process.env.SHOT||require('os').tmpdir(),'visit4.pdf');fs.writeFileSync(f,Buffer.from(u,'base64'));const t=await baca(f);assert.match(t,/4 OF 4/i);assert.match(t,/PRESSURE & PUFF TEST/i);
assert.deepEqual(errs,[]);console.log('Visit sekarang: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
