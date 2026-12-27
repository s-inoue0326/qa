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
  function make(lv, rnd) {
    rnd = rnd || Math.random; var n = lv.n, cells = [], used = {}, G; for (var i = 0; i < n * n; i++) cells.push(i); function take(ok) { for (var g = 0; g < 400; g++) { var c = cells[Math.floor(rnd() * cells.length)]; if (!used[c] && ok(c % n, Math.floor(c / n))) { used[c] = 1; return c; } } for (var j = 0; j < cells.length; j++) if (!used[cells[j]]) { used[cells[j]] = 1; return cells[j]; } }
    var ms = MARKS.slice().sort(function () { return rnd() - 0.5; }).slice(0, n < 5 ? 3 : 4), marks = ms.map(function (k) { var c = take(function (x, z) { return !marksNear(x, z); }); near.push(c); return { k: k, x: c % n, z: Math.floor(c / n) }; });
    var back = [[0, -1], [1, 0], [0, 1], [-1, 0]][lv.turn % 4], hid = {}; marks.forEach(function (m) { if (m.k !== 'flag') hid[(m.x + back[0]) + ',' + (m.z + back[1])] = 1; });      // 回ったあとの画面で 木や家のすぐ奥になるマス（見えにくいので宝を置かない）
    var tr = [], it = ITEMS.slice().sort(function () { return rnd() - 0.5; }); for (i = 0; i < lv.t; i++) { var c = take(function (x, z) { return !hid[x + ',' + z] && tr.every(function (o) { return Math.abs(o.x - x) + Math.abs(o.z - z) > 1; }); }); tr.push({ k: it[i % 4], x: c % n, z: Math.floor(c / n), d: 1 + Math.floor(rnd() * lv.deep), got: 0 }); }
    G = { lv: lv, n: n, marks: marks, tr: tr, dug: Array(n * n).fill(0), clean: true, digs: 0 };
    G.mark = function (x, z) { return marks.filter(function (m) { return m.x === x && m.z === z; })[0]; };
    G.at = function (x, z) { return tr.filter(function (m) { return m.x === x && m.z === z; })[0]; };
    // 掘る：null＝掘れない。{ d: 何段目を掘ったか, find: 見つけた宝, miss: 宝の無いマスを初めて掘った }。got＝2 金（地図だけで見つけた）、1 銀（ほかを掘ってから・地図を見直してから）
    G.dig = function (x, z) { var i = z * n + x; if (G.mark(x, z) || G.dug[i] >= H) return null; var o = G.at(x, z); if (o && o.got) return null; G.digs++; var r = { d: ++G.dug[i], find: null, miss: false }; if (!o) { r.miss = r.d === 1; if (r.miss) G.clean = false; } else if (o.d === r.d) { o.got = G.clean ? 2 : 1; G.clean = true; r.find = o; } else r.more = true; return r; };
    G.peek = function () { G.clean = false; };
    G.left = function () { return tr.filter(function (o) { return !o.got; }).length; };
    return G;
    function marksNear(x, z) { return near.some(function (c) { return Math.abs(c % n - x) + Math.abs(Math.floor(c / n) - z) < 2; }); }
  }
  var near = []; function fresh(lv, rnd) { near = []; return make(lv, rnd); }
  root.DigCore = { LEVELS: LEVELS, H: H, make: fresh };
})(typeof window === 'undefined' ? globalThis : window);
