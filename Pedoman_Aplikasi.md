# Pedoman Aplikasi ReedFOX ITM FSS

Acuan tetap untuk pengembangan. Disusun 20 Des 2026 dari kode di branch `claude/project-thread-4ihyur` (PR #1). Ubah dokumen ini hanya jika ada keputusan baru yang disetujui pemilik proyek. Kondisi harian dicatat di `Status_Pengembangan.md`.

Tanda **[BELUM DIKETAHUI]** = informasi tidak ada di kode/repo dan perlu dikonfirmasi.

## 1. Tujuan

Aplikasi web (PWA) untuk pekerjaan Inspection, Testing & Maintenance (ITM) sistem pemadam kebakaran (Fire Suppression System) PT ReedFOX Ultimate Indonesia:
- Teknisi mengisi checklist per area di lapangan (Pass/Fail, foto, equipment, weighing tabung, catatan, tanda tangan), termasuk saat offline.
- Admin membuat proyek/visit, meninjau hasil, merapikan catatan dengan AI, lalu menerbitkan laporan final (Preventive Maintenance Report).

## 2. Teknologi

| Bagian | Teknologi |
|---|---|
| Tampilan & logika | Satu file HTML, JavaScript tanpa framework (`_dev/build/prototipe.html`), font Inter |
| Hasil build | `index.html`, `config.js`, `sw.js`, `manifest.webmanifest` di akar repo, disajikan GitHub Pages; salinan `index.html` juga dipakai sebagai file `ITM.html` di Apps Script (`.../exec?app=itm`) |
| Build | `_dev/build/build.py` (Python 3) mem-patch prototipe: hapus data demo, sisipkan `sync.js`, login server, foto ke IndexedDB, service worker |
| Offline | Data di `localStorage` (kunci `reedfox-itm-v1`), foto di IndexedDB, service worker cache |
| Server | Google Apps Script: `_dev/server/Kode.gs` (aplikasi lama + login/auth/foto) dan `_dev/server/App2.gs` (API ITM: `login`, `whoami`, `pull`, `push`, `photo`, `photoGet`, `remove`, `people`, `ai`) |
| Penyimpanan | Google Drive folder "ReedFOX Ops/ReedFOX ITM FSS" (dipindah 29 Des 2026 atas permintaan pemilik, tidak lagi di "ReedFOX PM Report System"): `Sistem (jangan diubah)/index.json` & `people.json`, `<Klien - Site>/<tgl> Visit n/data.json`, foto di `<Ruangan>/<1 Visual Inspection, 2 Functional Test, 3 Cylinder Weighing, 4 Pressure & Puff Test, 5 Foto Tambahan>`; ringkasan di Google Sheet "Rekap Visit ITM" |
| AI | Gemini (kunci `GEMINI_API_KEY` di Script Properties), daftar model cadangan di `A2_AI_MODELS` |
| Uji | `_dev/build/mock.js` (server tiruan) + `_dev/build/e2e.js` (Playwright) |

## 3. Struktur fitur

Peran: **Teknisi** (tampil sebagai Lead Technician) dan **Admin** (Project Administrator). Login PIN 4 digit, PIN disimpan di Script Properties.

**Teknisi** (tampilan ponsel)
- `login`: PIN.
- `home`: visit aktif, ringkasan, lompat ke tugas berikutnya.
- `jadwal`: daftar visit berjalan, terjadwal, selesai (filter, visit berikutnya).
- `akun`: profil, tim, status sinkron.
- `visit` → `team` (pilih teknisi), `area` (langkah per area):
  - `equip` (pendataan equipment), `sec` (checklist per seksi: Sebelum Mulai, Uji Maintenance Switch, Interlock & Integrasi, Detector Response Time, Pressure & Puff Test, Sebelum Pulang, dst.), `weigh` (weighing tabung), `notes` (catatan + temuan).
- `att` (peserta & tanda tangan), `final` (cek kelengkapan, submit), `done` (ringkasan + draft report), `doc` (form/laporan, cetak lewat `window.print`).

**Admin** (tampilan lebar)
- `ahome`: ringkasan visit per status.
- `newproj`: buat proyek (klien, site, jenis sistem FM-200 / Novec 1230 / CO2, rencana visit, tim, area).
- `review`: tinjau hasil, foto, temuan; AI merapikan catatan & rekomendasi; terbitkan laporan (`issue`).

Status visit: `progress` (In Progress) → `submitted` → `issued` (Report Issued, terkunci untuk Teknisi).

## 4. Aturan kerja

1. Repo `junaidinrfx-hash/reedfox-itm-fss` adalah sumber bersama kode dan catatan; dikerjakan bergantian lewat akun pribadi dan Team.
2. Sebelum mengubah aplikasi: pakai branch yang ditentukan / tercatat di `Status_Pengembangan.md`, baca kedua dokumen ini, lalu file kode terkait.
3. Ubah tampilan/logika hanya di `_dev/build/prototipe.html` (dan `sync.js`), lalu jalankan `build.py`. File di akar repo adalah hasil build, jangan diedit langsung.
4. Build dari sumber yang sama harus menghasilkan file identik dengan akar repo.
5. Setelah perubahan: jalankan pemeriksaan yang sesuai (minimal build + `cmp`; e2e bila menyentuh sinkron/login/foto), perbarui `Status_Pengembangan.md`, commit & push ke branch kerja.
6. Jangan merge ke `main` tanpa permintaan pemilik.
7. Repo publik: jangan simpan PIN, kunci API, atau data klien di repo.
8. Pasang ke Apps Script mengikuti `_dev/README.md`; catat nomor versi deployment di pesan commit berikutnya.
9. "pindah akun" = simpan status, commit, push dulu. "lanjut" = mulai dari repo dan serah terima terakhir.

## 5. Keputusan yang sudah terkonfirmasi

Diambil dari riwayat commit yang sudah ada di `main` dan PR #1:
- Bahasa tampilan: Indonesia.
- Desain layar aplikasi (disetujui pemilik 27 Des 2026): navy #1C2143 + oranye #F26A21, font Plus Jakarta Sans, latar doodle, menu samping navy di laptop, pita sapaan, kartu angka berwarna. Tidak memakai nuansa pastel, tombol berkontras tajam, atau tiruan benda (manometer, tag). Tidak berlaku untuk PDF Form Checklist dan Report.
- Login (disetujui pemilik 27 Des 2026): satu latar doodle utuh tanpa blok warna, gambar sistem dengan gas menyembur dari nozzle, tombol angka lembut, tombol Masuk jadi oranye setelah 4 angka.
- Peran Admin ditulis "Project Administrator"; Teknisi ditampilkan "Lead Technician".
- Tidak memakai skala prioritas temuan; AI tidak memakai istilah "jatuh tempo".
- Data lama tidak menimpa hasil AI/isian Admin yang lebih baru (`a2KeepNewer_`).
- Tim ReedFOX diisi Admin; tim visit otomatis diambil dari visit terakhir.
- Semua sumber kode disatukan di `_dev/` (PR #1); `_dev/sync.js` lama dihapus.
- Data dan foto di Google Drive, bukan di repo.
- PDF Form Checklist (disetujui pemilik, Des 2026): kop surat dari file asli "Kop Surat RFX Ultimate.ai" dipakai apa adanya (SVG vektor, penuh sampai tepi); cover berjudul "INSPECTION, TESTING & MAINTENANCE" (kapital, 1 baris) + "Fire Suppression Systems"; cover tanpa ringkasan hasil, tanpa blok navy, tanpa aksen garis oranye vertikal, tanpa kotak latar ikon/nomor, tanpa strip info dokumen; font cover Plus Jakarta Sans; garis pembatas tipis samar dan seragam. Judul bagian & judul kolom tabel Form Checklist berbahasa Inggris. Uraian item ditulis gaya laporan: kapital hanya di awal kalimat, nama alat & singkatan tetap kapital (mis. "Periksa kondisi fisik tabung", "Bersihkan Main Control Panel"). Value stamping tabung: "Hydrotest MM/YYYY" atau "Mfg. MM/YYYY" bila belum pernah hydrotest. Item checklist baru hanya ditampilkan untuk visit yang masih berjalan (progress) atau yang sudah mengisinya, agar laporan lama tidak berubah. Form Checklist tanpa halaman Daftar Hadir (cukup kotak tanda tangan klien & ReedFOX di akhir tiap area); halaman isi tanpa kotak info klien dan tanpa nomor halaman; header tabel navy.
- Cover Form Checklist (disetujui pemilik 22 Des 2026): tetap tata letak lama (judul 1 baris, kartu info berikon, Daftar Isi kartu) + logo klien di kanan blok judul. Gambar di cover hanya logo klien (tanpa foto/ilustrasi). Cover 2 bagian: Informasi Proyek, Daftar Isi. Isian kartu: ikon kecil abu sebaris label kapital abu (spasi huruf rapat), isian tebal navy. Data Sistem (agent, konfigurasi, supply, tipe panel) di atas Equipment List tiap area, satu kartu 4 kolom rata tengah tanpa ikon: label huruf biasa miring abu, isian kapital tebal navy, jarak rapat.
- Tulisan cover Form Checklist berbahasa INGGRIS (disetujui pemilik 22 Des 2026): Project Information (Client, Contract Number, Location, Date of Work, Scope of Work, Visit, Lead Technician, Technician, Client Representative), Table of Contents dengan "Page x"; tanggal berbulan Inggris. Ikon kartu rata kiri persis dengan tulisan (viewBox ikon dipangkas, disetujui pemilik 22 Des 2026).
- Form Checklist (pemilik, Des 2026): akhir tiap area = tabel "Recommendations" (pengganti Catatan Lapangan; dulu "Findings & Recommendations", diganti pemilik 21 Des; hanya kolom NO | RECOMMENDATION, nomor urut tanpa baris grup bagian; kolom ITEM & FINDING dihapus pemilik), lalu tanda tangan klien & ReedFOX di bawahnya. Gaya "clean" (dipilih pemilik 22 Des, menggantikan versi tabel navy): judul bagian "RECOMMENDATIONS" di atas kartu seperti bagian lain, TANPA aksen oranye di judul; rekomendasi dalam kartu bulat agak transparan, daftar bernomor 9,4px, tiap butir 1 baris (rekomendasi singkat maks ±100 karakter, langsung tindakan, tanpa alasan tambahan), dipisah garis titik samar (tanpa rekomendasi: baris titik kosong untuk tulisan tangan). TTD (versi C, dipilih pemilik 22 Des; kotak selebar kartu dinilai terlalu lebar, kotak kecil dinilai aneh): TANPA kotak/bingkai dan tanpa pil oranye; 2 kolom ±280px dibagi rata kiri-kanan (klien "Acknowledged by" kiri, ReedFOX "Performed by" kanan): label abu, nama perusahaan tebal (boleh 2 baris, tidak dipotong), ruang tanda tangan ±64px, garis, nama kapital tebal, jabatan miring oranye #F08A24; tanpa tanggal.
- Data Sistem per area (disetujui pemilik 22 Des 2026): diisi teknisi di layar Equipment List, kartu "Data Sistem": Extinguishing Agent (FM-200 (HFC-227ea), Novec 1230 (FK-5-1-12), CO2 (Carbon Dioxide), IG-100 (100% N2), IG-541 (52% N2, 40% Ar, 8% CO2), IG-55 (50% N2, 50% Ar), IG-01 (100% Ar); keterangan ditulis kecil di belakang nama; label "Extinguishing Agent", bukan "Jenis Agent"), System Configuration (Single Hazard, Single Cylinder / Single Hazard, Multiple Cylinders / Multiple Hazards, Single Cylinder / Multiple Hazards, Multiple Cylinders / Multiple Hazards, Independent Systems), Agent Supply (Primary Only (Tabung Utama) / Primary & Reserve (Tabung Utama dan Cadangan); keterangan kecil hanya di layar aplikasi), Control Panel Type (Conventional Systems / Addressable Systems; nilai lama "Conventional"/"Addressable" tetap terbaca sebagai nama baru). PDF: kartu Data Sistem PALING ATAS tiap halaman area, langsung di bawah header dan sebelum Initial Condition, tanpa judul (permintaan pemilik 22 Des 2026). Kartu Data Sistem (pilihan pemilik C, 22 Des 2026): latar NAVY #1C2E5A, garis oranye #F08A24 2,5px di bawah kartu, ikon kecil oranye #F9A51A di samping label, label miring putih samar, isian KAPITAL putih tebal, pemisah kolom putih samar. Riwayat: oranye muda + tepi abu dinilai pemilik "masih aneh".
- Keterangan komposisi agent di kartu Data Sistem PDF ditulis kecil supaya muat satu baris (pemilik, 2 Jan 2027).
- Equipment List boleh diisi Admin lebih dulu (disetujui pemilik 26 Des 2026) dari Review > tab Equipment, karena data PM biasanya sudah ada. Teknisi tetap wajib mencocokkan di lapangan sebelum laporan dikirim.
- Terminal Box c/w Module (disetujui pemilik 2 Jan 2027): masuk Equipment List, kelompok Detection & Control, dihitung per box (bukan per modul), dengan satu item pemeriksaan di Visual Inspection. Terminal box kosong tanpa modul = material instalasi, tidak didata.
- Tambah Ruangan khusus Admin (disetujui pemilik 26 Des 2026). Visit yang ruangannya kosong dianggap PM ulang: tanggal mulai baru, tanggal selesai lama dikosongkan, status kembali In Progress. Laporan terbit yang punya ruangan tetap terkunci.
- Visit khusus Admin (disetujui pemilik 26 Des 2026): Admin bisa menyembunyikan visit tertentu dari HP teknisi, mengisinya sendiri, lalu menekan Selesai Diisi dan menerbitkan laporan. Bawaan visit tetap tampil di teknisi.
- Daftar Tabung (alur disetujui pemilik 22 Des 2026): data aset per tabung di layar Equipment List, di bawah Data Sistem: Serial Number, jenis (agent/pilot, mengikuti jumlah di Equipment List), dan "Untuk ruangan" (hanya untuk Multiple Hazards selain Independent Systems). Diisi sekali di visit pertama; visit berikutnya terisi otomatis dan cukup dicocokkan (✓) atau diedit bila tabung diganti. Cylinder Weighing memakai serial dan ruangan dari daftar ini. Ruangan yang dilindungi hanya menampilkan keterangan letak tabungnya. PDF: tabel CYLINDER LIST di halaman Equipment List, juga pada visit tanpa weighing; kolom PROTECTED AREA hanya untuk Multiple Hazards.
- Berat label tabung (item "Periksa label kapasitas agent", keputusan pemilik 27 Des 2026): satu isian (Berat Kosong, Berat Agent, Berat Total) per tabung agent, sesuai jumlah tabung di Equipment List; kecuali inert gas (IG-100/541/55/01) dan CO2 tetap satu isian untuk semua tabung. Cylinder Weighing membandingkan tiap tabung dengan labelnya sendiri. Foto label juga wajib untuk tiap tabung (Pass maupun Fail) dengan aturan jumlah yang sama; di PDF bernama "Label Tabung n, S/N …".
- Data tabung sinkron (disetujui pemilik 29 Des 2026 22:28 WIB): satu tabung punya satu data yang dipakai di Daftar Tabung (Equipment List), "Periksa label kapasitas agent", "Periksa stamping tabung", dan Cylinder Weighing. S/N bisa diisi atau diubah dari bagian mana pun dan yang lain ikut. Stamping (Tahun Produksi, Hydrotest Terakhir, foto) diisi per tabung agent; khusus CO2 dan inert gas cukup satu isian dan satu foto untuk semua tabung (pemilik 2 Jan 2027). Berat label CO2 dan inert tetap satu isian.
- Inert gas (pemilik 2 Jan 2027): jumlah agent dicek dari tekanan. Tekanan di label wajib (suhu acuannya otomatis 15 °C, tidak diisi), berat label opsional; Pressure Gauge cukup satu isian (tekanan terendah) dan satu foto untuk semua tabung (pemilik 2 Jan 2027 21:07), dibandingkan dengan label memakai suhu ruangan; turun lebih dari 5% otomatis Fail, lalu muncul pilihan S/N tabung yang turun dan Remarks terisi "Tabung S/N xxx Low Pressure". Cylinder Weighing tetap muncul. CO2 tetap ditimbang.
- Teknisi mengisi checklist satu per satu: tombol "Pass Semua" tidak ada di login teknisi, hanya di Admin (pemilik 3 Jan 2027).
- Lanjutan data tabung sinkron: Data stamping lama per ruangan jadi nilai awal semua tabung. Satu tabung lewat jatuh tempo = item Fail, dan rekomendasi hanya menyebut S/N tabung itu (tanpa S/N ditulis "Tabung n"). Kolom Value di Form Checklist dan Report menampilkan tabung yang jatuh temponya paling awal.
- Tabung pilot (disetujui pemilik 30 Des 2026 19:29 WIB): jenisnya dipilih N2 atau CO2 di Daftar Tabung. Pilot N2 tidak ditimbang, dicek lewat "Periksa Pressure Gauge Pilot Cylinder" (angka + foto); pilot CO2 tetap ditimbang. Serial Number, tahun produksi, dan hydrotest pilot ikut dicatat.
- Judul tab browser & nama aplikasi (pemilik 22 Des 2026): "FirePro | PT ReedFOX Ultimate Indonesia"; nama pendek saat di-install di ponsel "FirePro". Folder data Drive tetap "ReedFOX ITM FSS".
- System Configuration di layar aplikasi (pemilik 22 Des 2026): 4 pilihan, judul ditampilkan dengan tanda "-" (mis. "Single Hazard - Single Cylinder"; nilai tersimpan tetap pakai koma), keterangan kecil 11px 1 baris di bawahnya: Satu ruangan dengan satu tabung / Satu ruangan dengan beberapa tabung / Beberapa ruangan dengan satu tabung / Beberapa ruangan dengan beberapa tabung. "Multiple Hazards, Independent Systems" DIHAPUS (data lama tetap tampil). PDF tidak berubah.
- Panel yang tidak menampilkan angka countdown (disetujui pemilik 26 Des 2026): selama jedanya terbukti berjalan, hasilnya PASS (bukan N/A) dengan Remarks "Countdown tdk tampil di panel", lewat pilihan di 4 item countdown Functional Test. Lama jeda dalam detik boleh diisi, masuk kolom VALUE.
- Panel & tabung yang dipakai bersama beberapa ruangan (disetujui pemilik 26 Des 2026):
  - Patokan konfigurasi adalah tabung, bukan panel: tiap ruangan punya tabung sendiri = Single Hazard, tabung dipakai bersama lewat selector valve = Multiple Hazards.
  - Satu panel untuk beberapa ruangan (contoh 1 panel, 2 ruangan, tabung masing-masing): panel dicatat di SATU ruangan saja, walaupun letaknya di koridor; ruangan lain hanya panelnya yang kosong. Tanpa keterangan lokasi panel.
  - Foto kondisi panel (awal, akhir, bersih, tegangan input/output/baterai, label tanggal baterai, Panel Event History) cukup sekali di ruangan yang mencatat panel. Foto panel saat Functional Test (alarm #1/#2, countdown, Manual Release, Abort, reset) tetap di tiap ruangan.
  - Panel Event History mengikuti jumlah panel: 1 panel = 1 unggahan dan 1 lampiran tanpa nama ruangan; beberapa panel = satu per panel dengan nama ruangan.
  - Item System Restoration "Periksa log alarm panel" diganti "Unduh Panel Event History" (nama pilihan pemilik) dan hanya untuk panel Addressable; bila Control Panel Type = Conventional, itemnya tidak ditampilkan, juga setelah Report difinalkan (keputusan pemilik 27 & 30 Des 2026). Jenis panel belum diisi = item tetap tampil.
  - Multiple Hazards - Multiple Cylinders (contoh 17 tabung untuk 4 ruangan): semua tabung dicatat sekali di satu ruangan, tiap tabung ditandai untuk ruangan mana; ruangan lain menampilkan "8 of 17", nomor tabung, dan ruangan pencatatnya. Pemeriksaan tabung cukup sekali. Selector Valve dicatat 1 di tiap ruangan.
- Baterai panel (permintaan pemilik 22 Des 2026, dasar NFPA 72 edisi 2025 Tabel 14.4.3.2 butir 9(5)): item Visual dipisah jadi A7 "Cek tanggal produksi dan masa pakai baterai" (isian Tanggal Produksi Baterai MM/YYYY, `a.bat.mfg`; status OTOMATIS: belum 3 tahun = PASS; sudah jatuh tempo 3 tahun pada tanggal visit = FAIL, Remarks otomatis "Baterai ≥3 tahun, ganti / load test"; tanggal tidak diketahui (teknisi tekan N/A) = N/A, alasan "Tanggal produksi tidak diketahui"; tombol Pass/Fail manual ditolak) dan A9 "Pastikan baterai tidak retak, menggembung, atau bocor" (Pass/Fail manual biasa; tombol Retak/Menggembung/Bocor DIHAPUS pemilik).
- Cylinder Weighing, koreksi pemilik 24 Des 2026: batas selisih (5% clean agent, 10% CO2/pilot/visit lalu) hanya berlaku untuk berat yang BERKURANG; lebih berat dari acuan tidak Fail.
- Suhu ruangan & Air Flow, keputusan pemilik 24 Des 2026: SATU item "Ukur suhu & Air Flow ruangan" (satu alat ukur), dua isian °C dan m/s, satu status, satu baris di PDF (menggantikan keputusan 20 Des yang memisahkan keduanya).
- Tanda tangan (pemilik 24 Des 2026): TTD klien tidak wajib untuk submit (cukup peringatan), TTD Lead Technician wajib. Ruang TTD di PDF lebih tinggi (100px). Foto TTD Lead Technician hanya bisa diunggah Admin, PER VISIT (review > Ringkasan), untuk kondisi tertentu (misal teknisi lupa); teknisi tetap tanda tangan di HP seperti biasa. Admin bisa mengosongkan TTD klien (nama tetap tercetak).
- PDF Form Checklist (pemilik 24 Des 2026): judul kolom berat label = "GROSS WEIGHT (KG)" (Cylinder List & Weighing). Remarks & Recommendations tetap 1 baris, yang panjang diringkas AI tanpa membuang tindakan/alternatif. Rekomendasi hydrotest lewat jatuh tempo: "Segera lakukan Hydrotest pada tabung dengan S/N xxxxx."
- Label tabung (E10), keputusan pemilik 24 Des 2026: isian "Berat Kosong / Berat Agent / Berat Total" dengan pilihan satuan kg atau lbs; perhitungan weighing tetap dalam kg (lbs dikonversi). Tanpa peringatan total < kosong + agent.
- Equipment A1 bernama "Extinguishing Control Panel" (dulu "Main Control Panel"), keputusan pemilik 24 Des 2026.
- Physical Check (Visual Inspection), keputusan pemilik 24 Des 2026: item D3 Warning Sign & instruksi operasi di pintu, E13 nozzle, F4 perubahan fungsi/isi ruangan, dan F5 Pressure Relief Vent DIHAPUS dari aplikasi dan PDF.
- Report PM (pemilik, 24-26 Des 2026), jangan diubah tanpa permintaan:
  - Susunan: cover, Table of Contents, 01 Executive Summary, 02 Project Information & Visit Program, 03 Inspection Results by Area, 04 Findings & Recommendations, 05 Closing & Approval, Appendix, cover penutup. Judul bahasa Inggris, isi kalimat bahasa Indonesia. Oranye logo #FAA519 secukupnya, kepala kartu abu muda #E9EDF4.
  - Logo klien di cover Report (keputusan pemilik 26 Des 2026, berlaku untuk semua klien): ukuran setara untuk semua logo, tinggi mengikuti bentuk logo (64 sampai 134pt), lebar maksimal 226pt, pinggiran kosong file dibuang otomatis.
  - Urutan Appendix (huruf otomatis): Work Order/SPK (khusus BRI, unggah), MOP (unggah), Equipment Calibration Certificate (unggah), Single Line Diagram (unggah, opsional; permintaan pemilik 26 Des 2026), Equipment List, Visual Inspection, Functional Test, Cylinder Weighing, Pressure & Puff Test (sesuai jadwal), Panel Event History per panel (unggah, opsional), Field Inspection Form (dari Form ITM atau unggah), Photo Documentation, Attendance List, BAST (unggah, WAJIB).
  - BAST PM selain BRI dibuat aplikasi dari Blanko BAST pemilik (permintaan 29 Des 2026, menggantikan "aplikasi tidak membuat BAST"): kalimat, kop, dan tata letak sama dengan blanko (pemilik 29 Des: teks awal sudah bagus, cukup perbaikan kecil: ejaan "di atas" & "kerja sama", nomor PO/kontrak bila ada). Pihak Pertama tetap JUNAIDIN, General Manager. Format nomor: `<nomor>/RFX/BAST.OPS/<Bulan>/<Tahun>`. Baris "Pada hari ini … tanggal … bulan … tahun …" selalu dikosongkan (pemilik 29 Des 2026: tanggal klien tanda tangan belum diketahui). Format BRI berbeda, menyusul dari pemilik.
  - Nomor BAST meneruskan nomor surat terakhir di sheet Nomor Surat Keluar (permintaan pemilik 29 Des 2026): 2 angka tahun + urutan, urutan tidak kembali ke 001 saat ganti tahun. Arsip BAST (langsung saat dibuat, lalu diganti versi bertanda tangan): folder Surat Keluar/<tahun>/<n. Bulan>/Berita Acara Serah Terima, nama `<nomor> Berita Acara Serah Terima - <KLIEN>.pdf`, bulan mengikuti tanggal terbit. Tanggal Penerbitan Surat di sheet, bulan/tahun di nomor, dan folder bulan mengikuti Tanggal Laporan (permintaan pemilik 29 Des 2026), bukan tanggal selesai visit; bila Tanggal Laporan kosong: Tanggal serah terima, lalu hari BAST pertama dibuat.
  - Nama file dokumen (contoh dari pemilik 29 Des 2026): `Preventive Maintenance Report FSS 2nd Visit - <Nama Klien>.pdf`, satu tanda "-" saja, nama klien huruf besar-kecil biasa. Report yang sudah ditandatangani diunggah kembali ke subfolder "Final Report" di folder visit, nama sama tanpa keterangan tambahan, cukup satu file (unggahan baru menggantikan yang lama).
  - Susunan folder klien di Drive (disetujui pemilik 29 Des 2026): `<Klien> - <Lokasi>` berisi "Dokumen Proyek" (SPK, MOP, sertifikat kalibrasi, SLD; sekali unggah untuk semua visit) dan `Visit 2 - Desember 2026` per visit. Isi folder visit: "Final Report" (1 file bertanda tangan), "Lampiran Report" (Attendance List, salinan BAST bertanda tangan, Field Inspection Form, Panel Event History), "Foto" per ruangan lalu per jenis pemeriksaan, dan data.json. Nama file tanpa cap waktu.
  - Tahap laporan (disetujui pemilik 29 Des 2026): Submitted, lalu "CFSE Sign Queue" (Report final, isian terkunci, menunggu TTD Certified Fire Suppression Engineer), lalu "Report Issued" otomatis setelah Report bertanda tangan diunggah. TTD klien tidak ditunggu.
  - Work Order (SPK), MOP, Equipment Calibration Certificate, dan Single Line Diagram cukup diunggah sekali (pemilik 29 Des 2026): visit berikutnya di lokasi yang sama memakai file yang sama. Panel Event History dan BAST tetap per visit.
  - Jadwal visit mendatang (disetujui pemilik 30 Des 2026): muncul otomatis dan cukup bulannya, dihitung dari visit terakhir dan jumlah visit per tahun; Admin bisa menggeser bulannya. Tanda Terlambat bila bulannya lewat. Teknisi ikut melihat, hanya Admin yang menekan Mulai Visit. Kontrak yang sudah berjalan: Proyek Baru > "Visit yang mau diisi sekarang" + tanggalnya.
  - PM yang dikerjakan di luar aplikasi (disetujui pemilik 30 Des 2026) ikut dicatat, cukup tanggal dan PDF Report & BAST yang sudah jadi; checklist dan foto tidak diisi ulang. Filenya boleh menyusul.
  - Alamat di Proyek Baru diisi per bagian (pemilik 30 Des 2026): lantai/unit (opsional), jalan, provinsi, kabupaten/kota, kecamatan, kelurahan, kode pos. Cukup ketik dan pilih kelurahan, bagian di atasnya dan kode pos terisi sendiri. Penulisan dirapikan otomatis: nama klien KAPITAL semua, isian lain kapital di awal kata.
  - Setelah BAST bertanda tangan diunggah, tombol Buat & simpan BAST tidak tampil dan isiannya terkunci (permintaan pemilik 30 Des 2026).
  - Tombol Finalkan Report terkunci selama isian belum lengkap atau BAST belum diunggah (permintaan pemilik 30 Des 2026).
  - BAST wajib (keputusan pemilik 28 Des 2026): laporan final tidak bisa diterbitkan sebelum BAST diunggah. Laporan yang sudah terbit tidak terpengaruh. Halamannya masuk Report otomatis; file asli bertanda tangan digital disimpan utuh dan bisa diunduh lagi, karena sertifikat digital hanya bisa diverifikasi di file asli.
  - Recommendation selalu menyebut sumber referensinya (keputusan pemilik 26 Des 2026): baris kecil abu "Ref: ..." di bawah rekomendasi. Hydrotest = Permenaker No. 37 Tahun 2016 Pasal 75 & Lampiran Tabel 2 + NFPA 2001 Container Test (CO2: NFPA 12); penggantian battery = NFPA 72 Table 14.4.3.2 Item 9(5). Temuan hydrotest yang akan jatuh tempo juga menyebut S/N. Daftar sumber semua temuan (disetujui pemilik) di `_dev/sumber-referensi.md`; yang belum ada sumbernya tampil tanpa baris Ref, jangan dikarang.
  - Interval hydrotest semua agent = 5 tahun (keputusan pemilik 26 Des 2026, sesuai Permenaker 37/2016 Lampiran Tabel 2; CO2 & inert dulu 10 tahun). Pengecualian: inert gas khusus BRI = 10 tahun, mengikuti Report BRI sebelumnya (pemilik 2 Jan 2027).
  - Hydrotest sudah lewat jatuh tempo pada tanggal visit = item "Periksa stamping tabung" (E3) otomatis FAIL, keterangan terisi otomatis "Sudah melewati jadwal Hydrotest" (boleh diubah), masuk Findings; Pass dan N/A ditolak selama tanggalnya lewat (permintaan pemilik 27 Des 2026). Belum lewat = teknisi memilih sendiri, tidak otomatis Pass.
  - Nomor halaman hanya sampai Section 05; halaman Appendix tanpa nomor (kecuali bawaan PDF unggahan), nomornya tetap ada di Table of Contents.
  - Ringkasan Report menghitung semua item Visual Inspection termasuk E3 stamping tabung (disetujui 29 Des 2026).
  - Report otomatis dikecilkan di bawah 7,4 MB supaya bisa diunggah ke Xignature; hanya foto & scan di PDF, foto asli di Drive tetap utuh (disetujui 29 Des 2026).
  - Watermark aplikasi di foto (tanggal, lokasi, ruangan) tetap untuk semua visit, kecuali visit yang ditandai `noWm` atas permintaan pemilik (30 Des 2026, satu visit yang fotonya sudah bercap Timemark).
  - Kepala area di Report hanya berisi "AREA n OF n", nama ruangan, dan Data Sistem; tanpa keterangan temuan, tabung, dan panel di kanan (permintaan pemilik 29 Des 2026).
  - Garis tepi semua tabel dan kartu Report seragam 0,45pt (#D3D9E3); header tabel tanpa garis tepi abu (permintaan pemilik 29 Des 2026).
  - Photo Documentation (disetujui pemilik 29 Des 2026): tinggi semua foto sama di semua halaman (5,79 cm, maksimal 3 baris per halaman); keterangan selalu 1 baris dan segaris dengan nomornya, memakai kalimat singkat `PCAP`; hasil ukur tebal di baris yang sama; foto butir Fail bertanda "FAIL" oranye.
  - Pengesahan 2 TTD: CHECKED BY ReedFOX (kiri), APPROVED BY klien (kanan); khusus BRI klien di kiri. Tanpa tanggal. Nama & jabatan APPROVED BY opsional, diisi manual oleh Admin, bawaan kosong (pemilik 26 Des 2026), karena penanda tangan Report bisa beda dari perwakilan klien di Form Checklist. Catatan tanda tangan elektronik hanya bila Jenis Tanda Tangan = Digital (bawaan Basah).
  - Tekanan uji ditampilkan dalam Psi (3 bar = 40 Psi), teknisi tetap mengisi bar. Attendance List tanpa TTD/paraf. Kolom NO, NAME, POSITION, COMPANY, isi rata tengah, tanpa kelompok per perusahaan (pemilik 26 Des 2026).
  - Detector Response Time (pemilik 2 Jan 2027): Pass/Fail dan Remarks otomatis mengikuti detiknya, maksimal 10 detik = Pass.
  - Foto detektor: wajib satu per tipe yang terpasang (Smoke Photoelectric, Smoke Ionization, Heat, HSSD), bukan per unit.
  - Foto label tanggal produksi baterai (A7) wajib untuk Pass maupun Fail. Jam di foto mengikuti jam pengambilan (EXIF), bukan jam unggah.
- Admin mengisi Nomor Kontrak/PO per visit (kartu "Data Proyek" di Review).
- Cylinder Weighing (permintaan pemilik, Des 2026): acuan berat = data label tabung yang diisi teknisi di Visual Inspection "Periksa label kapasitas agent" (berat kosong, berat isi, berat total; diisi manual, total tidak dihitung otomatis karena termasuk N2). Selisih tabung agent dihitung terhadap berat total label, dalam % berat isi agent; batas 5% clean agent, 10% CO2. Tabung pilot diisi "Berat Total Tabung Pilot" (batas 10%); bila label kosong, cadangan dibanding visit lalu. Tabel PDF tanpa kolom Previous: LABEL WEIGHT, CURRENT WEIGHT, DIFFERENCE (%) = % berat isi agent, PASS, FAIL.

## 6. Belum diketahui

- **[BELUM DIKETAHUI]** Daftar lengkap jenis sistem yang akan didukung selain FM-200, Novec 1230, CO2.
- **[BELUM DIKETAHUI]** Format final laporan PDF yang disetujui klien (saat ini cetak lewat browser).
- **[BELUM DIKETAHUI]** Jumlah pengguna / pengaturan PIN per teknisi (kode lama punya `getTeknisiPin`/`setTeknisiPin`, belum jelas dipakai di ITM).
- **[BELUM DIKETAHUI]** File Apps Script yang tidak ada di repo: `Index.html` dan "Mesin Laporan PM.js" aplikasi lama.
- **[BELUM DIKETAHUI]** Apakah GitHub Pages atau `.../exec?app=itm` yang menjadi alamat utama untuk pengguna.
- **[BELUM DIKETAHUI]** Rencana fitur berikutnya dan prioritasnya.
