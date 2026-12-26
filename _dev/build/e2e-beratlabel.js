// Uji berat label per tabung (V:E10): jumlah isian = jumlah tabung agent; inert gas & CO2 satu isian. Dipakai Cylinder Weighing, Form Checklist, dan Report. Data contoh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const doc=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const act=(p,a,d={})=>p.evaluate(([a,d])=>{const x=document.createElement('button');x.dataset.a=a;Object.assign(x.dataset,d);document.querySelector('#app').appendChild(x);x.click()},[a,d]);
const A=await mk(1366,800),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Uji Coba');await A.fill('[data-np=site]','Gedung Uji');await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);
const atur=o=>T.evaluate(o=>{const v=__itm.DB.visits[0],a=v.areas[0];v.weighing=true;if(o.n!=null){a.eq={A1:1,B1:o.n,...(o.p?{B2:o.p}:{})};a.eqOk=true;ensureWeigh(a)}if(o.agent)a.agent=o.agent;if('lw' in o)a.lw=o.lw;if(o.sn){o.sn.forEach((s,i)=>cylAt(a,'a',i).sn=s);cylSync(a)}Object.assign(__itm.S,{vid:v.id,aid:a.id})},o);
const buka=async()=>{await act(T,'opens',{k:'V',s:'G2'});if(!await T.locator('#it-E10').count())await act(T,'opens',{k:'V',s:'G3'});await T.waitForSelector('#it-E10')},baris=()=>T.locator('#it-E10 [data-lw=t]').count();
const isi=async(n,e,i,t)=>{for(const [k,x] of [['e',e],['i',i],['t',t]]){await T.fill(`#it-E10 [data-lw=${k}][data-n="${n}"]`,x);await T.locator(`#it-E10 [data-lw=${k}][data-n="${n}"]`).blur()}},lw=()=>T.evaluate(()=>JSON.parse(JSON.stringify(__itm.DB.visits[0].areas[0].lw||{})));
const kurang=()=>T.evaluate(()=>{const a=__itm.DB.visits[0].areas[0];return itemMissing(a,'V',{k:'E10'}).includes('nilai')});
const shot=async(p,n,sel)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.locator(sel).first().screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
// jumlah isian mengikuti jumlah tabung agent (pilot tidak dihitung); inert gas dan CO2 satu isian
for(const [agent,n,mau] of [['Novec-1230',1,1],['Novec-1230',3,3],['FM-200',4,4],['CO2',4,1],['IG-541',6,1],['IG-100',2,1],['IG-55',2,1],['IG-01',2,1]]){await atur({agent,n,p:1,lw:undefined});await buka();assert.equal(await baris(),mau,agent+' '+n)}
// tiga tabung dengan label berbeda: semua wajib diisi, tersimpan masing-masing
await atur({agent:'Novec-1230',n:3,lw:undefined,sn:['RF-001','RF-002','RF-003']});await T.evaluate(()=>{__itm.DB.visits[0].areas[0].res['V:E10']={s:'ok'}});await buka();
assert.match(await T.locator('#it-E10').innerText(),/Tabung 1[\s\S]*SN RF-001[\s\S]*Tabung 2[\s\S]*SN RF-002[\s\S]*Tabung 3[\s\S]*SN RF-003/);
await shot(T,'berat-kosong','#it-E10');await isi(0,'20','23','45');assert.equal(await kurang(),true);await isi(1,'30,5','40','73');await isi(2,'20','23','45');assert.equal(await kurang(),false);
assert.deepEqual((await lw()).l,[{e:'20',i:'23',t:'45'},{e:'30.5',i:'40',t:'73'},{e:'20',i:'23',t:'45'}]);await shot(T,'berat-isi','#it-E10');
// Cylinder Weighing: tiap tabung dibandingkan dengan labelnya sendiri (batas 5% berat agent)
const cek=()=>T.evaluate(()=>{const a=__itm.DB.visits[0].areas[0];return a.weigh.map((w,n)=>{const c=wchk(a,w,n);return [c.ref,Math.round(c.d*10)/10,c.bad]})});
await T.evaluate(()=>{__itm.DB.visits[0].areas[0].weigh.forEach((w,i)=>w.now=['44.5','70','45'][i])});assert.deepEqual(await cek(),[[45,-2.2,false],[73,-7.5,true],[45,0,false]]);
await T.evaluate(()=>go('weigh'));const wt=await T.locator('main').innerText();assert(/Label 45,0 kg/.test(wt)&&/Label 73,0 kg/.test(wt));
// Form Checklist: Cylinder List, item E10, dan tabel weighing memakai angka tiap tabung
const tabel=(p=T)=>p.evaluate(()=>{const d=document.createElement('div');d.innerHTML=[].concat(docForm(__itm.DB.visits[0])).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('');const R=[...d.querySelectorAll('tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()));return {cyl:R.filter(r=>/^RF-/.test(r[1])&&r[2]==='Novec-1230').map(r=>r.slice(1)),wg:R.filter(r=>/^RF-/.test(r[1])&&r[2]!=='Novec-1230').map(r=>r.slice(1,5)),e10:(R.find(r=>/Periksa label kapasitas/i.test(r[1]))||[])[2]}});
let f=await tabel();assert.deepEqual(f.cyl,[['RF-001','Novec-1230','23,0','45,0'],['RF-002','Novec-1230','40,0','73,0'],['RF-003','Novec-1230','23,0','45,0']]);assert.deepEqual(f.wg,[['RF-001','45,0','44,5','-2,2'],['RF-002','73,0','70,0','-7,5'],['RF-003','45,0','45,0','0,0']]);assert.equal(f.e10,'23 – 40 kg');
// Report memakai data yang sama
const rep=await T.evaluate(()=>{const s=JSON.stringify(engData(__itm.DB.visits[0]));return {k:[...s.matchAll(/"agentKg":([\d.]+)/g)].map(m=>+m[1]),v:/23 – 40 kg/.test(s)}});assert.deepEqual(rep,{k:[23,40,23],v:true});
// satuan lbs berlaku untuk semua tabung
await buka();await T.click('#it-E10 [data-a=lwu][data-u=lbs]');assert.equal((await cek())[1][0],Math.round(73*0.45359237*1e8)/1e8);await T.click('#it-E10 [data-a=lwu][data-u=kg]');
// salin tabung 1 hanya mengisi yang masih kosong
await atur({n:4});await buka();assert.equal(await baris(),4);assert.equal(await kurang(),true);await T.click('[data-a=lwcp]');assert.deepEqual((await lw()).l.map(x=>x.t),['45','73','45','45']);assert.equal(await T.locator('[data-a=lwcp]').count(),0);assert.equal(await kurang(),false);
// tabung dikurangi jadi satu atau agent diganti CO2: isian tabung 1 yang dipakai
await atur({n:1});await buka();assert.equal(await T.inputValue('#it-E10 [data-lw=t]'),'45');await isi(0,'20','23','46');assert.equal((await cek())[0][0],46);await atur({n:4,agent:'CO2'});await buka();assert.equal(await baris(),1);assert.deepEqual((await cek()).map(x=>x[0]),[46,46,46,46]);
// data lama (satu angka per ruangan): tetap berlaku untuk semua tabung, baru terpisah saat diubah
await atur({agent:'FM-200',n:2,lw:{e:'20',i:'23',t:'45'}});await buka();assert.equal(await kurang(),false);assert.match(await T.locator('#it-E10').innerText(),/dari isian sebelumnya/);assert.deepEqual((await cek()).map(x=>x[0]),[45,45]);assert.equal((await tabel()).e10,'23 kg');
await isi(1,'30','40','73');assert.deepEqual((await cek()).map(x=>x[0]),[45,73]);assert(!/dari isian sebelumnya/.test(await T.locator('#it-E10').innerText()));
// tersimpan ke server, sama di Admin, dan ikut ke visit berikutnya
await T.evaluate(()=>{__itm.SYNC.mark(__itm.DB.visits[0].id);__itm.SYNC.flush()});await until(s=>s.areas[0].lw&&s.areas[0].lw.l&&s.areas[0].lw.l[1].t==='73','server');await A.waitForFunction(()=>((__itm.DB.visits[0].areas[0].lw||{}).l||[]).length===2,null,{timeout:40000});
assert.equal(await A.evaluate(()=>{const v=__itm.DB.visits[0],n=JSON.parse(JSON.stringify(v));n.id='baru';n.areas=[{id:'z1',name:v.areas[0].name,agent:'FM-200',res:{},weigh:[],extra:[]}];carryAreas(n);return n.areas[0].lw.l[1].t}),'73');
// tidak meluber di HP kecil
await T.setViewportSize({width:360,height:740});await buka();assert(await T.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#it-E10 *')].every(e=>e.getBoundingClientRect().right<=innerWidth)));
assert.deepEqual(errs,[]);console.log('Berat label per tabung: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
