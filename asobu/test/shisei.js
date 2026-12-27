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
var r = {}, i; for (i = 0; i < K.flatSec - 1; i++) S.run(r, 'flat', 1, K); var z = S.fresh({}, '2026-01-01'), T = 1e12; is('1分たつまでは出さない', S.due(z, r, 'flat', T, K), ''); S.run(r, 'flat', 1, K); is('1分で出す', S.due(z, r, 'flat', T, K), 'flat'); is('今よい姿勢なら出さない', S.due(z, r, 'ok', T, K), '');
for (i = 0; i < 10; i++) S.run(r, 'ok', 1, K); is('よくなると、早く減る', r.flat, K.flatSec - 20); r = { flat: 60, side: 30 };
S.shown(z, T, true); is('直った後も、10分は出さない', [S.due(z, r, 'side', T + 9.9 * 6e4, K), S.due(z, r, 'side', T + 10 * 6e4, K)], ['', 'side']); S.shown(z, T, false); is('直らなかったら、20分あける', [S.due(z, r, 'flat', T + 19 * 6e4, K), S.due(z, r, 'flat', T + 20 * 6e4, K)], ['', 'flat']);
// 台が無くて、ずっと平らで使う子の1日（6時間）
var s = {}, n = 0; z = S.fresh(s, '2026-01-02'); r = {}; for (i = 0; i < 6 * 3600; i++) { S.run(r, 'flat', 1, K); if (S.due(z, r, 'flat', T + i * 1000, K)) { n++; S.shown(z, T + i * 1000, false); r = {}; } } is('ずっと平らでも、6時間で5回まで', n <= K.max && n >= 3, true); console.log('  6時間の回数', n);
var e = S.fresh({}, '2026-01-03'); for (i = 0; i <= 1799; i++) S.look(e, T + i * 1000, K); is('29分59秒', S.eyeDue(e, K), false); S.look(e, T + 1800000, K); is('30分', S.eyeDue(e, K), true); S.later(e, K); is('あとで', S.eyeDue(e, K), false); for (i = 1; i <= 300; i++) S.look(e, T + 1800000 + i * 1000, K); is('5分後にまた', S.eyeDue(e, K), true); S.rested(e, T + 2200000); is('休んだら0から', [S.eyeDue(e, K), e.t['2026-01-03'].eye], [false, 1]);
S.look(e, T + 2201000, K); S.look(e, T + 2260000, K); is('1分の留守は、見ていた時間に足さない（3秒まで）', e.eu, 4); S.look(e, T + 2260000 + 5 * 6e4, K); is('5分はなれたら0から', e.eu, 0);
var o = {}; for (i = 1; i <= 20; i++) { S.count(S.fresh(o, '2026-02-' + ('0' + i).slice(-2)), 'flat', 1); } is('日ごとの記録は15日分まで', Object.keys(o.karada.t).length <= 15, true); is('日が変わると回数も0から', o.karada.n, 0);
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
