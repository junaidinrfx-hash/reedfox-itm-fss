// Uji menu samping di laptop: tiap menu membuka halamannya sendiri. Data contoh.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const raw=async()=>JSON.parse(await (await fetch(U+'__state')).text()),doc=async()=>Object.values((await raw()).docs)[0];
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},timezoneId:'Asia/Jakarta'});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const until=async(f,m)=>{for(let i=0;i<60;i++){const s=await doc();if(s&&f(s))return s;await new Promise(r=>setTimeout(r,250))}throw new Error('timeout: '+m)};
const shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/'+n+'.png'})};
const A=await mk(1440,900);await A.goto(U);await pin(A,'8888');
const MENU=[['Pending Review','Pending Review'],['On Site','On Site'],['Jadwal','Jadwal'],['CFSE Sign Queue','CFSE Sign Queue'],['Report Issued','Report Issued']];
const menu=async(l,p=A)=>{await p.locator('.snav>button',{hasText:l}).click()};
// buka menu, pastikan pindah ke halamannya, menu yang benar menyala, jumlah di kepala layar dan di menu sesuai
let nd=0; // visit mendatang dari rencana kontrak
const cek=async(l,n,badge=n)=>{await menu(l);assert.equal(await A.locator('header.h b').innerText(),l);assert.equal(await A.locator('.snav>button.on').innerText().then(t=>t.split('\n')[0].trim()),l);
 assert.equal((await A.locator('header.h .chip').innerText()).trim(),l==='Jadwal'?nd+' mendatang':n+' visit',l);assert.equal(await A.locator('main [data-a=review]').count(),n,l+' baris');
 assert.equal(await A.locator('.snav>button.on i').count()?+(await A.locator('.snav>button.on i').innerText()):0,badge,l+' angka menu');if(!n)assert(await A.locator('main .emp').count(),l+' kosong diberi keterangan')};
// belum ada visit: tetap membuka halaman dengan keterangan kosong
for(const [l] of MENU)await cek(l,0);
await A.click('header.h [data-a=go]');assert.equal(await A.evaluate(()=>__itm.S.view),'ahome');
await menu('Proyek Baru');await A.fill('[data-np=client]','PT UJI COBA');await A.fill('[data-np=site]','Gedung Uji');await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-np=start]','2026-12-17');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');await until(()=>1,'visit');
const status=async s=>{await A.evaluate(s=>{const v=__itm.DB.visits[0];v.status=s==='queue'?'issued':s;v.lamp=s==='issued'?{ttd:[{id:'f:UJI',n:'R.pdf',pg:1}]}:{};__itm.SYNC.mark(v.id);__itm.SYNC.flush()},s);await until(d=>d.status===(s==='queue'?'issued':s)&&!!(d.lamp||{}).ttd===(s==='issued'),s);await menu('Beranda')};
// visit pindah halaman mengikuti statusnya, dan selalu ada di Jadwal
nd=3;for(const [st,l] of [['progress','On Site'],['submitted','Pending Review'],['queue','CFSE Sign Queue'],['issued','Report Issued']]){await status(st);
 for(const [m] of MENU)await cek(m,m===l||m==='Jadwal'?1:0,m==='Jadwal'?nd:m===l?1:0);
 // baris membuka review, Kembali pulang ke daftar asal, dari Beranda pulang ke Beranda
 await menu(l);await shot(A,'menu-'+st);await A.click('main [data-a=review]');assert.equal(await A.evaluate(()=>__itm.S.view),'review');assert.match(await A.locator('header.h b').innerText(),/^Gedung Uji/);assert.equal((await A.locator('.snav>button.on').innerText()).split('\n')[0].trim(),l);
 await A.click('header.h [data-a=go]');assert.equal(await A.locator('header.h b').innerText(),l);
 await menu('Beranda');await A.locator('main [data-a=review]').first().click();await A.click('header.h [data-a=go]');assert.equal(await A.evaluate(()=>__itm.S.view),'ahome')}
// daftar yang sedang dibuka ikut berubah begitu data dari server masuk
await status('progress');await cek('Report Issued',0);const B=await mk(1440,900);await B.goto(U);await pin(B,'8888');await B.waitForFunction(()=>__itm.DB.visits.length===1);
await B.evaluate(()=>{const v=__itm.DB.visits[0];v.status='issued';v.lamp={ttd:[{id:'f:UJI',n:'R.pdf',pg:1}]};__itm.SYNC.mark(v.id);__itm.SYNC.flush()});await until(d=>d.status==='issued','issued B');await A.evaluate(()=>__itm.SYNC.pull&&__itm.SYNC.pull());await A.waitForFunction(()=>document.querySelectorAll('main [data-a=review]').length===1&&__itm.S.view==='alist',null,{timeout:40000});
// lipat menu: tinggal ikon, isi melebar, diingat setelah muat ulang, tidak tampil di HP
{const L=()=>A.evaluate(()=>[document.querySelector('.snav').offsetWidth,Math.round(document.querySelector('main').getBoundingClientRect().width)]),[w0,m0]=await L();assert.equal(await A.getAttribute('.sntg','aria-expanded'),'true');await A.click('.sntg');const[w1,m1]=await L();assert.equal(w1,72);assert.equal(m1-m0,w0-w1);assert.equal(await A.locator('.snav>button span:visible').count(),0);assert.equal(await A.getAttribute('.sntg','aria-expanded'),'false');
await A.locator('.snav>button[title="Beranda"]').click();assert.equal(await A.evaluate(()=>__itm.S.view),'ahome');assert.equal((await L())[0],72);await A.waitForTimeout(3500);await shot(A,'menu-lipat');await A.reload();await A.waitForSelector('.snav');assert.equal((await L())[0],72,'diingat');await A.click('.sntg');assert.equal((await L())[0],w0);await A.locator('.snav>button[title="Report Issued"]').click()}
// ukuran HP: tanpa menu samping, halaman daftar tidak meluber
await A.setViewportSize({width:390,height:844});assert.equal(await A.locator('.snav').isVisible(),false);assert.equal(await A.locator('.sntg').isVisible(),false);assert(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('main *')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)));await shot(A,'menu-hp');
// menu teknisi
const T=await mk(1440,900);await T.goto(U);await pin(T,'0000');for(const [l,v] of [['Jadwal','jadwal'],['Akun','akun'],['Beranda','home']]){await menu(l,T);assert.equal(await T.evaluate(()=>__itm.S.view),v)}
assert.deepEqual(errs,[]);console.log('Menu samping: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
