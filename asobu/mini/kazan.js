// かざん アイランド：ふもとの 黒い砂浜から 火口まで、8つの場所を 下から順に のぼる 一本道。前の場所が とけると、先へ 行ける
//  1 黒い砂浜 2 溶岩の川（黒い岩だけ わたれる） 3 4つの名前 4 水で冷やす 5 水にうく石 6 噴火の じゅんばん 7 噴石の道 8 火口
//  溶岩に さわっても 負けは無い。あわに つつまれて、少し手前へ もどるだけ。問いと 教える文は kazan_core.js、溶岩の面は magma.js、共通の部分は shima_base.js
(function (root) {
  'use strict';
  var D = { id: 'kazan', name: 'かざん アイランド', go: '火山《かざん》へ しゅっぱつ！', good: '火山《かざん》の たんけん 大《だい》せいこう！', lead: 'ふもとから、赤《あか》く 光《ひか》る 火口《かこう》まで のぼろう。<b>たねを 8つ 見《み》つけたら クリア！</b><br>溶岩《ようがん》に さわっても、少《すこ》し もどるだけ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。光《ひか》る 柱《はしら》の ほうへ のぼろう',
    load: ['shima'], size: [-22, 22, 27, -74, 56], start: [0, 2, 49.5], far: 62, sky: ['#ff9d6b', '#ffe6cf'], sea: ['#4aa6d8', '#2f7fb8'], isle: isle, leaf: '#8a7f8c',
    //    1 黒い砂 2・3 灰の地面 4・5・6 岩 7・8 草 9・10 石だたみ 11・12 とびらの かべ 13・14 火口の 赤い岩
    pal: ['', '#6b6270', '#8d7f8a', '#968893', '#6d5a62', '#5a4a53', '#4a3d47', '#86c06a', '#93cc77', '#b5a6a4', '#a99a99', '#584a5c', '#64556a', '#7a4040', '#6a3638'] };
  root.Mini.add('kazan', function (X) { D.start = [0, 2, X.w / X.h < 0.8 ? 48.6 : 49.5]; return root.ShimaBase(X, D); });

  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.KazanCore, S = A.S, W = null, p = null, mg = root.Magma(T3, { still: X.still }), ck = null, yk = null, burn = 0, from = null; A.seedPart = A.P[0].seed;
    var SEEDS = { fumoto: [0, 2, 42.5], kuro: [0, 3, 24.3], namae: [0, 7, 11.5], hiyasu: [0, 9, -0.9], karui: [0, 9, -17.5], junban: [0, 13, -30.6], funseki: [0, 16, -45.2], kakou: [0, 16, -60.4] }, XS = X.w / X.h < 0.8 ? [-5.2, -2.5, 2.5, 5.2] : [-6.4, -2.9, 2.9, 6.4], TK = [5, 7, 11.4];
    var ROOF = [[-3, 13, -32.4], [3, 14, -36.5], [-2.6, 15, -41]], ZF = [-43.4, -28.6];   // 屋根の場所・噴石のふる所
    // 足もとの高さ（道の上）
    function H(z) { return z >= 40 ? 2 : z >= 22 ? 3 : z >= 21 ? 4 : z >= 14 ? 5 : z >= 13 ? 6 : z >= 1 ? 7 : z >= 0 ? 8 : z >= -19 ? 9 : z >= -20 ? 10 : z >= -28 ? 11 : z >= -29 ? 12 : z >= -34 ? 13 : z >= -38 ? 14 : z >= -43 ? 15 : 16; }
    var POOL = [[26, 36, 2.55], [2, 10, 6.55], [-16, -8, 8.55, 1], [-66, -51, 15.55]];   // [z0, z1, 面の高さ, 水か]
    function pit(x, z) { return POOL.some(function (q) { return z >= q[0] && z < q[1]; }) && !(z >= -62 && z < -57 && x >= -3 && x < 3); }
    function sect(z) { return [36, 26, 14, 10, 2, -8, -16, -27.5, ZF[0], -51].filter(function (v) { return z < v; }).length; }

    // ---------------- 形（箱を ならべる） ----------------
    var geos = {}; function geo(s) {
      if (geos[s]) return geos[s]; var P = [], N = [], K = [], I = [], c = new T3.Color(), F = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], U = [[[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]]], V = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      s.split(';').forEach(function (t) { var q = t.trim().split(' '), n = q.slice(1).map(Number), o = [n[0], n[1] + n[4] / 2, n[2]], h = [n[3] / 2, n[4] / 2, n[5] / 2]; c.set('#' + q[0]); F.forEach(function (f, i) { var e = P.length / 3; V.forEach(function (v) { for (var a = 0; a < 3; a++) P.push(o[a] + (f[a] + U[i][0][a] * v[0] + U[i][1][a] * v[1]) * h[a]); N.push(f[0], f[1], f[2]); K.push(c.r, c.g, c.b); }); I.push(e, e + 1, e + 2, e, e + 2, e + 3); }); });
      var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); G.setIndex(I); G.computeBoundingSphere(); return geos[s] = A.keep(G);
    }
    function put(w, s, x, y, z, r, k) { var m = new T3.Mesh(geo(s), X.mat), g = new T3.Group(); g.add(m); A.at(g, x, y, z, r, k); w.g.add(g); return g; }
    function block(w, x0, x1, y0, y1, z0, z1, still) { var b = { x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1, dx: 0, dy: 0, dz: 0, still: !!still }; w.box.push(b); return b; }
    function rep(n, f) { var l = []; for (var i = 0; i < n; i++) l.push(f(i)); return l.join(';'); }
    function f2(v) { return v.toFixed(2); }
    var KURO = '3d3542 0 -1 0 2.1 .9 2.1;574c5e 0 -.1 0 2.1 .1 2.1;6a5e72 -.5 0 .4 .7 .03 .5;6a5e72 .5 0 -.5 .6 .03 .6', AKA = 'a8331a 0 -1 0 2.1 .9 2.1;e2501f 0 -.1 0 2.1 .1 2.1;ffb02e -.3 0 .5 1.1 .03 .18;ffb02e .2 0 .1 .18 .03 .9;ffd34d .5 0 -.4 .8 .03 .16;ffb02e -.6 0 -.5 .16 .03 .7';
    var DECK = 'ffffff 0 0 0 1.500 .08 1.500;ffd34a 0 .08 0 1.300 .07 1.300', DAI = 'b5a6a4 0 0 0 2 .5 1.4;d8cbc6 0 .5 0 2.100 .12 1.500';
    // 4つの名前の 見本（台の上に のせる。地面を 切った所・流れ・つぶ・とぶ岩）
    var MIHON = {
      magma: '86c06a 0 1.500 0 1.900 .18 1.200;8a6a4e 0 1.200 0 1.900 .3 1.200;6d5a62 0 0 0 1.900 1.200 1.150;c93a18 0 .15 .05 1.500 .75 1.160;ff8a1e 0 .25 .08 1.200 .5 1.160;ffd34d -.2 .35 .1 .5 .25 1.160',
      yougan: '6d5a62 0 0 -.1 1.900 .4 1.200;6d5a62 -.35 .4 -.1 1.200 .4 1.200;6d5a62 -.6 .8 -.1 .7 .4 1.200;ff8a1e -.6 1.200 .02 .55 .06 .7;ff8a1e -.22 .5 .02 .1 .72 .7;ff8a1e 0 .8 .02 .4 .07 .7;e2501f .28 .1 .02 .1 .75 .7;ff8a1e .6 .4 .02 .7 .08 .8;ffd34d .6 .48 .02 .4 .03 .4',
      hai: 'a9a3ad 0 0 0 1.900 .22 1.200;b9b3bd 0 .22 0 1.300 .18 .9;c6c1ca .1 .4 0 .7 .16 .5;' + rep(16, function (i) { return ['8d8792', 'c6c1ca', '77717d'][i % 3] + ' ' + f2(-0.85 + i * 37 % 18 * 0.1) + ' ' + f2(0.75 + i * 23 % 11 * 0.1) + ' ' + f2(-0.4 + i * 17 % 9 * 0.1) + ' .09 .09 .09'; }),
      seki: '5a4a53 .15 .55 0 .95 .8 .85;6d5a62 .15 .7 0 1.100 .5 1;4a3d47 .3 .5 .1 .6 .95 .6;ff8a1e -.45 1.150 0 .35 .3 .4;ffd34d -.72 1.400 0 .26 .24 .3;ffe89a -.92 1.620 0 .18 .18 .2'
    };
    var ISI = {
      karu: 'ddd6cc 0 0 0 1.100 .75 .9;e8e2d8 0 .1 0 1.200 .5 1;' + rep(18, function (i) { return '9a9288 ' + f2(-0.5 + i % 6 * 0.2) + ' ' + f2(0.14 + Math.floor(i / 6) * 0.17 + i % 2 * 0.05) + ' .47 .1 .1 .08'; }) + ';' + rep(8, function (i) { return '9a9288 ' + f2(-0.4 + i % 4 * 0.26) + ' .72 ' + f2(-0.2 + Math.floor(i / 4) * 0.35) + ' .12 .05 .12'; }),
      koku: '17141d 0 0 0 1 .5 .8;221e2b -.1 .5 0 .7 .3 .6;2f2a3b .05 .8 0 .4 .2 .4;8f9ac0 -.3 .3 .4 .3 .1 .03;c9d3f0 -.1 .55 .31 .34 .07 .03;8f9ac0 .25 .15 .4 .12 .25 .03',
      gen: '544c57 0 0 0 1.150 .7 .95;625966 0 .12 0 1.250 .4 1.050;6f6574 -.1 .7 0 .7 .14 .6;433b47 .3 .2 .5 .3 .2 .06;433b47 -.35 .35 .5 .2 .14 .06',
      kakou: 'e6dcd8 0 0 0 1.150 .8 .95;' + rep(26, function (i) { return ['2f2a33', 'e39a8c', 'ffffff', '9a8f96'][i % 4] + ' ' + f2(-0.5 + i % 7 * 0.165) + ' ' + f2(0.06 + Math.floor(i / 7) * 0.18) + ' .48 .11 .1 .04'; }) + ';' + rep(12, function (i) { return ['2f2a33', 'e39a8c', '9a8f96'][i % 3] + ' ' + f2(-0.4 + i % 4 * 0.26) + ' .8 ' + f2(-0.3 + Math.floor(i / 4) * 0.28) + ' .13 .03 .12'; })
    };
    var TANK = '8a5a34 -.8 0 -.6 .24 1.300 .24;8a5a34 .8 0 -.6 .24 1.300 .24;8a5a34 -.8 0 .6 .24 1.300 .24;8a5a34 .8 0 .6 .24 1.300 .24;8a5a34 0 1.200 0 2.100 .16 1.600;3f8fd8 0 1.360 0 1.900 1.300 1.400;58b7f2 0 1.500 .02 1.940 .5 1.420;ffffff 0 1.600 .72 .5 .3 .04;2b6cb0 0 2.660 0 2 .14 1.500;c9cce0 -1.300 1.500 0 .9 .26 .26;c9cce0 -1.750 1.450 0 .2 .36 .36';
    var DOOR = '6b5570 0 0 0 4 3 .7;8a6f8e 0 0 .04 .16 3 .72;ffb02e -.9 1.500 .36 .5 .5 .06;ffb02e .9 1.500 .36 .5 .5 .06;4a3a4f 0 .5 .36 3.800 .14 .06;4a3a4f 0 2.500 .36 3.800 .14 .06';
    var KOYA = 'a39b97 -2 0 0 .6 3.200 3.400;a39b97 2 0 0 .6 3.200 3.400;8a817d -2 0 1.720 .64 .4 .06;8a817d 2 0 1.720 .64 .4 .06;3fae63 0 .02 0 3.360 .03 3.300;8fd9a6 0 .04 0 2.900 .03 2.840', YANE = 'c9c2bd 0 3.200 0 4.800 .8 3.600;b0a8a4 0 4 0 4.200 .2 3;3fae63 0 3.360 1.810 1.700 .46 .05;ffffff 0 3.500 1.840 1 .18 .03', KARU3 = 'd2cabf 0 -.7 0 3.600 .6 2.640;e8e2d8 0 -.1 0 3.600 .1 2.640;' + rep(20, function (i) { return 'aaa196 ' + f2(-1.6 + i * 37 % 33 * 0.1) + ' 0 ' + f2(-1.1 + i * 23 % 23 * 0.1) + ' .2 .02 .18'; }), IWA = '4a3d47 0 -.6 0 1.100 1.200 1.100;5a4a53 0 -.4 0 1.400 .8 1.200;ff8a1e .2 -.2 .5 .5 .3 .3;ff8a1e -.4 .2 -.3 .3 .3 .5';

    // ---------------- 山 ----------------
    function build(w) {
      mg.clear(); var x, z;
      A.ground(function (x, z) {
        var a = Math.abs(x + 0.5), n = (x * 7 + (z >> 1) * 13 & 7) % 3; if (z > 51) return a < 13 - (z - 51) * 2 ? 1 : 0; if (z >= 40) return a < 9 ? 2 : a < 10 && z < 46 ? 5 : a < 14 ? 1 + (z < 45 ? 1 : 0) : a < 17 ? 1 : 0;
        if (pit(x, z) && a < 9) return 0; var top = (z < -66 ? 21 : H(z - 4) + 3) + n; if (a < 9 && z >= -66) return H(z); if (z < -69) top -= (-69 - z) * 4; if (a > 11) top -= Math.round((a - 11) * 2.2); return Math.max(top, a < 20 && z > -72 ? 1 : 0);
      });
      for (x = -22; x < 22; x++) for (z = -74; z < 56; z++) {
        var h = A.top(x, z), a = Math.abs(x + 0.5); if (h < 2) continue; var hash = Math.floor(Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5) % 1 * 16);
        if (a < 9 && z < 40) { if (a < 2 && hash > 3) A.set(x, h - 1, z, (x + z) & 1 ? 9 : 10); } else if (z > 6 && hash < 9 - (40 - z) / 5) A.set(x, h - 1, z, (x + z) & 1 ? 7 : 8); else if (z < -44) A.set(x, h - 1, z, (x + z) & 1 ? 13 : 14);
        if (z >= 40 && a < 9) A.set(x, h - 1, z, hash < 3 ? 7 : 1);
      }
      A.cube(-3, 2, 15, 15, -62, -58, function (x, y, z) { return (x + z) & 1 ? 13 : 14; });
      [[14, 5], [-28, 11]].forEach(function (q) { A.cube(-9, 8, q[1], q[1] + 2, q[0], q[0], function (x, y) { return x >= -2 && x < 2 ? 0 : (x + y) & 1 ? 11 : 12; }); });
      // 道の外へ 出られないように、両わき・川の手前・とびらの上を 見えない壁で 天井までふさぐ（外の坂を回ると 全部とばせて、もどれなくなる）
      A.wall(-10, -10, 1, -74, 39, 26); A.wall(9, 9, 1, -74, 39, 26); A.wall(-22, -10, 1, 39, 39, 26); A.wall(9, 21, 1, 39, 39, 26); A.wall(-9, 8, 8, 14, 14, 19); A.wall(-9, 8, 14, -28, -28, 13); A.wall(-9, 8, 17, -67, -67, 10);
      POOL.forEach(function (q) { if (!q[3]) mg.pool(w.g, { x0: -9, x1: 9, z0: q[0], z1: q[1], y: q[2] }); });
      var wp = new T3.Mesh(PG, PM); wp.position.set(0, 8.55, -12); w.g.add(wp);
      mg.fall(w.g, { x: -8.96, z: 31, w: 3, y0: 2.5, y1: 6, yaw: Math.PI / 2 }); mg.fall(w.g, { x: 8.96, z: 6, w: 3, y0: 6.5, y1: 10, yaw: -Math.PI / 2 }); mg.fall(w.g, { x: -4.5, z: -65.96, w: 3, y0: 15.5, y1: 21 }); mg.fall(w.g, { x: 5, z: -65.96, w: 4, y0: 15.5, y1: 21 });
      A.clouds(w, { g: geo('fff3e6 0 0 0 6 2 3;fff3e6 1.500 1.200 0 3 1.800 2.500'), m: new T3.Matrix4() }, [[-34, 26, -30], [30, 30, -60], [44, 24, 10], [-46, 22, 30]]);
      // 岩と 草：道の はしだけ
      var kz = []; [[-7.5, 45], [7.2, 47], [-7.4, 38.6], [7.6, 38.4], [-7.6, 23.6], [7.6, 23], [-7.6, 0.4], [7.6, -7], [-7.4, -18], [7.4, -17.4], [-7.6, -47], [7.6, -46.6]].forEach(function (q, i) { var y = A.top(Math.floor(q[0]), Math.floor(q[1])); if (y < 2) return; (i % 3 ? '5a4a53 0 0 0 1.200 .8 1;6d5a62 .2 .8 0 .7 .4 .6' : '6fa858 0 0 0 1.100 .5 .9;86c06a .1 .5 0 .7 .4 .6;ffd34d -.3 .5 .3 .18 .18 .18;ffd34d .4 .9 .1 .18 .18 .18').split(';').forEach(function (t) { var a = t.split(' '); a[1] = f2(+a[1] + q[0]); a[2] = f2(+a[2] + y); a[3] = f2(+a[3] + q[1]); kz.push(a.join(' ')); }); }); w.dim.push(put(w, kz.join(';'), 0, 0, 0));
    }
    var PG = A.keep(new T3.PlaneGeometry(18, 8)), PM = A.keep(new T3.MeshBasicMaterial({ color: '#4fb8e8' })); PG.rotateX(-Math.PI / 2);

    // ---------------- しかけ ----------------
    var BG = A.keep(new T3.CylinderGeometry(0.75, 0.75, 30, 10, 1, true)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', transparent: true, opacity: 0.42, depthWrite: false, side: T3.DoubleSide, fog: false })), CG = A.keep(new T3.ConeGeometry(0.62, 1.1, 4)), CM = A.keep(new T3.MeshBasicMaterial({ color: '#3f78ff', fog: false })), SG = A.keep(new T3.CircleGeometry(1, 20)), SM = A.keep(new T3.MeshBasicMaterial({ color: '#1a1020', transparent: true, opacity: 0.55, depthWrite: false })), cone = null; CG.rotateX(Math.PI); SG.rotateX(-Math.PI / 2);
    var YM = A.keep(X.mat.clone()); YM.transparent = true; YM.opacity = 0.3; YM.depthWrite = false;   // 中に入った時の 屋根：すけて 自分が見える
    var kid = function () { return S.lv === 'k' || S.lv === 'a'; }, wa = root.ShimaWa(A, free);
    function setup(w, q) {
      W = w; p = q; ck = [p.x, p.y, p.z]; burn = 0; w.tm = 0; w.rk = []; w.rt = 2.5; w.fz = 0; w.cool = 0; var Q = w.q; if (!box.isConnected) X.hud.appendChild(box);
      Object.keys(SEEDS).forEach(function (k) { if (!(k === 'namae' && !Q.na.ok || k === 'karui' && !Q.ka.ok || k === 'junban' && Q.ju.n < 4 || k === 'kakou')) seed(k); });
      wa.put(w);
      // 2 黒い岩と 赤い岩
      w.fd = []; w.fb = []; w.st4 = []; Q.kuro.forEach(function (r, i) { for (var j = 0; j < 4; j++) { var ok = r.indexOf(j) >= 0, e = 1.05, x = -2.5 + j * 2.5, z = 34.95 - i * 2.5, b = block(w, x - e, x + e, 2, 3, z - e, z + e), m = put(w, ok ? KURO : AKA, x, 3, z); w.fb.push({ b: b, x: x, z: z }); if (!ok) w.st4.push({ b: b, m: m, t: 0, y: 3 }); } });
      // 3・5・6 の 台
      w.pl = {}; function plates(k, l, y, z, f) { l.forEach(function (id, i) { var g = put(w, DECK, XS[i], y, z), b = wa.on(A.plate(XS[i], y, z, 1.5, 1.5, 0.15, function () { f(id, i); }, g)); b.of = k; b.id = id; w.pl[k + id] = [XS[i], y, z, b]; }); }
      plates('namae', Q.na.o, 5, 17.3, na); Q.na.o.forEach(function (k, i) { put(w, DAI, XS[i], 5, 15.8); put(w, MIHON[k], XS[i], 5.62, 15.8); block(w, XS[i] - 1, XS[i] + 1, 5, 7, 15.1, 16.5); fuda(w, C.NA[k][0], XS[i], 8.6, 15.7, 'namae'); });
      plates('karui', Q.ka.o, 9, -4.2, ka); w.isi = {}; Q.ka.d = Q.ka.d || {}; Q.ka.o.forEach(function (k, i) { put(w, DAI, XS[i], 9, -5.8); block(w, XS[i] - 1, XS[i] + 1, 9, 10.6, -6.5, -5.1); fuda(w, C.RO[k][0], XS[i], 11.9, -5.9, k); w.isi[k] = put(w, ISI[k], XS[i], 9.62, -5.8, 0, 1.15); w.isi[k].visible = !Q.ka.d[k]; });
      plates('junban', Q.ju.o, 11, -24.4, ju); w.bn = {}; Q.ju.o.forEach(function (k, i) { ita(w, k, XS[i]); block(w, XS[i] - 1.25, XS[i] + 1.25, 11, 13.6, -26.2, -25.8); if (k < Q.ju.n) num(w, k, i); });
      w.dr = [door(w, 5, 14.5, Q.na.ok), door(w, 11, -27.5, Q.ju.n > 3)];
      // 4 水の タンクと 冷えた道
      w.tank = put(w, TANK, TK[0], TK[1], TK[2]); block(w, TK[0] - 1, TK[0] + 1, TK[1], TK[1] + 2.8, TK[2] - 0.8, TK[2] + 0.8); A.hit(TK[0], TK[2], 1.8, water, { y: TK[1] }); for (var i = 0; i < Q.hi; i++) michi(i);
      if (Q.ka.ok) ikada();
      // 7 屋根（じょうぶな 建物）
      w.yn = ROOF.map(function (r) { put(w, KOYA, r[0], r[1], r[2]); block(w, r[0] - 2.4, r[0] + 2.4, r[1] + 3.2, r[1] + 4, r[2] - 1.8, r[2] + 1.8); [-2, 2].forEach(function (c) { block(w, r[0] + c - 0.3, r[0] + c + 0.3, r[1], r[1] + 3.2, r[2] - 1.7, r[2] + 1.7); }); return { m: put(w, YANE, r[0], r[1], r[2]).children[0], r: r }; });
      // 8 動く 黒い岩
      var v = 0.9; [[-52.35, 0], [-55.6, 2.4]].forEach(function (q, i) { A.lift(w, { m: { g: geo(KURO.replace(/ 2\.1 /g, ' 2.7 ').replace(/2\.1(;|$)/g, '2.7$1')), m: new T3.Matrix4() }, h: 1.35, r: 1.35, v: v, u: q[1], at: function (u) { return [Math.sin(u) * A.tk.r(2.6, 1.1) * (i ? -1 : 1), 16, q[0]]; } }); });
      w.beam = new T3.Mesh(BG, BM); w.g.add(w.beam, cone = new T3.Mesh(CG, CM)); w.beam.visible = cone.visible = false;
      A.stars(w, [[0, 45.4, 0, 43.8, 2], [0, 41, 0, 37.5, 4], [0, 22.5, 0, 19, 4], [0, 13.5, 0, 12.6, 2], [0, 1.2, 0, 0.4, 2], [0, -18.6, 0, -22, 4], [0, -29.2, -2, -31, 3], [-1, -34.5, 2, -36, 3], [1, -38.5, -2, -40.5, 3], [0, -47, 0, -50, 3]]);
      if (!yk) yk = X.yuka(X.w / X.h < 0.8 ? 3.8 : 4.7, { deep: 1.45 }).put(0, 2.03, 45.6).step(); w.g.add(yk);
    }
    function seed(k, y) { var a = SEEDS[k]; A.seed(k, a[0], a[1] + 0.2, a[2], y); }
    // 名前の札（漢字の上に 小さく よみ）
    function fuda(w, t, x, y, z, k) {
      var ka = C.kana(t), kj = t.replace(/《[^》]*》/g, ''), cv = A.canvas(300, 132), g = cv.getContext('2d'), one = kid() || ka === kj; g.fillStyle = '#fffaf0'; g.strokeStyle = '#4a3a2a'; g.lineWidth = 8; g.beginPath(); if (g.roundRect) g.roundRect(5, 5, 290, 122, 24); else g.rect(5, 5, 290, 122); g.fill(); g.stroke(); g.fillStyle = '#2b2340'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (one) { g.font = '900 56px ' + A.FONT; g.fillText(ka, 150, 70, 270); } else { g.font = '900 36px ' + A.FONT; g.fillText(ka, 150, 34, 270); g.font = '900 56px ' + A.FONT; g.fillText(kj, 150, 88, 270); }
      var s = new T3.Sprite(new T3.SpriteMaterial({ map: A.tex(cv), transparent: true, alphaTest: 0.1 })); s.position.set(x, y, z); s.scale.set(2.6, 1.144, 1); s.visible = false; w.g.add(s); w.fd.push({ s: s, k: k }); return s;
    }
    // 噴火の絵の 板：山を たてに 切った絵
    function ita(w, k, x) {
      var cv = A.canvas(256, 256), g = cv.getContext('2d'); function po(c, l) { g.fillStyle = c; g.beginPath(); l.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); g.fill(); } function ci(c, x, y, r) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillStyle = k === 3 ? '#bfe3f5' : '#ffd9b0'; g.fillRect(0, 0, 256, 256); po('#8a6f66', [[10, 206], [102, 84], [154, 84], [246, 206]]); g.fillStyle = '#6d5550'; g.fillRect(0, 204, 256, 52); g.strokeStyle = '#4a3a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 206); g.lineTo(10, 206); g.lineTo(102, 84); g.moveTo(154, 84); g.lineTo(246, 206); g.lineTo(256, 206); g.stroke();
      g.fillStyle = k === 3 ? '#5a4650' : '#4a3a40'; g.fillRect(114, 84, 28, 124); g.fillStyle = k === 3 ? '#a8331a' : '#ff7a1e'; g.beginPath(); g.ellipse(128, 222, 74, 26, 0, 0, 7); g.fill();
      if (k === 0) { g.fillStyle = '#ff7a1e'; g.fillRect(114, 150, 28, 62); po('#ffffff', [[128, 98], [152, 128], [138, 128], [138, 172], [118, 172], [118, 128], [104, 128]]); g.strokeStyle = '#2b2340'; g.lineWidth = 4; g.stroke(); }
      if (k === 1) { g.fillStyle = '#ff7a1e'; g.fillRect(114, 104, 28, 108); [[121, 196, 8], [136, 180, 9], [122, 160, 10], [135, 140, 11], [122, 122, 11], [134, 108, 9], [92, 222, 11], [160, 224, 12], [128, 226, 10]].forEach(function (q) { ci('#fff3c4', q[0], q[1], q[2]); g.strokeStyle = '#c93a18'; g.lineWidth = 3; g.stroke(); }); }
      if (k === 2) { g.fillStyle = '#ff7a1e'; g.fillRect(114, 80, 28, 132); po('#ff7a1e', [[112, 88], [84, 26], [108, 48], [128, 6], [148, 48], [172, 26], [144, 88]]); po('#ffd34d', [[119, 88], [112, 48], [128, 26], [144, 48], [137, 88]]); [[52, 46, 12], [206, 40, 13], [36, 94, 9], [222, 92, 10]].forEach(function (q) { ci('#4a3d47', q[0], q[1], q[2]); }); }
      if (k === 3) { po('#3d3542', [[98, 80], [158, 80], [186, 120], [226, 196], [200, 200], [168, 140], [150, 96], [108, 96], [92, 122], [70, 118]]); g.fillStyle = '#6a5e72'; [[120, 84, 22, 5], [172, 128, 12, 6], [196, 166, 12, 6]].forEach(function (q) { g.fillRect(q[0], q[1], q[2], q[3]); }); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.lineCap = 'round'; [[110, 58], [130, 50], [150, 58]].forEach(function (q) { g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[0] + 10, q[1] - 14, q[0], q[1] - 28); g.stroke(); }); }
      g.strokeStyle = '#4a3a2a'; g.lineWidth = 12; g.strokeRect(4, 4, 248, 248); put(w, '8a5a34 0 0 -.12 2.660 2.660 .2', x, 11, -26); var f = A.face(w, A.tex(cv), new T3.PlaneGeometry(2.5, 2.5)); f.position.set(x, 12.33, -25.9); w.g.add(f);
    }
    function num(w, k, i) { var s = A.tag(String(k + 1), 1.1, '#ffffff', '#2f9e6e', '#ffffff'); s.position.set(XS[i], 14.4, -25.7); w.g.add(s); }
    function door(w, y, z, open) { var m = put(w, DOOR, 0, y, z), b = block(w, -2, 2, y, y + 3, z - 0.4, z + 0.4), o = { m: m, b: b, y: y }; if (open) { b.off = true; m.visible = false; } return o; }
    function akeru(o) { X.noise(1.1, 0.2, 260); A.anim(1.2, function (u) { o.m.position.y = o.y - 3.1 * u; }, function () { o.m.visible = false; }); o.b.off = true; }

    // ---- 教える文：場所が かわると 土台が消すので、残りの秒を持っておいて 出し直す（声は 1回だけ） ----
    function tell(t, sec) { A.tip(t, sec); W.kt = [t, sec]; }
    function keep(dt) { var k = W.kt; if (!k) return; k[1] -= dt; if (k[1] < 0.6) W.kt = null; else if (!X.$('.mi-tip')) A.tip(k[0], k[1], true); }
    // ---- 答える ----
    function yes(k, t, sm) { var w = W; W.tm = 0; X.snd('get'); [523, 659, 784].forEach(function (f, i) { X.later(function () { X.tone(f, 0.3, 0.12, 'triangle'); }, i * 110); }); X.burst(p.x, p.y + 2, p.z, 34, 6); tell(kid() ? sm : t, 9); return w; }
    function no(k, t, sm, id) { var n = W.no = W.no || {}, f = !n[id]; n[id] = 1; X.tone(330, 0.16, 0.1, 'triangle', 280); if (f) { W.q.miss[k] = (W.q.miss[k] || 0) + 1; A.wrong(k); } W.tm = 0; tell(kid() ? sm : t, 9); }
    function na(k) { var Q = W.q, n = C.NA[k]; if (Q.na.ok) return; Q.seen[k] = 1; if (k !== Q.na.k) return no('namae', 'ここは <b>' + n[0] + '</b>。' + n[2], '<b>' + C.kana(n[0]) + '</b>。' + n[3], 'n' + k); Q.na.ok = 1; X.msg((kid() ? C.kana(n[0]) : n[0]) + '！', 'ok dg', 1.6); yes('namae', n[2], n[3]); akeru(W.dr[0]); seed('namae', true); A.save(); }
    function ka(k) {
      var Q = W.q, n = C.RO[k], m = W.isi[k], w = W, g = [m.position.x, 9.62, -5.8]; if (Q.ka.ok || Q.ka.d[k]) return; Q.ka.d[k] = Q.seen[k] = 1;
      A.anim(1, function (u) { m.position.set(g[0], g[1] + Math.sin(u * Math.PI) * 2.2 - u * (n[4] ? 1.3 : 1.05), g[2] - 3.9 * u); }, function () { for (var i = 0; i < 12; i++) X.dot(g[0], 8.7, -9.7, (Math.random() - 0.5) * 4, 3 + Math.random() * 2, (Math.random() - 0.5) * 4, 0.16, i % 2 ? '#ffffff' : '#9fe0ff', 0.6); X.noise(0.3, 0.16, 900); if (!n[4]) A.anim(0.9, function (u) { m.position.y = 8.57 - u * 2.2; }, function () { m.visible = false; }); else X.later(function () { if (W === w) { m.visible = false; ikada(true); seed('karui', true); } }, 900); });
      if (!n[4]) return no('karui', n[2], n[3], 'k' + k); Q.ka.ok = 1; X.msg(kid() ? 'ういた！' : 'ういた！', 'ok dg', 1.6); yes('karui', n[2], n[3]); A.save();
    }
    function ju(k, i) {
      var Q = W.q.ju; if (k < Q.n || Q.n > 3) return; if (k > Q.n) return no('junban', 'これは もっと 後《あと》。' + (Q.n ? '「' + C.JU[Q.n - 1][0] + '」の すぐ 次《つぎ》は どれかな' : 'はじめは、マグマが まだ 地面《じめん》の 下《した》に いる 絵《え》だよ'), 'これは もっと あと。ひかる はしらの えだよ', 'j' + Q.n + k);
      num(W, k, i); Q.n++; W.tm = 0; W.q.miss.junban = 0; X.tone([523, 587, 659, 784][k], 0.3, 0.14, 'triangle'); X.burst(XS[i], 14, -25.4, 18, 4); A.save(); if (Q.n < 4) { if (X.small) X.later(function () { X.quiet(); X.read(); }, 350); else tell((k + 1) + 'ばんめ、' + C.JU[k][0], 4); return; } yes('junban', C.GOT.junban, C.GOTK.junban); akeru(W.dr[1]); seed('junban', true); A.save();
    }
    // 4 水を かける
    var MI = [[10, 8.5], [8.5, 5.25], [5.25, 2]];   // 1回目を短く：残りを とびこえられないように
    function michi(i, nw) { var q = MI[i], z = (q[0] + q[1]) / 2, l = q[0] - q[1], b = block(W, -2, 2, 6, 7, q[1], q[0], true), m = put(W, '3d3542 0 -1 0 4 .9 2.660;574c5e 0 -.1 0 4 .1 2.660;6a5e72 -1 0 .5 1.100 .03 .7;6a5e72 .9 0 -.4 1.200 .03 .8;4a4152 1.400 0 .7 .5 .03 .4', 0, 7, z); m.scale.z = l / 2.66; if (nw) { b.off = true; A.anim(0.7, function (u) { m.position.y = 6.2 + 0.8 * u; }, function () { b.off = false; }); } }
    function water() {
      var Q = W.q, w = W; if (Q.hi > 2 || W.cool > 0 || A.mode !== 'play') return; W.cool = 1.1; W.idle = 0; var i = Q.hi++, z = (MI[i][0] + MI[i][1]) / 2; X.noise(0.5, 0.2, 1500);
      for (var n = 0; n < 26; n++) (function (n) { X.later(function () { if (W !== w) return; var u = 0.75, x0 = TK[0] - 1.8, y0 = TK[1] + 1.6; X.dot(x0, y0, TK[2], (Math.random() * 2 - 1 - x0) / u, 3.4, (z - TK[2] + Math.random() - 0.5) / u, 0.24, n % 3 ? '#7fd6ff' : '#ffffff', u, 12); }, n * 18); })(n);
      X.later(function () { if (W !== w) return; X.noise(0.9, 0.18, 5200); for (var n = 0; n < 22; n++) X.dot((Math.random() - 0.5) * 4, 7, z + (Math.random() - 0.5) * 2.4, (Math.random() - 0.5), 2 + Math.random() * 2, 0, 0.5, '#ffffff', 1.3, -0.5); michi(i, true); A.save(); if (i === 2) { yes('hiyasu', C.GOT.hiyasu, C.GOTK.hiyasu); } }, 700);
    }
    function ikada(nw) { [0, 1, 2].forEach(function (i) { var z = -8 - (i + 0.5) * 8 / 3, b = block(W, -1.8, 1.8, 8, 9, z - 4 / 3, z + 4 / 3, true), m = put(W, KARU3, 0, 9, z); if (nw) { b.off = true; m.position.y = 7.6; A.anim(0.6 + i * 0.35, function (u) { m.position.y = 7.6 + 1.4 * u; }, function () { b.off = false; }); } }); }

    // ---- 溶岩（と 池）に ふれたら：あわに つつまれて 手前へ ----
    function touch(dt) {
      if (burn) { burn += dt; var u = Math.min(1, burn / 0.95), e = u * u * (3 - 2 * u); p.put(from[0] + (ck[0] - from[0]) * e, from[1] + (ck[1] - from[1]) * e + Math.sin(u * Math.PI) * 2.2, from[2] + (ck[2] - from[2]) * e, 0); for (var i = 0; i < 3; i++) { var g = burn * 14 + i * 2.1; X.dot(p.x + Math.cos(g) * 0.95, p.y + 0.3 + i * 0.55, p.z + Math.sin(g) * 0.95, 0, 0.6, 0, 0.17, i % 2 ? '#fff3a0' : '#ffffff', 0.5, 0); } if (u >= 1) { burn = 0; p.put(ck[0], ck[1] + 0.05, ck[2], 0); X.tone(880, 0.12, 0.1, 'sine', 1300); } return true; }
      var q = mg.hot(p.x, p.y, p.z), wet = p.z < -8 && p.z > -16 && Math.abs(p.x) < 9 && p.y < 8.7 && p.y > 5;
      if (q || wet) { if (q && W.zone === 'kuro' && p.z < 35.9) { W.q.red = (W.q.red || 0) + 1; if (W.q.red > 1) A.wrong('kuro'); } burn = 0.001; A.tk.hit(ck[0], ck[2]); from = [p.x, (q ? q.y : 8.55) + 0.1, p.z]; X.noise(0.5, 0.2, q ? 2600 : 900); for (var n = 0; n < 16; n++) X.dot(p.x, from[1] + 0.2, p.z, (Math.random() - 0.5) * 5, 3 + Math.random() * 3, (Math.random() - 0.5) * 5, 0.18, q ? (n % 2 ? '#ffd34d' : '#ff6a1e') : '#bfeaff', 0.7); if (q && !W.said) { W.said = 1; tell(kid() ? 'あちち！ だいじょうぶ。もう いちど いこう' : 'あちち！ だいじょうぶ、少《すこ》し もどるだけ。もう一度《いちど》 行《い》こう', 5); } return true; }
      if (p.on && !p.ride && A.top(Math.floor(p.x), Math.floor(p.z)) > 1 && [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(function (d) { return A.top(Math.floor(p.x + d[0]), Math.floor(p.z + d[1])) > 1; })) ck = [p.x, p.y, p.z]; return false;
    }
    // 赤い岩の上では とべない（足が しずむ）。とんでいる間に 先に おしても だめ
    function aka() { return W.st4.some(function (o) { return p.ride === o.b || !p.on && p.vy < 0 && p.y < 4.4 && p.x > o.b.x0 && p.x < o.b.x1 && p.z > o.b.z0 && p.z < o.b.z1; }); }
    // ---- 赤い岩：のると ゆっくり しずむ。少しすると もどる ----
    function sink(dt) {
      W.fb.forEach(function (o) { var e = A.tk.r(1.05, 1.26); o.b.x0 = o.x - e; o.b.x1 = o.x + e; o.b.z0 = o.z - e; o.b.z1 = o.z + e; });
      W.st4.forEach(function (o) { var on = p.ride === o.b && p.on; if (on && !o.go) { o.go = 1; o.t = 0; tell(kid() ? 'あかい いわは しずむよ。くろい いわへ！' : '赤《あか》い 岩《いわ》は、まだ 冷《ひ》えて いないから しずむよ', 5); X.tone(300, 0.4, 0.12, 'triangle', 160); } if (!o.go) { o.b.dy = 0; return; } o.t += dt; var y = 3 - Math.max(0, Math.min(1, (o.t - 0.15) / 0.4)) * 0.9; if (o.t > 3) { y = 2.1 + Math.min(1, (o.t - 3) / 0.6) * 0.9; if (o.t > 3.6) { o.go = 0; y = 3; } } o.b.dy = y - o.y; o.y = y; o.b.y1 = y; o.b.y0 = y - 1; o.m.position.y = y; });
    }
    // ---- 7 噴石：かげで 落ちる所を知らせる。ときどき まとめて ふる（屋根の下は 安全） ----
    var RT = { k: 3, a: 2.5, b: 1.9, c: 1.5, d: 1.25 };
    function safe(x, z) { return ROOF.some(function (r) { return Math.abs(x - r[0]) < 2.4 && Math.abs(z - r[2]) < 1.7; }); }
    function rock(x, z) { x = Math.max(-8, Math.min(8, x)); z = Math.max(ZF[0], Math.min(ZF[1] - 0.6, z)); var y = A.top(Math.floor(x), Math.floor(z)), r = safe(x, z), m = put(W, IWA, x, y + 24, z, Math.random() * 6), s = new T3.Mesh(SG, SM); if (r) y = ROOF.filter(function (q) { return Math.abs(z - q[2]) < 1.8; })[0][1] + 4.2; s.position.set(x, y + 0.05, z); s.scale.setScalar(0.1); W.g.add(s); W.rk.push({ m: m, s: s, x: x, y: y, z: z, t: 0, r: r }); }
    function funseki(dt) {
      var inn = p.z < ZF[1] && p.z > ZF[0] && !W.found.funseki; if (inn && A.mode === 'play') {
        W.rt -= dt; var big = S.lv !== 'k'; W.fz += dt; var c = W.fz % 11;
        if (big && c > 6 && c < 8.4) { if (!W.wn) { W.wn = 1; X.noise(1.8, 0.24, 160); X.msg(X.small ? 'みどりの しるしへ！' : 'シェルターの 中《なか》へ！', 'ok dg', 1.7); if (X.small) X.tell('みどりの しるしの なかへ'); } W.rt = Math.max(W.rt, 0.2); }
        else if (big && c >= 8.4) { W.wn = 0; if (W.rt <= 0) { W.rt = 0.16; rock(p.x + (Math.random() - 0.5) * 11, p.z + (Math.random() - 0.5) * 9); if (Math.random() < 0.3) rock(p.x, p.z); } }
        else if (W.rt <= 0) { W.rt = RT[S.lv] || 2; rock(p.x + p.vx * 0.9 + (Math.random() - 0.5) * 2, p.z + p.vz * 0.9 + (Math.random() - 0.5) * 2); }
      }
      var T = A.tk.r(1.6, 2.2); W.rk = W.rk.filter(function (o) {
        o.t += dt; var u = o.t / T; o.s.scale.setScalar(0.3 + 0.9 * Math.min(1, u)); if (u > 0.55) { o.m.position.y = o.y + 0.7 + 22 * (1 - (u - 0.55) / 0.45); o.m.rotation.x += dt * 6; } if (u < 1) return true;
        W.g.remove(o.m, o.s); X.noise(0.18, Math.max(0.03, 0.2 - Math.hypot(o.x - p.x, o.z - p.z) * 0.02), 300); for (var i = 0; i < 9; i++) X.dot(o.x, o.y + 0.3, o.z, (Math.random() - 0.5) * 7, 2 + Math.random() * 3, (Math.random() - 0.5) * 7, 0.22, i % 3 ? '#5a4a53' : '#ff8a1e', 0.6);
        if (!o.r && !safe(p.x, p.z) && Math.hypot(o.x - p.x, o.z - p.z) < 1.35 && Math.abs(o.y - p.y) < 1.8 && !(W.ouch > 0)) { W.ouch = 1; var d = Math.hypot(p.x - o.x, p.z - o.z) || 1; p.hop(6); p.vx = (p.x - o.x) / d * 4; p.vz = 5; X.tone(220, 0.2, 0.14, 'square', 120); } return false;
      }); W.ouch = Math.max(0, (W.ouch || 0) - dt);
    }

    // ---- 8 まん中の岩に のったら、先に さいごの話をして、それから たねを出す（たねを取ると すぐ終わるため） ----
    function itadaki() { if (W.top || W.found.kakou || !p.on || p.ride || p.y < 15.9 || p.z > -57 || p.z < -62) return; W.top = 1; var w = W; X.snd('get'); X.burst(0, 17, -59.5, 30, 6); tell(kid() ? C.GOTK.kakou : C.GOT.kakou, 9); A.save(); X.later(function () { if (W === w) seed('kakou', true); }, X.still ? 1500 : 5000); }
    // ---------------- 画面の札 ----------------
    var box = document.createElement('div'); box.className = 'nh kz'; box.innerHTML = '<div class="nh-q"><div><p></p><small></small></div></div>'; X.el.classList.add('mi-nh', 'mi-ks', 'mi-kz'); var P1 = box.querySelector('p'), P2 = box.querySelector('small'), lastQ = 0;
    function cur() { var z = W.zone; if (z && !W.found[z]) return W.q.l.filter(function (o) { return o.r === z; })[0]; return W.q.l.filter(function (o) { return !W.found[o.r]; })[0] || null; }
    function done(k) { var Q = W.q; return k === 'namae' ? Q.na.ok : k === 'karui' ? Q.ka.ok : k === 'junban' ? Q.ju.n > 3 : k === 'hiyasu' ? Q.hi > 2 : k === 'kakou' ? !!W.top : false; }
    // 光の柱を出すか：答える所では、まちがえた後か しばらく考えた後だけ（小さい子と 答え以外は いつも）
    function hlp(o) { return done(o.k) || ['namae', 'karui', 'junban'].indexOf(o.k) < 0 || kid() || W.q.miss[o.k] > 1 || W.tm > 45 || !W.zone; }
    function goal(o) { var Q = W.q, k = o.k; if (!done(k)) { if (k === 'hiyasu') return TK; var b = k === 'namae' ? 'namae' + Q.na.k : k === 'karui' ? 'karuikaru' : k === 'junban' ? 'junban' + Q.ju.n : ''; if (b) return W.zone ? W.pl[b] : [0, k === 'namae' ? 5 : k === 'karui' ? 9 : 11, k === 'namae' ? 19 : k === 'karui' ? -2 : -22]; } return SEEDS[k]; }
    function lead(o) { if (done(o.k)) return ['光《ひか》る <b>たね</b>を とろう', o.k === 'hiyasu' ? '黒《くろ》い 岩《いわ》の 道《みち》を わたろう' : o.k === 'karui' ? '軽石《かるいし》に のって わたろう' : o.k === 'kakou' ? '火口《かこう》の まん中《なか》に 着《つ》いたよ' : 'とびらが 開《ひら》いたよ'].map(function (s) { return kid() ? C.kana(s) : s; }); return C.lead(o.k, W.q, hlp(o) && W.zone, kid()); }
    function look(o) { var l = lead(o), h = X.F(l[0]), g = X.F(l[1]); if (P1.innerHTML !== h) P1.innerHTML = h; if (P2.innerHTML !== g) P2.innerHTML = g; var qb = box.offsetTop + box.offsetHeight + 8; if (qb !== lastQ) { lastQ = qb; X.el.style.setProperty('--qb', qb + 'px'); } }

    // ---------------- 1コマ ----------------
    function tick(dt, d, pad) {
      W.idle = 0; W.cool = Math.max(0, W.cool - dt); keep(dt); itadaki(); if (aka()) pad.jump = false; if (!W.found.fumoto && p.z < 39.5 && W.seeds.fumoto) A.take('fumoto'); var o = cur(); if (!o) { box.hidden = true; return touch(dt); }
      if (W.last !== o) { var f = W.last; W.tm = 0; W.last = o; if (f && W.found[f.k] && C.GOT[f.k] && ['kuro', 'funseki'].indexOf(f.k) >= 0) tell(kid() ? C.GOTK[f.k] : C.GOT[f.k], 9); else if (X.small) say1(o, 2600); box.classList.remove('nw'); void box.offsetWidth; box.classList.add('nw'); }
      W.tm += dt; look(o); sink(dt); funseki(dt); if (touch(dt)) return true; wa.tick(dt, p, pad, function (b) { return b.of === o.k && !done(o.k) && !(b.of === 'karui' && W.q.ka.d[b.id]) && !(b.of === 'junban' && b.id < W.q.ju.n); }); return false;
    }
    function say1(o, ms) { var w = W; X.later(function () { if (W === w && cur() === o && A.mode === 'play') { X.quiet(); X.read(); } }, ms); }
    function spin(dt, t) {
      var on = A.mode === 'play', o = on ? cur() : null, b = o && hlp(o), at = A.cm && A.cm.at; if (A.mode === 'menu' && at) { at.y = 22; at.z = -14; }   // 山の中が うつらないように、上から見る
      box.hidden = !on || !o; yane(); mg.tick(dt, A.low > 1 ? null : X.dot, on ? p : null); W.beam.visible = cone.visible = !!b; W.fd.forEach(function (f) { f.s.visible = f.k === 'namae' ? W.zone === 'namae' || W.kt && W.last && W.last.k === 'namae' && p.z > 15 : p && p.z < 0.5 && p.z > -20 && !!(W.q.ka.d[f.k] || W.q.ka.ok); });
      if (b) { var a = goal(o), hi = o.k === 'hiyasu' && !done('hiyasu') ? 3.2 : 0; W.beam.position.set(a[0], a[1] + 15, a[2]); BM.opacity = 0.32 + (X.still ? 0 : Math.sin(t * 3) * 0.1); cone.position.set(a[0], a[1] + 3.4 + hi * 0.5 + (X.still ? 0 : Math.sin(t * 4) * 0.3), a[2]); cone.rotation.y = t * 2; }
      if (!X.still && !A.low && Math.random() < dt * 5) X.dot((Math.random() - 0.5) * 10, 22, -70 + Math.random() * 3, 0.5, 2.4, 0, 0.9, Math.random() < 0.5 ? '#a89ca6' : '#c9bfc6', 3.5, -0.1);
    }
    function yane() { W.yn.forEach(function (o) { var a = p && Math.abs(p.x - o.r[0]) < 3.6 && p.z < o.r[2] + 2 && p.z > o.r[2] - 6; o.m.material = a ? YM : X.mat; }); }
    function free() { return !!(W && !A.busy && !wa.yomu() && !(p.ride && p.ride.f) && !p.ride && !burn && !(W.zone === 'funseki' && !W.found.funseki && !safe(p.x, p.z)) && !(W.rk && W.rk.length)); }   // 「問題の間」（js/aida.js）が問題を出してよい時か。説明を読んでいる間・答えの台の上・たねが出る前は 出さない。マグマの上の岩・ふん石の中も 出さない
    function hand() { if (W.zone === 'hiyasu' && !done('hiyasu') && Math.hypot(p.x - TK[0], p.z - TK[2]) < 3.2) { var e = X.el.querySelector('.ar-a'); return e ? { k: 'atk', el: e, say: '青《あお》い ボタンで たたこう' } : null; } return W.zone === 'kakou' ? undefined : null; }
    function say() { var o = cur(); if (!o) return 'ぜんぶ みつけた！'; var l = lead(o); return (l[0] + '。' + l[1] + '。').replace(/<[^>]*>/g, '').replace('？。', '？ '); }
    function Z(z0, z1, pitch, dist, x) { return { in: function () { return p.z < z1 && p.z > z0; }, aim: Object.assign({ yaw: 0, pitch: pitch, dist: dist }, x || {}) }; }
    var zones = { kuro: Z(25.6, 38.5, 0.72, 9.5), namae: Z(15, 21.8, 0.42, 9.5, { nar: 2 }), hiyasu: Z(1.6, 12.9, 0.55, 10), karui: Z(-16, 0, 0.42, 9.5, { nar: 2 }), junban: Z(-27, -20.2, 0.42, 9.5, { nar: 2 }), funseki: Z(ZF[0], ZF[1], 0.62, 10.5), kakou: Z(-63, -49, 0.62, 10.5) };
    // 宝箱を置かない所：溶岩や とびらの 向こう・答える台の まわり・噴石の道・道の まん中
    function off(x, z) { return sect(z) !== sect(p.z) || Math.abs(x) > 6.8 || z > 14 && z < 19.5 || z < -2.6 && z > -9 || z < -22 && z > ZF[0] || Math.abs(x) < 2.2; }
    return { ids: C.ID, puz: C.PUZ, gen: C.make, build: build, setup: setup, zones: zones, guide: function () { return ''; }, go: {}, tick: tick, spin: spin, free: free, hand: hand, say: say, cur: cur, goal: goal, done: done, off: off, spot: function () { return p.z < ZF[0] - 0.6 && p.z > -50 && p.on && W.found.funseki ? [-4.8, -46] : null; }, foes: [{ id: 'n1', k: 'netutu', x: -4, z: 43, r: 2.5, big: 1 }, { id: 'n2', k: 'netutu', x: -5, z: -18, r: 1.6 }, { id: 'n3', k: 'netutu', x: 5, z: -48, r: 2 }], C: C, XS: XS, mg: mg, end: function () { mg.free(); X.el.classList.remove('mi-nh', 'mi-ks', 'mi-kz'); X.el.style.removeProperty('--qb'); } };
  }
})(window);
