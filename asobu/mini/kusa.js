// しょくぶつ アイランド：虫くらいに小さくなって、大きな ホウセンカを 根から花まで登る。土の がけ→地面→くき→葉の上→葉の中（葉緑体）→花。手がかりの場所の台へ 跳びのって答える
//  中身は kusa_core.js、島の共通の部分は shima_base.js。形は ぜんぶ箱。水のジャンプ台が 上の段への道
(function (root) {
  'use strict';
  var D = { id: 'kusa', name: 'しょくぶつ アイランド', go: '小《ちい》さく なったよ！', good: 'しょくぶつの たんけん 大《だい》せいこう！', lead: '小《ちい》さく なって、大《おお》きな ホウセンカを 根《ね》から 花《はな》まで たんけんしよう。<b>草《くさ》と 虫《むし》の ところを 8つ 見《み》つけたら クリア！</b><br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。青《あお》い 水《みず》に のると、上《うえ》へ とべる。台《だい》の 上《うえ》で 止《と》まると 答《こた》えに なるよ',
    load: ['shima'], size: [-18, 19, 36, -19, 16], start: [0.5, 2, 12.5], far: 40, sky: ['#5bbcf4', '#dff5ff'], sea: ['#46b4ea', '#2f97d8'], isle: isle,
    //    1 砂 2・3 草 4・5・6 土 7 くき 8 くきの こい所 9 水の道 10 葉 11 葉のこい所 12 葉のすじ 13・14 根 15 葉の中の床 16・17 葉の中の かべ 18 明るい天井 19 石
    pal: ['', '#e2c391', '#93dd79', '#a6e88b', '#a9764c', '#8f603c', '#7a5033', '#8fd06a', '#79bb57', '#4cb4ee', '#5fbf58', '#54b04e', '#b6e88f', '#fbf3dc', '#efe2c0', '#d9f2b0', '#b5e07f', '#9fd16c', '#f6ffc9', '#b9b3ab'] };
  root.Mini.add('kusa', function (X) { D.start = X.w / X.h < 0.8 ? [0.5, 2, 9.6] : [0.5, 2, 12.5]; return root.ShimaBase(X, D); });

  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.KusaCore, S = A.S, cube = A.cube, W = null, p = null, ID = C.R.map(function (r) { return r[0]; }), PUZ = {}, KS = Object.keys(C.P); ID.forEach(function (k) { PUZ[k] = 1; }); A.seedPart = A.P[0].seed;
    // 台の場所 [x, 上の高さ, z]。虫の3つは 遊ぶたびに入れかわる（MU）
    var MU = [-15, -11.1, -7.2], AT = { ne: [-2.2, 7, 5.4], siyo: [-9, 12, -0.4], hara: [6.4, 12, -0.6], mune: [9.9, 12, -0.6], atama: [13, 12, -0.6], kuki: [-2.9, 12, -4.8], ha: [12, 18, -10.5], ryoku: [-6.5, 3, -8], myaku: [5.5, 3, -11.3], tubomi: [-6, 24, -9.9], hana: [4.4, 24, -9.9], mi: [9.4, 24, -9.9] };
    var IN = [-9, 18, -10.5], OUT = [7.5, 3, -4], SP = [[1.6, 7, 5], [2.6, 12, -5.9], [-0.9, 18, -7.05]];
    function pos(k) { var i = W.q.mu.indexOf(k); return i < 0 ? AT[k] : [MU[i], 12, -9.2]; }
    function level() { return p.y < 11 && p.z < 2.9 ? 9 : p.y < 11.5 ? 0 : p.y < 17.5 ? 1 : p.y < 23.5 ? 2 : 3; }
    // 行き先の印：段がちがう時は、つぎの水のジャンプ台・葉の入口・出口
    function via(k) { var a = level(), b = C.P[k][3]; if (a === b) return pos(k); if (a === 9) return OUT; if (b === 9) return a < 2 ? SP[a] : IN; return a < b ? SP[a] : pos(k); }

    // ---------------- 形 ----------------
    var geos = {}; function geo(s) {
      if (geos[s]) return geos[s]; var P = [], N = [], K = [], I = [], c = new T3.Color(), F = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], U = [[[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]]], V = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      s.split(';').forEach(function (t) { var q = t.trim().split(' '), n = q.slice(1).map(Number), o = [n[0], n[1] + n[4] / 2, n[2]], h = [n[3] / 2, n[4] / 2, n[5] / 2]; c.set('#' + q[0]); F.forEach(function (f, i) { var e = P.length / 3; V.forEach(function (v) { for (var a = 0; a < 3; a++) P.push(o[a] + (f[a] + U[i][0][a] * v[0] + U[i][1][a] * v[1]) * h[a]); N.push(f[0], f[1], f[2]); K.push(c.r, c.g, c.b); }); I.push(e, e + 1, e + 2, e, e + 2, e + 3); }); });
      var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); G.setIndex(I); G.computeBoundingSphere(); return geos[s] = A.keep(G);
    }
    function part(s) { return { g: geo(s), m: new T3.Matrix4() }; }
    function put(w, s, x, y, z, r, k) { var m = new T3.Mesh(geo(s), X.mat), g = new T3.Group(); g.add(m); A.at(g, x, y, z, r, k); w.g.add(g); return g; }
    function block(w, x0, x1, y0, y1, z0, z1) { w.box.push({ x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1, dx: 0, dy: 0, dz: 0 }); }
    // 足：左右に n 本ずつ。x の並び、体の横 hz、長さ
    function legs(c, xs, y, hz, len) { var l = []; xs.forEach(function (x) { [1, -1].forEach(function (s) { l.push(c + ' ' + x + ' ' + y + ' ' + s * (hz + len / 2) + ' .3 .3 ' + len, c + ' ' + x + ' 0 ' + s * (hz + len) + ' .3 ' + (y + 0.3) + ' .3'); }); }); return l.join(';'); }
    var ARI = { hara: '6b3f2a 0 .7 0 1 2.2 2.2;5a3322 -.9 .9 0 .8 2 2;6b3f2a -1.7 1 0 .8 1.7 1.7;5a3322 -2.4 1.2 0 .6 1.2 1.2;5a3322 .8 1 0 .6 1.3 1.3', mune: '8a5438 0 1.1 0 2.3 1.4 1.4;8a5438 .3 1.4 0 1.300 1.500 1.2;' + legs('4a2a1c', [-0.8, 0, 0.8], 1.4, 0.6, 1.1), atama: '6b3f2a 0 1 0 1.8 1.9 2;ffffff .5 1.9 1 .7 .6 .1;2b2340 .6 1.95 1.05 .36 .42 .1;ffffff .5 1.9 -1 .7 .6 .1;2b2340 .6 1.95 -1.05 .36 .42 .1;4a2a1c 1.1 1.1 .4 .5 .3 .3;4a2a1c 1.1 1.1 -.4 .5 .3 .3;4a2a1c .7 2.9 .5 .18 .9 .18;4a2a1c 1.1 3.7 .5 .9 .18 .18;4a2a1c .7 2.9 -.5 .18 .9 .18;4a2a1c 1.1 3.7 -.5 .9 .18 .18' };
    var MU_ = {
      ten: legs('2b2340', [-0.3, 0.5, 1.3], 0.5, 1, 0.55) + ';e2443a 0 .6 0 2.900 1.2 2.400;e2443a 0 1.8 0 2.1 .6 1.800;2b2340 0 2.4 0 2.1 .04 .12;2b2340 -.8 1.1 1.21 .6 .5 .06;2b2340 .8 1.1 1.21 .6 .5 .06;2b2340 -.6 2.38 .5 .5 .06 .4;2b2340 .6 2.38 .5 .5 .06 .4;2b2340 -.6 2.38 -.5 .5 .06 .4;2b2340 .6 2.38 -.5 .5 .06 .4;2b2340 1.700 .6 0 .6 1.1 1.900;f6f0e4 1.75 1.2 .7 .55 .36 .5;2b2340 2.200 .6 0 .5 .8 1.200;ffffff 2.300 1 .61 .3 .3 .06;2b2340 2.5 1.3 .3 .5 .12 .12;2b2340 2.5 1.3 -.3 .5 .12 .12',
      kumo: legs('5b4a7a', [-0.45, 0.1, 0.65, 1.2], 1, 0.7, 1) + ';7a66a0 -1.3 .8 0 1.900 1.700 1.900;8f7cb8 -1.3 2.500 0 1.2 .3 1.2;c9bce6 -1.3 1.3 .96 .9 .5 .06;6a5890 .4 .8 0 1.900 1.100 1.400;ffffff 1.36 1.300 .35 .08 .4 .4;ffffff 1.36 1.300 -.35 .08 .4 .4;ffffff .9 1.300 .71 .4 .4 .06;2b2340 .95 1.35 .75 .22 .26 .04;2b2340 1.4 1.35 .35 .06 .24 .24',
      dango: legs('6b7280', [-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35], 0.3, 0.9, 0.22) + ';8a93a3 -1.500 .3 0 .5 1.100 1.600;757e8e -1.05 .3 0 .45 1.450 1.900;8a93a3 -.6 .3 0 .45 1.700 2;757e8e -.15 .3 0 .45 1.800 2.050;8a93a3 .3 .3 0 .45 1.700 2;757e8e .75 .3 0 .45 1.450 1.900;8a93a3 1.2 .3 0 .45 1.150 1.700;6b7280 1.65 .3 0 .45 .8 1.200;ffffff 1.7 .6 .61 .24 .26 .05;2b2340 2 .7 .3 .5 .1 .1;2b2340 2 .7 -.3 .5 .1 .1'
    };
    var NAE = '9ad873 0 0 0 .7 2.200 .7;7cc75b -1.600 2 0 2.800 .5 1.900;7cc75b 1.600 2 0 2.800 .5 1.900;8fd66c -1.600 2.300 0 2 .3 1.300;8fd66c 1.600 2.300 0 2 .3 1.300;9ad873 0 2.200 0 .5 1 .5;4fa84a 0 3.100 .7 .7 .25 1.500;4fa84a 0 3.200 -.7 .7 .25 1.500';
    var HANA = '6fbf55 0 0 0 .4 1.200 .4;ff7fb0 0 1.1 0 1.100 1.100 .9;ff9cc4 -1 1.3 .1 1.200 1.100 .6;ff9cc4 1 1.3 .1 1.200 1.100 .6;ff6fa5 -.65 .5 .3 1.200 .9 .6;ff6fa5 .65 .5 .3 1.200 .9 .6;ffb3d2 0 2 0 1.300 .9 .6;fff3a0 0 1.3 .55 .5 .5 .4;ffffff 0 1.45 .75 .25 .25 .2', TSUBOMI = '6fbf55 0 0 0 .4 1.200 .4;58a94a 0 1 0 1.200 .5 1.200;7cc75b 0 1.4 0 1.400 .8 1.400;ff9cc4 0 2.1 0 1.100 .7 1.100;ff7fb0 0 2.7 0 .7 .5 .7;ff7fb0 0 3.1 0 .3 .3 .3', MI = '6fbf55 0 0 0 .4 1.100 .4;a5d86a 0 1 0 .9 .4 .9;b8e27a 0 1.4 0 1.500 1.500 1.500;a5d86a 0 1.4 .7 .3 1.500 .14;a5d86a .7 1.4 0 .14 1.500 .3;a5d86a 0 2.8 0 1 .4 1;8cc456 0 3.2 0 .4 .4 .4';
    var TSUBU = '3f9e3f 0 0 0 2.300 .3 1.700;4fb84a 0 .25 0 2.700 .4 2;63cc58 0 .6 0 2.100 .3 1.500;8be077 0 .86 0 1.300 .1 .9', MIZU = '2f8fd8 0 0 0 1.900 .3 1.900;4cb4ee 0 .3 0 1.600 .3 1.600;9adcff 0 .58 0 1.100 .24 1.100;e8f9ff -.3 .8 .3 .4 .06 .4', KOU = '2f7d3a 0 0 0 2.600 .1 2;6fcf5e -.8 .05 0 .8 .35 1.700;6fcf5e .8 .05 0 .8 .35 1.700;6fcf5e 0 .05 -.8 1 .35 .5;6fcf5e 0 .05 .8 1 .35 .5;1d4a2a 0 .08 0 .9 .06 1.100', DECK = 'ffffff 0 0 0 1.340 .08 1.340;ffd34a 0 .08 0 1.160 .07 1.160', WAKU = 'ffffff 0 0 0 1.700 .1 1.700;5fbff0 0 .1 0 1.500 .06 1.500';

    function dai(x, z, cx, cz, a, b) { x = (x - cx) / a; z = (z - cz) / b; return x * x + z * z <= 1; }
    function build(w) {
      A.ground(function () { return 0; }); var x, y, z, i, soil = function (a, b, d) { return b < 1 ? 19 : (a * 7 + b * 13 + d * 5) % 9 === 0 ? 19 : (a * 3 + b * 5 + d * 7) % 4 ? 5 : 6; };
      for (x = -17; x < 18; x++) for (z = 4; z < 15; z++) if (Math.hypot(Math.max(0, Math.abs(x) - 12), Math.max(0, z - 9)) < 5.4) { A.set(x, 0, z, 6); A.set(x, 1, z, (x + z) & 1 ? 4 : 5); }       // 手前の広場（土の中）
      cube(-17, 17, 0, 10, -18, 3, soil); cube(-17, 17, 8, 10, -18, 3, 4); cube(-17, 17, 11, 11, -18, 3, function (a, b, d) { return (a + d) & 1 ? 2 : 3; });                                     // 土の がけと 地面
      // 根：まん中の太い根と、左右へ のびる細い根（そのまま 登る段になる）
      cube(-4, 3, 6, 6, 4, 6, function (a, b, d) { return (a + d) & 1 ? 13 : 14; }); cube(-1, 1, 2, 11, 3, 3, 13); cube(-1, 0, 2, 5, 4, 4, 14); [0, 1, 2, 3].forEach(function (i) { cube(4 + i * 2, 5 + i * 2, 5 - i, 5 - i, 4, 5, i & 1 ? 13 : 14); cube(-6 - i * 2, -5 - i * 2, 5 - i, 5 - i, 4, 5, i & 1 ? 13 : 14); });
      [[6, 8, 3], [-7, 8, 4], [10, 6, 4], [-11, 5, 3]].forEach(function (q) { cube(q[0], q[0] + q[2], q[1], q[1], 3, 3, 14); cube(2, 6, 9, 9, 3, 3, 14); cube(-7, -2, 9, 9, 3, 3, 14); });
      cube(-1, 1, 11, 11, -7, 3, function (a, b, d) { return d & 1 ? 13 : 14; });                                                                                                         // 根もと（地面の道しるべ）
      // くき：太い所→細い所。前の面の青いすじ＝水の通り道
      for (x = -5; x < 6; x++) for (z = -17; z < -5; z++) { var r = Math.hypot(x, z + 11); if (r < 4.3) for (y = 12; y < 18; y++) A.set(x, y, z, (x === -2 || x === 2) && z > -11 ? 9 : (x + 20) % 3 ? 7 : 8); if (r < 2.4) for (y = 18; y < 24; y++) A.set(x, y, z, x === 0 && z > -11 ? 9 : 7); if (r < 1.5) for (y = 24; y < 33; y++) A.set(x, y, z, x === 0 && z > -11 ? 9 : 7); }
      function leaf(cx, cz, a, b, y, cut) { for (var x = Math.floor(cx - a); x <= cx + a; x++) for (var z = Math.floor(cz - b); z <= cz + b; z++) if (dai(x, z, cx, cz, a, b) && !(cut && Math.abs(x) < 3) && !A.get(x, y, z)) A.set(x, y, z, z === cz ? 12 : (x + 40 + Math.abs(z - cz)) % 4 === 0 ? 12 : (x + z) & 1 ? 10 : 11); }
      leaf(10, -11, 7.2, 3.9, 17); leaf(-10, -11, 7.2, 3.9, 17); leaf(7, -11, 6, 3.4, 23, true); leaf(-6, -11, 5, 3.4, 23, true); leaf(3, -11, 4, 1.6, 30); leaf(-3, -11, 4, 1.6, 32);
      [-2, 2].forEach(function (x) { [-9, -13].forEach(function (z) { A.set(x, 23, z, 7); }); });   // 上の段の 葉と くきの すきまを うめる
      // 葉の中の部屋（土の中に かくしてある）
      cube(-12, 12, 2, 10, -18, 2, function (a, b, d) { return b === 10 ? 18 : (a + 12) % 5 === 0 || (b - 2) % 4 === 0 || (d + 18) % 5 === 0 ? 17 : 16; }); cube(-11, 11, 3, 9, -17, 1, 0); cube(-11, 11, 2, 2, -17, 1, function (a, b, d) { return (a + 11) % 6 === 5 || (d + 15) % 5 === 4 ? 16 : 15; }); cube(-11, 11, 2, 2, -14, -13, 9);
      A.clouds(w, A.P[0].cloud || part('ffffff 0 0 0 6 2 3;ffffff 1.500 1.200 0 3 1.800 2.500'), [[-30, 24, -46], [16, 30, -50], [50, 22, -30], [-52, 26, 2]]);
      // 草・石・ミミズ
      var g = [], l = [[-16, 2], [-13, 2.500], [16.500, 1.500], [14, 2.600], [-16, -5], [16.500, -7], [-16.500, -15], [16, -15]]; l.forEach(function (q, i) { g.push([q[0], 12, q[1], i, 0.8 + i % 3 * 0.25]); }); var gm = X.many(part('5fae4e 0 0 0 .3 3 .3;6fc05c .3 0 .2 .25 2.200 .25;6fc05c -.35 0 -.1 .25 2.500 .25;8ad873 .05 3 0 .2 .7 .2'), g); w.g.add(gm); w.dim.push(gm);
      put(w, 'e79a8c 0 0 0 .8 .7 .7;f0ab9d .8 0 .15 .8 .7 .7;e79a8c 1.600 0 .3 .8 .7 .7;f7c9bd 2.400 0 .3 .8 .74 .74;f0ab9d 3.200 0 .2 .8 .7 .7;e79a8c 4 0 0 .7 .6 .6', -13, 2, 9.5, 0.2); block(w, -13.4, -8.6, 2, 2.7, 9, 10);
    }

    // ---------------- 物と台 ----------------
    var BG = A.keep(new T3.CylinderGeometry(0.75, 0.75, 7, 10, 1, true)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', transparent: true, opacity: 0.42, depthWrite: false, side: T3.DoubleSide, fog: false })), CG = A.keep(new T3.ConeGeometry(0.62, 1.1, 4)), CM = A.keep(new T3.MeshBasicMaterial({ color: '#ff5f7f', fog: false })), SG = A.keep(new T3.CylinderGeometry(0.7, 1.5, 7, 4, 1, true)), SM = A.keep(new T3.MeshBasicMaterial({ color: '#fffbb0', transparent: true, opacity: 0.26, depthWrite: false, side: T3.DoubleSide, fog: false })), cone = null; CG.rotateX(Math.PI);
    function hop(w, s, x, y, z, v, h, d) { var m = put(w, s, x, y, z), b = { x0: x - d, x1: x + d, z0: z - d, z1: z + d, y0: y, y1: y + h, dx: 0, dy: 0, dz: 0, still: true }; w.box.push(b); var o = { m: m, b: b, v: v, a: 0 }; w.sp.push(o); return o; }
    // たたくと ゆれて、水の しずくが おちる（あそび。答えには しない・名前も 出さない）
    function pota(k, x, y, z) { W.lm[k].a = 1; X.tone(880, 0.12, 0.09, 'triangle', 1500); for (var i = 0; i < 10; i++) X.dot(x + Math.cos(i * 2.4) * 0.9, y + 2.6, z + Math.sin(i * 2.4) * 0.9, Math.cos(i * 2.4) * 1.6, 1.5 + i % 3, Math.sin(i * 2.4) * 1.6, 0.2, i % 3 ? '#8fd8ff' : '#ffffff', 0.9); }
    function setup(w, q) {
      W = w; p = q; w.lm = {}; w.tg = {}; w.pl = {}; w.tm = 0; w.on = null; if (!box.isConnected) { X.hud.appendChild(box); X.hud.appendChild(here); } if (!w.q.seen) w.q.seen = {};
      SP.forEach(function (s, i) { hop(w, MIZU, s[0], s[1], s[2], i ? 20.4 : 18.6, 0.6, 0.95); });
      // アリ・虫・なえ・花
      function big(k, s, x, y, z, b, sc) { var g = put(w, s, x, y, z, 0, sc); w.lm[k] = { g: g, a: 0, y: y }; A.hit(x, z, k === 'siyo' ? 1.2 : 1.8, function () { pota(k, x, y, z); }, { y: y, one: true }); w.tr.push({ m: g, x: x, y: y + (k === 'siyo' ? 2.3 : 1.5), z: z, r: k === 'siyo' ? 3.3 : 1.9 }); if (b) block(w, x - b[0], x + b[1], y, y + b[2], z - b[3], z + b[3]); }
      big('hara', ARI.hara, 6.9, 12, -4, [2.7, 1.1, 2.6, 1.1]); big('mune', ARI.mune, 9.9, 12, -4, [1.9, 1.15, 2.4, 0.8]); big('atama', ARI.atama, 12.2, 12, -4, [1.15, 1.300, 2.7, 1]);
      W.q.mu.forEach(function (k, i) { big(k, MU_[k], MU[i], 12, -12, [1.6, 1.7, 1.8, 1.1], 0.8); }); [[-1, -6, 0], [1, 4.4, 0], [1, 9.4, -0.9]].forEach(function (q) { var l = Math.abs(q[1]) - 1; put(w, '6fbf55 ' + q[0] * (1 + l / 2) + ' .1 ' + q[2] + ' ' + l + ' .4 .4' + (q[2] ? ';6fbf55 ' + q[1] + ' .1 -.45 .4 .4 1.2' : ''), 0, 24, -12); });   // 花の え：くきから のびる
      big('siyo', NAE, -9, 12, -3.4, [0.4, 0.4, 3.4, 0.4]);
      big('tubomi', TSUBOMI, -6, 24, -12, [0.7, 0.7, 3, 0.7]); big('hana', HANA, 4.4, 24, -12, [1.3, 1.3, 2.6, 0.6]); big('mi', MI, 9.4, 24, -12, [0.8, 0.8, 3.3, 0.8]);
      // 葉の中：緑のつぶ（のると はねる）と 日光
      w.ts = [[-9.500, -5], [-9.800, -10], [-3.300, -10.500], [0.500, -9], [3.200, -6.800], [-4.500, -2.300], [9.500, -8], [2, -11.800], [-9.500, -15.500], [-2, -16], [6, -15.800]].filter(function (q) { return Math.hypot(q[0] - AT.ryoku[0], q[1] - AT.ryoku[2]) > 2; }).map(function (q, i) { return hop(w, TSUBU, q[0], 3, q[1], 11.5, 0.85, 0.9); }); w.lm.ryoku = { g: put(w, TSUBU, AT.ryoku[0], 3, AT.ryoku[2] - 2, 0, 1.15), a: 0, y: 3 }; block(w, AT.ryoku[0] - 1.4, AT.ryoku[0] + 1.4, 3, 4, AT.ryoku[2] - 3, AT.ryoku[2] - 1);
      [[-6.500, -10], [1, -8], [8, -11]].forEach(function (q) { var m = new T3.Mesh(SG, SM); m.position.set(q[0], 6.500, q[1]); m.rotation.y = 0.8; w.g.add(m); });
      put(w, KOU, IN[0], IN[1], IN[2] - 1.9); gate(IN, 'なかへ', enter); gate(OUT, 'そとへ', leave);
      KS.forEach(function (k) { var a = pos(k), g = w.pl[k] = put(w, DECK, a[0], a[1], a[2]); wa.on(A.plate(a[0], a[1], a[2], 1.34, 1.34, 0.15, function () { step(k); }, g)); if (w.q.seen[k] || S.lv === 'k' || S.lv === 'a') label(k); });
      w.beam = new T3.Mesh(BG, BM); w.g.add(w.beam, cone = new T3.Mesh(CG, CM)); wa.put(w); w.beam.visible = cone.visible = false;
      // 水のつぶ：根から くき、葉へ のぼっていく（かざり）
      w.dp = []; for (var i = 0; i < 26; i++) w.dp.push(i / 26); w.dm = X.many(part('8fd8ff 0 -.17 0 .34 .34 .34;ffffff -.05 .1 .1 .12 .1 .12'), w.dp.map(function () { return [0, 0, 0]; })); w.dm.frustumCulled = false; w.g.add(w.dm); w.dim.push(w.dm);
      w.q.l.forEach(function (o) { if (o.ok && !w.found[o.r]) pop(o); });
      A.stars(w, [[10.5, 5, 4.5, 5, 4, 0], [-10.5, 5, -4.5, 5, 4, 0], [0.5, 1.5, 0.5, -3, 3], [3.5, -0.8, 5, -0.8, 1], [-4, 1, -7, 0.5, 2]], [[4, 18.6, -8], [7, 18.6, -9], [-4, 18.6, -8], [-6.5, 18.6, -9], [1.6, 10, 5], [2.6, 15.5, -5.9], [-0.9, 21.5, -7.05]]);
      var up = X.w / X.h < 0.8, yk = X.yuka(up ? 3.8 : 4.7, { deep: 1.45 }).put(up ? 0.5 : -3.6, 2.03, up ? 11.5 : 9.8).step(); w.g.add(yk);
    }
    function gate(a, s, f) { var m = put(W, WAKU, a[0], a[1], a[2]); A.plate(a[0], a[1], a[2], 1.7, 1.7, 0.16, f, m).gate = f; var t = A.tag(s, 0.8, '#fff', '#2f86d6', '#fff'); t.position.set(a[0] - 1.9, a[1] + 2.4, a[2] - 0.8); W.g.add(t); }
    function warp(x, y, z, s) { p.put(x, y + 0.1, z, 0); A.cm.snap(0); X.snd('get'); X.burst(x, y + 1, z, 24, 5, ['#d8ffb0', '#fff']); X.msg(s, 'ok dg', 1.6); W.idle = 0; A.save(); }
    function enter() { warp(0.5, 3, -4, '葉《は》の 中《なか》へ！'); var w = W; if (!W.q.inn) { W.q.inn = 1; X.later(function () { if (W === w && level() === 9) A.tip('葉《は》の 中《なか》は、小《ちい》さな 部屋《へや》が いっぱい。緑《みどり》の つぶに のると はねるよ', 8, true); }, 1700); } }
    function leave() { warp(IN[0] + 2.6, 18, IN[2], '葉《は》の 上《うえ》へ！'); }
    function label(k) { if (W.tg[k]) return; var a = pos(k), n = S.lv === 'k' ? C.kid(k) : C.kana(C.P[k][0]); var t = A.tag(n, 0.6, '#2b2340', '#fffaf0', '#4a3a2a'); t.position.set(a[0], a[1] + 2.5, a[2] - 0.9); W.g.add(t); W.tg[k] = t; }

    // ---------------- お題 ----------------
    var wa = root.ShimaWa(A, free); function help(o) { return o === W.q.l[0] ? 2 : C.help(S.lv, W.tm, o.n || 0); }   // さいしょの1問は 手本：どの学年も 光の柱
    function cur() { return W.q.l.filter(function (o) { return !W.found[o.r]; })[0] || null; }
    function read() { if (X.small) { var w = W; X.later(function () { if (W === w && A.mode === 'play') { X.quiet(); X.read(); } }, 500); } }
    function step(k) {
      var o = cur(); if (!o || A.mode !== 'play') return; var first = !W.q.seen[k], N = C.P[k]; W.q.seen[k] = 1; label(k); if (W.lm[k]) W.lm[k].a = 1; W.idle = 0; if (k === 'mi') pon(); if (o.ok) return;
      if (k !== o.k) { X.tone(330, 0.16, 0.1, 'triangle', 280); A.tip(kn('ここは <b>' + N[0] + '</b>。' + N[2]), 9, true); if (first) { o.n = (o.n || 0) + 1; if (o.n > 1) A.wrong(o.r); } W.on = null; read(); A.save(); return; }
      o.ok = 1; var a = pos(k); X.msg(N[0] + '！', 'ok dg', 1.7); X.snd('get'); [523, 659, 784].forEach(function (f, i) { X.later(function () { X.tone(f, 0.3, 0.12, 'triangle'); }, i * 110); }); X.burst(a[0], a[1] + 2, a[2] - 0.9, 34, 6); A.tip(kn(N[2]), 9, true); W.on = null; A.save(); read(); var w = W; X.later(function () { if (W === w && !W.found[o.r]) pop(o, true); }, 1900);
    }
    // たねは 台の手前に出す（台の上に出すと すぐ取れて、教える文が消えてしまう）
    function pop(o, y) { var a = pos(o.k); A.seed(o.r, a[0] + (o.k === 'ne' ? 1.8 : 0), a[1] + 0.2, a[2] + (o.k === 'ne' ? 0 : 1.8), y); }
    // ホウセンカの実：さわると はじけて、たねが とぶ
    function pon() { X.noise(0.12, 0.3, 700); X.tone(500, 0.2, 0.14, 'square', 900); for (var i = 0; i < 26; i++) { var r = i * 2.4; X.dot(AT.mi[0], 26.300, -12, Math.cos(r) * (4 + i % 4), 5 + i % 5, Math.sin(r) * (4 + i % 4), 0.26, i % 3 ? '#7a4a2a' : '#5a3322', 1.3); } }

    // ---------------- 画面の札 ----------------
    var box = document.createElement('div'); box.className = 'nh'; box.innerHTML = '<div class="nh-c" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="#fffaf0" stroke="#4a3a2a" stroke-width="5"/><path d="M40 66V34" stroke="#58a94a" stroke-width="7" stroke-linecap="round"/><path d="M40 48C24 50 15 41 15 29c14-1 24 6 25 19z" fill="#7cc75b" stroke="#3f7d35" stroke-width="2.500"/><path d="M40 40c15 0 24-9 24-21-14 0-23 8-24 21z" fill="#5fbf58" stroke="#3f7d35" stroke-width="2.500"/><g class="nh-a"><path d="M40 -5 54 15H26z" fill="#ff5f7f" stroke="#fff" stroke-width="2"/></g></svg></div><div class="nh-q"><p></p><small></small></div>';
    var here = document.createElement('div'); here.className = 'nh-h'; X.el.classList.add('mi-nh', 'mi-ks'); var arrow = box.querySelector('.nh-a'), P1 = box.querySelector('p'), P2 = box.querySelector('small'), lastA = '', lastH = '', lastQ = 0;
    var HERE = { 0: '土《つち》の 中《なか》', 1: '地面《じめん》の 上《うえ》', 2: '葉《は》の 上《うえ》', 3: 'くきの 上《うえ》の ほう', 9: '葉《は》の 中《なか》' };
    function lead(o) { return o.ok ? ['<b>' + C.P[o.k][0] + '</b>', '光《ひか》る たねを とろう'] : o === W.q.l[0] && S.lv !== 'k' ? [C.lead(S.lv, o.k, 0, level())[0], '光《ひか》る 柱《はしら》の ほうへ。台《だい》の 上《うえ》で 止《と》まろう'] : C.lead(S.lv, o.k, help(o), level()); }
    function look(o) {
      var l = lead(o), h = X.F(l[0]), g = X.F(l[1]), s = ''; if (P1.innerHTML !== h) P1.innerHTML = h; if (P2.innerHTML !== g) P2.innerHTML = g; var qb = box.offsetTop + box.offsetHeight + 8; if (qb !== lastQ) { lastQ = qb; X.el.style.setProperty('--qb', qb + 'px'); }   // 説明の帯は、お題の札の すぐ下（札が2行の時も 重ならない）
     
      if (!o.ok && help(o) > 1) { var a = via(o.k); s = String(Math.round((Math.atan2(a[0] - p.x, -(a[2] - p.z)) + A.cm.yaw) / Math.PI * 180)); } if (s !== lastA) { lastA = s; arrow.style.display = s ? '' : 'none'; if (s) arrow.setAttribute('transform', 'rotate(' + s + ' 40 40)'); }
      if (p.on) { var lv = level(), t = lv === 0 && p.z > 8 ? '' : 'いま <b>' + HERE[lv] + '</b>'; if (t !== lastH) { lastH = t; here.innerHTML = X.F(t); here.classList.remove('nw'); void here.offsetWidth; here.classList.add('nw'); } }
    }
    arrow.style.display = 'none';

    // ---------------- 1コマ ----------------
    var WAY = [[10.500, 4, 6.1], [4.500, 6.700, 6.1], [0.500, 7.300, 6.500], [0.500, 7.300, 4.150], [0.500, 12.300, 4.150], [0.500, 12.300, -5.900], [2.500, 12.300, -7.300], [2.500, 18.300, -7.300], [2.500, 18.300, -10.500], [16, 18.300, -10.500]], LEN = [0], MM = new T3.Matrix4(); WAY.forEach(function (q, i) { if (i) { var a = WAY[i - 1]; LEN.push(LEN[i - 1] + Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2])); } });
    function drops(t) { W.dp.forEach(function (u, n) { var d = ((u + (X.still ? 0 : t * 0.022)) % 1) * LEN[LEN.length - 1], i = 1; while (LEN[i] < d) i++; var a = WAY[i - 1], b = WAY[i], v = (d - LEN[i - 1]) / (LEN[i] - LEN[i - 1]); MM.makeTranslation(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v); W.dm.setMatrixAt(n, MM); }); W.dm.instanceMatrix.needsUpdate = true; }
    function tick(dt, d, pad) { W.idle = 0; if (W.sp.some(function (s) { return s.a > 0.5; })) W.up = true; else if (W.up && p.on) { W.up = false; if (p.ride && p.ride.f && !A.busy && A.mode === 'play') p.ride.f(p.ride); }   // 水や つぶから とんで 台に下りた時も、のったことにする
      var gt = p.on && p.ride && p.ride.gate; W.gt = gt && p.speed < 1.5 && A.mode === 'play' ? (W.gt || 0) + dt : 0; if (W.gt > 0.7) { W.gt = 0; gt(); }   // 入口・出口は、止まるだけでも 入れる
      var o = cur(); if (!o) { box.hidden = true; return false; } if (W.on !== o) { if (W.last !== o) { if (W.last) A.tip(X.small ? '' : C.P[W.last.k][2], 7, true); W.tm = 0; tell(o); }   // たねを取ると帯が消えるので、教える文を もう一度（5・6さいは もう声で聞いたので消し、つぎの行き先を読む）
      W.last = W.on = o; } if (A.mode === 'play') W.tm += dt; wa.tick(dt, p, pad, function () { return !o.ok; }); look(o); return false; }
    function tell(o) { var w = W; X.later(function () { if (W === w && cur() === o && !o.ok && A.mode === 'play') { if (X.small) { X.quiet(); X.read(); } box.classList.remove('nw'); void box.offsetWidth; box.classList.add('nw'); } }, W.last ? 2400 : 3200); }
    function spin(dt, t) {
      var on = A.mode === 'play', o = on ? cur() : null; box.hidden = !on || !o; here.hidden = !on; if (!on && A.mode === 'menu') A.cm.at = { x: 0, y: 15, z: -4, d: X.w / X.h < 1 ? 62 : 44 }; drops(t);
      var b = o && !o.ok && help(o) > 1; W.beam.visible = cone.visible = !!b; if (b) { var a = via(o.k); W.beam.position.set(a[0], a[1] + 3.500, a[2]); BM.opacity = 0.32 + (X.still ? 0 : Math.sin(t * 3) * 0.1); cone.position.set(a[0], a[1] + 3.400 + (X.still ? 0 : Math.sin(t * 4) * 0.3), a[2]); cone.rotation.y = t * 2; }
      Object.keys(W.lm).forEach(function (k) { var m = W.lm[k]; if (m.a > 0) { m.a = Math.max(0, m.a - dt * 0.8); m.g.position.y = m.y + (X.still ? 0 : Math.abs(Math.sin(m.a * 9)) * m.a * 0.8); } });
      W.ts.forEach(function (s) { if (s.a > 0.5 && !s.z) { s.z = 1; for (var i = 0; i < 8; i++) X.dot(s.m.position.x, 4.2, s.m.position.z, Math.cos(i) * 3, 3 + i % 3, Math.sin(i) * 3, 0.2, i % 2 ? '#fff3a0' : '#ffffff', 0.8); } if (s.a < 0.3) s.z = 0; });
      if (p) { var lv = level(); Object.keys(W.tg).forEach(function (k) { var a = pos(k); W.tg[k].visible = on && C.P[k][3] === lv && Math.hypot(a[0] - p.x, a[2] - p.z) < 13 && W.tg[k].position.distanceTo(X.cam.position) > 4; }); }
    }
    function free() { var o = cur(); return !!(W && !A.busy && !wa.yomu() && !(p.ride && p.ride.f) && !(o && o.ok && !W.seeds[o.r])); }   // 「問題の間」（js/aida.js）が問題を出してよい時か。説明を読んでいる間・答えの台の上・たねが出る前は 出さない
    function hand() { return null; }   // 止まれば 決まるので、ジャンプの手本は いらない
    function say() { var o = cur(); if (!o) return 'ぜんぶ みつけた！'; var l = lead(o); return (l[0] + '。' + l[1] + '。').replace(/<[^>]*>/g, '').replace(/？。/g, '？'); }
    function kn(s) { return X.small ? C.kana(s) : s; }
    return { ids: ID, puz: PUZ, gen: C.make, build: build, setup: setup, zones: {}, guide: function () { return ''; }, go: {}, tick: tick, spin: spin, free: free, hand: hand, say: say, cur: cur, pos: pos, via: via, level: level, SP: SP, IN: IN, OUT: OUT, end: function () { X.el.classList.remove('mi-nh', 'mi-ks'); X.el.style.removeProperty('--qb'); } };
  }
})(window);
