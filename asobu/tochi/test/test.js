// 自分の土地の計算の点検：node asobu/tochi/test/test.js
var C = require('../core.js'), bad = 0, B = C.BASE; function ck(n, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : '× ') + n + (v == null ? '' : ' ' + v)); }
var w = C.make(), h0 = w.pack(); ck('まっさらの土地の記録は短い', h0.length < 30, h0.length);
ck('置く', w.put(5, B, 5, 10).ok && w.id(5, B, 5) === 10 && w.blocks === 1); ck('同じ所には置けない', w.put(5, B, 5, 9).why === 'space'); ck('外には置けない', w.put(32, B, 5, 9).why === 'out' && w.put(1, C.H, 1, 9).why === 'out');
ck('1つもどす', w.undo().ok && w.pack() === h0 && !w.undo().ok);
ck('ドアは2マス。上を触っても全部こわれる', w.put(5, B, 5, 40, 1).ok && w.id(5, B + 1, 5) === C.FILL && w.cut(5, B + 1, 5).ok && w.pack() === h0); w.undo(); ck('こわしたドアが もどる', w.id(5, B + 1, 5) === C.FILL && w.rot(5, B, 5) === 1); w.undo();
[0, 1, 2, 3].forEach(function (r) { w.put(8, B, 8, 43, r); var n = 0; for (var i = 0; i < w.a.length; i++) if (w.a[i] >> 2 === C.FILL) n++; var d = C.DIR[r], q = [8 - d[0], B, 8 - d[2]]; ck('ベッド 向き' + r, n === 1 && w.root(q[0], q[1], q[2]).join() === [8, B, 8].join()); ck('　向きを変える・もどす', w.turn(q[0], q[1], q[2]).ok && w.undo().ok && w.undo().ok && w.pack() === h0); });
w.put(8, B, 7, 10); ck('奥がふさがっていたら、空いている向きへ置く', w.put(8, B, 8, 43, 0).ok && w.rot(8, B, 8) !== 0); w.undo(); w.undo();
ck('自分の体の中には置けない', w.put(5, B, 5, 10, 0, function () { return true; }).why === 'body'); ck('いちばん下の土は残る', w.cut(3, 1, 3).ok && w.cut(3, 0, 3).why === 'floor'); w.undo();
ck('歩く時：地面は床、上は空き、土地の外はかべ', w.solidAt(0, -1, 0) && !w.solidAt(0, 0, 0) && w.solidAt(16, 1, 0) && w.solidAt(-17, 1, 0)); w.put(16, B, 16, 40); ck('ドアは通れる', !w.solidAt(0, 0, 0) && !w.solidAt(0, 1, 0)); w.undo(); w.put(16, B, 16, 10); ck('かべは通れない', w.solidAt(0, 0, 0)); 
var r = w.ray([16.5, 12, 16.5], [0, -1, 0]); ck('指の先：上から見たブロックの上の面', r.cell.join() === [16, B, 16].join() && r.n.join() === '0,1,0'); r = w.ray([16.5, B + 0.5, 30.5], [0, 0, -1]); ck('　手前の面', r.cell.join() === [16, B, 16].join() && r.n.join() === '0,0,1'); w.undo();
var s = C.make(); ck('はじめの土地', s.stamp(C.start()).ok, 'ブロック' + s.blocks + '・家具' + s.kagu + '・記録' + s.pack().length + '字'); var t = C.make(s.pack()); ck('記録から同じ土地にもどる', t.pack() === s.pack() && !t.broken && t.blocks === s.blocks); var p = s.pack(); s.clear(); ck('まっさらにしても、1回でもどせる', s.pack() === h0 && s.undo().ok && s.pack() === p);
ck('こわれた記録は分かる', C.make('t1.xx').broken && C.make(p.slice(0, -3)).broken && C.make('zz').broken && !C.make(null).broken);
// でたらめに 20,000回。数・2マスの物・もどす がずれないか、上限を超えないか
var rnd = (function (a) { return function () { a = a * 16807 % 2147483647; return a / 2147483647; }; })(7), g = C.make(), n = 0, worst = 0, ids = C.LIST.map(function (b) { return b.id; }); function R(k) { return Math.floor(rnd() * k); }
for (var i = 0; i < 20000; i++) { var x = R(32), y = 1 + R(17), z = R(32), k = rnd(); if (k < 0.75) g.put(x, y, z, ids[R(ids.length)], R(4)); else if (k < 0.85) g.cut(x, y, z); else if (k < 0.93) g.turn(x, y, z); else g.undo(); if (i % 500 === 0) { worst = Math.max(worst, g.pack().length); if (C.make(g.pack()).pack() !== g.pack()) n++; } }
var need = 0, fill = 0; for (i = 0; i < g.a.length; i++) { var q = C.BY[g.a[i] >> 2]; if (g.a[i] >> 2 === C.FILL) { fill++; var c = [i % 32, Math.floor(i / 1024), Math.floor(i / 32) % 32]; if (g.root(c[0], c[1], c[2]).join() === c.join()) n++; } else if (q && (q.tall || q.long)) need++; }
ck('でたらめに2万回さわっても、ずれない', !n && need === fill && g.blocks <= C.MAX && g.kagu <= C.KAGU, 'ブロック' + g.blocks + '・家具' + g.kagu + '・記録は最大' + worst + '字');
var u = C.make(); u.put(4, B, 4, 9); var u0 = u.pack(); ck('ぬる', u.dye(4, B, 4, 20).ok && u.id(4, B, 4) === 20 && u.blocks === 1); var u1 = u.pack(); ck('　もどす・やりなおす', u.undo().ok && u.pack() === u0 && u.again() === 1 && u.redo().ok && u.pack() === u1 && !u.redo().ok); u.put(6, B, 6, 41); ck('　家具と、同じ色は ぬらない', u.dye(6, B, 6, 20).why === 'dye' && u.dye(4, B, 4, 20).why === 'same' && u.dye(4, B, 4, 41).why === 'pick'); u.undo(); u.put(7, B, 7, 9); ck('　新しく置いたら、やりなおすは消える', u.again() === 0);
var ks = C.LIST.map(function (b) { return b.k; }); ck('番号と名前が重ならない', new Set(ids).size === ids.length && new Set(ks).size === ks.length);
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
