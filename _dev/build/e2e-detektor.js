// Uji Detector Response Time: Pass/Fail & Remarks otomatis dari detiknya (maks. 10 detik). Data contoh.
// Pakai seperti e2e.js. SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const doc=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const act=(p,a,d={})=>p.evaluate(([a,d])=>{const x=document.createElement('button');x.dataset.a=a;Object.assign(x.dataset,d);document.querySelector('#app').appendChild(x);x.click()},[a,d]);
const A=await mk(1366,800),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT UJI COBA');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);
const ar=f=>T.evaluate(`(()=>{const v=__itm.DB.visits[0],a=v.areas[0];return (${f})(a,v)})()`);
const shot=async(n,sel)=>{if(process.env.SHOT){await T.waitForTimeout(3200);await T.locator(sel).first().screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
await ar(`(a,v)=>{v.rtest=true;Object.assign(a,{eq:{A1:1,A3:3},eqOk:true});Object.assign(__itm.S,{vid:v.id,aid:a.id})}`);
const r=n=>ar(`a=>{const r=a.res['F:T${n}']||{};return [r.s||'',!!r.auto,r.rm||'',r.v||'']}`),isi=async(n,x)=>{await T.fill(`[data-val="F:T${n}"]`,x);await T.locator(`[data-val="F:T${n}"]`).blur();await T.waitForTimeout(150)},st=async(n,v)=>{await T.click(`[data-a=st][data-key="F:T${n}"][data-v=${v}]`);await T.waitForTimeout(80)};
await act(T,'opens',{k:'F',s:'T'});await T.waitForSelector('#it-T1');
// angka menentukan status & Remarks
await isi(1,'10,80');assert.deepEqual(await r(1),['bad',true,'Respons lebih dari 10 detik','10.80']);assert.match(await T.locator('#it-T1').innerText(),/otomatis Fail/);assert.equal(await T.locator('#rm-T1').inputValue(),'Respons lebih dari 10 detik');
await isi(2,'9,95');assert.deepEqual(await r(2),['ok',true,'','9.95']);await shot('detektor','main');
await isi(3,'10');assert.equal((await r(3))[0],'ok');await isi(3,'10,01');assert.equal((await r(3))[0],'bad');await isi(3,'14');assert.equal((await r(3))[2],'Respons lebih dari 10 detik');
// tombol tidak bisa melawan angkanya
await st(1,'ok');assert.equal((await r(1))[0],'bad');await st(2,'bad');assert.equal((await r(2))[0],'ok');
// Remarks yang diketik sendiri tetap; hasil AI dari teks otomatis ikut angka baru
await T.fill('#rm-T1','Detektor kotor');await T.locator('#rm-T1').blur();await isi(1,'12');assert.equal((await r(1))[2],'Detektor kotor');
await ar("a=>{const r=a.res['F:T3'];r.rm0=r.rm;r.rm='Respons detektor lambat 14 detik';r.aiOut=r.rm}");await isi(3,'15');assert.equal((await r(3))[2],'Respons lebih dari 10 detik');
await isi(1,'8');assert.deepEqual(await r(1),['ok',true,'','8']);
// angka dikosongkan: status kosong lagi, N/A bisa dipilih
await isi(2,'');assert.deepEqual(await r(2),['',false,'','']);await st(2,'na');assert.equal((await r(2))[0],'na');
// data yang sudah terlanjur diisi (Fail tanpa Remarks) terisi saat bagian dibuka; visit yang sudah dikirim tidak berubah
await ar("a=>{a.res['F:T1']={s:'bad',v:'10.80'}}");await act(T,'opens',{k:'F',s:'T'});await T.waitForTimeout(150);assert.equal((await r(1))[2],'Respons lebih dari 10 detik');
assert.equal(await ar("(a,v)=>{a.res['F:T1']={s:'ok',v:'12'};v.status='submitted';const u=dtSync(a,'F:T1');v.status='progress';return [u,a.res['F:T1'].s].join()}"),'false,ok');
assert.deepEqual(errs,[]);console.log('Detector response time: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
