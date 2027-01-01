// アイドルが教える「2けた×2けたの筆算」の、かける相手と4つの順。小3のお子さんの授業（kakezan.js の次）。2まいの からで 1〜2分。Hodoki.play({ …, ido: true, les: Kake22.lesson(), cast })
//   1まい目「いっしょに」：かける相手の数字に、お子さんが じゅんに さわる（下の右→上の右・上の左、下の左→上の右・上の左）。さわると矢印が出て、答えが その だんの ますへ とぶ。九九は聞かない（止まっているのは順番なので）
//   2まい目「ひとりで」：ちがう数を、だんごとに ⭕できた で確かめる。1回目のまちがい＝見なおす所の矢印、2回目か「たすけて」＝ムギと その だんから 答えまで通して（1だんだけで切らない。本人 2027-01-01）→ その後、ちがう数で もう一度
// 書く形は 本編の計算メモと同じ：かけ算1つで1だん（4だん）＋答え（本人 2026-12-30「計算のマスの行が少ない。本体で依頼済み」）。だんの右に ①〜④。くり上がりは たす所だけ。青＝下の右の数、緑＝下の左の数、だいだい＝たす所
// 黒い たまごは出さない（tama: false）。教室の絵と質感が合わないため。終わったら、止まっていた問題へ もどる
// 次の問いの答えを先に出さない：①〜④の札は、さわった後に ふえる。「？」を答えの数字に付けない。声が無くても分かる（README「問題と解説の決まり」）
// 効いたかを見るため、宿題で止まった 43×26・13×46・40×29 は授業に出さない
(function (root) {
  'use strict';
  // どれも4つの数字が ぜんぶちがう（どの数字を使うかが はっきりする）。0・1は入れない。0のある形は次の授業
  var IS = [[34, 26], [52, 36], [42, 38]], HI = [[32, 47], [64, 28], [53, 24], [62, 34], [54, 37], [63, 28], [35, 24], [23, 54]];
  function dg(n) { return String(n).split('').reverse().map(Number); }
  // R[k]＝k だん目の かけ算（k＝0〜3）。j・i＝下・上の どの数字か（0＝右）、p＝答え、c0＝書き始める位、w＝ますの数字（位ごと）。S＝たす所
  function calc(a, b) { var A = dg(a), B = dg(b), R = [0, 1, 2, 3].map(function (k) { var j = k >> 1, i = k & 1, w = {}; dg(B[j] * A[i]).forEach(function (d, n) { w[i + j + n] = d; }); return { j: j, i: i, p: B[j] * A[i], c0: i + j, w: w }; }), S = [], up = 0, W = {};
    for (var c = 0; c < 4; c++) { var l = R.map(function (r) { return r.w[c]; }).filter(function (d) { return d !== undefined; }); if (up) l.push(up); var t = l.reduce(function (m, d) { return m + d; }, 0); if (!l.length) break; S.push({ l: l, t: t, up: Math.floor(t / 10) }); up = Math.floor(t / 10); } dg(a * b).forEach(function (d, i) { W[i] = d; }); return { a: a, b: b, A: A, B: B, R: R, S: S, W: W, z: a * b }; }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  var CSS = '.hd.k2 .wl{background:#fff8e6;border:3px solid #4a3a2a}.hd.k2 .wl i{background:none!important;box-shadow:none;opacity:1;font-style:normal;display:grid;place-items:center}.hd.k2 .wl i::before{content:"★";font-size:24px;line-height:1;color:#d9cfb4}.hd.k2 .wl i.no::before{color:#f5a400}.sg.hd.k2{background-color:#f0d3ad}.hd.k2 .mj{position:absolute;z-index:2;width:588px;height:372px;transform-origin:0 0;background:#fffdf6;border:4px solid #4a3a2a;border-radius:22px;box-shadow:0 6px 0 rgba(0,0,0,.35);overflow:hidden;visibility:hidden}.hd.k2 .mj svg{position:absolute;inset:0;width:100%;height:100%}.hd.k2 .mj text{font-weight:800;text-anchor:middle}.k2 .mj .now{animation:hdn .9s ease-in-out infinite alternate}.k2 .mj .in{animation:hdf .5s ease-out}.k2 .mj [data-c]{cursor:pointer}.k2 .mj .dr{stroke-dasharray:1;stroke-dashoffset:1;animation:k2d .45s ease-out forwards}@keyframes k2d{to{stroke-dashoffset:0}}'
    + '.hd.k2 .top{right:10px;justify-content:space-between;pointer-events:none}.hd.k2 .top button{pointer-events:auto}.hd.k2 .cl{height:clamp(330px,43vh,428px);z-index:3;pointer-events:none}.hd.k2 .cl>*{pointer-events:auto}.hd.k2 .sgs{position:relative;min-height:3.2em;margin-top:16px;padding-top:12px}.hd.k2 .sgt .hn{font-size:max(13px,.84em)}.hd.k2 .sgt .eq{white-space:nowrap;font-size:1.2em;line-height:1.2}.hd.k2 .sgt .eq small{font-size:.74em;font-weight:800;color:#5a4632;opacity:1;white-space:normal}@media(min-height:690px){.hd.k2 .cl:has(.sgp) .hn{display:block;min-height:1.25em}}@media(min-height:690px) and (max-width:480px){.hd.k2 .cl:has(.sgp) .hn{display:block;min-height:2.5em}}.hd.k2 .sgt .eq i{font-style:normal;padding:0 .25em;border-radius:7px;background:#ffd84d}.hd.k2 .sgt .eq b{display:inline-block;min-width:1.7em;padding:0 .2em;border:3px solid #ff8a1f;border-radius:10px;background:#fff6d2;color:#1d6b2f}'
    + '@media(max-width:480px) and (max-height:680px){.hd.k2 .sgt:has(.hn:not(:empty)) span{display:none}}@media(min-width:481px) and (orientation:portrait){.sg.hd.k2 .sgs{font-size:min(3.1vmin,25px)}}@media(max-width:480px) and (orientation:portrait){.sg.hd.k2 .cl{height:clamp(338px,49vh,372px)}.sg.hd.k2 .sgp button,.sg.hd.k2 .sgk .hp,.sg.hd.k2 .sgk .go{min-height:46px}.sg.hd.k2 .sgp{gap:6px}.hd.k2 .sgk{padding:7px 8px 8px;gap:7px}.hd.k2 .sgs{padding-bottom:4px;line-height:1.25}}@media(max-width:480px){.sg.hd.k2 .sgs{font-size:17px;min-height:4em}}@media(max-width:480px) and (max-height:680px) and (orientation:portrait){.sg.hd.k2 .cl{height:320px}.sg.hd.k2 .sgp button,.sg.hd.k2 .sgk .go{min-height:44px}.sg.hd.k2 .sgs{font-size:16px;min-height:3.6em;margin-top:12px;padding-top:9px}}@media(orientation:landscape){.sg.hd.k2 .sgt .eq{font-size:1.02em}.sg.hd.k2 .cl{width:35%;height:auto;justify-content:flex-start;padding-top:12px}.hd.k2 .sgs{min-height:5.6em}}@media(orientation:landscape) and (min-height:481px){.sg.hd.k2 .cl{padding-top:30px}.hd.k2 .sgs{padding-top:24px}.hd.k2 .sgs [data-r]{position:absolute;right:8px;top:-28px;margin:0}}@media(max-height:480px){.sg.hd.k2 .sgp,.sg.hd.k2 .sgp.p1{grid-template-columns:repeat(4,minmax(0,1fr))}.hd.k2 .sgk{padding:6px 8px;gap:6px}.hd.k2 .nm{font-size:13px;top:-13px}.sg.hd.k2 .sgs{font-size:14px;margin-top:0;min-height:5em}.sg.hd.k2 .cl{padding-top:16px}}';
  var IRO = ['#1c6fd1', '#1e8a3c', '#d9480f'], USU = ['#dbeafe', '#dcf5dd', '#fff0c2'], RED = '#d11a2a', X = function (c) { return 312 - c * 68; }, YA = 28, YB = 84, YR = [136, 177, 218, 259], YS = 341, YM = 304, L1 = 111, L2 = 285;   // 数字の まん中の高さ（上・下・4つの だん・答え・たす所の小さい ます）、横の線
  function T(x, y, z, t, c, cls) { return t === '' || t == null ? '' : '<text x="' + x + '" y="' + (y + z * .36) + '" font-size="' + z + '" fill="' + (c || '#2b2340') + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</text>'; }
  // 下の数字 j から 上の数字 i への矢印。たては外がわに ふくらませる（短くて見えなくなるため）、ななめは まっすぐ
  function yaji(j, i, no, nw, usu) {
    var x1 = X(j), x2 = X(i), k = IRO[j], d, h, b = j ? -1 : 1; if (i === j) { d = 'M' + (x1 + b * 25) + ' ' + (YB - 4) + 'Q' + (x1 + b * 62) + ' ' + (YA + YB) / 2 + ' ' + (x2 + b * 40) + ' ' + (YA + 8); h = 'M' + (x2 + b * 48) + ' ' + (YA - 3) + 'L' + (x2 + b * 25) + ' ' + (YA + 3) + 'L' + (x2 + b * 41) + ' ' + (YA + 23) + 'Z'; } else { var s = i > j ? -1 : 1; d = 'M' + (x1 + s * 19) + ' ' + (YB - 19) + 'L' + (x2 - s * 27) + ' ' + (YA + 27); h = 'M' + (x2 - s * 19) + ' ' + (YA + 19) + 'l' + -s * 27 + ' 7l' + s * 20 + ' 19Z'; }
    var nx = i === j ? x1 + b * 48 : (x1 + x2) / 2, ny = (YA + YB) / 2 + (i === j ? 4 : 0); return '<g opacity="' + (usu ? .45 : 1) + '"><path d="' + d + '" fill="none" stroke="#fffdf6" stroke-width="13"/><path' + (nw ? ' class="dr" pathLength="1"' : '') + ' d="' + d + '" fill="none" stroke="' + k + '" stroke-width="7"/><path d="' + h + '" fill="' + k + '"/>' + (no ? '<circle cx="' + nx + '" cy="' + ny + '" r="12" fill="' + k + '" stroke="#fff" stroke-width="2.5"/>' + T(nx, ny, 16, no, '#fff') : '') + '</g>';
  }
  // 筆算1つと、だんの右の札。s＝{ w:[4だん＋答え の 位→数], m:{たす所の くり上がり}, ar:[[下,上]] 今の矢印, use:今の下の数字, maru:[さわる所], row:いまの だん(0〜4), sel:'r0c1'・'m4c1', fuda:札に式を出す だん, all:たす所の小さい ますも出す, col:いま たす列, nw }
  function hissan(q, s) {
    var r = '', nw = s.nw || {}, c, k;
    if (s.col != null) r += '<rect x="' + (X(s.col) - 33) + '" y="114" width="66" height="256" rx="10" fill="#fff0c2" stroke="#e0a100" stroke-width="3"/>';
    [['a', q.A, YA], ['b', q.B, YB]].forEach(function (l) { l[1].forEach(function (d, c) { var k = l[0] + c, j = l[0] === 'b' ? c : s.use, on = l[0] === 'b' ? s.use === c : (s.ar || []).some(function (a) { return a[1] === c; }); if ((s.maru || []).indexOf(k) >= 0) r += '<circle class="now" cx="' + X(c) + '" cy="' + l[2] + '" r="25" fill="#fff3c4" stroke="#ff8a1f" stroke-width="4" stroke-dasharray="7 5"/>'; else if (on) r += '<circle cx="' + X(c) + '" cy="' + l[2] + '" r="25" fill="' + USU[j] + '" stroke="' + IRO[j] + '" stroke-width="4"/>'; r += T(X(c), l[2], 42, d, on ? IRO[j] : ''); }); });
    r += T(X(2), YB, 36, '×') + '<path d="M70 ' + L1 + 'H352M70 ' + L2 + 'H352" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/>';
    (s.ar || []).forEach(function (a) { r += yaji(a[0], a[1], '', nw.ar, 0); });
    for (k = 0; k < 5; k++) for (c = 0; c < 4; c++) {
      var sum = k > 3, R = q.R[k], j = sum ? 2 : R.j, y = sum ? YS : YR[k], id = 'r' + k + 'c' + c, v = s.w[k][c], used = sum || c >= R.c0 && c < R.c0 + 2, on = s.sel === id, now = s.row === k || v != null; if (used) r += '<rect x="' + (X(c) - 28) + '" y="' + (y - 18) + '" width="56" height="36" rx="8" stroke-width="' + (on ? 4 : 2.5) + '" ' + (on ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : v != null ? 'fill="' + USU[j] + '" stroke="' + IRO[j] + '"' : 'fill="' + (now ? '#fffdf6' : '#faf6ea') + '" stroke="' + (now ? IRO[j] : '#d8cda9') + '" stroke-dasharray="6 5"') + '/>'; else if (!sum && c < R.c0 && s.w[k][R.c0] != null) r += T(X(c), y, 28, 0, '#c9c3b2');
      r += T(X(c), y, 34, v, sum ? '#2b2340' : IRO[j], nw[id] ? 'in' : '');
    }
    // たす所の くり上がり（小さい数）
    if (s.row === 4) { if (s.all) r += T(X(0), YM, 17, 'メモ', RED); [1, 2, 3].forEach(function (c) { var k = 'm4c' + c, v = s.m[c], on = s.sel === k; if (s.all || v != null) r += '<rect x="' + (X(c) - 16) + '" y="' + (YM - 12) + '" width="32" height="23" rx="7" stroke-width="' + (on ? 3.5 : 2) + '" ' + (on ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : 'fill="#fff" stroke="#e58a98"' + (v == null ? ' stroke-dasharray="4 4"' : '')) + '/>' + T(X(c), YM - .5, 21, v, RED, nw[k] ? 'in' : ''); }); }
    // だんの右の札：①〜④。式は、さわった後・書けた後に出る
    for (k = 0; k < 4; k++) { var z = q.R[k], f = (s.fuda || []).indexOf(k) >= 0, h = s.row === k; r += '<g class="' + (s.nd === k ? 'in' : '') + '"><rect x="392" y="' + (YR[k] - 18) + '" width="' + (f ? 150 : 44) + '" height="36" rx="12" fill="' + (f || h ? USU[z.j] : '#f3eedd') + '" stroke="' + (f || h ? IRO[z.j] : '#cfc4a0') + '" stroke-width="3"/>' + T(414, YR[k], 24, '①②③④'[k], f || h ? IRO[z.j] : '#9a9072') + (f ? T(484, YR[k], 28, q.B[z.j] + ' × ' + q.A[z.i], IRO[z.j]) : '') + '</g>'; }
    if (s.row === 4) r += '<rect x="376" y="' + (YS - 18) + '" width="182" height="36" rx="12" fill="' + USU[2] + '" stroke="' + IRO[2] + '" stroke-width="3"/>' + T(467, YS, 23, '⬇ たてに たす', IRO[2]);
    // さわる所
    var Z = []; if (s.tap === 'n') [['a', YA], ['b', YB]].forEach(function (l) { [0, 1].forEach(function (c) { Z.push([l[0] + c, X(c) - 34, l[1] - 28, 68, 56]); }); });
    if (s.tap === 'm') { for (k = 0; k < 5; k++) for (c = 0; c < 4; c++) if (k > 3 || c >= q.R[k].c0 && c < q.R[k].c0 + 2) Z.push(['r' + k + 'c' + c, X(c) - 34, (k > 3 ? YS : YR[k]) - 20, 68, 41]); if (s.row === 4) [1, 2, 3].forEach(function (c) { Z.push(['m4c' + c, X(c) - 34, YM - 18, 68, 36]); }); }
    return r + Z.map(function (z) { return '<rect data-c="' + z[0] + '" x="' + z[1] + '" y="' + z[2] + '" width="' + z[3] + '" height="' + z[4] + '" fill="transparent"/>'; }).join('');
  }

  function lesson() {
    var is = mix(IS), hi = mix(HI), E, box, q, s, help, miss = 0;
    function draw() { if (E.out()) return; if (E.cast) E.cast.big(false); box.innerHTML = '<svg viewBox="0 0 588 372"><g transform="translate(8,2) scale(.985)">' + hissan(q, s) + '</g></svg>'; box.style.visibility = 'visible'; s.nw = {}; s.nd = -1; }
    function start(x) { q = calc(x[0], x[1]); s = { w: [{}, {}, {}, {}, {}], m: {}, fuda: [] }; help = false; draw(); }
    function pt(x, y) { return function () { var g = box.querySelector('svg>g'), m = g && g.getScreenCTM(); return m && [[x * m.a + m.e, y * m.d + m.f]]; }; }
    function eq(t) { var e = document.querySelector('.hd .eq'); if (e) e.innerHTML = t; }
    // 数が ますへ とぶ。l＝[数, 終わりx, y, 色, 大きさ]。始まりは矢印の先の数字
    async function tobu(l, x, y) { var g = box.querySelector('svg>g'); if (!g) return; var e = l.map(function (z) { var t = E.mk('text', { 'text-anchor': 'middle', fill: z[3], stroke: '#fffdf6', 'stroke-width': 6, 'paint-order': 'stroke' }, g); t.textContent = z[0]; return t; }); await E.run(700, function (k) { k = k * k * (3 - 2 * k); l.forEach(function (z, i) { e[i].setAttribute('x', x + (z[1] - x) * k); e[i].setAttribute('y', y + (z[2] - y) * k + z[4] * .36); e[i].setAttribute('font-size', 40 + (z[4] - 40) * k); }); }); e.forEach(function (t) { t.remove(); }); }
    // k だん目の答えを書く。数は、矢印の先の数字から ますへ とぶ
    async function kaku(k) {
      var r = q.R[k], n = {}; E.S('put'); await tobu(dg(r.p).map(function (d, m) { return [d, X(r.c0 + m), YR[k], IRO[r.j], 34]; }), X(r.i) + (r.i ? -4 : 78), (YA + YB) / 2); if (E.out()) return;
      for (var c in r.w) { s.w[k][c] = r.w[c]; n['r' + k + 'c' + c] = 1; } s.nw = n; draw();
    }
    // 光る数字の どれかに さわる。ans＝正しい所。まちがえたら hint を出して、同じ所を指でさす
    function sawaru(maru, ans, hint, te) {
      s.maru = maru; s.tap = 'n'; draw(); E.none(); var p = pt(X(+ans[1]), ans[0] === 'a' ? YA : YB); E.te(te ? p : pt((X(0) + X(1)) / 2, ans[0] === 'a' ? YA : YB), te ? 700 : 6000);
      return new Promise(function (ok) { var f = E.fresh(); box.onclick = function (e) { var c = e.target.dataset && e.target.dataset.c; if (!c || f()) return; if (c !== ans) { E.S('no'); E.miss(c); miss++; s.maru = [ans]; if (ans[0] === 'a') { s.ar = [[s.use, +ans[1]]]; s.nw = { ar: 1 }; } draw(); E.hint(hint); E.te(p, 300); return; } box.onclick = null; E.te(); s.maru = []; s.tap = ''; E.S('get'); ok(); }; });
    }
    function siki(k) { return q.B[q.R[k].j] + ' × ' + q.A[q.R[k].i]; }
    // 右に 0が付く わけ（34の 3は 30、26の 2は 20）。書けた後に、文字だけで見せる
    function wake(k) { var r = q.R[k], b = q.B[r.j] * (r.j ? 10 : 1), a = q.A[r.i] * (r.i ? 10 : 1); return (r.i ? q.A[r.i] + 'は ' + a : q.B[r.j] + 'は ' + b) + ' だから <span style="white-space:nowrap;display:inline">' + b + ' × ' + a + ' ＝ ' + a * b + '</span>'; }
    async function issho() {
      start(is[0]); is.push(is.shift()); E.sign('👆');
      for (var k = 0; k < 4; k++) {
        var j = q.R[k].j, i = q.R[k].i; s.row = k; s.ar = []; if (k === 2) { s.use = null; E.say('Kc3'); await sawaru(['b0', 'b1'], 'b1', 'Kh3'); if (E.out()) return; E.hit(1); }
        s.use = j; E.say(['Kc1', 'Kc2', 'Kc4', 'Kc5'][k]); await sawaru(k ? ['a0', 'a1'] : ['a0'], 'a' + i, i ? 'Kh1' : 'Kh2', !k); if (E.out()) return;
        s.ar = [[j, i]]; s.nw = { ar: 1 }; s.nd = k; s.fuda.push(k); draw(); eq(siki(k) + ' ＝ ' + q.R[k].p); await E.wait(900); if (E.out()) return; await kaku(k); if (E.out()) return; if (k) eq(siki(k) + ' ＝ ' + q.R[k].p + '<br><small>' + wake(k) + '</small>'); await E.wait(k ? 1900 : 700); if (E.out()) return;
      }
      s.use = null; s.ar = []; s.row = 4; E.say('Kc6'); draw(); await E.wait(700);
      for (var c = 0; c < q.S.length; c++) { if (E.out()) return; var t = q.S[c], n = {}; s.col = c; draw(); eq(t.l.length > 1 ? t.l.join(' ＋ ') + ' ＝ ' + t.t : '　'); await E.wait(850); if (E.out()) return; s.w[4][c] = t.t % 10; n['r4c' + c] = 1; if (t.up) { s.m[c + 1] = t.up; n['m4c' + (c + 1)] = 1; } s.nw = n; draw(); E.S('put'); await E.wait(450); } if (E.out()) return;
      s.col = null; draw(); E.hit(2); E.S('get'); await E.tell('Kc7', q.a + ' × ' + q.b + ' ＝ ' + q.z); return !E.out();
    }
    // 数を1つ聞く（ムギと いっしょに の時）。2回まちがえたら 答えを見せて いっしょに
    function pad(t) {
      var f = E.fresh(), v = '', k = document.querySelector('.hd .sgk'); function lit() { eq(t + ' ＝ <b>' + (v || '　') + '</b>'); } k.innerHTML = '<div class="sgp">' + KEY() + '</div><button class="go hp" data-n="k">⭕ できた</button>'; lit();
      return new Promise(function (ok) { k.onclick = function (x) { var b = x.target.closest('button'), n = b && b.dataset.n; if (!n || f() || k.classList.contains('wt')) return; E.S('tap'); if (n === 'b') v = v.slice(0, -1); else if (n !== 'k') { v = (v.length > 1 ? '' : v) + n; } else if (v) { k.onclick = null; E.none(); return ok(+v); } lit(); k.querySelector('.go').classList.toggle('lit', !!v); }; });
    }
    function KEY() { return [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-n="b" aria-label="けす">⌫</button>'; }
    async function kiku(t, z) { for (var n = 0; ; n++) { var v = await pad(t); if (E.out()) return; if (v === z) break; E.S('no'); E.miss(v); if (n) break; E.hint('Kh4'); await E.wt(700); if (E.out()) return; } eq(t + ' ＝ <b>' + z + '</b>'); E.S('get'); await E.wait(450); }
    async function muji(k, nx) {
      s.w[k] = {}; if (k > 3) s.m = {}; s.sel = ''; s.all = false; s.row = k; s.col = null; draw(); if (!nx) E.say('Km1'); await E.wait(nx ? 300 : 900); if (E.out()) return;
      if (k < 4) { s.use = q.R[k].j; s.ar = [[q.R[k].j, q.R[k].i]]; s.nw = { ar: 1 }; draw(); await kiku(siki(k), q.R[k].p); if (E.out()) return; await kaku(k); await E.wait(500); }
      else for (var c = 0; c < q.S.length; c++) { if (E.out()) return; var t = q.S[c]; s.col = c; draw(); eq(''); if (t.l.length > 1) await kiku(t.l.join(' ＋ '), t.t); if (E.out()) return; s.w[4][c] = t.t % 10; if (t.up) s.m[c + 1] = t.up; draw(); await E.wait(300); }
      s.use = null; s.ar = []; s.col = null;
    }
    // 書く順は 右から左。だんの中だけ 次のますへ進む（小さい ますは、さわって使う）
    function nyuryoku() {
      var k = document.querySelector('.hd .sgk'), f = E.fresh(), was = ''; k.innerHTML = '<div class="sgp">' + KEY() + '</div><button class="hp" data-n="m">✋ たすけて</button><button class="go hp" data-n="k">⭕ できた</button>';
      function at(c) { return c[0] === 'm' ? s.m : s.w[+c[1]]; }
      function lit() { if (s.col != null && s.sel !== 'r4c' + s.col) s.col = null; s.row = +s.sel[1]; s.all = true; s.tap = 'm'; draw(); var b = k.querySelector('.go'), j = s.row, m = 0; for (var c in j > 3 ? q.W : q.R[j].w) if (s.w[j][c] == null) m++; b.classList.toggle('lit', !m); } lit();
      return new Promise(function (ok) {
        function done(x) { k.onclick = box.onclick = null; E.te(); E.none(); s.tap = ''; ok(x); }
        box.onclick = function (e) { var c = e.target.dataset && e.target.dataset.c; if (!c || f()) return; E.S('tap'); s.sel = c; was = ''; s.ar = []; s.use = null; lit(); };
        k.onclick = function (e) { var b = e.target.closest('button'), n = b && b.dataset.n, c = s.sel, i; if (!n || f() || k.classList.contains('wt')) return; E.S('tap'); if (n === 'm') return done('m'); if (n === 'k') { if (Object.keys(s.w[s.row]).length) done('k'); return; }
          if (n === 'b') { if (at(c)[c[3]] == null && was) s.sel = was; delete at(s.sel)[s.sel[3]]; return lit(); }
          at(c)[c[3]] = +n; was = c; i = +c[3] + 1; if (c[0] === 'r') { if (i < (+c[1] > 3 ? 4 : q.R[+c[1]].c0 + 2)) s.sel = 'r' + c[1] + 'c' + i; } else s.sel = 'r' + c[1] + 'c' + c[3]; lit(); };
      });
    }
    function same(k) { var g = k > 3 ? q.W : q.R[k].w; for (var c = 0; c < 4; c++) if (s.w[k][c] !== g[c] && !(s.w[k][c] === 0 && g[c] === undefined)) return false; return true; }
    function tsugi(k) { s.sel = 'r' + k + 'c' + (k > 3 ? 0 : q.R[k].c0); s.ar = []; s.use = null; s.col = null; E.say(['Kd1', 'Kd3', 'Kd6', 'Kd7', 'Kd4'][k], q.a + ' × ' + q.b); if (k === 2) E.hit(1); }
    async function hitori() {
      var ng = [0, 0, 0, 0, 0], k = 0; start(hi[0]); hi.push(hi.shift()); s.sel = 'r0c0'; E.sign('✏️'); E.say(E.at ? 'Kd2' : 'Kd1', q.a + ' × ' + q.b);
      for (;;) {
        var r = await nyuryoku(); if (E.out()) return; for (k = 0; k < 5 && same(k);) k++; for (var f = 0; f < k && f < 4; f++) if (s.fuda.indexOf(f) < 0) { s.fuda.push(f); s.nd = f; }   // 書けた だんから、札に式が出る
        if (k > 4) { s.sel = ''; s.col = null; s.all = false; s.row = null; draw(); E.S('get'); E.hit(2); return !help; }
        if (r === 'k' && !Object.keys(s.w[k]).length) { E.S('get'); tsugi(k); continue; }
        var w = s.w[k]; E.miss(r === 'm' ? 'm' : [3, 2, 1, 0].map(function (c) { return w[c] == null ? '' : w[c]; }).join('')); if (r !== 'm') E.S('no');
        if (r === 'm' || ++ng[k] > 1) { help = true; for (var m = k; m < 5; m++) { if (m > k && m < 4 && same(m)) continue; await muji(m, m > k); if (E.out()) return; if (m < 4 && s.fuda.indexOf(m) < 0) s.fuda.push(m); if (m === 1) E.hit(1); } s.sel = ''; s.col = null; s.all = false; s.row = null; draw(); E.S('get'); E.hit(2); await E.wait(600); return false; }   /* 先に書いてあった だんは 消さない */
        // どこを見なおすか：かけ算の だんは 矢印。ほかの だんの答えを書いた時は「とばしちゃう」、九九のちがいは「ゆっくり」。たす所は その列
        var g = k > 3 ? q.W : q.R[k].w, c = 0, z, v = 0; while (c < 4 && w[c] === g[c]) c++;
        if (k > 3) { c = Math.min(c, 3); z = !q.S[c] ? 'Kh4' : q.S[c - 1] && q.S[c - 1].up ? 'Kh6' : 'Kh5'; s.sel = 'r4c' + (q.S[c] ? c : 0); s.col = q.S[c] ? c : null;   /* 数の無い くらいまで 書いた時は、列をささない */ if (!q.S[c]) c = 3; for (var i = c; i < 4; i++) delete w[i]; } else { var R = q.R[k]; v = (w[R.c0] || 0) + 10 * (w[R.c0 + 1] || 0); z = q.R.some(function (x, n) { return n !== k && x.p === v; }) ? R.i ? 'Kh1' : 'Kh2' : 'Kh4'; s.use = R.j; s.ar = [[R.j, R.i]]; s.w[k] = {}; s.sel = 'r' + k + 'c' + R.c0; }
        s.all = true; s.nw = { ar: 1 }; draw(); E.hint(z); await E.wt(900); if (E.out()) return;
      }
    }
    return {
      cls: 'k2', css: CSS, ji: true, kara: 2, kami: 372, tama: false, toi: '2けた × 2けた', hello: 'Io1', quick: [['1', '👣 いっしょに', 'go'], ['2', '✏️ ひとりで']], ready: function (o) { return Promise.race([Promise.all([o.bg, o.bg2, o.bgf].concat(o.cast ? o.cast.urls() : []).filter(Boolean).map(function (u) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = u; }); })), new Promise(function (ok) { setTimeout(ok, 8000); })]); },
      al: { mjh: 'Kc8', h0: 'Kc8', ka: 'Ika', k7: 'Kd8', u1: 'Kd9', y1: 'Iy1', y2: 'Iy2', mjg: 'Ign', gn: 'Ign', z1: 'Iz1', z3: 'Iz4', x0b: 'Iz4', kb2: 'Kd10' },
      one: async function (e) { E = e; box = E.box; if (E.cast) E.cast.who(['t', 'a']); if (!E.at && E.sub < 2) return issho(); var ok = await hitori(); if (E.out() || !ok) return ok; if (!E.at) await E.tell('Kd5', q.a + ' × ' + q.b + ' ＝ ' + q.z); return !E.out(); }
    };
  }
  root.Kake22 = { lesson: lesson, calc: calc, IS: IS, HI: HI };
  if (typeof module !== 'undefined') module.exports = root.Kake22;
})(typeof window === 'undefined' ? globalThis : window);
