/**
 * ReedFOX ITM FSS — penghubung untuk aplikasi web baru (dibuka di luar Apps Script).
 * File ini TAMBAHAN: tidak mengubah fungsi lama di Kode.gs.
 * Data aplikasi baru disimpan di folder "ReedFOX ITM FSS" (dicari lewat ID di Script Property A2_ROOT, jadi boleh dipindah):
 *   Sistem (jangan diubah)/    index.json (daftar visit: id → file data, folder, rev) dan people.json (nama tim)
 *   Rekap Visit ITM            Google Sheet ringkasan semua visit
 *   <Klien - Site>/<tgl> Visit n/data.json
 *   <Klien - Site>/<tgl> Visit n/<Ruangan>/<1 Visual Inspection, 2 Functional Test, …>/foto
 */
var A2 = { folder: 'ReedFOX ITM FSS', sistem: 'Sistem (jangan diubah)', index: 'index.json', people: 'people.json', rekap: 'Rekap Visit ITM' };

/** Halaman aplikasi: .../exec?app=itm (dipanggil dari doGet di Kode.gs). Tampilan ada di file ITM.html. */
function a2Page_() {
  return HtmlService.createHtmlOutputFromFile('ITM')
    .setTitle('FirePro | PT ReedFOX Ultimate Indonesia')
    .setFaviconUrl('https://raw.githubusercontent.com/junaidinrfx-hash/reedfox-itm-fss/main/favicon.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .addMetaTag('apple-mobile-web-app-capable', 'yes');
}
/** Dipanggil lewat google.script.run dari halaman aplikasi. */
function a2Rpc(req) {
  try {
    var fn = A2_API[req && req.fn];
    if (!fn) throw new Error('Fungsi tidak dikenal.');
    return { ok: true, res: fn.apply(null, req.args || []) };
  } catch (err) { return { ok: false, err: String(err && err.message || err) }; }
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var fn = A2_API[req.fn];
    if (!fn) throw new Error('Fungsi tidak dikenal.');
    out = { ok: true, res: fn.apply(null, req.args || []) };
  } catch (err) {
    out = { ok: false, err: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

var A2_API = {
  login: function (pin) { return login(pin); },
  whoami: function (token) { return { role: auth_(token) }; },
  pull: function (token, since) { return a2Pull_(token, since); },
  push: function (token, doc, baseRev) { return a2Push_(token, doc, baseRev); },
  photo: function (token, visitId, meta, dataUrl) { return a2Photo_(token, visitId, meta, dataUrl); },
  photoGet: function (token, ids) { return getThumbs(token, ids); },
  fileAdd: function (token, visitId, meta, dataUrl) { return a2FileAdd_(token, visitId, meta, dataUrl); },
  fileGet: function (token, id, from) { return a2FileGet_(token, id, from); },
  // file besar: dikirim per bagian (sesi upload Google Drive, lihat uploadChunk / uploadFinish di Kode.gs)
  fileStart: function (token, visitId, meta) { return a2FileStart_(token, visitId, meta); },
  filePart: function (token, qid, offset, b64) { return uploadChunk(token, qid, offset, b64); },
  fileEnd: function (token, qid) { return a2FileEnd_(token, qid); },
  bastSimpan: function (token, visitId, meta, dataUrl) { return a2BastSimpan_(token, visitId, meta, dataUrl); },
  bastNo: function (token, visitId, d) { return a2BastNo_(token, visitId, d); },
  remove: function (token, id) { return a2Remove_(token, id); },
  people: function (token, list) { return a2People_(token, list); },
  ai: function (token, items) { return a2Ai_(token, items); }
};

function a2Root_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('A2_ROOT');
  var f = openFolder_(id);
  if (!f) {
    if (id) throw new Error('Folder data belum bisa dibuka di Google Drive. Coba lagi.');
    var it = DriveApp.getFoldersByName(A2.folder);
    f = it.hasNext() ? it.next() : DriveApp.createFolder(A2.folder);
    P.setProperty('A2_ROOT', f.getId());
  }
  return f;
}
/** index.json / people.json: dibuka lewat ID supaya tidak pernah terganti file kosong saat Drive lambat; pertama kali dipindah ke folder Sistem. */
function a2Sys_(name, init) {
  var P = PropertiesService.getScriptProperties(), key = 'A2_FILE_' + name, id = P.getProperty(key), f = openFile_(id);
  if (f) return f;
  if (id) throw new Error('Data aplikasi belum bisa dibuka di Google Drive. Coba lagi.');
  var root = a2Root_(), dir = sub_(root, A2.sistem), it = root.getFilesByName(name);
  if (it.hasNext()) { f = it.next(); f.moveTo(dir); } else f = a2File_(dir, name, init);
  P.setProperty(key, f.getId());
  return f;
}
function a2File_(folder, name, init) {
  var it = folder.getFilesByName(name);
  if (it.hasNext()) return it.next();
  return folder.createFile(name, init, 'application/json');
}
function a2ReadIndex_() { return JSON.parse(a2Sys_(A2.index, '{}').getBlob().getDataAsString('UTF-8') || '{}'); }
function a2WriteIndex_(ix) { a2Sys_(A2.index, '{}').setContent(JSON.stringify(ix)); }

function a2Pull_(token, since) {
  var role = auth_(token);
  since = Number(since) || 0;
  var ix = a2ReadIndex_(), docs = [], ids = [], now = Date.now();
  Object.keys(ix).forEach(function (id) {
    var e = ix[id];
    ids.push(id);
    if (e.del || !(Number(e.upd) > since)) return;
    try { docs.push(JSON.parse(DriveApp.getFileById(e.file).getBlob().getDataAsString('UTF-8'))); } catch (x) { }
  });
  var people = JSON.parse(a2Sys_(A2.people, '[]').getBlob().getDataAsString('UTF-8') || '[]');
  return { role: role, at: now, docs: docs, ids: ids.filter(function (id) { return !ix[id].del; }), people: people };
}

/** Saat data yang dikirim lebih lama dari server: jangan timpa hasil AI yang lebih baru dan isian manual Admin. */
function a2KeepNewer_(cur, doc) {
  var F = ['rm', 'rm0', 'aiOut', 'aiAt', 'aiCtx', 'rec', 'pr', 'recMan', 'prMan'];
  // ruangan yang baru ditambah Admin tidak hilang saat HP teknisi mengirim versi lama (aplikasi tidak punya hapus ruangan)
  var ids = (doc.areas || []).map(function (a) { return a.id; });
  doc.areas = (doc.areas || []).concat((cur.areas || []).filter(function (a) { return ids.indexOf(a.id) < 0; }));
  doc.areas.forEach(function (a) {
    var ca = (cur.areas || []).filter(function (x) { return x.id === a.id; })[0];
    if (!ca) return;
    a2KeepEq_(ca, a);
    Object.keys(a.res || {}).forEach(function (k) {
      var r = a.res[k], c = (ca.res || {})[k];
      if (!r || !c) return;
      if ((c.aiAt || 0) > (r.aiAt || 0)) F.forEach(function (f) { if (c[f] !== undefined) r[f] = c[f]; });
      if (c.recMan && !r.recMan) { r.rec = c.rec; r.recMan = c.recMan; }
      if (c.prMan && !r.prMan) { r.pr = c.pr; r.prMan = c.prMan; }
    });
    if ((ca.notesAiAt || 0) > (a.notesAiAt || 0)) ['notes', 'notes0', 'notesAi', 'notesAiAt'].forEach(function (f) { if (ca[f] !== undefined) a[f] = ca[f]; });
  });
}

/** Equipment List: isian Admin yang lebih baru, atau yang sudah dicek teknisi, tidak boleh ditimpa salinan lama yang belum dicek. */
function a2KeepEq_(ca, a) {
  // eqH = ditandai selesai karena visit khusus Admin, belum pernah dicek teknisi
  var cek = function (x) { return !!x.eqOk && !x.eqH; };
  if (cek(a) || !(cek(ca) || (ca.eqAt || 0) > (a.eqAt || 0))) return;
  ['eq', 'eqOk', 'eqH', 'eqAdm', 'eqAt', 'br', 'sys', 'il', 'cyls', 'agent'].forEach(function (f) { if (ca[f] !== undefined) a[f] = ca[f]; else delete a[f]; });
  delete a.eqd; delete a.eqc;
  var isi = (a.weigh || []).some(function (w) { return w && (w.now || (w.ph || []).some(Boolean)); });
  if (!isi) a.weigh = ca.weigh || [];
}

/** Nama folder visit: "Visit 2 - Desember 2026" (bulan tanggal mulai). */
function a2VisitNama_(doc) {
  var m = /^(\d{4})-(\d{2})/.exec(String(doc.start || ''));
  return 'Visit ' + (doc.no || 1) + (m ? ' - ' + A2_BLN[Number(m[2]) - 1] + ' ' + m[1] : '');
}

function a2Push_(token, doc, baseRev) {
  var role = auth_(token);
  if (!doc || !doc.id) throw new Error('Data visit kosong.');
  var l = lock_();
  try {
    var ix = a2ReadIndex_(), e = ix[doc.id], root = a2Root_();
    if (e && e.del) throw new Error('Visit ini sudah dihapus Admin.');
    if (!e) {
      if (role !== 'admin') throw new Error('Visit ini belum dibuat Admin di server.');
      var pf = sub_(root, safeName_((doc.client || 'Klien') + ' - ' + (doc.site || 'Site')));
      var vf = pf.createFolder(a2VisitNama_(doc));
      e = ix[doc.id] = { folder: vf.getId(), file: vf.createFile('data.json', '{}', 'application/json').getId(), rev: 0 };
    }
    // Teknisi tidak boleh mengubah visit yang sudah dikunci Admin (terbit)
    var cur = null;
    try { cur = JSON.parse(DriveApp.getFileById(e.file).getBlob().getDataAsString('UTF-8') || 'null'); } catch (x) { cur = null; }
    if (role !== 'admin' && cur && cur.status === 'issued') throw new Error('Laporan visit ini sudah final, tidak bisa diubah.');
    var conflict = !!(cur && cur._rev && baseRev != null && Number(baseRev) !== Number(cur._rev));
    if (conflict) a2KeepNewer_(cur, doc);
    // isian khusus Admin: data dari HP teknisi (bisa versi lama) tidak boleh menimpanya
    if (role !== 'admin' && cur) ['lamp', 'formSrc', 'esign', 'repDate', 'aprN', 'aprJ', 'hid', 'bastNo', 'bastTgl', 'bastPub', 'bastN', 'bastJ', 'bastAl', 'bastArs', 'jad', 'prev'].forEach(function (f) { if (cur[f] !== undefined) doc[f] = cur[f]; else delete doc[f]; });
    doc._rev = (Number(e.rev) || 0) + 1;
    doc._upd = Date.now();
    doc._by = role;
    DriveApp.getFileById(e.file).setContent(JSON.stringify(doc));
    // visit terjadwal yang baru dimulai, atau PM lama yang tanggalnya diubah: nama folder ikut bulannya
    if (cur && ((cur.status === 'sched' && doc.status !== 'sched') || (doc.lama && cur.start !== doc.start))) try { DriveApp.getFolderById(e.folder).setName(a2VisitNama_(doc)); } catch (x) { }
    e.rev = doc._rev; e.upd = doc._upd;
    a2WriteIndex_(ix);
    try { a2SheetRow_(doc, e); } catch (x) { }
    return { rev: doc._rev, upd: doc._upd, conflict: conflict };
  } finally { l.releaseLock(); }
}

var A2_HEAD = ['ID', 'Klien', 'Site', 'Visit', 'Tanggal Mulai', 'Tanggal Selesai', 'Status', 'Lead Technician', 'Area', 'Diperbarui', 'Oleh', 'Rev', 'Folder'];
/** Google Sheet "Rekap Visit ITM" di folder ReedFOX ITM FSS; baris lama disalin sekali dari database sistem lama. */
function a2Rekap_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('A2_REKAP');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.create(A2.rekap), old = openSheet_(P.getProperty('DB_ID')), src = old && old.getSheetByName('ITM Visit');
  DriveApp.getFileById(ss.getId()).moveTo(a2Root_());
  if (src) { var kosong = ss.getSheets()[0]; src.copyTo(ss).setName('ITM Visit'); ss.deleteSheet(kosong); }
  P.setProperty('A2_REKAP', ss.getId());
  return ss;
}
function a2SheetRow_(doc, e) {
  var ss = a2Rekap_(), sh = ss.getSheetByName('ITM Visit');
  if (!sh) { sh = ss.insertSheet('ITM Visit'); sh.getRange(1, 1, 1, A2_HEAD.length).setValues([A2_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }
  var st = { sched: 'Scheduled', progress: 'In Progress', submitted: 'Submitted', queue: 'CFSE Sign Queue', issued: 'Report Issued', lama: 'Selesai, Report belum diunggah' }[doc.status === 'issued' && !((doc.lamp || {}).ttd || []).length ? (doc.lama ? 'lama' : 'queue') : doc.status] || (doc.status || '');
  if (e.del) st = 'Dihapus';
  var line = [doc.id, doc.client || '', doc.site || '', 'Visit ' + (doc.no || 1) + ' dari ' + (doc.of || 1), doc.start || '', doc.finish || '', st, doc.lead || '',
    (doc.areas || []).map(function (a) { return a.name; }).join(', '), Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'), doc._by || '', String(doc._rev || ''), 'https://drive.google.com/drive/folders/' + e.folder]
    .map(function (x) { return String(x); });
  var ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [], row = 0;
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(doc.id)) { row = i + 2; break; }
  if (e.del) { if (row) sh.getRange(row, 7).setValue('Dihapus'); return; }
  if (row) sh.getRange(row, 1, 1, line.length).setValues([line]); else sh.appendRow(line);
}

/** Subfolder foto menurut kode butir di awal nama foto: "V:A3 …", "F:Q1 …", "Tabung 1 …". */
function a2FotoGrup_(cap) {
  cap = String(cap || '');
  if (/^V[: ]/.test(cap)) return '1 Visual Inspection';
  if (/^F[: ]Q/.test(cap)) return '4 Pressure & Puff Test';
  if (/^(Tabung |F[: ]W)/.test(cap)) return '3 Cylinder Weighing';
  if (/^F[: ]/.test(cap)) return '2 Functional Test';
  return '5 Foto Tambahan';
}
function a2Photo_(token, visitId, meta, dataUrl) {
  auth_(token);
  meta = meta || {};
  var ix = a2ReadIndex_(), e = ix[visitId];
  if (!e || e.del) throw new Error('Visit belum tersimpan di server.');
  var vf = sub_(DriveApp.getFolderById(e.folder), 'Foto');
  var folder = meta.area ? sub_(sub_(vf, safeName_(meta.area)), a2FotoGrup_(meta.caption)) : vf;
  var name = safeName_(String(meta.caption || 'Foto').slice(0, 110) + ' ' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMdd-HHmmss'));
  var f = folder.createFile(blobFromDataUrl_(dataUrl, name + '.jpg'));
  return { id: f.getId() };
}

/** Lampiran Report (PDF) yang diunggah Admin, disimpan di subfolder "Lampiran Report" pada folder visit. */
var A2_FILE_PART = 8 * 1024 * 1024, A2_FILE_MAX = 100 * 1024 * 1024;
function a2FileDir_(visitId, nama) {
  var e = a2ReadIndex_()[visitId];
  if (!e || e.del) throw new Error('Visit belum tersimpan di server.');
  return sub_(DriveApp.getFolderById(e.folder), nama || 'Lampiran Report');
}
function a2FileName_(meta) {
  return safeName_(String((meta || {}).name || 'Lampiran').replace(/\.pdf$/i, '')) + '.pdf';
}
/** Nama yang belum dipakai di folder: "X.pdf", lalu "X (2).pdf". Dua nama di A2_AUTO khusus buatan aplikasi. */
var A2_AUTO = ['Field Inspection Form.pdf', 'Attendance List.pdf'];
function a2NamaBebas_(dir, name) {
  var dasar = name.replace(/\.pdf$/, ''), out = name;
  for (var i = 2; A2_AUTO.indexOf(out) >= 0 || dir.getFilesByName(out).hasNext(); i++) out = dasar + ' (' + i + ').pdf';
  return out;
}
function a2FileAdd_(token, visitId, meta, dataUrl) {
  auth_(token, 'admin');
  if (!/^data:application\/pdf;base64,/.test(String(dataUrl || ''))) throw new Error('Lampiran harus PDF.');
  var t = a2FileTo_(visitId, meta), id = t.dir.createFile(blobFromDataUrl_(dataUrl, t.name)).getId();
  if (t.arsip) a2BastLink_(id);
  a2FinalSatu_(id);
  if (t.arsip) a2BastSalin_(visitId, id);
  return { id: id, arsip: t.arsip };
}
/** Tujuan simpan: BAST ke folder arsip surat keluar, lampiran lain (atau bila arsip tidak terjangkau) ke folder visit. */
function a2FileTo_(visitId, meta) {
  // Report final yang sudah ditandatangani: di folder visit klien, terpisah dari lampiran
  if ((meta || {}).kind === 'ttd') {
    return { dir: a2FileDir_(visitId, 'Final Report'), name: a2FileName_(meta), arsip: '' };
  }
  var dir = a2FileDir_(visitId);
  // Field Inspection Form & Attendance List yang disimpan otomatis dari Report terbit
  if ((meta || {}).kind === 'auto') {
    if (A2_AUTO.indexOf(a2FileName_(meta)) < 0) throw new Error('Nama lampiran tidak dikenal.');
    return { dir: dir, name: a2FileName_(meta), arsip: '' };
  }
  if ((meta || {}).kind === 'bast') {
    try { return a2BastDir_(meta, visitId); } catch (x) { console.warn('Arsip BAST: ' + (x && x.message)); }
  }
  // dipakai di semua visit: disimpan sekali di folder klien, tidak ikut terhapus bila satu visit dihapus
  if (['spk', 'mop', 'cal', 'sld'].indexOf((meta || {}).kind) >= 0) {
    var induk = DriveApp.getFolderById(a2ReadIndex_()[visitId].folder).getParents();
    if (induk.hasNext()) dir = sub_(induk.next(), 'Dokumen Proyek');
  }
  return { dir: dir, name: a2NamaBebas_(dir, a2FileName_(meta)), arsip: '' };
}
/** Final Report dan lampiran otomatis cukup satu per visit: setelah file baru masuk utuh, file lama bernama sama dipindah ke Sampah Drive. */
function a2FinalSatu_(id) {
  try {
    var f = DriveApp.getFileById(id), p = f.getParents(), d = p.hasNext() ? p.next() : null;
    if (!d || !(d.getName() === 'Final Report' || (d.getName() === 'Lampiran Report' && A2_AUTO.indexOf(f.getName()) >= 0))) return;
    for (var it = d.getFilesByName(f.getName()); it.hasNext();) { var x = it.next(); if (x.getId() !== id) x.setTrashed(true); }
  } catch (e) { console.warn('Final Report lama: ' + (e && e.message)); }
}
/** Salinan BAST bertanda tangan di Lampiran Report; arsip resminya tetap di Surat Keluar. Salinan lama diganti. */
function a2BastSalin_(visitId, id) {
  try {
    var f = DriveApp.getFileById(id), dir = a2FileDir_(visitId), baru = dir.createFile(f.getBlob().setName(f.getName())).getId(), l = lock_(), lama = '';
    try {
      var ix = a2ReadIndex_(), e = ix[visitId];
      if (e) { lama = e.bastC || ''; e.bastC = baru; a2WriteIndex_(ix); }
    } finally { l.releaseLock(); }
    if (lama) DriveApp.getFileById(lama).setTrashed(true);
  } catch (x) { console.warn('Salinan BAST: ' + (x && x.message)); }
}
function a2FileEnd_(token, qid) {
  var up = upGet_(qid), id = uploadFinish(token, qid, {}).id;
  a2BastLink_(id);
  a2FinalSatu_(id);
  if (up.arsip) a2BastSalin_(up.owner, id);
  return { id: id };
}
/** Buka sesi upload untuk file besar. meta: { name, size } */
function a2FileStart_(token, visitId, meta) {
  auth_(token, 'admin');
  var size = Math.floor(Number((meta || {}).size) || 0), mime = 'application/pdf';
  if (!(size > 0)) throw new Error('Ukuran file tidak terbaca.');
  if (size > A2_FILE_MAX) throw new Error('File lebih dari ' + Math.round(A2_FILE_MAX / 1048576) + ' MB.');
  var t = a2FileTo_(visitId, meta), name = t.name;
  var r = fetch_(UPLOAD_URL, {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    payload: JSON.stringify({ name: name, parents: [t.dir.getId()], mimeType: mime }),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) }
  });
  var loc = header_(r, 'Location');
  if (r.getResponseCode() !== 200 || !loc) throw new Error('Google Drive belum menerima file (' + r.getResponseCode() + '). Coba lagi.');
  var qid = 'U' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  CacheService.getScriptCache().put('UP_' + qid, JSON.stringify({ u: loc, total: size, mime: mime, name: name, kind: 'itm', owner: visitId, arsip: t.arsip }), 21600);
  return { qid: qid, part: A2_FILE_PART, arsip: t.arsip };
}
/** File kecil dikirim utuh { data }; file besar per bagian { b64, total }, aplikasi meminta lagi mulai byte `from`. */
function a2FileGet_(token, id, from) {
  auth_(token);
  var f = DriveApp.getFileById(id), total = f.getSize();
  if (f.getMimeType() !== 'application/pdf') throw new Error('File bukan PDF.');
  if (total <= A2_FILE_PART) return { data: 'data:application/pdf;base64,' + Utilities.base64Encode(f.getBlob().getBytes()) };
  from = Math.max(0, Math.floor(Number(from) || 0));
  if (from >= total) throw new Error('Bagian file tidak sesuai ukuran.');
  var r = fetch_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true', {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + from + '-' + (Math.min(total, from + A2_FILE_PART) - 1) }
  });
  if (r.getResponseCode() !== 206) throw new Error('Lampiran belum bisa dibaca dari Google Drive (' + r.getResponseCode() + '). Coba lagi.');
  return { b64: Utilities.base64Encode(r.getContent()), total: total };
}

