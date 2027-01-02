// Uji inert gas: acuan tekanan di label, pressure gauge per tabung, turun >5% (koreksi suhu ruangan) = Fail otomatis, weighing tetap ada. Data contoh.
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
await ar(`(a,v)=>{v.weighing=true;Object.assign(a,{eq:{A1:1,B1:3},eqOk:true,agent:'IG-541',cyls:{a:[{sn:'A001'},{sn:'A002'},{sn:'A003'}],p:[]}});ensureWeigh(a);Object.assign(__itm.S,{vid:v.id,aid:a.id})}`);
// acuan koreksi suhu: dekat dengan tabel pabrikan (200 bar @15 -> 235 @50, 300 -> 366), tetap di suhu acuannya sendiri
const acu=(P,t0,T,g='IG-541')=>T_(P,t0,T,g),T_=(P,t0,X,g)=>ar(`()=>gAcu({agent:'${g}',lw:{pb:'${P}',pt:'${t0}'}},${X})`);
for(const[p,t0,x,h,tol]of [[200,15,50,235,4],[300,15,50,366,4],[200,15,15,200,.01],[200,21,21,200,.01]]){const g=await acu(p,t0,x);assert(Math.abs(g-h)<=tol,p+'@'+x+' '+g)}
for(const[g,P,t0,X,h]of [['IG-100',200,15,30,214.9],['IG-01',200,15,30,216.2],['IG-55',300,15,30,325.4],['IG-541',150,15,30,161.5],['IG-541',300,15,0,272.5],['IG-541',200,21,30,209.5]]){const y=await acu(P,t0,X,g);assert(Math.abs(y-h)/h<.005,g+' '+y+' vs '+h)}
const kur=k=>ar(`a=>{const m=itemMissing(a,'V',{k:'${k}',m:${k==='E4'?"{u:'bar'}":'null'}});return [m.includes('nilai'),m.pm||0]}`),st4=()=>ar("a=>{const r=a.res['V:E4']||{};return [r.s||'',!!r.auto,r.rm||'',r.v||'']}");
// label: tekanan & suhu acuan wajib, berat opsional
await act(T,'opens',{k:'V',s:'G2'});await T.waitForSelector('#it-E10');await T.click('[data-a=st][data-key="V:E10"][data-v=ok]');assert.deepEqual(await kur('E10'),[true,1]);
const isi=async(q,x)=>{await T.fill(q,x);await T.locator(q).blur();await T.waitForTimeout(120)};
await isi('[data-lp=pb]','200');assert.deepEqual(await kur('E10'),[true,1]);await isi('[data-lp=pt]','15');assert.deepEqual(await kur('E10'),[false,1]);assert.match(await T.locator('#it-E10').innerText(),/opsional/);await shot('inert-label','#it-E10');
// gauge per tabung + foto per tabung
await act(T,'opens',{k:'V',s:'G3'});await T.waitForSelector('#it-E4');await T.click('[data-a=st][data-key="V:E4"][data-v=ok]');assert.equal(await T.locator('#it-E4 [data-gb]').count(),3);assert.equal(await T.locator('#it-E4 [data-val]').count(),0);assert.deepEqual(await kur('E4'),[true,3]);
await isi('[data-gb=L1]','210');await isi('[data-gb=L2]','212,5');await isi('[data-gb=L3]','190');assert.deepEqual(await kur('E4'),[false,3]);assert.match(await T.locator('#it-E4').innerText(),/Isi suhu ruangan/);assert.deepEqual(await st4(),['ok',false,'','190 – 212,5']);
// suhu ruangan diisi: 27 C -> seharusnya +-213 bar; 190 turun 11% = Fail otomatis, Pass ditolak
await T.evaluate(()=>{const a=__itm.DB.visits[0].areas[0];a.res['V:F1']={s:'ok'};a.res['V:F2']={s:'ok',v:'0.5'}});await T.evaluate(()=>render());await isi('[data-val="V:F1"]','27');
assert.deepEqual(await st4(),['bad',true,'Tekanan turun lebih dari 5% dari label','190 – 212,5']);assert.match(await T.locator('#it-E4').innerText(),/Turun 1[01],\d% dari label\. Seharusnya sekitar 213 bar di 27 °C/);await shot('inert-gauge','#it-E4');
await T.click('[data-a=st][data-key="V:E4"][data-v=ok]');assert.equal((await st4())[0],'bad');
const F=await ar(`(a,v)=>{const f=findings(v).find(f=>f.k==='E4');return [!!f,f&&recText(f)]}`);assert(F[0]);console.log('rekomendasi:',F[1]);
// dibetulkan: kembali Pass; batas 5%
await isi('[data-gb=L3]','205');assert.deepEqual(await st4(),['ok',false,'','205 – 212,5']);
// suhu berubah ikut dihitung ulang
await isi('[data-val="V:F1"]','40');assert.equal((await st4())[0],'bad');await isi('[data-val="V:F1"]','27');assert.equal((await st4())[0],'ok');
const jpg=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64'),foto=async(k,x)=>{await T.setInputFiles(`[data-ph="V:${k}"][data-slot=${x}]`,{name:'g.png',mimeType:'image/png',buffer:jpg});await T.waitForFunction(([k,x])=>((__itm.DB.visits[0].areas[0].res['V:'+k].phs||{})[x]||[]).length,[k,x])};
for(const x of ['L1','L2','L3'])await foto('E4',x);assert.deepEqual(await kur('E4'),[false,0]);
// Cylinder Weighing tetap muncul
assert.deepEqual(await ar('(a,v)=>[areaSteps(a).includes("W"),wgh(a).length]'),[true,3]);
await ar("a=>a.weigh.forEach((w,i)=>w.now=['118','117,5','118'][i].replace(',','.'))");const R=await ar(`(a,v)=>{const e=engData(v).enclosures[0],d=document.createElement('div');d.innerHTML=[].concat(docForm(v)).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('');const t=d.textContent;return {m:e.weighing.method,w:e.weighing.rows.length,g:JSON.stringify(e.visual.E4),lp:t.includes('LABEL PRESSURE (BAR)')&&t.includes('CURRENT PRESSURE (BAR)'),lb:t.includes('200 bar @ 15 °C'),cap:e.photos.filter(p=>/Gauge|Label/.test(JSON.stringify(p))).length}}`);
console.log(JSON.stringify(R));assert.equal(R.m,'weight');assert.equal(R.w,3);assert(R.lp&&R.lb);assert.match(R.g,/205 – 212,5/);
// stamping: satu isian + satu foto untuk semua tabung agent (inert & CO2)
await act(T,'opens',{k:'V',s:'G3'});await T.waitForSelector('#it-E3');await T.click('[data-a=st][data-key="V:E3"][data-v=ok]');assert.equal(await T.locator('#it-E3 [data-cyl=mfg]').count(),1);assert.match(await T.locator('#it-E3').innerText(),/Semua tabung \(3\)/);assert.deepEqual(await kur('E3'),[true,1]);
await isi('#it-E3 [data-cyl=mfg]','112017');const e3=()=>ar("(a,v)=>[a.res['V:E3'].s,a.cyls.a.map(c=>c.mfg).join(),stAll(a).map(c=>dueOf(c,a).s).join(),engData(v).project.hydroRules||null]");assert.deepEqual(await e3(),['bad','11/2017,11/2017,11/2017','11/2022,11/2022,11/2022',null]);assert.equal(await T.locator('[data-a=stcp]').count(),0);await shot('inert-stamping-5','#it-E3');
await foto('E3','L1');assert.deepEqual(await kur('E3'),[false,0]);assert.equal((await ar("(a,v)=>allPhotos(v).filter(p=>/[Ss]tamping/.test(p[1])).map(p=>p[1])")).join(),'Periksa stamping tabung');
// khusus BRI: interval hydrotest inert gas 10 tahun (visit Jan 2027: 11/2017 belum lewat), CO2 di BRI tetap 5
await ar("(a,v)=>{v.client='PT Bank Rakyat Indonesia';htSync(a,1)}");await T.evaluate(()=>render());const B=await e3();assert.equal(B[0],'ok');assert.match(B[2],/^(11\/2027,?){3}$/);assert.deepEqual(B[3],{inert:[10]});assert.match(await T.locator('#it-E3').innerText(),/Jatuh Tempo Hydrotest: 11\/2027/);await shot('inert-stamping','#it-E3');
assert.deepEqual(await ar("a=>{const r=[];for(const g of ['CO2','FM-200']){a.agent=g;r.push(dueOf({mfg:'11/2017'},a).s,stSatu(a))}a.agent='IG-541';return r}"),['11/2022',true,'11/2022',false]);
// data setengah terisi (tabung 1 saja) ikut dianggap satu; tanggal yang sudah berbeda tetap per tabung
assert.deepEqual(await ar("a=>{const g=JSON.stringify(a.cyls);a.cyls.a[1]={sn:'A002'};a.cyls.a[2]={sn:'A003',mfg:'',ht:''};const x=[stSatu(a),stAll(a).map(c=>c.mfg).join()];a.cyls.a[1].mfg='01/2020';const y=[stSatu(a),stAll(a).map(c=>c.mfg).join()];a.cyls=JSON.parse(g);return [x,y]}"),[[true,'11/2017,11/2017,11/2017'],[false,'11/2017,01/2020,']]);
// visit lama (sudah dikirim, satu angka per ruangan) tidak berubah; ruangan clean agent & CO2 tetap satu isian
assert.deepEqual(await ar(`(a,v)=>{const o=JSON.stringify(a.res['V:E4']);a.res['V:E4']={s:'ok',v:'200',ph:['x']};v.status='submitted';const x=[gTb(a),gSync(a)];v.status='progress';const y=['FM-200','CO2'].map(g=>{a.agent=g;return gTb(a)});a.agent='IG-541';a.res['V:E4']=JSON.parse(o);return [x,y]}`),[[false,false],[false,false]]);
// visit berikutnya: acuan label terbawa, tekanan dibaca ulang
assert.deepEqual(await ar(`(a,v)=>{const n={id:'x2',client:v.client,site:v.site,start:'2027-06-01',status:'progress',areas:[{id:'x2a',name:a.name,agent:'IG-541',eq:null,res:{},weigh:[],extra:[],br:{}}]};__itm.DB.visits.push(n);carryAreas(n);const b=n.areas[0],o=[b.lw&&b.lw.pb,b.lw&&b.lw.pt,!!b.res['V:E4']];__itm.DB.visits.pop();return o}`),['200','15',false]);
assert.deepEqual(errs,[]);console.log('Inert gas: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
