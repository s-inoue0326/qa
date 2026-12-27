// その日の問題をまとめた A4 の用紙（PDF）。kiroku.js の sum を受けて、1ページずつ絵に描き、PDF に入れる。
// 端末の中だけで作り、どこにも送らない。字は端末の書体で描くので、書体のファイルは要らない。
// 長さの単位は点（1mm＝8点。A4＝1680×2376）
(function (root) {
  'use strict';
  var MM = 8, W = 210 * MM, H = 297 * MM, L = 14 * MM, IW = W - 2 * L, TOP = 13 * MM, BOT = H - 15 * MM;
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif';
  var INK = '#2b2340', SUB = '#675a4b', LINE = '#b9ab92', GO = '#b85400', OK = '#17713a', PALE = '#fff6df', MARK = { o: OK, d: GO, x: '#a02c3c' };
  var FR = /^(\d+)\/(\d+)$/;             // 分数は、教科書のように縦に重ねる
  var NOEND = /^[、。，．？！?!）」』】・ー〜％%ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;

  // 文 → [字, ふりがな]。《》のふりがなと、ruby.js の表の両方を使う
  function parts(t) {
    var o = [], i = 0; String(t).replace(/([一-龥々]+)《([^》]*)》/g, function (m, k, y, at) { add(String(t).slice(i, at)); o.push(y ? [k, y] : [k]); i = at + m.length; return m; }); add(String(t).slice(i)); return o;
    function add(s) { if (s) o = o.concat(root.Ruby ? root.Ruby.parse(s) : [[s]]); }
  }
  function atoms(t, ruby) { var o = []; parts(t).forEach(function (p) { var z = o[o.length - 1]; if (p[1] && /^(ひとり|ふたり)/.test(p[1]) && z && /^[12]$/.test(z[0])) { o.pop(); p = [z[0] + p[0], p[1]]; } if (p[1]) return o.push([p[0], ruby ? p[1] : '']); (p[0].match(/[A-Za-z0-9.,\/'°]+|[\ud800-\udbff][\udc00-\udfff]\ufe0f?|[\s\S]/g) || []).forEach(function (c) { o.push([c, '']); }); }); return o; }

  function Paper(o) {
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), y = 0, page = 0, total = 0, real = false, out = []; cv.width = W; cv.height = H;
    var P = { g: g };
    function font(z, b) { g.font = (b ? '800 ' : '500 ') + z + 'px ' + FONT; }
    // 字を書く。幅 w で折り返す。返すのは高さ。dry＝測るだけ
    P.text = function (t, x, top, w, z, k) {
      k = k || {}; var A = atoms(t, o.ruby && !k.noruby), has = A.some(function (a) { return a[1] || FR.test(a[0]); }), rz = Math.max(z * 0.54, 18), room = function (n) { return n && !n[1] && n[0] !== ' ' ? z * 0.3 : 0; }, lh = has ? Math.max(z * 1.85, z * 1.2 + rz) : z * 1.45, rows = [[]], rw = 0, ws = [];
      A.forEach(function (a, i) {
        var f = FR.exec(a[0]); font(f ? z * 0.72 : z, k.b); a.bw = a.w = f ? Math.max(g.measureText(f[1]).width, g.measureText(f[2]).width) + z * 0.3 : g.measureText(a[0]).width;
        if (a[1]) { font(rz, 0); a.rw = g.measureText(a[1]).width; a.lo = room(A[i - 1]); a.ro = room(A[i + 1]); a.w = Math.max(a.w, a.rw - a.lo - a.ro); }   // ふりがなは、となりの かなの上に少し出してよい
        if (rw + a.w > (k.sp ? w - z * 0.45 : w) && rows[rows.length - 1].length && !NOEND.test(a[0])) {
          var ro = rows[rows.length - 1], cut = [], n; if (k.sp && a[0] !== ' ') { for (n = ro.length - 1; n > ro.length * 0.45 && ro[n][0] !== ' '; n--); if (n > ro.length * 0.45) cut = ro.splice(n + 1); else if (/^(\d.*|何)$/.test(ro[ro.length - 1][0]) && ro.length > 1) cut = ro.splice(-1); }   // sp＝空白の所で折り返し、数と単位を分けない（壁に貼る紙 kabe.js）
          ws.push(ro.reduce(function (s, x) { return s + x.w; }, 0)); rows.push(cut); rw = cut.reduce(function (s, x) { return s + x.w; }, 0); if (a[0] === ' ') return;
        } rows[rows.length - 1].push(a); rw += a.w;
      }); ws.push(rw);
      if (!k.dry) rows.forEach(function (r, i) {
        var cx = x + (k.al === 'c' ? (w - ws[i]) / 2 : k.al === 'r' ? w - ws[i] : 0), by = top + lh * i + (has ? rz * 1.05 : z * 0.12) + z * 0.95; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        r.forEach(function (a) { g.fillStyle = k.c || INK; var f = FR.exec(a[0]), fx = cx + (a.w - a.bw) / 2; if (f) { font(z * 0.72, k.b); g.textAlign = 'center'; g.fillText(f[1], fx + a.bw / 2, by - z * 0.46); g.fillText(f[2], fx + a.bw / 2, by + z * 0.3); g.textAlign = 'left'; P.line(fx + z * 0.06, by - z * 0.36, fx + a.bw - z * 0.06, by - z * 0.36, k.c || INK, Math.max(2, z * 0.06)); } else { font(z, k.b); g.fillText(a[0], fx, by); } if (a[1]) { font(rz, 0); g.fillText(a[1], Math.max(cx - a.lo, Math.min(cx + (a.w - a.rw) / 2, cx + a.w + a.ro - a.rw)), by - z * 0.98); } cx += a.w; });
      });
      P.wide = Math.max.apply(null, ws); return rows.length * lh;
    };
    P.high = function (t, w, z, k) { return P.text(t, 0, 0, w, z, Object.assign({ dry: true }, k)); };
    P.box = function (x, t, w, h, k) { var r = k.r == null ? 14 : k.r; g.beginPath(); g.moveTo(x + r, t); g.arcTo(x + w, t, x + w, t + h, r); g.arcTo(x + w, t + h, x, t + h, r); g.arcTo(x, t + h, x, t, r); g.arcTo(x, t, x + w, t, r); g.closePath(); if (k.f) { g.fillStyle = k.f; g.fill(); } if (k.s) { g.strokeStyle = k.s; g.lineWidth = k.lw || 3; g.setLineDash(k.d || []); g.stroke(); g.setLineDash([]); } };
    P.line = function (x0, y0, x1, y1, c, lw) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = c || LINE; g.lineWidth = lw || 2; g.stroke(); };
    // しるし。白黒で印刷しても見分けられるように、形で分ける
    P.mark = function (m, x, yy, z) {
      var r = z * 0.38; g.strokeStyle = MARK[m]; g.lineWidth = z * 0.12; g.beginPath();
      if (m === 'o') g.arc(x, yy, r, 0, 7); else if (m === 'd') { g.moveTo(x, yy - r); g.lineTo(x + r * 1.1, yy + r * 0.85); g.lineTo(x - r * 1.1, yy + r * 0.85); g.closePath(); } else { g.moveTo(x - r, yy); g.lineTo(x + r, yy); } g.stroke();
    };
    // 線のデータ（KanjiVG）で字を書く。教科書の形に近いので、手本に使える
    P.glyph = function (s, x, yy, z, c) { var k = z / 109; g.strokeStyle = c || INK; g.lineWidth = z * 0.055; g.lineCap = g.lineJoin = 'round'; s.forEach(function (l) { g.beginPath(); g.moveTo(x + l[0][0] * k, yy + l[0][1] * k); for (var i = 1; i < l.length - 1; i++) g.quadraticCurveTo(x + l[i][0] * k, yy + l[i][1] * k, x + (l[i][0] + l[i + 1][0]) / 2 * k, yy + (l[i][1] + l[i + 1][1]) / 2 * k); var e = l[l.length - 1]; g.lineTo(x + e[0] * k, yy + e[1] * k); g.stroke(); }); g.lineCap = 'butt'; g.lineJoin = 'miter'; };
    P.cell = function (x, yy, z) { g.setLineDash([6, 7]); P.line(x + z / 2, yy, x + z / 2, yy + z, '#b8a88c', 2); P.line(x, yy + z / 2, x + z, yy + z / 2, '#b8a88c', 2); g.setLineDash([]); g.strokeStyle = SUB; g.lineWidth = 3; g.strokeRect(x, yy, z, z); };
    function shut() {
      if (!page) return; if (!o.bare) P.text(o.foot + '　' + page + '／' + (total || page), L, H - 11 * MM, IW, 24, { c: SUB, al: 'r', noruby: true }); if (o.by) P.text(o.by, L, H - 11 * MM, IW * 0.7, 18, { c: SUB, noruby: true });
      if (real) out.push(new Promise(function (ok, ng) { cv.toBlob(function (b) { b ? ok(b) : ng(new Error('page')); }, 'image/jpeg', 0.86); }));
    }
    // ページは1枚ずつ絵にする（iPad のメモリのため、紙を何枚も同時に持たない）
    P.next = async function () { shut(); if (real && out.length) out[out.length - 1] = await out[out.length - 1]; page++; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); y = TOP; };
    // 高さ h の まとまりを置く。入らなければ次のページへ。f(上の位置)
    P.put = async function (h, f, keep) { if (y + h + (keep || 0) > BOT) await P.next(); f(y); y += h; };
    P.gap = function (n) { y += n; };
    P.head = async function (t, sub, keep) { var h = P.high(t, IW, 44, { b: 1 }), h2 = sub ? P.high(sub, IW, 28) : 0; if (y > TOP) y += 34; await P.put(h + h2 + 18, function (p) { P.text(t, L + 26, p, IW - 26, 44, { b: 1 }); P.box(L, p + h * 0.3, 12, h * 0.66, { f: '#ff8a1f', r: 5 }); if (sub) P.text(sub, L, p + h + 4, IW, 28, { c: SUB }); }, keep == null ? 260 : keep); };
    P.run = async function (draw) { for (var i = 0; i < 2; i++) { real = i === 1; total = page; page = 0; y = 0; await P.next(); await draw(P); if (!real) { total = page; } var n = page; shut(); if (real && out.length) out[out.length - 1] = await out[out.length - 1]; page = n; } return Promise.all(out); };
    return P;
  }

  // 考え方の図。5こ×2れつ＝10の かたまり（ゲームの画面と同じ見せ方）
  function dots(P, v, x, top, w, dry) {
    var a = v.n[0], b = v.n[1], mul = v.t === 'mul', all = mul ? a * b : a + b, size = mul ? a : 10, per = Math.min(5, size), z = all > 40 ? 15 : 20, bw = per * z + 14, bh = Math.ceil(size / per) * z + 12, col = Math.max(1, Math.floor(w / bw));
    if (!dry) for (var i = 0; i < all; i++) {
      var n = Math.floor(i / size), j = i % size, cx = x + n % col * bw + (j % per + 0.5) * z, cy = top + Math.floor(n / col) * bh + (Math.floor(j / per) + 0.5) * z, g = P.g, off = v.t === 'sub' && i >= a, two = mul ? n % 2 : i >= a;
      g.beginPath(); g.arc(cx, cy, z * 0.38, 0, 7); g.lineWidth = 2.5; g.strokeStyle = off ? '#8d8172' : INK; g.fillStyle = off || two ? '#fff' : '#f0a040'; g.fill(); g.stroke(); if (off) P.line(cx - z * 0.4, cy + z * 0.4, cx + z * 0.4, cy - z * 0.4, '#a02c3c', 3);
    }
    return Math.ceil(Math.ceil(all / size) / col) * bh;
  }
  function how(v) {                        // 図の横に書く、途中の1歩が分かる式
    if (v.t === 'how') return v.lines.filter(Boolean); var a = v.n[0], b = v.n[1], n = a + b, p = a % 10, q = b % 10, m = n % 10, T = function (x) { return x - x % 10; };
    if (v.t === 'mul') return [a + 'が ' + b + 'つ分', b > 1 ? a + ' × ' + (b - 1) + ' ＝ ' + a * (b - 1) + ' に、' + a + 'をたして ' + a * b : a + ' × 1 ＝ ' + a];
    if (v.t === 'add') {
      if (n <= 10) return [a + ' ＋ ' + b + ' ＝ ' + n];
      if (a < 10 && b < 10) return [a + 'に ' + (10 - a) + 'をたして 10', 'のこりの ' + (b - 10 + a) + 'をたして ' + n];
      if (!T(a) || !T(b)) return ['一の位：' + p + ' ＋ ' + q + ' ＝ ' + (p + q), (T(a) + T(b)) + 'と ' + (p + q) + 'を合わせて ' + n];
      return ['一の位：' + p + ' ＋ ' + q + ' ＝ ' + (p + q), '十の位：' + T(a) + ' ＋ ' + T(b) + ' ＝ ' + (T(a) + T(b)), '合わせて ' + (T(a) + T(b)) + ' ＋ ' + (p + q) + ' ＝ ' + n];
    }
    if (n <= 10) return [n + ' − ' + b + ' ＝ ' + a];                                                          // ひき算は n − b ＝ a
    if (b < 10 && m < q) return m ? [n + 'から ' + m + 'をとって ' + (n - m), 'あと ' + (b - m) + 'をとって ' + a] : [n + 'を ' + (n - 10) + 'と 10に分ける', '10 − ' + b + ' ＝ ' + (10 - b) + '、合わせて ' + a];
    if (m < q) return [n + 'から ' + T(b) + 'をとって ' + (n - T(b)), 'あと ' + q + 'をとって ' + a];
    if (b < 10) return ['一の位：' + m + ' − ' + q + ' ＝ ' + (m - q), T(n) + 'と ' + (m - q) + 'を合わせて ' + a];
    return ['一の位：' + m + ' − ' + q + ' ＝ ' + (m - q), '十の位：' + T(n) + ' − ' + T(b) + ' ＝ ' + (T(n) - T(b)), '合わせて ' + a];
  }

  // D＝{ s: Kiroku.sum の結果, day: '2026-12-26', name: 呼び名, ruby, ink(字)＝線のデータ, more: もう一度の問題 [{ q, a, c }] }
  async function draw(P, D) {
    var S = D.s, d = D.day.split('-').map(Number), wd = '日月火水木金土'[new Date(d[0], d[1] - 1, d[2]).getDay()], half = (IW - 24) / 2;
    await P.put(118, function (y) { P.text('1日のふりかえり', L, y, IW * 0.55, 62, { b: 1 }); P.text(D.name + 'さん', L + IW * 0.5, y + 2, IW * 0.5, 34, { al: 'r', b: 1, noruby: true }); P.text(d[1] + '月' + d[2] + '日（' + wd + '）', L + IW * 0.5, y + 52, IW * 0.5, 30, { al: 'r', c: SUB, noruby: true }); });
    var chars = S.kj.length + S.kn.reduce(function (n, w) { return n + w.l.length; }, 0), sm = S.sm || [], B = [['解いた問題', S.n, '問', INK], ['1回目で正解', S.o, '問', OK], ['直して正解', S.d, '問', GO], ['まだ途中', S.x, '問', MARK.x], ['数・形・ことば', sm.length, '問', INK], ['書いた字', chars, '字', INK]].filter(function (b, i) { return b[1] || i < 2 && S.n; }), bw = (IW - 16 * (B.length - 1)) / B.length;
    await P.put(176, function (y) { B.forEach(function (b, i) { var x = L + i * (bw + 16); P.box(x, y, bw, 160, { f: PALE, s: LINE }); P.text(b[0], x, y + 12, bw, 28, { al: 'c' }); P.g.textAlign = 'left'; P.text(b[1] + b[2], x, y + 72, bw, 54, { al: 'c', b: 1, c: b[3], noruby: true }); }); });
    // ひとこと。数えて分かることだけを書く
    var say = []; if (S.best) say.push('よくできた：「' + S.best.name + '」 ' + S.best.m.length + '問のうち ' + S.best.o + '問を1回目で正解。'); if (S.grew) say.push('前にまちがえた問題や、にた問題を、' + S.grew + '問 自分の力で正解。'); if (S.weak) say.push('もう一度見たい：「' + S.weak.name + '」。考え方を読んでみよう。');
    if (S.n && S.o === S.n) say.push('全部1回目で正解！');
    for (var t of say) { var h0 = P.high(t, IW - 30, 34); await P.put(h0, function (y) { P.g.beginPath(); P.g.arc(L + 10, y + h0 - 24, 7, 0, 7); P.g.fillStyle = '#ff8a1f'; P.g.fill(); P.text(t, L + 30, y, IW - 30, 34); }); }

    if (S.units.length) {
      await P.head('問題の種類ごと', '');
      for (var u of S.units) {
        var nw = IW * 0.42, mz = 34, per = Math.floor((IW * 0.44) / mz), rows = Math.ceil(u.m.length / per), nh = P.high(u.name, nw - 10, 30), h = Math.max(nh, rows * mz) + 14;
        await P.put(h, function (y) { P.text(u.name, L, y + 4, nw - 10, 30); u.m.forEach(function (m, i) { P.mark(m, L + nw + (i % per + 0.5) * mz, y + (h - rows * mz) / 2 + (Math.floor(i / per) + 0.5) * mz, mz); }); P.line(L, y + h, L + IW, y + h, '#e2d8c5'); });
      }
      await P.put(58, function (y) { var x = L; [['o', '1回目に自分で正解'], ['d', 'ヒントや直しで正解'], ['x', 'まだ途中']].filter(function (m) { return S[m[0]]; }).forEach(function (m) { P.mark(m[0], x + 14, y + 36, 28); P.text(m[1], x + 34, y + 8, 500, 24, { c: SUB }); x += 34 + P.wide + 40; }); });
    }

    var MAX = 12, look = S.look.slice(0, MAX);
    if (look.length) {
      await P.head('もう一度見る問題', '考え方を読んで、「なるほど」と思ったら□にしるしをつけよう。' + (S.look.length > MAX ? '（多かったので' + MAX + '問。のこりは「解いた問題 全部」にあります）' : ''), 330);
      for (var q of look) {
        var iw = IW - 48, rx = iw * 0.4, qh = P.high(q.q, iw - 60, 40, { b: 1 }), lh = q.w.length ? 46 : 0, ah = P.high('正しい答え', 400, 26), av = P.high(q.a, rx - 20, 42, { b: 1 }), ls = how(q.see), th = ls.reduce(function (n, l) { return n + P.high(l, iw - rx - 20, 30); }, 0), dh = q.see.t === 'how' || q.see.t !== 'mul' && q.see.n[0] + q.see.n[1] > 20 ? 0 : dots(P, q.see, 0, 0, iw - rx - 20, true) + 14;
        var wrong = q.w.length ? 'はじめの答え　' + q.w[0] : q.h ? 'ヒントを見て正解' : '', wh = wrong ? P.high(wrong, rx - 20, 28) + 8 : 0, h = qh + Math.max(wh + ah + av, 44 + th + dh) + 44;
        await P.put(h + 16, function (y) {
          P.box(L, y, IW, h, { s: LINE }); P.text(q.q, L + 24, y + 14, iw - 60, 40, { b: 1 }); P.box(L + IW - 62, y + 20, 38, 38, { s: SUB, r: 6 }); var a = y + qh + 22;
          if (wrong) P.text(wrong, L + 24, a, rx - 20, 28, { c: SUB }); P.text('正しい答え', L + 24, a + wh, 400, 26, { c: OK }); P.text(q.a, L + 24, a + wh + ah - 4, rx - 20, 42, { b: 1, c: OK });
          P.line(L + 24 + rx - 10, a, L + 24 + rx - 10, y + h - 20, '#e2d8c5'); P.text('考え方', L + 24 + rx + 10, a, 300, 24, { c: GO, b: 1 }); a += 44; if (dh) { dots(P, q.see, L + 24 + rx + 10, a + 6, iw - rx - 20); a += dh; } ls.forEach(function (l) { a += P.text(l, L + 24 + rx + 10, a, iw - rx - 20, 30); });
        });
      }
    }
    if (D.more.length) {
      await P.head('もう一度 解いてみよう', 'まちがえた所の問題です。日をあけてやると、もっと身につきます。答えは最後のページ。', 330);
      for (var i = 0; i < D.more.length; i += 2) {
        var pair = D.more.slice(i, i + 2), hs = pair.map(function (m) { return P.high(m.q, half - 90, 38, { b: 1 }) + (m.c ? m.c.reduce(function (n, c) { return n + P.high('・' + c, half - 100, 30); }, 0) + 86 : 190); }), h = Math.max.apply(null, hs) + 20;
        await P.put(h + 16, function (y) { pair.forEach(function (m, j) { var x = L + j * (half + 24), a; P.box(x, y, half, h, { s: LINE }); P.text('（' + (i + j + 1) + '）', x + 8, y + 14 + (P.high(m.q, half - 90, 38, { b: 1 }) > 75 && /[一-龥]/.test(m.q) ? 18 : 0), 80, 28, { c: SUB, noruby: true }); a = y + 14 + P.text(m.q, x + 74, y + 14, half - 90, 38, { b: 1 }); if (m.c) m.c.forEach(function (c) { a += P.text('・' + c, x + 80, a, half - 100, 30); }); P.text('答え', x + half - 330, y + h - 66, 80, 26, { c: SUB }); P.line(x + half - 250, y + h - 20, x + half - 24, y + h - 20, SUB, 3); }); });
      }
    }
    if (S.kj.length || S.kn.length) {
      await P.head('書いた字', S.kj.length ? '○は、お手本を見ないで書けた字です。' : '', 200);
      if (S.kj.length) { var n = 8, cw = IW / n; for (i = 0; i < S.kj.length; i += n) { var row = S.kj.slice(i, i + n); await P.put(204, function (y) { row.forEach(function (j, c) { var x = L + c * cw + (cw - 104) / 2; P.text(j.yomi, L + c * cw, y, cw, 24, { al: 'c', c: SUB }); P.cell(x, y + 38, 104); if (D.ink(j.k)) P.glyph(D.ink(j.k), x, y + 38, 104); if (j.ok) P.mark('o', L + (c + 0.5) * cw, y + 164, 28); else P.text(j.first ? 'はじめて' : 'もう一度', L + c * cw, y + 144, cw, 22, { al: 'c', c: GO }); }); }); } }
      var words = S.kn.map(function (w) { return w.pic + ' ' + w.w; }).filter(function (w, i, l) { return l.indexOf(w) === i; }); if (words.length) { var wt = 'ひらがなの単語：' + words.join('　'), wh1 = P.high(wt, IW, 32); await P.put(wh1 + 8, function (y) { P.text(wt, L, y, IW, 32); }); }
      var W8 = S.write.filter(function (w) { return D.ink(w.k); }), wr = W8.slice(0, 8);
      if (wr.length) { await P.put(54, function (y) { P.text('形や書き順を、もう一度練習する字です。うすい字をなぞってから、となりに書こう。' + (W8.length > wr.length ? '（ほかの字：' + W8.slice(8).map(function (w) { return w.k; }).join('・') + '）' : ''), L, y, IW, 26, { c: SUB }); }, 170); for (i = 0; i < wr.length; i += 2) { var two = wr.slice(i, i + 2); await P.put(166, function (y) { two.forEach(function (w, c) { for (var k = 0; k < 6; k++) { var x = L + c * (half + 24) + k * 119, z = 112; P.cell(x, y + 34, z); if (k < 2) P.glyph(D.ink(w.k), x, y + 34, z, k ? '#d3cabb' : INK); } if (w.yomi) P.text(w.yomi, L + c * (half + 24), y, 112, 22, { al: 'c', c: SUB }); }); }); } }
    }
    if (S.n) {
      await P.head('解いた問題 全部', '');
      for (i = 0; i < S.qs.length; i += 2) {
        var two2 = S.qs.slice(i, i + 2), hq = two2.map(function (q) { q.aw = (P.high(q.a, 9999, 28, { b: 1 }), Math.min(P.wide, half * 0.36)); return Math.max(P.high(q.q, half - 100 - q.aw - 28, 27), P.high(q.a, q.aw + 2, 28, { b: 1 })); }), h = Math.max.apply(null, hq) + 12;
        await P.put(h, function (y) { two2.forEach(function (q, c) { var x = L + c * (half + 24); P.text(String(q.no), x, y + h / 2 - 20, 42, 22, { al: 'r', c: SUB, noruby: true }); P.mark(q.mark, x + 66, y + h / 2, 28); P.text(q.q, x + 92, y + 5, half - 100 - q.aw - 28, 27); P.text(q.a, x + half - q.aw - 2, y + (h - P.high(q.a, q.aw + 2, 28, { b: 1 })) / 2, q.aw + 2, 28, { b: 1 }); P.line(x, y + h, x + half, y + h, '#e2d8c5'); }); });
      }
    }
    if (D.more.length) { var at = D.more.map(function (m, i) { return '（' + (i + 1) + '）' + m.a; }).join('　'); await P.head('「もう一度 解いてみよう」の答え', '', 60); await P.put(P.high(at, IW, 30), function (y) { P.text(at, L, y, IW, 30); }); }
  }

  // 絵（JPEG）を1ページに1枚ずつ入れた PDF を作る
  async function pdf(pages) {
    var enc = new TextEncoder(), out = [], n = 0, at = [0], N = pages.length; function w(x) { var b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); n += b.length; } function obj(i, s) { at[i] = n; w(i + ' 0 obj\n' + s + '\nendobj\n'); }
    w('%PDF-1.4\n'); w(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + N + '/Kids[' + pages.map(function (_, i) { return 3 + i * 3 + ' 0 R'; }).join(' ') + ']>>');
    for (var i = 0; i < N; i++) {
      var k = 3 + i * 3, c = 'q 595.28 0 0 841.89 0 0 cm /P Do Q', b = new Uint8Array(await pages[i].arrayBuffer());
      obj(k, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</P ' + (k + 2) + ' 0 R>>>>/Contents ' + (k + 1) + ' 0 R>>'); obj(k + 1, '<</Length ' + c.length + '>>\nstream\n' + c + '\nendstream');
      at[k + 2] = n; w((k + 2) + ' 0 obj\n<</Type/XObject/Subtype/Image/Width ' + W + '/Height ' + H + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + b.length + '>>\nstream\n'); w(b); w('\nendstream\nendobj\n');
    }
    var x = n; w('xref\n0 ' + at.length + '\n0000000000 65535 f \n' + at.slice(1).map(function (v) { return ('0000000000' + v).slice(-10) + ' 00000 n \n'; }).join('')); w('trailer\n<</Size ' + at.length + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n'); return new Blob(out, { type: 'application/pdf' });
  }
  async function make(D) { var P = Paper({ ruby: D.ruby, foot: D.day.replace(/-/g, '/'), by: D.s.kj.length || D.s.write.length ? '字の形：KanjiVG（© Ulrich Apel、CC BY-SA 3.0）を加工' : '' }), pages = await P.run(function (p) { return draw(p, D); }); return { pages: pages, blob: await pdf(pages) }; }

  // 教科の問題は、同じ段の別の問題にする（すぐ前に答えを見ているため）。作れなければ null
  function other(q, r) { var K = root.QuizKyouka; if (q.b === 'ma' || !K || !K.name[q.st]) return null; for (var i = 0; i < 40; i++) { var x = K.make(q.st, r); if (x.q !== q.q) return x; } return null; }
  // まちがえた問題から、もう一度の問題を作る（6問まで。いろいろな種類が入るように、種類ごとに1問ずつ先に取る）。算数は数字を変えた同じ種類、ほかの教科は同じ段の別の問題を選ぶ形で
  function more(s, Quiz, r) {
    var o = [], seen = {}, U = {}, rest = [], l = s.look.filter(function (q) { if (!U[q.unit]) return U[q.unit] = 1; rest.push(q); return false; }).concat(rest); l.forEach(function (q) { if (o.length >= 6) return; var x = q.b === 'ma' && q.st && Quiz.similar(q.st, q.k, r), v = x ? { q: x.q, a: x.a } : (x = other(q, r)) ? { q: x.q, a: x.a, c: Quiz.shuffle(x.c, r) } : { q: q.q, a: q.a, c: q.b === 'ma' ? null : Quiz.shuffle(q.c, r) }; if (seen[v.q]) return; seen[v.q] = 1; o.push(v); }); return o;
  }

  /*ADULT*/
  // 「おうちの方へ」の中の入口。o＝{ kid, name, ruby, unit(教科, 段), ink(字), Quiz }
  var urls = [];
  function mount(box, o) {
    if (!box) return; urls.splice(0).forEach(function (u) { URL.revokeObjectURL(u); });
    var html = function (h) { box.innerHTML = '<b>1日のふりかえり（A4のPDF）</b>' + h; };
    Kiroku.days(o.kid).then(function (l) {
      l = l.slice(0, 60);   // 記録は長く残すが、選ぶ日にちは60日分まで
      if (!box.isConnected) return; if (!l.length) return html('<p class="sub">問題を解くと、その日の分をA4の用紙にまとめられます。</p>');
      html('<div class="row" style="margin:8px 0;flex-wrap:wrap"><select aria-label="日にち">' + l.map(function (d) { var v = d.split('-'); return '<option value="' + d + '">' + +v[1] + '月' + +v[2] + '日</option>'; }).join('') + '</select><button data-mk>PDFを作る</button></div><p class="sub">その日に解いた問題と答え、まちがえた問題の考え方、もう一度の練習を1つにまとめます。</p><div class="a4o"></div>');
      var out = box.querySelector('.a4o'), b = box.querySelector('[data-mk]'), sel = box.querySelector('select'); sel.addEventListener('change', function () { out.innerHTML = ''; });
      b.addEventListener('click', async function () {
        b.disabled = sel.disabled = true; b.textContent = '作っています…'; out.innerHTML = '';
        try {
          var day = sel.value, s = Kiroku.sum(await Kiroku.day(o.kid, day), o.unit), R = await make({ s: s, day: day, name: o.name, ruby: o.ruby, ink: o.ink, more: more(s, o.Quiz, Math.random) }); if (!out.isConnected) return;
          var name = 'ふりかえり_' + day + '.pdf', f = new File([R.blob], name, { type: 'application/pdf' }), u = URL.createObjectURL(R.blob), can = false; urls.push(u); try { can = !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) {}
          out.innerHTML = '<div class="row" style="margin:8px 0;flex-wrap:wrap">' + (can ? '<button data-sh>印刷・保存する</button>' : '') + '<a class="a4l" download="' + name + '" href="' + u + '">PDFをダウンロード</a></div><div class="a4p"></div>';
          if (can) out.querySelector('[data-sh]').addEventListener('click', function () { navigator.share({ files: [f] }).catch(function (e) { if (e.name !== 'AbortError') console.error(e); }); });
          R.pages.forEach(function (p, i) { var im = new Image(), v = URL.createObjectURL(p); urls.push(v); im.alt = (i + 1) + 'ページ'; im.src = v; out.querySelector('.a4p').appendChild(im); });
        } catch (e) { console.error(e); if (out.isConnected) out.innerHTML = '<p>作れませんでした。もう一度押してください。</p>'; }
        b.disabled = sel.disabled = false; b.textContent = 'PDFを作る';
      });
    }).catch(function (e) { console.error(e); html('<p class="sub">記録を読めませんでした。</p>'); });
  }
  /*END*/
  root.A4 = { mount: mount, make: make, more: more, kit: { parts: parts, Paper: Paper, pdf: pdf, L: L, IW: IW, INK: INK, SUB: SUB, LINE: LINE, GO: GO, FONT: FONT } };
})(this);