/* ---------- Nomor & arsip BAST ----------
   Script Properties: BAST_SHEET = ID spreadsheet nomor surat keluar, BAST_ARSIP = ID folder "Surat Keluar".
   Kolom dicari dari judulnya, jadi susunan kolom boleh berubah. */
var A2_BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var A2_BAST = { tab: 'Form Nomor Surat Keluar', judul: 'BERITA ACARA SERAH TERIMA', jenis: 'Berita Acara Serah Terima', tanda: 'Dibuat di aplikasi FirePro' };
function a2BastSheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('BAST_SHEET'), sh = id && SpreadsheetApp.openById(id).getSheetByName(A2_BAST.tab);
  if (!sh) throw new Error('Sheet nomor surat belum tersambung. Isi Nomor BAST dulu.');
  var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); });
  var col = function (n) { return h.indexOf(n) + 1; };
  ['Nomor Surat', 'Tanggal Penerbitan Surat', 'Judul Surat', 'Ditujukan Kepada'].forEach(function (n) { if (!col(n)) throw new Error('Kolom "' + n + '" tidak ada di sheet nomor surat.'); });
  return { sh: sh, col: col, st: col('Document Merge Status - ' + A2_BAST.jenis) };
}
/** Nomor = 2 angka tahun + urutan. Urutan tidak kembali ke 001 saat ganti tahun (25207 lalu 26208). */
function a2BastNext_(nums, tgl) {
  var urut = 0;
  nums.forEach(function (n) { if (/^\d{5,}$/.test(String(n))) urut = Math.max(urut, Number(String(n).slice(2))); });
  if (!urut) throw new Error('Nomor surat terakhir tidak terbaca di sheet.');
  return Number(String(tgl).slice(2, 4) + ('00' + (urut + 1)).slice(-Math.max(3, String(urut + 1).length)));
}
/** Alamat dibagi ke 3 kolom, dipotong di tanda koma. */
function a2BastAddr_(s) {
  var out = [''], p = String(s || '').replace(/\s+/g, ' ').replace(/[.,\s]+$/, '').split(/,\s*/), max = Math.max(30, Math.ceil(p.join(', ').length / 3));
  p.forEach(function (x) {
    var i = out.length - 1;
    if (out[i] && out[i].length + x.length + 2 > max && out.length < 3) out.push(x); else out[i] += (out[i] ? ', ' : '') + x;
  });
  return [out[0] || '', out[1] || '', out[2] || ''];
}
/** d: { no, tgl 'yyyy-MM-dd', client, addr, job }. Nomor yang diketik Admin dipakai apa adanya; bila kosong, nomor terakhir diteruskan dan dicatat.
 *  Satu visit hanya mendapat satu nomor; mengunduh ulang memperbarui baris yang sama. Baris yang dihapus dari sheet = nomornya dilepas, visit mendapat nomor baru. */
