// 保存（IndexedDB の kids_save だけを使う）。localStorage は読み書きしない＝勉強アプリの記録（qa_…）には触れない。
(function (root) {
  'use strict';
  var DB = 'kids_save', ST = 'save', KEY = 'main', OLD = 'kids_save_old', dbp = null;
  function open() { return dbp = dbp || make(DB, function () { dbp = null; }); }
  function make(name, lost) {
    return new Promise(function (ok, ng) {
      var q = indexedDB.open(name, 1);
      q.onupgradeneeded = function () { q.result.createObjectStore(ST); };
      q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); lost(); }; q.result.onclose = lost; ok(q.result); };
      q.onerror = function () { lost(); ng(q.error); };
    });
  }
  function run(db, mode, f) { return new Promise(function (ok, ng) { var t = db.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); }
  // 写しは別の入れ物（kids_save_old）に置く。前の版のページが、写しを子どもの記録とまちがえないため
  function old(f) { return make(OLD, function () {}).then(function (db) { return run(db, 'readwrite', f).then(function () { db.close(); }, function (e) { db.close(); throw e; }); }); }
  function tx(mode, f) {
    return open().then(function (db) { return run(db, mode, f); }).catch(function (e) { dbp = null; throw e; });   // 失敗したら、つぎは開き直す
  }
  function slow(p) { return Promise.race([p, new Promise(function (ok, ng) { setTimeout(function () { ng(new Error('load timeout')); }, 8000); })]); }   // 返事が無いときも失敗にする（「記録なし」とまちがえない）
  // 閉じると記録が消える開き方（Safari のプライベートブラウズ）か。Safari は、この時だけ OPFS（端末の中のファイル置き場）を開けず、決まった言葉の失敗を返す。はっきりしない時は false（おどかさない）
  function fleeting() {
    var S = navigator.storage; if (!S || !S.getDirectory) return Promise.resolve(false);
    return Promise.race([S.getDirectory().then(function () { return false; }, function (e) { return /unknown transient reason/i.test(String(e && e.message || e)); }), new Promise(function (ok) { setTimeout(function () { ok(false); }, 2000); })]).catch(function () { return false; });
  }
  // 1人に1つ記録を持つ（main・p2・p3…）。at＝最後に保存した時こく。use で だれの記録を使うかを替える
  root.GameSave = {
    MAX: 4,
    all: function () { return slow(tx('readonly', function (s) { var o = { result: [] }; s.openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { o.result.push({ id: c.key, v: c.value }); c.continue(); } }; return o; })).then(function (l) { return l.filter(function (x) { return !/^old_/.test(x.id); }); }); },   // old_ は、試し版（?v=31）が ここに置いた写し
    fleeting: fleeting,
    use: function (id) { KEY = id; },
    id: function () { return KEY; },
    load: function () { return slow(tx('readonly', function (s) { return s.get(KEY); })); },
    put: function (v) { var k = KEY, c = JSON.parse(JSON.stringify(v)); c.at = Date.now(); return tx('readwrite', function (s) { return s.put(c, k); }); },
    putOf: function (id, v) { var c = JSON.parse(JSON.stringify(v)); return tx('readwrite', function (s) { return s.put(c, id); }); },   // 開いていない記録を直す時。最後に遊んだ時こくは変えない
    keep: function (v) { var k = KEY, c = JSON.parse(JSON.stringify(v)); return slow(old(function (s) { return s.put(c, k); })); },   // 形を変える前の写しを、1人に1つ残す
    clear: function () { var k = KEY; return tx('readwrite', function (s) { return s.delete(k); }).then(function () { return old(function (s) { return s.delete(k); }).catch(function (e) { console.error(e); }); }); }   // 消すときは、写しも消す
  };
})(this);
