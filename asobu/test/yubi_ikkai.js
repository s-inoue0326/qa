// 線つなぎの「1回でできたか」（yubi.js の oops・pass・edge、core.js の ikGet）を、画面なしで指の動きをまねて確かめる。node asobu/test/yubi_ikkai.js
//   見る物：まっすぐ引く・ふるえる指・かすっただけ・1度もどった → 1回でできた。通りすぎた・ちがう数につないだ・でたらめになぞった → 1回でできたにならない。できたか（ok）の決まりは前と同じ
var fs = require('fs'), vm = require('vm'), path = require('path'), bad = 0, M = []; function ng() { bad++; if (bad < 20) console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
// 絵の部品の代わり（置く・消す・印を付けるだけ）
function El() { this.a = {}; this.children = []; this.dataset = {}; var c = this.c = {}; this.classList = { add: function (k) { c[k] = 1; }, remove: function (k) { delete c[k]; }, toggle: function () {} }; }
El.prototype = { setAttribute: function (k, v) { this.a[k] = v; if (k === 'data-k') this.dataset.k = v; }, getAttribute: function (k) { return this.a[k]; }, appendChild: function (e) { this.children.push(e); e.p = this; return e; }, remove: function () { if (this.p) this.p.children.splice(this.p.children.indexOf(this), 1); }, querySelector: function () { return null; } };
var W = { document: { createElementNS: function () { return new El(); } }, setTimeout: function () {}, Math: Math, console: console }; W.window = W; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/yubi.js'), 'utf8'), W); var Y = W.Yubi;
// 1問。場面（scene）がする事のうち、判定に関わる所だけ
function start(kind, x, w, h) { var g = new (kind === 'ten' ? Y.Ten : Y.Musubi)(x); g.ip = { lost: false }; g.sound = g.tell = g.hand = function () {}; g.wait = function () { return Promise.resolve(-1); }; g.oops = function () { if (g.ip.lost) return false; return g.ip.lost = true; }; g.help = function () { g.hp = 1; g.oops(); }; g.finish = function (ok) { g.end = { ok: ok && !g.hp }; }; g.draw(new El(), w || 980, h || 640); return g; }
function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
// 点の並びを、6px ずつ動かす（本物の pointermove と同じ細かさ）。fu＝ふるえの大きさ（px）
function drag(g, l, fu) { var q = function (p) { return fu ? [p[0] + (Math.random() - 0.5) * 2 * fu, p[1] + (Math.random() - 0.5) * 2 * fu] : p; }; if (g.end || !g.down(q(l[0]))) return; for (var i = 1; i < l.length; i++) { var n = Math.max(1, Math.ceil(dist(l[i], l[i - 1]) / 6)); for (var j = 1; j <= n; j++) g.move(q([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * j / n, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * j / n])); } g.up(q(l[l.length - 1])); }
function rnd(a, b) { return a + Math.random() * (b - a); }
// 手本どおりに、1本ずつ。ou＝行きすぎ・曲がり（点の間の何割か）
function tejun(g, fu, ou) { g.x.walk.forEach(function (v) { var a = g.P(v[0]), b = g.P(v[1]), d = dist(a, b), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], m = rnd(-ou, ou) * g.sp, e = rnd(-ou, ou) * g.sp; drag(g, [a, [(a[0] + b[0]) / 2 + n[0] * m, (a[1] + b[1]) / 2 + n[1] * m], [b[0] + (b[0] - a[0]) / d * e, b[1] + (b[1] - a[1]) / d * e]], fu); }); }
var lv, i, x, g, N = 25, SZ = [[980, 640], [776, 860], [336, 440]], sz;
for (sz of SZ) for (lv = 0; lv < Y.LV.ten; lv++) {
  var r = { 手本: 0, ふるえ: 0, でたらめ: 0, 短いでたらめ: 0 }, done = { でたらめ: 0, 短いでたらめ: 0 };
  for (i = 0; i < N; i++) {
    x = Y.make('ten', lv, Math.random, ''); g = start('ten', x, sz[0], sz[1]); tejun(g, 0, 0); if (!g.end || !g.end.ok || g.ip.lost) ng('手本どおりが1回にならない', lv, x.key); else r.手本++;
    g = start('ten', x, sz[0], sz[1]); tejun(g, Math.min(5, g.sp * 0.06), 0.22); if (g.end && !g.ip.lost) r.ふるえ++;   // 曲がり・行きすぎ・ふるえのある、ていねいな指
    // でたらめ：板の上を、はなさずに塗りつぶす。1回で終わらなければ、くり返す
    var B = [g.P(0), g.P(x.n * x.n - 1)], any = function () { return [rnd(B[0][0] - g.sp * 0.3, B[1][0] + g.sp * 0.3), rnd(B[0][1] - g.sp * 0.3, B[1][1] + g.sp * 0.3)]; };
    g = start('ten', x, sz[0], sz[1]); for (var t = 0; t < 40 && !g.end; t++) { var l = []; for (var k = 0; k < 14; k++) l.push(any()); drag(g, l, 3); } if (g.end) { done.でたらめ++; if (!g.ip.lost) r.でたらめ++; }
    g = start('ten', x, sz[0], sz[1]); for (t = 0; t < 150 && !g.end; t++) { var a = Math.floor(rnd(0, x.n * x.n)), nb = [1, -1, x.n, -x.n, x.n + 1, x.n - 1, -x.n + 1, -x.n - 1].map(function (d) { return a + d; }).filter(function (b) { return b >= 0 && b < x.n * x.n && Y.units(a, b, x.n); }); drag(g, [g.P(a), g.P(nb[Math.floor(rnd(0, nb.length))])], 3); } if (g.end) { done.短いでたらめ++; if (!g.ip.lost) r.短いでたらめ++; }
  }
  M.push(sz.join('x') + ' 段' + lv + ' ていねい' + Math.round(r.ふるえ / N * 100) + '% でたらめ' + Math.round(r.でたらめ / Math.max(1, done.でたらめ) * 100) + '%（' + done.でたらめ + '） 短い' + Math.round(r.短いでたらめ / Math.max(1, done.短いでたらめ) * 100) + '%');
  if (r.ふるえ / N < 0.97) ng('ていねいな指が1回にならない', sz, lv, r.ふるえ / N); if (lv > 1 && (r.でたらめ > Math.max(1, done.でたらめ * 0.05) || r.短いでたらめ > Math.max(1, done.短いでたらめ * 0.05))) ng('でたらめが1回になる', sz, lv, r.でたらめ / done.でたらめ, r.短いでたらめ / done.短いでたらめ);
}
// 1つずつの場面。3×3、かど（0→6→8）
function kado() { return start('ten', { key: '', n: 3, e: ['0-3', '3-6', '6-7', '7-8'], name: '', walk: [[0, 6], [6, 8]] }); }
var P; function is(n, g, lost, ms) { if (g.ip.lost !== lost || ms != null && g.miss !== ms) ng(n, '1回でない=' + g.ip.lost, 'まちがい=' + g.miss); }
g = kado(); P = g.P; drag(g, [P(0), P(6), P(8)]); is('はなさず1本', g, false, 0); if (!g.end || !g.end.ok) ng('終わらない');
g = kado(); drag(g, [P(0), P(1), P(4)]); is('通りすぎた', g, true, 1);
g = kado(); drag(g, [P(0), P(1), [P(1)[0] + g.sp * 0.5, P(1)[1] - g.sp * 0.2]]); is('ちがう点を通って、何もない所ではなす', g, true, 0);
g = kado(); drag(g, [P(0), P(1), P(0), P(6), P(8)]); is('気づいて、もとの点へもどった', g, false, 0); if (!g.end) ng('もどった後に終わらない');
g = kado(); drag(g, [P(0), P(1), P(0), P(1), P(0), P(6), P(8)]); is('2度もどった', g, true, 0); if (!g.end || !g.end.ok) ng('通りすぎただけで、できた が変わる');
g = kado(); drag(g, [P(0), [P(1)[0] - g.sp * 0.25, P(1)[1] + 2], P(0), P(3)]); is('かすっただけ', g, false, 0);
g = kado(); drag(g, [P(0), P(3), [P(3)[0] + g.sp * 0.3, P(3)[1]]]); is('線の先へ行きすぎ', g, false, 0);
g = kado(); drag(g, [P(0), P(6), P(8), P(5)]); is('ぜんぶ引けた後に、行きすぎ', g, false, 0); if (!g.end) ng('行きすぎると終わらない');
g = kado(); drag(g, [P(0), P(1)]); is('ちがう点で はなす', g, true, 1); drag(g, [P(0), P(6), P(8)]); if (!g.end || !g.end.ok === (g.x.e.length > 4)) ng('前と同じ「できたか」でない'); is('まちがえた後の完成', g, true, 1);
g = kado(); g.down(P(0)); g.move(P(1)); g.cut = true; g.up(P(1)); is('指を端末に取り上げられた', g, false, 0);
// かずつなぎ
function kazu(h) { return start('musubi', { key: '', a: [2, 3, 4, 5], b: [3, 2, 5, 4], th: ['a', 'b', 'c', 'd'], t: 2 }, 980, h || 640); }
g = kazu(); [[0, 1], [1, 0], [2, 3], [3, 2]].forEach(function (v, k) { drag(g, k % 2 ? [g.B[v[1]], g.A[v[0]]] : [g.A[v[0]], g.B[v[1]]], 5); }); is('ぜんぶ合う', g, false, 0); if (!g.end || !g.end.ok) ng('かずつなぎが終わらない');
g = kazu(); drag(g, [g.A[0], g.B[0]]); is('ちがう数', g, true, 1);
g = kazu(); drag(g, [g.A[0], [g.B[0][0] + 20, g.B[1][1] - g.rh[1] * 0.53]]); is('さかい目で はなす', g, false, 0); if (g.ok[0] !== 1) ng('さかい目で、合う方につながらない');
g = kazu(); drag(g, [g.A[0], [g.B[0][0] - g.W * 0.1, 300]]); is('とちゅうで はなす', g, false, 0);
// かずつなぎ：はなす前に、ちがう数字のまん中を2つ以上 通ったら、つながるが「1回で」にはしない（Astra3 2027-01-02）。1つだけ・ふちをかすっただけ・ていねいな線は、そのまま
function ct(g, s, i) { var h = g.rh[s]; return [s ? g.nl + (g.W - g.m - g.nl) / 2 : g.m + (g.cr - g.m) / 2, g.m + i * (h + g.gap) + h / 2]; }
g = kazu(); drag(g, [g.A[0], ct(g, 1, 3), ct(g, 1, 2), ct(g, 1, 1)], 2); is('数字の上を なぞって さがす', g, true, 0); if (g.ok[0] !== 1) ng('さがした後も、合えば つながる');
g = kazu(); drag(g, [g.A[0], ct(g, 1, 0), ct(g, 1, 1)], 2); is('となりの数字を1つ通って、気づいた', g, false, 0); if (g.ok[0] !== 1) ng('つながらない');
g = kazu(); drag(g, [g.A[0], g.B[3], g.B[2], g.B[1]], 4); is('数字の左の点の上を なぞった（まん中は通らない）', g, false, 0);
g = kazu(); drag(g, [g.B[2], ct(g, 0, 0), ct(g, 0, 1), ct(g, 0, 2), ct(g, 0, 3)], 2); is('絵の上を なぞって さがす（数字から）', g, true, 0);
for (sz of SZ) for (i = 0; i < 300; i++) { x = Y.make('musubi', i % Y.LV.musubi, Math.random, ''); g = start('musubi', x, sz[0], sz[1]); x.a.forEach(function (n, a) { var b = x.b.indexOf(n), A = g.A[a], B = ct(g, 1, b), M1 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + rnd(-40, 40)], r = Math.random() < 0.5; drag(g, r ? [ct(g, 0, a), A, M1, g.B[b], B] : [B, g.B[b], M1, A, ct(g, 0, a)], 5); }); if (g.ip.lost || !g.end) ng('ていねいな線つなぎが1回にならない', sz, x.a, x.b); }
// コイン：対象の遊びだけ・rules.json の数・家の中では0
var R = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/rules.json'), 'utf8')), C = require('../js/core.js').make(R, require('../js/engine.js'), JSON.parse(fs.readFileSync(path.join(__dirname, '../data/town.json'), 'utf8')), require('../js/kyouka.js')), s = { coin: 10 }, S = {};
if (C.ikCoin('meiro') !== 0 || C.ikCoin('ten') !== R.learn.ikkai.coin || C.ikGet(s, S, 'ten') !== 3 || s.coin !== 13 || S.ik.ten !== 1 || C.ikGet(s, S, 'meiro') || s.coin !== 13) ng('コイン', s.coin, JSON.stringify(S)); C.ieNow = function () { return true; }; if (C.ikCoin('ten')) ng('家の中でコイン');
if (process.env.V) console.log(M.join('\n')); console.log(bad ? 'NG ' + bad : 'OK 線つなぎの1回でできたか'); process.exit(bad ? 1 : 0);
