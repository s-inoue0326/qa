// アイドルが教える「2けた×2けたの筆算」の、かける相手と4つの順。小3のお子さんの授業（kakezan.js の次）。2まいの からで 1〜2分。Hodoki.play({ …, ido: true, les: Kake22.lesson(), cast })
//   1まい目「いっしょに」：かける相手の数字に、お子さんが じゅんに さわる（下の右→上の右・上の左、下の左→上の右・上の左）。さわると矢印が出て、答えが ますへ とぶ。九九は聞かない（止まっているのは順番なので）
//   2まい目「ひとりで」：ちがう数を、だんごとに ⭕できた で確かめる。1回目のまちがい＝見なおす所の矢印、2回目か「たすけて」＝ムギと その だんだけ 1つずつ → その後、ちがう数で もう一度（からは割れない）
// 矢印・色・段の書き方は js/yajirushi.js（本編の助け）と同じ：1だん目＝青、2だん目＝緑、たす所＝だいだい、くり上がり＝赤い小さい数、下の数字1つで1だん、2だん目の右はしは うすい0
// 次の問いの答えを先に出さない：①〜④の札は、さわった後に ふえる。「？」を答えの数字に付けない。声が無くても分かる（README「問題と解説の決まり」）
// 効いたかを見るため、宿題で止まった 43×26・13×46・40×29 は授業に出さない
(function (root) {
  'use strict';
  // どれも4つの数字が ぜんぶちがう（どの数字を使うかが はっきりする）。0・1は入れない。0のある形は次の授業
  var IS = [[34, 26], [52, 36], [42, 38]], HI = [[32, 47], [24, 36], [53, 24], [62, 34], [42, 36], [63, 28], [35, 24], [23, 54]];
  function dg(n) { return String(n).split('').reverse().map(Number); }
  // R[j]＝j だん目。p＝かけた答え2つ、c＝くり上がり、v＝2つ目に くり上がりを たした数、w＝ますの数字（位ごと）
  function calc(a, b) { var A = dg(a), B = dg(b), R = B.map(function (q, j) { var p = [q * A[0], q * A[1]], c = Math.floor(p[0] / 10), w = {}; dg(q * a).forEach(function (d, i) { w[i + j] = d; }); return { p: p, c: c, v: p[1] + c, w: w, n: q * a }; }), S = [], up = 0, W = {};
    for (var c = 0; c < 4; c++) { var l = [R[0].w[c], R[1].w[c]].filter(function (d) { return d !== undefined; }); if (up) l.push(up); var t = l.reduce(function (m, d) { return m + d; }, 0); if (!l.length) break; S.push({ l: l, t: t, up: Math.floor(t / 10) }); up = Math.floor(t / 10); } dg(a * b).forEach(function (d, i) { W[i] = d; }); return { a: a, b: b, A: A, B: B, R: R, S: S, W: W, z: a * b }; }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  var CSS = '.sg.hd.k2{background-color:#f0d3ad}.hd.k2 .mj{position:absolute;z-index:2;width:588px;height:318px;transform-origin:0 0;background:#fffdf6;border:4px solid #4a3a2a;border-radius:22px;box-shadow:0 6px 0 rgba(0,0,0,.35);overflow:hidden;visibility:hidden}.hd.k2 .mj svg{position:absolute;inset:0;width:100%;height:100%}.hd.k2 .mj text{font-weight:800;text-anchor:middle}.k2 .mj .now{animation:hdn .9s ease-in-out infinite alternate}.k2 .mj .in{animation:hdf .5s ease-out}.k2 .mj [data-c]{cursor:pointer}.k2 .mj .dr{stroke-dasharray:1;stroke-dashoffset:1;animation:k2d .45s ease-out forwards}@keyframes k2d{to{stroke-dashoffset:0}}'
    + '.hd.k2 .top{right:10px;justify-content:space-between;pointer-events:none}.hd.k2 .top button{pointer-events:auto}.hd.k2 .cl{height:clamp(330px,43vh,428px);z-index:3;pointer-events:none}.hd.k2 .cl>*{pointer-events:auto}.hd.k2 .sgs{position:relative;min-height:3.2em;margin-top:16px;padding-top:12px}.hd.k2 .sgt .hn{font-size:max(13px,.84em)}.hd.k2 .sgt .eq{white-space:nowrap;font-size:1.2em;line-height:1.2}.hd.k2 .sgt .eq i{font-style:normal;padding:0 .25em;border-radius:7px;background:#ffd84d}.hd.k2 .sgt .eq b{display:inline-block;min-width:1.7em;padding:0 .2em;border:3px solid #ff8a1f;border-radius:10px;background:#fff6d2;color:#1d6b2f}'
    + '@media(max-width:480px) and (max-height:680px){.hd.k2 .sgt:has(.hn:not(:empty)) span{display:none}}@media(min-width:481px) and (orientation:portrait){.sg.hd.k2 .sgs{font-size:min(3.1vmin,25px)}}@media(max-width:480px) and (orientation:portrait){.sg.hd.k2 .cl{height:clamp(338px,49vh,372px)}.sg.hd.k2 .sgp button,.sg.hd.k2 .sgk .hp,.sg.hd.k2 .sgk .go{min-height:46px}.sg.hd.k2 .sgp{gap:6px}.hd.k2 .sgk{padding:7px 8px 8px;gap:7px}.hd.k2 .sgs{padding-bottom:4px;line-height:1.25}}@media(max-width:480px){.sg.hd.k2 .sgs{font-size:17px;min-height:4em}}@media(max-width:480px) and (max-height:680px) and (orientation:portrait){.sg.hd.k2 .cl{height:320px}.sg.hd.k2 .sgp button,.sg.hd.k2 .sgk .go{min-height:44px}.sg.hd.k2 .sgs{font-size:16px;min-height:3.6em;margin-top:12px;padding-top:9px}}@media(orientation:landscape){.sg.hd.k2 .sgt .eq{font-size:1.02em}.sg.hd.k2 .cl{width:35%;height:auto;justify-content:flex-start;padding-top:12px}.hd.k2 .sgs{min-height:5.6em}}@media(orientation:landscape) and (min-height:481px){.sg.hd.k2 .cl{padding-top:30px}.hd.k2 .sgs{padding-top:24px}.hd.k2 .sgs [data-r]{position:absolute;right:8px;top:-28px;margin:0}}@media(max-height:480px){.sg.hd.k2 .sgp,.sg.hd.k2 .sgp.p1{grid-template-columns:repeat(4,minmax(0,1fr))}.hd.k2 .sgk{padding:6px 8px;gap:6px}.hd.k2 .nm{font-size:13px;top:-13px}.sg.hd.k2 .sgs{font-size:14px;margin-top:0;min-height:5em}.sg.hd.k2 .cl{padding-top:16px}}';
  var IRO = ['#1c6fd1', '#1e8a3c', '#d9480f'], USU = ['#dbeafe', '#dcf5dd', '#fff0c2'], RED = '#d11a2a', X = function (c) { return 312 - c * 68; }, YA = 26, YB = 92, YR = [167, 231], YS = 299, YM = [135, 199, 267];   // 数字の まん中の高さ（上・下・だん・答え・小さい ます）
  function T(x, y, z, t, c, cls) { return t === '' || t == null ? '' : '<text x="' + x + '" y="' + (y + z * .36) + '" font-size="' + z + '" fill="' + (c || '#2b2340') + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</text>'; }
  // 下の数字 j から 上の数字 i への矢印。たては外がわに ふくらませる（短くて見えなくなるため）、ななめは まっすぐ
  function yaji(j, i, no, nw, usu) {
    var x1 = X(j), x2 = X(i), k = IRO[j], d, h, b = j ? -1 : 1; if (i === j) { d = 'M' + (x1 + b * 25) + ' ' + (YB - 4) + 'Q' + (x1 + b * 62) + ' ' + (YA + YB) / 2 + ' ' + (x2 + b * 40) + ' ' + (YA + 8); h = 'M' + (x2 + b * 48) + ' ' + (YA - 3) + 'L' + (x2 + b * 25) + ' ' + (YA + 3) + 'L' + (x2 + b * 41) + ' ' + (YA + 23) + 'Z'; } else { var s = i > j ? -1 : 1; d = 'M' + (x1 + s * 19) + ' ' + (YB - 19) + 'L' + (x2 - s * 27) + ' ' + (YA + 27); h = 'M' + (x2 - s * 19) + ' ' + (YA + 19) + 'l' + -s * 27 + ' 7l' + s * 20 + ' 19Z'; }
    var nx = i === j ? x1 + b * 48 : (x1 + x2) / 2, ny = (YA + YB) / 2 + (i === j ? 4 : 0); return '<g opacity="' + (usu ? .45 : 1) + '"><path d="' + d + '" fill="none" stroke="#fffdf6" stroke-width="13"/><path' + (nw ? ' class="dr" pathLength="1"' : '') + ' d="' + d + '" fill="none" stroke="' + k + '" stroke-width="7"/><path d="' + h + '" fill="' + k + '"/>' + (no ? '<circle cx="' + nx + '" cy="' + ny + '" r="12" fill="' + k + '" stroke="#fff" stroke-width="2.5"/>' + T(nx, ny, 16, no, '#fff') : '') + '</g>';
  }
  // 筆算1つと、右の札。s＝{ w:[1だん,2だん,答え の 位→数], m:[小さい ます], ar:[[下,上]] 今の矢印, use:今の下の数字, maru:[さわる所], done:できた札の数, row:いまの だん, sel:'r0c1'・'m0c1', all:ますを ぜんぶ出す, nw }
  function hissan(q, s) {
    var r = '', nw = s.nw || {}, i, c, j;
    if (s.col != null) r += '<rect x="' + (X(s.col) - 33) + '" y="144" width="66" height="176" rx="10" fill="#fff0c2" stroke="#e0a100" stroke-width="3"/>';
    [['a', q.A, YA], ['b', q.B, YB]].forEach(function (l) { l[1].forEach(function (d, c) { var k = l[0] + c, j = l[0] === 'b' ? c : s.use, on = l[0] === 'b' ? s.use === c : (s.ar || []).some(function (a) { return a[1] === c; }); if ((s.maru || []).indexOf(k) >= 0) r += '<circle class="now" cx="' + X(c) + '" cy="' + l[2] + '" r="25" fill="#fff3c4" stroke="#ff8a1f" stroke-width="4" stroke-dasharray="7 5"/>'; else if (on) r += '<circle cx="' + X(c) + '" cy="' + l[2] + '" r="25" fill="' + USU[j] + '" stroke="' + IRO[j] + '" stroke-width="4"/>'; r += T(X(c), l[2], 42, d, on ? IRO[j] : ''); }); });
    r += T(X(2), YB, 36, '×') + '<path d="M60 121H352" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/><path d="M60 254H352" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/>';
    (s.ar || []).forEach(function (a) { r += yaji(a[0], a[1], '', nw.ar, 0); });
    for (j = 0; j < 3; j++) for (c = 0; c < 4; c++) {
      var y = j > 1 ? YS : YR[j], k = 'r' + j + 'c' + c, v = s.w[j][c], used = j > 1 || c >= j && c < j + 3, on = s.sel === k || (s.maru || []).indexOf(k) >= 0; if (used) r += '<rect x="' + (X(c) - 27) + '" y="' + (y - 20) + '" width="54" height="40" rx="8" stroke-width="' + (on ? 4 : 2.5) + '" ' + (on ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : v != null ? 'fill="' + USU[j] + '" stroke="' + IRO[j] + '"' : 'fill="#fbf8ef" stroke="' + (s.all && s.row !== j ? '#e4dabd' : '#bfb08a') + '" stroke-dasharray="6 5"') + '/>'; else if (j === 1 && !c && (s.w[1][1] != null || s.row === 1)) r += '<rect x="' + (X(0) - 27) + '" y="' + (y - 20) + '" width="54" height="40" rx="8" fill="#eef8ee"/>' + T(X(0), y, 34, 0, '#7fa888');
      r += T(X(c), y, 36, v, j > 1 ? '#2b2340' : IRO[j], nw[k] ? 'in' : '');
    }
    // くり上がりの 小さい数（1だん目は十の位、2だん目は百の位、たす所は十の位から）。いまの だんの分だけ 見せる
    [[1], [2], [1, 2, 3]].forEach(function (l, j) { if (s.row !== j) return; if (s.all) r += T(X(l[0] - 1), YM[j], 17, 'メモ', RED); l.forEach(function (c) { var k = 'm' + j + 'c' + c, v = s.m[j][c], on = s.sel === k; if (s.all || v != null) r += '<rect x="' + (X(c) - 16) + '" y="' + (YM[j] - 12) + '" width="32" height="23" rx="7" stroke-width="' + (on ? 3.5 : 2) + '" ' + (on || s.kur ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : 'fill="#fff" stroke="#e58a98"' + (v == null ? ' stroke-dasharray="4 4"' : '')) + '/>' + T(X(c), YM[j] - .5, 21, v, RED, nw[k] ? 'in' : ''); }); });
    // 右の札：かけた順
    for (i = 0; i < (s.done || 0); i++) { j = i >> 1; c = i % 2; if (i > 3) { r += '<g class="' + (s.nd === i ? 'in' : '') + '"><rect x="412" y="246" width="150" height="46" rx="12" fill="' + USU[2] + '" stroke="' + IRO[2] + '" stroke-width="3"/>' + T(487, 269, 24, 'たてに たす', IRO[2]) + '</g>'; continue; } y = 20 + i * 54; r += '<g class="' + (s.nd === i ? 'in' : '') + '"><rect x="412" y="' + y + '" width="150" height="46" rx="12" fill="' + USU[j] + '" stroke="' + IRO[j] + '" stroke-width="3"/><circle cx="436" cy="' + (y + 23) + '" r="15" fill="' + IRO[j] + '"/>' + T(436, y + 23, 20, i + 1, '#fff') + T(504, y + 23, 30, q.B[j] + ' × ' + q.A[c], IRO[j]) + '</g>'; }
    // さわる所。小さい ますは 上の線の あたりまで広げる
    var Z = []; if (s.tap === 'n') [['a', YA], ['b', YB]].forEach(function (l) { [0, 1].forEach(function (c) { Z.push([l[0] + c, X(c) - 34, l[1] - 30, 68, 62]); }); });
    if (s.tap === 'm') { for (j = 0; j < 3; j++) for (c = 0; c < 4; c++) if (j > 1 || c >= j && c < j + 3) Z.push(['r' + j + 'c' + c, X(c) - 34, (j > 1 ? YS : YR[j]) - 20, 68, 44]); [[1], [2], [1, 2, 3]].forEach(function (l, j) { if (s.row === j) l.forEach(function (c) { Z.push(['m' + j + 'c' + c, X(c) - 34, YM[j] - 16, 68, 28]); }); }); }
    return r + Z.map(function (z) { return '<rect data-c="' + z[0] + '" x="' + z[1] + '" y="' + z[2] + '" width="' + z[3] + '" height="' + z[4] + '" fill="transparent"/>'; }).join('');
  }

  function lesson() {
    var is = mix(IS), hi = mix(HI), E, box, q, s, help, miss = 0;
    function draw() { if (E.cast) E.cast.big(false); box.innerHTML = '<svg viewBox="0 0 588 318"><g transform="translate(' + (s.done == null ? 92 : 6) + ',4) scale(.97)">' + hissan(q, s) + '</g></svg>'; box.style.visibility = 'visible'; s.nw = {}; s.nd = -1; }
    function start(x) { q = calc(x[0], x[1]); s = { w: [{}, {}, {}], m: [{}, {}, {}] }; help = false; draw(); }
    function pt(x, y) { return function () { var g = box.querySelector('svg>g'), m = g && g.getScreenCTM(); return m && [[x * m.a + m.e, y * m.d + m.f]]; }; }
    function eq(t) { var e = document.querySelector('.hd .eq'); if (e) e.innerHTML = t; }
    // 数が ますへ とぶ。l＝[数, 終わりx, y, 色, 大きさ]。始まりは矢印の先の数字
    async function tobu(l, x, y) { var g = box.querySelector('svg>g'), e = l.map(function (z) { var t = E.mk('text', { 'text-anchor': 'middle', fill: z[3], stroke: '#fffdf6', 'stroke-width': 6, 'paint-order': 'stroke' }, g); t.textContent = z[0]; return t; }); await E.run(700, function (k) { k = k * k * (3 - 2 * k); l.forEach(function (z, i) { e[i].setAttribute('x', x + (z[1] - x) * k); e[i].setAttribute('y', y + (z[2] - y) * k + z[4] * .36); e[i].setAttribute('font-size', 40 + (z[4] - 40) * k); }); }); e.forEach(function (t) { t.remove(); }); }
    // j だん目の i 回目（0＝右の数、1＝左の数）の答えを書く
    async function kaku(j, i) {
      var r = q.R[j], l = [], n = {}; if (!i) { l.push([r.p[0] % 10, X(j), YR[j], IRO[j], 36]); if (r.c) l.push([r.c, X(j + 1), YM[j], RED, 21]); } else dg(r.v).forEach(function (d, k) { l.push([d, X(j + 1 + k), YR[j], IRO[j], 36]); });
      E.S('put'); await tobu(l, X(i) + (i ? -4 : 78), (YA + YB) / 2); if (E.out()) return;
      if (!i) { s.w[j][j] = r.p[0] % 10; n['r' + j + 'c' + j] = 1; if (r.c) { s.m[j][j + 1] = r.c; n['m' + j + 'c' + (j + 1)] = 1; } } else dg(r.v).forEach(function (d, k) { s.w[j][j + 1 + k] = d; n['r' + j + 'c' + (j + 1 + k)] = 1; }); s.nw = n; draw();
    }
    // 光る数字の どれかに さわる。ans＝正しい所。まちがえたら hint を出して、同じ所を指でさす
    function sawaru(maru, ans, hint, te) {
      s.maru = maru; s.tap = 'n'; draw(); E.none(); var p = pt(X(+ans[1]), ans[0] === 'a' ? YA : YB); E.te(te ? p : pt((X(0) + X(1)) / 2, ans[0] === 'a' ? YA : YB), te ? 700 : 6000);
      return new Promise(function (ok) { var f = E.fresh(); box.onclick = function (e) { var c = e.target.dataset && e.target.dataset.c; if (!c || f()) return; if (c !== ans) { E.S('no'); E.miss(c); miss++; s.maru = [ans]; if (ans[0] === 'a') { s.ar = [[s.use, +ans[1]]]; s.nw = { ar: 1 }; } draw(); E.hint(hint); E.te(p, 300); return; } box.onclick = null; E.te(); s.maru = []; s.tap = ''; E.S('get'); ok(); }; });
    }
    function siki(j, i) { return q.B[j] + ' × ' + q.A[i] + ' ＝ ' + q.R[j].p[i]; }
    async function issho() {
      start(is[0]); is.push(is.shift()); E.sign('👆'); s.done = 0;
      for (var j = 0; j < 2; j++) {
        s.row = j; s.ar = [];
        if (j) { s.use = null; E.say('Kc3'); await sawaru(['b0', 'b1'], 'b1', 'Kh3'); if (E.out()) return; }
        for (var i = 0; i < 2; i++) {
          s.use = j; s.ar = []; E.say(['Kc1', 'Kc2', 'Kc4', 'Kc5'][j * 2 + i]); await sawaru(['a0', 'a1'], 'a' + i, i ? 'Kh1' : 'Kh2', !j && !i); if (E.out()) return;
          s.ar = [[j, i]]; s.nw = { ar: 1 }; s.nd = j * 2 + i; s.done = j * 2 + i + 1; draw(); eq(siki(j, i)); await E.wait(900); if (E.out()) return; if (i && q.R[j].c) { eq(q.R[j].p[1] + ' ＋ <i>' + q.R[j].c + '</i> ＝ ' + q.R[j].v); s.kur = 1; draw(); await E.wait(1100); s.kur = 0; if (E.out()) return; } await kaku(j, i); await E.wait(700); if (E.out()) return;
        }
        if (j === 0) E.hit(1);
      }
      s.use = null; s.ar = []; s.row = 2; s.done = 5; s.nd = 4; E.say('Kc6'); draw(); await E.wait(700);
      for (var c = 0; c < q.S.length; c++) { if (E.out()) return; var t = q.S[c], n = {}; s.col = c; draw(); eq(t.l.length > 1 ? t.l.join(' ＋ ') + ' ＝ ' + t.t : '　'); await E.wait(750); if (E.out()) return; s.w[2][c] = t.t % 10; n['r2c' + c] = 1; if (t.up) { s.m[2][c + 1] = t.up; n['m2c' + (c + 1)] = 1; } s.nw = n; draw(); E.S('put'); await E.wait(450); }
      s.col = null; draw(); E.hit(2); E.S('get'); await E.tell('Kc7', q.a + ' × ' + q.b + ' ＝ ' + q.z); return !E.out();
    }
    // 数を1つ聞く（ムギと いっしょに の時）。2回まちがえたら 答えを見せて いっしょに
    function pad(t) {
      var f = E.fresh(), v = '', k = document.querySelector('.hd .sgk'); function lit() { eq(t + ' ＝ <b>' + (v || '　') + '</b>'); } k.innerHTML = '<div class="sgp">' + KEY() + '</div><button class="go hp" data-n="k">⭕ できた</button>'; lit();
      return new Promise(function (ok) { k.onclick = function (x) { var b = x.target.closest('button'), n = b && b.dataset.n; if (!n || f() || k.classList.contains('wt')) return; E.S('tap'); if (n === 'b') v = v.slice(0, -1); else if (n !== 'k') { v = (v.length > 1 ? '' : v) + n; } else if (v) { k.onclick = null; E.none(); return ok(+v); } lit(); k.querySelector('.go').classList.toggle('lit', !!v); }; });
    }
    function KEY() { return [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-n="b" aria-label="けす">⌫</button>'; }
    async function kiku(t, z) { for (var n = 0; ; n++) { var v = await pad(t); if (E.out()) return; if (v === z) break; E.S('no'); E.miss(v); if (n) break; E.hint('Kh4'); await E.wt(700); if (E.out()) return; } eq(t + ' ＝ <b>' + z + '</b>'); E.S('get'); await E.wait(450); }
    async function muji(j) {
      s.w[j] = {}; s.m[j] = {}; s.sel = ''; s.all = false; s.row = j; draw(); E.say('Km1'); await E.wait(900);
      if (j < 2) for (var i = 0; i < 2; i++) { if (E.out()) return; s.use = j; s.ar = [[j, i]]; s.nw = { ar: 1 }; draw(); await kiku(q.B[j] + ' × ' + q.A[i], q.R[j].p[i]); if (E.out()) return; if (i && q.R[j].c) await kiku(q.R[j].p[1] + ' ＋ ' + q.R[j].c, q.R[j].v); if (E.out()) return; await kaku(j, i); await E.wait(500); }
      else for (var c = 0; c < q.S.length; c++) { if (E.out()) return; var t = q.S[c]; s.col = c; draw(); if (t.l.length > 1) await kiku(t.l.join(' ＋ '), t.t); if (E.out()) return; s.w[2][c] = t.t % 10; if (t.up) s.m[2][c + 1] = t.up; draw(); await E.wait(300); }
      s.use = null; s.ar = []; s.col = null;
    }
    // 書く順は 右から左。だんの中だけ 次のますへ進む（小さい ますは、さわって使う）
    function nyuryoku() {
      var k = document.querySelector('.hd .sgk'), f = E.fresh(), was = ''; k.innerHTML = '<div class="sgp">' + KEY() + '</div><button class="hp" data-n="m">✋ たすけて</button><button class="go hp" data-n="k">⭕ できた</button>';
      function at(c) { return (c[0] === 'm' ? s.m : s.w)[+c[1]]; }
      function lit() { if (s.col != null && s.sel !== 'r2c' + s.col) s.col = null; s.row = +s.sel[1]; s.all = true; s.tap = 'm'; draw(); var b = k.querySelector('.go'), j = s.row, m = 0; for (var c in j > 1 ? q.W : q.R[j].w) if (s.w[j][c] == null) m++; b.classList.toggle('lit', !m); } lit();
      return new Promise(function (ok) {
        function done(x) { k.onclick = box.onclick = null; E.te(); E.none(); s.tap = ''; ok(x); }
        box.onclick = function (e) { var c = e.target.dataset && e.target.dataset.c; if (!c || f()) return; E.S('tap'); s.sel = c; was = ''; s.ar = []; s.use = null; lit(); };
        k.onclick = function (e) { var b = e.target.closest('button'), n = b && b.dataset.n, c = s.sel, i; if (!n || f() || k.classList.contains('wt')) return; E.S('tap'); if (n === 'm') return done('m'); if (n === 'k') { if (Object.keys(s.w[s.row]).length) done('k'); return; }
          if (n === 'b') { if (at(c)[c[3]] == null && was) s.sel = was; delete at(s.sel)[s.sel[3]]; return lit(); }
          at(c)[c[3]] = +n; was = c; i = +c[3] + 1; if (c[0] === 'r') { if (i < (+c[1] > 1 ? 4 : +c[1] + 3)) s.sel = 'r' + c[1] + 'c' + i; } else s.sel = 'r' + c[1] + 'c' + c[3]; lit(); };
      });
    }
    function same(j) { var g = j > 1 ? q.W : q.R[j].w; for (var c = 0; c < 4; c++) if (s.w[j][c] !== g[c] && !(s.w[j][c] === 0 && g[c] === undefined)) return false; return true; }
    async function hitori() {
      var ng = [0, 0, 0], j = 0; start(hi[0]); hi.push(hi.shift()); s.sel = 'r0c0'; E.sign('✏️'); E.say(E.at ? 'Kd2' : 'Kd1', q.a + ' × ' + q.b);
      for (;;) {
        var r = await nyuryoku(); if (E.out()) return; for (j = 0; j < 3 && same(j);) j++;
        if (r === 'k' && j > 2) { s.sel = ''; s.col = null; s.all = false; s.row = null; draw(); E.S('get'); E.hit(2); return !help; }
        if (r === 'k' && !Object.keys(s.w[j]).length) { s.sel = 'r' + j + 'c' + (j === 1 ? 1 : 0); s.ar = []; s.use = null; E.S('get'); if (j === 1) E.hit(1); E.say(j > 1 ? 'Kd4' : 'Kd3', q.a + ' × ' + q.b); continue; }
        var w = s.w[j]; E.miss(r === 'm' ? 'm' : [3, 2, 1, 0].map(function (c) { return w[c] == null ? '' : w[c]; }).join('')); if (r !== 'm') E.S('no');
        if (r === 'm' || ++ng[j] > 1) { help = true; await muji(j); if (E.out()) return; if (j > 1) { s.sel = ''; s.row = null; draw(); E.S('get'); E.hit(2); await E.wait(600); return false; } s.sel = 'r' + (j + 1) + 'c' + (j ? 0 : 1); if (Object.keys(s.w[j + 1]).length) s.w[j + 1] = {}; E.say(j ? 'Kd4' : 'Kd3', q.a + ' × ' + q.b); continue; }
        // どこを見なおすか。右の数字まで合っていれば、2つ目の かけ算（ななめ）を矢印で。2だん目を 1つ左から書いていない形は、書く所を光らせる
        var g = j > 1 ? q.W : q.R[j].w, c = 0, z; while (c < 4 && w[c] === g[c]) c++;
        if (j > 1) { z = q.S[c] && q.S[c - 1] && q.S[c - 1].up ? 'Kh6' : 'Kh5'; s.sel = 'r2c' + Math.min(c, 3); s.col = Math.min(c, 3); } else { s.use = j; z = c > j ? (Object.keys(w).length < 2 || w[j + 1] === q.R[j].p[1] % 10 && q.R[j].c ? (Object.keys(w).length < 2 ? 'Kh1' : 'Kh6') : 'Kh1') : 'Kh2'; s.ar = [[j, c > j ? 1 : 0]]; s.sel = 'r' + j + 'c' + Math.max(c, j); if (j && w[2] === undefined && w[1] !== undefined && !c) z = 'Kh2'; }
        for (var i = c; i < 4; i++) delete w[i]; s.all = true; s.nw = { ar: 1 }; draw(); E.hint(z); await E.wt(900); if (E.out()) return;
      }
    }
    return {
      cls: 'k2', css: CSS, ji: true, kara: 2, hello: 'Io1', quick: [['1', '👣 いっしょに', 'go'], ['2', '✏️ ひとりで']], ready: function (o) { return Promise.race([Promise.all([o.bg, o.bg2, o.bgf].concat(o.cast ? o.cast.urls() : []).filter(Boolean).map(function (u) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = u; }); })), new Promise(function (ok) { setTimeout(ok, 8000); })]); },
      al: { h8: 'Io2', h9: 'Io3', mjh: 'Io4', h0: 'Io4', ka: 'Ika', k7: 'Ik7', u1: 'Iu1', y1: 'Iy1', y2: 'Iy2', mjg: 'Ign', gn: 'Ign', z1: 'Iz1', z3: 'Iz3', x0b: 'Ix0', kb2: 'Ikb' },
      one: async function (e) { E = e; box = E.box; if (E.cast) E.cast.who(['t', 'a']); if (!E.at && E.sub < 2) return issho(); var ok = await hitori(); if (E.out() || !ok) return ok; if (!E.at) await E.tell('Kd5', q.a + ' × ' + q.b + ' ＝ ' + q.z); return !E.out(); }
    };
  }
  root.Kake22 = { lesson: lesson, calc: calc, IS: IS, HI: HI };
  if (typeof module !== 'undefined') module.exports = root.Kake22;
})(typeof window === 'undefined' ? globalThis : window);
