// 本スターファームの計算の点検と試し計算。 node asobu/test/honmon.js
var C = require('../js/honmon_core.js'), R = require('../data/rules.json'), bad = 0, L = R.egg.list.filter(function (e) { return !e.legend; }).map(function (e) { return Object.assign({}, R.monsters.filter(function (m) { return m.id === e.id; })[0], e.st ? { st: e.st } : {}); }), Z = {}; L.forEach(function (z) { Z[z.id] = z; });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a), '≠', JSON.stringify(b)); } }
function type(k) { return Z[k].type; }
var s = {}, m = C.born(s, L[0], { b: 'x1', f: 1, n: 'テスト' }); is('本から引く', C.byBook(s, 'x1'), m); is('無い本', C.byBook({}, 'x1'), undefined); is('元気', C.heart(m, 'd1'), 3);
var a = m.st.slice(); C.train(m, 1, 0, 'd1'); is('全部まちがえても減らない', m.st, a); is('全部まちがえたら育たない', m.tr, 0); C.train(m, 1, 6, 'd1'); is('得意は＋2', m.st[1], a[1] + 8); C.train(m, 0, 6, 'd1'); is('体力は3倍', m.st[0], a[0] + 18); is('元気が0', C.heart(m, 'd1'), 0); is('次の日にもどる', C.heart(m, 'd2'), 3); is('日の数', m.ds, 1);
is('相手はいつも同じ', C.foes(2, 1, 0, L, 3), C.foes(2, 1, 0, L, 3)); is('負けると少しやさしい', C.foes(2, 1, 3, L, 1)[0].st[1] < C.foes(2, 1, 0, L, 1)[0].st[1], true);
(function () { var s = {}, m = C.born(s, L[0], { b: 'a', f: 0, day: 'd1' }), k = C.born(s, L[0], { b: 'b', f: 0, p: 1 }); is('深い話は12%まで強い', [Math.round(k.st[1] / m.st[1] * 100) - 100 <= 15, k.st[1] > m.st[1], C.born(s, L[0], { b: 'c', f: 0, p: 9 }).p], [true, true, 1]); is('1日1体', [C.full(s, 'd1'), C.full(s, 'd2')], [true, false]);
  s.hm.f = C.start([m, k], C.foes(0, 0, 0, L, 2), type); C.off(s, k, 1); is('本に帰すと試合は無かった事に', [s.hm.f, C.live(s).length, s.hm.x, C.byBook(s, 'b') === k], [undefined, 2, 0, true]); C.off(s, k, 0); is('戻せる', [C.live(s).length, 'off' in k], [3, false]);
  var K = require('../js/honkoe.js'); is('聞き取りの重なり', [K.join(['今日', '今日は', '今日は', 'きつね']), K.join(['', ' ', 'あ'])], ['今日は、きつね', 'あ']); is('この端末では声を出さない', K.can(), false); })();
is('1体なら相手も1体', C.foes(0, 0, 0, L, 1).length, 1); s.hm.m = 2; is('3勝で上がる', [C.end(s, true), s.hm.r, s.hm.m], [true, 1, 0]);

// 1試合。p＝1回目で合う割合。plan＝遊び方（かしこい＝大技を守る・得意な間合いで戦う、連打＝いつも出せる技、にげ＝攻撃しない）
function fight(my, r, mt, x, p, plan, g) {
  var B = C.start(my, C.foes(r, mt, x, L, my.length), type), q = 0, e, n = 0;
  while (n++ < 300) {
    B = JSON.parse(JSON.stringify(B)); var me = C.act(B, 0), like = me.st[1] >= me.st[2] ? 0 : 1, k = B.far ? 'far' : 'near';
    if (plan === 'にげ') k = 'guard'; else if (C.can(B, 0, 'book')) k = 'book'; else if (plan === 'かしこい' && C.ready(B)) k = 'guard'; else if (plan === 'かしこい' && B.far !== like) k = 'move'; else if (!C.can(B, 0, k)) k = 'guard';
    var at = k in C.COST, pts = 0; if (at) { q++; pts = g() < p ? 2 : g() < 0.6 ? 1 : 0; } C.go(B, 0, k, { pts: pts, beats: R.beats, rnd: g }); e = C.next(B); if (e === 'win') return { win: 1, q: q, n: n }; if (e) continue;
    k = C.think(B, g); C.go(B, 1, k, { pts: k in C.COST ? g() < 0.88 ? 2 : 0 : 0, beats: R.beats, rnd: g }); if (C.next(B) === 'lose') return { win: 0, q: q, n: n };
  } return { win: 0, q: q, n: n };
}
// 毎日 3回の特訓を3体（途中は少なく）して、勝てるまでいどむ子。何日・何問で名人になるか
function life(p, plan, per, seed, days) {
  var g = C.rnd(seed), s = {}, q = 0, fq = 0, fights = 0, log = []; for (var d = 1; d <= days; d++) {
    if (d < 7 || d % 4 === 0) C.born(s, L[Math.floor(g() * L.length)], { b: 'b' + d, f: 1 + Math.floor(g() * 4) }); var t = s.hm.l.slice(0, 3);
    for (var i = 0; i < per; i++) { var m = t[i % t.length]; if (!C.heart(m, d)) continue; for (var pts = 0, j = 0; j < C.ASK; j++) { q++; pts += g() < p ? 2 : g() < 0.6 ? 1 : 0; } var a = m.st[1] >= m.st[2] ? 1 : 2; C.train(m, [a, 0, a, 3, a, 4][m.tr % 6], pts, d); }
    for (var k = 0; k < 3 && s.hm.r < C.RANK.length; k++) { var r = s.hm.r, z = fight(t, r, s.hm.m, s.hm.x, p, plan, g); fights++; fq += z.q; if (C.end(s, !!z.win)) log.push(C.RANK[r][0] + ':' + d + '日'); if (!z.win) break; }
    if (s.hm.r >= C.RANK.length) break;
  } return { d: d, q: q, fq: fq / fights, r: s.hm.r, log: log.join(' ') };
}
[[0.85, 'かしこい', 5], [0.85, 'かしこい', 9], [0.85, '連打', 5], [0.6, 'かしこい', 5], [0.33, '連打', 5], [0.85, 'にげ', 5]].forEach(function (c) { var o = [1, 2, 3, 4, 5, 6].map(function (i) { return life(c[0], c[1], c[2], i * 77, 90); }); console.log('正答' + c[0], c[1], '特訓' + c[2] + '回/日', '→ 日数', o.map(function (x) { return x.r >= C.RANK.length ? x.d : '×' + x.r; }).join(','), '1試合の問題', (o.reduce(function (a, x) { return a + x.fq; }, 0) / 6).toFixed(1), o[0].log); if (c[1] === 'にげ') is('攻撃しないと勝てない', o.some(function (x) { return x.r > 0 || x.log; }), false); });
var w = [1, 2, 3].map(function (n) { for (var i = 0, a = 0, q = 0; i < 300; i++) { var g = C.rnd(i + 9), s = {}; for (var j = 0; j < n; j++) C.born(s, L[Math.floor(g() * L.length)], { b: 'b' + j, f: 1 }); var z = fight(s.hm.l, 0, 0, 0, 0.8, 'かしこい', g); a += z.win; q += z.q; } return n + '体 ' + Math.round(a / 3) + '% ' + (q / 300).toFixed(1) + '問'; }); console.log('生まれたての子の、はじめの試合：', w.join(' / '));
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
