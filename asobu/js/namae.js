// 名前のボタン。名前と「どの記録・どのおすすめの設定か」だけを、この端末の中（IndexedDB の kids_names）に置く。
// ・送信しない。kids_save とは別の入れ物なので、自動の控え（../hikae/）にも入らない。この公開ファイルに、本当の名前を例としても書かない。
// ・最初の1回は、専用のリンク（#namae=…）で入れる。# より後ろは、ページを開いてもサーバーへ送られない。
(function (root) {
  'use strict';
  var DB = 'kids_names', ST = 'names', MAX = 4, LEN = 12, IDS = ['main', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'], MARK = ['🦁', '🐰', '🐬', '🐥'];
  function clean(l, keys) {                      // [{ n: 名前, k: おすすめの設定, c: 落ち着いて遊べる設定か, id: 記録 }]
    return (Array.isArray(l) ? l : []).map(function (x) { x = Array.isArray(x) ? { n: x[0], k: x[1], c: x[2] } : x || {}; return { n: String(x.n == null ? '' : x.n).replace(/\s+/g, ' ').trim().slice(0, LEN), k: x.k, c: !!x.c, id: x.id }; }).filter(function (x) { return x.n && keys.indexOf(x.k) >= 0; }).slice(0, MAX);
  }
  // リンク（または、リンクを貼った文）から取り出す。読めなければ null
  function parse(t, keys) {
    var m = /namae=([\w-]+)/.exec(t || ''); if (!m) return null;
    try { var b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), l = clean(JSON.parse(decodeURIComponent(b.split('').map(function (c) { return '%' + ('0' + c.charCodeAt(0).toString(16)).slice(-2); }).join(''))), keys); l.forEach(function (x) { delete x.id; }); return l.length ? l : null; } catch (e) { return null; }
  }
  function make(l) { return '#namae=' + btoa(encodeURIComponent(JSON.stringify(l.map(function (x) { return [x.n, x.k, x.c ? 1 : 0]; }))).replace(/%(..)/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  // 記録の置き場所を決める。選んだ記録（id）はそのまま、「新しく始める」は、空いている所。used＝もうある記録
  function place(l, used) { var t = used.concat(l.map(function (x) { return x.id; }).filter(Boolean)); return l.map(function (x) { var id = x.id || IDS.filter(function (i) { return t.indexOf(i) < 0; })[0]; t.push(id); return { n: x.n, k: x.k, c: x.c, id: id }; }); }
  function run(mode, f) {
    return new Promise(function (ok, ng) {
      var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore(ST); }; q.onerror = function () { ng(q.error); };
      q.onsuccess = function () { var d = q.result, t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; };
    });
  }
  // いま選ばれている子。同じタブの中だけ（sessionStorage）で、取り込みページ（toru/）へ伝える。名前は入れない。{ id: 記録, k: おすすめの設定, g: 学校の学年（0＝分からない・まだ学校でない）, at }
  var NOW = 'kids_now', KEEP = 3600e3;
  function pick(x) { try { sessionStorage.setItem(NOW, JSON.stringify(x ? { id: x.id, k: x.k || '', g: x.g || 0, at: Date.now() } : null)); } catch (e) { console.error(e); } }
  function now() { try { var x = JSON.parse(sessionStorage.getItem(NOW)); return x && IDS.indexOf(x.id) >= 0 && Date.now() - x.at < KEEP ? x : null; } catch (e) { return null; } }
  var Namae = {
    pick: pick, now: now,
    MAX: MAX, LEN: LEN, IDS: IDS, MARK: MARK, clean: clean, parse: parse, make: make, place: place,
    load: function (keys) { return Promise.race([run('readonly', function (s) { return s.get('list'); }), new Promise(function (ok, ng) { setTimeout(function () { ng(new Error('names timeout')); }, 8000); })]).then(function (l) { return clean(l, keys).filter(function (x) { return IDS.indexOf(x.id) >= 0; }); }); },
    put: function (l) { return run('readwrite', function (s) { return s.put(l, 'list'); }); },
    // この端末を使う子の記録の番号。'*'＝何人かで使う、''＝まだ決めていない。名前とは別の行に置く
    own: function () { return run('readonly', function (s) { return s.get('own'); }).then(function (x) { return x === '*' || IDS.indexOf(x) >= 0 ? x : ''; }); },
    setOwn: function (x) { return run('readwrite', function (s) { return s.put(x, 'own'); }); }
  };
  if (typeof module !== 'undefined') module.exports = Namae; else root.Namae = Namae;
})(typeof window === 'undefined' ? globalThis : window);
