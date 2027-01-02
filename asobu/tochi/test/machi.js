// 町の計算の点検：node asobu/tochi/test/machi.js
var C = require('../core.js'), M = require('../machi.js'), bad = 0, m16, B = C.BASE; function ck(n, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : '× ') + n + (v == null ? '' : ' ' + v)); }
// 元の計算をそのまま読み出し、引き継ぎ前の期待値と、古い端末での読み戻しに使う。
var vm = require('vm'), cp = require('child_process'), oldWindow = { TochiCore: C };
vm.runInNewContext(cp.execFileSync('git', ['show', 'e0901f91:asobu/tochi/machi.js'], { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }), { window: oldWindow });
var old = oldWindow.TochiMachi, rule = require('../../data/rules.json').machi;
function clone(a) { return JSON.parse(JSON.stringify(a)); }
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function saved(n, moving) {
  var d = { v: 1, p0: 300, b: {}, w: [], q: null };
  if (n >= 8) d.x = 71;
  for (var i = 0; i < n; i++) d.b[i] = [M.KIND[i].k, i % 4, i + 2, 'd', 1];
  if (n) d.q = { k: d.b[0][0], t: 'count', h: 20, n: 3, s: [2, 4] };
  if (moving) { d.w.push(d.b[n - 1]); delete d.b[n - 1]; }
  return d;
}
[0, 4, 11, 16].forEach(function (n) {
  (n ? [false, true] : [false]).forEach(function (moving) {
    var power = 300 + (n >= 8 ? 71 : 0) + (n % 8 + 1) * 10 + 7;
    var d = saved(n, moving), prev = old.make(clone(d), power, 2), t = M.make(clone(d), power, 2, 380);
    ck('引き継ぎ ' + n + (moving ? ' 引っこし中' : ''), Object.keys(d).every(function (k) { return same(d[k], t.d[k]); }) &&
      t.d.free === prev.stock() - d.w.length && t.d.carry === (prev.step() || 0) && t.pop() === prev.pop() + (n >= 11 ? 3 : 0) + d.w.reduce(function (sum, b) { return sum + M.BY[b[0]].p + b[1]; }, 0) &&
      t.lots().every(function (l) { return t.at(l.i).dan === 1 && l.x === M.LOTS[l.i].x && l.z === M.LOTS[l.i].z; }), [t.d.free, t.d.carry]);
    var again = M.make(clone(t.d), power + 1234, 0, 381);
    ck('引き継ぎは一度 ' + n, same(again.d, t.d));
    var back = old.make(clone(again.d), power, 2);
    ck('旧版で開く ' + n, same(back.d.b, d.b) && back.max() === prev.max() && back.offer().length && back.lots().every(function (l) { return !!back.at(l.i) === !!d.b[l.i]; }));
  });
});
var m = M.make(saved(8), 0, 2), m16 = M.make(saved(16), 0, 2);
function layout(limit) {
  var t = M.make(null, 0, 1, 0, Object.assign({}, rule, { limit: limit }));
  t.d.free = limit;
  for (var z = -38; z <= 29; z++) for (var x = -38; x <= 29; x++) for (var r = 0; r < 4; r++) {
    if (t.place(M.KIND[t.count() % 17].k, x, z, (r + 2) % 4)) break;
  }
  return t;
}
var packed = layout(45), slots = packed.lots();
(function () {
  var t = M.make(null, 0, 2), area = new Set(), count = Array(81).fill(0);
  for (var x = -38; x <= 29; x++) for (var z = -38; z <= 29; z++) {
    if (![0, 1, 2, 3].some(function (r) { return t.can(x, z, r); })) continue;
    for (var i = x; i < x + 9; i++) for (var j = z; j < z + 9; j++) area.add(i + ',' + j);
  }
  // 9マスおきの点はどの9×9にも必ず1つ。最少の点の数でも上界になる。
  area.forEach(function (s) { var p = s.split(',').map(Number); count[(p[0] + 45) % 9 * 9 + (p[1] + 45) % 9]++; });
  var bound = Math.min.apply(null, count);
  ck('配置可能な草地・実配置・上界', slots.length >= 30 && bound < 45, [area.size, slots.length, bound]);
  ck('土地・門・道・駅・地下・海・人口の札・川・坂・町の外',
    [[0, 0], [-3, 14], [-10, 17], [7, -37], [8, 20], [-11, 21], [4, 19], [4, 62], [0, -60], [31, 22]].every(function (p) {
      return [0, 1, 2, 3].every(function (r) { return !t.can(p[0], p[1], r); });
    }));
  t = layout(30); var p = slots[30], l = t.get(16);
  ck('上限・収納・再配置', t.count() === 30 && !t.place('ie', p.x, p.z, p.r) && t.store(l.i) && t.count() === 29 &&
    t.move(l.i, p.x, p.z, p.r) && t.count() === 30 && !t.can(p.x, p.z, p.r));
  t = M.make(null, 0); t.d.free = 0;
  var jobs = slots.slice(0, 6).map(function (p) { return t.place('pan', p.x, p.z, p.r); });
  ck('同種5本・道も数える', t.signs() === 5 && jobs[4] && !jobs[5] && !t.roadStart());
  l = jobs[1]; t.answer(l.i); t.answer(l.i);
  var reused = t.site(l.i);
  ck('建てかけの立体は使い回す', reused === t.site(l.i) && reused !== t.site(jobs[0].i));
  ck('やめても同じ種類へ', t.cancel(l.i) && t.place('pan', l.x, l.z, l.r).paid === 2 && !jobs[0].paid);
  t = M.make(null, 0); t.d.free = 0;
  t.d.free = 1;
  ck('村で増築できない', !t.upgrade(t.place('pan', -38, -38, 0).i));
  for (i = 0; i < 30; i++) { t.roadStart(); t.roadFinish(); }
  ck('道の上限・消した分だけ戻る・固定道を消せない', t.tiles() === 300 && !t.roadStart() && !t.pave(0, 17, true) &&
    t.pave(-27, -27) && !t.can(-28, -28, 0) && t.tiles() === 299 && !t.pave(-27, -27) && t.pave(-27, -27, true) && t.tiles() === 300);
  var d = clone(packed.d), err = d.plots[18] = { k: 'broken', x: null };
  d.plots[19].r = 9; d.paths['0,0'] = 1;
  t = M.make(d, 0, 0, 0, packed.rule);
  ck('こわれた分だけを別欄に残す', t.d.broken.length === 3 && t.d.broken[0][1] === JSON.stringify(err) && t.count() === packed.count() - 2);
  d = clone(packed.d); d.tiles = 10; d.paths[slots[0].x + ',' + slots[0].z] = 1;
  t = M.make(d, 0, 0, 0, packed.rule);
  ck('道の記録が建物に重なっても建物・石だたみを残す', t.d.broken.length === 1 && t.count() === packed.count() && t.tiles() === 10);
  ck('記録全体がこわれた時', M.make({ v: 9 }, 5, 1).d.broken.length === 1);
  t = M.make(saved(4), 339, 2); t.d.free = 0;
  l = t.place('pan', -38, -38, 0); t.answer(l.i);
  ck('端数9は初めの看板へ', l.n === 1 && t.d.carry === 0 && !l.paid);
  var back = old.make(clone(t.d), 339, 2); back.move(1); back.build(1, 'hatake');
  var again = M.make(clone(back.d), 339, 2);
  ck('旧版が読み書きしても残る', same(again.d.plots, t.d.plots) && same(again.d.b, t.d.b));
  ck('旧区画から移動・空いた区画を使う', again.move(0, -38, 22, 1) && !again.d.b[0] &&
    again.place('pan', -4, 21, 2) && again.d.client === 0 && again.get(0).b[2] === 2);
})();
(function () {
  var d = saved(16); d.b[3][1] = d.b[7][1] = 0;
  var t = M.make(d, 0, 2), start = t.pop(), k = t.get(0).k, price = t.price(k, 2);
  ck('引き継ぎのお祝いは一度', t.d.rank === 1 && t.celebrate() === 1 && !t.celebrate());
  t.upgrade(0); t.answer(0);
  var frame = t.site(0), before = t.at(0).cells;
  ck('増築は元の形を残し、やめても続きから', frame === t.site(0) && Object.keys(before).every(function (s) { return frame[s] === before[s]; }) &&
    t.cancel(0) && t.upgrade(0) && t.left(t.get(0)) === price - 1);
  for (var j = 1; j < price; j++) t.answer(0);
  ck('レベル2で人数は2倍・レベル3はまだ', t.pop() === start + M.BY[k].p && !t.upgrade(0));
  for (var n = 2; n <= 3; n++) for (var i = 0; i < 16; i++) if (t.get(i).n < n) {
    t.upgrade(i); while (t.get(i).job) t.answer(i);
  }
  ck('都市・レベル3で4倍・お祝いを読み直さない', t.pop() === (start - 18 - 3) * 4 + 18 + 3 && t.d.rank === 3 && t.celebrate() === 3 && !M.make(clone(t.d), 0).celebrate());
})();
(function () {
  var seed = 17, t, rank, earned, ok = true, answers = 0, changes = 0, upgrades = 0;
  function rand(n) { seed = seed * 16807 % 2147483647; return seed % n; }
  function choose(l) { return l[rand(l.length)]; }
  function records() { return t.lots().concat(t.stored()); }
  function inventory() {
    return records().filter(function (l) { return l.n; }).map(function (l) { return [l.i, l.k, l.n, l.b, l.paid]; }).sort();
  }
  for (var a = 0; a < 20000; a++) {
    if (a % 2000 === 0) { t = M.make(null, 0); t.d.free = 0; earned = rank = 0; }
    var op = rand(12), jobs = t.lots().filter(function (l) { return l.job; });
    var p = choose(slots), l = choose(t.lots()), j = choose(jobs), b = choose(t.stored());
    var before = JSON.stringify(inventory());
    if (op < 5 && j) {
      var n = 1 + rand(10);
      while (n-- && t.answer(j.i)) { earned++; answers++; }
    } else if (op === 5 && j) t.cancel(j.i);
    else if (op === 6 && l) { if (t.upgrade(l.i)) upgrades++; }
    else if (op === 7 && l) t.love(l.i, 'day');
    else if (op >= 8 && op <= 10 && l) {
      if (op === 8) t.store(l.i);
      else { l = op === 9 && b || l; t.move(l.i, p.x, p.z, p.r); }
      if (before !== JSON.stringify(inventory())) ok = false;
      changes++;
    } else t.place(choose(M.KIND).k, p.x, p.z, p.r);
    if (a % 41 === 0) t = M.make(clone(t.d), 1234, 2);
    var sum = Object.values(t.d.bank).reduce(function (n, v) { return n + v; }, 0);
    records().forEach(function (l) {
      sum += l.paid;
      for (var d = 0; d < l.n; d++) sum += rule.price[l.k][d];
    });
    var seen = new Set(), bonus = 0;
    t.links().forEach(function (p) {
      var row = rule.pairs[p.row];
      [p.a, p.b].forEach(function (l) {
        var key = p.row + '/' + l.i;
        if (seen.has(key) || !l.n || l.stored) ok = false;
        seen.add(key);
      });
      if (p.plus !== row[2] || p.plus < 2 || p.plus > 4) ok = false;
      bonus += row[2];
    });
    if (t.pop() !== records().reduce(function (n, l) {
      return l.n ? n + M.BY[l.k].p * Math.pow(2, l.n - 1) + l.b[1] : n;
    }, bonus)) ok = false;
    if (sum !== earned || t.d.rank < rank || t.count() > 30 || t.signs() > 5 || t.d.broken) ok = false;
    if (a % 41 === 0 && !t.lots().every(function (l) { return t.can(l.x, l.z, l.r, l.i); })) ok = false;
    if (!ok) break;
    rank = t.d.rank;
  }
  ck('でたらめ2万回・正解の合計、重なり、段階、収納・移動と住人、組ごとの加算上限', ok && upgrades && answers && changes, [a, answers, changes, upgrades]);
})();
// 隣り合う棟の間隔は外周どうし。向き、道路、距離の境目、同じ相手の取り合い。
(function () {
  var t = M.make(null, 0); t.d.free = 12;
  var h = t.place('ie', -22, -38, 0), a = t.place('pan', -37, -38, 0);
  ck('はしから6マスで家とパン、7マスで離れる', t.pop() === 10 && t.move(a.i, -38, -38, 0) && t.pop() === 7 &&
    t.preview('pan', -37, -38, a.i)[0].other === h && t.move(a.i, -37, -38, 0));
  var b = t.place('pan', -12, -38, 0), ok = true;
  for (var i = 0; i < 20000; i++) {
    var l = i % 2 ? a : b;
    if (i % 3 === 0) t.store(l.i);
    else t.move(l.i, l === a ? -37 : -12, -38, 0);
    if (t.pop() !== 10 + (!a.stored || !b.stored ? 3 : 0)) ok = false;
  }
  ck('同じ家にパンの店2つ、移動・収納2万回でも1組まで', ok);
  t.move(a.i, -37, -38, 0); t.move(b.i, -12, -38, 0);
  t.place('ie2', -37, -28, 2);
  ck('別々の家と店は2組、各棟は同じ組に1回まで', t.links().length === 2 && t.pop() === 19);
  t = M.make(null, 0); t.d.free = 1; t.place('ie', -38, -38, 0);
  var sign = t.place('pan', -29, -38, 0);
  ck('看板にはまだ住まない', !t.links().length && t.pop() === 4);
  while (sign.job) t.answer(sign.i);
  t.d.rank = 1;
  ck('完成で加算、増築中にも1組', t.pop() === 10 && t.upgrade(sign.i) && t.links().length === 1);
})();
// 記念の境目は組の3人分でまたぐ。離した後に再び達しても、2つ目は出ない。
rule.monuments.forEach(function (row, index) {
  var d = { v: 1, k2: 1, b: {}, free: 2, w: [] };
  for (var i = 0; i < row[0] - 10; i++) d.w.push(['ike', 0]);
  var t = M.make(d, 0);
  t.place('ie', -22, -38, 0); var l = t.place('pan', -38, -38, 0);
  var ok = t.pop() === row[0] - 3 && t.nextGift()[1] === row[1];
  t.claim(); t.move(l.i, -37, -38, 0);
  var rank = d.rank, note = t.claim();
  ok = ok && t.pop() === row[0] && note && note.gift === row[1];
  t.move(l.i, -38, -38, 0);
  ok = ok && t.pop() === row[0] - 3 && d.rank === rank;
  t.move(l.i, -37, -38, 0);
  ck(row[0] + '人に戻っても記念は1つだけ', ok && !t.claim() && t.medals().length === index + 1);
});
var fullTown;
(function () {
  var t = layout(30), ok = true;
  function grow(l) { if (!t.upgrade(l.i)) ok = false; while (l.job) t.answer(l.i); }
  ck('星1、次は道だけ、まだ1つも敷いていない', t.d.stars === 1 && t.nextStar().key === 'road' && t.nextStar().left === 40);
  var gifts = t.medals().map(function (l) { return l.k; });
  ck('20・60人を超えたら2つ手元へ', same(gifts, ['hanamon', 'izumi']) && t.claim().gift === 'izumi' && !t.claim());
  for (var j = 0; j < 4; j++) { t.roadStart(); t.roadFinish(); }
  grow(t.get(16)); grow(t.get(17));
  ck('手元の道40では星は増えない', t.d.stars === 1);
  for (var z = -38; z < 38 && t.tiles(); z++) for (var x = -38; x < 38 && t.tiles(); x++) t.pave(x, z);
  ck('星2は敷いた道40・組3以上・レベル2以上が2棟', t.d.stars === 2 && t.claim().stars === 2 && !t.claim());
  for (j = 18; j < 22; j++) grow(t.get(j));
  ck('星3は15棟以上・組6以上・レベル2以上が6棟', t.d.stars === 3 && !t.nextStar() && t.claim().stars === 3 && !t.claim());
  var first = Object.keys(t.d.paths)[0].split(',').map(Number);
  t.pave(first[0], first[1], true);
  t.lots().forEach(function (l) { while (l.n < 3 && ok) grow(l); });
  ck('星取得後に道を消しても残る、記念4種', ok && t.d.stars === 3 && t.medals().length === 4 && t.d.rank === 3 && !t.nextGift());
  var d = clone(t.d);
  ['places', 'awards', 'shown', 'stars', 'lit'].forEach(function (k) { delete d[k]; });
  d.paths[first.join()] = 1;
  t = M.make(d, 0, 1);
  ck('以前の町は最後の記念と星だけ1回', same(t.claim(), { gift: 'hoshitou', stars: 3 }) && !M.make(clone(t.d), 0).claim());
  var pop = t.pop();
  t.medals().forEach(function (l, i) {
    var p = slots[30 + i];
    if (!l.stored || !t.move(l.i, p.x, p.z, p.r) || !t.site(l.i) || t.upgrade(l.i) || t.ask(l.i) || t.love(l.i) || t.place(l.k, 25, 25, 0)) ok = false;
    for (var r = 0; r < 4; r++) {
      var c = M.cells(l.k, r, 0, 1);
      if (!Object.keys(c).length || Object.keys(c).some(function (k) {
        var a = k.split(',').map(Number);
        return Math.min.apply(null, a) < 0 || a[0] > 8 || a[1] > 13 || a[2] > 8;
      })) ok = false;
    }
  });
  fullTown = M.make(clone(t.d), 0, 1);
  ck('30棟と記念4棟の実配置・回転・再読込、記念は人数を増やさない', ok && fullTown.count() === 30 && fullTown.lots().length === 34 && fullTown.pop() === pop && !fullTown.d.broken);
  var corrupt = clone(t.d); corrupt.places.izumi = { x: 0, z: 0, r: 1 };
  var repair = M.make(corrupt, 0);
  ck('壊れた記念はその1棟だけ収納、元の文字を保存', repair.d.broken.length === 1 && repair.medals()[1].stored && repair.lots().length === 33);
  for (var n = 0; n < 20; n++) {
    t.lots().slice().forEach(function (l) { if (!t.store(l.i)) ok = false; });
    t = M.make(clone(t.d), 0);
    if (t.pop() >= pop || t.d.stars !== 3 || t.d.rank !== 3 || t.medals().length !== 4 || t.claim()) ok = false;
    t.stored().concat(t.medals()).forEach(function (l) {
      var p = fullTown.get(l.i);
      if (!t.move(l.i, p.x, p.z, p.r)) ok = false;
    });
  }
  ck('収納と再配置でも星・段階・記念は下がらず重複しない', ok && t.pop() === pop && !t.claim());
})();
ck('場所と種類の順は旧版のまま', same(M.LOTS, old.LOTS) && same(M.KIND.map(function (k) { return k.k; }), old.KIND.map(function (k) { return k.k; })));
var shapes = 0, errors = bad;
M.KIND.forEach(function (k) {
  var p = rule.price[k.k];
  ck(k.k + 'の値段', p.length === 3 && p.every(function (v, i) { return v >= [5, 15, 30][i] && v <= [10, 25, 50][i]; }));
  for (var r = 0; r < 4; r++) for (var n = 1; n <= 3; n++) {
    for (var love = 0; love < 4; love++) {
      var prev = n === 1 ? old.cells(k.k, r, love) : M.cells(k.k, r, love, n - 1);
      var c = M.cells(k.k, r, love, n), keys = Object.keys(c);
      var ok = n === 1 ? same(c, prev) : keys.length > Object.keys(prev).length;
      keys.forEach(function (s) {
        var a = s.split(',').map(Number), id = c[s] >> 2;
        if (a[0] < 0 || a[2] < 0 || a[0] > 8 || a[2] > 8 || a[1] < 0 || a[1] > 11 || id !== C.FILL && !C.BY[id]) ok = false;
        if (id === C.KEY.door.id) {
          var dir = C.DIR[r];
          for (var h = 0; h <= 1; h++) if (c[[a[0] + dir[0], h, a[2] + dir[2]].join()] != null) ok = false;
        }
      });
      if (n > 1 && !love) {
        var pending = new Set(keys), stack = keys.filter(function (key) { return key.split(',')[1] === '0'; });
        while (stack.length) {
          var key = stack.pop();
          if (!pending.delete(key)) continue;
          var xyz = key.split(',').map(Number);
          for (var axis = 0; axis < 3; axis++) {
            xyz[axis]++; stack.push(xyz.join()); xyz[axis] -= 2; stack.push(xyz.join()); xyz[axis]++;
          }
        }
        if (pending.size) ok = false;
      }
      if (love === 0) {
        var base = n === 1 ? {} : prev, half = M.pile(k.k, r, love, n, 0.5);
        var add = keys.filter(function (s) { return !base[s]; }), on = add.filter(function (s) { return half[s]; });
        var top = Math.max.apply(null, on.map(function (s) { return +s.split(',')[1]; }));
        if (on.length !== Math.floor(add.length / 2) || add.some(function (s) { return !half[s] && +s.split(',')[1] < top; })) ok = false;
      }
      if (!ok) ck('形・元の段・ドア ' + [k.k, r, n, love], false);
    }
    shapes++;
  }
});
ck('17種×3段×4方向、なかよし0〜3、段1は元と全マス一致、入口・9×9×12・増築は地面からつながる', shapes === 204 && errors === bad, shapes);
// 箱を選ぶ前と後、古い町、移動中も、同じ保存を再読込する。
var festiveTown;
(function () {
  var R = require('../../data/rules.json'), game = require('../../js/core.js').make(R, require('../../js/engine.js'), require('../../data/town.json'), require('../../js/kyouka.js'));
  var winter = '2027-03-31', spring = '2027-04-01', s = game.newSave(5);
  var kinds = Object.keys(rule.decoration.patterns), cold = R.zai.seasons[0].list;
  var original = clone(s); original.tane = 117;
  original.zai = { kin: 18, tairu: -2, suisho: 8 };
  original.tochi = { m: saved(4), br: { b: 300, s: 70, t: 80, v: 2 } };
  var want = clone(original.zai);
  for (var j = 0; j < 23; j++) {
    var z = R.zai.list[j % R.zai.list.length];
    want[z.k] = (want[z.k] || 0) + z.n;
  }
  var t = M.make(original.tochi.m, 0, 2);
  ck('r5 旧記録の材料・ふつうのブロックは完全一致', game.bricks(original, 0) === 300 + 37 * 8 &&
    Object.keys(want).length === Object.keys(game.zaiHave(original)).length &&
    Object.keys(want).every(function (k) { return game.zaiHave(original)[k] === want[k]; }));
  ck('r5 4季と冬の4材料、1箱6個', R.zai.seasons.length === 4 && cold.length === 4 &&
    cold.every(function (a) { return a.n === 6 && C.KEY[a.k].zai && C.KEY[a.k].id > 154; }) &&
    Array.from({ length: 12 }, function (_, i) { return i + 1; }).every(function (month) {
      var day = '2028-' + String(month).padStart(2, '0') + '-01';
      return same(game.zaiMenu(day), R.zai.list.concat(R.zai.seasons[Math.floor((month - 1) / 3)].list));
    }));
  game.ieNow = function () { return 'ie'; };
  var bricks = game.bricks(s, 0);
  game.tane(s, '', winter, 4);
  var ok = game.zaiChoose(s, 'kin', winter) && game.zaiNext(s, winter).on === 4 &&
    game.zaiChoose(s, 'shimo', winter) && game.zaiNext(s, winter).on === 4;
  s = clone(s); game.tane(s, '', winter);
  ck('r5 4問で選び直し、5問目の箱だけ変わり次は元の順番', ok && game.zaiHave(s).shimo === 6 &&
    !game.zaiHave(s).tairu && game.zaiAt(0, s).k === 'shimo' && game.zaiNext(s, winter).k === R.zai.list[1].k &&
    game.bricks(s, 0) === bricks + 40 && !game.zaiChoose(s, 'shimo', spring));
  (function () {
    // 古い版の計算（選んだ印を見ず、いつもの箱＋差分）でも、同じ数になる。
    var old = Object.assign({}, s.zai), now = game.zaiHave(s), k;
    for (var i = 0; i < game.zaiBox(s); i++) { var z = R.zai.list[i % R.zai.list.length]; old[z.k] = (old[z.k] || 0) + z.n; }
    ck('r8 選んだ箱は、古い版の計算でも二重にならない', Object.keys(Object.assign({}, old, now)).every(function (k) { return (old[k] || 0) === (now[k] || 0); }));
  })();
  game.zaiChoose(s, 'yukihana', winter);
  game.tane(s, '', spring, 5);
  ck('r5 月をまたぐ未受取箱は通常順、受け取った材料は残り、翌冬また選べる',
    game.zaiHave(s).shimo === 6 && game.zaiHave(s).irop === 6 && !game.zaiHave(s).yukihana &&
    game.zaiChoose(s, 'shimo', '2028-01-01') && game.zaiChoose(s, null, '2028-01-01') && !s.zaiWant);
  var written, writes = 0;
  function save() { written = clone(s); writes++; }
  function left(k) { return game.zaiHave(s)[k] || 0; }
  function set(i, slot, on) { return game.decorate(s, t, i, slot, on, left, save); }
  function reopen() { s = clone(written); t = M.make(clone(s.tochi.m2), 0, 2); }
  t = M.make(null, 0, 1); t.d.free = 0;
  var bakery = t.place('pan', -38, -38, 0);
  s = game.newSave(4);
  for (j = 0; j < 4; j++) {
    game.zaiChoose(s, 'yukihana', winter);
    game.tane(s, '', winter, 5);
    s = clone(s);
  }
  ok = left('yukihana') === 24 && !set(bakery.i, 1, true) && !writes;
  while (bakery.job) t.answer(bakery.i);
  ok = ok && set(bakery.i, 1, true) && writes === 1;
  reopen();
  game.tane(s, '', spring, 5);
  ck('r5 選んだ4箱で完成後にだけ飾れる。翌月も装着中は手元0で、外すと24個',
    ok && s.seen.dk_want && !left('yukihana') && t.adorn(t.get(bakery.i))[1] === 'yukihana' &&
    set(bakery.i, 1, false) && left('yukihana') === 24 && writes === 2);
  writes = 0;
  s = game.newSave(4); s.zai = { hoshi: 12, yukihana: 24 };
  t = M.make(saved(1), 0, 2); t.d.rank = 3;
  var start = [t.pop(), t.d.stars, t.price('ie', 1)];
  ok = true;
  for (j = 0; j < 100; j++) {
    var prev = writes;
    if (!set(0, 0, true) || !set(0, 1, true) || set(0, 1, true)) ok = false;
    reopen();
    if (left('hoshi') || left('yukihana') || !same(t.adorn(t.get(0)), ['hoshi', 'yukihana']) || writes !== prev + 2) ok = false;
    if (!set(0, 0, false) || !set(0, 1, false) || set(0, 1, false)) ok = false;
    reopen();
    if (left('hoshi') !== 12 || left('yukihana') !== 24 || writes !== prev + 4) ok = false;
  }
  ck('r5 元の区画に2種類を着脱100回。保存は操作ごとに1回、直後に閉じても一致', ok && writes === 400 &&
    same(start, [t.pop(), t.d.stars, t.price('ie', 1)]) && s.seen.dk_decor && s.seen.dk_remove);
  ok = set(0, 1, true) && set(0, 0, true) && t.store(0);
  t = M.make(clone(t.d), 0, 2);
  ok = ok && t.move(0, -38, -38, 0) && t.upgrade(0);
  while (t.get(0).job) t.answer(0);
  t = M.make(clone(t.d), 0, 2);
  ck('r5 春にも冬の在庫で飾れる。収納・再配置・レベル2で保持', ok && !game.zaiMenu(spring).some(function (a) { return a.k === 'yukihana'; }) &&
    t.get(0).n === 2 && same(t.adorn(t.get(0)), ['hoshi', 'yukihana']) && set(0, 1, false) && left('yukihana') === 24);
  t = M.make(null, 0, 2); t.d.free = 1;
  var park = t.place('kouen', -38, -38, 0);
  s = game.newSave(2); s.zai = { tairu: 12 };
  var cfg = { have: game.zaiHave(s) }, land = C.make(null, cfg);
  function hand(k) { return land.left(C.KEY[k].id); }
  land.put(2, B, 4, C.KEY.tairu.id);
  ok = !game.decorate(s, t, park.i, 0, true, hand, save);
  land.undo(); ok = ok && game.decorate(s, t, park.i, 0, true, hand, save);
  cfg.traded = true; cfg.have = game.zaiHave(s);
  ok = ok && !land.redo().ok && !game.exchange(s, 'pan', 0, 0, hand);
  ok = ok && t.store(park.i) && t.move(park.i, -38, -38, 1) && set(park.i, 0, false);
  var undo = game.exchange(s, 'pan', 0, 0, left);
  ck('r5 置いた材料と飾りは二重に使えない。交換・やり直し・移動・収納の合計',
    ok && undo && left('tairu') === 11 && !set(park.i, 0, true) && undo() && left('tairu') === 12);
  ok = kinds.length === 5;
  kinds.forEach(function (k) {
    var a = rule.decoration.patterns[k].map(function (p) { return p[0]; });
    for (var n = 1; n <= 3; n++) for (var r = 0; r < 4; r++) {
      var c = M.cells(k, r, 3, n), source = clone(c), both = M.dressed(c, k, r, a);
      [0, 1].forEach(function (slot) {
        var single = a.slice(); single[slot] = null;
        if (same(both, M.dressed(c, k, r, single)) || !Object.values(both).includes(C.KEY[a[slot]].id * 4)) ok = false;
      });
      if (!same(c, source) || Object.keys(both).some(function (key) {
        var p = key.split(',').map(Number);
        return Math.min.apply(null, p) < 0 || p[0] > 8 || p[2] > 8 || p[1] > 11;
      })) ok = false;
    }
  });
  ck('r5 5種×3レベル×4方向、飾り10種の重ね付け、元の形は不変', ok);
  ['pan', 'fusha', 'kouen'].forEach(function (k) {
    var material = rule.decoration.patterns[k][0][0], good = true;
    for (var n = 1; n <= 3; n++) for (var r = 0; r < 4; r++) {
      var base = M.cells(k, r, 3, n), normal = M.dressed(base, k, r, [material]);
      var added = Object.keys(normal).filter(function (key) {
        return normal[key] !== base[key] && normal[key] >> 2 === C.KEY[material].id;
      });
      function flowers(c) { return Object.values(c).filter(function (v) { return v >> 2 === C.KEY.hana.id; }).length; }
      if (added.length < 12 || flowers(normal) !== flowers(base)) good = false;
      for (var z = 6; z <= 8; z++) for (var y = 0; y < 2; y++) {
        var key = [[4,y,z], [z,y,4], [4,y,8-z], [8-z,y,4]][r].join(',');
        if (normal[key] !== base[key]) good = false;
      }
    }
    ck('r6 いつもの飾りが12マス以上、入口と花を残す 3レベル×4方向 ' + k, good);
  });
  t = M.make(null, 0, 2); t.d.free = 30; t.d.rank = 3;
  s = game.newSave(4); s.zai = {};
  game.zaiMenu(winter).forEach(function (a) { s.zai[a.k] = 1000; });
  slots.slice(0, 30).forEach(function (p, i) {
    var l = t.place(kinds[i % kinds.length], p.x, p.z, p.r);
    for (var n = 0; n < 2; n++) { t.upgrade(l.i); while (l.job) t.answer(l.i); }
  });
  var near = t.nearDecor({ x: -34, z: -34 });
  ck('r5 材料の札は近い2軒だけ', near.length === 2 && near[0].i === 16);
  var pop = t.pop(), stars = t.d.stars;
  ok = t.lots().every(function (l) { return set(l.i, 0, true) && set(l.i, 1, true); });
  reopen();
  ck('r5 30軒60飾り。人口・星が同じで札は消える', ok && !t.nearDecor({ x: 1, z: 0 }).length &&
    t.pop() === pop && t.d.stars === stars && t.count() === 30 && t.lots().every(function (l) { return l.n === 3 && t.adorn(l).every(Boolean); }));
  var broken = clone(t.d);
  broken.decorations[16][0].n = 999;
  var repaired = M.make(broken, 0, 2);
  ck('r5 異常な飾りは元の文字を残し、その1個だけ外す。材料の不正な返却なし',
    !repaired.decorate(16, 0, false, left) && repaired.adorn(repaired.get(16))[1] === 'yukihana' &&
    repaired.adorn(repaired.get(17)).every(Boolean) && repaired.d.broken.some(function (r) { return r[1].includes('999'); }));
  t.medals().forEach(function (l, i) { var p = slots[30 + i]; t.move(l.i, p.x, p.z, p.r); });
  festiveTown = t;
})();
// 本番の V.lot と歩行時の描画範囲を使う。Node では模様を描く2D canvasだけ代用。
(function () {
  global.window = global;
  global.document = { createElement: function () { return { getContext: function () {
    return new Proxy({}, { get: function (o, k) { return o[k] || function () {}; } });
  } }; } };
  require('../../../game/gm3d_lib.js'); require('../view.js');
  var T = GM_THREE.THREE, v = TochiView.make(T, new T.Scene(), true);
  var parkOK = true, rimOK = true;
  for (var r = 0; r < 4; r++) {
    for (var n = 1; n <= 3; n++) {
      var cells = M.cells('kouen', r, 0, n), park = v.lot(cells, false, null, { k: 'kouen', r: r, n: n });
      // 元の小さなすべり台を引き、目印の面を除いた残りと比べる。
      var oldSlide = v.lot({ '2,0,4': C.KEY.suberidai.id * 4 }).tris;
      var markTris = (park.markEnd - park.markStart) / 2;
      if (park.tris - markTris !== v.lot(cells).tris - oldSlide + 10) parkOK = false;
    }
    var smith = v.lot(M.cells('kajiba', r, 0, 3), false, null, { k: 'kajiba', r: r, n: 3 });
    var points = smith.children[0].geometry.attributes.position.array, top = new Set();
    for (var j = 0; j < points.length; j += 3) {
      if (points[j + 1] === 12) top.add(points[j] + ',' + points[j + 2]);
    }
    if (top.size !== 8) rimOK = false;
  }
  ck('r6 公園は全段・4方向で台が上面と側面の5面', parkOK);
  ck('r6 かじ屋の煙突の上端は4方向とも外周4点と内周4点', rimOK);
  // 地図の正射影カメラと同じ向き。9×9の台の見かけの幅を70pxにそろえる。
  var camera = new T.OrthographicCamera(-9,9,9,-9,0.1,80);
  camera.position.set(6,28,20); camera.lookAt(0,0,0); camera.updateMatrixWorld();
  var unit = 70 / (9 * 26 / Math.hypot(20,6)), shortest = Infinity, measured = 0, clear = true, fits = true, boards = true;
  var point = new T.Vector3();
  M.KIND.map(function (k) { return k.k; }).concat(Object.keys(M.SPECIAL)).forEach(function (k) {
    var pattern = rule.decoration.patterns[k];
    for (var n = 1; n <= (M.SPECIAL[k] ? 1 : 3); n++) for (var r = 0; r < 4; r++) {
      var lot = { k: k, n: n, r: r }, base = M.cells(k,r,3,n);
      for (var mask = 0; mask < (pattern ? 4 : 1); mask++) {
        var keys = pattern && pattern.map(function (row,i) { return mask & (1 << i) ? row[0] : null; });
        var c = M.dressed(base,k,r,keys), g = v.lot(c,false,null,lot);
        var attr = g.children[0].geometry.attributes.position, bounds = new T.Box3();
        for (var j = g.markStart; j < g.markEnd; j++) {
          point.fromBufferAttribute(attr,j);
          if (point.x < -0.001 || point.z < -0.001 || point.x > 9.001 || point.z > 9.001 || point.y < 0 || point.y > 14.001) fits = false;
          point.addScalar(-4.5).project(camera);
          if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1) fits = false;
          bounds.expandByPoint(point);
        }
        if (!M.SPECIAL[k] && k !== 'ie' && k !== 'ie2') {
          var size = bounds.getSize(new T.Vector3());
          shortest = Math.min(shortest, Math.max(size.x,size.y)*9*unit); measured++;
        }
        // 飾りのあるマスと目印の各面の内側が交わらない。台と屋根の接触は許す。
        var occupied = Object.keys(c).filter(function (key) { return c[key] !== base[key]; }).map(function (key) {
          var p = new T.Vector3().fromArray(key.split(',').map(Number));
          return new T.Box3(p,p.clone().addScalar(1)).expandByScalar(-0.001);
        });
        var face = new T.Vector3();
        for (j = g.markStart; occupied.length && j < g.markEnd; j+=4) {
          // ななめの面は囲みの箱だと広く見積もるので、面の上の点（9×9）で見る。
          var q = [0,1,2,3].map(function (m) { return new T.Vector3().fromBufferAttribute(attr,j+m); });
          for (var u = 0; clear && u <= 8; u++) for (var w = 0; w <= 8; w++) {
            point.copy(q[0]).lerp(q[1],u/8); face.copy(q[3]).lerp(q[2],u/8); point.lerp(face,w/8);
            if (occupied.some(function (box) { return box.containsPoint(point); })) { clear = false; console.log('重なり',k,lot.n,lot.r,point.toArray()); break; }
          }
        }
        v.entrance(g,lot,{});
        g.children.slice(-2).forEach(function (mesh) {
          mesh.geometry.computeBoundingBox();
          var b = mesh.geometry.boundingBox;
          if (Math.min(b.min.x,b.min.z) < 0 || Math.max(b.max.x,b.max.z) > 9) boards = false;
        });
        v.unlot(g);
      }
    }
  });
  ck('r7 15種の目印は投影した長い辺が25px以上。3レベル×4方向・飾りの有無', measured === 324 && shortest >= 25, [measured,shortest.toFixed(2)]);
  ck('r7 目印の面と冬・いつもの飾りは重ならない', clear);
  ck('r7 目印と入口の看板は9×9内、目印は見本の画角内、記念4種を含む', fits && boards);
  function bench(list, dan, love, detail, decorated, sameKind, house) {
    var camera = { position: {} }, times = [], max = 0;
    var groups = list.map(function (l, i) {
      var k = sameKind || (l.special || decorated ? l.k : M.KIND[i % 17].k);
      var c = l.special ? (decorated || fullTown).site(l.i) : M.cells(k, l.r, love, dan);
      if (sameKind && rule.decoration.patterns[k]) c = M.dressed(c,k,l.r,rule.decoration.patterns[k].map(function (a) { return a[0]; }));
      if (decorated && !l.special) c = M.dressed(c, k, l.r, decorated.adorn(l));
      var g = v.lot(c, false, null, detail ? null : { k: k, n: dan, r: l.r });
      if (!detail) v.entrance(g,{k:k, r:l.r},{});
      v.townSides(g); if (!detail) v.distanceLot(g, c);
      g.position.set(l.x, 0, l.z);
      return g;
    });
    // 本番は画面を切り替える。負荷試験では5段目と仲間5体を常に描く条件も測る。
    var candidates = house ? groups.concat([{ tris: house.tris + 10 }]) : groups;
    for (var x = -38; x <= 38; x++) for (var z = -38; z <= 38; z++) {
      var count = house ? house.tris + 10 : 0, start = performance.now();
      camera.position.x = x; camera.position.z = z;
      if (!detail) v.townDetail(candidates, camera.position);
      groups.forEach(function (g) {
        g.children.forEach(function (m) {
          if (!m.visible) return;
          m.onBeforeRender(null, null, camera);
          count += Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3;
        });
      });
      times.push(performance.now() - start);
      max = Math.max(max, count);
    }
    groups.forEach(v.unlot);
    times.sort(function (a, b) { return a - b; });
    return { max: max, CPU中央値ms: times[times.length >> 1].toFixed(4) };
  }
  [0, 3].forEach(function (love) {
    var base = bench(M.LOTS, 1, love, true);
    console.log('基準16棟 レベル1 なかよし' + love + ' 建物のみ・画面外も含む・CPUは描画範囲の選択のみ', base);
    var withGifts = bench(fullTown.lots(), 3, love);
    ck('実配置30棟すべてレベル3＋記念4棟 なかよし' + love, withGifts.max < base.max * 1.1, JSON.stringify(withGifts));
    var dressed30 = bench(festiveTown.lots().filter(function (l) { return !l.special; }), 3, love, false, festiveTown);
    var dressed34 = bench(festiveTown.lots(), 3, love, false, festiveTown);
    var customers = festiveTown.lots().filter(function (l) { return l.k === 'pan'; }).length * 2 * 2;
    ck('r5 全レベル3の30軒60飾り、さらに記念4棟、客の三角数 なかよし' + love,
      festiveTown.lots().length === 34 && dressed34.max + customers < base.max * 1.1, JSON.stringify([dressed30, dressed34, customers]));
    ck('r7 入口看板込み・30軒の三角数とr6との差 なかよし' + love,
      dressed34.max + customers <= 18000 && withGifts.max <= 18000,
      JSON.stringify({ 飾り60個: dressed30.max, 差: dressed30.max - (love ? 11770 : 10348), 客: customers, 記念4軒と客を含む: dressed34.max + customers }));
    [30, slots.length, 45].forEach(function (n) {
      var list = slots.slice(0, n);
      // 45棟は実配置不能。負荷試験だけ、空き地の制限を外した9マス間隔の格子を使う。
      if (n === 45) list = Array.from({ length: n }, function (_, i) { return { x: -35 + i % 7 * 10, z: -35 + Math.floor(i / 7) * 10, r: i % 4 }; });
      var one = bench(list, 1, love), high = bench(list, 3, love);
      if (n === 30) ck('r7 通常17種の30軒・レベル3の三角数とr6との差 なかよし' + love, high.max <= 18000,
        JSON.stringify({ 建物と入口看板: high.max, 差: high.max - (love ? 13500 : 12078) }));
      ck((n === 45 ? '仮配置' : '実配置') + n + '棟・レベル1と3', high.max < base.max * 1.1, JSON.stringify([one, high]));
    });
  });
  var dome = v.monsterHouse(5);
  var combined = bench(slots.slice(0,30),3,3,false,null,null,dome);
  ck('30軒レベル3＋モンスターハウス5段目と仲間5体を同時に描く場合', combined.max <= 18000, combined.max);
  v.unlot(dome);
  var repeated = {};
  M.KIND.forEach(function (kind) {
    var total = bench(slots.slice(0,30),3,3,false,null,kind.k).max;
    repeated[kind.k] = total + (kind.k === 'pan' ? 120 : 0);
  });
  ck('r7 同種30軒を全17種で測定。レベル3・なかよし3、ある飾りと客を含む', Math.max.apply(null,Object.values(repeated)) <= 18000,JSON.stringify(repeated));
  delete global.window; delete global.document;
})();
// 歩ける：門から、どの場所の前へも行ける（建物あり・なし）。建物の前の列（住人の立つ所）は空いている
[M.make(null, 0, 1), m, m16].forEach(function (t, j) { var see = { '0,17': 1 }, q = [[0, 17]]; while (q.length) { var p = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = p[0] + d[0], z = p[1] + d[1], k = x + ',' + z; if (!see[k] && Math.abs(x) < 40 && Math.abs(z) < 40 && !(x > -17 && x < 16 && z > -17 && z < 16) && !t.solid(x, 0, z) && !t.solid(x, 1, z)) { see[k] = 1; q.push([x, z]); } }); } ck((j > 1 ? '建物16' : j ? '建物8つ' : '何も無い町') + '：どの場所の前にも行ける', t.lots().every(function (l) { var f = M.front(l); return see[Math.floor(f[0]) + ',' + Math.floor(f[1])]; })); ck('　門は通れて、さくは通れない', !t.solid(0, 0, 16) && !t.solid(-17, 0, 1) && t.solid(5, 0, 16) && t.solid(-17, 0, 9) && t.solid(38, 0, 0)); });
// 取引の表は全行を検証。重さが増えない行なら、どの順で組み合わせても増えない。
(function () {
  var R = require('../../data/rules.json'), game = require('../../js/core.js').make(R, require('../../js/engine.js'), require('../../data/town.json'), require('../../js/kyouka.js'));
  var weight = rule.weight, keys = Object.keys(weight), s = game.newSave(3), seed = 137, tries = 0;
  function rand(n) { seed = seed * 16807 % 2147483647; return seed % n; }
  function mass(h) { return keys.reduce(function (n, k) { return n + weight[k] * (h[k] || 0); }, 0); }
  ck('材料だけ・全17人の全行で重さが増えない', keys.every(function (k) { return C.KEY[k].zai && !C.KEY[k].of && weight[k] > 0; }) &&
    M.KIND.every(function (k) {
      var rows = rule.trade[k.k];
      return rows.length === 3 && rows.every(function (a) {
        return a[0] !== a[2] && Number.isInteger(a[1]) && Number.isInteger(a[3]) && a[1] > 0 && a[3] > 0 && weight[a[0]] * a[1] >= weight[a[2]] * a[3];
      });
    }));
  s.zai = {}; keys.forEach(function (k) { s.zai[k] = 1500; });
  var reserved = {}, ok = true;
  keys.forEach(function (k) { reserved[k] = 1 + rand(8); });
  function hand(k) { return game.zaiHave(s)[k] - reserved[k]; }
  for (var i = 0; i < 40000 && tries < 20000; i++) {
    var k = M.KIND[rand(17)].k, row = rand(3), a = rule.trade[k][row], enough = hand(a[0]) >= a[1];
    var before = game.zaiHave(s), undo = game.exchange(s, k, 3, row, hand), after = game.zaiHave(s);
    if (enough !== !!undo || !undo && !same(before, after)) ok = false;
    if (mass(after) > mass(before) || !keys.every(function (key) { return after[key] >= reserved[key]; })) ok = false;
    if (undo) tries++;
    if (undo && rand(8) === 0 && (!undo() || undo() || !same(before, game.zaiHave(s)))) ok = false;
  }
  ck('取引2万回・置いた分、負数、重さ、もどすは1回', ok && tries === 20000, JSON.stringify({ 成立: tries, 不足: i - tries }));
  ck('なかよしで3つ目', !game.exchange(s, 'pan', 1, 2, hand) && game.exchange(s, 'pan', 2, 2, hand));
  s = game.newSave(3); s.iet = 5;
  var cfg = { have: game.zaiHave(s) }, land = C.make(null, cfg), sea = C.make(null, cfg), cave = C.make(null, cfg);
  cfg.all = function () { return [land, sea, cave]; };
  var id = C.KEY.tairu.id, left = function (k) { return land.left(C.KEY[k].id); };
  [land, sea, cave].forEach(function (w) { w.put(8, B, 8, id); w.put(9, B, 8, id); });
  ck('家・地下・海に置いた6個を渡せない', !left('tairu') && !game.exchange(s, 'pan', 0, 0, left));
  land.undo(); var once = game.exchange(s, 'pan', 0, 0, left);
  cfg.traded = true; cfg.have = game.zaiHave(s);
  var copies = require('fs').readFileSync(require('path').join(__dirname, '../tochi.js'), 'utf8').match(/Object\.defineProperty\(o, 'traded', \{ get: function \(\) \{ return RULE\.traded; \} \}\)/g);
  ck('r8 地下と海の家にも、交換した印が届く', copies && copies.length === 2);
  (function () {
    // 海の家に置いた物を戻す→渡す→やり直す（tochi.js の sea1 と同じ、設定の写し）。
    var s2 = game.newSave(3); s2.iet = 5;
    var main = { have: game.zaiHave(s2) }, copy = Object.assign({}, main);
    Object.defineProperty(copy, 'traded', { get: function () { return main.traded; } });
    var home = C.make(null, main), dome = C.make(null, copy);
    main.all = copy.all = function () { return [home, dome]; };
    dome.put(8, B, 8, id); dome.undo();
    for (var n = 0; n < 5; n++) home.put(8 + n, B, 9, id);
    var can = game.exchange(s2, 'pan', 0, 0, function (k) { return home.left(C.KEY[k].id); });
    var now = game.zaiHave(s2); Object.keys(now).forEach(function (k) { main.have[k] = now[k]; }); main.traded = true;
    ck('r8 海の家に戻した物を渡した後、やり直しで増えない', !!can && !dome.redo().ok);
  })();
  ck('箱から受け取った材料の交換後もやり直しで増えない', once && cfg.have.tairu === 5 && cfg.have.dairi === 1 && !land.redo().ok && once() && game.zaiHave(s).tairu === 6);
})();
// お願い・注文
var w = C.make(); w.stamp(C.start()); var seen = {}, FIT = [['count', 'plan'], ['count', 'sym', 'plan'], ['rect', 'count', 'sym', 'plan'], ['rect', 'frame', 'sym', 'plan'], ['area', 'peri', 'frame', 'plan']];
// 注文どおりに置く（at＝場所を作る関数）
function build(W, q, at) { var x, y, i; if (q.t === 'count' || q.t === 'sym') { for (i = 0; i < (q.t === 'sym' ? 4 : q.n); i++) { W.put.apply(W, at(i % 6, Math.floor(i / 6)).concat(q.h)); if (q.t === 'sym') W.put.apply(W, at(i, 1).concat(q.g)); } return; } var a = q.a, b = q.b; if (q.t === 'area') { a = q.n === 18 ? 3 : q.n === 20 ? 4 : q.n === 16 ? 4 : 3; b = q.n / a; } if (q.t === 'peri') { a = 2; b = q.n / 2 - 2; }
  if (q.t === 'plan') return q.p.forEach(function (r, y) { r.split('').forEach(function (c, x) { if (c !== '0') W.put.apply(W, at(x, y).concat(c === '1' ? q.h : q.g)); }); });
  for (y = 0; y < a; y++) for (x = 0; x < b; x++) if (q.t !== 'frame' || !x || !y || x === b - 1 || y === a - 1) W.put.apply(W, at(x, y).concat(q.h)); }
