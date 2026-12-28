// 「モンスターの家を作る」の見本：長いブロックを図のとおりに組む。形の決まり（置ける所・3つの図・ゆれに強いか）
// ブロック＝{ n: 長さ, x, y, z, r: 0なら左右・1なら前後に長い }。x＝左から右、z＝おくから手前、y＝下から上
(function (root) {
  'use strict';
  function cells(b) { var l = []; for (var i = 0; i < b.n; i++) l.push([b.x + (b.r ? 0 : i), b.y, b.z + (b.r ? i : 0)]); return l; }
  function map(l) { var m = {}; l.forEach(function (b, i) { cells(b).forEach(function (c) { m[c.join()] = i; }); }); return m; }
  // 上から落とした時に止まる高さと、落ちずに のっていられるか（まん中より両がわに ささえがある）
  function rest(l, b, N) {
    var m = map(l), y = 0, c = cells({ n: b.n, x: b.x, y: 0, z: b.z, r: b.r }), ok = c.every(function (q) { return q[0] >= 0 && q[2] >= 0 && q[0] < N[0] && q[2] < N[1]; });
    c.forEach(function (q) { for (var h = 0; h < 9; h++) if (m[[q[0], h, q[2]].join()] != null) y = Math.max(y, h + 1); });
    if (y && ok) { var on = []; c.forEach(function (q, i) { if (m[[q[0], y - 1, q[2]].join()] != null) on.push(i); }); var mid = (b.n - 1) / 2; if (on[0] > mid || on[on.length - 1] < mid) return { y: y, ok: false, why: 'ochiru' }; }
    return { y: y, ok: ok, why: ok ? '' : 'soto' };
  }
  // 3つの図。まえ＝[x, 高さ]、よこ（右から見る）＝[手前からおく, 高さ]、うえ＝[x, z]
  function views(l, D) {
    var v = { mae: {}, yoko: {}, ue: {} }; l.forEach(function (b) { cells(b).forEach(function (c) { v.mae[c[0] + ',' + c[1]] = 1; v.yoko[(D - 1 - c[2]) + ',' + c[1]] = 1; v.ue[c[0] + ',' + c[2]] = 1; }); }); return v;
  }
  function same(a, b) { return Object.keys(a).sort().join('|') === Object.keys(b).sort().join('|'); }
  // 上下でつながっている かたまり。2つ以上なら、ゆれた時に 別々にゆれて はなれる
  function parts(l) {
    var m = map(l), g = l.map(function (_, i) { return i; }); function top(i) { return g[i] === i ? i : (g[i] = top(g[i])); }
    l.forEach(function (b, i) { cells(b).forEach(function (c) { var u = m[[c[0], c[1] - 1, c[2]].join()]; if (u != null) g[top(i)] = top(u); }); });
    var id = {}, n = 0; return l.map(function (_, i) { var t = top(i); if (id[t] == null) id[t] = n++; return id[t]; });
  }
  function free(l, i) { var m = map(l); return cells(l[i]).every(function (c) { var u = m[[c[0], c[1] + 1, c[2]].join()]; return u == null; }); }   // 上に何も のっていない
  function P(s) { return s.split(' ').map(function (t) { var a = t.split(''); return { n: +a[0], r: a[1] === 't' ? 1 : 0, x: +a[2], y: +a[3], z: +a[4] }; }); }  // 「長さ・向き・x・y・z」
  // 注文。ans は答えの1つ（図はここから作る。ほかの組み方でも、図に合えばよい）
  var LIST = [
    { id: 'e03', age: '5さい', name: 'ドレンポタ', D: 1, W: 3, ghost: true, hint: true, big: 1.25, ans: P('1y000 1y200 1y010 1y210 3y020'), say: 'ぼくが とおれる 門《もん》を 作《つく》って。' },
    { id: 'e20', age: '小学2年', name: 'ボイラーグマ', D: 3, W: 4, hint: true, big: 2, ans: P('3t000 3t300 4y010 4y012 3t020 3t320 4y030 4y031 4y032'), say: '長《なが》い 木《き》を たてよこに つんだ、山《やま》の 小屋《こや》が ほしいな。' },
    { id: 'e28', age: '小学3年', name: 'メンシンゾウ', D: 3, W: 4, hint: false, big: 2, ans: P('2y000 2y200 2t001 2t010 2y110 1y310 1y012 2y020 2y220 2t021'), say: 'じしんでも くずれない、かどの ある かべを たのむぞ。' }
  ];
  LIST.forEach(function (o) { o.want = views(o.ans, o.D); o.tray = {}; o.ans.forEach(function (b) { o.tray[b.n] = (o.tray[b.n] || 0) + 1; }); });
  var X = { cells: cells, map: map, rest: rest, views: views, same: same, parts: parts, free: free, LIST: LIST }; if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.Kumu = X;
})(typeof window === 'undefined' ? this : window);
