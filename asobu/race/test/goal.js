// ゴールの順位の点検：node asobu/race/test/goal.js。同じ1こまで何台も着いても、着いたあとに順位が変わらない・線をこえた分だけ先の車が上
var C = require('../core.js'), fs = require('fs'), bad = 0;
function ck(n, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : '× ') + n + (v == null ? '' : ' ' + v)); }
function rnd(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var ids = ['boy', 'girl', 'unicorn', 'phoenix', 'ghost', 'grass'];
['shima', 'yuki', 'sakura', 'tani', 'omocha', 'okashi', 'obake', 'kyoryu', 'umi', 'uchu', 'matsuri'].forEach(function (map) {
  var J = JSON.parse(fs.readFileSync(__dirname + '/../m/' + map + '.json'));
  [['1人', 1, null], ['2台の対戦（親）', 1, { host: true }], ['2台の対戦（子）', 1, { host: false }], ['1台で4人', 4, null]].forEach(function (M) {
    if (M[1] > 1 && !C.make({ course: J, racers: ids }).men) return;           // 1台で何人かの版だけ
    var moved = 0, wrong = 0, same = 0, n = 0, coarse = 0;
    for (var seed = 1; seed <= 150; seed++) {
      var r = rnd(seed * 17), t = 0, g = C.make({ course: J, racers: ids, humans: M[1], net: M[2], auto: 1, rand: rnd(seed), clock: M[2] ? function () { return Math.floor(t * 10) / 10; } : null }), end = g.laps * g.T.len; g.go(1);
      // 6台を線の手前に、ばらばらの速さで近づけて置く
      g.karts.forEach(function (k) { k.net = false; k.s = end - 0.2 - r() * 0.5; k.o = k.k * 2.4 - 6; k.v = 20 + r() * 12; k.lane = k.o; var q = g.T.pos(k.s, k.o); k.x = q.x; k.y = q.y; k.z = q.z; k.h = g.T.at(k.s).h; k.i = g.T.at(k.s).i; });
      var first = {}, prev = {}; for (var i = 0; i < 160; i++) {
        t += 1 / 60; g.karts.forEach(function (k) { prev[k.k] = k.s; }); g.step(1 / 60, M[1] > 1 ? [{ go: true }, { go: true }, { go: true }, { go: true }] : { go: true }); g.events.length = 0;
        var came = g.karts.filter(function (k) { return k.done && !first[k.k]; }); came.forEach(function (k) { first[k.k] = { rank: k.rank, f: (k.s - end) / (k.s - prev[k.k]) }; }); if (came.length > 1) same++;
        came.forEach(function (a) { came.forEach(function (b) { if (first[a.k].f > first[b.k].f + 1e-9 && a.rank > b.rank) wrong++; }); });
        g.karts.forEach(function (k) { if (first[k.k] && k.rank !== first[k.k].rank) { moved++; first[k.k].rank = k.rank; } });
      }
      n += Object.keys(first).length; if (new Set(g.karts.map(function (k) { return k.done; })).size < Object.keys(first).length) coarse++;
    }
    ck(map + ' ' + M[0] + '：着いたあとに順位が変わらない', moved === 0 && same > 50 && n > 600, '同じこまで着いた ' + same + '回・変わった ' + moved + '回'); ck('　先に線をこえた車が上', wrong === 0, wrong); ck('　着いた時こくが 同じにならない', coarse === 0, coarse);
  });
});
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
