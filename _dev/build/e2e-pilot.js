// Uji tabung pilot: pilot N2 dicek pressure gauge-nya (V:E14) dan tidak ditimbang, pilot CO2 tetap ditimbang, stamping pilot ikut dicatat. Data contoh.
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
const ar=f=>T.evaluate(`(()=>{const v=__itm.DB.visits[0],a=v.areas[0];return (${f})(a,v)})()`);
const shot=async(n,sel)=>{if(process.env.SHOT){await T.waitForTimeout(3200);await T.locator(sel).first().screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
await ar(`(a,v)=>{v.weighing=true;Object.assign(a,{eq:{A1:1,B1:2,B2:2},eqOk:true,agent:'FM-200'});ensureWeigh(a);a.weigh.forEach((w,i)=>w.now=['80','81','6','7'][i]);Object.assign(__itm.S,{vid:v.id,aid:a.id})}`);
const jml=()=>ar(`(a,v)=>({w:wgh(a).map(x=>x[1]),e14:secsOf(a).some(s=>s.items.some(i=>i.k==='E14')),kos:missing(v).some(m=>/pilot belum dipilih/.test(m.t)),W:areaSteps(a).includes('W')})`);
// belum dipilih: masih ditimbang seperti sebelumnya, tapi diminta dipilih
assert.deepEqual(await jml(),{w:[0,1,2,3],e14:false,kos:true,W:true});
await T.evaluate(()=>go('equip'));const pilih=async(i,g)=>{await T.locator(`[data-a=pilg][data-i="${i}"][data-v=${g}]`).click();await T.waitForTimeout(80)};
assert.equal(await T.locator('[data-a=pilg]').count(),4);for(const[k,x]of [['a:0','A001'],['a:1','A002'],['p:0','P001'],['p:1','P002']])await T.fill(`[data-csn="${k}"]`,x);
await pilih(0,'N2');assert.deepEqual(await jml(),{w:[0,1,3],e14:true,kos:true,W:true});await pilih(1,'CO2');assert.deepEqual(await jml(),{w:[0,1,3],e14:true,kos:false,W:true});await shot('pilot-daftar','.card:has(#cyln)');
// Cylinder Weighing: pilot N2 hilang, nomor & data tabung lain tidak bergeser
await act(T,'weigh');await T.waitForSelector('[data-wsn]');assert.deepEqual(await T.locator('[data-wsn]').evaluateAll(l=>l.map(x=>x.value)),['A001','A002','P002']);assert.match(await T.locator('main').innerText(),/3 tabung[\s\S]*Tabung 4\s+Tabung pilot CO2/);
await T.fill('[data-w="3"]','7,5');await T.locator('[data-w="3"]').blur();assert.deepEqual(await ar('a=>a.weigh.map(w=>w.now)'),['80','81','6','7.5']);
// Pressure Gauge Pilot Cylinder: angka & foto wajib per pilot N2
await act(T,'opens',{k:'V',s:'G3'});await T.waitForSelector('#it-E14');assert.equal(await T.locator('#it-E14 [data-pb]').count(),1);assert.equal(await T.locator('#it-E14 [data-csn]').inputValue(),'P001');
const kur=k=>ar(`a=>{const m=itemMissing(a,'V',{k:'${k}'});return [m.includes('nilai'),m.pm||0]}`);await T.click('[data-a=st][data-key="V:E14"][data-v=ok]');assert.deepEqual(await kur('E14'),[true,1]);
await T.fill('[data-pb=P1]','102,5');await T.locator('[data-pb=P1]').blur();assert.deepEqual(await kur('E14'),[false,1]);
const jpg=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64'),foto=async(k,x)=>{await T.setInputFiles(`[data-ph="V:${k}"][data-slot=${x}]`,{name:'g.png',mimeType:'image/png',buffer:jpg});await T.waitForFunction(([k,x])=>((__itm.DB.visits[0].areas[0].res['V:'+k].phs||{})[x]||[]).length,[k,x])};
await shot('pilot-gauge','#it-E14');await foto('E14','P1');assert.deepEqual(await kur('E14'),[false,0]);
// stamping: pilot ikut dicatat tapi tidak wajib; hydrotest lewat = Fail
await T.click('[data-a=st][data-key="V:E3"][data-v=ok]');assert.equal(await T.locator('#it-E3 [data-cyl=mfg]').count(),4);const cyl=async(k,n,x)=>{await T.fill(`#it-E3 [data-cyl=${k}][data-n="${n}"]`,x);await T.locator(`#it-E3 [data-cyl=${k}][data-n="${n}"]`).blur();await T.waitForTimeout(100)};
await cyl('mfg',0,'012024');await cyl('mfg',1,'022024');assert.deepEqual(await kur('E3'),[false,2]);await foto('E3','L1');await foto('E3','L2');assert.deepEqual(await kur('E3'),[false,0]);
await cyl('mfg',2,'032024');assert.equal(await ar('a=>a.cyls.p[0].mfg'),'03/2024');assert.equal(await ar("a=>a.res['V:E3'].s"),'ok');await foto('E3','P1');await shot('pilot-stamping','#it-E3');
await cyl('mfg',3,'052018');assert.equal(await ar("a=>a.res['V:E3'].s"),'bad');assert.match(await ar('(a,v)=>recText(findings(v).find(f=>f.k==="E3"))'),/S\/N P002\.$/);await cyl('ht',3,'062025');assert.equal(await ar("a=>a.res['V:E3'].s"),'ok');
// Form Checklist & Report
const R=await ar(`(a,v)=>{const e=engData(v).enclosures[0],d=document.createElement('div');d.innerHTML=[].concat(docForm(v)).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('');const t=d.textContent;return {w:e.weighing.rows.length,g:e.vGroups.flatMap(s=>s.items).find(i=>i.k==='E14'),cap:e.photos.map(p=>p.caption),ff:/Pressure Gauge Pilot Cylinder/i.test(t),jenis:/Pilot N2/.test(t)&&/Pilot CO2/.test(t),q:e.cyl.reduce((n,c)=>n+c.qty,0),n:e.cyl.length,sn:e.sn,foto:ffFoto(a).flatMap(g=>g.items).filter(x=>/Gauge/.test(x.cap))}}`);
assert.equal(R.w,3);assert.equal(R.g.v,'102,5 bar');assert(R.ff&&R.jenis);assert(R.cap.includes('Pressure Gauge Pilot 1, S/N P001')&&R.cap.includes('Stamping Pilot 1, S/N P001'),R.cap.join('|'));assert.equal(R.q,2);assert.equal(R.n,4);assert.deepEqual(R.sn,['A001','A002']);assert.equal(R.foto[0].val,'102,5 bar');
// semua pilot N2 dan tanpa tabung lain: langkah Cylinder Weighing hilang
await ar("a=>{a.eq.B1=0;a.cyls.a=[];a.weigh=a.weigh.slice(2);a.cyls.p[1].g='N2'}");assert.deepEqual(await jml(),{w:[],e14:true,kos:false,W:false});await ar("a=>{a.eq.B1=2;a.cyls.a=[{sn:'A001'},{sn:'A002'}];a.weigh=[{ph:[]},{ph:[]},...a.weigh];a.cyls.p[1].g='CO2';cylSync(a)}");
// visit yang sudah dikirim tanpa jenis pilot: tetap seperti dulu
assert.deepEqual(await ar(`(a,v)=>{const g=JSON.stringify(a.cyls);a.cyls.p=[{sn:'P001'},{sn:'P002'}];v.status='submitted';const o=[wgh(a).length,pilN2(a).length,stAll(a).length,missing(v).some(m=>/pilot/.test(m.t))];a.cyls=JSON.parse(g);v.status='progress';return o}`),[4,0,2,false]);
// visit berikutnya: jenis, serial, stamping terbawa; tekanan dibaca ulang
const C=await ar(`(a,v)=>{const n={id:'x2',client:v.client,site:v.site,start:'2027-06-01',status:'progress',areas:[{id:'x2a',name:a.name,agent:'FM-200',eq:null,res:{},weigh:[],extra:[],br:{}}]};__itm.DB.visits.push(n);carryAreas(n);const b=n.areas[0],o={p:b.cyls.p.map(c=>[c.sn,c.g,c.mfg]),w:wgh(b).length,r:b.res['V:E14']};__itm.DB.visits.pop();return JSON.parse(JSON.stringify(o))}`);
assert.deepEqual(C,{p:[['P001','N2','03/2024'],['P002','CO2','05/2018']],w:3});
assert.deepEqual(errs,[]);console.log('Tabung pilot: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
