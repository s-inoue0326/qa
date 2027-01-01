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
      t.d.free === prev.stock() - d.w.length && t.d.carry === (prev.step() || 0) && t.pop() === prev.pop() + d.w.reduce(function (sum, b) { return sum + M.BY[b[0]].p + b[1]; }, 0) &&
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
  var d = saved(16); d.b[3][1] = 0;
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
  ck('都市・レベル3で4倍・お祝いを読み直さない', t.pop() === (start - 21) * 4 + 21 && t.d.rank === 3 && t.celebrate() === 3 && !M.make(clone(t.d), 0).celebrate());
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
    if (sum !== earned || t.d.rank < rank || t.count() > 30 || t.signs() > 5 || t.d.broken) ok = false;
    if (a % 41 === 0 && !t.lots().every(function (l) { return t.can(l.x, l.z, l.r, l.i); })) ok = false;
    if (!ok) break;
    rank = t.d.rank;
  }
  ck('でたらめ2万回・正解の合計、重なり、段階、収納・移動と住人', ok && upgrades && answers && changes, [a, answers, changes, upgrades]);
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
ck('17種×3段×4方向、なかよし0〜3、段1は元と全マス一致、入口・9×9×12', shapes === 204 && errors === bad, shapes);
// 本番の V.lot と歩行時の描画範囲を使う。Node では模様を描く2D canvasだけ代用。
(function () {
  global.window = global;
  global.document = { createElement: function () { return { getContext: function () {
    return new Proxy({}, { get: function (o, k) { return o[k] || function () {}; } });
  } }; } };
  require('../../../game/gm3d_lib.js'); require('../view.js');
  var T = GM_THREE.THREE, v = TochiView.make(T, new T.Scene(), true);
  function bench(list, dan, love, detail) {
    var camera = { position: {} }, times = [], max = 0;
    var groups = list.map(function (l, i) {
      var c = M.cells(M.KIND[i % 17].k, l.r, love, dan), g = v.lot(c);
      v.townSides(g); if (!detail) v.distanceLot(g, c);
      g.position.set(l.x, 0, l.z);
      return g;
    });
    for (var x = -38; x <= 38; x++) for (var z = -38; z <= 38; z++) {
      var count = 0, start = performance.now();
      camera.position.x = x; camera.position.z = z;
      groups.forEach(function (g) {
        if (g.distance) g.distance(camera.position);
        g.children.forEach(function (m) {
          if (!m.visible) return;
          m.onBeforeRender(null, null, camera);
          count += Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3;
        });
      });
      times.push(performance.now() - start);
      max = Math.max(max, count);
    }
    times.sort(function (a, b) { return a - b; });
    return { max: max, CPU中央値ms: times[times.length >> 1].toFixed(4) };
  }
  [0, 3].forEach(function (love) {
    var base = bench(M.LOTS, 1, love, true);
    console.log('基準16棟 レベル1 なかよし' + love + ' 建物のみ・画面外も含む・CPUは描画範囲の選択のみ', base);
    [30, slots.length, 45].forEach(function (n) {
      var list = slots.slice(0, n);
      // 45棟は実配置不能。負荷試験だけ、空き地の制限を外した9マス間隔の格子を使う。
      if (n === 45) list = Array.from({ length: n }, function (_, i) { return { x: -35 + i % 7 * 10, z: -35 + Math.floor(i / 7) * 10, r: i % 4 }; });
      var one = bench(list, 1, love), high = bench(list, 3, love);
      ck((n === 45 ? '仮配置' : '実配置') + n + '棟・レベル1と3', high.max < base.max * 1.1, JSON.stringify([one, high]));
    });
  });
  delete global.window; delete global.document;
})();
// 歩ける：門から、どの場所の前へも行ける（建物あり・なし）。建物の前の列（住人の立つ所）は空いている
[M.make(null, 0, 1), m, m16].forEach(function (t, j) { var see = { '0,17': 1 }, q = [[0, 17]]; while (q.length) { var p = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = p[0] + d[0], z = p[1] + d[1], k = x + ',' + z; if (!see[k] && Math.abs(x) < 40 && Math.abs(z) < 40 && !(x > -17 && x < 16 && z > -17 && z < 16) && !t.solid(x, 0, z) && !t.solid(x, 1, z)) { see[k] = 1; q.push([x, z]); } }); } ck((j > 1 ? '建物16' : j ? '建物8つ' : '何も無い町') + '：どの場所の前にも行ける', t.lots().every(function (l) { var f = M.front(l); return see[Math.floor(f[0]) + ',' + Math.floor(f[1])]; })); ck('　門は通れて、さくは通れない', !t.solid(0, 0, 16) && !t.solid(-17, 0, 1) && t.solid(5, 0, 16) && t.solid(-17, 0, 9) && t.solid(38, 0, 0)); });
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
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