function a2BastNo_(token, visitId, d) {
  auth_(token, 'admin');
  d = d || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.tgl || ''))) throw new Error('Tanggal BAST tidak terbaca.');
  var l = lock_();
  try {
    var ix = a2ReadIndex_(), e = ix[visitId], ketik = String(d.no || '').trim();
    if (!e || e.del) throw new Error('Visit belum tersimpan di server.');
    if (ketik && ketik !== String(e.bast || '')) return { no: ketik };
    var S = a2BastSheet_(), sh = S.sh, n = sh.getLastRow() - 1, row = 0, akhir = 1;
    var nums = n > 0 ? sh.getRange(2, S.col('Nomor Surat'), n, 1).getValues().map(function (r) { return r[0]; }) : [];
    nums.forEach(function (x, i) { if (x !== '') akhir = i + 2; if (e.bast && String(x) === String(e.bast)) row = i + 2; });
    if (e.bast) {
      // baris yang sudah diubah orang di sheet tidak disentuh lagi
      if (!row) e.bast = '';
      else if (!S.st || sh.getRange(row, S.st).getValue() !== A2_BAST.tanda) return { no: String(e.bast) };
    }
    if (!e.bast) {
      e.bast = String(a2BastNext_(nums, d.tgl));
      sh.insertRowAfter(akhir);
      row = akhir + 1;
      sh.getRange(akhir, 1, 1, sh.getLastColumn()).copyTo(sh.getRange(row, 1), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
      // dikunci ke visit sebelum kolom lain diisi: bila terputus, unduh berikutnya melengkapi baris ini
      sh.getRange(row, S.col('Nomor Surat')).setValue(Number(e.bast));
      if (S.st) sh.getRange(row, S.st).setValue(A2_BAST.tanda);
      a2WriteIndex_(ix);
    }
    var al = a2BastAddr_(d.addr), tgl = '=' + sh.getRange(row, S.col('Tanggal Penerbitan Surat')).getA1Notation(), isi = {
      'Nomor Surat': Number(e.bast), 'Tanggal Penerbitan Surat': d.tgl, 'Judul Surat': A2_BAST.judul, 'Ditujukan Kepada': String(d.client || '').toUpperCase(),
      'Alamat (Baris 1)': al[0], 'Alamat (Baris 2)': al[1], 'Alamat (Baris 3)': al[2], 'Divisi Penerbitan Surat': 'Operational',
      'Penandatangan Surat': 'JUNAIDIN', 'Jabatan': 'General Manager', 'Nama BAST Pekerjaan': String(d.job || ''),
      'ID Judul Surat': 'BAST', 'ID Dept. Penerbit': 'OPS', 'MM': tgl, 'YYYY': tgl
    };
    isi['Document Merge Status - ' + A2_BAST.jenis] = A2_BAST.tanda;
    for (var k in isi) if (S.col(k)) sh.getRange(row, S.col(k)).setValue(isi[k]);
    SpreadsheetApp.flush();
    return { no: String(e.bast) };
  } finally { l.releaseLock(); }
}
/** meta: { name, nama, tgl }. Folder: Surat Keluar / 2026 / 12. Desember / Berita Acara Serah Terima. File lama tidak ditimpa,
 *  kecuali BAST tanpa tanda tangan buatan aplikasi untuk visit ini (e.bastF), yang diganti versi terbarunya. */
