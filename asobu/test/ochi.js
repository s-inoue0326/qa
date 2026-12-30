// しずかに止める（js/ochi.js）の計算：動きの見分け・開いてよい時・記録。 node asobu/test/ochi.js
var O = require('../js/ochi.js'), bad = 0, ck = function (k, ok) { if (!ok) { bad++; console.log('NG', k); } };
ck('月の前は開かない', !O.may(0, -9e9, 2999) && O.may(0, -9e9, 3000)); ck('たたいている間は開かない', !O.may(0, 9500, 10000) && O.may(0, 9000, 10000));
ck('ボタンは、たたき続けても10秒で出る', !O.show(0, 2900, 3000) && !O.show(0, 9900, 9999) && O.show(0, 9900, 10000) && O.show(0, -9e9, 3000));
var i, s = {}; for (i = 0; i < 130; i++) O.add(s, { t: i }); ck('記録は新しい120回', s.kimo.length === 120 && s.kimo[119].t === 129); s = { kimo: 'x' }; O.add(s, { t: 1 }); ck('こわれた記録でも動く', s.kimo.length === 1);
s = { kimo: [{ t: 0, w: 'oya' }, { t: 5000, w: 'oya', o: 1 }, { t: 6000, w: 'swing' }] }; ck('おちつけたは、直前の「しずめる」に1回だけ', O.good(s, 90000) && s.kimo[0].g === 90 && s.kimo[1].g == null && !O.good(s, 95000)); ck('古い・無い時は残さない', !O.good({ kimo: [{ t: 0, w: 'oya' }] }, 41 * 60000) && !O.good({ kimo: [{ t: 9, w: 'swing' }] }, 99) && !O.good({}, 1) && !O.good(null, 1));
// 動き（作った数字。本物の iPad の値ではない）。f(秒)＝重力を除いた強さ、g(秒)＝重力を含む強さ
var go = function (sec, f, g) { var z = {}, o = []; for (var i = 0; i < sec * 60; i++) { var t = i / 60, k = O.motion(z, f(t), g ? g(t) : 9.8, 1000 + i * 1000 / 60); if (k) o.push(k); } return o.join(); };
ck('持って歩く', go(20, function (t) { return 5 + 4 * Math.sin(t * 12); }) === ''); ck('机に1回置く', go(5, function (t) { return t > 2 && t < 2.05 ? 30 : 0.2; }) === ''); ck('2回ぶつける', go(5, function (t) { return t % 1 < 0.05 && t > 1 && t < 3 ? 30 : 0.2; }) === '');
ck('振り回す', /swing/.test(go(4, function (t) { return 28 * Math.abs(Math.sin(t * 9)); }))); ck('落ちた・投げた', go(3, function (t) { return t > 1.3 && t < 1.35 ? 60 : 1; }, function (t) { return t > 1 && t < 1.3 ? 0.5 : 9.8; }) === 'throw'); ck('ふわっと下げる', go(3, function () { return 3; }, function (t) { return t > 1 && t < 1.1 ? 2 : 9.8; }) === '');
var c = {}; O.calm(c, 0, true); var c1 = c.til; O.calm(c, 0, true); ck('すぐ戻すと、次までが長くなる', c1 === 600000 && c.til === 1200000); O.calm(c, 0, false); ck('使ったら元の長さ', c.til === 180000);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
