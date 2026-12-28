// 姿勢と目の見守りの計算（js/shisei.js）。node asobu/test/shisei.js
var S = require('../js/shisei.js'), K = require('../data/rules.json').karada, bad = 0;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var RAD = Math.PI / 180;
// 回す行列から逆に beta・gamma を作り、もとの角度に戻るかを見る。tilt＝机から起こした角度、roll＝右回り、turn＝縦0・横（左回し90／右回し-90）・逆さ180
function bg(tilt, roll, turn) {                  // 画面から見た「上」の向き → 縦向きの軸 → W3C の beta・gamma
  var q = (roll - turn) * RAD, t = tilt * RAD, u = [-Math.sin(q) * Math.sin(t), Math.cos(q) * Math.sin(t), Math.cos(t)];
  // u ＝ (−sinγcosβ, sinβ, cosγcosβ)、γ は −90〜90、β は −180〜180
  var g = Math.atan(-u[0] / (u[2] || 1e-12)), c = Math.abs(Math.cos(g)) > 1e-9 ? u[2] / Math.cos(g) : -u[0] / Math.sin(g); return [Math.atan2(u[1], c) / RAD, g / RAD];
}
var off = 0; [0, 90, -90, 180].forEach(function (turn) { [5, 15, 30, 45, 70, 89].forEach(function (t) { [-60, -30, -10, 0, 10, 30, 60].forEach(function (r) { var a = bg(t, r, turn), p = S.pose(S.up(a[0], a[1]), Math.abs(turn) === 90); if (Math.abs(p.tilt - t) > 0.01 || Math.abs(p.roll - r) > 0.01) { off++; console.log('ちがう', turn, t, r, a, p); } }); }); });
is('どの向きで持っても、角度がもどる（168通り）', off, 0);
is('仕様書の例：平らに置く・立てる・右回りに90度', [[0, 0], [90, 0]].map(function (a) { var p = S.pose(S.up(a[0], a[1]), false); return Math.round(p.tilt); }), [0, 90]);
function j(t, r) { return S.judge({ tilt: t, roll: r }, K); }
is('見分け', [j(0, 0), j(8, 70), j(15, 0), j(20, 50), j(34, 0), j(34, 15), j(34, 25), j(80, -40), j(130, 0)], ['flat', 'flat', '', 'ok', 'ok', '', 'side', 'side', '']);
var r = {}, i; for (i = 0; i < K.sideSec - 1; i++) S.run(r, 'side', 1, K); var z = S.fresh({}, '2026-01-01'), T = 1e12; is('30秒たつまでは出さない', S.due(z, r, 'side', T, K), ''); S.run(r, 'side', 1, K); is('30秒で出す', S.due(z, r, 'side', T, K), 'side'); is('今よい姿勢なら出さない', S.due(z, r, 'ok', T, K), ''); is('平らは、ここでは知らせない（neka.js が止める）', S.due(z, { flat: 60, side: 30 }, 'flat', T, K), '');
for (i = 0; i < 10; i++) S.run(r, 'ok', 1, K); is('よくなると、早く減る', r.side, K.sideSec - 20); r = { flat: 60, side: 30 };
S.shown(z, T, true); is('直った後も、10分は出さない', [S.due(z, r, 'side', T + 9.9 * 6e4, K), S.due(z, r, 'side', T + 10 * 6e4, K)], ['', 'side']); S.shown(z, T, false); is('直らなかったら、20分あける', [S.due(z, r, 'side', T + 19 * 6e4, K), S.due(z, r, 'side', T + 20 * 6e4, K)], ['', 'side']);
var s = {}, n = 0; z = S.fresh(s, '2026-01-02'); r = {}; for (i = 0; i < 6 * 3600; i++) { S.run(r, 'side', 1, K); if (S.due(z, r, 'side', T + i * 1000, K)) { n++; S.shown(z, T + i * 1000, false); r = {}; } } is('ずっと傾いていても、6時間で5回まで', n <= K.max && n >= 3, true);
var e = S.fresh({}, '2026-01-03'); for (i = 0; i <= 1799; i++) S.look(e, T + i * 1000, K); is('29分59秒', S.eyeDue(e, K), false); S.look(e, T + 1800000, K); is('30分', S.eyeDue(e, K), true); S.rested(e, T + 2200000); is('休んだら0から', [S.eyeDue(e, K), e.t['2026-01-03'].eye], [false, 1]);
S.look(e, T + 2201000, K); S.look(e, T + 2260000, K); is('1分の留守は、見ていた時間に足さない（3秒まで）', e.eu, 4); S.look(e, T + 2260000 + 5 * 6e4, K); is('5分はなれたら0から', e.eu, 0);
var o = {}; for (i = 1; i <= 20; i++) { S.count(S.fresh(o, '2026-02-' + ('0' + i).slice(-2)), 'flat', 1); } is('日ごとの記録は15日分まで', Object.keys(o.karada.t).length <= 15, true); is('日が変わると回数も0から', o.karada.n, 0);
// 寝かせたままでは遊べない（js/neka.js）
var N = require('../js/neka.js'), q = {}, run = function (f, z, t, sec) { var hit = -1; for (var a = 0; a < sec * 4 && hit < 0; a++) if (f(z, t, 0.25)) hit = (a + 1) / 4; return hit; };
is('平らは5秒で止まる', run(N.lying, {}, 5, 20), 5); is('19度も止まる・20度は止まらない', [run(N.lying, {}, 19, 20), run(N.lying, {}, 20, 20)], [5, -1]); is('値が来ない時は止まらない', run(N.lying, {}, null, 20), -1);
var above = S.pose(S.up(150, 0), false).tilt; is('寝ころんで顔の上に持つ（画面が下向き）は止まらない', [Math.round(above) > 90, run(N.lying, {}, above, 20)], [true, -1]); is('机に平ら（どの向きでも）は止まる', [[0, 0], [10, 0], [0, 15], [-10, 5]].map(function (a) { return run(N.lying, {}, S.pose(S.up(a[0], a[1]), false).tilt, 20); }), [5, 5, 5, 5]);
run(N.lying, q, 5, 4); N.lying(q, 40, 1); is('少し持ち直すと、早く減る', q.t, 2); is('25度で続きから・24度ではまだ', [run(N.raised, {}, 25, 5), run(N.raised, {}, 24, 5)], [0.75, -1]); is('値が来なくなったら、3秒で開ける', run(N.raised, {}, null, 9), 3);
// 目の休憩の問題（js/tooku.js）
var W = require('../js/tooku.js'), ng = 0, seen = {}; W.SHEET.forEach(function (l, i) { if (l.length !== W.W * W.H || new Set(l).size !== l.length || l.some(function (k) { return !W.ART[k]; })) ng++; [true, false].forEach(function (sm) { W.all(i + 1, sm).forEach(function (x) { var a = l.indexOf(x.from), b = l.indexOf(x.a), dx = b % 3 - a % 3, dy = (b / 3 | 0) - (a / 3 | 0), m = x.m; if (dx !== (m.match(/r/g) || []).length - (m.match(/l/g) || []).length || dy !== (m.match(/d/g) || []).length - (m.match(/u/g) || []).length || a === b || /undefined/.test(W.words(x)) || sm && !/^[ud]$/.test(m)) ng++; }); for (var t = 0; t < 400; t++) { var last = [], Q = W.make(i + 1, sm, last); if (Q.length !== 2 || Q[0].a === Q[1].a || Q.some(function (x) { return x.o.length !== 4 || new Set(x.o).size !== 4 || x.o.indexOf(x.a) < 0 || x.o.indexOf(x.from) >= 0; })) ng++; if (i === 0) seen[sm + W.key(Q[0])] = 1; } }); });
is('紙と問題（答えは1つ・選ぶ絵は4つ・小さい子は うえ と した だけ）', ng, 0); console.log('  1番の紙の問題の数', W.all(1, true).length, W.all(1, false).length); var A = W.make(1, true, []), L = W.all(1, true).slice(0, 8).map(W.key); is('前に出した問題は避ける', Array.from({ length: 200 }, function () { return W.make(1, true, L); }).some(function (q) { return L.indexOf(W.key(q[0])) >= 0 || L.indexOf(W.key(q[1])) >= 0; }), false);
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
