// べんきょうの もんだいを1問つくる部品。画面・音・保存には触らない（戦いの始めに ui.js が使う）。
// いまは仮の たしざん。中身を替えるときは SETS だけを替える：1つ＝やさしさ1段、make(乱数) → { q: 問い, a: 答え, c: えらぶもの（答えを入れて3つ）, see: 目で見て分かる数 [a, b] }
(function (root) {
  'use strict';
  function add(a, b, r) {
    var n = a + b, c = [n], k = 0; while (c.length < 3 && k++ < 60) { var x = n + [-2, -1, 1, 2][Math.floor(r() * 4)]; if (x > 0 && c.indexOf(x) < 0) c.push(x); }
    return { q: a + ' ＋ ' + b + ' は いくつ？', a: String(n), c: c.map(String), see: [a, b] };
  }
  function range(lo, hi, r) { return lo + Math.floor(r() * (hi - lo + 1)); }
  var SETS = [
    function (r) { var a = range(1, 4, r); return add(a, range(1, 5 - a, r), r); },          // こたえが 5 まで
    function (r) { var a = range(2, 8, r); return add(a, range(1, 10 - a, r), r); },         // 10 まで
    function (r) { var a = range(3, 9, r); return add(a, range(11 - a, 9, r), r); }          // くりあがり
  ];
  function shuffle(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  var Q = { MAX: SETS.length, shuffle: shuffle, make: function (lv, r) { var x = SETS[Math.max(1, Math.min(SETS.length, lv)) - 1](r); x.c = shuffle(x.c, r); return x; } };
  if (typeof module !== 'undefined') module.exports = Q; else root.Quiz = Q;
})(this);
