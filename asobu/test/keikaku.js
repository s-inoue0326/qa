// 5さいの毎日の問題の計画（js/keikaku.js）と、遠隔からの入れ方。node asobu/test/keikaku.js
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); }, K = require('../js/keikaku.js'), E = require('../js/enkaku.js'), Small = require('../js/chiisai.js').Chiisai, bad = 0;
var R = J('data/rules.json'), C = require('../js/core.js').make(R, require('../js/engine.js'), J('data/town.json'), require('../js/kyouka.js')), D = { C: C, Small: Small }; C.Small = C.Small || Small;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function kid() { var s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; s.small = Small.start(5); s.small.lv = { kazu: 1, onaji: 1, kotoba: 1, ten: 3, meiro: 4, musubi: 2 }; s.small.m2 = 1; s.small.fl = { ten: { run: 4, bad: 0, up: { n: 1 } } }; return s; }
var T1 = 'ten3:4,meiro3:4,musubi1:3,kazu1,onaji1:0,kotoba1/12';
is('形', [T1, '', 'ten3/10', 'ten3,kazu1/5', 'ten3,kazu1/21', 'ten9,kazu1/10', 'ten3,ten1,kazu1/10', 'keisan3,kazu1/10', 'ten3,kazu0/10', 'ten3:4,kazu1', 5, null, 'ten3:4,kazu1/10,x'].map(function (t) { return !!K.parse(t); }), [true].concat(Array(12).fill(false)));
var s = kid(); is('入れる', [E.apply(s, 'aaaaaa', { plan: T1 }, D), s.small.lv, C.owQuota(s), s.small.fl.ten], [{ ok: 1 }, { kazu: 1, onaji: 0, kotoba: 1, ten: 4, meiro: 4, musubi: 3 }, 12, { run: 0, bad: 0 }]);
s.small.lv.meiro = 5; s.small.lv.ten = 5; is('戻しても、その後に上がった段は残る', [E.apply(s, 'bbbbbb', { undo: 'aaaaaa' }, D), s.small.lv, C.owQuota(s)], [{ ok: 1 }, { kazu: 1, onaji: 1, kotoba: 1, ten: 5, meiro: 5, musubi: 2 }, R.owari.y5]);
s = kid(); E.apply(s, 'cccccc', { plan: 'ten3:9,meiro3:0,kazu1:4/10' }, D); is('段は2つまでしか動かず、数はたし算の段へ進まない', [s.small.lv.ten, s.small.lv.meiro, s.small.lv.kazu], [5, 2, 2]);
s = kid(); delete s.small; is('5・6さいの冒険でない子には入れない', [E.apply(s, 'dddddd', { plan: T1, coin: 5 }, D), s.coin || 0], [{ ng: 'nenrei' }, C.newSave(5).coin || 0]); s = kid(); s.small.age = 3; is('3さいにも入れない', E.apply(s, 'eeeeee', { plan: T1 }, D).ng, 'nenrei');
s = kid(); delete s.small; is('おすすめと一緒なら入る', [E.apply(s, 'ffffff', { os: 'y5', plan: T1 }, D), s.small.plan.n], [{ ok: 1 }, 12]);
function run(S, n, only) { var o = {}, l = []; for (var i = 0; i < n; i++) { var k = K.next(S, only); o[k] = (o[k] || 0) + 1; l.push(k); } return { o: o, l: l }; }
var a = run({ age: 5 }, 10); is('計画が無くても、点描写と迷路が多い', a.o, { ten: 3, meiro: 3, musubi: 1, kazu: 1, onaji: 1, kotoba: 1 }); is('同じ種類が続かない', a.l.filter(function (k, i) { return i && k === a.l[i - 1]; }).length, 0); console.log('   ' + a.l.join(' '));
var S = {}; K.set(Object.assign(S, { lv: {} }), 'ten5,meiro0,kazu1/10', function () { return 0; }, function () { return 9; }); is('0の種類は出ない', run(S, 60).o, { ten: 50, kazu: 10 }); is('4択だけの時', run(S, 5, K.PICK).o, { kazu: 5 });
s = kid(); is('様子に出る依頼の記録は、形が正しい', (E.apply(s, 'gggggg', { plan: T1 }, D), E.state('main', s, C).log.every(function (x) { return E.check(x.c); })), true);
// 「べつの もんだい」が続いた時（smallSkip）
var A = '2026-12-31', B2 = '2027-01-01', ok = { ok: true, sec: 9 }, sk = function (n, d, k) { var l = []; for (var i = 0; i < n; i++) { C.smallSkip(s, k || 'ten', d || A); l.push(s.small.lv[k || 'ten']); } return l; }, good = function (n, d) { for (var i = 0; i < n; i++) C.smallDone(s, 'ten', ok, d || A); return s.small.lv.ten; };
s = kid(); s.small.lv.ten = 5; is('3問続けて飛ばすと1段下がり、1日に2段まで', sk(12), [5, 5, 4, 4, 4, 3, 3, 3, 3, 3, 3, 3]); is('ほかの種類は動かない', [s.small.lv.meiro, s.small.lv.musubi], [4, 2]);
is('下げた日は、続けて合っても上がらない', good(12), 3); is('次の日は、上がる', good(5, B2), 4);
s = kid(); s.small.lv.ten = 5; s.small.fl = {}; sk(2); good(1); is('1問かいたら、数え直し', sk(2), [5, 5]); is('その次の1問で下がる', sk(1), [4]);
s = kid(); s.small.lv.ten = 5; sk(2); is('日をまたいだら、数え直し', sk(2, B2), [5, 5]);
s = kid(); s.small.lv.ten = 0; is('0より下がらない', sk(4), [0, 0, 0, 0]);
s = kid(); delete s.small.fl; s.small.lv.meiro = 9; is('まだ何も解いていない種類でも止まらない', sk(3, A, 'meiro'), [9, 9, 8]);
s = kid(); s.small.lv.ten = 5; sk(6); E.apply(s, 'hhhhhh', { plan: 'ten3:5,kazu1/10' }, D); is('朝の計画で段を入れ直せる', [s.small.lv.ten, good(1, B2)], [5, 5]);
console.log(bad ? 'NG ' + bad : 'OK 毎日の問題の計画'); process.exit(bad ? 1 : 0);
