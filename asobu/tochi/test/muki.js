// 家具の向き（core.js の turn）：せまい所のベッドも回る・数は変わらない・1つもどすで元どおり。使い方：node asobu/tochi/test/muki.js
var C = require('../core.js'), bad = 0; C = C.make ? C : global.TochiCore;
function ck(k, ok, v) { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); }
var Y = C.BASE, K = C.KEY;
function world(size) { return C.make(null, size ? { size: size } : {}); }
function cells(w, id) { var n = 0, i; for (i = 0; i < w.a.length; i++) if (w.a[i] >> 2 === id) n++; return n; }
// ① 回せる物は全部、4回で4つの向きを通って元にもどる
C.LIST.filter(function (b) { return b.g === 'kagu' && b.s; }).forEach(function (b) {
  var w = world(), r = w.put(10, Y, 10, b.id, 0), p = [10, Y, 10], s = [w.rot(p[0], p[1], p[2])], i, first = w.pack(); for (i = 0; i < 4; i++) { var t = w.turn(p[0], p[1], p[2]); if (!t.ok) break; p = w.root(p[0], p[1], p[2]); s.push(w.rot(p[0], p[1], p[2])); }
  if (!(r.ok && s.join() === '0,1,2,3,0' && w.pack() === first)) ck(b.k + ' 4方向', false, s);
}); ck('家具は全部 4方向に回って もどる', !bad);
// ② 写真の形：敷地のはしで、本だな2つの となりにベッド
function photo(f) { var w = world([0, 0, 12, 32]); w.put(8, Y, 10, K.tana.id, 0); w.put(9, Y, 10, K.tana.id, 0); var r = w.put(10, Y, 10, K.bed.id, 3); if (f) f(w); return w; }
[['写真の形', null], ['まわりを全部ふさぐ', function (w) { for (var x = 9; x < 12; x++) for (var z = 9; z < 12; z++) w.put(x, Y, z, K.tana.id, 0); }], ['片がわだけ1ます空き', function (w) { for (var x = 9; x < 12; x++) for (var z = 9; z < 12; z++) if (!(x === 11 && z === 11)) w.put(x, Y, z, K.tana.id, 0); }]].forEach(function (v) {
  var w = photo(v[1]), n = w.kagu, was = w.pack(), h = [was], seen = {}, p = w.root(10, Y, 10), i; seen[w.rot(p[0], p[1], p[2])] = 1;
  for (i = 0; i < 6; i++) { var t = w.turn(p[0], p[1], p[2]); if (!t.ok) { ck(v[0] + ' 回る', false, [i, t.why]); break; } var q = null; t.cells.forEach(function (c) { var b = w.info(c[0], c[1], c[2]); if (b && b.k === 'bed') q = c; }); p = q; seen[w.rot(p[0], p[1], p[2])] = 1; h.push(w.pack()); if (w.kagu !== n || cells(w, K.bed.id) !== 1 || cells(w, 1023) !== 1) ck(v[0] + ' 数が同じ', false, [w.kagu, n]); }
  ck(v[0] + ' 向き', Object.keys(seen).length >= 2, Object.keys(seen)); for (i = h.length - 2; i >= 0; i--) { w.undo(); if (w.pack() !== h[i]) { ck(v[0] + ' 1つもどす', false, i); break; } } ck(v[0] + ' もどすと元どおり', w.pack() === was); for (i = 1; i < h.length; i++) w.redo(); ck(v[0] + ' やりなおす', w.pack() === h[h.length - 1]);
});
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
