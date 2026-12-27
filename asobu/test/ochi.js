// 「ひとやすみ」の計算（js/ochi.js）：息の丸・連打・記録。 node asobu/test/ochi.js
var O = require('../js/ochi.js'), bad = 0, ck = function (k, ok) { if (!ok) { bad++; console.log('NG', k); } };
ck('始めは小さい', O.wave(0).v === 0 && !O.wave(0).out); ck('3秒で一番大きい', O.wave(3000).v > 0.999 && O.wave(3000).out); ck('8秒で1回', O.wave(8000).n === 1 && O.wave(7999).n === 0);
for (var i = 1, up = true; i < 30; i++) if (O.wave(i * 100).v < O.wave(i * 100 - 100).v) up = false; ck('吸う間は大きくなるだけ', up); for (i = 31, up = true; i < 80; i++) if (O.wave(i * 100).v > O.wave(i * 100 - 100).v) up = false; ck('吐く間は小さくなるだけ', up);
var l = [], hit = false; for (i = 0; i < 9; i++) { l.push(i * 200); hit = O.rush(l, i * 200) || hit; } ck('9回では連打にしない', !hit); l.push(1800); ck('2.5秒に10回で連打', O.rush(l, 1800)); l = []; hit = false; for (i = 0; i < 40; i++) { l.push(i * 400); hit = O.rush(l, i * 400) || hit; } ck('ふつうの早さでは連打にしない', !hit);
var s = {}; for (i = 0; i < 70; i++) O.add(s, { t: i }); ck('記録は新しい60回', s.kimo.length === 60 && s.kimo[59].t === 69); s = { kimo: 'x' }; O.add(s, { t: 1 }); ck('こわれた記録でも動く', s.kimo.length === 1); ck('顔4つ', O.KS.every(function (k) { return /^<svg/.test(O.face(k)) && O.NAME[k]; }));
// 動き（作った数字。本物の iPad の値ではない）。f(秒)＝重力を除いた強さ、g(秒)＝重力を含む強さ
var go = function (sec, f, g) { var z = {}, o = []; for (var i = 0; i < sec * 60; i++) { var t = i / 60, k = O.motion(z, f(t), g ? g(t) : 9.8, 1000 + i * 1000 / 60); if (k) o.push(k); } return o.join(); };
ck('持って歩く', go(20, function (t) { return 5 + 4 * Math.sin(t * 12); }) === ''); ck('机に1回置く', go(5, function (t) { return t > 2 && t < 2.05 ? 30 : 0.2; }) === ''); ck('2回ぶつける', go(5, function (t) { return t % 1 < 0.05 && t > 1 && t < 3 ? 30 : 0.2; }) === '');
ck('振り回す', /some,swing/.test(go(4, function (t) { return 28 * Math.abs(Math.sin(t * 9)); }))); ck('落ちた・投げた', go(3, function (t) { return t > 1.3 && t < 1.35 ? 60 : 1; }, function (t) { return t > 1 && t < 1.3 ? 0.5 : 9.8; }) === 'throw'); ck('ふわっと下げる', go(3, function () { return 3; }, function (t) { return t > 1 && t < 1.1 ? 2 : 9.8; }) === '');
var c = {}; O.calm(c, 0, true); var c1 = c.til; O.calm(c, 0, true); ck('すぐ戻すと、次までが長くなる', c1 === 600000 && c.til === 1200000); O.calm(c, 0, false); ck('使ったら元の長さ', c.til === 180000);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
