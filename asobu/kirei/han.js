// 「きれいに かく」練習の判定。線を比べる部品は js/kanji.js（読めれば合格）。ここだけ、きれいさの線を足す
// 決めた元：小2の子の本物の字69こ（1本8点に間引いた記録）。70点（ずれ15）で、目で見て「きれい」30こ中29こを通し、「直したい」13こは1こも通さない。「まあまあ」は26こ中11こが通る
(function (root) {
  'use strict';
  var KJ = typeof module !== 'undefined' && module.exports ? require('../js/kanji.js') : root.Kanji;
  var GOU = 70, OOKII = 74, CHI = 'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョ';
  function box(ls) { var x = [], y = []; ls.forEach(function (l) { l.forEach(function (p) { x.push(p[0]); y.push(p[1]); }); }); var a = Math.min.apply(null, x), b = Math.max.apply(null, x), c = Math.min.apply(null, y), d = Math.max.apply(null, y); return { x: a, y: c, w: b - a, h: d - c, m: Math.max(b - a, d - c), cx: (a + b) / 2, cy: (c + d) / 2 }; }
  // 小さい字は、ますの左下の部屋に入れる（横書き）
  function small(s) { var b = box(s), k = 54 / b.m; return s.map(function (l) { return l.map(function (p) { return [(p[0] - b.cx) * k + 36, (p[1] - b.cy) * k + 72]; }); }); }
  function load(J) { var r = {}; Object.keys(J.list).forEach(function (k) { var s = J.list[k].map(KJ.unpack), c = CHI.indexOf(k) >= 0; r[k] = { k: k, s: c ? small(s) : s, chi: c, kata: k >= 'ァ' && k <= 'ヿ' }; }); return r; }
  // 比べる相手は、同じ種類（ひらがな・カタカナ）だけ。つ と っ は形が同じなので、相手に入れない（大きさは別に見る）
  function others(T, x) { return Object.keys(T).filter(function (k) { var y = T[k]; return y !== x && y.kata === x.kata && !y.chi; }).filter(function (k) { return !x.chi || k.charCodeAt(0) !== x.k.charCodeAt(0) + 1; }).map(function (k) { return T[k].s; }); }
  // 点：ずれ0＝100点、ずれ15＝70点（小さい字は、ずれ20＝70点）。読めない字は50点まで、大きすぎる小さい字は60点まで。書き順は点に入れない
  function ten(x, d) { return Math.max(0, Math.round(100 - d * (x.chi ? 1.5 : 2))); }
  // 濁点・半濁点のある字：点々は小さくて合いやすく、平均すると もとの形の くずれが うすまる（くずれた「ぶ」が71点で通った）。点々をのぞいた線だけのずれも見て、大きい方をとる
  function zure(x, ink, d) {
    var v = x.k.normalize('NFD'), n = x.s.length - (v[1] === '\u3099' ? 2 : v[1] === '\u309a' ? 1 : 0), u = KJ._.clean(x.s, ink); if (n === x.s.length || u.length !== x.s.length) return d;
    return Math.max(d, KJ._.gap(KJ._.ready(x.s), KJ._.ready(u)).l.slice(0, n).reduce(function (a, b) { return a + b; }, 0) / n);
  }
  // ガタガタ：書いた線の長さが、お手本の何倍か（1本ずつ、いちばん近いお手本の線と大きさをそろえ、2ごとの点で、細かいふるえは3点でならしてから）。大きくふるえた線は、ずれの平均では打ち消しあって見えない（ぎざぎざの「ろ」が70点をこえた）
  // 手元の本物の字（8点に間引き）は いちばん長くて1.3倍。本物のふるえは まだ記録が無いので、はっきり ぎざぎざの時だけ引く
  function naga(l) { for (var n = 0, i = 1; i < l.length; i++) n += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return n; }
  function gata(x, ink) {
    var k = box(x.s).m / (box(ink).m || 1), B = box(ink), Z = box(x.s), a = 0, b = 0, used = [], hk = function (l) { var c = box([l]); return Math.hypot(c.w, c.h); }, ten = function (l, c, n) { return [0, .5, 1].map(function (f) { var p = l[Math.round((l.length - 1) * f)]; return [(p[0] - c.cx) * n, (p[1] - c.cy) * n]; }); };
    ink.forEach(function (l) {
      var q = ten(l, B, k), m = null, bd = 1e9, n, e, r; x.s.forEach(function (t, i) { if (used[i]) return; var o = ten(t, Z, 1), f = function (u) { return u.reduce(function (s, p, j) { return s + Math.hypot(p[0] - q[j][0], p[1] - q[j][1]); }, 0); }, d = Math.min(f(o), f(o.slice().reverse())); if (d < bd) { bd = d; m = i; } });
      n = naga(l); if (m == null || n * k < 6) return; used[m] = 1; r = hk(x.s[m]) / (hk(l) || 1); a += naga(x.s[m]); e = KJ.even(l, Math.round(n * r / 2) + 2);
      b += r * naga(e.map(function (p, i) { var q = e[Math.max(0, i - 1)], s = e[Math.min(e.length - 1, i + 1)]; return [(q[0] + p[0] + s[0]) / 3, (q[1] + p[1] + s[1]) / 3]; }));
    });
    return a ? b / a : 1;
  }
  // → p: 点（70から合格）、g: 'kirei' | 'jun' 形はきれい、書き順がちがう | 'ato' 読めるが、きれいまで もう少し | 'yomenai', d: ずれ, f: 直す所1つ { t, i, d } }
  function han(T, k, ink) {
    var x = T[k], j = KJ.judge(x.s, ink, others(T, x)), f = KJ.look(x.s, ink), n = ink.filter(function (l) { return l.length; }), p; if (!n.length) return { g: 'yomenai', p: 0, d: 100, f: { t: 'less', i: 0 } };
    if (j.g !== 'miss') j.d = Math.round(zure(x, ink, j.d) * 10) / 10; p = ten(x, j.d);
    if (j.g === 'miss') return { g: 'yomenai', p: Math.min(50, p), d: j.d, f: f || { t: 'form', i: 0 } };
    if (x.chi && box(KJ._.clean(x.s, n)).m > OOKII) return { g: 'ato', p: Math.min(60, p), d: j.d, f: { t: 'big', i: -1 } };
    var ga = gata(x, KJ._.clean(x.s, ink)); if (ga > 1.25) { p = Math.max(0, p - Math.round((ga - 1.25) * 80)); if (p < GOU) return { g: 'ato', p: p, d: j.d, f: { t: 'gata', i: -1 } }; }
    if (p < GOU) return { g: 'ato', p: p, d: j.d, f: f || { t: 'form', i: 0 } };
    var v = KJ.jun(x.s, ink, k); if (v && !v.ok) return { g: 'jun', p: p, d: j.d, f: { t: v.t, i: v.i } };
    return { g: 'kirei', p: p, d: j.d };
  }
  var api = { V: 2, load: load, han: han, gata: gata, box: box, GOU: GOU, OOKII: OOKII };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Han = api;
})(typeof window !== 'undefined' ? window : this);
