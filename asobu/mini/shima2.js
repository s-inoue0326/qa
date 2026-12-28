// ゆきの アイランド（ぼうけんアイランドの2つ目の島）：雪と氷の島で 8つの「ひかりの たね」をさがす。問題は shima2_core.js、共通の部分は shima_base.js
//  さがす4つ＝道の先・かまくらの中・ふき上がる湯の先の岩・流れる氷の先の島。なぞ4つ＝てんびん・氷すべり・雪のつみき・すずの うた
(function (root) {
  'use strict';
  var D = { id: 'shima2', leaf: '#ffffff', name: 'ゆきの アイランド', go: 'ゆきの ぼうけん！', good: 'ゆきの ぼうけん 大《だい》せいこう！', load: ['shima2', '../race/m/props.glb', 'shima'], size: [-25, 37, 17, -25, 25], start: [2.5, 2, 18.5], boss: 'シロガルド', town: { ie: [12, -0.5], ana: [-14, -7.4], mise: [-1.2, 16.2] }, pad: function (a) { return a[3].pad; }, far: 42, sky: ['#6f9be8', '#dcebff'], sea: ['#3f97d6', '#2f7fc4'],
    pal: ['', '#a9d3ee', '#d6e5fa', '#c5d8f5', '#94b4e4', '#8296c6', '#7084b6', '#9ed6f0', '#84c5e8'], isle: isle };
  root.Mini.add('shima2', function (X) { return root.ShimaBase(X, D); });
  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.Shima2Core, P = A.P[0], R = A.P[1], Q = A.P[2], S = A.S, W = null, p = null, cube = A.cube, at = A.at, tm = A.tm, tag = A.tag, plate = A.plate, seed = A.seed, fmt = A.fmt, wrong = A.wrong, anim = A.anim, save = A.save, lots = A.lots; A.seedPart = Q.seed;
    var ID = ['michi', 'kama', 'yu', 'nagare', 'omori', 'suberi', 'tumiki', 'suzu'], PUZ = { omori: 1, suberi: 1, tumiki: 1, suzu: 1 }, M4 = new T3.Matrix4();

    // ---------------- 島の形 ----------------
    function base(x, z) {
      var an = Math.atan2(z, x), q = Math.hypot(x, z), rim = 20.3 + 1.1 * Math.sin(an * 4 + 2) + 0.7 * Math.sin(an * 7); function box(x0, x1, z0, z1) { return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
      if (box(-18, -6, -5, 8) || box(-14, -3, 9, 17) || box(4, 16, 0, 9) || box(3, 16, 11, 18)) return 2;   // なぞの広場は 平ら
      if (x > 16 && z > -20 && z < -6) return 0; if (box(12, 16, -16, -9)) return 1;                            // 流れる氷の のり場
      if (q > rim) return 0; var h = q > rim - 2.2 ? 1 : 2, d = Math.hypot(x + 3, z + 12); if (d < 6) h = Math.max(h, 7 - Math.floor(Math.max(0, d - 1.5) * 1.2)); return h;
    }
    function build(w) {
      A.ground(base); 
      cube(-19, -15, 0, 9, -15, -11, function (a, b, d) { return b === 9 ? ((a + d) & 1 ? 2 : 3) : b > 7 ? 4 : (a * 3 + b * 5 + d * 7) % 3 ? 8 : 7; }); [[-19, -15], [-15, -15], [-19, -11]].forEach(function (c) { cube(c[0], c[0], 0, 9, c[1], c[1], 0); });   // 湯の先の 氷の岩
      cube(29, 34, 0, 1, -16, -10, function (a, b, d) { return b === 1 ? ((a + d) & 1 ? 2 : 3) : 8; }); cube(32, 34, 2, 3, -16, -14, function (a, b) { return b === 3 ? 2 : 7; }); cube(29, 29, 0, 1, -16, -16, 0); cube(34, 34, 0, 1, -10, -10, 0);   // 流れる氷の先の島
      A.trees(w, P.ki, [[-8, -16], [-4, -19], [5, -17], [-20, 1], [18, 3], [-2, 6], [1, -4], [16.8, 8.4], [-16, 10], [-5, -5], [13, -6]], { s: 0.85, v: 0.12, up: 2.3, r: 1.8 });
      w.kama = at(X.mesh(P.kama), 7.5, 2, -10.5, Math.PI * 0.8); w.g.add(w.kama); w.kt = false; [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1]].forEach(function (q) { var a = q[0] / 14 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.55) return; var y = a + Math.PI * 0.8, bx = 7.5 + Math.sin(y) * 2.45, bz = -10.5 + Math.cos(y) * 2.45; w.box.push({ x0: bx - 0.5, x1: bx + 0.5, z0: bz - 0.5, z1: bz + 0.5, y0: 2, y1: 5, dx: 0, dy: 0, dz: 0 }); });
      w.box.push({ x0: 5.4, x1: 9.6, z0: -12.6, z1: -8.4, y0: 4.35, y1: 4.75, dx: 0, dy: 0, dz: 0 });   // かまくらの屋根
      var dr = [[4.2, 2, -5, 0.5, 1.1], [-9.5, 2, -13, 2.6, 0.9]]; dr.forEach(function (q) { w.g.add(at(X.mesh(P.daruma), q[0], A.top(Math.floor(q[0]), Math.floor(q[2])), q[2], q[3], q[4])); var y = A.top(Math.floor(q[0]), Math.floor(q[2])); w.box.push({ x0: q[0] - 0.7, x1: q[0] + 0.7, z0: q[2] - 0.7, z1: q[2] + 0.7, y0: y, y1: y + 2.4, dx: 0, dy: 0, dz: 0 }); });
      var to = [[0.2, 2, 14], [5, 2, 14.4 - 4.2], [10.8, 1, -14.4], [-4.6, 2, 8.4]]; w.g.add(X.many(P.toro, to)); to.forEach(function (q) { w.box.push({ x0: q[0] - 0.45, x1: q[0] + 0.45, z0: q[2] - 0.45, z1: q[2] + 0.45, y0: q[1], y1: q[1] + 1.1, dx: 0, dy: 0, dz: 0 }); });
      var ka = [[33.4, 4, -15, 0.4, 1], [30.3, 2, -15.2, 1.4, 0.7], [-18.6, 0.2, -8, 0.3, 0.9], [19, 0.4, -4.4, 2, 1], [-21.5, 0.2, -6, 1, 1.2], [20, 0.1, 14.5, 0.4, 1.1], [-19, 0.1, 13.5, 2.2, 1], [24, 0.2, -20, 0.6, 1.4], [23, 0.2, 2, 1.7, 1.2]], cm = X.many(P.hasira, ka); w.g.add(cm);
      A.clouds(w, R.cloud, [[-30, 21, -44], [16, 25, -58], [50, 20, -32], [-52, 23, 6], [40, 24, 38]]);
      w.g.add(at(X.mesh(P.dai), 7.5, 2.02, -10.5), at(X.mesh(P.dai), -17, 10, -13), at(X.mesh(P.dai), 31.5, 2, -12));
    }
    function setup(w, q) {
      W = w; p = q; seed('michi', 0.5, 2, 9.5); seed('kama', 7.5, 2.2, -10.5); seed('yu', -17, 10.2, -13); seed('nagare', 31.5, 2.2, -12);
      // 流れる氷：1つ目は 沖へ、2つ目は 横へ。5・6さい は 大きくて 少しだけ動く
      var e = function (u) { return Math.max(-1, Math.min(1, 1.35 * Math.cos(u))); }, big = X.small ? 2.3 : 1.8, m = X.small ? 1.2 : 2.1; A.lift(w, { m: P.nagare, r: 1.75, h: big, v: 0.6, at: function (u) { return [20.6 - e(u) * m, 1.25, -12.5]; } }); A.lift(w, { m: P.nagare, r: 1.75, h: big, v: 0.5, u: 1.5, at: function (u) { return [26.4, 1.25, -12.8 + e(u) * (X.small ? 0.5 : 2.6)]; } });
      yu(w); omori(w); suberi(w); tumiki(w); suzu(w);
      A.stars(w, [[2, 15.5, 0.8, 11.5, 3], [0.5, 5, -1.5, -5, 4], [3.5, 8, 5.5, 7, 2], [-3.5, 3, -5.5, 2.5, 2], [3, -6, 4.5, -13.5, 3], [11, -5, 13.5, -10.5, 3], [-6.5, -7.5, -9, -9, 2], [-2.5, -7.5, -2.5, -11.5, 3]], [[-11, 5, -9.5], [-11, 7.5, -9.5], [-11, 10, -9.5], [-13.2, 11.8, -11]]);
    }

    // ---------------- ふき上がる湯：中に入ると 上へ運ばれて、てっぺんで ふわふわ浮く ----------------
    var YX = -11, YZ = -9.5, YH = 11.4;
    function yu(w) { w.g.add(at(X.mesh(P.yu), YX, 2, YZ)); w.yu = new T3.Mesh(P.mizu.g, A.keep(new T3.MeshBasicMaterial({ color: '#bff3ff', transparent: true, opacity: 0.55, depthWrite: false }))); w.yg = new T3.Group(); w.yu.applyMatrix4(P.mizu.m); w.yg.add(w.yu); w.yg.position.set(YX, 2.1, YZ); w.g.add(w.yg); }
    function yuTick() {
      if (Math.hypot(p.x - YX, p.z - YZ) < 1.15 && p.y < YH + 1.5) { if (p.vy < 3 && p.y < 3) X.tone(330, 0.5, 0.12, 'sine', 880); p.hop(Math.max(-2, Math.min(11, (YH - p.y) * 4 + 0.5))); }
    }

    // ---------------- なぞ1：てんびん（左と 同じ重さを、右に のせる） ----------------
    var BX = 10, BZ = 2.4, BY = 5.5, BC = ['#ff8f6b', '#ffd54d', '#6fc3ff'];
    function omori(w) {
      var q = w.q.omori, i, k = S.lv === 'k'; w.g.add(at(X.mesh(P.dai2), BX, 2, BZ)); w.sao = at(X.mesh(P.sao), BX, BY, BZ + 0.15); w.sl = X.mesh(P.sara); w.sr = X.mesh(P.sara); w.g.add(w.sao, w.sl, w.sr); w.box.push({ x0: BX - 1.1, x1: BX + 1.1, z0: BZ - 0.65, z1: BZ + 0.65, y0: 2, y1: 2.5, dx: 0, dy: 0, dz: 0 }, { x0: BX - 0.25, x1: BX + 0.25, z0: BZ - 0.25, z1: BZ + 0.25, y0: 2, y1: 6, dx: 0, dy: 0, dz: 0 });
      w.on = []; w.sum = 0; w.tl = w.found.omori || w.q.om ? 0 : -1; w.ov = 0; w.sg = tag(k ? '？' : fmt(q.val), 1.15, '#fff', '#8a4fd0', '#fff'); if (k) w.sg.visible = false; w.g.add(w.sg);
      if (k) for (i = 0; i < q.val; i++) { var b = X.mesh(P.tama, tm('#8fc4ff')); put(b, i, 0.55); w.sl.add(b); } else { var g = X.mesh(P.omori, tm('#c9a9ff')); g.scale.setScalar(1.35); g.position.y = -1.62; w.sl.add(g); }
      if (w.found.omori || w.q.om) { if (!w.found.omori) seed('omori', BX, 2, 9.2); beam(0); return; }
      if (A.paper) { half(w.q.pp && w.q.pp.omori || 0); A.desk('omori', BX, 6.9, 2, function (n) { half(n); if (n > 1) { done(); W.q.om = 1; } }); beam(0); return; }
      var n = q.u.length, x0 = BX - n * 1.05; q.u.forEach(function (u, j) { var x = x0 + j * 2.1, m = new T3.Group(), c = k ? '#8fc4ff' : BC[j + (n < 3 ? 3 - n - (n === 2 ? 1 : 0) : 0)], o = X.mesh(k ? P.tama : P.omori, tm(c)); m.add(X.mesh(P.pad, tm(k ? '#ffd54d' : c))); o.position.set(0, 0.1, -1.25); o.scale.setScalar(0.8); m.add(o); at(m, x, 2, 6.9); w.g.add(m); if (!k) { var tg = tag(fmt(u), 0.8, '#2b2340', '#fffaf0', '#4a3a2a'); tg.position.set(x, 3.75, 5.65); w.g.add(tg); } plate(x, 2, 6.9, 1.18, 1.18, 0.15, function () { load(j, c); }, m); });
      var mm = new T3.Group(); mm.add(X.mesh(P.pad, tm('#d8d3e2')), X.mesh(P.hiku)); at(mm, x0 + n * 2.1, 2, 6.9); w.g.add(mm); plate(x0 + n * 2.1, 2, 6.9, 1.18, 1.18, 0.15, unload, mm); beam(0);
    }
    // 紙の問題：1問で 半分、2問で つりあう
    function half(n) { var q = W.q.omori; for (var i = W.on.length; i < n; i++) { var b = X.mesh(P.omori, tm('#c9a9ff')); b.scale.setScalar(1.05); b.position.set(i ? 0.6 : -0.6, -1.62, 0); W.sr.add(b); W.on.push({ u: 0, b: b }); } W.sum = q.val * n / 2; }
    function put(b, i, s) { b.scale.setScalar(s); b.position.set((i % 3 - 1) * 0.68, -1.62 + Math.floor(i / 6) * (s + 0.02), (Math.floor(i / 3) % 2 - 0.5) * 0.72); }
    function beam(dt) {
      var q = W.q.omori, g = W.q.om || W.found.omori ? 0 : C.tilt(q.val, W.sum); W.tl += (g - W.tl) * (1 - Math.exp(-dt * 4)); var a = W.tl * 0.34, dy = Math.sin(a) * 3.1, dx = Math.cos(a) * 3.1; W.sao.rotation.z = -a; W.sl.position.set(BX - dx, BY + dy, BZ + 0.15); W.sr.position.set(BX + dx, BY - dy, BZ + 0.15); W.sg.position.set(BX - dx, BY + dy + 0.75, BZ + 0.8); if (W.now) W.now.position.set(BX + dx, BY - dy + 0.75, BZ + 0.8);
    }
    function load(j, c) {
      if (A.busy || W.q.om) return; if (W.on.length >= 12) { X.tone(300, 0.2, 0.12, 'triangle', 200); A.tip('「−」で へらせるよ'); return; }
      var q = W.q.omori, u = q.u[j], k = S.lv === 'k', b = X.mesh(k ? P.tama : P.omori, tm(c)), i = W.on.length; W.sr.add(b); put(b, i, k ? 0.55 : [0.62, 0.5, 0.4][j + (q.u.length < 3 ? 1 : 0)]); var y = b.position.y; W.on.push({ u: u, b: b }); W.sum = C.fix(W.sum + u); W.idle = 0; X.tone(360 + i * 30, 0.14, 0.13, 'triangle'); anim(0.3, function (v) { b.position.y = y + (1 - v) * (1 - v) * 2.4; });
      if (W.sum === q.val) return done(); if (W.sum > q.val && W.sum - u <= q.val) { W.ov++; if (W.ov > (S.lv === 'k' || S.lv === 'a' ? 1 : 0)) wrong('omori'); X.msg('おもすぎた！', 'ok dg', 1.1); } label();
    }
    function unload() { if (A.busy || W.q.om || !W.on.length) return; var o = W.on.pop(); W.sr.remove(o.b); W.sum = C.fix(W.sum - o.u); X.tone(300, 0.12, 0.1, 'triangle', 220); if (W.sum === W.q.omori.val) return done(); label(); }
    // 2回 重すぎたら、いま のせた重さも 数で出す
    function label() { A.gone(W.now); W.now = null; if (W.ov < 2 || S.lv === 'k') return; W.now = tag(fmt(W.sum), 1.0, '#2b2340', '#fffaf0', '#4a3a2a'); W.g.add(W.now); }
    function done() { A.busy = true; A.gone(W.now); W.now = null; var w = W; X.later(function () { A.busy = false; if (W !== w) return; W.q.om = 1; X.msg('つりあった！', 'ok dg', 1.4); seed('omori', BX, 2, 9.2, true); save(); }, 900); }

    // ---------------- なぞ2：氷すべり ----------------
    var IX = -16.5, IZ = -3.2, IS = 1.5, IN = C.N;
    function cell(x, y) { return [IX + (x + 0.5) * IS, IZ + (y + 0.5) * IS]; }
    function suberi(w) {
      var q = w.q.suberi, l = [], x, y; for (y = 0; y < IN; y++) for (x = 0; x < IN; x++) { var c = cell(x, y); l.push([c[0], 1.99, c[1], x === q.s && y === IN - 1 ? '#ffd54d' : (x + y) & 1 ? '#8fdcf8' : '#a9e6fb']); } w.g.add(lots(P.koori, l)); w.g.add(X.many(P.iwa, q.b.map(function (b) { var c = cell(b[0], b[1]); w.box.push({ x0: c[0] - 0.65, x1: c[0] + 0.65, z0: c[1] - 0.65, z1: c[1] + 0.65, y0: 2, y1: 3.1, dx: 0, dy: 0, dz: 0 }); return [c[0], 2.04, c[1]]; })));
      var f = []; for (x = 0; x < IN; x++) { var a = cell(x, 0), b = cell(x, IN - 1); f.push([a[0], 2, a[1] - 0.95, 0]); if (x !== q.s) f.push([b[0], 2, b[1] + 0.95, 0]); } for (y = 0; y < IN; y++) { a = cell(0, y); b = cell(IN - 1, y); f.push([a[0] - 0.95, 2, a[1], Math.PI / 2], [b[0] + 0.95, 2, b[1], Math.PI / 2]); } w.g.add(X.many(P.huti, f));
      w.sb = null; var g = cell(q.g[0], q.g[1]); if (w.found.suberi) return; seed('suberi', g[0], 2.04, g[1]); w.seeds.suberi.no = 1;   // すべって着いた時だけ 取れる（外から歩いて・跳んでは取れない）
    }
    // 氷の上にいる間は、向きを決めると 岩か ふちまで すべる。ジャンプで 入口へもどる。true＝ここで動かした
    function slide(dt, d, pad) {
      if (W.found.suberi) { if (W.sb) W.sb = null; return false; } var q = W.q.suberi, s = W.sb;
      if (!s) { if (!p.on || p.y > 2.6) return false; var x = Math.floor((p.x - IX) / IS), y = Math.floor((p.z - IZ) / IS); if (x < 0 || y < 0 || x >= IN || y >= IN || q.b.some(function (b) { return b[0] === x && b[1] === y; })) return false; if (p.z > cell(0, IN - 1)[1] + 0.35) return false; s = W.sb = { x: q.s, y: IN - 1, jp: pad.jump, w: 0.35 }; X.tone(700, 0.2, 0.08, 'sine', 500); }
      var c = cell(s.x, s.y), l = Math.hypot(d.x, d.z), k = l < 0.5 ? null : Math.abs(d.x) > Math.abs(d.z) ? (d.x > 0 ? 'r' : 'l') : d.z > 0 ? 'd' : 'u';
      var ex = c[0] - p.x, ez = c[1] - p.z, r = Math.hypot(ex, ez), v = 10.5 * dt; p.vx = p.vy = p.vz = 0; p.speed = 0; p.on = true; p.airT = 0; p.ride = null; p.lift *= Math.exp(-dt * 14); p.y = 2.07; if (r > v) { p.x += ex / r * v; p.z += ez / r * v; if (r > 0.3 && !X.still && Math.random() < dt * 30) X.dot(p.x, 2.2, p.z, 0, 1, 0, 0.12, '#ffffff', 0.4); return true; } p.x = c[0]; p.z = c[1];
      if (s.move) { s.move = false; X.noise(0.06, 0.12, 700); if (s.goal) { A.take('suberi'); return true; } }
      if (pad.jump && !s.jp) { s.jp = true; if (s.x === q.s && s.y === IN - 1) { out(); return true; } s.x = q.s; s.y = IN - 1; s.k = null; s.w = 0.35; X.tone(500, 0.2, 0.1, 'triangle', 760); return true; } s.jp = pad.jump;
      if (s.w > 0 && (s.w -= dt) > 0) return true; if (!k) { s.k = null; return true; } if (k === s.k) return true;   // 同じ向きには 続けて すべらない（もう ぶつかっている）
      s.k = k; p.yaw = { u: 0, r: -Math.PI / 2, d: Math.PI, l: Math.PI / 2 }[k]; if (k === 'd' && s.x === q.s && s.y === IN - 1) { out(); return true; }
      var o = C.slide(q, s.x, s.y, k); if (!o.path.length) { X.tone(240, 0.08, 0.08, 'triangle'); return true; } s.x = o.x; s.y = o.y; s.move = true; s.goal = o.goal; W.mv = (W.mv || 0) + 1; W.idle = 0; X.tone(900, 0.25, 0.05, 'sine', 600); if (!o.goal && W.mv === C.many(q, S.lv)) wrong('suberi'); return true;
    }
    // さくの外から たねに さわった時は、入口を教える
    var gt = 0; function gate(dt) { gt -= dt; var s = W.seeds.suberi; if (gt > 0 || !s || W.sb || Math.hypot(s.x - p.x, s.z - p.z) > 1.9) return; gt = 7; W.idle = 0; A.tip('黄色《きいろ》の 入口《いりぐち》から、氷《こおり》を すべって とろう'); var c = cell(W.q.suberi.s, IN - 1); for (var i = 0; i < 14; i++) X.dot(c[0], 2.2 + i * 0.25, c[1], 0, 0.6, 0, 0.2, '#ffe14d', 1.6, 0); }
    function out() { var c = cell(W.q.suberi.s, IN - 1); p.put(c[0], 2.05, c[1] + 1.5, Math.PI); W.sb = null; }
    // なかなか着かない時は、つぎに すべる向きへ 光のつぶ
    var sh = 0; function hint(dt) { var q = W.q.suberi, s = W.sb; if (!s || s.move || (W.mv || 0) < q.n * 2 + 4) return; sh -= dt; if (sh > 0) return; sh = 0.9; var k = C.solve(q, s.x, s.y); if (!k) return; var v = C.DIR[k[0]]; for (var i = 0; i < 6; i++) X.dot(p.x + v[0] * (0.9 + i * 0.3), 2.5, p.z + v[1] * (0.9 + i * 0.3), v[0] * 4, 0.3, v[1] * 4, 0.17, i % 2 ? '#ffe14d' : '#ff8cc0', 0.7, 0); }

    // ---------------- なぞ3：雪のつみき（見本と 同じ形・鏡・右へ90度） ----------------
    var TS = 1.5, TZ = 12.2, TB = ['#3f8ff0', '#79c3ff', '#c4e9ff'], TO = ['#f57a3a', '#ffae6b', '#ffdcb0'];   // 段ごとに 上ほど うすく（上から見ても 何段か分かる）
    function tumiki(w) {
      var q = w.q.tumiki, n = q.w, x0 = 9.9 - 0.75 - n * TS, x1 = 9.9 + 0.75, z0 = TZ + (3 - n) * 0.75, l = [], m = []; w.tp = function (x, i) { return [x + (i % n + 0.5) * TS, z0 + (Math.floor(i / n) + 0.5) * TS]; }; w.x1 = x1;
      q.h.forEach(function (h, i) { var c = w.tp(x0, i); m.push([c[0], 2, c[1], '#93abd6']); for (var j = 0; j < h; j++) l.push([c[0], 2.1 + j * 0.8, c[1], TB[j]]); if (h) w.box.push({ x0: c[0] - 0.7, x1: c[0] + 0.7, z0: c[1] - 0.7, z1: c[1] + 0.7, y0: 2, y1: 2.1 + h * 0.8, dx: 0, dy: 0, dz: 0 }); }); w.g.add(lots(P.yuki, l));
      var all = []; for (var i = 0; i < n * n; i++) for (var j = 0; j < q.max; j++) { var c = w.tp(x1, i); all.push([c[0], 2.1 + j * 0.8, c[1], TO[j]]); } w.ti = lots(P.yuki, all); w.ti.frustumCulled = false; w.g.add(w.ti); q.t.forEach(function (_, i) { var c = w.tp(x1, i); m.push([c[0], 2, c[1], '#ffd9a0']); }); w.g.add(lots(P.masu, m));
      var ok = w.found.tumiki || w.q.tm; w.th = ok ? q.t.slice() : q.t.map(function () { return 0; }); w.ty = w.th.slice(); w.tb = q.t.map(function (_, i) { var c = w.tp(x1, i); return plate(c[0], 2, c[1], 1.44, 1.44, 0.1, function () { stomp(i); }); }); w.tv = 0; w.tb.forEach(function (_, i) { rise(i); });
      w.mg = tag({ copy: 'おなじ', mirror: 'かがみ', turn: 'みぎへ くるっ' }[q.mode], 0.85, '#fff', '#8a4fd0', '#fff'); w.mg.position.set(9.9, 3.5, TZ - 0.9); w.g.add(w.mg); if (q.mode === 'mirror') w.g.add(at(X.mesh(Q.mirror), 9.9, 2, TZ + 2.25)); if (w.q.tm && !w.found.tumiki) seed('tumiki', 9.9, 2, 17.6);
    }
    function rise(i) { var c = W.tp(W.x1, i), y = W.ty[i], b = W.tb[i]; b.y1 = 2.1 + y * 0.8; for (var j = 0; j < W.q.tumiki.max; j++) { var s = Math.max(0, Math.min(1, y - j)); if (s > 0) M4.makeTranslation(c[0], 2.1 + (j + s - 1) * 0.8, c[1]).multiply(P.yuki.m); else M4.makeScale(0, 0, 0); W.ti.setMatrixAt(i * W.q.tumiki.max + j, M4); } W.ti.instanceMatrix.needsUpdate = true; }
    function tumiTick(dt) { W.tb.forEach(function (b, i) { b.dy = 0; var g = W.th[i], y = W.ty[i]; if (g === y) return; var n = g > y ? Math.min(g, y + dt * 5) : Math.max(g, y - dt * 8); W.ty[i] = n; b.dy = (n - y) * 0.8; rise(i); }); }
    function stomp(i) {
      if (W.found.tumiki || W.q.tm) return; var q = W.q.tumiki; W.th[i] = (W.th[i] + 1) % (q.max + 1); W.idle = 0; X.tone(W.th[i] ? 380 + W.th[i] * 120 : 260, 0.14, 0.13, 'triangle');
      if (W.th[i] === q.t[i] + 1) { W.tv++; if (W.tv > 2) wrong('tumiki'); if (W.tv === 5) { A.tip('黄色《きいろ》は あと すこし。あおは できた ところ'); } } color();
      if (W.th + '' === q.t + '') { W.q.tm = 1; X.msg('できた！', 'ok dg', 1.4); seed('tumiki', 9.9, 2, 17.6, true); color(); save(); }
    }
    // 5回 つみすぎたら、合っている所を 青に、まだの所を 黄色に
    var cl = new T3.Color(); function color() { if (W.tv < 5 && !W.q.tm) return; W.th.forEach(function (h, i) { var g = h === W.q.tumiki.t[i]; for (var j = 0; j < W.q.tumiki.max; j++) W.ti.setColorAt(i * W.q.tumiki.max + j, cl.set(g ? '#5fb4ff' : '#ffd54d')); }); W.ti.instanceColor.needsUpdate = true; }

    // ---------------- なぞ4：すずの うた（鳴った順に ふむ） ----------------
    var ZX = -8.5, ZZ = 15.4, ZC = ['#ff6b6b', '#ffd54d', '#7fdc7a', '#63b8ff', '#a274f5'], ZT = [523, 659, 784, 988, 1175];
    function suzu(w) {
      var q = w.q.suzu, n = q.n, st = (n > 3 ? 36 : 44) * Math.PI / 180; w.zb = []; for (var i = 0; i < n; i++) (function (i) { var a = (i - (n - 1) / 2) * st, x = ZX + Math.sin(a) * 3.5, z = ZZ - Math.cos(a) * 3.5, m = at(X.mesh(P.suzu, tm(ZC[i])), x, 2, z); w.g.add(m); w.zb.push({ m: m, a: 0, i: i }); plate(x, 2, z, 1.5, 1.5, 0.3, function () { hit(i); }, m); })(i);
      var c = new T3.Group(); c.add(X.mesh(P.pad, tm('#ffffff')), X.mesh(P.onpu)); at(c, ZX, 2, ZZ); w.g.add(c); plate(ZX, 2, ZZ, 1.18, 1.18, 0.15, function () { if (!W.zs) sing(); }, c); w.no = w.q.sz || 0; w.zi = -1; w.zs = null; if (w.no > 1 && !w.found.suzu) seed('suzu', ZX, 2, 9.9);
    }
    function ring(i, sec) { var b = W.zb[i]; b.a = sec || 0.4; X.tone(ZT[i], 0.5, 0.17, 'triangle'); X.tone(ZT[i] * 2, 0.35, 0.05, 'sine'); X.burst(b.m.position.x, 2.5, b.m.position.z, 4, 2, [ZC[i], '#fff']); }
    // 手本を鳴らす。鳴っている間は ふんでも数えない
    function sing() { if (W.no > 1 || W.found.suzu) return; W.zs = { l: W.q.suzu.seq.slice(0, W.q.suzu.len + W.no), i: 0, t: 0.5 }; W.zi = -1; W.idle = 0; A.tip(guide('suzu'), 5, true); }
    function hit(i) {
      if (W.zs) return X.tone(200, 0.06, 0.06, 'triangle'); ring(i); if (W.no > 1) return;   /* 手本の間は 鳴らさない（まざらないように） */ if (W.zi < 0) return A.tip('まん中《なか》の ♪に とびのると、うたが はじまるよ'); var l = C.ans(W.q.suzu, W.no); W.idle = 0; W.zb.forEach(function (b) { b.h = 0; });
      if (l[W.zi] !== i) { wrong('suzu'); W.zi = -1; X.later(function () { X.tone(280, 0.3, 0.1, 'triangle', 210); }, 260); X.msg('もう1回《いっかい》 きいてみよう', 'ok dg', 1.4); var w = W; X.later(function () { if (W === w && !W.zs) sing(); }, 1500); return; }
      W.zi++; if (W.zi < l.length) return; W.no++; W.q.sz = W.no; W.zi = -1; save(); X.msg(W.no > 1 ? 'おぼえられた！' : 'せいかい！ つぎは ' + (W.q.suzu.len + 1) + 'つ', 'ok dg', 1.4); w = W; if (W.no > 1) seed('suzu', ZX, 2, 9.9, true); else X.later(function () { if (W === w && !W.zs) sing(); }, 1800);
    }
    function suzuTick(dt) {
      W.zb.forEach(function (b) { b.a = Math.max(0, b.a - dt); var s = 1 + (b.a ? 0.22 : b.h && !X.still ? Math.abs(Math.sin(A.t * 5)) * 0.12 : 0); b.m.scale.set(s, b.a ? 1.5 : 1, s); if (b.lit !== !!b.a) { b.lit = !!b.a; b.m.traverse(function (m) { if (m.isMesh) m.material = b.lit ? glow(b.i) : tm(ZC[b.i]); }); } });
      var z = W.zs; if (!z) return; z.t -= dt; if (z.t > 0) return; if (z.i < z.l.length) { ring(z.l[z.i++], 0.42); z.t = S.lv === 'k' ? 0.95 : 0.72; } else { W.zs = null; W.zi = 0; if ((W.miss.suzu || 0) > 2) W.zb[C.ans(W.q.suzu, W.no)[0]].h = 1; if (S.lv === 'd' && W.zone === 'suzu') A.tip('さいごの 音《おと》から はんたいに とびのろう'); }
    }
    var GL = {}; function glow(i) { if (!GL[i]) { GL[i] = A.keep(X.mat.clone()); GL[i].color.set(ZC[i]); GL[i].emissive.set(ZC[i]); GL[i].emissiveIntensity = 0.75; } return GL[i]; }

    // ---- なぞの場所：カメラの向きと 遊び方 ----
    function box(x0, x1, z0, z1) { return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.y < 6; }
    var ZN = { omori: { in: function () { return !W.q.om && box(4.5, 16, 3, 9.6); }, aim: { yaw: 0, pitch: 0.4, dist: 11.5, x: BX, z: 3 } }, suberi: { in: function () { return !!W.sb || box(-18, -6, -4, 8.2); }, aim: { yaw: 0, pitch: 0.98, dist: 13.2, x: IX + 4.5, z: IZ + 3.6 } }, tumiki: { in: function () { return !W.q.tm && box(3.5, 16.5, 11.2, 19); }, aim: { yaw: 0, pitch: 0.82, dist: 10.8, x: 9.9, z: 14 } }, suzu: { in: function () { return W.no < 2 && box(-14.5, -3, 10.2, 18.5); }, aim: { yaw: 0, pitch: 0.8, dist: 10.5, x: ZX, z: 13.6 } } };
    function guide(z) {
      var q = W.q[z]; return z === 'omori' ? (S.lv === 'k' ? '左《ひだり》と おなじ 数《かず》だけ、雪《ゆき》だまを のせよう' : '左《ひだり》と おなじ 重《おも》さに しよう。とびのると 右《みぎ》に のるよ') : z === 'suberi' ? '氷《こおり》は とまれない。岩《いわ》に ぶつかって とまろう。ジャンプで 入口《いりぐち》へ' : z === 'tumiki' ? { copy: '左《ひだり》と おなじ 形《かたち》に つもう。とびのると 1だん ふえる', mirror: 'かがみに うつした 形《かたち》に つもう。とびのると 1だん ふえる', turn: '右《みぎ》へ くるっと まわした 形《かたち》に つもう' }[q.mode] : q.back ? 'すずの 音《おと》を おぼえて、はんたいの 順《じゅん》に とびのろう' : 'すずの 音《おと》を おぼえて、おなじ 順《じゅん》に とびのろう';
    }
    var GO = { michi: [0.5, 9.5], kama: [9.8, -13.8], yu: [YX, YZ], nagare: [15, -12.5], omori: [BX, 7], suberi: [-12, 7], tumiki: [9.9, 13], suzu: [ZX, ZZ] };
    function zone(z) { if (z !== 'suzu' || W.zi >= 0 || W.zs) return; var w = W; X.later(function () { if (W === w && W.zone === 'suzu' && !W.zs && W.zi < 0) sing(); }, X.small ? 3800 : 1800); }

    function tick(dt, d, pad) { yuTick(); tumiTick(dt); gate(dt); return slide(dt, d, pad); }
    // かまくらの中と うしろにいる時は、かまくらを すかす
    var thin = null; function see() { var on = Math.hypot(p.x - 7.5, p.z + 10.5) < 2.4 && p.y < 4.3 || Math.abs(p.x - 7.5) < 3.2 && p.z < -10.5 && p.z > -17 && p.y < 6; if (on === W.kt) return; W.kt = on; if (!thin) { thin = A.keep(X.mat.clone()); thin.transparent = true; thin.opacity = 0.28; thin.depthWrite = false; } W.kama.traverse(function (m) { if (m.isMesh) m.material = on ? thin : X.mat; }); }
    var fz = 0; function spin(dt, t) {
      beam(dt); suzuTick(dt); hint(dt); see(); var s = 1 + (X.still ? 0 : Math.sin(t * 9) * 0.06); W.yg.scale.set(s, YH - 1.6 + (X.still ? 0 : Math.sin(t * 5) * 0.3), s); W.sg.visible = !A.paper && S.lv !== 'k' && !W.q.om && !W.found.omori && p.x > 0 && Math.abs(p.z - 4) < 9; W.mg.visible = !W.found.tumiki && p.z > 10.4 && Math.hypot(p.x - 9.9, p.z - 14.5) < 7;
      if (!X.still) { if (Math.random() < dt * 9) X.dot(YX + Math.random() - 0.5, YH + 0.4, YZ + Math.random() - 0.5, (Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4, 0.16, '#e8fbff', 0.8, 8); fz += dt * (A.low ? 0 : 11); while (fz > 1) { fz--; X.dot(p.x + (Math.random() - 0.5) * 18, p.y + 5 + Math.random() * 3, p.z + (Math.random() - 0.6) * 16, 0.5, -1.7, 0.2, 0.09, '#ffffff', 3.4, 0); } }
    }
    function hand() { return W.zone === 'suberi' && W.sb ? null : undefined; }
    // 敵：big＝5・6さいにも出す
    var FOES = [{ id: 'y1', k: 'yukiki', x: -2.6, z: 8.8, r: 1.1, big: 1 }, { id: 'y2', k: 'yukiki', x: 18, z: 5.5, r: 1.4, big: 1 }, { id: 'n1', k: 'netutu', x: -3.4, z: 1, r: 1.7, big: 1 }, { id: 's1', k: 'subebe', x: 16.5, z: -1.5, r: 2.4 }, { id: 'n2', k: 'netutu', x: 8.8, z: -3.6, r: 1.8 }], ROW = { k: 'motiti', x: 2.6, z: 1.4, r: 1.9 };
    var YK = { start: [2.4, 12.9, 3.9, 0, 1.9], omori: [BX, 8.75, 4.4, 0, 1], suberi: [-12, 8.6, 4.8, 0, 1.1], tumiki: [9.9, 17.55, 3.6, 0, 0.95], suzu: [ZX, 13.65, 3.6, 0, 1.1] };
    return { kami: { omori: '2問《もん》で てんびんが つりあうよ' }, yuka: YK, yukaStep: function (k) { return k === 'tumiki' ? 'tumiki_' + W.q.tumiki.mode : k === 'suzu' && W.q.suzu.back ? 'suzu_back' : k; }, foes: FOES, row: ROW, ids: ID, puz: PUZ, gen: function (lv) { var q = {}; ['omori', 'suberi', 'tumiki', 'suzu'].forEach(function (k) { q[k] = C.make(lv, k); }); return q; }, build: build, setup: setup, zones: ZN, guide: guide, go: GO, zone: zone, tick: tick, spin: spin, hand: hand };
  }
})(window);
