/**
 * ReedFOX PM Report System — PT ReedFOX Ultimate Indonesia
 * Server Google Apps Script: login PIN (Admin & Tim Teknisi), data proyek & kunjungan (PM, Testing & Commissioning / T&C, serta Corrective Maintenance / CM) di Google Drive,
 * indeks di Google Sheet, foto/lampiran/laporan tersimpan otomatis per klien → site → kunjungan.
 * Tampilan (form teknisi + generator laporan) dan mesin laporan PDF dibaca dari folder sumber di Drive:
 *   "PM Report System - Apps Script/Index.html" dan "PM Report System - Apps Script/Mesin Laporan PM.js".
 * Perubahan pada kedua file itu langsung terpakai (dicek tiap ±1 menit), tanpa deploy ulang.
 *
 * Pemasangan singkat:
 *  1. Buat project baru di script.google.com (akun junaidin@reedfox.id), tempel file ini sebagai Code.gs.
 *  2. Jalankan fungsi setup() sekali, izinkan aksesnya, lalu lihat PIN di Execution log.
 *  3. Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 */

var APP = {
  name: 'ReedFOX PM Report System',
  root: 'ReedFOX PM Report System',
  src: 'PM Report System - Apps Script',
  ui: 'Index.html',
  engine: 'Mesin Laporan PM.js',
  db: 'PM Report System - Database'
};
var SYS = 'Sistem (jangan diubah)';
var SHEETS = {
  Proyek: ['ID', 'Klien', 'Site', 'No Kontrak', 'Program', 'Status', 'Dibuat', 'Diperbarui', 'Folder ID', 'Data ID'],
  Kunjungan: ['ID', 'Proyek ID', 'Klien', 'Site', 'Kunjungan', 'Tanggal Mulai', 'Tanggal Selesai', 'Status', 'No Dokumen', 'Dibuat', 'Diperbarui', 'Oleh', 'Rev', 'Foto', 'Folder ID', 'Data ID', 'Laporan ID', 'Lead Technician', 'Jenis'],
  'Register Dokumen': ['No Dokumen', 'Jenis', 'Tahun', 'Urut', 'Tanggal', 'Klien', 'Site', 'Kunjungan', 'Kunjungan ID', 'Dibuat']
};
var PHOTO_GROUPS = { CI: '01 Pemeriksaan & Inspeksi', CE: '02 Pembersihan Peralatan', WP: '03 Penimbangan, Pressure & Puff Test', AT: '04 Uji Alarm & Simulasi', DR: '05 Waktu Respons Detektor', XD: '06 Dokumentasi Tambahan' };
/** Kelompok foto kunjungan Testing & Commissioning (T&C) — folder foto per area */
var TC_PHOTO_GROUPS = { RI: '01 Pemasangan Ulang Tabung', PT: '02 Pressure Test', PF: '03 Puff Test', FT: '04 Functional Test', XD: '05 Dokumentasi Tambahan' };
/** Kelompok foto kunjungan Corrective Maintenance (CM) — folder foto per area */
var CM_PHOTO_GROUPS = { KA: '01 Kondisi Awal', PB: '02 Proses Perbaikan', UJ: '03 Pengujian & Hasil Akhir', XD: '04 Dokumentasi Tambahan' };
/** Relokasi FSS (keputusan Bos 12 Nov 2026): kelompok foto relokasi */
var RL_PHOTO_GROUPS = { KA: '01 Kondisi Sebelum Relokasi', HT: '02 Hydrostatic Test', RF: '03 Refill', PB: '04 Proses Relokasi', UJ: '05 Uji Fungsi & Hasil Akhir', XD: '06 Dokumentasi Tambahan' };
/** Versi fitur server — dibaca tampilan (whoami) supaya tombol T&C hanya aktif setelah server ini terpasang. */
var SERVER_FEATURES = { tc: true, heic: true, cm: true, rl: true };
var VISIT_STATUS = ['draft', 'lapangan selesai', 'laporan terbit'];
var AREA_KEYS = ['equip', 'visual', 'func', 'det', 'weighing', 'pressure', 'notes', 'extra', 'meta', 'tc', 'cm', 'rl'];
var TOKEN_HOURS = { teknisi: 24 * 14, admin: 24 * 7 };
var UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,size';
var UPLOAD_MAX = 60 * 1024 * 1024;

