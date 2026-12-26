// ダンジョンの決まりの点検と試し遊び：node asobu/test/dungeon.js [easy|normal|hard]
var fs = require('fs'), P = __dirname + '/../', R = JSON.parse(fs.readFileSync(P + 'data/rules.json', 'utf8')), G = require('../js/engine.js'), of = function (id) { return G.find(R.monsters, id); }, D = require('../js/dungeon.js').make(R, G, of), bad = 0, ng = function (t) { bad++; if (bad < 20) console.log('NG', t); };
D.coin = function (id) { return R.tiers[of(id).tier].coin; }; var pool = R.monsters.filter(function (m) { return m.area === 'town' && m.art === 'done' && 'BX'.indexOf(m.tier) < 0; }).map(function (m) { return m.id; });
function way(st, ok) {                           // ok(x,y) のマスへ向かう、次の1歩
  var q = [[st.x, st.y, null]], seen = {}, n = 0; seen[st.x + ',' + st.y] = 1;
  while (n < q.length) { var c = q[n++]; for (var k in D.DIR) { var x = c[0] + D.DIR[k][0], y = c[1] + D.DIR[k][1], s = x + ',' + y; if (seen[s]) continue; seen[s] = 1; if (ok(x, y)) return c[2] || k; if (D.free(st, x, y)) q.push([x, y, c[2] || k]); } } return null;
}
var N = 200, one = process.argv[2];
['easy', 'normal', 'hard'].filter(function (m) { return !one || m === one; }).forEach(function (md) { [[1, 0.8], [0.5, 0.8], [1, 0.5]].forEach(function (p) {
  var win = 0, turns = 0, coin = 0, left = 0; for (var i = 0; i < N; i++) {
    var st = D.start({ seed: i * 7919 + 5, foes: pool, friend: 'hi', hp: 1, mode: md }), t = 0, fl = 0, r = G.rng(i + 3);
    while (!st.over && t++ < 3000) {
      if (fl !== st.f) { fl = st.f; if (st.map.some(function (x) { return x.length !== D.W; }) || st.map.length !== D.H) ng('形'); if (st.map.join('').split('D').length !== 2) ng('扉の数'); if (!way(st, function (x, y) { return x === st.door.x && y === st.door.y; })) ng('扉まで行けない ' + i); if (st.foes.length < 4) ng('敵が少ない'); st.foes.concat(st.items).forEach(function (f) { if (!D.free(st, f.x, f.y)) ng('壁の中'); }); if (D.tile(st, st.door.x, st.door.y + 1) !== '.') ng('扉の前'); }
      var k = null; var near = st.foes.filter(function (f) { return f.hp > 0 && Math.abs(f.x - st.x) + Math.abs(f.y - st.y) === 1; })[0];
      if (near) { for (var z in D.DIR) if (st.x + D.DIR[z][0] === near.x && st.y + D.DIR[z][1] === near.y) { var h = st.hp; if (st.d !== z && D.act(st, { t: 'move', d: z }).length) ng('向くだけで動いた'); if (st.hp !== h) ng('向くだけで減った'); } D.act(st, { t: 'hit' }); continue; }
      if (p[0] === 1 && st.foes.length) { D.act(st, { t: 'move', d: way(st, function (x, y) { return st.foes.some(function (f) { return f.x === x && f.y === y; }); }) || 'up' }); continue; }
      if (!st.open) { while (!st.open) D.asked(st, r() < p[1]); }
      k = way(st, function (x, y) { return x === st.door.x && y === st.door.y; }); if (!D.act(st, { t: 'move', d: k }).length && D.atDoor(st) === 'O') D.down(st);
      if (JSON.stringify(JSON.parse(JSON.stringify(st))) !== JSON.stringify(st)) ng('保存できない形');
    } if (t >= 3000) ng('終わらない ' + i); turns += t; if (st.over === 'clear') { win++; coin += D.end(st).coin; left += st.hp; } else if (D.end(st).coin > st.coin) ng('負けのコイン');
  } console.log(R.mode[md].name, p[0] === 1 ? '全部戦う' : '道だけ', '正答' + p[1], 'クリア' + Math.round(win / N * 100) + '%', '動いた数' + Math.round(turns / N), 'コイン' + Math.round(coin / Math.max(1, win)), '残りHP' + Math.round(left / Math.max(1, win) * 100) + '%');
}); });
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
