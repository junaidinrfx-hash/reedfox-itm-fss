// Uji item "Unduh Panel Event History" (F:R3, System Restoration): tampil untuk panel Addressable, hilang untuk panel Conventional. Data contoh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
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
await T.evaluate(()=>{const v=__itm.DB.visits[0],a=v.areas[0];Object.assign(a,{eq:{A1:1,B1:1},eqOk:true,agent:'Novec-1230'});Object.assign(__itm.S,{vid:v.id,aid:a.id})});
const jenis=x=>T.evaluate(x=>{const v=__itm.DB.visits[0],a=v.areas[0];a.sys={...(a.sys||{}),pnl:x}},x),buka=async()=>{await act(T,'opens',{k:'F',s:'R'});await T.waitForSelector('#it-R1')},ada=()=>T.locator('#it-R3').count();
const shot=async n=>{if(process.env.SHOT){await T.waitForTimeout(400);await T.screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
// jenis panel belum diisi atau Addressable: ditanya, dengan nama baru
await jenis('');await buka();assert.equal(await ada(),1);await jenis('Addressable Systems');await buka();assert.equal(await ada(),1);assert.match(await T.locator('#it-R3').innerText(),/^Unduh Panel Event History/);
for(const k of ['R1','R3','R2'])await T.click(`[data-a=st][data-key="F:${k}"][data-v=ok]`);await shot('evh-addressable');
const kurang=()=>T.evaluate(()=>secsOf(__itm.DB.visits[0].areas[0]).find(s=>s.kind==='F'&&s.sec==='R').items.map(i=>i.k).join());assert.equal(await kurang(),'R1,R3,R2');
// Conventional (nama lama maupun baru): hilang dari layar, hitungan, dan dokumen, walau sudah pernah diisi
await T.evaluate(()=>{const r=__itm.DB.visits[0].areas[0].res['F:R3'];r.s='bad';r.rm='Contoh';r.ph=['demo']});
const form=p=>p.evaluate(()=>{const d=document.createElement('div');d.innerHTML=[].concat(docForm(__itm.DB.visits[0])).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('');return [...d.querySelectorAll('td')].some(c=>c.textContent.trim()==='Unduh Panel Event History')}),temuan=()=>T.evaluate(()=>findings(__itm.DB.visits[0]).filter(f=>f.k==='R3').length);
assert.equal(await form(T),true);assert.equal(await temuan(),1);
for(const x of ['Conventional','Conventional Systems']){await jenis(x);await buka();assert.equal(await ada(),0,x);assert.equal(await kurang(),'R1,R2');assert.equal(await form(T),false);assert.equal(await temuan(),0)}await shot('evh-conventional');
// foto lamanya juga tidak tampil di tab Foto Admin
await T.evaluate(()=>{const v=__itm.DB.visits[0];v.status='submitted';__itm.SYNC.mark(v.id);__itm.SYNC.flush()});await until(s=>s.status==='submitted','submitted');await A.waitForFunction(()=>__itm.DB.visits[0].status==='submitted',null,{timeout:40000});
await act(A,'review',{id:await A.evaluate(()=>__itm.DB.visits[0].id)});await A.click('[data-a=tab][data-v=photo]');const lab=()=>A.evaluate(()=>__itm.S.phl.map(x=>x.t).join());assert(!/R3|Event History/.test(await lab()),await lab());
// jenis dikoreksi jadi Addressable: isian lama kembali; Conventional tetap tanpa item ini setelah Report difinalkan
const aj=x=>A.evaluate(x=>{Object.assign(__itm.DB.visits[0],x.v||{});__itm.DB.visits[0].areas[0].sys.pnl=x.p;go('review',{tab:'photo'})},x);
await aj({p:'Addressable Systems'});assert.match(await lab(),/Unduh Panel Event History/);await aj({p:'Conventional Systems',v:{status:'issued'}});assert.equal(await form(A),false,'terbit');assert(!/Event History/.test(await lab()));
assert.deepEqual(errs,[]);console.log('Panel Event History: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