/* ============================== web app ============================== */
function doGet(e) {
  if (e && e.parameter && e.parameter.app === 'itm') return a2Page_();
  return HtmlService.createHtmlOutput(srcText_('UI', APP.ui))
    .setTitle('PM Report System · ReedFOX')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

/**
 * Isi file sumber (Index.html / Mesin Laporan PM.js) dari folder sumber di Drive.
 * Versi dicek ke Drive paling lama tiap 60 detik; isi disimpan di cache per versi (dipotong 80 ribu karakter).
 */
function srcText_(kind, fileName) {
  var P = ensure_(), cache = CacheService.getScriptCache();
  var idKey = kind + '_ID', id = P.getProperty(idKey);
  if (!id || !openFile_(id)) { id = findSrc_(fileName); if (!id) throw new Error('File "' + fileName + '" belum ada di folder "' + APP.src + '" di Google Drive.'); P.setProperty(idKey, id); }
  var ver = cache.get(kind + '_VER');
  if (!ver) {
    var f = DriveApp.getFileById(id);
    ver = String(f.getLastUpdated().getTime()) + '-' + f.getSize();
    cache.put(kind + '_VER', ver, 60);
  }
  var pre = kind + '_' + ver.replace(/[^0-9]/g, '') + '_', n = Number(cache.get(pre + 'n') || 0);
  if (n > 0) {
    var keys = []; for (var i = 0; i < n; i++) keys.push(pre + i);
    var got = cache.getAll(keys), parts = [];
    for (var j = 0; j < n && parts; j++) { if (got[keys[j]] == null) parts = null; else parts.push(got[keys[j]]); }
    if (parts) return parts.join('');
  }
  var text = DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8');
  try {
    var obj = {}, k = 0;
    for (var p = 0; p < text.length; p += 80000) obj[pre + (k++)] = text.slice(p, p + 80000);
    obj[pre + 'n'] = String(k);
    if (k <= 40) cache.putAll(obj, 21600);
  } catch (e) { }
  return text;
}
function findSrc_(fileName) {
  var it = DriveApp.getFoldersByName(APP.src);
  while (it.hasNext()) { var fi = it.next().getFilesByName(fileName); if (fi.hasNext()) return fi.next().getId(); }
  return null;
}
/** Jalankan manual bila ingin memaksa tampilan & mesin laporan dibaca ulang dari Drive saat itu juga. */
function perbaruiTampilan() {
  var cache = CacheService.getScriptCache();
  cache.remove('UI_VER'); cache.remove('ENG_VER');
  var P = ensure_(); P.deleteProperty('UI_ID'); P.deleteProperty('ENG_ID');
  var msg = 'Tampilan: ' + (findSrc_(APP.ui) ? 'ditemukan' : 'BELUM ADA') + ' · Mesin laporan: ' + (findSrc_(APP.engine) ? 'ditemukan' : 'BELUM ADA');
  Logger.log(msg);
  return msg;
}

/* ============================== setup ============================== */
function setup() {
  var P = PropertiesService.getScriptProperties();
  var root = openFolder_(P.getProperty('ROOT_ID'));
  if (!root) {
    var it = DriveApp.getFoldersByName(APP.root);
    root = it.hasNext() ? it.next() : DriveApp.createFolder(APP.root);
    P.setProperty('ROOT_ID', root.getId());
  }
  var ss = openSheet_(P.getProperty('DB_ID'));
  if (!ss) {
    ss = SpreadsheetApp.create(APP.db);
    DriveApp.getFileById(ss.getId()).moveTo(root);
    P.setProperty('DB_ID', ss.getId());
  }
  Object.keys(SHEETS).forEach(function (name, i) {
    var sh = ss.getSheetByName(name);
    if (!sh) { sh = i === 0 && ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0].setName(name) : ss.insertSheet(name); }
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, sh.getMaxRows(), SHEETS[name].length).setNumberFormat('@');
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  sub_(root, SYS);
  if (!P.getProperty('SECRET')) P.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!P.getProperty('PIN_TEKNISI')) P.setProperty('PIN_TEKNISI', randomPin_(6));
  if (!P.getProperty('PIN_ADMIN')) P.setProperty('PIN_ADMIN', randomPin_(8));
  var msg = 'Setup selesai.\n' +
    'Folder data : ' + root.getUrl() + '\n' +
    'Database    : ' + ss.getUrl() + '\n' +
    'PIN Teknisi : ' + P.getProperty('PIN_TEKNISI') + '\n' +
    'PIN Admin   : ' + P.getProperty('PIN_ADMIN') + '\n' +
    perbaruiTampilan() + '\n' +
    'PIN Tim Teknisi diganti Admin dari aplikasi. PIN Admin diganti di Project Settings > Script Properties (PIN_ADMIN).';
  Logger.log(msg); // PIN hanya tampil di Log eksekusi editor, tidak pernah dikirim ke browser
}
function randomPin_(n) { var s = ''; while (s.length < n) s += String(Math.floor(Math.random() * 10)); return s; }
function ensure_() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('ROOT_ID') || !P.getProperty('DB_ID') || !P.getProperty('SECRET')) setup();
  return P;
}
function openFolder_(id) { if (!id) return null; try { return DriveApp.getFolderById(id); } catch (e) { return null; } }
function openFile_(id) { if (!id) return null; try { var f = DriveApp.getFileById(id); return f.isTrashed() ? null : f; } catch (e) { return null; } }
function openSheet_(id) { if (!id) return null; try { return SpreadsheetApp.openById(id); } catch (e) { return null; } }
function root_() { return DriveApp.getFolderById(ensure_().getProperty('ROOT_ID')); }
function sheet_(name) {
  var ss = SpreadsheetApp.openById(ensure_().getProperty('DB_ID')), sh = ss.getSheetByName(name);
  if (!sh) { setup(); sh = ss.getSheetByName(name); }
  return sh;
}
function sub_(parent, name) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function lock_() { var l = LockService.getScriptLock(); l.waitLock(25000); return l; }
function safeName_(s) { return String(s == null ? '' : s).replace(/[\\\/:*?"<>|#%_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) || '-'; }
function now_() { return new Date().toISOString(); }
function pad_(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }

/* ============================== autentikasi ============================== */
function login(pin) {
  var P = ensure_(), cache = CacheService.getScriptCache();
  var fails = Number(cache.get('LOGIN_FAIL') || 0);
  if (fails >= 8) throw new Error('Terlalu banyak percobaan PIN salah. Coba lagi 15 menit lagi.');
  pin = String(pin == null ? '' : pin).trim();
  var role = null;
  if (pin && pin === String(P.getProperty('PIN_ADMIN'))) role = 'admin';
  else if (pin && pin === String(P.getProperty('PIN_TEKNISI'))) role = 'teknisi';
  if (!role) { cache.put('LOGIN_FAIL', String(fails + 1), 900); Utilities.sleep(900); throw new Error('PIN salah. Periksa lagi PIN dari Admin.'); }
  var exp = Date.now() + TOKEN_HOURS[role] * 3600 * 1000;
  var payload = role + '|' + exp + (role === 'teknisi' ? '|' + teknisiGen_(P) : '');
  return { token: Utilities.base64EncodeWebSafe(payload) + '.' + sign_(payload), role: role, exp: exp };
}
function sign_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, ensure_().getProperty('SECRET'))); }
function auth_(token, need) {
  var parts = String(token || '').split('.'), payload = '';
  try { payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0] || '')).getDataAsString(); } catch (e) { payload = ''; }
  if (!payload || parts.length !== 2 || sign_(payload) !== parts[1]) throw new Error('AUTH: sesi tidak valid, silakan masuk lagi.');
  var p = payload.split('|'), role = p[0], exp = Number(p[1]);
  if (!(exp > Date.now())) throw new Error('AUTH: sesi berakhir, silakan masuk lagi.');
  if (role === 'teknisi' && String(p[2] || '0') !== teknisiGen_(ensure_())) throw new Error('AUTH: PIN Tim Teknisi sudah diganti Admin. Masuk lagi dengan PIN baru.');
  if (need === 'admin' && role !== 'admin') throw new Error('Hanya Admin yang boleh melakukan ini.');
  return role;
}
function teknisiGen_(P) { return String(P.getProperty('TEKNISI_GEN') || '0'); }
function whoami(token) {
  var role = auth_(token), out = { role: role, features: SERVER_FEATURES };
  if (role === 'admin') { out.rootUrl = root_().getUrl(); out.dbUrl = SpreadsheetApp.openById(ensure_().getProperty('DB_ID')).getUrl(); }
  return out;
}
function getTeknisiPin(token) { auth_(token, 'admin'); return { pin: String(ensure_().getProperty('PIN_TEKNISI') || '') }; }
function setTeknisiPin(token, pin, logoutAll) {
  auth_(token, 'admin');
  var P = ensure_();
  pin = String(pin == null ? '' : pin).trim();
  if (!/^[0-9]{6,8}$/.test(pin)) throw new Error('PIN Tim Teknisi harus 6 sampai 8 angka.');
  if (/^([0-9])\1+$/.test(pin) || '01234567890'.indexOf(pin) >= 0 || '98765432109'.indexOf(pin) >= 0) throw new Error('PIN terlalu mudah ditebak. Pilih kombinasi angka lain.');
  if (pin === String(P.getProperty('PIN_ADMIN'))) throw new Error('PIN Tim Teknisi tidak boleh sama dengan PIN Admin.');
  var l = lock_();
  try { P.setProperty('PIN_TEKNISI', pin); if (logoutAll) P.setProperty('TEKNISI_GEN', String((Number(teknisiGen_(P)) || 0) + 1)); }
  finally { l.releaseLock(); }
  return { pin: pin, loggedOut: !!logoutAll };
}

