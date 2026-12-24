// 保存（IndexedDB の kids_save だけを使う）。localStorage は読み書きしない＝勉強アプリの記録（qa_…）には触れない。
(function (root) {
  'use strict';
  var DB = 'kids_save', ST = 'save', KEY = 'main', dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, ng) {
      var q = indexedDB.open(DB, 1);
      q.onupgradeneeded = function () { q.result.createObjectStore(ST); };
      q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); dbp = null; }; q.result.onclose = function () { dbp = null; }; ok(q.result); };
      q.onerror = function () { dbp = null; ng(q.error); };
    });
    return dbp;
  }
  function tx(mode, f) {
    return open().then(function (db) { return new Promise(function (ok, ng) { var t = db.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); });
  }
  root.GameSave = {
    load: function () { return tx('readonly', function (s) { return s.get(KEY); }); },
    put: function (v) { var c = JSON.parse(JSON.stringify(v)); return tx('readwrite', function (s) { return s.put(c, KEY); }); },
    clear: function () { return tx('readwrite', function (s) { return s.delete(KEY); }); }
  };
})(this);
