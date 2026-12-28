// 「問題なしが1分続いたら敵が来る」「読んでから答える」の決まりの点検。node asobu/test/yonde.js [asobuフォルダ]
var d = require('path').resolve(process.argv[2] || 'asobu'), R = require(d + '/data/rules.json'), G = require(d + '/js/engine.js'), A = require(d + '/data/town.json'), C = require(d + '/js/core.js').make(R, G, A), n = 0, ng = 0, K = R.think.read, H = R.meet.hw;
function ok(t, v) { n++; if (!v) { ng++; console.log('NG', t); } }
function save(g) { var s = C.newSave(7); s.friend = 'p1'; s.friends = ['p1']; s.clear = 8; s.pack = { g: g, st: {} }; return s; }
// 敵：1分たっていれば step 歩で必ず出る。たっていなければ、今までと同じ。逃げた直後は出ない
var Z = { nodes: [0, 2] }, i, k, s, w, hit = 0;
for (i = 0; i < 500; i++) { s = save(2); s.seed = i + 1; if (C.meet(s, ':', H.step, Z, false, H.max, 1, true)) hit++; } ok('1分たったら必ず ' + hit, hit === 500);
for (hit = 0, i = 0; i < 500; i++) { s = save(2); s.seed = i + 1; for (k = 1; k < R.meet.gap; k++) if (C.meet(s, ':', k, Z, false, H.max, 1, false)) hit++; } ok('1分たっていなければ、前と同じ間かく ' + hit, hit === 0);
s = save(2); ok('町を出てすぐは出ない', !C.meet(s, ':', H.step - 1, Z, false, H.max, 1, true)); ok('逃げた後の静かな間は出ない', !C.meet(s, ':', H.step + 5, Z, false, H.max, 0, true));
// 読んでから答える
var D = '2026-01-01'; s = save(2); w = C.readWait(s, 'a', 10, D); ok('2年は始めから読む', w && w.voice && w.sec >= K.min && w.sec <= K.max && w.cap <= K.capMax && w.cap >= w.sec);
for (i = 0; i < K.clear; i++) C.readLog(s, 'q' + i, 10, true, 3, true, D); ok('続けて合えば伏せない', C.readWait(s, 'z', 10, D) === null);
C.readLog(s, 'y', 10, false, 0.3, false, D); ok('読まずに押したら、また読む', !!C.readWait(s, 'z', 10, D)); w = C.readWait(s, 'y', 10, D); ok('同じ問題は短く、声なし', w && !w.voice && w.sec === K.again);
ok('次の日は始めから', !!C.readWait(s, 'z', 10, '2026-01-02'));
s = save(3); ok('3年は始めは伏せない', C.readWait(s, 'a', 10, D) === null); C.readLog(s, 'b', 10, false, 20, false, D); C.readLog(s, 'c', 10, false, 20, false, D); ok('考えてまちがえた子は伏せない', C.readWait(s, 'a', 10, D) === null);
C.readLog(s, 'b', 10, false, 0.4, false, D); C.readLog(s, 'c', 10, false, 0.4, false, D); ok('読まない押し方が続いたら', !!C.readWait(s, 'a', 10, D));
ok('2回たまったら数字を入れる', C.readType(s, D)); C.readLog(s, 'e', 10, true, 0.3, false, D); ok('早い正解では戻らない', C.readType(s, D)); C.readLog(s, 'f', 10, true, 9, false, D); ok('よく見て合えば選ぶ形へ', !C.readType(s, D)); ok('次の日は選ぶ形', !C.readType(s, '2026-01-02')); s.think = 'young'; ok('ゆるい設定では使わない', !C.readType(s, D));
s = save(2); s.small = { age: 5 }; ok('小さい子には使わない', C.readWait(s, 'a', 10, D) === null);
[5, 40, 200].forEach(function (l) { var q = C.readWait(save(2), 'a', l, D); ok('長さ' + l, q.sec <= K.max && q.cap <= K.capMax && q.cap >= q.sec); });
console.log(n + '件中 NG ' + ng); process.exit(ng ? 1 : 0);
