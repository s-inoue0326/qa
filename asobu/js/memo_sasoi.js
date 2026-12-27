// 計算メモの「さそい」：メモの使い方が分からない子に、手本を見せて、筆算のマスを出し、鉛筆を光らせる。慣れたら自分で消える（本人依頼 2026-12-28）
// 書いた物は採点しない。書かずに答えても、減る物は無い。筆算を書くと楽になる問題だけで出す（need）
// 足場は3段で減らす：0＝紙を開いて手本を見せ、問題の数字を入れたマスを出す → 1＝空のマスだけ → 2＝鉛筆が光るだけ → 出さない。計算の種類（＋ − × ÷ 文章題）ごとに別々に数える
// 手本は、いつも別の数の「れい」で見せる（いまの問題の答えを見せないため）
// 数字は rules.json の memo。記録は s.ms = { 種類: { n: 書いて合った数, r: 書かずに続けて合った数, w: 続けて外れた数, d: 手本を見せた数, c: 続けて自分で閉じた数, off: 1＝もう出さない } }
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
    var m = /^[^0-9]*(\d+)\s*([＋+−－\-×÷])\s*(\d+)\s*(?:は|＝)?\s*[□？?]?\s*$/.exec(t), a, b, op;
    if (m) { op = { '+': '＋', '-': '−', '－': '−' }[m[2]] || m[2]; a = +m[1]; b = +m[3]; if (len(a) > 4 || len(b) > 4 || !need(a, op, b)) return null; return { op: op, a: a, b: b }; }
    if (/[＋×÷＝□.／\/]|\d\s*[−\-]\s*\d|時|読|漢字|画|年|月/.test(t) || !/(何|なん|いくつ|いくら|どれだけ)/.test(t)) return null;
    m = t.match(/\d+/g) || []; if (m.length !== 2 || len(m[0]) > 4 || len(m[1]) > 4) return null; a = Math.max(+m[0], +m[1]); b = Math.min(+m[0], +m[1]); return need(a, '＋', b) || need(a, '−', b) ? { op: '文', a: +m[0], b: +m[1] } : null;
  }
  function box(s, op) { s.ms = s.ms || {}; return s.ms[op] = s.ms[op] || { n: 0, r: 0, w: 0, d: 0, c: 0 }; }
  function step(z, R) { return z.off ? 3 : Math.min(2, Math.floor(z.n / R.per)); }
  // 1問の、はじめての答えの結果。used＝メモに書いた
  function count(z, good, used, R) {
    if (good) { z.w = 0; if (used) { z.n++; z.r = 0; } else z.r++; if (z.n >= R.per * 3 || z.r >= R.free) z.off = 1; return z; }
    z.r = 0; if (++z.w < R.back) return z; z.w = 0; z.c = 0;
    if (z.off) { delete z.off; z.n = 0; z.d = Math.min(z.d, R.demo - 1); } else z.n = Math.max(0, (step(z, R) - 1) * R.per); return z;   // 続けて外れたら、足場を1段もどす。もう出していなかった子には、手本からもう一度
  }
  // 手本の中身。[{ say, put: [書く物] }]。書く物＝{ c: 右から何列目, y: 行（up＝上の小さい数、ans＝答え）, t: 数 } か { cut: 列 }（上の数を1本線で消す）
  function lesson(a, op, b) {
    var x = a % 10, y = b % 10, p = Math.floor(a / 10), q = Math.floor(b / 10), v = op === '×' ? x * b : x + y, k = Math.floor(v / 10), o = [], end = { say: 'つぎは、きみが かいて みよう。', put: [] };
    if (op === '−') return [{ say: 'これは れいだよ。みぎの くらいから。' + x + 'から ' + y + 'は ひけないね。', put: [] }, { say: 'となりの ' + p + 'から 1つ もらう。' + p + 'は ' + (p - 1) + 'に なるよ。', put: [{ cut: 1 }, { c: 1, y: 'up', t: p - 1 }] }, { say: 'もらった 1つは、10。', put: [{ c: 0, y: 'up', t: 10 }] }, { say: '10と ' + x + 'で ' + (x + 10) + '。' + (x + 10) + ' ひく ' + y + 'は ' + (x + 10 - y) + '。', put: [{ c: 0, y: 'ans', t: x + 10 - y }] }, { say: 'ひだりは、' + (p - 1) + ' ひく ' + q + 'で ' + (p - 1 - q) + '。', put: [{ c: 1, y: 'ans', t: p - 1 - q }] }, end];
    o.push({ say: 'これは れいだよ。みぎの くらいから。' + (op === '×' ? b + ' かける ' + x : x + ' たす ' + y) + 'は ' + v + '。', put: [] }, { say: v % 10 + 'を したに かいて、' + k + 'は となりの うえに ちいさく かくよ。', put: [{ c: 0, y: 'ans', t: v % 10 }, { c: 1, y: 'up', t: k }] });
    o.push({ say: 'ひだりは、' + (op === '×' ? b + ' かける ' + p + 'で ' + b * p : p + ' たす ' + q + 'で ' + (p + q)) + '。ちいさい ' + k + 'も たして ' + ((op === '×' ? b * p : p + q) + k) + '。', put: [{ c: 1, y: 'ans', t: (op === '×' ? b * p : p + q) + k }] }, end); return o;
  }
  var EX = { '＋': [[27, 15], [38, 24], [46, 28]], '−': [[43, 18], [52, 38], [61, 24]], '×': [[23, 4], [16, 3], [14, 5]] };
  function calc(e, op) { return op === '＋' ? e[0] + e[1] : op === '−' ? e[0] - e[1] : e[0] * e[1]; }
  function example(p) { return EX[p.op].filter(function (e) { return calc(e, p.op) !== calc([p.a, p.b], p.op) && e[0] !== p.a; })[0] || EX[p.op][0]; }   // いまの問題と 同じ数・同じ答えの例は使わない
  // マスの置き場所。w・h＝紙の大きさ、tl＝ボタンが左上（ちがえば右下）。ボタンの帯をよけた2通りのうち、大きく置ける方
  function grid(w, h, tl, p) {
    var two = p.op === '×' && Math.min(p.a, p.b) > 9, cols = two ? len(p.a) + len(p.b) : Math.max(len(p.a), len(p.b)) + 1, rows = two ? 5.6 : 3.6, bw = 272, bh = 74, g = [tl ? [bw, 6, w - 6, h - 6] : [6, 6, w - bw, h - 6], tl ? [6, bh, w - 6, h - 6] : [6, 6, w - 6, h - bh]].map(function (r) { return { r: r, c: Math.min(82, (r[2] - r[0]) / cols, (r[3] - r[1]) / rows) }; }).sort(function (x, y) { return y.c - x.c; })[0];
    if (g.c < 34) return null; var c = Math.floor(g.c), r = g.r, x = Math.round((r[0] + r[2] - c * cols) / 2), y = Math.round((r[1] + r[3] - c * rows) / 2), Y = { up: y, a: y + c * .6, b: y + c * 1.6, line: y + c * 2.6 }; Y.ans = Y.line + (two ? c * 2 : 0); return { c: c, cols: cols, two: two, x: x, y: y, Y: Y, h: c * rows, at: function (i) { return x + c * (cols - 1 - i); } };
  }
  var X = { need: need, read: read, step: step, count: count, lesson: lesson, example: example, grid: grid, box: box };
  if (typeof module !== 'undefined') { module.exports = X; return; }

  // ---- 画面 ----
  var NS = 'http://www.w3.org/2000/svg', CSS = '.mm .kt text{font-weight:800;text-anchor:middle;fill:#7f8fb8;font-family:inherit}.mm .kt rect{fill:rgba(255,255,255,.75);stroke:#a9bbdc;stroke-width:2;stroke-dasharray:5 5;rx:8}.mm .kt .up{stroke-dasharray:3 4}.mm .kt line{stroke:#5b6a94;stroke-width:4;stroke-linecap:round}.mm .kt.ex text{fill:#5b6a94}.mm .kt.ex .tag{fill:#d9480f}.mm .kt.ex .bg{fill:#fff3dc;stroke:#f59f00;stroke-width:3;stroke-dasharray:none}.mm .kt polyline{fill:none;stroke:#d9480f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}.mm.see .kt{display:none}'
    + '.mm.sas:not(.op) [data-m=p]{background:#ffd84d;animation:sasg 1.1s ease-in-out infinite alternate}@keyframes sasg{from{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 0 rgba(255,216,77,.9)}to{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 12px rgba(255,216,77,.35)}}.mm .yb{display:none;order:-1;align-self:center;font-size:40px;line-height:1;pointer-events:none;animation:sasy .7s ease-in-out infinite alternate}.mm.sas:not(.op) .yb{display:block}@keyframes sasy{from{transform:translateX(0)}to{transform:translateX(var(--sx))}}.mm.sst [data-m=p],.mm.sst .yb{animation:none!important}';
  // 数字の書き方（たて1・よこ0.62の箱）。s＝かどのある線
  var D = { 0: [[[.36, 0], [.1, .15], [0, .5], [.1, .87], [.32, 1], [.53, .87], [.62, .5], [.53, .15], [.36, 0]]], 1: [[[.31, 0], [.31, 1]]], 2: [[[.03, .22], [.14, .04], [.34, 0], [.54, .1], [.57, .3], [.42, .56], [0, 1], 's'], [[0, 1], [.62, 1]]], 3: [[[.05, .1], [.3, 0], [.54, .12], [.5, .36], [.25, .46]], [[.25, .46], [.54, .56], [.6, .78], [.4, .98], [.15, .98], [0, .86]]], 4: [[[.36, 0], [0, .66], [.62, .66], 's'], [[.44, .36], [.44, 1]]], 5: [[[.1, .04], [.05, .46], 's'], [[.05, .46], [.32, .38], [.58, .54], [.58, .8], [.36, 1], [.02, .9]], [[.1, .03], [.56, .03]]], 6: [[[.44, 0], [.12, .35], [.01, .7], [.16, .97], [.42, .98], [.58, .76], [.42, .54], [.16, .56], [.03, .72]]], 7: [[[.02, .24], [.02, .03], [.6, .03], [.26, 1], 's']], 8: [[[.54, .12], [.32, 0], [.09, .12], [.16, .36], [.46, .56], [.58, .78], [.34, 1], [.06, .82], [.16, .56], [.46, .36], [.54, .12]]], 9: [[[.54, .2], [.32, 0], [.06, .16], [.1, .42], [.36, .5], [.54, .2]], [[.54, .2], [.5, .65], [.36, 1]]] };
  function curve(l) { if (l[l.length - 1] === 's') return dense(l.slice(0, -1)); if (l.length < 3) return dense(l); var o = []; for (var i = 0; i < l.length - 1; i++) { var a = l[i - 1] || l[i], b = l[i], c = l[i + 1], d = l[i + 2] || c; for (var k = 0; k < 6; k++) { var t = k / 6; o.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); })); } } o.push(l[l.length - 1]); return o; }
  function dense(l) { var o = [l[0]]; for (var i = 1; i < l.length; i++) for (var k = 1; k <= 6; k++) o.push([0, 1].map(function (j) { return l[i - 1][j] + (l[i][j] - l[i - 1][j]) * k / 6; })); return o; }
  function strokes(t, x, y, h) { var l = String(t).split(''), w = h * .62, g = h * .16, x0 = x - (l.length * w + (l.length - 1) * g) / 2, o = []; l.forEach(function (c, i) { D[c].forEach(function (s) { o.push(curve(s).map(function (p) { return [x0 + i * (w + g) + p[0] * h, y + p[1] * h]; })); }); }); return o; }

  var H = null, E = null, kt = null, cur = null, run = 0, auto = false, shape = '';   // H＝ui.js とのつなぎ、cur＝いまの問題、run＝手本の番号（変わったら止まる）
  function mk(t, a, p) { var e = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); (p || kt).appendChild(e); return e; }
  function word(t, x, y, z, c) { var e = mk('text', { x: x, y: y + z * .36, 'font-size': z }); if (c) e.setAttribute('class', c); e.textContent = t; return e; }
  function dress(el) {
    if (E === el) return; E = el; var c = document.createElement('style'); c.textContent = CSS; document.head.appendChild(c); kt = document.createElementNS(NS, 'g'); kt.setAttribute('class', 'kt'); el.querySelector('.mp svg').prepend(kt);
    var f = document.createElement('span'); f.className = 'yb'; f.setAttribute('aria-hidden', 'true'); el.querySelector('.mb').appendChild(f); el.querySelector('.mp').addEventListener('pointerdown', function () { if (run && cur && cur.demo) endDemo(); }, true);   // 書き始めたら、手本はそこで終わる
  }
  function size() { var m = Memo.now; return m && m.w ? { w: m.w, h: m.h, tl: E.classList.contains('tl') } : null; }
  // マスを描く。full＝数字も入れる
  function cells(p, full, ex) {
    var z = size(), G = z && grid(z.w, z.h, z.tl, p), i; kt.textContent = ''; kt.setAttribute('class', 'kt' + (ex ? ' ex' : '')); if (!G) return null; var c = G.c, rows = [['a', p.a], ['b', p.b]];
    if (ex) { mk('rect', { 'class': 'bg', x: G.x - 5, y: G.y - 5, width: c * G.cols + 10, height: G.h + 10 }); word('れい', G.x + c * .42, G.y + c * .3, c * .34, 'tag'); }
    for (i = 0; i < G.cols; i++) { if ((i || p.op === '−') && i < G.cols - 1 && !G.two && !ex) mk('rect', { 'class': 'up', x: G.at(i) + c * .27, y: G.Y.up + 3, width: c * .46, height: c * .5 }); (G.two ? [G.Y.line, G.Y.line + c, G.Y.ans] : [G.Y.ans]).forEach(function (y) { mk('rect', { x: G.at(i) + 3, y: y + 5, width: c - 6, height: c - 8 }); }); }
    rows.forEach(function (r) { var t = String(r[1]).split('').reverse(); for (var i = 0; i < G.cols - 1; i++) { if (full) { if (t[i]) word(t[i], G.at(i) + c / 2, G.Y[r[0]] + c / 2, c * .72); } else mk('rect', { x: G.at(i) + 3, y: G.Y[r[0]] + 3, width: c - 6, height: c - 6 }); } });
    word(p.op, G.x + c / 2, G.Y.b + c / 2, c * .6); [G.Y.line].concat(G.two ? [G.Y.ans] : []).forEach(function (y) { mk('line', { x1: G.x, y1: y, x2: G.x + c * G.cols, y2: y }); }); return G;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // 指が1本の線を書く。動きを止める設定では、書き終わった形をすぐ出す
  function trace(l, me, f) {
    var e = mk('polyline', { points: '' }), n = 0, t0 = 0, ms = 90 + l.length * 26, full = function () { e.setAttribute('points', l.map(function (p) { return p.join(','); }).join(' ')); }; if (H.still()) { full(); return wait(250); }
    return new Promise(function (ok) { (function go(t) { if (me !== run || !e.isConnected) return ok(); t0 = t0 || t; n = Math.max(1, Math.min(l.length, 1 + Math.floor((t - t0) / ms * l.length))); e.setAttribute('points', l.slice(0, n).map(function (p) { return p.join(','); }).join(' ')); var q = l[n - 1]; f.setAttribute('x', q[0]); f.setAttribute('y', q[1] + 40); f.setAttribute('visibility', 'visible'); kt.appendChild(f); if (n >= l.length) return ok(); requestAnimationFrame(go); })(performance.now()); });
  }
  async function demo(p) {
    var me = ++run, e = example(p), ls = lesson(e[0], p.op, e[1]), G, f, i, j, k, w; cur.demo = true; cells(p, false); kt.textContent = '';
    await wait(700); for (i = 0; i < 100 && me === run && root.Yomi && Yomi.busy(); i++) await wait(200);   // 問題の読み上げが終わるのを待つ
    if (me !== run) return; G = cells({ op: p.op, a: e[0], b: e[1] }, true, true); if (!G) return endDemo(); f = word('👆', 0, 0, 44); f.setAttribute('visibility', 'hidden'); H.box(p.op).d++; H.save();
    for (i = 0; i < ls.length; i++) {
      var say = root.Yomi && H.sound() ? Yomi.say(ls[i].say) : Promise.resolve(false), t0 = Date.now(); await wait(i ? 500 : 300);
      for (j = 0; j < ls[i].put.length; j++) { k = ls[i].put[j]; w = k.cut != null ? [dense([[G.at(k.cut) + G.c * .74, G.Y.a + G.c * .16], [G.at(k.cut) + G.c * .26, G.Y.a + G.c * .84]])] : strokes(k.t, G.at(k.c) + G.c / 2, k.y === 'up' ? G.Y.up + G.c * .06 : G.Y.ans + G.c * .2, k.y === 'up' ? G.c * .46 : G.c * .62); for (var q = 0; q < w.length; q++) { if (me !== run) return; await trace(w[q], me, f); await wait(110); } }
      f.setAttribute('visibility', 'hidden');   // 書いた数を、指でかくさない
      await say; if (me !== run) return; await wait(Math.max(250, (i === ls.length - 1 ? 1200 : 1700) - (Date.now() - t0))); if (me !== run) return;
    }
    endDemo();
  }
  function endDemo() { run++; if (cur) cur.demo = false; if (root.Yomi) Yomi.stop(); shape = ''; paint(); }
  function paint() {                             // いまの問題のマス
    if (!cur || cur.demo) return; var z = size(), p = cur.p, k = p && E.classList.contains('op') && z ? [cur.k, cur.st, z.w, z.h, z.tl].join() : 'no'; if (k === shape) return; shape = k; kt.textContent = '';
    if (k !== 'no' && cur.st < 2 && '＋−×'.indexOf(p.op) >= 0) cells(p, cur.st === 0);
  }
  function stop() { if (cur && cur.demo) endDemo(); run++; }
  // memo.js から：問題が画面にある間、置き直すたびに呼ばれる。M が無ければ、問題が消えた
  function look(el, M, b) {
    if (!H || !H.s()) return; if (!M) { stop(); cur = null; shape = ''; return; } dress(el);
    if (!cur || cur.M !== M) {
      stop(); shape = ''; var p = H.on() ? read(M.k) : null, z = p && H.box(p.op), st = z ? step(z, H.R()) : 3; if (st > 2) p = null; cur = { M: M, k: M.k, p: p, st: st, done: false, own: false };
      var was = auto; auto = false; el.classList.toggle('sas', !!p); el.classList.toggle('sst', H.still()); var tl = el.classList.contains('tl'); el.querySelector('.yb').textContent = tl ? '👈' : '👉'; el.style.setProperty('--sx', tl ? '10px' : '-10px');
      if (was && M.o && !M.l.length && st > 0) Memo.open(false);                         // さそいで開いた紙は、要らない問題では閉じる
      if (p && st === 0 && b.matches('.cmd') && z.c < H.R().shut && !M.l.length) { auto = true; if (!M.o) Memo.open(true); if (z.d < H.R().demo && EX[p.op] && !cur.demo) demo(p); }
    }
    paint();
  }
  // 自分で鉛筆を押した時：紙を閉じる子には、続けて2回で、もう勝手に開かない
  function tap(open) { if (!cur || !cur.p) return; if (!open) { if (cur.demo) endDemo(); if (auto && !Memo.now.l.length) H.box(cur.p.op).c++; } else { auto = false; H.box(cur.p.op).c = 0; } H.save(); }
  // ui.js の note1 から：1問の はじめての答え
  function done(good) { if (!cur || !cur.p || cur.done || !H) return; cur.done = true; if (cur.demo) endDemo(); count(H.box(cur.p.op), good, cur.M.l.length > 1, H.R()); }
  root.Sasoi = { start: function (h) { H = h; h.box = function (op) { return box(h.s(), op); }; }, look: look, tap: tap, done: done, get now() { return cur; } };
})(typeof window === 'undefined' ? globalThis : window);
