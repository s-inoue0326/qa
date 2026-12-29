// 旅先の土地の計算の点検：いつも同じ形・ほった所が残る・光る物は1日 n1 こ・問題なしで ふえない・おみやげは解いた日だけ。node asobu/tochi/test/yuku.js
var C = require('../core.js'), Y = require('../yuku.js'), L = require('../tabi.js').LAND, bad = 0, ck = function (k, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); };
Object.keys(L).forEach(function (id) {
  var l = L[id], a = Y.make(C, l, null, '2026-12-29'), b = Y.make(C, l, null, '2026-12-29'), c = Y.make(C, l, null, '2026-12-30'), pos = function (x) { return x.ore.map(function (g) { return g.at.join(); }).join('/'); }; console.log('--- ' + id);
  ck('いつも同じ形', a.W.pack() === b.W.pack()); ck('光る物は n1 こ・はなれている', a.ore.length === l.n1 && a.ore.every(function (g) { return a.ore.every(function (h) { return g === h || Math.hypot(g.at[0] - h.at[0], g.at[2] - h.at[2]) >= 2; }); }), pos(a)); ck('次の日は ちがう所', pos(a) !== pos(c));
  ck('着く所は 空いている', !a.W.solidAt(Math.floor(l.at[0] - 16), 0, Math.floor(l.at[2] - 16)) && !a.W.solidAt(Math.floor(l.at[0] - 16), 1, Math.floor(l.at[2] - 16)) && a.W.solidAt(Math.floor(l.at[0] - 16), -1, Math.floor(l.at[2] - 16)), l.at);
  var g = a.ore[0], q = null, x, z; for (x = 3; x < 29 && !q; x++) for (z = 3; z < 29 && !q; z++) if (a.can(x, 2, z)) q = [x, 2, z];
  ck('光る物は ただでは ほれない', !a.dig([g.at]).length); ck('ほれる・いちばん下は ほれない', a.dig([q]).length === 1 && !a.W.id(q[0], q[1], q[2]) && !a.can(q[0], 0, q[2]), q); ck('解いていない日は おみやげなし', a.gift() === null);
  var t = a.take(g); ck('取ると per こ・2回は取れない', t.k === l.ore && t.n === l.per && a.take(g) === null); ck('おみやげは1回', a.gift().n === l.gift.n && a.gift() === null);
  var r = JSON.parse(JSON.stringify(a.save())), d = Y.make(C, l, r, '2026-12-29'); ck('読み直しても ほった所・取った物は同じ', d.W.pack() === a.W.pack() && d.ore.length === l.n1 - 1 && d.gift() === null, JSON.stringify(r).length + '字');
  var e = Y.make(C, l, JSON.parse(JSON.stringify(r)), '2026-12-30'); ck('次の日は また n1 こ・ほった所は残る', e.ore.length === l.n1 && (!e.W.id(q[0], q[1], q[2]) || !!e.gem(q[0], q[1], q[2])));
});
console.log(bad ? 'NG ' + bad : 'すべて○'); process.exit(bad ? 1 : 0);
