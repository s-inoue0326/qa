// node asobu/test/sisasa.js … はじめの仲間4体目 シササ（p4）だけの技：入れかわり・かばう・はね返す
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); }, bad = 0; function ng(m) { bad++; console.log('NG', m); }
var R = J('data/rules.json'), A = J('data/town.json'), G = require('../js/engine.js'); if (!G.find(A.starters, 'p4')) A.starters.push({ id: 'p4', name: 'シササ', type: 'tu', role: 'def' });
var C = require('../js/core.js').make(R, G, A, require('../js/kyouka.js')), ids = function (l) { return l.map(function (m) { return m.id; }); };
function save(p, lv) { var s = C.newSave(3); s.friends = [p]; s.friend = p; s.hero.lv = lv; s.hero.won = Math.floor((lv - 1) / 10); return s; }
var mine = R.moves.filter(function (m) { return m.swap; });
mine.forEach(function (m) { var o = G.find(R.moves, m.swap); if (!o || o.lv !== m.lv || o.pow !== m.pow || (o.mp || 0) !== (m.mp || 0) || o.type !== m.type) ng('元の技と レベル・威力・MPがちがう ' + m.id); });
// 数とおぼえるレベルは、ほかの3体と同じ。入れかわった元の技は出ない。ほかの子には出ない
for (var lv = 1; lv <= 100; lv++) { var n = ['p1', 'p2', 'p3', 'p4'].map(function (p) { return C.known(save(p, lv), 'friend').filter(function (m) { return !m.own; }).length; }); if (n.some(function (x) { return x !== n[0]; })) ng('技の数 Lv' + lv + ' ' + n); }
var all = ids(C.known(save('p4', 100), 'friend')); mine.forEach(function (m) { if (all.indexOf(m.id) < 0 || all.indexOf(m.swap) >= 0) ng('入れかわらない ' + m.id); });
['p1', 'p2', 'p3', 'k029'].forEach(function (p) { if (ids(C.known(save(p, 100), 'friend')).some(function (i) { return /^sa/.test(i); })) ng('ほかの子に出る ' + p); });
if (ids(C.known(save('k029', 100), 'friend')).indexOf('tu2') < 0) ng('ツチの子の技が消えた');
var k1 = save('k029', 100); if (ids(C.known(k1, 'friend')).indexOf('w_k029') >= 0) ng('進化の前に その子だけの技が出る');
[[14, 'sas1'], [34, 'sas2'], [56, 'sas3']].forEach(function (x) { var s = save('p4', x[0]); if (ids(C.setOf(s, 'friend')).indexOf(x[1]) < 0 || C.setOf(s, 'friend').length > R.slots) ng('おまかせに守りの技 ' + x[1]); if (ids(C.learned(s, x[0] - 1)).indexOf(x[1]) < 0) ng('おぼえた知らせ ' + x[1]); });
function fight(move, guard, next, seed) { var s = save('p4', 60), B = C.startBattle(s, 0, 'e01', true), r = G.rng(seed); B.enemy.hp = B.enemy.s.hp = 99999; B.next = 'normal'; G.step(R, B, { hero: 'tap', friend: move, guard: 'b' }, r); B.next = next; G.step(R, B, { hero: 'tap', friend: 'tu1', guard: guard }, r); return B; }
for (var i = 0; i < 200; i++) {
  ['normal', 'big'].forEach(function (nx) {
    var c = fight('sas2', 'd', nx, i); c.log.forEach(function (ev) { ev.forEach(function (e) { if (e[0] === 'enemy' && (e[1] === 'normal' || e[1] === 'big') && e[3] !== 'friend') ng('かばわない'); }); });
    var a = fight('sas3', 'a', nx, i).log[1].filter(function (e) { return e[0] === 'enemy'; })[0], d = fight('sas3', 'd', nx, i).log[1].filter(function (e) { return e[0] === 'enemy'; })[0]; if (!(a[5] > 0)) ng('はね返さない'); if (d[5]) ng('防げなかったのに はね返す');
  });
}
var s = save('p4', 60), B = C.startBattle(s, 0, 'e01', true); G.step(R, B, { hero: 'tap', friend: 'sas3', guard: 'b' }, G.rng(1)); B.enemy.hp = 60; B.next = 'big'; B.over = null; G.step(R, B, { hero: 'tap', friend: 'tu1', guard: 'a', miss: true }, G.rng(2)); if (B.enemy.hp < 1 || B.over) ng('はね返しだけで たおれる');
console.log(bad ? 'NG ' + bad + '件' : 'OK シササの技');
