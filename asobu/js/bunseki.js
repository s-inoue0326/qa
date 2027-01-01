// 弱点の分析（まちがえた問題から、にがてな所・何度もまちがえる問題・まちがえ方のくせを出す）。計算だけ。画面には触らない。
// make(日ごとの記録（kiroku.js の since）, { unit(教科, 段)＝段の名前, sum＝Kiroku.sum }) → 下の return の形
// 1回目に自分で正解（ヒントなし）だけを「正解」に数える。「始める所を調べる」と、答えずに「やさしくする」を押した物は、正解率に入れない。
(function (root) {
  'use strict';
  var SPAN = 10, FEW = 5;                          // 最近の何問で見るか／これより少ない段は、にがて・のびたに出さない
  // 力のまとまり。ma は段の番号（quiz.js の SETS）、ほかは教科
  var GROUP = [
    { id: 'tashi', name: 'たし算・ひき算', ma: [1, 2, 3, 4, 5, 6, 11, 12, 13, 14, 15, 16, 23, 24] },
    { id: 'kake', name: 'かけ算・わり算', ma: [7, 8, 9, 10, 17, 18, 21, 22, 25, 26, 27, 33, 34, 36, 38] },
    { id: 'kazu', name: '小数・分数・大きな数', ma: [28, 29, 37, 40, 41, 42, 44] },
    { id: 'hakaru', name: '長さ・時間・図形', ma: [19, 20, 35, 39] },
    { id: 'bun', name: '文章題', ma: [30, 31, 32, 43] },
    { id: 'kj', name: '漢字', b: 'kj' }, { id: 'kn', name: 'ひらがな', b: 'kn' }, { id: 'kk', name: '国語', b: 'kk' }, { id: 'ri', name: '理科', b: 'ri' }, { id: 'sh', name: '社会', b: 'sh' }, { id: 'en', name: '英語', b: 'en' }, { id: 'pk', name: '宿題の問題', b: 'pk' }
  ];
  var TAX = {                                      // まちがえ方のくせ（算数。答えと選んだ数の差で分ける）
    one: { name: '1ちがいを選ぶ', tip: '数えまちがい、くり上がりの1の書きわすれに多い形です。' },
    ten: { name: '10ちがいを選ぶ', tip: 'くり上がり・くり下がりのわすれに多い形です。' },
    row: { name: '九九の段を1つ多く（少なく）選ぶ', tip: '九九の順番は言えても、1つだけ聞かれると迷う時に多い形です。' },
    hun: { name: '100ちがいを選ぶ', tip: '百の位への、くり上がり・くり下がりのわすれに多い形です。' }
  };
  function num(t) { return /^\d+$/.test(t) ? +t : null; }
  function slip(q, v) {
    var a = num(q.a), n = num(v); if (a == null || n == null || a === n) return ''; var d = Math.abs(a - n), m = /^(\d+)[x×](\d+)$/.exec(q.k);
    if (d === 1) return 'one'; if (m && +m[2] < 10 && +m[1] < 10 && (d === +m[1] || d === +m[2])) return 'row'; return d === 10 && a > 10 ? 'ten' : d === 100 ? 'hun' : '';
  }
  function avg(l) { return l.reduce(function (a, b) { return a + b; }, 0) / l.length; }
  function rate(l) { return l.length ? avg(l) : null; }

  function make(days, o) {
    var U = {}, units = [], P = {}, A = {}, S = {}, n = 0, ok = 0, ds = Object.keys(days).sort(), easy = {}, tot = { d: 0, x: 0 }, os = 0, TA = {};
    ds.forEach(function (day) {
      days[day].forEach(function (e) { if (e.e && !e.ok && !(e.w && e.w.length)) { var k = e.b + '|' + e.st; easy[k] = (easy[k] || 0) + 1; } });
      var D = o.sum(days[day], o.unit);
      D.qs.forEach(function (q) {
        var good = q.mark === 'o' ? 1 : 0, uk = q.b + '|' + q.st, u = U[uk]; n++; ok += good; if (!good) tot[q.mark]++;
        if (!u) units.push(u = U[uk] = { k: uk, name: q.unit, b: q.b, l: [], sec: [], last: '' }); u.l.push(good); u.last = day; if (q.s && !q.ho) u.sec.push(q.s);
        var g = GROUP.filter(function (x) { return q.b === 'ma' ? x.ma && x.ma.indexOf(+q.st) >= 0 : x.b === q.b; })[0]; if (g) (P[g.id] = P[g.id] || []).push(good);
        var key = [q.b, q.st, q.k].join('|'), a = A[key] = A[key] || { q: q.q, a: q.a, unit: q.unit, b: q.b, n: 0, miss: 0, pick: {}, last: 1, day: day }; a.n++; a.last = good; a.day = day; if (!good) a.miss++; q.w.forEach(function (w) { a.pick[w] = (a.pick[w] || 0) + 1; });
        if (q.b === 'ma' && q.w.length && q.c) {   // 1回目にえらんだ まちがいだけ。まちがいの選択肢の種類がちがう時に、どちらを選んだか
          var t = {}, w = slip(q, q.w[0]); q.c.forEach(function (c) { if (String(c) !== String(q.a)) t[slip(q, c)] = (t[slip(q, c)] || 0) + 1; }); if (t[w] > 1) t = {}; delete t['']; Object.keys(t).forEach(function (k) { var y = S[k] = S[k] || { id: k, n: 0, pick: 0 }; y.n++; if (k === w) y.pick++; });
        }
      });
      days[day].forEach(function (e) {             // 漢字とひらがなは、はじめての字（お手本を写す）を除いて、思い出して書けたかを見る
        if (e.os) { os++; if (e.b !== 'sm' && e.b !== 'kj' && e.b !== 'kn') { var tn = o.kata && e.q && o.kata(e.q) || o.unit(e.b, e.st); if (tn) TA[tn] = (TA[tn] || 0) + 1; } return; }   // 「教えた」の印（oshi.js）。taught＝単元ごとの数
        if (e.b === 'kj' && !e.fs) (P.kj = P.kj || []).push(e.g !== 'miss' && !e.pk ? 1 : 0);
        if (e.b === 'kn' && !e.kz) (e.l || []).forEach(function (x) { if (!x.fs) (P.kn = P.kn || []).push(x.g !== 'miss' && !x.pk ? 1 : 0); });
      });
    });
    units.forEach(function (u) { u.n = u.l.length; u.now = rate(u.l.slice(-SPAN)); var b = u.l.slice(-2 * SPAN, -SPAN); u.was = b.length === SPAN ? rate(b) : null; u.up = u.was == null ? null : Math.round((u.now - u.was) * SPAN); u.s = u.sec.length >= 3 ? avg(u.sec.slice(-SPAN)) : null; u.easy = easy[u.k] || 0; u.few = u.n < FEW; });
    var some = units.filter(function (u) { return !u.few; }), grew = some.filter(function (u) { return u.up != null && u.up >= 2; }).sort(function (a, b) { return b.up - a.up; })[0] || null;
    return {
      n: n, ok: ok, os: os, taught: Object.keys(TA).map(function (k) { return { name: k, n: TA[k] }; }).sort(function (a, b) { return b.n - a.n; }), d: tot.d, x: tot.x, days: ds.length, units: units.slice().sort(function (a, b) { return a.few - b.few || a.now - b.now || b.n - a.n; }),
      powers: GROUP.filter(function (g) { return P[g.id]; }).map(function (g) { var l = P[g.id]; return { id: g.id, name: g.name, n: l.length, v: l.length >= FEW ? rate(l.slice(-20)) : null }; }),
      weak: some.filter(function (u) { return u.now < 0.8 && u !== grew; }).sort(function (a, b) { return a.now - b.now; })[0] || null,
      grew: grew,
      good: some.filter(function (u) { return u.now >= 0.9; }).sort(function (a, b) { return b.n - a.n; })[0] || null,
      again: Object.keys(A).map(function (k) { return A[k]; }).filter(function (a) { return a.miss >= 2 && !a.last; }).sort(function (a, b) { return b.miss - a.miss || (a.day < b.day ? 1 : -1); }),
      // 12回以上あって、選べる時の8割以上で選んでいる物だけ（まちがいの選択肢は3つ（12-28 より前の記録は2つ）で、種類がちがう問題だけを数える。くせが無ければ 半分より少ない）
      habits: Object.keys(S).map(function (k) { var y = S[k]; return { name: TAX[k].name, tip: TAX[k].tip, n: y.n, pick: y.pick }; }).filter(function (y) { return y.n >= 12 && y.pick / y.n >= 0.8; }).sort(function (a, b) { return b.pick - a.pick; })
    };
  }
  var X = { make: make, slip: slip, GROUP: GROUP };
  if (typeof module !== 'undefined') module.exports = X; else root.Bunseki = X;
})(this);
