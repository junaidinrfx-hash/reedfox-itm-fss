# Status Pengembangan ReedFOX ITM FSS

Terakhir diperbarui: 20 Des 2026. Aturan dan struktur tetap ada di `Pedoman_Aplikasi.md`.

## Repo & branch

- Repo: https://github.com/junaidinrfx-hash/reedfox-itm-fss (publik)
- **Branch kerja saat ini: `claude/project-thread-4ihyur`** (sementara, untuk melanjutkan PR #1)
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
| Dokumen form/laporan dan cetak | Tampilan | memakai `window.print()`, belum ada PDF dari server |

## Hasil pemeriksaan (20 Des 2026, branch `claude/project-thread-4ihyur`)

- `python3 _dev/build/build.py /tmp/out` lalu `cmp` dengan akar repo: `index.html`, `config.js`, `sw.js`, `manifest.webmanifest` **identik**.
- `node --check` Kode.gs dan App2.gs: sintaks OK.
- e2e (`mock.js` + `e2e.js`): semua langkah jalan, akhir `ERR []`.
- Belum ada uji di server Apps Script asli dari branch ini.

## Kendala

- Perubahan dari branch ini belum di-deploy; Apps Script live masih versi 36 (sesuai `main`).
- `Index.html` dan "Mesin Laporan PM.js" aplikasi lama tidak ada di repo.
- `appsscript.json` adalah salinan 17 Des, belum dicocokkan ulang.
- Uji e2e belum mencakup AI, tanda tangan, submit, terbit laporan.

## Perubahan terakhir

- 20 Des 2026: tambah `Pedoman_Aplikasi.md` dan `Status_Pengembangan.md` (dokumentasi saja, kode tidak diubah).

## Pekerjaan berikutnya

1. Tinjau dan putuskan merge PR #1 (menunggu persetujuan pemilik).
2. Lengkapi info bertanda [BELUM DIKETAHUI] di `Pedoman_Aplikasi.md`.
3. Perluas e2e: checklist lengkap, tanda tangan, submit, review, terbit.
4. Uji AI di server asli dengan kunci Gemini.
5. Tentukan format laporan PDF final.
