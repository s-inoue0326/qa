// 海の中の家の計算の点検：はじめは砂だけ・ガラスの外に置けない・出入口は空いている・持っている数を土地と合わせて数える・もどすで増えない。node asobu/tochi/test/umiie.js
var C = require('../core.js'), H = require('../umiie.js'), bad = 0, ck = function (k, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); };
var R = { pool: 20, have: { sofa: 1 } }, L, S, id = C.KEY.shiro.id, sofa = C.LIST.filter(function (b) { return b.buy; })[0]; R.have = {}; R.have[sofa.k] = 1; R.all = function (w) { return [w === S ? L || w : w].concat(S || []); };
function sea(d) { return C.make(d || null, Object.assign(Object.create(null), R, { fill: H.fill, dome: H.dome, way: H.way })); }
L = C.make(null, R); S = sea(); ck('はじめは 置いた物 0', S.blocks + S.kagu === 0 && S.id(5, 1, 5) === C.KEY.suna.id && !S.id(5, 2, 5)); ck('外の海の 小さい家も 空', H.cells(C, S) === null);
var n = 0, m = 0; for (var x = 0; x < 32; x++) for (var z = 0; z < 32; z++) for (var y = 0; y < 18; y++) if (H.dome(x, y, z)) { n++; if (y > 1 && H.wall(x - 16, y - 2, z - 16)) m++; } ck('置ける所は 広い・かべの中には無い', n > 4000 && !m, [n, m]);
ck('ガラスの外には 置けない', S.put(1, 2, 1, id).why === 'dome' && S.put(15, 16, 15, id).why === 'dome' && S.put(29, 2, 4, id).why === 'dome'); ck('入った所と 出口は 空けておく', S.put(16, 2, 23, id).why === 'way' && S.put(15, 3, 27, id).why === 'way' && [H.IN, H.OUT].every(function (p) { return H.way(Math.floor(p[0] + 16), 2, Math.floor(p[1] + 16)); }));
var r = S.put(10, 2, 10, id); ck('置ける・残りが1へる（土地から見ても）', r.ok && S.rest() === 19 && L.rest() === 19, [S.rest(), L.rest()]); for (var i = 0; i < 19; i++) L.put(i + 2, 2, 2, id); ck('合わせて 使い切ったら 置けない', S.put(11, 2, 10, id).why === 'brick' && L.put(2, 2, 4, id).why === 'brick');
S.cut(10, 2, 10); L.put(2, 2, 4, id); ck('土地で使った後の「もどす」では 増えない', S.undo().why === 'brick' && S.used() === 20, S.used()); ck('買った物も 合わせて数える', L.put(20, 2, 20, sofa.id).ok && S.put(12, 2, 12, sofa.id).why === 'have');
L.cut(2, 2, 4); S.undo(); var p = S.pack(), S2 = S; S = null; S = sea(p); ck('記録して 読み直せる', !S.broken && S.id(10, 2, 10) === id && Object.keys(H.cells(C, S)).join() === '10,0,10'); S = S2; ck('こわれた記録は わかる', sea('t1.zz').broken);
S.cut(12, 1, 12); ck('砂を ほっても ブロックは ふえない', S.used() === 20, S.used()); ck('いちばん下は ほれない', S.cut(12, 0, 12).why === 'floor');
console.log(bad ? 'NG ' + bad : 'すべて○'); process.exit(bad ? 1 : 0);
