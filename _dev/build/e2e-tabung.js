// Uji Daftar Tabung: visit 1 diisi teknisi, visit 2 terisi otomatis, Weighing memakai serial yang sama.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk menyimpan tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const st=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs).sort((x,y)=>x.start.localeCompare(y.start));
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await st();if(f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const shot=async(p,n,sel)=>{if(!process.env.SHOT)return;await p.setViewportSize({width:390,height:2600});await (sel?p.locator(sel).first():p).screenshot({path:process.env.SHOT+'/'+n+'.png'});await p.setViewportSize({width:390,height:844})};
const A=await mk(1366,800),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
const proj=async(start,rooms)=>{await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Uji Coba');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-np=start]',start);await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');
 for(let i=0;i<rooms.length;i++){if(i)await A.click('[data-a=npadd]');await A.fill(`[data-npa="${i}:n"]`,rooms[i])}await A.click('[data-a=npnext]')};
const open=async(start,room)=>{await T.evaluate(([s,r])=>{const v=__itm.DB.visits.find(x=>x.start===s),a=v.areas.find(x=>x.name===r);Object.assign(__itm.S,{vid:v.id,aid:a.id,view:'equip'})},[start,room]);
 await T.evaluate(()=>{const x=document.createElement('button');x.dataset.a='eqmore';document.querySelector('#app').appendChild(x);x.click();__itm.S.eqMore=false})};
const chip=(t,i,name)=>T.locator(`[data-a=cylto][data-t=${t}][data-i="${i}"]`,{hasText:name}).click();
const vis=start=>T.evaluate(s=>JSON.parse(JSON.stringify(__itm.DB.visits.find(x=>x.start===s))),start);
// visit 1
await proj('2026-01-05',['Ruang Tabung','Ruang Server','Ruang Panel']);await until(s=>s.length===1,'visit 1');
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);
await open('2026-01-05','Ruang Tabung');for(const k of ['B1','B1','B1','B2'])await T.click(`[data-a=eqi][data-k=${k}]`);
assert.equal(await T.locator('[data-csn]').count(),4);assert.equal(await T.locator('[data-a=cylto]').count(),0);
await T.locator('[data-a=systog][data-v="Multiple Hazards, Multiple Cylinders"]').click();
for(const[k,x]of [['a:0','A001'],['a:1','A002'],['a:2','A003'],['p:0','P001']])await T.fill(`[data-csn="${k}"]`,x);
await chip('a',0,'Ruang Server');await chip('a',1,'Ruang Server');await chip('a',2,'Ruang Panel');await chip('p',0,'Semua ruangan');
assert.equal(await T.locator('#cyln').innerText(),'4 dari 4 terisi');{const t=await T.locator('.card:has(#cyln)').innerText();assert(/Tabung 1[\s\S]*Tabung 2[\s\S]*Tabung 3/.test(t)&&!/\d\. (Agent|Pilot)/.test(t),t)}await T.locator('#cyln').scrollIntoViewIfNeeded();await shot(T,'app-visit1','.card:has(#cyln)');
await T.click('[data-a=eqsave]');let v=await vis('2026-01-05'),a=v.areas[0];
assert.deepEqual(a.weigh.map(w=>w.sn),['A001','A002','A003','P001']);
// tambah 1 agent sesudah disimpan: baris pilot tidak bergeser
await open('2026-01-05','Ruang Tabung');await T.click('[data-a=eqmore]').catch(()=>{});await T.locator('[data-a=eqi][data-k=B1]').click();await T.fill('[data-csn="a:3"]','A004');await T.click('[data-a=eqall]').catch(()=>{});await T.click('[data-a=eqsave]');
a=(await vis('2026-01-05')).areas[0];assert.deepEqual(a.weigh.map(w=>w.sn),['A001','A002','A003','A004','P001']);
// ruangan yang dilindungi
await open('2026-01-05','Ruang Server');const box=await T.locator('.wbox',{hasText:'Tabung untuk ruangan ini'}).innerText();assert(/A001/.test(box)&&/A002/.test(box)&&/P001/.test(box)&&!/A003/.test(box),box);await shot(T,'app-ruang-lain','.wbox');
await until(s=>s[0]&&s[0].areas[0].weigh.length===5,'sinkron visit 1');
// visit 2: nama ruangan beda huruf/spasi, urutan berbeda
await A.evaluate(()=>__itm.SYNC.pull());await A.waitForFunction(()=>__itm.DB.visits[0].areas[0].weigh.length===5);
await proj('2026-04-05',['ruang  server','RUANG TABUNG','Ruang Baru']);let s=await until(s=>s.length===2,'visit 2'),n=s[1];
const RT=n.areas[1];assert.deepEqual(RT.cyls.a.map(c=>c.sn),['A001','A002','A003','A004']);assert.deepEqual(RT.cyls.a[0].to,[n.areas[0].id]);assert.deepEqual(RT.cyls.a[2].to,[]);assert.equal(RT.cyls.p[0].to,'all');
assert.equal(RT.eqOk,false);assert.equal(n.areas[2].eq,null);assert.deepEqual(RT.res,{});
await T.evaluate(()=>__itm.SYNC.pull());await T.waitForFunction(()=>__itm.DB.visits.length===2);
await open('2026-04-05','RUANG TABUNG');assert(await T.locator('[data-a=eqsave]').isDisabled());
await T.locator('[data-a=cylok]').nth(1).click();await T.fill('[data-csn="a:2"]','A903');await T.locator('[data-csn="a:2"]').blur();await T.waitForTimeout(150);
await shot(T,'app-visit2','.card:has(#cyln)');await T.click('[data-a=eqall]');await T.click('[data-a=eqsave]');
await T.evaluate(()=>{const v=__itm.DB.visits.find(x=>x.start==='2026-04-05');v.weighing=true;__itm.S.aid=v.areas[1].id;__itm.S.view='area'});
await T.waitForTimeout(100);await T.evaluate(()=>{const x=document.createElement('button');x.dataset.a='weigh';document.querySelector('#app').appendChild(x);x.click()});await T.waitForSelector('[data-wsn]');
assert.deepEqual(await T.locator('[data-wsn]').evaluateAll(l=>l.map(x=>x.value)),['A001','A002','A903','A004','P001']);await shot(T,'app-weighing');
await T.fill('[data-wsn="3"]','A944');assert.equal((await vis('2026-04-05')).areas[1].cyls.a[3].sn,'A944');
s=await until(s=>s[1].areas[1].cyls.a[3].sn==='A944','sinkron visit 2');assert.equal(s[0].areas[0].cyls.a[3].sn,'A004');
assert.deepEqual(errs,[]);console.log('Daftar Tabung: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
