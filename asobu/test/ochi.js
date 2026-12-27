// 「ひとやすみ」の計算（js/ochi.js）：息の丸・連打・記録。 node asobu/test/ochi.js
var O = require('../js/ochi.js'), bad = 0, ck = function (k, ok) { if (!ok) { bad++; console.log('NG', k); } };
ck('始めは小さい', O.wave(0).v === 0 && !O.wave(0).out); ck('3秒で一番大きい', O.wave(3000).v > 0.999 && O.wave(3000).out); ck('8秒で1回', O.wave(8000).n === 1 && O.wave(7999).n === 0);
for (var i = 1, up = true; i < 30; i++) if (O.wave(i * 100).v < O.wave(i * 100 - 100).v) up = false; ck('吸う間は大きくなるだけ', up); for (i = 31, up = true; i < 80; i++) if (O.wave(i * 100).v > O.wave(i * 100 - 100).v) up = false; ck('吐く間は小さくなるだけ', up);
var l = [], hit = false; for (i = 0; i < 9; i++) { l.push(i * 200); hit = O.rush(l, i * 200) || hit; } ck('9回では連打にしない', !hit); l.push(1800); ck('2.5秒に10回で連打', O.rush(l, 1800)); l = []; hit = false; for (i = 0; i < 40; i++) { l.push(i * 400); hit = O.rush(l, i * 400) || hit; } ck('ふつうの早さでは連打にしない', !hit);
var s = {}; for (i = 0; i < 70; i++) O.add(s, { t: i }); ck('記録は新しい60回', s.kimo.length === 60 && s.kimo[59].t === 69); s = { kimo: 'x' }; O.add(s, { t: 1 }); ck('こわれた記録でも動く', s.kimo.length === 1); ck('顔4つ', O.KS.every(function (k) { return /^<svg/.test(O.face(k)) && O.NAME[k]; }));
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
