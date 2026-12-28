// 授業「3けたの ひき算」（3けた−2けた、百のくらいから くり下がる）の中身：絵・式（筆算）・いっしょに解く順番・自分で解く数・見せ直し。流れと声は jugyou.js
// 決まり（README「短い授業」）：1本目の ふくろ（10こ）と ばら に、はこ（100こ＝ふくろ10）を足す。1つの新しい事は「ふくろが たりない時は、はこを あける」だけ（ばらは、いつも たりる数）。式は筆算で、絵で した事を、そのまま筆算に書きこむ（はこを あける＝百に線・十の上に10）
(function (root) {
  'use strict';
  var CSS = '.jge.col{display:grid;grid-template-columns:repeat(4,1.15em);justify-items:center;align-items:center;line-height:1.14;padding:4px 10px 6px;letter-spacing:0;font-size:clamp(30px,6.6vmin,56px)}.jge.col i,.jge.col s{font-style:normal;text-decoration:none;position:relative}.jge.col .h,.jgb text.h{color:#1f7a3d;fill:#1f7a3d}.jge.col .up{font-size:.5em;height:1.5em;line-height:1.5em;color:#c2185b}.jge.col .cx::after{content:"";position:absolute;left:-.12em;right:-.12em;top:50%;height:.09em;background:#c2185b;transform:rotate(-32deg)}.jge.col hr{grid-column:1/5;width:100%;margin:2px 0;border:0;border-top:4px solid #2b2340}.jge.col u{text-decoration:none;min-width:.96em;min-height:1.14em;text-align:center;border-radius:8px;border:3px solid transparent}.jge.col .hl{background:#ffd84d;border-radius:8px;box-shadow:0 0 0 .1em #ffd84d}.jge.col u.now{background:#fff3bf;border-color:#ff8a1f}'
    + '.hako .jgb:not(.big){flex-direction:row}.hako .jgb:not(.big) svg{flex:1;min-width:0;height:100%}.jgb.big .jge.col{font-size:min(11vmin,64px)}.hako .jgw{left:8px;transform:none;bottom:6px}.hako .jgb.big .jgw{bottom:4px}.bx{fill:#e9f5dc;stroke:#1f7a3d;stroke-width:4}.bt{fill:none;stroke:#1f7a3d;stroke-width:2.5}.jgb .pg path{fill:#ffe3c2;stroke:#b34700;stroke-width:4}.pg text{font-size:36px;fill:#b34700!important;text-anchor:middle}.sg{fill:none;stroke:#8b97a3;stroke-width:5;stroke-dasharray:10 8}'
    + '@media(max-width:560px) and (orientation:portrait){.hako .jgb:not(.big) .jge.col{font-size:23px;padding:2px 2px 2px 6px}}@media(orientation:landscape) and (min-height:621px){.jge.col{font-size:6.2vmin}}@media(orientation:landscape) and (max-height:620px){.jge.col{font-size:min(6.6vh,28px);padding:2px 4px}.jgb.big .jge.col{font-size:min(12vh,52px)}}';
  var BAG = 'M-12-41h24l-5 12q35 2 35 24v34q0 12-12 12h-60q-12 0-12-12v-34q0-22 35-24z', NS = 'http://www.w3.org/2000/svg';
  root.Jugyou.KIT.hako = function (X) {
    if (!document.getElementById('jghako')) { var c = document.createElement('style'); c.id = 'jghako'; c.textContent = CSS; document.head.appendChild(c); }
    var W = X.W, $ = X.$, tell = X.tell, say = X.say, wait = X.wait, gone = X.gone, S = X.S, B = null, cur = null, ty = null;   // cur＝今の式 [a, b]、ty＝自分で書いている途中の答え

    // ---- 筆算 ---- B.st.c＝1 で百に線、2 で十の上に10。今 書いた所（B.st.hl＝h・t）は色を付ける。答えは B.st.w（右から書いた数）
    function eq(a, b, z, typing) {
      cur = [a, b]; if (typing) ty = z != null ? String(z) : ''; var e = $('.jge'), st = B.st || {}, A = String(a), v = z != null ? String(z) : typing ? '' : st.w || '', n = '<i></i>', k = ['h', 't', 'o'], bb = ('  ' + b).slice(-3), w = ('   ' + v).slice(-3);
      e.classList.add('col'); e.dataset.q = a + ' − ' + b; e.dataset.w = v;
      e.innerHTML = n + n + '<i class="up' + (st.hl === 't' ? ' hl' : '') + '">' + (st.c > 1 ? 10 : '') + '</i>' + '<i class="up"></i>' + n + k.map(function (c, i) { return '<i class="' + c + (i === 0 && st.c ? ' cx' : '') + (i === 0 && st.hl === 'h' ? ' hl' : '') + '">' + A[i] + '</i>'; }).join('') + '<i>−</i>' + k.map(function (c, i) { return '<i class="' + c + '">' + bb[i].trim() + '</i>'; }).join('') + '<hr>' + n + k.map(function (c, i) { return '<u class="' + c + (typing && i && 2 - i === v.length || !i && st.hl === 'H' ? ' now' : '') + '">' + w[i].trim() + '</u>'; }).join('');
    }

    // ---- 絵 ---- st＝{ h: はこ, t: はじめの ふくろ, o: はじめの ばら, bh: はこを あけたか, gt・go: わたす ふくろ・ばら（空の形を出す）, kt・ko: わたした数, gn: わたす数（字だけ）, c・hl: 筆算の印, w: 筆算に書いた答え, pk・pko: のこった ふくろ・ばらを つめて ならべる }
    function board(svg) {
      var C = [], G = [], ot = [], oo = [], q = '', crate; B = { st: null };
      function mk(n, a, p, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; (p || svg).appendChild(e); return e; }
      function nt() { return B.st.t + (B.st.bh ? 10 : 0); } function lt() { return nt() - B.st.kt; } function lo() { return B.st.o - B.st.ko; }
      function rank(l, n) { var k = 0; for (var i = 0; i < n; i++) if (l.indexOf(i) < 0) k++; return k; }
      function bagAt(n) { if (n >= nt()) { var k = n - B.st.t; return [28 + k % 5 * 23, 92 + Math.floor(k / 5) * 26, .23]; } var m = ot.indexOf(n); if (m >= 0) return slotB(m).concat(1); var i = B.st.pk ? rank(ot, n) : n < B.st.t ? n : 5 + n - B.st.t; return [184 + i % 5 * 50, 68 + Math.floor(i / 5) * 54, .5]; }   // はじめの ふくろは1段目、はこから出た10は その下の2段
      function candyAt(n) { var m = oo.indexOf(n); return m >= 0 ? slotO(m).concat(.95, 1) : [20 + (n = B.st.pko ? rank(oo, n) : n) % 5 * 27, 272 + Math.floor(n / 5) * 32, .95]; }
      function slotB(m) { return [184 + m % 5 * 46, 277 + Math.floor(m / 5) * 40, .44]; } function slotO(m) { return [172 + m * 28, 354]; }
      function take(l, n, all) { for (var i = all - 1; l.length < n; i--) if (l.indexOf(i) < 0) l.push(i); }
      function head() { B.tx.h.textContent = 'はこ ' + (q.indexOf('h') >= 0 ? '？' : (B.st.bh ? 0 : B.st.h) + 'こ'); B.tx.t.textContent = 'ふくろ ' + (q.indexOf('t') >= 0 ? '？' : lt() + 'こ'); B.tx.o.textContent = 'ばら ' + (q.indexOf('o') >= 0 ? '？' : lo() + 'こ'); B.tx.g.textContent = B.st.gt || B.st.gn ? 'わたす ' + (B.st.gt * 10 + B.st.go || B.st.gn) + 'こ' : ''; }
      B.ask = function (k) { q = k || ''; head(); }; B.asked = function () { return q; };
      B.set = function (st) {
        B.st = Object.assign({ bh: 0, gt: 0, go: 0, kt: 0, ko: 0, w: '', pk: 0, pko: 0, gn: 0, c: 0, hl: '' }, st); q = ''; ot = []; oo = []; C = []; G = []; svg.setAttribute('viewBox', '0 0 428 374'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); svg.innerHTML = '';
        mk('path', { d: 'M150 6V368M6 222H422', stroke: '#c9d3dc', 'stroke-width': 3 }); B.tx = { h: mk('text', { 'class': 'h', x: 14, y: 28, 'font-size': 24 }), t: mk('text', { 'class': 't', x: 164, y: 28, 'font-size': 24 }), o: mk('text', { 'class': 'o', x: 10, y: 250, 'font-size': 24 }), g: mk('text', { x: 162, y: 246, 'font-size': 20 }) };
        crate = mk('g', {}); mk('rect', { 'class': 'bx', x: 12, y: 46, width: 124, height: 118, rx: 6 }, crate); mk('path', { 'class': 'bt', d: 'M12 72H136M12 136H136' }, crate); mk('text', { 'class': 'h mid', x: 74, y: 157, 'font-size': 21 }, crate, '100こ'); B.sl = mk('g', {});
        for (var i = 0; i < B.st.t + 10; i++) { var g = mk('g', { 'class': 'cu pg' }); mk('path', { 'class': 'bg', d: BAG }, g); mk('text', { y: 30 }, g, '10'); G.push(g); } for (i = 0; i < B.st.o; i++) { g = mk('g', { 'class': 'cu' }); mk('path', { d: 'M-9 0l-6-6v12zM9 0l6-6v12z' }, g); mk('circle', { r: 11 }, g); C.push([g, mk('text', { y: 6 }, g, '')]); }
        B.over = mk('g', {}); B.hot = mk('g', {}); B.move();
      };
      B.move = function (d) {
        Object.assign(B.st, d || {}); take(ot, B.st.kt, nt()); take(oo, B.st.ko, B.st.o); B.sl.innerHTML = ''; crate.style.display = B.st.bh ? 'none' : '';
        for (var m = B.st.kt; m < B.st.gt; m++) mk('path', { 'class': 'sg', d: BAG, transform: 'translate(' + slotB(m)[0] + ' ' + slotB(m)[1] + ') scale(.44)' }, B.sl); for (m = B.st.ko; m < B.st.go; m++) mk('circle', { 'class': 'sl', cx: slotO(m)[0], cy: slotO(m)[1], r: 12 }, B.sl);
        G.forEach(function (g, n) { put(g, bagAt(n), 'cu pg'); g.lastChild.textContent = '10'; }); C.forEach(function (c, n) { put(c[0], candyAt(n), 'cu'); c[1].textContent = ''; }); head(); if (d && cur) eq(cur[0], cur[1], ty, ty != null);
      };
      function put(g, p, k) { g.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(' + p[2] + ')'; g.setAttribute('class', p[3] ? k + ' x' : k); }
      function hit(e, at, l, all) { var m = svg.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f, best = -1, bd = 1e9; for (var n = 0; n < all; n++) if (l.indexOf(n) < 0) { var p = at(n), d = Math.pow(p[0] - x, 2) + Math.pow(p[1] - y, 2); if (d < bd) { bd = d; best = n; } } return best; }
      B.give = function (k, e) { var t = k === 'bags', l = t ? ot : oo, n = hit(e, t ? bagAt : candyAt, l, t ? nt() : B.st.o); if (n < 0) return; l.push(n); B.move(t ? { kt: ot.length } : { ko: oo.length }); };
      B.count = function (k) { G.forEach(function (g, n) { var i = n >= nt() || ot.indexOf(n) >= 0 ? 99 : rank(ot, n); g.lastChild.textContent = i < k ? i + 1 : '10'; }); };   // のこった ふくろに、1から番号を付ける
      function area(k) {
        if (k === 'box') return [6, 40, 136, 130]; if (k === 'slot') return [158, 253, 266, 118]; var t = k === 'bags', l = t ? ot : oo, a = 999, b = 999, c = 0, d = 0, r = t ? 27 : 17; for (var n = 0; n < (t ? nt() : B.st.o); n++) if (l.indexOf(n) < 0) { var p = (t ? bagAt : candyAt)(n); a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return c ? [a - r, b - r, c - a + 2 * r, d - b + 2 * r] : null;
      }
      B.lit = function () { B.over.innerHTML = ''; Array.prototype.forEach.call(arguments, function (k) { var a = area(k); if (a) mk('rect', { 'class': 'lit', x: a[0], y: a[1], width: a[2], height: a[3], rx: 10 }, B.over); }); };
      B.tap = function (o) { B.hot.innerHTML = ''; Object.keys(o || {}).forEach(function (k) { var x = { box: [0, 0, 148, 220], bags: [152, 0, 276, 220], loose: [0, 224, 148, 150] }[k]; mk('rect', { 'class': 'hit', 'data-tap': k, x: x[0], y: x[1], width: x[2], height: x[3] }, B.hot).addEventListener('click', o[k]); }); };
      return B;
    }
    function start(a, b) { cur = ty = null; return { h: 1, t: Math.floor(a / 10) % 10, o: a % 10, gt: b ? Math.floor(b / 10) : 0, go: b ? b % 10 : 0 }; }

    // ---- いっしょに ----
    function open(no) { return X.nudge(no, Promise.race([X.ends, new Promise(function (ok) { B.tap({ box: function () { B.tap(); X.hush(); S('put'); B.lit(); B.move({ bh: 1 }); B.ask('t'); ok(); } }); })]), [[0, function () { B.lit('box'); }]]); }
    function give(k, n, no) {
      var u = 'こ', f = k === 'bags' ? 'kt' : 'ko'; return X.nudge(no, Promise.race([X.ends, new Promise(function (ok) { var o = {}; o[k] = function (e) { if (B.st[f] >= n) return; B.lit(); B.ask(k === 'bags' ? 't' : 'o'); B.give(k, e); var i = B.st[f]; if (i >= n) B.tap(); say('n' + i, 0, i + u + ' わたしました。' + (i < n ? 'あと ' + (n - i) + u + '。' : '')).then(function () { if (i >= n) { B.move(k === 'bags' ? { pk: 1 } : { pko: 1 }); ok(); } }); }; B.tap(o); })]), [[0, function () { B.lit(k); }]]);
    }
    function ko(x) { return x + 'こ'; } function uniq(x, i, l) { return l.indexOf(x) === i; } function up(x, y) { return x - y; }
    async function guide(p, a, b) {
      var T = Math.floor(a / 10) % 10, O = a % 10, t = Math.floor(b / 10), o = b % 10, M = T + 10, L = M - t, z = a - b, miss = 0; B.set(start(a)); eq(a, b); X.repeat();
      async function part(q) { if (!gone() && !await q) miss++; return gone(); }
      async function line(no, cue, ms) { await tell(no, cue); if (!gone()) await wait(ms || 500); return gone(); }
      function lit() { var l = arguments; return function () { B.lit.apply(B, l); }; }
      if (await line(p + '1', [[0, lit('box', 'bags', 'loose')]])) return;
      if (await line(p + '2', [[0, lit('box')]])) return;
      if (await line('x2', [[0, lit('box')]])) return;
      if (await line(p + '2b', [[0, lit('bags')]])) return;
      if (await line(p + '2c', [[0, lit('loose')]], 700)) return; B.lit();
      if (await line(p + '3', [[.4, function () { B.move({ gn: b }); }]])) return;
      var show = function () { B.move({ gt: t, go: o }); B.lit('slot'); };
      if (await part(X.ask(p + '3b', [o, t, b].map(ko), ko(t), p + '3y', function () { return tell(p + '3n', [[.3, show]]); }))) return; show(); await wait(500); B.lit();
      say(p + '4', [[0, lit('loose')]]); await give('loose', o, p + '4'); if (gone()) return; await wait(500); B.ask(); if (await line(p + '5', [[0, lit('loose')], [.55, function () { B.move({ w: String(O - o) }); }]], 900)) return; B.lit();
      if (await part(X.ask(p + '6', ['⭕ わたせる', '❌ わたせない'], '❌ わたせない', p + '6y', function () { return tell(p + '6n', [[0, lit('slot')], [.38, lit('bags')], [.7, lit('bags', 'slot')]]); }, [[0, lit('bags')]]))) return;
      if (await line('x3', [[0, lit('box')]])) return;
      say('x4', [[.2, function () { if (!B.st.bh) B.lit('box'); }]]); await open('x4'); if (gone()) return; await wait(900);
      if (await part(X.ask('x5', [T, 10, M].map(ko), ko(M), p + '7y', function () { B.ask(); return tell(p + '7n'); }, [[.3, lit('bags')]]))) return;
      if (await line('x6', [[0, lit('box')], [.45, function () { B.move({ c: 1, hl: 'h' }); }]], 900)) return;   // 絵で した事を、筆算に書く
      if (await line('x7', [[0, lit('bags')], [.5, function () { B.move({ c: 2, hl: 't' }); }]], 1100)) return; B.lit(); B.move({ hl: '' });
      say(p + '8', [[.1, function () { if (!B.st.kt) B.lit('bags'); }]]); await give('bags', t, p + '8'); if (gone()) return; await wait(700);
      if (await part(X.ask('x9', [t, L, M].filter(uniq).sort(up).map(ko), ko(L), p + '9y', async function () { B.lit(); await tell('x7n'); for (var k = 1; k <= L && !gone(); k++) { B.count(k); await tell('n' + k, 0, ko(k)); await wait(160); } }, [[.3, lit('bags')]]))) return; B.count(0);
      if (await line(p + '9b', [[0, lit('bags')], [.4, function () { B.move({ w: L + String(O - o) }); }]], 900)) return; B.lit(); B.move({ hl: 'H' }); B.ask('h');
      if (await part(X.ask('x10', ['1', 'なにも かかない'], 'なにも かかない', 'x10y', function () { B.ask(); return tell('x10n', [[0, lit('box')]]); }))) return; B.move({ hl: '' });
      if (await line(p + '0', 0, 700)) return; return miss;
    }

    // ---- じぶんで ---- ばらは いつも たりる。ふくろだけ たりない
    function make(i, used) { var a, b, n = 0; do { var t = X.rg(1, 4), o = X.rg(2, 9), u = X.rg(t + 1, 9), v = X.rg(1, o - 1); a = 100 + t * 10 + o; b = u * 10 + v; } while (n++ < 80 && (Math.abs(u - t) === 10 + t - u || used.some(function (x) { return x[0] === a || x[0] - x[1] === a - b || x[1] === b; }) || X.L.two.some(function (x) { return x[1] === b || x[0] === a; }))); used.push([a, b]); return [a, b]; }
    function free() {
      var o = {}; if (!B.st.bh) o.box = function () { S('put'); B.move({ bh: 1, c: 2 }); B.ask('hto'); free(); };
      o.bags = function (e) { if (B.st.kt < B.st.gt && B.st.kt < B.st.t + (B.st.bh ? 10 : 0)) { S('put'); B.ask('hto'); B.give('bags', e); } }; o.loose = function (e) { if (B.st.ko < B.st.go) { S('put'); B.ask('hto'); B.give('loose', e); } }; B.tap(o);
    }
    // まちがえた時の見せ直し。百を消し忘れた（100多い）／十で 大きい方から小さい方を ひいた を見分けて、その所を言う
    function demo(a, b, v) {
      B.tap(); var s0 = start(a, b), T = s0.t, t = s0.gt, o = s0.go, r = s0.o - o, L = T + 10 - t, l = [], s1 = Object.assign({}, s0, { ko: o, pko: 1 }), s2 = Object.assign({}, s1, { w: String(r) }), sa = Object.assign({}, s2, { bh: 1 }), s3 = Object.assign({}, sa, { c: 2 }), s4 = Object.assign({}, s3, { kt: t, pk: 1 }), lit = function () { var x = arguments; return function () { B.lit.apply(B, x); }; };
      l.push([v === a - b + 100 ? 'm1' : Math.floor(v / 10) % 10 === Math.abs(T - t) ? 'm2' : 'm0', s0, []], ['e1', s0, [[0, lit('loose')], [.6, function () { B.lit(); B.move({ ko: o }); }]]], ['e2', s1, [[0, lit('loose')], [.6, function () { B.move({ w: String(r) }); }]]], ['e3', s2, [[0, lit('slot')], [.35, lit('bags')]]], ['e4', s2, [[0, lit('box')], [.4, function () { B.lit(); B.move({ bh: 1 }); }], [.7, lit('bags')]]], ['e5', sa, [[.4, function () { B.move({ c: 1, hl: 'h' }); }]]], ['e5b', Object.assign({}, sa, { c: 1 }), [[.4, function () { B.move({ c: 2, hl: 't' }); }]]], ['e6', s3, [[0, lit('bags')]]]);
      for (var k = 1; k <= t; k++) l.push(out(k)); l.push(['x7n', s4, [[0, lit('bags')]]]); for (k = 1; k <= L; k++) l.push(cnt(k));
      function out(k) { return ['n' + k, Object.assign({}, s3, { kt: k - 1 }), [[0, function () { B.move({ kt: k }); }]], k + 'こ わたしました。']; } function cnt(k) { return ['n' + k, s4, [[0, function () { B.count(k); }]], 'のこりは、' + k + 'こ']; }
      l.push(['e7', s4, [[0, lit('bags')], [.6, function () { B.move({ w: L + String(r) }); }]]], ['e8', Object.assign({}, s4, { w: L + String(r) }), []]); return l;
    }
    return { board: board, eq: eq, start: start, guide: guide, make: make, free: free, demo: demo, max: 3, again: function (help) { B.st.w = ''; if (!help) B.st.c = 0; } };
  };
})(window);
