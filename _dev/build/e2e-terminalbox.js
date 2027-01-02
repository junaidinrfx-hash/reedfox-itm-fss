// Uji Terminal Box c/w Module: terdata di Equipment List (A15), item pemeriksaannya (V:A15) hanya muncul kalau ada. Data contoh.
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
const ada=()=>ar(`a=>[secsOf(a).some(s=>s.items.some(i=>i.k==='A15')),docSecs(a).some(s=>s.items.some(i=>i.kind!=='F'&&s.kind==='V'&&i.k==='A15'))]`),form=()=>ar(`(a,v)=>{const d=document.createElement('div');d.innerHTML=[].concat(docForm(v)).map(x=>typeof x==='string'?x:JSON.stringify(x)).join('');return [/Terminal Box c\\/w Module/.test(d.textContent),/Periksa Terminal Box/.test(d.textContent)]}`);
// visit pertama: tersedia di Equipment List, belum ada = tidak ditanya dan tidak tampil di Form Checklist
await ar('(a,v)=>{Object.assign(__itm.S,{vid:v.id,aid:a.id})}');await T.evaluate(()=>go('equip'));assert.equal(await T.locator('.eqr',{hasText:'Terminal Box c/w Module'}).count(),1);
await T.click('[data-a=eqi][data-k=A1]');await T.click('[data-a=eqi][data-k=A15]');await T.click('[data-a=eqi][data-k=A15]');await shot('terminal-box-eq','.eqr:has-text("Terminal Box")');await T.click('[data-a=eqsave]');assert.equal(await ar('a=>a.eq.A15'),2);
assert.deepEqual(await ada(),[true,true]);assert.deepEqual(await form(),[true,true]);
await act(T,'opens',{k:'V',s:'G2'});await T.waitForSelector('#it-A15');await shot('terminal-box-cek','#it-A15');
await T.click('[data-a=st][data-key="V:A15"][data-v=bad]');await T.fill('#rm-A15','LED modul mati');await T.locator('#rm-A15').blur();assert.equal(await ar('(a,v)=>findings(v).filter(f=>f.k==="A15").length'),1);
const E=await ar(`(a,v)=>{const e=engData(v).enclosures[0];return {eq:e.eqGroups.flatMap(g=>g.items).find(i=>/Terminal Box/.test(i.n)),v:e.vGroups.flatMap(s=>s.items).find(i=>i.k==='A15'),x:e.extraFindings.some(x=>x.src==='V:A15')}}`);assert.equal(E.eq.qty,2);assert.equal(E.v.r,'FAIL');assert(E.x);
// ruangan tanpa panel (panel di ruangan lain) tetap mengecek Terminal Box-nya sendiri
await ar('a=>{a.eq.A1=0}');assert.deepEqual(await ada(),[true,true]);await ar('a=>{a.eq.A1=1}');
// tidak ada / visit lama yang sudah dikirim: tidak tampil
await ar("a=>{a.eq.A15=0;delete a.res['V:A15']}");assert.deepEqual(await ada(),[false,false]);assert.deepEqual(await form(),[false,false]);
await ar("(a,v)=>{v.status='submitted';a.eq.A15=1}");assert.deepEqual(await ada(),[false,false]);await ar("(a,v)=>{v.status='progress'}");
assert.deepEqual(errs,[]);console.log('Terminal Box: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
