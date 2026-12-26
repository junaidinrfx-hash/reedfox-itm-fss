// Uji stamping tabung (E3): hydrotest lewat jatuh tempo 5 tahun pada tanggal visit = Fail otomatis; belum lewat = dipilih teknisi. Data contoh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const doc=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const act=(p,a,d={})=>p.evaluate(([a,d])=>{const x=document.createElement('button');x.dataset.a=a;Object.assign(x.dataset,d);document.querySelector('#app').appendChild(x);x.click()},[a,d]);
const RM='Sudah melewati jadwal Hydrotest';
const A=await mk(1366,800),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Uji Coba');await A.fill('[data-np=site]','Gedung Uji');await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);
await T.evaluate(()=>{const v=__itm.DB.visits[0],a=v.areas[0];Object.assign(a,{eq:{A1:1,B1:1},eqOk:true,agent:'Novec-1230'});Object.assign(__itm.S,{vid:v.id,aid:a.id})});
const buka=()=>act(T,'opens',{k:'V',s:'G3'}),e3=(p=T)=>p.evaluate(()=>{const r=__itm.DB.visits[0].areas[0].res['V:E3']||{};return {s:r.s||'',rm:r.rm||'',auto:!!r.auto}});
const isi=async(k,x)=>{await T.fill(`[data-cyl=${k}]`,x);await T.locator(`[data-cyl=${k}]`).blur()},tap=v=>T.click(`[data-a=st][data-key="V:E3"][data-v=${v}]`),sama=async(s,rm,auto,m)=>assert.deepEqual(await e3(),{s,rm,auto},m);
const shot=async(p,n,sel)=>{if(process.env.SHOT){await T.waitForTimeout(3200);await p.locator(sel).first().screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
await buka();await T.waitForSelector('#it-E3');
// Pass dulu, lalu tahun produksi yang sudah lewat 5 tahun: jadi Fail, masuk Findings
await tap('ok');await sama('ok','',false,'Pass manual');await isi('mfg','072019');await sama('bad',RM,true,'lewat = Fail');
await T.waitForFunction(()=>document.querySelector('#it-E3 .s-bad.on')&&/sudah lewat jatuh tempo \(07\/2024\)/.test(document.querySelector('#it-E3').innerText)&&/Status otomatis dari tanggal hydrotest/.test(document.querySelector('#it-E3').innerText));
assert.equal(await T.evaluate(()=>findings(__itm.DB.visits[0]).filter(f=>f.k==='E3').length),1);await shot(T,'hydro-fail','#it-E3');
// Pass dan N/A ditolak selama tanggalnya lewat
for(const v of ['ok','na']){await tap(v);await sama('bad',RM,true,v+' ditolak')}
// hydrotest terakhir masih berlaku: kembali ke pilihan semula; tepat di bulan jatuh tempo belum lewat; sebulan kemudian lewat
await isi('ht','062023');await sama('ok','',false,'kembali Pass');await isi('ht','122021');await sama('ok','',false,'bulan jatuh tempo');await isi('ht','112021');await sama('bad',RM,true,'lewat sebulan');await isi('ht','');await sama('bad',RM,true,'belum pernah hydrotest');
await isi('mfg','012024');await sama('ok','',false,'tahun diperbaiki');
// belum lewat: pilihan teknisi bebas, tidak diisi otomatis
await tap('ok');await sama('','',false,'dilepas');await isi('mfg','022024');await sama('','',false,'tidak otomatis Pass');await tap('bad');await sama('bad','',false,'Fail manual');
await T.fill('#rm-E3','Stamping tidak terbaca jelas');await T.locator('#rm-E3').blur();await isi('mfg','072019');await sama('bad','Stamping tidak terbaca jelas',false,'alasan sendiri tetap');
// data lama Pass tetapi sudah lewat: jadi Fail saat bagiannya dibuka dan saat Final Check; N/A lama beralasan dibiarkan
const lama=(p,s,rm='')=>p.evaluate(([s,rm])=>{const v=__itm.DB.visits[0];v.areas[0].cyl={mfg:'07/2019',ht:''};v.areas[0].res['V:E3']={s,rm,ph:[]};__itm.SYNC.mark(v.id)},[s,rm]);
await lama(T,'ok');await buka();await T.waitForSelector('#it-E3');await sama('bad',RM,true,'dibuka lagi');
await lama(T,'na','Tabung tidak dapat diakses');await buka();await sama('na','Tabung tidak dapat diakses',false,'N/A lama');
await lama(T,'ok');await T.evaluate(()=>go('final'));await sama('bad',RM,true,'Final Check');
// laporan lama yang sudah dikirim: jadi Fail saat Admin membukanya, tersimpan ke server, Form Checklist FAIL
await lama(T,'ok');await T.evaluate(()=>{const v=__itm.DB.visits[0];v.status='submitted';__itm.SYNC.mark(v.id);__itm.SYNC.flush()});await until(s=>s.status==='submitted'&&s.areas[0].res['V:E3'].s==='ok','submitted');
await A.waitForFunction(()=>__itm.DB.visits[0].status==='submitted',null,{timeout:40000});await act(A,'review',{id:await A.evaluate(()=>__itm.DB.visits[0].id)});assert.deepEqual(await e3(A),{s:'bad',rm:RM,auto:true});await until(s=>s.areas[0].res['V:E3'].s==='bad','tersimpan');
const baris=await A.evaluate(()=>{const d=document.createElement('div');d.innerHTML=[].concat(docForm(__itm.DB.visits[0])).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('');const r=[...d.querySelectorAll('tr')].find(r=>/Segera lakukan Hydrotest/.test(r.textContent));return r&&[...r.cells].map(c=>c.querySelector('svg,.on')?'X':c.textContent.trim())});assert.equal(baris[2],'Mfg. 07/2019');assert.deepEqual([!!baris[3],!!baris[4],!!baris[5]],[false,true,false],'kolom FAIL dicentang');assert.equal(baris[6],'Segera lakukan Hydrotest');
// laporan terbit terkunci: tidak diubah
await A.evaluate(()=>{const v=__itm.DB.visits[0];v.status='issued';v.areas[0].res['V:E3']={s:'ok'};__itm.SYNC.mark(v.id)});await act(A,'review',{id:await A.evaluate(()=>__itm.DB.visits[0].id)});assert.equal((await e3(A)).s,'ok');
assert.deepEqual(errs,[]);console.log('Hydrotest: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
