// ドット絵をその場で描く部品（ブロック・しるし・戦いの背景・おうち）。絵のファイルが無い所だけに使う。
(function (root) {
  'use strict';
  var COL = { hi: ['#f2643d', '#d9482a', '#ff8f5e'], ku: ['#5dbb46', '#43993a', '#8fdc6a'], tu: ['#b98250', '#94643a', '#d6a674'], ka: ['#f7c62f', '#dca514', '#ffe37a'], mi: ['#3fa3ea', '#2682c9', '#83cbff'], li: ['#f3e3a0', '#dcc46a', '#fffbe0'], ya: ['#6b4a9c', '#4b3075', '#9a78cc'], kz: ['#58c9b4', '#37a593', '#a9eee0'], do: ['#d0459a', '#a22b75', '#f08cc6'], te: ['#8b97a6', '#667180', '#c6d0db'] };
  var ICON = {
    hi: ['...#...', '...##..', '.#.##..', '.#####.', '##.####', '##...##', '.##.##.'],
    ku: ['.....##', '..####.', '.####.#', '####.##', '###.##.', '##.##..', '#......'],
    tu: ['.......', '..###..', '.#####.', '.##.###', '###.###', '#######', '.......'],
    ka: ['...###.', '..###..', '.###...', '.#####.', '...##..', '..##...', '..#....'],
    mi: ['...#...', '..###..', '..###..', '.#####.', '.#.###.', '.#..##.', '..###..'],
    li: ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'],
    ya: ['..###..', '.###...', '###....', '###....', '###...#', '.#####.', '..###..'],
    kz: ['..###..', '.....#.', '######.', '.......', '#######', '......#', '...###.'],
    do: ['.#####.', '#######', '#..#..#', '#######', '.##.##.', '.#####.', '.#.#.#.'],
    te: ['..###..', '.#####.', '##...##', '##...##', '##...##', '.#####.', '..###..']
  };
  function rnd(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) / 16777216; }; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var cache = {};
  function tile(t) {                       // 16×16 のブロックの正面（色としるしの両方で見分けられる）
    if (cache['t' + t]) return cache['t' + t];
    var c = cv(16, 16), g = c.getContext('2d'), k = COL[t], r = rnd(t.charCodeAt(0) * 91 + t.charCodeAt(1));
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var v = r(); g.fillStyle = v < 0.16 ? k[1] : v > 0.86 ? k[2] : k[0]; g.fillRect(x, y, 1, 1); }
    g.fillStyle = k[2]; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); g.fillStyle = k[1]; g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16);
    ICON[t].forEach(function (l, j) { for (var i = 0; i < 7; i++) if (l[i] === '#') { g.fillStyle = 'rgba(40,25,10,.35)'; g.fillRect(i + 5, j + 5, 1, 1); } });
    ICON[t].forEach(function (l, j) { for (var i = 0; i < 7; i++) if (l[i] === '#') { g.fillStyle = '#fffdf2'; g.fillRect(i + 4, j + 4, 1, 1); } });
    cache['c' + t] = c; return (cache['t' + t] = c.toDataURL());
  }
  // 属性の石：tile と同じ柄の、ななめから見た立方体（もらった時に飛び出す絵。loot.js）。持ち物の印と同じ色・同じしるしなので、見くらべられる
  function stone(t) {
    if (cache['s' + t]) return cache['s' + t]; tile(t); var c = cv(96, 96), g = c.getContext('2d'), m = cache['c' + t]; g.imageSmoothingEnabled = false;
    [[2.5, 1.25, 0, 2.8, 8, 26, 0], [2.5, -1.25, 0, 2.8, 48, 46, 0.24], [2.5, -1.25, 2.5, 1.25, 8, 26, -0.3]].forEach(function (f) { g.setTransform(f[0], f[1], f[2], f[3], f[4], f[5]); g.drawImage(m, 0, 0); g.fillStyle = f[6] > 0 ? 'rgba(20,10,40,' + f[6] + ')' : 'rgba(255,255,255,' + -f[6] + ')'; g.fillRect(0, 0, 16, 16); });
    g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(43,28,12,.75)'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); [[48, 6], [88, 26], [88, 71], [48, 91], [8, 71], [8, 26]].forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); g.stroke();
    return (cache['s' + t] = c.toDataURL());
  }
  function P(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function speck(g, r, x, y, w, h, cs, p) { for (var j = 0; j < h; j += 2) for (var i = 0; i < w; i += 2) if (r() < p) P(g, cs[Math.floor(r() * cs.length)], x + i, y + j, 2, 2); }
  function field(boss) {                   // 戦いの背景（320×200）。地面は下 40%
    var id = 'f' + (boss ? 1 : 0); if (cache[id]) return cache[id];
    var c = cv(320, 200), g = c.getContext('2d'), r = rnd(boss ? 77 : 41), i;
    var sky = boss ? ['#5a4f94', '#7a64a8', '#a47fb4', '#d49fae', '#f0bf9e'] : ['#6fc3f2', '#86cff5', '#9fdaf7', '#b9e5f8', '#d2eff9'];
    sky.forEach(function (s, k) { P(g, s, 0, k * 26, 320, 27); });
    var cl = boss ? '#c9a4c4' : '#ffffff';
    [[20, 22, 46], [128, 12, 60], [236, 30, 52]].forEach(function (a) { P(g, cl, a[0], a[1], a[2], 6); P(g, cl, a[0] + 8, a[1] - 5, a[2] - 22, 6); P(g, cl, a[0] - 6, a[1] + 5, a[2] + 8, 5); });
    var far = boss ? ['#6b5b94', '#7a6aa3'] : ['#8fcfb4', '#9fd9c0'];
    for (i = 0; i < 20; i++) { var hh = 16 + Math.floor(r() * 5) * 5; P(g, far[i % 2], i * 16, 120 - hh, 16, hh); }
    function house(x, w, h, wall, roof) { P(g, wall, x, 120 - h, w, h); for (var k = 0; k < 5; k++) P(g, k % 2 ? roof[0] : roof[1], x - 5 + k * 4, 120 - h - k * 4 - 4, w + 10 - k * 8, 4); P(g, boss ? '#ffd76a' : '#7fb4d6', x + 6, 120 - h + 7, 7, 7); if (w > 30) P(g, boss ? '#ffd76a' : '#7fb4d6', x + w - 13, 120 - h + 7, 7, 7); P(g, '#7a4e2c', x + w / 2 - 4, 108, 8, 12); }
    var rf = boss ? ['#7d3a4c', '#8e4657'] : ['#d2604a', '#e0735a'], wl = boss ? '#a98f9d' : '#f3e4c4';
    house(8, 42, 30, wl, rf); house(66, 30, 24, wl, rf); house(222, 34, 26, wl, rf); house(270, 44, 32, wl, rf);
    // とけいの とう
    P(g, boss ? '#80405a' : '#b9573f', 146, 46, 28, 74); for (i = 0; i < 5; i++) P(g, i % 2 ? rf[0] : rf[1], 141 + i * 4, 42 - i * 4, 38 - i * 8, 4); P(g, '#fff6df', 152, 54, 16, 16); P(g, '#6b3a26', 155, 104, 10, 16); [78, 90].forEach(function (y) { P(g, boss ? '#ffd76a' : '#7fb4d6', 151, y, 5, 7); P(g, boss ? '#ffd76a' : '#7fb4d6', 164, y, 5, 7); }); speck(g, r, 146, 72, 28, 48, [boss ? '#6f354d' : '#a64b35'], 0.12); P(g, '#3a2c3c', 159, 57, 2, 6); P(g, '#3a2c3c', 159, 61, 5, 2);
    function tree(x, h) { P(g, '#7d5430', x + 7, 120 - h * 0.4, 5, h * 0.4); var a = boss ? ['#3f6b5c', '#4c7d69'] : ['#4fa644', '#69bf55']; P(g, a[0], x, 120 - h, 20, h * 0.62); P(g, a[1], x + 3, 120 - h - 5, 13, 8); speck(g, r, x, 120 - h, 20, h * 0.6, [a[1]], 0.3); }
    tree(50, 34); tree(106, 40); tree(188, 38); tree(208, 28); tree(258, 30);
    var gr = boss ? ['#5f8f5a', '#558250', '#6d9d65'] : ['#7ccb52', '#6dbd48', '#92da64'];
    P(g, gr[0], 0, 118, 320, 82); speck(g, r, 0, 118, 320, 82, [gr[1], gr[2]], 0.22);
    var pa = boss ? ['#a88d74', '#9a7f67'] : ['#e3c68d', '#d6b679']; for (i = 0; i < 20; i++) P(g, pa[0], i * 16, 146 + (i % 5 === 2 ? 2 : 0), 16, 30); speck(g, r, 0, 150, 320, 24, [pa[1]], 0.2);
    for (i = 0; i < 14; i++) { var fx = Math.floor(r() * 158) * 2, fy = 180 + Math.floor(r() * 8) * 2; P(g, ['#fff', '#ffd84d', '#ff9ec0'][i % 3], fx, fy, 2, 2); }
    return (cache[id] = c.toDataURL());
  }
  // ---- おうち（ななめ上から見たブロック）。cells=[[x,y,z],…]、しき地は4×4、高さ5まで ----
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }; return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
  // 見る向き：a＝まわした角度（0〜。ラジアン。途中の角度でも描ける）、tilt＝0 ななめから〜1 まうえから、lift＝下のボタンの分だけ しき地を上げる高さ、left・right＝左のボタンと 右の みほんの分だけ あける幅、hi＝見本の高さ（小さなわくに大きく描く）。cells はいつも もとの向きで持ち、描くときだけ回す
  function geo(w, h, v) {
    v = v || {}; var L = v.left || 0, T = v.top || 0; w -= (v.right || 0) + L; var m = v.tilt || 0; h -= T + (v.bottom || 0) + (v.low || 0) * Math.min(1, m * 2.5); var a = v.a || 0, R = 4.3 + (v.hi || 5.1), u = Math.min(w / 8.6, h / R), k = Math.min(w, h) / 8.8, y0 = h - u * 2.7 - Math.max(0, Math.min(v.lift || 0, h - u * R)) - (v.hi ? (h - u * R) / 2 : 0), mix = function (p, q) { return p + (q - p) * m; };
    return { u: mix(u, k), ox: L + w / 2, oy: T + mix(y0, h / 2), ch: u * 1.02 * (1 - m), sy: mix(0.5, 1), top: m > 0.6, c: Math.cos(a), s: Math.sin(a) };   // oy＝しき地のまん中
  }
  // みほんの札（smp）と ボタン（tn・tp）の下に しき地が かくれないように、あける はば。上か右の、しき地が大きくなる方をあける
  function room(can, smp, tn, tp, mark) {   // mark＝「まえ・よこ」の字を ボタンの上に出す
    var o = { left: 0, right: 0, top: 0, bottom: 0, low: 0 }; if (!smp) { o.low = can.clientWidth < 480 ? 56 : 0; return o; }   /* low＝細い画面で、かたむけた時だけ 下のボタンの分をあける */ var r = can.getBoundingClientRect(), s = smp.getBoundingClientRect(), w = can.clientWidth, h = can.clientHeight, ph = root.matchMedia('(max-height:480px) and (orientation:landscape)').matches; if (mark && !ph) { o.bottom = r.bottom - tn.getBoundingClientRect().top - 8; h -= o.bottom; } if (s.left >= r.right - 8) return o;   // 札が 外の列にある
    if (ph) { o.right = r.right - s.left; [tn, tp].forEach(function (b) { var q = b.getBoundingClientRect(); if (q.left + q.right < r.left + r.right) o.left = Math.max(o.left, q.right - r.left + 4); else o.right = Math.max(o.right, r.right - q.left); }); o.right += mark ? 18 : 4; return o; }
    var a = r.right - s.left + 8, b = s.bottom - r.top + 8; if (Math.min((w - a) / 8.6, h / 9.4) > Math.min(w / 8.6, (h - b) / 9.4)) o.right = a; else o.top = b; return o;
  }
  function pos(q, x, y, z) { x -= 2; y -= 2; var X = x * q.c - y * q.s, Y = x * q.s + y * q.c; return [q.ox + (X - Y) * q.u, q.oy + (X + Y) * q.u * q.sy - z * q.ch]; }
  function near(q) { return [q.c + q.s >= 0 ? 1 : -1, q.c - q.s >= 0 ? 1 : -1]; }   // よこ・たての、手前がどちらか
  function order(q) { var n = near(q), l = [], i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) l.push([n[0] > 0 ? i : 3 - i, n[1] > 0 ? j : 3 - j]); return l; }   // 奥から手前へ
  function quad(g, a, b, c, d) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); }
  function face(g, a, b, d, base, seed) {  // a=かど, b=よこ, d=たて。4×4 の色むらで塗る
    var r = rnd(seed), n = 4; g.fillStyle = shade(base, 1); quad(g, a, b, [b[0] + d[0] - a[0], b[1] + d[1] - a[1]], d);
    var ex = [(b[0] - a[0]) / n, (b[1] - a[1]) / n], ey = [(d[0] - a[0]) / n, (d[1] - a[1]) / n];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { var v = r(); if (v > 0.45) continue; g.fillStyle = shade(base, v < 0.22 ? 0.9 : 1.09); var p = [a[0] + ex[0] * i + ey[0] * j, a[1] + ex[1] * i + ey[1] * j]; quad(g, p, [p[0] + ex[0], p[1] + ex[1]], [p[0] + ex[0] + ey[0], p[1] + ex[1] + ey[1]], [p[0] + ey[0], p[1] + ey[1]]); }
    g.strokeStyle = 'rgba(40,30,20,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0] + d[0] - a[0], b[1] + d[1] - a[1]); g.lineTo(d[0], d[1]); g.closePath(); g.stroke();
  }
  function cube(g, q, x, y, z, base, thick) {
    var P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (d) { return pos(q, x + d[0], y + d[1], z + 1); }), t = q.ch * (thick || 1), s = x * 7 + y * 31 + z * 101 + 5, n = near(q);
    face(g, P[0], P[1], P[3], shade2(base, 1.12), s); if (q.ch < 1) return;
    [[n[0] > 0 ? 1 : 3, n[0] > 0 ? 2 : 0, (q.c - q.s) * n[0]], [n[1] > 0 ? 2 : 0, n[1] > 0 ? 3 : 1, -(q.c + q.s) * n[1]]].forEach(function (f, i) {   // 見えている よこの2面。右を向くほど暗い
      if (Math.abs(i ? q.c - q.s : q.c + q.s) < 0.02) return; var a = P[f[0]], b = P[f[1]], l = a[0] < b[0] ? a : b, r = l === a ? b : a; face(g, l, r, [l[0], l[1] + t], shade2(base, 0.84 - 0.09 * Math.max(-1.2, Math.min(1.2, f[2]))), s + 1 + i);
    });
  }
  function shade2(hex, k) { var n = parseInt(hex.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }; return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); }
  // 置く所のしるし：手前のブロックに かくれていても見える。c＝[x,y,z]、k＝put これから置く／del 消す／in いま置いた（わくだけ）
  function ghost(g, q, c, base) {
    var P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (d) { return pos(q, c[0] + d[0], c[1] + d[1], c[2] + 1); }), n = near(q), i = n[0] > 0 ? (n[1] > 0 ? 2 : 1) : n[1] > 0 ? 3 : 0, l = P[(i + 3) % 4], m = P[i], r = P[(i + 1) % 4], t = q.ch;   // m＝いちばん手前のかど
    if (c.k === 'put') { g.globalAlpha = 0.6; cube(g, q, c[0], c[1], c[2], base); g.globalAlpha = 1; }
    g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); P.forEach(function (a, j) { g[j ? 'lineTo' : 'moveTo'](a[0], a[1]); }); g.closePath(); if (t >= 1) { g.moveTo(l[0], l[1]); g.lineTo(l[0], l[1] + t); g.lineTo(m[0], m[1] + t); g.lineTo(r[0], r[1] + t); g.lineTo(r[0], r[1]); g.moveTo(m[0], m[1]); g.lineTo(m[0], m[1] + t); }
    g.strokeStyle = '#2b2340'; g.lineWidth = 7; g.stroke(); g.strokeStyle = c.k === 'del' ? '#ff6a55' : '#ffe14d'; g.lineWidth = 3.5; g.stroke();
  }
  function home(can, cells, type, done, v) {
    v = v || {}; var d = Math.min(2, window.devicePixelRatio || 1), w = can.clientWidth || 200, h = can.clientHeight || 200; if (can.width !== Math.round(w * d) || can.height !== Math.round(h * d)) { can.width = Math.round(w * d); can.height = Math.round(h * d); }
    var g = can.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); var q = geo(w, h, v), l = order(q), x, y;
    l.forEach(function (p) { cube(g, q, p[0], p[1], -1, (p[0] + p[1]) % 2 ? '#efdcae' : '#e6d09c', 0.6); });
    var fix = {}; (v.fix || []).forEach(function (c) { fix[c.join()] = 1; });   // はいいろ＝はじめから積んである（うごかせない）
    function side(far) { if (!v.mark) return; var n = near(q); [['まえ', 2, 5, n[1]], ['よこ', 5, 2, n[0]]].forEach(function (m) { if ((m[3] < 0) !== far) return; var p = pos(q, m[1], m[2], -0.3); g.font = '700 ' + Math.max(13, q.u * 0.5) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.fillStyle = '#b85400'; g.strokeText(m[0], p[0], p[1]); g.fillText(m[0], p[0], p[1]); var e = pos(q, m[1] > 4 ? 4.15 : 2, m[2] > 4 ? 4.15 : 2, -0.3), f = pos(q, 2, 2, -0.3), l = Math.hypot(f[0] - e[0], f[1] - e[1]), X = (f[0] - e[0]) / l, Y = (f[1] - e[1]) / l, z = q.u * 0.42; g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(e[0] - (X + Y * 0.45) * z, e[1] - (Y - X * 0.45) * z); g.lineTo(e[0] - (X - Y * 0.45) * z, e[1] - (Y + X * 0.45) * z); g.closePath(); g.stroke(); g.fill(); }); }   // 矢印は しき地を さす
    side(true);
    l.forEach(function (p) { cells.filter(function (c) { return c[0] === p[0] && c[1] === p[1]; }).sort(function (a, b) { return a[2] - b[2]; }).forEach(function (c) { cube(g, q, c[0], c[1], c[2], fix[c.join()] ? '#b3ada3' : COL[type][0]); }); }); side(false);
    if (q.top) { g.fillStyle = '#fff'; g.strokeStyle = '#2b2340'; g.lineWidth = q.u * 0.22; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + q.u * 0.9 + 'px sans-serif'; for (x = 0; x < 4; x++) for (y = 0; y < 4; y++) { var n = cells.filter(function (c) { return c[0] === x && c[1] === y; }).length, m = pos(q, x + 0.5, y + 0.5, n); if (n) { g.strokeText(n, m[0], m[1]); g.fillText(n, m[0], m[1]); } } }   // まうえからは、つんだ数を出す
    if (v.gh) ghost(g, q, v.gh, COL[type][0]);
    if (done && cells.length) {          // できあがり：いちばん手前のブロックに とびら、いちばん上に はた
      var f = cells.filter(function (c) { return c[2] === 0; }).sort(function (a, b) { return (b[0] + b[1]) - (a[0] + a[1]); })[0], hid = cells.some(function (c) { return c[2] === 0 && c[0] === f[0] && c[1] === f[1] + 1; });
      if (f && !hid) { var L = pos(q, f[0], f[1] + 1, 0), Q = pos(q, f[0] + 1, f[1] + 1, 0), at = function (k, v) { return [L[0] + (Q[0] - L[0]) * k, L[1] + (Q[1] - L[1]) * k - q.ch * v]; }; g.fillStyle = '#6b4426'; quad(g, at(0.28, 0), at(0.72, 0), at(0.72, 0.72), at(0.28, 0.72)); g.fillStyle = '#ffd84d'; quad(g, at(0.6, 0.32), at(0.67, 0.32), at(0.67, 0.42), at(0.6, 0.42)); }
      var top = cells.reduce(function (m, c) { return c[2] > m[2] || (c[2] === m[2] && c[0] + c[1] < m[0] + m[1]) ? c : m; }), p = pos(q, top[0] + 0.5, top[1] + 0.5, top[2] + 1), u = q.u; g.fillStyle = '#7a5230'; g.fillRect(p[0] - u * 0.06, p[1] - u * 1.1, u * 0.13, u * 1.1); g.fillStyle = '#ff5a4d'; g.fillRect(p[0] + u * 0.07, p[1] - u * 1.1, u * 0.7, u * 0.42); }
  }
  // うえ・まえ・よこの図。V＝Plan.views の形、ok＝合っているか（答え合わせのあとだけ）
  function plans(can, V, type, ok) {
    var d = Math.min(2, window.devicePixelRatio || 1), w = can.clientWidth, h = can.clientHeight, g; can.width = Math.round(w * d); can.height = Math.round(h * d); g = can.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    var tall = h > w, f = Math.max(12, Math.min(18, h * 0.16)), k = tall ? Math.min((w - 12) / 4, (h - f * 4.5) / 12) : Math.min((w - 24) / 3 / 4, (h - f * 1.5) / 4), gap = (w - k * 12) / 4;   // たて長のわくでは 上から順に ならべる
    V.forEach(function (l, i) {
      var x = tall ? (w - k * 4) / 2 : gap + i * (k * 4 + gap), y = tall ? h - 2 - (3 - i) * (k * 4 + f * 1.4) + f * 1.4 : h - k * 4 - 1, no = ok && !ok[i], W = Math.max.apply(null, l.map(function (c) { return c[0]; })) + 1, H = Math.max.apply(null, l.map(function (c) { return c[1]; })) + 1, dx = Math.floor((4 - W) / 2), dy = i ? 0 : Math.floor((4 - H) / 2);
      g.fillStyle = no ? '#ffd9d3' : '#fff'; g.fillRect(x, y, k * 4, k * 4); g.fillStyle = COL[type][0]; l.forEach(function (c) { g.fillRect(x + (c[0] + dx) * k, i ? y + (3 - c[1]) * k : y + (c[1] + dy) * k, k, k); });
      g.strokeStyle = 'rgba(43,28,12,.35)'; g.lineWidth = 1; for (var j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(x + j * k, y); g.lineTo(x + j * k, y + 4 * k); g.moveTo(x, y + j * k); g.lineTo(x + 4 * k, y + j * k); g.stroke(); }
      if (no) { g.strokeStyle = '#d8321f'; g.lineWidth = 3; g.strokeRect(x, y, k * 4, k * 4); } g.fillStyle = no ? '#c62518' : '#2b2340'; g.font = '700 ' + f + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(['うえ', 'まえ', 'よこ'][i], x + k * 2, y - f * 0.3);
    });
  }
  function inPoly(p, v) { var o = false; for (var i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i][1] > p[1]) !== (v[j][1] > p[1]) && p[0] < (v[j][0] - v[i][0]) * (p[1] - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) o = !o; return o; }
  function pickCol(can, cells, px, py, v) {   // さわった所の列 [x,y]（手前から調べる）
    var q = geo(can.clientWidth, can.clientHeight, v), n = near(q), l = order(q).reverse();
    for (var i = 0; i < l.length; i++) { var x = l[i][0], y = l[i][1], z = cells.filter(function (c) { return c[0] === x && c[1] === y; }).length, X = n[0] > 0 ? x + 1 : x, Y = n[1] > 0 ? y + 1 : y, X0 = 2 * x + 1 - X, Y0 = 2 * y + 1 - Y;
      if ([[pos(q, x, y, z), pos(q, x + 1, y, z), pos(q, x + 1, y + 1, z), pos(q, x, y + 1, z)], [pos(q, X, Y0, z), pos(q, X, Y, z), pos(q, X, Y, 0), pos(q, X, Y0, 0)], [pos(q, X0, Y, z), pos(q, X, Y, z), pos(q, X, Y, 0), pos(q, X0, Y, 0)]].some(function (f) { return inPoly([px, py], f); })) return [x, y]; }
    return null;
  }
  // まだ積める列のうち、上の面のまん中が ほかのブロックに かくれている所があるか
  function hidden(can, cells, v) {
    var q = geo(can.clientWidth, can.clientHeight, v); for (var x = 0; x < 4; x++) for (var y = 0; y < 4; y++) { var z = cells.filter(function (c) { return c[0] === x && c[1] === y; }).length, p = pos(q, x + 0.5, y + 0.5, z), k = z < 5 && pickCol(can, cells, p[0], p[1], v); if (k && (k[0] !== x || k[1] !== y)) return true; }
    return false;
  }
  var KIRA = '<svg viewBox="0 0 24 24"><path d="M12 1l3.300 7.400 8 .9-6 5.400 1.700 7.900L12 18.600 5 22.600l1.700-7.900-6-5.400 8-.9z" fill="currentColor" stroke="#7a5200" stroke-width="1.300" stroke-linejoin="round"/></svg>';
  var DODGE = '<svg viewBox="0 0 48 48"><path d="M4 14h18M2 24h14M6 34h18" stroke="#8fd6ff" stroke-width="5" stroke-linecap="round"/><path d="M24 10l18 14-18 14z" fill="#fff" stroke="#1d5f94" stroke-width="3" stroke-linejoin="round"/></svg>';
  var TURN = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 13a7 7 0 1 0 2.500-5.400" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M3 4l1 7 6.500-2.500z" fill="currentColor"/></svg>';
  var PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.200-5L16.500 3.700a2 2 0 0 1 2.800 0l1 1a2 2 0 0 1 0 2.800L9 18.800z" fill="#ffb52e" stroke="#4a3a2a" stroke-width="1.600" stroke-linejoin="round"/><path d="M4 20l1.200-5 3.800 3.800z" fill="#4a3a2a"/></svg>';
  root.Pixel = { TURN: TURN, PEN: PEN, mid: function (can, v) { return geo(can.clientWidth, can.clientHeight, v).oy; }, COL: COL, tile: tile, stone: stone, field: field, home: home, room: room, plans: plans, pickCol: pickCol, hidden: hidden, KIRA: KIRA, DODGE: DODGE, MAXZ: 5 };
})(this);
