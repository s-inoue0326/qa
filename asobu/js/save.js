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
    return open().then(function (db) { return new Promise(function (ok, ng) { var t = db.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); }).catch(function (e) { dbp = null; throw e; });   // 失敗したら、つぎは開き直す
  }
  function slow(p) { return Promise.race([p, new Promise(function (ok, ng) { setTimeout(function () { ng(new Error('load timeout')); }, 8000); })]); }   // 返事が無いときも失敗にする（「記録なし」とまちがえない）
  // 1人に1つ記録を持つ（main・p2・p3…）。at＝最後に保存した時こく。use で だれの記録を使うかを替える
  root.GameSave = {
    MAX: 4,
    all: function () { return slow(tx('readonly', function (s) { var o = { result: [] }; s.openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { o.result.push({ id: c.key, v: c.value }); c.continue(); } }; return o; })).then(function (l) { return l.filter(function (x) { return !/^old_/.test(x.id); }); }); },
    use: function (id) { KEY = id; },
    id: function () { return KEY; },
    load: function () { return slow(tx('readonly', function (s) { return s.get(KEY); })); },
    put: function (v) { var k = KEY, c = JSON.parse(JSON.stringify(v)); c.at = Date.now(); return tx('readwrite', function (s) { return s.put(c, k); }); },
    keep: function (v) { var k = 'old_' + KEY, c = JSON.parse(JSON.stringify(v)); return tx('readwrite', function (s) { return s.put(c, k); }); },   // 形を変える前の写しを1つ残す（old_main など。all には出さない）
    clear: function () { return tx('readwrite', function (s) { return s.delete(KEY); }); }
  };
})(this);