for (var lv = 0; lv < 5; lv++) for (var s = 1; s < 300; s++) { var a = M.pickAsk(w, lv, s), X = C.make(); seen[lv + a.t] = 1; if (FIT[lv].indexOf(a.t) < 0 || lv === 0 && a.t === 'count' && a.n > 5 || M.check(w, a).ok || M.check(X, a).why !== 'less') { ck('注文の種類 ' + lv + JSON.stringify(a), false); break; } if (a.tot && (a.tot.length !== 3 || a.tot[0] !== M.size(a) || a.tot[1] === a.tot[0] || a.tot[2] === a.tot[1])) { ck('全部で何こ ' + JSON.stringify(a), false); break; }
  X.stamp([[2, B, 2, a.h], [20, B, 20, a.g || a.h]]); a.s = M.pickAsk(X, lv, s).s; a.s = []; for (var i = 0; i < X.a.length; i++) if (X.a[i] >> 2 === a.h || X.a[i] >> 2 === a.g) a.s.push(i); build(X, a, s % 2 ? function (x, y) { return [10 + x, B, 10 + y]; } : function (x, y) { return [10 + y, B, 20 - x]; }); var k = M.check(X, a); if (!k.ok) { ck('注文どおりなら できる ' + lv + JSON.stringify(a) + JSON.stringify(k), false); break; } X.put(25, B, 25, a.h); if (M.check(X, a).ok) { ck('1こ多いと できない ' + JSON.stringify(a), false); break; } }
