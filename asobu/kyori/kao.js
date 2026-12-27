// 写真1枚から、顔の場所と6つの点（両目・鼻・口・両耳）を出す。Google の BlazeFace（近い顔用、Apache-2.0）の重み kao.bin を使い、計算は全部この中でする。通信はしない。
// 返す点は、入れた四角い絵の左上を (0,0)、右下を (1,1) とした場所。入れる絵は RGBA の 128×128。
(function (root) {
  'use strict';
  var N = 128, B = [[24, 1], [28, 1], [32, 2], [36, 1], [42, 1], [48, 2], [56, 1], [64, 1], [72, 1], [80, 1], [88, 1], [96, 2], [96, 1], [96, 1], [96, 1], [96, 1]];
  function half(h) { var s = h >> 15 ? -1 : 1, e = h >> 10 & 31, f = h & 1023; return e ? s * Math.pow(2, e - 15) * (1 + f / 1024) : s * f / 16777216; }
  // 重みの並び：はじめの畳み込み → 段ごとに（深さ方向・1×1）→ 出口4つ。それぞれ 重み・足す数
  function load(buf) {
    var u = new Uint16Array(buf), p = 0, W = {}, take = function (n) { var a = new Float32Array(n), i; for (i = 0; i < n; i++) a[i] = half(u[p + i]); p += n; return a; }, c = 24;
    W.w = take(24 * 25 * 3); W.b = take(24);
    W.l = B.map(function (x) { var r = { dw: take(9 * c), db: take(c), pw: take(c * x[0]), pb: take(x[0]), i: c, o: x[0], s: x[1] }; c = x[0]; return r; });
    W.h = [[88, 2], [96, 6], [88, 32], [96, 96]].map(function (x) { return { pw: take(x[0] * x[1]), pb: take(x[1]), i: x[0], o: x[1] }; });
    if (p !== u.length) throw new Error('kao.bin の大きさが違います'); return W;
  }
  function first(x, W) {
    var o = new Float32Array(64 * 64 * 24), y, z, k, i, j, c, s, a, q, r = 0;
    for (y = 0; y < 64; y++) for (z = 0; z < 64; z++) for (k = 0; k < 24; k++, r++) {
      s = W.b[k]; q = k * 75;
      for (i = 0; i < 5; i++) { a = y * 2 + i - 1; if (a < 0 || a >= N) continue; for (j = 0; j < 5; j++) { c = z * 2 + j - 1; if (c < 0 || c >= N) continue; var t = (a * N + c) * 3, v = q + (i * 5 + j) * 3; s += x[t] * W.w[v] + x[t + 1] * W.w[v + 1] + x[t + 2] * W.w[v + 2]; } }
      o[r] = s > 0 ? s : 0;
    }
    return o;
  }
  function deep(x, n, L) {
    var c = L.i, m = n / L.s, o = new Float32Array(m * m * c), f = L.s === 1 ? 1 : 0, y, z, i, j, k, a, b, p, q, r;
    for (y = 0; y < m; y++) for (z = 0; z < m; z++) {
      r = (y * m + z) * c; for (k = 0; k < c; k++) o[r + k] = L.db[k];
      for (i = 0; i < 3; i++) { a = y * L.s + i - f; if (a < 0 || a >= n) continue; for (j = 0; j < 3; j++) { b = z * L.s + j - f; if (b < 0 || b >= n) continue; p = (a * n + b) * c; q = (i * 3 + j) * c; for (k = 0; k < c; k++) o[r + k] += x[p + k] * L.dw[q + k]; } }
    }
    return o;
  }
  function point(x, m, L) {
    var c = L.i, d = L.o, o = new Float32Array(m * m * d), y, k, j, s, p, q, w = L.pw, e = c - c % 4;
    for (y = 0; y < m * m; y++) { p = y * c; for (k = 0; k < d; k++) { q = k * c; s = L.pb[k]; for (j = 0; j < e; j += 4) s += x[p + j] * w[q + j] + x[p + j + 1] * w[q + j + 1] + x[p + j + 2] * w[q + j + 2] + x[p + j + 3] * w[q + j + 3]; for (; j < c; j++) s += x[p + j] * w[q + j]; o[y * d + k] = s; } }
    return o;
  }
  function block(x, n, L) {
    var m = n / L.s, o = point(deep(x, n, L), m, L), c = L.i, d = L.o, y, z, k, v, p, r;
    for (y = 0; y < m; y++) for (z = 0; z < m; z++) for (k = 0, r = (y * m + z) * d; k < d; k++) {
      if (k < c) { if (L.s === 1) v = x[(y * n + z) * c + k]; else { p = (y * 2 * n + z * 2) * c + k; v = Math.max(x[p], x[p + c], x[p + n * c], x[p + n * c + c]); } } else v = 0;
      v += o[r + k]; o[r + k] = v > 0 ? v : 0;
    }
    return o;
  }
  // 計算の中身そのまま（点検で、元の物と数字を比べる）
  function raw(W, rgba) {
    var x = new Float32Array(N * N * 3), i, n = 64, t; for (i = 0; i < N * N; i++) { x[i * 3] = rgba[i * 4] / 127.5 - 1; x[i * 3 + 1] = rgba[i * 4 + 1] / 127.5 - 1; x[i * 3 + 2] = rgba[i * 4 + 2] / 127.5 - 1; }
    x = first(x, W); W.l.forEach(function (L, j) { x = block(x, n, L); n /= L.s; if (j === 10) t = x; });
    return { s: [point(t, 16, W.h[0]), point(x, 8, W.h[1])], r: [point(t, 16, W.h[2]), point(x, 8, W.h[3])] };
  }
  function box(r, p, cx, cy) { var o = [r[p] / N + cx, r[p + 1] / N + cy, r[p + 2] / N, r[p + 3] / N], i; for (i = 4; i < 16; i += 2) o.push(r[p + i] / N + cx, r[p + i + 1] / N + cy); return o; }
  function iou(a, b) { var w = Math.min(a[0] + a[2] / 2, b[0] + b[2] / 2) - Math.max(a[0] - a[2] / 2, b[0] - b[2] / 2), h = Math.min(a[1] + a[3] / 2, b[1] + b[3] / 2) - Math.max(a[1] - a[3] / 2, b[1] - b[3] / 2), s = w > 0 && h > 0 ? w * h : 0; return s / (a[2] * a[3] + b[2] * b[3] - s); }
  // いちばん大きい顔を1つ。重なった候補は、確かさで重みを付けて平均する（点のふらつきが減る）
  function find(W, rgba, min) {
    var o = raw(W, rgba), L = [];
    [[16, 2], [8, 6]].forEach(function (g, a) { for (var i = 0; i < g[0] * g[0] * g[1]; i++) { var s = 1 / (1 + Math.exp(-Math.max(-50, Math.min(50, o.s[a][i])))); if (s < (min || 0.5)) continue; var c = Math.floor(i / g[1]); L.push({ s: s, b: box(o.r[a], i * 16, (c % g[0] + 0.5) / g[0], (Math.floor(c / g[0]) + 0.5) / g[0]) }); } });
    L.sort(function (a, b) { return b.s - a.s; }); var F = [];
    while (L.length) { var t = L[0], m = L.filter(function (x) { return x === t || iou(x.b, t.b) > 0.3; }), w = 0, v = new Array(16).fill(0); m.forEach(function (x) { w += x.s; x.b.forEach(function (n, i) { v[i] += n * x.s; }); }); L = L.filter(function (x) { return m.indexOf(x) < 0; }); F.push({ s: t.s, b: v.map(function (n) { return n / w; }) }); }
    F.sort(function (a, b) { return b.b[2] - a.b[2]; }); if (!F[0]) return null;
    var p = []; for (var i = 4; i < 16; i += 2) p.push([F[0].b[i], F[0].b[i + 1]]); return { score: F[0].s, box: F[0].b.slice(0, 4), p: p, n: F.length };
  }
  var X = { N: N, load: load, raw: raw, find: find };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.Kao = X;
})(typeof window === 'undefined' ? globalThis : window);
