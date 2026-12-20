# Status Pengembangan ReedFOX ITM FSS

Terakhir diperbarui: 20 Des 2026. Aturan dan struktur tetap ada di `Pedoman_Aplikasi.md`.

## Repo & branch

- Repo: https://github.com/junaidinrfx-hash/reedfox-itm-fss (publik)
- **Branch kerja saat ini: `claude/project-thread-l24fob`** (dibuat dari `claude/project-thread-4ihyur` untuk pekerjaan PDF Form Checklist; belum di-merge ke mana pun)
- Branch dasar: `claude/project-thread-4ihyur` (PR #1)
- PR #1 "Satukan sumber kode terbaru ke repo (_dev)": **masih terbuka**, belum di-merge ke `main`.
- Selisih dengan `main`: 1 commit kode (`575204e`), hanya di `_dev/` dan `README.md`. File live di akar repo sama dengan `main`.
- `main` = commit `72550bd` (menurut PR #1 sama dengan Apps Script versi 36).

## Kondisi fitur

Keterangan: **Berfungsi** = lulus uji otomatis e2e dengan server tiruan. **Belum diuji** = kode ada (tampilan + logika), tetapi belum ada uji otomatis atau uji di server asli yang tercatat. **Tampilan** = hanya tampilan/tanpa proses nyata.

| Fitur | Status | Catatan |
|---|---|---|
| Login PIN Teknisi/Admin, PIN salah ditolak | Berfungsi | e2e |
| Sesi tetap setelah reload | Berfungsi | e2e |
| Admin membuat proyek/visit (`newproj`) | Berfungsi | e2e: tersimpan ke server tiruan |
| Teknisi menarik visit dari server | Berfungsi | e2e |
| Foto item: simpan di perangkat lalu kirim ke server | Berfungsi | e2e |
| Offline → online, antrean foto terkirim | Berfungsi | e2e |
| Admin melihat foto di `review` | Berfungsi | e2e |
| Checklist seksi, Pass semua, equipment, weighing, catatan | Belum diuji | hanya sebagian disentuh e2e |
| Tim visit & peserta, tanda tangan di layar | Belum diuji | |
| Final check, submit | Belum diuji | |
| Admin review, AI Gemini (rapikan catatan & rekomendasi) | Belum diuji | butuh `GEMINI_API_KEY`; mock tidak menguji AI |
| Terbitkan laporan (`issued`, kunci Teknisi) | Belum diuji | |
| Hapus visit (Admin), daftar tim (`people`), sheet "ITM Visit" | Belum diuji | |
| Jadwal (filter, visit berikutnya), Akun (profil) | Belum diuji | dibuat di commit `72550bd`/`96b70e1` |
| Form Checklist → PDF (tombol Unduh PDF) | Berfungsi (uji Playwright, data demo) | lewat dialog cetak browser ("Simpan sebagai PDF"); A4 tanpa margin, semua halaman keluar, nama file otomatis. Belum dicoba di ponsel/iOS |
| Report → PDF | Belum diuji | ikut cara cetak yang sama; halaman report panjang mengalir ke beberapa halaman A4, tata letak per halaman belum dirapikan |

## Hasil pemeriksaan (20 Des 2026, branch `claude/project-thread-4ihyur`)

- `python3 _dev/build/build.py /tmp/out` lalu `cmp` dengan akar repo: `index.html`, `config.js`, `sw.js`, `manifest.webmanifest` **identik**.
- `node --check` Kode.gs dan App2.gs: sintaks OK.
- e2e (`mock.js` + `e2e.js`): semua langkah jalan, akhir `ERR []`.
- Belum ada uji di server Apps Script asli dari branch ini.

## Kendala

- Perubahan dari branch ini belum di-deploy; Apps Script live masih versi 36 (sesuai `main`).
- Ringkasan keterangan oleh AI butuh `App2.gs` terbaru di-deploy ke Apps Script (jenis AI `short`); belum diuji dengan Gemini asli, baru diuji dengan AI tiruan di Playwright.
- `Index.html` dan "Mesin Laporan PM.js" aplikasi lama tidak ada di repo.
- `appsscript.json` adalah salinan 17 Des, belum dicocokkan ulang.
- Uji e2e belum mencakup AI, tanda tangan, submit, terbit laporan.

## Perubahan terakhir

- 20 Des 2026 (`claude/project-thread-l24fob`): PDF Form Checklist: tulisan "Fire Suppression Systems" (cover & halaman isi) jadi oranye #F08A24; kolom PASS/FAIL/N/A dilebarkan 28→40px di semua tabel (permintaan pemilik). Judul grup B Visual Inspection di PDF: "FIRE DETECTORS". Pemeriksaan: semua baris tetap 1 baris, tidak ada teks terpotong/meluber, tidak lewat tepi kanan, header 34px. Perubahan tampilan saja.

- 20 Des 2026 (`claude/project-thread-l24fob`): tabel Cylinder Weighing disederhanakan karena membingungkan (masukan pemilik): kolom PREVIOUS WEIGHT dihapus; PDF kini NO, SERIAL NUMBER, LABEL WEIGHT (KG), CURRENT WEIGHT (KG), DIFFERENCE (%), PASS, FAIL; angka 1 desimal (52,0). Selisih = (sekarang − berat total label) dalam % berat isi agent (permintaan pemilik: satuan %); batas tetap 5% berat isi agent (10% CO2). Tabung pilot punya isian sendiri "Berat Total Tabung Pilot" di item label (batas 10% berat label); tanpa label, cadangan tetap visit lalu. Judul kolom tabel weighing 1 baris (kolom Serial Number dipersempit, 3 kolom angka 124px). Layar Weighing, Findings, Report ikut. Nomor item PDF kini sewarna teks item (commit 99629d1). Pemeriksaan: render PDF demo BRI & Sarinah tidak meluber/tidak lewat tepi, header 34px, uji layar teknisi, e2e `ERR []`.

- 20 Des 2026 (`claude/project-thread-l24fob`): Cylinder Weighing kini punya acuan berat label (permintaan pemilik). Item Visual "Periksa label kapasitas agent" (E10) punya 3 isian sesuai label: Berat Kosong, Berat Isi, Berat Total (kg), disimpan di `area.lw`; diisi manual semua karena berat total termasuk N2 (koreksi pemilik, tidak dihitung otomatis); peringatan bila total < kosong + isi; wajib isi Berat Isi & Total untuk visit yang masih berjalan. Tabung agent (baris awal sejumlah `eq.B1`): selisih = (berat sekarang − berat total label) / berat isi agent, Fail bila >5% (clean agent) atau >10% (CO2), NFPA 2001/12; tabung pilot atau label kosong tetap dibanding visit lalu (10%). Berlaku sama di layar Weighing, Findings, Report, dan PDF (kolom baru LABEL WEIGHT (KG); Value E10 "Agent xx kg"). Perbaikan: jatuh tempo hydrotest kini membaca jenis agent area (`a.agent`; sebelumnya `a.g` kosong sehingga CO2 ikut 5 tahun). Pemeriksaan: render PDF demo BRI 21 hlm & Sarinah 6 hlm tidak meluber, tidak lewat tepi kanan, header tabel 34px; uji layar teknisi (isian label, hitung otomatis, peringatan, validasi); e2e `ERR []`. Belum diuji di ponsel & server asli.

- 20 Des 2026 (`claude/project-thread-l24fob`): Nomor kontrak/PO kini tersimpan saat Admin membuat proyek (sebelumnya isian ada tapi tidak disimpan; alamat juga ikut tersimpan sebagai `addr`). Admin bisa isi/ubah PO di Review > Ringkasan > Data Proyek (terkunci saat laporan terbit). Diuji di prototipe + e2e.

- 20 Des 2026 (`claude/project-thread-l24fob`): cover Form Checklist versi terkini: font Plus Jakarta Sans (pilihan pemilik); judul kapital 1 baris 22px; kartu info 4 baris tinggi tetap 56px (garis 1px samar, seragam), label 11px tebal + ikon oranye berbeda tiap isian, isian 11,4px 1 baris: Klien|Nomor Kontrak, Lokasi|Tanggal, Lingkup|Kunjungan (kolom kanan sejajar), Lead|Technician|Perwakilan Klien; kartu agak transparan; Daftar Isi 10,6px, nomor area oranye tanpa latar, garis titik samar, tanpa garis antar area (ukuran rapat otomatis bila >4 area). Diuji render PDF (Playwright) Sarinah 7 hal. & demo BRI 21 hal., semua A4. Cover disetujui pemilik. Halaman isi (hal. 2 dst.) diselaraskan dengan cover: font Plus Jakarta Sans, header tabel navy dengan pemisah kolom (permintaan pemilik), garis tipis samar, huruf grup A/B/C navy tanpa latar, baris grup lebih pendek dari header (±23px) dengan latar oranye sangat samar #FFFAF4; garis antar baris item putus-putus ±0,4px (pseudo-elemen `td::before` di-scaleY karena Chrome membulatkan border <1px ke 1px), garis atas & bawah baris grup utuh samar (tabel `border-collapse:separate`, `border-bottom` global td dimatikan karena membuat garis dobel); garis tepi tabel digambar di lapisan paling atas (`.fftw::after`), header navy (thead z-index 2) tetap menutup tepinya, kotak info dengan label tebal + ikon oranye, tanggal format "17 Desember 2026" / "17 - 18 Desember 2026", centang warna navy. Diuji: render PDF Sarinah & BRI (isi tidak meluber, tinggi konten setara versi sebelumnya), e2e ERR []. Header halaman isi mengikuti contoh pemilik: judul "INSPECTION, TESTING & MAINTENANCE" + "Fire Suppression Systems" dengan garis oranye, pil nama area navy di kanan (halaman Daftar Hadir: pil DAFTAR HADIR); judul "Area ..." dihapus. BRI demo jadi 22 hal. Kotak info (Klien/Lokasi/Tanggal) di halaman isi dihapus atas permintaan pemilik; identitas cukup di cover. BRI demo jadi 21 hal. Judul kolom header tabel rata tengah, huruf 8,6px (permintaan pemilik); sudut tabel, Catatan Lapangan & kotak tanda tangan radius 8px; semua baris tabel 1 baris (tinggi seragam): Uraian tidak terlipat, Keterangan 170px 1 baris; keterangan >30 karakter diringkas AI (jenis `short` baru di `App2.gs`, hasil disimpan `res.sh`/`shOf`, dipanggil otomatis saat Form Checklist dibuka), cadangan bila AI belum aktif: dipotong "…"; teks lengkap tetap di Catatan Lapangan (keterangan item non-Fail yang panjang ikut ditambahkan). nomor halaman di pojok kanan bawah dihapus (permintaan pemilik); Daftar Isi cover tetap menampilkan "Hal. x" sesuai urutan halaman PDF. Header tabel navy penuh sampai tepi (tanpa garis abu di luar), pemisah kolom pendek warna putih di tengah; latar navy dilukis sekali per baris header (box-shadow pada `thead tr`), bukan per sel, supaya tidak muncul garis tipis di sambungan kolom saat PDF dibuka di Preview/Chrome; judul bagian (INITIAL CONDITION, EQUIPMENT LIST, dst.) kapital. Sarinah jadi 6 hal. Diuji render PDF (tidak meluber) & e2e ERR []. Header tabel tinggi seragam 34px di semua tabel (termasuk header 2 baris Cylinder Weighing); kolom NO (angka & huruf grup A/B/C) dan isi Keterangan rata tengah; halaman Daftar Hadir dihapus dari PDF Form Checklist beserta barisnya di Daftar Isi cover (permintaan pemilik; tanda tangan klien & ReedFOX sudah ada di akhir area; layar Daftar Hadir di aplikasi dan bagian Daftar Hadir & Pengesahan di Report tidak diubah), Sarinah jadi 5 hal., BRI 20 hal.; centang FAIL warna oranye #E07B1A (tabel item & Cylinder Weighing), centang lain tetap navy; angka Jumlah (dan berat di Cylinder Weighing) huruf biasa, tidak tebal; margin jilid kiri lebih lebar sempat dicoba (dabf477) lalu dibatalkan atas permintaan pemilik, margin kembali seperti semula; judul kolom tabel Form Checklist berbahasa Inggris (permintaan pemilik): INSPECTION ITEM/TEST ITEM, VALUE, REMARKS, EQUIPMENT, BRAND, QTY, UNIT, CHECK, DETECTOR, TIME, CYLINDER SERIAL NUMBER, PREVIOUS/CURRENT WEIGHT (KG), DIFFERENCE; nama grup A/B/C juga bahasa Inggris (peta `GEN`/`enG` khusus PDF, layar aplikasi tidak berubah), "Acuan maks. 10 detik" jadi "Max. 10 seconds", satuan interlock "System"; garis pemisah putih di header tabel ditipiskan ±0,5px (pseudo-elemen `th::after` scaleX(.5), latar navy tetap 1 bidang di `thead tr`; dicek 1200 dpi tanpa garis sambungan); peralatan baru "High Sensitivity Smoke Detection (HSSD)" (kunci `A14`, ikon det) di grup Deteksi & Kontrol setelah Heat Detector, tampil di layar Equipment List aplikasi & PDF; belum ada item inspeksi/foto khusus HSSD dan tidak dihitung di Detector Response Time Test; peralatan baru "Low Pressure Switch" (kunci `B10`, ikon sw) di grup Sistem Pemadam setelah Pressure Operated Switch; Sarinah jadi 6 hal. (Equipment List bersambung otomatis ke hal. 3 dengan header tabel diulang); penanda sambungan judul bagian "(lanjutan)" jadi "(continued)"; nama grup Equipment List di PDF: A. Detection & Control Systems, B. Notification Devices, C. Extinguishing & Auxiliary Components, D. Interlock Systems; garis setelah judul bagian (VISUAL INSPECTION, dst.) di halaman isi dihapus, garis header berlogo oranye tetap; garis abu-abu di bawah judul (cover & halaman isi) kini pas di tengah garis oranye (Chrome membulatkan posisi garis 1px ke atas; diganti 2px + scaleY(.5), diukur 1200 dpi); Suhu ruangan (F1) & Air Flow (F2) dipisah jadi 2 baris dengan Pass/Fail & Remarks sendiri (aplikasi: input air flow jadi item sendiri di grup Measurement; status F1 tidak lagi disalin ke F2; data lama tetap terbaca karena F2 sudah punya nilai & status salinan); 9 item Visual Inspection baru (permintaan pemilik, acuan NFPA 2001; A8 mode panel Auto/Manual sempat ditambah lalu dihapus pemilik): A7 baterai (tanggal & fisik), C4 ECH / Manual Actuator & Safety Pin, D3 Warning Sign, E11 Flexible Discharge Hose & Pilot Line, E12 pipa & support, E13 nozzle, F3 integritas ruangan, F4 perubahan fungsi ruangan, F5 Pressure Relief Vent; masuk grup Physical Check di aplikasi & bagian A–F di PDF, dengan contoh Fail/N/A; hanya tampil untuk visit berstatus progress atau yang sudah mengisinya (`NEWV`/`newOk`), jadi laporan lama yang sudah submit/terbit tidak berubah; input suhu ruangan diberi batas wajar 15–35 °C (peringatan, tidak memblokir); diuji: layar teknisi menampilkan item baru & peringatan suhu, render PDF tidak meluber (Sarinah 6 hal., BRI 21 hal.), e2e ERR []; teks Remarks pas di tengah sel atas-bawah & kiri-kanan (padding td.kt disesuaikan, diukur selisih 0px); Selector Valve (B8) dihapus dari Equipment List atas permintaan pemilik (per ruangan selalu 1; data lama B8 tetap tersimpan tapi tidak ditampilkan); Sarinah hal. 2 tetap muat (tinggi isi 1000/1001px); Value Cek Stamping Tabung: "Hydrotest MM/YYYY" bila tanggal hydrotest valid, selain itu "Mfg. MM/YYYY"; Remarks otomatis "Wajib segera dilakukan hydrotest" bila jatuh tempo hydrotest lewat (dihitung dari tanggal kunjungan, `htLate`), selain itu catatan teknisi; penulisan uraian item dirapikan gaya laporan (kapital hanya di awal, nama alat/singkatan tetap kapital, "Cek"→"Periksa", "Cleaning"→"Bersihkan"; nama alat, komponen, pengujian & mode berbahasa Inggris tetap kapital, mis. "(Leak Test)", Pressure Gauge, Test Gauge, End Cap, Access Door, Fire Damper, Exhaust Fan, (Air Flow), (Cross Zone), (Extended), (Depressurize), mode Maintenance; kata Indonesia & istilah umum (panel, nozzle, baterai) huruf kecil) di `SHORT`, `VGRP` dan item E10, berlaku di layar aplikasi & PDF; isi item tetap bahasa Indonesia; garis putus-putus alpha .12. Diuji render PDF (tidak meluber) & e2e ERR []. Cover disetujui; tinjauan halaman 2 berjalan.

- 20 Des 2026 (`claude/project-thread-l24fob`): kop Form Checklist diganti dari file asli `Kop Surat RFX Ultimate.ai` (disematkan sebagai SVG vektor dari file AI; isi kop tidak diubah, hanya cara penyematan: logo bermasker digabung jadi PNG transparan dan efek multiply tidak lagi lewat filter, supaya PDF tidak merasterisasi seluruh halaman atau memberi kotak di sekitar logo). Judul sampul jadi "Inspection, Testing & Maintenance / Fire Suppression Systems"; baris "Preventive Maintenance · Kunjungan x dari y" di sampul dihapus. Diuji render PDF data demo (21 hal. A4). Menunggu data ITM PT Sarinah untuk contoh nyata.

- 20 Des 2026 (`claude/project-thread-l24fob`): perbaiki Unduh PDF. Sebelumnya cetak hanya menghasilkan 1 halaman (wadah aplikasi tinggi tetap). Sekarang halaman dokumen disalin ke wadah cetak `#prt`, `@page` A4 margin 0, tiap halaman Form Checklist tepat 1 lembar A4, judul file `Form Checklist - <site> Visit <n>`. Diuji: data demo BRI Tabanan 4 area → 21 halaman A4; build + e2e `ERR []`.

- 20 Des 2026: tambah `Pedoman_Aplikasi.md` dan `Status_Pengembangan.md` (dokumentasi saja, kode tidak diubah).

## Pekerjaan berikutnya

1. Tinjau dan putuskan merge PR #1 (menunggu persetujuan pemilik).
2. Lengkapi info bertanda [BELUM DIKETAHUI] di `Pedoman_Aplikasi.md`.
3. Perluas e2e: checklist lengkap, tanda tangan, submit, review, terbit.
4. Uji AI di server asli dengan kunci Gemini.
5. Tentukan format laporan PDF final (Form Checklist sudah mengikuti kop ReedFOX; Report belum dirapikan per halaman).
6. Coba Unduh PDF di ponsel Android/iOS (PWA) dan di Apps Script `?app=itm`.
