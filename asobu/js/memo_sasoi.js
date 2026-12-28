// 計算メモの「さそい」：メモの使い方が分からない子に、手本を見せて、筆算のマスを出し、鉛筆を光らせる。慣れたら自分で消える（本人依頼 2026-12-28）
// 書いた物は採点しない。書かずに答えても、減る物は無い。筆算を書くと楽になる問題だけで出す（need）
// 足場は3段で減らす：0＝紙を開いて手本を見せ、問題の数字を入れたマスを出す → 1＝空のマスだけ → 2＝鉛筆が光るだけ → 出さない。計算の種類（＋ − × ÷ 文章題）ごとに別々に数える
// 手本は、いつも別の数の「れい」で見せる（いまの問題の答えを見せないため）
// 数字は rules.json の memo。記録は s.ms = { 種類: { n: 書いて合った数, r: 書かずに続けて合った数, w: 続けて外れた数, d: 手本を最後まで見せた数, t: 手本を始めた数, c: 続けて自分で閉じた数, m: まちがえた後、枠を出しておく残りの問題数, off: 1＝もう出さない } }
// 画面とのつなぎ：memo.js が Memo.look で知らせる。答えの結果は ui.js の note1 が Sasoi.done で知らせる
(function (root) {
  'use strict';
  function len(n) { return String(n).length; }
  // 途中で くり上がり・くり下がりがあるか
  function carry(a, b, s) { for (var k = 0; a || b; a = Math.floor(a / 10), b = Math.floor(b / 10)) { k = s > 0 ? a % 10 + b % 10 + k > 9 : a % 10 - b % 10 - k < 0; if (k) return true; } return false; }
  // 書いた方が楽な計算か。0を取って1けたどうしになる物（120 − 50、30 × 4）や、くり上がりの無い2けたは、出さない
  function need(a, op, b) {
    if (op === '−' && b > a) return false; if (op === '×') { if (a < 2 || b < 2) return false; while (a % 10 === 0) a /= 10; while (b % 10 === 0) b /= 10; return Math.max(a, b) > 9; }
    if (op === '÷') return b > 1 && a >= b && (a / b >= 10 && String(a / b).replace(/0+$/, '').length > 1 || a % b > 0);
    while (a && b && a % 10 === 0 && b % 10 === 0) { a /= 10; b /= 10; } if (op === '＋') return Math.max(a, b) > 9 && carry(a, b, 1); return a > 19 && carry(a, b, -1);
  }
  // 問題の文 → { op, a, b }。筆算の形にできない文章題は op＝'文'。書かなくてよい物・小数や分数は null
  function read(t) {
    t = String(t).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); });
    var m = /^[^0-9]*(\d+)\s*([＋+−－\-×÷])\s*(\d+)\s*(?:は|＝|=)?\s*[□？?]?\s*$/.exec(t), a, b, op;
    if (m) { op = { '+': '＋', '-': '−', '－': '−' }[m[2]] || m[2]; a = +m[1]; b = +m[3]; if (len(a) > 4 || len(b) > 4 || !need(a, op, b)) return null; return { op: op, a: a, b: b }; }
    if (m = /^(\d+)から\s*(\d+)を\s*(?:引|ひ)くと\s*(?:いくつ|何)/.exec(t)) return len(m[1]) < 5 && need(+m[1], '−', +m[2]) ? { op: '−', a: +m[1], b: +m[2] } : null;
    if (/[＋×÷＝□.／\/]|\d\s*[−\-]\s*\d|時|読|漢字|画|年|月/.test(t) || !/(何|なん|いくつ|いくら|どれだけ)/.test(t)) return null;
    m = t.match(/\d+/g) || []; if (m.length !== 2 || len(m[0]) > 4 || len(m[1]) > 4) return null; a = Math.max(+m[0], +m[1]); b = Math.min(+m[0], +m[1]); 
    op = /ずつ|倍/.test(t) ? (/分け|わけ/.test(t) ? '÷' : '×') : /引|ひく|のこ|残|ちがい|(いくつ|いくら)(たす|足す)/.test(t) ? '−' : /合わせ|あわせ|全部|ぜんぶ|みんなで|ふえ/.test(t) ? '＋' : '';   // 何算かは、書くと楽な問題かを見分けるためだけに使う（子どもには教えない）
    return (op ? need(a, op, b) : need(a, '＋', b) || need(a, '−', b)) ? { op: '文', a: +m[0], b: +m[1] } : null;
  }
  function box(s, op) { s.ms = s.ms || {}; return s.ms[op] = s.ms[op] || { n: 0, r: 0, w: 0, d: 0, c: 0 }; }
  function step(z, R) { return z.off ? 3 : Math.min(2, Math.floor(z.n / R.per)); }
  function show(z, R) { var st = step(z, R); return z.m > 0 ? Math.min(1, st) : st; }   // 1回でも まちがえた後は、枠をしばらく戻す（本人 2026-12-28「必要な場合は枠をちゃんと追加」）
  // 1問の、はじめての答えの結果。used＝メモに書いた
  function count(z, good, used, R) {
    if (good) { z.w = 0; if (z.m) z.m--; if (used) { z.n++; z.r = 0; } else z.r++; if (z.n >= R.per * 3 || z.r >= R.free) z.off = 1; return z; }
    z.r = 0; z.m = R.mid; if (++z.w < R.back) return z; z.w = 0; z.c = 0;
    if (z.off) { delete z.off; z.n = 0; z.d = Math.min(z.d, R.demo - 1); z.t = 0; } else z.n = Math.max(0, (step(z, R) - 1) * R.per); return z;   // 続けて外れたら、足場を1段もどす。もう出していなかった子には、手本からもう一度
  }
  // とちゅうの計算を書く小さい枠（本人 2026-12-28。467×9 で「54＋6」を書く所が無く、たし忘れた）。1段＝[ 文字か、枠（{ n: けた数, c: 色 }）, … ]
  // かけ算（かける数が1けた）は、十のくらいから上の段ごとに いつも出す。くり上がりが無い段だけ消すと、答えのヒントになるため
  // わり算は、九九1回で答えが出る物だけ（7 × □ ＝ □□、38 − □□ ＝ □）
  function norm(p) { return p.op === '×' && p.a < 10 && p.b > 9 ? { op: p.op, a: p.b, b: p.a } : p; }
  function mids(p) {
    if (p.op === '÷') return p.b < 10 && p.a / p.b < 10 ? [[p.b + ' ×', { n: 1, c: 'an one' }, '＝', { n: 2 }], [p.a + ' −', { n: 2 }, '＝', { n: 1, c: 'an' }]] : [];
    return p.op === '×' && p.b < 10 ? String(p.a).split('').reverse().slice(1).map(function (d) { return [d + '×' + p.b, { n: 2 }, '＋', { n: 1, c: 'cy' }, '＝', { n: 1, c: 'cy' }, { n: 1, c: 'an' }]; }) : [];
  }
  function wide(row) { return row.reduce(function (w, x) { return w + (x.n || (/^\d/.test(x) ? .55 * x.length + .5 : .7)); }, 0); }
  function framed(p) { return '＋−×'.indexOf(p.op) >= 0 || mids(p).length > 0; }
  // 手本の中身。[{ say, at: 指でさす列, put: [書く物] }]。書く物＝{ c: 右から何列目, y: 行（up＝上の小さい数、ans＝答え）, t: 数 } か { cut: 列 }（上の数を1本線で消す）
  // 言葉は、ゲームのヒント（hint.js）・学校とそろえる：一のくらい・十のくらい・くり下げる・くり上げる
  function lesson(a, op, b) {
    function d(v, m, i) { var s = String(v).split('').map(Number); return s.map(function (n, k) { return { m: m, i: i + k, t: n }; }); }   // 小さい枠（m段目の i こ目から）に書く
    if (op === '÷') { var s = Math.floor(a / b); return [{ say: 'れいを 見《み》てね。' + b + 'の だんで、' + a + 'を こえない 数《かず》を さがすよ。', put: [] }, { say: b + ' かける ' + s + 'は ' + b * s + '。', put: d(s, 0, 0).concat(d(b * s, 0, b * s > 9 ? 1 : 2)) }, { say: a + ' ひく ' + b * s + 'は ' + (a - b * s) + '。', put: d(b * s, 1, b * s > 9 ? 0 : 1).concat(d(a - b * s, 1, 2)) }, { say: 'こたえは ' + s + ' あまり ' + (a - b * s) + '。', put: [] }]; }
    var x = a % 10, y = b % 10, p = Math.floor(a / 10), q = Math.floor(b / 10), v = op === '×' ? x * b : x + y, k = Math.floor(v / 10), w = op === '×' ? b * p : p + q;
    if (op === '−') return [{ say: 'れいを 見《み》てね。一《いち》のくらいから。' + x + 'から ' + y + 'は ひけないね。', at: 0, put: [] }, { say: '十《じゅう》のくらいから 1 くり下《さ》げる。' + p + 'は ' + (p - 1) + 'に なるよ。', put: [{ cut: 1 }, { c: 1, y: 'up', t: p - 1 }] }, { say: '一《いち》のくらいの 上《うえ》に 10と かくよ。', put: [{ c: 0, y: 'up', t: 10 }] }, { say: (x ? '10と ' + x + 'で ' + (x + 10) + '。' : '') + (x + 10) + ' ひく ' + y + 'は ' + (x + 10 - y) + '。', put: [{ c: 0, y: 'ans', t: x + 10 - y }] }, { say: '十《じゅう》のくらいは、' + (p - 1) + ' ひく ' + q + 'で ' + (p - 1 - q) + '。', put: [{ c: 1, y: 'ans', t: p - 1 - q }] }];
    if (op === '×') { var u = b * p; w = u + k; return [{ say: 'れいを 見《み》てね。一《いち》のくらいから。' + b + ' かける ' + x + 'は ' + v + '。', at: 0, put: [] }, { say: v % 10 + 'を かくよ。', put: [{ c: 0, y: 'ans', t: v % 10 }] }, { say: '十《じゅう》のくらいに ' + k + ' くり上《あ》げる。', put: [{ c: 1, y: 'up', t: k }] }, { say: 'つぎは 十《じゅう》のくらい。' + b + ' かける ' + p + 'は ' + u + '。したの わくに かくよ。', put: d(u, 0, u > 9 ? 0 : 1) }, { say: 'くり上《あ》げた ' + k + 'を たして ' + w + '。', put: d(k, 0, 2).concat(d(w, 0, w > 9 ? 3 : 4)) }, { say: w + 'を、こたえに かくよ。', put: [{ c: 1, y: 'ans', t: w % 10 }].concat(w > 9 ? [{ c: 2, y: 'ans', t: Math.floor(w / 10) }] : []) }]; }
    return [{ say: 'れいを 見《み》てね。一《いち》のくらいから。' + (op === '×' ? b + ' かける ' + x : x + ' たす ' + y) + 'は ' + v + '。', at: 0, put: [] }, { say: v % 10 + 'を かくよ。', put: [{ c: 0, y: 'ans', t: v % 10 }] }, { say: '十《じゅう》のくらいに ' + k + ' くり上《あ》げる。', put: [{ c: 1, y: 'up', t: k }] }, { say: '十《じゅう》のくらいは、' + (op === '×' ? b + ' かける ' + p : p + ' たす ' + q) + 'で ' + w + '。くり上《あ》げた ' + k + 'も たして ' + (w + k) + '。', put: [{ c: 1, y: 'ans', t: w + k }] }];
  }
  var EX = { '＋': [[27, 15], [38, 24], [46, 28]], '−': [[43, 18], [52, 38], [61, 24]], '×': [[47, 6], [38, 7], [64, 8]], '÷': [[29, 6], [38, 5], [52, 8]] };
  function calc(e, op) { return op === '＋' ? e[0] + e[1] : op === '−' ? e[0] - e[1] : op === '÷' ? Math.floor(e[0] / e[1]) + e[0] % e[1] / 10 : e[0] * e[1]; }
  function example(p) { return EX[p.op].filter(function (e) { return calc(e, p.op) !== calc([p.a, p.b], p.op) && e[0] !== p.a; })[0] || EX[p.op][0]; }   // いまの問題と 同じ数・同じ答えの例は使わない
  // マスの置き場所。w・h＝紙の大きさ、tl＝鉛筆の列が左上（ちがえば右下）。広げる・下への丸いボタン（右の端。低い紙では横ならび）と、手本の文の所（cap）をよけた2通りのうち、大きく置ける方
  // 小さい枠（mids）は、筆算の下か右のうち、大きく置ける方。入らない紙では、はじめの形だけ
  function grid(w, h, tl, p) {
    var ms = mids(p), n = ms.length, only = p.op === '÷', two = p.op === '×' && Math.min(p.a, p.b) > 9, ub = p.op === '−' && len(p.a) > 2 ? 1.15 : .6;   // ub＝上の小さい数の高さ。3けたから上の ひき算は、もらった後に また 1へるので 2段
    var cols = only ? 0 : two ? len(p.a) + len(p.b) : Math.max(len(p.a), len(p.b)) + 1, rows = only ? 0 : (two ? 5 : 3) + ub, lo = h < 300, cap = lo ? 0 : 56, bw = 272, bh = 74, mw = n ? Math.max.apply(null, ms.map(wide)) : 0;
    var l = tl ? [[bw, 6, w - (lo ? 236 : 62), h - 6 - cap], lo ? [6, bh, w - 6, h - 62] : [6, bh, w - 62, h - 6 - cap]] : [[6, 6 + cap, w - bw, h - 6], lo ? [6, 62, w - 6, h - bh] : [6, 6 + cap, w - 62, h - bh]], g = null;
    l.forEach(function (r) {
      var W = r[2] - r[0], H = r[3] - r[1]; function put(c, s, side) { c = Math.floor(Math.min(110, c)); if (only ? s < 34 : c < (s ? 44 : 34)) return; var v = c + s * 1.3; if (!g || v > g.v) g = { r: r, c: c, s: s, side: side, v: v }; }
      if (!only) put(Math.min(W / cols, H / rows), 0);
      for (var s = 66; n && s >= 32; s -= 2) { if (s * mw > W || s * 1.2 * n > H) continue; if (only) { put(0, s); continue; } put(Math.min(W / cols, (H - s * 1.2 * n - 8) / rows), s, false); put(Math.min((W - s * mw - 22) / cols, H / rows), s, true); }
    });
    if (!g) return null; var c = g.c, r = g.r, s = g.s, gw = c * cols, gh = c * rows, mh = s ? s * 1.2 * n + (only || g.side ? 0 : 8) : 0, tw = !s ? gw : g.side ? gw + 22 + s * mw : Math.max(gw, s * mw), th = !s || g.side ? Math.max(gh, mh) : gh + mh;
    var x0 = Math.round((r[0] + r[2] - tw) / 2), y0 = Math.round((r[1] + r[3] - th) / 2), x = Math.round(x0 + (g.side || !s ? 0 : (tw - gw) / 2)), y = y0, Y = { up: y, a: y + c * ub, b: y + c * (ub + 1), line: y + c * (ub + 2) }; Y.ans = Y.line + (two ? c * 2 : 0);
    var M = []; if (s) ms.forEach(function (row, k) { var q = g.side ? x + gw + 22 : Math.round(x0 + (tw - s * mw) / 2), yy = g.side ? y0 + th - mh + k * s * 1.2 : y0 + gh + (only ? 0 : 8) + k * s * 1.2, o = { y: yy, x: q, w: s * wide(row), box: [], txt: [] }; row.forEach(function (z) { if (z.n) for (var i = 0; i < z.n; i++) { o.box.push({ x: q, c: z.c || '' }); q += s; } else { var u = wide([z]); o.txt.push({ x: q + s * u / 2, t: z, lab: /^\d+×/.test(z) }); q += s * u; } }); M.push(o); });
    return { c: c, s: s, side: g.side, ub: ub, m: M, cols: cols, two: two, x: x, y: y, x0: x0, y0: y0, w: tw, h: th, Y: Y, at: function (i) { return x + c * (cols - 1 - i); } };
  }
  var X = { mids: mids, norm: norm, show: show, need: need, read: read, step: step, count: count, lesson: lesson, example: example, grid: grid, box: box };
  if (typeof module !== 'undefined') { module.exports = X; return; }

  // ---- 画面 ----
  var NS = 'http://www.w3.org/2000/svg', CSS = '.mm .kt text{font-weight:800;text-anchor:middle;fill:#7f8fb8;font-family:inherit}.mm .kt rect{fill:rgba(255,255,255,.75);stroke:#a9bbdc;stroke-width:2;stroke-dasharray:5 5;rx:8}.mm .kt .up{stroke-dasharray:3 4}.mm .kt .cy{fill:#ffe3bf;stroke:#e8901a}.mm .kt .an.k{fill:#d8f3dc;stroke:#3a9d5d}.mm .kt .row{fill:none;stroke:none}.mm .kt .row.on{fill:#fff6d6;stroke:#ff8a1f;stroke-width:3;stroke-dasharray:none}.mm .kt .lab{fill:#d9480f}.mm .kt line{stroke:#5b6a94;stroke-width:4;stroke-linecap:round}.mm .kt.ex text{fill:#5b6a94}.mm .kt.ex .tag{fill:#d9480f}.mm .kt.ex .bg{fill:#fff3dc;stroke:#f59f00;stroke-width:3;stroke-dasharray:none}.mm .kt polyline{fill:none;stroke:#d9480f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}.mm.see .kt,.mm.see .sasc{display:none}.mm .kt .here{fill:#fff0b8;stroke:#ff8a1f;stroke-width:4;stroke-dasharray:none;animation:sash .7s ease-in-out infinite alternate}@keyframes sash{to{fill:#ffd84d}}.mm .kt .pt{animation:sasf .7s ease-in-out infinite alternate}@keyframes sasf{to{transform:translateY(8px)}}'
    + '.mm .sasc{position:absolute;left:10px;right:66px;bottom:4px;text-align:center;font-weight:800;font-size:20px;line-height:1.25;color:#2b2440;pointer-events:none}.mm:not(.tl) .sasc{bottom:auto;top:4px}.mm.zl .sasc,.mm:not(.op) .sasc{display:none}.mm .sasc rt{font-size:10px}'
    + '.mm.sas:not(.op) [data-m=p]{background:#ffd84d;animation:sasg 1.1s ease-in-out infinite alternate}@keyframes sasg{from{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 0 rgba(255,216,77,.9)}to{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 12px rgba(255,216,77,.35)}}.mm .yb{display:none;order:-1;align-self:center;font-size:40px;line-height:1;pointer-events:none;animation:sasy .7s ease-in-out infinite alternate}.mm.sas:not(.op) .yb{display:block}@keyframes sasy{from{transform:translateX(0)}to{transform:translateX(var(--sx))}}.mm.sst [data-m=p],.mm.sst .yb,.mm.sst .kt *{animation:none!important}';
  // 数字の書き方（たて1・よこ0.62の箱）。s＝かどのある線
  var D = { 0: [[[.36, 0], [.1, .15], [0, .5], [.1, .87], [.32, 1], [.53, .87], [.62, .5], [.53, .15], [.36, 0]]], 1: [[[.31, 0], [.31, 1]]], 2: [[[.03, .22], [.14, .04], [.34, 0], [.54, .1], [.57, .3], [.42, .56], [0, 1], 's'], [[0, 1], [.62, 1]]], 3: [[[.05, .1], [.3, 0], [.54, .12], [.5, .36], [.25, .46]], [[.25, .46], [.54, .56], [.6, .78], [.4, .98], [.15, .98], [0, .86]]], 4: [[[.36, 0], [0, .66], [.62, .66], 's'], [[.44, .36], [.44, 1]]], 5: [[[.1, .04], [.05, .46], 's'], [[.05, .46], [.32, .38], [.58, .54], [.58, .8], [.36, 1], [.02, .9]], [[.1, .03], [.56, .03]]], 6: [[[.44, 0], [.12, .35], [.01, .7], [.16, .97], [.42, .98], [.58, .76], [.42, .54], [.16, .56], [.03, .72]]], 7: [[[.02, .24], [.02, .03], [.6, .03], [.26, 1], 's']], 8: [[[.54, .12], [.32, 0], [.09, .12], [.16, .36], [.46, .56], [.58, .78], [.34, 1], [.06, .82], [.16, .56], [.46, .36], [.54, .12]]], 9: [[[.54, .2], [.32, 0], [.06, .16], [.1, .42], [.36, .5], [.54, .2]], [[.54, .2], [.5, .65], [.36, 1]]] };
  function curve(l) { if (l[l.length - 1] === 's') return dense(l.slice(0, -1)); if (l.length < 3) return dense(l); var o = []; for (var i = 0; i < l.length - 1; i++) { var a = l[i - 1] || l[i], b = l[i], c = l[i + 1], d = l[i + 2] || c; for (var k = 0; k < 6; k++) { var t = k / 6; o.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); })); } } o.push(l[l.length - 1]); return o; }
  function dense(l) { var o = [l[0]]; for (var i = 1; i < l.length; i++) for (var k = 1; k <= 6; k++) o.push([0, 1].map(function (j) { return l[i - 1][j] + (l[i][j] - l[i - 1][j]) * k / 6; })); return o; }
  function strokes(t, x, y, h) { var l = String(t).split(''), w = h * .62, g = h * .16, x0 = x - (l.length * w + (l.length - 1) * g) / 2, o = []; l.forEach(function (c, i) { D[c].forEach(function (s) { o.push(curve(s).map(function (p) { return [x0 + i * (w + g) + p[0] * h, y + p[1] * h]; })); }); }); return o; }

  // H＝ui.js とのつなぎ、cur＝いまの問題、run＝手本の番号（変わったら止まる）、seen＝もう誘った問題（ポーズや解き直しの後に、手本や紙を出し直さない）
  var H = null, E = null, kt = null, cap = null, cur = null, geo = null, run = 0, auto = false, shape = '', seen = {};
  function mk(t, a, p) { var e = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); (p || kt).appendChild(e); return e; }
  function word(t, x, y, z, c) { var e = mk('text', { x: x, y: y + z * .36, 'font-size': z }); if (c) e.setAttribute('class', c); e.textContent = t; return e; }
  function dress(el) {
    if (E === el) return; E = el; var c = document.createElement('style'), f = document.createElement('span'), P = el.querySelector('.mp'); c.textContent = CSS; document.head.appendChild(c); kt = document.createElementNS(NS, 'g'); kt.setAttribute('class', 'kt'); P.querySelector('svg').prepend(kt);
    cap = document.createElement('div'); cap.className = 'sasc'; P.appendChild(cap); f.className = 'yb'; f.setAttribute('aria-hidden', 'true'); el.querySelector('.mb').appendChild(f);
    P.addEventListener('pointerdown', function () { stop(); here(false); }, true);   // 書き始めたら、手本も「ここから」も そこで終わる
  }
  function tell(t) { cap.innerHTML = (t || '').replace(/([一-龥]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  function size() { var m = Memo.now; return m && m.w ? { w: m.w, h: m.h, tl: E.classList.contains('tl') } : null; }
  // マスを描く。full＝数字も入れる
  function cells(p, full, ex) {
    p = norm(p); var z = size(), G = z && grid(z.w, z.h, z.tl, p), i; geo = G; kt.textContent = ''; kt.setAttribute('class', 'kt' + (ex ? ' ex' : '')); if (!G) return null; var c = G.c, s = G.s, k = G.m.length && p.op === '×' ? ' k' : '', rows = [['a', p.a], ['b', p.b]];
    if (ex) { mk('rect', { 'class': 'bg', x: G.x0 - 5, y: G.y0 - 5, width: G.w + 10, height: G.h + 10 }); if (G.cols) word('れい', G.x + c * .5, G.Y.a + c * .5, c * .36, 'tag'); }
    G.m.forEach(function (o, n) {
      mk('rect', { 'class': 'row', 'data-r': n, x: o.x - 4, y: o.y - 1, width: o.w + 8, height: s * 1.12 }); o.box.forEach(function (b) { mk('rect', { 'class': b.c + (/an/.test(b.c) ? ' k' : ''), x: b.x + 2, y: o.y + s * .06, width: s - 4, height: s * .96 }); });
      o.txt.forEach(function (t) { if (!t.lab || full) word(t.t, t.x, o.y + s * .54, s * (t.lab ? .46 : .5), t.lab ? 'lab' : ''); });   // 「6×9」の札は、はじめの段だけ
    });
    if (!G.cols) return G;
    for (i = 0; i < G.cols; i++) {
      if ((i || p.op === '−') && i < G.cols - 1 && !G.two && !ex) for (var u = 0; u < (G.ub > 1 && i && i < G.cols - 2 ? 2 : 1); u++) mk('rect', { 'class': 'up' + (k ? ' cy' : ''), x: G.at(i) + c * .15, y: G.Y.a - c * .58 * (u + 1) + 1, width: c * .7, height: c * .54 });
      (G.two ? [G.Y.line, G.Y.line + c, G.Y.ans] : [G.Y.ans]).forEach(function (y, n) { mk('rect', { 'class': 'an' + (i || n ? '' : ' one') + (i ? k : ''), x: G.at(i) + 3, y: y + 5, width: c - 6, height: c - 8 }); });
    }
    rows.forEach(function (r) { var t = String(r[1]).split('').reverse(); for (var i = 0; i < G.cols - 1; i++) { if (full) { if (t[i]) word(t[i], G.at(i) + c / 2, G.Y[r[0]] + c / 2, c * .72); } else mk('rect', { x: G.at(i) + 3, y: G.Y[r[0]] + 3, width: c - 6, height: c - 6 }); } });
    word(p.op, G.x + c / 2, G.Y.b + c / 2, c * .6); [G.Y.line].concat(G.two ? [G.Y.ans] : []).forEach(function (y) { mk('line', { x1: G.x, y1: y, x2: G.x + c * G.cols, y2: y }); }); return G;
  }
  // いま書く段の小さい枠を光らせる。字は読まない。前の位の答えのマスに 何か書いたら、つぎの段へ
  function lead() {
    var G = geo, r = kt ? kt.querySelectorAll('.row') : []; if (!r.length || !G.cols || !cur || cur.demo) return; var ink = function (i) { return cur.M.l.some(function (l) { var q = l.reduce(function (a, p) { return [a[0] + p[0] / l.length, a[1] + p[1] / l.length]; }, [0, 0]); return q[0] > G.at(i) && q[0] < G.at(i) + G.c && q[1] > G.Y.ans && q[1] < G.Y.ans + G.c * 1.05; }); };
    [].forEach.call(r, function (e, n) { e.classList.toggle('on', ink(n) && !ink(n + 1)); });
  }
  // 「ここから書く」：一の位の答えのマスを光らせ、指でさす。1画目で消える
  function here(on) { var f = kt.querySelector('.one'), o = kt.querySelector('.pt'), w; if (o) o.remove(); if (!f) return; f.classList.toggle('here', on); if (on) { w = +f.getAttribute('width'); word('👆', +f.getAttribute('x') + w * .6, +f.getAttribute('y') + w * .7, w * .5, 'pt'); } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function aim(f, x, y) { f.setAttribute('x', x); f.setAttribute('y', y + f.getAttribute('font-size') * .9); f.setAttribute('visibility', 'visible'); kt.appendChild(f); }
  // 指が1本の線を書く。動きを止める設定では、書き終わった形をすぐ出す
  function trace(l, me, f) {
    var e = mk('polyline', { points: '' }), t0 = 0, ms = 90 + l.length * 26, put = function (n) { e.setAttribute('points', l.slice(0, n).map(function (p) { return p.join(','); }).join(' ')); }; if (H.still()) { put(l.length); return wait(250); }
    return new Promise(function (ok) { (function go(t) { if (me !== run || !e.isConnected) return ok(); t0 = t0 || t; var n = Math.max(1, Math.min(l.length, 1 + Math.floor((t - t0) / ms * l.length))); put(n); aim(f, l[n - 1][0], l[n - 1][1]); if (n >= l.length) return ok(); requestAnimationFrame(go); })(performance.now()); });
  }
  // 1文を読む。'ok'＝読めた、'mute'＝声が出ていない（2秒たっても話し始めない）、'cut'＝ほかの声に替わった（読み上げのボタンなど）
  function voice(t) {
    var off = false, dumb = new Promise(function (ok) { setTimeout(function () { var y = root.speechSynthesis; if (!off && (!y || !y.speaking && !y.pending)) ok('mute'); }, 2000); });
    return Promise.race([dumb, Yomi.say(t.replace(/[一-龥]+《([^》]+)》/g, '$1')).then(function (r) { off = true; return r ? 'ok' : 'cut'; })]);
  }
  async function demo(p) {
    var me = ++run, c = cur, z = H.box(p.op), e = example(p), ls = lesson(e[0], p.op, e[1]), mute = !root.Yomi || !Yomi.ok() || !H.sound(), G, f, i, j, q, k, w, r, t0, vo; c.demo = true; kt.textContent = '';
    await wait(700); for (i = 0; i < 100 && me === run && root.Yomi && Yomi.busy(); i++) await wait(200);   // 問題の読み上げが終わるのを待つ
    if (me !== run) return; G = cells({ op: p.op, a: e[0], b: e[1] }, true, true); if (!G || ls.some(function (l) { return l.put.some(function (q) { return q.m != null && !G.m[q.m]; }); })) return endDemo();   // 小さい枠が入らない紙では、手本を出さない
    f = word('👆', 0, 0, Math.round(Math.min(56, G.c * .6))); f.setAttribute('visibility', 'hidden'); z.t = (z.t || 0) + 1; H.save();
    for (i = 0; i < ls.length; i++) {
      t0 = Date.now(); vo = mute ? null : voice(ls[i].say); tell(ls[i].say); if (ls[i].at != null && G.cols && !H.still()) aim(f, G.at(ls[i].at) + G.c * .5, G.Y.b + G.c * .84); await wait(500);
      for (j = 0; j < ls[i].put.length; j++) { k = ls[i].put[j]; w = k.m != null ? strokes(k.t, G.m[k.m].box[k.i].x + G.s / 2, G.m[k.m].y + G.s * .2, G.s * .64) : k.cut != null ? [dense([[G.at(k.cut) + G.c * .74, G.Y.a + G.c * .16], [G.at(k.cut) + G.c * .26, G.Y.a + G.c * .84]])] : strokes(k.t, G.at(k.c) + G.c / 2, k.y === 'up' ? G.Y.up + G.c * .06 : G.Y.ans + G.c * .2, k.y === 'up' ? G.c * .46 : G.c * .62); for (q = 0; q < w.length; q++) { if (me !== run) return; await trace(w[q], me, f); await wait(110); } }
      if (ls[i].put.length) f.setAttribute('visibility', 'hidden');   // 書いた数を、指でかくさない
      r = vo ? await vo : 'mute'; if (me !== run) return; if (r === 'cut') return endDemo(true); if (r === 'mute') mute = true;
      await wait(Math.max(1100, mute ? 1200 + ls[i].say.replace(/《[^》]*》/g, '').length * 100 - (Date.now() - t0) : 0)); if (me !== run) return;   // 1文ごとに、見て考える間をおく。声が無い時は、文を読む時間
    }
    z.d++; endDemo(); me = run; c.ask = true; tell('つぎは きみの ばん。ここから かいてね。'); if (!mute) voice('つぎは、きみの ばん。ここから、かいてね。'); await wait(8000); if (me === run && c.ask) { c.ask = false; tell(''); }
  }
  // keep＝ほかの声が読み始めた時。その声は止めない
  function endDemo(keep) { run++; cur.demo = false; tell(''); if (root.Yomi && !keep) Yomi.stop(); shape = ''; paint(); H.save(); }
  function paint() {                             // いまの問題のマス
    if (!cur || cur.demo) return; var z = size(), p = cur.p, k = p && E.classList.contains('op') && z ? [cur.k, cur.st, z.w, z.h, z.tl].join() : 'no'; if (k === shape) return; shape = k; kt.textContent = '';
    if (k !== 'no' && cur.st < 2 && framed(p)) { cells(p, cur.st === 0); lead(); if (!cur.st && !cur.M.l.length) here(true); }
  }
  function stop() { if (!cur) return; if (cur.demo) endDemo(); else if (cur.ask) { cur.ask = false; run++; if (root.Yomi) Yomi.stop(); tell(''); } }
  // memo.js から：問題が画面にある間、置き直すたびに呼ばれる。M が無ければ、問題が消えた
  function look(el, M, b) {
    if (!H || !H.s()) return; if (!M) { stop(); cur = null; shape = ''; return; } dress(el);
    if (!cur || cur.M !== M) {
      stop(); shape = ''; var R = H.R(), q = H.on() ? read(M.k) : null, z = q && H.box(q.op), st = z ? show(z, R) : 3, p = st > 2 ? null : q, was = auto, tl = el.classList.contains('tl'); auto = false;
      cur = { M: M, k: M.k, q: q, p: p, st: st, done: false };                              // q＝数える問題（もう出さない子でも数え、続けて外れたら戻す）、p＝さそう問題
      el.classList.toggle('sas', !!p); el.classList.toggle('sst', H.still()); el.querySelector('.yb').textContent = tl ? '👈' : '👉'; el.style.setProperty('--sx', tl ? '10px' : '-10px');
      if (was && M.o && !M.l.length && st > 0) Memo.open(false);                            // さそいで開いた紙は、要らない問題では閉じる
      if (p && st === 0 && !seen[M.k] && (b.matches('.cmd') || b.closest('.qd')) && z.c < R.shut && !M.l.length) { seen[M.k] = 1; auto = true; if (!M.o) Memo.open(true); if (z.d < R.demo && (z.t || 0) < R.demo * 2 && EX[p.op] && !cur.demo) demo(p); }
      else if (was && M.o) auto = true;
    }
    paint();
  }
  // 自分で鉛筆を押した時：紙を閉じる子には、続けて2回で、もう勝手に開かない
  function tap(open) { if (!cur || !cur.p) return; if (open) H.box(cur.p.op).c = 0; else { stop(); if (auto && !Memo.now.l.length) H.box(cur.p.op).c++; } auto = false; H.save(); }
  // ui.js の note1 から：1問の はじめての答え
  function done(good) { if (!cur || !cur.q || cur.done || !H) return; cur.done = true; stop(); if (good) delete seen[cur.k]; count(H.box(cur.q.op), good, cur.M.l.length > 1, H.R()); }
  root.Sasoi = { start: function (h) { H = h; h.box = function (op) { return box(h.s(), op); }; }, look: look, wrote: function () { if (cur) lead(); }, tap: tap, done: done, get now() { return cur; } };
})(typeof window === 'undefined' ? globalThis : window);
