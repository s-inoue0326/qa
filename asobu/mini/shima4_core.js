// うみの島の問題（画面を知らない）。段 lv＝k はじめて（計算なし）／a〜d 1〜4年
(function (root) {
  'use strict';
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = r(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  var LV = ['k', 'a', 'b', 'c', 'd'], DIR = { u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] };

  // ---- あみだの 水の道：横の橋を かけて、アヒルを 同じ色の家へ。{ w たての道の数, h 横の段の数, duck [道ごとの色。−1＝いない], home [道ごとの色。−1＝なし], fix [動かせない橋], n いちばん少ない橋の数 }。
  //  橋の番号 s＝段×(w−1)＋左の道。同じ段で となりあう橋は 同時に かけられない（かけると となりが はずれる） ----
  var AMI = { k: [3, 2, 1, 1, 2, 0], a: [3, 3, 3, 2, 3, 0], b: [4, 3, 4, 3, 4, 0], c: [4, 4, 4, 4, 6, 0], d: [4, 4, 4, 3, 5, 2] };
  function lane(o, on, i) { var l = [i], k = o.w - 1; for (var y = 0; y < o.h; y++) { if (i < k && on[y * k + i]) i++; else if (i > 0 && on[y * k + i - 1]) i--; l.push(i); } return l; }   // 段ごとに どの道にいるか
  function arrive(o, on) { return o.duck.map(function (c, i) { return c < 0 ? -1 : lane(o, on, i)[o.h]; }); }
  function good(o, on) { return arrive(o, on).every(function (e, i) { return e < 0 || o.home[e] === o.duck[i]; }); }
  function kake(o, on, s) { if (o.fix.indexOf(s) >= 0) return on; on = on.slice(); if (on[s]) { on[s] = 0; return on; } var k = o.w - 1, c = s % k, nb = []; if (c > 0) nb.push(s - 1); if (c < k - 1) nb.push(s + 1); if (nb.some(function (j) { return on[j] && o.fix.indexOf(j) >= 0; })) return on; nb.forEach(function (j) { on[j] = 0; }); on[s] = 1; return on; }
  function start(o) { var on = []; for (var i = 0; i < o.h * (o.w - 1); i++) on.push(o.fix.indexOf(i) >= 0 ? 1 : 0); return on; }
  // いちばん少ない橋で できる かけ方（無ければ null）
  function amiSolve(o) { var k = o.w - 1, pat = [], best = null, bn = 99, i; for (i = 0; i < 1 << k; i++) if (!(i & i << 1)) pat.push(i); (function go(y, on, n) { if (n >= bn) return; if (y === o.h) { if (good(o, on)) { best = on; bn = n; } return; } pat.forEach(function (m) { var l = [], c = 0; for (var j = 0; j < k; j++) { l.push(m >> j & 1); var f = o.fix.indexOf(y * k + j) >= 0; if (f && !l[j]) return; if (l[j] && !f) c++; } go(y + 1, on.concat(l), n + c); }); })(0, [], 0); return best && { on: best, n: bn }; }
  function amida(lv) { var q = AMI[lv]; for (;;) { var o = { w: q[0], h: q[1], duck: [], home: [], fix: [] }, i, all = []; for (i = 0; i < o.w; i++) all.push(i); if (q[2] === 1) { o.duck = [-1, -1, -1]; o.home = [-1, -1, -1]; o.duck[r(0, 2)] = 0; o.home[r(0, 2)] = 0; } else { o.duck = mix(all); o.home = mix(all); } while (o.fix.length < q[5]) { var s = r(0, o.h * (o.w - 1) - 1); if (o.fix.every(function (f) { return Math.floor(f / (o.w - 1)) !== Math.floor(s / (o.w - 1)); })) o.fix.push(s); } var a = amiSolve(o); if (!a || a.n < q[3] || a.n > q[4]) continue; o.n = a.n; return o; } }

  // ---- かがみの 光：左から来る光を、鏡を回して 宝石へ。{ s 光の段, m [[x, y], …] 鏡, k [はじめの向き 0＝／ 1＝＼], g [宝石], b [岩], n いちばん少ない回す回数 }。光は 宝石を 通りぬける ----
  var N = 5, KAG = { k: [2, 2, 1, 0, 1, 2], a: [3, 2, 1, 1, 1, 3], b: [4, 3, 1, 2, 2, 4], c: [5, 3, 2, 2, 2, 4], d: [6, 4, 2, 3, 3, 5] }, REF = [{ r: 'u', u: 'r', l: 'd', d: 'l' }, { r: 'd', d: 'r', l: 'u', u: 'l' }];
  function idx(l, x, y) { for (var i = 0; i < l.length; i++) if (l[i][0] === x && l[i][1] === y) return i; return -1; }
  // 光の道：pt 曲がる所（はじめと終わりも）、hit 当たった宝石、turn 曲がった数
  function trace(o, k) { var x = -1, y = o.s, d = 'r', pt = [[x, y]], hit = [], turn = 0, stop = false; for (var n = 0; n < 80; n++) { x += DIR[d][0]; y += DIR[d][1]; if (x < 0 || y < 0 || x >= N || y >= N) break; if (idx(o.b, x, y) >= 0) { stop = true; break; } var g = idx(o.g, x, y), m = idx(o.m, x, y); if (g >= 0 && hit.indexOf(g) < 0) hit.push(g); if (m >= 0) { pt.push([x, y]); d = REF[k[m]][d]; turn++; } } pt.push(stop ? [x - DIR[d][0] * 0.5, y - DIR[d][1] * 0.5] : [x - DIR[d][0] * 0.4, y - DIR[d][1] * 0.4]); return { pt: pt, hit: hit, turn: turn, ok: hit.length === o.g.length }; }
  // いまの向きから、いちばん少なく回す 鏡の番号
  function kagSolve(o, k) { var best = null; for (var b = 0; b < 1 << o.m.length; b++) { var l = [], t = k.map(function (v, i) { if (b >> i & 1) { l.push(i); return 1 - v; } return v; }); if ((!best || l.length < best.length) && trace(o, t).ok) best = l; } return best; }
  function kagami(lv) { var q = KAG[lv]; for (;;) { var o = { s: r(0, N - 1), m: [], k: [], g: [], b: [] }, used = {}, cell = function (l, n) { while (l.length < n) { var c = [r(0, N - 1), r(0, N - 1)]; if (!used[c]) { used[c] = 1; l.push(c); } } }; cell(o.m, q[0]); cell(o.g, q[2]); cell(o.b, q[3]); o.k = o.m.map(function () { return r(0, 1); }); var a = kagSolve(o, o.k); if (!a || a.length < q[4] || a.length > q[5]) continue; var e = o.k.slice(); a.forEach(function (i) { e[i] = 1 - e[i]; }); if (trace(o, e).turn < q[1]) continue; o.n = a.length; return o; } }

  // ---- 宝の地図：広場は T×T。x 左から・y 手前から（0〜）。3つ。{ l: [{ s はたの ます（なければ null）, g 宝の ます, t 札の言葉 }] }。k は 絵の地図を見る ----
  var T = 6, KT = 4;
  function leg(d, n, m) { return ({ r: '右《みぎ》へ ', l: '左《ひだり》へ ', u: 'おくへ ', d: '手前《てまえ》へ ' }[d]) + n + (m || ''); }
  function takara1(lv) {
    var n = lv === 'k' ? KT : T, g = [r(0, n - 1), r(0, n - 1)]; if (lv === 'k') return { s: null, g: g, t: '' }; if (lv === 'd') return { s: null, g: g, t: 'よこ ' + (g[0] + 1) + '、たて ' + (g[1] + 1) };
    for (;;) { var s = [r(0, n - 1), r(0, n - 1)], dx, dy; g = [r(0, n - 1), r(0, n - 1)]; dx = g[0] - s[0]; dy = g[1] - s[1]; if (!dx || !dy) continue; var X = dx > 0 ? 'r' : 'l', Y = dy > 0 ? 'u' : 'd', ax = Math.abs(dx), ay = Math.abs(dy);
      if (lv === 'a') { if (dx < 0 && dy < 0 || ax + ay < 3) continue; return { s: s, g: g, t: leg(X, ax) + '、' + leg(Y, ay) }; }
      if (lv === 'b') { var e = r(1, 2), mx = g[0] + (dx > 0 ? e : -e); if (mx < 0 || mx >= n) continue; return { s: s, g: g, t: leg(X, ax + e) + '、' + leg(Y, ay) + '、' + leg(X === 'r' ? 'l' : 'r', e) }; }
      if (ax + ay < 3) continue; return { s: s, g: g, t: (dx > 0 ? '東《ひがし》' : '西《にし》') + 'へ ' + ax * 10 + 'm、' + (dy > 0 ? '北《きた》' : '南《みなみ》') + 'へ ' + ay * 10 + 'm' }; }
  }
  function takara(lv) { var l = []; while (l.length < 3) { var q = takara1(lv); if (l.every(function (o) { return o.g + '' !== q.g + ''; })) l.push(q); } return { n: lv === 'k' ? KT : T, l: l }; }

  // ---- 貝の なかま さがし：2つ開けて なかまなら 開いたまま。{ sum あわせた数（k は 0＝同じ しるし）, c [{ s 札, p なかまの番号 }] } ----
  var MARK = ['●', '▲', '■', '★', '◆'], KAI = { k: [3, 0], a: [4, 10], b: [4, 100], c: [5, 1000], d: [5, 1] };
  function kai(lv) { var q = KAI[lv], n = q[0], l = [], used = {}, i, v; if (!q[1]) mix(MARK).slice(0, n).forEach(function (m, i) { l.push({ s: m, p: i }, { s: m, p: i }); }); else for (i = 0; i < n;) { v = lv === 'a' ? r(1, 5) : lv === 'b' ? (i ? r(2, 9) * 5 : r(1, 4) * 10) : lv === 'c' ? r(2, 9) * 50 : r(5, 49); if (used[v]) continue; used[v] = 1; var w = lv === 'd' ? [v / 100, (100 - v) / 100] : [v, q[1] - v]; l.push({ s: String(w[0]), p: i }, { s: String(w[1]), p: i }); i++; } return { sum: q[1], c: mix(l) }; }

  function make(lv, id) { return id === 'amida' ? amida(lv) : id === 'kagami' ? kagami(lv) : id === 'takara' ? takara(lv) : kai(lv); }
  root.Shima4Core = { LV: LV, N: N, DIR: DIR, MARK: MARK, make: make, lane: lane, arrive: arrive, good: good, kake: kake, start: start, amiSolve: amiSolve, trace: trace, kagSolve: kagSolve };
})(typeof window === 'undefined' ? globalThis : window);
