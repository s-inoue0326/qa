// node asobu/test/rest.js … 問題なしの手番（rules.json の rest）の試し計算。出る回数がどれだけ減るか、1問も解かずに勝てないか、レベルの上がり方
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); };
var R = J('data/rules.json'), G = require('../js/engine.js'), C = require('../js/core.js').make(R, G, J('data/town.json'), require('../js/kyouka.js')), Q = require('../js/quiz.js'), bad = 0;
function ng(m) { bad++; console.log('NG', m); }
// 正解率 p の子が、野生の敵と n 回たたかう。学ぶ部分は、画面と同じ（漢字1回の経験値は、問題の半分と見なす）
function run(mode, p, clear, lv, seed) {
  var s = C.newSave(seed), r = G.rng(seed + 3), o = { q: 0, k: 0, turn: 0, def: 0, win: 0, lose: 0, none: 0, min: 99 }; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); s.clear = clear; s.hero.lv = lv; s.restQ = { m: mode };
  for (var f = 0; f < 1200; f++) {
    var m = C.meet(s, ',', 99, { nodes: [0, 2, 4] }) || { n: 0, id: 'e01' }, B = C.startBattle(s, m.n, m.id, true), n = 0, ok0 = 0;
    while (!B.over && B.turn < 60) {
      var hit = true; if (!C.restQ(s, B, 'atk')) { var st = C.askStep(s, B); hit = r() < p; n++; o.q++; C.quizDone(s, B, m.n, { step: st, k: Q.make(st, r).k, right: hit, sec: 5 }, true, 'd' + Math.floor(o.q / 30)); s.hero.lv = lv; s.hero.exp = 0; }
      var hm = C.movesOf(s, 'hero').filter(function (x) { return C.cost(s, 'hero', x) <= B.hero.mp; }).sort(function (a, b) { return b.pow - a.pow; }), a = { hero: hm[0].id, friend: C.autoFriend(s, B), miss: !hit }, sd = C.nextSeed(s), n0 = B.log.length, pre = C.step(C.copy(B), a, sd); o.turn++;
      if (pre.over !== 'win' && (B.next === 'normal' || B.next === 'big') && !pre.log[n0].some(function (e) { return e[1] === 'sleep'; })) { o.def++; if (C.restQ(s, B, 'grd')) a.guard = R.rest.guard; else { n++; o.k++; a.guard = r() < p ? 'b' : 'd'; } }
      C.step(B, a, sd);
    }
    if (B.over === 'win') { o.win++; o.min = Math.min(o.min, n); if (!n) o.none++; C.win(s, m.n, m.id, true, B); } else o.lose++; C.heal(s);
  }
  o.all = o.turn + o.def; return o;
}
[[0, 3], [3, 8], [6, 16]].forEach(function (z) { [0.6, 0.85].forEach(function (p) {
  var b = null, line = ['many', 'norm', 'few'].map(function (m) {
    var o = run(m, p, z[0], z[1], 11), per = (o.q + o.k) / 1200; if (o.none || o.min < 1) ng('1問も解かずに勝った ' + m); if (m === 'many') { b = o; b.per = per; if (o.q !== o.turn || o.k !== o.def) ng('多めは毎回'); }
    var cut = 1 - (o.q + o.k) / o.all; if (m === 'norm' && !(cut > 0.1 && cut < 0.4)) ng('ふつうの減り方 ' + cut); if (m === 'few' && !(cut > 0.15 && cut < 0.55)) ng('少なめの減り方 ' + cut);
    return m + ' 1戦 ' + per.toFixed(1) + '問（' + Math.round(cut * 100) + '%減） 勝ち ' + Math.round(o.win / 12) + '% いちばん少ない勝ち ' + o.min + '問';
  }); console.log('レベル' + z[1] + ' 正解率' + p + '：', line.join(' ／ '));
}); });
// ボスでは、いつも問題を出す。手書きは R.rest.write.boss 回まで
(function () { var s = C.newSave(2), i; s.friend = 'p1'; s.friends = ['p1']; s.restQ = { m: 'few' }; var B = C.startBattle(s, 7, R.boss.order[0]); B.turn = 3; for (i = 0; i < 20; i++) if (C.restQ(s, B, 'atk')) return ng('ボスで問題なし'); for (i = 0; i < 5; i++) if (C.restQ(s, B, 'grd') !== (i >= R.rest.write.boss)) return ng('ボスの手書きの回数'); if (C.restMode({}) !== 'norm') ng('はじめの値'); })();
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
