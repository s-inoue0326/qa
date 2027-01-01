// 授業「かけ算の ひっ算」（3けた×1けた、くり上がりが2回）の中身：絵・式（筆算）・いっしょに解く順番・自分で解く数・見せ直し。流れと声は jugyou.js
// 決まり（README「短い授業」）：はこ（100こ）・ふくろ（10こ）・ばら は2本目と同じ。1つの新しい事は「かけた あとに、ふえた かずを たす」だけ。書き方は本人の決めた形（2026-12-28。計算メモ memo_sasoi.js と同じ）：かけた答えも、くり上がりも、上の小さい ますに書いて、上でたす。横の「12＋3＝15」の式は出さない（ややこしい、実践的ではない）。人の数だけ同じ段がならび、10こ あつまるたびに1つ上の入れ物につめる（＝くり上がり）。ふえた物は、いつも赤い色で、段の上に置く
(function (root) {
  'use strict';
  var CSS = '.kake .jgb:not(.big){flex-direction:row}.kake .jgb:not(.big) svg{flex:1;min-width:0;height:100%}.jgb.big .jge.mul{font-size:min(11vmin,64px)}.kake .jgw{left:8px;transform:none;bottom:6px}@media(orientation:landscape) and (max-height:620px){.kake .jgq{gap:8px}.kake .jgq button{min-width:58px;padding:4px 8px}}'
    + '.kk .bx{fill:#e9f5dc;stroke:#1f7a3d;stroke-width:4}.kk .bt{fill:none;stroke:#1f7a3d;stroke-width:2.5}.kk .pg path{fill:#ffe3c2;stroke:#b34700;stroke-width:4}.kk .pg text{font-size:50px;fill:#b34700;text-anchor:middle}.kk .bt+text{font-size:52px;fill:#1f7a3d;stroke:none}.kk .pg text{stroke:none}.kk .nw path,.kk .nw .bx{stroke:#c2185b;stroke-width:7}.kk .nw .bt{stroke:#c2185b}.kk .gone{opacity:0}.kk .rw{stroke:#dfe6ec;stroke-width:2}.kk .tr{fill:#fdeef4}.kk text.nt{fill:#c2185b;font-size:16px}.kk .pn{font-size:19px}.jge.mul .up{font-size:.56em}.jge.mul .up.in{min-width:1.8em;height:1.6em;line-height:1.4em;margin-top:2px;box-sizing:border-box;border:2px dashed #e8901a;background:#fff;border-radius:6px;text-align:center}.jge.mul .up.m{color:#b34700}.jge.mul .up.hl{background:#ffd84d}.jge.mul .up.now{background:#fff3bf;border:3px solid #ff8a1f}'
    + '@media(max-width:560px) and (orientation:portrait){.jgb.big .jge.mul{font-size:min(9.5vmin,6.2vh)}.kake .jgw{font-size:13px;white-space:normal;width:98px;padding:4px 6px 8px}.kake .jgb:not(.big) .jge.mul{font-size:23px;padding:2px 2px 2px 6px}}@media(orientation:landscape) and (min-height:621px){.jge.mul{font-size:6.2vmin}}@media(orientation:landscape) and (max-height:620px){.jge.mul{font-size:min(6.6vh,28px);padding:2px 4px}.jgb.big .jge.mul{font-size:min(12vh,52px)}}';
  var BAG = 'M-12-41h24l-5 12q35 2 35 24v34q0 12-12 12h-60q-12 0-12-12v-34q0-22 35-24z', NS = 'http://www.w3.org/2000/svg', TOP = 92;
  root.Jugyou.KIT.kake = function (X) {
    if (!document.getElementById('jgkake')) { var c = document.createElement('style'); c.id = 'jgkake'; c.textContent = X.COL + CSS; document.head.appendChild(c); }
    var $ = X.$, tell = X.tell, say = X.say, wait = X.wait, gone = X.gone, S = X.S, B = null, cur = null, pd = null;   // cur＝今の式 [a, b]、pd＝自分で書いている途中の ます（pad）

    // ---- 筆算 ---- 上の小さい ますは、十と百のくらいの上に2段ずつ（計算メモ memo_sasoi.js の tiers と同じ形。本人の書きこみ 12-28）
    // c1＝十の上の下段（ばらから ふえた数）、m＝十の上の上段・d＝百の上の下段（十のくらいの かけ算の答え）、c2＝百の上の上段（十のくらいを たした時の くり上がり。この授業では使わないが、ますは いつも出す）。B.st に同じ名前で入れる。st.w＝書いた答え、st.hl＝今 見る所（c1 m d、かける数は xo xt xh）
    function eq(a, b, z, typing) {
      cur = [a, b]; if (!typing) pd = null; var e = $('.jge'), st = B.st || {}, P = pd && pd.v, v = z != null ? String(z) : typing ? '' : st.w || '', k = ['h', 't', 'o'], w = P ? k.map(function (c) { return P[c]; }) : ('   ' + v).slice(-3).split(''), A = String(a), now = P && pd.now(), H = typing ? '' : ' ' + (st.hl || '') + ' ';
      function up(c) { return '<i class="up in ' + c + (H.indexOf(' ' + c + ' ') >= 0 ? ' hl' : '') + (now === c ? ' now' : '') + '" data-k="' + c + '">' + (P ? P[c] : st[c] || '') + '</i>'; }
      e.classList.add('col', 'mul'); e.dataset.q = a + ' × ' + b; e.dataset.w = w.join('').trim(); var x = /x[oth]/.exec(H);
      e.innerHTML = '<i></i>' + up('c2') + up('m') + '<i></i><i></i>' + up('d') + up('c1') + '<i></i><i></i>' + k.map(function (c, i) { return '<i class="' + c + (x && x[0][1] === c ? ' hl' : '') + '">' + A[i] + '</i>'; }).join('') + '<i>×</i><i></i><i></i><i class="b' + (x ? ' hl' : '') + '">' + b + '</i><hr><i></i>' + k.map(function (c, i) { return '<u class="' + c + (now === c ? ' now' : '') + '">' + w[i].trim() + '</u>'; }).join('');
    }
    // 自分で書く ます。一のくらいから、書く順に1つずつ光る。all＝くり上がりの小さい ますも順に入れる。数字だけの時は順に入れず、さわれば書ける。小さい ますに書いた数は、正しいかを見ない（答えだけを見る）
    function pad(all) {
      var L = all ? ['o', 'c1', 'd', 'm', 't', 'h'] : ['o', 't', 'h'], v = { o: '', c1: '', d: '', m: '', c2: '', t: '', h: '' }, i = 0, one = '', said = {}, SAY = { c1: 's1', d: 's2', t: 's3', h: 's4' }, back = [];
      function draw() { eq(cur[0], cur[1], null, 1); }
      pd = { v: v, now: function () { return one || L[i]; }, val: function () { return v.o && v.t && v.h ? v.h + v.t + v.o : ''; }, add: function (n) {
        if (n === 'x') { var k = back.pop(); if (k) { v[k] = ''; if (L.indexOf(k) >= 0) i = L.indexOf(k); } one = ''; return draw(); }
        var c = pd.now(); if (!c) return; v[c] = String(n); back = back.filter(function (x) { return x !== c; }).concat(c); if (one) one = ''; else i++; draw(); var q = all && SAY[L[i]]; if (q && !said[q]) { said[q] = 1; say(q); }
      } };
      $('.jge').onclick = function (e) { var k = e.target.dataset && e.target.dataset.k; if (!pd || !k || $('.jgp [data-n]:disabled')) return; S('tap'); if (L.indexOf(k) < 0) one = one === k ? '' : k; else if (L.indexOf(k) < i) one = k; draw(); };
      draw(); return pd;
    }

    // ---- 絵 ---- st＝{ h・t・o: 1人ぶん, b: 人の数, p1: ばらを ふくろに つめた数, p2: ふくろを はこに つめた数, kn: 数を字で出してよい所（h・t・o）, st・sh: ふえた分も たした数で言う, c1・m・d・w・hl: 筆算 }
    function board(svg) {
      var C = [], G = [], H = [], q = ''; B = { st: null, next: '' };
      function mk(n, a, p, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; (p || svg).appendChild(e); return e; }
      function row(r) { return TOP + (366 - TOP) / B.st.b * (r + .5); }
      function loose(n) { var r = Math.floor(n / B.st.o), i = n % B.st.o; return B.st.o > 6 ? [266 + i * 19.4, row(r), .64] : [269 + i * 28, row(r), .82]; }
      function bag(n) { var m = B.st.t * B.st.b; return n < m ? [126 + n % B.st.t * Math.min(30, 104 / Math.max(1, B.st.t - 1)), row(Math.floor(n / B.st.t)), B.st.t > 5 ? .23 : .28] : [126 + (n - m) * 26, 61, .28]; }
      function crate(n) { var m = B.st.h * B.st.b; return n < m ? [63, row(Math.floor(n / B.st.h)), .5] : [28 + (n - m) * Math.min(46, 50 / Math.max(1, B.st.p2 - 1)), 61, .38]; }
      function head() { var s = B.st, hide = function (k) { return q.indexOf(k) >= 0 || s.kn.indexOf(k) < 0; }, put = function (k, l, n, add, sum) { B.tx[k].textContent = l + ' ' + (hide(k) ? '？' : (sum ? n + add : n) + 'こ'); }; put('o', 'ばら', s.o * s.b - 10 * s.p1, 0, 1); put('t', 'ふくろ', s.t * s.b - 10 * s.p2, s.p1, s.st); put('h', 'はこ', s.h * s.b, s.p2, s.sh); B.nt.textContent = s.p1 || s.p2 ? '← ふえた' : ''; B.tr.style.opacity = s.p1 || s.p2 ? 1 : 0; }
      B.ask = function (k) { q = k || ''; if (!q && B.next) { B.next.split(' ').forEach(function (n) { if (n.length === 1) B.st.kn += n; else B.st[n] = 1; }); B.next = ''; } head(); }; B.asked = function () { return q; }; B.count = function () {};
      B.set = function (st) {
        B.st = Object.assign({ p1: 0, p2: 0, kn: '', st: 0, sh: 0, c1: 0, m: 0, d: 0, c2: 0, w: '', hl: '' }, st); q = ''; B.next = ''; C = []; G = []; H = []; svg.setAttribute('viewBox', '0 0 432 372'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); svg.classList.add('kk'); svg.innerHTML = '';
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
      var f = k === 'bags' ? 'p2' : 'p1', a = k === 'bags' ? 't' : 'o'; say(no, [[0, function () { if (!B.st[f]) B.lit(a); }]]);
      return X.nudge(no, Promise.race([X.ends, new Promise(function (ok) { var o = {}; o[k] = function () { if (B.st[f] >= n) return; S('put'); B.lit(k === 'bags' ? 'nh' : 'nt'); var d = {}, i = d[f] = B.st[f] + 1; B.move(d); if (i >= n) B.tap(); say((k === 'bags' ? 'h' : 'p') + i + (i < n ? 'm' : '')).then(function () { if (i >= n) ok(); }); }; B.tap(o); root.JGte(B.hot, k === 'bags' ? 150 : 310, 260); })]), [[0, function () { B.lit(a); }]]);
    }
    function ko(x) { return x + 'こ'; } function uniq(x, i, l) { return l.indexOf(x) === i; } function up(x, y) { return x - y; }
    async function guide(p, a, b) {
      var s0 = start(a, b), h = s0.h, t = s0.t, o = s0.o, P = o * b, c = Math.floor(P / 10), r = P % 10, Q = t * b, d = Math.floor(Q / 10), m = Q % 10, U = m + c, R0 = h * b, V = R0 + d, miss = 0; B.set(s0); eq(a, b); X.repeat();
      async function part(q) { if (!gone() && !await q) miss++; return gone(); }
      async function line(no, cue, ms) { await tell(no, cue); if (!gone()) await wait(ms || 500); return gone(); }
      function lit() { var l = arguments; return function () { B.lit.apply(B, l); }; } function mv(x) { return function () { B.move(x); }; }
      function ask(k, next, no, list, right, yes, why, cue) { var n = 0; B.ask(k); B.next = next; return part(X.ask(no, list.filter(uniq).sort(up).map(ko), ko(right), yes, async function () { await why(n++); await wait(1200); }, cue)); }
      if (await line(p + '1')) return;
      if (await line(p + '2', [[0, lit('row')]])) return;
      if (await line('x2', [[0, lit('h')], [.5, lit('t')]])) return;
      if (await line(p + '2b', [[0, lit('row')]], 700)) return; B.lit();
      if (await line('x3', [[.5, lit('o')]])) return;
      // 一のくらい
      B.move({ hl: 'xo' }); if (await ask('o', 'o', p + '3', [P - o, P, P + o], P, p + '3y', function () { return tell(p + '3n', [[0, lit('row')], [.35, lit('o')]]); }, [[0, lit('o')]])) return; B.move({ hl: '' });
      if (await line('x4', [[0, lit('o')]])) return; await pack('loose', c, 'x5'); if (gone()) return; await wait(800);
      if (await line(p + '5', [[0, lit('nt')], [.55, lit('o')]])) return; B.lit();
      if (await line(p + '5b', [[.4, mv({ w: String(r) })]], 700)) return;
      if (await line(p + '5c', [[0, lit('nt')], [.45, mv({ c1: c, hl: 'c1' })]], 1100)) return; B.lit(); B.move({ hl: 'xt' });
      // 十のくらい。かけた答えも、10こずつ はこに つめてから、2つに分けて上に書く
      if (await ask('t', 't', p + '6', [t + b, Q, Q + b], Q, p + '6y', function () { return tell(p + '6n', [[0, lit('row')], [.35, lit('t')]]); }, [[0, lit('t')]])) return; B.move({ hl: '' }); await wait(600); if (gone()) return;
      if (await line('x8', [[0, lit('t')]])) return; await pack('bags', d, 'x8b'); if (gone()) return; await wait(800);
      if (await line(p + '8', [[0, lit('nh')], [.55, lit('t')]])) return; B.lit();
      if (await line(p + '8c', [[0, lit('nh')], [.45, mv({ d: d, hl: 'd' })]], 700)) return;
      if (await line(p + '8d', [[0, lit('t')], [.45, mv({ m: m, hl: 'm' })]], 1100)) return; B.lit(); B.move({ hl: 'm c1' });
      // 上の2つを たす（ここが この授業の要）。1回目の助けは、答えを言わない
      if (await ask('t', 'st', p + '7', [m, U, U + 1], U, p + '7y', function (n) { return n ? tell(p + '7n', [[0, lit('t')], [.25, lit('t', 'nt')]]) : tell(p + '7h', [[0, lit('t')], [.5, lit('nt')]]); }, [[0, lit('t', 'nt')]])) return; B.move({ hl: '' }); await wait(400); if (gone()) return;
      if (await line(p + '8b', [[.4, mv({ w: U + String(r) })]], 700)) return;
      // 百のくらい
      if (await line(p + '9', [[0, function () { B.lit('h'); B.move({ hl: 'xh' }); }], [.7, mv({ kn: 'oth' })]], 700)) return; B.move({ hl: 'xh d' });
      if (await ask('h', 'sh', p + '9q', [R0, V, V + 1], V, p + '9y', function (n) { return n ? tell(p + '9n', [[0, lit('h')], [.25, lit('h', 'nh')]]) : tell(p + '9h', [[0, lit('h')], [.5, lit('nh')]]); }, [[0, lit('h', 'nh')]])) return; B.move({ hl: '' });
      if (await line(p + '9b', [[.4, mv({ w: String(a * b) })]], 700)) return; if (await line(p + '0', 0, 700)) return; return miss;
    }

    // ---- じぶんで ---- どの問題も、ばらも ふくろも10こ以上（くり上がりが2回）・上の2つを たしても10にならない・答えは3けた。答えに0は入れない。かける数と同じ数字は入れない（どの位の話か分かるように）
    function make(i, used) {
      var a, b, n = 0, ok; do { var t = X.rg(3, i ? 6 : 5), o = X.rg(3, 9); b = X.rg(i === 2 ? 4 : 3, i === 2 ? 6 : 4); a = 100 + t * 10 + o; var c = Math.floor(o * b / 10), q = t * b; ok = c > 0 && q > 10 && q % 10 > 0 && q % 10 + c < 10 && a * b < 1000 && o * b % 10 > 0 && String(a).indexOf(b) < 0 && !used.concat(X.L.two).some(function (x) { return x[0] === a || x[0] * x[1] === a * b; }); } while (n++ < 900 && !ok); used.push([a, b]); return [a, b];
    }
    function free() {
      B.tap({ loose: function () { if (B.st.o * B.st.b - 10 * B.st.p1 > 9) { S('put'); B.move({ p1: B.st.p1 + 1 }); } }, bags: function () { if (B.st.t * B.st.b - 10 * B.st.p2 > 9 && B.st.o * B.st.b - 10 * B.st.p1 < 10) { S('put'); B.move({ p2: B.st.p2 + 1 }); } } });   // ふくろを つめるのは、ばらを つめ終わってから
    }
    // まちがえた時の見せ直し。ふえた数を たし忘れた答えかを見分けて、はじめの一言を変える
    function demo(a, b, v) {
      B.tap(); var s = start(a, b), P = s.o * b, c = Math.floor(P / 10), r = P % 10, Q = s.t * b, d = Math.floor(Q / 10), m = Q % 10, U = m + c, R0 = s.h * b, lit = function () { var l = arguments; return function () { B.lit.apply(B, l); }; }, mv = function (z) { return function () { B.lit(); B.move(z); }; }, go = function (z) { return function () { B.move(z); }; };
      var f1 = 100 * (R0 + d) + m * 10 + r, f2 = 100 * R0 + U * 10 + r, f3 = 100 * R0 + m * 10 + r, A = function (o, n) { return Object.assign({}, o, { hl: '' }, n); };
      var s1 = A(s, { kn: 'o' }), s2 = A(s1, { p1: c }), s3 = A(s2, { w: String(r), c1: c }), s4 = A(s3, { kn: 'ot' }), s5 = A(s4, { p2: d }), s6 = A(s5, { d: d, m: m }), s7 = A(s6, { st: 1, w: U + String(r) }), s8 = A(s7, { kn: 'oth', sh: 1 });
      return [[[f1, f2, f3].indexOf(v) >= 0 ? 'm1' : 'm0', s, []], ['e1', s, [[0, function () { B.lit('o'); B.move({ hl: 'xo' }); }], [.5, mv({ kn: 'o' })]]], ['e2', s1, [[0, lit('o')], [.5, mv({ p1: c })]]], ['e3', s2, [[0, lit('o')], [.35, mv({ w: String(r) })], [.6, lit('nt')], [.8, go({ c1: c, hl: 'c1' })]]], ['e4', s3, [[0, function () { B.lit('t'); B.move({ hl: 'xt' }); }], [.5, mv({ kn: 'ot' })]]], ['e6', s4, [[0, lit('t')], [.5, mv({ p2: d })]]],
        ['e7', s5, [[0, lit('nh')], [.35, go({ d: d, hl: 'd' })], [.55, lit('t')], [.85, go({ m: m, hl: 'm' })]]], ['e5', s6, [[0, function () { B.lit('t', 'nt'); B.move({ hl: 'm c1' }); }], [.7, go({ st: 1, w: U + String(r) })]]], ['e8', s7, [[0, function () { B.lit('h'); B.move({ hl: 'xh' }); }], [.4, go({ kn: 'oth' })], [.65, function () { B.lit('h', 'nh'); B.move({ sh: 1, hl: 'd' }); }]]], ['e9', s8, [[.3, mv({ w: String(a * b) })]]]];
    }
    return { board: board, eq: eq, start: start, guide: guide, make: make, free: free, demo: demo, max: 3, z: function (a, b) { return a * b; }, op: 'x', pad: pad, again: function (help) { var c = cur; B.set(start(c[0], c[1])); eq(c[0], c[1]); if (help === 2) free(); } };
  };
})(window);
