// しゅうかんの街の絵（2026-12-28、本人依頼「シムシティみたいに街ができる」「発展するほどモンスターが増える」）。お子さんの画面（shuukan.js）と親の画面（../enkaku/shuukan.js）が使う
// ・形は中継の 習慣.gs が返す l＝[[土地の番号, 種類, 進み（0〜6、7＝完成）, 1つ目の建物か, モンスター, だれ], …]。だれ＝'me' 自分・'dad' お父さんの勉強・ほか
// ・土地の番号 → 場所は place()。番号は増えるだけなので、街が広がっても、前の建物は動かない
// ・建物の絵は img/shu/（自分の家の形 tochi/machi.js と同じ作りの立体を、斜めから書き出した物）。古い iPad で軽いように、画面の大きさに縮めた物を1回だけ作って使い回す
// ・お父さんの建てかけの所の看板には、前の日の勉強の量を、明かり（0〜5）で出す
// ・モンスターは、住んでいる建物のまわりの道を歩く。同時に歩くのは WALK 体まで。残りの子は家の中にいて、建物をさわると出てくる
(function (root) {
  'use strict';
  var SP = {ie:[431,340],hatake:[431,262],mise:[431,327],kouen:[431,262],ike:[431,249],pan:[431,340],fusha:[431,340],tosho:[431,379],tokei:[431,340],ie2:[431,340],eki:[431,340],gakko:[431,366],mansion:[431,496],byoin:[431,379],shiro:[431,489],ki:[431,314]}, KIND = ['ie', 'mise', 'kouen', 'eki', 'pan', 'ike', 'gakko', 'ie2', 'hatake', 'tosho', 'mansion', 'fusha', 'byoin', 'tokei', 'shiro'], WALK = 10, WEEK = 7, CAP = 7;
  var ORDER = [], OG = 2;
  // 土地の番号 → [a, b]。はじめは 4×4、いっぱいになったら外側へ2列ずつ
  function place(n) {
    while (ORDER.length <= n) { OG += 2; var g = OG, o = []; for (var i = 0; i < g * g; i++) { var a = i % g, b = i / g | 0; if (g > 4 && Math.max(a, b) < g - 2) continue; o.push([(a * 7 + b * 5 + a * b * 3) % 11, i, a, b]); } o.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).forEach(function (x) { ORDER.push([x[2], x[3]]); }); } return ORDER[n];
  }
  function size(l) { var g = 4; l.forEach(function (e) { var p = place(e[0]); while (Math.max(p[0], p[1]) >= g) g += 2; }); return g; }
  // できた日数 n の時の、建物の見え方（0〜1）。1つ目の建物は、日ごとに 1・4・9…と増える。2つ目からは毎日同じ
  function part(r, first) { if (!r) return 0; if (r >= WEEK) return 1; if (!first) return 0.1 + 0.9 * r / WEEK; for (var t = 0, i = 1; i <= r; i++) t += i * i; return 0.1 + 0.9 * t / 140; }
  function blocks(n) { var m = Math.min(n, CAP); return m * m; }
  var X = { KIND: KIND, SP: SP, place: place, size: size, part: part, blocks: blocks };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.ShuMachi = X;

  function poly(g, c) { g.fillStyle = c; g.beginPath(); for (var i = 2; i < arguments.length; i++) g.lineTo(arguments[i][0], arguments[i][1]); g.fill(); }
  X.block = function (g, x, y, s, c) { g.fillStyle = c; g.fillRect(x, y, s, s); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(x, y, s, s * 0.2); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + s * 0.82, s, s * 0.18); g.fillRect(x + s * 0.9, y, s * 0.1, s); };
  function brick(g, x, y, s) { X.block(g, x, y, s, '#ff5a4e'); }
  function crane(tall, u, v) { return Math.max(17, tall * u / v + 3); }
  // 島の奥のかど（P(0, 0)）より、どれだけ上に出るか（px）。u＝1ブロック、v＝クレーンと看板の1目もり
  function above(e, u, v, o) {
    var q = place(e[0]), b = (q[0] + q[1]) * 5.5 * u, open = e[2] < WEEK, y = open && e[5] === 'dad' && o.dad && o.dad.y, tall = e[1] ? SP[e[1]][1] / 26 : 9, m = e[1] ? tall * u - 11 * u - b : 0;
    if (e[5] === 'dad') m = Math.max(m, 14.8 * v * (open ? 1 : 0.5) - 10.8 * u - b); if (y === 'ok' || y === 'no') m = Math.max(m, (crane(tall, u, v) + 1.4) * v - 3 * u - b); return y === 'rest' ? Math.max(m, 10.5 * v - 9 * u - b) : m;
  }
  // E＝{ dir: img/shu/ の場所, v: '?v=…', pic(番号) → { idle, joy, flip, wd } か null }
  X.make = function (E) {
    var IM = {}, SC = {}, su = 0, last = null;
    function img(u) { var i = IM[u]; if (!i) { i = IM[u] = new Image(); i.onload = function () { i.ok = 1; if (M.onload) M.onload(); }; i.onerror = function () { setTimeout(function () { delete IM[u]; if (M.onload) M.onload(); }, 4000); }; i.src = u; }   // 電波が無くて読めなかった絵は、4秒あけて読み直す
      return i.ok ? i : null; }
    function small(u, w, h) { var k = u + '|' + Math.round(w), c = SC[k], i; if (c) return c; i = img(u); if (!i) return null; c = SC[k] = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; }
    function url(k) { return E.dir + k + '.webp' + (E.v || ''); }
    var M = { img: img, url: url, onload: null, ready: function (l) { return Promise.all(l.map(function (u) { return new Promise(function (ok) { var t = Date.now(); (function w() { if (img(u) || Date.now() - t > 6000) ok(); else setTimeout(w, 60); })(); }); })); } };
    // 歩く子：新しく来た順に4体と、残りは日替わり
    M.walkers = function (l, day) { var r = l.filter(function (e) { return e[2] >= WEEK && e[4]; }), a = r.slice(-4), b = r.slice(0, -4); if (b.length) { var k = (day || 0) % b.length; b = b.slice(k).concat(b.slice(0, k)); } return a.concat(b).slice(0, WALK); };
    // o＝{ t: ms, day, f: 自分の現場の見え方（動きの途中）, hide: 出さない土地の番号, fly: 印を出さない, joy, mate: 相棒の絵, still, hop: { q, t0 } さわった建物, dad: { y, w } }
    M.draw = function (cv, l, o) {
      var r = cv.getBoundingClientRect(), d = Math.min(1.6, root.devicePixelRatio || 1), w = r.width, h = r.height; if (!w || !h) return null; var W = Math.round(w * d), H = Math.round(h * d), i; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      var g = cv.getContext('2d'), t = o.t || 0, N = size(l), L = N * 11 + 2, u = Math.min(w / (L * 1.732 + 4), h * 0.93 / (L + 16)), ox = w / 2, bw = Math.min(w, h * 1.6) / 110, up = 0, oy = 0;
      // 奥の建物・クレーン・看板の先まで、画面に入る大きさにする（横向きの低い画面で、上が切れないように）
      for (i = 0; i < 60; i++) { up = Math.max.apply(null, [2 * u].concat(l.map(function (e) { return above(e, u, Math.max(u, bw), o); }))) + 6; if (up + (L + 3) * u + h * 0.02 <= h) break; u *= 0.98; }
      oy = Math.max(up, Math.min(h - L * u - h * 0.045, (h - (L - 8) * u) / 2)); g.setTransform(d, 0, 0, d, 0, 0); if (su !== u * d) { SC = {}; su = u * d; }
      function P(X, Z, Y) { return [ox + (X - Z) * 0.866 * u, oy + (X + Z) * 0.5 * u - (Y || 0) * u]; }
      var G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#a9e2fa'); G.addColorStop(1, '#3fa3dc'); g.fillStyle = G; g.fillRect(0, 0, w, h);
      var c0 = P(0, 0), c1 = P(L, 0), c2 = P(L, L), c3 = P(0, L), D = 2 * u; function dn(q) { return [q[0], q[1] + D]; }
      poly(g, 'rgba(255,255,255,.4)', P(-1, -1), P(L + 1.4, -1), dn(P(L + 1.4, L + 1.4)), dn(P(-1, L + 1.4))); poly(g, '#a8713f', c3, c2, dn(c2), dn(c3)); poly(g, '#83552e', c2, c1, dn(c1), dn(c2)); poly(g, '#9aa1b0', c0, c1, c2, c3);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = u * 0.18; g.setLineDash([u * 1.1, u * 1.1]); for (i = 0; i <= N; i++) [[P(0, i * 11 + 1), P(L, i * 11 + 1)], [P(i * 11 + 1, 0), P(i * 11 + 1, L)]].forEach(function (q) { g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke(); }); g.setLineDash([]);
      function spr(k, a, b, f, al) { var s = SP[k], z = k === 'ki' ? 0.72 : 1, q = P(a * 11 + 6.5 + 4.5 * z, b * 11 + 6.5 + 4.5 * z), sw = s[0] / 26 * u * z, sh = s[1] / 26 * u * z, i = small(url(k), sw * d, sh * d); if (!i) return; if (al) { g.globalAlpha = al; g.drawImage(i, q[0] - sw / 2, q[1] - sh, sw, sh); g.globalAlpha = 1; } if (f > 0) g.drawImage(i, 0, i.height * (1 - f), i.width, i.height * f, q[0] - sw / 2, q[1] - sh * f, sw, sh * f); }
      var at = {}, list = [], big = Math.max(u, bw), me = null, hit = []; l.forEach(function (e) { at[place(e[0]).join()] = e; if (e[5] === 'me' && e[2] < WEEK && e[0] !== o.hide) me = e; }); if (o.cur != null) l.forEach(function (e) { if (e[0] === o.cur) me = e; });
      function lot(a, b) {
        var e = at[a + ',' + b], X = a * 11 + 2, Z = b * 11 + 2; if (e && e[0] === o.hide) e = null; var open = e && e[2] < WEEK;
        poly(g, open ? '#c99a63' : (a + b) % 2 ? '#79cb5c' : '#6cc24e', P(X, Z), P(X + 9, Z), P(X + 9, Z + 9), P(X, Z + 9)); if (!e) { if ((a * 3 + b) % 3 !== 1) spr('ki', a, b, 1); return; }
        var f = e === me && o.f != null ? o.f : part(e[2], e[3]), c = P(X + 4.5, Z + 4.5), dad = e[5] === 'dad', V = open && dad && o.dad; hit.push([e, c[0], c[1], u]);
        if (e[1]) spr(e[1], a, b, f, f < 1 ? 0.3 : 0); else { g.fillStyle = '#fff'; g.font = '800 ' + u * 6 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', c[0], c[1]); }
        if (open) [[X, Z + 9], [X + 4.5, Z + 9], [X + 9, Z + 9], [X + 9, Z + 4.5], [X + 9, Z]].forEach(function (q) { var z = P(q[0], q[1]); poly(g, '#ff8a2a', [z[0] - u * 0.6, z[1]], [z[0] + u * 0.6, z[1]], [z[0], z[1] - u * 1.7]); });
        if (V) site(V, X, Z, e[1] ? SP[e[1]][1] / 26 : 9);
        if (dad) { var bg = big, big1 = open ? bg : bg * 0.5; (function (big) { var z = P(X + 9.6, Z + 8), s = big * 6.4; g.fillStyle = '#7d4a26'; g.fillRect(z[0] - big * 0.35, z[1] - big * 8, big * 0.7, big * 8); g.fillStyle = '#fff'; g.strokeStyle = '#d2573e'; g.lineWidth = big * 0.7; g.beginPath(); g.rect(z[0] - s / 2, z[1] - big * 8 - s, s, s); g.fill(); g.stroke(); g.fillStyle = '#000'; g.font = big * 4.8 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('📖', z[0], z[1] - big * 8 - s * 0.46); if (V && V.w > 0) for (var j = 0; j < 5; j++) { g.fillStyle = j < V.w ? '#ffd034' : '#4a5470'; g.strokeStyle = '#17233d'; g.lineWidth = big * 0.25; g.beginPath(); g.rect(z[0] + (j - 2.5) * big * 1.5 + big * 0.1, z[1] - big * 7.2, big * 1.3, big * 1.5); g.fill(); g.stroke(); } })(big1); }
      }
      // お父さんの建てかけの所：前の日の様子。黄色いクレーン＝勉強した・パラソル＝休みの日・灰色のクレーンと青いシート＝しなかった
      function site(V, X, Z, tall) {
        var q = P(X + 0.6, Z + 1.4), v = big, y = q[1], x = q[0], top = crane(tall, u, v); if (V.y === 'no') { poly(g, '#3f7fc4', P(X + 0.6, Z + 8.4, 3.4), P(X + 8.4, Z + 8.4, 3.4), P(X + 8.4, Z + 8.4), P(X + 0.6, Z + 8.4)); poly(g, '#2f66a3', P(X + 8.4, Z + 8.4, 3.4), P(X + 8.4, Z + 0.6, 3.4), P(X + 8.4, Z + 0.6), P(X + 8.4, Z + 8.4)); poly(g, '#5b9ad8', P(X + 0.6, Z + 0.6, 3.4), P(X + 8.4, Z + 0.6, 3.4), P(X + 8.4, Z + 8.4, 3.4), P(X + 0.6, Z + 8.4, 3.4)); }
        if (V.y === 'rest') { q = P(X + 4.5, Z + 9.6); x = q[0]; y = q[1]; g.fillStyle = '#7a5a3a'; g.fillRect(x - v * 0.3, y - v * 8, v * 0.6, v * 8); ['#ff5a4e', '#fff', '#ff5a4e', '#fff', '#ff5a4e'].forEach(function (c, i) { poly(g, c, [x, y - v * 10.5], [x - v * 5 + i * v * 2, y - v * 7], [x - v * 3 + i * v * 2, y - v * 7]); }); return; }
        if (V.y !== 'ok' && V.y !== 'no') return; var c = V.y === 'ok' ? '#ffc21a' : '#9aa1ab', sw = V.y === 'ok' && !o.still ? Math.sin(t / 900) * v * 2 : 0; g.strokeStyle = '#3b3f4a'; g.lineWidth = v * 0.35; g.fillStyle = c; [[-0.7, -top, 1.4, top], [-4, -top - 1.2, 16, 1.4], [-4, -top + 0.2, 2.4, 1.8]].forEach(function (z) { g.beginPath(); g.rect(x + z[0] * v, y + z[1] * v, z[2] * v, z[3] * v); g.fill(); g.stroke(); });
        g.beginPath(); g.moveTo(x + 9 * v + sw, y - top * v); g.lineTo(x + 9 * v + sw, y - (top - 5) * v); g.stroke(); if (V.y === 'ok') brick(g, x + 7.8 * v + sw, y - (top - 5) * v, v * 2.4);
      }
      for (var a = 0; a < N; a++) for (var b = 0; b < N; b++) (function (a, b) { list.push([(a + b) * 11 + 13, function () { lot(a, b); }]); })(a, b);
      var done = l.filter(function (e) { return e[2] >= WEEK; }).length;
      for (i = 0; i < Math.min(8, done ? 1 + (done >> 1) : 0); i++) (function (i) { var row = (i * 2 + 1) % (N + 1), m = (t / 1000 * (3 + i % 3) + i * 17) % (L - 4) + 1, al = i % 2, X = al ? row * 11 + 0.35 : m, Z = al ? m : row * 11 + 0.35, a = al ? 1.2 : 2.3, b = al ? 2.3 : 1.2, c = ['#ea4b45', '#ffd034', '#4a78e8', '#ffffff', '#ff8a2a'][i % 5];
        list.push([X + Z + a / 2 + b / 2, function () { var y = 1.3; poly(g, c, P(X, Z, y), P(X + a, Z, y), P(X + a, Z + b, y), P(X, Z + b, y)); [[P(X, Z + b, y), P(X + a, Z + b, y), P(X + a, Z + b, 0.2), P(X, Z + b, 0.2), 'rgba(0,0,0,.18)'], [P(X + a, Z, y), P(X + a, Z + b, y), P(X + a, Z + b, 0.2), P(X + a, Z, 0.2), 'rgba(0,0,0,.3)']].forEach(function (q) { poly(g, c, q[0], q[1], q[2], q[3]); poly(g, q[4], q[0], q[1], q[2], q[3]); }); }]); })(i);
      // 住んでいるモンスター
      var ms = Math.max(u * 6.6, w / 17);
      function mon(p, x, y, s, flip, joy) { var u0 = joy && p.joy || p.idle, k = joy && p.joy && p.wd ? 1.4 : 1, z = s * k, i = small(u0, z * d, z * d); if (!i) return; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(i, -z / 2, -z * 0.95, z, z); g.restore(); }
      M.walkers(l, o.day).forEach(function (e, i) {
        if (o.hop && o.hop.q === e[0]) return; var p = E.pic(e[4]), q = place(e[0]), m, s, X, Z, dx, tt = o.still ? i * 3700 : t; if (!p) return; m = (tt / 1000 * (1.5 + i % 3 * 0.3) + i * 13.7) % 44; s = m / 11 | 0; m %= 11; var x0 = q[0] * 11 + 1, z0 = q[1] * 11 + 1;   // 家の手前の2辺を、行ったり来たり（うしろを歩くと、建物にかくれるため）
        X = [x0 + m, x0 + 11, x0 + 11, x0 + 11 - m][s]; Z = [z0 + 11, z0 + 11 - m, z0 + m, z0 + 11][s]; dx = [1, 1, -1, -1][s]; var c = P(X, Z), y = c[1] - (o.still ? 0 : Math.abs(Math.sin(tt / 170 + i)) * ms * 0.07);
        list.push([X + Z + 1.2, function () { g.fillStyle = 'rgba(20,30,20,.28)'; g.beginPath(); g.ellipse(c[0], c[1], ms * 0.28, ms * 0.1, 0, 0, 7); g.fill(); mon(p, c[0], y, ms, p.flip ? dx > 0 : dx < 0); }]);
      });
      list.sort(function (x, y) { return x[0] - y[0]; }).forEach(function (x) { x[1](); });
      // さわった建物の子が、出てきてよろこぶ
      if (o.hop) l.forEach(function (e) { if (e[0] !== o.hop.q || !e[4]) return; var p = E.pic(e[4]), q = place(e[0]), c = P(q[0] * 11 + 11.5, q[1] * 11 + 11.5), k = Math.min(1, (t - o.hop.t) / 250), s = Math.max(ms * 2, w * 0.13) * (0.4 + 0.6 * k); if (p) mon(p, c[0], c[1] - Math.abs(Math.sin((t - o.hop.t) / 190)) * s * 0.16, s, p.flip, true); });
      var mine = null; if (me) {
        var q = place(me[0]), aa = q[0], bb = q[1], c = P(aa * 11 + 6.5, bb * 11 + 6.5), v = Math.max(u, w / 84), top = P(aa * 11 + 6.5, bb * 11 + 6.5, me[1] ? Math.max(5, SP[me[1]][1] / 26 - 9) : 5); mine = c;
        if (!o.fly) { var y = top[1] - v * 2 - (o.still ? 0 : Math.abs(Math.sin(t / 350)) * v * 1.5); y = Math.max(v * 5.5, y); g.lineWidth = v * 0.5; g.strokeStyle = '#17233d'; g.beginPath(); [[-1.4, -5], [1.4, -5], [1.4, -2.6], [3, -2.6], [0, 0], [-3, -2.6], [-1.4, -2.6]].forEach(function (z) { g.lineTo(c[0] + z[0] * v, y + z[1] * v); }); g.closePath(); g.stroke(); g.fillStyle = '#ffd034'; g.fill(); }
        if (o.mate) { var z = bb - aa > 1 ? P(aa * 11 + 12, bb * 11 + 4) : P(aa * 11 + 3, bb * 11 + 12); mon(o.mate, z[0], z[1] - (o.joy ? Math.abs(Math.sin(t / 160)) * v * 1.4 : 0), v * 7, o.mate.flip, o.joy); }
      }
      last = { hit: hit }; return { g: g, w: w, h: h, u: u, at: mine };
    };
    // さわった所の建物。x・y は絵の左上から
    M.find = function (x, y) { var b = null, n = 1e9; if (last) last.hit.forEach(function (h) { var dx = (x - h[1]) / (9 * h[3]), dy = (y - h[2]) / (7 * h[3]), k = dx * dx + dy * dy; if (dy < 0) k *= 0.45; if (k < 1 && k < n) { n = k; b = h[0]; } }); return b; };
    return M;
  };
})(typeof window === 'undefined' ? globalThis : window);
