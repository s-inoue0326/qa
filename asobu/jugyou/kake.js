// 授業「かけ算の ひっ算」（3けた×1けた、くり上がりが2回）の中身：絵・式（筆算）・いっしょに解く順番・自分で解く数・見せ直し。流れと声は jugyou.js
// 決まり（README「短い授業」）：はこ（100こ）・ふくろ（10こ）・ばら は2本目と同じ。1つの新しい事は「かけた あとに、ふえた かずを たす」だけ。人の数だけ同じ段がならび、10こ あつまるたびに1つ上の入れ物につめる（＝くり上がり）。ふえた物は、いつも赤い色で、段の上に置く
(function (root) {
  'use strict';
  var CSS = '.jge.mul .st{grid-column:1/5;justify-self:center;font-size:.5em;line-height:1.5;min-height:1.5em;color:#2b2340;white-space:nowrap;font-style:normal}.jge.mul .st b{all:unset;color:#c2185b}.kake .jgb:not(.big){flex-direction:row}.kake .jgb:not(.big) svg{flex:1;min-width:0;height:100%}.jgb.big .jge.mul{font-size:min(11vmin,64px)}.kake .jgw{left:8px;transform:none;bottom:6px}.jgb.big .jge.mul .st:empty{display:none}@media(orientation:landscape) and (max-height:620px){.kake .jgq{gap:8px}.kake .jgq button{min-width:58px;padding:4px 8px}}'
    + '.kk .bx{fill:#e9f5dc;stroke:#1f7a3d;stroke-width:4}.kk .bt{fill:none;stroke:#1f7a3d;stroke-width:2.5}.kk .pg path{fill:#ffe3c2;stroke:#b34700;stroke-width:4}.kk .pg text{font-size:50px;fill:#b34700;text-anchor:middle}.kk .bt+text{font-size:52px;fill:#1f7a3d;stroke:none}.kk .pg text{stroke:none}.kk .nw path,.kk .nw .bx{stroke:#c2185b;stroke-width:7}.kk .nw .bt{stroke:#c2185b}.kk .gone{opacity:0}.kk .rw{stroke:#dfe6ec;stroke-width:2}.kk .tr{fill:#fdeef4}.kk text.nt{fill:#c2185b;font-size:16px}.kk .pn{font-size:19px}.jge.mul .up.in{min-width:1.7em;height:1.6em;line-height:1.5em;box-sizing:border-box;border:2px dashed #c98aa4;border-radius:6px;text-align:center;cursor:pointer}.jge.mul .up.now{background:#fff3bf;border:3px solid #ff8a1f}'
    + '@media(max-width:560px) and (orientation:portrait){.kake .jgb:not(.big) .jge.mul{font-size:23px;padding:2px 2px 2px 6px}}@media(orientation:landscape) and (min-height:621px){.jge.mul{font-size:6.2vmin}}@media(orientation:landscape) and (max-height:620px){.jge.mul{font-size:min(6.6vh,28px);padding:2px 4px}.jgb.big .jge.mul{font-size:min(12vh,52px)}}';
  var BAG = 'M-12-41h24l-5 12q35 2 35 24v34q0 12-12 12h-60q-12 0-12-12v-34q0-22 35-24z', NS = 'http://www.w3.org/2000/svg', TOP = 92;
  root.Jugyou.KIT.kake = function (X) {
    if (!document.getElementById('jgkake')) { var c = document.createElement('style'); c.id = 'jgkake'; c.textContent = X.COL + CSS; document.head.appendChild(c); }
    var $ = X.$, tell = X.tell, say = X.say, wait = X.wait, gone = X.gone, S = X.S, B = null, cur = null, pd = null;   // cur＝今の式 [a, b]、pd＝自分で書いている途中の ます（pad）

    // ---- 筆算 ---- B.st.c1・c2＝十・百の上に小さく書いた くり上がり、st.w＝書いた答え、st.k＝下の小さい式、st.hl＝今 書いた所（t・h）
    function eq(a, b, z, typing) {
      cur = [a, b]; if (!typing) pd = null; var e = $('.jge'), st = B.st || {}, P = pd && pd.v, v = z != null ? String(z) : typing ? '' : st.w || '', k = ['h', 't', 'o'], w = P ? k.map(function (c) { return P[c]; }) : ('   ' + v).slice(-3).split(''), A = String(a), now = P && pd.now();
      var up = function (x, h, c) { return '<i class="up' + (st.hl === h ? ' hl' : '') + (P ? ' in' : '') + (now === c ? ' now' : '') + '"' + (P ? ' data-k="' + c + '"' : '') + '>' + (P ? P[c] : x || '') + '</i>'; };
      e.classList.add('col', 'mul'); e.dataset.q = a + ' × ' + b; e.dataset.w = w.join('').trim();
      e.innerHTML = '<i></i>' + up(st.c2, 'h', 'c2') + up(st.c1, 't', 'c1') + '<i class="up"></i><i></i>' + k.map(function (c, i) { return '<i class="' + c + '">' + A[i] + '</i>'; }).join('') + '<i>×</i><i></i><i></i><i>' + b + '</i><hr><i></i>' + k.map(function (c, i) { return '<u class="' + c + (now === c ? ' now' : '') + '">' + w[i].trim() + '</u>'; }).join('') + '<i class="st">' + (typing ? '' : st.k || '') + '</i>';
    }
    // 自分で書く ます。一のくらいから、書く順に1つずつ光る。all＝くり上がりの小さい ますも順に入れる。数字だけの時は順に入れず、さわれば書ける。小さい ますに書いた数は、正しいかを見ない（答えだけを見る）
    function pad(all) {
      var L = all ? ['o', 'c1', 't', 'c2', 'h'] : ['o', 't', 'h'], v = { o: '', c1: '', t: '', c2: '', h: '' }, i = 0, one = '', said = false, back = [];
      function draw() { eq(cur[0], cur[1], null, 1); }
      pd = { v: v, now: function () { return one || L[i]; }, val: function () { return v.o === '' ? '' : v.h + v.t + v.o; }, add: function (n) {
        if (n === 'x') { var k = back.pop(); if (k) { v[k] = ''; if (L.indexOf(k) >= 0) i = L.indexOf(k); } one = ''; return draw(); }
        var c = pd.now(); if (!c) return; v[c] = String(n); back = back.filter(function (x) { return x !== c; }).concat(c); if (one) one = ''; else i++; draw(); if (L[i] === 'c1' && !said) { said = true; say('s1'); }
      } };
      $('.jge').onclick = function (e) { var k = e.target.dataset && e.target.dataset.k; if (!pd || !k || $('.jgp [data-n]:disabled')) return; S('tap'); if (L.indexOf(k) < 0) one = one === k ? '' : k; else if (L.indexOf(k) < i) one = k; draw(); };
      draw(); return pd;
    }
    // 下の小さい式。「3 × 4 ＝ 12」、くり上がりを たす時は「12 ＋ 3 ＝ 15」
    function mul(x, b, z) { return x + ' × ' + b + ' ＝ ' + (z == null ? '？' : z); } function plus(x, n, z) { return x + ' ＋ <b>' + n + '</b> ＝ ' + (z == null ? '？' : z); }

    // ---- 絵 ---- st＝{ h・t・o: 1人ぶん, b: 人の数, p1: ばらを ふくろに つめた数, p2: ふくろを はこに つめた数, kn: 数を字で出してよい所（h・t・o）, st・sh: ふえた分も たして1つの数で言う, c1・c2・w・k・hl: 筆算 }
    function board(svg) {
      var C = [], G = [], H = [], q = ''; B = { st: null, next: '' };
      function mk(n, a, p, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; (p || svg).appendChild(e); return e; }
      function row(r) { return TOP + (366 - TOP) / B.st.b * (r + .5); }
      function loose(n) { var r = Math.floor(n / B.st.o), i = n % B.st.o; return [266 + i * 19, row(r), .82]; }
      function bag(n) { var m = B.st.t * B.st.b; return n < m ? [126 + n % B.st.t * Math.min(30, 104 / Math.max(1, B.st.t - 1)), row(Math.floor(n / B.st.t)), .28] : [126 + (n - m) * 26, 61, .28]; }
      function crate(n) { var m = B.st.h * B.st.b; return n < m ? [63, row(Math.floor(n / B.st.h)), .5] : [28 + (n - m) * Math.min(46, 50 / Math.max(1, B.st.p2 - 1)), 61, .38]; }
      function head() { var s = B.st, hide = function (k) { return q.indexOf(k) >= 0 || s.kn.indexOf(k) < 0; }, put = function (k, l, n, add, sum) { B.tx[k].textContent = l + ' ' + (hide(k) ? '？' : add && !sum ? n + '＋' + add : n + add + 'こ'); }; put('o', 'ばら', s.o * s.b - 10 * s.p1, 0, 1); put('t', 'ふくろ', s.t * s.b - 10 * s.p2, s.p1, s.st || s.p2); put('h', 'はこ', s.h * s.b, s.p2, s.sh); B.nt.textContent = s.p1 || s.p2 ? '← ふえた' : ''; B.tr.style.opacity = s.p1 || s.p2 ? 1 : 0; }
      B.ask = function (k) { q = k || ''; if (!q && B.next) { B.next.split(' ').forEach(function (n) { if (n.length === 1) B.st.kn += n; else B.st[n] = 1; }); B.next = ''; } head(); }; B.asked = function () { return q; }; B.count = function () {};
      B.set = function (st) {
        B.st = Object.assign({ p1: 0, p2: 0, kn: '', st: 0, sh: 0, c1: 0, c2: 0, w: '', k: '', hl: '' }, st); q = ''; B.next = ''; C = []; G = []; H = []; svg.setAttribute('viewBox', '0 0 432 372'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); svg.classList.add('kk'); svg.innerHTML = '';
        B.tr = mk('rect', { 'class': 'tr', x: 2, y: 36, width: 326, height: 50, rx: 8 }); mk('path', { d: 'M106 6V368M250 6V34M250 88V368', stroke: '#c9d3dc', 'stroke-width': 3 }); for (var r = 0; r < B.st.b; r++) mk('path', { 'class': 'rw', d: 'M4 ' + (TOP + (366 - TOP) / B.st.b * r) + 'H428' }), mk('text', { 'class': 'pn', x: 3, y: row(r) + 7 }, svg, '🧒');
        B.tx = { h: mk('text', { 'class': 'h', x: 8, y: 27, 'font-size': 20 }), t: mk('text', { 'class': 't', x: 112, y: 27, 'font-size': 20 }), o: mk('text', { 'class': 'o', x: 262, y: 27, 'font-size': 20 }) }; B.nt = mk('text', { 'class': 'nt', x: 254, y: 67 });
        var i, g; for (i = 0; i < B.st.h * B.st.b + 3; i++) { g = mk('g', {}); mk('rect', { 'class': 'bx', x: -60, y: -46, width: 120, height: 92, rx: 6 }, g); mk('path', { 'class': 'bt', d: 'M-60-26H60M-60 26H60' }, g); mk('text', { 'class': 'h mid', y: 18 }, g, '100'); H.push(g); }
        for (i = 0; i < B.st.t * B.st.b + 6; i++) { g = mk('g', {}); mk('path', { 'class': 'bg', d: BAG }, g); mk('text', { y: 34 }, g, '10'); G.push(g); }
        for (i = 0; i < B.st.o * B.st.b; i++) { g = mk('g', {}); mk('path', { d: 'M-9 0l-6-6v12zM9 0l6-6v12z' }, g); mk('circle', { r: 11 }, g); C.push(g); } B.over = mk('g', {}); B.hot = mk('g', {}); B.move();
      };
      function put(g, p, k) { g.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(' + p[2] + ')'; g.setAttribute('class', k); }
      B.move = function (d) {
        var s = Object.assign(B.st, d || {}), m = s.t * s.b, n = s.h * s.b;   // つめた ばらは、その ふくろの所へ行って消える。まだ無い ふくろ・はこは見えない
        C.forEach(function (g, i) { var k = Math.floor(i / 10), x = k < s.p1; put(g, x ? bag(m + k) : loose(i), 'cu' + (x ? ' gone' : '')); });
        G.forEach(function (g, i) { var k = Math.floor(i / 10), x = k < s.p2, no = i >= m + s.p1; put(g, x ? crate(n + k) : bag(i), 'cu pg' + (i >= m ? ' nw' : '') + (x || no ? ' gone' : '')); });
        H.forEach(function (g, i) { put(g, crate(i), 'cu' + (i >= n ? ' nw' : '') + (i >= n + s.p2 ? ' gone' : '')); }); head(); if (d && cur) eq(cur[0], cur[1], null, pd ? 1 : 0);
      };
      function area(k) { return { h: [1, TOP, 102, 274], t: [108, TOP, 140, 274], o: [252, TOP, 176, 274], nh: [4, 38, 98, 48], nt: [108, 38, 140, 48], row: [4, TOP, 424, 274 / B.st.b] }[k]; }
      B.lit = function () { B.over.innerHTML = ''; Array.prototype.forEach.call(arguments, function (k) { var a = area(k); mk('rect', { 'class': 'lit', x: a[0], y: a[1], width: a[2], height: a[3], rx: 10 }, B.over); }); };
      B.tap = function (o) { B.hot.innerHTML = ''; Object.keys(o || {}).forEach(function (k) { var x = { bags: [108, 0, 141, 370], loose: [251, 0, 180, 370] }[k]; mk('rect', { 'class': 'hit', 'data-tap': k, x: x[0], y: x[1], width: x[2], height: x[3] }, B.hot).addEventListener('click', o[k]); }); };
      return B;
    }
    function start(a, b) { cur = pd = null; return { h: Math.floor(a / 100), t: Math.floor(a / 10) % 10, o: a % 10, b: b }; }

    // ---- いっしょに ----
    // さわるたびに、10こずつ つめる。n＝つめる回数
    function pack(k, n, no) {
      var f = k === 'bags' ? 'p2' : 'p1', u = k === 'bags' ? 'はこ' : 'ふくろ', a = k === 'bags' ? 't' : 'o'; say(no, [[0, function () { if (!B.st[f]) B.lit(a); }]]);
      return X.nudge(no, Promise.race([X.ends, new Promise(function (ok) { var o = {}; o[k] = function () { if (B.st[f] >= n) return; S('put'); B.lit(k === 'bags' ? 'nh' : 'nt'); var d = {}, i = d[f] = B.st[f] + 1; B.move(d); if (i >= n) B.tap(); say('n' + i, 0, u + 'が ' + i + 'こ できました。' + (i < n ? 'もう いちど さわってください。' : '')).then(function () { if (i >= n) ok(); }); }; B.tap(o); })]), [[0, function () { B.lit(a); }]]);
    }
    function ko(x) { return x + 'こ'; } function uniq(x, i, l) { return l.indexOf(x) === i; } function up(x, y) { return x - y; }
    async function guide(p, a, b) {
      var s0 = start(a, b), h = s0.h, t = s0.t, o = s0.o, P = o * b, c = Math.floor(P / 10), r = P % 10, Q = t * b, U = Q + c, d = Math.floor(U / 10), v = U % 10, R0 = h * b, V = R0 + d, miss = 0; B.set(s0); eq(a, b); X.repeat();
      async function part(q) { if (!gone() && !await q) miss++; return gone(); }
      async function line(no, cue, ms) { await tell(no, cue); if (!gone()) await wait(ms || 500); return gone(); }
      function lit() { var l = arguments; return function () { B.lit.apply(B, l); }; } function mv(x) { return function () { B.move(x); }; }
      function ask(k, next, no, list, right, yes, why, cue) { var k0 = B.st.k, tries = 0; B.ask(k); B.next = next; return part(X.ask(no, list.filter(uniq).sort(up).map(ko), ko(right), yes, async function () { await why(tries++); await wait(1200); if (!gone()) B.move({ k: k0 }); }, cue)); }   // 聞き直す時は、下の式の答えも「？」にもどす
      if (await line(p + '1')) return;
      if (await line(p + '2', [[0, lit('row')]])) return;
      if (await line('x2', [[0, lit('h')], [.5, lit('t')]])) return;
      if (await line(p + '2b', [[0, lit('row')]], 700)) return; B.lit();
      if (await line('x3', [[.5, lit('o')]])) return;
      // 一のくらい
      B.move({ k: mul(o, b) }); if (await ask('o', 'o', p + '3', [P - o, P, P + o], P, p + '3y', function () { return tell(p + '3n', [[0, lit('row')], [.35, lit('o')], [.75, mv({ k: mul(o, b, P) })]]); }, [[0, lit('o')]])) return; B.move({ k: mul(o, b, P) });
      if (await line('x4', [[0, lit('o')]])) return; await pack('loose', c, 'x5'); if (gone()) return; await wait(800);
      if (await line(p + '5', [[0, lit('nt')], [.55, lit('o')]])) return; B.lit();
      if (await line(p + '5b', [[.4, function () { B.move({ w: String(r) }); }]], 700)) return;
      if (await line(p + '5c', [[0, lit('nt')], [.45, function () { B.move({ c1: c, hl: 't' }); }]], 1100)) return; B.lit(); B.move({ hl: '', k: mul(t, b) });
      // 十のくらい。まず かけて、つぎに ふえた分を たす（ここが この授業の要）
      if (await ask('t', 't', p + '6', [t + b, Q, Q + b], Q, p + '6y', function () { return tell(p + '6n', [[0, lit('row')], [.35, lit('t')], [.75, mv({ k: mul(t, b, Q) })]]); }, [[0, lit('t')]])) return; B.move({ k: mul(t, b, Q) }); await wait(600); if (gone()) return;
      B.move({ k: plus(Q, c) }); if (await ask('t', 'st', 'x7', [Q, Q + 1, U], U, p + '7y', function (n) { return n ? tell(p + '7n', [[0, lit('t')], [.25, lit('t', 'nt')], [.7, mv({ k: plus(Q, c, U) })]]) : tell(p + '7h', [[0, lit('t')], [.5, lit('nt')]]); }, [[0, lit('t', 'nt')]])) return; B.move({ st: 1, k: plus(Q, c, U) }); await wait(600); if (gone()) return;
      if (await line('x8', [[0, lit('t', 'nt')]])) return; await pack('bags', d, 'x8b'); if (gone()) return; await wait(800);
      if (await line(p + '8', [[0, lit('nh')], [.55, lit('t', 'nt')]])) return; B.lit();
      if (await line(p + '8b', [[.4, function () { B.move({ w: v + String(r) }); }]], 700)) return;
      if (await line(p + '8c', [[0, lit('nh')], [.45, function () { B.move({ c2: d, hl: 'h' }); }]], 1100)) return; B.lit(); B.move({ hl: '', k: mul(h, b) });
      // 百のくらい
      if (await line(p + '9', [[0, lit('h')], [.7, function () { B.move({ kn: 'oth', k: mul(h, b, R0) }); }]], 700)) return; B.move({ k: plus(R0, d) });
      if (await ask('h', 'sh', 'x9', [R0, V, V + 1], V, p + '9y', function (n) { return n ? tell(p + '9n', [[0, lit('h')], [.25, lit('h', 'nh')], [.7, mv({ k: plus(R0, d, V) })]]) : tell(p + '9h', [[0, lit('h')], [.5, lit('nh')]]); }, [[0, lit('h', 'nh')]])) return; B.move({ sh: 1, k: plus(R0, d, V) });
      if (await line(p + '9b', [[.4, function () { B.move({ w: String(a * b) }); }]], 700)) return; B.move({ k: '' }); if (await line(p + '0', 0, 700)) return; return miss;
    }

    // ---- じぶんで ---- どの問題も、くり上がりが2回・答えは3けた。答えに0は入れない。かける数と同じ数字は入れない（どの位の話か分かるように）
    function make(i, used) {
      var a, b, n = 0, ok; do { var t = X.rg(2, 4 + (i > 0) + (i > 1)), o = X.rg(3, i ? 9 : 8); b = X.rg(i === 2 ? 4 : 3, i === 0 ? 4 : i === 1 ? 5 : 6); a = 100 + t * 10 + o; var c = Math.floor(o * b / 10), u = t * b + c; ok = c > 0 && u > 9 && a * b < 1000 && o * b % 10 > 0 && u % 10 > 0 && String(a).indexOf(b) < 0 && !used.concat(X.L.two).some(function (x) { return x[0] === a || x[0] * x[1] === a * b; }); } while (n++ < 300 && !ok); used.push([a, b]); return [a, b];
    }
    function free() {
      B.tap({ loose: function () { if (B.st.o * B.st.b - 10 * B.st.p1 > 9) { S('put'); B.move({ p1: B.st.p1 + 1 }); } }, bags: function () { if (B.st.t * B.st.b + B.st.p1 - 10 * B.st.p2 > 9 && B.st.o * B.st.b - 10 * B.st.p1 < 10) { S('put'); B.move({ p2: B.st.p2 + 1 }); } } });   // ふくろを つめるのは、ばらを つめ終わってから
    }
    // まちがえた時の見せ直し。ふえた数を たし忘れた答えかを見分けて、はじめの一言を変える
    function demo(a, b, v) {
      B.tap(); var s = start(a, b), P = s.o * b, c = Math.floor(P / 10), r = P % 10, Q = s.t * b, U = Q + c, d = Math.floor(U / 10), x = U % 10, R0 = s.h * b, lit = function () { var l = arguments; return function () { B.lit.apply(B, l); }; }, mv = function (z) { return function () { B.lit(); B.move(z); }; };
      var f1 = 100 * (R0 + Math.floor(Q / 10)) + Q % 10 * 10 + r, f2 = 100 * R0 + x * 10 + r, f3 = 100 * R0 + Q % 10 * 10 + r, A = function (o, n) { return Object.assign({}, o, n); };
      var s1 = A(s, { kn: 'o', k: mul(s.o, b, P) }), s2 = A(s1, { p1: c }), s3 = A(s2, { w: String(r), c1: c }), s4 = A(s3, { kn: 'ot', k: mul(s.t, b, Q) }), s5 = A(s4, { st: 1, k: plus(Q, c, U) }), s6 = A(s5, { p2: d }), s7 = A(s6, { w: x + String(r), c2: d }), s8 = A(s7, { kn: 'oth', sh: 1, k: mul(s.h, b, R0) + '　' + plus(R0, d, R0 + d) });
      return [[[f1, f2, f3].indexOf(v) >= 0 ? 'm1' : 'm0', s, []], ['e1', s, [[0, lit('o')], [.5, mv({ kn: 'o', k: mul(s.o, b, P) })]]], ['e2', s1, [[0, lit('o')], [.5, mv({ p1: c })]]], ['e3', s2, [[0, lit('o')], [.35, mv({ w: String(r) })], [.6, lit('nt')], [.8, function () { B.move({ c1: c, hl: 't' }); }]]], ['e4', s3, [[0, lit('t')], [.5, mv({ kn: 'ot', k: mul(s.t, b, Q) })]]], ['e5', s4, [[0, lit('t', 'nt')], [.6, function () { B.move({ st: 1, k: plus(Q, c, U) }); }]]], ['e6', s5, [[0, lit('t', 'nt')], [.5, mv({ p2: d })]]],
        ['e7', s6, [[0, lit('t', 'nt')], [.35, mv({ w: x + String(r) })], [.6, lit('nh')], [.8, function () { B.move({ c2: d, hl: 'h' }); }]]], ['e8', s7, [[0, lit('h')], [.4, function () { B.move({ kn: 'oth', k: mul(s.h, b, R0) }); }], [.65, function () { B.lit('h', 'nh'); B.move({ sh: 1, k: plus(R0, d, R0 + d) }); }]]], ['e9', s8, [[.3, mv({ w: String(a * b) })]]]];
    }
    return { board: board, eq: eq, start: start, guide: guide, make: make, free: free, demo: demo, max: 3, z: function (a, b) { return a * b; }, op: 'x', pad: pad, again: function (help) { var c = cur; B.set(start(c[0], c[1])); eq(c[0], c[1]); if (help === 2) free(); } };
  };
})(window);
