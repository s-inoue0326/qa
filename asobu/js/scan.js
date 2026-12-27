// 宿題の紙を写真から切り抜く部品（AdobeScan のように、紙のふちを自動で見つけて、まっすぐに直す）。画面・記録・通信には触らない。
// find(灰色の絵, 幅, 高さ) → { q: [左上, 右上, 右下, 左下]（0〜1の割合）, s: 確かさ } か null。warp(絵, q, 長い辺) → まっすぐにした canvas
// pdf([{ b: JPEGの中身, w, h }]) → 1枚1ページのPDF（Blob）。古い iPad（A10）でも1回20ミリ秒ほどで済むように、小さい絵で探す
(function (root) {
  'use strict';
  var TH = 90, STEP = Math.PI / TH, SIN = [], COS = []; for (var i = 0; i < TH; i++) { SIN.push(Math.sin(i * STEP)); COS.push(Math.cos(i * STEP)); }
  function find(g, w, h) {
    var n = w * h, b = new Float32Array(n), m = new Float32Array(n), d = new Uint8Array(n), x, y, k, i, j, t;
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { k = y * w + x; b[k] = (g[k - w - 1] + 2 * g[k - w] + g[k - w + 1] + 2 * g[k - 1] + 4 * g[k] + 2 * g[k + 1] + g[k + w - 1] + 2 * g[k + w] + g[k + w + 1]) / 16; }
    var hist = new Uint32Array(256), R = Math.ceil(Math.hypot(w, h)), acc = new Float32Array(TH * (2 * R + 1)), W = 2 * R + 1;
    for (y = 2; y < h - 2; y++) for (x = 2; x < w - 2; x++) {
      k = y * w + x; var gx = b[k + 1 - w] + 2 * b[k + 1] + b[k + 1 + w] - b[k - 1 - w] - 2 * b[k - 1] - b[k - 1 + w], gy = b[k + w - 1] + 2 * b[k + w] + b[k + w + 1] - b[k - w - 1] - 2 * b[k - w] - b[k - w + 1];
      m[k] = Math.hypot(gx, gy) / 4; hist[Math.min(255, m[k] | 0)]++; var a = Math.atan2(gy, gx); if (a < 0) a += Math.PI; d[k] = Math.round(a / STEP) % TH;
    }
    for (t = 255, i = 0; t > 5 && i < n * 0.16; t--) i += hist[t];          // 強いふちだけを使う
    for (y = 2; y < h - 2; y++) for (x = 2; x < w - 2; x++) { k = y * w + x; if (m[k] <= t) continue; var v = Math.min(m[k], 40); for (j = -2; j <= 2; j++) { i = (d[k] + j + TH) % TH; acc[i * W + Math.round(x * COS[i] + y * SIN[i]) + R] += v; } }
    // 線の候補：強い順に、横向き・縦向きを10本ずつ（近すぎる物は1本にまとめる）
    var L = [[], []], min = Math.min(w, h) * 0.25 * 8; for (i = 0; i < TH; i++) for (j = 1; j < W - 1; j++) { v = acc[i * W + j - 1] + acc[i * W + j] + acc[i * W + j + 1]; if (v > min && acc[i * W + j] >= acc[i * W + j - 1] && acc[i * W + j] >= acc[i * W + j + 1]) L[i > TH / 4 && i < TH * 3 / 4 ? 0 : 1].push([v, i, j - R]); }
    L = L.map(function (l) { var o = []; l.sort(function (a, b) { return b[0] - a[0]; }); for (var i = 0; i < l.length && o.length < 10; i++) { var c = l[i]; if (!o.some(function (p) { var e = Math.abs(p[1] - c[1]), f = e > TH / 2; e = f ? TH - e : e; return e < 5 && Math.abs(f ? p[2] + c[2] : p[2] - c[2]) < 5; })) o.push(c); } return o; });
    function cross(a, b) { var e = COS[a[1]] * SIN[b[1]] - SIN[a[1]] * COS[b[1]]; return Math.abs(e) < 0.2 ? null : [(a[2] * SIN[b[1]] - b[2] * SIN[a[1]]) / e, (COS[a[1]] * b[2] - COS[b[1]] * a[2]) / e]; }
    // 1辺が、本当に ふちの上に乗っている割合と、内側が外側より明るい割合（cx, cy＝紙の中心）
    function side(p, q, ln, cx, cy) {
      var len = Math.hypot(q[0] - p[0], q[1] - p[1]), N = Math.max(8, Math.round(len / 2)), on = 0, lit = 0, all = 0, nx = COS[ln[1]], ny = SIN[ln[1]], s = (cx * nx + cy * ny) > ln[2] ? 1 : -1;
      for (var i = 1; i < N; i++) {
        var X = p[0] + (q[0] - p[0]) * i / N, Y = p[1] + (q[1] - p[1]) * i / N, hit = 0; all++; if (X < 3 || Y < 3 || X > w - 4 || Y > h - 4) continue;
        for (var o = -2; o <= 2 && !hit; o++) { var k = Math.round(Y + ny * o) * w + Math.round(X + nx * o), e = Math.abs(d[k] - ln[1]); if (m[k] > t * 0.7 && Math.min(e, TH - e) < 9) hit = 1; } on += hit;
        var u = Math.round(Y + ny * 4 * s) * w + Math.round(X + nx * 4 * s), z = Math.round(Y - ny * 4 * s) * w + Math.round(X - nx * 4 * s); if (b[u] > b[z] + 4) lit++;
      } return [on / all, lit / all];
    }
    var best = null; for (i = 0; i < L[0].length; i++) for (j = 0; j < L[0].length; j++) {
      var H1 = L[0][i], H2 = L[0][j], ya = (H1[2] - w / 2 * COS[H1[1]]) / SIN[H1[1]], yb = (H2[2] - w / 2 * COS[H2[1]]) / SIN[H2[1]]; if (yb - ya < h * 0.3) continue;
      for (var p = 0; p < L[1].length; p++) for (var q = 0; q < L[1].length; q++) {
        var V1 = L[1][p], V2 = L[1][q], xa = (V1[2] - h / 2 * SIN[V1[1]]) / COS[V1[1]], xb = (V2[2] - h / 2 * SIN[V2[1]]) / COS[V2[1]]; if (xb - xa < w * 0.3) continue;
        var c = [cross(H1, V1), cross(H1, V2), cross(H2, V2), cross(H2, V1)]; if (c.some(function (a) { return !a || a[0] < -w * 0.02 || a[0] > w * 1.02 || a[1] < -h * 0.02 || a[1] > h * 1.02; })) continue;
        var e = [0, 1, 2, 3].map(function (i) { var a = c[i], b = c[(i + 1) % 4]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }); if (Math.min(e[0], e[2]) / Math.max(e[0], e[2]) < 0.6 || Math.min(e[1], e[3]) / Math.max(e[1], e[3]) < 0.6) continue;
        var ar = Math.abs(c.reduce(function (s, a, i) { var b = c[(i + 1) % 4]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2 / n; if (ar < 0.25) continue;
        var cx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, cy = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4, S = [side(c[0], c[1], H1, cx, cy), side(c[1], c[2], V2, cx, cy), side(c[2], c[3], H2, cx, cy), side(c[3], c[0], V1, cx, cy)], lo = Math.min(S[0][0], S[1][0], S[2][0], S[3][0]), av = (S[0][0] + S[1][0] + S[2][0] + S[3][0]) / 4, li = (S[0][1] + S[1][1] + S[2][1] + S[3][1]) / 4, ld = Math.min(S[0][1], S[1][1], S[2][1], S[3][1]);
        if (lo < 0.45 || av < 0.65 || ld < 0.45) continue;   // どの辺も外側が暗いことを確かめる（紙の中の線で切って、問題を落とさないように）。だめなら切り抜かず、写真のまま使う
        var sc = av * 0.5 + li * 0.35 + ar * 0.5; if (!best || sc > best.z) best = { z: sc, s: Math.min(1, (av + li) / 2), q: c.map(function (a) { return [a[0] / w, a[1] / h]; }) };
      }
    } return best && { q: best.q, s: best.s };
  }
  function gray(src, sw, sh, edge) {               // 写真や映像を、長い辺 edge の灰色の絵にする
    var k = edge / Math.max(sw, sh), w = Math.round(sw * k), h = Math.round(sh * k), c = gray.c = gray.c || document.createElement('canvas'), x, d, g = new Uint8Array(w * h); c.width = w; c.height = h; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, w, h); d = x.getImageData(0, 0, w, h).data;
    for (var i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; return { g: g, w: w, h: h };
  }
  // 出来上がりの四角 → もとの写真の四隅 への変換（射影変換の8つの数）
  function homo(q, W, H) {
    var x = q.map(function (p) { return p[0]; }), y = q.map(function (p) { return p[1]; }), dx1 = x[1] - x[2], dx2 = x[3] - x[2], sx = x[0] - x[1] + x[2] - x[3], dy1 = y[1] - y[2], dy2 = y[3] - y[2], sy = y[0] - y[1] + y[2] - y[3], de = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / de, h = (dx1 * sy - sx * dy1) / de;
    return [(x[1] - x[0] + g * x[1]) / W, (x[3] - x[0] + h * x[3]) / H, x[0], (y[1] - y[0] + g * y[1]) / W, (y[3] - y[0] + h * y[3]) / H, y[0], g / W, h / H];
  }
  function wide(q, r) { var cx = 0, cy = 0; q.forEach(function (p) { cx += p[0] / 4; cy += p[1] / 4; }); return q.map(function (p) { return [Math.max(0, Math.min(1, cx + (p[0] - cx) * r)), Math.max(0, Math.min(1, cy + (p[1] - cy) * r))]; }); }
  function warp(src, sw, sh, q, edge) {            // ふちの字が切れないように、少し広めに切り抜く
    q = wide(q, 1.025).map(function (p) { return [p[0] * (sw - 1), p[1] * (sh - 1)]; }); var L = function (a, b) { return Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]); }, W = Math.max(L(0, 1), L(3, 2)), H = Math.max(L(0, 3), L(1, 2)), k = Math.min(1, edge / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
    var c = document.createElement('canvas'), x, a, o, D, S, M = homo(q, W, H), i = 0; c.width = sw; c.height = sh; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, sw, sh); a = x.getImageData(0, 0, sw, sh).data; c.width = W; c.height = H; x = c.getContext('2d'); o = x.createImageData(W, H); D = o.data; S = sw * 4;
    for (var v = 0; v < H; v++) for (var u = 0; u < W; u++, i += 4) {
      var z = 1 / (M[6] * u + M[7] * v + 1), X = (M[0] * u + M[1] * v + M[2]) * z, Y = (M[3] * u + M[4] * v + M[5]) * z, xi = X | 0, yi = Y | 0; if (xi < 0) xi = 0; else if (xi > sw - 2) xi = sw - 2; if (yi < 0) yi = 0; else if (yi > sh - 2) yi = sh - 2;
      var fx = X - xi, fy = Y - yi, p = yi * S + xi * 4, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, E = fx * fy; D[i] = a[p] * A + a[p + 4] * B + a[p + S] * C + a[p + S + 4] * E; D[i + 1] = a[p + 1] * A + a[p + 5] * B + a[p + S + 1] * C + a[p + S + 5] * E; D[i + 2] = a[p + 2] * A + a[p + 6] * B + a[p + S + 2] * C + a[p + S + 6] * E; D[i + 3] = 255;
    } x.putImageData(o, 0, 0); return c;
  }
  // e＝字の線の割合。両どなりより暗い点だけを数える（紙のふちや影は、片側だけなので数えない）
  // 写真のでき具合：'kuro' 真っ暗、'shiro' 何も写っていない、'boke' ぼけている、'' よい。v＝実際の数（点検用）
  function check(src, sw, sh) {
    var o = gray(src, sw, sh, Math.min(900, Math.max(sw, sh))), g = o.g, w = o.w, h = o.h, mx = Math.max(8, Math.round(w * 0.05)), my = Math.max(8, Math.round(h * 0.05)), hist = new Uint32Array(256), n = 0, e = 0, a = 0, b = 0, x, y, i, d1, d4, p, s;
    for (y = my; y < h - my; y++) for (x = mx; x < w - mx; x++) { i = y * w + x; hist[g[i]]++; n++; p = g[i] + 20; if ((g[i - 8] > p && g[i + 8] > p) || (g[i - 8 * w] > p && g[i + 8 * w] > p)) e++; d1 = g[i + 1] - g[i]; d4 = g[i + 4] - g[i]; if (Math.abs(d4) > 14) { b += d4 * d4; a += d1 * d1; } }
    for (p = 255, s = 0; p > 0 && s < n * 0.05; p--) s += hist[p]; e = n ? e / n : 0; s = b ? a / b : 0;
    return { st: p < 60 ? 'kuro' : e < 0.00015 ? 'shiro' : s < 0.075 ? 'boke' : '', v: [p, +e.toFixed(4), +s.toFixed(3)] };
  }
  function move(a, b) { return Math.max.apply(null, a.map(function (p, i) { return Math.hypot(p[0] - b[i][0], p[1] - b[i][1]); })); }   // 四隅が、前の時からどれだけ動いたか
  // JPEG をそのまま1枚1ページに並べた PDF
  function pdf(l) {
    var parts = [], at = 0, off = [], enc = new TextEncoder(); function add(x) { x = typeof x === 'string' ? enc.encode(x) : new Uint8Array(x); parts.push(x); at += x.length; } function obj(n, f) { off[n] = at; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); }
    add('%PDF-1.4\n'); obj(1, function () { add('<</Type/Catalog/Pages 2 0 R>>'); }); obj(2, function () { add('<</Type/Pages/Count ' + l.length + '/Kids[' + l.map(function (x, i) { return i * 3 + 3 + ' 0 R'; }).join(' ') + ']>>'); });
    l.forEach(function (x, i) {                    // A4 に収まる大きさ（よこ長の紙は、よこ向きのページ）
      var n = i * 3 + 3, wd = x.w > x.h, k = Math.min((wd ? 842 : 595) / x.w, (wd ? 595 : 842) / x.h), W = (x.w * k).toFixed(1), H = (x.h * k).toFixed(1), s = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /I Do Q', b = new Uint8Array(x.b);
      obj(n, function () { add('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Resources<</XObject<</I ' + (n + 1) + ' 0 R>>>>/Contents ' + (n + 2) + ' 0 R>>'); }); obj(n + 1, function () { add('<</Type/XObject/Subtype/Image/Width ' + x.w + '/Height ' + x.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + b.length + '>>stream\n'); add(b); add('\nendstream'); }); obj(n + 2, function () { add('<</Length ' + s.length + '>>stream\n' + s + '\nendstream'); });
    }); var x0 = at, n = l.length * 3 + 3; add('xref\n0 ' + n + '\n0000000000 65535 f \n'); for (var i = 1; i < n; i++) add(('000000000' + off[i]).slice(-10) + ' 00000 n \n'); add('trailer<</Size ' + n + '/Root 1 0 R>>\nstartxref\n' + x0 + '\n%%EOF\n'); return new Blob(parts, { type: 'application/pdf' });
  }
  var Scan = { check: check, find: find, gray: gray, warp: warp, move: move, pdf: pdf, wide: wide };
  if (typeof module !== 'undefined') module.exports = Scan; else root.Scan = Scan;
})(this);