/* ============================== indeks (Sheet) ============================== */
function rows_(name) {
  var sh = sheet_(name), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, SHEETS[name].length).getValues();
}
function findRow_(name, id) {
  var v = rows_(name);
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === String(id)) return { row: i + 2, v: v[i] };
  return null;
}
/** row (opsional): nomor baris yang sudah diketahui, supaya tidak membaca ulang seluruh sheet. */
function putRow_(name, id, line, row) {
  line = line.map(function (x) { return x == null ? '' : String(x); });
  var sh = sheet_(name);
  syncHead_(sh, name);
  if (!row) { var f = findRow_(name, id); row = f ? f.row : 0; }
  if (row) sh.getRange(row, 1, 1, line.length).setValues([line]); else sh.appendRow(line);
}
/** Melengkapi judul kolom bila skema Sheet bertambah (mis. kolom baru di versi berikutnya). */
function syncHead_(sh, name) {
  var n = SHEETS[name].length, last = sh.getLastColumn();
  if (last >= n) return;
  if (last > 0) sh.getRange(1, last + 1, sh.getMaxRows(), n - last).setNumberFormat('@');
  sh.getRange(1, 1, 1, n).setValues([SHEETS[name]]).setFontWeight('bold');
}
function newId_(prefix) { return prefix + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMddHHmmss') + Math.floor(Math.random() * 900 + 100); }

/* ============================== dokumen JSON di Drive ============================== */
function readJson_(fileId) { return JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8') || '{}'); }
function clean_(doc) { var o = {}; Object.keys(doc).forEach(function (k) { if (k.charAt(0) !== '_') o[k] = doc[k]; }); return o; }

/* ---------- proyek ---------- */
function readProject_(id) {
  var f = findRow_('Proyek', id);
  if (!f || f.v[5] === 'dihapus') return null;
  var doc = readJson_(String(f.v[9]));
  doc._folderId = String(f.v[8]); doc._dataId = String(f.v[9]); doc._row = f.row;
  return doc;
}
function writeProject_(doc) {
  try { placeProject_(doc); } catch (e) { console.warn('placeProject_', e && e.message); }
  var clean = clean_(doc);
  DriveApp.getFileById(doc._dataId).setContent(JSON.stringify(clean));
  var c = clean.client || {}, s = clean.site || {}, pg = clean.program || {};
  putRow_('Proyek', clean.id, [clean.id, c.name, s.name, clean.contractNo, clean.noPM ? 'Tanpa kontrak PM (T&C)' : (pg.years || 1) + ' th × ' + (pg.perYear || 1) + ' kunjungan', clean.status || 'aktif', clean.created, clean.updated, doc._folderId, doc._dataId], doc._row);
  return clean;
}
/** Folder proyek: <root>/<Klien>/<Site>. Dipindah/diganti nama bila klien atau site berubah. */
function placeProject_(doc) {
  var folder = DriveApp.getFolderById(doc._folderId), root = root_();
  var cName = safeName_((doc.client || {}).name || 'Klien'), sName = safeName_((doc.site || {}).name || 'Site');
  var cf = sub_(root, cName);
  if (folder.getName() !== sName) folder.setName(sName);
  var par = folder.getParents();
  if (!par.hasNext() || par.next().getId() !== cf.getId()) folder.moveTo(cf);
}
function listProjects(token) {
  auth_(token);
  return rows_('Proyek').filter(function (v) { return v[5] !== 'dihapus'; }).map(function (v) {
    return { id: String(v[0]), client: String(v[1]), site: String(v[2]), contractNo: String(v[3]), program: String(v[4]), status: String(v[5]), updated: String(v[7]) };
  }).reverse();
}
function getProject(token, id) {
  auth_(token);
  var doc = readProject_(id);
  if (!doc) throw new Error('Proyek tidak ditemukan atau sudah dihapus.');
  return clean_(doc);
}
var PROJECT_KEYS = ['client', 'site', 'sites', 'contractNo', 'periodMonths', 'program', 'detectorTest', 'detectorCriterion', 'releaseDelay', 'hydroIntervalYears', 'signatories', 'team', 'areas', 'attachments', 'status', 'limits', 'noPM'];
function saveProject(token, id, patch) {
  auth_(token, 'admin');
  patch = patch || {};
  var l = lock_();
  try {
    var doc;
    if (!id) {
      var cf = sub_(root_(), safeName_((patch.client || {}).name || 'Klien'));
      var sName = safeName_((patch.site || {}).name || 'Site'), name = sName, n = 2;
      while (cf.getFoldersByName(name).hasNext()) name = sName + ' (' + (n++) + ')';
      var folder = cf.createFolder(name), sys = sub_(folder, SYS);
      var file = sys.createFile(Utilities.newBlob('{}', 'application/json', 'proyek.json'));
      doc = { id: newId_('P'), rev: 0, created: now_(), status: 'aktif', areas: [], attachments: [], _folderId: folder.getId(), _dataId: file.getId() };
    } else {
      doc = readProject_(id);
      if (!doc) throw new Error('Proyek tidak ditemukan atau sudah dihapus.');
    }
    PROJECT_KEYS.forEach(function (k) { if (patch.hasOwnProperty(k)) doc[k] = patch[k]; });
    (doc.areas || []).forEach(function (a) { if (!a.id) a.id = 'a' + Utilities.getUuid().slice(0, 8); });
    doc.rev = (doc.rev || 0) + 1; doc.updated = now_();
    return writeProject_(doc);
  } finally { l.releaseLock(); }
}
function deleteProject(token, id) {
  auth_(token, 'admin');
  var l = lock_();
  try {
    var f = findRow_('Proyek', id);
    if (!f) return true;
    var v = f.v.slice(); v[5] = 'dihapus'; v[7] = now_();
    putRow_('Proyek', id, v);
    rows_('Kunjungan').forEach(function (k) { if (String(k[1]) === String(id) && k[7] !== 'dihapus') { var kv = k.slice(); kv[7] = 'dihapus'; putRow_('Kunjungan', String(k[0]), kv); } });
    try { DriveApp.getFolderById(String(f.v[8])).setTrashed(true); } catch (e) { }
    return true;
  } finally { l.releaseLock(); }
}

/* ---------- kunjungan ---------- */
function readVisit_(id) {
  var f = findRow_('Kunjungan', id);
  if (!f || f.v[7] === 'dihapus') return null;
  var doc = readJson_(String(f.v[15]));
  doc._folderId = String(f.v[14]); doc._dataId = String(f.v[15]); doc._row = f.row;
  return doc;
}
function isTC_(doc) { return !!doc && doc.type === 'tc'; }
function isCM_(doc) { return !!doc && doc.type === 'cm'; }
function isRL_(doc) { return !!doc && doc.type === 'rl'; }
/** jenis kunjungan dari kolom 'Jenis' Sheet Kunjungan: 'tc' | 'cm' | 'pm' */
function rowType_(v) { var j = String(v[18] || ''); return j === 'T&C' ? 'tc' : j === 'CM' ? 'cm' : j === 'Relokasi' ? 'rl' : 'pm'; }
function visitFolderName_(doc) { return (doc.start ? doc.start + ' ' : '') + (isTC_(doc) ? 'T&C ' : isCM_(doc) ? 'CM ' : isRL_(doc) ? 'Relokasi ' : 'PM Kunjungan ') + (doc.no || '-'); }
function writeVisit_(doc, by) {
  var folder = DriveApp.getFolderById(doc._folderId), want = safeName_(visitFolderName_(doc));
  if (folder.getName() !== want) { try { folder.setName(want); } catch (e) { } }
  if (by) doc.by = String(by).slice(0, 60);
  doc.updated = now_();
  if (doc.client == null) { var P = readProject_(doc.projectId) || {}; doc.client = (P.client || {}).name || ''; doc.site = (P.site || {}).name || ''; }
  var clean = clean_(doc);
  DriveApp.getFileById(doc._dataId).setContent(JSON.stringify(clean));
  var nPhoto = (clean.areas || []).reduce(function (a, x) { return a + (x.photos || []).length; }, 0);
  var rep = (clean.reports || []).filter(function (r) { return r.final; }).pop() || (clean.reports || []).slice(-1)[0] || {};
  putRow_('Kunjungan', clean.id, [clean.id, clean.projectId, clean.client, clean.site, clean.no, clean.start, clean.finish, clean.status || 'draft', clean.docNo,
    clean.created, clean.updated, clean.by, clean.rev, nPhoto, doc._folderId, doc._dataId, rep.id || '', (clean.team || {}).lead || '', isTC_(clean) ? 'T&C' : isCM_(clean) ? 'CM' : isRL_(clean) ? 'Relokasi' : 'PM'], doc._row);
  return clean;
}
function listVisits(token, projectId) {
  var role = auth_(token);
  return rows_('Kunjungan').filter(function (v) {
    if (v[7] === 'dihapus') return false;
    if (projectId && String(v[1]) !== String(projectId)) return false;
    if (role === 'teknisi' && v[7] === 'laporan terbit') return false;
    return true;
  }).map(function (v) {
    return { id: String(v[0]), projectId: String(v[1]), client: String(v[2]), site: String(v[3]), no: Number(v[4]) || 0, start: String(v[5]), finish: String(v[6]),
      status: String(v[7]), docNo: String(v[8]), updated: String(v[10]), by: String(v[11]), photos: Number(v[13]) || 0, lead: String(v[17] || ''), type: rowType_(v) };
  }).sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)); });
}
function getVisit(token, id) {
  auth_(token);
  var doc = readVisit_(id);
  if (!doc) throw new Error('Kunjungan tidak ditemukan atau sudah dihapus Admin.');
  var proj = readProject_(doc.projectId);
  return { visit: clean_(doc), project: proj ? clean_(proj) : null, serverTime: now_() };
}
/** Membuat kunjungan baru. Data peralatan disalin dari kunjungan terakhir proyek ini (atau dari data area proyek).
 *  init.type 'tc' = kunjungan Testing & Commissioning: nomor T&C sendiri (T&C 1, 2, …) dan tidak memakai nomor kunjungan PM;
 *  init.areaIds (opsional) = area yang masuk pekerjaan T&C ini. Kunjungan PM tetap seperti sebelumnya. */
