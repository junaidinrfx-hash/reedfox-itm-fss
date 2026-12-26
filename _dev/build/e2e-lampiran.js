// Uji lampiran Report (unggah PDF oleh Admin), Jenis Tanda Tangan, Tanggal Laporan, dan jam foto dari EXIF.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar & PDF hasil.
const {chromium}=require('playwright');const assert=require('assert');const fs=require('fs');const path=require('path');const U='http://localhost:8099/';
const FOTO=fs.readFileSync(path.join(__dirname,'foto.jpg'));
// sisipkan EXIF DateTimeOriginal ke JPEG
const exif=(jpg,t)=>{const T=Buffer.alloc(8+2+12+4+2+12+4+20);T.write('II');T.writeUInt16LE(42,2);T.writeUInt32LE(8,4);T.writeUInt16LE(1,8);T.writeUInt16LE(0x8769,10);T.writeUInt16LE(4,12);T.writeUInt32LE(1,14);T.writeUInt32LE(26,18);
 T.writeUInt16LE(1,26);T.writeUInt16LE(0x9003,28);T.writeUInt16LE(2,30);T.writeUInt32LE(20,32);T.writeUInt32LE(44,36);T.write(t+'\0',44,'latin1');const b=Buffer.concat([Buffer.from('Exif\0\0','latin1'),T]),h=Buffer.from([0xFF,0xE1,0,0]);h.writeUInt16BE(b.length+2,2);return Buffer.concat([jpg.subarray(0,2),h,b,jpg.subarray(2)])};
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const raw=async()=>JSON.parse(await (await fetch(U+'__state')).text()),doc=async()=>Object.values((await raw()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,acceptDownloads:true,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m+' '+JSON.stringify((await doc()||{}).lamp))};
const g=await mk(600,800),pdf=async(t,n)=>{await g.setContent(Array.from({length:n},(_,i)=>`<div style="break-after:${i<n-1?'page':'auto'}">${t} ${i+1}</div>`).join(''));return g.pdf({format:'A4'})};
const F=async(name,t,n)=>({name,mimeType:'application/pdf',buffer:await pdf(t,n)});
const A=await mk(1366,900),T=await mk(390,844);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT BRI Uji');await A.fill('[data-np=site]','Gedung Uji');await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
await A.evaluate(()=>{const v=__itm.DB.visits[0];v.areas[0].sys={...(v.areas[0].sys||{}),pnl:'Addressable Systems'};__itm.SYNC.mark(v.id);Object.assign(__itm.S,{vid:v.id,aid:v.areas[0].id})});
await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.v=__itm.DB.visits[0].id;x.dataset.id=x.dataset.v;document.querySelector('#app').appendChild(x);x.click()});await A.evaluate(()=>{__itm.S.tab='sum'});
if(!await A.locator('[data-lampcard]').count())await A.click('[data-a=tab][data-v=sum]');await A.waitForSelector('[data-lampcard]');
const up=async(k,...f)=>{const n=await A.locator('[data-lampcard] [data-a=lampdel]').count();await A.locator(`[data-lamp="${k}"]`).setInputFiles(f);await A.waitForFunction(m=>document.querySelectorAll('[data-lampcard] [data-a=lampdel]').length===m,n+f.length,{timeout:20000}).catch(async()=>{throw new Error('unggah '+k+': '+await A.evaluate(()=>((document.querySelector('.toast')||{}).innerText||'')+' busy='+__itm.S.lampBusy+' '+JSON.stringify(__itm.DB.visits[0].lamp||{}).slice(0,200)))})};
const aid=await A.evaluate(()=>__itm.DB.visits[0].areas[0].id);
// unggah semua jenis
await up('spk',await F('SPK.pdf','SPKX',2));await up('mop',await F('MOP.pdf','MOPX',1));await up('cal',await F('Kalibrasi 1.pdf','CALA',1),await F('Kalibrasi 2.pdf','CALB',2));await g.setContent('<h1>SLDX 1</h1>');await up('sld',{name:'SLD.pdf',mimeType:'application/pdf',buffer:await g.pdf({format:'A3',landscape:true})});await up('ev:'+aid,await F('Event.pdf','EVTX',1));await up('bast',await F('BAST.pdf','BASTX',1));
let d=await until(s=>s.lamp&&s.lamp.bast&&s.lamp.bast.length===1,'lampiran tersimpan');assert.equal(d.lamp.cal.length,2);assert.equal(d.lamp.cal[1].pg,2);assert(d.lamp.spk[0].id.startsWith('f:'));assert.equal(d.lamp.ev[aid][0].n,'Event.pdf');
// file besar (20 MB) dikirim per bagian; bagian yang gagal diulang; isinya di server sama persis
const besar=Buffer.from(await A.evaluate(async()=>{const L=window.PDFLib||PMReport.PDFLib,p=await L.PDFDocument.create();p.addPage().drawText('BESARX 1',{size:24,x:50,y:500});const r=new Uint8Array(20*1048576);for(let i=0;i<r.length;i+=65536)crypto.getRandomValues(r.subarray(i,i+65536));p.context.register(p.context.stream(r));const u=await p.save();let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}),'base64');assert(besar.length>20*1048576);
await fetch(U+'__gagal=2');await up('cal',{name:'Besar.pdf',mimeType:'application/pdf',buffer:besar});d=await until(s=>s.lamp.cal.length===3,'file besar tersimpan');
{const s=await raw(),x=s.photos[d.lamp.cal[2].id.slice(2)];assert.equal(x.len,besar.length);assert.equal(x.sha,require('crypto').createHash('sha256').update(besar).digest('hex'));assert.equal(s.calls.filter(c=>c==='filePart').length,5,'3 bagian + 2 ulang')}
// bukan PDF ditolak, tidak menambah data
await A.locator('[data-lamp="mop"]').setInputFiles({name:'palsu.pdf',mimeType:'application/pdf',buffer:Buffer.from('bukan pdf')});await A.waitForFunction(()=>/bukan PDF/.test((document.querySelector('.toast')||{}).innerText||''));assert.equal((await doc()).lamp.mop.length,1);
// jenis tanda tangan & tanggal laporan
await A.click('[data-a=vesign][data-v="1"]');await A.fill('[data-vf=aprN]','Penanda Uji');await A.fill('[data-vf=repDate]','2026-12-28');await until(s=>s.esign===true&&s.repDate==='2026-12-28','esign & tanggal');
if(process.env.SHOT){await A.setViewportSize({width:1366,height:2400});await A.screenshot({path:process.env.SHOT+'/lampiran.png'});await A.setViewportSize({width:1366,height:900})}
// teknisi memegang versi lama: isian Admin tidak tertimpa
await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);await T.evaluate(()=>{const v=__itm.DB.visits[0];delete v.lamp;delete v.repDate;v.esign=false;v.areas[0].cek='tek';__itm.SYNC.mark(v.id);__itm.SYNC.flush()});
d=await until(s=>s.areas[0].cek==='tek','kiriman teknisi');assert.equal(d.aprN,'Penanda Uji');assert(d.lamp&&d.lamp.spk.length===1);assert.equal(d.repDate,'2026-12-28');assert.equal(d.esign,true);
assert.equal(await T.evaluate(()=>document.querySelectorAll('[data-lampcard]').length),0);
// jam foto: EXIF dipakai, tanpa EXIF & file lama = tanpa jam
await T.evaluate(()=>{const v=__itm.DB.visits[0];Object.assign(__itm.S,{vid:v.id,aid:v.areas[0].id});for(const k of ['F:Q1','F:Q2','F:QX']){const i=document.createElement('input');i.type='file';i.dataset.ph=k;i.id='uj'+k.slice(2);document.querySelector('#app').appendChild(i)}});
const tm=k=>T.evaluate(k=>((__itm.DB.visits[0].areas[0].res||{})[k]||{}).tm,k);
await T.locator('#ujQ1').setInputFiles({name:'a.jpg',mimeType:'image/jpeg',buffer:exif(FOTO,'2026:12:17 19:42:10')});await T.waitForFunction(()=>((__itm.DB.visits[0].areas[0].res||{})['F:Q1']||{}).tm==='19:42');
await T.evaluate(()=>{if(!document.querySelector('#ujQ2')){const i=document.createElement('input');i.type='file';i.dataset.ph='F:Q2';i.id='ujQ2';document.querySelector('#app').appendChild(i)}});
const lama=path.join(require('os').tmpdir(),'foto-lama.jpg');fs.writeFileSync(lama,FOTO);fs.utimesSync(lama,1.7e9,1.7e9);await T.locator('#ujQ2').setInputFiles(lama);await T.waitForFunction(()=>((__itm.DB.visits[0].areas[0].res||{})['F:Q2']||{}).ph);assert.equal(await tm('F:Q2'),undefined);
await until(s=>/"d:/.test(JSON.stringify(s.areas[0].res['F:Q2']||{})),'foto terkirim');
// foto detektor satu per tipe: Smoke + Heat + HSSD
await T.evaluate(()=>{const a=__itm.DB.visits[0].areas[0];a.eq={...(a.eq||{}),A3:4,A5:2,A14:1};a.eqOk=true;a.res['V:B1']={s:'ok'};const x=document.createElement('button');x.dataset.a='opens';x.dataset.k='V';x.dataset.s='G1';document.querySelector('#app').appendChild(x);x.click()});
await T.waitForSelector('#it-B1 .slot');assert.deepEqual(await T.locator('#it-B1 .slot .grow').allInnerTexts(),['Bersihkan Smoke Detector (Photoelectric)','Bersihkan Heat Detector','Bersihkan High Sensitivity Smoke Detection (HSSD)']);
// kotak foto mengikuti Equipment List: yang jumlahnya 0 tidak diminta
for(const [eq,n] of [[{A3:4,A5:0,A14:0},['Smoke Detector (Photoelectric)']],[{A3:0,A5:0,A14:1},['High Sensitivity Smoke Detection (HSSD)']],[{A3:4,A5:2,A14:1},['Smoke Detector (Photoelectric)','Heat Detector','High Sensitivity Smoke Detection (HSSD)']]]){await T.evaluate(eq=>{Object.assign(__itm.DB.visits[0].areas[0].eq,eq);const x=document.createElement('button');x.dataset.a='opens';x.dataset.k='V';x.dataset.s='G1';document.querySelector('#app').appendChild(x);x.click()},eq);assert.deepEqual(await T.locator('#it-B1 .slot .grow').allInnerTexts(),n.map(x=>'Bersihkan '+x))}
for(const [k,m] of [['A3',1],['A5',2],['A14',3]]){await T.locator(`#it-B1 [data-slot="${k}"][data-ph]`).setInputFiles({name:k+'.jpg',mimeType:'image/jpeg',buffer:exif(FOTO,'2026:12:17 17:0'+m+':00')});await T.waitForFunction(()=>document.querySelector('.pf button'));await T.locator('.pf button').first().click();await T.waitForFunction(k=>(((__itm.DB.visits[0].areas[0].res['V:B1']||{}).phs||{})[k]||[]).length===1,k)}
if(process.env.SHOT){await T.locator('#it-B1').screenshot({path:process.env.SHOT+'/hssd.png'})}
await until(s=>{const p=(s.areas[0].res['V:B1']||{}).phs||{};return ['A3','A5','A14'].every(k=>/^d:/.test((p[k]||[])[0]))},'foto detektor terkirim');
// panel tanpa tampilan countdown: sekali ketuk = Pass + Remarks seragam, detik masuk VALUE
{const N='Countdown tdk tampil di panel',R=k=>T.evaluate(k=>{const r=__itm.DB.visits[0].areas[0].res['F:'+k]||{};return [r.s||'',r.rm||'',r.v||'']},k),tk=k=>T.locator(`#it-${k} [data-a=ncd]`).click(),
 ke=x=>T.evaluate(x=>{const v=__itm.DB.visits[0],a=v.areas[0];if(x==='C'){a.eq=a.eq||{};a.eq.A7=a.eq.A7||1}__itm.S.vid=v.id;__itm.S.aid=a.id;openSec('F',x)},x);
 await ke('A');assert.equal(await T.locator('[data-a=ncd]').count(),1);await T.evaluate(()=>{__itm.DB.visits[0].areas[0].res['F:A8']={s:'na',rm:'Countdown tdk muncul'}});
 await T.evaluate(()=>{const a=__itm.DB.visits[0].areas[0];a.eq=a.eq||{};a.eq.B1=a.eq.B1||1;a.lw={e:'20',i:'23',t:'45'};a.res['V:E10']={s:'ok'}});
 await tk('A8');assert.deepEqual(await R('A8'),['ok',N,'']);await T.fill('#it-A8 [data-val]','30');await T.press('#it-A8 [data-val]','Tab');assert.deepEqual(await R('A8'),['ok',N,'30']);if(process.env.SHOT){await T.waitForTimeout(150);await T.locator('#it-A8').screenshot({path:process.env.SHOT+'/ncd.png'})}
 await T.locator('#it-A8 .s-bad').click();assert.deepEqual(await R('A8'),['bad','','']);await tk('A8');await tk('A8');assert.deepEqual(await R('A8'),['ok','',''],'ketuk lagi = dilepas');await tk('A8');await T.fill('#it-A8 [data-val]','30');await T.press('#it-A8 [data-val]','Tab');
 await ke('C');assert.equal(await T.locator('[data-a=ncd]').count(),3);for(const k of ['C4','C2','C6']){await tk(k);assert.deepEqual(await R(k),['ok',N,''])}if(process.env.SHOT)await T.screenshot({path:process.env.SHOT+'/ncd-c.png',fullPage:true});
 await until(s=>{const r=s.areas[0].res;return (r['F:C6']||{}).rm===N&&(r['F:A8']||{}).v==='30'},'countdown terkirim')}
// Report: semua lampiran masuk, dibaca dari server (cache dikosongkan)
await A.evaluate(async()=>{await __itm.SYNC.pull();for(const x of __itm.DB.visits[0].lamp.cal)await __itm.PH.del(x.id)});
const buat=async n=>{await A.evaluate(()=>{const v=__itm.DB.visits[0];Object.assign(__itm.S,{vid:v.id});const x=document.createElement('button');x.dataset.a='odoc';x.dataset.v='report';document.querySelector('#app').appendChild(x);x.click()});
 await A.waitForSelector('[data-rpdf] iframe, [data-rpdf] .rpst:not(:has(.spin))',{timeout:90000});assert(await A.locator('[data-rpdf] iframe').count(),await A.locator('[data-rpdf]').innerText());
 const u=await A.evaluate(async()=>{const r=new Uint8Array(await (await fetch(document.querySelector('[data-rpdf] iframe').src)).arrayBuffer());let s='';for(let i=0;i<r.length;i+=32768)s+=String.fromCharCode.apply(null,r.subarray(i,i+32768));return btoa(s)});
 const f=path.join(process.env.SHOT||require('os').tmpdir(),n);fs.writeFileSync(f,Buffer.from(u,'base64'));await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.id=__itm.DB.visits[0].id;x.dataset.v=x.dataset.id;document.querySelector('#app').appendChild(x);x.click()});await A.evaluate(()=>{__itm.S.tab='sum'});if(!await A.locator('[data-lampcard]').count())await A.click('[data-a=tab][data-v=sum]');return require('child_process').execFileSync('pdftotext',['-layout',f,'-']).toString().split('\f')};
{const pos=(P,s)=>P.findIndex(x=>x.includes(s));
 let P=await buat('lampiran-1.pdf');const U1=['SPKX 1','SPKX 2','MOPX 1','CALA 1','CALB 1','CALB 2','BESARX 1','SLDX 1','EVTX 1','BASTX 1'].map(s=>pos(P,s));assert(U1.every((x,i)=>x>0&&(!i||x>U1[i-1])),'urutan '+U1);assert(/single line diagram/i.test(P[pos(P,'SLDX 1')-1]),'sampul SLD');assert(P.some(x=>/Equipment Calibration Certificate/.test(x)&&/Single Line Diagram/.test(x))&&!/calibration certificates/i.test(P.join(' ')),'nama sertifikat kalibrasi');assert(pos(P,'SLDX 1')<P.findIndex((x,i)=>i>3&&/EQUIPMENT LIST/.test(x)&&/APPENDIX/.test(x)),'SLD sebelum Equipment List');assert(/electronic|elektronik/i.test(P.join(' ')),'catatan TTD digital');const tt=P[pos(P,'CHECKED BY')]||'';assert(tt.includes('APPROVED BY')&&tt.indexOf('APPROVED BY')<tt.indexOf('CHECKED BY'),'2 TTD, BRI: klien di kiri');assert(/DESEMBER 2026/.test(P[0]));
 {const t=P.join(' ');assert(/30 detik/.test(t)&&t.split('Countdown tdk tampil di panel').length>=5,'countdown di Report');assert(/label kapasitas agent\s+23 kg/.test(t)&&!/Agent 23 kg/.test(t),'berat agent tanpa kata Agent')}
 {const h=P.slice(P.findIndex(x=>/PHOTO DOCUMENTATION/.test(x)&&/APPENDIX/.test(x))).join(' ').replace(/\s+/g,' ');assert(/Heat Detector/.test(h)&&/High Sensitivity Smoke/.test(h),'foto Heat & HSSD di Report')}
 // Field Inspection Form: unggahan menggantikan Form ITM
 await A.click('[data-a=vformsrc][data-v=pdf]');await up('form',await F('Form.pdf','FORMX',1));await A.locator('[data-lampcard] [data-a=lampdel][data-v="sld|0"]').click();await until(s=>s.lamp.sld.length===0,'hapus SLD');P=await buat('lampiran-2.pdf');assert(!/single line/i.test(P.join(' ')),'tanpa SLD: tidak disebut di Report');assert(pos(P,'FORMX 1')>pos(P,'EVTX 1')&&pos(P,'FORMX 1')<pos(P,'BASTX 1'));}
// hapus
await A.locator('[data-lampcard] [data-a=lampdel][data-v="mop|0"]').click();await until(s=>s.lamp.mop.length===0,'hapus');
assert.deepEqual(errs,[]);console.log('Lampiran Report: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