function a2BastDir_(meta, visitId) {
  var id = PropertiesService.getScriptProperties().getProperty('BAST_ARSIP'), t = /^(\d{4})-(\d{2})-\d{2}$/.exec(String(meta.tgl || ''));
  if (!id || !t) throw new Error('folder arsip belum diatur');
  var bln = Number(t[2]) + '. ' + A2_BLN[Number(t[2]) - 1], dir = sub_(sub_(sub_(DriveApp.getFolderById(id), t[1]), bln), A2_BAST.jenis);
  var l = lock_();
  try {
    var ix = a2ReadIndex_(), e = ix[visitId];
    if (e && e.bastF) {
      try { DriveApp.getFileById(e.bastF).setTrashed(true); } catch (x) { console.warn('Draf BAST: ' + (x && x.message)); }
      delete e.bastF;
      a2WriteIndex_(ix);
    }
  } finally { l.releaseLock(); }
  var dasar = String(meta.nama || meta.name || 'BAST').replace(/\.pdf$/i, '').replace(/[\\\/:*?"<>|]+/g, ' ').trim().slice(0, 180), name = dasar + '.pdf';
  for (var i = 2; dir.getFilesByName(name).hasNext(); i++) name = dasar + ' (' + i + ').pdf';
  return { dir: dir, name: name, arsip: [t[1], bln, A2_BAST.jenis].join('/') + '/' + name };
}
/** BAST yang baru dibuat aplikasi (belum ditandatangani) langsung masuk arsip. Setelah versi bertanda tangan diunggah, file ini diganti. */
function a2BastSimpan_(token, visitId, meta, dataUrl) {
  auth_(token, 'admin');
  if (!/^data:application\/pdf;base64,/.test(String(dataUrl || ''))) throw new Error('BAST harus PDF.');
  var t = a2BastDir_(meta, visitId), id = t.dir.createFile(blobFromDataUrl_(dataUrl, t.name)).getId(), l = lock_();
  try {
    var ix = a2ReadIndex_();
    if (ix[visitId]) { ix[visitId].bastF = id; a2WriteIndex_(ix); }
  } finally { l.releaseLock(); }
  a2BastLink_(id);
  return { arsip: t.arsip };
}
/** Tautan file bertanda tangan dicatat di baris nomornya. Baris yang sudah punya file (Autocrat) dibiarkan. */
function a2BastLink_(fileId) {
  try {
    var f = DriveApp.getFileById(fileId), name = f.getName().replace(/\.pdf$/i, ''), m = /^(\d{5,}) Berita Acara Serah Terima - /.exec(name);
    if (!m) return;
    var S = a2BastSheet_(), sh = S.sh, v = sh.getRange(1, S.col('Nomor Surat'), sh.getLastRow(), 1).getValues(), row = 0;
    v.forEach(function (r, i) { if (String(r[0]) === m[1]) row = i + 1; });
    if (!row || !S.st || sh.getRange(row, S.st).getValue() !== A2_BAST.tanda) return;
    [['Merged Doc ID - ', fileId], ['Merged Doc URL - ', f.getUrl()], ['Link to merged Doc - ', name]].forEach(function (x) {
      var c = S.col(x[0] + A2_BAST.jenis);
      if (c) sh.getRange(row, c).setValue(x[1]);
    });
  } catch (x) { console.warn('Tautan BAST: ' + (x && x.message)); }
}

function a2Remove_(token, id) {
  auth_(token, 'admin');
  var l = lock_();
  try {
    var ix = a2ReadIndex_(), e = ix[id];
    if (!e) return { ok: true };
    try { DriveApp.getFolderById(e.folder).setTrashed(true); } catch (x) { }
    e.del = true; e.upd = Date.now();
    a2WriteIndex_(ix);
    try { a2SheetRow_({ id: id, status: '' }, e); } catch (x) { }
    return { ok: true };
  } finally { l.releaseLock(); }
}

function a2People_(token, list) {
  var role = auth_(token);
  var f = a2Sys_(A2.people, '[]');
  if (list && role === 'admin') f.setContent(JSON.stringify(list.map(String).slice(0, 200)));
  return JSON.parse(f.getBlob().getDataAsString('UTF-8') || '[]');
}

/* ============================== AI: rapikan catatan + rekomendasi ============================== */
/**
 * items: [{id, area, title, value, note, photos:[driveFileId,...]}]
 * Hasil: [{id, note, rec, pr}] — note = catatan teknisi yang dirapikan, rec = rekomendasi, pr = Tinggi/Sedang/Rendah.
 * Kunci API Gemini disimpan Bos di Project Settings > Script Properties dengan nama GEMINI_API_KEY.
 */
var A2_AI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest'];
/** Thinking dibuat minimal supaya jawaban cepat (model Gemini 3 ke atas). */
function a2AiGc_(m, think) {
  var gc = { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 1024 };
  if (think && /gemini-[3-9]|latest/.test(m)) gc.thinkingConfig = { thinkingLevel: 'low' };
  return gc;
}
var A2_AI_PROMPT = [
  'Kamu adalah engineer senior fire suppression system (FM-200, Novec-1230, CO2, Inert Gas IG-100/IG-541/IG-55/IG-01) di PT ReedFOX.',
  'Tim teknisi menemukan item Fail saat Inspection, Testing & Maintenance. Untuk item di bawah:',
  '1. note: rapikan catatan teknisi menjadi 1 kalimat Bahasa Indonesia yang singkat, padat, jelas, baku dan sopan untuk laporan klien.',
  '   Hanya menjelaskan KONDISI yang ditemukan, tanpa rekomendasi. Pertahankan semua fakta, angka, kode dan pesan di panel.',
  '   Istilah teknis tetap bahasa Inggris (Fault, Common Fault, Abort, Battery, Hydrotest, Manual Release Station, dll), nama perangkat Title Case.',
  '   Jangan menyingkat kata. Jangan menambah fakta yang tidak ada di catatan item atau foto. Konteks (catatan area, data tabung) HANYA untuk menyusun rec, jangan dimasukkan ke note.',
  '2. rec: rekomendasi profesional dan teknis, SINGKAT 1 kalimat, MAKSIMAL 100 karakter (muat 1 baris di Form Checklist): langsung tindakan perbaikannya. Mulai dengan kata kerja. Tanpa alasan/penjelasan tambahan (jangan pakai "karena ...", "di fasilitas uji bersertifikat", "untuk memastikan ..." kecuali sangat perlu dan tetap muat 100 karakter). Contoh: "Ganti Backup Battery Panel dengan tipe dan kapasitas sesuai spesifikasi Panel." / "Ganti Evacuate Lamp, lalu ulangi Functional Test." / "Lakukan Hydrostatic Test pada tabung." / "Sesuaikan bukaan partisi gypsum agar cover Manual Release Station dapat dibuka penuh." Jangan mengarang merek, tipe, atau angka yang tidak ada di data.',
  '   Bila catatan teknisi (termasuk catatan area di Konteks) sudah menyebut tindakan, mis. "harus diganti", rekomendasi WAJIB mengikuti tindakan itu. Jangan menyuruh "periksa" bila penyebab sudah jelas.',
  '   Masalah yang sama (mis. Battery panel, Evacuate Lamp) harus diberi rekomendasi dengan kalimat yang sama persis. Hydrotest yang sudah lewat: rekomendasikan Hydrostatic Test. Jangan pakai istilah "jatuh tempo", gunakan "sudah melewati jadwal hydrotest".',
  '3. pr: prioritas: "Tinggi" bila memengaruhi kemampuan sistem memadamkan/release atau keselamatan, "Sedang" bila perlu ditindaklanjuti namun sistem masih berfungsi, "Rendah" bila kosmetik/administratif.',
  'GAYA BAHASA: tulis seperti engineer lapangan berpengalaman menulis laporan untuk klien: luwes, natural, langsung ke inti.',
  '   Hindari kalimat kaku/berbelit dan frasa khas AI (mis. "Berdasarkan hasil pemeriksaan", "Disarankan untuk", "Perlu dilakukan", "guna memastikan", "secara berkala", "agar sistem dapat berfungsi optimal").',
  '   Contoh note yang baik: "Panel Fault dengan pesan Battery Internal Resistance High, LED Common Fault dan Abort menyala."',
    'Gunakan foto sebagai pendukung bila ada. Jawab HANYA JSON: {"note":"...","rec":"...","pr":"Tinggi|Sedang|Rendah"}'
].join('\n');

var A2_AI_NOTES_PROMPT = [
  'Kamu adalah engineer senior fire suppression system di PT ReedFOX.',
  'Di bawah ini catatan lapangan teknisi untuk satu area, yang akan dicetak di laporan Inspection, Testing & Maintenance untuk klien.',
  'Rapikan menjadi kalimat Bahasa Indonesia yang singkat, padat, jelas dan sopan. Boleh lebih dari 1 kalimat bila isinya beberapa hal, tapi tetap ringkas.',
  'Pertahankan semua fakta, angka, nama orang, jam dan izin. Jangan menambah fakta baru dan jangan menambah rekomendasi.',
  'Istilah teknis tetap bahasa Inggris (Functional Test, Panel, Building Management, dll), nama perangkat Title Case. Jangan menyingkat kata.',
  'GAYA BAHASA: luwes dan natural seperti engineer lapangan berpengalaman, bukan kalimat kaku atau frasa khas AI (mis. "Berdasarkan hasil pemeriksaan", "guna memastikan", "secara berkala").',
  'Contoh: "panel dimatiin 15 mnt, udah izin BM pak andi buat test" -> "Panel dimatikan selama 15 menit untuk Functional Test atas izin Building Management (Pak Andi)."',
  'Jawab HANYA JSON: {"note":"..."}'
].join('\n');

var A2_AI_SHORT_PROMPT = [
  'Kamu adalah engineer senior fire suppression system di PT ReedFOX.',
  'Ringkas keterangan temuan di bawah untuk kolom KETERANGAN di Form Checklist yang sempit (1 baris).',
  'Maksimal 24 karakter termasuk spasi (kolom hanya muat ±26 karakter), tanpa titik di akhir. Ambil inti masalahnya saja dan pertahankan angka/kode penting.',
  'Buang kata pengantar ("dalam kondisi", "dengan pesan", "pada", "sehingga"). Istilah teknis tetap bahasa Inggris. Singkatan teknis umum boleh (Batt., Int., Res., HT).',
  'Jangan menambah fakta yang tidak ada di keterangan.',
  'Contoh: "Panel dalam kondisi Fault dengan pesan Batt. Int. Res. High, indikator Common Fault dan Abort menyala." -> "Fault: Batt. Int. Res. High"',
  'Contoh: "Stamping pada tabung menunjukkan tahun produksi 01/2010 dan sudah melewati jadwal hydrotest." -> "Produksi 2010, lewat Hydrotest"',
  'Jawab HANYA JSON: {"sh":"..."}'
].join('\n');

var A2_AI_RSHORT_PROMPT = [
  'Kamu adalah engineer senior fire suppression system di PT ReedFOX.',
  'Ringkas rekomendasi di bawah supaya muat 1 baris di Form Checklist: MAKSIMAL 100 karakter termasuk spasi, 1 kalimat, diakhiri titik.',
  'Mulai dengan kata kerja tindakan. WAJIB pertahankan SEMUA tindakan, termasuk pilihan alternatif ("..., atau ..."), beserta nama alat/komponen dan angka penting. Yang dibuang hanya alasan/penjelasan ("karena ...", "untuk memastikan ...", "di fasilitas uji bersertifikat") dan kata yang tidak perlu. Singkatan umum boleh (MRS = Manual Release Station).',
  'Istilah teknis tetap bahasa Inggris. Jangan menambah fakta baru.',
  'Contoh: "Pindahkan Abort Switch ke dinding yang mudah dijangkau di dekat pintu masuk ruangan, atau pasang Abort Switch tambahan di sisi pintu, supaya operator dapat menahan discharge." -> "Pindahkan Abort Switch ke dekat pintu masuk, atau pasang Abort Switch tambahan di sisi pintu."',
  'Contoh: "Lakukan Hydrostatic Test pada tabung di fasilitas uji bersertifikat, karena tabung belum pernah diuji sejak produksi 01/2010 dan sudah melewati batas." -> "Lakukan Hydrostatic Test pada tabung (produksi 01/2010)."',
  'Jawab HANYA JSON: {"sh":"..."}'
].join('\n');

function a2Ai_(token, items) {
  auth_(token);
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('AI belum aktif: GEMINI_API_KEY belum diisi di Script Properties.');
  return (items || []).slice(0, 40).map(function (it) {
    try { return a2AiOne_(key, it); } catch (e) { return { id: it.id, err: String(e && e.message || e) }; }
  });
}

function a2AiOne_(key, it) {
  var isN = it.kind === 'notes', isR = it.kind === 'rshort', isS = it.kind === 'short' || isR;
  var parts = [{ text: isR ? A2_AI_RSHORT_PROMPT.replace('MAKSIMAL 100', 'MAKSIMAL ' + Math.max(50, Math.min(100, +it.max || 100))) + '\n\nItem: ' + (it.title || '-') + '\nRekomendasi: ' + (it.note || '') : isS ? A2_AI_SHORT_PROMPT + '\n\nItem: ' + (it.title || '-') + '\nKeterangan: ' + (it.note || '') : isN ? A2_AI_NOTES_PROMPT + '\n\nArea: ' + (it.area || '-') + '\nCatatan teknisi: ' + (it.note || '') : A2_AI_PROMPT + '\n\nArea: ' + (it.area || '-') + '\nItem: ' + (it.title || '-') +
    (it.value ? '\nNilai terukur: ' + it.value : '') + (it.ctx ? '\nKonteks: ' + it.ctx : '') + '\nCatatan teknisi: ' + (it.note || '(kosong)') }];
  (isS ? [] : it.photos || []).slice(0, 3).forEach(function (fid) {
    try {
      var b = DriveApp.getFileById(fid).getBlob();
      parts.push({ inline_data: { mime_type: b.getContentType() || 'image/jpeg', data: Utilities.base64Encode(b.getBytes()) } });
    } catch (x) { }
  });
  var mk = function (m, think) {
    return JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: a2AiGc_(m, think) });
  };
  var models = (PropertiesService.getScriptProperties().getProperty('GEMINI_MODEL') || '').split(',').filter(String).concat(A2_AI_MODELS), last = '';
  // ringkasan 1 baris: model lite dulu (cepat ±1 dtk); model utama kadang sibuk/lambat sampai menit-an sehingga panggilan habis waktu
  if (isS) models = models.filter(function (m) { return /lite/.test(m); }).concat(models.filter(function (m) { return !/lite/.test(m); }));
  for (var i = 0; i < models.length; i++) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + models[i].trim() + ':generateContent';
    var opt = { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': key }, payload: mk(models[i], true) };
    var r = UrlFetchApp.fetch(url, opt), code = r.getResponseCode();
    if (code === 400 && /thinking/i.test(r.getContentText())) { opt.payload = mk(models[i], false); r = UrlFetchApp.fetch(url, opt); code = r.getResponseCode(); }
    var txt = r.getContentText();
    if (code === 404 || code === 429 || code >= 500) {
      last = code === 404 ? 'Model ' + models[i] + ' tidak tersedia' : 'Server AI sedang sibuk, coba lagi sebentar.';
      if (code !== 404) { Utilities.sleep(500); }
      continue;
    }
    if (code !== 200) throw new Error('Gemini ' + code + ': ' + txt.slice(0, 200));
    var j = JSON.parse(txt), out = '';
    try { out = j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join(''); } catch (x) { }
    var m = out.match(/\{[\s\S]*\}/), o = null;
    try { o = m && JSON.parse(m[0]); } catch (x) { }
    if (!o) { last = 'Jawaban AI tidak terbaca (' + models[i] + ' ' + ((j.candidates && j.candidates[0] && j.candidates[0].finishReason) || '-') + ').'; continue; }
    if (isR) return { id: it.id, sh: String(o.sh || '').trim().slice(0, 130) };
    if (isS) return { id: it.id, sh: String(o.sh || '').trim().replace(/\.$/, '').slice(0, 40) };
    if (isN) return { id: it.id, note: String(o.note || '').trim() };
    var pr = /tinggi/i.test(o.pr) ? 'Tinggi' : /rendah/i.test(o.pr) ? 'Rendah' : 'Sedang';
    return { id: it.id, note: String(o.note || '').trim(), rec: String(o.rec || '').trim(), pr: pr };
  }
  throw new Error(last || 'Model AI tidak tersedia.');
}

