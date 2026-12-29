// ほしぞら アイランド：床いっぱいの 星の地図の上を歩いて、本物の位置に ならんだ星を つなぐ・さがす。見つけると 空を見上げて、本物の空の どこに見えるかを たしかめる
//  中身と空の計算は hosi_core.js、星の表は hosi_data.js、島の共通の部分は shima_base.js。星の台は ぜんぶ本物の星（台の大きさ＝明るさ、色は わかりやすく こくしてある）
(function (root) {
  'use strict';
  var D = { id: 'hosi', brim: 'この さきは いけないよ', name: 'ほしぞら アイランド', go: '星空《ほしぞら》へ しゅっぱつ！', good: '星空《ほしぞら》の たんけん 大《だい》せいこう！', lead: '星《ほし》の 地図《ちず》の 上《うえ》を 歩《ある》いて、星《ほし》と 星座《せいざ》を 見《み》つけよう。<b>8つ 見《み》つけたら クリア！</b><br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。ピンクの 矢印《やじるし》の ほうへ 行《い》って、答《こた》えの 星《ほし》の 上《うえ》で 止《と》まろう',
    load: ['shima'], size: [-53, 53, 9, -69, 54], start: [0.5, 2, 40.5], far: 64, sky: ['#0b1240', '#2a3878'], sea: ['#18235a', '#101944'], isle: isle,
    //    1 ふち 2・3 草 4・5・6 土 7・8 地図の床 9 地図の ふち 10 道 11 道の ふち
    pal: ['', '#3b4a7a', '#2f6a5e', '#347365', '#4a4468', '#3f3a5c', '#363250', '#1a2358', '#1e2963', '#7f8fe0', '#8a86b8', '#7a76a8'] };
  root.Mini.add('hosi', function (X) { D.start = X.w / X.h < 0.8 ? [0.5, 2, 37.5] : [0.5, 2, 40.5]; return root.ShimaBase(X, D); });

  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.HosiCore, S = A.S, W = null, p = null, ID = C.R.map(function (r) { return r[0]; }), PUZ = {}, ST = C.stars(), BY = {}, AK = Object.keys(C.A), Y = 2, PH = 0.35, BASE = null; ID.forEach(function (k) { PUZ[k] = 1; }); A.seedPart = A.P[0].seed; ST.forEach(function (s, i) { s.i = i; if (!BY[s.id]) BY[s.id] = s; });
    var LN = []; Object.keys(C.D.L).forEach(function (z) { C.D.L[z].forEach(function (e) { LN.push({ z: z, a: BY[e[0]], b: BY[e[1]] }); }); }); C.TRI.forEach(function (k, i) { LN.push({ z: 'tri', a: BY[k], b: BY[C.TRI[(i + 1) % 3]] }); });
    var TK = C.A.tokei.o, BTN = [TK[0], Y, TK[1] + 5.4], PL = [-4.4, 0, 4.4].map(function (x) { return [TK[0] + x, Y, TK[1] - 1]; });
    function area() { var r = null; AK.forEach(function (k) { var a = C.A[k]; if (Math.hypot(p.x - a.o[0], p.z - a.o[1]) < a.r + 0.5) r = k; }); return r; }
    // 行き先：えらぶ星、なぞる星は まだの物の いちばん近い星、時間の広場は ボタン→正しい絵
    function goal(o) { var q = C.Q[o.k]; if (o.k === 'toki') return o.saw ? PL[W.q.mu.indexOf(0)] : BTN; if (q.k) return at(BY[q.k]); var b = null, d = 1e9; q.w.forEach(function (k) { if (o.lit && o.lit[k]) return; var s = BY[k], e = Math.hypot(s.x - p.x, s.z - p.z); if (e < d) { d = e; b = s; } }); return at(b || BY[q.w[0]]); }
    function at(s) { return [s.x, Y, s.z]; }

    // ---------------- 形 ----------------
    var geos = {}; function geo(s) {
      if (geos[s]) return geos[s]; var P = [], N = [], K = [], I = [], c = new T3.Color(), F = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], U = [[[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]]], V = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      s.split(';').forEach(function (t) { var q = t.trim().split(' '), n = q.slice(1).map(Number), o = [n[0], n[1] + n[4] / 2, n[2]], h = [n[3] / 2, n[4] / 2, n[5] / 2]; c.set('#' + q[0]); F.forEach(function (f, i) { var e = P.length / 3; V.forEach(function (v) { for (var a = 0; a < 3; a++) P.push(o[a] + (f[a] + U[i][0][a] * v[0] + U[i][1][a] * v[1]) * h[a]); N.push(f[0], f[1], f[2]); K.push(c.r, c.g, c.b); }); I.push(e, e + 1, e + 2, e, e + 2, e + 3); }); });
      var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); G.setIndex(I); G.computeBoundingSphere(); return geos[s] = A.keep(G);
    }
    function part(s) { return { g: geo(s), m: new T3.Matrix4() }; }
    function put(w, s, x, y, z, r, k) { var g = new T3.Group(); g.add(new T3.Mesh(geo(s), X.mat)); A.at(g, x, y, z, r, k); w.g.add(g); return g; }
    function block(w, x, z, dx, dz, h, y) { w.box.push({ x0: x - dx, x1: x + dx, y0: y || Y, y1: (y || Y) + h, z0: z - dz, z1: z + dz, dx: 0, dy: 0, dz: 0 }); }
    // 星座の もとになった 生き物・人の 像（広場の おくに立つ）
    var ZOU = {
      haku: '8f9ad8 0 0 0 3 .5 2;ffffff 0 .7 0 1.3 1 2.2;ffffff 0 1 1.5 .5 .5 1.2;ffffff 0 1.1 2.300 .5 1.400 .5;ffffff 0 2.300 2.5 .6 .6 .8;ffb03d 0 2.400 3.1 .3 .25 .5;e3e9ff 1.500 1.2 -.1 1.900 .3 1.300;e3e9ff -1.500 1.2 -.1 1.900 .3 1.300;c8d2ff 2.900 1.35 -.2 1.1 .25 .9;c8d2ff -2.900 1.35 -.2 1.1 .25 .9;e3e9ff 0 1 -1.500 .9 .3 .9;2b2340 .31 2.500 2.600 .04 .16 .16;2b2340 -.31 2.500 2.600 .04 .16 .16',
      sasori: '8f9ad8 0 0 0 3.4 .5 2.4;d9523f 0 .8 .3 1.4 .7 1.700;c24434 0 .85 -.8 1.100 .6 .6;d9523f 0 1.1 -1.300 .8 .6 .6;c24434 0 1.700 -1.500 .7 .7 .6;d9523f 0 2.400 -1.300 .6 .6 .7;c24434 0 2.800 -.8 .5 .5 .6;7a2a2a 0 2.700 -.4 .25 .3 .5;d9523f 1 .8 1.4 .4 .4 1;d9523f -1 .8 1.4 .4 .4 1;e8705c 1.1 .75 2.1 .9 .5 .7;e8705c -1.1 .75 2.1 .9 .5 .7;c24434 1.100 .6 .5 .8 .2 .2;c24434 -1.100 .6 .5 .8 .2 .2;c24434 1.100 .6 0 .8 .2 .2;c24434 -1.100 .6 0 .8 .2 .2;ffffff .35 1.500 1 .25 .3 .2;ffffff -.35 1.500 1 .25 .3 .2;2b2340 .35 1.550 1.100 .13 .18 .04;2b2340 -.35 1.550 1.100 .13 .18 .04',
      kuma: '8f9ad8 0 0 0 4 .5 2.4;a9744a 0 1.300 0 2.600 1.500 1.500;a9744a -1 .5 .45 .6 .9 .5;a9744a -1 .5 -.45 .6 .9 .5;a9744a .9 .5 .45 .6 .9 .5;a9744a .9 .5 -.45 .6 .9 .5;b8825a 1.700 1.700 0 1.200 1.200 1.300;d9b08a 2.400 1.700 0 .5 .6 .7;2b2340 2.660 2.1 0 .06 .2 .3;2b2340 2.1 2.450 .660 .2 .2 .04;b8825a 1.500 2.850 .4 .35 .35 .35;b8825a 1.500 2.850 -.4 .35 .35 .35;a9744a -1.700 2.300 0 .9 .4 .4;a9744a -2.300 2.500 0 .5 .4 .4;2b2340 2.310 2.300 .3 .03 .2 .2;2b2340 2.310 2.300 -.3 .03 .2 .2',
      orion: '8f9ad8 0 0 0 3 .5 2;6b4a3a -.45 .5 0 .5 1.200 .6;6b4a3a .45 .5 0 .5 1.200 .6;c98f4a 0 1.600 0 1.500 1.200 .9;ffe14d 0 1.550 .02 1.560 .3 .95;f2c9a0 0 2.800 0 1 .9 .9;6b4a3a 0 3.500 -.05 1.1 .4 1;6b4a3a 0 2.800 -.4 1.1 .8 .25;2b2340 .22 3.1 .460 .14 .2 .04;2b2340 -.22 3.1 .460 .14 .2 .04;c98f4a 1 2.300 0 .5 .5 .5;f2c9a0 1.3 2.700 0 .4 .9 .4;8a5a3a 1.3 3.500 0 .4 1.700 .4;8a5a3a 1.3 4.300 0 .6 .9 .6;c98f4a -1 2.200 .2 .5 .5 .6;d9a066 -1.4 1.700 .7 .3 1.400 1.1'
    };
    var KI = '5a4636 0 0 0 .7 1.200 .7;27594f 0 1.100 0 2.800 1 2.800;2f6a5e 0 2 0 2.100 1 2.100;3a7d6f 0 2.900 0 1.300 .9 1.300;4a917f 0 3.700 0 .6 .6 .6', BOU = '6d78c4 0 0 0 2.600 .5 2.600;55609f 0 .5 0 .5 1.600 .5;55609f .7 .5 .5 .25 1.200 .25;55609f -.7 .5 .5 .25 1.200 .25;55609f 0 .5 -.8 .25 1.200 .25;f4f6ff 0 2 .9 .9 .9 .9;f4f6ff 0 2.5 .2 1 1 1;e3e8ff 0 3 -.6 1.1 1.1 1.1;ffd34a 0 3.450 -1.200 1.3 1.3 .35;8fd8ff 0 3.550 -1.400 1 1 .1', BANE = '2f8fd8 0 0 0 1.900 .3 1.900;4cb4ee 0 .3 0 1.600 .3 1.600;d8f2ff 0 .58 0 .3 .1 1;d8f2ff -.3 .58 .2 .3 .1 .4;d8f2ff .3 .58 .2 .3 .1 .4', DECK = 'ffffff 0 0 0 2 .1 2;ffd34a 0 .1 0 1.760 .1 1.760', TOKEI = '6d78c4 0 0 0 2.200 .2 2.200;fffaf0 0 .2 0 1.900 .16 1.900;2b2340 0 .36 -.3 .16 .05 .75;e0453c .22 .36 0 .55 .05 .16;2b2340 0 .36 0 .2 .07 .2', HAKO = 'ffffff 0 0 0 2 1 2';

    function build(w) {
      var MITI = [[0, 38, -24, 36], [-24, 36, -28, 2], [-28, 2, 0, -40], [0, -40, 27, 2], [27, 2, 25, 35], [25, 35, 0, 38], [0, 38, 0, 19]];
      A.ground(function (x, z) { var a = x + 0.5, b = z + 0.5, h = 0; AK.forEach(function (k) { var q = C.A[k]; if (Math.hypot(a - q.o[0], b - q.o[1]) < q.r + 3.2) h = 2; }); if (Math.hypot(a, b - 38) < 11.5 || Math.hypot(a, b - 13) < 17) h = 2; MITI.forEach(function (q) { var u = q[2] - q[0], v = q[3] - q[1], k = Math.max(0, Math.min(1, ((a - q[0]) * u + (b - q[1]) * v) / (u * u + v * v))); if (Math.hypot(a - q[0] - u * k, b - q[1] - v * k) < 3) h = 2; }); var c = Math.hypot(a, b - 12); if (c < 6.6) h = c < 2.7 ? 5 : c < 4.700 ? 4 : 3; return h; });
      var x, z; for (x = D.size[0]; x < D.size[1]; x++) for (z = D.size[3]; z < D.size[4]; z++) if (A.get(x, 1, z)) { var a = x + 0.5, b = z + 0.5, on = false; AK.forEach(function (k) { var q = C.A[k], d = Math.hypot(a - q.o[0], b - q.o[1]); if (d < q.r + 0.9) { on = true; A.set(x, 1, z, d > q.r ? 9 : (x + z) & 1 ? 7 : 8); } }); if (!on && A.get(x, 1, z) === 1) A.set(x, 1, z, (x + z) & 1 ? 2 : 3); }
      // 広場から広場への 道（時計回り）
      MITI.forEach(function (q) { var n = Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) * 2); for (var i = 0; i <= n; i++) { var x = q[0] + (q[2] - q[0]) * i / n, z = q[1] + (q[3] - q[1]) * i / n; for (var dx = -1; dx < 2; dx++) for (var dz = -1; dz < 2; dz++) { var c = A.get(Math.floor(x + dx), 1, Math.floor(z + dz)); if (c === 2 || c === 3) A.set(Math.floor(x + dx), 1, Math.floor(z + dz), (Math.floor(x + dx) + Math.floor(z + dz)) & 1 ? 10 : 11); } } });
      var ki = [[-9, 45], [9, 45], [-11, 31], [11, 31], [-13, 20], [13, 20], [-9, 1], [9, 1], [-40, 24], [-42, 40], [41, 24], [38, 42], [-50.5, -4], [50, -3], [-24, -24], [25, -22], [-27, -50], [27, -50], [-14, -66], [14, -66]].filter(function (q) { return A.top(Math.floor(q[0]), Math.floor(q[1])) >= Y; }); ki.forEach(function (q, i) { var k = 0.9 + i % 3 * 0.2, m = put(w, KI, q[0] + 0.5, Y, q[1] + 0.5, i, k); w.tr.push({ m: m, x: q[0] + 0.5, y: Y + 2.4 * k, z: q[1] + 0.5, r: 2 }); }); ki.forEach(function (q) { block(w, q[0] + 0.5, q[1] + 0.5, 0.5, 0.5, 3.5); });
      put(w, BOU, 0, 5, 12, 0.5, 1.3); block(w, 0, 12, 1.5, 1.5, 4, 5);
      [['sasori', -36, 23.5, 0.5], ['haku', -28, -21, 0], ['kuma', -9, -66.500, -0.9], ['orion', 27, -20, 0]].forEach(function (q) { put(w, ZOU[q[0]], q[1], Y, q[2], q[3], 1.15); block(w, q[1], q[2], 1.9, 1.4, 3.6); });
    }

    // ---------------- 本物の空：1000この星と 星座の線。時間が たつと ぜんぶ いっしょに回る ----------------
    var SKY = 330, HOT = '#fff3a0', sky = A.keep(new Dome());
    function Dome() {
      var me = this, g = this.g = new T3.Group(), cv = document.createElement('canvas'), c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32), own = []; cv.width = cv.height = 64; gr = c2.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64);
      var tx = this.tx = new T3.CanvasTexture(cv), co = ['#bcd6ff', '#ffffff', '#fff3cf', '#ffd3a0', '#ff9a78'], l = [[], [], [], []]; own.push(tx); C.D.SKY.split(' ').forEach(function (t) { var q = t.split(',').map(Number); l[q[2] < 15 ? 0 : q[2] < 25 ? 1 : q[2] < 35 ? 2 : 3].push(q); });
      l.forEach(function (s, i) { var P = [], K = [], c = new T3.Color(); s.forEach(function (q) { var v = eq(q[0] / 10, q[1] / 10, SKY); P.push(v.x, v.y, v.z); c.set(co[q[3]]); K.push(c.r, c.g, c.b); }); var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); var M = new T3.PointsMaterial({ size: [13, 8, 5, 3][i], sizeAttenuation: false, vertexColors: true, map: tx, transparent: true, depthWrite: false, fog: false, opacity: [1, 1, 0.9, 0.7][i] }); own.push(G, M); var m = new T3.Points(G, M); m.frustumCulled = false; g.add(m); });
      this.z = {}; Object.keys(C.D.L).concat('tri').forEach(function (z) { var P = [], I = [], M = new T3.MeshBasicMaterial({ color: z === 'tri' ? '#8fe0ff' : HOT, transparent: true, opacity: 0, depthWrite: false, side: T3.DoubleSide, fog: false }), G = new T3.BufferGeometry(); LN.forEach(function (e) { if (e.z !== z) return; var a = C.D.S[e.a.id], b = C.D.S[e.b.id], u = eq(a[0], a[1], SKY + 2), v = eq(b[0], b[1], SKY + 2), n = new T3.Vector3().crossVectors(u, v).normalize().multiplyScalar(1), d = v.clone().sub(u).normalize().multiplyScalar(4), k = P.length / 3; u.add(d); v.sub(d); [[u, 1], [u, -1], [v, -1], [v, 1]].forEach(function (q) { P.push(q[0].x + n.x * q[1], q[0].y + n.y * q[1], q[0].z + n.z * q[1]); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setIndex(I); own.push(G, M); var m = new T3.Mesh(G, M); m.frustumCulled = false; m.visible = false; g.add(m); me.z[z] = m; });
      var B = new T3.Matrix4(); this.l = null; this.set = function (l) { me.l = l; var a = C.dir(0, 0, l), b = C.dir(90, 0, l), c = C.dir(0, 90, l); B.makeBasis(new T3.Vector3(a[0], a[1], a[2]), new T3.Vector3(b[0], b[1], b[2]), new T3.Vector3(c[0], c[1], c[2])); g.quaternion.setFromRotationMatrix(B); };
      this.dispose = function () { own.forEach(function (o) { o.dispose(); }); };
    }
    function eq(ra, de, r) { var a = ra * Math.PI / 180, d = de * Math.PI / 180; return new T3.Vector3(Math.cos(d) * Math.cos(a) * r, Math.cos(d) * Math.sin(a) * r, Math.sin(d) * r); }

    // ---- 空を見上げる：カメラだけ 空へ向ける。v＝{ z 光らせる星座, tri, dir 見る向き, l0 l1 空の回り, sec, say, tag } ----
    var V = null, vu = 0, vq = new T3.Quaternion(), vp = new T3.Vector3(), vm = new T3.Object3D(), fov0 = 54, tags = [];
    function look(k, sec, end) {
      var q = C.Q[k], t = C.when(k), l = C.lst(t), m = C.mid(q.z), d = C.dir(m[0], m[1], l), l1 = l; if (k === 'toki') { l1 = l + 45.1; var e = C.dir(m[0], m[1], l1); d = [d[0] + e[0], d[1] + e[1], d[2] + e[2]]; } if (q.k && k !== 'polaris') { var s = C.D.S[q.k], f = C.dir(s[0], s[1], l); d = [d[0] + f[0], d[1] + f[1], d[2] + f[2]]; }
      var n = Math.hypot(d[0], d[1], d[2]); d = d.map(function (v) { return v / n; }); wipe(); V = { k: k, z: q.z.concat(k === 'tri' ? 'tri' : []), d: d, l0: l, l1: l1, t: 0, sec: sec, end: end, w: W }; if (vu < 0.01) { fov0 = X.cam.fov; } sky.set(l);
      if (k === 'tri') C.TRI.forEach(function (n) { mark(C.N[n][0], n); }); else if (q.k) mark(C.N[q.k][0], q.k); else if (k !== 'toki') mark(q.n, null, m); V.fov = { sasori: 70, tri: 76, polaris: 84, hokuto: 58, kasio: 54, toki: 66 }[o_(k)] || 60; X.el.classList.add('hz-v');
      V.say = k === 'polaris' ? 'いつも ほぼ 真北《まきた》の 空《そら》' : C.date(t) + '、' + C.way(k === 'toki' ? C.dir(m[0], m[1], l) : d);
    }
    function o_(k) { return k === 'antares' ? 'sasori' : k; }
    // 星の名前は すぐ上、星座の名前は 形の下に出す
    function mark(s, id, m) { var q = id ? C.D.S[id] : m, v = eq(q[0], q[1], SKY - 6), t = A.tag(X.small || /《/.test(s) ? C.kana(s) : s, 17, '#2b2340', '#fffaf0', '#4a3a2a'); t.material.fog = false; t.material.depthWrite = false; t.userData.v = v; t.userData.f = id ? null : V.z.map(function (z) { return ST.filter(function (s) { return s.z1 === z; }).map(function (s) { var a = C.D.S[s.id]; return eq(a[0], a[1], SKY - 6); }); }).reduce(function (a, b) { return a.concat(b); }, []); sky.g.parent.add(t); tags.push(t); }
    function wipe() { tags.forEach(A.gone); tags = []; Object.keys(sky.z).forEach(function (z) { sky.z[z].visible = false; }); }
    function shut() { if (!V) return; var v = V; V = null; X.el.classList.remove('hz-v'); if (v.end && v.w === W) v.end(); }
    // 土台のカメラの後に、空へ向ける分を まぜる
    function eye(cm) {
      if (cm.hosi) return; cm.hosi = 1; var f = cm.tick; cm.tick = function (dt, x) {
        f(dt, x); if (HK.on) { sky.g.position.set(p.x, 0, p.z); HK.cam(X.cam); return; } var cam = X.cam, was = vu; vu = Math.max(0, Math.min(1, vu + (V ? dt : -dt) * (X.still ? 9 : 1.5))); if (V) { V.t += dt; keepD = V.d; keepS = V.k === 'antares' ? -2 : 1.3; keepF = V.fov; if (cam.aspect < 0.8) keepF = Math.min(104, 2 * 57.3 * Math.atan(Math.tan(V.fov * 0.44 / 57.3) / cam.aspect)); var sm = Math.hypot(A.pad_x || 0, A.pad_y || 0); if (sm < 0.2) V.arm = 1; if (V.t > V.sec || V.arm && sm > 0.5 && V.t > (V.k === 'toki' ? 7 : 3)) shut(); }   // 早く閉じられるのは、一度 指をはなした後だけ（歩いて ふんだ指のままでは 閉じない）
        sky.g.position.set(p.x, 0, p.z); var t = V || vu ? 1 : 0; if (V) { var a = V.l1 !== V.l0 ? Math.max(0, Math.min(1, (V.t - 1.3) / (V.sec - 2.900))) : 0; V.u = a; sky.set(V.l0 + (V.l1 - V.l0) * a); V.z.forEach(function (z) { var m = sky.z[z]; m.visible = true; m.material.opacity = Math.min(0.9, Math.max(0, V.t - 0.6)); }); }
        if (!V && was > 0 && vu === 0) wipe();
        if (!t || !keepD) { if (was > 0) { cam.fov = fov0; cam.updateProjectionMatrix(); } return; }
        var e = vu * vu * (3 - 2 * vu), h = Math.hypot(keepD[0], keepD[2]) || 1; vp.set(p.x - keepD[0] / h * 4.6 - keepD[2] / h * keepS, p.y + 0.55, p.z - keepD[2] / h * 4.6 + keepD[0] / h * keepS); if (V) p.yaw = Math.atan2(-keepD[0], -keepD[2]); vm.position.copy(vp); vm.up.set(0, 1, 0); X.cam.getWorldQuaternion(vq); var ue = Math.min(1.45, Math.asin(keepD[1]) + keepF / 57.3 * (X.h < 480 ? 0.15 : 0.06)), L = new T3.Matrix4().lookAt(vp, new T3.Vector3(vp.x + keepD[0] / h * Math.cos(ue), vp.y + Math.sin(ue), vp.z + keepD[2] / h * Math.cos(ue)), vm.up), Q = new T3.Quaternion().setFromRotationMatrix(L); cam.position.lerp(vp, e); cam.quaternion.copy(vq).slerp(Q, e); cam.fov = fov0 + (keepF - fov0) * e; cam.updateProjectionMatrix(); names();
      };
    }
    // 名前の札：星は 画面の すぐ上、星座は いちばん下の星の 下。大きさは どの画面でも 同じくらいに
    function names() {
      var hp = Math.min(30, X.h * 0.055 + 6) / X.h * X.cam.fov / 57.3 * SKY; up3.set(0, 1, 0).applyQuaternion(X.cam.quaternion);
      tags.forEach(function (g) { var v = vm.position.copy(g.userData.v).applyQuaternion(sky.g.quaternion), lo = 0; if (g.userData.f) { g.userData.f.forEach(function (q) { lo = Math.min(lo, sv.copy(q).applyQuaternion(sky.g.quaternion).sub(v).dot(up3)); }); lo -= hp * 0.95; } else lo = hp * 0.95; g.scale.multiplyScalar(hp / g.scale.y); g.position.copy(v).add(sky.g.position).addScaledVector(up3, lo); g.material.opacity = V ? Math.min(1, Math.max(0, V.t - 0.8) * 2) : vu; });
    }
    var keepD = null, keepF = 60, keepS = 1.3, up3 = new T3.Vector3(), sv = new T3.Vector3();

    // ---------------- 星の台・線 ----------------
    var BG = A.keep(new T3.CylinderGeometry(0.75, 0.75, 7, 10, 1, true)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', transparent: true, opacity: 0.42, depthWrite: false, side: T3.DoubleSide, fog: false })), CG = A.keep(new T3.ConeGeometry(0.62, 1.1, 4)), CM = A.keep(new T3.MeshBasicMaterial({ color: '#ff5f7f', fog: false })), PM = A.keep(new T3.MeshBasicMaterial({ color: '#ffffff', fog: false })), GG = A.keep(new T3.PlaneGeometry(1, 1)), GM = A.keep(new T3.MeshBasicMaterial({ map: sky.tx, transparent: true, depthWrite: false, opacity: 0.5, fog: false, blending: T3.AdditiveBlending })), LG = A.keep(new T3.BoxGeometry(1, 0.08, 1)), LM = A.keep(new T3.MeshBasicMaterial({ color: '#ffffff', fog: false })), cone = null, MM = new T3.Matrix4(), QQ = new T3.Quaternion(), CC = new T3.Color(); CG.rotateX(Math.PI); GG.rotateX(-Math.PI / 2);
    // 星の台：8つの角のある 平たい星
    var SGEO = A.keep((function () { var s = new T3.Shape(), i; for (i = 0; i < 16; i++) { var r = i & 1 ? 0.76 : 1, a = i * Math.PI / 8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } var g = new T3.ExtrudeGeometry(s, { depth: PH, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; })());
    function setup(w, q) {
      HK.stop(); W = w; p = q; w.tm = 0; w.on = null; w.tg = {}; V = null; X.el.classList.remove('hz-v'); vu = 0; keepD = null; if (!box.isConnected) { X.hud.appendChild(box); X.hud.appendChild(here); } if (!w.q.seen) w.q.seen = {};
      w.g.add(sky.g); if (sky.l == null) sky.set(C.lst([8, 7, 20])); w.lt = sky.l;
      w.pad = new T3.InstancedMesh(SGEO, PM, ST.length); w.glow = new T3.InstancedMesh(GG, GM, ST.length); w.glow.renderOrder = 2;
      ST.forEach(function (s, i) { MM.compose(new T3.Vector3(s.x, Y, s.z), QQ.identity(), new T3.Vector3(s.w * 1.08, 1, s.w * 1.08)); w.pad.setMatrixAt(i, MM); MM.compose(new T3.Vector3(s.x, Y + 0.06, s.z), QQ, new T3.Vector3(s.w * 5.2, 1, s.w * 5.2)); w.glow.setMatrixAt(i, MM); CC.set(C.col(s.b, s.m)[1]); w.pad.setColorAt(i, CC); w.glow.setColorAt(i, CC); var b = A.plate(s.x, Y, s.z, s.w * 1.8, s.w * 1.8, PH, function () { step(s); }, null); b.st = s; wa.on(b); if (/^x/.test(s.id)) A.hit(s.x, s.z, 0.9, function () { nagare(s); }, { y: Y, one: true }); }); w.g.add(w.pad, w.glow); w.pad.frustumCulled = w.glow.frustumCulled = false;
      w.line = new T3.InstancedMesh(LG, LM, LN.length); LN.forEach(function (e, i) { var dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, l = Math.hypot(dx, dz), n = Math.max(0.1, l - (e.a.w + e.b.w) * 0.9), u = (e.a.w + (l - e.a.w - e.b.w) / 2) / l; QQ.setFromAxisAngle(new T3.Vector3(0, 1, 0), Math.atan2(dx, dz)); e.m = new T3.Matrix4().compose(new T3.Vector3(e.a.x + dx * u, Y + 0.03, e.a.z + dz * u), QQ, new T3.Vector3(e.z === 'tri' ? 0.34 : 0.2, 1, n)); }); w.line.frustumCulled = false; w.g.add(w.line); lines();
      // 北斗七星の先から 5つ分の 目じるし
      w.five = new T3.Group(); var a = BY.merak, b = BY.dubhe; for (var i = 1; i < 6; i++) { var t = A.tag(String(i), 0.7, '#2b2340', '#ffe98a', '#4a3a2a'); t.position.set(b.x + (b.x - a.x) * i, Y + 0.9, b.z + (b.z - a.z) * i); var d = new T3.Mesh(LG, LM); d.position.set(b.x + (b.x - a.x) * (i - 0.5), Y + 0.04, b.z + (b.z - a.z) * (i - 0.5)); d.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); d.scale.set(0.14, 1, Math.hypot(b.x - a.x, b.z - a.z) * 0.6); w.five.add(t, d); } w.g.add(w.five);
      // 高くとぶ台：上から 星座の形を見る
      ['sasori', 'natsu', 'kita', 'fuyu'].forEach(function (k) { var c = C.A[k], x = c.o[0] + (k === 'fuyu' ? -1 : 1) * c.r * 0.55, z = c.o[1] + c.r * 0.92, m = put(w, BANE, x, Y, z), b = { x0: x - 0.95, x1: x + 0.95, z0: z - 0.95, z1: z + 0.95, y0: Y, y1: Y + 0.6, dx: 0, dy: 0, dz: 0, still: true }; w.box.push(b); w.sp.push({ m: m, b: b, v: 25, a: 0 }); });
      // 時間の広場
      wa.on(A.plate(BTN[0], Y, BTN[2], 2.2, 2.2, 0.36, clock, put(w, TOKEI, BTN[0], BTN[1], BTN[2]))); var bt = w.bt = A.tag('じかんを すすめる', 0.6, '#fff', '#2f86d6', '#fff'); bt.position.set(BTN[0], Y + 1.9, BTN[2] - 1.2); w.g.add(bt);
      w.pic = PL.map(function (a, i) { wa.on(A.plate(a[0], Y, a[2], 2, 2, 0.2, function () { answer(i); }, put(w, DECK, a[0], a[1], a[2]))); return board(w, a[0], a[2] - 2.2, w.q.mu[i], 0.82); });
      w.beam = new T3.Mesh(BG, BM); w.g.add(w.beam, cone = new T3.Mesh(CG, CM), w.ya = new T3.Mesh(YG, YM)); w.ya.visible = false; w.ya.renderOrder = 3; wa.put(w); w.beam.visible = cone.visible = false; ST.forEach(function (s) { if (C.N[s.id] && (w.q.seen[s.id] || S.lv === 'k' || S.lv === 'a')) label(s); });
      w.q.l.forEach(function (o) { if (o.ok && !w.found[o.r]) pop(o); });
      A.stars(w, [[-7.5, 36.8, -13, 35.500, 4, 0], [-26, 22, -26.500, 25, 2, 0], [-16, -17, -13, -20.500, 3, 0], [14, -20, 17, -16, 3, 0], [26, 24, 26, 25, 1, 0], [14, 36, 7, 37.500, 4, 0], [0, 30, 0, 21, 5, 0]], [[-3.3, 5.6, 12], [3.3, 5.6, 12], [0, 5.6, 15.3]]);
      var up = X.w / X.h < 0.8, yk = X.yuka(up ? 3.8 : 4.7, { deep: 1.45 }).put(up ? 0.5 : -3.6, 2.03, up ? 39.6 : 37.8).step(); w.g.add(yk);
    }
    // 線の色：まだ＝うすい・つないだ＝光る・c と d では なぞる形を 先に見せない
    // 小さい「ほかの星」を たたくと、光って 流れ星が とぶ（あそび。お題の答えには しない・名前も 出さない）
    function nagare(s) { if (V) return; X.burst(s.x, Y + 0.6, s.z, 14, 4, ['#fff3a0', '#ffffff', '#9cc4ff']); X.tone(1320, 0.5, 0.08, 'triangle', 660); for (var i = 0; i < 12; i++) X.dot(s.x + i * 0.16, Y + 1 + i * 0.12, s.z, 7, 5.5, -3, 0.26 - i * 0.017, i ? '#fff3a0' : '#ffffff', 1.1); }
    function lines() { var hard = S.lv === 'c' || S.lv === 'd', dn = {}; W.q.l.forEach(function (o) { var q = C.Q[o.k]; if (o.ok) q.z.concat(o.k).forEach(function (z) { dn[z] = 2; }); }); if (dn.tri) ['koto', 'haku', 'washi'].forEach(function (z) { dn[z] = dn[z] || 1; }); LN.forEach(function (e, i) { var o = tr(e.z), l = o && o.lit || {}, on = o && (l[e.a.id] && l[e.b.id]), v = on || dn[e.z] === 2 ? 2 : hard && (o || e.z === 'kogu' || !dn[e.z] && C.ZA[e.z] === 'natsu') ? 0 : e.z === 'tri' && !hard && S.lv === 'b' ? 0 : 1; if (dn.tri && C.ZA[e.z] === 'natsu' && !v) v = 1; W.line.setMatrixAt(i, v ? e.m : MM.makeScale(0, 0, 0)); W.line.setColorAt(i, CC.set(v === 2 ? e.z === 'tri' ? '#8fe0ff' : HOT : '#4b5aa8')); }); W.line.instanceMatrix.needsUpdate = true; if (W.line.instanceColor) W.line.instanceColor.needsUpdate = true; }
    function tr(z) { return W.q.l.filter(function (o) { return o.k === z && C.Q[o.k].w; })[0] || null; }
    function label(s) { if (W.tg[s.id]) return; var t = A.tag(C.kana(C.N[s.id][0]), 0.75, '#2b2340', '#fffaf0', '#4a3a2a'); t.position.set(s.x, Y + 2.1, s.z - 0.6); W.g.add(t); W.tg[s.id] = t; }

    // ---- 時間の広場の絵：南の空（左が東、右が西）。0 正しい・1 ならび方ちがい・2 逆の向き ----
    function board(w, x, z, kind, sc) {
      var cv = document.createElement('canvas'), g = cv.getContext('2d'), l = C.lst([2, 5, 20]), L = kind === 2 ? l - 45.1 : l + 45.1, P = {}; cv.width = 400; cv.height = 290; var bg = g.createLinearGradient(0, 0, 0, 240); bg.addColorStop(0, '#0d1440'); bg.addColorStop(1, '#3a4a92'); g.fillStyle = bg; g.fillRect(0, 0, 400, 290); g.fillStyle = '#1c3a38'; g.fillRect(0, 232, 400, 58);
      g.fillStyle = '#fff'; g.font = '900 34px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; [['ひがし', 68], ['みなみ', 204], ['にし', 346]].forEach(function (q) { g.fillText(q[0], q[1], 272); });
      var cx = 0, cy = 0, n = 0; Object.keys(C.D.S).forEach(function (k) { var s = C.D.S[k]; if (s[4] !== 'orion') return; var v = C.dir(s[0], s[1], L), a = Math.atan2(-v[0], v[2]) * 57.3, e = Math.asin(v[1]) * 57.3; P[k] = [a, -e, s[2], s[3]]; cx += a; cy -= e; n++; }); cx /= n; cy /= n; var ox = Math.max(84, Math.min(316, 200 + cx * 2)), oy = 222 + cy * 2.6;
      Object.keys(P).forEach(function (k) { var q = P[k]; q[0] = ox + (q[0] - cx) * Math.cos(cy / 57.3) * 6; q[1] = oy + (q[1] - cy) * 6; }); if (kind === 1) { var sw = { betel: [-26, 34], rigel: [-44, -30], saiph: [38, -6], bella: [30, 26] }; Object.keys(sw).forEach(function (k) { P[k][0] += sw[k][0]; P[k][1] += sw[k][1]; }); }
      g.strokeStyle = 'rgba(255,243,160,.75)'; g.lineWidth = 3; C.D.L.orion.forEach(function (e) { g.beginPath(); g.moveTo(P[e[0]][0], P[e[0]][1]); g.lineTo(P[e[1]][0], P[e[1]][1]); g.stroke(); }); Object.keys(P).forEach(function (k) { var q = P[k]; g.fillStyle = C.col(q[3])[1]; g.beginPath(); g.arc(q[0], q[1], q[2] < 1.5 ? 9 : 5.5, 0, 7); g.fill(); });
      g.textAlign = 'left'; g.font = '900 34px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(5, 5, 390, 280);
      var tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; var m = new T3.Mesh(new T3.PlaneGeometry(5.2, 3.77), new T3.MeshBasicMaterial({ map: tx, fog: false })); m.userData.g = 1; A.keep(tx); A.keep(m.material); sc = sc || 1; m.scale.setScalar(sc); m.position.set(x, Y + 0.7 + 1.9 * sc, z); m.rotation.x = -0.12; w.g.add(m); var bx; w.box.push(bx = { x0: x - 2.6 * sc, x1: x + 2.6 * sc, y0: Y, y1: Y + 4, z0: z - 0.6, z1: z + 0.1, dx: 0, dy: 0, dz: 0 }); m.userData.b = bx; return m;
    }

    // ---- 道案内：お題の広場に 着くまでは、床の ピンクの矢印と 高い光の柱で 広場へ ----
    var wa = root.ShimaWa(A, free), RING = ['sasori', 'natsu', 'kita', 'fuyu', 'tokei', 'go'], YM = A.keep(new T3.MeshBasicMaterial({ color: '#ff5f7f', fog: false, side: T3.DoubleSide })), YG = A.keep((function () { var l = [], i; for (i = 0; i < 3; i++) { var s = new T3.Shape(), y = i * 1.1; [[0, y + 0.8], [0.62, y + 0.1], [0.62, y - 0.3], [0, y + 0.36], [-0.62, y - 0.3], [-0.62, y + 0.1]].forEach(function (q, n) { s[n ? 'lineTo' : 'moveTo'](q[0], q[1]); }); l.push(s); } return new T3.ShapeGeometry(l).rotateX(-Math.PI / 2); })());
    // 星の戦闘機（hosi_hiko.js）：2問めから、遠い広場へは ボタンで とんで行ける（歩いても よい）
    var HK = root.HosiHiko(A, { C: C, geo: geo, read: read }), fb = document.createElement('button'); fb.className = 'nh-f hz-j'; fb.hidden = true; fb.innerHTML = X.F('<b>✈</b> 戦闘機《せんとうき》で とぶ'); ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { fb.addEventListener(k, function (e) { e.stopPropagation(); }); }); fb.onclick = function (e) { e.stopPropagation(); fb.blur(); fly(); }; X.el.appendChild(fb);
    function canFly() { var o = A.mode === 'play' && W ? cur() : null; return !!(o && o !== W.q.l[0] && !o.ok && !V && vu === 0 && !HK.on && !A.busy && p.on && far(o) && Math.hypot(p.x - hub(o)[0], p.z - hub(o)[2]) > C.A[C.Q[o.k].a].r + 5); }   // すぐ そこなら 歩く
    function fly() {
      if (!canFly()) return; var o = cur(), k = C.Q[o.k].a, c = C.A[k], w = W, dx = p.x - c.o[0], dz = p.z - c.o[1], l = Math.hypot(dx, dz) || 1, t = k === 'tokei' ? [BTN[0], BTN[2] + 2.4] : [c.o[0] + dx / l * (c.r - 3), c.o[1] + dz / l * (c.r - 3)]; fb.hidden = true; A.tip(''); p.vx = p.vz = 0; p.speed = 0;
      HK.go(w, [p.x, p.z], t, k, S.lv === 'k' || S.lv === 'a', function () { if (W !== w) return; wa.still(); p.put(t[0], Y + 0.4, t[1], 0); A.cm.snap(0); X.msg(X.small ? 'とうちゃく！' : '到着《とうちゃく》！', 'ok dg', 1.6); X.snd('friend'); W.on = null; A.save(); });
    }
    function hub(o) { var a = C.A[C.Q[o.k].a].o; return C.Q[o.k].a === 'tokei' ? [BTN[0], Y, BTN[2] + 2.4] : [a[0], Y, a[1]]; }
    function far(o) { return area() !== C.Q[o.k].a; }
    function help(o) { return o === W.q.l[0] ? 2 : C.help(S.lv, W.tm, o.n || 0); }   // さいしょの1問は 手本：どの学年も 答えの星に 光の柱
    // まっすぐ 歩いて 行けるか（とちゅうに 海が ないか）
    function dry(x0, z0, x1, z1) { var n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.7), i; for (i = 1; i < n; i++) if (A.top(Math.floor(x0 + (x1 - x0) * i / n), Math.floor(z0 + (z1 - z0) * i / n)) < Y) return false; return true; }
    // つぎに 向かう所：まっすぐ 行けないなら、広場づたいの 近い方から
    function via(o) {
      var h = hub(o), c = C.A[C.Q[o.k].a].o; if (dry(p.x, p.z, h[0], h[2])) return h; if (dry(p.x, p.z, c[0], c[1])) return [c[0], Y, c[1]]; var n = RING.length, e = RING.indexOf(C.Q[o.k].a), O = RING.map(function (k) { return k === 'go' ? [0, 38] : C.A[k].o; }), best = null, bd = 1e9; function D_(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
      RING.forEach(function (k, i) { if (i === e || Math.hypot(O[i][0] - p.x, O[i][1] - p.z) < 3 || !dry(p.x, p.z, O[i][0], O[i][1])) return; [1, n - 1].forEach(function (u) { var d = D_(O[i], [p.x, p.z]), j = i; while (j !== e) { var q = (j + u) % n; d += D_(O[j], O[q]); j = q; } if (d < bd) { bd = d; best = O[i]; } }); }); return best ? [best[0], Y, best[1]] : h;
    }
    var yt = 0;
    function ways(dt, t, o) {
      W.ya.visible = !!(o && p.on); if (!o) { W.via = null; yt = 0; return; } yt -= dt; if (yt <= 0 || !W.via) { yt = 0.4; W.via = via(o); }
      var a = Math.atan2(W.via[0] - p.x, W.via[2] - p.z), u = (X.w / X.h < 0.8 ? 1.2 : 1.9) + (X.still ? 0 : (t * 1.2) % 1 * 0.5); W.ya.scale.setScalar(X.w / X.h < 0.8 ? 0.62 : 1); W.ya.position.set(p.x + Math.sin(a) * u, p.y + 0.07, p.z + Math.cos(a) * u); W.ya.rotation.y = a + Math.PI;
    }

    // ---------------- お題 ----------------
    function cur() { return W.q.l.filter(function (o) { return !W.found[o.r]; })[0] || null; }
    function kn(s) { return X.small ? C.kana(s) : s; }
    function read() { if (X.small) { var w = W; X.later(function () { if (W === w && A.mode === 'play') { wa.read(); } }, 500); } }
    // 星の台に とびのった時（なぞるお題は、歩いて ふむだけで trace）
    function step(s) {
      ST.forEach(function (t) { if (t.a === s.a && t.m < s.m && Math.hypot(p.x - t.x, p.z - t.z) < t.w * 0.9) s = t; });   // 台が かさなる所は、明るい方の星（ベガの すぐ下の 小さい星で まちがいに しない）
      var o = cur(); if (!o || A.mode !== 'play' || V) return; var q = C.Q[o.k]; if (C.N[s.id]) { W.q.seen[s.id] = 1; label(s); } W.idle = 0; if (o.ok || q.w && q.w.indexOf(s.id) >= 0) return;
      if (s.id === q.k) { right(o, at(s)); return; }
      X.tone(330, 0.16, 0.1, 'triangle', 280); A.tip(kn(C.about(s) + (s.a !== q.a ? '。<br><b>さがして いる 星《ほし》は、べつの 広場《ひろば》だよ</b>' : '')), 7, true); read(); W.on = null; if (q.k && s.a === q.a && o.no !== s.id) { o.no = s.id; o.n = (o.n || 0) + 1; if (o.n > 1) A.wrong(o.r); } A.save();
    }
    function trace(s) {
      var o = cur(), q = o && C.Q[o.k]; if (!q || !q.w || o.ok || V) return; if (q.w.indexOf(s.id) < 0) return; o.lit = o.lit || {}; if (o.lit[s.id]) return; o.lit[s.id] = 1; W.idle = 0; var n = Object.keys(o.lit).length; X.tone([523, 587, 659, 784, 880, 1047, 1175][n - 1], 0.35, 0.14, 'triangle'); X.burst(s.x, Y + 1, s.z, 16, 4, ['#fff3a0', '#ffffff']); if (C.N[s.id]) { W.q.seen[s.id] = 1; label(s); } lines(); A.save(); o.e = [s.x, Y, s.z];
      if (n >= q.w.length) right(o, o.e); else { X.msg(n + ' / ' + q.w.length, 'ok dg', 0.8); W.tm = 0; }
    }
    function clock() { var o = cur(); if (!o || o.ok || V || A.mode !== 'play') return; if (o.k !== 'toki') { A.tip(kn('ここは いちばん さいごに 来《く》る ところだよ'), 5, true); read(); return; } X.snd('get'); A.tip(''); look('toki', 8.5, function () { if (!o.saw) { o.saw = 1; W.tm = 0; A.save(); } A.tip(S.lv === 'k' ? 'ほしの かたちは おなじで、ばしょが うごいたね' : '<b>11時《じ》</b>の 絵《え》は どれかな？ 前《まえ》の 台《だい》の 上《うえ》で 止《と》まろう', 8, true); read(); }); }
    function answer(i) {
      var o = cur(); if (!o || o.k !== 'toki' || o.ok || V || A.mode !== 'play') return; if (!o.saw) { A.tip(kn('先《さき》に、時計《とけい》の ボタンの 上《うえ》で 止《と》まって 空《そら》を 見《み》よう'), 6, true); read(); return; } var k = W.q.mu[i]; if (!k) { right(o, PL[i]); return; }
      X.tone(330, 0.16, 0.1, 'triangle', 280); o.n = (o.n || 0) + 1; if (o.n > 1) A.wrong(o.r); A.tip(kn(k === 1 ? 'この 絵《え》は、星《ほし》の <b>ならび方《かた》</b>が ちがうよ。形《かたち》を よく 見《み》よう' : 'この 絵《え》は、<b>東《ひがし》</b>へ 動《うご》いて いるよ。もう一度《いちど》 ボタンで 空《そら》を 見《み》て みよう'), 9, true); read(); W.on = null; A.save();
    }
    function right(o, a) {
      var q = C.Q[o.k], f = q.f || C.N[q.k][1], w = W; o.ok = 1; o.e = a; X.msg(q.n + '！', 'ok dg', 1.3); X.snd('get'); [523, 659, 784].forEach(function (f, i) { X.later(function () { X.tone(f, 0.3, 0.12, 'triangle'); }, i * 110); }); X.burst(a[0], a[1] + 1.6, a[2], 34, 6); lines(); W.on = null; A.save();
      X.later(function () { if (W !== w || A.mode !== 'play') return; A.tip(kn(f), 9, true); read(); if (o.k === 'toki') X.later(function () { if (W === w && !W.found[o.r]) pop(o, true); }, 4500); else look(o.k, X.small ? 6.5 : 5.5, function () { if (!W.found[o.r]) pop(o, true); }); }, 1300);
    }
    function pop(o, y) { var a = o.e || goal(o); if (!W.seeds[o.r]) A.seed(o.r, a[0] + 0.4, a[1] + 0.15, a[2] + 2.4, y); }

    // ---------------- 画面の札 ----------------
    var box = document.createElement('div'); box.className = 'nh'; box.innerHTML = '<div class="nh-c" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="#1a2358" stroke="#fffaf0" stroke-width="4"/><g class="hz"></g><g class="nh-a"><path d="M40 -5 54 15H26z" fill="#ff5f7f" stroke="#fff" stroke-width="2"/></g></svg></div><div class="nh-q"><p></p><small></small></div>';
    var here = document.createElement('div'); here.className = 'nh-h'; X.el.classList.add('mi-nh', 'mi-ks'); var arrow = box.querySelector('.nh-a'), PIC = box.querySelector('.hz'), P1 = box.querySelector('p'), P2 = box.querySelector('small'), lastA = '', lastH = '', lastQ = 0, lastZ = '';
    function lead(o) { if (canFly()) return [C.lead(S.lv, o.k, 0, null)[0], '歩《ある》いても、✈の ボタンで とんでも いいよ']; return V && V.k === 'toki' ? ['<b>オリオン座《ざ》</b>の 動《うご》き', '空《そら》を よく 見《み》て いよう'] : o.ok ? ['<b>' + C.Q[o.k].n + '</b>', V ? '空《そら》の どこに 見《み》えるか、見《み》て みよう' : '光《ひか》る たねを とろう'] : o.k === 'toki' && o.saw && !far(o) ? S.lv === 'k' ? ['<b>光《ひか》る はしらの え</b>を みよう', 'まえの 台《だい》の 上《うえ》で とまろう'] : ['<b>3時間後《じかんご》</b>の 絵《え》は どれ？', '答《こた》えの 絵《え》の 前《まえ》の 台《だい》で 止《と》まろう'] : C.lead(S.lv, o.k, help(o), area()); }
    // 札の絵：さがす星座の形（北が上）。答えの星は k・a・b だけ 大きく見せる
    function pic(o) {
      var q = C.Q[o.k], s = o.k + S.lv + !!o.ok; if (s === lastZ) return; lastZ = s; var ks = o.k === 'tri' ? C.TRI : Object.keys(C.D.S).filter(function (k) { return C.D.S[k][4] === q.z[0] || o.k === 'polaris' && C.D.S[k][4] === 'hokuto'; }), m = o.k === 'polaris' ? [190, 74] : C.mid(q.z), P = {}, x0 = 99, x1 = -99, y0 = 99, y1 = -99; ks.forEach(function (k) { var f = C.flat(m, C.D.S[k][0], C.D.S[k][1]); P[k] = f; x0 = Math.min(x0, f[0]); x1 = Math.max(x1, f[0]); y0 = Math.min(y0, f[1]); y1 = Math.max(y1, f[1]); });
      var sc = Math.min(46 / (x1 - x0), 46 / (y1 - y0)), h = '', tell = o === W.q.l[0] || S.lv === 'k' || S.lv === 'a' || o.ok || q.w || o.k === 'toki'; function X_(k) { return (40 + (P[k][0] - (x0 + x1) / 2) * sc).toFixed(1); } function Y_(k) { return (40 - (P[k][1] - (y0 + y1) / 2) * sc).toFixed(1); }
      LN.forEach(function (e) { if (P[e.a.id] && P[e.b.id] && (e.z === 'tri') === (o.k === 'tri') && !(o.k === 'polaris' && e.z === 'kogu' && !tell)) h += '<path d="M' + X_(e.a.id) + ' ' + Y_(e.a.id) + 'L' + X_(e.b.id) + ' ' + Y_(e.b.id) + '" stroke="#ffe98a" stroke-width="2"/>'; }); ks.forEach(function (k) { if (o.k === 'polaris' && !tell && C.D.S[k][4] === 'kogu') return; h += '<circle cx="' + X_(k) + '" cy="' + Y_(k) + '" r="' + (k === q.k && tell ? 5.5 : C.D.S[k][2] < 1.5 && (tell || o.k !== 'betel' && o.k !== 'rigel') ? 4 : 2.8) + '" fill="' + (tell || !q.k ? C.col(C.D.S[k][3])[1] : '#fff') + '"' + (k === q.k && tell ? ' stroke="#ff5f7f" stroke-width="2.500"' : '') + '/>'; }); PIC.innerHTML = h;
    }
    function paint(a, b) { var h = X.F(a), g = X.F(b); if (P1.innerHTML !== h) P1.innerHTML = h; if (P2.innerHTML !== g) P2.innerHTML = g; var qb = box.offsetTop + box.offsetHeight + 8; if (qb !== lastQ) { lastQ = qb; X.el.style.setProperty('--qb', qb + 'px'); } }
    function show(o) {
      var l = lead(o), s = ''; fb.hidden = !canFly(); paint(l[0], l[1]); pic(o);
      if (!o.ok && !V && (far(o) || help(o) > 1)) { var a = far(o) ? W.via || hub(o) : goal(o); s = String(Math.round((Math.atan2(a[0] - p.x, -(a[2] - p.z)) + A.cm.yaw) / Math.PI * 180)); } if (s !== lastA) { lastA = s; arrow.style.display = s ? '' : 'none'; if (s) arrow.setAttribute('transform', 'rotate(' + s + ' 40 40)'); }
      var k = area(), t = V ? V.k === 'toki' ? 'よる <b>' + (8 + Math.floor((V.u || 0) * 3 + 0.02)) + '時《じ》</b>。オリオン座《ざ》の 動《うご》きを 見《み》よう' : V.say : k ? 'いま <b>' + C.A[k].n + '</b>' : ''; if (t !== lastH) { lastH = t; here.innerHTML = X.F(t); if (!V) { here.classList.remove('nw'); void here.offsetWidth; here.classList.add('nw'); } }
    }
    arrow.style.display = 'none';

    // ---------------- 1コマ ----------------
    function tick(dt, d, pad) {
      X.el.classList.toggle('hz-b', !!V || area() === 'tokei'); eye(A.cm); if (HK.on) { if (A.mode === 'play') HK.tick(dt, pad); if (HK.on) { W.idle = 0; fb.hidden = true; paint(HK.t1, HK.t2); return true; } } A.pad_x = pad.x; A.pad_y = pad.y; W.idle = 0; var o = cur(), k = area(), fly = W.sp.some(function (s) { return s.a > 0; }); if (fly) W.up = true; else if (p.on) W.up = false;
      if (p.on && p.ride && p.ride.st && A.mode === 'play') trace(p.ride.st);
      A.cm.aim = W.up ? { force: 1, yaw: 0, pitch: 1.12, dist: 15 } : k === 'tokei' ? { yaw: 0, pitch: 0.46, dist: X.w / X.h < 0.8 ? 21 : 13, x: TK[0], z: PL[0][2] - 2 } : k ? { yaw: 0, pitch: 0.74, dist: X.w / X.h < 0.8 ? 14 : 11.5 } : null;   // 地図の上では 北を上に、上のほうから見る
      if (!V && k && vu === 0) { var l = C.lst(o && C.Q[o.k].a === k ? C.when(o.k) : C.A[k].t), e = ((l - sky.l + 540) % 360 + 360) % 360 - 180; if (Math.abs(e) > 0.05) sky.set(sky.l + e * (1 - Math.exp(-dt * 1.2))); }
      if (!o) { box.hidden = true; return !!V; } if (W.on !== o) { if (W.last !== o) { if (W.last) A.tip(X.small ? '' : C.Q[W.last.k].f || C.N[W.last.k][1], 7); W.tm = 0; tell(o); } W.last = W.on = o; } if (A.mode === 'play' && !V && !far(o)) W.tm += dt; wa.tick(dt, p, pad, function (b) { return !V && !o.ok && (!b.st || !(C.Q[o.k].w && C.Q[o.k].w.indexOf(b.st.id) >= 0)); }); show(o); if (V || vu > 0.5) { p.vx = p.vz = 0; p.speed = 0; return p.on; } return false;
    }
    function tell(o) { var w = W; X.later(function () { if (W === w && cur() === o && !o.ok && A.mode === 'play') { if (X.small) { wa.read(); } box.classList.remove('nw'); void box.offsetWidth; box.classList.add('nw'); } }, W.last ? 2400 : 3200); }
    function spin(dt, t) {
      var on = A.mode === 'play', o = on ? cur() : null; box.hidden = !on || !o; here.hidden = !on || HK.on; if (!on || !o) fb.hidden = true; if (HK.on) o = null; if (!on && A.mode === 'menu') { A.cm.at = { x: 0, y: 4, z: -6, d: X.w / X.h < 1 ? 100 : 74 }; sky.g.position.set(0, 0, 0); } if (!on && V) { V = null; X.el.classList.remove('hz-v'); }
      var fr = o && !o.ok && !V && vu < 0.3 && far(o), b = fr || o && !o.ok && !V && vu < 0.3 && help(o) > 1; W.beam.visible = cone.visible = !!b; if (b) { var a = fr ? hub(o) : goal(o), h = fr ? 5 : 1; W.beam.scale.set(fr ? 1.8 : 1, h, fr ? 1.8 : 1); W.beam.position.set(a[0], a[1] + 3.500 * h, a[2]); BM.opacity = 0.32 + (X.still ? 0 : Math.sin(t * 3) * 0.1); cone.position.set(a[0], a[1] + 3 + (X.still ? 0 : Math.sin(t * 4) * 0.3), a[2]); cone.rotation.y = t * 2; } ways(dt, t, fr ? o : null);
      GM.opacity = 0.5 + (X.still ? 0 : Math.sin(t * 2) * 0.09); W.glow.visible = A.low < 2; W.five.visible = !!(o && o.k === 'polaris' && !o.ok && (S.lv === 'k' || S.lv === 'a' || S.lv === 'b' || help(o) > 1));
      // 3まいの絵は、空を見た後に 出てくる（先に立っていると、北から来た時に かべになって ボタンへ行けない）
      var tk = W.q.l.filter(function (o) { return o.k === 'toki'; })[0], up = !!(tk && (tk.saw || tk.ok)); W.pic.forEach(function (m) { m.visible = up; m.userData.b.off = !up; });
      if (p) W.bt.visible = !V && !!o && o.k === 'toki' && vu < 0.3 && Math.hypot(BTN[0] - p.x, BTN[2] - p.z) > 2.4; if (p) Object.keys(W.tg).forEach(function (k) { var s = BY[k]; W.tg[k].visible = on && vu < 0.3 && Math.hypot(s.x - p.x, s.z - p.z) < 16 && W.tg[k].position.distanceTo(X.cam.position) > 4; });
    }
    function free() { var o = cur(); return !!(W && o && !A.busy && !wa.yomu() && !(p.ride && p.ride.f) && !(o.ok && !W.seeds[o.r]) && !HK.on && !V && vu === 0); }   // 「問題の間」（js/aida.js）が問題を出してよい時か。説明を読んでいる間・答えの台の上・たねが出る前は 出さない
    function hand() { return null; }   // 止まれば 決まるので、ジャンプの手本は いらない
    function say() { if (HK.on) return (HK.t1 + '。' + HK.t2 + '。').replace(/<[^>]*>/g, '').replace(/([？！])。/g, '$1'); var o = cur(); if (!o) return 'ぜんぶ みつけた！'; var l = lead(o).map(function (t) { return t.replace('✈', 'ひこうき'); }); return (l[0] + '。' + l[1] + '。').replace(/<[^>]*>/g, '').replace(/？。/g, '？'); }
    return { ids: ID, puz: PUZ, gen: C.make, build: build, setup: setup, zones: {}, guide: function () { return ''; }, go: {}, tick: tick, spin: spin, free: free, hand: hand, say: say, cur: cur, goal: goal, area: area, BTN: BTN, PL: PL, BY: BY, look: look, get view() { return V; }, hiko: HK, fly: fly, end: function () { wa.end(); wipe(); fb.remove(); HK.stop(); X.el.classList.remove('hz-f'); X.el.classList.remove('mi-nh', 'mi-ks', 'hz-b', 'hz-v'); X.el.style.removeProperty('--qb'); } };
  }
})(window);
