// ピタッと ゴルフの決まり（数の線のコース・目標の数・残りの長さ・判定）。画面を知らない。数はここだけで変える
(function (root) {
  'use strict';
  //  数は全部「きざみ」の何こ分かの整数で持つ。hole＝{ N: 右はし, t: 目標, kind, unit: きざみの大きさ, den: 分母, tools: [[ボタンの字, 何こ分]…], big: 太い目もりの間隔, marks: ねらう時も目もりを出すか }
  //  コース：int は 1こ分＝unit、man は 1こ分＝1万、dec は 1こ分＝unit、frac は 1こ分＝1/den
  var I = function (max, unit, tools, big, o) { return Object.assign({ kind: 'int', N: max / unit, unit: unit, tools: tools.map(function (v) { return ['' + v, v / unit]; }), big: big / unit }, o || {}); };
  var COURSE = {
    k: [[I(10, 1, [1], 5, { marks: 2 })], [I(10, 1, [1], 5, { marks: 2 })], [I(10, 1, [1], 5, { marks: 2 })]],
    a: [[I(10, 1, [1], 5, { marks: 1 })], [I(20, 1, [5, 1], 5)], [I(100, 10, [10], 50)]],
    b: [[I(100, 1, [10, 1], 10)], [I(1000, 100, [100], 500)], [I(1000, 10, [100, 10], 100)]],
    c: [[I(1000, 10, [100, 10], 100), I(10000, 100, [1000, 100], 1000)], [{ kind: 'dec', N: 30, unit: 0.1, tools: [['1', 10], ['0.1', 1]], big: 10 }], [{ kind: 'frac', dens: [5, 6, 8, 10], whole: 1 }]],
    d: [[{ kind: 'man', N: 100, unit: 1, tools: [['10万', 10], ['1万', 1]], big: 10 }], [{ kind: 'dec', N: 100, unit: 0.01, tools: [['0.1', 10], ['0.01', 1]], big: 10 }], [{ kind: 'frac', dens: [3, 4, 5, 6], whole: 2 }]]
  }, HOLES = 6, NEAR = 0.1, SUCK = 0.02;
  // 2回目の目標は 前から1割あまり はなすだけ（いつも反対の半分に出すと、数を見ずに打てる）
  // 同じ長さのコースを2回つづける（1回目の答え合わせを、2回目のねらいに使えるように）。i＝その人の何ホール目か、prev＝前の目標
  function make(lv, i, prev, rnd) {
    rnd = rnd || Math.random; var l = COURSE[lv][Math.floor(i / 2) % 3], same = i % 2 === 1 && prev, c = same ? prev : l[Math.floor(rnd() * l.length)], h = {}, k = 0; Object.keys(c).forEach(function (n) { h[n] = c[n]; });
    if (c.kind === 'frac') { do { h.den = h.dens[Math.floor(rnd() * h.dens.length)]; } while (same && h.den === prev.den); h.N = h.den * h.whole; h.unit = 1 / h.den; h.tools = [['1/' + h.den, 1]]; h.big = h.den; }
    do { h.t = 1 + Math.floor(rnd() * (h.N - 1)); } while (k++ < 200 && (h.N > 12 && (h.t < h.N * 0.06 || h.t > h.N * 0.94) || h.kind === 'frac' && h.t % h.den === 0 || h.N >= 30 && h.t % h.big === 0 && h.t !== h.N / 2 || same && Math.abs(h.t / h.N - prev.t / prev.N) < 0.12));
    h.show = c.marks > i % 2; h.i = i; return h;
  }
  // 5・6さい：ねらう所は無く、玉から旗まで（いつも右向き）の数を数えるだけ。旗は はじめは 2つ先、だんだん遠く
  var FAR = [2, 3, 3, 4, 4, 5];
  function easy(i, rnd) { rnd = rnd || Math.random; var h = make('k', 0, null, rnd), d = FAR[Math.min(i, 5)], a = i < 2 ? 1 : 1 + Math.floor(rnd() * (9 - d)); h.at = a; h.t = a + d; h.show = true; h.i = i; return h; }
  function fmt(h, u) { return h.kind === 'frac' ? u % h.den ? u + '/' + h.den : String(u / h.den) : h.kind === 'man' ? u ? u + '万' : '0' : h.kind === 'dec' ? String(Math.round(u * h.unit * 100) / 100) : String(u * h.unit); }
  // 1打目：x＝0〜1（コースのどこか）→ 止まる場所。穴のすぐ近くなら すいこまれる
  function shot(h, x) { var u = Math.max(0, Math.min(h.N, Math.round(x * h.N))); if (Math.abs(x * h.N - h.t) <= h.N * SUCK) u = h.t; return { at: u, in: u === h.t, near: Math.abs(u - h.t) <= h.N * NEAR + 1e-9, d: Math.abs(u - h.t) / h.N }; }
  // 2打目から：いまの場所から 穴の向きへ v だけ進む。コースの外へ出たら 海（元の場所にもどる）
  function putt(h, at, v) { var to = at + (h.t > at ? v : -v), out = to < 0 || to > h.N; return { to: to, out: out, in: to === h.t }; }
  root.GolfCore = { make: make, easy: easy, fmt: fmt, shot: shot, putt: putt, COURSE: COURSE, HOLES: HOLES, NEAR: NEAR };
})(typeof window === 'undefined' ? globalThis : window);
