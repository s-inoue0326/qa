// 苦手さがし（2026-12-27、本人依頼）。宿題を進める合間に、ほかの単元の問題を少しだけはさみ、得意・苦手を見つける決まり。計算だけで、画面・保存には触らない。数字は rules.json の learn.sagashi
// 出すのは、①外れた事がある所の確かめ ②前に外した所の、1つ手前 ③まだほとんど解いていない所、の順。いまの段より先は出さない
// 1問では決めない。V.need 問・V.days 日分そろってから、外れが V.weak 問以上で「苦手」、全部合えば「だいじょうぶ」。後でまた V.need 問続けて合えば「苦手」は消える
// s.sg = { d: 日, n: 今日はさんだ数, t: 前にはさんでからの宿題の数, bad: 続けて外れた数, x: 今日はさんで外れた数, l: { 'ma|5': [[日の番号, 1か0], …] } }
// 苦手と分かった所は、次の日から、おさらいで先に選ぶ（算数は g.wk、ほかの教科は s.sub[教科].wk。どちらも { 段: 分かった日 }）
(function (root) {
  'use strict';
  function make(R, C, T, no) {
    var V = R.learn.sagashi, N = {};
    function box(s, day) { var o = s.sg = s.sg || { l: {} }; if (o.d !== day) { o.d = day; o.n = o.t = o.bad = o.x = 0; if (s.sub) units(s).forEach(function (k) { mark(s, k, day); }); } return o; }
    // 宿題を1問終えるごとに呼ぶ。次に1問はさんでよいか。left＝宿題の残り。外れた直後・続けて外れている日・はさんだ問題で外れが続いた日は出さない
    N.turn = function (s, day, right, left) {
      var o = box(s, day); o.t++; o.bad = right ? 0 : o.bad + 1; if (o.bad >= V.stop) o.x = V.stop;   // 宿題で続けて外れた＝疲れているか、難しい。今日はもう足さない
      return right && left > 0 && o.n < V.max && o.x < V.stop && o.t >= (o.n ? V.every : V.first);
    };
    // 出すと決めた時に呼ぶ（やめて開き直しても、もう一度は出ない）
    N.give = function (s, day) { var o = box(s, day); o.n++; o.t = 0; };
    // 結果。hasty＝読まずに押したような早いまちがいは、苦手の数に入れない
    N.done = function (s, b, id, good, day, hasty) {
      var o = box(s, day), k = b + '|' + id, l = o.l[k] = o.l[k] || []; if (!good) o.x++; if (good || !hasty) { l.push([no(day), good ? 1 : 0]); if (l.length > V.keep) l.shift(); } if (!l.length) delete o.l[k];
      mark(s, k, day);
    };
    // ふだんの問題（戦い・宿題の復習）の記録だけで、もう苦手と言えるか：最近10問までで V.many 問以上あり、正解が V.low 以下。いま習っている段は、できなくて当たり前なので入れない
    function usual(s, k) {
      var a = k.split('|'), g = s.hero, l; if (a[0] === 'ma') { if (+a[1] === T.top(g) || !T.within(g, +a[1]) && T.past(g).indexOf(+a[1]) < 0 || (g.st[a[1]] || { days: [] }).days.length < V.days) return false; l = g.st[a[1]].last; } else { var z = (s.subSt || {})[a[1]] || {}, v = s.sub[a[0]] || {}; if (C.subIds(a[0]).indexOf(a[1]) >= v.at) return false; l = z.l || []; }
      return l.length >= V.many && l.reduce(function (x, y) { return x + y; }, 0) <= l.length * V.low;
    }
    // 調べる単元の一覧（算数の近い段と、出している教科の、いまの所まで）
    function units(s) { var r = T.past(s.hero).map(function (k) { return 'ma|' + k; }); C.subOn(s).forEach(function (b) { C.subIds(b).slice(0, s.sub[b].at + 1).forEach(function (id) { r.push(b + '|' + id); }); }); return r; }
    function mark(s, k, day) { var a = k.split('|'), w = a[0] === 'ma' ? s.hero : s.sub[a[0]], st = N.state(s, k); if (st === 'weak') { w.wk = w.wk || {}; w.wk[a[1]] = w.wk[a[1]] || day; } else if (st === 'ok' && w.wk) delete w.wk[a[1]]; }
    // 'weak' 苦手・'ok' だいじょうぶ・'mid' どちらとも言えない・'yet' まだ数問たりない
    N.state = function (s, k) {
      var l = ((s.sg && s.sg.l[k]) || []).slice(-V.need), d = l.map(function (x) { return x[0]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), bad = l.filter(function (x) { return !x[1]; }).length;
      if (l.length < V.need || d.length < V.days) return usual(s, k) ? 'weak' : 'yet';
      return bad >= V.weak ? 'weak' : bad ? 'mid' : 'ok';
    };
    // はさむ問題の単元を1つ選ぶ。{ b, id }。無ければ null
    N.pick = function (s, day, rand) {
      var g = s.hero, o = box(s, day), n = no(day), L = [];
      function add(b, id, last, miss, ok) {      // last＝その単元の最近の正誤（ふだんの問題も入る）、miss＝1つ先の単元を外している、ok＝できるようになった単元
        var k = b + '|' + id, h = o.l[k] || [], z = h[h.length - 1], st = N.state(s, k), gap = z ? n - z[0] : 99; if (z && gap < 1) return;
        var p = st === 'weak' ? (gap >= V.again ? 3 : 0) : st === 'ok' ? 0 : h.some(function (x) { return !x[1]; }) ? 5 : h.length ? 4 : ok ? 0 : miss ? 3 : last.length < V.few ? 2 : last.filter(function (x) { return !x; }).length * 2 >= last.length ? 2 : 0;
        if (p) L.push({ b: b, id: id, p: p + rand() * 0.9 });
      }
      var ms = {}; g.miss.forEach(function (m) { var e = R.learn.easier[+m.split('|')[0]]; if (e) ms[e] = 1; });
      T.past(g).forEach(function (k) { if (T.skip(g, k, day) || !T.within(g, k)) return; add('ma', k, (g.st[k] || { last: [] }).last, ms[k], !!g.st[k] && T.mastered(g, k)); });
      C.subOn(s).forEach(function (b) {
        var v = s.sub[b], l = C.subIds(b); l.slice(0, v.at + 1).forEach(function (id, i) { var z = (s.subSt || {})[id] || {}; add(b, id, z.l || [], v.miss.some(function (m) { return m.split('|')[0] === l[i + 1]; }), false); });
      });
      // 前にはさんだのと違う教科を先に
      L.forEach(function (x) { if (x.b === o.b) x.p -= 0.9; }); L.sort(function (a, b) { return b.p - a.p; }); return L[0] ? { b: L[0].b, id: L[0].id } : null;
    };
    // はさむ問題を1つ作る。{ b, id, x }。fit＝画面に出せる長さか
    N.make = function (s, day, rand, fit) {
      var p = N.pick(s, day, rand), i, x, seen; if (!p) return null; seen = s.subDay && s.subDay.d === day ? s.subDay.k : {};
      if (p.b === 'ma') { p.x = C.maMake(s, p.id, rand, day, true).x; s.sg.b = p.b; return p; }
      for (i = 0; i < 40; i++) { x = C.Kyouka.make(p.id, rand); if (fit(x) && !seen[x.k]) { p.x = x; s.sg.b = p.b; return p; } } return null;
    };
    // 親の画面用。苦手と分かった所と、調べている途中の数
    N.list = function (s) {
      var l = s.sg && s.sg.l || {}, r = { weak: [], ok: 0, yet: 0, n: 0 }, ks = Object.keys(l); if (s.sub) units(s).forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); });
      ks.forEach(function (k) { var st = N.state(s, k), a = k.split('|'), h = (l[k] || []).slice(-V.need).map(function (x) { return x[1]; }); r.n += (l[k] || []).length; if (st === 'weak') { if (h.length < V.need) h = a[0] === 'ma' ? s.hero.st[a[1]].last : s.subSt[a[1]].l; r.weak.push({ b: a[0], id: a[1], n: h.length, bad: h.filter(function (x) { return !x; }).length }); } else if (st === 'ok') r.ok++; else if (l[k]) r.yet++; });
      return r;
    };
    // おさらいで先に選ぶ段。昨日までに苦手と分かった物だけ
    N.first = function (w, day) { return Object.keys(w.wk || {}).filter(function (k) { return w.wk[k] < day; }); };
    return N;
  }
  var X = { make: make };
  if (typeof module !== 'undefined') module.exports = X; else root.Sagashi = X;
})(typeof window === 'undefined' ? globalThis : window);
