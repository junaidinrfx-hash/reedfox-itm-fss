// Uji konfirmasi sebelum laporan terbit dan tombol Batalkan terbit (Admin). Data contoh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar & PDF hasil.
const {chromium}=require('playwright');const assert=require('assert');const fs=require('fs');const path=require('path');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];const tanya=[];let setuju=true;
const raw=async()=>JSON.parse(await (await fetch(U+'__state')).text()),doc=async()=>Object.values((await raw()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,acceptDownloads:true,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{tanya.push(d.message());return setuju?d.accept():d.dismiss()});return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m+' '+JSON.stringify((await doc()||{}).lamp))};
const A=await mk(1366,900);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT BRI Uji');await A.fill('[data-np=site]','Gedung Uji');await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
await A.evaluate(()=>{const v=__itm.DB.visits[0];v.areas[0].sys={...(v.areas[0].sys||{}),pnl:'Addressable Systems'};__itm.SYNC.mark(v.id);Object.assign(__itm.S,{vid:v.id,aid:v.areas[0].id})});
await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.v=__itm.DB.visits[0].id;x.dataset.id=x.dataset.v;document.querySelector('#app').appendChild(x);x.click()});await A.evaluate(()=>{__itm.S.tab='sum'});
if(!await A.locator('[data-lampcard]').count())await A.click('[data-a=tab][data-v=sum]');await A.waitForSelector('[data-lampcard]');
const vid=await A.evaluate(()=>{const v=__itm.DB.visits[0];v.status='submitted';__itm.SYNC.mark(v.id);__itm.SYNC.flush();return v.id}),buka=async p=>{await p.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.id=__itm.DB.visits[0].id;x.dataset.v=x.dataset.id;document.querySelector('#app').appendChild(x);x.click()})};
await buka(A);let d=await until(s=>s.status==='submitted','submitted');
// tanpa BAST: tidak bisa terbit, diarahkan ke kartu Lampiran Report
await A.click('[data-a=tab][data-v=find]');await A.click('[data-a=issue]');await A.waitForFunction(()=>/Unggah BAST dulu/.test((document.querySelector('.toast')||{}).innerText||''));assert.equal(tanya.length,0,'tanpa konfirmasi');await A.waitForSelector('[data-nobast]');await new Promise(r=>setTimeout(r,1000));assert.equal((await doc()).status,'submitted');
if(process.env.SHOT){await A.waitForTimeout(3500);await A.screenshot({path:process.env.SHOT+'/tanpa-bast.png'})}
// BAST diunggah: file asli tersimpan dan terunduh lagi byte demi byte sama (BAST=<file> untuk PDF bertanda tangan digital)
const bast=process.env.BAST?fs.readFileSync(process.env.BAST):await (await (await b.newContext()).newPage()).pdf({format:'A4'});
await A.locator('[data-lamp=bast]').setInputFiles({name:'BAST Uji.pdf',mimeType:'application/pdf',buffer:bast});await until(s=>s.lamp&&(s.lamp.bast||[]).length===1,'BAST tersimpan');await A.waitForSelector('[data-a=lampdl]');assert.equal(await A.locator('[data-nobast]').count(),0);
const unduh=async p=>{const[w]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=lampdl]')]);assert.equal(w.suggestedFilename(),'BAST Uji.pdf');return fs.readFileSync(await w.path())};assert(bast.equals(await unduh(A)),'file asli utuh');
if(process.env.SHOT){await A.waitForTimeout(3500);await A.screenshot({path:process.env.SHOT+'/ada-bast.png'})}
// ditolak di konfirmasi: tidak terbit
setuju=false;await A.click('[data-a=issue]');assert.match(tanya.pop(),/^Terbitkan laporan final Gedung Uji Visit 1\?/);await new Promise(r=>setTimeout(r,1500));assert.equal((await doc()).status,'submitted');assert(!(await doc()).repDate);
// disetujui: terbit, tanggal otomatis, terkunci untuk teknisi
setuju=true;await A.click('[data-a=issue]');d=await until(s=>s.status==='issued','terbit');assert(d.repDate);
if(process.env.SHOT){await A.waitForTimeout(3500);await A.locator('footer.rvf').screenshot({path:process.env.SHOT+'/terbit.png'});await A.setViewportSize({width:390,height:844});await A.locator('footer.rvf').screenshot({path:process.env.SHOT+'/terbit-hp.png'});await A.setViewportSize({width:1366,height:900})}
// setelah terbit, BAST asli tetap bisa diunduh, juga dari perangkat lain (diambil dari server)
{const B=await mk(1366,900);await B.goto(U);await pin(B,'8888');await B.waitForFunction(()=>__itm.DB.visits.length===1);await buka(B);await B.click('[data-a=tab][data-v=sum]');assert(bast.equals(await unduh(B)),'utuh dari server');assert.equal(await B.locator('[data-lamp=bast],[data-lamprow=bast] [data-a=lampdel]').count(),0);
await B.context().close()}
// batalkan: ditolak dulu, lalu disetujui
setuju=false;await A.click('[data-a=unissue]');assert.match(tanya.pop(),/Batalkan terbit laporan Gedung Uji Visit 1/);await new Promise(r=>setTimeout(r,1500));assert.equal((await doc()).status,'issued');
setuju=true;const isi=JSON.stringify(d.areas);await A.click('[data-a=unissue]');d=await until(s=>s.status==='submitted','batal terbit');assert.equal(d.id,vid);assert(!d.repDate&&!d.repAuto,'tanggal otomatis dihapus');assert.equal(JSON.stringify(d.areas),isi,'isian tetap');
// isian Admin terbuka lagi; tanggal yang diisi sendiri tidak ikut terhapus
await A.click('[data-a=tab][data-v=sum]');assert(await A.locator('[data-vf=repDate]').isEnabled());await A.fill('[data-vf=repDate]','2026-12-28');await until(s=>s.repDate==='2026-12-28','tanggal');await A.click('[data-a=issue]');await until(s=>s.status==='issued','terbit 2');assert(await A.locator('[data-vf=repDate]').isDisabled());await A.click('[data-a=unissue]');d=await until(s=>s.status==='submitted','batal 2');assert.equal(d.repDate,'2026-12-28');
// teknisi melihat status Submitted, tanpa tombol Admin
const T=await mk(390,844);await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);assert.equal(await T.evaluate(()=>__itm.DB.visits[0].status),'submitted');assert.equal(await T.locator('[data-a=unissue],[data-a=issue]').count(),0);
assert.deepEqual(errs,[]);console.log('Terbit & batalkan: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
