// 建物の中の点検：どのへやも、入った所から 出口・階段・宝箱まで歩ける・家具の名前がある・灯台の屋上に立てて 落ちない。node asobu/tochi/test/naka.js
var C = require('../core.js'), N = require('../naka.js'); globalThis.TochiNaka = N; var S = require('../soto.js'), M = require('../machi.js'), bad = 0, ck = function (k, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); };
N.ROOM.forEach(function (r, i) {
  var X = N.IN + i * N.GAP, free = function (x, z) { return !N.solid(X + x, 0, z); }, q = [[5, 6]], seen = { '5,6': 1 }, n = 0, x, z, all = 0; while (q.length) { var c = q.pop(); n++; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = c[0] + d[0], b = c[1] + d[1], k = a + ',' + b; if (!seen[k] && free(a, b)) { seen[k] = 1; q.push([a, b]); } }); }
  for (x = 0; x < N.W; x++) for (z = 0; z < N.D; z++) if (free(x, z)) all++;
  ck(r.k + '：形', r.map.length === N.D && r.map.every(function (m) { return m.length === N.W && /^[.ux]*$/.test(m.split('').filter(function (c) { return !N.KAGU[c]; }).join('')) && m.split('').every(function (c) { return !N.KAGU[c] || C.KEY[N.KAGU[c]]; }); }));
  ck(r.k + '：どこへも歩ける', n === all && seen['5,8'], [n, all]); if (r.up) ck(r.k + '：階段の前', seen['5,2'] && seen['6,2'] && r.map[0].indexOf('u') === 5); if (r.down) ck(r.k + '：下への階段', seen['8,8'] && seen['8,7'] && seen['7,6']);
});
var t = S.tower(), f = Math.floor, u = t.top; ck('灯台のドアは 通れて、前が空いている', !S.solid(C, f(t.door.x), t.door.y, f(t.door.z)) && !S.solid(C, f(t.door.x + t.door.dx * 1.9), t.door.y, f(t.door.z + t.door.dz * 1.9)), t.door);
[u.at[0], u.hatch[0]].forEach(function (x, i) { var z = i ? u.hatch[1] : u.at[2]; ck('屋上は 床があって 立てる', S.solid(C, f(x), u.at[1] - 1, f(z)) && !S.solid(C, f(x), u.at[1], f(z)) && !S.solid(C, f(x), u.at[1] + 1, f(z)), [x, u.at[1], z]); });
var c = S.chestAt('umi'); ck('灯台の宝箱は 2階', N.ROOM[Math.floor((c.x - N.IN) / N.GAP)].map[c.z][(c.x - N.IN) % N.GAP] === 'x'); ck('宝箱の番は 立てる所', S.spots(C).filter(function (p) { return p.chest === 'umi' && !S.solid(C, f(p.x), 0, f(p.z)); }).length === 1);
M.KIND.forEach(function (k) { var d = Object.values(M.cells(k.k, 0, 0)).some(function (v) { return v >> 2 === C.KEY.door.id; }); ck('ドアのある建物には 中がある：' + k.k, d === N.has(k.k)); });
console.log(bad ? 'NG ' + bad : 'すべて○'); process.exit(bad ? 1 : 0);