function createVisit(token, projectId, init) {
  auth_(token, 'admin');
  init = init || {};
  var tc = init.type === 'tc', cm = init.type === 'cm', rl = init.type === 'rl', want = tc ? 'tc' : cm ? 'cm' : rl ? 'rl' : 'pm';
  var l = lock_();
  try {
    var proj = readProject_(projectId);
    if (!proj) throw new Error('Proyek tidak ditemukan.');
    // nomor kunjungan dihitung terpisah: PM hanya dari kunjungan PM, T&C hanya dari kunjungan T&C
    var prev = null, prevNo = 0, src = null, srcNo = 0;
    rows_('Kunjungan').forEach(function (v) {
      if (String(v[1]) !== String(projectId) || v[7] === 'dihapus') return;
      var ty = rowType_(v);
      if (ty === want && Number(v[4]) > prevNo) { prevNo = Number(v[4]); prev = String(v[0]); }
      if (ty === 'pm' && Number(v[4]) > srcNo) { srcNo = Number(v[4]); src = String(v[0]); }
    });
    // data peralatan: PM dari kunjungan PM terakhir (seperti sebelumnya); T&C dari kunjungan PM terakhir, bila tidak ada dari T&C terakhir
    // CM: data peralatan dari kunjungan PM terakhir (bila ada), bila tidak dari CM terakhir
    var prevDoc = tc || cm || rl ? (src ? readVisit_(src) : prev ? readVisit_(prev) : null) : (prev ? readVisit_(prev) : null);
    var no = Number(init.no) || prevNo + 1;
    var areas = (prevDoc && prevDoc.areas && prevDoc.areas.length ? prevDoc.areas : (proj.areas || []).map(function (a) {
      return { id: a.id, label: a.label, name: a.name, agent: a.agent, site: a.site || '', equip: { logbook: a.logbook || {}, visualFlags: a.visualFlags || {}, det: a.det || [], cyl: a.cyl || [] } };
    })).map(function (a) {
      var eq = JSON.parse(JSON.stringify(a.equip || {}));
      (eq.det || []).forEach(function (d) { delete d.t; delete d.r; });
      var o = { id: a.id || ('a' + Utilities.getUuid().slice(0, 8)), label: a.label, name: a.name, agent: a.agent, site: a.site || '', equip: eq,
        visual: {}, func: {}, det: {}, weighing: {}, pressure: {}, notes: {}, extra: [], meta: {}, photos: [] };
      if (tc) o.tc = {};
      if (cm) o.cm = {};
      if (rl) o.rl = {};
      return o;
    });
    if ((tc || cm || rl) && init.areaIds && init.areaIds.length) {
      var ids = init.areaIds.map(String);
      areas = areas.filter(function (a) { return ids.indexOf(String(a.id)) >= 0; });
      if (!areas.length) throw new Error('Pilih minimal satu area untuk pekerjaan ' + (cm ? 'CM' : rl ? 'Relokasi' : 'T&C') + ' ini.');
    }
    var folder = DriveApp.getFolderById(proj._folderId).createFolder(safeName_(visitFolderName_({ start: init.start, no: no, type: tc ? 'tc' : cm ? 'cm' : rl ? 'rl' : '' })));
    var sys = sub_(folder, SYS), file = sys.createFile(Utilities.newBlob('{}', 'application/json', 'data-kunjungan.json'));
    var doc = { id: newId_('K'), projectId: projectId, client: (proj.client || {}).name || '', site: (proj.site || {}).name || '', rev: 1, created: now_(), status: 'draft', no: no, start: init.start || '', finish: init.finish || '', reportDate: '',
      docNo: '', docRev: 0, team: JSON.parse(JSON.stringify(proj.team || {})), attendance: [], attachments: [], areas: areas, findings: null, reports: [], _folderId: folder.getId(), _dataId: file.getId() };
    if (tc) { doc.type = 'tc'; doc.tc = { po: String(init.po || '').trim(), batches: [], rcgs: [], crit: {} }; }
    if (cm) { doc.type = 'cm'; doc.cm = { refs: [], warranty: {}, status: '' }; }
    if (rl) { doc.type = 'rl'; doc.rl = { scope: { ht: true, rf: true, rl: true, tc: true }, excl: [], bonus: {} }; }
    return writeVisit_(doc, init.by);
  } finally { l.releaseLock(); }
}
/**
 * Menyimpan sebagian data kunjungan (aman dipakai beberapa teknisi bersamaan di area berbeda).
 * part: 'info' | 'areas' | 'findings' | 'area:<areaId>:<kunci>' (kunci: equip, visual, func, det, weighing, pressure, notes, extra, meta, tc, cm)
 */
