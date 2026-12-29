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
var D = '2026-01-01', T8 = '8と5を たすと いくつ？'; s = save(2); w = C.readWait(s, 'a', T8, D); ok('2年は「わかった！」から、声つき', w && w.voice && w.cap === K.cap);
for (i = 0; i < K.clear; i++) C.readLog(s, 'q' + i, 10, true, 9, D); w = C.readWait(s, 'z', T8, D); ok('続けて合えば声なし。「わかった！」は残る', w && !w.voice);
C.readLog(s, 'y', 10, false, 0.3, D); ok('読まずに押したら、また声で読む', C.readWait(s, 'z', T8, D).voice); ok('一度見た問題は、はじめから札を出す', C.readWait(s, 'y', T8, D) === null);
ok('次の日は始めから', C.readWait(s, 'z', T8, '2026-01-02').voice);
s = save(3); w = C.readWait(s, 'a', T8, D); ok('3年も「わかった！」から、声は無し', w && !w.voice); C.readLog(s, 'b', 10, false, 20, D); C.readLog(s, 'c', 10, false, 20, D); ok('考えてまちがえた子は声なしのまま', !C.readWait(s, 'a', T8, D).voice);
C.readLog(s, 'b', 10, false, 0.4, D); C.readLog(s, 'c', 10, false, 0.4, D); ok('読まない押し方が続いたら声で読む', C.readWait(s, 'a', T8, D).voice);
ok('2回たまったら数字を入れる', C.readType(s, D)); C.readLog(s, 'e', 10, true, 0.3, D); ok('早い正解では戻らない', C.readType(s, D)); C.readLog(s, 'f', 10, true, 9, D); ok('よく見て合えば選ぶ形へ', !C.readType(s, D)); ok('次の日は選ぶ形', !C.readType(s, '2026-01-02')); s.think = 'young'; ok('ゆるい設定では使わない', !C.readType(s, D));
s = save(2); s.small = { age: 5 }; ok('小さい子には使わない', C.readWait(s, 'a', T8, D) === null); s = save(2); ok('札を見ないと考えられない問題', ['正しいのは どれ？', '次の中で いちばん 大きい数は？', '合う ものを えらぼう'].every(function (t) { return C.readWait(s, t, t, D) === null; })); ok('文だけで考えられる問題', ['男の子が 12人、女の子が 9人 います。どちらが なん人 おおいでしょう。', '7 × 8 は？', '3/4と2/3、どちらが大きい？'].every(function (t) { return !!C.readWait(s, t, t, D); }));
console.log(n + '件中 NG ' + ng); process.exit(ng ? 1 : 0);
