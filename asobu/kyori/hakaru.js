// 顔の6つの点から、近さ・首の傾き・横向きを出す計算。画面と点検の両方で使う。
// 近さ：はじめに、紙で30cmに合わせた時の「目と目の間」を覚え、それより何倍に写っているかで出す（レンズの違い・顔の大きさの違いを、この1回で合わせる）。
(function (root) {
  'use strict';
  function mid(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2 : 0; }
  function len(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // p＝[画面の左にある目, 右にある目, 鼻, 口, …]。単位は、映像の長い方の辺を1とした長さ
  function shape(p) {
    var e = len(p[0], p[1]), dx = (p[1][0] - p[0][0]) / e, dy = (p[1][1] - p[0][1]) / e, c = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
    return { e: e, m: len(c, p[3]), roll: Math.atan2(dy, dx) * 180 / Math.PI, turn: ((p[2][0] - c[0]) * dx + (p[2][1] - c[1]) * dy) / e };
  }
  function join(L) { return { e: mid(L.map(function (x) { return x.e; })), m: mid(L.map(function (x) { return x.m; })), roll: mid(L.map(function (x) { return x.roll; })), turn: mid(L.map(function (x) { return x.turn; })) }; }
  // z＝30cmの時の形。横を向くと目の間が縮んで「遠い」と出てしまうので、その時は 目と口の間 で出す
  function cm(s, z, base) { var side = Math.abs(s.turn - z.turn) > 0.2; return (base || 30) * (side ? z.m / s.m : z.e / s.e); }
  // 絵の一部を 128×128 にして見る。2回見る（1回目＝全体から顔をさがす、2回目＝顔のまわりだけを大きくして、点を細かく出す）
  // cut(x, y, 一辺)＝その四角を 128×128 の RGBA で返す関数。w・h＝映像の大きさ
  function look(Kao, W, cut, w, h) {
    var L = Math.max(w, h), x = (w - L) / 2, y = (h - L) / 2, f = Kao.find(W, cut(x, y, L), 0.5); if (!f) return null;
    var s = Math.min(L, f.box[2] * L * 1.9), X = x + f.box[0] * L - s / 2, Y = y + (f.box[1] - f.box[3] * 0.08) * L - s / 2, g = Kao.find(W, cut(X, Y, s), 0.5), n = f.n; if (g) { f = g; x = X; y = Y; } else s = L;
    var o = shape(f.p.map(function (p) { return [(x + p[0] * s) / L, (y + p[1] * s) / L]; })); o.score = f.score; o.n = n; return o;
  }
  var X = { mid: mid, shape: shape, join: join, cm: cm, look: look };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.Hakaru = X;
})(typeof window === 'undefined' ? globalThis : window);