function saveVisitPart(token, id, part, value, by) {
  var role = auth_(token);
  var l = lock_();
  try {
    var doc = readVisit_(id);
    if (!doc) throw new Error('Kunjungan ini sudah dihapus Admin.');
    if (doc.status === 'laporan terbit' && role !== 'admin') throw new Error('Laporan kunjungan ini sudah terbit. Hubungi Admin bila ada perubahan.');
    part = String(part || '');
    if (part === 'info') {
      ['no', 'start', 'finish', 'reportDate', 'team', 'attendance', 'docRev', 'attachments', 'tc', 'cm', 'rl'].forEach(function (k) { if (value && value.hasOwnProperty(k)) doc[k] = value[k]; });
      if (!isTC_(doc)) delete doc.tc; // data T&C hanya untuk kunjungan T&C
      if (!isCM_(doc)) delete doc.cm; // data CM hanya untuk kunjungan CM
      if (!isRL_(doc)) delete doc.rl; // data relokasi hanya untuk pekerjaan Relokasi
    } else if (part === 'areas') {
      if (role !== 'admin') throw new Error('Hanya Admin yang boleh mengubah daftar area.');
      var old = {}; (doc.areas || []).forEach(function (a) { old[a.id] = a; });
      doc.areas = (value || []).map(function (a) {
        var o = old[a.id] || { equip: {}, visual: {}, func: {}, det: {}, weighing: {}, pressure: {}, notes: {}, extra: [], meta: {}, photos: [] };
        if (isTC_(doc) && !o.tc) o.tc = {};
        if (isCM_(doc) && !o.cm) o.cm = {};
        if (isRL_(doc) && !o.rl) o.rl = {};
        o.id = a.id || ('a' + Utilities.getUuid().slice(0, 8)); o.label = a.label; o.name = a.name; o.agent = a.agent; o.site = a.site || '';
        return o;
      });
    } else if (part === 'findings') {
      if (role !== 'admin') throw new Error('Hanya Admin yang boleh mengubah temuan laporan.');
      doc.findings = value || null;
    } else {
      var m = /^area:([^:]+):(\w+)$/.exec(part);
      if (!m || AREA_KEYS.indexOf(m[2]) < 0 || (m[2] === 'tc' && !isTC_(doc)) || (m[2] === 'cm' && !isCM_(doc)) || (m[2] === 'rl' && !isRL_(doc))) throw new Error('Bagian data tidak dikenal: ' + part);
      var area = (doc.areas || []).filter(function (a) { return a.id === m[1]; })[0];
      if (!area) throw new Error('Area ini sudah dihapus Admin.');
      area[m[2]] = value;
    }
    doc.rev = (doc.rev || 0) + 1;
    var clean = writeVisit_(doc, by);
    return { rev: clean.rev, updated: clean.updated };
  } finally { l.releaseLock(); }
}
function setVisitStatus(token, id, status, by) {
  var role = auth_(token);
  if (VISIT_STATUS.indexOf(status) < 0) throw new Error('Status tidak dikenal.');
  if (status === 'laporan terbit' && role !== 'admin') throw new Error('Hanya Admin yang boleh menerbitkan laporan.');
  var l = lock_();
  try {
    var doc = readVisit_(id);
    if (!doc) throw new Error('Kunjungan ini sudah dihapus Admin.');
    if (doc.status === 'laporan terbit' && role !== 'admin') throw new Error('Laporan kunjungan ini sudah terbit.');
    doc.status = status; doc.rev = (doc.rev || 0) + 1;
    var clean = writeVisit_(doc, by);
    return { rev: clean.rev, status: clean.status };
  } finally { l.releaseLock(); }
}
function deleteVisit(token, id) {
  auth_(token, 'admin');
  var l = lock_();
  try {
    var f = findRow_('Kunjungan', id);
    if (!f) return true;
    var v = f.v.slice(); v[7] = 'dihapus'; v[10] = now_();
    putRow_('Kunjungan', id, v);
    try { DriveApp.getFolderById(String(f.v[14])).setTrashed(true); } catch (e) { }
    return true;
  } finally { l.releaseLock(); }
}

