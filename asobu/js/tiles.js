// 歩くマップの絵（1マス16ドットをその場で描く）。地面1枚と、木・岩・家を「1行ずつ」の帯に分けて作る（人が木の後ろを通ると隠れるように）。
(function (root) {
  'use strict';
  var U = 16, TALL = 128;
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rnd(s) { s = s >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) / 16777216; }; }
  function P(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function noise(g, r, x, y, w, h, base, cs, p) { P(g, base, x, y, w, h); for (var j = 0; j < h; j += 2) for (var i = 0; i < w; i += 2) if (r() < p) P(g, cs[Math.floor(r() * cs.length)], x + i, y + j, Math.min(2, w - i), Math.min(2, h - j)); }
  var GR = ['#7ccb52', '#6fbf49', '#8ad65e'], PA = ['#e8cd95', '#dcbf82', '#f1dbab'], ST = ['#cfc8ba', '#bfb7a8', '#dcd6ca'], WA = ['#3f9fd8', '#368fc6', '#5bb4e6'], RK = ['#9a948c', '#877f77', '#aca69d'];
  function ground(g, F, x, y) {
    var t = function (i, j) { return (F.rows[y + j] || '')[x + i] || '#'; }, c = t(0, 0), X = x * U, Y = y * U, r = rnd(x * 911 + y * 3571 + 7), i;
    if (c === '~') {
      noise(g, r, X, Y, U, U, WA[0], [WA[1], WA[2]], 0.12); if (r() < 0.4) P(g, '#a8dcf6', X + 3, Y + 5 + Math.floor(r() * 6), 7, 1);
      if (t(0, -1) !== '~') { P(g, '#8a6a42', X, Y, U, 4); P(g, '#2c7bad', X, Y + 4, U, 2); } if (t(-1, 0) !== '~') P(g, '#cdeefc', X, Y, 1, U); if (t(1, 0) !== '~') P(g, '#cdeefc', X + 15, Y, 1, U); if (t(0, 1) !== '~') P(g, '#cdeefc', X, Y + 15, U, 1); return;
    }
    if (c === '-') {                        // 水の上の 木の はし
      for (i = 0; i < 4; i++) { P(g, i % 2 ? '#b98250' : '#c98f55', X + i * 4, Y, 4, U); P(g, '#8a5d34', X + i * 4 + 3, Y, 1, U); } if (t(0, -1) === '~') P(g, '#7a4e2c', X, Y, U, 2); if (t(0, 1) === '~') P(g, '#7a4e2c', X, Y + 14, U, 2); if (t(-1, 0) === '~') P(g, '#7a4e2c', X, Y, 2, U); if (t(1, 0) === '~') P(g, '#7a4e2c', X + 14, Y, 2, U); return;
    }
    if (c === ':') {
      noise(g, r, X, Y, U, U, PA[0], [PA[1], PA[2]], 0.2); var soft = function (k) { return '.,*'.indexOf(k) >= 0; };
      for (i = 0; i < 16; i += 2) { if (soft(t(0, -1)) && r() < 0.65) P(g, GR[0], X + i, Y, 2, 2); if (soft(t(0, 1)) && r() < 0.65) P(g, GR[0], X + i, Y + 14, 2, 2); if (soft(t(-1, 0)) && r() < 0.65) P(g, GR[0], X, Y + i, 2, 2); if (soft(t(1, 0)) && r() < 0.65) P(g, GR[0], X + 14, Y + i, 2, 2); } return;
    }
    if (c === '=') { noise(g, r, X, Y, U, U, ST[0], [ST[1], ST[2]], 0.14); P(g, '#a89f90', X, Y + 7, U, 1); P(g, '#a89f90', X, Y + 15, U, 1); P(g, '#a89f90', X + 7, Y, 1, 7); P(g, '#a89f90', X + (y % 2 ? 3 : 12), Y + 8, 1, 7); return; }
    var dk = c === 'T' ? ['#4c9434', '#43862d', '#579f3c'] : GR; noise(g, r, X, Y, U, U, dk[0], [dk[1], dk[2]], 0.2);
    if (c === ',') for (i = 0; i < 5; i++) { var a = 1 + Math.floor(r() * 6) * 2, b = 2 + Math.floor(r() * 5) * 2; P(g, '#4f9f38', X + a, Y + b, 1, 4); P(g, '#4f9f38', X + a + 2, Y + b, 1, 4); P(g, '#a4e676', X + a + 1, Y + b - 1, 1, 4); }
    if (c === '*') for (i = 0; i < 3; i++) { var u = 2 + Math.floor(r() * 5) * 2, v = 3 + i * 4, k = ['#ffffff', '#ffd84d', '#ff9ec0'][(x + y + i) % 3]; P(g, '#4f9f38', X + u + 1, Y + v + 2, 1, 2); P(g, k, X + u, Y + v, 3, 2); P(g, k, X + u + 1, Y + v - 1, 1, 4); P(g, '#f2a52e', X + u + 1, Y + v, 1, 1); }
  }
  function blob(g, r, x, y, w, h, c, cs, p, cut) { P(g, c, x + cut, y, w - cut * 2, h); P(g, c, x, y + cut, w, h - cut * 2); for (var j = cut; j < h - cut; j += 2) for (var i = cut; i < w - cut; i += 2) if (r() < p) P(g, cs[Math.floor(r() * cs.length)], x + i, y + j, 2, 2); }
  function tree(g, r, X, B, low) {          // X＝左、B＝下のはし。まるい木と とがった木。low＝すぐ上を人が通る所は、人がかくれないよう低い しげみにする
    if (low) { P(g, 'rgba(20,50,20,.35)', X, B - 3, 16, 3); blob(g, r, X, B - 15, 16, 14, '#2e7331', ['#2e7331'], 0, 3); blob(g, r, X + 1, B - 14, 14, 10, '#4da046', ['#5cb34a', '#469640'], 0.3, 2); blob(g, r, X + 3, B - 13, 7, 4, '#8ad862', ['#5cb34a'], 0.2, 1); return; }
    P(g, 'rgba(20,50,20,.35)', X + 1, B - 4, 14, 4); P(g, '#7a5230', X + 6, B - 9, 4, 8); P(g, '#5a3a20', X + 9, B - 9, 2, 8); var v = r(), i;
    if (v < 0.3) { for (i = 0; i < 4; i++) { var w = 16 - i * 4, y = B - 13 - i * 6; P(g, '#1f5a34', X + 8 - w / 2, y + 5, w, 2); P(g, i % 2 ? '#2f7d47' : '#2a7340', X + 8 - w / 2, y, w, 6); P(g, '#4a9d5c', X + 8 - w / 2 + 1, y, Math.max(2, w / 2 - 1), 2); } P(g, '#4a9d5c', X + 7, B - 36, 2, 5); return; }
    var c = v < 0.65 ? ['#2e7331', '#4da046', '#5cb34a', '#8ad862'] : ['#377a2a', '#5fae3f', '#72bd46', '#a5e06a'], h = 22 + Math.floor(r() * 3) * 2;
    blob(g, r, X, B - 7 - h, 16, h, c[0], [c[0]], 0, 3); blob(g, r, X + 1, B - 6 - h, 14, h - 5, c[1], [c[2], '#469640'], 0.25, 3); blob(g, r, X + 3, B - 5 - h, 8, 7, c[3], [c[2]], 0.25, 2);
  }
  function rock(g, r, F, x, y, X, B) {
    var at = function (i, j) { var q = (F.rows[y + j] || '')[x + i]; return q == null || q === '#'; }, open = !at(0, 1), i, up = !at(0, -1) ? 3 : 12;
    noise(g, r, X, B - 16 - up, 16, open ? 16 : 16 + up, RK[2], ['#b6b0a6', '#a39c93'], 0.16); var Y = B - 16 - up;
    if (r() < 0.45) { var a = 2 + Math.floor(r() * 3) * 2, b = 3 + Math.floor(r() * 2) * 2; P(g, '#7d756d', X + a, Y + b + 7, 10, 2); P(g, '#c6c0b6', X + a, Y + b, 10, 3); P(g, '#b5aea4', X + a, Y + b + 3, 10, 4); }   // でこぼこ
    else if (r() < 0.4) { P(g, '#7fae5c', X + 3, Y + 6, 7, 3); P(g, '#93c46c', X + 5, Y + 4, 6, 3); }
    if (!at(0, -1)) P(g, '#d6d1c8', X, Y, 16, 2); if (!at(-1, 0)) P(g, '#c9c3b9', X, Y, 1, 16); if (!at(1, 0)) P(g, '#7d756d', X + 15, Y, 1, open ? 16 : 28);
    if (open) { if (up < 12) { P(g, '#776f67', X, B - 6, 16, 6); P(g, '#d6d1c8', X, B - 6, 16, 1); P(g, '#544d46', X, B - 1, 16, 1); return; } noise(g, r, X, B - up, 16, up, '#857d74', ['#776f67', '#948c83'], 0.3); P(g, '#d6d1c8', X, B - up, 16, 1); for (i = 0; i < 2; i++) P(g, '#5f5850', X + 3 + i * 7, B - up + 3 + i * 3, 4, 1); P(g, '#544d46', X, B - 1, 16, 1); }
  }
  function stone(g, r, X, B) { P(g, 'rgba(20,40,20,.25)', X + 1, B - 3, 15, 3); noise(g, r, X + 2, B - 12, 12, 10, RK[0], [RK[1]], 0.3); noise(g, r, X + 2, B - 15, 12, 5, RK[2], ['#c3beb6'], 0.3); }
  function roofs(g, x, b, w, n, c) { for (var k = 0; k < n; k++) P(g, k % 2 ? c[0] : c[1], x + k * 3, b - (k + 1) * 4, w - k * 6, 4); }
  function win(g, x, y) { P(g, '#6b4426', x - 1, y - 1, 8, 8); P(g, '#8fd0ee', x, y, 6, 6); P(g, '#d5f0fb', x, y, 3, 3); }
  var BIG = {
    house: function (g, r, X, B, W) { P(g, 'rgba(20,40,20,.25)', X, B - 2, W, 3); noise(g, r, X + 2, B - 26, W - 4, 26, '#f3e4c4', ['#e8d6b0'], 0.12); P(g, '#a8784a', X + 2, B - 26, 2, 26); P(g, '#a8784a', X + W - 4, B - 26, 2, 26); P(g, '#7a4e2c', X + W / 2 - 5, B - 14, 10, 14); P(g, '#ffd84d', X + W / 2 + 2, B - 8, 1, 2); win(g, X + 8, B - 17); win(g, X + W - 14, B - 17); roofs(g, X - 2, B - 24, W + 4, 6, ['#d2604a', '#e0735a']); },
    tower: function (g, r, X, B, W) { P(g, 'rgba(20,40,20,.25)', X, B - 2, W, 3); noise(g, r, X + 5, B - 82, W - 10, 82, '#b9573f', ['#a64b35', '#c4654c'], 0.2); P(g, '#7a4e2c', X + W / 2 - 6, B - 18, 12, 18); P(g, '#fff6df', X + W / 2 - 9, B - 74, 18, 18); P(g, '#3a2c3c', X + W / 2 - 1, B - 71, 2, 7); P(g, '#3a2c3c', X + W / 2 - 1, B - 66, 6, 2); win(g, X + 10, B - 44); win(g, X + W - 16, B - 44); win(g, X + 10, B - 32); win(g, X + W - 16, B - 32); roofs(g, X, B - 80, W, 7, ['#d2604a', '#e0735a']); },
    fountain: function (g, r, X, B, W) { noise(g, r, X + 1, B - 24, W - 2, 23, '#b9b1a2', ['#a89f90'], 0.2); P(g, '#e4ded2', X + 1, B - 24, W - 2, 3); P(g, WA[0], X + 5, B - 20, W - 10, 13); P(g, '#a8dcf6', X + 7, B - 17, 8, 1); P(g, '#a8dcf6', X + 18, B - 11, 7, 1); P(g, '#d6d0c4', X + W / 2 - 3, B - 30, 6, 18); P(g, '#d5f0fb', X + W / 2 - 5, B - 33, 10, 4); P(g, '#a8dcf6', X + W / 2 - 7, B - 30, 2, 12); P(g, '#a8dcf6', X + W / 2 + 5, B - 30, 2, 12); },
    castle: function (g, r, X, B, W) { P(g, 'rgba(20,40,20,.25)', X, B - 2, W, 3); noise(g, r, X + 6, B - 40, W - 12, 40, '#b8a7d6', ['#a897c8', '#c5b6e0'], 0.2); for (var i = 0; i < 4; i++) P(g, '#c9bbe4', X + 14 + i * 10, B - 46, 6, 6); [X, X + W - 14].forEach(function (x) { noise(g, r, x, B - 56, 14, 56, '#a594c6', ['#9684b8', '#b3a4d2'], 0.2); roofs(g, x - 2, B - 54, 18, 3, ['#d9a21f', '#ffc93c']); win(g, x + 4, B - 40); }); P(g, '#5c4a86', X + W / 2 - 8, B - 24, 16, 24); P(g, '#ffd84d', X + W / 2 - 1, B - 24, 2, 24); }
  };
  function build(F) {
    var w = F.rows[0].length, h = F.rows.length, G = cv(w * U, h * U), g = G.getContext('2d'), S = [], x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) ground(g, F, x, y);
    (F.plots || []).forEach(function (p) { var r = rnd(p[0] * 77 + p[1]); noise(g, r, p[0] * U + 1, p[1] * U + 1, 30, 30, '#d6b27a', ['#c9a368', '#e2c18d'], 0.2); [[1, 1], [28, 1], [1, 27], [28, 27]].forEach(function (q) { P(g, '#fff8e6', p[0] * U + q[0], p[1] * U + q[1], 3, 4); }); });
    for (y = 0; y < h; y++) {
      var c = null, k = null, need = /[T#o]/.test(F.rows[y]) || F.objects.some(function (o) { return o.y + o.h - 1 === y; }); if (need) { c = cv(w * U, TALL); k = c.getContext('2d');
        for (x = 0; x < w; x++) { var t = F.rows[y][x], r = rnd(x * 517 + y * 1301 + 3); if (t === 'T') tree(k, r, x * U, TALL, y > 0 && '.:=,*-'.indexOf(F.rows[y - 1][x]) >= 0); else if (t === '#') rock(k, r, F, x, y, x * U, TALL); else if (t === 'o') stone(k, r, x * U, TALL); }
        F.objects.forEach(function (o) { if (o.y + o.h - 1 === y) BIG[o.kind](k, rnd(o.x * 31 + o.y), o.x * U, TALL, o.w * U); }); } S.push(c);
    }
    return { ground: G, rows: S, U: U, TALL: TALL };
  }
  // 小さな物（かんばん・たからばこ・ワープ石・木の門・ほれる岩）
  function prop(k, blocks) {
    var c = cv(16, 24), g = c.getContext('2d'), r = rnd(k.length * 99 + 5), B = 24;
    if (k === 'sign') { P(g, 'rgba(20,40,20,.25)', 2, 21, 12, 3); P(g, '#7a5230', 7, 12, 3, 11); P(g, '#5f3f24', 0, 4, 16, 11); P(g, '#c98f55', 1, 5, 14, 9); P(g, '#fff3d6', 3, 7, 10, 1); P(g, '#fff3d6', 3, 10, 7, 1); }
    else if (k === 'box' || k === 'boxopen') { P(g, 'rgba(20,40,20,.25)', 1, 21, 15, 3); P(g, '#5f3a1c', 1, 11, 14, 12); P(g, '#b9762f', 2, 14, 12, 8); if (k === 'box') { P(g, '#d6913f', 2, 9, 12, 5); P(g, '#ffd84d', 1, 13, 14, 2); P(g, '#ffd84d', 6, 12, 4, 5); P(g, '#7a5200', 7, 14, 2, 2); } else { P(g, '#2c1a0c', 2, 12, 12, 4); P(g, '#d6913f', 1, 5, 14, 5); P(g, '#5f3a1c', 1, 10, 14, 1); } }
    else if (k === 'warp' || k === 'warpoff') { var o = k === 'warp'; P(g, 'rgba(20,40,20,.25)', 0, 20, 16, 4); noise(g, r, 1, 16, 14, 7, '#9a948c', ['#877f77'], 0.3); noise(g, r, 4, 2, 8, 15, o ? '#4cc3ff' : '#8b95a3', o ? ['#9be4ff', '#2aa2e2'] : ['#a4adb9', '#77818f'], 0.35); P(g, o ? '#e4faff' : '#b4bcc6', 5, 3, 2, 5); }
    else if (k === 'inn') { P(g, 'rgba(20,40,20,.25)', 2, 21, 12, 3); P(g, '#7a5230', 7, 13, 3, 10); P(g, '#7d2b22', 0, 2, 16, 13); P(g, '#fff3d6', 1, 3, 14, 11); [[3, 5, 4, 3], [9, 5, 4, 3], [3, 7, 10, 2], [5, 9, 6, 2], [7, 11, 2, 1]].forEach(function (h) { P(g, '#e8362a', h[0], h[1], h[2], h[3]); }); }   // やすむ所（赤いハート）
    else if (k === 'shop') { P(g, 'rgba(20,40,20,.25)', 0, 21, 16, 3); P(g, '#7a5230', 1, 8, 2, 14); P(g, '#7a5230', 13, 8, 2, 14); P(g, '#5f3f24', 0, 14, 16, 8); P(g, '#c98f55', 1, 15, 14, 6); P(g, '#ffd22e', 6, 16, 4, 4); P(g, '#a86a00', 7, 17, 2, 2); for (var q = 0; q < 4; q++) { P(g, q % 2 ? '#fff8e6' : '#2f7fd6', q * 4, 2, 4, 7); P(g, q % 2 ? '#e2d6bd' : '#1f5da3', q * 4, 8, 4, 2); } P(g, '#4a2f16', 0, 1, 16, 1); }   // おみせ（コインの しるし）
    else if (k === 'cave') { P(g, '#6f675f', 0, 2, 16, 22); noise(g, r, 1, 3, 14, 20, '#8f887f', ['#7d756d', '#a39c93'], 0.3); P(g, '#1a1420', 3, 9, 10, 15); P(g, '#1a1420', 5, 7, 6, 2); P(g, '#c98f55', 2, 8, 2, 16); P(g, '#c98f55', 12, 8, 2, 16); P(g, '#a8784a', 2, 6, 12, 3); P(g, '#ff9d2e', 0, 11, 2, 3); P(g, '#ffe14d', 0, 10, 2, 1); P(g, '#ff9d2e', 14, 11, 2, 3); P(g, '#ffe14d', 14, 10, 2, 1); }   // ダンジョンの入口（たいまつ）
    else if (k === 'mini') { P(g, 'rgba(20,40,20,.25)', 1, 21, 14, 3); P(g, '#5b3fa8', 2, 1, 12, 21); P(g, '#7d5fd6', 3, 2, 10, 4); P(g, '#ffd84a', 4, 3, 8, 2); P(g, '#23202e', 3, 7, 10, 7); P(g, '#7fe0ff', 4, 8, 8, 5); P(g, '#ff6fa5', 6, 9, 3, 3); P(g, '#fff', 6, 9, 1, 1); P(g, '#efe6ff', 2, 14, 12, 3); P(g, '#e8483f', 4, 13, 2, 2); P(g, '#ffd84a', 9, 15, 1, 1); P(g, '#43b649', 11, 15, 1, 1); }   // ゲームセンターの機械
    else if (k === 'race') { P(g, 'rgba(20,40,20,.25)', 1, 21, 14, 3); P(g, '#7a5230', 2, 2, 2, 21); P(g, '#5f3f24', 1, 1, 4, 2); for (var a = 0; a < 4; a++) for (var b = 0; b < 3; b++) P(g, (a + b) % 2 ? '#fff' : '#23202e', 4 + a * 3, 3 + b * 3, 3, 3); }   // レース場の旗
    else if (k === 'pots') { P(g, 'rgba(20,40,20,.25)', 3, 21, 10, 2); P(g, '#e8362a', 4, 14, 8, 8); P(g, '#ff8a7a', 5, 15, 2, 4); P(g, '#fff', 6, 10, 4, 4); P(g, '#b9762f', 6, 8, 4, 2); }
    else if (k === 'coin') { P(g, 'rgba(20,40,20,.25)', 2, 21, 12, 2); P(g, '#a86a00', 3, 13, 10, 9); P(g, '#ffd22e', 4, 14, 8, 7); P(g, '#fff3a8', 5, 15, 2, 4); P(g, '#c98a00', 8, 15, 2, 5); }
    else if (k === 'mats') { P(g, 'rgba(20,40,20,.25)', 2, 21, 12, 2); blocks.forEach(function (b) { g.drawImage(b, 3, 12, 10, 10); }); P(g, 'rgba(255,255,255,.6)', 3, 12, 10, 1); }
    else if (k === 'spot') { P(g, '#7a5200', 3, 8, 10, 10); P(g, '#ffe14d', 4, 9, 8, 8); }
    else if (k === 'gate') { [0, 13].forEach(function (x) { P(g, '#5f3f24', x, 3, 3, 21); }); for (var i = 0; i < 3; i++) P(g, i % 2 ? '#b98250' : '#a87342', 2, 6 + i * 6, 12, 4); P(g, '#ffd84d', 6, 11, 4, 5); }
    else if (k === 'mine') { c = cv(16, 32); g = c.getContext('2d'); P(g, 'rgba(20,40,20,.25)', 0, 29, 16, 3); blocks.forEach(function (b, i) { g.drawImage(b, 0, i ? 1 : 16, 16, 15); }); P(g, '#fff', 0, 1, 16, 1); }
    return c;
  }
  // ---- ダンジョンの1階ぶん。map の文字：# かべ、. へや、+ 通路、D しまった扉、O 開いた扉 ----
  var CAVE = [{ f: ['#8d7a63', '#81705a', '#9a866d'], w: ['#6b5643', '#5c4938', '#7c6650'], t: '#2a2018' }, { f: ['#7f97ab', '#738a9e', '#90a8bb'], w: ['#4c6c8c', '#3f5c79', '#6385a6'], t: '#17222f' }, { f: ['#86769c', '#79698f', '#9787ad'], w: ['#5a4480', '#4b386d', '#735a9c'], t: '#1d1530' }];
  // 正面の少し上から見た立体。ゆかは1マス 16×CH ドット（奥行きをちぢめる）、かべのブロックは高さ UP（奥と横）か LOW（手前）。
  // 返す物：ground＝ゆか1枚、walls＝1行ずつの かべの帯（高さ UP+CH。人の前後に重ねるため）、torch＝たいまつの場所
  var CH = 13, UP = 20, LOW = 5;
  function cave(map, floor) {
    var h = map.length, w = map[0].length, c = cv(w * U, h * CH), g = c.getContext('2d'), K = CAVE[(floor - 1) % CAVE.length], at = function (x, y) { return (map[y] || '')[x] || '#'; }, walk = function (x, y) { return '.+'.indexOf(at(x, y)) >= 0; }, S = [], F = [], x, y, i;
    function brick(k, X, Y, H, r) {            // かべの正面。上から H ドット
      noise(k, r, X, Y, U, H, K.w[0], [K.w[1], K.w[2]], 0.25); for (var z = 0, i = 0; z < H; z += 5, i++) { P(k, K.t, X, Y + z + 4, U, 1); P(k, K.t, X + [10, 4, 13, 7][i % 4], Y + z, 1, 4); P(k, 'rgba(255,240,215,.16)', X, Y + z, U, 1); } P(k, 'rgba(0,0,0,.28)', X, Y + H - 3, U, 3);
    }
    for (y = 0; y < h; y++) {
      var s = cv(w * U, UP + CH), k = s.getContext('2d');
      for (x = 0; x < w; x++) {
        var t = at(x, y), X = x * U, r = rnd(x * 733 + y * 2917 + floor * 97);
        if (walk(x, y)) { var Y = y * CH; noise(g, r, X, Y, U, CH, K.f[0], [K.f[1], K.f[2]], 0.22); P(g, 'rgba(255,250,235,.14)', X, Y, U, 1); P(g, 'rgba(0,0,0,.2)', X, Y + CH - 1, U, 1); P(g, 'rgba(0,0,0,.2)', X + 15, Y, 1, CH); if (!walk(x, y - 1)) P(g, 'rgba(0,0,0,.25)', X, Y, U, 4); if (!walk(x - 1, y)) P(g, 'rgba(0,0,0,.18)', X, Y, 3, CH); continue; }
        var near = false; for (i = 0; i < 9; i++) if (walk(x - 1 + i % 3, y - 1 + Math.floor(i / 3))) near = true; if (!near) continue;
        var H = walk(x, y - 1) && !walk(x, y + 1) ? LOW : UP, top = UP - H; brick(k, X, top + CH, H, r);
        noise(k, r, X, top, U, CH, K.f[2], [K.f[0], K.w[2]], 0.25); P(k, 'rgba(255,250,235,.4)', X, top, U, 1); if (walk(x - 1, y) || at(x - 1, y) === '#') P(k, 'rgba(255,250,235,.18)', X, top, 1, CH); P(k, 'rgba(0,0,0,.22)', X + 15, top, 1, CH); P(k, 'rgba(0,0,0,.3)', X, top + CH - 1, U, 1);
        if (t === 'D') { P(k, '#3a2a18', X, CH + 1, U, UP - 1); P(k, '#c98f55', X + 1, CH + 2, 14, UP - 2); [5, 10].forEach(function (q) { P(k, '#8a5c30', X + q, CH + 2, 1, UP - 2); }); P(k, '#7f7a88', X + 1, CH + 5, 14, 2); P(k, '#7f7a88', X + 1, CH + 15, 14, 2); P(k, '#ffd84d', X + 5, CH + 8, 6, 6); P(k, '#5a3a00', X + 7, CH + 10, 2, 3); }
        else if (t === 'O') { P(k, '#3a2a18', X, CH + 1, U, UP - 1); P(k, '#0d0914', X + 1, CH + 2, 14, UP - 2); for (i = 0; i < 4; i++) P(k, ['#4a4358', '#6b6280', '#8d84a3', '#b5adc9'][i], X + 4 - i, CH + 9 + i * 3, 8 + i * 2, 3); }
        else if (at(x, y + 1) === '.' && (x * 7 + y * 5) % 4 === 0 && at(x - 1, y) === '#' && at(x + 1, y) === '#') { P(k, '#5a3a1c', X + 7, CH + 8, 2, 6); P(k, '#c98f55', X + 6, CH + 7, 4, 2); P(k, '#ff8a1f', X + 6, CH + 2, 4, 5); P(k, '#ffe98a', X + 7, CH + 4, 2, 3); F.push([x, y]); }
      } S.push(s);
    }
    return { ground: c, walls: S, torch: F, CH: CH, UP: UP };
  }
  root.FieldArt = { build: build, cave: cave, prop: prop, U: U, TALL: TALL };
})(this);
