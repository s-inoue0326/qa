// うみの アイランド（4つ目の島）：小さな島が 橋でつながった 海で 8つの「ひかりの たね」をさがす。問題は shima4_core.js、共通の部分は shima_base.js
//  さがす4つ＝まん中の島・しずんだ船の見はり台・クジラの しおふきで上がる岩・クラゲで はねて行く岩。なぞ4つ＝あみだの水の道・かがみの光・宝の地図・貝の なかまさがし
(function (root) {
  'use strict';
  var D = { id: 'shima4', name: 'うみの アイランド', go: 'うみの ぼうけん！', good: 'うみの ぼうけん 大《だい》せいこう！', load: ['shima4', '../race/m/props.glb', 'shima'], size: [-27, 28, 12, -25, 24], start: [0, 2, 20], boss: 'クラーヴァ', town: { ie: [-9.8, -1.2], ana: [9.8, -1], mise: [-4.5, 15.5] }, pad: function (a) { return a[3].pad; }, far: 46, sky: ['#3fa9f0', '#d9f4ff'], sea: ['#2cc7d6', '#1aa7c4'],
    pal: ['', '#f6dfa6', '#ffecc0', '#f9dfa6', '#e3bd82', '#c99a6b', '#b98759', '#ff9fb8', '#ffc2a0', '#b07a45', '#9a6638', '#7f5230', '#7E8FA6', '#8c9db3'], isle: isle };
  root.Mini.add('shima4', function (X) { return root.ShimaBase(X, D); });
  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.Shima4Core, P = A.P[0], R = A.P[1], Q = A.P[2], S = A.S, W = null, p = null, cube = A.cube, at = A.at, tm = A.tm, tag = A.tag, gone = A.gone, plate = A.plate, seed = A.seed, wrong = A.wrong, anim = A.anim, save = A.save, lots = A.lots, canvas = A.canvas, tex = A.tex, face = A.face, quad = A.quad, join = A.join; A.seedPart = Q.seed;
    var ID = ['michi', 'fune', 'kujira', 'kurage', 'amida', 'kagami', 'takara', 'kai'], PUZ = { amida: 1, kagami: 1, takara: 1, kai: 1 }, FONT = A.FONT, M4 = new T3.Matrix4(), COL = ['#ff6f6f', '#ffd23d', '#5aa8ff', '#6fd86a'];
    function box(x0, x1, y0, y1, z0, z1) { var b = { x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1, dx: 0, dy: 0, dz: 0 }; W.box.push(b); return b; }

    // ---------------- 島の形：まるい島が6つ。橋（木）で つながる ----------------
    var ISL = [[0, 15, 8.2], [-17, 8, 8.6], [17, 8, 8.6], [-13, -11, 8.6], [13, -11, 8.6], [0, -2, 6.6], [-9.8, -0.6, 4], [9.8, -0.6, 4]];
    function base(x, z) { var h = 0; ISL.forEach(function (c, i) { var dx = x + 0.5 - c[0], dz = z + 0.5 - c[1], d = Math.hypot(dx, dz) + 0.25 * Math.sin(Math.atan2(dz, dx) * 5 + i); if (d < c[2]) h = Math.max(h, d > c[2] - 1.5 ? 1 : 2); }); return h; }
    function rock(tp) { return function (a, b, d) { return b === tp ? ((a + d) & 1 ? 2 : 3) : (a * 3 + b * 5 + d * 7) % 4 ? 12 : 13; }; }
    function build(w) {
      W = w; A.ground(base); var x, z, wd = function (a, b, d) { return (a + d) & 1 ? 9 : 10; };
      [[-2, 1, 4, 8, 1], [-11, -6, 10, 12, 0], [5, 10, 10, 12, 0], [-17, -15, -4, 1, 1], [14, 16, -4, 1, 1], [-8, -5, -7, -5, 0], [4, 7, -7, -5, 0], [-2, 1, -13, -8, 1]].forEach(function (b) { for (x = b[0]; x <= b[1]; x++) for (z = b[2]; z <= b[3]; z++) if (A.get(x, 1, z) < 2 || A.get(x, 1, z) > 3) A.set(x, 1, z, (b[4] ? z : x) & 1 ? 9 : 10); });
      // しずんだ船：甲板3 → 階段4 → うしろの へや5 → 荷物6 → 見はり台7
      cube(-3, 2, 0, 2, -23, -14, wd); cube(-2, 1, 0, 2, -13, -13, wd); [[-3, -3], [2, 2]].forEach(function (q) { cube(q[0], q[1], 3, 3, -23, -14, 11); }); cube(-3, 2, 3, 4, -23, -21, wd); cube(-2, -1, 3, 3, -20, -20, 11); cube(1, 2, 3, 5, -20, -19, 11); cube(-2, 1, 6, 6, -17, -14, wd);
      cube(13, 17, 0, 7, 18, 22, rock(7)); [[13, 18], [17, 18], [17, 22], [13, 22]].forEach(function (c) { cube(c[0], c[0], 0, 7, c[1], c[1], 0); });              // クジラで上がる岩
      cube(-24, -20, 0, 3, 18, 22, rock(3)); [[-24, 18], [-20, 18], [-24, 22], [-20, 22]].forEach(function (c) { cube(c[0], c[0], 0, 3, c[1], c[1], 0); });       // クラゲで行く岩
      A.trees(w, R.palm, [[-6, 8], [5, 8], [-23, 4], [-19, 1], [20, 1], [-20, -13], [20, -9], [4, 3]], { s: 0.95, v: 0.12, up: 3.2, r: 1.9 });
      function many(part, l) { var m = X.many(part, l.map(function (q, i) { return [q[0], Math.max(0.35, A.top(Math.floor(q[0]), Math.floor(q[1]))), q[1], i * 1.4, 0.8 + i % 3 * 0.22]; })); w.g.add(m); w.dim.push(m); }
      many(P.sango, [[-9.8, 6.4], [-5.4, -13.4], [6, -14.6], [-11, 16.6], [20.6, 17.2], [-2, 23.4], [6.4, 9.4], [22.6, -4.6]]); many(P.sango2, [[-7.6, 0.4], [7.8, 1], [-24.4, 16.6], [3.4, 23], [-22, -14.4], [21.6, -11]]); many(P.hitode, [[-6.8, 13], [7, 14.4], [-1.8, 21.6], [-10.6, 9.4], [-5.6, -5], [19.6, 1.2]]);
      w.g.add(at(X.mesh(P.hobasira), 0, 2.6, -17.9)); box(-0.3, 0.3, 3, 15, -18.2, -17.6); w.g.add(at(X.mesh(P.kaji), -1.6, 5, -21.4), X.many(P.taru, [[-2.4, 3, -14.6, 0], [2.3, 5, -21.6, 1]])); w.g.add(X.many(P.taiho, [[1.6, 3, -16.4, 1.57], [-1.6, 3, -17.6, -1.57]])); box(-2.8, -2, 3, 3.9, -15, -14.2); box(1.1, 2, 3, 3.7, -16.9, -15.9); box(-2, -1.1, 3, 3.7, -18.1, -17.1);
      cube(-15, -12, 0, 1, -21, -18, function () { return 12; }); w.g.add(at(X.mesh(P.toudai), -13, 2, -19)); box(-14.7, -11.3, 2, 9, -20.7, -17.3); w.ak = at(X.mesh(P.akari, glow('#8f8a78')), -13, 2, -19); w.g.add(w.ak);
      w.g.add(at(X.mesh(P.dai), 15.5, 8, 20.5), at(X.mesh(P.dai), -21.5, 4, 20.5)); w.kn = at(X.mesh(P.kani), 3, 2, 17); w.ir = X.mesh(P.iruka); w.g.add(w.kn, w.ir); w.dim.push(w.ir);
      A.clouds(w, R.cloud, [[28, 20, -46], [-18, 25, -58], [-52, 22, -30], [50, 24, 4], [-42, 25, 36]]);
    }
    var GM = {}; function glow(c) { return GM[c] || (GM[c] = A.keep(new T3.MeshBasicMaterial({ color: c }))); }
    function setup(w, q) {
      W = w; p = q; seed('michi', 0, 2, 3.2); seed('fune', 0, 7.1, -14.6); seed('kujira', 15.5, 8.2, 20.5); seed('kurage', -21.5, 4.2, 20.5);
      kujira(w); kurage(w); amida(w); kagami(w); takara(w); kai(w);
      A.stars(w, [[0, 17, 0, 5.5, 6], [-4, 12, -9.5, 11.2, 3], [4, 12, 9.5, 11.2, 3], [-15.5, 1, -15.5, -4, 3], [15.5, 1, 15.5, -4, 3], [-4.5, -5.6, -7.6, -5.6, 2], [4.5, -5.6, 7.6, -5.6, 2], [0, -8, 0, -12.5, 3], [5.6, 16.4, 8, 17.6, 2], [-5, 17.6, -6.8, 18.8, 2]], [[10.6, 5, 20], [12, 9.6, 20.2], [-9.6, 4, 19.7], [-13.4, 4.2, 20.2], [-17.2, 4.6, 20.4]]);
    }

    // ---------------- クジラ：せなかに のって待つと、しおが ふいて 高く上がる ----------------
    var UX = 10.2, UZ = 19.8, UT = 3.6;
    function kujira(w) { w.wh = A.lift(w, { m: P.kujira, r: 1.9, h: 1.9, v: 1, at: function (u) { return [UX, 1.72 + Math.sin(u * 1.3) * 0.1, UZ]; } }); w.wh.m.scale.setScalar(1); w.ob = at(X.mesh(P.obire), 0, -0.95, -4.1); w.wh.m.add(w.ob); w.sm1 = X.mesh(P.sio); w.sm2 = X.mesh(P.siotop, tm('#e8fbff')); w.wh.m.add(w.sm1, w.sm2); w.ut = 0; }
    function whale(dt, t) {
      W.ut += dt; var c = W.ut % UT, on = c > UT - 1.1, h = on ? Math.sin(Math.min(1, (c - UT + 1.1) / 1.1) * Math.PI) * 5.4 : 0, ride = p.ride === W.wh.b; W.ob.rotation.x = X.still ? 0 : Math.sin(t * 2.2) * 0.3; W.sm1.visible = W.sm2.visible = h > 0.1; W.sm1.position.set(0, 0, -0.2); W.sm2.position.set(0, h, -0.2); W.sm1.scale.set(1.3, Math.max(0.01, h), 1.3);
      if (!on && c > UT - 1.9 && Math.random() < dt * 14) X.dot(UX + Math.random() - 0.5, 1.9, UZ - 0.2 + Math.random() - 0.5, 0, 2.4, 0, 0.14, '#e8fbff', 0.5, 0);   // もうすぐ ふく合図
      if (on && !W.uo) { W.uo = true; if (A.mode === 'play' && Math.hypot(p.x - UX, p.z - UZ) < 8) X.noise(0.6, 0.14, 1400); } if (!on) W.uo = false; if (on && ride && A.mode === 'play') { p.hop(20.4); X.tone(240, 0.5, 0.16, 'triangle', 980); X.burst(p.x, p.y + 0.4, p.z, 18, 6, ['#ffffff', '#a6e6ff']); }
    }
    // ---------------- クラゲ：のると はねる ----------------
    function kurage(w) { var k = 1.12; w.kv = 0; w.kr = [[-9.4, 19.7], [-13.2, 20.2], [-17, 20.4]].map(function (q, i) { var m = at(X.mesh(P.kurage), q[0], 0.95, q[1], 0, k), b = box(q[0] - 1.2 * k, q[0] + 1.2 * k, 0.5, 0.95 + 0.51 * k, q[1] - 1.2 * k, q[1] + 1.2 * k); b.still = true; w.g.add(m); w.sp.push({ m: m, b: b, v: i === 2 ? 15.4 : 14, a: 0, s: k }); return m; }); }

    // ---------------- 看板 ----------------
    function sign(w, x, z) { w.g.add(at(X.mesh(P.kanban), x, 2, z)); box(x - 2, x + 2, 2, 5.7, z - 0.3, z + 0.2); var c = canvas(384, 340), t = tex(c), s = face(w, t, new T3.PlaneGeometry(3.3, 2.92)); s.position.set(x, 4.05, z + 0.12); w.g.add(s); return { c: c, g: c.getContext('2d'), t: t }; }
    function clean(o) { o.g.fillStyle = '#fffaf0'; o.g.fillRect(0, 0, 384, 340); o.g.textAlign = 'center'; o.g.textBaseline = 'middle'; o.g.fillStyle = '#2b2340'; }
    function many0(part, l) { var im = X.many(part, l.map(function (q) { return [q[0], q[1], q[2], q[3] || 0, 1]; })); im.frustumCulled = false; return im; }

    // ---------------- なぞ1：あみだの水の道（とびのると 橋が かかる。ボタンで アヒルが すすむ） ----------------
    var AX = -17, AZ = 8, LS = 2.2, RS = 1.6;
    function lx(q, i) { return AX + (i - (q.w - 1) / 2) * LS; } function rz(q, y) { return AZ + (y - q.h / 2 + 0.5) * RS; }
    function amida(w) {
      var q = w.q.amida, l = [], i, y; w.on = q.on || C.start(q); w.am = 0; w.dk = []; for (i = 0; i < q.w; i++) { for (y = -1; y <= q.h; y++) l.push([lx(q, i), 2, rz(q, y)]); } w.g.add(many0(P.tate, l)); l = [];
      for (y = 0; y < q.h; y++) for (i = 0; i < q.w - 1; i++) (function (s, x, z) { l.push([x, 2, z]); plate(x, 2, z, 1.14, 1.06, 0.2, function () { bridge(s); }); })(y * (q.w - 1) + i, lx(q, i + 0.5), rz(q, y)); w.sl = l; w.y0 = many0(P.yoko0, l); w.y1 = many0(P.yoko, l); w.g.add(w.y0, w.y1); if (q.fix.length) w.g.add(many0(P.kugi, q.fix.map(function (s) { return l[s]; }))); rungs();
      l = []; q.home.forEach(function (c, i) { if (c >= 0) l.push([lx(q, i), 2, rz(q, q.h) + 0.55, COL[c]]); }); w.g.add(lots(P.ukiwa, l)); w.bx = lx(q, q.w - 1) + 2.1; w.g.add(at(X.mesh(P.botan), w.bx, 2, AZ)); plate(w.bx, 2, AZ, 1.7, 1.7, 0.33, swim);
      var e = C.arrive(q, w.on); q.duck.forEach(function (c, i) { if (c < 0) return; var g = new T3.Group(), f = w.found.amida || w.q.ad; g.add(X.mesh(P.ahiru, tm(COL[c])), X.mesh(P.kuti)); at(g, lx(q, f ? e[i] : i), 2.06, f ? rz(q, q.h) + 0.5 : rz(q, -1) - 0.1, 0, 0.95); w.g.add(g); w.dk.push({ g: g, i: i, c: c }); }); if (w.q.ad && !w.found.amida) seed('amida', AX, 2.1, AZ + 6.2);
    }
    function rungs() { var q = W.q.amida; W.sl.forEach(function (o, s) { var v = W.on[s]; M4.makeScale(v ? 0 : 1, v ? 0 : 1, v ? 0 : 1).setPosition(o[0], o[1], o[2]).multiply(P.yoko0.m); W.y0.setMatrixAt(s, M4); M4.makeScale(v ? 1 : 0, v ? 1 : 0, v ? 1 : 0).setPosition(o[0], o[1] + 0.04, o[2]).multiply(P.yoko.m); W.y1.setMatrixAt(s, M4); }); W.y0.instanceMatrix.needsUpdate = W.y1.instanceMatrix.needsUpdate = true; q.on = W.on; }
    function bridge(s) { if (W.ar || W.q.ad || W.found.amida) return; var n = C.kake(W.q.amida, W.on, s); W.idle = 0; if (n === W.on || n.join() === W.on.join()) { X.tone(200, 0.14, 0.1, 'triangle', 150); return; } W.on = n; rungs(); if (n[s]) { X.noise(0.25, 0.1, 1200); X.tone(480, 0.14, 0.12, 'triangle', 720); } else X.tone(420, 0.14, 0.1, 'triangle', 260); save(); }
    function swim() {
      if (W.ar || W.q.ad || W.found.amida) return; var w = W, q = w.q.amida, on = w.on.slice(), ok = C.good(q, on), k = q.h, end = C.arrive(q, on), pt = w.dk.map(function (d) { var l = C.lane(q, on, d.i), a = [[lx(q, d.i), rz(q, -1) - 0.1]]; for (var y = 0; y < k; y++) { a.push([lx(q, l[y]), rz(q, y)]); a.push([lx(q, l[y + 1]), rz(q, y)]); } a.push([lx(q, l[k]), rz(q, k) + 0.5]); return a; }); W.ar = true; W.idle = 0; X.tone(520, 0.14, 0.12, 'triangle', 780);
      // 段ごとに そろって すすむ（下へ → 横へ）
      anim(0.9 + k * 0.85, function (u) { var v = u * (pt[0].length - 1), n = Math.min(pt[0].length - 2, Math.floor(v)), f = v - n; w.dk.forEach(function (d, j) { var a = pt[j][n], b = pt[j][n + 1], dx = b[0] - a[0], dz = b[1] - a[1]; d.g.position.set(a[0] + dx * f, 2.06 + (X.still ? 0 : Math.abs(Math.sin(v * 5)) * 0.06), a[1] + dz * f); if (dx || dz) d.r = Math.atan2(dx, dz); }); }, function () {
        w.dk.forEach(function (d) { d.r = 0; var good = q.home[end[d.i]] === d.c; if (good) X.burst(d.g.position.x, 3, d.g.position.z, 8, 3, [COL[d.c], '#ffffff']); });
        if (ok) { w.ar = false; w.q.ad = 1; save(); X.snd('get'); X.msg((w.dk.length > 1 ? 'みんな ' : '') + 'おうちに ついた！', 'ok dg', 1.6); seed('amida', AX, 2.1, AZ + 6.2, true); return; }
        wrong('amida'); w.am++; X.tone(300, 0.3, 0.1, 'triangle', 220); X.later(function () { if (W !== w) return; anim(0.8, function (u) { w.dk.forEach(function (d, j) { var a = pt[j][pt[j].length - 1], b = pt[j][0]; d.g.position.set(a[0] + (b[0] - a[0]) * u, 2.06 + Math.sin(u * Math.PI) * 2.4, a[1] + (b[1] - a[1]) * u); }); }, function () { w.ar = false; if (w.am === 2) A.tip('アヒルの 通《とお》る 道《みち》を、上《うえ》から 目《め》で たどってみよう', 7); if (w.am === 4) A.tip('光《ひか》る 所《ところ》の 橋《はし》を なおしてみよう', 7); }); }, 700);
      });
    }

    // ---------------- なぞ2：かがみの光（とびのると 鏡の向きが かわる） ----------------
    var KX = -13, KZ = -10.4, KS = 1.6, BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff04a' })), BY = 2.62;
    function kc(x, y) { return [KX + (x - 2) * KS, KZ + (y - 2) * KS]; }
    function kagami(w) {
      var q = w.q.kagami, l = [], x, y, c; for (y = 0; y < C.N; y++) for (x = 0; x < C.N; x++) { c = kc(x, y); l.push([c[0], 1.98, c[1], (x + y) & 1 ? '#7fb3e8' : '#a4cdf5']); } w.g.add(lots(P.masu, l)); w.k0 = 0; w.mi = [];
      c = kc(-1, q.s); w.g.add(at(X.mesh(P.hikari), c[0] + 0.1, 2, c[1])); box(c[0] - 0.4, c[0] + 0.6, 2, 3.1, c[1] - 0.5, c[1] + 0.5);
      if (q.b.length) w.g.add(X.many(P.iwa, q.b.map(function (b) { var c = kc(b[0], b[1]); box(c[0] - 0.55, c[0] + 0.55, 2, 2.86, c[1] - 0.52, c[1] + 0.52); return [c[0], 2.02, c[1]]; })));
      q.m.forEach(function (m, i) { var c = kc(m[0], m[1]), g = X.mesh(P.kagami); at(g, c[0], 2.04, c[1]); w.g.add(g); w.mi.push({ g: g, a: q.k[i] * Math.PI / 2 }); g.rotation.y = w.mi[i].a; plate(c[0], 2, c[1], 1.2, 1.2, 0.9, function () { flip(i); }, g); });
      w.hs = q.g.map(function (g) { var c = kc(g[0], g[1]), m = X.mesh(P.hoseki, tm('#d3c2ff')); at(m, c[0], 2.06, c[1]); w.g.add(m, at(X.mesh(P.hdai), c[0], 2.05, c[1])); return m; }); w.sn = many0(P.sen, new Array(14).fill([0, 0, 0])); w.sn.material = BM; w.g.add(w.sn); beam();
      if (w.q.kg && !w.found.kagami) seed('kagami', KX, 2, KZ + 5.4); lampOn(w);
    }
    function lampOn(w) { w.lit = !!(w.q.kg || w.found.kagami); w.ak.traverse(function (m) { if (m.isMesh) m.material = glow(w.lit ? '#fff27a' : '#8f8a78'); }); }
    function beam() {   // 光の線を 引きなおす
      var q = W.q.kagami, t = C.trace(q, q.k), im = W.sn; W.bt = t; for (var i = 0; i < 14; i++) { if (i >= t.pt.length - 1) { M4.makeScale(0, 0, 0); im.setMatrixAt(i, M4); continue; } var a = kc(t.pt[i][0], t.pt[i][1]), b = kc(t.pt[i + 1][0], t.pt[i + 1][1]), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), M = new T3.Matrix4().makeRotationY(Math.atan2(-dz, dx)); M4.makeScale(l + 0.12, 1, 1); M.multiply(M4); M.setPosition(a[0], BY, a[1]); im.setMatrixAt(i, M.multiply(P.sen.m)); }
      im.instanceMatrix.needsUpdate = true; W.hs.forEach(function (m, i) { var on = t.hit.indexOf(i) >= 0; m.traverse(function (o) { if (o.isMesh) o.material = on ? glow('#ff5fb0') : tm('#d3c2ff'); }); });
    }
    function flip(i) {
      if (W.q.kg || W.found.kagami) return; var w = W, q = w.q.kagami, n0 = w.bt.hit.length; q.k = q.k.slice(); q.k[i] = 1 - q.k[i]; w.mi[i].a += Math.PI / 2; w.k0++; w.idle = 0; X.tone(560, 0.14, 0.12, 'triangle', 840); beam(); save(); if (w.bt.hit.length > n0) X.tone(990, 0.3, 0.12, 'sine', 1320); if (w.k0 === q.n + (S.lv === 'k' ? 5 : 2)) wrong('kagami'); if (w.k0 === q.n * 3 + 5) { A.tip('ピカピカする 鏡《かがみ》を まわしてみよう'); }
      if (w.bt.ok) { w.q.kg = 1; save(); X.later(function () { if (W !== w) return; lampOn(w); X.msg(X.F('灯台《とうだい》が ついた！'), 'ok dg', 1.8); X.snd('get'); seed('kagami', KX, 2, KZ + 5.4, true); }, 500); }
    }

    // ---------------- なぞ3：宝の地図（広場の 正しい ますで とびはねると ほれる。3つ） ----------------
    var TX = 17, TZ = 8.6, TH = 4.08, LM = [['#ff8fb4', -1, 1], ['#b07a45', 1, 1], ['#ff9a3d', -1, -1], ['#8494ab', 1, -1]];
    function tc(n, x, y) { var s = TH * 2 / n; return [TX - TH + (x + 0.5) * s, TZ + TH - (y + 0.5) * s]; }
    function takara(w) {
      var q = w.q.takara, n = q.n, k = S.lv === 'k', l = [], x, y, c, s = TH * 2 / n; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { c = tc(n, x, y); l.push([c[0], 1.99, c[1], (x + y) & 1 ? '#f2c879' : '#ffe0a0', s / 1.36]); } w.g.add(lots(P.suna, l)); plate(TX, 2, TZ, TH * 2, TH * 2, 0.075, dig); w.sg = sign(w, TX, TZ - TH - 1.1); w.tn = w.q.tn || 0; w.fl2 = at(X.mesh(P.hata), 0, 2.05, 0); w.g.add(w.fl2); w.an = 0;
      if (k) LM.forEach(function (o, i) { w.g.add(at(X.mesh([P.sango, P.taru, P.hitode, P.iwa][i]), TX + o[1] * (TH + 0.7), 2, TZ - o[2] * (TH + 0.55), 0, i === 2 ? 1.7 : 0.95)); });
      if (S.lv === 'd') { var cv = canvas(384, 256), g = cv.getContext('2d'), t = tex(cv), u, v, f; g.font = '900 104px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b2340'; l = []; for (x = 0; x < 6; x++) { g.fillText(x + 1, x % 3 * 128 + 64, Math.floor(x / 3) * 128 + 70); u = x % 3 / 3; v = 1 - Math.floor(x / 3) / 2; c = tc(n, x, 0); f = quad(1, u, v - 0.5, u + 1 / 3, v); f.translate(c[0], 2.06, TZ + TH + 0.65); l.push(f); c = tc(n, 0, x); f = quad(1, u, v - 0.5, u + 1 / 3, v); f.translate(TX - TH - 0.65, 2.06, c[1]); l.push(f); } w.g.add(face(w, t, join(l))); }
      if (S.lv === 'c') [['北', 0, -1], ['南', 0, 1], ['東', 1, 0], ['西', -1, 0]].forEach(function (o) { var t = tag(o[0], 0.8, '#fff', '#3e6fd8', '#fff'); t.position.set(TX + o[1] * (TH + 0.75) + (o[2] < 0 ? 2.9 : 0), 2.7, TZ + o[2] * (TH + 0.5)); w.g.add(t); });
      for (x = 0; x < w.tn; x++) { c = tc(n, q.l[x].g[0], q.l[x].g[1]); w.g.add(at(X.mesh(P.takara), c[0], 2.05, c[1])); } chizu(); if (w.tn > 2 && !w.found.takara) seed('takara', TX, 2.1, TZ + TH + 1.6);
    }
    function chizu() {   // 看板の地図・言葉
      var q = W.q.takara, o = q.l[W.tn], G = W.sg, g = G.g, i, c; clean(G); W.fl2.visible = !!(o && o.s && !W.found.takara); if (o && o.s) { c = tc(q.n, o.s[0], o.s[1]); W.fl2.position.set(c[0], 2.05, c[1]); }
      if (!o || W.found.takara) { g.fillStyle = '#ff6b5e'; g.font = '900 150px ' + FONT; g.fillText('◎', 192, 180); }
      else if (!o.t) { var s = 54, x0 = 192 - 2 * s, y0 = 170 - 2 * s; for (i = 0; i < 16; i++) { g.fillStyle = (i % 4 + Math.floor(i / 4)) & 1 ? '#f2c879' : '#ffe0a0'; g.fillRect(x0 + i % 4 * s, y0 + Math.floor(i / 4) * s, s - 2, s - 2); } LM.forEach(function (m) { g.fillStyle = m[0]; g.strokeStyle = '#4a3a2a'; g.lineWidth = 4; g.beginPath(); g.arc(192 + m[1] * (2 * s + 24), 170 - m[2] * (2 * s + 14), 21, 0, 7); g.fill(); g.stroke(); }); g.strokeStyle = '#e8323c'; g.lineWidth = 13; g.lineCap = 'round'; var X0 = x0 + (o.g[0] + 0.5) * s, Y0 = y0 + (3.5 - o.g[1]) * s; g.beginPath(); g.moveTo(X0 - 15, Y0 - 15); g.lineTo(X0 + 15, Y0 + 15); g.moveTo(X0 + 15, Y0 - 15); g.lineTo(X0 - 15, Y0 + 15); g.stroke(); }
      else { var l = o.t.replace(/《.*?》/g, '').split('、'); if (S.lv === 'a') l = l.map(function (x) { return x.replace('右', 'みぎ').replace('左', 'ひだり').replace('手前', 'てまえ'); }); if (o.s) { g.font = '900 46px ' + FONT; g.fillStyle = '#e8323c'; g.fillText('はたから', 192, 46); g.fillStyle = '#2b2340'; } var px = l.length > 2 ? 66 : S.lv === 'a' ? 74 : 82; g.font = '900 ' + px + 'px ' + FONT; l.forEach(function (x, i) { g.fillText(x, 192, l.length > 2 ? 124 + i * 82 : (o.s ? 142 : 110) + i * 108, 368); }); if (S.lv === 'c') { g.font = '900 40px ' + FONT; g.fillStyle = '#3e6fd8'; g.fillText('1ます 10m', 192, 314); } }
      G.t.needsUpdate = true;
    }
    function dig() {
      if (W.tn > 2 || W.found.takara || W.tb) return; var w = W, q = w.q.takara, n = q.n, s = TH * 2 / n, x = Math.floor((p.x - TX + TH) / s), y = Math.floor((TZ + TH - p.z) / s), o = q.l[w.tn], c = tc(n, x, y); if (x < 0 || y < 0 || x >= n || y >= n) return; w.idle = 0; X.noise(0.16, 0.14, 700); for (var i = 0; i < 8; i++) X.dot(c[0], 2.2, c[1], (Math.random() - 0.5) * 4, 3 + Math.random() * 2, (Math.random() - 0.5) * 4, 0.16, '#e3bd82', 0.5);
      if (x === o.g[0] && y === o.g[1]) { w.tn++; w.q.tn = w.tn; w.an = 0; w.tb = true; save(); gone(w.dt); w.dt = null; var b = at(X.mesh(P.takara), c[0], 2.05, c[1]); w.g.add(b); anim(0.6, function (u) { b.position.y = 1.4 + u * 0.65 + Math.sin(u * Math.PI) * 1.4; b.rotation.y = u * Math.PI * 2; }); X.snd('get'); X.burst(c[0], 3, c[1], 18, 5); X.msg('たから ' + w.tn + 'つめ！', 'ok dg', 1.3); X.later(function () { if (W !== w) return; w.tb = false; chizu(); if (w.tn > 2) seed('takara', TX, 2.1, TZ + TH + 1.6, true); else A.tip(guide('takara'), 8); }, 1300); return; }
      if (w.t1) wrong('takara'); w.t1 = true; w.an++; X.tone(280, 0.25, 0.1, 'triangle', 210); var h = at(X.mesh(P.ana), c[0], 2.05, c[1]); w.g.add(h); X.later(function () { if (h.parent) h.parent.remove(h); }, 2600);
      // はずれても 手がかり：あと何ます（たて＋よこ）。5・6さいは 宝の方を さす矢じるし
      var dx = o.g[0] - x, dy = o.g[1] - y; gone(w.dt); w.dt = tag(S.lv === 'k' ? (Math.abs(dx) > Math.abs(dy) ? dx > 0 ? '→' : '←' : dy > 0 ? '↑' : '↓') : 'あと ' + (Math.abs(dx) + Math.abs(dy)) + 'ます', 1.15, '#fff', '#e8604a', '#fff'); w.dt.position.set(c[0], 5.1, c[1]); w.g.add(w.dt); w.du = 2.6; if (w.an === 2 && S.lv !== 'k') A.tip('「あと」は、たてと よこで あと 何《なん》ます はなれているか だよ', 8);
    }

    // ---------------- なぞ4：貝の なかまさがし（とびのると ひらく。2つ あわせる） ----------------
    var GX = 13, GZ = -10.6;
    function kai(w) {
      var q = w.q.kai, n = q.c.length / 2; w.kd = w.q.kd = w.q.kd || []; w.op = []; w.km = 0; w.kb = false; w.ks = q.c.map(function (c, i) {
        var x = GX + (i % n - (n - 1) / 2) * (n > 4 ? 2.15 : 2.4), z = GZ + (i < n ? -1.6 : 1.7), g = new T3.Group(), u = X.mesh(P.huta), s = X.mesh(P.sinju, tm(q.sum ? '#fff4fb' : COL2[C.MARK.indexOf(c.s)])), o = { g: g, u: u, s: s, x: x, z: z, a: 0, to: 0, c: c }; g.add(X.mesh(P.kai), u, s); u.position.y = 0.36; s.position.set(0, 0.5, 0.72); s.visible = false; at(g, x, 2, z - 0.7, 0, 1.12); w.g.add(g); plate(x, 2, z + 0.08, 1.7, 1.6, 0.58, function () { open(i); }, null); if (w.kd.indexOf(c.p) >= 0 || w.found.kai) { o.a = o.to = 1; show(w, o); } return o; });
      var pa = A.paper && q.sum; w.pa = pa; if (pa && w.kd.length < n && !w.found.kai) A.desk('kai', 16.2, -6.5, 2, function (k) { w.ks.filter(function (o) { return !o.to; }).slice(0, k > 1 ? 99 : 2 * Math.ceil(n / 2)).forEach(function (o, i) { o.to = 1; o.s.visible = true; if (w.kd.indexOf(o.c.p) < 0) w.kd.push(o.c.p); X.burst(o.x, 3, o.z, 8, 3, ['#ffffff', '#ffd9e8']); }); if (k < 2) w.kd = w.q.kd = []; else { w.kd = w.q.kd = w.ks.map(function (o) { return o.c.p; }).filter(function (v, i, l) { return l.indexOf(v) === i; }); X.msg('ぜんぶ ひらいた！', 'ok dg', 1.6); seed('kai', GX, 2, GZ + 4.6, true); } }); if (q.sum && !pa) { w.kg = tag('あわせて ' + q.sum, 1.15, '#fff', '#8a4fd0', '#fff'); w.kg.position.set(GX, 6.4, GZ - 4.2); w.g.add(w.kg); } if (w.kd.length === n && !w.found.kai) seed('kai', GX, 2, GZ + 4.6);
    }
    var COL2 = ['#ff6f6f', '#5aa8ff', '#6fd86a', '#ffc93c', '#b98cff'];
    function show(w, o) { o.s.visible = true; if (o.t || A.paper) return; o.t = tag(o.c.s, 1.05, w.q.kai.sum ? '#2b2340' : COL2[C.MARK.indexOf(o.c.s)], '#fffaf0', '#c77fa6'); o.t.position.set(o.x, 4.75, o.z - 0.5); w.g.add(o.t); }
    function open(i) {
      var w = W, q = w.q.kai, o = w.ks[i]; if (w.pa || w.kb || w.found.kai || o.to || w.kd.indexOf(o.c.p) >= 0) return; w.idle = 0; o.to = 1; show(w, o); X.tone(440, 0.16, 0.12, 'triangle', 660); X.burst(o.x, 2.8, o.z, 6, 2.5, ['#ffffff', '#ffd9e8']); w.op.push(o); if (w.op.length < 2) return; var a = w.op[0], b = w.op[1]; w.op = []; w.kb = true;
      if (a.c.p === b.c.p) { X.later(function () { if (W !== w) return; w.kb = false; w.kd.push(a.c.p); save(); X.snd('get'); [a, b].forEach(function (o) { X.burst(o.x, 3.2, o.z, 14, 4); }); if (w.kd.length === w.ks.length / 2) { X.msg('ぜんぶ そろった！', 'ok dg', 1.6); seed('kai', GX, 2, GZ + 4.6, true); } else X.msg(q.sum ? a.c.s + ' と ' + b.c.s + '！' : 'おなじ！', 'ok dg', 1.1); }, 450); return; }
      w.km++; if (w.km === w.ks.length + 2) wrong('kai'); if (w.km === 3 && q.sum) A.tip('あわせて ' + q.sum + 'に なる 貝《かい》は どれだったかな？', 6); X.later(function () { if (W !== w) return; w.kb = false; X.tone(260, 0.16, 0.09, 'triangle', 180); [a, b].forEach(function (o) { o.to = 0; o.s.visible = false; gone(o.t); o.t = null; }); }, 2100);
    }

    // ---- なぞの場所：カメラの向きと 遊び方 ----
    function inb(x0, x1, z0, z1) { return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.y < 6; }
    var ZN = { amida: { in: function () { return !W.q.ad && inb(-22, -10.4, 2, 14.6); }, aim: { yaw: 0, pitch: 0.9, dist: 13.4, nar: 1.5, x: AX + 0.5, z: 7.2 } }, kagami: { in: function () { return !W.q.kg && inb(-19.4, -8.4, -15.4, -4.9); }, aim: { yaw: 0, pitch: 0.98, dist: 12.6, nar: 1.5, x: KX - 0.2, z: KZ + 0.2 } }, takara: { in: function () { return W.tn < 3 && inb(11.4, 22.4, 3.4, 14.6); }, aim: { yaw: 0, pitch: 0.84, dist: 16.4, nar: 1.35, x: TX, z: 4.4 } }, kai: { in: function () { return W.kd.length < W.ks.length / 2 && inb(6.8, 19.4, -14.6, -5.6); }, aim: { yaw: 0, pitch: 0.78, dist: 12.4, nar: 1.6, x: GX, z: GZ - 0.4 } } };
    function guide(z) {
      var q = W.q[z]; if (z === 'takara') { var o = q.l[Math.min(2, W.tn)]; return !o.t ? '看板《かんばん》の 地図《ちず》を 見《み》て、赤《あか》い ばつの 所《ところ》で とびはねよう。宝《たから》が 出《で》るよ' : (o.s ? 'はたから ' : '左《ひだり》から よこ、手前《てまえ》から たて。') + o.t + (S.lv === 'c' ? '。1ますは 10m' : '') + '。そこで とびはねよう'; }
      return z === 'amida' ? '板《いた》に のると 橋《はし》が かかる。アヒルを おなじ 色《いろ》へ。右《みぎ》の ボタンで 出発《しゅっぱつ》' : z === 'kagami' ? '鏡《かがみ》に とびのると 光《ひかり》が まがる。宝石《ほうせき》' + (q.g.length > 1 ? ' ぜんぶ' : '') + 'に あてよう' : q.sum ? '貝《かい》に とびのると ひらくよ。あわせて ' + q.sum + 'に なる 2つを さがそう' : '貝《かい》に とびのると ひらくよ。おなじ しるしを 2つ さがそう';
    }
    var GO = { michi: [0, 3.2], fune: [0, -12], kujira: [7.4, 18], kurage: [-6.6, 19], amida: [-11.6, 9], kagami: [-13, -5.4], takara: [16, 13.6], kai: [13, -6.4] };

    function tick(dt) { if (W.dt && (W.du -= dt) <= 0) { gone(W.dt); W.dt = null; } }
    var hz = 0; function hint(dt) {   // 何度も うまくいかない時：なおす所が ピカピカする
      hz -= dt; if (hz > 0) return; hz = 0.5; var c = null, s; if (W.zone === 'amida' && W.am > 3 && !W.ar) { var b = C.amiSolve(W.q.amida).on; for (s = 0; s < b.length; s++) if (b[s] !== W.on[s]) { c = W.sl[s]; break; } } else if (W.zone === 'kagami' && W.k0 >= W.q.kagami.n * 3 + 5) { var l = C.kagSolve(W.q.kagami, W.q.kagami.k); if (l && l.length) { s = W.q.kagami.m[l[0]]; s = kc(s[0], s[1]); c = [s[0], 2.9, s[1]]; } } if (c) for (s = 0; s < 6; s++) X.dot(c[0] + (Math.random() - 0.5) * 1.1, c[1] + 0.3, c[2] + (Math.random() - 0.5) * 1.1, 0, 2, 0, 0.17, s % 2 ? '#ffe14d' : '#ff8cc0', 0.7, 0);
    }
    function spin(dt, t) {
      whale(dt, t); hint(dt); if (A.tk.v !== W.kv) { W.kv = A.tk.v; var kk = A.tk.r(1.12, 1.35); W.sp.forEach(function (o) { if (!o.s) return; var x = o.m.position.x, z = o.m.position.z; o.s = kk; o.m.scale.set(kk, kk, kk); o.b.x0 = x - 1.2 * kk; o.b.x1 = x + 1.2 * kk; o.b.z0 = z - 1.2 * kk; o.b.z1 = z + 1.2 * kk; o.b.y1 = 0.95 + 0.51 * kk; }); } W.kr.forEach(function (m, i) { m.position.y = 0.95 + (X.still ? 0 : Math.sin(t * 1.6 + i) * 0.05); }); W.mi.forEach(function (o) { o.g.rotation.y += (o.a - o.g.rotation.y) * (1 - Math.exp(-dt * 14)); }); W.dk.forEach(function (d) { var r = d.r || 0; d.g.rotation.y += Math.atan2(Math.sin(r - d.g.rotation.y), Math.cos(r - d.g.rotation.y)) * (1 - Math.exp(-dt * 12)); }); W.ks.forEach(function (o) { if (o.a !== o.to) o.a = o.to > o.a ? Math.min(1, o.a + dt * 4) : Math.max(0, o.a - dt * 4); o.u.rotation.x = -o.a * 1.75; }); if (W.kg) W.kg.visible = Math.hypot(p.x - GX, p.z - GZ) < 15; W.hs.forEach(function (m) { if (!X.still) m.rotation.y += dt * 0.9; });
      if (X.still || A.low) return; var u = t * 0.35; W.kn.position.x = 3.2 + Math.sin(u * 2) * 2; var j = t % 7 / 2.2; W.ir.visible = j < 1; if (j < 1) { W.ir.position.set(26 - j * 11, 0.1 + Math.sin(j * Math.PI) * 3.2, -21); W.ir.rotation.set((j - 0.5) * 2, -Math.PI / 2, 0, 'YXZ'); }
    }
    // 敵：big＝5・6さいにも出す
    var FOES = [{ id: 'b1', k: 'banene', x: -4, z: 11.6, r: 1.1, big: 1 }, { id: 't1', k: 'togege', x: 4.4, z: 11.4, r: 1.1, big: 1 }, { id: 'b2', k: 'banene', x: -3.6, z: -5.2, r: 1.1, big: 1 }, { id: 'i1', k: 'isisi', x: 3.8, z: -5.2, r: 1.3 }], ROW = { k: 'motiti', x: 0, z: -1.6, r: 1.9 };
    var YK = { start: [0, 14.6, 4.8, 0, 1.7], amida: [-11.7, 5.2, 3, 0, 1.6], kagami: [-12.7, -5.2, 4, 0, 1.05], takara: [TX, 14.2, 3.4, 0, 1.05], kai: [GX, -6, 4, 0, 1.1] };
    return { kami: { kai: '2問《もん》で 貝《かい》が ぜんぶ ひらくよ' }, yuka: YK, yukaStep: function (k) { return k === 'kai' && W.q.kai.sum ? 'kai_tasu' : k; }, foes: FOES, row: ROW, ids: ID, puz: PUZ, gen: function (lv) { var q = {}; ['amida', 'kagami', 'takara', 'kai'].forEach(function (k) { q[k] = C.make(lv, k); }); return q; }, build: build, setup: setup, zones: ZN, guide: guide, go: GO, tick: tick, spin: spin };
  }
})(window);
