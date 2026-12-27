// 歩く敵の動き（js/teki3d.js）と 島の敵の問題（mini/shima_teki.js）の点検：node asobu/test/teki3d.js
'use strict';
require('../js/teki3d.js'); require('../mini/shima_teki.js'); var A = require('assert'), T3 = globalThis.Teki3D, ST = globalThis.ShimaTeki, dt = 1 / 30;
function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
var isl = function (x, z) { return Math.abs(x) > 6 || Math.abs(z) > 6 ? null : x > 3 ? 4 : 2; };   // 6より外は海、x>3 は 2段高い
function hito(x, y, z) { return { x: x, y: y, z: z, vx: 0, vy: 0, vz: 0, on: true, hop: function (v) { this.vy = v; this.on = false; } }; }
function mk(o) { return T3.make(Object.assign({ top: isl, rnd: rnd(7) }, o)); }
// 1. どの動きでも 海へ出ない・高い段へ上がらない（3分）
['aruku', 'hane', 'toge', 'tosshin'].forEach(function (m) {
  var t = mk({}), e = t.add({ x: 0, z: 0, r: 5, move: m }), p = hito(0, 2, 5), far = 0; for (var i = 0; i < 5400; i++) { p.x = Math.sin(i / 90) * 5; t.tick(dt, p); A(e.x < 3 && Math.abs(e.x) < 6 && Math.abs(e.z) < 6, m + ' が外へ'); A(isFinite(e.y) && e.y >= 1.99, m); far = Math.max(far, Math.hypot(e.x, e.z)); } A(far > 1, m + ' が動かない');
});
// 2. ふむ・ぶつかる・とげ
(function () {
  var ev = [], t = mk({ onStomp: function () { ev.push('s'); }, onTouch: function () { ev.push('t'); }, onPoke: function () { ev.push('p'); } }), e = t.add({ x: 0, z: 0, move: 'jitto' }), p = hito(0, 3.1, 0); p.vy = -5; t.tick(dt, p); A.deepEqual(ev, ['s']);
  ev.length = 0; e.cool = 0; p = hito(0.5, 2, 0); t.tick(dt, p); A.deepEqual(ev, ['t']); t.tick(dt, p); A.equal(ev.length, 1, '続けて ぶつからない');
  ev.length = 0; e.cool = 0; e.off = true; t.tick(dt, p); A.equal(ev.length, 0); t.remove(e);
  var g = t.add({ x: 0, z: 0, r: 0.1, move: 'toge', beat: 1, pat: [1, 0] }), seen = {}; for (var i = 0; i < 240; i++) { ev.length = 0; g.cool = 0; p = hito(g.x, g.y + 1.05, g.z); p.vy = -5; t.tick(dt, p); if (ev[0]) seen[ev[0]] = 1; } A(seen.s && seen.p, 'とげは 出る時と 出ない時がある');
})();
// 3. はねかえしは 海へ押さない、突進は 目を回す、calm なら 走らない
(function () {
  var t = mk({}), e = t.add({ x: 4.5, z: 0, move: 'jitto' }), p = hito(5.2, 4, 0); t.push(e, p); A(isl(p.x + p.vx / 6.5 * 2.2, p.z + p.vz / 6.5 * 2.2) != null, '海へ押した');
  var hit = 0, run = 0, u = mk({ onHit: function () { hit++; }, onDash: function () { run++; } }), q = hito(-3, 2, 0); u.add({ x: 0, z: 0, move: 'tosshin' }); for (var i = 0; i < 300; i++) u.tick(dt, q, true); A.equal(run, 0); for (i = 0; i < 300; i++) u.tick(dt, q); A(run > 0 && hit > 0);
  var end = 0, v = mk({}), k = v.add({ x: 0, z: 0 }); v.ko(k, function () { end++; }); for (i = 0; i < 60; i++) v.tick(dt, hito(5, 2, 5)); A.equal(end, 1); A.equal(v.list.length, 0);
})();
// 4. ならびの数：重ならない・0より大きい・始めから順番になっていない・けたは段どおり。とげの きまりには ふめる時が かならずある
Object.keys(ST.LV).forEach(function (lv) {
  var P = ST.LV[lv].pat; A(P.indexOf(0) >= 0 && P.indexOf(1) >= 0); for (var i = 0; i < 2000; i++) { var l = ST.nums(lv); A.equal(new Set(l).size, l.length); A(l.every(function (n) { return n > 0; }), lv + l); A.notEqual(l + '', l.slice().sort(function (a, b) { return a - b; }) + ''); var dec = Math.max.apply(0, l.map(function (n) { return (String(n).split('.')[1] || '').length; })); A(dec <= { k: 0, a: 0, b: 0, c: 1, d: 2 }[lv]); if (lv === 'a') A(l.every(function (n) { return n < 100; })); }
});
console.log('teki3d 全部よい');
