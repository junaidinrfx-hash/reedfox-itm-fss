// Uji alamat Proyek Baru: pilihan wilayah berjenjang, kode pos otomatis, isian wajib, gagal muat.
// Pakai seperti e2e.js (server tiruan mock.js di port 8099). SHOT=<folder> untuk tangkapan layar.
const {chromium}=require('playwright');const assert=require('assert');const U='http://localhost:8099/';
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const errs=[];
const A=await (await b.newContext({viewport:{width:1100,height:900},deviceScaleFactor:2})).newPage();A.setDefaultTimeout(8000);A.on('pageerror',e=>errs.push(e.message));
const shot=async n=>{if(process.env.SHOT){await A.evaluate(()=>document.activeElement&&document.activeElement.blur());await A.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));await A.waitForTimeout(300);await A.screenshot({path:process.env.SHOT+'/'+n+'.png'})}};
await A.goto(U);for(const d of '8888')await A.click(`[data-a=pin][data-v="${d}"]`);await A.waitForFunction(()=>__itm.S.role);
const np=k=>A.locator(`[data-np=${k}]`),step=()=>A.evaluate(()=>__itm.S.np.step),pv=()=>A.locator('[data-nppv]').innerText();
await A.click('[data-a=newproj]');await A.click('[data-a=npnext]');assert.equal(await step(),0);assert.match(await A.locator('.toast').innerText(),/Nama klien.*Jalan.*Provinsi.*Kode pos/);
assert.equal(await np('prov').locator('option').count(),39);assert(await np('kab').isDisabled()&&await np('kec').isDisabled());
await np('client').fill('PT Klien Contoh');await np('site').fill('Menara Contoh');await np('jl').fill('Jl. Contoh Raya ');
// gagal muat, lalu coba lagi
await A.route('**/wilayah/31.json',r=>r.abort());await np('prov').selectOption('31');await A.locator('[data-a=wilul]').waitFor();await A.unroute('**/wilayah/31.json');await A.click('[data-a=wilul]');
await A.waitForFunction(()=>!document.querySelector('[data-np=kab]').disabled);assert.equal(await np('client').inputValue(),'PT Klien Contoh');
// cari kelurahan: gagal muat, tidak ditemukan, lalu pilih; bagian atasnya ikut terisi walau provinsinya sudah terlanjur lain
const kel=A.locator('[data-npk]'),usul=A.locator('[data-npl]');await np('prov').selectOption('51');await A.route('**/wilayah/semua.json',r=>r.abort());await kel.fill('karet');await A.waitForFunction(()=>/belum bisa/.test(document.querySelector('[data-npl]').textContent));await A.unroute('**/wilayah/semua.json');
await kel.fill('qwzx');await A.waitForFunction(()=>/Tidak ditemukan/.test(document.querySelector('[data-npl]').textContent));
await kel.fill('karet kun');await usul.locator('button').first().waitFor();assert.match(await usul.locator('button').first().innerText(),/Karet Kuningan\s+Kec\. Setiabudi, Jakarta Selatan, DKI Jakarta 12940/);if(process.env.SHOT){await A.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));await A.waitForTimeout(200);await A.screenshot({path:process.env.SHOT+'/kelurahan.png'})}await kel.press('Enter');
assert.deepEqual(await A.evaluate(()=>['prov','kab','kec','kel','kp'].map(k=>__itm.S.np[k])),['31','Kota Administrasi Jakarta Selatan','Setiabudi','Karet Kuningan','12940']);assert.equal(await np('kec').inputValue(),'Setiabudi');assert.equal(await kel.inputValue(),'Karet Kuningan');
// nama kembar dipersempit dengan nama kecamatan; mengetik ulang tanpa memilih = belum lengkap
await kel.fill('menteng');await usul.locator('button').first().waitFor();assert.match(await usul.locator('button').first().innerText(),/Menteng Atas/);await kel.fill('sanur denpasar');await A.waitForFunction(()=>/Denpasar Selatan/.test(document.querySelector('[data-npl]').textContent));await A.click('[data-a=npnext]');assert.equal(await step(),0);assert.match(await A.locator('.toast').innerText(),/Kelurahan/);
await kel.fill('karet kuningan');await usul.locator('button').first().click();assert.equal(await np('kp').inputValue(),'12940');
assert.equal(await pv(),'Menara Contoh, Jl. Contoh Raya, Karet Kuningan, Kecamatan Setiabudi, Jakarta Selatan 12940');await np('lt').fill('27th Floor');assert.equal(await pv(),'Menara Contoh, 27th Floor, Jl. Contoh Raya, Karet Kuningan, Kecamatan Setiabudi, Jakarta Selatan 12940');await shot('alamat');
// kode pos bisa diubah, hanya angka; ganti provinsi mengosongkan turunannya
await np('kp').fill('12a9');assert.equal(await np('kp').inputValue(),'129');await A.click('[data-a=npnext]');assert.equal(await step(),0);
await np('prov').selectOption('51');await A.waitForFunction(()=>!document.querySelector('[data-np=kab]').disabled);assert.equal(await np('kab').inputValue(),'');assert.equal(await np('kp').inputValue(),'');
await np('kab').selectOption('Kota Denpasar');await np('kec').selectOption('Denpasar Selatan');assert.equal(await kel.inputValue(),'');await kel.click();await usul.locator('button').first().waitFor();assert.equal(await usul.locator('button').count(),10);await usul.locator('button',{hasText:'Panjer'}).click();assert.match(await np('kp').inputValue(),/^80\d{3}$/);assert.match(await pv(),/, Kota Denpasar, Bali 80\d{3}$/);
await A.setViewportSize({width:390,height:900});assert(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot('alamat-hp');await A.setViewportSize({width:1100,height:900});
await A.click('[data-a=npnext]');await A.fill('[data-tm="np:0:n"]','Lead Uji');await A.click('[data-a=npprev]');assert.equal(await np('kab').inputValue(),'Kota Denpasar');await A.click('[data-a=npnext]');await A.click('[data-a=npnext]');await A.fill('[data-npa="0:n"]','Ruang Server');await A.click('[data-a=npnext]');
assert.match(await A.evaluate(()=>__itm.DB.visits[0].addr),/^27th Floor, Jl\. Contoh Raya, .+, Kecamatan .+, Kota Denpasar, Bali 80\d{3}$/);
assert.deepEqual(errs,[]);console.log('Alamat proyek: semua langkah OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
