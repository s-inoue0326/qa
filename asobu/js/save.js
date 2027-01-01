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
  // 別の画面との取り合いを防ぐ。MINE＝この画面が最後に書いた時こく、GONE＝古い画面と分かり、開き直す所
  var MINE = {}, GONE = false, NEVER = new Promise(function () {}), shadeAt = {};
  function side(mode, f) { return make('kids_save_en', function () {}).then(function (db) { return run(db, mode, f).then(function (r) { db.close(); return r; }, function (e) { db.close(); throw e; }); }); }
  function newer(cur, k, base) { return !!cur && cur.at > base && cur.at !== MINE[k]; }
  function again(k, c) {   // 古い画面の記録は、消さずに写しを1つ残してから開き直す。待っている人には返事をしない（続きが動かないように）
    if (!GONE) { GONE = true; Promise.race([side('readwrite', function (s) { return s.put(JSON.parse(JSON.stringify(c)), 'furui|' + k); }).catch(function (e) { console.error(e); }), new Promise(function (ok) { setTimeout(ok, 2000); })]).then(function () { root.location.reload(); }); }
    return NEVER;
  }
  function shade(k, c) { if (Date.now() - (shadeAt[k] || 0) < 30000 && !document.hidden) return; shadeAt[k] = Date.now(); side('readwrite', function (s) { return s.put(c, 'kage|' + k); }).catch(function (e) { console.error(e); }); }   // 写しは30秒に1回まで
  // 1人に1つ記録を持つ（main・p2・p3…）。at＝最後に保存した時こく。use で だれの記録を使うかを替える
  root.GameSave = {
    MAX: 4,
    vol: function (v) { try { localStorage.setItem('kids_vol', v); } catch (e) {} },   // 音の大きさを ピアノのページ（piano/oto.js）へ伝える
    // ピアノの練習で あげたコインの合計（piano/idol.js の gift）。だれの分かは、地図を開いた時の記録の名前（kids_who）で分ける
    pianoCoin: function () { try { localStorage.setItem('kids_who', KEY); var o = JSON.parse(localStorage.getItem('qa_piano')), n = Math.floor(+(o && o.idol && o.idol.gt || {})[KEY]); return n > 0 && n < 1e7 ? n : 0; } catch (e) { return 0; } },
    kyoku: function () { try { return !!localStorage.getItem('kids_kyoku'); } catch (e) { return false; } },   // この端末だけに届いた曲があるか（お知らせ pianokyoku）
    piano: function () { try { return !!(localStorage.getItem('qa_piano') || localStorage.getItem('qa_piano_tameshi')); } catch (e) { return false; } },   // ピアノをこの端末で使ったか（はじめの画面の入口）
    all: function () { return slow(tx('readonly', function (s) { var o = { result: [] }; s.openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { o.result.push({ id: c.key, v: c.value }); c.continue(); } }; return o; })).then(function (l) { return l.filter(function (x) { return !/^old_/.test(x.id); }); }); },   // old_ は、試し版（?v=31）が ここに置いた写し
    fleeting: fleeting,
    use: function (id) { KEY = id; },
    id: function () { return KEY; },
    load: function () { return slow(tx('readonly', function (s) { return s.get(KEY); })); },
    // 開いている記録を保存する。この画面が知っている物（v.at）より新しい記録が、ほかの画面から入っていたら、書かずに開き直す（2026-12-28。同じ iPad に画面が2つあり、朝の古い画面を開いた時に、後から進んだ分を古い状態で上書きしていた）
    put: function (v) {
      var k = KEY, c = JSON.parse(JSON.stringify(v)), base = v.at || 0, late = false; c.at = Math.max(Date.now(), base + 1); c.sv = 1;
      if (GONE) return NEVER;
      return tx('readwrite', function (s) { var q = s.get(k), o = { result: k }; q.onsuccess = function () { if (newer(q.result, k, base)) { late = true; return; } try { s.put(c, k); MINE[k] = c.at; } catch (e) { console.error(e); s.transaction.abort(); } }; return o; }).then(function (r) { if (late) return again(k, c); v.at = Math.max(v.at || 0, c.at); v.sv = 1; shade(k, c); return r; });
    },
    // 画面に戻った時に呼ぶ。ほかの画面で進んでいたら開き直す。v＝今の画面の記録
    check: function (v) { var k = KEY, base = v && v.at || 0; if (GONE || !base) return Promise.resolve(false); return tx('readonly', function (s) { return s.get(k); }).then(function (r) { return KEY === k && newer(r, k, Math.max(base, v.at || 0)) ? again(k, v) : false; }, function () { return false; }); },
    // 起動の時、記録を読む前に呼ぶ。この歯止めの無い前の版の画面（sv の印が無い）が、古い状態で上書きしていたら、写しから戻す。上書きした方も furui0| に残す（again の furui| と分ける）
    heal: async function () {
      var end = false; await Promise.race([new Promise(function (ok) { setTimeout(function () { end = true; ok(); }, 4000); }), (async function () { try {   // 端末が返事をしない時は4秒であきらめて遊びを始める
        var l = await root.GameSave.all(), i, x, h; for (i = 0; i < l.length; i++) { x = l[i]; if (x.v.sv) continue; h = await side('readonly', function (s) { return s.get('kage|' + x.id); }); if (!h || !((h.playSec || 0) > (x.v.playSec || 0)) || end) continue;
          await side('readwrite', function (s) { return s.put(x.v, 'furui0|' + x.id); }); h.at = (x.v.at || 0) + 1; await root.GameSave.putOf(x.id, h); }
      } catch (e) { console.error(e); } })()]);   // 戻せなくても、遊びは止めない
    },
    shade: function (id, v) { return side('readwrite', function (s) { return s.put(JSON.parse(JSON.stringify(v)), 'kage|' + id); }); },
    putOf: function (id, v) { var c = JSON.parse(JSON.stringify(v)); return tx('readwrite', function (s) { return s.put(c, id); }); },   // 開いていない記録を直す時。最後に遊んだ時こくは変えない
    keep: function (v) { var k = KEY, c = JSON.parse(JSON.stringify(v)); return slow(old(function (s) { return s.put(c, k); })); },   // 形を変える前の写しを、1人に1つ残す
    clear: function () { var k = KEY; return tx('readwrite', function (s) { return s.delete(k); }).then(function () { return old(function (s) { return s.delete(k); }).catch(function (e) { console.error(e); }); }); }   // 消すときは、写しも消す
  };
})(this);
