// べんきょうの もんだいを1問つくる部品。画面・音・保存には触らない（戦いの手番ごとに ui.js が使う）。
// 中身を替えるときは SETS だけを替える：1つ＝1段、make(乱数) → { k: 問題の名前（別の日にまた出たかを見る）, q: 問い, a: 答え, c: えらぶもの（答えを入れて3つ）, see: 目で見て分かる絵 }
// see は { t: 'add'（a と b を合わせる）/ 'sub'（のこり a、とった分 b）/ 'mul'（a こずつ b つ）, n: [a, b] }
(function (root) {
  'use strict';
  function range(lo, hi, r) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function shuffle(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function near(n, d, r) { var c = [n]; shuffle(d, r).forEach(function (x) { if (c.length < 3 && n + x > 0) c.push(n + x); }); return c.map(String); }   // よくある まちがいに近い数
  var ONE = [-2, -1, 1, 2], TEN = [-10, -1, 1, 10];
  function plus(a, b, d, r) { return { k: a + '+' + b, q: a + ' ＋ ' + b + ' は？', a: String(a + b), c: near(a + b, d, r), see: { t: 'add', n: [a, b] } }; }
  function minus(a, b, d, r) { return { k: a + '-' + b, q: a + ' − ' + b + ' は？', a: String(a - b), c: near(a - b, d, r), see: { t: 'sub', n: [a - b, b] } }; }
  function times(rows, r) { var a = rows[range(0, rows.length - 1, r)], b = range(2, 9, r); return { k: a + 'x' + b, q: a + ' × ' + b + ' は？', a: String(a * b), c: near(a * b, [-a, a, -1, 1], r), see: { t: 'mul', n: [a, b] } }; }
  var SETS = [
    function (r) { var a = range(1, 9, r); return { k: '10-' + a, q: a + ' と いくつで 10？', a: String(10 - a), c: near(10 - a, ONE, r), see: { t: 'add', n: [a, 10 - a] } }; },   // 10をつくる
    function (r) { var a = range(2, 10, r), b = range(1, a - 1, r); return r() < 0.5 ? plus(a - b, b, ONE, r) : minus(a, b, ONE, r); },     // 10までの たし・ひき
    function (r) { var a = range(2, 9, r); return plus(a, range(11 - a, 9, r), ONE, r); },                                              // くりあがり
    function (r) { var a = range(11, 18, r); return minus(a, range(a - 9, 9, r), ONE, r); },                                            // くりさがり
    function (r) { var a = range(11, 89, r), b = range(1, 9, r); return r() < 0.5 ? plus(a, b, TEN, r) : minus(a, b, TEN, r); },         // 2けた と 1けた
    function (r) { return times([2, 5], r); },                                                                                          // 九九：2と5の段から
    function (r) { return times([2, 5, 3, 4], r); },
    function (r) { return times([3, 4, 6, 7, 8, 9], r); }
  ];
  var Q = { MAX: SETS.length, shuffle: shuffle, make: function (lv, r) { var x = SETS[Math.max(1, Math.min(SETS.length, lv)) - 1](r); x.c = shuffle(x.c, r); return x; } };
  if (typeof module !== 'undefined') module.exports = Q; else root.Quiz = Q;
})(this);
