// 外の世界の計算の点検：道は どの門からも 目じるしまで歩ける・宝箱の前に立てる・いつも同じ形・町とつながる。node asobu/tochi/test/soto.js
var C = require('../core.js'), S = require('../soto.js'), A = (require('../../js/aruku3d.js'), globalThis.Aruku3D), bad = 0, ck = function (k, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); }, ar = A;
S.MARK.forEach(function (m) {
  var g = { yama: [0, -34, 0, -1], mori: [-34, 0, -1, 0], hana: [0, 34, 0, 1], umi: [34, 0, 1, 0] }[m.k], solid = function (x, y, z) { return Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < 38 ? y < 0 : S.solid(C, x, y, z); }, p = ar.mover({ solidAt: solid, x: g[0], y: 0.05, z: g[1], yaw: 0, dead: -6 }), c = S.chestAt(m.k), n = 0, i, t, X, Z, d;
  // 道のまん中を たどるだけ（跳ばない）。最後は宝箱へ まっすぐ
  for (i = 0; i < 3000; i++) { t = Math.max(Math.abs(p.x), Math.abs(p.z)); d = Math.hypot(c.x + 0.5 - p.x, c.z + 0.5 - p.z); if (d < 1.9) break; if (t < 88) { t += 1.5; X = g[2] ? g[2] * t : S.wob(t) + 0.5; Z = g[3] ? g[3] * t : S.wob(t) + 0.5; } else { X = c.x + 0.5; Z = c.z + 0.5; } d = Math.hypot(X - p.x, Z - p.z) || 1; p.step(1 / 30, (X - p.x) / d, (Z - p.z) / d, false); }
  ck('門から 跳ばずに 宝箱まで行ける：' + m.k, i < 3000, [i / 30, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]); ck('目じるしのまわりは平ら', S.top(m.x + 4, m.z + 4) === m.h && S.top(m.x - 5, m.z) === m.h); ck('宝箱の上は あいている', !solid(c.x, c.y + 1, c.z));
});
var h = 0, over = 0, wet = 0, all = 0, b = {}; for (var x = -S.R; x < S.R; x++) for (var z = -S.R; z < S.R; z++) { var y = S.top(x, z), t = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)); h = Math.imul(h, 31) + y | 0; if (t < 38) { if (y) over++; continue; } all++; if (y < 0) wet++; else b[S.biome(x, z)] = (b[S.biome(x, z)] || 0) + 1; }
ck('町の中は 平ら', !over); ck('はしは 海', [-139, 138].every(function (v) { return S.top(v, 0) < 0 && S.top(0, v) < 0; })); ck('4つの土地が どれも広い', Object.keys(b).length === 4 && Object.keys(b).every(function (k) { return b[k] > 4000; }), b); ck('いつも同じ形（変えたら、この数も直す。いっしょに歩く遊びで場所がずれるため、軽く変えない）', h === -1593899018, h);
console.log(bad ? 'NG ' + bad : 'すべて○'); process.exit(bad ? 1 : 0);