/* ============================== nomor dokumen (Register Dokumen) ============================== */
/** RFX-PM-YYMM-NNN — nomor urut per jenis per tahun. Tidak berubah bila sudah pernah diberikan. */
function registerDocNo(token, id) {
  auth_(token, 'admin');
  var l = lock_();
  try {
    var doc = readVisit_(id);
    if (!doc) throw new Error('Kunjungan tidak ditemukan.');
    if (doc.docNo) return { docNo: doc.docNo, docRev: doc.docRev || 0 };
    var d = /^(\d{4})-(\d{2})/.exec(doc.reportDate || '') || /^(\d{4})-(\d{2})/.exec(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd'));
    var yy = d[1].slice(2), mm = d[2], seq = 0;
    rows_('Register Dokumen').forEach(function (v) { if (String(v[1]) === 'PM' && String(v[2]) === d[1]) seq = Math.max(seq, Number(v[3]) || 0); });
    seq++;
    var no = 'RFX-PM-' + yy + mm + '-' + pad_(seq, 3);
    var P = readProject_(doc.projectId) || {};
    sheet_('Register Dokumen').appendRow([no, 'PM', d[1], String(seq), doc.reportDate || '', (P.client || {}).name || '', (P.site || {}).name || '', String(doc.no), doc.id, now_()]);
    doc.docNo = no; doc.docRev = 0; doc.rev = (doc.rev || 0) + 1;
    writeVisit_(doc);
    return { docNo: no, docRev: 0 };
  } finally { l.releaseLock(); }
}

/* ============================== foto ============================== */
function blobFromDataUrl_(dataUrl, name) {
  var m = /^data:([^;]+);base64,(.*)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('Data foto tidak valid.');
  return Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name);
}
/** meta: { area, g, no, caption, by }. Foto dengan nomor slot yang sama di area & kelompok yang sama akan diganti. */
function uploadPhoto(token, id, meta, full, thumb) {
  auth_(token);
  meta = meta || {};
  var l = lock_();
  try {
    var doc = readVisit_(id);
    if (!doc) throw new Error('Kunjungan ini sudah dihapus Admin.');
    var GROUPS = isTC_(doc) ? TC_PHOTO_GROUPS : isCM_(doc) ? CM_PHOTO_GROUPS : isRL_(doc) ? RL_PHOTO_GROUPS : PHOTO_GROUPS, g = GROUPS[meta.g] ? meta.g : 'XD';
    var area = (doc.areas || []).filter(function (a) { return a.id === meta.area; })[0];
    if (!area) throw new Error('Area ini sudah dihapus Admin.');
    area.photos = area.photos || [];
    var no = Number(meta.no) || 0;
    if (!no) no = area.photos.filter(function (p) { return p.g === g; }).reduce(function (a, p) { return Math.max(a, Number(p.no) || 0); }, 0) + 1;
    var old = area.photos.filter(function (p) { return p.g === g && Number(p.no) === no; });
    var vf = DriveApp.getFolderById(doc._folderId);
    var aName = (area.site ? area.site + ' - ' : '') + (area.label || area.name || 'Area');
    var folder = sub_(sub_(vf, safeName_(aName)), GROUPS[g]);
    var cap = String(meta.caption || '').slice(0, 160);
    var base = safeName_(aName + ' - ' + g + ' ' + pad_(no) + (cap ? ' - ' + cap.replace(/\s*\[[^\]]*\]/g, '') : ''));
    var f = folder.createFile(blobFromDataUrl_(full, base + '.jpg'));
    var t = '';
    if (thumb) { try { t = sub_(sub_(vf, SYS), 'thumb').createFile(blobFromDataUrl_(thumb, base + ' (thumb).jpg')).getId(); } catch (e) { t = ''; } }
    old.forEach(function (p) { [p.id, p.t].forEach(function (fid) { if (fid) { try { DriveApp.getFileById(fid).setTrashed(true); } catch (e) { } } }); });
    area.photos = area.photos.filter(function (p) { return old.indexOf(p) < 0; });
    var rec = { id: f.getId(), t: t, g: g, no: no, caption: cap, at: now_(), by: String(meta.by || '').slice(0, 60) };
    area.photos.push(rec);
    doc.rev = (doc.rev || 0) + 1;
    writeVisit_(doc, meta.by);
    return { photo: rec, rev: doc.rev };
  } finally { l.releaseLock(); }
}
function deletePhoto(token, id, areaId, photoId) {
  auth_(token);
  var l = lock_();
  try {
    var doc = readVisit_(id);
    if (!doc) throw new Error('Kunjungan ini sudah dihapus Admin.');
    var area = (doc.areas || []).filter(function (a) { return a.id === areaId; })[0];
    if (!area) return { rev: doc.rev };
    var del = (area.photos || []).filter(function (p) { return p.id === photoId; })[0];
    if (del) [del.id, del.t].forEach(function (fid) { if (fid) { try { DriveApp.getFileById(fid).setTrashed(true); } catch (e) { } } });
    area.photos = (area.photos || []).filter(function (p) { return p.id !== photoId; });
    doc.rev = (doc.rev || 0) + 1;
    writeVisit_(doc);
    return { rev: doc.rev };
  } finally { l.releaseLock(); }
}
/** Mengubah keterangan foto tanpa mengunggah ulang. */
function updatePhotoCaption(token, id, areaId, photoId, caption) {
  auth_(token);
  var l = lock_();
  try {
    var doc = readVisit_(id);
    if (!doc) throw new Error('Kunjungan ini sudah dihapus Admin.');
    var area = (doc.areas || []).filter(function (a) { return a.id === areaId; })[0];
    var p = area && (area.photos || []).filter(function (x) { return x.id === photoId; })[0];
    if (!p) throw new Error('Foto tidak ditemukan.');
    p.caption = String(caption || '').slice(0, 160);
    doc.rev = (doc.rev || 0) + 1;
    writeVisit_(doc);
    return { rev: doc.rev };
  } finally { l.releaseLock(); }
}
function getThumbs(token, ids) {
  auth_(token);
  var out = {};
  (ids || []).slice(0, 60).forEach(function (fid) {
    try { var b = DriveApp.getFileById(fid).getBlob(); out[fid] = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) { out[fid] = ''; }
  });
  return out;
}
/** Isi file (base64) untuk mesin laporan: foto, logo klien, lampiran PDF. */
function getFileB64(token, fileId) {
  auth_(token, 'admin');
  var f = DriveApp.getFileById(fileId);
  return { mime: f.getMimeType(), b64: Utilities.base64Encode(f.getBlob().getBytes()) };
}
/** Mesin laporan PDF (pdf-lib + format laporan Arah B) untuk dijalankan di browser Admin. */
function getEngine(token) { auth_(token, 'admin'); return srcText_('ENG', APP.engine); }

