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
      t.d.free === prev.stock() - d.w.length && t.cash() === (prev.step() || 0) && !t.d.use && t.max() === prev.max() &&
      t.pop() >= prev.pop() && t.lots().every(function (l) { return !t.at(l.i) || t.at(l.i).dan === 1; }), [t.d.free, t.cash()]);
    var again = M.make(clone(t.d), power + 1234, 0, 381);
    ck('冒険・家具は数えず引き継ぎは一度 ' + n, same(again.d, t.d) && again.cash() === t.cash() + 1);
    var back = old.make(clone(again.d), power, 2);
    ck('旧版で開く ' + n, same(back.d.b, d.b) && back.max() === prev.max() && back.offer().length && back.lots().every(function (l) { return !!back.at(l.i) === !!d.b[l.i]; }));
  });
});
var m = M.make(null, 50, 2, 10);
ck('はじめから1つ建てられる', m.stock() === 1 && m.offer().length === 3);
ck('無料で建てる・同じものを重ねない', m.build(0, 'ie') && !m.stock() && !m.d.use && !m.build(0, 'ie'));
m.update(14); m.build(1, 'hatake'); var cash = m.cash();
ck('建てかけをほかの場所と候補へ', m.build(2, 'mise') && m.d.job.i === 2 && m.d.job.k === 'mise' && !m.site(1) && m.progress() === cash && !m.d.use && cash === 4);
var cost = m.cost(); m = M.make(clone(m.d), 555, 2, 10 + cost + 3);
var replay = m.replay();
ck('完成・あまり・再生は一度', m.cash() === 3 && m.d.use === cost && m.at(2).kind.k === 'mise' && replay.from === 4 / cost && replay.to === 1 && !m.replay());
ck('村で段2は不可', !m.build(0, 'ie'));
m.update(5000);
[1, 3, 4, 5, 6, 7].forEach(function (i) { m.build(i, m.offer()[0]); });
ck('8つで いっぱい', m.count() === 8 && !m.build(8, m.offer()[0]));
m16 = M.make(clone(m.d), 1000, 2, 5000);
ck('8つで一度だけ開き、正解は残る', m16.open() && !m16.open() && m16.max() === 16 && m16.cash() === m.cash());
for (var j = 8; j < 16; j++) m16.build(j, m16.offer()[0]);
ck('16で いっぱい', m16.count() === 16 && m16.d.rank === 1 && !m16.stock());
m.love('ie'); var was = m.d.b[0].slice();
ck('引っこし：なかよしも残る', m.move(0) && m.stock() === 1 && m.offer().join() === 'ie' && m.build(0, 'ie') && same(m.d.b[0], was));
ck('前から記録がこわれていても、新しい町で始まる', M.make({ v: 9 }, 5, 1).count() === 0);
(function () {
  var d = saved(16); d.b[3][1] = 0;
  var t = M.make(d, 1007, 0, 1007), start = t.pop();
  ck('引き継ぎのお祝いは最後の1つだけ', t.d.rank === 1 && t.celebrate() === 1 && !t.celebrate());
  var k = t.at(0).kind.k, price = t.price(k, 2);
  t.build(0, k); t.update(1007 + price / 2);
  var frame = t.site(0), before = t.at(0).cells;
  ck('増築は前の段が見える・再計算しない', frame === t.site(0) && Object.keys(before).every(function (s) { return frame[s] === before[s]; }) && t.progress() === price / 2);
  ck('増築の途中でも引っこせる', t.move(0) && t.pop() === start && t.build(0, k) && t.d.job.i === 0 && t.max() === 16);
  t.update(1007 + price);
  ck('段2で人数は2倍・なかよしはそのまま・段3はまだ', t.pop() === start + M.BY[k].p && !t.build(0, k));
  t.update(9000);
  for (var n = 2; n <= 3; n++) for (var i = 0; i < 16; i++) if (t.at(i).dan < n) t.build(i, t.at(i).kind.k);
  ck('都市・段3で4倍・お祝いを読み直さない', t.pop() === (start - 21) * 4 + 21 && t.d.rank === 3 && t.celebrate() === 3 && !M.make(clone(t.d), 0, 2, 9000).celebrate());
  var paid = t.d.use, pop = t.pop(); t.move(0); t.build(0, k);
  ck('段3の引っこしも無料', t.d.use === paid && t.at(0).dan === 3 && t.pop() === pop && !t.build(0, k));
  var back = old.make(clone(t.d), 9000, 0);
  ck('旧版で増築後も読み書きできる', back.at(0).kind.k === k && back.move(0) && back.build(0, k) && back.d.dan[k] === 3);
})();
(function () {
  var seed = 17, ok = true, high = true, payments = 0, t, total, paid, rank;
  function rand(n) { seed = seed * 16807 % 2147483647; return seed % n; }
  for (var a = 0; a < 20000; a++) {
    if (a % 400 === 0) { total = rand(1008); t = M.make(null, total + 60, rand(5), total); paid = rank = 0; }
    var i = rand(t.max()), b = t.at(i), due = t.d.job && t.cost(), k;
    var op = rand(10);
    if (op < 4) { total += rand(39); t.update(total); }
    else if (op === 4 && b) t.move(i);
    else if (op === 5 && b) t.love(b.kind.k, 'a');
    else if (op === 6) t = M.make(clone(t.d), total + rand(500), rand(5), total);
    else {
      var list = t.offer(); k = b ? b.kind.k : list[rand(list.length)];
      var n = b ? b.dan + 1 : 1, moving = !b && t.d.w.length;
      var price = moving || !b && t.d.free ? 0 : rule.price[k][n - 1];
      if (t.build(i, k) && !moving) due = price;
    }
    t.open();
    if (t.d.done) { paid += due; payments++; }
    t.replay();
    if (t.d.rank < rank) high = false;
    rank = t.d.rank;
    if (paid !== t.d.use || t.cash() < 0 || paid + t.cash() !== total - t.d.t0) { ok = false; console.log('不一致', a, paid, total, t.d); break; }
  }
  ck('でたらめ2万回：実際の代金＋残高＝正解増分', ok && payments > 1000, payments);
  ck('段階は下がらない', high);
})();
ck('場所と種類の順は旧版のまま', same(M.LOTS, old.LOTS) && same(M.KIND.map(function (k) { return k.k; }), old.KIND.map(function (k) { return k.k; })));
var shapes = 0, errors = bad;
M.KIND.forEach(function (k) {
  var p = rule.price[k.k];
  ck(k.k + 'の値段', p.length === 3 && p.every(function (v, i) { return v >= [8, 40, 100][i] && v <= [20, 60, 150][i]; }));
  for (var r = 0; r < 4; r++) for (var n = 1; n <= 3; n++) {
    for (var love = 0; love < 4; love++) {
      var prev = n === 1 ? old.cells(k.k, r, love) : M.cells(k.k, r, love, n - 1);
      var c = M.cells(k.k, r, love, n), keys = Object.keys(c);
      var ok = n === 1 ? same(c, prev) : keys.length > Object.keys(prev).length && Object.keys(prev).every(function (s) { return c[s] === prev[s]; });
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
  [0, 3].forEach(function (love) {
    var total = 0, max = 0, raw = 0, camera = { position: {} }, xs = [-40, 40], zs = [-40, 40];
    var list = M.LOTS.map(function (l, i) {
      var k = M.KIND[i].k, g = v.lot(M.cells(k, l.r, love, 3));
      total += v.lot(old.cells(k, l.r, love)).tris;
      raw += g.tris; v.townSides(g); g.position.set(l.x, 0, l.z);
      g.children.forEach(function (m) {
        var box = m.geometry.boundingBox;
        xs.push(l.x + box.min.x, l.x + box.max.x);
        zs.push(l.z + box.min.z, l.z + box.max.z);
      });
      return g;
    });
    // 範囲が変わる全境界の組合せ。画面外の建物も16か所すべて含める。
    xs.forEach(function (x) { zs.forEach(function (z) {
      camera.position.x = x; camera.position.z = z;
      var count = 0;
      list.forEach(function (g) { g.children.forEach(function (m) {
        m.onBeforeRender(null, null, camera); count += m.geometry.drawRange.count / 3;
      }); });
      max = Math.max(max, count);
    }); });
    ck('歩行の三角16か所・なかよし' + love, max > 0 && max < 1.1 * total,
      '旧 ' + total + ' 段3全体 ' + raw + ' 描画最大 ' + max + ' (' + ((max / total - 1) * 100).toFixed(2) + '%)');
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
m = M.make(null, 0, 2); m._w = w; m.build(0, 'ie'); ck('注文は1人1日2つまで', m.any('a') === 0 && !!m.ask(0, 'a') && (m.love('ie', 'a'), !!m.ask(0, 'a')) && (m.love('ie', 'a'), !m.ask(0, 'a')) && m.any('a') === null && m.any('b') === 0 && !!m.ask(0, 'b')); m.move(0); m.build(3, 'ie'); ck('引っこしても 注文の数が残る', m.d.b[3][2] === 2);
var q = { t: 'count', h: 20, n: 3 }; w.put(1, B, 25, 20); ck('数：足りない', M.check(w, q).why === 'less'); w.put(5, B, 28, 20); w.put(3, B, 28, 20); ck('数：ぴったり（はなれていてもよい）', M.check(w, q).ok); w.put(6, B, 28, 20); ck('数：多い', M.check(w, q).why === 'more');
q = { t: 'rect', h: 21, a: 2, b: 3 }; for (var x = 0; x < 3; x++) for (var y = 0; y < 2; y++) w.put(20 + x, B + y, 25, 21); ck('長方形：かべでも よい', M.check(w, q).ok); w.undo(); w.put(20, B + 2, 25, 21); ck('長方形：数は同じで 形がちがう', M.check(w, q).why === 'shape'); w.undo(); ck('長方形：足りない', M.check(w, q).why === 'less');
q = { t: 'sym', h: 22, g: 23, n: 6 }; [[0, 22], [1, 23], [2, 22]].forEach(function (c) { w.put(5 + c[0], B, 26, c[1]); w.put(5 + c[0], B + 1, 26, c[1]); }); ck('左右同じ', M.check(w, q).ok); w.dye(5, B, 26, 23); ck('左右がちがう', M.check(w, q).why === 'shape');
console.log(bad ? 'NG ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
