const {chromium}=require('playwright');const FOTO=require('path').join(__dirname,'foto.jpg');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const st=async()=>JSON.parse(await (await fetch(U+'__state')).text());
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_UNKNOWN_URL_SCHEME|Failed to load resource/.test(m.text()))errs.push('console '+m.text())});return {c,p}};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForTimeout(800)};
// 1 admin buat proyek
const A=await mk(1366,800);await A.p.goto(U);await pin(A.p,'1111');console.log('wrong pin toast:',await A.p.locator('.toast').innerText().catch(()=>'-'));
await pin(A.p,'8888');console.log('admin view',await A.p.evaluate(()=>__itm.S.view));
await A.p.click('[data-a=newproj]');await A.p.fill('[data-np=client]','PT Uji Coba');await A.p.fill('[data-np=site]','Gedung Uji');await A.p.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.p.click('[data-a=npnext]');await A.p.fill('[data-tm="np:0:n"]','Lead Uji');await A.p.click('[data-a=npnext]');
await A.p.fill('[data-npa="0:n"]','Ruang Server');await A.p.click('[data-a=npnext]');await A.p.waitForTimeout(2500);
let s=await st();console.log('server visits after admin create:',Object.keys(s.docs).length, Object.values(s.docs).map(d=>d.site+' rev'+d._rev));
// 2 teknisi
const T=await mk(390,844);await T.p.goto(U);await pin(T.p,'0000');await T.p.waitForTimeout(1500);
console.log('tek view',await T.p.evaluate(()=>__itm.S.view),'visits',await T.p.evaluate(()=>__itm.DB.visits.length),'hdr',await T.p.locator('.apg').innerText().then(t=>t.replace(/\n/g,' | ')));
await T.p.click('[data-a=jump]');await T.p.waitForTimeout(400);
const inp=T.p.locator('input[type=file][data-ph]').first();await inp.setInputFiles(FOTO);await T.p.waitForTimeout(800);
const okb=T.p.locator('.pf button').first();await okb.click();await T.p.waitForTimeout(300);
console.log('local ph ref',await T.p.evaluate(()=>JSON.stringify(__itm.DB.visits[0].areas[0].res).match(/"[ld]:[^"]+"/g)));
console.log('label before',await T.p.evaluate(()=>__itm.SYNC.label().t));
await T.p.waitForTimeout(4000);s=await st();
const d=Object.values(s.docs)[0];console.log('server photos',Object.keys(s.photos).length,JSON.stringify(Object.values(s.photos)[0]&&Object.values(s.photos)[0].meta),'doc refs',JSON.stringify(d.areas[0].res).match(/"[ld]:[^"]+"/g),'rev',d._rev);
console.log('label after',await T.p.evaluate(()=>__itm.SYNC.label().t));
// 3 offline
await T.c.setOffline(true);await T.p.evaluate(()=>window.dispatchEvent(new Event('offline')));
const inp2=T.p.locator('input[type=file][data-ph]').first();await inp2.setInputFiles(FOTO);await T.p.waitForTimeout(800);await T.p.locator('.pf button').nth(3).click();await T.p.waitForTimeout(2500);
console.log('offline label',await T.p.evaluate(()=>__itm.SYNC.label().t),'dirty',await T.p.evaluate(()=>JSON.stringify(__itm.SYNC.dirty())));
// reload offline (cached?) skip; go online
await T.c.setOffline(false);await T.p.evaluate(()=>window.dispatchEvent(new Event('online')));await T.p.waitForTimeout(4000);
s=await st();console.log('after online photos',Object.keys(s.photos).length,'label',await T.p.evaluate(()=>__itm.SYNC.label().t));
// 4 admin pull & review shows photo
await A.p.evaluate(()=>__itm.SYNC.pull());await A.p.waitForTimeout(1500);
await A.p.locator('[data-a=review]').first().click();await A.p.waitForTimeout(500);await A.p.click('[data-a=tab][data-v=photo]');await A.p.waitForTimeout(2500);
const ph=await A.p.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>(i.getAttribute('src')||'').startsWith('data:image/jpeg')).length);
console.log('admin sees visit progress & jpeg imgs:',ph);
// 5 teknisi reload keeps session & data
await T.p.reload();await T.p.waitForTimeout(1500);console.log('tek after reload view',await T.p.evaluate(()=>__itm.S.view));
// 6 teknisi ganti nama ruangan
await T.p.click('[data-a=jump]');await T.p.waitForTimeout(300);await T.p.locator('header.h [data-a=go]').click();await T.p.waitForTimeout(300);
await T.p.click('[data-a=arename]');await T.p.fill('#an','  Ruang  Panel ');await T.p.click('[data-a=arenameok]');await T.p.waitForTimeout(3500);
s=await st();console.log('rename: hdr',await T.p.locator('header.h b').innerText(),'server',Object.values(s.docs)[0].areas[0].name);
console.log('ERR',errs);await b.close()})();
