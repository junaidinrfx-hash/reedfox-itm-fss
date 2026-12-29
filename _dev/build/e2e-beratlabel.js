// Uji berat & foto label per tabung (V:E10): jumlah isian dan foto = jumlah tabung agent; inert gas & CO2 satu isian. Dipakai Cylinder Weighing, Form Checklist, dan Report. Data contoh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const doc=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const act=(p,a,d={})=>p.evaluate(([a,d])=>{const x=document.createElement('button');x.dataset.a=a;Object.assign(x.dataset,d);document.querySelector('#app').appendChild(x);x.click()},[a,d]);
const A=await mk(1366,800),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Uji Coba');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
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
assert.match(await T.locator('#it-E10').innerText(),/Tabung 1[\s\S]*Tabung 2[\s\S]*Tabung 3/);assert.deepEqual(await T.locator('#it-E10 [data-csn]').evaluateAll(l=>l.map(e=>e.value)),['RF-001','RF-002','RF-003']);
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
// foto label per tabung: tiap tabung wajib, inert gas & CO2 dan satu tabung tetap satu foto
const r10=()=>T.evaluate(()=>JSON.parse(JSON.stringify(__itm.DB.visits[0].areas[0].res['V:E10']||{}))),pm=()=>T.evaluate(()=>{const a=__itm.DB.visits[0].areas[0];return itemMissing(a,'V',{k:'E10'}).pm||0}),st=r=>T.evaluate(r=>{__itm.DB.visits[0].areas[0].res['V:E10']=r},r);
const gbr=(w,c)=>T.evaluate(([w,c])=>{const k=document.createElement('canvas');k.width=k.height=w;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,w,w);return k.toDataURL('image/jpeg').split(',')[1]},[w,c]),ambil=async(sel,c)=>{const n=JSON.stringify(await r10());await T.locator(sel).setInputFiles({name:'label.jpg',mimeType:'image/jpeg',buffer:Buffer.from(await gbr(300,c),'base64')});await T.waitForFunction(n=>JSON.stringify(__itm.DB.visits[0].areas[0].res['V:E10'])!==n,n);await T.waitForTimeout(200)};
const cam=()=>T.locator('#it-E10 input[data-ph]').count(),tph=()=>T.locator('#it-E10 .tph').count();
for(const [agent,n,mau] of [['Novec-1230',1,1],['Novec-1230',3,3],['FM-200',2,2],['CO2',3,1],['IG-541',3,1]]){await atur({agent,n,lw:{e:'20',i:'23',t:'45'}});await st({s:'ok'});await buka();assert.deepEqual([await cam(),await pm()],[mau,mau],'foto '+agent+' '+n)}
await atur({agent:'Novec-1230',n:3,sn:['RF-001','RF-002','RF-003']});await st({s:'ok'});await buka();
await ambil('#it-E10 [data-slot=L2][data-ph]','#b33');assert.equal(await pm(),2);assert.deepEqual(Object.keys((await r10()).phs),['L2']);await ambil('#it-E10 [data-slot=L1][data-ph]','#3b3');await ambil('#it-E10 [data-slot=L3][data-ph]','#33b');assert.equal(await pm(),0);assert.deepEqual([await cam(),await tph()],[0,3]);
{const r=await r10();assert.deepEqual(r.ph,[r.phs.L1[0],r.phs.L2[0],r.phs.L3[0]]);assert.equal(new Set(r.ph).size,3)}await shot(T,'foto-isi','#it-E10');
// Fail tetap minta foto tiap tabung; N/A tidak
await T.evaluate(()=>{const r=__itm.DB.visits[0].areas[0].res['V:E10'];r.s='bad';r.rm='Label pudar.'});assert.equal(await pm(),0);{const f=await T.evaluate(()=>findings(__itm.DB.visits[0]).find(x=>x.k==='E10').ph.length);assert.equal(f,3)}await st({s:'bad',rm:'Label pudar.'});await buka();assert.deepEqual([await cam(),await pm()],[3,3]);await st({s:'na',rm:'Tidak ada label.'});await buka();assert.deepEqual([await cam(),await pm()],[0,0]);
// hapus dan foto ulang hanya mengenai tabung itu
await st({s:'ok',phs:{L1:['demo'],L2:['demo'],L3:['demo']},ph:['demo','demo','demo']});await buka();await T.locator('#it-E10 [data-a=viewph][data-slot=L2]').click();assert.match(await T.locator('.sheet').innerText(),/Label Tabung 2/);await T.click('[data-a=phdel]');assert.deepEqual([Object.keys((await r10()).phs),await pm(),(await r10()).ph.length],[['L1','L3'],1,2]);
// satu foto dari isian lama menjadi foto Tabung 1; foto tabung lain tidak menghapusnya
await st({s:'ok',ph:['demo']});await buka();assert.deepEqual([await tph(),await cam(),await pm()],[1,2,2]);await ambil('#it-E10 [data-slot=L2][data-ph]','#b33');assert.deepEqual([(await r10()).phs.L1,(await r10()).ph.length,await pm()],[['demo'],2,1]);
// tabung dikurangi jadi satu: foto Tabung 1 yang dipakai
await atur({n:1});await buka();assert.deepEqual([await tph(),await cam(),await pm()],[1,0,0]);await T.locator('#it-E10 .tph').click();await T.click('[data-a=phdel]');assert.equal(await pm(),1);await buka();await ambil('#it-E10 input[data-ph]','#3b3');assert.equal(await pm(),0);assert.deepEqual(Object.keys((await r10()).phs).sort(),['L1','L2']);
// visit lama yang sudah dikirim dengan satu foto tidak berubah
await atur({n:3});await st({s:'ok',ph:['demo']});await T.evaluate(()=>{__itm.DB.visits[0].status='submitted'});assert.equal(await pm(),0);await buka();assert.deepEqual([await tph(),await cam()],[1,0]);await T.evaluate(()=>{__itm.DB.visits[0].status='progress'});
// lampiran foto di PDF: tiap foto sekali, bernama tabung dan S/N; judul item tetap
await st({s:'ok',phs:{L1:['d:x1'],L2:['d:x2'],L3:['d:x3']},ph:['d:x1','d:x2','d:x3']});{const o=await T.evaluate(()=>{const v=__itm.DB.visits[0],a=v.areas[0],V=ffFoto(a).find(g=>g.t==='VISUAL INSPECTION').items.map(x=>x.cap),R=JSON.stringify(engData(v)).match(/"caption":"Label Tabung[^"]*"/g);return {V,R,A:allPhotos(v).filter(x=>/Label Tabung/.test(x[1])).map(x=>x[1])}});const L=['Label Tabung 1, S/N RF-001','Label Tabung 2, S/N RF-002','Label Tabung 3, S/N RF-003'];assert.deepEqual(o,{V:L,R:L.map(x=>'"caption":"'+x+'"'),A:L});assert.equal((await tabel()).e10,'23 kg')}
await T.evaluate(()=>{delete __itm.DB.visits[0].areas[0].res['V:E10']});await atur({agent:'FM-200',n:2,lw:{e:'20',i:'23',t:'45',u:'kg',l:[{e:'20',i:'23',t:'45'},{e:'30',i:'40',t:'73'}]}});
// tersimpan ke server, sama di Admin, dan ikut ke visit berikutnya
await T.evaluate(()=>{__itm.SYNC.mark(__itm.DB.visits[0].id);__itm.SYNC.flush()});await until(s=>s.areas[0].lw&&s.areas[0].lw.l&&s.areas[0].lw.l[1].t==='73','server');await A.waitForFunction(()=>((__itm.DB.visits[0].areas[0].lw||{}).l||[]).length===2,null,{timeout:40000});
assert.equal(await A.evaluate(()=>{const v=__itm.DB.visits[0],n=JSON.parse(JSON.stringify(v));n.id='baru';n.areas=[{id:'z1',name:v.areas[0].name,agent:'FM-200',res:{},weigh:[],extra:[]}];carryAreas(n);return n.areas[0].lw.l[1].t}),'73');
// tab Foto di Admin: tiap foto tampil sekali
await A.evaluate(()=>{const v=__itm.DB.visits[0],r=v.areas[0].res;r['V:A1']={s:'ok',phs:{A1:['d:p1'],A2:['d:p2']},ph:['d:p1','d:p2']};r['V:E10']={s:'ok',phs:{L1:['d:x1'],L2:['d:x2']},ph:['d:x1','d:x2']};go('review',{vid:v.id,tab:'photo'})});assert.deepEqual(await A.evaluate(()=>{const p=__itm.S.phl.map(x=>x.p);return [p.length,new Set(p).size,__itm.S.phl.filter(x=>/label kapasitas agent · Tabung [12]$/.test(x.t)).length]}),[4,4,2]);
// tidak meluber di HP kecil
await T.setViewportSize({width:360,height:740});await buka();assert(await T.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#it-E10 *')].every(e=>e.getBoundingClientRect().right<=innerWidth)));
assert.deepEqual(errs,[]);console.log('Berat label per tabung: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
