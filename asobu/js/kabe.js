// 宿題のまとめ（壁に貼る紙）。食べさせた紙の問題・正しい答え・次にねらうことを、1人1日 A4 1枚に収める。
// 見た瞬間に「できた」と「次はこれ」が分かるように、次の1問を大きい図で見せ、問題と答えの一覧は小さくする。
// 読むのは kiroku.js のその日の記録（b:'pk'）だけ。多い日は一覧の字を小さくして、必ず1枚にする。
// きょうだいも見る場所に貼るので、点数・正解の数・まちがいの数・まちがえて選んだ答えは書かない。言うのは、記録から分かることだけ。
(function (root) {
  'use strict';
  var A4 = root.A4, K4 = A4 && A4.kit, L = K4 && K4.L, IW = K4 && K4.IW, SUB = '#5a4e40', OK = '#17713a', GO = '#a84c00', BOT = 2300;
  var CALC = /^\s*(\d+(?:\.\d+)?)\s*([＋−×÷])\s*(\d+(?:\.\d+)?)\s*(?:(?:の\s*答え)?は[？?]?|＝\s*[□？?]?)?\s*$/;
  // 式なら [, 左, 記号, 右]。半角の記号は全角にそろえてから見る
  function calc(t) { return CALC.exec(bare(t).replace(/[+]/g, '＋').replace(/[-–ー]/g, '−').replace(/[x*]/g, '×').replace(/[\/]/g, '÷').replace(/=/g, '＝')); }
  function bare(t) { return String(t).replace(/《[^》]*》/g, ''); }

  // ---- 記録 → 問題 ---- 同じ問題は1つに。miss＝今日1回でもまちがえた・ヒントを見た。sim＝紙に無い類題は入れない
  function items(list) {
    var at = {}, l = []; (list || []).filter(function (e) { return e.b === 'pk' && !e.sim && !e.ts && e.q; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (e) {
      var p = at[e.k], w = (e.w || []).slice(); if (p && p.ok || !p && !e.ok && !w.length) return;   // 正解した後にもう一度出た分と、見ただけで答えていない物は入れない
      if (!p) { p = at[e.k] = { k: e.k, st: e.st, i: +String(e.k).split(':')[1] || 0, q: e.q, a: e.a, c: e.c, w: [], pt: e.pt || '', m: e.m || '' }; l.push(p); }
      if (w.length || e.h) p.miss = 1;   // ヒントだけの時は w が空
      p.w = p.w.concat(w); p.ok = e.ok;
    });
    var od = {}; l.forEach(function (p) { if (!(p.st in od)) od[p.st] = Object.keys(od).length; }); return l.sort(function (a, b) { return od[a.st] - od[b.st] || a.i - b.i; });
  }

  // ---- 課題の分け方 ---- 式は形で分ける。ほかは、紙を読んだ時の「ねらい」（m）→ 問いの形 → 紙の題名
  function digs(a, b) { for (; a || b; a = Math.floor(a / 10), b = Math.floor(b / 10)) if (a % 10 + b % 10 > 9) return true; return false; }
  function kind(p) {
    var x = calc(p.q), a, b, big; if (x) {
      if (/\./.test(x[1] + x[3])) return { n: '小数の計算' }; a = +x[1]; b = +x[3]; big = Math.max(a, b) > 99 ? '大きな数の ' : a > 9 && b > 9 ? '2けたの ' : '';
      if (x[2] === '＋') return { n: (digs(a, b) ? 'くり上がりのある ' : big ? 'くり上がりのない ' : '') + big + 'たし算' };
      if (x[2] === '−') return { n: (marks(a, '−', b).length ? 'くり下がりのある ' : big ? 'くり下がりのない ' : '') + big + 'ひき算' };
      if (x[2] === '×') return { n: !a || !b ? '0の かけ算' : a < 10 && b < 10 ? a + 'のだんの 九九' : a % 10 === 0 && b < 10 || b % 10 === 0 && a < 10 ? '10や 100の かけ算' : '大きな数の かけ算' };
      return { n: /あまり/.test(p.a) ? 'あまりのある わり算' : 'わり算' };
    }
    var q = bare(p.q), an = bare(p.a), yomi = /^[ぁ-んァ-ヶー・\s]+$/.test(an) && /(読み|よみ)(方|かた|がな)?[\s、」]*[はをがでの？]|読み(する|する)?と|(何|なん|どう)と?[\s、]*(読|よ)(む|み)/.test(q), kaku = /何画|なん画|画数/.test(q), kj = !yomi && !kaku && /漢字|かん字/.test(q) && !/[0-9０-９]/.test(an);
    return { n: p.m || (yomi ? '漢字の 読み' : kaku ? '漢字の かく数' : kj ? '漢字' : p.pt || '宿題の問題') };
  }
  // 次に見る1問。1回目でできなかった問題が、いちばん多い種類から選ぶ。mk＝▶を付ける問題（同じ種類の3問まで。まちがいの数が見えないように、ほかは付けない）
  function next(l) {
    var U = {}, us = []; l.forEach(function (p) { p.mk = 0; if (!p.miss) return; var k = kind(p), u = U[k.n]; if (!u) us.push(u = U[k.n] = { n: k.n, l: [], of: 0 }); u.l.push(p); }); l.forEach(function (p) { var u = U[kind(p).n]; if (u) u.of++; });
    var u = us.sort(function (a, b) { return b.l.length - a.l.length || b.l.length / b.of - a.l.length / a.of; })[0]; if (!u) return null; u.l.slice(0, 3).forEach(function (p) { p.mk = 1; }); return { n: u.n, p: u.l[0], say: say(u.n, u.l[0]) };
  }
  // 大きな種類（印の色と絵を決める）
  function type(p) { var x = calc(p.q); if (x) return x[2]; var n = kind(p).n; return /漢字/.test(n) || /漢字|読み/.test(bare(p.q)) && !/[0-9０-９]/.test(p.a) ? '漢' : /文章題/.test(n) || /[0-9０-９].*[0-9０-９]/.test(bare(p.q)) ? '文' : '他'; }
  // やることの一言（2行）。種類に合う言葉だけを出す
  function say(n, p) {
    var c = calc(p.q), t = type(p); if (/のだん/.test(n)) return [n.replace(/の 九九/, '') + 'を', '3回 言おう！']; if (/くり上がりのある/.test(n)) return +c[1] > 9 || +c[3] > 9 ? ['くり上がりの', '1を 書こう！'] : ['10を', '作ろう！'];
    if (/くり下がりのある/.test(n)) return ['となりから', '10 もらおう！']; if (n === '漢字の かく数') return ['指で なぞって', '数えよう！']; if (t === '漢') return ['声に出して', '1回 書こう！']; if (t === '文') return ['聞いている所に', '線を 引こう！'];
    return t === '÷' && c[3] > 0 && c[3] < 10 && c[1] / c[3] < 10 ? [c[3] + 'のだんで', 'たしかめよう！'] : ['もう一度', 'やってみよう！'];
  }

  // ---- 紙 ---- 上から「できた！」→「つぎは これ！」（大きい図）→ 問題と答えの一覧（小さく）
  var INK = '#2b2340', PALE = '#fff0da', COL = { '＋': ['#2a78c8', '#e4f0fc', 'たし算'], '−': ['#7450c0', '#eee8fb', 'ひき算'], '×': ['#0b8a80', '#def4f1', 'かけ算'], '÷': ['#c03a74', '#fce6ef', 'わり算'], '漢': ['#17713a', '#e3f3e6', '漢字'], '文': ['#75592c', '#f5ecdb', '文章題'], '他': ['#4d5a66', '#eaeef2', ''] };
  function big(P, t, x, y, z, c, al) { var g = P.g; g.font = '800 ' + z + 'px ' + K4.FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = c || INK; g.fillText(t, x, y); var w = g.measureText(t).width; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; return w; }
  function dot(P, x, y, r, c, line) { var g = P.g; g.beginPath(); g.arc(x, y, r, 0, 7); if (line) { g.lineWidth = r * 0.18; g.strokeStyle = c; g.stroke(); } else { g.fillStyle = c; g.fill(); } }
  function tri(P, x, y, r, c) { var g = P.g; g.beginPath(); g.moveTo(x - r * 0.8, y - r); g.lineTo(x + r, y); g.lineTo(x - r * 0.8, y + r); g.closePath(); g.fillStyle = c; g.fill(); }
  function star(P, x, y, r) { var g = P.g; g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#f2a900'; g.fill(); }
  function logo(P, t, x, y, z, al) { var g = P.g; g.font = '800 ' + z + 'px ' + K4.FONT; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; [['#fff', 0.22], [OK, 0.07]].forEach(function (s) { g.strokeStyle = s[0]; g.lineWidth = z * s[1]; g.strokeText(t, x, y); }); g.fillStyle = OK; g.fillText(t, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; }
  function fitz(P, l, w, z) { l.forEach(function (t) { P.high(t, 9999, z, { b: 1 }); if (P.wide > w) z = Math.floor(z * w / P.wide); }); return z; }   // 1行に入る字の大きさ

  // 九九・わり算：1列に cols こ、rows れつ。右に、そこまでの数
  function rowsPic(P, cols, rows, rem, x, y, w, h) {
    var n = rows + (rem ? 1 : 0), lab = h * 0.13, c = Math.min((w - lab * 3) / cols, (h - lab) / n), X = x + (w - lab * 3 - c * cols) / 2 + lab * 1.6, Y = y + lab + (h - lab - c * n) / 2;
    for (var r = 0; r < n; r++) { if (r < rows) P.box(X - c * 0.05, Y + r * c + c * 0.05, c * cols + c * 0.1, c * 0.9, { f: '#ffe9cc', r: c * 0.3 }); big(P, r < rows ? String(cols * (r + 1)) : 'あまり', X + c * cols + lab * 0.75, Y + (r + 0.5) * c, Math.min(c * 0.62, lab * (r < rows ? 0.8 : 0.45)), r === rows - 1 ? OK : INK); for (var i = 0; i < (r < rows ? cols : rem); i++) dot(P, X + (i + 0.5) * c, Y + (r + 0.5) * c, c * 0.38, r < rows ? '#e06a00' : '#8d8172'); }
    big(P, cols + 'こ', X + c * cols / 2, Y - lab * 0.5, lab * 0.8, GO); big(P, rows + 'れつ', X - lab * 0.35, Y + rows * c / 2, lab * 0.72, GO, 'right'); P.line(X - lab * 0.18, Y + c * 0.1, X - lab * 0.18, Y + rows * c - c * 0.1, GO, 6);
  }
  // 20までの たし算・ひき算：10の わく
  function tenPic(P, a, b, plus, x, y, w, h) {
    var n = plus ? a + b : a, f = Math.ceil(n / 10) || 1, c = Math.min(w / (5 * f + 0.6 * (f - 1)), h / 2.3), X = x + (w - c * (5 * f + 0.6 * (f - 1))) / 2, Y = y + (h - 2 * c) / 2;
    for (var k = 0; k < f; k++) { var fx = X + k * c * 5.6; P.box(fx, Y, c * 5, c * 2, { s: INK, lw: 5, r: 10 }); for (var i = 0; i < 10; i++) { var j = k * 10 + i, cx = fx + (i % 5 + 0.5) * c, cy = Y + (Math.floor(i / 5) + 0.5) * c, off = !plus && j >= n - b; if (j >= n) { dot(P, cx, cy, c * 0.34, '#d8cdb8', 1); continue; } dot(P, cx, cy, c * 0.36, off ? '#e4dccd' : plus && j >= a ? '#2a78c8' : '#e06a00'); if (off) P.line(cx - c * 0.3, cy + c * 0.3, cx + c * 0.3, cy - c * 0.3, '#a02c3c', 8); } }
  }
  // 筆算：上の数の1けたごとに、くり上がり・くり下がりの印。返すのは [位, 字, 消すか]（位は 0＝一の位）
  function marks(a, op, b) {
    var A = String(a), n = Math.max(A.length, String(b).length), at = function (v, i) { return Math.floor(v / Math.pow(10, i)) % 10; }, o = [], c = 0, i; if (op === '＋') { for (i = 0; i < n; i++) { c = at(a, i) + at(b, i) + c > 9 ? 1 : 0; if (c && i + 1 < n) o.push([i + 1, '1', false]); } return o; }
    for (i = 0; i < A.length; i++) { var t = at(a, i) - c, need = t < at(b, i); if (need || c) o.push([i, need && !c ? '10' : String(t + (need ? 10 : 0)), !!c]); c = need ? 1 : 0; } return o;
  }
  function sumPic(P, a, op, b, ans, x, y, w, h) {
    var n = Math.max(String(a).length, String(b).length, ans.length), c = Math.min(w / (n + 1.1), h / 3.75), X = x + (w - c * (n + 1.1)) / 2 + c * 1.1, Y = y + (h - c * 3.75) / 2 + c * 0.75, cx = function (i) { return X + (n - 0.5 - i) * c; }, put = function (s, yy, col) { for (var i = 0; i < s.length; i++) big(P, s[s.length - 1 - i], cx(i), yy, c, col); };
    put(String(a), Y + c * 0.5); put(String(b), Y + c * 1.5); big(P, op, X - c * 0.5, Y + c * 1.5, c * 0.8); P.line(X - c, Y + c * 2.05, X + c * n, Y + c * 2.05, INK, 9); put(ans, Y + c * 2.6, OK);
    marks(a, op, b).forEach(function (m) { if (m[2]) P.line(cx(m[0]) - c * 0.38, Y + c * 0.8, cx(m[0]) + c * 0.38, Y + c * 0.2, '#a02c3c', 9); P.box(cx(m[0]) - c * 0.36, Y - c * 0.63, c * 0.72, c * 0.6, { f: '#ffe2bf', s: '#e06a00', lw: 7, r: c * 0.2 }); big(P, m[1], cx(m[0]), Y - c * 0.31, c * 0.5, GO); });
  }
  function wordPic(P, t, yomi, x, y, w, h) {
    var z = Math.min(h * 0.62, w / t.length * 0.92), q = Math.min(h * 0.2, w / yomi.length * 0.95), X = x + (w - z * t.length) / 2, Y = y + q * 1.5 + (h - q * 1.5 - z) / 2, g = P.g; big(P, yomi, x + w / 2, Y - q * 0.75, q, OK);
    for (var i = 0; i < t.length; i++) { var bx = X + i * z; g.setLineDash([12, 12]); P.line(bx + z / 2, Y, bx + z / 2, Y + z, '#d8cdb8', 4); P.line(bx, Y + z / 2, bx + z, Y + z / 2, '#d8cdb8', 4); g.setLineDash([]); g.strokeStyle = '#8a7a60'; g.lineWidth = 6; g.strokeRect(bx, Y, z, z); big(P, t[i], bx + z / 2, Y + z * 0.52, z * 0.86); }
  }
  // 文の問題：聞いている所（さいごの文）に線を引いた形
  function storyPic(P, p, x, y, w, h) {
    var f = face(p), l = f.q.match(/[^。]+。?/g) || [f.q], ask = l.length > 1 ? l.pop() : '', k = { b: 1, sp: 1 }, t = l.join(''), a = 'こたえ ' + f.a, z = 84, ht, hs, ha; for (; z > 30; z -= 2) { ht = P.high(t, w, z, k); hs = ask ? P.high(ask, w - 20, z, k) + 20 : 0; ha = P.high(a, w, z, k); if (ht + hs + ha + 20 <= h) break; }
    y += Math.max(0, (h - ht - hs - ha - 20) / 2); P.text(t, x, y, w, z, k); y += ht; if (ask) { P.box(x - 6, y + 8, w + 12, hs - 14, { f: '#ffe08a' }); P.text(ask, x + 10, y + 4, w - 20, z, k); y += hs; } P.text(a, x, y + 20, w, z, { b: 1, sp: 1, c: OK, al: 'c' });
  }
  function pic(P, p, x, y, w, h) {
    var c = calc(p.q), a = c && +c[1], b = c && +c[3], op = c && c[2], ez = Math.min(h * 0.2, w / 9), ph = h - ez * 1.35, eq = function () { var t = c[1] + ' ' + op + ' ' + c[3] + ' ＝ ', g = P.g; g.font = '800 ' + ez + 'px ' + K4.FONT; var tw = g.measureText(t).width, X = x + (w - tw - g.measureText(p.a).width) / 2; big(P, t, X, y + h - ez * 0.6, ez, INK, 'left'); big(P, p.a, X + tw, y + h - ez * 0.6, ez, OK, 'left'); };
    if (c && !/\./.test(c[1] + c[3])) {
      if (op === '×' && a && b && a < 10 && b < 10) { rowsPic(P, a, b, 0, x, y, w, ph); return eq(); } if (op === '÷' && a && b && b < 10 && a >= b && a / b < 10) { rowsPic(P, b, Math.floor(a / b), a % b, x, y, w, ph); return eq(); }
      if (op === '＋' && a + b <= 20 || op === '−' && a <= 20) { tenPic(P, a, b, op === '＋', x, y, w, ph); return eq(); } if ((op === '＋' || op === '−' && a >= b) && /^\d+$/.test(p.a)) return sumPic(P, a, op, b, p.a, x, y, w, h);
    }
    if (c) { var t = c[1] + ' ' + op + ' ' + c[3], z = Math.min(h * 0.28, fitz(P, [t, '＝ ' + p.a], w, 300)); big(P, t, x + w / 2, y + h * 0.35, z); big(P, '＝ ' + p.a, x + w / 2, y + h * 0.68, z, OK); return; }
    var m = /「([^」]+)」/.exec(bare(p.q)), n = kind(p).n, an = bare(p.a), yo = /^[ぁ-んァ-ヶー]+$/; if (type(p) === '漢' && n !== '漢字の かく数' && m && Math.max(m[1].length, an.length) < 9) { if (yo.test(an) && m[1].length < 5 && !yo.test(m[1])) return wordPic(P, m[1], an, x, y, w, h); if (yo.test(m[1]) && an.length < 5 && !yo.test(an)) return wordPic(P, an, m[1], x, y, w, h); }
    storyPic(P, p, x, y, w, h);
  }

  // ---- 一覧 ---- 「どれ？」の問いは、選ぶ物が無いと意味が通らないので、後ろに付ける
  function face(p) { var c = calc(p.q); return { q: c ? c[1] + ' ' + c[2] + ' ' + c[3] + ' ＝ ' : p.q + (/どれ|どちら|どっち|えら[びぶんべ]|選[びぶんべ]/.test(p.q) && p.c && p.c.length > 1 ? '（' + p.c.slice().sort().join('・') + '）' : ''), a: p.a, c: !!c }; }
  // 幅の分だけ横に並べて、行の終わりをそろえる。返すのは高さ。dry＝測るだけ
  function list(P, l, y, z, dry) {
    var gx = z * 0.35, gy = z * 0.3, pad = z * 0.45, row = [], cx = 0, rh = 0, y0 = y, k = { b: 1, noruby: P.plain }, ks = { b: 1, sp: 1, noruby: P.plain }, flush = function (last) {
      if (!row.length) return; var ex = Math.max(0, IW - row.reduce(function (s, r) { return s + r.w; }, 0) - gx * (row.length - 1)), X = L; ex = last && ex > IW * 0.3 ? 0 : ex / row.length; if (!dry) row.forEach(function (r) { cell(r, X, r.w + ex); X += r.w + ex + gx; }); y += rh + gy; row = []; cx = rh = 0;
    }, cell = function (r, x, w) {
      var c = COL[type(r.p)], h = rh, X = x + pad + r.st, iw = r.w - pad * 2 - r.st; P.box(x, y, w, h, { f: r.p.mk ? PALE : c[1], s: r.p.mk ? '#e06a00' : c[0], lw: r.p.mk ? 7 : 3, r: z * 0.28 }); if (r.p.mk) tri(P, x + pad + z * 0.42, y + h / 2, z * 0.36, GO);
      if (r.f.c) { big(P, r.f.q, X, y + h * 0.53, z, INK, 'left'); big(P, r.f.a, X + r.qw, y + h * 0.53, z, OK, 'left'); } else if (r.one) { P.text(r.f.q, X, y + h - z * 0.18 - P.high(r.f.q, 9999, z, k), 9999, z, k); P.text(r.f.a, x + w - pad - r.aw, y + h - z * 0.18 - P.high(r.f.a, 9999, z, k), 9999, z, Object.assign({ c: OK }, k)); } else P.text(r.f.a, X, y + z * 0.1 + P.text(r.f.q, X, y + z * 0.1, iw, z, ks), iw, z, Object.assign({ c: OK, al: 'r' }, ks));
    };
    l.forEach(function (p) {
      var f = face(p), r = { p: p, f: f, st: p.mk ? z * 1.15 : 0 }, hq, ha; if (f.c) { var g = P.g; g.font = '800 ' + z + 'px ' + K4.FONT; r.qw = g.measureText(f.q).width; r.w = r.qw + g.measureText(f.a).width + pad * 2 + r.st; r.h = z * 1.7; } else { hq = P.high(f.q, 9999, z, k); r.w = P.wide; ha = P.high(f.a, 9999, z, k); r.aw = P.wide; r.w += r.aw + z * 0.8 + pad * 2 + r.st; r.one = r.w < IW * 0.62; if (r.one) r.h = Math.max(hq, ha) + z * 0.3; else { r.w = (IW - gx) / 2; var iw = r.w - pad * 2 - r.st; r.h = P.high(f.q, iw, z, ks) + P.high(f.a, iw, z, ks) + z * 0.3; } }
      if (row.length && cx + r.w > IW + 1) flush(); row.push(r); cx += r.w + gx; rh = Math.max(rh, r.h);
    }); flush(true); return Math.max(0, y - y0 - gy);
  }
  // ▶の問題 → 式 → 文の問題（短い順）。大きい字から試し、入らない日は ふりがなを外し、最後の手段だけ「ほかに◯問」
  function plan(P, D, room) {
    var g = function (p) { return p.mk ? 0 : calc(p.q) ? 1 : 2; }, l = D.l.map(function (p, i) { return [p, i]; }).sort(function (a, b) { return g(a[0]) - g(b[0]) || (g(a[0]) === 2 ? bare(a[0].q).length - bare(b[0].q).length : 0) || a[1] - b[1]; }).map(function (x) { return x[0]; }), z, h, r;
    for (var plain = 0; plain < 2; plain++) for (z = plain ? 28 : 46; z >= 24; z--) { P.plain = !!plain; h = list(P, l, 0, z, true); if (h <= room[z > 28 ? 0 : 1]) return { l: l, z: z, h: h, cut: 0, plain: !!plain }; }
    for (r = l.length - 1; r > 1; r--) { h = list(P, l.slice(0, r), 0, 24, true); if (h <= room[1] - 44) break; } return { l: l.slice(0, r), z: 24, h: h, cut: l.length - r, plain: true };
  }
  function art1(P, I, x, y, h) { if (!I) return 0; var b = I.b, w = b[2] * h / b[3]; P.g.imageSmoothingQuality = 'high'; P.g.drawImage(I.c, b[0], b[1], b[2], b[3], x, y, w, h); return w; }
  // 絵を読み、まわりの透明な所を除いた範囲を調べる。読めなければ、絵なしで作る
  async function load(u) {
    if (!u) return null; var im = new Image(); im.src = u; try { await im.decode(); } catch (e) { return null; } var c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = im.naturalWidth, H = c.height = im.naturalHeight, x0 = W, x1 = 0, y0 = H, y1 = 0; g.drawImage(im, 0, 0); var d = g.getImageData(0, 0, W, H).data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < x0 ? null : { c: c, b: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
  }

  async function draw(P, D) {
    var N = D.N, d = D.day.split('-').map(Number), S = D.S = plan(P, D, N ? [640, 860] : [760, 1100]), ly = BOT - S.h - (S.cut ? 44 : 0), top = 110, th = N ? 500 : ly - top - 40, H = N ? th * 0.92 : Math.min(th - 300, 900), ty = top; P.plain = false;
    P.text(d[1] + '月' + d[2] + '日　' + D.name + 'さん', L, 40, IW, 42, { b: 1, al: 'r', noruby: true });
    // できた！（やった種類の全部に星）
    P.box(L, ty, IW, th, { f: '#e3f3e6', r: 40 }); var hw = art1(P, D.im[0], L + 40, ty + th - H - 10, H) || 60, tx = L + hw + 90, tw = L + IW - tx - 30, B = {}, bs = []; if (N) logo(P, 'できた！', tx, ty + 145, Math.min(210, tw / 4.2)); else logo(P, 'ぜんぶ できた！', L + IW / 2, ty + 150, 185, 'center');
    D.l.forEach(function (p) { var t = type(p), b = B[t]; if (!b) bs.push(b = B[t] = { t: t, n: 0, ku: true, nm: kind(p).n }); b.n++; if (!/九九/.test(kind(p).n)) b.ku = false; }); bs = bs.sort(function (a, b) { return b.n - a.n; }).slice(0, N ? 4 : 3);
    var bz = N ? 120 : 150, cw = tw / Math.max(bs.length, 2), by = ty + (N ? 270 : 360); bs.forEach(function (b, i) { var x = tx + i * cw, c = COL[b.t], n = b.ku ? '九九' : c[2] || b.nm, z = fitz(P, [n], cw - 10, N ? 46 : 56); P.box(x + (cw - 20 - bz) / 2, by, bz, bz, { f: c[0], r: bz * 0.2 }); big(P, b.t === '他' ? '？' : b.t, x + cw / 2 - 10, by + bz * 0.52, bz * 0.68, '#fff'); star(P, x + (cw - 20 + bz) / 2, by + 8, 38); P.text(n, x - 10, by + bz - 6, cw, z, { b: 1, al: 'c' }); });
    if (!N) { if (th > 760) art1(P, D.im[1], L + IW - 420, ty + th - 380, 350); } else {
      var y = ty + th + 34, bh = ly - y - 70, mw = 390, bx = L + IW - mw - 40, z = fitz(P, N.say, mw - 44, 64), lh = P.high('漢', 999, z, { b: 1 }) * 1.08, sy = y + 190, mh = Math.min(400, bh * 0.42, bh - lh * 2 - 330), g = P.g, n = /文章題/.test(N.n) ? '文章題' : N.n, nz = fitz(P, [n], IW - 790, 58);
      P.box(L, y, IW, 150, { f: '#e06a00', r: 40 }); P.box(L, y + 75, IW, 75, { f: '#e06a00', r: 0 }); P.box(L, y, IW, bh, { s: '#e06a00', lw: 16, r: 40 }); big(P, 'つぎは これ！', L + 50, y + 80, 112, '#fff', 'left'); P.text(n, L + 760, y + 84 - nz * 1.3, IW - 780, nz, { b: 1, c: '#fff', al: 'c' }); pic(P, N.p, L + 50, y + 180, IW - mw - 120, bh - 215);
      P.box(bx, sy, mw, lh * 2 + 50, { f: PALE, s: '#e06a00', lw: 7, r: 34 }); if (mh > 120) { var e = sy + lh * 2 + 46; g.beginPath(); g.moveTo(bx + mw * 0.45, e); g.lineTo(bx + mw * 0.5, e + 54); g.lineTo(bx + mw * 0.62, e); g.fillStyle = PALE; g.fill(); g.strokeStyle = '#e06a00'; g.lineWidth = 7; g.stroke(); art1(P, D.im[1], bx + 20, Math.min(y + bh - mh - 24, e + 74), mh); } N.say.forEach(function (t, i) { P.text(t, bx + 10, sy + 14 + i * lh, mw - 20, z, { b: 1, al: 'c' }); });
      tri(P, L + 18, ly - 30, 16, GO); big(P, 'もう一度 やってみよう', L + 48, ly - 30, 34, INK, 'left');
    }
    P.plain = S.plain; list(P, S.l, ly, S.z); P.plain = false; if (S.cut) P.text('ほかに ' + S.cut + '問 とりくみました。', L, BOT - 36, IW, 28, { c: SUB, al: 'r' });
  }
  // 紙に出す主人公と仲間の絵（v＝その子の記録、art＝data/art.json、C＝core.js、base＝asobu までの道）
  function pics(v, art, C, base) {
    var h = v.hero, D = root.Dress, st = C.stage(v, v.friend) || 1, a = art.starters[v.friend], f = C.isKid(v.friend) || a && st > 1 ? art.kid.joy.replace('{id}', v.friend).replace('{s}', st) : a ? a.joy : art.monster.joy.replace('{id}', v.friend); return [h.kind === 'girl' ? art.girl.stand.replace('{c}', D.key({ o: h.wear, h: h.hair })) : art.hero.joy.replace('{o}', D.BOY).replace('{w}', 'w0'), f].map(function (u) { return base + u; });
  }
  // o＝{ day, name, pics }。その日に紙の問題を解いていなければ null
  async function sheet(rec, o) {
    var l = items(rec); if (!l.length) return null; var D = { l: l, N: next(l), day: o.day, name: o.name, im: await Promise.all([0, 1].map(function (i) { return load(o.pics && o.pics[i]); })) }, P = K4.Paper({ ruby: true, foot: '', by: '', bare: 1 }), pages = await P.run(function (p) { return draw(p, D); });
    return { pages: pages, blob: await K4.pdf(pages), n: l.length, S: D.S, N: D.N };
  }
  var Kabe = { items: items, kind: kind, next: next, marks: marks, pics: pics, sheet: sheet, has: function (list) { return items(list).length > 0; } };
  if (typeof module !== 'undefined') module.exports = Kabe; else root.Kabe = Kabe;
})(typeof window !== 'undefined' ? window : this);
