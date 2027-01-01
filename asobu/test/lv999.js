// レベル999・能力9999 の点検。 node asobu/test/lv999.js
// ①999まで行けて、大ボスが9回もどる ②今のレベルが下がらない（必要な経験値を変えても） ③能力は9999まで、100までは前と同じ ④解いた内容の のびは へらない
var R = require('../data/rules.json'), G = require('../js/engine.js'), A = require('../data/town.json'), C = require('../js/core.js').make(R, G, A), T = C.T, n = 0, bad = 0;
function ok(v, t) { n++; if (!v) { bad++; console.log('NG', t); } }
function day(i) { return new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); }
function start(p) { var s = C.newSave(7); s.friend = p; s.friends = [p]; return s; }
// ① 学年を選んだ子・選んでいない子。1日100問、1問5の経験値
[0, 2, 3].forEach(function (gr) {
  var s = start('p1'), g = s.hero, q = 0, seen = [], lv = 100; s.clear = C.last + 1; if (gr) T.setGrade(g, gr, 1); g.won = 10; g.lv = 100;
  while (!C.door(s).end && q < 90000) {
    q++; if (q % 100 === 0) { for (var i = 0; i < 12; i++) T.answer(g, { step: T.top(g), k: 'x' + q + i, right: true, day: day(q / 100 | 0), noexp: true }); }
    T.gain(g, 5); ok(g.lv >= lv, '下がった'); lv = g.lv; var d = C.door(s); ok(g.lv <= d.cap, '上限 ' + g.lv);
    if (d.open) { ok(g.lv === d.cap, '扉のレベル'); seen.push(d.cap + C.bossId(s)); var B = C.startBattle(s, C.last, C.bossId(s), false); ok(B.lamp && B.lamp.need === R.boss.need && B.enemy.s.lv === d.cap, 'ボスのレベル'); T.bossWon(g); ok(g.lv >= lv, 'ボスの後に下がった'); }
  }
  ok(g.lv === 999 && C.door(s).end && !C.door(s).open && seen.length === 9, '999まで ' + g.lv + ' ' + seen); ok(q > 45000 && q < 60000, '問題数 ' + q); ok(C.bossId(s) && C.tale(s) === null, '最後の後'); console.log('学年' + gr, '100から999まで', q, '問', seen.join(' '));
});
// ② 前の決まりで途中まで たまった記録。次の1問で下がらない。必要な経験値を大きくしても小さくしても同じ
[[60, 24, 300], [60, 8, 1e9], [20, 5, 100], [300, 60, 900]].forEach(function (x) {
  var k = [R.level.needBase, R.level.needPerLv, R.level.needMax]; for (var w = 0; w < 10; w++) for (var l = w * 10 + 1; l <= w * 10 + 10; l++) [0, 0.5, 0.99].forEach(function (f) {
    var s = start('p2'), g = s.hero; g.won = w; g.lv = l; g.exp = Math.floor((60 + 8 * l) * f); R.level.needBase = x[0]; R.level.needPerLv = x[1]; R.level.needMax = x[2]; T.gain(g, 0); ok(g.lv >= l && g.exp >= 0 && g.bank >= 0, 'そのまま ' + l + ' ' + g.exp + ' ' + g.bank); T.gain(g, 5); ok(g.lv >= l && g.lv <= T.cap(g), '1問後 ' + l); var b = C.bar(s); ok(b.p >= 0 && b.p <= 1, '経験値の帯'); R.level.needBase = k[0]; R.level.needPerLv = k[1]; R.level.needMax = k[2];
  });
});
// ③ 能力
var KEY = ['hp', 'atk', 'def', 'spd', 'mag', 'mp'], hi = {}, last = {}, s = start('p1'); s.hero.won = 10; s.clear = C.last + 1;
R.egg.list.map(function (x) { return x.id; }).concat(['p1', 'p2', 'p3', 'p4']).forEach(function (id) { last = {}; s.hero.pal = {}; s.hero.pal[id] = { n: 200, d: 9, st: 3 }; [1, 50, 100, 101, 150, 300, 500, 750, 999].forEach(function (l) { s.hero.lv = l; var u = C.friendStats(s, id); KEY.forEach(function (k) { ok(u[k] <= 9999 && u[k] >= (last[k] || 1), id + ' ' + k + ' Lv' + l + ' ' + u[k]); last[k] = u[k]; if (l === 999) hi[k] = Math.max(hi[k] || 0, u[k]); }); }); });
ok(['hp', 'atk', 'def', 'spd', 'mag'].filter(function (k) { return hi[k] === 9999; }).length >= 4, '9999まで届く子 ' + JSON.stringify(hi));
for (l = 1; l <= 100; l++) { var u = G.stats(R, 'hero', l, {}), b = R.stats.hero; KEY.forEach(function (k) { ok(u[k] === Math.round(b[k][0] + (l - 1) * b[k][1]), '100までは同じ ' + k + l); }); }
s.hero.lv = 999; R.wild.home[10].concat(R.boss.order).forEach(function (id) { if (!C.mon(id)) return; var B = C.startBattle(s, 2, id, true), e = B.enemy.s; KEY.forEach(function (k) { ok(e[k] <= 9999 && e[k] > 0, '敵 ' + id + k + e[k]); }); });
// ④ のび
var z = start('p1'), v = -1; z.quiz.ok = 100; delete z.hero.gr; C.sodaFix(z); ok(z.hero.gr.atk === 100, '前の記録の分'); C.sodaFix(z); ok(z.hero.gr.atk === 100, '2度入れない');
for (var i = 0; i < 3000; i++) { T.sodate(z.hero, 'atk'); var a = T.sodachi(z.hero).atk; ok(a >= v && a < 1 + R.sodachi.max, 'のび'); v = a; } ok(T.sodachi(z.hero).mag === 1, '解いていない教科は のびない');
z = start('p1'); var B2 = null; C.quizDone(z, B2, 0, { step: 1, k: '3＋4', right: true, sec: 5 }, true, day(1)); C.quizDone(z, B2, 0, { step: 1, k: '3＋5', right: false, sec: 5 }, true, day(1)); ok(z.hero.gr.atk === 1 && z.hero.gr.hp === 1 && !z.hero.gr.def, '算数 ' + JSON.stringify(z.hero.gr)); C.quizDone(z, B2, 0, { step: 1, k: '3＋5', right: true, sec: 5 }, true, day(2)); ok(z.hero.gr.def === 1 && z.hero.gr.spd === 1 && z.hero.gr.hp === 2, '別の日に直せた ' + JSON.stringify(z.hero.gr));
C.packs = function () { return [{ id: 'p261226a', q: [['「山」の 読みは？', 'やま', 'かわ', 'うみ', '']] , g: 2 }, { id: 'p261226b', q: [['12 ＋ 5 は？', '17', '16', '18', ''], ['アサガオの 葉は どれ？', 'まるい', 'ほそい', 'ながい', '']] }]; };
ok(C.packSub('p261226a:0') === 'kk' && C.packSub('p261226b:0') === 'ma' && C.packSub('p261226b:1') === 'etc' && C.packSub('なし:0') === 'etc', '紙の教科');
// ⑤ きょうだいの上限で止まっている子：数え方を変えても、強さのレベルと扉が前と同じ
[[18, 420, 1], [12, 1300, 1], [17, 55, 1], [15, 900, 1], [9, 60, 0], [25, 700, 2]].forEach(function (x) {
  var s = start('p1'), g = s.hero, p = 30 + x[1], l = x[0]; g.won = x[2]; g.lv = g.lim = x[0]; g.exp = 30; g.push = x[1]; g.pass = x[2]; delete g.nd; while (l < T.cap(g) && p >= 60 + 8 * l) { p -= 60 + 8 * l; l++; }
  C.upgrade(s); ok(T.eff(g) === l && T.door(g) === (l >= T.cap(g) && g.lim > T.cap(g)), '強さのレベル ' + l + '→' + T.eff(g)); var e = T.eff(g); C.upgrade(s); ok(T.eff(g) === e, '2度直さない'); T.gain(g, 5); ok(T.eff(g) >= e && g.lv === x[0], '1問後');
});
// ⑥ 同じ日に わざとまちがえても、のびない。図鑑も9999まで
z = start('p1'); C.initSub(z, 2); for (i = 0; i < 6; i++) C.subDone(z, { sub: 'ri', step: C.subIds('ri')[0], k: 'あ', right: i % 2 === 1, sec: 5 }, day(1)); ok(!z.hero.gr.def && !z.hero.gr.spd && z.hero.gr.mp === 3, '同じ日 ' + JSON.stringify(z.hero.gr)); C.subDone(z, { sub: 'ri', step: C.subIds('ri')[0], k: 'あ', right: true, sec: 5 }, day(2)); ok(z.hero.gr.spd === 1, '別の日');
for (i = 0; i < 4; i++) C.kanjiDone(z, { k: '山', g: 'good', sec: 5 }, day(2)); ok(z.hero.gr.spd === 1, '同じ日の漢字 ' + z.hero.gr.spd);
s.hero.lv = 999; R.monsters.forEach(function (m) { var u = C.dexStats(s, m); KEY.forEach(function (k) { ok(!u[k] || u[k] <= 9999, '図鑑 ' + m.id + k + u[k]); }); });
console.log(n + '件中 NG ' + bad); process.exit(bad ? 1 : 0);
