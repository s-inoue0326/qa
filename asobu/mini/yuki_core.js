// ごろごろ 雪だるまの注文（画面を知らない）。長さは ぜんぶ cm の整数。段 lv＝k はじめて（計算なし、かたまりの数だけ）／a〜d 1〜4年
(function (root) {
  'use strict';
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  // st 雪玉の はじめの大きさ、add かたまり1つで ふえる長さ、cut たき火で 1回に へる長さ、b 体・h 頭の はんい（by きざみ）
  var RULE = {
    k: { st: 30, add: [15], b: [75, 105], h: [45, 60], by: 15 },
    a: { st: 20, add: [10], b: [60, 90], h: [30, 50], by: 10 },
    b: { st: 20, add: [10, 5], b: [65, 100], h: [35, 55], by: 5 },
    c: { st: 20, add: [10, 20], b: [70, 100], h: [40, 60], by: 10 },
    d: { st: 20, add: [10, 30], b: [80, 110], h: [40, 70], by: 10 }
  };
  Object.keys(RULE).forEach(function (k) { RULE[k].cut = Math.min.apply(null, RULE[k].add); });
  function len(lv, v) { return lv === 'd' ? String(Math.round(v) / 100) + 'm' : v >= 100 && lv !== 'c' ? '1m' + (v > 100 ? (v - 100) + 'cm' : '') : v + 'cm'; }
  // part 0 体・1 頭。body＝いまの体の大きさ（頭のとき）、last＝前の注文の大きさ（同じ物を続けない）
  function order(lv, part, body, last) {
    var R = RULE[lv], g = R[part ? 'h' : 'b'], lo = g[0], hi = part && body ? Math.min(g[1], body - R.by * 2) : g[1], l = [], v; for (v = lo; v <= hi; v += R.by) if (v !== last) l.push(v); if (!l.length) l.push(last); var a = l[r(0, l.length - 1)], q = { k: 'yuki', lv: lv, part: part, a: a, st: R.st, n: 0 };
    var who = part ? '頭《あたま》' : '体《からだ》';
    if (lv === 'k') { q.n = (a - R.st) / R.add[0]; q.how = 'n'; q.text = q.n + 'こ'; q.say = '雪《ゆき》の かたまりを ' + q.n + 'こ くっつけよう'; return q; }
    if (lv === 'c') { q.how = 'r'; q.text = '半径《はんけい》 ' + a / 2 + 'cm'; }
    else if (part && (lv === 'd' || lv === 'b' && Math.random() < 0.5)) { q.how = 'less'; q.text = '体《からだ》（' + len(lv, body) + '）より ' + len(lv, body - a) + ' 小《ちい》さい'; }
    else { q.how = 'w'; q.text = 'はば ' + len(lv, a); }
    q.say = who + 'は、' + q.text + (q.how === 'less' ? ' 雪玉' : 'の 雪玉') + '《ゆきだま》を つくろう'; return q;
  }
  root.YukiCore = { order: order, len: len, RULE: RULE };
  if (typeof module !== 'undefined') module.exports = root.YukiCore;
})(typeof window !== 'undefined' ? window : globalThis);
