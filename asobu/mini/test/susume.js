// node asobu/mini/test/susume.js … すすめる1つ・前に遊んだ物の選び方
var S = require('../susume.js'), bad = 0; function is(n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', n, JSON.stringify(a), JSON.stringify(b)); } }
var ids = ['a', 'b', 'c', 'd', 'e', 'f'], T = function (z, s) { return { n: 1, s: s || 100, a: z, z: z }; }, a = { a: T('2026-12-28'), b: T('2026-12-29', 60), c: T('2026-12-29', 200), d: T('2026-12-29', 20) };
for (var i = 0; i < 300; i++) { var m = {}, p = S.pick(m, a, ids, 'x'); if ('def'.indexOf(p.id) < 0 || p.k !== 'mada') is('まだの物だけ', p, 0); is('その日は同じ', S.pick(m, a, ids, 'x'), p); var q = S.pick(m, a, ids, 'y'); if (q.id === p.id) is('次の日は別', q, 0); var r = S.pick(m, a, ids, 'z'); if (r.id === p.id || r.id === q.id) is('3日で3つとも出る', r, 0); }
is('はなまるの物は まだ ではない', S.pick({}, {}, ['a', 'b'], 'x', function (id) { return id === 'a'; }), { id: 'b', k: 'mada' });
is('前の物：新しい順、短い物は入れない', S.mae({}, a, ids), ['c', 'b', 'a']); is('もういい は出さない', S.mae({ f: { c: 3 } }, a, ids), ['b', 'a']);
var all = {}; ids.forEach(function (id, i) { all[id] = T('2026-12-0' + (i + 1)); }); for (i = 0; i < 100; i++) { p = S.pick({ f: { a: 3 } }, all, ids, 'x'); if (p.k !== 'hisashi' || 'bcd'.indexOf(p.id) < 0) is('ぜんぶ試した後は、しばらく遊んでいない物', p, 0); }
is('ぜんぶ もういい でも止まらない', !!S.pick({ f: { a: 3 } }, { a: T('x') }, ['a'], 'y').id, true);
m = {}; p = S.pick(m, a, ids, 'x'); is('感想を聞く', S.back(m, p.id, 'x', 60, 60), true); is('遊んだら その日は終わり', S.pick(m, a, ids, 'x'), null); S.kao(m, p.id, 1); is('感想は1回', S.back(m, p.id, 'x', 60, 120), false); is('次の日は また出る', !!S.pick(m, a, ids, 'y'), true);
is('すぐ もどった時は聞かない', S.back({}, 'a', 'x', 20, 20), false); is('長く遊んだ物を ちらっと見ただけ', S.back({}, 'a', 'x', 3, 500), false); m = {}; for (i = 0; i < 400; i++) S.note(m, { p: i }); is('記録の上限', [m.l.length, m.l[149].p], [150, 399]);
var sk = ['bowl', 'nihon', 'golf', 'hosi', 'cook'], n = {}, mm = {}; for (i = 0; i < 4; i++) { p = S.pick(mm, {}, sk, 'd' + i); if (['nihon', 'hosi'].indexOf(p.id) < 0) is('社会・理科が先', p, 0); } for (i = 4; i < 7; i++) n[S.pick(mm, {}, sk, 'd' + i).id] = 1; is('2日ずつ すすめても遊ばなければ、ほかの物', Object.keys(n).sort(), ['bowl', 'cook', 'golf']);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
