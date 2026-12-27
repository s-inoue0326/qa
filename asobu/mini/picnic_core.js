// あつめて ピクニックの決まり（画面を知らない）。注文1つ＝ { k 種類, t つくる数, v 食べ物の数の並び, need 選ぶ数 }
//   cnt＝t こ 集める（食べ物に数は無い）／add＝need こを たして t／mul＝2こを かけて t
(function (root) {
  'use strict';
  var ORDERS = 6;
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mix(l) { for (var i = l.length - 1; i > 0; i--) { var j = r(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  // 6つの注文の むずかしさ：[種類, いちばん小さい t, いちばん大きい t]。ten＝何十・25 などの きざみ
  var STEP = {
    k: [['cnt', 2, 2], ['cnt', 3, 3], ['cnt', 2, 4], ['cnt', 4, 4], ['cnt', 3, 5], ['cnt', 5, 5]],
    a: [['add', 5, 6], ['add', 7, 8], ['add', 9, 9], ['add', 10, 10], ['add', 10, 10], ['add', 11, 13]],
    b: [['add', 11, 14], ['add', 15, 18], ['add', 50, 90, 10], ['add', 100, 100, 10], ['add', 100, 100, 5], ['mul', 2, 5]],
    c: [['mul', 2, 5], ['mul', 3, 7], ['add', 100, 100], ['mul', 6, 9], ['mul', 4, 9], ['add', 100, 100]],
    d: [['mul', 6, 9], ['add', 100, 100], ['mul', 3, 9, 10], ['add', 1000, 1000, 50], ['mul', 12, 25], ['add', 100, 100, 5, 3]]
  };
  function calc(k, l) { return k === 'cnt' ? l.length : l.reduce(function (a, b) { return k === 'mul' ? a * b : a + b; }); }
  // 選び方の全部（need こずつ）
  function picks(v, n) { var out = []; (function go(i, l) { if (l.length === n) { out.push(l); return; } for (; i < v.length; i++) go(i + 1, l.concat(i)); })(0, []); return out; }
  function ways(o) { return picks(o.v, o.need).filter(function (l) { return calc(o.k, l.map(function (i) { return o.v[i]; })) === o.t; }); }
  function one(q) {
    var k = q[0], u = q[3] || 1, n = q[4] || 2, t, v, i, x;
    if (k === 'cnt') { t = r(q[1], q[2]); v = []; for (i = 0; i < t + 2; i++) v.push(1); return { k: k, t: t, v: v, need: 1 }; }
    if (k === 'mul') {
      var a = r(q[1], q[2]), b = q[1] > 9 ? r(3, 6) : r(q[1], Math.min(9, q[2])), big = q[1] > 9; if (u === 10) a *= 10; t = a * b; v = [a, b];
      for (i = 0; v.length < 6 && i < 60; i++) { x = big ? (v.length % 2 ? r(3, 9) : r(12, 25)) : u === 10 && v.length % 2 === 0 ? r(2, 9) * 10 : r(2, 9); if (v.indexOf(x) < 0) v.push(x); }
      return { k: k, t: t, v: v, need: 2 };
    }
    t = u * r(Math.ceil(q[1] / u), Math.floor(q[2] / u)); v = []; var left = t; for (i = 1; i < n; i++) { x = u * r(1, Math.floor(left / u) - (n - i)); v.push(x); left -= x; } v.push(left);
    if (t === 100 && u === 1 && v.some(function (z) { return z < 11 || z % 10 === 0; })) return null;   // 3年からの 100 は、くり上がりのある 2けたどうし
    if (t > 10 && t < 19 && v.some(function (z) { return z > 9; })) return null;
    for (i = 0; v.length < 6 && i < 80; i++) { x = i % 2 && t > 40 ? t - v[r(0, v.length - 1)] + u * [-1, 1][r(0, 1)] * (u === 1 ? 10 : 1) : u * r(1, u === 1 && t < 19 ? 9 : Math.floor(t / u) - 1); if (x > 0 && x !== t && (x < t || t < 10) && v.indexOf(x) < 0) v.push(x); }   // 「一の位だけ合う」まぎらわしい数も まぜる
    return { k: k, t: t, v: v, need: n };
  }
  // 数は 6こ（はじめては t＋2こ）。合う選び方は 多くても2とおり、合わない注文・前と同じ数は 作り直す
  function make(lv, no, prev) {
    for (var i = 0; ; i++) { var o = one(STEP[lv][no % ORDERS]); if (!o) continue; if (o.k !== 'cnt') { var w = ways(o).length; if (w < 1 || w > 2 || o.v.length < 5 || o.v.indexOf(o.t) >= 0 || o.v.some(function (x, j) { return o.v.indexOf(x) !== j; })) continue; if (prev && prev.t === o.t && prev.k === o.k && i < 40 && o.t !== 10 && o.t !== 100) continue; mix(o.v); } return o; }
  }
  // もどって来た食べ物（番号の並び）を見る
  function judge(o, l) { var v = l.map(function (i) { return o.v[i]; }), sum = calc(o.k, v); return { sum: sum, ok: sum === o.t && (o.k === 'cnt' || l.length === o.need), text: o.k === 'cnt' ? l.length + 'こ' : v.join(o.k === 'mul' ? '×' : '＋') + '＝' + sum }; }
  root.PicnicCore = { ORDERS: ORDERS, STEP: STEP, make: make, judge: judge, ways: ways, picks: picks };
})(typeof window !== 'undefined' ? window : globalThis);
