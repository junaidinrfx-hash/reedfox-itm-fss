# Sumber kode ReedFOX ITM FSS

Semua sumber untuk membangun dan memasang aplikasi ada di folder ini. File di akar repo (`index.html`, `config.js`, `sw.js`, `manifest.webmanifest`) adalah **hasil build**, jangan diubah langsung.

## Isi

| File | Isi |
|---|---|
| `build/prototipe.html` | Prototipe sumber (tampilan + logika, data demo). Semua perubahan tampilan dilakukan di sini. |
| `build/sync.js` | Modul sinkron, login, foto (disuntik ke prototipe saat build). |
| `build/build.py` | Patch prototipe → web app di akar repo. |
| `build/api_url.txt` | Alamat server Apps Script `/exec`. |
| `build/report-engine.src.js` | Sumber mesin PDF Report PM. Setelah diubah: `npx terser _dev/build/report-engine.src.js -c -m --comments some -o _dev/build/report-engine.js`, lalu jalankan `build.py`. |
| `build/mock.js`, `build/e2e.js`, `build/foto.jpg` | Server tiruan + uji ujung ke ujung (Playwright). |
| `server/Kode.gs` | Kode.gs aplikasi lama yang LIVE (doGet `?app=itm`, `login`, `auth_`, `getThumbs`, dll). |
| `server/App2.gs` | Server ITM (doPost, sinkron, foto, AI Gemini). |
| `server/appsscript.json` | Manifest proyek Apps Script (salinan 17 Des). |

Kode.gs dan App2.gs disalin dari editor Apps Script 19 Des 2026 (SHA-256 dicocokkan):
- Kode.gs `dbfa37ef6fd68a77da5e0754b8e30d6e19541195f4e674a4ff0a9e1b04e48427`
- App2.gs `80bb7b6fe98fe9aad8e517638c10db17b13a09d51978f9fb415dd46f3bf7b1a0`

Tidak ada di repo: file ITM.html di Apps Script (= `index.html` hasil build), serta Index.html dan "Mesin Laporan PM.js" aplikasi lama yang dibaca Kode.gs dari folder sumber di Google Drive.

## Build

```
python3 _dev/build/build.py            # tulis hasil ke akar repo
python3 _dev/build/build.py /tmp/out   # tulis ke folder lain
```
Build dari prototipe yang sama harus menghasilkan file yang identik dengan akar repo.

## Uji dengan server tiruan

```
ITM_API=http://localhost:8099/api python3 _dev/build/build.py /tmp/itm-uji
node _dev/build/mock.js /tmp/itm-uji 8099 &
node _dev/build/e2e.js        # butuh paket playwright; CHROME=<path> bila perlu
node _dev/build/e2e-ruangan.js # uji Tambah Ruangan (mock.js diulang dulu)
node _dev/build/e2e-isian.js  # uji alur pengisian teknisi: ketukan, fokus, Kembali/Lanjut, area sentuh (mock.js kosong)
node _dev/build/e2e-menu.js   # uji menu samping: tiap menu membuka halamannya sendiri (mock.js kosong)
node _dev/build/e2e-tabung.js # uji Daftar Tabung (jalankan ulang mock.js dulu supaya datanya kosong)
node _dev/build/e2e-baterai.js  # uji baterai panel (mock.js kosong)
node _dev/build/e2e-hydrotest.js # uji stamping tabung: hydrotest lewat = Fail + keterangan otomatis (mock.js kosong)
node _dev/build/e2e-eventhistory.js # uji item Panel Event History: hanya panel Addressable (mock.js kosong)
node _dev/build/e2e-beratlabel.js # uji berat & foto label per tabung: isian, Weighing, Form, Report (mock.js kosong)
node _dev/build/e2e-equipment.js # uji Admin mengisi Equipment List, teknisi mencocokkan (mock.js kosong)
node _dev/build/e2e-bast.js   # uji Buat BAST selain BRI (mock.js kosong; butuh pdftotext)
node _dev/build/e2e-khusus.js  # uji visit khusus Admin yang disembunyikan dari teknisi (mock.js kosong)
node _dev/build/e2e-visit.js    # uji pilihan Visit sekarang di Proyek baru (mock.js kosong; butuh pdftotext)
node _dev/build/e2e-lampiran.js # uji lampiran Report, tanda tangan, jam foto EXIF (mock.js kosong; butuh pdftotext)
```
Yang diuji: PIN salah, Admin membuat proyek, Teknisi menarik visit, foto terkirim, mode offline lalu online, Admin melihat foto, sesi tetap setelah reload. Akhir yang benar: `ERR []`.

## Pasang ke Apps Script

1. Commit & push ke `main` (GitHub Pages ikut).
2. Editor Apps Script (akun pemilik, `/u/0/`): isi file ITM.html dengan `index.html` dari commit tersebut, App2.gs/Kode.gs bila berubah, simpan.
3. Deploy → Kelola deployment → edit → Versi baru → Terapkan. Tulis nomor versi di pesan commit berikutnya.
