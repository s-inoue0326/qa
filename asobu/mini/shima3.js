// きょうりゅうの アイランド（3つ目の島）：火山と 恐竜の島で 8つの「ひかりの たね」をさがす。問題は shima3_core.js、共通の部分は shima_base.js
//  さがす4つ＝道の先・大きな頭の骨の中・首の長い恐竜に のって上がる岩・空とぶ恐竜に のって行く島。なぞ4つ＝化石パズル・石の時計・まねっこラプトル・たまごはこび
(function (root) {
  'use strict';
  var D = { id: 'shima3', name: 'きょうりゅうの アイランド', go: 'きょうりゅうの ぼうけん！', good: 'きょうりゅうの ぼうけん 大《だい》せいこう！', load: ['shima3', '../race/m/props.glb', 'shima'], size: [-37, 25, 17, -25, 25], start: [-2.5, 2, 18.5], boss: 'ホネザルド', town: { ie: [-16, 10], ana: [7, -6.3], mise: [1.6, 16] }, pad: function (a) { return a[3].pad; }, far: 42, sky: ['#4aa7d8', '#ffe6bd'], sea: ['#1fa39a', '#178a86'],
    pal: ['', '#f3d79c', '#7cc654', '#6db84a', '#c98f5a', '#a8714c', '#8f5e42', '#8a5148', '#744039'], isle: isle };
  root.Mini.add('shima3', function (X) { return root.ShimaBase(X, D); });
  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.Shima3Core, P = A.P[0], R = A.P[1], Q = A.P[2], S = A.S, W = null, p = null, cube = A.cube, at = A.at, tm = A.tm, tag = A.tag, gone = A.gone, plate = A.plate, seed = A.seed, wrong = A.wrong, anim = A.anim, save = A.save, lots = A.lots, canvas = A.canvas, tex = A.tex, face = A.face, quad = A.quad, join = A.join; A.seedPart = Q.seed;
    var ID = ['michi', 'zugai', 'kubi', 'tobu', 'kaseki', 'tokei', 'mane', 'tamago'], PUZ = { kaseki: 1, tokei: 1, mane: 1, tamago: 1 }, FONT = A.FONT, M4 = new T3.Matrix4();
    function box(x0, x1, y0, y1, z0, z1) { var b = { x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1, dx: 0, dy: 0, dz: 0 }; W.box.push(b); return b; }

    // ---------------- 島の形 ----------------
    var VX = 0, VZ = -13;
    function base(x, z) {
      var an = Math.atan2(z, x), q = Math.hypot(x, z), rim = 20.4 + 1.2 * Math.sin(an * 3 + 1) + 0.8 * Math.sin(an * 8); function b(x0, x1, z0, z1) { return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
      if (b(4, 20, -5, 5) || b(-17, -4, 0, 9) || b(-16, -3, 10, 18) || b(3, 14, 7, 18) || b(-12, -6, -13, -6)) return 2;   // なぞの広場は 平ら
      if (x < -16 && z > -20 && z < -6) return 0; if (b(-16, -13, -16, -9)) return 1;                                  // 空とぶ恐竜の のり場
      if (q > rim) return 0; var h = q > rim - 2.2 ? 1 : 2, d = Math.hypot(x + 0.5 - VX, z + 0.5 - VZ); if (d < 8) h = Math.max(h, d < 1.5 ? 8 : 10 - Math.floor(Math.max(0, d - 1.7) * 1.35)); return h;
    }
    function build(w) {
      W = w; A.ground(base);
      for (var x = -8; x < 9; x++) for (var z = -22; z < -4; z++) for (var y = 4; y < 11; y++) if (A.get(x, y, z)) A.set(x, y, z, (x * 3 + y * 5 + z * 7) % 4 ? 7 : 8);   // 火山の上は 岩
      cube(15, 19, 0, 9, -15, -11, A.grass(9)); [[15, -15], [19, -15], [19, -11]].forEach(function (c) { cube(c[0], c[0], 0, 9, c[1], c[1], 0); });                        // 首の長い恐竜で上がる岩
      cube(-35, -29, 0, 5, -16, -10, A.grass(5)); [[-35, -16], [-29, -16], [-35, -10]].forEach(function (c) { cube(c[0], c[0], 0, 5, c[1], c[1], 0); });                   // 空の先の島
      A.trees(w, P.ki, [[-7, -17], [9, -18], [-19, 1], [20, 7], [3, 0], [-2, -3], [14, -7], [-34, -14], [16, 12]], { s: 0.95, v: 0.14, up: 2.7, r: 1.9 });
      var si = [[-1.4, 8.4], [3.2, -4.4], [-4.4, -5.4], [-13, -5.6], [-18.4, 5], [6.4, -7.6], [15.4, 8.6], [2.4, 16.6], [-2.2, 12.2], [17.4, -12.2], [-32.4, -11.4], [12, -17], [-6, 19]]; w.si = X.many(P.sida, si.map(function (q, i) { return [q[0], A.top(Math.floor(q[0]), Math.floor(q[1])), q[1], i * 1.3, 1 + i % 3 * 0.2]; })); w.g.add(w.si); w.dim.push(w.si);
      // 頭の骨：口から 中へ入れる
      w.zu = at(X.mesh(P.zugai), -8.5, 2, -9.6); w.g.add(w.zu); w.zt = false; box(-11.05, -10.35, 2, 5, -12.4, -7.2); box(-6.65, -5.95, 2, 5, -12.4, -7.2); box(-10.8, -6.2, 2, 5.6, -12.4, -11.7); box(-10.8, -6.2, 5.0, 5.5, -12.4, -6.9); w.g.add(at(X.mesh(P.dai), -8.5, 2.02, -10));
      w.g.add(at(X.mesh(P.rokkotsu), -17.6, 0.8, 12, 0.6), X.many(P.hone, [[-12.4, 2, -3.2, 0.5], [0.8, 2, 16.6, 2.2], [18.4, 1, 9.6, 1.1], [3.6, 2, 6.4, 0.2]]), at(X.mesh(P.youga), 0, 8, -13, 0, 0.82), at(X.mesh(P.dai), 17, 10, -13), at(X.mesh(P.dai), -32, 6, -13));
      A.clouds(w, R.cloud, [[30, 22, -44], [-16, 27, -58], [-54, 24, -32], [52, 25, 6], [-40, 26, 38]]);
    }
    function setup(w, q) {
      W = w; p = q; seed('michi', -0.5, 2, 9.5); seed('zugai', -8.5, 2.2, -10); seed('kubi', 17, 10.2, -13); seed('tobu', -32, 6.2, -13);
      kubi(w); tobu(w); kaseki(w); tokei(w); mane(w); tamago(w);
      A.stars(w, [[-2.3, 15.5, -0.8, 11.5, 3], [-0.5, 6.5, 0.5, 1, 3], [-4.5, 9.6, -6.5, 9.6, 2], [-3.5, 1, -8.5, -5.2, 3], [-12, -4.6, -14.5, -10.5, 3], [2, 0, 3.6, 0, 2], [6, -8.4, 12.6, -9.6, 3], [0.5, -4.5, 0.5, -10, 4]], [[-23, 6.3, -13], [15.5, 11.5, -13]]);
    }

    // ---------------- 首の長い恐竜：頭が エレベーター ----------------
    var KX = 13.3, KZ = -13;
    function kubi(w) {
      w.g.add(at(X.mesh(P.karada), 8.9, A.top(8, -13) - 0.02, KZ)); box(6.9, 10.9, 2, 4.62, KZ - 1.1, KZ + 1.1); w.kn = X.many(P.kubi, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function () { return [0, 0, 0]; })); w.kn.frustumCulled = false; w.g.add(w.kn);
      w.kf = A.lift(w, { m: P.atama, r: 1.15, h: 1.15, v: 0.62, at: function (u) { var e = Math.max(-1, Math.min(1, 1.5 * Math.cos(u))); return [KX, 6.4 - e * 3.6, KZ]; } });
    }
    function neck() { var y = W.kf.p[1] - 0.55, x0 = 10.8, y0 = 4.0, x1 = KX - 0.7; for (var i = 0; i < 9; i++) { var u = i / 8, v = 1 - u, x = v * v * x0 + 2 * u * v * (x0 + 0.5) + u * u * x1, h = v * v * y0 + 2 * u * v * Math.max(y0 + 0.4, y) + u * u * y, s = 1.12 - u * 0.24; M4.makeScale(s, s, s).setPosition(x, h, KZ).multiply(P.kubi.m); W.kn.setMatrixAt(i, M4); } W.kn.instanceMatrix.needsUpdate = true; }

    // ---------------- 空とぶ恐竜：せなかに のって、空の先の島へ ----------------
    function tobu(w) {
      var f = w.pf = A.lift(w, { m: P.ptera, r: 1.25, h: X.small ? 1.6 : 1.35, v: 0.46, at: function (u) { var e = (1 - Math.max(-1, Math.min(1, 1.45 * Math.cos(u)))) / 2; return [-17.9 - e * 9.1, 1.75 + e * 4.2, -13]; } }); f.w1 = X.mesh(P.hane); f.w2 = X.mesh(P.hane); f.w1.position.set(1.1, -0.12, 0); f.w2.position.set(-1.1, -0.12, 0); f.w2.scale.x = -1; f.w2.traverse(function (m) { if (m.isMesh) m.material = back; }); f.m.add(f.w1, f.w2); f.m.rotation.y = -Math.PI / 2; f.px = f.p[0];
    }
    var back = A.keep(X.mat.clone()); back.side = T3.DoubleSide;
    function flap(dt, t) { var f = W.pf, d = f.p[0] - f.px, a = X.still ? 0.1 : Math.sin(t * 5) * 0.42; f.px = f.p[0]; f.w1.rotation.z = a; f.w2.rotation.z = -a; if (Math.abs(d) > 0.004) f.g = d < 0 ? -Math.PI / 2 : Math.PI / 2; if (f.g != null) f.m.rotation.y += (f.g - f.m.rotation.y) * (1 - Math.exp(-dt * 2.5)); }

    // ---------------- なぞ1：化石パズル（ふむと 右へ90度まわる） ----------------
    var FX = -9.5, FZ = 14.6, FS = 1.66;
    function paint(pic, w) {   // 絵の全体を 1まいに
      var n = w * 6, c = canvas(n * 16, n * 16), g = c.getContext('2d'), l = pic.slice(1); g.fillStyle = '#d9b47a'; g.fillRect(0, 0, n * 16, n * 16); l.forEach(function (s, y) { for (var x = 0; x < n; x++) { if (s[x] === '.') { if ((x * 7 + y * 11) % 9 === 0) { g.fillStyle = '#c9a267'; g.fillRect(x * 16 + 5, y * 16 + 6, 6, 5); } continue; } g.fillStyle = '#8d6238'; g.fillRect(x * 16, y * 16 + 4, 16, 16); } }); l.forEach(function (s, y) { for (var x = 0; x < n; x++) if (s[x] !== '.') { g.fillStyle = s[x] === 'o' ? '#e5b98a' : '#fffaf0'; g.fillRect(x * 16, y * 16, 16, 16); if (s[x] === 'o') { g.fillStyle = '#c98f5a'; g.fillRect(x * 16 + 3, y * 16 + 3, 10, 10); } } }); return tex(c);
    }
    function kaseki(w) {
      var q = w.q.kaseki, n = q.w, pic = C.PIC[n][q.pic], t = paint(pic, n), off = (n - 1) / 2, bs = n < 3 ? 2.2 : FS; w.tx.push(t); w.kt = []; w.kc = 0;
      var kb = at(X.mesh(P.kanban), FX, 2, FZ - 4.1); w.g.add(kb); var im = face(w, t, quad(2.75, 0, 0, 1, 1, true)); im.position.set(FX, 4.05, FZ - 3.98); w.g.add(im); box(FX - 2, FX + 2, 2, 5.7, FZ - 4.4, FZ - 3.9);
      for (var i = 0; i < n * n; i++) (function (i) {
        var cx = i % n, cy = Math.floor(i / n), x = FX + (cx - off) * bs, z = FZ + (cy - off) * bs, g = new T3.Group(), b = X.mesh(P.ita, tm('#b98d58')), e = X.mesh(P.ita, tm('#ffe14d')), m = face(w, t, quad(bs * 0.93, cx / n, 1 - (cy + 1) / n, (cx + 1) / n, 1 - cy / n)); b.scale.set(bs / FS * 0.98, 1, bs / FS * 0.98); e.scale.set(bs / FS * 1.0, 0.9, bs / FS * 1.0); e.visible = false; m.position.y = 0.195; g.add(b, e, m); at(g, x, 2, z); w.g.add(g); w.kt.push({ g: g, b: b, e: e, a: -q.rot[i] * Math.PI / 2 }); g.rotation.y = w.kt[i].a; plate(x, 2, z, bs * 0.94, bs * 0.94, 0.18, function () { spinT(i); }, g);
      })(i);
      if (w.q.ks && !w.found.kaseki) seed('kaseki', FX, 2.2, FZ + 0.2); if (w.q.ks || w.found.kaseki) w.kt.forEach(function (o) { o.b.visible = false; o.e.visible = true; });
    }
    function spinT(i) {
      if (W.q.ks || W.found.kaseki) return; var q = W.q.kaseki; q.rot = C.turn(q, q.rot, i); C.push(q, i).forEach(function (j) { W.kt[j].a -= Math.PI / 2; }); W.idle = 0; W.kc++; X.tone(420, 0.14, 0.13, 'triangle', 620); if (W.kc === q.n * 2 + 6) wrong('kaseki'); help();
      if (q.rot.every(function (v) { return !v; })) { W.q.ks = 1; save(); var w = W; X.later(function () { if (W !== w) return; X.msg(X.F(C.PIC[q.w][q.pic][0]) + '！', 'ok dg', 2); w.kt.forEach(function (o) { o.b.visible = false; o.e.visible = true; }); seed('kaseki', FX, 2.2, FZ + 0.2, true); }, 600); }
    }
    // たくさん回しても できない時は、つぎに ふむ石を 黄色いふちに（つながって回る段）／合っている石を 黄色に（1つずつ回る段）
    function help() { var q = W.q.kaseki; if (W.kc < q.n * 2 + 6) return; var nx = q.link ? C.plan(q, q.rot)[0] : -1; if (W.kc === q.n * 2 + 6) A.tip(q.link ? '黄色《きいろ》の 石《いし》を ふんでみよう' : '黄色《きいろ》は できた ところ'); W.kt.forEach(function (o, j) { var on = q.link ? j === nx : !q.rot[j]; o.e.visible = on; o.b.visible = !on; }); }

    // ---------------- なぞ2：石の時計（とびのった石へ 針が動く。3回） ----------------
    var CX = 8.5, CZ = 13.4, CR = 3.5, TC = ['#ff8f8f', '#ffb070', '#ffd86b', '#e6ea6e', '#a6e07a', '#74dba0', '#6fdcd6', '#7cc4ff', '#8fa2ff', '#b592ff', '#e08df2', '#ff8fc8'];
    function ang(i) { return i * Math.PI / 6; }
    function tokei(w) {
      var i, k = S.lv === 'k'; w.g.add(at(X.mesh(P.maru), CX, 2, CZ), at(X.mesh(P.jiku), CX, 2.1, CZ)); w.g.add(lots(P.ishi, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return [CX + Math.sin(ang(i)) * CR, 2.04, CZ - Math.cos(ang(i)) * CR, k ? TC[i] : i % 3 ? '#ffffff' : '#ffe48a']; })));
      var c = canvas(512, 384), g = c.getContext('2d'); g.font = '900 92px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b2340'; for (i = 0; i < 12; i++) g.fillText(i || 12, i % 4 * 128 + 64, Math.floor(i / 4) * 128 + 70); var t = tex(c); w.tx.push(t);
      var num = []; for (i = 0; i < 12; i++) (function (i) { var x = CX + Math.sin(ang(i)) * CR, z = CZ - Math.cos(ang(i)) * CR, u = i % 4 / 4, v = 1 - Math.floor(i / 4) / 3, q = quad(0.86, u, v - 1 / 3, u + 0.25, v); q.translate(x, 2.285, z); num.push(q); plate(x, 2, z, 1.16, 1.16, 0.26, function () { point(i); }); })(i);
      w.g.add(face(w, t, join(num)));   // 数字12こを 1回で描く
      w.h1 = at(X.mesh(P.mijikai), CX, 2.5, CZ); w.h2 = at(X.mesh(P.nagai), CX, 2.36, CZ); w.g.add(w.h1, w.h2);
      w.g.add(at(X.mesh(P.kanban), CX, 2, CZ - 5)); box(CX - 2, CX + 2, 2, 5.7, CZ - 5.3, CZ - 4.8); w.cc = canvas(384, 340); w.ct = tex(w.cc); var s = face(w, w.ct, new T3.PlaneGeometry(3.3, 2.92)); s.position.set(CX, 4.05, CZ - 4.88); w.g.add(s); w.tn = w.q.tn || 0; w.tw = 0; w.tb = false; ask(); if (w.tn > 2 && !w.found.tokei) seed('tokei', CX, 2.2, CZ + 1.4); else if (A.paper && w.tn < 3) A.desk('tokei', CX, CZ + 1.7, 1, function () { var q = w.q.tokei.l[2]; w.tn = w.q.tn = 3; anim(1.4, function (u) { hands(q.th, q.tm); w.h1.rotation.y += (1 - u) * 6.28; w.h2.rotation.y += (1 - u) * 25.1; }, function () { ask(); seed('tokei', CX, 2.2, CZ + 1.4, true); }); });
    }
    function hands(h, m) { W.h1.rotation.y = Math.PI - (h % 12 + m / 60) * Math.PI / 6; W.h2.rotation.y = Math.PI - m / 30 * Math.PI; }
    function ask() {
      var q = W.q.tokei.l[Math.min(2, W.tn)], g = W.cc.getContext('2d'), done = W.tn > 2 || W.found.tokei; if (done) hands(q.th, q.tm); else hands(q.h, q.m); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 384, 340); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (done) { g.fillStyle = '#ff6b5e'; g.font = '900 150px ' + FONT; g.fillText('◎', 192, 180); }
      else if (A.paper) { g.fillStyle = '#ff5a1f'; g.font = '900 210px ' + FONT; g.fillText('？', 192, 184); }
      else if (S.lv === 'k') { for (var i = 0; i < 12; i++) { g.fillStyle = TC[i]; g.strokeStyle = '#4a3a2a'; g.lineWidth = 4; g.beginPath(); g.arc(192 + Math.sin(ang(i)) * 134, 170 - Math.cos(ang(i)) * 134, 26, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2b2340'; g.font = '900 30px ' + FONT; g.fillText(i || 12, 192 + Math.sin(ang(i)) * 134, 172 - Math.cos(ang(i)) * 134); } g.strokeStyle = '#ff6b5e'; g.lineWidth = 24; g.lineCap = 'round'; var a = ang(q.a); g.beginPath(); g.moveTo(192, 170); g.lineTo(192 + Math.sin(a) * 78, 170 - Math.cos(a) * 78); g.stroke(); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(192, 170, 20, 0, 7); g.fill(); }
      else { var s = q.t.replace(/《.*?》/g, ''); if (S.lv === 'a') s = s.replace('時', 'じ').replace('半', 'はん'); g.fillStyle = '#2b2340'; if (q.d == null) { var l = s.length > 4 && s.indexOf('時') >= 0 ? [s.slice(0, s.indexOf('時') + 1), s.slice(s.indexOf('時') + 1)] : [s]; g.font = '900 ' + (l.length > 1 ? 112 : 104) + 'px ' + FONT; l.forEach(function (x, i) { g.fillText(x, 192, l.length > 1 ? 106 + i * 134 : 178, 356); }); } else { g.font = '900 54px ' + FONT; g.fillText('いまの', 192, 58); g.fillText('は 何時？', 192, 286); g.font = '900 108px ' + FONT; g.fillStyle = q.d < 0 ? '#3e6fd8' : '#d8452f'; g.fillText(Math.abs(q.d) + '分' + (q.d < 0 ? '前' : '後'), 192, 172, 356); } }
      W.ct.needsUpdate = true;
    }
    function point(i) {
      if (A.paper || W.tn > 2 || W.found.tokei || W.tb) return; var q = W.q.tokei.l[W.tn], w = W, ok = i === q.a, h = q.hand === 'h', g0 = h ? W.h1.rotation.y : W.h2.rotation.y, g1 = Math.PI - (h ? i + q.m / 60 : i) * Math.PI / 6; W.idle = 0; W.tb = true; X.tone(520, 0.12, 0.12, 'triangle', 700); g1 = g0 + Math.atan2(Math.sin(g1 - g0), Math.cos(g1 - g0));
      if (ok && !h) { var v0 = q.h * 60 + q.m, dv = q.d == null ? q.tm : q.d; anim(Math.min(1.8, 0.5 + Math.abs(dv) / 40), function (u) { var v = v0 + dv * u; hands(Math.floor(v / 60), (v % 60 + 60) % 60); }, good); } else anim(0.5, function (u) { (h ? w.h1 : w.h2).rotation.y = g0 + (g1 - g0) * u; }, ok ? good : function () { if (w.t1) wrong('tokei'); w.t1 = true; w.tw++; X.tone(280, 0.3, 0.1, 'triangle', 210); anim(0.7, function (u) { (h ? w.h1 : w.h2).rotation.y = g1 + (g0 - g1) * Math.max(0, u * 2 - 1); }, function () { w.tb = false; }); if (w.tw >= 3 && S.lv === 'k') w.tg3 = q.a; if (w.tw === 3) A.tip(S.lv === 'k' ? '看板《かんばん》の 赤《あか》い 針《はり》を よく 見《み》てね' : h ? '赤《あか》い 短《みじか》い 針《はり》が 何時《なんじ》' : q.d == null ? '青《あお》い 長《なが》い 針《はり》。数字《すうじ》 1つで 5分《ふん》' : '数字《すうじ》 1つで 5分《ふん》。いまの 青《あお》い 針《はり》から かぞえよう', 9); });
      function good() { w.tg3 = null; w.tn++; w.q.tn = w.tn; w.tw = 0; save(); X.snd('get'); X.burst(CX, 3.2, CZ, 16, 4); X.msg(S.lv === 'k' ? 'せいかい！' : X.F(C.clock(q.th, q.tm)) + '！', 'ok dg', 1.4); X.later(function () { if (W !== w) return; w.tb = false; ask(); if (w.tn > 2) seed('tokei', CX, 2.2, CZ + 1.4, true); else A.tip(guide('tokei'), 7); }, 1400); }
    }

    // ---------------- なぞ3：まねっこ ラプトル（こちらが 1ます動くと、となりの恐竜も 動く） ----------------
    var MX = 5.2, NX = 13.0, MZ = -3.4, MS = 1.25;
    function cell(x0, x, y) { return [x0 + (x + 0.5) * MS, MZ + (y + 0.5) * MS]; }
    function mane(w) {
      var q = w.q.mane, l = [], x, y, c; for (y = 0; y < C.N; y++) for (x = 0; x < C.N; x++) { c = cell(MX, x, y); l.push([c[0], 1.98, c[1], (x + y) & 1 ? '#8fd0f5' : '#b5e2fb', 1.04]); c = cell(NX, x, y); l.push([c[0], 1.98, c[1], x === q.g[0] && y === q.g[1] ? '#ffe14d' : (x + y) & 1 ? '#f5bd7c' : '#fbd7a4', 1.04]); } w.g.add(lots(P.masu, l));
      w.g.add(X.many(P.iwa, q.b.map(function (b) { var c = cell(NX, b[0], b[1]); box(c[0] - 0.5, c[0] + 0.5, 2, 2.86, c[1] - 0.5, c[1] + 0.5); return [c[0], 2.04, c[1]]; }))); c = cell(NX, q.g[0], q.g[1]); w.g.add(at(X.mesh(P.su), c[0], 2.06, c[1], 0, 0.62));
      w.rp = X.mesh(P.raptor); c = cell(NX, q.d[0], q.d[1]); at(w.rp, c[0], 2.08, c[1], 0, 0.95); w.g.add(w.rp); w.rq = []; w.ra = null; w.rn = 0; w.mc = null; w.hl = at(X.mesh(P.masu, tm('#ffffff')), 0, 2.03, 0); w.hl.scale.set(1.04, 1, 1.04); w.hl.visible = false; w.g.add(w.hl);
      if (q.mode !== 'same') { w.mt = tag(q.mode === 'mirror' ? '⇄ はんたい' : '↻ くるっ', 0.85, '#fff', '#8a4fd0', '#fff'); w.mt.position.set(NX + 3.1, 4.2, MZ - 0.5); w.g.add(w.mt); } if (w.q.mn && !w.found.mane) seed('mane', 12.2, 2, 4.2);
    }
    function maneTick(dt) {
      var q = W.q.mane, x = Math.floor((p.x - MX) / MS), y = Math.floor((p.z - MZ) / MS), on = x >= 0 && y >= 0 && x < C.N && y < C.N && p.y < 5 && !W.q.mn && !W.found.mane; W.hl.visible = on; if (!on) W.mc = null; else { var h = cell(MX, x, y); W.hl.position.set(h[0], 2.03, h[1]); if (!W.mc) W.mc = [x, y]; if (x !== W.mc[0] || y !== W.mc[1]) { var dx = x - W.mc[0], dy = y - W.mc[1]; while (dx) { step(Math.sign(dx), 0); dx -= Math.sign(dx); } while (dy) { step(0, Math.sign(dy)); dy -= Math.sign(dy); } W.mc = [x, y]; } }
      var a = W.ra; if (!a) { if (!W.rq.length) return; var v = W.rq.shift(), nx = q.d[0] + v[0], ny = q.d[1] + v[1], bad = C.hit(q, nx, ny); a = W.ra = { u: 0, f: cell(NX, q.d[0], q.d[1]), v: v, bad: bad, t: cell(NX, nx, ny) }; W.ry = Math.atan2(v[0], v[1]); if (!bad) { q.d = [nx, ny]; X.tone(480, 0.09, 0.08, 'triangle', 620); } else X.tone(200, 0.1, 0.1, 'triangle', 150); }
      a.u = Math.min(1, a.u + dt / (W.rq.length > 1 ? 0.1 : 0.2)); var u = a.bad ? Math.sin(a.u * Math.PI) * 0.22 : a.u; W.rp.position.set(a.f[0] + a.v[0] * MS * u, 2.08 + Math.sin(a.u * Math.PI) * 0.45, a.f[1] + a.v[1] * MS * u); W.rp.rotation.y += Math.atan2(Math.sin(W.ry - W.rp.rotation.y), Math.cos(W.ry - W.rp.rotation.y)) * (1 - Math.exp(-dt * 16));
      if (a.u >= 1) { W.ra = null; if (!W.q.mn && q.d[0] === q.g[0] && q.d[1] === q.g[1]) { W.rq = []; W.q.mn = 1; save(); X.msg('おうちに かえれた！', 'ok dg', 1.6); X.burst(W.rp.position.x, 3.4, W.rp.position.z, 24, 5); seed('mane', 12.2, 2, 4.2, true); } }
    }
    function step(dx, dy) { var q = W.q.mane, v = C.map(q.mode, dx, dy); W.rq.push(v); W.idle = 0; W.rn++; if (W.rn === q.n * 3 + 8) { wrong('mane'); A.tip('光《ひかり》の つぶの 方《ほう》へ 1ます 動《うご》いてみよう'); } }
    var mh = 0; function maneHint(dt) { var q = W.q.mane; if (!W.mc || W.q.mn || W.rn < q.n * 3 + 8 || W.ra) return; mh -= dt; if (mh > 0) return; mh = 0.8; var k = C.path(q, q.d); if (!k) return; var v = C.DIR[C.inv(q.mode, k[0])], ex = W.mc[0] + v[0], ey = W.mc[1] + v[1]; if (!A.tipOn && (ex < 0 || ey < 0 || ex >= C.N || ey >= C.N)) A.tip('はしまで 来《き》たら、いちど 外《そと》へ 出《で》て、ほかの ところから 入《はい》ろう', 7); for (var i = 0; i < 6; i++) X.dot(p.x + v[0] * (0.8 + i * 0.25), 2.6, p.z + v[1] * (0.8 + i * 0.25), v[0] * 3, 0.3, v[1] * 3, 0.17, i % 2 ? '#ffe14d' : '#ff8cc0', 0.7, 0); }

    // ---------------- なぞ4：たまごはこび（ふれると 頭にのる。同じ数の巣へ） ----------------
    var GX = -10.2, GZ = 1.7, EZ = 6.7, EC = ['#ff9aa8', '#8fd0ff', '#ffe27a', '#b8a2ff'];
    function tamago(w) {
      var q = w.q.tamago, n = q.nest.length, sp = n > 3 ? 2.75 : 3.3; w.te = w.q.te = w.q.te || []; w.cy = -1; w.ec = 0; w.nx = q.nest.map(function (_, i) { return GX + (i - (n - 1) / 2) * sp; }); w.eg = []; w.nt = [];
      var pa = A.paper; q.nest.forEach(function (v, i) { w.g.add(at(X.mesh(P.su), w.nx[i], 2, GZ)); if (pa) return; var t = tag(A.fmt(v), 1.05, '#2b2340', '#fffaf0', '#7f5230'); t.position.set(w.nx[i], 4.35, GZ - 0.7); w.g.add(t); });
      q.egg.forEach(function (s, i) { var o = { x: w.nx[i], z: EZ, i: i }; w.eg.push(o); if (w.te.indexOf(i) >= 0 || w.found.tamago) return baby(w, i); o.g = new T3.Group(); o.g.add(X.mesh(P.tamago, tm('#fff6e4')), X.mesh(P.ten, tm(EC[i]))); at(o.g, o.x, 2, EZ, 0, 1.15); w.g.add(o.g); if (!pa) { o.t = tag(s, 0.95, '#fff', '#8a4fd0', '#fff'); w.g.add(o.t); } });
      if (pa && w.te.length < n && !w.found.tamago) (w.q.pp = w.q.pp || {}).tamago = w.te.length * 2 >= n ? 1 : 0; if (pa && w.te.length < n && !w.found.tamago) A.desk('tamago', GX, 4.2, 2, function (k) { w.eg.filter(function (o) { return o.g; }).slice(0, k > 1 ? 9 : Math.ceil(n / 2)).forEach(function (o, i) { var g = o.g, x1 = w.nx[q.to[o.i]]; o.g = null; w.te.push(o.i); anim(0.8 + i * 0.15, function (u) { g.position.set(o.x + (x1 - o.x) * u, 2 + Math.sin(u * Math.PI) * 2.6, EZ + (GZ - EZ) * u); }, function () { w.g.remove(g); baby(w, o.i); X.burst(x1, 3, GZ, 14, 4, ['#fff6e4', EC[o.i], '#ffe14d']); X.tone(660 + i * 80, 0.18, 0.13, 'triangle', 990); }); }); if (w.te.length < n) return; X.later(function () { if (W !== w) return; X.msg('みんな うまれた！', 'ok dg', 1.6); seed('tamago', GX, 2, 4.2, true); }, 1500); });
      if (w.te.length === n && !w.found.tamago) seed('tamago', GX, 2, 4.2);
    }
    function baby(w, i) { var k = w.q.tamago.to[i], b = X.mesh(P.kodomo); at(b, w.nx[k], 2.08, GZ, 0, 1.2); w.g.add(b); w.nt.push({ m: b, u: i * 1.7 }); }
    function eggTick(dt) {
      W.ec = Math.max(0, W.ec - dt); if (W.found.tamago || A.paper) return; W.eg.forEach(function (o) { if (!o.g) return; if (W.cy === o.i) o.g.position.set(p.x, p.y + 1.62 + Math.abs(Math.sin(A.t * 9)) * Math.min(1, p.speed / 5) * 0.12, p.z); o.t.position.set(o.g.position.x, o.g.position.y + 1.95, o.g.position.z); o.t.visible = Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z) < 14; });
      if (W.ec > 0 || !p.on || p.y > 3 || p.z > 9 || p.z < 0) return;
      // ふれた たまごを もつ。もっている時は、べつの たまごの そばで とまると もちかえる（走って通るだけなら そのまま）
      if (W.eg.some(function (o) { if (!o.g || o.fly || o.i === W.cy || Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z) > 1.0 || W.cy >= 0 && p.speed > 2) return false; if (W.cy >= 0) home(W.eg[W.cy]); W.cy = o.i; W.ec = 0.4; W.idle = 0; X.tone(440, 0.16, 0.13, 'triangle', 700); return true; }) || W.cy < 0) return;
      for (var k = 0; k < W.nx.length; k++) if (Math.hypot(W.nx[k] - p.x, GZ - p.z) < 1.15) { drop(k); return; } var here = W.eg[W.cy];
      // もとの場所に もどすと、おける
      if (Math.hypot(here.x - p.x, here.z - p.z) > 2.2) here.far = true; else if (here.far && Math.hypot(here.x - p.x, here.z - p.z) < 0.9) { here.far = false; home(here); }
    }
    function home(o) { var w = W, g = o.g, a = [g.position.x, g.position.y, g.position.z]; w.cy = -1; w.ec = 0.9; o.fly = true; anim(0.6, function (u) { g.position.set(a[0] + (o.x - a[0]) * u, a[1] + (2 - a[1]) * u + Math.sin(u * Math.PI) * 1.6, a[2] + (o.z - a[2]) * u); }, function () { o.fly = false; o.far = false; X.tone(260, 0.08, 0.08, 'triangle'); }); }
    function drop(k) {
      var o = W.eg[W.cy], q = W.q.tamago, w = W; W.idle = 0; if (q.to[o.i] !== k) { wrong('tamago'); X.tone(280, 0.3, 0.1, 'triangle', 210); W.eb = (W.eb || 0) + 1; if (W.eb % 3 === 0) A.tip(S.lv === 'k' ? 'まるの 数《かず》を かぞえて、おなじ 数字《すうじ》の 巣《す》へ' : 'こたえが おなじ 数《かず》の 巣《す》へ はこぼう'); return home(o); }
      W.cy = -1; W.ec = 0.6; w.g.remove(o.g); o.g = null; gone(o.t); w.te.push(o.i); X.burst(w.nx[k], 3, GZ, 20, 4, ['#fff6e4', EC[o.i], '#ffe14d']); X.tone(660, 0.18, 0.13, 'triangle', 990); baby(w, o.i); save(); if (w.te.length < w.nx.length) return; X.msg('みんな うまれた！', 'ok dg', 1.6); seed('tamago', GX, 2, 4.2, true);
    }

    // ---- なぞの場所：カメラの向きと 遊び方 ----
    function inb(x0, x1, z0, z1) { return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.y < 6; }
    var ZN = { kaseki: { in: function () { return !W.q.ks && inb(-14.2, -5, 11.2, 18.6); }, aim: { yaw: 0, pitch: 0.86, dist: 12.4, x: FX, z: 12.2 } }, tokei: { in: function () { return W.tn < 3 && inb(3.6, 13.6, 9, 18.6); }, aim: { yaw: 0, pitch: 0.82, dist: 13.6, x: CX, z: 10.9 } }, mane: { in: function () { return !W.q.mn && inb(4.6, 20, -4.2, 4); }, aim: { yaw: 0, pitch: 1.0, dist: 16.6, nar: 1.8, x: 14, z: 0.6 } }, tamago: { in: function () { return W.te.length < W.nx.length && inb(-15.8, -4.6, 0, 8.6); }, aim: { yaw: 0, pitch: 0.7, dist: 12.6, x: GX, z: 3.6 } } };
    function guide(z) {
      var q = W.q[z]; if (z === 'tokei') { var o = q.l[Math.min(2, W.tn)]; return S.lv === 'k' ? '看板《かんばん》の 時計《とけい》と おなじ 向《む》きに しよう。石《いし》に とびのると 針《はり》が うごくよ' : o.d == null ? o.t + 'に しよう。' + (o.hand === 'h' ? '短《みじか》い 針《はり》の 数字《すうじ》に とびのろう' : '長《なが》い 針《はり》の 数字《すうじ》に とびのろう') : 'いま ' + C.clock(o.h, o.m) + '。' + o.t + 'に しよう'; }
      return z === 'kaseki' ? 'とびのると 石《いし》が まわる。' + (q.link ? 'となりも まわるよ。' : '') + '看板《かんばん》と おなじ 絵《え》に しよう' : z === 'mane' ? (q.mode === 'same' ? '青《あお》い 広場《ひろば》を 歩《ある》くと、恐竜《きょうりゅう》が まねするよ。黄色《きいろ》の 巣《す》へ' : q.mode === 'mirror' ? '恐竜《きょうりゅう》は 左右《さゆう》が はんたいに 動《うご》くよ。黄色《きいろ》の 巣《す》へ' : '恐竜《きょうりゅう》は 右《みぎ》へ くるっと まわした 向《む》きに 動《うご》くよ。黄色《きいろ》の 巣《す》へ') : S.lv === 'k' ? 'たまごを はこぼう。まるの 数《かず》と おなじ 数字《すうじ》の 巣《す》へ' : 'たまごを、こたえと おなじ 数《かず》の 巣《す》へ はこぼう';
    }
    var GO = { michi: [-0.5, 9.5], zugai: [-8.5, -6], kubi: [KX, KZ], tobu: [-15, -13], kaseki: [FX, 17], tokei: [CX, 17], mane: [8, 3], tamago: [GX, 5] };

    function tick(dt) { maneTick(dt); eggTick(dt); if (Math.hypot(p.x - VX, p.z - VZ) < 1.4 && p.y < 8.6 && p.y > 7.5) { p.hop(15); X.tone(180, 0.4, 0.15, 'triangle', 720); X.burst(p.x, 9, p.z, 22, 6, ['#ff7a2a', '#ffc23d', '#fff3a0']); } }   // 火口に入ると ぽーんと とび出す
    var thin = null; function see() { var on = Math.abs(p.x + 8.5) < 2.3 && p.z > -12.4 && p.z < -6.9 && p.y < 4.6 || Math.abs(p.x + 8.5) < 3.2 && p.z <= -12.4 && p.z > -17 && p.y < 6; if (on === W.zt) return; W.zt = on; if (!thin) { thin = A.keep(X.mat.clone()); thin.transparent = true; thin.opacity = 0.28; thin.depthWrite = false; } W.zu.traverse(function (m) { if (m.isMesh) m.material = on ? thin : X.mat; }); }
    var fz = 0; function spin(dt, t) {
      if (W.tg3 != null && !X.still && Math.random() < dt * 16) X.dot(CX + Math.sin(ang(W.tg3)) * CR + Math.random() - 0.5, 2.5, CZ - Math.cos(ang(W.tg3)) * CR + Math.random() - 0.5, 0, 2, 0, 0.17, '#ffe14d', 0.7, 0);   // 5・6さい：3回 ちがったら その石が 光る
      neck(); flap(dt, t); maneHint(dt); see(); W.kt.forEach(function (o) { o.g.rotation.y += (o.a - o.g.rotation.y) * (1 - Math.exp(-dt * 14)); }); W.nt.forEach(function (o) { o.m.position.y = 2.08 + (X.still ? 0 : Math.max(0, Math.sin(t * 4 + o.u)) * 0.22); }); if (W.mt) W.mt.visible = W.zone === 'mane';
      if (X.still || A.low) return; fz += dt * 5; while (fz > 1) { fz--; X.dot(VX + Math.random() * 1.6 - 0.8, 9.6, VZ + Math.random() * 1.6 - 0.8, 0.4, 2.2, 0.2, 0.42, Math.random() < 0.35 ? '#ff9a3d' : '#a39aa8', 2.6, -0.4); }
    }
    // 敵：big＝5・6さいにも出す
    var FOES = [{ id: 'b1', k: 'banene', x: 1.4, z: 9.2, r: 1.1, big: 1 }, { id: 't1', k: 'togege', x: 0.6, z: -1.4, r: 1.3, big: 1 }, { id: 'b2', k: 'banene', x: -17.6, z: 5.6, r: 1.2, big: 1 }, { id: 'i1', k: 'isisi', x: -2.2, z: -4.8, r: 1.8 }, { id: 'n1', k: 'netutu', x: 10.4, z: -7.6, r: 1.6 }], ROW = { k: 'ameme', x: -0.2, z: 3.6, r: 1.8, rev: 1 };
    var YK = { start: [-1.2, 13.5, 4.2, 0, 1.7], kaseki: [-5.1, 15, 3.2, 0, 1.6], tokei: [CX, 18.2, 3.6, 0, 1], mane: [8.4, 4.4, 4.6, 0, 1], tamago: [-4.3, 4.3, 3, 0, 1.5] };
    return { kami: { tokei: '針《はり》が くるくる まわるよ', tamago: '2問《もん》で みんな うまれるよ' }, yuka: YK, foes: FOES, row: ROW, ids: ID, puz: PUZ, gen: function (lv) { var q = {}; ['kaseki', 'tokei', 'mane', 'tamago'].forEach(function (k) { q[k] = C.make(lv, k); }); return q; }, build: build, setup: setup, zones: ZN, guide: guide, go: GO, tick: tick, spin: spin };
  }
})(window);
