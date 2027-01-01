// 子どもが自分で印刷する「今日の問題」。遊びの最後の画面に大きいボタンを1つ置く（A4.printBtn）。日にちや種類は選ばせない。
// 紙：今日解いた問題だけ（答えの所は空ける）→ 最後のページに答え。まちがえた問題は★。紙を描く部品・PDF は a4.js、記録は kiroku.js。
// 印刷：Safari などの画面では window.print（押した時にすぐ呼ばないと iPad で開かないので、紙は先に作っておく）。
//       ホーム画面のアイコンから開いた時は window.print が使えないことがあるので、PDF を共有の画面へ渡す（そこに「プリント」がある）。
(function (root) {
  'use strict';
  var A4 = root.A4, K4 = A4.kit, L = K4.L, IW = K4.IW, SUB = K4.SUB, INK = K4.INK, LINE = K4.LINE, GO = K4.GO, half = (IW - 24) / 2, KANA = { ten: 'おなじ かたちを かこう', musubi: 'おなじ かずと せんで つなごう', meiro: '🐤から ごはんまで せんを かこう' }, KIND = ['ten', 'musubi', 'meiro'];

  // 札（選ぶ物）を印刷するか。画面で札が出る問題（紙の問題は Quiz.formK、ほかは Quiz.form が無い時。名前の札をさわる形も）は、必ず印刷する。
  // 「いちばん 多い」のように くらべる問いと、「どれ」「えらぶ」は、画面が数字の入力でも印刷する（札が無いと答えられない）
  function fuda(q, Q) { if (!q.c || q.c.length < 2) return true; var x = { q: q.q, a: q.a, c: q.c, fg: q.fg }, f = q.b === 'pk' ? Q.formK(x) : Q.form(x); return !f || !!f.who || !Q.form(x) || Q.ichi(q.q) || Q.kura(q.q) || /どれ|どちら|どっち|えら[びぶんべ]|選/.test(String(q.q).replace(/\s/g, '')); }
  // ---- 記録 → 紙にのせる問題 ---- 同じ問題は1つにまとめる。star＝1回でもまちがえた
  function items(list, o) {
    var S = root.Kiroku.sum(list.map(function (e) { return e.os ? Object.assign({}, e, { os: 0 }) : e; }), o.unit, true), at = {}, sm = [], qs = [], kj = [], kn = [], n = 0, one = function (to, k, v, bad) { var p = at[k]; if (!p) { p = at[k] = v; to.push(v); } if (bad) p.star = 1; };
    S.sm.forEach(function (e) { one(sm, 's' + e.st + e.x.key, { t: 's', st: e.st, x: e.x }, !e.ok); });
    S.qs.forEach(function (q) { one(qs, 'q' + q.b + q.q + '|' + q.a + (q.fg || ''), { t: 'q', b: q.b, q: q.q, a: q.a, c: q.c, fg: q.fg, pick: q.b !== 'ma' && fuda(q, o.Quiz) }, q.w.length); });
    S.kj.forEach(function (j) { one(kj, 'k' + j.k, { t: 'k', a: j.k, pre: j.pre || '', yomi: j.yomi || '', post: j.post || '' }, list.some(function (e) { return e.b === 'kj' && e.k === j.k && (e.g === 'miss' || e.ms); })); });
    S.kn.forEach(function (w) { one(kn, 'n' + w.w, { t: 'n', a: w.w, pic: w.pic, n: w.l.length }, w.l.some(function (a) { return a.g === 'miss' || a.ms; })); });
    // 紙を減らすため、算数と宿題のほかの教科は1つの見出しにまとめる。絵のある問題は、並びのうしろへ
    var G = [], g = {}; qs.forEach(function (q) { var b = q.b === 'q3' ? 'ma' : q.b, k = b === 'ma' || b === 'pk' ? b : 'etc', v = b === 'ma' ? '算数' : b === 'pk' ? '宿題' : o.subs && o.subs[b] || ''; if (!g[k]) G.push(g[k] = { name: [], l: [] }); if (v && g[k].name.indexOf(v) < 0) g[k].name.push(v); g[k].l.push(q); });
    G.forEach(function (x) { x.name = x.name.join('・'); x.l = x.l.filter(function (q) { return !q.fg; }).concat(x.l.filter(function (q) { return q.fg; })); }); sm.sort(function (a, b) { return (a.st in KANA) - (b.st in KANA) || (a.st in KANA ? KIND.indexOf(a.st) - KIND.indexOf(b.st) : 0); });
    var big = function (e) { return e.st in KANA; }, R = { sm: sm.filter(function (e) { return !big(e); }), yb: sm.filter(big), G: G, kj: kj, kn: kn }; R.all = R.sm.concat(R.yb); G.forEach(function (x) { R.all = R.all.concat(x.l); }); R.all = R.all.concat(kj, kn); R.all.forEach(function (e) { e.no = ++n; }); R.star = R.all.some(function (e) { return e.star; });
    var no1 = kj.map(function (k) { return k.a; }), hide = function (t) { return K4.parts(t).map(function (p) { return !p[1] ? p[0] : no1.some(function (c) { return p[0].indexOf(c) >= 0; }) ? p[1] : p[0] + '《' + p[1] + '》'; }).join(''); }; qs.forEach(function (q) { q.qq = no1.length ? hide(q.q) : q.q; q.cc = no1.length && q.c ? q.c.map(hide) : q.c; });   // 書き取りの答えの漢字は、ほかの問題ではひらがなにする
    return R;
  }

  // ---- 部品 ----
  function emo(P, t, x, y, z, dark) {              // 絵文字を まん中に。dark＝影の形
    var g = P.g; if (dark) { var c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = z * 1.4; k.font = z + 'px sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, z * 0.7, z * 0.74); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#333'; k.fillRect(0, 0, z * 1.4, z * 1.4); g.drawImage(c, x - z * 0.7, y - z * 0.7); return; }
    g.fillStyle = INK; g.font = '800 ' + z + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + z * 0.04); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  function no(P, e, x, y) { P.text(String(e.no), x, y, 60, 28, { c: SUB, b: 1, noruby: true }); if (e.star) emo(P, '★', x + (e.no > 99 ? 74 : e.no > 9 ? 58 : 42), y + 26, 34); }
  function dot(P, x, y, r) { var g = P.g; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = INK; g.fill(); }
  function op(P, h, x, y, w, t) {                  // 選ぶ物1つ。数（点つき）・ことば・絵
    var m = /^<b>(\d+)<\/b>/.exec(h), i, n; if (!m) { h = String(h).replace(/<[^>]+>/g, ''); return /[ぁ-んァ-ヶ]/.test(h) ? P.text(h, x, y + t / 2 - 28, w, Math.max(20, Math.min(34, Math.floor((w - 13) / Math.max(3, h.length)))), { al: 'c', b: 1, noruby: true }) : emo(P, h, x + w / 2, y + t / 2, Math.min(w, t) * 0.62); }
    n = +m[1]; emo(P, m[1], x + w / 2, y + t * 0.4, t * 0.5); var per = 5, s = w * 0.13; for (i = 0; i < n; i++) dot(P, x + w / 2 + (i % per - (Math.min(per, n) - 1) / 2) * s, y + t * 0.76 + Math.floor(i / per) * s * 0.9, s * 0.3);
  }
  // 数える・かたち・ことば の1問
  function small(P, e, x, y, w, h) {
    var v = e.x, s = v.show || [], n = s.length, i, top = y + 62, ah = 128, bh = h - 62 - ah - 26, m = v.op.length, ow = (w - 20 - 8 * (m - 1)) / m; P.box(x, y, w, h, { s: LINE }); no(P, e, x + 12, y + 6);
    var th = P.text(v.say, x + 14, y + 40, w - 28, 38, { al: 'c', b: 1, noruby: true }); top = y + 50 + th; bh = h - 50 - th - ah - 20;
    if (n) { var per = v.n ? 5 : n, L2 = [s], r = 0, c = v.cut; if (c) L2 = [s.slice(0, c), s.slice(c)]; else if (n > 5 && !v.n) { per = Math.ceil(n / 2); } var gp = c ? 26 : 0; bh -= gp; var rows = L2.reduce(function (a, l) { return a + Math.ceil(l.length / per); }, 0), z = Math.min((w - 40) / Math.min(per, Math.max(3, n)), bh / rows, 120); L2.forEach(function (l) { for (i = 0; i < l.length; i++) { var row = Math.floor(i / per), m = Math.min(per, l.length - row * per); emo(P, l[i], x + w / 2 + (i % per - (m - 1) / 2) * z, top + (bh - rows * z) / 2 + (r + row + 0.5) * z, z * 0.76, v.sh); } r += Math.ceil(l.length / per); top += gp; }); }
    var ww = (w - 28) / 2; if (m === 4 && v.op.every(function (p) { return /[ぁ-んァ-ヶ]/.test(p.h); })) return v.op.forEach(function (p, k) { var ox = x + 10 + k % 2 * (ww + 8), oy = y + h - ah - 10 + (k > 1 ? 68 : 0); P.box(ox, oy, ww, 60, { s: SUB, lw: 2 }); op(P, p.h, ox, oy, ww, 60); });   // ことばは 2つずつ2段（4つ横に並べると字が小さい）
    v.op.forEach(function (p, k) { var ox = x + 10 + k * (ow + 8), oy = y + h - ah - 10; P.box(ox, oy, ow, ah, { s: SUB, lw: 2 }); op(P, p.h, ox, oy, ow, ah); });
  }
  function dir(P, x, top, z, v) { var n = v.n, p = 0.17; return function (i) { return [x + z * (p + (1 - p * 2) * (i % n) / (n - 1)), top + z * (p + (1 - p * 2) * Math.floor(i / n) / (n - 1))]; }; }
  function grid(P, v, x, y, z, lines) { var at = dir(P, x, y, z, v), i, g = P.g; P.box(x, y, z, z, { s: SUB, lw: 2 }); if (lines) { g.lineCap = 'round'; v.e.forEach(function (k) { var a = at(+k.split('-')[0]), b = at(+k.split('-')[1]); P.line(a[0], a[1], b[0], b[1], INK, Math.max(5, z * 0.022)); }); g.lineCap = 'butt'; } for (i = 0; i < v.n * v.n; i++) { var c = at(i); dot(P, c[0], c[1], Math.max(4, z * 0.024)); } }
  function tie(P, v, x, y, w, h, ans) {
    var k = v.a.length, rh = (h - 10 * (k - 1)) / k, kb = v.b.length, rb = (h - 10 * (kb - 1)) / kb, cy = function (q) { return y + q * (rb + 10) + rb / 2; }, cw = w * 0.62, nw = w * 0.17, i, j, mx = Math.max.apply(null, v.a); for (i = 0; i < k; i++) {
      var t = y + i * (rh + 10), n = v.a[i], per = mx > 10 ? 10 : 5, ro = Math.ceil(n / per), z = Math.min((cw - 16) / (per > 5 ? 10.5 : Math.min(per, Math.max(n, 3))), (rh - 10) / ro, 100); P.box(x, t, cw, rh, { s: SUB, lw: 2 });
      for (j = 0; j < n; j++) { var m = Math.min(per, n); emo(P, v.th[i], x + cw / 2 + (j % per - (m - 1) / 2 + (per > 5 ? (j % 10 > 4 ? 0.25 : -0.25) : 0)) * z, t + rh / 2 + (Math.floor(j / per) - (ro - 1) / 2) * z, z * 0.78); }
      dot(P, x + cw + 14, t + rh / 2, 7); var q = ans ? v.b.indexOf(n) : -1; if (q >= 0) P.line(x + cw + 14, t + rh / 2, x + w - nw - 14, cy(q), INK, 5);   // 絵が1つ余る前の記録（?v=224）では、その絵に線は無い
    }
    for (i = 0; i < kb; i++) { P.box(x + w - nw, cy(i) - rb / 2, nw, rb, { s: SUB, lw: 2 }); emo(P, String(v.b[i]), x + w - nw / 2, cy(i), Math.min(rb * 0.6, 70, nw * 0.72)); dot(P, x + w - nw - 14, cy(i), 7); }
  }
  function key(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
  function road(v) { var from = {}, q = [v.s], i, c; from[v.s] = -1; for (i = 0; i < q.length && from[v.g] === undefined; i++) { c = q[i]; [c % v.w ? c - 1 : -1, c % v.w < v.w - 1 ? c + 1 : -1, c - v.w, c + v.w].forEach(function (d) { if (d >= 0 && from[d] === undefined && v.open[key(c, d)]) { from[d] = c; q.push(d); } }); } var l = [], p = v.g; while (p >= 0 && p !== undefined) { l.push(p); p = from[p]; } return l.reverse(); }
  function maze(P, v, x, y, w, h, ans) {
    var z = Math.min(w / v.w, h / v.h, 110), ox = x + (w - z * v.w) / 2, oy = y + (h - z * v.h) / 2, i, X, a, b, n = v.w * v.h, lw = Math.max(3, z * 0.07), at = function (k) { return [ox + z * (k % v.w + 0.5), oy + z * (Math.floor(k / v.w) + 0.5)]; };
    if (ans) { var r = road(v).map(at); for (i = 1; i < r.length; i++) P.line(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], '#8a8a8a', z * 0.22); }
    P.g.lineCap = 'round'; for (i = 0; i < n; i++) if (v.on[i]) { X = i % v.w; a = ox + z * X; b = oy + z * Math.floor(i / v.w); if (X === v.w - 1 || !v.open[key(i, i + 1)]) P.line(a + z, b, a + z, b + z, INK, lw); if (i + v.w >= n || !v.open[key(i, i + v.w)]) P.line(a, b + z, a + z, b + z, INK, lw); if (!X || !v.on[i - 1]) P.line(a, b, a, b + z, INK, lw); if (i < v.w || !v.on[i - v.w]) P.line(a, b, a + z, b, INK, lw); } P.g.lineCap = 'butt';
    var s = at(v.s), g = at(v.g); emo(P, '🐤', s[0], s[1], z * 0.62); emo(P, v.food, g[0], g[1], z * 0.62);
  }
  function yubi(P, e, x, y, w, h, ans) {
    var v = e.x, t = ans ? 40 : 70, z; P.box(x, y, w, h, { s: LINE }); no(P, e, x + 12, y + 6); if (!ans) P.text(KANA[e.st], x + 104, y + 10, w - 116, 32, { b: 1, noruby: true });
    if (e.st === 'ten') { if (ans) { z = Math.min(w - 40, h - t - 14); grid(P, v, x + (w - z) / 2, y + t, z, true); } else { z = Math.min((w - 60) / 2, h - t - 20); grid(P, v, x + 20, y + t + (h - t - 20 - z) / 2, z, true); grid(P, v, x + w - 20 - z, y + t + (h - t - 20 - z) / 2, z, false); } }
    else if (e.st === 'musubi') tie(P, v, x + 20, y + t, w - 40, h - t - 20, ans); else maze(P, v, x + 24, y + t + 4, w - 48, h - t - 28, ans);
  }

  // D＝{ R: items の結果, day, name, small, img }
  async function draw(P, D) {
    var R = D.R, d = D.day.split('-').map(Number), ch = D.small, i, j, row, h;
    var rows = async function (l, n, f, hf) { var w = (IW - 24 * (n - 1)) / n; for (var i = 0; i < l.length; i += n) { var r = l.slice(i, i + n), h = hf(r, w); await P.put(h + 18, function (y) { r.forEach(function (e, c) { f(e, L + c * (w + 24), y, w, h); }); }); } };
    await P.put(104, function (y) { P.text(ch ? 'きょうの もんだい' : '今日の問題', L, y, IW * 0.55, 60, { b: 1 }); P.text(D.name + 'さん', L + IW * 0.5, y, IW * 0.5, 34, { al: 'r', b: 1, noruby: true }); P.text(ch ? d[1] + 'がつ ' + d[2] + 'にち' : d[1] + '月' + d[2] + '日', L + IW * 0.5, y + 50, IW * 0.5, 28, { al: 'r', c: SUB, noruby: true }); });
    if (R.star) await P.put(66, function (y) { emo(P, '★', L + 20, y + 32, 38); P.text(ch ? 'は、まえに まちがえた もんだい' : 'は、まちがえた問題', L + 46, y + (ch ? 8 : 0), IW - 60, 28, { b: 1 }); });
    if (R.sm.length) { await P.put(62, function (y) { P.text('あう ものに ○を つけよう', L, y, IW, 34, { b: 1, noruby: true }); }, 400); await rows(R.sm, 3, function (e, x, y, w, h) { small(P, e, x, y, w, h); }, function (r) { return r.some(function (e) { return (e.x.show || []).length > 5; }) ? 480 : r.some(function (e) { return (e.x.show || []).length; }) ? 420 : 320; }); }
    if (R.yb.length) await rows(R.yb, 2, function (e, x, y, w, h) { yubi(P, e, x, y, w, h); }, function (r) { return r.every(function (e) { return e.st === 'ten'; }) ? 420 : r.some(function (e) { return e.st === 'meiro' && e.x.w * e.x.h > 60; }) ? 700 : r.some(function (e) { return e.st === 'musubi' && e.x.a.length > 4; }) ? 700 : r.some(function (e) { return e.st === 'musubi' && e.x.a.length > 3; }) ? 620 : 536; });
    for (var G of R.G) {
      if (G.name) await P.head(G.name, G.l.some(function (q) { return q.pick; }) ? '答えを書こう。言葉がならんでいる時は、あう物に○をつけよう。' : '', 200);
      await rows(G.l, 2, function (q, x, y, w, h) {
        P.box(x, y, w, h, { s: LINE }); no(P, q, x + 12, y + 10); var a = y + 14 + P.text(q.qq, x + 104, y + 14, w - 156, 36, { b: 1 }), im = q.fg && D.img[q.fg]; if (im) { P.g.drawImage(im, x + (w - 480) / 2, a + 6, 480, 255); a += 270; }
        if (q.fg && q.pick) P.text('絵の 「あ」「い」「う」「え」に ○をつけよう', x + 24, a, w - 48, 26, { c: SUB }); else if (q.pick) { var c = opts(P, q, w); c.l.forEach(function (o) { P.box(x + 24 + o.x, a + o.t0, o.bw, o.bh, { s: SUB, lw: 2 }); P.text(o.t, x + 40 + o.x, a + o.y, c.w, 32); }); } else { P.text('答え', x + w - 330, y + h - 70, 90, 28, { c: SUB }); P.line(x + w - 250, y + h - 20, x + w - 24, y + h - 20, SUB, 3); }
      }, function (r, w) { return Math.max.apply(null, r.map(function (q) { var a = P.high(q.qq, w - 156, 36, { b: 1 }); return room(q) < 90 && !q.fg && !q.pick && a < 80 && P.wide < w - 104 - 350 ? 100 : a + (q.fg ? 270 : 0) + (q.pick ? q.fg ? 50 : opts(P, q, w).h : room(q)) + 34; })); });
    }
    if (R.kj.length) {
      await P.head('漢字', '線の所を、漢字で書こう。', 260);
      await rows(R.kj, 5, function (k, x, y, w) { no(P, k, x, y); var t = [k.pre, k.yomi, k.post], z = 28, ws = t.map(function (s) { P.high(s || ' ', 9999, z, { noruby: true, b: 1 }); return s ? P.wide : 0; }), all = ws[0] + ws[1] + ws[2], q = Math.min(1, w / all), at, two = q < 0.9 && ws[2] > 60, y0 = y + 44; if (two) { P.text(k.post, x, y + 82, w, z, { al: 'c', noruby: true }); t[2] = ''; all = ws[0] + ws[1]; q = Math.min(1, w / all); y0 = y + 36; } at = x + (w - all * q) / 2; z *= q; t.forEach(function (s, i) { if (!s) return; P.text(s, at, y0, 9999, z, { noruby: true, b: i === 1 }); if (i === 1) P.line(at, y0 + 42, at + ws[1] * q, y0 + 42, INK, 3); at += ws[i] * q; }); P.cell(x + (w - 150) / 2, y + 126, 150); }, function () { return 286; });
    }
    if (R.kn.length) {
      await P.head('ひらがな', ch ? '' : '絵の名前を、ひらがなで書こう。', 200);
      await rows(R.kn, 2, function (k, x, y, w) { no(P, k, x, y); emo(P, k.pic, x + 78, y + 104, 92); var z = Math.min(130, (w - 150) / k.n - 8); for (var i = 0; i < k.n; i++) P.cell(x + 146 + i * (z + 8), y + 36 + (130 - z) / 2, z); }, function () { return 172; });
    }
    // ---- 答え ---- かならず新しいページから
    await P.next(); await P.put(ch ? 100 : 124, function (y) { P.text(ch ? 'こたえ' : '答え', L, y, IW, 60, { b: 1 }); }); await P.put(60, function (y) { P.text(ch ? 'ぜんぶ おわってから みよう。' : '問題を全部 解いてから見よう。', L, y, IW, 28, { c: SUB }); });
    var bh = function (l) { return Math.max.apply(null, l.map(function (e) { return e.t === 's' ? 88 : P.high(e.a, (IW - 72) / 4 - 108, 34, { b: 1, noruby: e.t !== 'q' }); })) + 22; };
    var T = R.all.filter(function (e) { return !(e.t === 's' && e.st in KANA); });
    await rows(T, 4, function (e, x, y, w, h) { no(P, e, x, y + h / 2 - 22); var ax = x + 100; if (e.t === 's') { var p = e.x.op.filter(function (o) { return o.a; })[0], m = /^<b>(\d+)/.exec(p.h); if (m) P.text(m[1], ax, y + h / 2 - 34, w - 104, 42, { b: 1 }); else { var t = p.h.replace(/<[^>]+>/g, ''); if (/[ぁ-ん]/.test(t)) P.text(t, ax, y + h / 2 - 30, w - 104, 34, { b: 1 }); else emo(P, t, ax + 40, y + h / 2, 62); } } else P.text(e.a, ax, y + (h - P.high(e.a, w - 104, 34, { b: 1, noruby: e.t !== 'q' })) / 2, w - 104, 34, { b: 1, noruby: e.t !== 'q' }); P.line(x, y + h + 8, x + w, y + h + 8, '#d8cdb8'); }, bh);
    if (R.yb.length) { P.gap(16); await rows(R.yb, 4, function (e, x, y, w, h) { yubi(P, e, x, y, w, h, true); }, function () { return 400; }); }
  }
  // 選ぶ言葉。短ければ横に、長ければ1行ずつ
  function opts(P, q, w) { var ws = q.cc.map(function (c) { P.high(c, 9999, 32); return P.wide; }), all = ws.reduce(function (a, b) { return a + b; }, 0) + 56 * (ws.length - 1), l = [], x = 0, y = 0, hs = q.cc.map(function (c) { return P.high(c, 9999, 32); }), top = Math.max.apply(null, hs); if (all <= w - 80) { q.cc.forEach(function (c, i) { l.push({ t: c, x: x, y: 12 + top - hs[i], t0: 10, bw: ws[i] + 32, bh: top + 10 }); x += ws[i] + 56; }); return { l: l, h: top + 28, w: 9999 }; } q.cc.forEach(function (c) { var h = P.high(c, w - 80, 32); l.push({ t: c, x: 0, y: y + 12, t0: y + 10, bw: w - 48, bh: h + 10 }); y += h + 20; }); return { l: l, h: y + 14, w: w - 80 }; }

  // 式の下に空ける高さ。2けたどうし・かけ算の2けた・文章題は筆算の分、分数は分数を書く分
  function room(q) { var n = (q.q.match(/\d+/g) || []).map(Number), big = n.filter(function (v) { return v > 9; }).length; return /[＋−×÷]/.test(q.q) && (big > 1 || big && /[×÷]/.test(q.q)) ? 200 : /\d\/\d/.test(q.q) ? 130 : q.b !== 'q3' && q.q.length > 22 && big ? 200 : 84; }

  function load(s) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="510" ')); }); }
  async function sheet(list, o) {
    var R = items(list, o), img = {}; if (!R.all.length) return null; for (var e of R.all) if (e.fg && !img[e.fg]) img[e.fg] = await load(e.fg);
    var P = K4.Paper({ ruby: true, foot: o.day.replace(/-/g, '/'), by: '' }), pages = await P.run(function (p) { return draw(p, { R: R, day: o.day, name: o.name, small: o.small, img: img }); }); return { pages: pages, blob: await K4.pdf(pages), n: R.all.length };
  }

  // ---- ボタン ---- o＝{ kid, day, name, small, unit, subs, Quiz }。今日の記録が無ければ何も出さない
  var made = [], box0 = null;
  var oth = {};   // 同じ画面で別の紙（おぼえた表）も作ってある時に、まちがえた方を印刷しないよう、名前ごとに持つ。{ el, u }
  function drop(k) { var o = oth[k]; if (o) { o.u.forEach(function (u) { URL.revokeObjectURL(u); }); o.el.remove(); delete oth[k]; } }
  function clear() { made.splice(0).forEach(function (u) { URL.revokeObjectURL(u); }); if (box0) box0.remove(); box0 = null; document.documentElement.classList.remove('a4on'); }
  async function printBtn(box, o) {
    if (!box) return; clear(); try {
      var list = await root.Kiroku.day(o.kid, o.day); if (!box.isConnected || !items(list, o).all.length) return;
      var wall = root.Kabe && root.Kabe.has(list), T = wall ? ['壁に貼る紙を印刷', '用意しているよ…', 'まい（のびるビル）', 'プリンターが無い時は', 'PDFを残す', 'もう一度押してね'] : o.small ? ['もんだいを いんさつ', 'つくって いるよ…', 'まい', 'プリンターが ない ときは', 'PDFを のこす', 'もう いちど おしてね'] : ['今日の問題を印刷', '用意しているよ…', 'まい（最後は答え）', 'プリンターが無い時は', 'PDFを残す', 'もう一度押してね'];
      box.innerHTML = '<button class="prb" disabled><i aria-hidden="true">🖨</i><span><b>' + T[0] + '</b><small>' + T[1] + '</small></span></button><div class="prs" hidden>' + T[3] + '<button data-pdf>' + T[4] + '</button></div>';
      var b = box.querySelector('.prb'), sub = b.querySelector('small'), S = null, f, pr;
      b.addEventListener('click', function () { if (!S) return start(); opened = Date.now(); if (root.navigator.standalone && can(f)) share(f); else paper(f); box.querySelector('.prs').hidden = false; }); box.querySelector('[data-pdf]').addEventListener('click', function () { opened = Date.now(); if (can(f)) share(f); else down(f); });
      var start = async function () { b.disabled = true; sub.textContent = T[1]; try { await new Promise(function (ok) { setTimeout(ok, 600); }); if (!box.isConnected) return; var v = await (wall ? root.Kabe.sheet(await root.Kiroku.since(o.kid, root.Kabe.from(o.day)), { day: o.day, span: root.Kabe.kind(o.day), name: o.name, pics: o.pics }) : sheet(list, o)); if (!box.isConnected) return; await put(v.pages); f = new File([v.blob], (wall ? 'のびるビル_' : '今日の問題_') + o.day + '.pdf', { type: 'application/pdf' }); S = v; sub.textContent = v.pages.length + T[2]; } catch (e) { console.error(e); sub.textContent = T[5]; } b.disabled = false; }; await start();
    } catch (e) { console.error(e); }
  }
  // 印刷・共有の画面を開いてから2分は、新しい版への自動の開き直し（ui.js の restful）を待たせる
  var opened = 0; A4.busy = function () { return Date.now() - opened < 120000; };
  // 印刷の時だけ見える紙。先に読み終えておく
  function put(pages, key) { var U = made, box; if (key) { drop(key); U = []; } else clear(); box = document.createElement('div'); if (key) { oth[key] = { el: box, u: U }; box.hidden = true; } else { box0 = box; pick(); } pages.forEach(function (p) { var i = new Image(), u = URL.createObjectURL(p); U.push(u); i.src = u; i.alt = ''; box.appendChild(document.createElement('div')).appendChild(i); }); document.body.appendChild(box); return Promise.all([].map.call(box.querySelectorAll('img'), function (i) { return i.decode(); })); }
  function pick(key) { var on = key ? oth[key] && oth[key].el : box0; [box0].concat(Object.keys(oth).map(function (k) { return oth[k].el; })).forEach(function (e) { if (!e) return; e.id = e === on ? 'a4pr' : ''; e.hidden = e !== on; }); }
  function paper(f, key) { if (!root.print) return down(f); pick(key); document.documentElement.classList.add('a4on'); root.print(); }
  function can(f) { try { return !!(f && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } }
  function share(f) { navigator.share({ files: [f] }).catch(function (e) { if (e.name !== 'AbortError') console.error(e); }); }
  function down(f) { var a = document.createElement('a'), u = URL.createObjectURL(f); made.push(u); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }
  A4.out = { items: items, put: put, paper: paper, share: share, can: can, down: down, mark: function () { opened = Date.now(); } }; A4.printBtn = printBtn; A4.sheet = sheet;
})(window);