/* ============================== upload file besar (lampiran, logo, laporan PDF) ============================== */
/**
 * kind: 'report' (visitId) → folder "Laporan" di folder kunjungan
 *       'field'  (visitId) → folder "Formulir Lapangan" di folder kunjungan
 *       'vattach' (visitId) → folder "Lampiran Kunjungan" di folder kunjungan (mis. PDF Log History Panel addressable) — boleh Tim Teknisi
 *       'attachment' | 'logo' (projectId) → folder "Lampiran Proyek" di folder proyek
 *       'heic' (visitId) → folder sementara "Konversi HEIC" (foto HEIC iPhone yang akan diubah ke JPG, lihat heicToJpeg) — boleh Tim Teknisi
 */
var UP_TEKNISI = { vattach: true, heic: true };
function uploadStart(token, kind, ownerId, info) {
  var role = auth_(token, UP_TEKNISI[kind] ? undefined : 'admin');
  info = info || {};
  var size = Math.floor(Number(info.size) || 0), mime = String(info.mime || 'application/octet-stream');
  if (!(size > 0)) throw new Error('Ukuran file tidak terbaca.');
  if (size > UPLOAD_MAX) throw new Error('File terlalu besar (maks. ' + Math.round(UPLOAD_MAX / 1048576) + ' MB).');
  var folder;
  if (kind === 'heic') {
    var hv = readVisit_(ownerId); if (!hv) throw new Error('Kunjungan tidak ditemukan.');
    if (size > HEIC_MAX) throw new Error('Foto HEIC terlalu besar (maks. ' + Math.round(HEIC_MAX / 1048576) + ' MB).');
    folder = sub_(sub_(DriveApp.getFolderById(hv._folderId), SYS), HEIC_DIR);
  } else if (kind === 'report' || kind === 'field' || kind === 'vattach') {
    var v = readVisit_(ownerId); if (!v) throw new Error('Kunjungan tidak ditemukan.');
    if (kind === 'vattach' && v.status === 'laporan terbit' && role !== 'admin') throw new Error('Laporan kunjungan ini sudah terbit. Hubungi Admin bila ada perubahan.');
    folder = sub_(DriveApp.getFolderById(v._folderId), kind === 'report' ? 'Laporan' : kind === 'field' ? 'Formulir Lapangan' : 'Lampiran Kunjungan');
  } else if (kind === 'attachment' || kind === 'logo') {
    var p = readProject_(ownerId); if (!p) throw new Error('Proyek tidak ditemukan.');
    folder = sub_(DriveApp.getFolderById(p._folderId), 'Lampiran Proyek');
  } else throw new Error('Jenis file tidak dikenal.');
  var name = safeName_(String(info.name || 'file').replace(/\.[^.]+$/, '')) + (/\.[A-Za-z0-9]{2,5}$/.exec(String(info.name || '')) || [''])[0];
  var r = fetch_(UPLOAD_URL, {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    payload: JSON.stringify({ name: name, parents: [folder.getId()], mimeType: mime }),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) }
  });
  var loc = header_(r, 'Location');
  if (r.getResponseCode() !== 200 || !loc) throw new Error('Google Drive belum menerima file (' + r.getResponseCode() + '). Coba lagi.');
  var qid = 'U' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  CacheService.getScriptCache().put('UP_' + qid, JSON.stringify({ u: loc, total: size, mime: mime, name: name, kind: kind, owner: ownerId }), 21600);
  return { qid: qid, name: name };
}
function upGet_(qid) { var s = CacheService.getScriptCache().get('UP_' + qid); if (!s) throw new Error('Sesi upload berakhir. Ulangi penyimpanan.'); return JSON.parse(s); }
function uploadChunk(token, qid, offset, b64) {
  var up = upGet_(qid);
  auth_(token, UP_TEKNISI[up.kind] ? undefined : 'admin');
  if (up.fileId) return { next: up.total, done: true };
  offset = Math.floor(Number(offset) || 0);
  var bytes = Utilities.base64Decode(String(b64 || ''));
  if (!bytes.length) throw new Error('Potongan file kosong.');
  var end = offset + bytes.length - 1;
  if (offset < 0 || end >= up.total) throw new Error('Potongan file tidak sesuai ukuran.');
  var r = fetch_(up.u, { method: 'put', contentType: up.mime, payload: bytes, headers: { 'Content-Range': 'bytes ' + offset + '-' + end + '/' + up.total } });
  var c = r.getResponseCode();
  if (c === 200 || c === 201) {
    var j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) { }
    if (!j.id) throw new Error('Google Drive tidak mengembalikan ID file.');
    up.fileId = j.id;
    CacheService.getScriptCache().put('UP_' + qid, JSON.stringify(up), 21600);
    return { next: up.total, done: true };
  }
  if (c === 308) { var m = /bytes=0-(\d+)/.exec(header_(r, 'Range')); return { next: m ? Number(m[1]) + 1 : 0 }; }
  throw new Error('Pengiriman file terputus (' + c + '). Coba lagi.');
}
/** meta (laporan): { final, docNo, label } */
function uploadFinish(token, qid, meta) {
  var up = upGet_(qid);
  auth_(token, UP_TEKNISI[up.kind] ? undefined : 'admin');
  if (!up.fileId) throw new Error('File belum lengkap diterima Google Drive.');
  meta = meta || {};
  var file = DriveApp.getFileById(up.fileId), out = { id: up.fileId, name: up.name, url: file.getUrl() };
  if (up.kind === 'report' || up.kind === 'field') {
    var l = lock_();
    try {
      var doc = readVisit_(up.owner);
      if (doc) {
        doc.reports = doc.reports || [];
        // supaya folder tetap rapi: draf lama dibuang tiap ada draf/final baru; final atau formulir dengan nama sama diganti
        doc.reports.forEach(function (r) {
          if (r.kind !== up.kind || r.id === up.fileId) return;
          if (!r.final || (meta.final && r.name === up.name)) {
            try { DriveApp.getFileById(r.id).setTrashed(true); } catch (e) { } r.trashed = true;
          }
        });
        doc.reports = doc.reports.filter(function (r) { return !r.trashed; });
        doc.reports.push({ id: up.fileId, name: up.name, kind: up.kind, final: !!meta.final, docNo: meta.docNo || '', at: now_(), url: out.url });
        doc.rev = (doc.rev || 0) + 1;
        writeVisit_(doc);
        out.rev = doc.rev;
      }
    } finally { l.releaseLock(); }
  }
  CacheService.getScriptCache().remove('UP_' + qid);
  return out;
}
/* ============================== foto HEIC (iPhone) → JPG ============================== */
/**
 * Chrome (laptop / Android) belum bisa membuka foto HEIC. Foto diunggah sementara ke folder "Konversi HEIC"
 * (uploadStart kind 'heic'), lalu gambar pratinjau buatan Google Drive diambil (sisi terpanjang 2048 px) dan dikirim
 * ke tampilan sebagai gambar biasa; tampilan memperkecil & menyimpannya seperti foto JPG lain. File HEIC sementara dibuang.
 */
