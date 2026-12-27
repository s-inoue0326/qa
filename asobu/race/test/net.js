// 2台の対戦の計算の点検：RaceCore を2つ動かし、遅れ・ばらつき・取りこぼしのある通信でつないで、位置・当たり・順位がそろうかを見る
//   node asobu/race/test/net.js [shima|yuki]
var C = require('../core.js'), fs = require('fs'), bad = 0, maps = process.argv[2] ? [process.argv[2]] : ['shima', 'yuki', 'sakura', 'tani', 'omocha', 'okashi', 'obake', 'kyoryu', 'umi', 'uchu', 'matsuri'];
function rnd(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ck(n, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : '× ') + n + (v == null ? '' : ' ' + v)); }
// 運転：道のまん中寄りを走り、アイテムはすぐ使う
function pilot(g, r, S) { var k = g.me, q = g.T.at(k.s + 9), aim = g.T.pos(k.s + 11, S.o), d = Math.atan2(Math.sin(Math.atan2(aim.x - k.x, aim.z - k.z) - k.h), Math.cos(Math.atan2(aim.x - k.x, aim.z - k.z) - k.h)); if (r() < 0.01) S.o = r() * 8 - 4; S.p = (S.p || 0) + 1; return { steer: Math.max(-1, Math.min(1, -d * 2.2)), go: true, drift: Math.abs(q.cur) > 0.03 && S.p % 150 < 90, item: !!k.item && S.p % 80 < 40, up: r() < 0.3 }; }
function run(map, seed, net, cutAt, stall) {
  var J = JSON.parse(fs.readFileSync(__dirname + '/../m/' + map + '.json')), r = rnd(seed), ids = ['ghost', 'grass', 'ice', 'metal'], g = [true, false].map(function (h, i) { return C.make({ course: J, racers: [h ? 'boy' : 'girl', h ? 'girl' : 'boy'].concat(ids), level: seed % 3, net: { host: h }, rand: rnd(seed * 7 + i), lit: [1, 0, 1, 1, 0, 1], clock: function () { return t; } }); });
  var wire = [[], []], S = [{ o: 1, p: 0 }, { o: -1, p: 40 }], t = 0, far = 0, n = 0, sum = 0, hits = [{}, {}], cnt = 0, worst = 0, cut = false, real = [0, 0]; g.forEach(function (x) { x.go(1); });
  for (var i = 0; i < 60 * 240; i++) {
    t += 1 / 60; if (cutAt && t > cutAt && !cut) { cut = true; g[0].cut(); g[1].cut(); }
    g.forEach(function (x, a) {
      if (stall && a === 1 && t > 40 && t < 40 + stall) return;                  // 片方の画面が しばらく止まる
      x.step(1 / 60, pilot(x, r, S[a])); x.events.forEach(function (e) { if (e.t === 'hit') hits[a][(e.k < 2 && a ? 1 - e.k : e.k) + '@' + Math.round(t / 2)] = 1; }); x.events.length = 0; if (x.me.done && !real[a]) real[a] = t; if (cut) return;
      if (i % 3 === 0 && r() > net.loss) wire[1 - a].push([t + net.lag + r() * net.jit, 'p', JSON.stringify(x.pack()), t]); while (x.out.length) wire[1 - a].push([t + net.lag + r() * net.jit, 'e', JSON.stringify(x.out.shift())]);
      wire[a] = wire[a].filter(function (m) { if (m[0] > t) return true; m[1] === 'p' ? x.take(JSON.parse(m[2]), t - m[3]) : x.hear(JSON.parse(m[2])); return false; });
    });
    if (!cut && t > 3) [[0, 1], [1, 0], [2, 2], [3, 3], [4, 4], [5, 5]].forEach(function (p) { var A = g[0].karts[p[0]], B = g[1].karts[p[1]], d = Math.hypot(A.x - B.x, A.z - B.z); sum += d; n++; if (d > 3) far++; worst = Math.max(worst, d); });
    if (g[0].over && g[1].over && g[0].karts[1].done && g[1].karts[1].done) { cnt++; if (cnt > 120) break; }
  }
  var o = g.map(function (x, a) { return x.order.filter(function (k) { return k.done; }).map(function (k) { return a && k.k < 2 ? 1 - k.k : k.k; }); }), m = Math.min(o[0].length, o[1].length);
  return { fair: real[0] === real[1] || (real[0] < real[1]) === (g[0].me.rank < g[0].karts[1].rank), avg: sum / n, far: far / n, worst: worst, end: g[0].over && g[1].over, order: o, same: o[0].slice(0, m).join() === o[1].slice(0, m).join(), hit: [Object.keys(hits[0]).length, Object.keys(hits[1]).length], bad: g.some(function (x) { return x.karts.some(function (k) { return !isFinite(k.x + k.z + k.s + k.v + k.y); }); }), left: [g[0].things.length, g[1].things.length], me: g.map(function (x) { return x.me.rank; }) };
}
var NET = { 'よい通信': { lag: 0.01, jit: 0.01, loss: 0.01 }, 'おそい通信': { lag: 0.05, jit: 0.08, loss: 0.1 }, 'ひどい通信': { lag: 0.12, jit: 0.25, loss: 0.3 } };
maps.forEach(function (map) {
  Object.keys(NET).forEach(function (n) { var R = []; for (var i = 1; i <= 8; i++) R.push(run(map, i * 13, NET[n])); var a = function (f) { return R.reduce(function (s, x) { return s + f(x); }, 0) / R.length; };
    ck(map + ' ' + n + '：最後まで走る', R.every(function (x) { return x.end && !x.bad; })); ck('　車の位置の ちがい（m）', a(function (x) { return x.avg; }) < (n === 'ひどい通信' ? 6 : n === 'おそい通信' ? 2.6 : 1), '平均' + a(function (x) { return x.avg; }).toFixed(2) + ' 最大' + a(function (x) { return x.worst; }).toFixed(1) + ' 3m超' + (a(function (x) { return x.far; }) * 100).toFixed(1) + '%');
    ck('　ゴールの順番が同じ', R.every(function (x) { return x.same; }), R.map(function (x) { return x.order[0].join('') + '/' + x.order[1].join(''); }).join(' ')); ck('　当たりの数が近い', Math.abs(a(function (x) { return x.hit[0] - x.hit[1]; })) < 2, a(function (x) { return x.hit[0]; }) + ' / ' + a(function (x) { return x.hit[1]; })); });
  var z = [1, 2, 3, 4, 5, 6].map(function (i) { return run(map, i * 11, NET['よい通信'], 0, 3); }); ck(map + ' 片方が3秒止まっても、先に着いたほうが上の順位で、2台とも同じ順番', z.every(function (x) { return x.end && x.fair && x.same; }), z.map(function (x) { return x.me.join('-') + '位'; }).join(' '));
  var c = [1, 2, 3, 4].map(function (i) { return run(map, i * 5, NET['おそい通信'], 30); }); ck(map + ' 途中で切れても 両方が最後まで走る', c.every(function (x) { return x.end && !x.bad; }), c.map(function (x) { return x.me.join('-') + '位'; }).join(' '));
});
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
