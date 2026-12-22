// Uji baterai panel: tanggal produksi >=3 tahun (NFPA 72 2025 Tabel 14.4.3.2 butir 9(5)) dan kondisi tidak layak = Fail otomatis.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const st=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs).sort((x,y)=>x.start.localeCompare(y.start));
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await st();if(f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const shot=async(p,n,sel)=>{if(!process.env.SHOT)return;await p.setViewportSize({width:390,height:2600});await (sel?p.locator(sel).first():p).screenshot({path:process.env.SHOT+'/'+n+'.png'});await p.setViewportSize({width:390,height:844})};
const A=await mk(1366,800),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
const proj=async(start,rooms)=>{await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Uji Coba');await A.fill('[data-np=site]','Gedung Uji');await A.click('[data-a=npnext]');await A.fill('[data-np=start]',start);await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');
 for(let i=0;i<rooms.length;i++){if(i)await A.click('[data-a=npadd]');await A.fill(`[data-npa="${i}:n"]`,rooms[i])}await A.click('[data-a=npnext]')};
const open=async(start,room)=>{await T.evaluate(([s,r])=>{const v=__itm.DB.visits.find(x=>x.start===s),a=v.areas.find(x=>x.name===r);Object.assign(__itm.S,{vid:v.id,aid:a.id,view:'equip'})},[start,room]);
 await T.evaluate(()=>{const x=document.createElement('button');x.dataset.a='eqmore';document.querySelector('#app').appendChild(x);x.click();__itm.S.eqMore=false})};
const chip=(t,i,name)=>T.locator(`[data-a=cylto][data-t=${t}][data-i="${i}"]`,{hasText:name}).click();
const vis=start=>T.evaluate(s=>JSON.parse(JSON.stringify(__itm.DB.visits.find(x=>x.start===s))),start);
// visit 1
await proj('2026-01-05',['Ruang Tabung','Ruang Server','Ruang Panel']);await until(s=>s.length===1,'visit 1');
const ar=()=>T.evaluate(()=>{const a=__itm.DB.visits.find(v=>v.id===__itm.S.vid).areas.find(a=>a.id===__itm.S.aid);return JSON.parse(JSON.stringify({bat:a.bat,a7:a.res['V:A7'],a9:a.res['V:A9']}))});
await proj('2026-01-05',['Ruang Server']);await until(s=>s.length===1,'visit');
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);
await open('2026-01-05','Ruang Server');for(const k of ['A1','B1'])await T.click(`[data-a=eqi][data-k=${k}]`);
await T.evaluate(()=>{const x=document.createElement('button');x.dataset.a='opens';x.dataset.k='V';x.dataset.s='G2';document.querySelector('#app').appendChild(x);x.click()});await T.waitForSelector('#it-A9');
const sh=async n=>{if(!process.env.SHOT)return;await T.setViewportSize({width:390,height:2600});await T.locator('#it-A7').screenshot({path:process.env.SHOT+'/'+n+'-a7.png'});await T.locator('#it-A9').screenshot({path:process.env.SHOT+'/'+n+'-a9.png'});await T.setViewportSize({width:390,height:844})};
const fill=async x=>{await T.fill('[data-bat=mfg]',x);await T.locator('[data-bat=mfg]').blur()};
// tanggal kosong: N/A = tidak diketahui (toggle), Pass ditolak
await T.click('[data-a=st][data-key="V:A7"][data-v=ok]');let r=await ar();assert(!r.a7||!r.a7.s);
await T.click('[data-a=st][data-key="V:A7"][data-v=na]');r=await ar();assert.equal(r.a7.s,'na');assert.equal(r.a7.rm,'Tanggal produksi tidak diketahui');await sh('bat-na');
// belum 3 tahun: Pass otomatis
await fill('032024');r=await ar();assert.equal(r.bat.mfg,'03/2024');assert.equal(r.a7.s,'ok');assert.equal(r.a7.rm,'');await sh('bat-ok');
// tepat 3 tahun: Fail otomatis + alasan, Pass ditolak
await fill('012023');r=await ar();assert.equal(r.a7.s,'bad');assert(r.a7.auto);assert.equal(r.a7.rm,'Sudah jatuh tempo penggantian 3 tahun');
await T.click('[data-a=st][data-key="V:A7"][data-v=ok]');assert.equal((await ar()).a7.s,'bad');
// kondisi fisik: tandai -> Fail, lepas -> kosong
await T.click('[data-a=batdm][data-v=Menggembung]');await T.click('[data-a=batdm][data-v=Bocor]');r=await ar();assert.equal(r.a9.s,'bad');assert.equal(r.a9.rm,'Baterai menggembung, bocor');await sh('bat-fail');
await T.click('[data-a=st][data-key="V:A9"][data-v=ok]');assert.equal((await ar()).a9.s,'bad');
await T.click('[data-a=batdm][data-v=Menggembung]');await T.click('[data-a=batdm][data-v=Bocor]');r=await ar();assert.equal(r.a9.s,'');assert.equal(r.a9.rm,'');
// tanggal diganti lagi ke baru: Fail otomatis dilepas
await fill('062025');r=await ar();assert.equal(r.a7.s,'ok');assert(!r.a7.rm);
await fill('');r=await ar();assert.equal(r.a7.s,'');
assert.deepEqual(errs,[]);console.log('Baterai: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