var HEIC_DIR = 'Konversi HEIC';
var HEIC_MAX = 40 * 1024 * 1024;
function heicToJpeg(token, fileId) {
  auth_(token);
  var f = DriveApp.getFileById(String(fileId || '')), par = f.getParents();
  if (!par.hasNext() || par.next().getName() !== HEIC_DIR) throw new Error('File konversi HEIC tidak dikenal.');
  var hdr = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, link = '', t0 = Date.now();
  try {
    // pratinjau dibuat Drive beberapa detik setelah file masuk — ditunggu maks. ±45 detik
    while (!link && Date.now() - t0 < 45000) {
      var r = fetch_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(f.getId()) + '?fields=thumbnailLink&supportsAllDrives=true', { headers: hdr });
      if (r.getResponseCode() === 200) { try { link = String(JSON.parse(r.getContentText() || '{}').thumbnailLink || ''); } catch (e) { link = ''; } }
      if (!link) Utilities.sleep(2500);
    }
    if (!link) throw new Error('Google Drive belum selesai membaca foto HEIC ini. Coba unggah lagi sebentar lagi.');
    var url = /=s\d+[^\/=]*$/.test(link) ? link.replace(/=s\d+[^\/=]*$/, '=s2048') : link + '=s2048';
    var im;
    try { im = UrlFetchApp.fetch(url, { headers: hdr, muteHttpExceptions: true, followRedirects: true }); }
    catch (e) { throw new Error('Koneksi server ke Google Drive terputus, coba lagi. (' + (e && e.message) + ')'); }
    if (im.getResponseCode() !== 200) throw new Error('Hasil konversi foto HEIC belum bisa diambil (' + im.getResponseCode() + '). Coba lagi.');
    var b = im.getBlob(), mime = String(b.getContentType() || 'image/jpeg').split(';')[0].trim().toLowerCase();
    if (!/^image\/(jpeg|png|webp)$/.test(mime)) throw new Error('Google Drive tidak mengembalikan gambar untuk foto HEIC ini.');
    return { mime: mime, b64: Utilities.base64Encode(b.getBytes()) };
  } finally { try { f.setTrashed(true); } catch (e) { } }
}

function fetch_(url, opt) {
  opt.muteHttpExceptions = true; opt.followRedirects = false;
  try { return UrlFetchApp.fetch(url, opt); }
  catch (e) { throw new Error('Koneksi server ke Google Drive terputus, coba lagi. (' + (e && e.message) + ')'); }
}
function header_(r, name) {
  var h = (r.getAllHeaders ? r.getAllHeaders() : r.getHeaders()) || {}, want = String(name).toLowerCase();
  for (var k in h) if (String(k).toLowerCase() === want) { var v = h[k]; return String(Array.isArray(v) ? v[0] : v); }
  return '';
}

/* ============================== impor foto (Admin, dijalankan dari editor) ============================== */
/**
 * Mendaftarkan foto dari folder "Impor Foto" di folder kunjungan ke data kunjungan (mis. foto dari grup WhatsApp).
 * Nama file: "<KODE> <NN> - <keterangan>.jpg", thumbnail: "<KODE> <NN> - <keterangan> (thumb).jpg".
 * File dipindah ke folder kelompok foto area dan diberi nama seperti foto dari aplikasi.
 */
function imporFotoKunjungan(visitId, areaLabel) {
  var l = lock_();
  try {
    var doc = readVisit_(visitId);
    if (!doc) throw new Error('Kunjungan tidak ditemukan.');
    var GROUPS = isTC_(doc) ? TC_PHOTO_GROUPS : isCM_(doc) ? CM_PHOTO_GROUPS : isRL_(doc) ? RL_PHOTO_GROUPS : PHOTO_GROUPS;
    var area = (doc.areas || []).filter(function (a) { return !areaLabel || a.label === areaLabel || a.name === areaLabel; })[0];
    if (!area) throw new Error('Area tidak ditemukan.');
    area.photos = area.photos || [];
    var vf = DriveApp.getFolderById(doc._folderId), it = vf.getFoldersByName('Impor Foto');
    if (!it.hasNext()) throw new Error('Folder "Impor Foto" belum ada di folder kunjungan.');
    var imp = it.next(), files = [], thumbs = {}, fi = imp.getFiles();
    while (fi.hasNext()) {
      var f = fi.next(), n = f.getName();
      if (/ \(thumb\)\.jpe?g$/i.test(n)) thumbs[n.replace(/ \(thumb\)(\.jpe?g)$/i, '$1')] = f; else files.push(f);
    }
    files.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
    var aName = (area.site ? area.site + ' - ' : '') + (area.label || area.name || 'Area'), added = 0;
    files.forEach(function (f) {
      var m = /^([A-Z]{2}) (\d+) - (.+)\.jpe?g$/i.exec(f.getName());
      if (!m || !GROUPS[m[1]]) return;
      var g = m[1], cap = m[3].slice(0, 160);
      var no = area.photos.filter(function (p) { return p.g === g; }).reduce(function (a, p) { return Math.max(a, Number(p.no) || 0); }, 0) + 1;
      var base = safeName_(aName + ' - ' + g + ' ' + pad_(no) + ' - ' + cap);
      f.setName(base + '.jpg'); f.moveTo(sub_(sub_(vf, safeName_(aName)), GROUPS[g]));
      var t = thumbs[m[0]], tid = '';
      if (t) { t.setName(base + ' (thumb).jpg'); t.moveTo(sub_(sub_(vf, SYS), 'thumb')); tid = t.getId(); }
      area.photos.push({ id: f.getId(), t: tid, g: g, no: no, caption: cap, at: now_(), by: 'Impor WhatsApp' });
      added++;
    });
    doc.rev = (doc.rev || 0) + 1;
    writeVisit_(doc);
    Logger.log('Foto diimpor: ' + added);
    return added;
  } finally { l.releaseLock(); }
}
/** Relokasi 1 PT Phillip Sekuritas Indonesia — Server Room */
function imporFotoPhillip() { return imporFotoKunjungan('K261112180237922', 'SERVER ROOM'); }
