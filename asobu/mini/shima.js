// ぼうけんアイランド：3Dの島を 歩いて跳んで、8つの「ひかりの たね」をさがす。時間・負け・減る物は無い。問題は shima_core.js、共通の部分は shima_base.js
(function (root) {
  'use strict';
  var D = { id: 'shima', name: 'ぼうけん アイランド', go: 'しまの ぼうけん！', good: 'しまの ぼうけん 大《だい》せいこう！', load: ['shima', '../race/m/props.glb', 'picnic'], size: [-36, 50, 17, -25, 25], start: [2.5, 2, 18.5], far: 44, sky: ['#49aef2', '#c9f1ff'], sea: ['#35b3e8', '#2b9fd8'],
    pal: ['', '#f3dfa6', '#93dd79', '#a6e88b', '#b98b5e', '#a89fb6', '#8f86a3', '#7cc96a', '#e9d08e'], isle: isle };
  root.Mini.add('shima', function (X) { return root.ShimaBase(X, D); });
  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.ShimaCore, P = A.P[0], R = A.P[1], E = A.P[2], S = A.S, NOTE = [523, 587, 659, 784, 880, 1047], SEA = A.SEA, W = null, p = null, set = A.set, top = A.top, cube = A.cube, grass = A.grass, at = A.at, tm = A.tm, tag = A.tag, gone = A.gone, plate = A.plate, seed = A.seed, fmt = A.fmt, wrong = A.wrong, anim = A.anim, save = A.save, lots = A.lots;
    // 8つの場所。p＝たねの場所（なぞの物は 解いた時に出る）。log に入れる名前も これ
    var ID = ['michi', 'bane', 'ana', 'sora', 'hashi', 'ishi', 'kame', 'moyou'], PUZ = { hashi: 1, ishi: 1, kame: 1, moyou: 1 };

    function base(x, z) {   // 高さ（0＝海）
      var an = Math.atan2(z, x), q = Math.hypot(x, z), rim = 20.5 + 1.2 * Math.sin(an * 3 + 1) + 0.8 * Math.sin(an * 5); function box(x0, x1, z0, z1) { return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
      if (box(-40, -12, -4, 9) && x < -12 || x > 12 && z >= -1 && z <= 9) return 0;                    // とび石の海・橋の海
      if (box(-15, -1, 8, 16) || box(3, 14, 11, 17) || box(2, 12, -1, 10)) return 2;                 // なぞの広場は 平ら
      if (q > rim) return 0; var h = q > rim - 2.6 ? 1 : 2, d = Math.hypot(x, z + 9); if (d < 8.4) h = Math.max(h, 8 - Math.floor(Math.max(0, d - 2.6) * 1.05)); return h;
    }
    function build(w) {
      A.ground(base); var x, z, h, i;
      cube(-1, 1, 2, 4, -19, -9, 0); cube(-2, 2, 2, 4, -11, -7, 0); cube(-1, 1, 1, 1, -19, -9, 6); cube(-2, 2, 1, 1, -11, -7, 6);   // 山のほら穴（北から入る）
      cube(13, 16, 0, 8, -13, -10, grass(8));                                                                                       // ばねの岩
      cube(-19, -13, 10, 12, -17, -11, grass(12)); cube(-18, -14, 9, 9, -16, -12, 5); cube(-17, -15, 8, 8, -15, -13, 6); [[-19, -17], [-13, -17], [-19, -11], [-13, -11]].forEach(function (c) { cube(c[0], c[0], 10, 12, c[1], c[1], 0); });   // 空の島
      cube(-33, -28, 0, 1, 0, 5, grass(1)); set(-33, 1, 0, 0); set(-28, 1, 5, 0);                                                    // とび石の先の小島
      var b1 = 13 + w.q.hashi1.len, b2 = b1 + 3 + w.q.hashi2.len; cube(13, 13, 0, 0, 0, 0, 0); cube(b1, b1 + 2, 0, 1, 2, 6, grass(1)); cube(b2, b2 + 4, 0, 1, 1, 7, grass(1)); w.b1 = b1; w.b2 = b2;   // 橋の間の岩と 先の小島
      // 木・家・花。幹は 見えない柱でふさぐ
      A.trees(w, R.tree, [[-7, 3], [-10, -12], [10, -17], [-9, 19], [-14, -5]], { s: 0.85, v: 0.1, up: 3.2, r: 2 }); A.trees(w, R.pine, [[-16, -9], [6, -18], [18, -4]], { s: 0.85, v: 0.1, up: 3.2, r: 2 }); A.trees(w, R.palm, [[-7, -17], [16, 13], [-17, 11], [9, -14], [-6, 1]], { s: 0.95, up: 4.6, r: 2.7 });
      var hx = -11, hz = -3, hy = top(hx, hz), hs = X.mesh(R.house1); hs.position.set(hx, hy, hz); hs.rotation.y = 0.5; hs.scale.setScalar(0.8); w.g.add(hs); A.wall(hx - 2, hx + 1, hy, hz - 2, hz + 1, 4);
      var fl = []; for (i = 0; i < 46; i++) { x = Math.floor((i * 0.618 % 1) * 38) - 19; z = Math.floor((i * 0.381 % 1) * 38) - 19; h = top(x, z); if (h !== 2 || x > 1 && x < 15 && z > -2 && z < 18 || x < 0 && x > -16 && z > 7 && z < 17 || Math.abs(x) < 3 && z < -13) continue; fl.push([x + 0.5, h, z + 0.5, i, 0.7 + i % 3 * 0.15]); } var fm = X.many(E.flower, fl); w.g.add(fm); w.dim.push(fm); var ro = [[18, 0, -8], [-20, 0, 11], [7, 0, 20], [-22, 0, -10], [24, 0, 12]].map(function (q) { return [q[0], 0.1, q[2], q[0], 1.1]; }); w.g.add(X.many(R.rock, ro));
      A.clouds(w, R.cloud, [[-30, 22, -46], [14, 26, -60], [52, 20, -30], [-54, 24, 4], [40, 24, 40], [-20, 27, 56]]);
      // ほら穴の入口のしるし・宝の台
      w.g.add(at(X.mesh(P.dai), 0.5, 2, -8.5), at(X.mesh(P.dai), 15, 9, -11), at(X.mesh(P.dai), -15.5, 13, -13.5));
    }
    function setup(w, q) {
      W = w; p = q; seed('michi', 2, 2, 11); seed('bane', 15, 9.2, -11); seed('ana', 0.5, 2.2, -8.5); seed('sora', -15.5, 13.2, -13.5);
      // 上と下で 少し止まる。5・6さい は 2つ目の床が 大きくて ほとんど動かない（ちょんと跳んでも とどく）
      var e = function (u) { return Math.max(0, Math.min(1, 0.5 - 0.85 * Math.cos(u))); }, far = X.small ? 0.2 : 1.1; A.lift(w, { m: P.lift, at: function (u) { return [-4.2, 7.95 + e(u) * 4.1, -9.5]; }, v: 0.75 }); A.lift(w, { m: P.lift, at: function (u) { return [(X.small ? -8.4 : -8.9) + Math.cos(u) * far, 12.1, -11.5]; }, v: 0.6, h: X.small ? 2.4 : 1.9 });
      A.spring(w, P.spring, 10.5, -11.5, 20.2); hashi(w); ishi(w); kame(w); moyou(w);
      A.stars(w, [[2.5, 15.5, 2.5, 13, 2], [1, 7.5, 0.5, -3, 5], [-1.5, -8.5, -2.5, -9.4, 2], [6, -8.5, 8.6, -11, 3], [5, -18, 1, -20, 3], [-7, 6, -11, 3, 3], [-4, 8.5, -6, 10, 2], [4.5, 9.8, 6, 11, 2], [0.5, -18, 0.5, -13, 3]], [11, 12.6, 14.2].map(function (y, i) { return [10.8 + i * 1.3, y - 3.4 + i * 0.4, -11.5]; }));
    }

    // ---------------- なぞ1：橋（板を ならべて ちょうどの長さ） ----------------
    var BC = ['#ff9f6b', '#7cc8ff', '#ffd54d', '#ff8cc0', '#c79bff'];
    function hashi(w) {
      w.hs = [{ q: w.q.hashi1, x: 13 }, { q: w.q.hashi2, x: w.b1 + 3 }]; w.hs.forEach(function (h, k) { h.k = k; h.put = []; h.done = !!w.found['h' + k]; h.y = 2; h.set = []; });
      w.hn = w.q.hn || 0; for (var k = 0; k < w.hn; k++) { fill(w.hs[k]); } if (w.hn > 1) { if (!w.found.hashi) seed('hashi', w.b2 + 2.5, 2, 4.5); } else plates();
    }
    function cells(q, v) { return v / q.val * q.len; }
    // 板を1まい作る：1ますずつの板を ならべる（はしたは 細い1まい）
    function board(part, n, len, col, dir) { var g = new T3.Group(), m = tm(col); for (var i = 0; i < Math.ceil(n - 1e-6); i++) { var s = Math.min(1, n - i), o = X.mesh(P[part], m); o.scale.x = s; o.position.x = i + s / 2; g.add(o); } return g; }
    // 手前の広場に、えらぶ板と、川の札・ますの印
    function plates() {
      clear(); var h = W.hs[W.hn], q = h.q, i, x = 4, pa = A.paper; if (pa) A.desk('hashi' + W.hn, 6.6, 4.5, 1, function () { fill(h); if (W.miss['hashi' + h.k]) wrong('hashi'); over(h); }); W.pl = pa ? [] : q.v.map(function (v, k) { var n = cells(q, v), l = Math.min(7.6, n * (q.len > 10 ? 0.75 : 0.8)), z = 9 - k * 1.95, g = board('chip', n, 0, BC[k]); g.scale.set(l / n, 1, 1); g.position.set(x, 2, z); W.g.add(g); var tg = tag(fmt(v), 0.86, '#2b2340', '#fffaf0', '#4a3a2a'); tg.position.set(x - 0.55, 2.95, z); W.g.add(tg); var o = { k: k, v: v, g: g, tg: tg, n: n, x: x, z: z }; o.b = plate(x + l / 2, 2, z, l, 1.16, 0.18, function () { lay(o); }, g); return o; });
      h.mk = new T3.Group(); var ce = []; for (i = 0; i < q.len; i++) ce.push([h.x + i + 0.5, SEA + 0.02, 4.5, i % 2 ? '#ffffff' : '#bfeeff', 0.78]); h.mk.add(lots(P.cell, ce)); if (pa) { W.g.add(h.mk); return; } var big = tag(fmt(q.val), 1.7, '#fff', '#d6401f', '#fff'); big.position.set(h.x + q.len / 2, 4.6, 4.5); h.mk.add(big); h.big = big; W.g.add(h.mk);
    }
    function clear() { (W.pl || []).forEach(function (o) { W.g.remove(o.g); gone(o.tg); W.box.splice(W.box.indexOf(o.b), 1); }); W.pl = []; }
    function lay(o) {
      if (A.busy) return; var h = W.hs[W.hn], q = h.q; if (h.put.indexOf(o.k) >= 0) return; A.busy = true; var from = h.put.reduce(function (s, i) { return s + cells(q, q.v[i]); }, 0), g = board('plank', o.n, 0, BC[o.k]), u = 0; W.g.add(g); h.put.push(o.k); o.g.visible = o.tg.visible = false; o.b.off = true; X.tone(330, 0.3, 0.1, 'triangle', 660);
      var it = { g: g, x0: o.x, z0: o.z, x1: h.x + from, n: o.n, o: o }; h.set.push(it);
      anim(0.55, function (u) { var e = u * u * (3 - 2 * u); g.position.set(it.x0 + (it.x1 - it.x0) * e, 2.2 + (h.y - 2.2) * e + Math.sin(u * Math.PI) * 3, it.z0 + (4.5 - it.z0) * e); }, function () {
        X.noise(0.12, 0.2, 240); var r = C.lay(q, h.put); if (r.k === 'ok') { A.busy = false; return bridge(h); }
        if (r.k === 'more') { A.busy = false; solidify(h, it); label(h); return; }
        wrong('hashi'); if (r.k === 'over') { g.rotation.z = 0; X.msg('ながすぎた！', 'ok dg', 1.3); } else X.msg('たりない！', 'ok dg', 1.3); h.hint = true; X.later(function () { undo(h); }, 1150);
      });
    }
    function solidify(h, it) { it.b = { x0: it.x1, x1: it.x1 + it.n, y0: h.y - 0.3, y1: h.y, z0: 3, z1: 6, dx: 0, dy: 0, dz: 0, still: false }; W.box.push(it.b); }   // できあがるまでは 消えるかもしれないので、もどる場所にしない
    // やり直し：置いた板が 手前へ もどる（もどった後は「あと いくつ」を出す）
    function undo(h) { h.set.forEach(function (it) { if (it.b) W.box.splice(W.box.indexOf(it.b), 1); var g = it.g; anim(0.5, function (u) { g.position.set(it.x1 + (it.x0 - it.x1) * u, h.y + Math.sin(u * Math.PI) * 3, 4.5 + (it.z0 - 4.5) * u); }, function () { W.g.remove(g); it.o.g.visible = it.o.tg.visible = true; it.o.b.off = false; }); }); h.set = []; h.put = []; X.later(function () { A.busy = false; label(h); if (h.miss2++ > 0) glow(h); }, 560); h.miss2 = h.miss2 || 0; }
    function glow(h) { var w = C.subsets(h.q.v, h.q.val)[0]; W.pl.forEach(function (o) { o.hint = w.indexOf(o.k) >= 0 && (h.miss2 > 2 || w.indexOf(o.k) === 0); }); }   // 2回目から1まい、3回目から ぜんぶ 光る
    function label(h) { var r = C.lay(h.q, h.put), pos = h.big.position.clone(); gone(h.big); var part = h.put.length && h.hint; h.big = tag(part ? 'あと ' + fmt(r.left) : fmt(h.q.val), 1.7, '#fff', '#d6401f', '#fff'); h.big.position.copy(pos); h.mk.add(h.big); }
    function fill(h) { var g = board('plank', h.q.len, 0, '#ffd9a0'); g.position.set(h.x, h.y, 4.5); W.g.add(g); W.box.push({ x0: h.x, x1: h.x + h.q.len, y0: h.y - 0.3, y1: h.y, z0: 3, z1: 6, dx: 0, dy: 0, dz: 0, still: true }); }
    function bridge(h) { var it = h.set[h.set.length - 1]; solidify(h, it); h.set.forEach(function (i) { i.b.still = true; }); over(h); }
    function over(h) { X.burst(h.x + h.q.len / 2, 3, 4.5, 30, 5); X.snd('friend'); X.msg('わたれる！', 'ok dg', 1.4); if (h.big) { h.big.visible = false; gone(h.big); } W.g.remove(h.mk); W.hn++; W.q.hn = W.hn; W.idle = 0; if (W.hn < 2) { X.later(function () { plates(); X.tone(600, 0.2, 0.08); }, 900); } else { clear(); seed('hashi', W.b2 + 2.5, 2, 4.5, true); } save(); }

    // ---------------- なぞ2：とび石（きまりの順） ----------------
    function ishi(w) {
      var q = w.q.ishi; w.is = []; w.in = w.found.ishi ? 5 : w.q.is || 0; q.rows.forEach(function (r, i) { r.forEach(function (v, j) { var x = -14.4 - i * 2.75, z = 2.5 + (j - 1) * 2.75, m = X.mesh(P.stone, tm('#dfe6f5')); m.position.set(x, 1.3, z); w.g.add(m); var tg = tag(fmt(v), 0.95), o = { i: i, j: j, v: v, m: m, x: x, z: z, y: 1.3, sink: 0, tg: tg, ok: v === q.seq[i] }; tg.position.set(x, 2.55, z); w.g.add(tg); o.b = { x0: x - 0.95, x1: x + 0.95, z0: z - 0.95, z1: z + 0.95, y0: 0.4, y1: 1.34, dx: 0, dy: 0, dz: 0, still: false, stone: o }; w.box.push(o.b); w.is.push(o); if (i < w.in && o.ok) lit(o); }); });
      var s = q.by === 1 && S.lv === 'k' ? '1 → 2 → 3' : fmt(q.seq[0]) + ' → ' + fmt(q.seq[1]) + ' → ？', tg = tag(s, 1.15, '#fff', '#2f6fd8', '#fff'); tg.position.set(-27.5, 4.7, 2.5); tg.scale.multiplyScalar(1.7); w.g.add(tg); w.sg = tg; if (!w.found.ishi && w.in >= 5) seed('ishi', -30.5, 2, 2.5); else if (!w.found.ishi) seed('ishi', -30.5, 2, 2.5);
      if (A.paper && w.in < 5 && !w.found.ishi) A.desk('ishi', -11, 5.8, 1, function () { w.is.forEach(function (o) { if (!o.ok || o.lit) return; o.sink = 0; o.b.dy = 0; o.y = 1.3; o.b.y1 = 1.34; o.b.y0 = 0.4; o.m.position.y = 1.3; lit(o); X.burst(o.x, 1.6, o.z, 8, 3); }); w.in = w.q.is = 5; X.msg('わたれる！', 'ok dg', 1.4); });
    }
    function lit(o) { o.lit = o.b.still = true; o.m.traverse(function (m) { if (m.isMesh) m.material = tm('#ffd84d'); }); }
    function step(o, dt) {   // 石に のった
      if (o.lit || o.sink) return; if (A.paper) { o.sink = 0.01; X.tone(300, 0.6, 0.12, 'triangle', 120); return; } if (o.ok && o.i === W.in) { W.in++; W.q.is = W.in; lit(o); W.idle = 0; X.tone(NOTE[o.i], 0.3, 0.14, 'triangle'); X.burst(o.x, 1.6, o.z, 12, 3); p.safe = { x: o.x, y: 1.4, z: o.z, yaw: Math.PI / 2 }; save(); return; }
      o.sink = 0.01; if (o.i !== W.in) return X.tone(300, 0.6, 0.12, 'triangle', 120); wrong('ishi'); X.tone(300, 0.6, 0.12, 'triangle', 120); if ((W.miss.ishi || 0) > 1) W.is.forEach(function (s) { s.hint = s.ok && s.i === W.in; });
    }
    function stonesTick(dt) { W.is.forEach(function (o) { if (o.sink) { o.sink += dt; var y = o.sink < 0.45 ? 1.3 + Math.sin(o.sink * 40) * 0.05 : o.sink < 2.4 ? Math.max(-0.6, 1.3 - (o.sink - 0.45) * 2.6) : Math.min(1.3, -0.6 + (o.sink - 2.4) * 2); o.b.dy = y - o.y; o.y = y; o.b.y1 = y + 0.04; o.b.y0 = y - 0.9; o.m.position.y = y; o.tg.position.y = y + 1.25; if (o.sink > 3.5) { o.sink = 0; o.b.dy = 0; } } o.m.scale.setScalar(o.hint && !o.lit && !X.still ? 1 + Math.abs(Math.sin(A.t * 5)) * 0.1 : 1); o.tg.visible = !A.paper && p.x < -4 && (o.lit || o.i <= W.in + 1); }); var o = p.ride && p.ride.stone; if (!o) { W.on = null; return; } if (W.on !== o) { W.on = o; W.onT = 0; } W.onT += dt; if (W.onT > (o.ok ? 0.05 : 0.28)) step(o, dt); }   // かすっただけでは まちがいに しない

    // ---------------- なぞ3：カメの お使い（道順） ----------------
    var KX = -13, KZ = 9.4, KS = 1.25, RY = { u: 0, r: -Math.PI / 2, d: Math.PI, l: Math.PI / 2 };
    function kp(c) { return [KX + (c[0] + 0.5) * KS, KZ + (c[1] + 0.5) * KS]; }
    function kame(w) {
      var q = w.q.kame, x, y, ce; ce = []; for (y = 0; y < 5; y++) for (x = 0; x < 5; x++) { var z = kp([x, y]); ce.push([z[0], 2, z[1], (x + y) & 1 ? '#ffe9b8' : '#fff6dd']); } w.g.add(lots(P.cell, ce)); q.b.forEach(function (b) { var z = kp(b); w.g.add(at(X.mesh(P.block), z[0], 2.04, z[1])); set2(b); }); function set2(b) { var z = kp(b); w.box.push({ x0: z[0] - 0.5, x1: z[0] + 0.5, z0: z[1] - 0.5, z1: z[1] + 0.5, y0: 2, y1: 2.9, dx: 0, dy: 0, dz: 0, still: true }); }
      w.km = X.mesh(P.kame); w.km.scale.setScalar(1.05); w.kn = new T3.Group(); w.kn.add(w.km); w.km.rotation.y = Math.PI; w.g.add(w.kn); w.prog = ''; home(); var g = kp(q.g); if (w.found.kame || w.q.km) { w.kn.position.set(g[0], 2.05, g[1]); if (!w.found.kame) seed('kame', g[0], 2, g[1]); }
      if (!w.found.kame && !w.q.km) { w.gem = X.mesh(P.seed); w.gem.position.set(g[0], 2.1, g[1]); w.gem.scale.setScalar(0.85); w.g.add(w.gem); cage(w, g); }
      var cx = -3.9, cz = 12.6, d = 1.36; [['u', 0, -1, '#8fd0ff'], ['r', 1, 0, '#ffb3c7'], ['d', 0, 1, '#a8e89a'], ['l', -1, 0, '#ffd98a']].forEach(function (k) { var m = pd(cx + k[1] * d, cz + k[2] * d, k[3], 'arrow', RY[k[0]], function () { add(k[0]); }); }); pd(cx, cz, '#ff8a1f', 'go', 0, go); pd(cx + d, cz + d + 0.0, '#d8d3e2', 'undo', 0, function () { if (W.prog) { W.prog = W.prog.slice(0, -1); X.tone(360, 0.12, 0.1, 'triangle', 240); chips(); } });
      function pd(x, z, c, ic, r, f) { var m = new T3.Group(); m.add(X.mesh(P.pad, tm(c))); var i = X.mesh(P[ic]); i.rotation.y = r; m.add(i); m.position.set(x, 2, z); w.g.add(m); plate(x, 2, z, 1.18, 1.18, 0.15, f, m); return m; }
      chips();
    }
    // カメが着くまで 花は おりの中：うすい色で、はいれない。そばへ来たら 絵の札と 声で 教える（本人のお子さんが「花が取れない」と迷った 2026-12-28）
    var thin = null, ct = 0; function cage(w, g) {
      if (!thin) { thin = A.keep(X.mat.clone()); thin.transparent = true; thin.opacity = 0.5; } w.gem.traverse(function (m) { if (m.isMesh) m.material = thin; });
      var l = [], c = new T3.Group(), i, q; for (i = 0; i < 8; i++) { var a = i * Math.PI / 4 + Math.PI / 8; q = new T3.CylinderGeometry(0.055, 0.055, 1.9, 6); q.translate(Math.cos(a) * 0.72, 0.95, Math.sin(a) * 0.72); l.push(q); } [0.1, 1.86].forEach(function (y) { q = new T3.TorusGeometry(0.72, 0.075, 6, 20); q.rotateX(Math.PI / 2); q.translate(0, y, 0); l.push(q); }); q = new T3.ConeGeometry(0.8, 0.42, 16, 1, true); q.translate(0, 2.1, 0); l.push(q);
      var m = new T3.Mesh(A.join(l), A.keep(new T3.MeshLambertMaterial({ color: '#8a7bd0', side: T3.DoubleSide }))); m.userData.g = 1; c.add(m); c.position.set(g[0], 2.04, g[1]); w.g.add(c); w.cg = c; w.cb = { x0: g[0] - 0.62, x1: g[0] + 0.62, z0: g[1] - 0.62, z1: g[1] + 0.62, y0: 2, y1: 4.4, dx: 0, dy: 0, dz: 0 }; w.box.push(w.cb); if (Math.abs(p.x - g[0]) < 1 && Math.abs(p.z - g[1]) < 1 && p.y < 4.6) p.put(-4, 2.05, 15.2, 0);   // 前の版の記録で 花の上に立っていた時：おりの外へ
      w.ck = A.yuka(g[0], g[1], { e: ['kame', 'seed'], t: 'カメを まってるよ', w: 2.5, y: 4.9, deep: 1, stand: true }); if (w.ck) w.ck.rotation.y = 0.25;
    }
    function uncage() { var c = W.cg; if (!c) return; W.cg = null; W.box.splice(W.box.indexOf(W.cb), 1); if (W.ck) W.ck.visible = false; anim(0.6, function (u) { c.position.y = 2.04 + u * 3; c.scale.setScalar(1 - u * 0.9); }, function () { if (c.parent) c.parent.remove(c); }); }
    function near(dt) { ct -= dt; if (!W.cg || ct > 0 || A.busy || Math.hypot(p.x - W.cg.position.x, p.z - W.cg.position.z) > 1.55 || p.y > 4) return; ct = 12; W.idle = 0; X.noise(0.12, 0.14, 1500); var c = W.cg; anim(0.5, function (u) { c.rotation.z = Math.sin(u * 18) * 0.07 * (1 - u); }); A.tip('花《はな》は まだ とれないよ。色《いろ》の ついた 矢印《やじるし》に とびのって、カメを ここまで つれてきてね', 9, 'yomu'); }
    function home() { var h = kp(W.q.kame.s); W.kn.position.set(h[0], 2.05, h[1]); W.kn.rotation.y = 0; }
    var AR = { u: 0, r: 90, d: 180, l: 270 };
    function chips(at, bad) { var e = X.$('.sm-p'), on = W && W.prog && W.zone === 'kame' && !W.found.kame && W.gem; if (!on) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'sm-p'; X.hud.appendChild(e); } e.innerHTML = W.prog.split('').map(function (k, i) { return '<i class="' + k + (i === at ? bad ? ' ng' : ' at' : '') + '"><svg viewBox="0 0 24 24" style="transform:rotate(' + AR[k] + 'deg)"><path d="M12 3l8 9h-5v9H9v-9H4z" fill="#2b2340"/></svg></i>'; }).join(''); }
    function add(k) { if (W.found.kame || !W.gem) return; if (W.prog.length >= 14) { X.tone(300, 0.2, 0.12, 'triangle', 200); A.tip('▶ に とびのって、カメを うごかそう');  return; } W.prog += k; X.tone(480 + W.prog.length * 40, 0.12, 0.12, 'triangle'); W.idle = 0; chips(); }
    function go() {
      if (!W.gem || A.busy) return; if (!W.prog) { X.tip('先《さき》に 矢印《やじるし》へ とびのろう'); return; } A.busy = true; var q = W.q.kame, r = C.walk(q, W.prog), i = 0, w = W; X.snd('charge'); home();
      (function next() { if (W !== w) return; if (i >= r.path.length - 1) return end(); var a0 = kp(r.path[i]), b0 = kp(r.path[i + 1]), k = W.prog[i]; chips(i); i++; W.kn.rotation.y = RY[k]; X.tone(300 + i * 30, 0.08, 0.08, 'square'); anim(0.42, function (u) { W.kn.position.set(a0[0] + (b0[0] - a0[0]) * u, 2.05 + Math.sin(u * Math.PI) * 0.25, a0[1] + (b0[1] - a0[1]) * u); }, next); })();
      function end() {
        if (r.ok) { A.busy = false; var g = kp(q.g); W.g.remove(W.gem); W.gem = null; uncage(); W.q.km = 1; save(); X.msg('おつかい できた！', 'ok dg', 1.4); chips(); return seed('kame', g[0], 2, g[1], true); }
        wrong('kame'); if (r.hit) { W.kn.rotation.y = RY[W.prog[r.at]]; chips(r.at, true); X.noise(0.15, 0.25, 200); X.msg('ごつん！', 'ok dg', 1.1); } else X.msg('まだ とどかない', 'ok dg', 1.2);
        // ぶつかった所から先だけ消す。そこまでは合っているので 残す
        X.later(function () { if (W !== w) return; if (r.hit) W.prog = W.prog.slice(0, r.at); home(); A.busy = false; chips(); if ((W.miss.kame || 0) > 2) { var s = C.short(q), n = 0; while (n < W.prog.length && W.prog[n] === s[n]) n++; W.prog = s.slice(0, Math.min(n + 1, s.length)); chips(n); X.tip('つづきを かんがえてみよう'); } save(); }, 1300);
      }
    }

    // ---------------- なぞ4：もようの床（同じ・鏡・半回転） ----------------
    var MX = 4.6, MZ = 12, MS = 1.36;
    function moyou(w) {
      var q = w.q.moyou, i; w.mt = []; if (w.q.mo && !w.found.moyou) seed('moyou', MX + 5 * MS + 0.1, 2.15, MZ + 4.4); w.ms = w.found.moyou || w.q.mo ? q.t.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0]; w.over = 0;
      w.g.add(lots(P.pad, q.s.map(function (v, i) { return [MX + (i % 3) * MS, 2, MZ + Math.floor(i / 3) * MS, v ? '#ff7fb0' : '#ffffff']; })));
      var mx = MX + 3 * MS + 0.05; w.g.add(at(X.mesh(P.mirror, q.mode === 'mirror' ? null : tm('#fff')), mx, 2, MZ + MS)); var tg = tag({ copy: 'おなじ', mirror: 'かがみ', turn: 'はんかいてん' }[q.mode], 0.85, '#fff', '#8a4fd0', '#fff'); tg.position.set(mx, 3.3, MZ - 0.9); w.g.add(tg); w.mg = tg;
      for (i = 0; i < 9; i++) (function (i) { var x = MX + (i % 3) * MS + 4 * MS + 0.1, z = MZ + Math.floor(i / 3) * MS, m = X.mesh(P.pad, tm(w.ms[i] ? '#ff7fb0' : '#a6d2ff')); m.position.set(x, 2, z); w.g.add(m); plate(x, 2, z, 1.2, 1.2, 0.15, function () { stomp(i); }, m); w.mt.push(m); })(i);
    }
    function paint(i, c) { W.mt[i].traverse(function (m) { if (m.isMesh) m.material = tm(c); }); }
    function stomp(i) {
      if (W.found.moyou || W.seeds.moyou) return; var q = W.q.moyou; W.ms[i] = 1 - W.ms[i]; paint(i, W.ms[i] ? '#ff7fb0' : '#a6d2ff'); X.tone(W.ms[i] ? 620 : 380, 0.14, 0.13, 'triangle'); W.idle = 0;
      if (W.ms[i] && !q.t[i]) { W.over++; if (W.over > 1) wrong('moyou'); if (W.over > 3) { q.t.forEach(function (v, k) { if (W.ms[k] && !v) { W.ms[k] = 0; } }); X.later(function () { W.ms.forEach(function (v, k) { paint(k, v ? '#ff7fb0' : q.t[k] ? '#ffe9a8' : '#a6d2ff'); }); X.tip('黄色《きいろ》の ところが こたえだよ'); }, 700); } }
      if (W.ms + '' === q.t + '') { X.msg('そろった！', 'ok dg', 1.4); W.idle = 0; W.q.mo = 1; save(); seed('moyou', MX + 5 * MS + 0.1, 2.15, MZ + 4.4, true); }
    }
    // ---- なぞの場所：カメラの向きと 遊び方 ----
    var ZN = { hashi: { in: function () { return W.hn < 2 && p.x > 1.5 && p.x < 13.2 && p.z > -1 && p.z < 10.4 && p.y < 5; }, aim: { yaw: -Math.PI / 2, pitch: 0.62, dist: 10.5 }, tip: '川《かわ》の 長《なが》さに ぴったりの 板《いた》に とびのろう' }, ishi: { in: function () { return p.x < -9.5 && p.x > -29 && p.z > -3 && p.z < 7.5 && p.y < 5; }, aim: { yaw: Math.PI / 2, pitch: 0.5, dist: 8.8 }, tip: 'きまりを 見《み》つけて、正《ただ》しい 石《いし》へ ジャンプ' }, kame: { in: function () { return p.x < -1.6 && p.x > -15 && p.z > 8 && p.z < 17; }, aim: { yaw: 0.25, pitch: 0.86, dist: 11.5, x: -9.5, z: 12 }, tip: 'カメに 道《みち》を おしえよう。さいごに ▶ へ' }, moyou: { in: function () { return p.x > 3.6 && p.x < 14.5 && p.z > 11 && p.z < 18; }, aim: { yaw: 0, pitch: 0.92, dist: 10.5 }, tip: '見本《みほん》を 見《み》て、右《みぎ》の 床《ゆか》に とびのろう' } };
    var TIPM = { copy: '左《ひだり》と おなじ もようを、右《みぎ》に つくろう。床《ゆか》に とびのると 色《いろ》が かわる', mirror: 'かがみに うつした もようを、右《みぎ》に つくろう', turn: 'くるっと 半分《はんぶん》 回《まわ》した もようを、右《みぎ》に つくろう' };
    function guide(z) { return z === 'moyou' ? TIPM[W.q.moyou.mode] : z === 'ishi' && S.lv === 'k' ? '1、2、3の じゅんばんに 石《いし》を わたろう' : z === 'hashi' ? '川《かわ》の 長《なが》さは ' + fmt(W.hs[Math.min(1, W.hn)].q.val) + '。' + (W.hs[Math.min(1, W.hn)].q.need > 1 ? '板《いた》を たして ぴったりに しよう' : 'おなじ 数《かず》の 板《いた》に とびのろう') : ZN[z].tip; }
    var GO = { michi: [2, 11], bane: [10.5, -11.5], ana: [0.5, -19], sora: [-4, -9.5], hashi: [6, 4.5], ishi: [-12.5, 2.5], kame: [-4, 12.5], moyou: [9, 13] };
    function spin(dt, t) { if (W.gem) { W.gem.rotation.y += dt * 1.5; } W.sg.visible = !A.paper && W.in < 5 && p.x < -6 && Math.abs(p.z - 2.5) < 9; W.mg.visible = Math.hypot(p.x - 9, p.z - 14) < 6.5; W.hs.forEach(function (h) { if (h.big) h.big.visible = !W.found.hashi && h === W.hs[W.hn] && p.x > 0 && Math.abs(p.z - 4.5) < 8; }); (W.pl || []).forEach(function (o) { o.tg.visible = o.g.visible && (W.zone === 'hashi' || Math.abs(p.x - 7) + Math.abs(p.z - 5) < 11); o.g.position.y = 2 + (o.hint && !X.still ? Math.abs(Math.sin(t * 5)) * 0.25 : 0); }); }
    // 敵：big＝5・6さいにも出す
    var FOES = [{ id: 'b1', k: 'banene', x: 0, z: 11.8, r: 1.3, big: 1 }, { id: 'b2', k: 'banene', x: 15, z: -6.5, r: 2, big: 1 }, { id: 't1', k: 'togege', x: -8, z: 5.6, r: 1.4, big: 1 }, { id: 'i1', k: 'isisi', x: 12.5, z: -4, r: 2.4 }, { id: 't2', k: 'togege', x: -6.5, z: -7.5, r: 1.6 }], ROW = { k: 'ameme', x: -3, z: 4.6, r: 2.1 };
    var YK = { start: [1, 14.2, 4.6, 0, 1.7], hashi: [2.7, 5.6, 4.4, -Math.PI / 2, 1.4], ishi: [-11.3, 2.5, 4.4, Math.PI / 2, 1.4], kame: [-8.9, 8.2, 4.8, 0, 1.2], moyou: [7.2, 16.5, 4.2, 0, 1.1] };
    return { kami: { hashi: '橋《はし》が かかるよ', ishi: 'わたれる 石《いし》が 光《ひか》るよ' }, foes: FOES, row: ROW, ids: ID, puz: PUZ, gen: function (lv) { var q = {}; ['hashi1', 'hashi2', 'ishi', 'kame', 'moyou'].forEach(function (k) { q[k] = C.make(lv, k); }); return q; }, build: build, setup: setup, zones: ZN, guide: guide, go: GO, zone: function () { chips(); }, tick: function (dt) { stonesTick(dt); near(dt); }, yuka: YK, yukaStep: function (k) { return k === 'moyou' ? 'moyou_' + W.q.moyou.mode : k; }, spin: spin };
  }
})(window);
