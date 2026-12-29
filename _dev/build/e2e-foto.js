// Uji salinan foto asli ke HP teknisi: Android diunduh otomatis, iPhone lewat tombol Simpan (menu bagikan ditiru).
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const AND='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36',IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const mk=async(w,h,ua)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,acceptDownloads:true,...(ua?{userAgent:ua}:{})});if(ua===IOS)await c.addInitScript(()=>{window.__bagi=[];window.__batal=false;navigator.canShare=()=>true;navigator.share=async d=>{if(window.__batal)throw new DOMException('batal','AbortError');window.__bagi.push(d.files.map(f=>[f.name,f.size]))}});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));return p};
const pin=async(p,x)=>{for(const d of x)await p.click(`[data-a=pin][data-v="${d}"]`);await p.waitForFunction(()=>__itm.S.role)};
const isi=p=>p.locator('#app').innerText();const shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(500);await p.screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
const A=await mk(1190,1000);await A.goto(U);await pin(A,'8888');
const proyek=async(c,s)=>{await A.click('[data-a=newproj]');await A.fill('[data-np=client]',c);await A.fill('[data-np=site]',s);await A.evaluate(()=>Object.assign(__itm.S.np,{prov:'31',kab:'Kota Administrasi Jakarta Selatan',jl:'Jl. Uji No. 1',kel:'Karet Kuningan',kec:'Setiabudi',kp:'12940'}));await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]')};
await proyek('PT Foto','Gedung Foto');for(let i=0;i<40&&!Object.keys(JSON.parse(await (await fetch(U+'__state')).text()).docs).length;i++)await A.waitForTimeout(250);
const jpg=Buffer.from(await A.evaluate(()=>{const c=document.createElement('canvas');c.width=1600;c.height=1200;const g=c.getContext('2d');g.fillStyle='#5B6386';g.fillRect(0,0,1600,1200);return c.toDataURL('image/jpeg',.9).split(',')[1]}),'base64');
const f=n=>({name:n,mimeType:'image/jpeg',buffer:jpg});
const area=async p=>{await p.waitForFunction(()=>__itm.DB.visits.length===1);await p.locator('[data-a=opena]').first().click();await p.waitForFunction(()=>__itm.S.view==='area')};
const awal=async p=>{await p.click('[data-a=openP]');await p.locator('input[data-ph]').first().waitFor({state:'attached'})};
const kembali=async(p,v)=>{await p.evaluate(v=>{const x=document.createElement('button');x.dataset.a='go';x.dataset.v=v;document.querySelector('#app').appendChild(x);x.click()},v)};
// Android: foto asli terunduh dengan nama site dan ruangan, tanpa kartu
const T=await mk(390,844,AND);await T.goto(U);await pin(T,'0000');await area(T);await awal(T);
let[d]=await Promise.all([T.waitForEvent('download'),T.locator('input[data-ph]').first().setInputFiles(f('cam.jpg'))]);
assert.match(d.suggestedFilename(),/^Gedung Foto - .+ - \d{8}-\d{6}\.jpg$/);assert.equal(require('fs').readFileSync(await d.path()).length,jpg.length);console.log('Android:',d.suggestedFilename());
await T.waitForFunction(()=>Object.values(__itm.DB.visits[0].areas[0].res).some(r=>(r.ph||[]).length));await kembali(T,'area');assert.doesNotMatch(await isi(T),/belum di galeri/);
// foto lama yang dipilih dari galeri tidak diunduh lagi, foto baru tetap
let n=0;T.on('download',()=>n++);await kembali(T,'notes');
await T.locator('[data-extra]').evaluate((el,b64)=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),d=new DataTransfer();d.items.add(new File([u],'lama.jpg',{type:'image/jpeg',lastModified:Date.now()-864e5}));d.items.add(new File([u],'baru.jpg',{type:'image/jpeg'}));el.files=d.files;el.dispatchEvent(new Event('change',{bubbles:true}))},jpg.toString('base64'));
await T.waitForFunction(()=>__itm.DB.visits[0].areas[0].extra.length===2);await T.waitForTimeout(500);assert.equal(n,1);
// iPhone: diantre, bertahan setelah aplikasi dibuka ulang, batal tidak menghapus, simpan sekaligus
const I=await mk(390,844,IOS);await I.goto(U);await pin(I,'0000');await area(I);await awal(I);
for(let i=0;i<2;i++){await I.locator('input[data-ph]').first().setInputFiles(f('image.jpg'));await I.waitForTimeout(400)}
await kembali(I,'area');const m=+(await isi(I)).match(/(\d+) foto belum di galeri HP/)[1];assert.equal(m,2);await I.locator('main').evaluate(e=>e.scrollTop=0);await shot(I,'foto-iphone');await kembali(I,'visit');assert.match(await isi(I),/2 foto belum di galeri HP/);await shot(I,'foto-iphone-visit');await kembali(I,'final');assert.match(await isi(I),/2 foto belum di galeri HP/);await shot(I,'foto-iphone-final');
await I.reload();await I.waitForFunction(()=>/2 foto belum di galeri HP/.test(document.querySelector('#app').innerText));await shot(I,'foto-iphone-home');
await I.evaluate(()=>{window.__batal=true});await I.click('[data-a=galsave]');await I.waitForTimeout(200);assert.match(await isi(I),/2 foto belum di galeri HP/);
await I.evaluate(()=>{window.__batal=false});await I.click('[data-a=galsave]');await I.waitForFunction(()=>window.__bagi.length===1);await I.waitForTimeout(300);const g=await I.evaluate(()=>window.__bagi[0]);assert.equal(g.length,2);assert.equal(g[0][1],jpg.length);assert.doesNotMatch(await isi(I),/belum di galeri/);
await I.reload();await I.waitForFunction(()=>__itm.S.role);await I.waitForTimeout(400);assert.doesNotMatch(await isi(I),/belum di galeri/);
// v.noWm: foto visit itu tidak diberi watermark; visit lain tetap
{const foto=()=>T.evaluate(()=>Object.values(__itm.DB.visits[0].areas[0].res).flatMap(r=>r.ph||[])),gelap=x=>T.evaluate(async x=>{const im=new Image();im.src=await __itm.PH.get(x);await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);return g.getImageData(5,im.height-3,1,1).data[0]<70},x);
await T.waitForFunction(()=>Object.values(__itm.DB.visits[0].areas[0].res).flatMap(r=>r.ph||[]).every(x=>/^d:/.test(x)));const L1=await foto();assert.equal(await gelap(L1[0]),true,'watermark biasa');await T.evaluate(()=>{__itm.DB.visits[0].noWm=1});await kembali(T,'area');await awal(T);const lama=await T.evaluate(()=>JSON.stringify(__itm.DB.visits[0].areas[0].res));await T.locator('input[data-ph]').first().setInputFiles(f('cam2.jpg'));await T.waitForFunction(x=>JSON.stringify(__itm.DB.visits[0].areas[0].res)!==x,lama);await T.waitForFunction(()=>Object.values(__itm.DB.visits[0].areas[0].res).flatMap(r=>r.ph||[]).every(x=>/^d:/.test(x)));const baru=(await foto()).filter(x=>!L1.includes(x));assert.equal(baru.length,1);assert.equal(await gelap(baru[0]),false,'noWm tanpa watermark')}
// Admin dan komputer tidak ikut
assert.doesNotMatch(await isi(A),/belum di galeri/);
assert.deepEqual(errs,[]);console.log('Foto ke HP: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