ck('学年ごとの注文が全部出る', FIT.every(function (l, i) { return l.every(function (t) { return seen[i + t]; }); }), Object.keys(seen).length);
var X = C.make(), pq = { t: 'plan', h: 20, g: 21, p: ['0110', '1111', '1221', '1221'] }; build(X, pq, function (x, y) { return [5 + x, B + 3 - y, 9]; }); ck('設計図：かべでも よい', M.check(X, pq).ok); X.dye(6, B, 9, 20); ck('設計図：色がちがう', M.check(X, pq).why === 'shape'); X = C.make(); build(X, { t: 'plan', h: 20, g: 21, p: ['1221', '1221', '1111', '0110'] }, function (x, y) { return [5 + x, B + 3 - y, 9]; }); ck('設計図：さかさまは ちがう', !M.check(X, pq).ok);
[['rect', 2], ['rect', 3], ['frame', 3]].forEach(function (z) { var n = [0, 0, 0], N = 0; for (var s = 1; s < 3000; s++) { var a = M.pickAsk(w, z[1], s); if (a.t !== z[0]) continue; if (a.tot.length !== 3 || a.tot[1] === a.tot[2] || a.tot.indexOf(a.tot[0], 1) > 0) n[0] = 1e9; n[a.tot.filter(function (v) { return v < a.tot[0]; }).length]++; N++; } ck('正解の場所が かたよらない ' + z + ' ' + n, n.every(function (v) { return v > N * 0.2 && v < N * 0.5; })); });
X = C.make(); for (i = 0; i < 6; i++) X.put(3 + i, B, 3, 20); ck('まわりの長さ 14', M.check(X, { t: 'peri', h: 20, n: 14 }).ok && M.check(X, { t: 'peri', h: 20, n: 16 }).why === 'less'); ck('広さ：1列だけは 四角に数えない', !M.check(X, { t: 'area', h: 20, n: 6 }).ok);
var all = C.make(); for (var h = 20; h < 30; h++) for (i = 0; i < h - 18; i++) all.put(h, B, 3 + i, h); var al = M.pickAsk(all, 0, 5); ck('色を全部使っていても、いちばん少ない色で出る', al && al.h === 20 && al.s.length >= 2);
m = M.make(saved(1), 0, 2); m._w = w;
ck('注文は1人1日2つまで', m.any('a') === 0 && !!m.ask(0, 'a') && (m.love(0, 'a'), !!m.ask(0, 'a')) && (m.love(0, 'a'), !m.ask(0, 'a')) && m.any('a') === null && m.any('b') === 0 && !!m.ask(0, 'b'));
ck('引っこしても注文の数が残る', m.store(0) && m.move(0, -38, -38, 0) && m.get(0).b[2] === 4);
var q = { t: 'count', h: 20, n: 3 }; w.put(1, B, 25, 20); ck('数：足りない', M.check(w, q).why === 'less'); w.put(5, B, 28, 20); w.put(3, B, 28, 20); ck('数：ぴったり（はなれていてもよい）', M.check(w, q).ok); w.put(6, B, 28, 20); ck('数：多い', M.check(w, q).why === 'more');
q = { t: 'rect', h: 21, a: 2, b: 3 }; for (var x = 0; x < 3; x++) for (var y = 0; y < 2; y++) w.put(20 + x, B + y, 25, 21); ck('長方形：かべでも よい', M.check(w, q).ok); w.undo(); w.put(20, B + 2, 25, 21); ck('長方形：数は同じで 形がちがう', M.check(w, q).why === 'shape'); w.undo(); ck('長方形：足りない', M.check(w, q).why === 'less');
q = { t: 'sym', h: 22, g: 23, n: 6 }; [[0, 22], [1, 23], [2, 22]].forEach(function (c) { w.put(5 + c[0], B, 26, c[1]); w.put(5 + c[0], B + 1, 26, c[1]); }); ck('左右同じ', M.check(w, q).ok); w.dye(5, B, 26, 23); ck('左右がちがう', M.check(w, q).why === 'shape');
// 「まちへ」の着地点と、撮影中に往復する道。体の幅も含めて実際の歩行判定で調べる。
(function () {
  require('../../js/aruku3d.js');
  [fullTown, festiveTown].forEach(function (t, decorated) {
    var ok = t.lots().length === 34;
    var player = Aruku3D.mover({ solidAt: t.solid });
    player.put(0.5, 0.02, 18, Math.PI);
    for (var x = -9; x <= 9; x++) {
      if (!player.free(x, 0.02, 18) || !t.fixed[x + ',17'] || !t.fixed[x + ',18']) ok = false;
    }
    ck('30軒＋記念4軒でも門前に立てて道を往復できる' + (decorated ? '・飾り60個' : ''), ok);
  });
})();
// 案内の記録と、操作にかからない位置の計算
(function () {
  var win = {}, seen = { tc_walk1: 1, tc_buro3: 1 }, writes = 0;
  vm.runInNewContext(require('fs').readFileSync(require.resolve('../tochi.js'), 'utf8'), { document: {}, window: win });
  var T = win.Tochi, actions = 'town pick place sign finish move grow road pair gift trade block gather hit want decor remove'.split(' ');
  function open() { return T.guideState(seen, function () { writes++; }); }
  ck('A3 未完了は再入場のたびに1件。音声は1度。わかったは保存しない', actions.every(function (key) {
    var t = [key, true], items = [[key, false], t, ['other', true]];
    for (var n = 0; n < 6; n++) {
      var g = open(); g.enter('a');
      if (g.next(items) !== t || !g.voice(key) || g.voice(key)) return false;
      g.skip(key); g.enter('a');
      if (g.next([t]) || seen['dk_' + key]) return false;
      g.enter('b'); g.enter('a');
      if (g.next([t]) !== t || !g.voice(key)) return false;
    }
    g.done(key); g.done(key);
    return !open().next([t]) && T.guideState({}).next([t]) === t;
  }) && writes === actions.length);
  var memory = {}, state = T.guideState(memory), town = ['town', true], options = [town, ['want', true], ['decor', true]];
  state.enter('town'); state.skip('town');
  var skipped = !state.enter('town') && !state.next([town]) && !memory.dk_town;
  // 案内を一度も描き直さないうちに土地から町へ戻る。
  var changed = state.enter('walk') && state.enter('town');
  ck('A3 わかったの直後に往復しても材料・飾りより町の案内が先', skipped && changed && state.next(options) === town);
  state.done('town'); state.enter('walk'); state.enter('town');
  ck('A3 実行済みなら町の案内を飛ばす', memory.dk_town && state.next(options)[0] === 'want');
  [[1080, 810], [360, 640]].forEach(function (size) {
    var w = size[0], h = size[1], bw = 308, bh = 65;
    function box(x, y, w, h) { return { left: x, top: y, right: x + w, bottom: y + h }; }
    var pad = [box(8, h - 190, 156, 156), box(w - 150, h - 190, 146, 150), box(w - 132, 152, 120, 90), box(0, 0, w, 96)];
    var withTags = pad.concat([box(42, 255, 76, 48), box(w - 116, 305, 76, 48)]);
    ck('町の案内は材料の札2枚をよける ' + w + 'x' + h, !!T.guideFit(w, h, bw, bh, pad[2], withTags));
    var bar = [box(0, 0, w, 132), box(0, h - 225, w, 225), box(w / 2 - 14, h / 2 - 14, 28, 28)];
    ck('A3 案内と十字キー・ボタンの矩形 ' + w + 'x' + h, [pad, bar].every(function (avoid) {
      return avoid.every(function (r) {
        var p = T.guideFit(w, h, bw, bh, r, avoid);
        return p && p.left >= 0 && p.top >= 0 && p.left + bw <= w && p.top + bh <= h && avoid.every(function (a) {
          return a.right <= p.left || a.left >= p.left + bw || a.bottom <= p.top || a.top >= p.top + bh;
        });
      });
    }));
  });
})();
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
