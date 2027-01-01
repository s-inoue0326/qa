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
  // ---- 撮った1枚を、ていねいに切り抜く ---- find（線で探す）と area（紙の白い所を広げて探す）の両方で探し、ふちに本当に乗っている方を使う。どちらも怪しければ null（切らずに、写真のまま使う）
  function best(src, sw, sh) {
    var o = gray(src, sw, sh, 320), g = blur(o.g, o.w, o.h), l = area(g, o.w, o.h), z = gray(src, sw, sh, 200), f = find(z.g, z.w, z.h), b = null; if (f) l.push(f.q);
    var k = ink(src, sw, sh); l.forEach(function (q) { if (lost(k, q)) return; var r = fit(g, o.w, o.h, q), v = r[0] * 0.6 + r[1] * 0.4; if (r[0] >= 0.62 && r[1] >= 0.78 && (!b || v > b.s)) b = { q: q, s: v }; }); return b;
  }
  // 本の表紙用（本だな hon.js）。暗い表紙・机のざらざらでも見つかるように、明るさを逆にした絵でも探し、本の縦横の比と、辺の乗り方で選ぶ。lost は使わない（机の模様を字と数えて、いつも止めてしまう）。edge＝小さくすると軽い（映像用）
  function cover(src, sw, sh, edge) {
    var o = gray(src, sw, sh, edge || 320), z = edge ? o : gray(src, sw, sh, 200), b = null, neg = function (a) { return a.map(function (v) { return 255 - v; }); }; [0, 1].forEach(function (dark) {
      var g = blur(dark ? neg(o.g) : o.g, o.w, o.h), l = area(g, o.w, o.h), f = find(dark ? neg(z.g) : z.g, z.w, z.h); if (f) l.push(f.q);
      l.forEach(function (q) {
        var p = q.map(function (c) { return [c[0] * o.w, c[1] * o.h]; }), e = [0, 1, 2, 3].map(function (i) { return leng(p[i], p[(i + 1) % 4]); }), a = (e[0] + e[2]) / 2, c = (e[1] + e[3]) / 2, asp = Math.max(a, c) / Math.max(1, Math.min(a, c)), ar = size(p) / o.g.length; if (asp > 2 || ar < 0.08) return;
        var r = fit(g, o.w, o.h, q), v = r[0] * 0.4 + r[1] * 0.4 + Math.min(0.7, ar) * 0.4 - (asp < 1.1 ? 0.08 : 0); if (r[0] >= 0.55 && r[1] >= 0.72 && (!b || v > b.v)) b = { q: q, v: v, s: r[0] * 0.6 + r[1] * 0.4, ar: ar };
      });
    }); return b;
  }
  // カメラの映像用（1回が軽い）。線で見つからない時だけ、紙の白い所を広げて探す。どちらも無ければ null
  function live(o) {
    var f = find(o.g, o.w, o.h); if (f) return f; var g = blur(o.g, o.w, o.h), b = null; area(g, o.w, o.h).forEach(function (q) { var r = fit(g, o.w, o.h, q), v = r[0] * 0.6 + r[1] * 0.4; if (r[0] >= 0.62 && r[1] >= 0.78 && (!b || v > b.s)) b = { q: q, s: v }; }); return b;
  }
  // 暗い写真を、紙が白く見える明るさまで上げる（色のある表紙も、色合いは変わらない）。真っ暗な物は、さわらない
  // 場所ごとに決める：小さい升目ごとの一番明るい所が白く飛ばない所までに、上げ方を弱める（まわりの升のいちばん弱い値を使うので、さかい目でも飛ばない）。小さな反射があっても、暗い所は明るくなる
  function light(c) {
    var o = gray(c, c.width, c.height, 300), hist = new Uint32Array(256), i, p, s, x, y, d, k; for (i = 0; i < o.g.length; i++) hist[o.g[i]]++; for (p = 255, s = 0; p > 0 && s < o.g.length * 0.1; p--) s += hist[p]; if (p > 185 || p < 45) return c;
    k = Math.min(3, 232 / p); var C = 10, w = Math.ceil(o.w / C), h = Math.ceil(o.h / C), m = new Uint8Array(w * h), n = new Float32Array(w * h), W = c.width, H = c.height, u, v; for (y = 0; y < o.h; y++) for (x = 0; x < o.w; x++) { i = (y / C | 0) * w + (x / C | 0); m[i] = Math.max(m[i], o.g[y * o.w + x]); }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 1; for (v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) s = Math.max(s, m[v * w + u]); n[y * w + x] = Math.max(1, Math.min(k, 250 / s)); }
    var g = c.getContext('2d'), X0 = new Uint16Array(W), Xf = new Float32Array(W); for (x = 0; x < W; x++) { u = Math.max(0, Math.min(w - 1, x * o.w / W / C - 0.5)); X0[x] = Math.min(w - 2, u | 0); Xf[x] = u - X0[x]; }
    d = g.getImageData(0, 0, W, H); var D = d.data; for (y = 0, i = 0; y < H; y++) { v = Math.max(0, Math.min(h - 1, y * o.h / H / C - 0.5)); var a = Math.min(h - 2, v | 0), f = v - a; for (x = 0; x < W; x++, i += 4) { var q = a * w + X0[x], e = Xf[x], z = (n[q] * (1 - e) + n[q + 1] * e) * (1 - f) + (n[q + w] * (1 - e) + n[q + w + 1] * e) * f; D[i] *= z; D[i + 1] *= z; D[i + 2] *= z; } }
    g.putImageData(d, 0, 0); return c;
  }
  // 字の線（両どなりより はっきり暗い点）の場所。切り抜くと外に字が残る四角は使わない（見開きの片方だけ・題名の上で切るのを防ぐ）
  function ink(src, sw, sh) {
    var o = gray(src, sw, sh, 800), g = o.g, w = o.w, h = o.h, C = 20, cw = Math.ceil(w / C), ch = Math.ceil(h / C), n = new Uint16Array(cw * ch), x, y, i, p; for (y = 6; y < h - 6; y++) for (x = 6; x < w - 6; x++) { i = y * w + x; p = g[i] * 1.22 + 6; if (g[i - 6] > p && g[i + 6] > p || g[i - 6 * w] > p && g[i + 6 * w] > p) n[(y / C | 0) * cw + (x / C | 0)]++; }
    return { n: n, w: cw, h: ch, C: C, W: w, H: h };
  }
  // 四角の外に残る字の場所 [[x, y], …]（0〜1の割合。升のまん中）
  function rest(k, q) {
    var l = [], x, y, i, j; for (y = 0; y < k.h; y++) for (x = 0; x < k.w; x++) { if (k.n[y * k.w + x] < 12) continue; var X = (x + 0.5) * k.C / k.W, Y = (y + 0.5) * k.C / k.H, in1 = 0; for (i = 0, j = 3; i < 4; j = i++) if ((q[i][1] > Y) !== (q[j][1] > Y) && X < (q[j][0] - q[i][0]) * (Y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) in1 ^= 1; if (!in1) l.push([X, Y]); }
    return l;
  }
  function lost(k, q) {
    return rest(k, q).length > 1;   // 割合では見ない（影の下に残った最後の1問は、紙全体の4%も無い）。迷ったら切らない
  }
  function blur(g, w, h) { var b = new Float32Array(w * h), x, y, k; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { k = y * w + x; b[k] = !x || !y || x === w - 1 || y === h - 1 ? g[k] : (g[k - w - 1] + 2 * g[k - w] + g[k - w + 1] + 2 * g[k - 1] + 4 * g[k] + 2 * g[k + 1] + g[k + w - 1] + 2 * g[k + w] + g[k + w + 1]) / 16; } return b; }
  // 四角の4つの辺が、紙のふち（内側が明るく、外側が暗い急な変わり目）に乗っている割合 [いちばん悪い辺, 平均]。写真の外にはみ出した辺は、乗っている事にする
  function fit(g, w, h, q) {
    var c = q.map(function (p) { return [p[0] * (w - 1), p[1] * (h - 1)]; }), cx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, cy = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4, r = [0, 1, 2, 3].map(function (i) {
      var a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, n = 0, on = 0; if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
      for (var t = 4; t < L - 4; t += 2) { var x = a[0] + (b[0] - a[0]) * t / L, y = a[1] + (b[1] - a[1]) * t / L, hit = 0; n++; if (x < 5 || y < 5 || x > w - 6 || y > h - 6) { on++; continue; } for (var d = -3; d <= 3 && !hit; d++) { var p = Math.round(y + ny * (d + 2)) * w + Math.round(x + nx * (d + 2)), e = Math.round(y + ny * (d - 2)) * w + Math.round(x + nx * (d - 2)); if (g[p] > g[e] * 1.025 + 1) hit = 1; } on += hit; } return n ? on / n : 0;
    }); return [Math.min.apply(null, r), (r[0] + r[1] + r[2] + r[3]) / 4];
  }
  // 紙は、となりの点との明るさの差が小さい。まん中あたりから、差が小さい所へ広げ、四角に近い形になった物を候補にする（影が斜めにかかっていても、ゆるやかなので広がる）
  function area(g, w, h) {
    var out = [], N = w * h; [2, 3.5, 6, 10].forEach(function (T) {
      var seen = new Uint8Array(N), st = new Int32Array(N); [[.5, .5], [.4, .4], [.6, .6], [.5, .35], [.5, .65]].forEach(function (z) {
        var s = Math.round(z[1] * h) * w + Math.round(z[0] * w), i, k, n = 0, top = 0, lo = new Int32Array(h).fill(w), hi = new Int32Array(h).fill(-1), edge = 0; for (i = -6; i <= 6; i++) for (k = -6; k <= 6; k++) if (g[s + i * w + k] > g[s]) s = s + i * w + k; if (seen[s]) return; seen[s] = 1; st[top++] = s;
        while (top) { k = st[--top]; var x = k % w, y = (k - x) / w; n++; if (x < lo[y]) lo[y] = x; if (x > hi[y]) hi[y] = x; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) { edge++; if (x < 1 || y < 1 || x > w - 2 || y > h - 2) continue; } for (i = 0; i < 4; i++) { var j = k + [1, -1, w, -w][i]; if (!seen[j] && Math.abs(g[j] - g[k]) < T) { seen[j] = 1; st[top++] = j; } } }
        if (n < N * 0.08 || edge > (w + h) * 0.9) return; var P = []; for (y = 0; y < h; y++) if (hi[y] >= 0) P.push([lo[y], y], [hi[y], y]); var H = hull(P), A = size(H), q = four(H); if (!q || size(q) > A * 1.13 || n < A * 0.45) return;
        var b = 0; q.forEach(function (p, i) { if (p[0] + p[1] < q[b][0] + q[b][1]) b = i; }); q = [0, 1, 2, 3].map(function (i) { return q[(b + i) % 4]; }); if (Math.min(leng(q[0], q[1]), leng(q[2], q[3])) < Math.max(leng(q[0], q[1]), leng(q[2], q[3])) * 0.5) return; out.push(q.map(function (p) { return [p[0] / (w - 1), p[1] / (h - 1)]; }));
      });
    }); return out;
  }
  function leng(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function size(l) { return Math.abs(l.reduce(function (s, a, i) { var b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2; }
  function hull(P) { P.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var half = function (l) { var o = []; l.forEach(function (p) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); }); o.pop(); return o; }; return half(P).concat(half(P.slice().reverse())); }
  // 外まわりの形から、いちばん面積のふえない辺を1本ずつ消して、四角にする（角が欠けていても、辺をのばして戻る）
  function four(l) {
    l = l.slice(); while (l.length > 4) {
      var b = null, n = l.length; for (var i = 0; i < n; i++) { var p = l[(i + n - 1) % n], a = l[i], c = l[(i + 1) % n], d = l[(i + 2) % n], ux = a[0] - p[0], uy = a[1] - p[1], vx = c[0] - d[0], vy = c[1] - d[1], e = ux * vy - uy * vx; if (Math.abs(e) < 1e-6) continue; var t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / e, u = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / e; if (t < 0 || u < 0) continue; var x = [a[0] + ux * t, a[1] + uy * t], z = size([a, x, c]); if (!b || z < b[0]) b = [z, i, x]; }
      if (!b) return null; var j = (b[1] + 1) % n; l[b[1]] = b[2]; l.splice(j, 1);
    } return l.length === 4 ? l : null;
  }
  // 出来上がりの四角 → もとの写真の四隅 への変換（射影変換の8つの数）
  function homo(q, W, H) {
    var x = q.map(function (p) { return p[0]; }), y = q.map(function (p) { return p[1]; }), dx1 = x[1] - x[2], dx2 = x[3] - x[2], sx = x[0] - x[1] + x[2] - x[3], dy1 = y[1] - y[2], dy2 = y[3] - y[2], sy = y[0] - y[1] + y[2] - y[3], de = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / de, h = (dx1 * sy - sx * dy1) / de;
    return [(x[1] - x[0] + g * x[1]) / W, (x[3] - x[0] + h * x[3]) / H, x[0], (y[1] - y[0] + g * y[1]) / W, (y[3] - y[0] + h * y[3]) / H, y[0], g / W, h / H];
  }
  function wide(q, r) { var cx = 0, cy = 0; q.forEach(function (p) { cx += p[0] / 4; cy += p[1] / 4; }); return q.map(function (p) { return [Math.max(0, Math.min(1, cx + (p[0] - cx) * r)), Math.max(0, Math.min(1, cy + (p[1] - cy) * r))]; }); }
  function warp(src, sw, sh, q, edge, grow) {      // ふちの字が切れないように、少し広めに切り抜く。人が四隅を合わせた時は、その通りに（grow＝1）
    q = wide(q, grow || 1.025).map(function (p) { return [p[0] * (sw - 1), p[1] * (sh - 1)]; }); var L = function (a, b) { return Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]); }, W = Math.max(L(0, 1), L(3, 2)), H = Math.max(L(0, 3), L(1, 2)), k = Math.min(1, edge / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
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
  // 同じ紙か（続けて撮る時に、同じページを2回撮らないため）。print(切り取った紙の canvas)＝字の濃い所だけの絵、alike(a, b)＝同じ紙なら true
  // 紙を8×12のます目に分け、字のあるますごとに、少しずつずらして重なる所を探す。そのますを3×3に細かく分けて、字の形がどれだけ合うかを見る（印刷された同じ番号や「＝」に引っぱられず、数字だけのちがいも見分けるため）。0.6 未満の小さいますが5％をこえたら、別の紙
  // 九九の段ちがいのように、1問に数字1つだけちがう紙もある。だから、3番目に合わないますが 0.8 未満で、紙全体の合いぐあい（まん中の値 m）からも大きく外れて（m−5×(1−m) 未満）いれば、別の紙。写真がぼけて全体が合いにくい時は、m も下がるので、同じ紙のまま
  // 作り物の紙で測った（数字は README「撮る → 食べる → 遊ぶ の一本道」）。3と8のように形の近い数字1つだけのちがいは、見のがす事がある。その時は、画面の言葉で丸いボタンへ案内する。紙の縦横の比は見ない（大きくかたむけると、同じ紙でも比が変わる）。字の少ない紙（小さいます30未満。計算3問くらいまで）は手がかりが足りず、同じか別かを決めない（null＝分からない。自動では撮らず、丸いボタンに任せる）。片方だけ字が多ければ、多い方からくらべる
  function print(c) {
    var o = gray(c, c.width, c.height, 700), w = o.w, h = o.h, g = o.g, W = w + 1, S = new Float64Array(W * (h + 1)), v = new Float32Array(w * h), z = new Float32Array(w * h), k = 12, x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) S[(y + 1) * W + x + 1] = g[y * w + x] + S[y * W + x + 1] + S[(y + 1) * W + x] - S[y * W + x];
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var a = Math.max(0, x - k), b = Math.min(w, x + k + 1), e = Math.max(0, y - k), d = Math.min(h, y + k + 1); v[y * w + x] = Math.max(0, (S[d * W + b] - S[e * W + b] - S[d * W + a] + S[e * W + a]) / ((b - a) * (d - e)) - g[y * w + x] - 6); }
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; z[i] = (v[i] * 4 + 2 * (v[i - 1] + v[i + 1] + v[i - w] + v[i + w]) + v[i - w - 1] + v[i - w + 1] + v[i + w - 1] + v[i + w + 1]) / 16; } return { w: w, h: h, v: z };
  }
  function alike(a, b, back) {
    var X = 8, Y = 12, R = 16, W = Math.floor(a.w * 0.9 / X), H = Math.floor(a.h * 0.9 / Y), w = Math.floor(W / 3), h = Math.floor(H / 3), kx = b.w / a.w, ky = b.h / a.h, l = [], all = [], low = [], x, y, i, j, dx, dy, r, ng = 0, m;
    function ink(x0, y0, w, h, st) { var s = 0, m = 0; for (var y = 0; y < h; y += st) for (var x = 0; x < w; x += st) { m++; if (a.v[(y0 + y) * a.w + x0 + x] > 10) s++; } return s / m; }
    function fit(x0, y0, w, h, dx, dy, st) { var sa = 0, sb = 0, aa = 0, bb = 0, ab = 0, m = 0, u, v, q, t; for (var y = 0; y < h; y += st) for (var x = 0; x < w; x += st) { u = Math.round((x0 + x) * kx) + dx; v = Math.round((y0 + y) * ky) + dy; if (u < 0 || v < 0 || u >= b.w || v >= b.h) continue; q = a.v[(y0 + y) * a.w + x0 + x]; t = b.v[v * b.w + u]; sa += q; sb += t; aa += q * q; bb += t * t; ab += q * t; m++; } return m ? (ab - sa * sb / m) / (Math.sqrt((aa - sa * sa / m) * (bb - sb * sb / m)) || 1) : 0; }
    for (y = 0; y < Y; y++) for (x = 0; x < X; x++) { var x0 = Math.floor(a.w * 0.05 + x * W), y0 = Math.floor(a.h * 0.05 + y * H); if (ink(x0, y0, W, H, 2) >= 0.04) l.push([x0, y0]); }
    if (l.length > 60) l = l.filter(function (_, n) { return Math.floor(n * 60 / l.length) !== Math.floor((n - 1) * 60 / l.length); });
    for (var n = 0; n < l.length; n++) {
      var top = -1, at = [0, 0]; for (dy = -R; dy <= R; dy += 2) for (dx = -R; dx <= R; dx += 2) { r = fit(l[n][0], l[n][1], W, H, dx, dy, 2); if (r > top) { top = r; at = [dx, dy]; } }
      var min = 1; for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) { x = l[n][0] + i * w; y = l[n][1] + j * h; if (ink(x, y, w, h, 1) < 0.1) continue; r = -1; for (dy = -2; dy < 3; dy++) for (dx = -2; dx < 3; dx++) r = Math.max(r, fit(x, y, w, h, at[0] + dx, at[1] + dy, 1)); if (r < 0.6) ng++; if (r < min) min = r; all.push(r); }
      low.push(min);
    }
    if (all.length < 30) return back ? null : alike(b, a, true);   // 相手の方が字が多ければ、相手からくらべた答えを使う（ずれやかたむきで、同じ紙でも境目をまたぐ）
    if (ng > all.length * 0.05) return false;
    function up(p, q) { return p - q; } m = all.sort(up)[all.length >> 1]; r = low.sort(up)[Math.min(2, low.length - 1)]; return !(r < 0.8 && r < m - 5 * (1 - m));
  }
  var Scan = { print: print, alike: alike, check: check, best: best, live: live, cover: cover, light: light, find: find, gray: gray, warp: warp, homo: homo, move: move, pdf: pdf, wide: wide, ink: ink, rest: rest };
  if (typeof module !== 'undefined') module.exports = Scan; else root.Scan = Scan;
})(this);
