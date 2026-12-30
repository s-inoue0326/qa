// ダンジョンの決まりの点検と試し遊び：node asobu/test/dungeon.js [easy|normal|hard]
var fs = require('fs'), P = __dirname + '/../', R = JSON.parse(fs.readFileSync(P + 'data/rules.json', 'utf8')), G = require('../js/engine.js'), of = function (id) { return G.find(R.monsters, id); }, D = require('../js/dungeon.js').make(R, G, of), bad = 0, ng = function (t) { bad++; if (bad < 20) console.log('NG', t); };
D.coin = function (id) { return R.tiers[of(id).tier].coin; }; var pool = R.monsters.filter(function (m) { return m.area === 'town' && m.art === 'done' && 'BX'.indexOf(m.tier) < 0; }).map(function (m) { return m.id; });
function way(st, ok) {                           // ok(x,y) のマスへ向かう、次の1歩
  var q = [[st.x, st.y, null]], seen = {}, n = 0; seen[st.x + ',' + st.y] = 1;
  while (n < q.length) { var c = q[n++]; for (var k in D.DIR) { var x = c[0] + D.DIR[k][0], y = c[1] + D.DIR[k][1], s = x + ',' + y; if (seen[s]) continue; seen[s] = 1; if (ok(x, y)) return c[2] || k; if (D.go(st, x, y)) q.push([x, y, c[2] || k]); } } return null;
}
// 宝箱：上は歩けない・解くと開いて扉の数が1つ進む・解かずに外へ出たら何も持って帰れない
function boxes(i, st0) {
  var st = JSON.parse(JSON.stringify(st0)), b = st.items[0], k, n = 0; if (!b || i > 40) return; st.foes = []; st.next = 999; st.sign = null;
  while (n++ < 200 && (k = way(st, function (x, y) { return x === b.x && y === b.y; }))) if (!D.act(st, { t: 'move', d: k }).length) break;
  var f = D.front(st); if (f.x !== b.x || f.y !== b.y) return ng('宝箱の前で止まらない'); var l = st.items.length; if (D.act(st, { t: 'move', d: st.d }).length) ng('宝箱の上を歩けた');
  if (D.open(st, true).length !== 1 || st.items.length !== l - 1 || st.q !== 1) ng('宝箱が開かない'); var lo = JSON.parse(JSON.stringify(st)), e = D.end(st), g = e.coin + e.pot + Object.keys(e.bag).length; if (!g) ng('自分で帰る時に、拾った物が無くなった'); lo.over = 'lose'; e = D.end(lo); if (lo.f === 1 && e.coin + e.pot + Object.keys(e.bag).length) ng('負けたのに、扉を開ける前の物を持って帰れた');
}
// 足止めをしない（12-30）：敵がふさいでいても、すりぬけて進める・「あとで」で敵がいなくなる・その後しばらく動かない・何も減らない・何ももらえない
function nuke(i, st0) {
  var st = JSON.parse(JSON.stringify(st0)), k = Object.keys(D.DIR).filter(function (d) { return D.go(st, st.x + D.DIR[d][0], st.y + D.DIR[d][1]); })[0], f = st.foes[0], n; if (!k || !f || i > 60) return; st.hp = 0.5; var x = st.x + D.DIR[k][0], y = st.y + D.DIR[k][1], a = [st.x, st.y].join(); st.foes = [f]; f.x = x; f.y = y; f.on = true;
  if (D.act(st, { t: 'move', d: k }).length) ng('敵の上を歩けた'); if (!D.slip(st, k).length || st.x !== x || st.y !== y || [f.x, f.y].join() !== a) ng('すりぬけられない'); for (n = 0; n < R.dungeon.calm.slip; n++) D.act(st, { t: 'wait' }); if (st.hp < 0.5) ng('すりぬけた後に、すぐHPが減った');
  if (D.chase(st, f.i).length !== 1 || st.foes.length || st.q || st.hp < 0.5 || st.now.coin) ng('「あとで」で追いはらえない'); if (D.visit(st)) ng('追いはらった後に、すぐ来た'); st.calm = 0; if (!D.visit(st)) ng('しばらくしたら来る'); st.foes = []; D.asked(st, false); st.calm = 0; if (D.visit(st) || !D.easy(st)) ng('2回つまずいた階に、まだ来る');
}
var N = 200, one = process.argv[2];
['easy', 'normal', 'hard'].filter(function (m) { return !one || m === one; }).forEach(function (md) { [[1, 0.8], [0.5, 0.8], [1, 0.5], [1, 0.8, 1]].forEach(function (p) {
  var asks = 0, n0 = 0, win = 0, turns = 0, coin = 0, left = 0; for (var i = 0; i < N; i++) {
    var st = D.start({ seed: i * 7919 + 5, foes: pool, friend: 'hi', hp: 1, mode: md, qfew: !!p[2] }), t = 0, fl = 0, r = G.rng(i + 3);
    while (!st.over && t++ < 3000) {
      if (fl !== st.f) { fl = st.f; n0 = st.n - st.foes.length; if (st.map.some(function (x) { return x.length !== D.W; }) || st.map.length !== D.H) ng('形'); if (st.map.join('').split('D').length !== 2) ng('扉の数'); if (!way(st, function (x, y) { return x === st.door.x && y === st.door.y; })) ng('扉まで行けない ' + i); if (st.foes.length < 4) ng('敵が少ない'); st.foes.concat(st.items).forEach(function (f) { if (!D.free(st, f.x, f.y)) ng('壁の中'); }); if (D.tile(st, st.door.x, st.door.y + 1) !== '.') ng('扉の前'); if (st.items.length < 3) ng('宝箱が少ない'); st.items.forEach(function (b) { if (!way(st, function (x, y) { return x === b.x && y === b.y; }) && Math.abs(b.x - st.x) + Math.abs(b.y - st.y) !== 1) ng('宝箱まで行けない ' + i); }); boxes(i, st); nuke(i, st); }
      var k = null; var near = st.foes.filter(function (f) { return f.hp > 0 && Math.abs(f.x - st.x) + Math.abs(f.y - st.y) === 1; })[0];
      if (near) { for (var z in D.DIR) if (st.x + D.DIR[z][0] === near.x && st.y + D.DIR[z][1] === near.y) { var h = st.hp; if (st.d !== z && D.act(st, { t: 'move', d: z }).length) ng('向くだけで動いた'); if (st.hp !== h) ng('向くだけで減った'); } if (D.act(st, { t: "hit" }).some(function (e) { return e.t === "ask"; })) { asks++; var ok1 = r() < p[1], q0 = st.q, ev = D.strike(st, near.i, ok1 ? 'good' : r() < 0.2 ? 'miss' : 'fix'); if (st.q !== q0 + 1 && q0 < D.keys(st)) ng("敵の問題が扉に入らない"); if (ok1 && !ev.some(function (e) { return e.t === "down"; })) ng("正解で倒れない"); } continue; }
      if (st.foes.length > R.dungeon.spawn.max || st.came > R.dungeon.spawn.total) ng('敵が多すぎる'); if (st.sign && !D.free(st, st.sign.x, st.sign.y)) ng('印が壁の中'); if (p[0] === 1 && st.foes.length && t < 2900) { D.act(st, { t: 'move', d: way(st, function (x, y) { return st.foes.some(function (f) { return f.x === x && f.y === y; }); }) || 'up' }); continue; }
      if (!st.open) { while (!st.open) asks++, D.asked(st, r() < p[1]); }
      k = way(st, function (x, y) { return x === st.door.x && y === st.door.y; }); if (!D.act(st, { t: 'move', d: k }).length && D.atDoor(st) === 'O') D.down(st);
      if (JSON.stringify(JSON.parse(JSON.stringify(st))) !== JSON.stringify(st)) ng('保存できない形');
    } if (t >= 3000) ng('終わらない ' + i); turns += t; if (st.over === 'clear') { win++; coin += D.end(st).coin; left += st.hp; } else if (D.end(st).coin > st.coin) ng('負けのコイン');
  } console.log(R.mode[md].name, p[2] ? '小さい子' : '', p[0] === 1 ? '全部戦う' : '道だけ', '正答' + p[1], 'クリア' + Math.round(win / N * 100) + '%', '問題' + (asks / N).toFixed(1), '動いた数' + Math.round(turns / N), 'コイン' + Math.round(coin / Math.max(1, win)), '残りHP' + Math.round(left / Math.max(1, win) * 100) + '%');
}); });
// 印が出た後で、数がいっぱいになった・2回つまずいた時は、その敵は出ない（12-30 Astra3 の指摘）
[['came', R.dungeon.spawn.total], ['tome', R.dungeon.calm.tome]].forEach(function (z) { var st = D.start({ seed: 7, foes: ['k001', 'k011'], friend: 'tu', hp: 1, mode: 'normal' }), i, n; st.foes = []; st.calm = 0; st.next = 1; for (i = 0; i < 60 && !st.sign; i++) D.act(st, { t: 'wait' }); if (!st.sign) ng('印が出ない'); st[z[0]] = z[1]; n = st.came || 0; for (i = 0; i < 80; i++) D.act(st, { t: 'wait' }); if (st.foes.length || (st.came || 0) !== n) ng('印の後に出た ' + z[0]); });
// 向きが変わっていても、解いた問題の攻撃は その敵に当たる
(function () { var st = D.start({ seed: 7, foes: ['k001', 'k011'], friend: 'tu', hp: 1, mode: 'normal' }), r = st.rooms[0]; st.x = r.x + 1; st.y = r.y + 1; st.items = []; st.foes = [{ i: 91, id: 'k001', x: st.x - 1, y: st.y, hp: 9, max: 9, on: true }, { i: 92, id: 'k001', x: st.x + 1, y: st.y, hp: 9, max: 9, on: true }]; st.d = 'right'; D.strike(st, 91, 'fix'); if (!(st.foes[0].hp < 9) || st.foes[1].hp !== 9) ng('解いた敵に当たらない'); })();
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
