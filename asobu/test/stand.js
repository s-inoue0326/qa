// 道に立つ子と、建築系のかたより。node test/stand.js（asobu で）
var d = require('path').resolve(__dirname, '..'), R = require(d + '/data/rules.json'), G = require(d + '/js/engine.js'), A = require(d + '/data/town.json'), C = require(d + '/js/core.js').make(R, G, A), W = C.W, ng = 0;
function ok(t, v) { if (!v) { ng++; console.log('NG', t); } }
function sv(won, clear) { var s = C.newSave(5 + won); s.friend = 'p1'; s.friends = ['p1']; s.clear = clear; s.hero.won = won; s.hero.lv = won * 10 + 7; return s; }
function all(s) { var o = []; A.nodes.forEach(function (n, j) { if (n.kind === 'battle') n.foes.forEach(function (_, i) { o.push(C.stand(s, j, i)); }); }); return o; }
var isE = function (id) { return /^e/.test(id); }, first = A.nodes.reduce(function (a, n) { return a.concat(n.kind === 'battle' ? n.foes : []); }, []), c, old = [];
ok('1章目は決まった順', JSON.stringify(all(sv(0, 3))) === JSON.stringify(first)); ok('1章目に建築系は居ない ' + first.filter(isE), !first.some(isE)); ok('1章目の12体に 図鑑の子が4体・属性が7つ以上', first.length === 12 && new Set(first).size === 12 && first.filter(function (i) { return +i.slice(1) >= 199; }).length === 4 && new Set(first.map(function (i) { return C.mon(i).type; })).size >= 7);
for (c = 1; c < 10; c++) { var l = all(sv(c, 8)); ok('章' + (c + 1) + ' 12か所ちがう子 ' + l, l.length === 12 && new Set(l).size === 12); ok('絵がある', l.every(W.ready)); ok('建築系は立たない', !l.some(isE)); ok('前の章と入れかわる', l.filter(function (x) { return old.indexOf(x) >= 0; }).length < 3); ok('同じ章では変わらない', JSON.stringify(all(sv(c, 8))) === JSON.stringify(l)); old = l; }
// 前の版で連戦を始めた記録：地図の相手＝書きとめた並び（ui.js の battle は s.run[n].foes で戦う）
[[0, ['k152', 'k013', 'e01']], [2, ['k109', 'e18', 'k001']], [4, ['k011', 'k096', 'e02']], [6, ['k137', 'k011', 'e25']]].forEach(function (z) { [0, 1, 2].forEach(function (i) { var q = sv(0, z[0]); q.run[z[0]] = { i: i, foes: z[1].slice() }; ok('途中の記録 ' + z[0] + '-' + i, z[1].every(function (id, j) { return C.stand(q, z[0], j) === id; })); q.clear = z[0] + 1; ok('終わった後', C.stand(q, z[0], 2) === A.nodes[z[0]].foes[2]); }); });
// 敵の姿：四角（1の姿）で出るのは、1〜3章の ちび だけ
for (c = 0; c < 10; c++) R.wild.home[c + 1].filter(W.ready).forEach(function (id) { var z = C.mon(id).tier === 'z', n = W.stage(c, id), want = c > 5 ? 3 : c > 2 || !z ? 2 : 1; if (C.isKid(id) && n !== want) ok('姿 章' + (c + 1) + ' ' + id + ' ' + n, false); });
ok('1章の道は 四角7・2段目5', first.filter(function (id) { return W.stage(0, id) === 1; }).length === 7 && first.filter(function (id) { return W.stage(0, id) === 2; }).length === 5);
// 家を建てる練習（3番目）までに、材料と相手がそろう
var s = sv(0, 0); [0, 2].forEach(function (n) { A.nodes[n].foes.forEach(function (id) { var B = C.startBattle(s, n, id); B.ask = B.turn + 1; B.over = 'win'; C.win(s, n, id, false, B); }); C.clearNode(s, n); s.clear = n + 2; }); ok('家を建てられる', C.homeList(s).some(function (m) { return C.canBuild(s, m.id); }));
// 戦う相手に 建築系が1体も出ない（歩いている時・宿題の戦い・洞窟・地図の上に見える敵）
var N = 0, E = 0, Z = 0; function cnt(id) { N++; if (isE(id)) E++; if (/^k(199|2\d\d)$/.test(id)) Z++; }
for (c = 0; c < 10; c++) { var q = sv(c, 8), r = G.rng(c + 9), i, j; for (j = 0; j < 4; j++) for (i = 0; i < 1000; i++) { cnt(W.pick(q, { c: c, i: j, tile: ',' }, r)); if (!(i % 5)) cnt(C.huntFoe(q, r)); if (!(i % 50)) { C.caveFoes(q, r).forEach(cnt); q.sotoN = i; C.sotoFoes(q, ',').forEach(cnt); } } }
console.log('くじ ' + N + '回：建築系 ' + E + '・図鑑の子 ' + Math.round(Z / N * 100) + '%'); ok('建築系が出た', E === 0);
// 町の住人（建築系）は、1体ずつ 家をほしがる。建てると次の子。作りかけは変わらない
s = sv(0, 3); ok('住人は1体', C.homeList(s).length === 1 && isE(C.homeList(s)[0].id)); s.bag.li = 99; ok('ブロックの足りる子が先', C.canBuild(s, 'e19')); s.half = { e11: { d: 'x', cells: [] } }; ok('作りかけの子のまま', C.sumu(s) === 'e11'); s.beaten.e25 = 1; ok('作りかけは、会った子が増えても消えない', C.homeList(s).map(function (m) { return m.id; }).sort().join() === 'e11,e25'); s.half = {}; ok('会った子が先', C.homeList(s).map(function (m) { return m.id; }).join() === 'e25'); delete s.beaten.e25; var DX = require(d + '/data/dex.json'), dst = function (id) { return C.dex(s, DX).filter(function (x) { return x.id === id; })[0].st; }; ok('図鑑 建てる前', dst('e01') === 0);
s.half = {}; ['e01', 'e11', 'e19'].forEach(function (id) { s.bag[C.mon(id).type] = 99; s.ieok = 99; ok('建つ ' + id, C.build(s, id, C.sample(C.homeNeed(id)))); ok('図鑑にのる ' + id, dst(id) === 2); }); ok('1章の住人は3体で終わり', !C.homeList(s).length && s.friends.length === 4);
console.log(ng ? 'NG ' + ng : 'OK stand'); process.exit(ng ? 1 : 0);
