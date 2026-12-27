// 今日の問題とおしまい（core.js の C.ow…）の計算。node asobu/test/owari.js
var fs = require('fs'), D = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(D + 'data/' + f, 'utf8')); }, C = require('../js/core.js').make(J('rules.json'), require('../js/engine.js'), J('town.json'), require('../js/kyouka.js')), bad = 0;
function is(t, a, b) { var x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) bad++; console.log(x === y ? 'ok' : 'NG', t, x === y ? '' : x + ' ≠ ' + y); }
var Q3 = [0, 1, 2].map(function (i) { return { q: '問' + i, a: '1', c: ['1', '2', '3'], h: '' }; }), A = { id: 'pa', g: 2, t: '一', d: '2026-12-27', q: Q3 }, B = { id: 'pb', g: 2, t: '二', d: '2026-12-28', q: Q3 }, s = C.newSave(5), d1 = '2026-12-27', d2 = '2026-12-28', d3 = '2026-12-29';
s.friend = 'p1'; s.friends = ['p1']; s.pack = { g: 2, st: {} }; s.hero.grade = 2; var list = [A]; C.packs = function () { return list; };
var ans = function (q, right, day) { if (q.b === 'pk') C.subDone(s, { sub: 'pk', step: q.p.id, k: q.p.id + ':' + q.i, right: right, sec: 3 }, day); else C.quizDone(s, null, 0, { step: +q.st, k: q.k, right: right, sec: 3, same: true }, true, day); C.owDone(s, q, right); }, L = C.owNow(s, d1);
is('届いた宿題の全部', L.map(function (q) { return q.b + q.i; }), ['pk0', 'pk1', 'pk2']); ans(L[0], true, d1); is('1問解くと残り2問', C.owNow(s, d1).length, 2); ans(C.owNow(s, d1)[0], false, d1); is('まちがえても、今日は足さない', C.owNow(s, d1).length, 1); ans(C.owNow(s, d1)[0], true, d1); is('全部で終わり', [C.owNow(s, d1).length, s.ow.n, s.ow.x], [0, 3, 1]);
s.ow.end = 1; is('おしまい', C.owOver(s, d1), true); is('次の日は開く', C.owOver(s, d2), false); s.ow.go = 1; is('続けて遊べる設定', C.owOver(s, d1), false); s.ow.go = 0;
for (var i = 0; i < 9; i++) s.hero.miss.push('1|' + i + '+1'); list = [A, B]; L = C.owNow(s, d2); is('次の日：新しい宿題の後に、復習は5問まで', [L.length, L.slice(0, 3).every(function (q) { return q.p.id === 'pb'; }), L.slice(3).length], [8, true, 5]);
var n = 0; while ((L = C.owNow(s, d2)).length && n < 30) { ans(L[0], n % 3 > 0, d2); n++; } is('かならず終わる（まちがえても増えない）', n, 8);
list = []; is('宿題が無い子には出ない', C.owNow(s, d3).length, 0); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
