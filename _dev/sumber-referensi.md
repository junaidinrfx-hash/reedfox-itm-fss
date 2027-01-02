# Sumber referensi per jenis temuan (disetujui pemilik 26 Des 2026)

Tampilan sudah disetujui pemilik 26 Des 2026 (baris kecil abu "Ref: ..." di bawah Recommendation). Semua baris sudah ada di `report-engine.src.js` (`SRC`, `SID`, fungsi `sumber`).
Sistem CO2 memakai NFPA 12 sebagai pengganti NFPA 2001. NFPA 72 dan NFPA 12 ditulis tanpa tahun edisi, sama seperti halaman Reference Standards di Report. Pasal NFPA 2001 disebut dengan nama judul karena nomornya berubah tiap edisi.

| Temuan | Kode di engine | Sumber |
|---|---|---|
| Hydrotest, tebal dinding tabung | HYDRO, HYSOON, V:E6 | Permenaker 37/2016 Pasal 75 & Lampiran Tabel 2; NFPA 2001 Container Test (CO2: NFPA 12, 4.6.5.2) |
| Hydrotest inert gas khusus BRI (interval 10 tahun) | HYDRO, HYSOON, V:E6 | NFPA 2001 Container Test saja; Permenaker 37/2016 tidak dikutip karena batasnya 5 tahun |
| Tekanan turun, agent susut, bocor | V:E4, V:E5, WEIGH | NFPA 2001 Inspection and Tests (CO2: NFPA 12, 4.8.3.5) |
| Fisik tabung | V:E2 | NFPA 2001 Container Test (CO2: NFPA 12, 4.6.5.2) |
| Label tabung | V:E10 | NFPA 2001 Agent Storage Containers (CO2: belum ketemu, kosong) |
| Bracket / dudukan tabung | F:W4, F:W8 | NFPA 2001 Storage Container Arrangement (CO2: belum ketemu, kosong) |
| Backup battery | V:A4, V:A7 | NFPA 72 Table 14.4.3.2 Item 9 (ganti battery: Item 9(5)) |
| Tegangan input, PSU, tombol, indikator panel, alarm panel | V:A2, A3, A5, A6; F:A2, B2, A11, B7, C3 | NFPA 72 Table 14.4.3.2 Item 2 (trouble: Item 3) |
| Detektor tidak merespons | F:A1, A5 | NFPA 72 Table 14.4.3.2 Item 17 |
| LED, terminasi, kondisi fisik detektor dan notifikasi | V:B, V:D | NFPA 72 Table 14.3.1 |
| Horn-strobe, bell, evacuate & discharge lamp | F:A3, A6, B3, A10, B4 | NFPA 72 Table 14.4.3.2 Item 22 |
| Interlock pintu, AC, EMS/BMS | FINTL | NFPA 72 Table 14.4.3.2 Item 24; NFPA 2001 Enclosure (CO2: NFPA 12, 5.2.2) |
| Countdown | F:A8 | NFPA 2001 Time Delays (CO2: NFPA 12, 4.5.6.2) |
| Manual release, ECH | F:B1, A9, B6, P3, R1; V:C2, C3 | NFPA 2001 Operating Devices (CO2: NFPA 12, 4.5.4) |
| Abort | F:C1, C2, C4, C5, C6 | NFPA 2001 Abort Switches; NFPA 72 Table 14.4.3.2 Item 18 (CO2: NFPA 12, 4.5.4.11) |
| Pressure test pipa, puff test | PRESS, LEAK, PUFF; F:Q1, Q2, Q3, Q5, Q15 | NFPA 2001 Approval of Installations (CO2: belum ketemu, kosong) |
| Cat tabung, suhu ruangan, air flow, waktu respons detektor, maintenance switch, kebersihan | V:E7, V:F, DET, M | Belum ada pasal yang cocok: baris Ref dikosongkan, jangan dikarang |

## Tingkat pengecekan

- Permenaker 37/2016: naskah asli dibaca (jdih.kemnaker.go.id, Permen_37_2016.pdf, hal. PDF 48-49).
- NFPA 12: edisi 2018. NFPA 2001: edisi 2004, perlu dicocokkan dengan edisi yang dipakai ReedFOX.
- NFPA 72: dari artikel ulasan edisi 2022, bukan naskah asli. Fadhlan perlu mencocokkan ke naskah.
