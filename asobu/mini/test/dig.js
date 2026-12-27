// 宝ほりの決まりの点検：node asobu/mini/test/dig.js
require('../dig_core.js'); const D = globalThis.DigCore, assert = require('assert'); let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
for (const mi of [0, 1, 2, 3]) for (const k in D.LEVELS) { let gold = 0, all = 0, digs = 0, N = 400; for (let r = 0; r < N; r++) for (const lv of D.LEVELS[k]) { const G = D.make(lv, rnd, mi), key = o => o.x + ',' + o.z, set = new Set(G.marks.concat(G.tr).map(key)); assert.equal(set.size, G.marks.length + lv.t); G.tr.forEach(o => assert(!G.wet(o.x, o.z) && o.d >= 1 && o.d <= lv.deep && o.x < lv.n && o.z < lv.n && !G.mark(o.x, o.z)));
  const B = [[0, -1], [1, 0], [0, 1], [-1, 0]][lv.turn]; G.marks.forEach(m => m.k === 'flag' || assert(!G.at(m.x + B[0], m.z + B[1]), '木や家のすぐ奥に宝'));
  // 目印の種類が全部ちがう＝島の向きは必ず1通りに決まる
  assert.equal(new Set(G.marks.map(m => m.k)).size, G.marks.length); assert(G.marks.length >= 3);
  // でたらめに掘る子
  while (G.left()) { const x = Math.floor(rnd() * lv.n), z = Math.floor(rnd() * lv.n); for (let d = 0; d < 3; d++) G.dig(x, z); } digs += G.digs; G.tr.forEach(o => { all++; if (o.got === 2) gold++; });
  // 地図どおりに掘る子は全部 金
  const Q = D.make(lv, rnd, mi); Q.tr.forEach(o => { for (let d = 0; d < o.d; d++) Q.dig(o.x, o.z); }); assert(Q.tr.every(o => o.got === 2)); }
 console.log('面' + mi, k, '宝', D.LEVELS[k].reduce((n, l) => n + l.t, 0), 'でたらめの金', (gold / all * 100).toFixed(0) + '%', '1回の掘る数', (digs / N).toFixed(0)); assert(gold / all < .4); } console.log('OK');