/** Daftar model Gemini yang tersedia untuk kunci ini. */
function a2AiModels() {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  var j = JSON.parse(UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key }, muteHttpExceptions: true }).getContentText());
  Logger.log((j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return m.name.replace('models/', ''); }).join(', '));
}

/** Uji kecepatan tiap model (jalankan dari editor). */
function a2AiBench() {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  var it = { id: 't', area: 'Ruang Server', title: 'Kondisi Awal Panel', note: 'panel fault batt int res high, lampu common fault sama abort nyala' };
  A2_AI_MODELS.forEach(function (md) {
    var t = Date.now(), gc = a2AiGc_(md, true);
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + md + ':generateContent', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': key },
      payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: A2_AI_PROMPT + '\n\nItem: ' + it.title + '\nCatatan teknisi: ' + it.note }] }], generationConfig: gc }) });
    Logger.log(md + ' ' + r.getResponseCode() + ' ' + (Date.now() - t) + 'ms ' + r.getContentText().replace(/[\s\S]*"text": "/,'').slice(0, 300).replace(/\s+/g, ' '));
  });
}

/** Jalankan sekali dari editor untuk mengetes kunci API. */
function a2AiTest() {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  Logger.log(JSON.stringify(a2AiOne_(key, { id: 't', area: 'Ruang Server', title: 'Kondisi Awal Panel', note: 'panel fault batt int res high, lampu common fault sama abort nyala' })));
}
