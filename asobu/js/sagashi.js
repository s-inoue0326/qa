// 苦手さがし（2026-12-27、本人依頼）。宿題を進める合間に、ほかの単元の問題を少しだけはさみ、得意・苦手を見つける決まり。計算だけで、画面・保存には触らない。数字は rules.json の learn.sagashi
// 出すのは、①1問でも外れて、調べている途中の単元 ②前に外した所の、1つ手前 ③まだほとんど解いていない単元、の順。いま習っている段と、その先は出さない（できなくて当たり前なので）
// 1問では決めない。最近 V.need 問・V.days 日分そろって、外れが V.weak 問以上で「苦手」、V.weak の半分以下なら「だいじょうぶ」。ふだんの問題の記録も合わせて見る（usual）
// おまけの外れは、「前にまちがえた問題」や出し直しには入れない（次の日の「今日の問題」を増やさないため）。段の上げ下げにも入れない（r.probe）
// s.sg = { d: 日, n: 今日はさんだ数, t: 前にはさんでからの宿題の数, bad: 続けて外れた数, x: 今日はさんで外れた数, u: 今日はさんだ単元, wd: 今日 苦手を確かめた, all: 全部の数, l: { 'ma|5': [[日の番号, 1か0], …] } }
// 苦手と分かった単元は、次の日から、戦いのおさらいで先に選ぶ（算数は g.wk、ほかの教科は s.sub[教科].wk。どちらも { 段: 分かった日 }）
(function (root) {
  'use strict';
  function sum(l) { return l.reduce(function (x, y) { return x + y; }, 0); }
  function make(R, C, T, no) {
    var V = R.learn.sagashi, N = {};
    function box(s, day) { var o = s.sg = s.sg || { l: {} }; if (o.d !== day) { o.d = day; o.n = o.t = o.bad = o.x = 0; o.u = []; delete o.wd; units(s).forEach(function (k) { mark(s, k, day); }); } return o; }
    // 宿題を1問終えるごとに呼ぶ。次に1問はさんでよいか。left＝宿題の残り（最後の1問の前には出さない。「これで最後」が2回出るため）。外れた直後・続けて外れている日・はさんだ問題で外れが続いた日は出さない
    N.turn = function (s, day, right, left) {
      var o = box(s, day); o.t++; o.bad = right ? 0 : o.bad + 1; if (o.bad >= V.stop) o.x = V.stop;   // 宿題で続けて外れた＝疲れているか、難しい。今日はもう足さない
      return right && left > 1 && o.n < V.max && o.x < V.stop && o.t >= (o.n ? V.every : V.first);
    };
    // 出すと決めた時に呼ぶ（やめて開き直しても、もう一度は出ない）
    N.give = function (s, day, k) { var o = box(s, day); o.n++; o.t = 0; o.all = (o.all || 0) + 1; if (k) { if (N.state(s, k) === 'weak') o.wd = 1; o.u.push(k); } };
    // 結果。good＝1回目に自分で合った。skip＝どちらとも言えない（ヒントを見て合った・読まずに押したような早いまちがい）ので、数に入れない
    N.done = function (s, b, id, good, day, skip) {
      var o = box(s, day), k = b + '|' + id, l = o.l[k] = o.l[k] || []; if (!good) o.x++; if (!skip) { l.push([no(day), good ? 1 : 0]); if (l.length > V.keep) l.shift(); } if (!l.length) delete o.l[k];
      mark(s, k, day);
    };
    // ふだんの問題も入れた最近の正誤だけで言えるか：-1＝苦手（V.many 問以上・2日以上で、正解が V.low 以下）、1＝だいじょうぶ（V.sure 問以上で、正解が V.high 以上）、0＝言えない
    function usual(s, k) {
      var a = k.split('|'), z, l, two; if (a[0] === 'ma') { z = s.hero.st[a[1]]; if (!z) return 0; l = z.last; two = z.days.length >= V.days; } else { z = (s.subSt || {})[a[1]]; if (!z) return 0; l = z.l || []; two = !!z.f && !!s.sg && z.f < s.sg.d; }
      return l.length >= V.sure && sum(l) >= l.length * V.high ? 1 : two && l.length >= V.many && sum(l) <= l.length * V.low ? -1 : 0;
    }
    // 調べる単元の一覧（算数の、始めた所の少し前からの段と、出している教科の、いまの段より前）。学年や始める所を変えて外に出た単元は、親の画面にも出さない
    function units(s) { var g = s.hero, now = g.now || T.top(g), r = T.seenAll(g).filter(function (k) { return k !== now && T.within(g, k); }).map(function (k) { return 'ma|' + k; }); C.subOn(s).forEach(function (b) { C.subIds(b).slice(0, s.sub[b].at).forEach(function (id) { r.push(b + '|' + id); }); }); return r; }
    function mark(s, k, day) { var a = k.split('|'), w = a[0] === 'ma' ? s.hero : s.sub && s.sub[a[0]]; if (!w) return; if (N.state(s, k) === 'weak') { w.wk = w.wk || {}; w.wk[a[1]] = w.wk[a[1]] || day; } else if (w.wk) delete w.wk[a[1]]; }
    // 'weak' 苦手・'ok' だいじょうぶ・'mid' どちらとも言えない・'yet' まだ数問たりない
    N.state = function (s, k) {
      var u = usual(s, k), l = ((s.sg && s.sg.l[k]) || []).slice(-V.need), d = l.map(function (x) { return x[0]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), bad = l.filter(function (x) { return !x[1]; }).length;
      if (u) return u < 0 ? 'weak' : 'ok'; if (l.length < V.need || d.length < V.days) return 'yet';
      return bad >= V.weak ? 'weak' : bad * 2 <= V.weak ? 'ok' : 'mid';
    };
    // はさむ問題の単元を、よい順にならべる。[{ b, id }]
    N.pick = function (s, day, rand) {
      var g = s.hero, o = box(s, day), n = no(day), L = [], ms = {}, U = units(s); g.miss.forEach(function (m) { var e = R.learn.easier[+m.split('|')[0]]; if (e) ms['ma|' + e] = 1; });
      C.subOn(s).forEach(function (b) { var l = C.subIds(b); s.sub[b].miss.forEach(function (m) { var i = l.indexOf(m.split('|')[0]); if (i > 0) ms[b + '|' + l[i - 1]] = 1; }); });
      U.forEach(function (k, i) {
        var a = k.split('|'), h = o.l[k] || [], gap = h.length ? n - h[h.length - 1][0] : 99, st = N.state(s, k), z = a[0] === 'ma' ? g.st[a[1]] : (s.subSt || {})[a[1]], cnt = z ? z.n : 0; if (o.u.indexOf(k) >= 0 || gap < V.gap || a[0] === 'ma' && T.skip(g, +a[1], day)) return;
        var p = st === 'weak' ? (gap >= V.again && !o.wd ? 3 : 0) : st === 'ok' ? 0 : st === 'mid' ? (gap >= V.again ? 2 : 0) : h.some(function (x) { return !x[1]; }) ? 4 : h.length ? 0.5 : ms[k] ? 3 : cnt < V.few ? 2 : 1;   // 1問でも外れた単元は続けて確かめ、合った単元は後回しにして広く見る。   // mid＝最近の数問が入れかわるまで、間をあけて確かめる
        var same = U.filter(function (x) { return x.split('|')[0] === a[0]; }); if (p) L.push({ b: a[0], id: a[1], p: p + (same.indexOf(k) + 1) / same.length * 0.5 + rand() * 0.4 - (a[0] === o.b ? 0.9 : 0) });   // いまの所に近い単元と、前にはさんだのと違う教科を先に
      });
      return L.sort(function (a, b) { return b.p - a.p; }).map(function (x) { return { b: x.b, id: x.id }; });
    };
    // はさむ問題を1つ作る。{ b, id, x }。fit＝画面に出せる長さか。作れない単元はとばして、次の単元で作る。無ければ null
    N.make = function (s, day, rand, fit) {
      var l = N.pick(s, day, rand), seen = s.subDay && s.subDay.d === day ? s.subDay.k : {};
      for (var j = 0; j < l.length; j++) for (var i = 0, p = l[j]; i < 40; i++) { var x = p.b === 'ma' ? C.maMake(s, +p.id, rand, day, true).x : C.Kyouka.make(p.id, rand); if (fit(x) && !seen[x.k]) { p.x = x; s.sg.b = p.b; return p; } }
      return null;
    };
    // 親の画面用。苦手と分かった単元（外れの割合が多い順。of 問のうち ok 問 正解）と、調べた数
    N.list = function (s) {
      var o = s.sg || { l: {} }, r = { weak: [], ok: 0, yet: 0, n: o.all || 0 }; if (!s.hero) return r;
      units(s).forEach(function (k) { var st = N.state(s, k), a = k.split('|'), h = usual(s, k) < 0 ? a[0] === 'ma' ? s.hero.st[a[1]].last : s.subSt[a[1]].l : (o.l[k] || []).slice(-V.need).map(function (x) { return x[1]; }); if (st === 'weak') r.weak.push({ b: a[0], id: a[1], of: h.length, ok: sum(h) }); else if (o.l[k]) { if (st === 'ok') r.ok++; else r.yet++; } });
      r.weak.sort(function (x, y) { return x.ok / x.of - y.ok / y.of; }); return r;
    };
    // おさらいで先に選ぶ段。昨日までに苦手と分かった物だけ
    N.first = function (w, day) { return Object.keys(w.wk || {}).filter(function (k) { return w.wk[k] < day; }); };
    return N;
  }
  var X = { make: make };
  if (typeof module !== 'undefined') module.exports = X; else root.Sagashi = X;
})(typeof window === 'undefined' ? globalThis : window);
