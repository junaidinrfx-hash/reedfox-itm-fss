#!/usr/bin/env python3
"""Pasang draf "sumber referensi di Recommendation" ke sumber aplikasi.

DRAF, jangan dipasang tanpa izin pemilik. Jalankan dari akar repo:
    python3 _dev/draft-referensi/pasang.py
lalu: npx -y terser _dev/build/report-engine.src.js -c -m --comments some -o _dev/build/report-engine.js
lalu: python3 _dev/build/build.py, dan jalankan semua uji e2e (termasuk e2e-referensi).
"""
import json
import pathlib
import shutil

SINI = pathlib.Path(__file__).resolve().parent
AKAR = SINI.parents[1]

isi = {}
for p in json.loads((SINI / "ganti.json").read_text(encoding="utf-8")):
    berkas = AKAR / p["file"]
    teks = isi.get(berkas) or berkas.read_bytes().decode("utf-8")
    if teks.count(p["lama"]) != 1:
        raise SystemExit(f"Potongan tidak cocok di {p['file']}; tidak ada yang diubah.")
    isi[berkas] = teks.replace(p["lama"], p["baru"])
for berkas, teks in isi.items():
    berkas.write_bytes(teks.encode("utf-8"))
shutil.copy(SINI / "e2e-referensi.js", AKAR / "_dev/build/e2e-referensi.js")
print("Terpasang:", ", ".join(str(b.relative_to(AKAR)) for b in isi))
