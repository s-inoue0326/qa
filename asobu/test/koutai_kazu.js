// 戦いの中の交代で、1戦の問題の数がどれだけ減るかの試し計算（目安：ふつうの敵もボスも、減るのは平均0.5問まで。ふつうの遊び方＝相性で見る。レベル65から上は 少しこえるが、よしとした 12-31 → 0.65 をこえたら NG）。node asobu/test/koutai_kazu.js [asobuフォルダ] [組の数]
// 遊び方：なし＝替えない／相性＝始めに強い子へ1回／最強＝毎回、いちばんダメージの出る子に替える（MPの重い技を、控えの子のMPで打ち続ける）。10戦続けて、HP・MPは持ちこし
var path = require('path'), d = path.resolve(process.argv[2] || 'asobu'), N = +process.argv[3] || 60, R = require(d + '/data/rules.json'), G = require(d + '/js/engine.js'), C = require(d + '/js/core.js').make(R, G, require(d + '/data/town.json')), ng = 0;
var EGG = R.egg.list.filter(function (e) { return !e.legend && !e.gift && C.mon(e.id); }).map(function (e) { return e.id; });
function save(i, lv, pals) {
  var r = G.rng(31 + i), s = C.newSave(900 + i), l = ['p1', 'p2', 'p3', 'p4'], e = EGG.slice(); while (l.length < pals && e.length) l.push(e.splice(Math.floor(r() * e.length), 1)[0]);
  s.friends = l; s.friend = l[i % Math.min(4, l.length)]; s.hero.won = Math.floor((lv - 1) / 10); s.clear = 8; s.hero.lv = lv; s.beaten = { x: 99 }; s.seed = 1000 + i * 7919; s.coin = 1e6; s.hero.pal = {}; l.forEach(function (p) { s.hero.pal[p] = { n: lv > 30 ? 90 : lv > 8 ? 30 : 0, d: 9, st: lv > 30 ? 3 : lv > 8 ? 2 : 1 }; });
  ['w', 'a'].forEach(function (k) { C.items(k).forEach(function (it) { if (it.lv <= lv && C.power(s, it) > C.power(s, G.find(R.items, s.hero[k]))) { s.coin = 1e6; C.buy(s, it); } }); }); return s;
}
function dmg(s, B) { var m = G.find(R.moves, C.autoFriend(s, B)) || {}; return m.pow ? G.damage(R, B.friend.s, m, B.enemy.s, B.enemy.type) : 0; }
function fight(s, id, boss, how, r) {
  var B = C.startBattle(s, boss ? 7 : 2, id, !boss), sw = 0; B.kabau = 1;
  while (!B.over && B.turn < 60) {
    if (how === '相性' && !B.turn) { var t = C.swapTip(s, B); if (t && C.swap(s, B, t)) sw++; }
    if (how === '最強' && C.swapOk(s, B)) { var now = s.friend, best = now, top = dmg(s, B) * 1.05, T = C.copy(s); s.friends.forEach(function (f) { var S = C.copy(T), Z = C.copy(B); if (f === now || !C.swap(S, Z, f)) return; var v = dmg(S, Z); if (v > top) { top = v; best = f; } }); if (best !== now && C.swap(s, B, best)) sw++; }
    B.ask = B.turn + 1; if (B.lamp) { B.lamp.asked++; } var ok = r() < 0.85; if (B.lamp && ok) B.lamp.ok = Math.min(B.lamp.need, B.lamp.ok + 1);
    C.step(B, { hero: C.autoPick(s, B, 'hero'), friend: C.autoFriend(s, B), miss: !ok, guard: 'aabbbbcd'[Math.floor(r() * 8)] }, C.nextSeed(s));
  }
  C.keepHp(s, B); return { n: B.turn + (B.over === 'win' ? 1 : 0), sw: sw };
}
[false, true].forEach(function (boss) { [5, 17, 35, 65, 95].forEach(function (lv) { [6, 30].forEach(function (pals) {
  var o = {}; ['なし', '相性', '最強'].forEach(function (how) { var t = 0, n = 0, w = 0, r = G.rng(5); for (var i = 0; i < N; i++) { var s = save(i, lv, pals); for (var k = 0; k < (boss ? 1 : 10); k++) { var id = boss ? C.bossId(s) : (C.meet(s, '*', 99, { nodes: [0, 2, 4, 6] }) || {}).id; if (!id) continue; var f = fight(s, id, boss, how, r); t += f.n; w += f.sw; n++; } } o[how] = { a: t / n, w: w / n }; });
  var a = o['なし'].a - o['相性'].a, b = o['なし'].a - o['最強'].a, bad = a > 0.65; if (bad) ng++;
  console.log(bad ? 'NG' : 'ok', boss ? 'ボス' : '敵', 'Lv' + lv, pals + '体', 'なし' + o['なし'].a.toFixed(2) + '問', '相性 −' + a.toFixed(2), '最強 −' + b.toFixed(2) + '（1戦に' + o['最強'].w.toFixed(1) + '回）');
}); }); });
console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
