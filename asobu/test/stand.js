// 道に立つ子と、建築系のかたより。node test/stand.js（asobu で）
var d = require('path').resolve(__dirname, '..'), R = require(d + '/data/rules.json'), G = require(d + '/js/engine.js'), A = require(d + '/data/town.json'), C = require(d + '/js/core.js').make(R, G, A), W = C.W, ng = 0;
function ok(t, v) { if (!v) { ng++; console.log('NG', t); } }
function sv(won, clear) { var s = C.newSave(5 + won); s.friend = 'p1'; s.friends = ['p1']; s.clear = clear; s.hero.won = won; s.hero.lv = won * 10 + 7; return s; }
function all(s) { var o = []; A.nodes.forEach(function (n, j) { if (n.kind === 'battle') n.foes.forEach(function (_, i) { o.push(C.stand(s, j, i)); }); }); return o; }
var isE = function (id) { return /^e/.test(id); }, first = A.nodes.reduce(function (a, n) { return a.concat(n.kind === 'battle' ? n.foes : []); }, []), c, old = [];
ok('1章目は決まった順', JSON.stringify(all(sv(0, 3))) === JSON.stringify(first)); ok('1章目の建築系は1体 ' + first.filter(isE), first.filter(isE).length === 1);
for (c = 1; c < 10; c++) { var l = all(sv(c, 8)); ok('章' + (c + 1) + ' 12か所ちがう子 ' + l, l.length === 12 && new Set(l).size === 12); ok('絵がある', l.every(W.ready)); ok('建築系は立たない', !l.some(isE)); ok('前の章と入れかわる', l.filter(function (x) { return old.indexOf(x) >= 0; }).length < 3); ok('同じ章では変わらない', JSON.stringify(all(sv(c, 8))) === JSON.stringify(l)); old = l; }
// 前の版で連戦を始めた記録：地図の相手＝書きとめた並び（ui.js の battle は s.run[n].foes で戦う）
[[0, ['k152', 'k013', 'e01']], [2, ['k109', 'e18', 'k001']], [4, ['k011', 'k096', 'e02']], [6, ['k137', 'k011', 'e25']]].forEach(function (z) { [0, 1, 2].forEach(function (i) { var q = sv(0, z[0]); q.run[z[0]] = { i: i, foes: z[1].slice() }; ok('途中の記録 ' + z[0] + '-' + i, z[1].every(function (id, j) { return C.stand(q, z[0], j) === id; })); q.clear = z[0] + 1; ok('終わった後', C.stand(q, z[0], 2) === A.nodes[z[0]].foes[2]); }); });
// 家を建てる練習（3番目）までに、材料と相手がそろう
var s = sv(0, 0); [0, 2].forEach(function (n) { A.nodes[n].foes.forEach(function (id) { var B = C.startBattle(s, n, id); B.ask = B.turn + 1; B.over = 'win'; C.win(s, n, id, false, B); }); C.clearNode(s, n); s.clear = n + 2; }); ok('家を建てられる', C.homeList(s).some(function (m) { return C.canBuild(s, m.id); }));
// ふつうの出会いの割合
for (c = 0; c < 10; c++) { var q = sv(c, 8), r = G.rng(c + 9), e = 0; for (var i = 0; i < 3000; i++) if (isE(W.pick(q, { c: c, i: 3, tile: ',' }, r))) e++; ok('章' + (c + 1) + ' 建築系 ' + e / 30 + '%', e > 30 && e < 240); }
console.log(ng ? 'NG ' + ng : 'OK stand'); process.exit(ng ? 1 : 0);
