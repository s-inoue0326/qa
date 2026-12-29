// 道しるべ：黄色い つぶを、今の目的地まで 歩ける道にそって並べる（本人 2026-12-29「この黄色いダイヤを潰すと何か意味があるのですか？」）
//  役目は1つだけ＝「たどると 着く」。取っても 数・点・ごほうびは 無い。迷った時（答えの光の柱が出る時）だけ出す。いつも出すと、地図記号や方位を 読まなくなる
//  使い方：Michi.find({ top(x,z)→地面の高さ, solid(x,y,z), boxes, cost(x,z)→歩きやすさ（1がふつう、大きいほど さける。無くてもよい） }, [x,y,z], [x,y,z]) → [[x,y,z], …]（道が無ければ null）／ Michi.beads(道, すきま) → つぶの場所
//  計算だけ。画面は 使わない（test/michi.js）
(function (root) {
  'use strict';
  var D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], MAX = 26000;
  function find(o, a, b) {
    var H = new Map(), G = new Map(), F = new Map(), P = new Map(), Q = [], n = 0, K = function (x, z) { return (x + 2048) * 4096 + z + 2048; }, bx = (o.boxes || []).filter(function (q) { return q.still && !q.off; });
    // そのますに 立てる高さ（立てなければ 0）。水の上でも、動かない台が あれば 立てる
    function h(x, z) {
      var k = K(x, z), v = H.get(k); if (v !== undefined) return v; v = o.top(x, z); bx.forEach(function (q) { if (x + 0.5 > q.x0 - 0.05 && x + 0.5 < q.x1 + 0.05 && z + 0.5 > q.z0 - 0.05 && z + 0.5 < q.z1 + 0.05 && (q.y0 < v + 1.7 || !v)) v = q.y1 > v ? q.y1 : v; });
      if (v && (o.solid(x, Math.floor(v + 0.01), z) || o.solid(x, Math.floor(v + 1.01), z))) v = 0; H.set(k, v); return v;
    }
    // 体の はばの分、柱や かべの箱に かすらないか
    function side(x, z, y) { return !bx.some(function (q) { return q.y1 > y + 1.05 && q.y0 < y + 1.6 && x + 0.85 > q.x0 && x + 0.15 < q.x1 && z + 0.85 > q.z0 && z + 0.15 < q.z1; }); }
    function put(f, x, z) { var i = Q.length; Q.push([f, x, z]); while (i) { var u = (i - 1) >> 1; if (Q[u][0] <= f) break; Q[i] = Q[u]; i = u; } Q[i] = [f, x, z]; }
    function pull() { var r = Q[0], e = Q.pop(), i = 0, l = Q.length; if (l) { for (;;) { var c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= e[0]) break; Q[i] = Q[c]; i = c; } Q[i] = e; } return r; }
    var ax = Math.floor(a[0]), az = Math.floor(a[2]), gx = Math.floor(b[0]), gz = Math.floor(b[2]), near = 1e9, end = null, est = function (x, z) { return Math.hypot(x - gx, z - gz); };
    G.set(K(ax, az), 0); put(est(ax, az), ax, az); H.set(K(ax, az), a[1]);
    while (Q.length && n++ < MAX) {
      var c = pull(), x = c[1], z = c[2], k = K(x, z), g = G.get(k), y = h(x, z), e = est(x, z); if (F.has(k)) continue; F.set(k, 1); if (e < near && Math.abs(y - b[1]) < 2.4) { near = e; end = k; if (e < 0.5) break; }
      var ok = D4.map(function (d) {
        var u = x + d[0], v = z + d[1], t = h(u, v), up = t - y; if (t && up <= 2.05 && up > -9 && side(u, v, t)) { go(u, v, g + (o.cost ? o.cost(u, v) : 1) + (up > 1.05 ? 4 : 0) + (up < -1.05 ? 1 : 0), k); return up < 1.05 && up > -1.05; }
        if (!t) for (var j = 2; j < 5; j++) { u = x + d[0] * j; v = z + d[1] * j; t = h(u, v); if (t) { if (t - y <= 1.05 && t - y > -5 && side(u, v, t)) go(u, v, g + j * 5, k); break; } }   // とび石・川の すきま
        return false;
      });
      DG.forEach(function (d) { if (!ok[d[0] > 0 ? 0 : 1] || !ok[d[1] > 0 ? 2 : 3]) return; var u = x + d[0], v = z + d[1], t = h(u, v); if (t && Math.abs(t - y) < 1.05 && side(u, v, t)) go(u, v, g + 1.42 * (o.cost ? o.cost(u, v) : 1), k); });
    }
    function go(u, v, w, k) { var q = K(u, v), s = G.get(q); if (s !== undefined && s <= w) return; G.set(q, w); P.set(q, k); put(w + est(u, v), u, v); }
    if (end == null || near > 2.3) return null; var r = [], z0 = end; while (z0 != null) { var X = Math.floor(z0 / 4096) - 2048, Z = z0 % 4096 - 2048; r.push([X + 0.5, H.get(z0), Z + 0.5]); z0 = P.get(z0); } r.reverse(); return r;
  }
  // 道の上に、すきまごとに1つ。はじめ（足もと）と おわり（台の上）には 置かない
  function beads(r, gap, y) { var l = [], s = 0; for (var i = 1; i < r.length; i++) { var a = r[i - 1], b = r[i], d = Math.hypot(b[0] - a[0], b[2] - a[2]); s += d; if (s >= gap - 0.01) { s = 0; l.push([b[0], b[1] + (y || 0.55), b[2]]); } } var e = r[r.length - 1]; while (l.length && Math.hypot(l[l.length - 1][0] - e[0], l[l.length - 1][2] - e[2]) < 1.3) l.pop(); return l; }
  root.Michi = { find: find, beads: beads }; if (typeof module !== 'undefined') module.exports = root.Michi;
})(typeof window !== 'undefined' ? window : globalThis);
