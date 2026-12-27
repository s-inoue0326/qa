// 1台で2〜4人の計算の点検：node asobu/race/test/party.js。全員が最後まで走る、門の光と入力が1人ずつ別、だれの出来事か分かる、並ぶ場所で勝ち負けが決まらない
var C = require('../core.js'), fs = require('fs'), bad = 0;
function rnd(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ck(n, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : '× ') + n + (v == null ? '' : ' ' + v)); }
function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function pilot(g, k, r, S) { var q = g.T.at(k.s + 9), a = g.T.pos(k.s + 11, S.o); if (r() < 0.01) S.o = r() * 8 - 4; S.p++; return { steer: Math.max(-1, Math.min(1, -wrap(Math.atan2(a.x - k.x, a.z - k.z) - k.h) * 2.2)), go: true, drift: Math.abs(q.cur) > 0.03 && S.p % 150 < 90, item: !!k.item && S.p % 80 < 40 }; }
var ids = ['boy', 'girl', 'unicorn', 'phoenix', 'ghost', 'grass'];
['shima', 'yuki', 'sakura', 'tani', 'omocha', 'okashi', 'obake', 'kyoryu', 'umi', 'uchu', 'matsuri'].forEach(function (map) {
  var J = JSON.parse(fs.readFileSync(__dirname + '/../m/' + map + '.json'));
  [2, 3, 4].forEach(function (H) {
    var win = [0, 0, 0, 0], ok = true, who = true, light = true, top = 0, N = 16; for (var seed = 1; seed <= N; seed++) {
      var r = rnd(seed * 31), lits = ids.slice(0, H).map(function (x, i) { return [0, 1, 2, 3, 4, 5].map(function (q) { return (q + i) % 2 === 0; }); }), g = C.make({ course: J, racers: ids, humans: H, level: 0, assist: 1, auto: false, lits: lits, rand: rnd(seed) }), S = g.men.map(function (k, i) { return { o: i * 2 - 3, p: i * 20 }; }), gates = g.men.map(function () { return [0, 0]; });
      g.go(g.men.map(function () { return 1; })); for (var i = 0; i < 60 * 240 && !g.over; i++) { g.step(1 / 60, g.men.map(function (k, j) { return pilot(g, k, r, S[j]); })); g.events.forEach(function (e) { if (e.k == null && !/break/.test(e.t)) who = false; if (e.t === 'gate') gates[e.k][e.on ? 0 : 1]++; }); g.events.length = 0; }
      if (!g.over || g.karts.some(function (k) { return !isFinite(k.x + k.z + k.s + k.v); })) ok = false; if (!gates.every(function (x) { return x[0] === 3 && x[1] === 3; })) light = false; var b = g.men.slice().sort(function (a, c) { return a.rank - c.rank; })[0]; win[b.k]++; if (b.rank === 1) top++;
    }
    ck(map + ' ' + H + '人：全員が最後まで走る', ok); ck('　門は1人ずつ、光る3つ・光らない3つ', light); ck('　出来事に だれの物かが付く', who); ck('　だれでも勝つことがある', win.slice(0, H).every(function (w) { return w > 0; }), win.slice(0, H).join('-') + '（人が1位 ' + top + '/' + N + '）');
  });
  var g = C.make({ course: J, racers: ids, humans: 2, auto: false, assists: [2, 0], rand: rnd(5) }); g.go([-1, 2]); for (var i = 0; i < 60; i++) g.step(1 / 60, [{}, { go: true }]); ck(map + ' 入力は別々：片方だけ走る', g.men[0].v < 1 && g.men[1].v > 10, g.men.map(function (k) { return k.v.toFixed(1); }).join(' / '));
});
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
