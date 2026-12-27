// わざの見た目（炎・葉・岩・電気・水）。画面の上に1枚かさねて描き、終わったら消える。時計は clock.js なので、とめる・早送りも効く。
// Fx.play(場所, { type, lv: 1〜3, a: [口のx, y], b: [相手のx, y, 大きさ], gy: 地面のy })→ 当たった時に終わる約束
// 画面全体の明るさは、1つのわざで1回だけ そっと変える（ちかちか点滅させない）
// Fx.hit(場所, { type, lv, b, gy })→ その場で当たったしるしだけを出す（敵の体当たり用）
(function (root) {
  'use strict';
  var T = root.Clock, TAU = Math.PI * 2, IMPACT = { 1: 360, 2: 520, 3: 760 }, REST = { 1: 320, 2: 420, 3: 560 };
  var PAL = { hi: ['#e8330f', '#ff8a1c', '#ffe680'], mi: ['#1f6fd8', '#4fb4ff', '#eefaff'], tu: ['#7a5230', '#a87a48', '#d9b483'], ku: ['#1f7a2c', '#4cbf3f', '#c6f27a'], ka: ['#ff9800', '#ffe02e', '#ffffff'], li: ['#ffd76a', '#fff1b0', '#ffffff'], ya: ['#2a1248', '#6a35ad', '#c79bff'], kz: ['#2f9c8a', '#7fe0cf', '#f2fffb'], do: ['#8a1c60', '#d0459a', '#ffb6de'], te: ['#4a5461', '#8b97a6', '#dfe6ee'] };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function dot(g, x, y, r) { if (r > 0.3) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } }
  // つぶの集まりを、外側の色→中の色→しんの色の順に3回ぬる。重なって1つの炎・水のかたまりに見える
  function mass(g, L, pal) { [1, 0.7, 0.38].forEach(function (k, i) { g.fillStyle = pal[i]; g.beginPath(); L.forEach(function (p) { dot(g, p[0], p[1] + (i ? p[2] * 0.08 * i : 0), p[2] * k); }); g.fill(); }); }
  function far(a, b, z, n) { return Math.round(n * Math.min(4, Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / z / 0.9))); }   // 相手が遠い画面では、つぶを増やして途切れないようにする
  function flash(g, w, h, c, v) { if (v <= 0) return; g.globalAlpha = v; g.fillStyle = c; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  function leaf(g, x, y, z, r, c) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-z, 0); g.quadraticCurveTo(-z * 0.1, -z * 0.75, z, 0); g.quadraticCurveTo(-z * 0.1, z * 0.75, -z, 0); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(1.2, z * 0.09); g.strokeStyle = '#14561f'; g.stroke(); g.beginPath(); g.moveTo(-z * 1.25, 0); g.lineTo(z * 0.6, 0); g.stroke(); g.restore(); }
  function rockShape() { var o = []; for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, r = rnd(0.78, 1.05); o.push([Math.cos(a) * r, Math.sin(a) * r * 0.9]); } return o; }
  function rock(g, x, y, z, r, S) { g.save(); g.translate(x, y); g.rotate(r); g.scale(z, z); g.beginPath(); S.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.fillStyle = '#9a6c3f'; g.fill(); g.save(); g.clip(); g.rotate(-r); g.fillStyle = '#c9985f'; g.fillRect(-1.2, -1.2, 2.4, 0.85); g.fillStyle = '#6d4825'; g.fillRect(-1.2, 0.35, 2.4, 1); g.restore(); g.lineWidth = 0.13; g.lineJoin = 'round'; g.strokeStyle = '#3f2813'; g.stroke(); g.restore(); }
  function line(g, P, w, c) { g.beginPath(); P.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  function jag(a, b, n, amp) { var P = [a], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; for (var i = 1; i < n; i++) { var q = i / n, o = (i % 2 ? 1 : -1) * rnd(0.4, 1) * amp; P.push([a[0] + dx * q - dy / l * o, a[1] + dy * q + dx / l * o]); } P.push(b); return P; }
  function bolt(g, P, w) { g.lineJoin = 'miter'; g.lineCap = 'round'; line(g, P, w * 1.9, '#ff9800'); line(g, P, w * 1.15, '#ffe02e'); line(g, P, w * 0.45, '#fff'); }

  // 当たった所のしるし。t＝当たってからの時間（ms）
  function burst(type, lv, b, gy) {
    var z = b[2], n = 8 + lv * 5, D = 260 + lv * 90, P = [], i; for (i = 0; i < n; i++) P.push({ a: rnd(0, TAU), v: rnd(0.35, 1) * z * (0.38 + lv * 0.13), r: rnd(0.08, 0.17) * z * (0.8 + lv * 0.2), s: rockShape(), k: rnd(-6, 6) }); var J = {};
    return { ms: D, draw: function (g, t, w, h) {
      if (t < 0 || t > D) return; var q = t / D, e = 1 - (1 - q) * (1 - q), f = 1 - q;
      if (type === 'hi') { if (lv > 1) flash(g, w, h, '#fff3c4', 0.3 - q * 0.9); var L = P.map(function (p) { return [b[0] + Math.cos(p.a) * p.v * e, b[1] + Math.sin(p.a) * p.v * e - z * 0.22 * q, p.r * 1.9 * f]; }); L.push([b[0], b[1], z * (0.2 + lv * 0.07) * Math.min(1, q * 6) * f]); mass(g, L, PAL.hi); }
      else if (type === 'mi' || type === 'li' || type === 'ya' || type === 'do') { mass(g, P.map(function (p) { return [b[0] + Math.cos(p.a) * p.v * e, b[1] + Math.sin(p.a) * p.v * e * 0.9 - z * 0.25 * e + z * 0.75 * q * q, p.r * 1.15 * f]; }), PAL[type]); g.lineWidth = z * 0.05 * f; g.strokeStyle = 'rgba(238,250,255,.9)'; g.beginPath(); g.ellipse(b[0], b[1], z * 0.5 * e, z * 0.36 * e, 0, 0, TAU); g.stroke(); }
      else if (type === 'ku') P.forEach(function (p, i) { g.globalAlpha = Math.min(1, f * 2); leaf(g, b[0] + Math.cos(p.a) * p.v * e, b[1] + Math.sin(p.a) * p.v * e + z * 0.2 * q * q, p.r * 0.95, p.a + p.k * q, i % 3 ? '#4cbf3f' : '#a6e04f'); });
      else if (type === 'kz') { g.globalAlpha = Math.min(1, f * 2); P.slice(0, 5 + lv * 3).forEach(function (p) { moon(g, b[0] + Math.cos(p.a) * p.v * e * 1.1, b[1] + Math.sin(p.a) * p.v * e * 0.9, p.r * 1.7 * (0.5 + 0.5 * f), p.a + q); }); g.globalAlpha = 1; g.lineWidth = z * 0.05 * f; g.strokeStyle = PAL.kz[2]; g.beginPath(); g.ellipse(b[0], b[1], z * 0.5 * e, z * 0.36 * e, 0, 0, TAU); g.stroke(); }
      else if (type === 'te') { g.globalAlpha = Math.min(1, f * 2.5); g.lineCap = 'round'; P.forEach(function (p) { var u = Math.cos(p.a), v = Math.sin(p.a), r = p.v * e * 1.15; g.beginPath(); g.moveTo(b[0] + u * r * 0.6, b[1] + v * r * 0.6); g.lineTo(b[0] + u * r, b[1] + v * r); g.lineWidth = z * 0.035 * f; g.strokeStyle = '#ffd76a'; g.stroke(); }); P.slice(0, 3 + lv).forEach(function (p) { gear(g, b[0] + Math.cos(p.a) * p.v * e, b[1] + Math.sin(p.a) * p.v * 0.7 * e - z * 0.3 * e + z * 0.8 * q * q, p.r * 0.7, p.k * q); }); }
      else if (type === 'tu') { g.globalAlpha = 0.75 * f; g.fillStyle = '#d9c09a'; g.beginPath(); P.forEach(function (p) { dot(g, b[0] + Math.cos(p.a) * p.v * e * 1.1, gy - Math.abs(Math.sin(p.a)) * p.v * 0.4 * e, p.r * (0.9 + e)); }); g.fill(); g.globalAlpha = Math.min(1, f * 2.5); P.slice(0, 5 + lv * 2).forEach(function (p) { rock(g, b[0] + Math.cos(p.a) * p.v * e, b[1] + Math.sin(p.a) * p.v * 0.7 * e - z * 0.3 * e + z * 0.8 * q * q, p.r * 0.6, p.k * q, p.s); }); }
      else { if (lv > 1) flash(g, w, h, '#fffbd0', 0.3 - q * 0.9); var m = Math.floor(t / 60); if (!J[m]) J[m] = P.slice(0, 4 + lv).map(function (p) { var a = rnd(0, TAU), l = z * rnd(0.3, 0.42 + lv * 0.08); return jag([b[0] + Math.cos(a) * z * 0.1, b[1] + Math.sin(a) * z * 0.1], [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], 4, z * 0.07); }); g.globalAlpha = Math.min(1, f * 2); J[m].forEach(function (p) { bolt(g, p, z * 0.028 * (0.8 + lv * 0.2)); }); }
      g.globalAlpha = 1;
    } };
  }

  // 飛んでいく・あらわれる所。t＝始まってからの時間、I＝当たる時間
  var MOVE = {
    hi1: function (a, b, z, I) {                 // 火をふく：口から相手へ広がる炎
      var P = [], n = far(a, b, z, 46); for (var i = 0; i < n; i++) P.push([rnd(0, I * 0.95), rnd(-1, 1), rnd(0.75, 1.2)]);
      return function (g, t) { var L = []; P.forEach(function (p) { var q = (t - p[0]) / (I * 0.62); if (q < 0 || q > 1) return; var wv = Math.sin(t / 45 + p[0]) * z * 0.03 * q; L.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + p[1] * z * 0.19 * q + wv, z * (0.035 + 0.13 * Math.sin(Math.min(1, q * 1.25) * Math.PI * 0.62)) * p[2] * (q > 0.85 ? (1 - q) / 0.15 : 1)]); }); mass(g, L, PAL.hi); };
    },
    hi2: function (a, b, z, I, gy, pal) {                 // 火の玉：口の前でふくらんでから、尾を引いて飛ぶ
      var P = []; for (var i = 0; i < 26; i++) P.push([i / 26, rnd(-1, 1), rnd(-1, 1)]);
      function at(q) { q = cl(q); var e = q * q; return [a[0] + z * 0.12 + (b[0] - a[0] - z * 0.12) * e, a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * z * 0.22]; }
      return function (g, t) { if (t > I) return; var gr = cl(t / (I * 0.35)), q = (t - I * 0.35) / (I * 0.65), L = []; P.forEach(function (p) { var c = at(q - p[0] * 0.3), k = 1 - p[0]; L.push([c[0] + p[1] * z * 0.07, c[1] + p[2] * z * 0.07 - p[0] * z * 0.05, z * 0.2 * gr * (0.25 + 0.75 * k) * (q > 0 || p[0] < 0.4 ? 1 : 0)]); }); var c = at(q); L.push([c[0], c[1], z * 0.25 * gr * (1 + 0.06 * Math.sin(t / 25))]); mass(g, L, pal || PAL.hi); };
    },
    hi3: function (a, b, z, I, gy, pal) {                 // 太陽：空で大きくなって落ちてくる
      return function (g, t, w, h) { if (t > I) return; flash(g, w, h, pal ? pal[0] : '#7a1500', 0.28 * cl(t / 200) * cl((I - t) / 120)); var gr = cl(t / (I * 0.5)), q = cl((t - I * 0.55) / (I * 0.45)), y0 = Math.max(z * 0.42, b[1] - z * 1.35), x = b[0] - z * 0.5 * (1 - q * q), y = y0 + (b[1] - y0) * q * q, r = z * 0.42 * gr; g.save(); g.translate(x, y); g.rotate(t / 420); g.fillStyle = pal ? pal[1] : '#ff8a1c'; g.beginPath(); for (var i = 0; i < 24; i++) { var A = i / 24 * TAU, R = r * (i % 2 ? 1.08 : 1.42 + 0.08 * Math.sin(t / 40 + i)); g.lineTo(Math.cos(A) * R, Math.sin(A) * R); } g.closePath(); g.fill(); g.restore(); mass(g, [[x, y, r * 1.1]], pal || ['#ff5a14', '#ffb52e', '#fff2ad']); };
    },
    ku1: function (a, b, z, I) {                 // 葉っぱ：くるくる回って飛ぶ
      var P = []; for (var i = 0; i < 7; i++) P.push([i * I * 0.06, (i % 2 ? 1 : -1) * rnd(0.12, 0.34), rnd(0, 6), rnd(0.085, 0.12)]);
      return function (g, t) { P.forEach(function (p, i) { var q = (t - p[0]) / (I - p[0] * 0.6); if (q < 0 || q > 1) return; leaf(g, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * p[1] * z, z * p[3], p[2] + t / 55, i % 3 ? '#4cbf3f' : '#a6e04f'); }); };
    },
    ku2: function (a, b, z, I, gy) {             // つる：地面からのびて、相手をたたく
      return function (g, t, w, h, over) { var k = over > 0 ? cl(1 - over / 260) : 1; [[-0.62, 0.25, 0], [0.6, -0.2, 0.12], [-0.3, 0.45, 0.24]].forEach(function (v) { var q = cl((t / I - v[2]) / (1 - v[2])) * k, n = 22, P = [], x0 = b[0] + v[0] * z, bend = Math.pow(q, 3); for (var i = 0; i <= n * q; i++) { var s = i / n; P.push([x0 + (v[1] * z - v[0] * z * 0.2) * s * s * bend * 2.1 - Math.sin(s * 5) * z * 0.09 * (1 - bend) * Math.sign(v[0]), gy - Math.sin(s * (1.5 + bend * 0.75)) * z * 0.98]); } if (P.length < 2) return; g.lineCap = g.lineJoin = 'round'; line(g, P, z * 0.105, '#14561f'); line(g, P, z * 0.07, '#3fae3a'); line(g, P, z * 0.02, '#a6e04f'); for (i = 4; i < P.length; i += 5) leaf(g, P[i][0], P[i][1], z * 0.075, i % 2 ? -0.7 : 2.4, '#6ed04c'); }); };
    },
    ku3: function (a, b, z, I, gy) {             // 森のあらし：葉っぱのたつまき
      var P = []; for (var i = 0; i < 40; i++) P.push([rnd(0, 1), rnd(0, TAU), rnd(0.8, 1.15), rnd(0.06, 0.105)]);
      return function (g, t, w, h, over) { var k = cl(t / (I * 0.4)) * (over > 0 ? cl(1 - over / 380) : 1), cx = b[0]; g.globalAlpha = k; g.lineCap = 'round'; for (var j = 0; j < 7; j++) { var y = gy - j / 6 * z * 1.25, r = z * (0.2 + j * 0.065); g.beginPath(); g.ellipse(cx + Math.sin(t / 90 + j) * z * 0.04, y, r, r * 0.24, 0, t / 130 + j, t / 130 + j + 4.2); g.lineWidth = z * 0.035; g.strokeStyle = j % 2 ? 'rgba(225,255,205,.6)' : 'rgba(120,205,105,.6)'; g.stroke(); } P.forEach(function (p, i) { var s = (p[0] + t / 900) % 1, r = z * (0.22 + s * 0.42) * p[2], A = p[1] + t / 125; leaf(g, cx + Math.cos(A) * r, gy - s * z * 1.3 + Math.sin(A) * r * 0.24, z * p[3], A * 1.4, i % 3 ? '#4cbf3f' : '#a6e04f'); }); g.globalAlpha = 1; };
    },
    tu1: function (a, b, z, I) {                 // 小石：山なりに投げる
      var P = []; for (var i = 0; i < 6; i++) P.push([i * I * 0.055, rnd(0.2, 0.5), rnd(0.05, 0.085), rockShape(), rnd(-0.16, 0.16)]);
      return function (g, t) { P.forEach(function (p) { var q = (t - p[0]) / (I - p[0] * 0.6); if (q < 0 || q > 1) return; rock(g, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] + p[4] * z - a[1]) * q - Math.sin(q * Math.PI) * p[1] * z, z * p[2], t / 70, p[3]); }); };
    },
    tu2: function (a, b, z, I) {                 // 岩おとし：上から大きな岩
      var P = [[-0.27, 0, 0.19], [0.25, 0.14, 0.17], [0, 0.26, 0.26]].map(function (p) { return p.concat([rockShape()]); });
      return function (g, t, w, h, over) { P.forEach(function (p) { var q = (t / I - p[1]) / (0.74); if (q < 0) return; var e = cl(q), y1 = b[1] - z * 0.12, o = Math.max(0, (q - 1) * I * 0.74), hop = o ? Math.sin(cl(o / 220) * Math.PI) * z * 0.16 - Math.max(0, o - 220) / 200 * z * 0.6 : 0; g.globalAlpha = over > 0 ? cl(1.6 - over / 220) : 1; rock(g, b[0] + p[0] * z + (o ? p[0] * z * 0.5 * cl(o / 300) : 0), -z * 0.3 + (y1 + z * 0.3) * e * e - hop, z * p[2], t / 260 * (p[0] < 0 ? -1 : 1), p[3]); }); g.globalAlpha = 1; };
    },
    tu3: function (a, b, z, I, gy) {             // 大地わり：とがった岩が、足もとから相手まで次々に出る
      var n = 7, P = []; for (var i = 0; i < n; i++) P.push([i / (n - 1), rnd(-0.12, 0.12)]);
      return function (g, t, w, h, over) { var x0 = a[0] + z * 0.15, k = over > 0 ? cl(1 - (over - 200) / 300) : 1; P.forEach(function (p, i) { var q = cl((t - p[0] * I * 0.8) / (I * 0.2)) * k; if (!q) return; var x = x0 + (b[0] - x0) * p[0], H = z * (0.2 + 0.85 * p[0] * p[0]) * (1 - (1 - q) * (1 - q)), W = z * (0.1 + 0.16 * p[0]), l = p[1] * z; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - W, gy); g.lineTo(x + l, gy - H); g.lineTo(x + W, gy); g.closePath(); g.fillStyle = '#7a5230'; g.fill(); g.beginPath(); g.moveTo(x - W, gy); g.lineTo(x + l, gy - H); g.lineTo(x + W * 0.1, gy); g.closePath(); g.fillStyle = '#c9985f'; g.fill(); g.beginPath(); g.moveTo(x - W, gy); g.lineTo(x + l, gy - H); g.lineTo(x + W, gy); g.lineWidth = z * 0.025; g.strokeStyle = '#3f2813'; g.stroke(); }); };
    },
    ka1: function (a, b, z, I) { var J = {}; return function (g, t) { if (t > I + 60) return; var m = Math.floor(t / 55), q = cl(t / (I * 0.7)); if (!J[m]) J[m] = jag(a, [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], 8, z * 0.1); bolt(g, J[m], z * 0.035); }; },
    ka2: function (a, b, z, I) { return sky([[0, I * 0.8]], b, z, 0.06, I); },
    ka3: function (a, b, z, I) { return sky([[-0.42, I * 0.25], [0.4, I * 0.5], [-0.15, I * 0.68], [0.05, I * 0.86]], b, z, 0.075, I); },
    mi1: function (a, b, z, I, gy, pal) {                 // 水でっぽう：まっすぐな水
      var P = [], n = far(a, b, z, 60); for (var i = 0; i < n; i++) P.push([i / n * I * 0.95, rnd(-1, 1), rnd(0.8, 1.2)]);
      return function (g, t) { var L = []; P.forEach(function (p) { var q = (t - p[0]) / (I * 0.5); if (q < 0 || q > 1) return; L.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * z * 0.06 + p[1] * z * 0.035 * q, z * (0.045 + 0.04 * q) * p[2]]); }); mass(g, L, pal || PAL.mi); };
    },
    mi2: function (a, b, z, I, gy, pal) {             // うずしお：相手をまわる水
      return function (g, t, w, h, over) { var k = cl(t / (I * 0.5)) * (over > 0 ? cl(1 - over / 300) : 1); if (!k) return; var L = []; for (var j = 0; j < 3; j++) for (var i = 0; i < 70; i++) { var s = i / 70, A = t / 75 + j * TAU / 3 - s * 3.6, r = z * (0.64 - 0.12 * j) * (0.6 + 0.4 * k); L.push([b[0] + Math.cos(A) * r, gy - z * (0.12 + j * 0.27) + Math.sin(A) * r * 0.3, z * 0.085 * (1 - s) * k]); } mass(g, L, pal || PAL.mi); };
    },
    mi3: function (a, b, z, I, gy) {             // 大波：左から画面をわたる
      return function (g, t, w, h, over) { var q = t / I, x = -z * 0.9 + (b[0] + z * 0.1 + z * 0.9) * q, k = over > 0 ? cl(1 - over / 420) : 1, H = z * 1.25 * cl(q * 2.5 + 0.35) * k; if (!H) return; g.beginPath(); g.moveTo(x - z * 2.6, h); g.lineTo(x - z * 2.6, gy - H * 0.12); g.bezierCurveTo(x - z * 1.1, gy - H * 0.2, x - z * 0.75, gy - H * 1.05, x + z * 0.05, gy - H); g.bezierCurveTo(x + z * 0.42, gy - H * 0.94, x + z * 0.42, gy - H * 0.62, x + z * 0.22, gy - H * 0.56); g.bezierCurveTo(x + z * 0.2, gy - H * 0.8, x - z * 0.2, gy - H * 0.55, x + z * 0.1, gy + z * 0.08); g.lineTo(x + z * 0.1, h); g.closePath(); g.fillStyle = 'rgba(36,120,220,.94)'; g.fill(); g.save(); g.clip(); [['#4fb4ff', 0.2], ['#1f6fd8', 0.48], ['#4fb4ff', 0.72]].forEach(function (c, i) { g.beginPath(); for (var X = x - z * 2.6; X <= x + z * 0.6; X += 12) g.lineTo(X, gy - H * (1.02 - c[1]) * (0.18 + 0.82 * Math.pow(cl((X - x + z * 1.7) / (z * 1.7)), 2)) + Math.sin(X / 26 + t / 70 + i) * 4); g.lineWidth = z * 0.05; g.strokeStyle = c[0]; g.stroke(); }); g.restore(); var L = []; for (var i = 0; i < 13; i++) { var s = i / 12, A = -2.5 + s * 3.4; L.push([x + z * 0.05 + Math.cos(A) * z * 0.32 - (1 - s) * z * 0.25, gy - H * 0.82 + Math.sin(A) * H * 0.2 + (1 - s) * H * 0.08, z * (0.075 + 0.03 * Math.sin(i * 2 + t / 50)) * k]); } g.fillStyle = '#fff'; g.beginPath(); L.forEach(function (p) { dot(g, p[0], p[1], p[2]); }); g.fill(); };
    }
  };
  // 光と闇：玉・柱・うず・大きな玉。形は 火と水のものを、色を替えて使う
  function dye(k, t) { return function (a, b, z, I, gy) { return MOVE[k](a, b, z, I, gy, PAL[t]); }; }
  MOVE.li1 = dye('hi2', 'li'); MOVE.li3 = dye('hi3', 'li'); MOVE.ya1 = dye('hi2', 'ya'); MOVE.ya2 = dye('mi2', 'ya'); MOVE.ya3 = dye('hi3', 'ya');
  // ドク：しずく・どろのうず・大きなあわ。形は ほかの属性のものを、色を替えて使う
  MOVE.do1 = dye('mi1', 'do'); MOVE.do2 = dye('hi2', 'do'); MOVE.do3 = function (a, b, z, I, gy) {   // 毒のあわ：足もとから わいて、相手をつつむ
    var P = []; for (var i = 0; i < 22; i++) P.push([rnd(0, I * 0.6), rnd(-0.62, 0.62), rnd(0.07, 0.17), rnd(0, 6)]);
    var S = MOVE.mi2(a, b, z, I, gy, PAL.do);
    return function (g, t, w, h, over) { S(g, t, w, h, over); var k = over > 0 ? cl(1 - over / 380) : 1; P.forEach(function (p) { var q = (t - p[0]) / (I * 0.7); if (q < 0 || q > 1.3) return; var x = b[0] + p[1] * z + Math.sin(t / 130 + p[3]) * z * 0.05, y = gy - q * z * 1.1, r = z * p[2] * Math.min(1, q * 4) * k; if (r < 0.5) return; g.globalAlpha = 0.85 * k; g.fillStyle = PAL.do[1]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = PAL.do[0]; g.stroke(); g.fillStyle = PAL.do[2]; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.24, 0, TAU); g.fill(); g.globalAlpha = 1; }); };
  };
  // カゼ：三日月の風・たつまき・大たつまき
  function moon(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.arc(0, 0, r, -1.25, 1.25); g.quadraticCurveTo(r * 0.55, 0, r * Math.cos(1.25), -r * Math.sin(1.25)); g.closePath(); g.fillStyle = PAL.kz[1]; g.fill(); g.lineWidth = r * 0.09; g.strokeStyle = PAL.kz[0]; g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.88, -0.8, 0.8); g.strokeStyle = PAL.kz[2]; g.stroke(); g.restore(); }
  function twist(g, x, gy, z, t, k, H) { g.lineCap = 'round'; g.globalAlpha = k; for (var j = 0; j < 9; j++) { var r = z * (0.13 + j * 0.055), y = gy - j / 8 * z * H; [[0.075, PAL.kz[0]], [0.045, j % 2 ? PAL.kz[2] : PAL.kz[1]]].forEach(function (c) { g.beginPath(); g.ellipse(x + Math.sin(t / 95 + j * 0.8) * z * 0.05, y, r, r * 0.26, 0, t / 85 + j, t / 85 + j + 4.4); g.lineWidth = z * c[0]; g.strokeStyle = c[1]; g.stroke(); }); } g.globalAlpha = 1; }
  MOVE.kz1 = function (a, b, z, I) { var P = [[0, -0.16], [0.16, 0.14], [0.32, -0.02]], A = Math.atan2(b[1] - a[1], b[0] - a[0]); return function (g, t) { P.forEach(function (p) { var q = (t / I - p[0]) / (1 - p[0]); if (q < 0 || q > 1) return; moon(g, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * p[1] * z, z * (0.12 + 0.1 * q), A); }); }; };
  MOVE.kz2 = function (a, b, z, I, gy) { return function (g, t, w, h, over) { var q = cl(t / I); twist(g, a[0] + (b[0] - a[0]) * q * q, gy, z, t, cl(t / 160) * (over > 0 ? cl(1 - over / 320) : 1), 1); }; };
  MOVE.kz3 = function (a, b, z, I, gy) { return function (g, t, w, h, over) { var q = cl(t / (I * 0.8)), k = cl(t / 160) * (over > 0 ? cl(1 - over / 420) : 1), e = 1 - (1 - q) * (1 - q); [-1, 1].forEach(function (d) { twist(g, b[0] + d * z * 1.1 * (1 - e), gy, z * 0.75, t * d, k * (1 - q * 0.6), 1.2); }); twist(g, b[0], gy, z * (0.7 + 0.45 * q), t, k * q, 1.3); }; };
  // テツ：歯車を投げる・鉄の玉が落ちる・大きな歯車が ころがる
  function gear(g, x, y, r, a) { var i, A, n = 8; g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round'; g.beginPath(); for (i = 0; i < n * 4; i++) { A = (i - 0.5) / (n * 4) * TAU; var R = i % 4 < 2 ? r : r * 0.76; g.lineTo(Math.cos(A) * R, Math.sin(A) * R); } g.closePath(); g.fillStyle = PAL.te[1]; g.fill(); g.lineWidth = r * 0.1; g.strokeStyle = PAL.te[0]; g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.56, 0, TAU); g.fillStyle = PAL.te[2]; g.fill(); g.beginPath(); g.arc(0, 0, r * 0.26, 0, TAU); g.fillStyle = PAL.te[0]; g.fill(); g.restore(); }
  MOVE.te1 = function (a, b, z, I) { var P = []; for (var i = 0; i < 5; i++) P.push([i * I * 0.07, rnd(0.15, 0.4), rnd(0.07, 0.11), rnd(-0.14, 0.14)]); return function (g, t) { P.forEach(function (p) { var q = (t - p[0]) / (I - p[0] * 0.6); if (q < 0 || q > 1) return; gear(g, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] + p[3] * z - a[1]) * q - Math.sin(q * Math.PI) * p[1] * z, z * p[2], t / 80); }); }; };
  MOVE.te2 = function (a, b, z, I) { return function (g, t, w, h, over) { var q = cl(t / I), o = Math.max(0, over), y = -z * 0.3 + (b[1] + z * 0.2) * q * q - (o ? Math.sin(cl(o / 240) * Math.PI) * z * 0.12 : 0), r = z * 0.27; g.globalAlpha = o ? cl(1.7 - o / 220) : 1; g.beginPath(); g.arc(b[0], y, r, 0, TAU); g.fillStyle = PAL.te[0]; g.fill(); g.beginPath(); g.arc(b[0] - r * 0.1, y - r * 0.1, r * 0.8, 0, TAU); g.fillStyle = PAL.te[1]; g.fill(); g.beginPath(); g.arc(b[0] - r * 0.36, y - r * 0.4, r * 0.22, 0, TAU); g.fillStyle = PAL.te[2]; g.fill(); g.globalAlpha = 1; }; };
  MOVE.te3 = function (a, b, z, I, gy) { return function (g, t, w, h, over) { var q = cl(t / I), k = over > 0 ? cl(1 - over / 380) : 1, r = z * 0.5; g.globalAlpha = k; [[-0.95, 0.5], [0, 1]].forEach(function (p) { var R = r * p[1], x = a[0] + (b[0] - a[0]) * q * (0.4 + 0.6 * q) + p[0] * z * 0.8 + Math.max(0, over) / 380 * z * 0.4; gear(g, x, gy - R, R, x / R); }); g.globalAlpha = 1; }; };
  MOVE.li2 = function (a, b, z, I, gy) {         // 光の柱：空から相手をつつむ
    return function (g, t, w, h, over) { var k = over > 0 ? cl(1 - over / 340) : 1, q = cl(t / I), W = z * 0.42 * (0.15 + 0.85 * q * q) * k; flash(g, w, h, '#fff6cf', 0.16 * q * k); [['rgba(255,215,106,.5)', 1.35], ['rgba(255,241,176,.8)', 1], ['#ffffff', 0.5]].forEach(function (c) { g.fillStyle = c[0]; g.beginPath(); g.moveTo(b[0] - W * c[1] * 0.75, 0); g.lineTo(b[0] + W * c[1] * 0.75, 0); g.lineTo(b[0] + W * c[1], gy); g.ellipse(b[0], gy, W * c[1], W * c[1] * 0.25, 0, 0, Math.PI); g.closePath(); g.fill(); }); };
  };
  function sky(L, b, z, wd, I) { var P = L.map(function (l) { return [l, jag([b[0] + l[0] * z * 0.6 + rnd(-0.2, 0.2) * z, -20], [b[0] + l[0] * z * 0.7, b[1] + z * 0.2], 7, z * 0.13)]; }); return function (g, t, w, h) { if (t < I) flash(g, w, h, '#1d1546', 0.38 * cl(t / 160) * cl((I - t) / 120)); P.forEach(function (p) { var o = t - p[0][1]; if (o < 0 || o > 240) return; g.globalAlpha = o < 150 ? 1 : 1 - (o - 150) / 90; bolt(g, p[1], z * wd); g.globalAlpha = 1; }); }; }

  function run(ar, move, bs, I, end, still) {
    var c = document.createElement('canvas'), d = ar.clientWidth > 800 ? 1 : Math.min(2, root.devicePixelRatio || 1), w = ar.clientWidth, h = ar.clientHeight, g, t0 = T.now, ok, pr = new Promise(function (f) { ok = f; }); c.className = 'fx'; c.width = w * d; c.height = h * d; g = c.getContext('2d'); ar.appendChild(c);
    function put(t) { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (move) move(g, Math.min(t, I + 900), w, h, t - I); bs.draw(g, t - I, w, h); }
    if (still) { put(I + 90); T.wait(320).then(function () { c.remove(); }); T.wait(250).then(ok); return pr; }   // えの うごき「とめる」のときは、動かない1枚だけ
    (function loop() { if (!c.isConnected) return; var t = T.now - t0; if (t >= end) return c.remove(); put(t); requestAnimationFrame(loop); })();
    T.wait(I).then(ok); return pr;
  }
  root.Fx = {
    play: function (ar, o) { var lv = o.lv || 1, I = IMPACT[lv]; return run(ar, MOVE[o.type + lv](o.a, o.b, o.b[2], I, o.gy), burst(o.type, lv, o.b, o.gy), I, I + REST[lv], T.still); },
    hit: function (ar, o) { var b = burst(o.type, o.lv || 1, o.b, o.gy); return run(ar, null, b, 0, b.ms, T.still); }
  };
})(this);
