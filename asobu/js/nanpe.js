// 本ごとに、何ページから何ページまで 撮ったか・終わったか・次は何ページからか（本人 2027-01-02「どこからどこまで撮影済みかわかるように」「終わっている、出題済みかも」「次は何ページからとか、促す合図を」）
// ・材料は、紙を読んだ時のページ番号（まとまりの pg。本ごとの bk）。番号が写っていない紙は、順番に撮った物として、前後のページから数えて埋める（本人「基本的には順番に撮影するという前提」）
// ・撮った順：お子さんの iPad で撮った紙＝撮った順の覚え jun（kids_pack。yomikomi.js が書く）／親がまとめて届けた紙＝番号の終わり2けた／1冊の本＝hon.i。どれも無い前の紙は、同じ日の番号なしの枚数で、間だけを埋める
// ・s.pj＝{ 本の番号: { t 呼び名, p 全ページ, a 最後の日, k: { 束の番号: [日, 撮った, 終わった, 出している, 番号が分からない枚数, 終わりのページ] } } }。範囲は "12-17,19" の字。まとまりは60日で消えるので、束ごとに残す。親のリモコンは、iPad の控えからこれを読む
(function (root) {
  'use strict';
  var HONS = 12, TABA = 40, P = {};
  P.num = function (t) { var m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(String(t || '')), a = m && +m[1], b = m && +(m[2] || m[1]); return m && a > 0 && b >= a && b - a < 4 ? [a, b] : null; };
  // ページの集まり ←→ "12-17,19"
  P.ji = function (l) { var o = [], a = null, b = null; l.map(Number).sort(function (x, y) { return x - y; }).forEach(function (n) { if (n === b) return; if (b !== null && n === b + 1) { b = n; return; } if (a !== null) o.push(a === b ? a : a + '-' + b); a = b = n; }); if (a !== null) o.push(a === b ? a : a + '-' + b); return o.join(','); };
  P.yomu = function (t) { var o = []; String(t || '').split(',').forEach(function (x) { var r = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(x), i; if (r) for (i = +r[1]; i <= +(r[2] || r[1]); i++) o.push(i); }); return o; };
  // 見せる字。「12〜17・19」。多い時は、後ろの 4つ
  P.miseru = function (t, n) { var l = String(t || '').split(',').filter(Boolean); n = n || 4; return (l.length > n ? '…' : '') + l.slice(-n).map(function (x) { return x.replace('-', '〜'); }).join('・'); };
  // 1つの束。l＝撮った順の紙 [{ pos 何枚目, r [はじめ, おわり] か null, st 2 終わった・1 出している・0 まだ・null 分からない }]。mae＝この束の前に撮った最後のページ（1枚も番号が読めない時に続きとして数える）
  // 返事：{ m: { ページ: st }, n 番号が分からなかった枚数, e 終わりのページ（分からなければ 0） }
  P.taba = function (l, mae, max) {
    var m = {}, n = 0, e = 0, K, i, a, b, G, c, s, k; l = l.slice().sort(function (x, y) { return x.pos - y.pos; }).map(function (x) { return { pos: x.pos, r: x.r && (!max || x.r[1] <= max) ? x.r : null, st: x.st }; });
    function put(x, y, st) { for (var q = x; q <= y; q++) if (q > 0 && (!max || q <= max)) m[q] = Math.max(m[q] === undefined || m[q] === null ? -1 : m[q], st === null || st === undefined ? -1 : st); }
    function at(pos) { return l.filter(function (x) { return x.pos === pos; })[0]; }
    // 1まいだけ番号が飛んでいて、前と後ろの2まいで つじつまが合う時は、読みまちがいと見る
    K = l.filter(function (x) { return x.r; }); for (i = 1; i < K.length - 1; i++) if (K[i + 1].r[0] - K[i - 1].r[1] === K[i + 1].pos - K[i - 1].pos && Math.abs(K[i].r[0] - K[i - 1].r[1] - K[i].pos + K[i - 1].pos) > 2 && (K[i].r[0] <= K[i - 1].r[1] || K[i].r[1] >= K[i + 1].r[0])) { K[i].r = null; K.splice(i, 1); i--; }
    l.forEach(function (x) { if (!x.r) n++; }); if (!K.length) { if (!mae || !l.length) return { m: m, n: n, e: 0 }; K = [{ pos: l[0].pos - 1, r: [mae, mae], kari: 1 }]; }
    for (i = 0; i < K.length; i++) {
      a = K[i]; b = K[i + 1]; if (!a.kari) put(a.r[0], a.r[1], a.st); if (!b) break; G = b.r[0] - a.r[1] - 1; c = b.pos - a.pos - 1; if (G < 1 || c < 1) continue; s = G % c === 0 && G / c <= 2 ? G / c : 1;
      for (k = 1; k <= c && a.r[1] + 1 + (k - 1) * s < b.r[0]; k++) put(a.r[1] + 1 + (k - 1) * s, Math.min(b.r[0] - 1, a.r[1] + k * s), (at(a.pos + k) || a).st);
    }
    a = K[0]; if (!a.kari) for (k = 1; l[0].pos <= a.pos - k && a.r[0] - k > 0; k++) put(a.r[0] - k, a.r[0] - k, (at(a.pos - k) || a).st);
    a = K[K.length - 1]; b = l[l.length - 1].pos; for (k = 1; a.pos + k <= b; k++) put(a.r[1] + k, a.r[1] + k, (at(a.pos + k) || a).st); e = a.r[1] + Math.max(0, b - a.pos); return { m: m, n: n, e: max ? Math.min(max, e) : e };
  };
  // 撮った順が分からない束：番号のある紙の間が、番号なしの枚数までなら、そこに入ると見る
  P.bara = function (l, max) {
    var m = {}, K = l.filter(function (x) { return x.r && (!max || x.r[1] <= max); }).sort(function (a, b) { return a.r[0] - b.r[0]; }), u = l.length - K.length, n = u; K.forEach(function (x, i) { var a = K[i - 1], G = a ? x.r[0] - a.r[1] - 1 : 0, q; for (q = x.r[0]; q <= x.r[1]; q++) m[q] = Math.max(m[q] === undefined ? -1 : m[q], x.st === null ? -1 : x.st); if (G > 0 && G <= u) { u -= G; for (q = a.r[1] + 1; q < x.r[0]; q++) m[q] = Math.min(a.st, x.st); } });
    return { m: m, n: n, e: K.length ? K[K.length - 1].r[1] : 0 };
  };
  function jotai(s, p) { var S = s.pack && s.pack.st && s.pack.st[p.id] || {}, q = p.q.map(function (x, i) { return x ? i : -1; }).filter(function (i) { return i >= 0; }), n = q.filter(function (i) { return S[i]; }).length; return s.mt && s.mt.g && s.mt.g[p.id] > 0 || q.length && n === q.length ? 2 : n ? 1 : 0; }
  // どの束の何枚目か。jun＝[{ j 束, l: [まとまりの番号 か ''] }]
  function doko(p, J) {
    if (p.hon) return ['h' + p.hon.b + p.hon.n, p.hon.i]; if (J[p.id]) return J[p.id]; var m = /^t(\d{6}[0-9a-f]{4})([0-9a-f]{2})$/.exec(p.id); return !p.w && m ? ['o' + m[1], 255 - parseInt(m[2], 16)] : ['d' + p.d, -1];
  }
  // 記録へ。packs＝Pack.all()（1冊の本は hon 付き）、jun。返す物＝変わったか
  P.take = function (s, packs, jun) {
    var g = s && s.pack && s.pack.g, J = {}, B = {}, was, H; if (!s || s.small || !g) return false; was = JSON.stringify(s.pj || {}); H = JSON.parse(was); (jun || []).forEach(function (t, n) { t.l.forEach(function (x, i) { if (x) J[x] = ['j' + t.j, i, n]; }); });
    packs.forEach(function (p) { if (!p.bk || !(p.w || p.g === g)) return; var d = doko(p, J), h = B[p.bk.id] = B[p.bk.id] || { bk: p.bk, k: {} }, t = h.k[d[0]] = h.k[d[0]] || { d: p.d, l: [] }; if (p.d > t.d) t.d = p.d; t.l.push({ pos: d[1], r: P.num(p.pg), st: jotai(s, p) }); });
    Object.keys(B).forEach(function (i) {
      var h = B[i], o = H[i] = H[i] || { k: {} }, mae, ks, had = Object.keys(o.k), ban = function (k) { var z = had.indexOf(k), j = Object.keys(J).filter(function (x) { return J[x][0] === k; })[0]; return z >= 0 ? z : 1000 + (j ? J[j][2] : 0); }; o.t = h.bk.t; if (h.bk.p) o.p = h.bk.p; else delete o.p;
      Object.keys(h.k).sort(function (a, b) { return h.k[a].d < h.k[b].d ? -1 : h.k[a].d > h.k[b].d ? 1 : ban(a) - ban(b); }).forEach(function (k) {
        var t = h.k[k], r, q, z, d2; mae = 0; Object.keys(o.k).some(function (x) { if (x === k) return true; if (o.k[x][5] && o.k[x][0] <= t.d) mae = o.k[x][5]; }); r = t.l[0].pos < 0 ? P.bara(t.l, o.p) : P.taba(t.l, mae, o.p); q = Object.keys(r.m); z = o.k[k]; d2 = q.filter(function (x) { return r.m[x] === 2; }); if (z) d2 = d2.concat(P.yomu(z[2]).filter(function (x) { return r.m[x] !== undefined; }));
        o.k[k] = [t.d, P.ji(q), P.ji(d2), P.ji(q.filter(function (x) { return r.m[x] === 1 && d2.indexOf(x) < 0; })), r.n, r.e];
      });
      ks = Object.keys(o.k).sort(function (a, b) { return o.k[a][0] < o.k[b][0] ? -1 : 1; }); o.a = o.k[ks[ks.length - 1]][0];
      while (ks.length > TABA) { var x = o.k[ks[0]], y = o.k[ks[1]]; y[1] = P.ji(P.yomu(x[1]).concat(P.yomu(y[1]))); y[2] = P.ji(P.yomu(x[2]).concat(P.yomu(y[2]))); y[4] += x[4]; delete o.k[ks.shift()]; }   // 古い束は、次の束へまとめる
    });
    Object.keys(H).sort(function (a, b) { return H[a].a < H[b].a ? 1 : -1; }).slice(HONS).forEach(function (i) { delete H[i]; }); if (JSON.stringify(H) === was) return false; s.pj = H; return true;
  };
  // 見せる物。ima＝今撮っている束の紙（撮った順）[{ r }]。その時は、同じ束の記録 nozoku（'j'＋束の番号）を数えない。bk＝まだ1枚も無い本の { t, p }。返事：{ t 撮った, d 終わった, s 出している, tsugi 次のページ（分からなければ 0）, made 最後に撮ったページ, zenbu 最後まで撮った, n 番号が分からない枚数 } か null
  P.of = function (s, id, ima, nozoku, bk) {
    var o = s && s.pj && s.pj[id] || bk && { k: {}, t: bk.t, p: bk.p, a: '' }, K = o && o.k || {}, T = [], D = [], S = [], n = 0, e = 0, d = '', r, max = o && o.p || 0, h = root.Kyoka && o && Kyoka.hon(s, { id: id, t: o.t }), i, j = 0; if (!o && !(ima || []).length) return null;
    Object.keys(K).forEach(function (k) { if (k === nozoku) return; var x = K[k]; T = T.concat(P.yomu(x[1])); D = D.concat(P.yomu(x[2])); S = S.concat(P.yomu(x[3])); n += x[4]; if (x[5] && x[0] >= d) { d = x[0]; e = x[5]; } });
    if ((ima || []).length) { r = P.taba(ima.map(function (x, i) { return { pos: i, r: x.r, st: 0 }; }), e, max); T = T.concat(Object.keys(r.m)); if (r.e) e = r.e; }
    if (h && h.m === 'p') for (i = 1; i <= h.n; i++) D.push(i); if (h && h.m === 'p' && !e) e = h.n; T = T.map(Number); j = e; if (e) do j++; while (T.indexOf(j) >= 0); i = !!(max && j > max); return { t: P.ji(T), d: P.ji(D), s: P.ji(S.filter(function (x) { return D.indexOf(x) < 0; })), tsugi: i ? 0 : e ? j : 0, made: e ? j - 1 : 0, zenbu: i, n: n, na: o ? o.t : '', a: o ? o.a : '', p: max, owari: !!h && h.m === 'o' };
  };
  // 親に見せる1行ずつ（新しく使った順）
  P.zen = function (s) { var H = s && s.pj || {}; return Object.keys(H).sort(function (a, b) { return H[a].a < H[b].a ? 1 : -1; }).map(function (i) { return P.of(s, i); }).filter(function (x) { return x && (x.t || x.n); }); };
  root.Nanpe = P; if (typeof module !== 'undefined') module.exports = P;
})(typeof window === 'undefined' ? globalThis : window);
