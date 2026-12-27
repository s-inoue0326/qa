// 宝ほりの決まり（島の作り方と、掘った結果）。画面を知らない
//   段：n＝1辺のマス、t＝宝の数、mode＝'show'（地図を出したまま）・'hide'（覚えて掘る）、turn＝島の向き（90度×いくつ。'show' は初めから向きがちがう、'hide' は覚えたあとに回る）、deep＝何段目まで宝があるか
(function (root) {
  'use strict';
  function L(n, t, mode, turn, deep) { return { n: n, t: t, mode: mode, turn: turn || 0, deep: deep || 1 }; }
  var LEVELS = {
    k: [L(4, 1, 'show'), L(4, 2, 'show'), L(4, 1, 'hide'), L(4, 2, 'show'), L(4, 2, 'hide')],
    a: [L(4, 2, 'show'), L(4, 2, 'hide'), L(4, 3, 'hide'), L(5, 3, 'show'), L(5, 3, 'hide')],
    b: [L(4, 2, 'hide'), L(5, 3, 'hide'), L(4, 2, 'show', 1), L(5, 3, 'show', 2), L(5, 3, 'hide', 1)],
    c: [L(5, 3, 'hide'), L(5, 3, 'show', 1, 2), L(5, 3, 'hide', 1), L(6, 4, 'hide'), L(6, 3, 'hide', 2, 2)],
    d: [L(5, 4, 'hide', 1), L(6, 4, 'show', 2, 3), L(6, 5, 'hide', 0, 3), L(6, 4, 'hide', 2, 2), L(6, 5, 'hide', 3, 3)]
  };
  var MARKS = ['tree', 'house', 'flag', 'mush'], ITEMS = ['chest', 'gem', 'crown', 'acorn'], H = 3;
  // 面：島の形（掘れないマス）と、出てくる宝。0 そらの島＝四角、1 さばく＝まん中に いずみ、2 こおり＝角が 湖で L字、3 ほし＝ばらばらの 穴
  var MEN = [
    { wet: function () { return false; }, it: ITEMS },
    { wet: function (x, z, n) { return n < 5 ? x === 1 && z === 2 : n < 6 ? x === 2 && z > 1 && z < 4 : x > 1 && x < 4 && z === 3 || x === 3 && z === 2; }, it: ['tubo', 'hone', 'chest', 'gem'] },
    { wet: function (x, z, n) { return x >= n - (n < 5 ? 1 : 2) && z >= n - (n < 6 ? 1 : 2); }, it: ['suisho', 'yubiwa', 'crown', 'gem'] },
    { wet: function (x, z, n) { return n < 5 ? x === 2 && z === 1 : n < 6 ? x === 1 && z === 1 || x === 3 && z === 3 : x === 1 && z === 1 || x === 4 && z === 2 || x === 2 && z === 4; }, it: ['inseki', 'minirocket', 'suisho', 'crown'] }
  ];
  function make(lv, rnd, mi) {
    rnd = rnd || Math.random; var n = lv.n, W = MEN[mi || 0], cells = [], used = {}, G; for (var i = 0; i < n * n; i++) if (!W.wet(i % n, Math.floor(i / n), n)) cells.push(i); function take(ok) { for (var g = 0; g < 400; g++) { var c = cells[Math.floor(rnd() * cells.length)]; if (!used[c] && ok(c % n, Math.floor(c / n))) { used[c] = 1; return c; } } for (var j = 0; j < cells.length; j++) if (!used[cells[j]]) { used[cells[j]] = 1; return cells[j]; } }
    var ms = MARKS.slice().sort(function () { return rnd() - 0.5; }).slice(0, n < 5 ? 3 : 4), marks = ms.map(function (k) { var c = take(function (x, z) { return !marksNear(x, z); }); near.push(c); return { k: k, x: c % n, z: Math.floor(c / n) }; });
    var back = [[0, -1], [1, 0], [0, 1], [-1, 0]][lv.turn % 4], hid = {}; marks.forEach(function (m) { if (m.k !== 'flag') hid[(m.x + back[0]) + ',' + (m.z + back[1])] = 1; });      // 回ったあとの画面で 木や家のすぐ奥になるマス（見えにくいので宝を置かない）
    var tr = [], it = W.it.slice().sort(function () { return rnd() - 0.5; }); for (i = 0; i < lv.t; i++) { var c = take(function (x, z) { return !hid[x + ',' + z] && tr.every(function (o) { return Math.abs(o.x - x) + Math.abs(o.z - z) > 1; }); }); tr.push({ k: it[i % 4], x: c % n, z: Math.floor(c / n), d: 1 + Math.floor(rnd() * lv.deep), got: 0 }); }
    G = { lv: lv, n: n, marks: marks, tr: tr, dug: Array(n * n).fill(0), clean: true, digs: 0 };
    G.wet = function (x, z) { return W.wet(x, z, n); };                                                      // 水や穴。掘れない・乗れない
    G.mark = function (x, z) { return marks.filter(function (m) { return m.x === x && m.z === z; })[0]; };
    G.at = function (x, z) { return tr.filter(function (m) { return m.x === x && m.z === z; })[0]; };
    // 掘る：null＝掘れない。{ d: 何段目を掘ったか, find: 見つけた宝, miss: 宝の無いマスを初めて掘った }。got＝2 金（地図だけで見つけた）、1 銀（ほかを掘ってから・地図を見直してから）
    G.dig = function (x, z) { var i = z * n + x; if (G.mark(x, z) || G.wet(x, z) || G.dug[i] >= H) return null; var o = G.at(x, z); if (o && o.got) return null; G.digs++; var r = { d: ++G.dug[i], find: null, miss: false }; if (!o) { r.miss = r.d === 1; if (r.miss) G.clean = false; } else if (o.d === r.d) { o.got = G.clean ? 2 : 1; G.clean = true; r.find = o; } else r.more = true; return r; };
    G.peek = function () { G.clean = false; };
    G.left = function () { return tr.filter(function (o) { return !o.got; }).length; };
    return G;
    function marksNear(x, z) { return near.some(function (c) { return Math.abs(c % n - x) + Math.abs(Math.floor(c / n) - z) < 2; }); }
  }
  var near = []; function fresh(lv, rnd, mi) { near = []; return make(lv, rnd, mi); }
  root.DigCore = { LEVELS: LEVELS, H: H, MEN: MEN, make: fresh };
})(typeof window === 'undefined' ? globalThis : window);
