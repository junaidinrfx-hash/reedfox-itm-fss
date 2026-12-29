# Data wilayah
Provinsi, kabupaten/kota, kecamatan, kelurahan/desa, dan kode pos untuk isian alamat di Proyek Baru. Satu file per provinsi: `{"kabupaten": {"kecamatan": [["kelurahan", "kode pos"]]}}`.
`semua.json` = gabungan semua provinsi, dipakai untuk pencarian kelurahan.
Sumber: npm `@nusawilayah/data` 2025.2.5 (MIT), Kepmendagri No. 300.2.2-2430 Tahun 2025; diturunkan dari cahyadsn/wilayah dan cahyadsn/wilayah_kodepos (MIT, (c) cahya dsn). Kode pos bisa keliru di sebagian desa, karena itu isiannya bisa diubah.
Huruf awal nama wilayah yang tertulis kecil di sumber sudah dikapitalkan.
