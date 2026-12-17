/**
 * ReedFOX ITM FSS — penghubung untuk aplikasi web baru (dibuka di luar Apps Script).
 * File ini TAMBAHAN: tidak mengubah fungsi lama di Kode.gs.
 * Data aplikasi baru disimpan di folder "ReedFOX ITM FSS" di dalam folder data utama:
 *   index.json                 daftar visit (id → file data, folder, rev)
 *   people.json                daftar nama tim
 *   <Klien - Site>/<tgl> Visit n/data.json  + foto-foto visit
 */
var A2 = { folder: 'ReedFOX ITM FSS', index: 'index.json', people: 'people.json' };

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
  remove: function (token, id) { return a2Remove_(token, id); },
  people: function (token, list) { return a2People_(token, list); }
};

function a2Root_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('A2_ROOT');
  var f = openFolder_(id);
  if (!f) { f = sub_(root_(), A2.folder); P.setProperty('A2_ROOT', f.getId()); }
  return f;
}
function a2File_(folder, name, init) {
  var it = folder.getFilesByName(name);
  if (it.hasNext()) return it.next();
  return folder.createFile(name, init, 'application/json');
}
function a2ReadIndex_() { return JSON.parse(a2File_(a2Root_(), A2.index, '{}').getBlob().getDataAsString('UTF-8') || '{}'); }
function a2WriteIndex_(ix) { a2File_(a2Root_(), A2.index, '{}').setContent(JSON.stringify(ix)); }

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
  var people = JSON.parse(a2File_(a2Root_(), A2.people, '[]').getBlob().getDataAsString('UTF-8') || '[]');
  return { role: role, at: now, docs: docs, ids: ids.filter(function (id) { return !ix[id].del; }), people: people };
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
      var vf = pf.createFolder(safeName_((doc.start || '') + ' Visit ' + (doc.no || 1)));
      e = ix[doc.id] = { folder: vf.getId(), file: vf.createFile('data.json', '{}', 'application/json').getId(), rev: 0 };
    }
    // Teknisi tidak boleh mengubah visit yang sudah dikunci Admin (terbit)
    var cur = null;
    try { cur = JSON.parse(DriveApp.getFileById(e.file).getBlob().getDataAsString('UTF-8') || 'null'); } catch (x) { cur = null; }
    if (role !== 'admin' && cur && cur.status === 'issued') throw new Error('Laporan visit ini sudah terbit, tidak bisa diubah.');
    var conflict = !!(cur && cur._rev && baseRev != null && Number(baseRev) !== Number(cur._rev));
    doc._rev = (Number(e.rev) || 0) + 1;
    doc._upd = Date.now();
    doc._by = role;
    DriveApp.getFileById(e.file).setContent(JSON.stringify(doc));
    e.rev = doc._rev; e.upd = doc._upd;
    a2WriteIndex_(ix);
    return { rev: doc._rev, upd: doc._upd, conflict: conflict };
  } finally { l.releaseLock(); }
}

function a2Photo_(token, visitId, meta, dataUrl) {
  auth_(token);
  meta = meta || {};
  var ix = a2ReadIndex_(), e = ix[visitId];
  if (!e || e.del) throw new Error('Visit belum tersimpan di server.');
  var vf = DriveApp.getFolderById(e.folder);
  var folder = meta.area ? sub_(vf, safeName_(meta.area)) : vf;
  var name = safeName_((meta.area ? meta.area + ' - ' : '') + (meta.caption || 'Foto') + ' ' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMdd-HHmmss'));
  var f = folder.createFile(blobFromDataUrl_(dataUrl, name + '.jpg'));
  return { id: f.getId() };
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
    return { ok: true };
  } finally { l.releaseLock(); }
}

function a2People_(token, list) {
  var role = auth_(token);
  var f = a2File_(a2Root_(), A2.people, '[]');
  if (list && role === 'admin') f.setContent(JSON.stringify(list.map(String).slice(0, 200)));
  return JSON.parse(f.getBlob().getDataAsString('UTF-8') || '[]');
}
