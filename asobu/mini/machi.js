// ちずきごう タウン：小3の社会の地図記号。町を歩いて、札の記号に合う 建物や土地の台へ 跳びのって答える。のった所は、町の地図に記号が書きこまれて、地図ができていく
//  中身（記号の形・由来・お題）は machi_core.js、島の共通の部分は shima_base.js。形は ぜんぶ箱。画面の奥（はじめの向き）が北
(function (root) {
  'use strict';
  var D = { id: 'machi', name: 'ちずきごう タウン', go: '町《まち》の 地図《ちず》を つくろう！', good: '町《まち》の 地図《ちず》づくり 大《だい》せいこう！', lead: '町《まち》を 歩《ある》いて、地図記号《ちずきごう》に 合《あ》う 場所《ばしょ》を 見《み》つけよう。<br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。ここだと 思《おも》ったら、右《みぎ》の オレンジで 台《だい》に とびのろう',
    load: ['shima'], size: [-36, 37, 12, -27, 30], start: [0.5, 2, 22.5], far: 46, sky: ['#5bbcf4', '#dff5ff'], sea: ['#46b4ea', '#2f97d8'], isle: isle,
    //    1 砂 2・3 草 4・5・6 土 7・8 道 9 橋 10 田の水 11 田の土 12・13 畑の土 14・15 石垣 16・17 広場 18 校庭
    pal: ['', '#f0deb0', '#93d67a', '#a2dd88', '#a9764c', '#8f603c', '#7a5033', '#c6c2cf', '#bab6c5', '#b98552', '#8fcdea', '#b08a5c', '#a9764c', '#96653e', '#b3afa9', '#9c9892', '#f3ddbb', '#f9ead0', '#ecd6a2'] };
  root.Mini.add('machi', function (X) { D.start = X.w / X.h < 0.8 ? [0.5, 2, 21.6] : [0.5, 2, 22.5]; return root.ShimaBase(X, D); });

  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.MachiCore, S = A.S, W = null, p = null, ID = C.R.map(function (r) { return r[0]; }), PUZ = {}, KS = Object.keys(C.P); ID.forEach(function (k) { PUZ[k] = 1; }); A.seedPart = A.P[0].seed;
    // 区画の まん中 [x, z]（9ごと）。似た記号は となりや 近くに置いて、見くらべられるように
    var AT = { sin: [-27, -18], siro: [-18, -18], take: [-9, -18], tera: [0, -18], jin: [9, -18], onsen: [18, -18], hatu: [27, -18], kouyou: [-27, -9], rou: [-18, -9], kou: [0, -9], haku: [9, -9], kaju: [18, -9], fuu: [27, -9], are: [-27, 0], hatake: [-18, 0], kei: [-9, 0], shi: [0, 0], byou: [9, 0], cha: [18, 0], tou: [27, 0], ta: [-27, 9], shou: [-9, 9], kban: [0, 9], tosho: [9, 9], minato: [27, 9], yuu: [9, 18], shobo: [18, 18] };
    var IE = [[-9, -9], [-18, 9], [18, 9], [-18, 18]], HIRA = { ta: 1, hatake: 1, cha: 1, are: 1, kaju: 1 };   // 家の区画・歩いて通れる畑
    function hy(z) { return z < -15 ? 4 : z < -6 ? 3 : 2; }
    function pos(k) { return [AT[k][0] + 0.5, hy(AT[k][1]), AT[k][1] + 2.1]; }
    function road(v, l) { return l.some(function (c) { return v >= c - 1.5 && v < c + 1.5; }); }
    function rx(x) { return road(x, [-22.5, -13.5, -4.5, 4.5, 22.5]); } function rz(z) { return road(z, [-13.5, -4.5, 4.5, 13.5, 22.5]); } function kawa(x) { return x >= 12 && x < 15; }

    // ---------------- 形 ----------------
    var geos = {}; function geo(s) {
      if (geos[s]) return geos[s]; var P = [], N = [], K = [], I = [], c = new T3.Color(), F = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], U = [[[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]]], V = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      s.split(';').forEach(function (t) { var q = t.trim().split(' '), n = q.slice(1).map(Number), o = [n[0], n[1] + n[4] / 2, n[2]], h = [n[3] / 2, n[4] / 2, n[5] / 2]; c.set('#' + q[0]); F.forEach(function (f, i) { var e = P.length / 3; V.forEach(function (v) { for (var a = 0; a < 3; a++) P.push(o[a] + (f[a] + U[i][0][a] * v[0] + U[i][1][a] * v[1]) * h[a]); N.push(f[0], f[1], f[2]); K.push(c.r, c.g, c.b); }); I.push(e, e + 1, e + 2, e, e + 2, e + 3); }); });
      var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); G.setIndex(I); G.computeBoundingSphere(); return geos[s] = A.keep(G);
    }
    function put(w, s, x, y, z, r, k) { var m = new T3.Mesh(geo(s), X.mat), g = new T3.Group(); g.add(m); A.at(g, x, y, z, r, k); w.g.add(g); return g; }
    function block(w, x0, x1, y0, y1, z0, z1) { w.box.push({ x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1, dx: 0, dy: 0, dz: 0 }); }
    // 箱の文字を作る小道具：窓の列・山の屋根・木
    function rep(n, f) { var l = []; for (var i = 0; i < n; i++) l.push(f(i)); return l.join(';'); }
    function mado(n, w, y, z, c, s, h) { return rep(n, function (i) { return (c || '8fd0f0') + ' ' + ((i - (n - 1) / 2) * w / n).toFixed(2) + ' ' + y + ' ' + z + ' ' + (s || w / n * 0.62).toFixed(2) + ' ' + (h || 0.6) + ' .08'; }); }
    function yane(c, y, w, d, n, h) { return rep(n, function (i) { return c + ' 0 ' + (y + i * h).toFixed(2) + ' 0 ' + (w * (1 - i / n * 0.35)).toFixed(2) + ' ' + h + ' ' + (d * (1 - i / n)).toFixed(2); }); }
    function ki(x, z, s, c, c2) { return '8a5a34 ' + x + ' 0 ' + z + ' ' + 0.34 * s + ' ' + 1.1 * s + ' ' + 0.34 * s + ';' + c + ' ' + x + ' ' + 0.9 * s + ' ' + z + ' ' + 1.7 * s + ' ' + 1.1 * s + ' ' + 1.6 * s + ';' + (c2 || c) + ' ' + x + ' ' + 1.9 * s + ' ' + z + ' ' + 1.1 * s + ' ' + 0.6 * s + ' ' + 1.1 * s; }
    function sugi(x, z, s) { return '7a4d2c ' + x + ' 0 ' + z + ' .3 .8 .3;' + rep(4, function (i) { return (i & 1 ? '2f7d4a' : '27693e') + ' ' + x + ' ' + (0.6 + i * 0.85 * s).toFixed(2) + ' ' + z + ' ' + (1.55 - i * 0.36).toFixed(2) + ' ' + (0.85 * s).toFixed(2) + ' ' + (1.55 - i * 0.36).toFixed(2); }); }
    var CAR = '2b2340 -.62 0 0 .4 .4 1.02;2b2340 .62 0 0 .4 .4 1.02;';
    var FORM = {
      shou: ['f7edd6 0 0 0 5.8 2.9 2.4;e8d9b8 0 2.9 0 6 .2 2.6;f7edd6 0 3.1 0 1.5 1.1 1.8;d9563f 0 4.2 0 1.8 .25 2.1;ffffff 0 3.25 .92 .85 .85 .08;2b2340 0 3.62 .98 .08 .3 .04;2b2340 .1 3.62 .98 .26 .08 .04;' + mado(6, 5.6, 1.75, 1.22) + ';' + mado(4, 5.6, 0.5, 1.22, '8fd0f0', 0.75).replace('8fd0f0 0.70', '8fd0f0 1.05').replace('8fd0f0 -0.70', '8fd0f0 -1.05') + ';7a5a3a 0 0 1.22 .9 1.2 .1', 3.1, 4.6],
      kou: ['c9d3e2 0 0 0 5.8 4.3 2.4;8d9ab3 0 4.3 0 6 .2 2.6;8d9ab3 -2 4.5 -.3 1.2 .6 1;' + mado(6, 5.6, 0.45, 1.22, '5f92c8') + ';' + mado(6, 5.6, 1.45, 1.22, '5f92c8') + ';' + mado(6, 5.6, 2.45, 1.22, '5f92c8') + ';' + mado(6, 5.6, 3.45, 1.22, '5f92c8') + ';f4f6fb 0 0 1.5 1.5 1.3 .7;47526b 0 0 1.88 1 1 .06', 4.5, 5.2],
      kei: ['e9e6e0 0 0 0 5.4 3.6 2.4;6d7488 0 3.6 0 5.6 .2 2.6;' + mado(5, 5.2, 1.45, 1.22, '6fa3d0') + ';' + mado(5, 5.2, 2.55, 1.22, '6fa3d0') + ';6d7488 0 0 1.45 1.700 1.200 .6;8fd0f0 0 0 1.78 1.100 .95 .06;ffcf3a 0 2.4 1.3 .7 .7 .1;ffffff 1.9 .3 1.75 1.500 .4 .75;2b2b33 1.9 .1 1.75 1.520 .24 .77;8fd0f0 1.85 .7 1.75 .8 .32 .65;e0453c 1.9 1.02 1.75 .5 .14 .3', 3.8, 4.4],
      kban: ['f1f1f1 0 0 0 2.6 2.100 2.2;4d6fa8 0 2.100 0 2.900 .35 2.6;e0453c 0 2.1 1.35 .42 .42 .3;8fd0f0 -.55 .15 1.12 .9 1.35 .08;47526b .62 .15 1.12 .8 1.45 .08;ffcf3a 0 1.62 1.12 .3 .3 .08;d9563f 1.75 0 .8 .1 1.3 .1;ffffff 1.75 1 .8 .7 .55 .12', 2.4, 3.2],
      shobo: ['f3efe8 0 0 0 5.6 2.900 2.2;d9382f 0 2.4 0 5.700 .5 2.3;f3efe8 2.1 2.900 -.2 1.100 2.4 1.1;d9382f 2.1 5.300 -.2 1.4 .3 1.4;4d5566 -1.750 0 1.12 1.700 1.900 .08;4d5566 .2 0 1.12 1.700 1.900 .08;e0342b -1.750 .3 1.6 1.300 .95 1.5;8fd0f0 -1.750 .75 2.36 1.050 .42 .06;2b2b33 -1.750 0 1.7 1.340 .34 1.2;ffffff -1.750 1.300 1.5 .26 .14 1.4;ffd23d -1.750 1.25 2.1 .5 .2 .2;8fd0f0 2.1 .9 1.12 .8 .9 .08', 3, 5.2],
      shi: ['e8dcc6 0 0 0 5.800 2.4 2.4;e8dcc6 0 2.4 0 3 2.300 2;b0875a 0 4.700 0 3.200 .2 2.2;b0875a 0 2.4 0 6 .16 2.600;' + mado(8, 5.7, 0.35, 1.22, '7fb7da') + ';' + mado(8, 5.7, 1.4, 1.22, '7fb7da') + ';' + mado(4, 2.8, 2.75, 1.02, '7fb7da') + ';' + mado(4, 2.8, 3.65, 1.02, '7fb7da') + ';fff8e6 0 0 1.5 1.700 1.200 .7;6b4a30 0 0 1.88 1.1 .95 .06;ffffff 0 4.900 0 .1 1.600 .1;58b7f2 .5 5.8 0 .9 .6 .06', 4.8, 6],
      yuu: ['fff6e8 0 0 0 4.400 2.300 2.200;e0342b 0 1.750 1.05 4.500 .4 .2;e0342b 0 2.300 0 4.600 .3 2.4;8fd0f0 -1.250 .4 1.12 1.300 1.100 .08;8fd0f0 1.250 .4 1.12 1.300 1.100 .08;7a5a3a 0 0 1.12 .8 1.500 .08;e0342b 2.300 0 1.700 .6 .95 .55;c22a22 2.300 .95 1.700 .7 .14 .65;2b2340 2.300 .68 1.99 .38 .08 .04;ffffff 2.300 .32 1.99 .34 .24 .04', 2.6, 3.4],
      byou: ['ffffff 0 0 0 5.600 3.900 2.4;b7dfe8 0 3.900 0 5.800 .2 2.600;' + mado(5, 5.4, 1.35, 1.22, '9fd6ea') + ';' + mado(5, 5.4, 2.2, 1.22, '9fd6ea') + ';' + mado(5, 5.4, 0.4, 1.22, '9fd6ea') + ';b7dfe8 0 0 1.5 1.600 1.200 .7;5f8fa8 0 0 1.88 1 .95 .06;2f9e6e 0 3.050 1.25 .26 .8 .1;2f9e6e 0 3.320 1.25 .8 .26 .1;ffffff -1.95 .25 1.8 1.500 .85 .75;8fd0f0 -2.45 .6 1.8 .4 .4 .77;2f9e6e -1.6 .55 2.2 .4 .14 .04;2f9e6e -1.6 .42 2.2 .14 .4 .04;2b2b33 -1.95 0 1.8 1.2 .28 .78', 4.1, 4.8],
      tosho: ['d9a676 0 0 0 5.400 2.600 2.4;8a5a3a 0 2.600 0 5.700 .3 2.700;f7ead2 0 .3 1.18 4.900 1.700 .1;' + rep(14, function (i) { return ['e0453c', '3f78d8', 'ffc93d', '3fae63', '7d4fc0', 'f08a3a', '58b7f2'][i * 3 % 7] + ' ' + (-2.2 + i * 0.34 + (i > 6 ? 0.55 : -0.4) * 0.55).toFixed(2) + ' .45 1.27 .26 ' + (0.75 + i * 5 % 4 * 0.16).toFixed(2) + ' .1'; }) + ';6b4a30 0 0 1.27 .8 1.500 .12;ffffff -.42 3 .4 .9 .12 .95;ffffff .42 3 .4 .9 .12 .95;3f78d8 0 2.95 .4 1.900 .1 1.1', 2.9, 3.8],
      haku: ['f1e9da 0 0 0 5.600 .4 2.700;e4dac6 0 .4 -.3 5 2.300 1.800;' + rep(5, function (i) { return 'fffaf0 ' + (-2.3 + i * 1.15).toFixed(2) + ' .4 .95 .5 2.300 .5'; }) + ';f1e9da 0 2.700 0 5.700 .4 2.700;e4dac6 0 3.100 .1 4.600 .35 2.4;f1e9da 0 3.450 .1 3.200 .35 2.4;e4dac6 0 3.800 .1 1.700 .3 2.4;6b4a30 0 .4 .62 .9 1.500 .06', 3.9, 4.6],
      rou: ['f8dfc0 0 0 0 5.200 2.200 2.2;c9764f 0 2.200 0 5.500 .3 2.700;c9764f 0 2.500 0 4.600 .3 2;c9764f 0 2.800 0 3.600 .3 1.2;' + mado(4, 5, 0.65, 1.12, '9fd6ea', 0.8, 0.8).replace('9fd6ea -0.63', '9fd6ea -1.00').replace('9fd6ea 0.63', '9fd6ea 1.00') + ';7a5a3a 0 0 1.12 .8 1.500 .08;8a5a34 -1.500 .4 1.9 1.500 .12 .45;8a5a34 -2.100 0 1.9 .12 .4 .4;8a5a34 -.900 0 1.9 .12 .4 .4;f3c9a5 -1.75 1.100 1.8 .34 .34 .34;ffffff -1.75 1.400 1.76 .38 .14 .38;8a7ac0 -1.75 .5 1.8 .42 .6 .36;f3c9a5 -1.2 1.100 1.8 .34 .34 .34;ffffff -1.2 1.400 1.76 .38 .14 .38;d98aa8 -1.2 .5 1.8 .42 .6 .36;8a5a34 -.85 0 2.2 .07 .85 .07', 3.1, 3.9],
      jin: ['8a5a34 0 0 -.4 3.200 .5 1.900;f6e7cf 0 .5 -.5 2.400 1.300 1.300;8a5a34 -1.200 .5 .3 .2 1.400 .2;8a5a34 1.200 .5 .3 .2 1.400 .2;4f7a6a 0 1.850 -.4 3.900 .28 2.300;4f7a6a 0 2.130 -.4 3.100 .28 1.500;4f7a6a 0 2.410 -.4 2.400 .24 .7;6b4a30 0 .5 .17 .9 1 .06;f3dfa8 0 1.500 .35 1.8 .2 .2;d8322a -1.500 0 2.1 .3 3 .3;d8322a 1.500 0 2.1 .3 3 .3;d8322a 0 2.250 2.1 3 .26 .24;d8322a 0 2.950 2.1 4.200 .3 .36;2b2b33 0 3.250 2.1 4.500 .16 .46', 3.4, 4.6],
      tera: ['b0875a 0 0 0 5 .45 2.500;f3ead8 0 .45 0 4 1.500 1.700;' + rep(4, function (i) { return '7a4a2a ' + (-2 + i * 1.333).toFixed(2) + ' .45 .95 .24 1.500 .24'; }) + ';6b4a30 0 .45 .88 1 1.250 .08;5a6478 0 1.950 0 5.800 .34 3;4d5669 0 2.290 0 5 .34 2.300;5a6478 0 2.630 0 4.200 .34 1.600;4d5669 0 2.970 0 3.600 .34 .9;e8c24a -1.700 3.300 0 .3 .3 .4;e8c24a 1.700 3.300 0 .3 .3 .4;8d8a86 2.6 0 1.9 .5 .9 .5;b3afa9 2.6 .9 1.9 .8 .2 .8', 3.3, 4.2],
      siro: ['b3afa9 0 0 0 5.600 1 2.700;a19d97 0 1 0 5.100 .9 2.300;b3afa9 0 1.900 0 4.700 .6 1.900;' + rep(9, function (i) { return ['8f8b85', 'c4c0ba', 'a8a39c'][i % 3] + ' ' + (-2.4 + i * 0.6).toFixed(2) + ' ' + (0.15 + i * 7 % 3 * 0.24).toFixed(2) + ' 1.36 .42 .34 .06'; }) + ';' + rep(7, function (i) { return ['c4c0ba', '8f8b85'][i % 2] + ' ' + (-2 + i * 0.66).toFixed(2) + ' ' + (1.2 + i % 2 * 0.25).toFixed(2) + ' 1.16 .42 .3 .06'; }) + ';93d67a 0 2.500 0 4.700 .1 1.900;8a5a34 -1.4 2.6 0 .3 .9 .3;ffc0d6 -1.4 3.300 0 1.700 .9 1.500;ffd9e6 -1.4 4.100 0 1 .5 .9', 2.6, 4.6],
      onsen: ['c9905a 0 0 -.4 5 1.900 1.600;5f4a5c 0 1.900 -.4 5.400 .3 2.200;5f4a5c 0 2.200 -.4 4.400 .3 1.500;5f4a5c 0 2.500 -.4 3.400 .25 .8;4a63b8 0 .75 .5 1.700 .95 .08;ffffff -.42 1.1 .56 .3 .3 .04;ffffff .42 1.1 .56 .3 .3 .04;9c9892 -1.9 0 1.7 1.7 .5 1.500;7fd6e8 -1.9 .4 1.7 1.300 .16 1.1;9c9892 1.9 0 1.7 1.7 .5 1.500;7fd6e8 1.9 .4 1.7 1.300 .16 1.1', 2.8, 3.8],
      hatu: ['b9c0cc -.4 0 0 4.200 2.500 2.4;8f98a8 -.4 2.500 0 4.400 .2 2.600;' + mado(4, 4, 1.4, 1.22, 'ffd98a').split(';').map(function (s) { var q = s.split(' '); q[1] = (+q[1] - 0.4).toFixed(2); return q.join(' '); }).join(';') + ';e9edf3 -1.6 2.700 -.3 .8 3 .8;e0453c -1.6 4.700 -.3 .84 .5 .84;e9edf3 -.2 2.700 -.3 .8 2.600 .8;e0453c -.2 4.300 -.3 .84 .5 .84;ffd23d .9 .3 1.24 .8 1 .06;2b2340 1 .85 1.28 .18 .36 .04;2b2340 .85 .75 1.28 .36 .16 .04;2b2340 .78 .45 1.28 .18 .36 .04;' + rep(3, function (i) { return '7f8796 2.4 ' + i * 1.4 + ' 0 ' + (0.7 - i * 0.16).toFixed(2) + ' 1.4 ' + (0.7 - i * 0.16).toFixed(2) + ';7f8796 2.4 ' + (2.2 + i * 0.8) + ' 0 1.7 .1 .1'; }), 2.7, 6],
      fuu: ['e9edf3 0 0 0 .9 .4 .9;ffffff 0 .4 0 .5 4.800 .5;e4e9f0 0 5.100 .1 .6 .6 1.100', 5.6, 7.6],
      tou: ['9c9892 0 0 0 3.200 .5 2.800;ffffff 0 .5 0 1.900 1.500 1.900;e0453c 0 2 0 1.720 .8 1.720;ffffff 0 2.800 0 1.560 .9 1.560;e0453c 0 3.700 0 1.400 .5 1.400;6d7488 0 4.200 0 2 .16 2;fff3a0 0 4.360 0 1 .8 1;e0453c 0 5.160 0 1.400 .3 1.400;e0453c 0 5.460 0 .7 .3 .7;6b4a30 0 .5 .96 .6 1 .06', 5.4, 6.4],
      minato: ['3f6fb8 0 .1 .1 5.200 .9 1.700;3f6fb8 2.800 .4 .1 .8 .6 1.1;d8322a 0 0 .1 5 .2 1.6;ffffff 0 1 .1 5.300 .16 1.800;ffffff -1.300 1.160 .1 1.700 1.100 1.2;8fd0f0 -.42 1.600 .1 .06 .4 1;8fd0f0 -1.300 1.600 .72 1.300 .4 .06;f08a3a -1.500 2.260 .1 .6 .9 .6;2b2340 -1.500 3.100 .1 .62 .2 .62;f08a3a .7 1.160 .1 .9 .7 1.1;3fae63 1.700 1.160 .1 .9 .7 1.1;e0453c .7 1.860 .1 .9 .6 1.1', 3, 4.2]
    };
    // 森・畑：区画いっぱいに 生えている物
    function many(a, f) { return a.map(function (q, i) { return f(q[0], q[1], i); }).join(';'); }
    var GRID = [[-2.1, -1], [-0.7, 0.2], [0.8, -0.9], [2.1, 0.1], [-2.2, 0.9], [0.9, 0.9]];
    FORM.sin = [many(GRID.slice(0, 4).concat([[-2.2, 0.9]]), function (x, z, i) { return sugi(x, z, 1 + i % 3 * 0.12); }), 4, 5];
    FORM.kouyou = [many([[-1.9, -0.6], [0.1, -0.2], [2, -0.7]], function (x, z, i) { return ki(x, z, 1.2 + i % 2 * 0.12, ['5fb04a', '74c25a', '6bb850'][i], ['7fcf62', '8fdc72', '86d468'][i]); }), 3, 4.4];
    FORM.take = [rep(17, function (i) { var x = (-2.5 + i % 6 * 1 + (i * 7 % 3) * 0.12).toFixed(2), z = (-1.1 + Math.floor(i / 6) * 0.95 + i % 2 * 0.3).toFixed(2), h = 3.300 + i * 5 % 4 * 0.35; return '7fbf4a ' + x + ' 0 ' + z + ' .2 ' + h + ' .2;5a9a34 ' + x + ' ' + h * 0.33 + ' ' + z + ' .25 .08 .25;5a9a34 ' + x + ' ' + h * 0.62 + ' ' + z + ' .25 .08 .25;9bd45f ' + x + ' ' + (h - 0.7) + ' ' + z + ' .85 .35 .5;8ac850 ' + x + ' ' + (h - 0.2) + ' ' + z + ' .5 .3 .7'; }), 4, 5];
    FORM.kaju = [many([[-2, -0.7], [0, -0.7], [2, -0.7]], function (x, z, i) { return ki(x, z, 1.05, '6fbf55', '84cf68') + ';' + many([[-0.6, 0.86], [0.1, 0.9], [0.6, 0.86], [-0.2, 0.9]], function (a, b, j) { return (i === 1 ? 'f0d060 ' : 'e8352c ') + (x + a) + ' ' + (1.15 + j % 2 * 0.45) + ' ' + (z + b) + ' .32 .32 .3'; }); }) + ';c98a4b -1 0 .95 .8 .45 .5;e8352c -1.15 .4 .95 .28 .2 .28;e8352c -.85 .4 .95 .28 .2 .28', 3, 4.2];
    // 田：左半分は みのった稲、右半分は かり取った後（2本ずつの切りかぶ＝記号の形）
    FORM.ta = [rep(20, function (i) { return 'e9c24a ' + (-2.6 + i % 5 * 0.55).toFixed(2) + ' 0 ' + (-1.2 + Math.floor(i / 5) * 0.75).toFixed(2) + ' .3 .75 .3;f6dc7a ' + (-2.5 + i % 5 * 0.55).toFixed(2) + ' .7 ' + (-1.15 + Math.floor(i / 5) * 0.75).toFixed(2) + ' .34 .2 .24'; }) + ';' + rep(9, function (i) { var x = 0.85 + i % 3 * 0.85, z = (-1.1 + Math.floor(i / 3) * 1).toFixed(2); return 'd8b45a ' + (x - 0.13).toFixed(2) + ' 0 ' + z + ' .12 .42 .12;d8b45a ' + (x + 0.13).toFixed(2) + ' 0 ' + z + ' .12 .42 .12'; }), 0, 2.6];
    // 畑：うねと ふた葉。手前の列に キャベツと ニンジン
    FORM.hatake = [rep(3, function (r) { return '7f5535 0 0 ' + (-1.1 + r * 1.05).toFixed(2) + ' 5.600 .22 .6;' + rep(6, function (i) { var x = -2.3 + i * 0.92, z = (-1.1 + r * 1.05).toFixed(2); return r === 1 ? 'a9dc6c ' + x.toFixed(2) + ' .2 ' + z + ' .55 .4 .5;c6ec92 ' + x.toFixed(2) + ' .55 ' + z + ' .34 .14 .3' : '4f9e3a ' + x.toFixed(2) + ' .2 ' + z + ' .1 .3 .1;6fc84e ' + (x - 0.2).toFixed(2) + ' .45 ' + z + ' .34 .14 .24;6fc84e ' + (x + 0.2).toFixed(2) + ' .45 ' + z + ' .34 .14 .24'; }); }), 0, 2.4];
    FORM.cha = [rep(3, function (r) { var z = (-1.15 + r * 1.05).toFixed(2); return '2f7d3a 0 0 ' + z + ' 5.700 .55 .72;3f9648 0 .5 ' + z + ' 5.500 .2 .52;' + rep(8, function (i) { return '8fd65a ' + (-2.4 + i * 0.68).toFixed(2) + ' .68 ' + z + ' .3 .08 .3'; }); }), 0, 2.4];
    FORM.are = [rep(22, function (i) { var x = (-2.6 + i * 37 % 53 * 0.1).toFixed(2), z = (-1.3 + i * 23 % 27 * 0.1).toFixed(2), h = 0.5 + i * 7 % 5 * 0.14; return (i % 3 ? 'b9b45a ' : '9aa84a ') + x + ' 0 ' + z + ' .09 ' + h + ' .09;' + (i % 3 ? 'cfc76e ' : 'b9b45a ') + (+x + 0.16) + ' 0 ' + z + ' .08 ' + h * 0.7 + ' .08;' + 'b9b45a ' + (+x - 0.16) + ' 0 ' + z + ' .08 ' + h * 0.6 + ' .08'; }) + ';a8a39c 1.900 0 -.6 .8 .5 .6;b8b3ac -1.300 0 .6 .5 .3 .4', 0, 2.4];
    var FAN = 'e4e9f0 0 -.25 0 .5 .5 .3', HANE = 'ffffff 0 .2 0 .34 2.300 .1;f0a0a0 0 2.200 0 .3 .3 .1', DECK = 'ffffff 0 0 0 1.340 .08 1.340;ffd34a 0 .08 0 1.160 .07 1.160';
    function ie(c, r) { return c + ' 0 0 0 2.2 1.5 1.9;' + yane(r, 1.5, 2.7, 2.4, 3, 0.28) + ';7a5a3a -.4 0 .97 .55 1 .06;8fd0f0 .55 .5 .97 .6 .55 .06'; }

    function build(w) {
      var x, z;
      A.ground(function (x, z) { var dx = Math.max(-32 - x, x - 32, 0), dz = Math.max(-22 - z, z - 23, 0); if (x < -34 || x > 34 || z < -24 || z > 25 || Math.hypot(Math.max(0, Math.abs(x) - 30), Math.max(0, Math.abs(z - 0.5) - 20.5)) > 4.6) return 0; if (kawa(x)) return 0; return dx || dz ? (z < -15 ? 3 : 1) : hy(z); });
      for (x = -34; x < 35; x++) for (z = -24; z < 26; z++) {
        var h = A.top(x, z), a = x + 0.5, b = z + 0.5; if (kawa(x) && rz(b) && z > -24 && z < 25) { A.set(x, hy(b) - 1, z, 9); continue; } if (h < 2) continue; var c = 0; if (rx(a) || rz(b)) c = (x + z) & 1 ? 7 : 8; if (Math.abs(x) < 4 && z > 14) c = (x + z) & 1 ? 16 : 17; if (c) A.set(x, h - 1, z, c);
      }
      function lot(k, f) { var q = AT[k], y = hy(q[1]) - 1; for (var i = -3; i < 3; i++) for (var j = -3; j < (HIRA[k] ? 1 : 3); j++) A.set(q[0] + i, y, q[1] + j, f(i, j)); }
      lot('shou', function () { return 18; }); lot('ta', function (i) { return i < 0 ? 10 : 11; }); lot('hatake', function (i) { return i & 1 ? 12 : 13; }); lot('cha', function () { return 12; }); lot('are', function (i, j) { return (i * 5 + j * 3) % 4 ? 11 : 2; });
      A.clouds(w, A.P[0].cloud || { g: geo('ffffff 0 0 0 6 2 3;ffffff 1.500 1.200 0 3 1.800 2.500'), m: new T3.Matrix4() }, [[-30, 20, -46], [20, 26, -50], [54, 20, -30], [-52, 22, 2]]);
      // 住宅地・駅・庭木
      var CO = [['f7e4c4', 'c9563f'], ['dfeaf2', '4d6fa8'], ['f3d9d2', '7a5a8a'], ['e9efd8', '5a8a5a'], ['fbeecb', 'b0703a'], ['e4e0ee', '5a6478'], ['f7e4c4', '3f8a8a'], ['f3e3e0', 'a84a4a']];
      IE.forEach(function (q, i) { [-1.45, 1.55].forEach(function (d, j) { var c = CO[i * 2 + j], y = hy(q[1]); w.tr.push({ m: put(w, ie(c[0], c[1]), q[0] + d, y, q[1] - 1.4 + j * 0.5), x: q[0] + d, y: y + 1.6, z: q[1] - 1.2, r: 2.8 }); block(w, q[0] + d - 1.15, q[0] + d + 1.15, y, y + 2.2, q[1] - 2.4 + j * 0.5, q[1] - 0.4 + j * 0.5); }); });
      w.tr.push({ m: put(w, 'f7ead2 0 0 0 5.4 2.2 2.2;c9563f 0 2.2 0 5.800 .3 2.800;c9563f 0 2.5 0 4.6 .3 1.8;8fd0f0 -1.7 .5 1.12 1.2 .9 .08;8fd0f0 1.7 .5 1.12 1.2 .9 .08;47526b 0 0 1.12 1.300 1.400 .08;ffffff 0 1.5 1.14 1.5 .5 .1;ffffff 0 2.8 .2 .8 .8 .3;2b2340 0 3.150 .37 .06 .3 .03;2b2340 .1 3.150 .37 .24 .06 .03', -8.500, 2, 16), x: -8.5, y: 3.6, z: 16, r: 3.9 }); block(w, -11.3, -5.8, 2, 4.3, 14.9, 17.1);
      put(w, '8f8b85 0 0 -.45 6 .1 .12;8f8b85 0 0 .45 6 .1 .12;' + rep(8, function (i) { return '8a5a34 ' + (-2.7 + i * 0.77).toFixed(2) + ' 0 0 .3 .06 1.3'; }) + ';3fae63 0 .3 0 5.200 1.300 1.100;f7ead2 0 .75 0 5.240 .55 1.140;' + mado(6, 5, 0.85, 0.58, '8fd0f0', 0.55, 0.4) + ';d5dae2 0 1.600 0 5 .16 .9;2b2b33 -1.700 .08 0 1.200 .3 1;2b2b33 1.700 .08 0 1.200 .3 1', -8.500, 2, 19.5); block(w, -11.2, -5.8, 2, 3.8, 18.9, 20.1);
      var g = [[-31, 5.5], [-31, 14], [-31, -13.4], [-20, 21], [-15.6, 21], [-3.200, 15.500], [4, 15.500], [31.500, -14], [16, -4.500], [24, 13.500], [31.500, 18], [-31, 19], [-28, 22], [25.500, 17], [30, 21]]; g.forEach(function (q, i) { var y = A.top(Math.floor(q[0]), Math.floor(q[1])); if (y < 2 || rx(q[0]) || rz(q[1]) && Math.abs(q[0]) < 30) return; w.tr.push({ m: put(w, ki(0, 0, 0.9, '6bb850', '86d468'), q[0], y, q[1], i, 1), x: q[0], y: y + 1.6, z: q[1], r: 1.3 }); block(w, q[0] - 0.25, q[0] + 0.25, y, y + 2.4, q[1] - 0.25, q[1] + 0.25); });
      for (x = 33; x < 36; x++) for (z = 9; z < 12; z++) A.set(x, 1, z, 9);
      // 建物・林・畑
      w.lm = {}; w.tg = {};
      KS.forEach(function (k) { var q = AT[k], f = FORM[k], y = hy(q[1]), m = put(w, f[0], q[0] + 0.0, y, q[1] - 1.2); w.lm[k] = { g: m, a: 0, y: y }; if (f[1]) { w.tr.push({ m: m, x: q[0], y: y + f[1] * 0.7, z: q[1] - 1.2, r: 3.9 }); var bw = k === 'kban' ? 1.4 : k === 'fuu' ? 0.6 : k === 'tou' ? 1.6 : 2.8; if (k === 'jin') { block(w, q[0] - 1.7, q[0] + 1.7, y, y + 2.6, q[1] - 2.6, q[1] - 0.5); [-1.5, 1.5].forEach(function (d) { block(w, q[0] + d - 0.2, q[0] + d + 0.2, y, y + 3, q[1] + 0.7, q[1] + 1.1); }); } else block(w, q[0] - bw, q[0] + bw, y, y + f[1], q[1] - 2.7, q[1] + 0.1); } });
      w.fan = new T3.Group(); w.fan.add(new T3.Mesh(geo(FAN), X.mat)); [0, 1, 2].forEach(function (i) { var h = new T3.Mesh(geo(HANE), X.mat); h.rotation.z = i * Math.PI * 2 / 3; w.fan.add(h); }); w.fan.position.set(0, 5.4, 0.75); w.lm.fuu.g.add(w.fan);
      kanban(w);
    }
    // 看板：町の本物と同じように、建物の名前を書いた板。1まいの絵に まとめて、1回で描く
    function kanban(w) {
      var l = KS.filter(function (k) { return C.P[k][4]; }).map(function (k) { return [k, C.P[k][4], pos(k)]; }).concat([['eki', '駅《えき》', [-8.5, 2, 18]]]), cw = 384, ch = 128, cv = A.canvas(cw * 2, ch * 8), g = cv.getContext('2d'), P = [], U = [], I = [], s = [];
      l.forEach(function (q, i) {
        var x = i % 2 * cw, y = Math.floor(i / 2) * ch, t = q[1], ka = C.kana(t).replace(/ /g, ''), kj = t.replace(/《[^》]*》/g, ''), sm = S.lv === 'k' || S.lv === 'a'; g.fillStyle = '#fffaf0'; g.fillRect(x, y, cw, ch); g.strokeStyle = '#4a3a2a'; g.lineWidth = 9; g.strokeRect(x + 5, y + 5, cw - 10, ch - 10); g.fillStyle = '#2b2340'; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (sm) { g.font = '900 56px ' + A.FONT; g.fillText(ka, x + cw / 2, y + ch / 2 + 3, cw - 34); } else { g.font = '900 60px ' + A.FONT; g.fillText(kj, x + cw / 2, y + 80, cw - 34); g.font = '900 27px ' + A.FONT; g.fillText(ka, x + cw / 2, y + 30, cw - 34); }
        var p0 = q[2], X0 = p0[0] - (q[0] === 'kban' ? 2.300 : 2.350), Y0 = p0[1] + 0.95, Z0 = p0[2] - (q[0] === 'eki' ? 0.6 : 0.35), hw = 1.05, n = i * 4; P.push(X0 - hw, Y0 + 0.7, Z0, X0 + hw, Y0 + 0.7, Z0, X0 - hw, Y0, Z0, X0 + hw, Y0, Z0); var u0 = x / cv.width, u1 = (x + cw) / cv.width, v1 = 1 - y / cv.height, v0 = 1 - (y + ch) / cv.height; U.push(u0, v1, u1, v1, u0, v0, u1, v0); I.push(n, n + 2, n + 1, n + 2, n + 3, n + 1); s.push([X0, p0[1], Z0 - 0.08]);
      });
      var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(P.map(function (_, i) { return i % 3 === 2 ? 1 : 0; }), 3)); G.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); G.setIndex(I); w.g.add(A.face(w, A.tex(cv), G));
      w.g.add(X.many({ g: geo('8a5a34 -.8 0 0 .12 1 .1;8a5a34 .8 0 0 .12 1 .1;8a5a34 0 .9 0 2.200 .8 .1'), m: new T3.Matrix4() }, s.map(function (q) { return [q[0], q[1], q[2], 0, 1]; }))); s.forEach(function (q) { block(w, q[0] - 1.1, q[0] + 1.1, q[1], q[1] + 1.7, q[2] - 0.1, q[2] + 0.12); });
    }

    // ---------------- 台と お題 ----------------
    var BG = A.keep(new T3.CylinderGeometry(0.75, 0.75, 30, 10, 1, true)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', transparent: true, opacity: 0.42, depthWrite: false, side: T3.DoubleSide, fog: false })), CG = A.keep(new T3.ConeGeometry(0.62, 1.1, 4)), CM = A.keep(new T3.MeshBasicMaterial({ color: '#ff5f7f', fog: false })), cone = null; CG.rotateX(Math.PI);
    function setup(w, q) {
      W = w; p = q; w.pl = {}; w.tm = 0; w.on = null; if (!box.isConnected) X.hud.appendChild(box); if (!w.q.seen) w.q.seen = {}; var kid = S.lv === 'k' || S.lv === 'a';
      KS.forEach(function (k) { var a = pos(k), g = w.pl[k] = put(w, DECK, a[0], a[1], a[2]); A.plate(a[0], a[1], a[2], 1.34, 1.34, 0.15, function () { step(k); }, g); if (w.q.seen[k] || kid) label(k); });
      w.beam = new T3.Mesh(BG, BM); w.g.add(w.beam, cone = new T3.Mesh(CG, CM)); w.beam.visible = cone.visible = false; w.q.l.forEach(function (o) { if (o.ok && !w.found[o.r]) pop(o); });
      A.stars(w, [[-4, 4.5, -20, 4.5, 6], [6, 4.5, 22, 4.5, 6], [-4.5, 10, -4.5, -10, 6], [4.5, 10, 4.5, -10, 6], [-6, -13.500, -26, -13.500, 6], [6, -13.500, 26, -13.500, 6]]);
      var up = X.w / X.h < 0.8, yk = X.yuka(up ? 3.8 : 4.7, { deep: 1.45 }).put(0.5, 2.03, up ? 17.6 : 18.2).step(); w.g.add(yk);
    }
    // 記号の札：のった所の 台の右に立つ（高い所に置くと、台の上から見えない）
    function label(k, big) {
      if (W.tg[k]) return; var q = AT[k], n = S.lv === 'k' ? C.P[k][3] : S.lv === 'a' ? C.kana(C.P[k][0]) : C.P[k][0].replace(/《[^》]*》/g, ''), cv = A.canvas(240, 256), g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.strokeStyle = '#4a3a2a'; g.lineWidth = 9; g.beginPath(); if (g.roundRect) g.roundRect(6, 6, 228, 244, 28); else g.rect(6, 6, 228, 244); g.fill(); g.stroke(); C.draw(g, k, 46, 22, 148); g.fillStyle = '#2b2340'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 42px ' + A.FONT; g.fillText(n, 120, 214, 210);
      var t = new T3.Sprite(new T3.SpriteMaterial({ map: A.tex(cv), transparent: true, alphaTest: 0.1 })), w = W; var nr = X.w / X.h < 0.8 ? 0.78 : 1; t.position.set(q[0] + 0.5 + 2.2 * nr, hy(q[1]) + 1.35, q[1] + 1.9); t.scale.set(1.78 * nr, 1.9 * nr, 1); W.g.add(t); W.tg[k] = t; if (big) A.anim(0.7, function (u) { if (W !== w) return; var s = nr * (1 + Math.sin(u * Math.PI) * 0.5); t.scale.set(1.78 * s, 1.9 * s, 1); });
    }
    function cur() { return W.q.l.filter(function (o) { return !W.found[o.r]; })[0] || null; }
    function read() { if (X.small) { var w = W; X.later(function () { if (W === w && A.mode === 'play') { X.quiet(); X.read(); } }, 500); } }
    function kn(s) { return X.small ? C.kana(s) : s; }
    function teach(k) { return C.P[k][1] + 'だよ。' + C.P[k][2]; }
    function step(k) {
      var o = cur(); if (!o || A.mode !== 'play') return; var first = !W.q.seen[k], N = C.P[k]; W.q.seen[k] = 1; label(k, true); W.lm[k].a = 1; W.idle = 0; if (o.ok) return;
      if (k !== o.k) { X.tone(330, 0.16, 0.1, 'triangle', 280); A.tip(X.small ? 'ここは <b>' + N[3] + '</b>。ひかる はしらの ところを さがそう' : 'ここは <b>' + N[0] + '</b>。記号《きごう》は ' + N[1] + (N[5].indexOf(o.k) >= 0 ? '。にて いるけど、ちがう 記号《きごう》だよ' : 'だよ'), 9, true); if (first) { o.n = (o.n || 0) + 1; if (o.n > 1) A.wrong(o.r); } W.on = null; read(); A.save(); return; }
      o.ok = 1; var a = pos(k); X.msg((X.small ? N[3] : N[0]) + '！', 'ok dg', 1.7); X.snd('get'); [523, 659, 784].forEach(function (f, i) { X.later(function () { X.tone(f, 0.3, 0.12, 'triangle'); }, i * 110); }); X.burst(a[0], a[1] + 2, a[2] - 0.9, 34, 6); A.tip(kn(teach(k)), 9, true); W.on = null; A.save(); read(); var w = W; X.later(function () { if (W === w && !W.found[o.r]) pop(o, true); }, 1900);
    }
    function pop(o, y) { var a = pos(o.k); A.seed(o.r, a[0], a[1] + 0.2, a[2] + 1.8, y); }   // たねは 台の手前（台の上に出すと すぐ取れて、教える文が消えてしまう）

    // ---------------- 画面の札 ----------------
    var box = document.createElement('div'); box.className = 'nh'; box.innerHTML = '<div class="nh-c" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="#fffaf0" stroke="#4a3a2a" stroke-width="5"/><g class="nh-n"><path d="M40 12 49 42H31z" fill="#e0453c"/><path d="M40 68 49 38H31z" fill="#aaa8b2"/><circle cx="40" cy="40" r="4" fill="#2b2340"/><g class="nh-t"><text x="40" y="13">北</text></g></g><g class="nh-a"><path d="M40 -5 54 15H26z" fill="#ff5f7f" stroke="#fff" stroke-width="2"/></g></svg></div><div class="nh-q"><i class="mc-k"></i><div><p></p><small></small></div></div>';
    var btn = document.createElement('button'); btn.className = 'nh-m'; btn.setAttribute('aria-label', '町の地図'); btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 5.5 8.5 3l7 2.5L22 3v15.500L15.500 21l-7-2.500L2 21z" fill="#fff" stroke="#2b2340" stroke-width="1.800" stroke-linejoin="round"/><path d="M8.500 3v15.500M15.500 5.500V21" stroke="#2b2340" stroke-width="1.500"/><path d="M11 9l2 2M13 9l-2 2" stroke="#e0453c" stroke-width="1.800" stroke-linecap="round"/></svg>';
    X.el.appendChild(btn); ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { btn.addEventListener(k, function (e) { e.stopPropagation(); }); }); btn.onclick = function (e) { e.stopPropagation(); btn.blur(); map(); };
    X.el.classList.add('mi-nh', 'mi-ks', 'mi-mc'); var needle = box.querySelector('.nh-n'), north = box.querySelector('.nh-t'), arrow = box.querySelector('.nh-a'), KG = box.querySelector('.mc-k'), P1 = box.querySelector('p'), P2 = box.querySelector('small'), lastA = '', lastQ = 0, lastK = ''; arrow.style.display = 'none';
    function hlp(o) { return C.help(S.lv, W.tm, o.n || 0); }
    function lead(o) { if (o.ok) return ['<b>' + (S.lv === 'k' ? C.P[o.k][3] : C.P[o.k][0]) + '</b>', '光《ひか》る たねを とろう']; var a = pos(o.k), n = W.way; if (!n || n[0] !== o || W.tm - n[2] > 1.5) n = W.way = [o, C.dir(p.x, p.z, a[0], a[2], S.lv === 'b'), W.tm]; return C.lead(S.lv, o.k, hlp(o), n[1]); }
    function look(o) {
      if (lastK !== o.k) { lastK = o.k; KG.innerHTML = C.svg(o.k); } var l = lead(o), h = X.F(l[0]), g = X.F(l[1]); if (P1.innerHTML !== h) P1.innerHTML = h; if (P2.innerHTML !== g) P2.innerHTML = g; var qb = box.offsetTop + box.offsetHeight + 8; if (qb !== lastQ) { lastQ = qb; X.el.style.setProperty('--qb', qb + 'px'); }
      var y = A.cm.yaw / Math.PI * 180, s = Math.round(y) + '|'; if (!o.ok && hlp(o) > 1) { var a = pos(o.k); s += Math.round(Math.atan2(a[0] - p.x, -(a[2] - p.z)) / Math.PI * 180 + y); } if (s === lastA) return; lastA = s; needle.setAttribute('transform', 'rotate(' + Math.round(y) + ' 40 40)'); north.setAttribute('transform', 'rotate(' + -Math.round(y) + ' 40 9)'); var u = s.split('|')[1]; arrow.style.display = u ? '' : 'none'; if (u) arrow.setAttribute('transform', 'rotate(' + u + ' 40 40)');
    }
    // ---- 町の地図：行った所にだけ 記号が入る（自分で 地図を作っていく） ----
    var MX = -36, MZ = -26, MW = 72, MH = 54;
    function map() {
      if (A.mode !== 'play' || X.$('.mi-ov')) return; var Z = 14, o = cur(), n = Object.keys(W.q.seen).length, pc = function (x, z) { return 'left:' + ((x - MX) / MW * 100).toFixed(1) + '%;top:' + ((z - MZ) / MH * 100).toFixed(1) + '%'; }, a = o && pos(o.k);
      var ov = X.ov('<div class="mi-pn nh-map"><div class="nh-sc"><div class="nh-mp" style="--mr:' + (MW / MH).toFixed(3) + '"><canvas width="' + MW * Z + '" height="' + MH * Z + '"></canvas><span class="nh-k">北《きた》<i></i></span>' + (o && !o.ok && hlp(o) > 1 ? '<em class="nh-g" style="' + pc(a[0], a[2] - 1.5) + '"></em>' : '') + '<em class="nh-me" style="' + pc(p.x, p.z) + '"></em></div></div><div class="nh-r"><p><em class="nh-me"></em> いま いる ところ</p><p>行《い》った 所《ところ》の 記号《きごう》が、地図《ちず》に 入《はい》るよ</p><p><b class="mc-n">' + n + '</b> / 27</p><div class="mi-c"><button class="go" data-back>とじる</button></div></div></div>');
      var g = ov.querySelector('canvas').getContext('2d'); for (var x = -34; x < 36; x++) for (var z = -24; z < 26; z++) { var h = A.top(x, z); if (!h) continue; var b = z + 0.5, c = kawa(x) || rx(x + 0.5) && h > 1 || rz(b) && h > 1; g.fillStyle = h < 2 || x > 32 ? '#f0deb0' : c ? '#ffffff' : '#dcefcb'; if (c && rz(b) && kawa(x)) g.fillStyle = '#ffffff'; g.fillRect((x - MX) * Z, (z - MZ) * Z, Z, Z); }
      g.font = '900 26px ' + A.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b2340'; g.fillText('えき', (-8.5 - MX) * Z, (17.5 - MZ) * Z); Object.keys(W.q.seen).forEach(function (k) { var q = AT[k]; C.draw(g, k, (q[0] - MX) * Z - 32, (q[1] - MZ) * Z - 32, 64); }); ov.querySelector('.go').onclick = function () { X.off(); };
    }

    // ---------------- 1コマ ----------------
    function tick(dt) {
      W.idle = 0; var o = cur(); if (!o) { box.hidden = true; return false; }
      if (W.on !== o) { if (W.last !== o) { if (W.last) A.tip(X.small ? '' : teach(W.last.k), 7, true); W.tm = 0; W.way = null; tell(o); } W.last = W.on = o; }   // たねを取ると帯が消えるので、教える文を もう一度
      if (A.mode === 'play') W.tm += dt; look(o); return false;
    }
    function tell(o) { var w = W; X.later(function () { if (W === w && cur() === o && !o.ok && A.mode === 'play') { if (X.small) { X.quiet(); X.read(); } box.classList.remove('nw'); void box.offsetWidth; box.classList.add('nw'); } }, W.last ? 2400 : 3200); }
    function spin(dt, t) {
      var on = A.mode === 'play', o = on ? cur() : null; box.hidden = !on || !o; btn.hidden = !on; if (!X.still) W.fan.rotation.z = -t * 0.9;
      var b = o && !o.ok && hlp(o) > 1; W.beam.visible = cone.visible = !!b; if (b) { var a = pos(o.k); W.beam.position.set(a[0], a[1] + 15, a[2]); BM.opacity = 0.32 + (X.still ? 0 : Math.sin(t * 3) * 0.1); cone.position.set(a[0], a[1] + 3.4 + (X.still ? 0 : Math.sin(t * 4) * 0.3), a[2]); cone.rotation.y = t * 2; }
      Object.keys(W.lm).forEach(function (k) { var m = W.lm[k]; if (m.a > 0) { m.a = Math.max(0, m.a - dt * 0.8); m.g.position.y = m.y + (X.still ? 0 : Math.abs(Math.sin(m.a * 9)) * m.a * 0.6); } });
      if (p) Object.keys(W.tg).forEach(function (k) { var a = pos(k), d = Math.hypot(a[0] - p.x, a[2] - p.z), c = W.tg[k]; c.visible = on && d < 20 && c.position.distanceTo(X.cam.position) > 4; });
      if (on && !X.still && Math.random() < dt * 5) { var q = AT.onsen; if (Math.hypot(q[0] - p.x, q[1] - p.z) < 24) X.dot(q[0] + (Math.random() < 0.5 ? -1.9 : 1.9), 4.7, q[1] + 0.5, 0, 1.1, 0, 0.3, '#ffffff', 1.4, 0); }
    }
    function hand() { var o = cur(); if (!o || o.ok) return null; var a = pos(o.k); return Math.hypot(a[0] - p.x, a[2] - p.z) < 2.6 && p.speed < 0.5 ? { k: 'jump', el: X.el.querySelector('.ar-j'), say: 'オレンジを おして、台《だい》に とびのろう' } : null; }
    function say() { var o = cur(); if (!o) return 'ぜんぶ みつけた！'; var l = lead(o); return (l[0] + '。' + l[1] + '。').replace(/<[^>]*>/g, '').replace('？。', '？ '); }
    // 宝箱を置かない所：道の まん中は よい。田畑・台の前・広場の床の絵の上は だめ
    function off(x, z) { return KS.some(function (k) { var q = AT[k]; return Math.abs(x - q[0]) < 4.6 && z > q[1] - 4.500 && z < q[1] + 5.5; }) || Math.abs(x) < 4 && z > 15; }
    return { ids: ID, puz: PUZ, gen: C.make, build: build, setup: setup, zones: {}, guide: function () { return ''; }, go: {}, tick: tick, spin: spin, hand: hand, say: say, cur: cur, pos: pos, map: map, off: off, AT: AT, end: function () { btn.remove(); X.el.classList.remove('mi-nh', 'mi-ks', 'mi-mc'); X.el.style.removeProperty('--qb'); } };
  }
})(window);
