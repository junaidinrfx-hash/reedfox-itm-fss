// Uji alur pengisian teknisi: ketukan pertama setelah mengetik angka, fokus & gulir tetap, Kembali/Lanjut berurutan, Pass Semua bisa dibatalkan, pesan tetap tampil, area sentuh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const st=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs);
const mk=async o=>{const c=await b.newContext(o);const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await st();if(f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const A=await mk({viewport:{width:1366,height:800}});await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT UJI COBA');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');
await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npadd]');await A.fill('[data-npa="1:n"]','Ruang Arsip');await A.click('[data-a=npnext]');await until(s=>s.length===1,'visit');
for(const sentuh of [true,false]){const T=await mk({viewport:{width:390,height:844},hasTouch:sentuh,isMobile:sentuh});
const aksi=(a,d={})=>T.evaluate(([a,d])=>{const x=document.createElement('button');x.dataset.a=a;Object.assign(x.dataset,d);document.querySelector('#app').appendChild(x);x.click();x.remove()},[a,d]);
const ar=()=>T.evaluate(()=>JSON.parse(JSON.stringify(__itm.DB.visits[0].areas[0])));const di=()=>T.evaluate(()=>[__itm.S.view,__itm.S.kind,__itm.S.sec].slice(0,__itm.S.view==='sec'?3:1).join(':'));
const judul=()=>T.locator('header.h b').innerText();
// ketukan seperti orang: tekan, tahan sebentar, lepas (posisi dihitung sekali, sebelum layar berubah)
const tekan=async s=>{const e=T.locator(s).first();await e.scrollIntoViewIfNeeded();const r=await e.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;if(sentuh)await T.touchscreen.tap(x,y);else{await T.mouse.move(x,y);await T.mouse.down();await T.waitForTimeout(90);await T.mouse.up()}await T.waitForTimeout(120)};
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);
await T.evaluate(()=>{const v=__itm.DB.visits[0],a=v.areas[0];v.weighing=true;a.res={};a.eqOk=false;a.weigh=[];a.eq=null;delete a.eqd;Object.assign(__itm.S,{vid:v.id,aid:a.id})});
await aksi('equip');for(const k of ['A1','A3','B1','B1','B2'])await tekan(`[data-a=eqi][data-k=${k}]`);assert.deepEqual(await T.evaluate(()=>{const d=__itm.DB.visits[0].areas[0].eqd;return [d.A1,d.A3,d.B1,d.B2]}),[1,1,2,1],'+ berturut-turut');
await T.click('[data-a=eqsave]');assert.equal((await T.locator('.toast').innerText()).trim(),'Equipment tersimpan','pesan tetap tampil setelah pindah layar');
// 1. isi angka lalu langsung tap Pass: ketukan pertama harus terhitung
await aksi('opens',{k:'V',s:'G3'});await tekan('[data-val="V:A3"]');await T.keyboard.type('228');await tekan('[data-a=st][data-key="V:A3"][data-v=ok]');let a=await ar();assert.equal(a.res['V:A3'].v,'228');assert.equal(a.res['V:A3'].s,'ok','ketukan pertama Pass');
// 2. pindah antar isian di Cylinder Weighing: fokus ikut, yang diketik tidak hilang
await aksi('weigh');await tekan('[data-w="0"]');await T.keyboard.type('73,4');await tekan('[data-w="1"]');await T.keyboard.type('70');assert.equal(await T.evaluate(()=>document.activeElement.dataset.w),'1','fokus isian');await T.keyboard.press('Tab');await T.waitForTimeout(80);a=await ar();assert.deepEqual(a.weigh.slice(0,2).map(x=>x.now),['73.4','70']);
// 3. foto dibuka lalu ditutup: posisi gulir tidak kembali ke atas
await T.evaluate(()=>{__itm.DB.visits[0].areas[0].weigh[2].ph[0]='demo'});await aksi('weigh');await T.locator('[data-a=viewwph]').first().scrollIntoViewIfNeeded();const g=()=>T.evaluate(()=>document.querySelector('main').scrollTop),g0=await g();assert(g0>100);await T.locator('[data-a=viewwph]').first().click();assert(Math.abs(await g()-g0)<2);await T.keyboard.press('Escape');assert.equal(await T.locator('.sheet').count(),0,'Escape menutup');assert(Math.abs(await g()-g0)<2,'gulir tetap');
// 4. Lanjut / Lewati dan Kembali berurutan bolak-balik; panah kepala layar ke daftar langkah
await aksi('openP');const urut=[await di()];for(let i=0;i<30&&urut[urut.length-1]!=='area';i++){const n=T.locator('footer.f .btn').last();if((await di())==='equip'){await aksi('opens1')}else await n.click();urut.push(await di())}
assert(urut.includes('weigh')&&urut.includes('notes')&&urut.includes('sec:F:R'),urut.join(' '));urut.pop();
await aksi('openR');const balik=[await di()];for(let i=0;i<30&&balik[balik.length-1]!=='equip';i++){await T.click('footer.f [data-a=prevsec]');balik.push(await di())}
assert.deepEqual(balik,urut.slice(1).reverse(),'Kembali = kebalikan Lanjut');
await aksi('notes');await T.click('header.h [data-a=go]');assert.equal(await di(),'area');
// 5. Pass Semua tidak ada untuk teknisi, hanya Admin; bisa dibatalkan, isian yang sudah ada tidak ikut hilang
await aksi('opens',{k:'V',s:'G3'});const n0=await T.locator('.pf .on').count();assert.equal(n0,1);assert.equal(await T.locator('[data-a=allpass]').count(),0);await aksi('allpass');assert.equal(await T.locator('.pf .on').count(),n0);if(process.env.SHOT)await T.screenshot({path:process.env.SHOT+'/tanpa-pass-semua.png'});const peran=r=>T.evaluate(r=>{__itm.S.role=r;__itm.S._keep=true;__itm.render()},r),r0=await T.evaluate(()=>__itm.S.role);await peran('admin');await T.click('[data-a=allpass]');assert(await T.locator('.pf .on').count()>n0);await T.click('.toast [data-a=allpassx]');assert.equal(await T.locator('.pf .on').count(),n0);assert.equal((await ar()).res['V:A3'].s,'ok');await peran(r0);
// 6. "Belum diisi" membawa ke item pertama yang belum lengkap
await T.evaluate(()=>{document.querySelector('main').scrollTop=9999});await T.click('.need[data-a=tofirst]').catch(async()=>{await aksi('tofirst')});await T.waitForSelector('.it.kilat');
// 7. Final Check: tombol utama selalu mengarah ke yang kurang, Submit hanya muncul bila lengkap
await aksi('final');assert.equal(await T.locator('[data-a=submit]').count(),0);assert.match(await T.locator('footer.f .btn').innerText(),/^Lengkapi \d+ bagian lagi$/);await T.click('footer.f .btn');assert.notEqual(await judul(),'Final Check');
// label kartu Tim & Jadwal mengikuti isinya
{const kartu=async f=>{await T.evaluate(f);await aksi('openv',{id:await T.evaluate(()=>__itm.DB.visits[0].id)});return T.locator('main [data-a=go][data-v=team]').innerText()};
let k=await kartu(()=>{const v=__itm.DB.visits[0];window.__t=JSON.stringify([v.team,v.start])});assert.match(k,/Lengkap/);assert.doesNotMatch(k,/Belum/);
k=await kartu(()=>{const v=__itm.DB.visits[0];v.team=[{n:' ',j:'Lead Technician'},{n:'Teknisi Uji',j:'Technician'}]});assert.match(k,/Belum lengkap/);assert.match(k,/Belum diisi: nama Lead Technician$/);
k=await kartu(()=>{const v=__itm.DB.visits[0];v.start=''});assert.match(k,/Belum diisi: nama Lead Technician, tanggal mulai$/);if(process.env.SHOT)await T.screenshot({path:`${process.env.SHOT}/tim-kurang-${sentuh?'hp':'mouse'}.png`});
k=await kartu(()=>{const v=__itm.DB.visits[0];[v.team,v.start]=JSON.parse(window.__t)});assert.doesNotMatch(k,/Belum/)}
// 8. area sentuh minimal 44px dan tidak ada geser ke samping di layar isian
for(const [l,d] of [['equip',{}],['opens',{k:'V',s:'G2'}],['opens',{k:'V',s:'G3'}],['weigh',{}],['notes',{}],['final',{}]]){await aksi(l,d);const kecil=await T.evaluate(()=>[...document.querySelectorAll('#app button,#app input:not([type=file]),#app select,#app textarea,#app label.cam')].filter(e=>!e.closest('.hint')).map(e=>[e.outerHTML.slice(0,90),e.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.height<43.5||r.width<43.5)).map(([h,r])=>h+' '+r.width+'x'+r.height));assert.deepEqual(kecil,[],l);assert(await T.evaluate(()=>{const m=document.querySelector('main');return m.scrollWidth<=m.clientWidth&&document.documentElement.scrollWidth<=innerWidth}),'geser samping '+l);
 if(process.env.SHOT)await T.screenshot({path:`${process.env.SHOT}/isian-${sentuh?'hp':'mouse'}-${l}${d.s||''}.png`})}
await T.context().close()}
console.log('ERR',JSON.stringify(errs));await b.close();process.exit(errs.length?1:0)})().catch(e=>{console.error('GAGAL',e.message);process.exit(1)});
