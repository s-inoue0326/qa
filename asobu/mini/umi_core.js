// 海の中を泳ぐコース（umi.js）の表と 地形。計算だけで three.js なしでも動く（test/umi.js）。石と道具の表は heya_core.js と同じ物を使う
//  本人の依頼（2026-12-28）「海の中のコース、海の中の敵も」「3Dの マリオみたいな感じで どんどん進んで」「飽きたら冒険に戻れる」「特に海の中で、宝石や原石みたいな」
//  コースは 浅い海から 深い海へ 6つ。1つ終わると 次が開く。しんじゅを集める → とびら → 宝箱 → 出口の門。負け・時間切れ・へる物は無い
(function (root) {
  'use strict';
  // path＝通り道の点 [x, z]（−Z へ進む）。w＝道の半分のはば。u＝道にそった長さ、s＝横（−1〜1）、h＝床からの高さ
  //  door・goal＝とびらと 門の z（道が まっすぐな所に置く）。low＝下から生えた岩 [u, 上の高さ]（上へ泳いで こえる）、hang＝上から下がった岩 [u, 下の高さ]（下を くぐる）
  //  pearl＝しんじゅ [u, s, h]（とびらより手前）。gems＝石 [名前, u, s, h]、box＝宝箱（ずっとで1回）。foe＝敵 [種類, u, s, h]。iki＝生き物 [u, s, h]。flow＝潮の流れ [u0, u1, 強さ]
  //  m＝本当の海の深さ（だいたい）。t＝その生き物の 豆知識
  var COURSE = [
    { id: 'sango', n: 'さんごの うみ', m: 10, w: 5.2, path: [[0, 4], [0, -14], [9, -28], [9, -46], [-3, -60], [-3, -76], [4, -88], [4, -110]], door: -38, goal: -104,
      pearl: [[12, -0.4, 1.4], [24, 0.5, 3.4], [33, -0.5, 1.6], [16, 0.6, 2.6], [39, 0.3, 4]], gems: [['sango', 20, -0.8, 0.3], ['sinju', 62, 0.7, 0.3], ['aqua', 74, -0.7, 0.3], ['sango', 88, 0.7, 0.3]], box: { sinju: 2, aqua: 1 },
      foe: [['huwa', 30, 0, 2.4], ['huwa', 60, -0.4, 2.4], ['gabu', 78, 0, 2.2]], low: [[68, 4]], hang: [], iki: { k: 'kame', at: [96, -0.45, 2.6], n: 'ウミガメ', t: 'ウミガメは 魚《さかな》と ちがって、ときどき 海《うみ》の 上《うえ》に 出《で》て 息《いき》を するよ' },
      pal: ['', '#f3dba4', '#f8e4b4', '#efd298', '#d9b67c', '#e08aa2', '#d27a94', '#ffb27d'], sea: ['#8fe3f5', '#2fb4d8'], fog: [16, 52], light: 2.9 },
    { id: 'konbu', n: 'こんぶの もり', m: 20, w: 5, path: [[0, 4], [0, -12], [-9, -26], [-9, -44], [2, -58], [10, -70], [10, -88], [2, -100], [2, -120]], door: -36, goal: -114,
      pearl: [[14, 0.5, 3], [22, -0.6, 1.4], [30, 0.4, 4.4], [18, -0.2, 5], [37, -0.5, 2]], gems: [['kohaku', 27, 0.8, 0.3], ['sinju', 64, -0.8, 0.3], ['aqua', 84, 0.8, 0.3], ['hotaru', 104, -0.7, 0.3]], box: { hotaru: 2, kohaku: 1 },
      foe: [['gabu', 34, 0, 2.4], ['huwa', 58, 0.3, 2.6], ['gabu', 70, 0, 3.2], ['guru', 98, 0, 0]], low: [], hang: [[28, 5.4], [90, 5]], flow: [[52, 76, 3.2]], iki: { k: 'tatsu', at: [80, 0.5, 1.6], n: 'タツノオトシゴ', t: 'タツノオトシゴは、お父《とう》さんの おなかの ふくろで たまごを まもって、赤《あか》ちゃんを うむよ' },
      konbu: true, pal: ['', '#cdbb82', '#c9b67c', '#bda970', '#9b8a58', '#4f8f74', '#458267', '#6fae70'], sea: ['#6fd0c0', '#1f8f98'], fog: [13, 42], light: 2.6 },
    { id: 'hune', n: 'しずんだ ふね', m: 60, w: 5.4, path: [[0, 4], [0, -16], [9, -30], [9, -50], [0, -62], [0, -92], [-8, -104], [-8, -122]], door: -42, goal: -116,
      pearl: [[12, 0.4, 2], [20, -0.6, 4], [31, 0.6, 1.4], [38, -0.4, 3.4], [44, 0.4, 5]], gems: [['jitekko', 25, 0.8, 0.3], ['suisyou', 58, -0.8, 0.3], ['ootekko', 86, 0.6, 0.3], ['sinju', 108, 0.8, 0.3]], box: { kin: 1 },
      foe: [['guru', 28, 0, 0], ['gabu', 62, 0, 2.4], ['guru', 96, -0.3, 0], ['gabu', 112, 0, 2.6]], low: [[52, 4.6]], hang: [], oke: 72, hune: -78, iki: { k: 'utsubo', at: [92, 0.7, 0.4], n: 'ウツボ', t: 'ウツボは、昼《ひる》は 岩《いわ》の すきまに かくれて、おもに 夜《よる》に えものを さがすよ' },
      pal: ['', '#a7b0a0', '#b3bba8', '#a4ad9a', '#7f8a80', '#55758f', '#4b6a84', '#6d8f8c'], sea: ['#4aa6cf', '#175f93'], fog: [12, 40], light: 2.4 },
    { id: 'kaikou', n: 'まっくらな しんかい', m: 1000, w: 4.8, path: [[0, 4], [0, -14], [-8, -26], [-8, -44], [4, -58], [4, -74], [-6, -88], [-6, -110]], door: -36, goal: -104,
      pearl: [[13, -0.4, 1.8], [21, 0.5, 3.8], [28, -0.5, 1.4], [33, 0.4, 4.6], [38, 0, 2.6]], gems: [['hotaru', 24, 0.8, 0.3], ['kokuyou', 56, -0.8, 0.3], ['suisyou', 80, 0.8, 0.3], ['hotaru', 94, -0.7, 0.3]], box: { safa: 1 },
      foe: [['bou', 30, 0, 2.6], ['huwa', 52, 0, 2.6], ['bou', 72, 0.2, 2.8], ['guru', 92, 0, 0]], low: [[62, 4.4]], hang: [[84, 4.8]], dark: true, iki: { k: 'ika', at: [68, -0.4, 4.2], n: 'ダイオウイカ', t: 'ダイオウイカの 目《め》は、生《い》き物《もの》の 中《なか》で いちばん 大《おお》きい なかま。くらい 海《うみ》でも 光《ひかり》を 見《み》つけられるよ' },
      pal: ['', '#3f4a78', '#46528a', '#3d487c', '#2c3560', '#343c6c', '#2d3562', '#4a4f92'], sea: ['#0d1638', '#070c22'], fog: [7, 24], light: 1.6 },
    { id: 'kazan', n: 'うみの かざん', m: 2500, w: 5.4, path: [[0, 4], [0, -14], [9, -28], [9, -46], [-2, -60], [-10, -72], [-10, -90], [-2, -102], [-2, -122]], door: -38, goal: -116,
      pearl: [[13, 0.5, 3.6], [22, -0.5, 1.6], [28, 0.4, 5], [35, -0.4, 3], [42, 0.4, 1.8]], gems: [['kokuyou', 26, -0.8, 0.3], ['ootekko', 58, 0.8, 0.3], ['kujaku', 82, -0.8, 0.3], ['ruby', 106, 0.7, 0.3]], box: { emerald: 1 },
      foe: [['guru', 32, 0, 0], ['gabu', 60, 0, 2.8], ['bou', 84, 0, 3], ['guru', 104, 0.3, 0]], low: [[52, 5.4], [76, 6]], hang: [], ento: [[17, 0.1], [47, 0], [71, 0], [94, 0.2]], youg: [[62, 69], [86, 92]], iki: { k: 'tube', at: [98, -0.7, 0], n: 'チューブワーム', t: 'チューブワームには 口《くち》が ない。体《からだ》の 中《なか》の 小《ちい》さな 生《い》き物《もの》に、栄養《えいよう》を 作《つく》ってもらうよ' },
      pal: ['', '#5b4a5e', '#655268', '#57465a', '#3f3346', '#4b3a52', '#41324a', '#8a4a44'], sea: ['#3a2350', '#1b1034'], fog: [11, 36], light: 2.1 },
    { id: 'miyako', n: 'うみの みやこ', m: 4000, w: 5.2, path: [[0, 4], [0, -16], [-8, -28], [-8, -46], [0, -58], [0, -112]], door: -38, goal: -106,
      pearl: [[13, 0.4, 2], [21, -0.5, 4], [29, 0.5, 1.6], [35, -0.4, 5], [41, 0.4, 3]], gems: [['aqua', 25, 0.8, 0.3], ['sinju', 58, -0.7, 0.3], ['safa', 61, 0.8, 0.3], ['emerald', 104, -0.6, 0.3]], box: { daiya: 1 },
      foe: [['bou', 24, 0, 2.8], ['gabu', 38, 0, 2.4], ['guru', 56, 0, 0]], low: [], hang: [], boss: [0, -82, 13.5], iki: { k: 'dumbo', at: [101, 0.6, 2], n: 'ダンボオクトパス', t: '耳《みみ》みたいな ひれで およぐ タコの なかま。7000メートルちかい 深《ふか》い 海《うみ》でも 見《み》つかったよ' },
      pal: ['', '#8fb0cf', '#a5c4de', '#94b5d2', '#6e8db0', '#40588a', '#384f7e', '#6f8fc0'], sea: ['#1c3f7a', '#0b1c46'], fog: [14, 46], light: 2.3 }
  ];
  var X0 = -26, X1 = 26, Y1 = 13, Z1 = 12, TOP = 8.4;   // TOP＝足もとが 上がれる高さ（天井の見えない所）
  function need(small) { return small ? 3 : 5; }

  function geo(c) {
    var P = c.path, S = [], L = 0, i; for (i = 0; i < P.length - 1; i++) { var dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz); S.push({ x: P[i][0], z: P[i][1], dx: dx / l, dz: dz / l, l: l, u: L }); L += l; }
    function at(u, s, h) { u = Math.max(0, Math.min(L, u)); var q = S[S.length - 1]; for (var i = 0; i < S.length; i++) if (u <= S[i].u + S[i].l) { q = S[i]; break; } var k = u - q.u, o = (s || 0) * (c.w - 1); return { x: q.x + q.dx * k - q.dz * o, z: q.z + q.dz * k + q.dx * o, dx: q.dx, dz: q.dz, y: h }; }
    function near(x, z) { var b = 1e9, u = 0; S.forEach(function (q) { var k = Math.max(0, Math.min(q.l, (x - q.x) * q.dx + (z - q.z) * q.dz)), d = Math.hypot(x - q.x - q.dx * k, z - q.z - q.dz * k); if (d < b) { b = d; u = q.u + k; } }); var w = c.w; if (c.boss) { var e = Math.hypot(x - c.boss[0], z - c.boss[1]); b = Math.min(b, Math.max(0, e - c.boss[2] + w)); } return { d: b, u: u }; }
    return { L: L, at: at, near: near, xAt: function (z) { for (var i = 0; i < S.length; i++) { var q = S[i]; if (q.dz && (z - q.z) / q.dz >= 0 && (z - q.z) / q.dz <= q.l) return q.x + q.dx * (z - q.z) / q.dz; } return 0; }, uz: function (z) { for (var i = 0; i < S.length; i++) { var q = S[i], k = (z - q.z) / q.dz; if (k >= 0 && k <= q.l) return q.u + k; } return L; } };
  }
  // 海の底：道の内がわは 低い床、外がわは 高い岩かべ。とびらと 門の列は、4マスの すきまの ほかを ふさぐ
  function grid(c) {
    var G = geo(c), z0 = Math.floor(c.goal) - 9, WX = X1 - X0, WZ = Z1 - z0, v = new Uint8Array(WX * WZ * Y1), x, y, z;
    function id(x, y, z) { return x - X0 + WX * (z - z0 + WZ * y); } function get(x, y, z) { return x < X0 || x >= X1 || z < z0 || z >= Z1 || y < 0 || y >= Y1 ? 0 : v[id(x, y, z)]; } function set(x, y, z, k) { if (x >= X0 && x < X1 && z >= z0 && z < Z1 && y >= 0 && y < Y1) v[id(x, y, z)] = k; }
    function nz(x, z) { return Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; }
    for (x = X0; x < X1; x++) for (z = z0; z < Z1; z++) {
      var q = G.near(x + 0.5, z + 0.5), d = q.d + nz(x, z) * 0.7, h, flat = z > -9 || Math.abs(z - c.door) < 4 || Math.abs(z - c.goal) < 6 || c.boss && Math.hypot(x - c.boss[0], z - c.boss[1]) < c.boss[2] - 1.5;
      if (z > 8) d = Math.max(d, c.w + z - 7); if (d > c.w + 6) continue;
      if (d < c.w) { h = 2 + (!flat && nz(x >> 1, z >> 1) > 0.78 ? 1 : 0) + (d > c.w - 1.3 ? 1 : 0); for (y = 0; y < h; y++) set(x, y, z, y === h - 1 ? ((x + z) & 1 ? 2 : 3) : 4); }
      else { h = Math.min(Y1, Math.round(4 + (d - c.w) * 5 + nz(z, x) * 1.5)); for (y = 0; y < h; y++) set(x, y, z, y === h - 1 && h < Y1 ? 7 : (x * 3 + y * 5 + z * 7) % 4 ? 5 : 6); }
      (c.low || []).forEach(function (o) { if (d < c.w + 1 && Math.abs(q.u - o[0]) < 1) for (y = 0; y < o[1]; y++) set(x, y, z, y >= o[1] - 1 ? 7 : (x + y + z) % 3 ? 5 : 6); });
      (c.hang || []).forEach(function (o) { if (d < c.w + 1 && Math.abs(q.u - o[0]) < 1) for (y = Math.floor(o[1]); y < Y1; y++) set(x, y, z, (x + y + z) % 3 ? 5 : 6); });
      [c.door, c.goal].forEach(function (zd, i) { if (z !== zd || d > c.w + 3) return; var a = Math.round(G.xAt(zd + 0.5)), open = x >= a - 2 && x < a + 2; for (y = 2; y < Y1; y++) set(x, y, z, open && y < 6 ? 0 : (x + y) % 3 ? 5 : 6); if (open) { set(x, 0, z, 4); set(x, 1, z, 2); } });
    }
    return { G: G, get: get, set: set, solid: function (x, y, z) { return y < 0 || get(x, y, z) !== 0; }, z0: z0, floor: function (x, z) { x = Math.floor(x); z = Math.floor(z); var y = 0; while (y < Y1 && get(x, y, z)) y++; return y; }, gate: function (z) { return Math.round(G.xAt(z + 0.5)); } };
  }
  // 行けるか（点検用）：1マスずつ 上下左右前後に 泳いで行ける所。shut＝とびらを閉じたまま
  function reach(c, shut) {
    var g = grid(c), a = g.G.at(3), s = [Math.floor(a.x), 4, Math.floor(a.z)], seen = {}, q = [s], k = function (p) { return p[0] + ',' + p[1] + ',' + p[2]; }; seen[k(s)] = 1;
    while (q.length) { var p = q.pop(); [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (d) { var n = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; if (n[0] <= X0 || n[0] >= X1 - 1 || n[2] <= g.z0 || n[2] >= Z1 - 1 || n[1] > TOP || seen[k(n)] || g.solid(n[0], n[1], n[2]) || g.solid(n[0], n[1] + 1, n[2]) || shut && n[2] === c.door) return; seen[k(n)] = 1; q.push(n); }); }
    return { g: g, has: function (x, y, z) { return !!seen[k([Math.floor(x), Math.floor(y), Math.floor(z)])]; }, n: Object.keys(seen).length, all: seen };
  }
  // 進み：持ち物の表 d の中の d.sea＝{ c:{ 終わったコース }, m:{ 見つけた生き物 } }
  function sea(d) { d.sea = d.sea || {}; d.sea.c = d.sea.c || {}; d.sea.m = d.sea.m || {}; return d.sea; }
  function open(d, i) { var s = sea(d); return i === 0 || !!s.c[COURSE[i - 1].id] || !!s.c[COURSE[i].id]; }
  function next(d) { var s = sea(d); for (var i = 0; i < COURSE.length; i++) if (!s.c[COURSE[i].id]) return i; return -1; }
  root.UmiCore = { COURSE: COURSE, X0: X0, X1: X1, Y1: Y1, Z1: Z1, TOP: TOP, need: need, geo: geo, grid: grid, reach: reach, sea: sea, open: open, next: next };
})(typeof window === 'undefined' ? globalThis : window);
