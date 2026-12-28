// Uji Buat BAST (PM selain BRI): isian Admin, isi PDF, penanda tangan kosong/terisi, teknisi tidak menimpa. Data contoh.
// Pakai seperti e2e.js (mock.js kosong di port 8099; butuh pdftotext). SHOT=<folder> untuk tangkapan layar & PDF hasil.
const {chromium}=require('playwright');const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const {execFileSync}=require('child_process');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[],D=process.env.SHOT||os.tmpdir();
const doc=async()=>Object.values(JSON.parse(await (await fetch(U+'__state')).text()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,acceptDownloads:true,timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const A=await mk(1366,900);await A.goto(U);await pin(A,'8888');
await A.click('[data-a=newproj]');await A.fill('[data-np=client]','PT Contoh Klien');await A.fill('[data-np=site]','Gedung Contoh');await A.fill('[data-np=addr]','Jl. Contoh Raya No. 12, RT 001/02 Kav 3, Kelurahan Contoh, Kecamatan Uji, Jakarta Selatan, 12345.');await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
await A.evaluate(()=>{const x=document.createElement('button');x.dataset.a='review';x.dataset.id=__itm.DB.visits[0].id;x.dataset.v=x.dataset.id;document.querySelector('#app').appendChild(x);x.click()});await A.click('[data-a=tab][data-v=sum]');await A.waitForSelector('[data-bastcard]');
const toast=()=>A.evaluate(()=>(document.querySelector('.toast')||{}).innerText||'');
// tanpa nomor: ditolak
await A.click('[data-a=bastpdf]');assert.match(await toast(),/Isi Nomor BAST/);
const buat=async n=>{const[w]=await Promise.all([A.waitForEvent('download',{timeout:30000}),A.click('[data-a=bastpdf]')]);const f=path.join(D,n);await w.saveAs(f);return{nama:w.suggestedFilename(),f,t:execFileSync('pdftotext',['-layout',f,'-']).toString(),hal:+/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo',[f]).toString())[1]}},rapi=t=>t.replace(/\s+/g,' ');
await A.fill('[data-vf=bastNo]','26999');let r=await buat('bast-kosong.pdf'),t=rapi(r.t);assert.equal(r.hal,1);assert.equal(r.nama,'26999 Berita Acara Serah Terima - PT CONTOH KLIEN.pdf');
for(const x of ['No.: 26999/RFX/BAST.OPS/Desember/2026','Nama : JUNAIDIN','Nama Perusahaan : PT CONTOH KLIEN','Systems [Kunjungan Ke-1] milik PIHAK KEDUA yang beralamat di Gedung Contoh, Jl. Contoh Raya','Jakarta Selatan, 12345.','rangkap 3 [tiga]'])assert(t.includes(x),x+'\n'+r.t);assert(!/12345\.\./.test(t));
// tanggal & penanda tangan terisi; nomor mengikuti bulan tanggal serah terima; alamat panjang tetap satu halaman
await A.fill('[data-vf=bastTgl]','2027-01-05');assert.equal(await A.locator('[data-bastsfx]').innerText(),'/RFX/BAST.OPS/Januari/2027');await A.fill('[data-vf=bastN]','Budi Contoh');await A.fill('[data-vf=bastJ]','Building Manager');await A.fill('[data-vf=bastAl]',('Gedung Contoh Lantai 12, Jl. Alamat Panjang Sekali Nomor 100, '.repeat(5)).slice(0,258));
r=await buat('bast-terisi.pdf');t=rapi(r.t);assert.equal(r.hal,1);for(const x of ['Selasa','Januari','2027','Nama : BUDI CONTOH','Jabatan : Building Manager','/Januari/2027'])assert(t.includes(x),x+'\n'+r.t);
let d=await until(s=>s.bastJ==='Building Manager'&&s.bastAl,'tersimpan');
// salinan lama teknisi tidak menghapus isian BAST
const T=await mk(390,844);await T.goto(U);await pin(T,'0000');await T.waitForFunction(()=>__itm.DB.visits.length===1);await T.evaluate(()=>{const v=__itm.DB.visits[0];['bastNo','bastTgl','bastN','bastJ','bastAl'].forEach(k=>delete v[k]);v.areas[0].cek='tek';__itm.SYNC.mark(v.id);__itm.SYNC.flush()});d=await until(s=>s.areas[0].cek==='tek','teknisi');assert.equal(d.bastNo,'26999');assert.equal(d.bastN,'Budi Contoh');assert.equal(await T.locator('[data-bastcard]').count(),0);
if(process.env.SHOT){await A.fill('[data-vf=bastAl]','Gedung Contoh, Jl. Contoh Raya No. 12, Jakarta Selatan, 12345');await A.locator('[data-bastcard]').scrollIntoViewIfNeeded();await A.waitForTimeout(3000);await A.locator('[data-bastcard]').screenshot({path:D+'/kartu-bast.png'})}
// BRI: belum tersedia, formatnya lain
await A.evaluate(()=>{const v=__itm.DB.visits[0];v.client='PT BRI Uji';__itm.S._keep=true;document.querySelector('[data-a=tab][data-v=sum]').click()});assert.equal(await A.locator('[data-a=bastpdf]').count(),0);assert.match(await A.locator('[data-bastcard]').innerText(),/khusus BRI/);
assert.deepEqual(errs,[]);console.log('Buat BAST: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
