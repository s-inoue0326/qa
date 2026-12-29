// アイドルが教える「かけ算の 筆算（くり上がり）」。場面・たまご・木は hodoki.js と同じで、1まい分の中身だけ替える。Hodoki.play({ …, ido: true, les: Kakezan.lesson(), cast: Idol.cast(…) })
//   1まい目「いっしょに」：2けた×1けた。タイチが1つずつ聞き、アヤメが くり上がりを たし忘れる → どの数を忘れたかを お子さんが見つける（まちがえるのは アイドルの方。「できない子」にしない）
//   2まい目：3けた×1けた。聞く所は同じで、説明は無し　3まい目：筆算だけ。どの ますからでも。赤い ますは仮のメモで 採点しない
//   3まい目で「たすけて」か 2回目のまちがい → ムギが来て、2まい目と同じ聞き方で いっしょに。その後、ちがう数で もう一度
// 書き方は 本人の決定（2026-12-28）：十と百の上に小さい ますを2段。よこに「24＋1」の式は出さない。問題の文は消さない・いま使う数を赤く囲む・さわっただけで進まない（README「問題と解説の決まり」）
// 数の選び方：くり上がりは「一→十」と「十→百」の2回。上の3つの数（c1・m・d）は ぜんぶちがう数。たして また くり上がる組（467×9 など）は 入れない（次の授業）
(function (root) {
  'use strict';
  var SET2 = [['Ip', 57, 3], ['Iq', 96, 4], ['Ir', 73, 4]], SET3 = [[163, 4], [157, 3], [136, 7], [143, 6], [128, 7], [246, 3], [164, 3], [138, 6]].filter(function (x) { return ok3(calc(x[0], x[1])); });
  function calc(a, b) { var s = ('00' + a).slice(-3), h = +s[0], t = +s[1], o = +s[2], p1 = o * b, p2 = t * b, c1 = Math.floor(p1 / 10), m = p2 % 10, d = Math.floor(p2 / 10); return { a: a, b: b, h: h, t: t, o: o, p1: p1, p2: p2, c1: c1, m: m, d: d, x: m + c1, y: h * b + d, z: a * b }; }
  function ok3(q) { return q.x < 10 && q.y < 10 && q.c1 && q.d; }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  var CSS = '.sg.hd.ka{background-color:#f0d3ad}.hd.ka .mj{position:absolute;z-index:2;width:588px;height:318px;transform-origin:0 0;background:#fffdf6;border:4px solid #4a3a2a;border-radius:22px;box-shadow:0 6px 0 rgba(0,0,0,.35);overflow:hidden;visibility:hidden}.hd.ka .mj svg{position:absolute;inset:0;width:100%;height:100%}.hd.ka .mj text{font-weight:800}.ka .mj .now{animation:hdn .9s ease-in-out infinite alternate}.ka .mj .in{animation:hdf .5s ease-out}.ka .mj [data-c]{cursor:pointer}'
    + '.hd.ka .top{right:10px;justify-content:space-between;pointer-events:none}.hd.ka .top button{pointer-events:auto}.hd.ka .cl{height:clamp(330px,41vh,392px)}.hd.ka .cl{z-index:3;pointer-events:none}.hd.ka .cl>*{pointer-events:auto}.hd.ka .sgs{position:relative;min-height:3.2em;margin-top:16px;padding-top:12px}.hd.ka .sgt .hn{font-size:max(13px,.84em)}.hd.ka .sgt .eq{white-space:nowrap;font-size:1.25em;line-height:1.2}.hd.ka .sgt .eq b{display:inline-block;min-width:1.7em;padding:0 .2em;border:3px solid #ff8a1f;border-radius:10px;background:#fff6d2;color:#1d6b2f}.hd.ka .sgk .a3{font-size:38px;min-width:90px;min-height:78px}'
    + '@media(max-width:480px) and (orientation:portrait){.sg.hd.ka .cl{height:clamp(338px,49vh,372px)}.sg.hd.ka .sgp button{min-height:46px}.sg.hd.ka .sgp{gap:6px}.sg.hd.ka .sgk .hp,.sg.hd.ka .sgk .go{min-height:46px}.hd.ka .sgk{padding:7px 8px 8px;gap:7px}.hd.ka .sgs{padding-bottom:4px;line-height:1.25}}@media(max-width:480px){.sg.hd.ka .sgs{font-size:17px;min-height:4em}.hd.ka .sgt .eq{font-size:1.15em}}@media(orientation:landscape){.sg.hd.ka .sgt .eq{font-size:1.02em}.sg.hd.ka .cl{width:35%;height:auto;justify-content:flex-start;padding-top:12px}.hd.ka .sgs{min-height:5.6em}}@media(orientation:landscape) and (min-height:481px){.sg.hd.ka .cl{padding-top:30px}.hd.ka .sgs{padding-top:24px}.hd.ka .sgs [data-r]{position:absolute;right:8px;top:-28px;margin:0}.hd.ka .sgt .eq{font-size:1.15em}}@media(max-height:480px){.sg.hd.ka .sgp,.sg.hd.ka .sgp.p1{grid-template-columns:repeat(4,minmax(0,1fr))}.hd.ka .sgk{padding:6px 8px;gap:6px}.hd.ka .nm{font-size:13px;top:-13px}.sg.hd.ka .sgs{font-size:14px;margin-top:0;min-height:5em}.sg.hd.ka .cl{padding-top:16px}.hd.ka .sgk .a3{min-height:52px;font-size:26px;min-width:64px}}';
  var RED = '#d3203f', X = { h: 112, t: 184, o: 256 }, CEL = { c2: ['h', 0], m: ['t', 0], d: ['h', 1], c1: ['t', 1] };
  function T(x, y, z, t, c, cls) { return t === '' || t == null ? '' : '<text x="' + x + '" y="' + y + '" font-size="' + z + '" text-anchor="middle" fill="' + (c || '#2b2340') + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</text>'; }
  // 筆算1つ。s＝{ v: 入れた数 { c1・m・d・c2・o・t・h }, on: いま入れる所, li: 赤く囲む所（xh・xt・xo・xb・c1・m・d）, all: ますを全部出して さわれる, nw: いま入った所 }
  function hissan(q, s) {
    var r = '', v = s.v, li = s.li || [], on = s.on || [], nw = s.nw || [], D = { h: q.h || '', t: q.t, o: q.o };
    function box(x, y, w, h, k, small) { var o = on.indexOf(k) >= 0; return o || s.all || !small ? '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="9" stroke-width="3.5" ' + (o ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : 'fill="#fffdf6" stroke="' + (small ? '#e58a98' : '#b3a684') + '" stroke-dasharray="7 6"') + '/>' : ''; }
    function maru(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="11" fill="none" stroke="' + RED + '" stroke-width="5"/>'; }
    for (var k in CEL) { var c = CEL[k], x = X[c[0]], y = 6 + c[1] * 40, has = v[k] !== '' && v[k] != null; r += box(x - 24, y, 48, 36, k, true) + (has ? T(x, y + 30, 32, v[k], RED, nw.indexOf(k) >= 0 ? 'in' : '') : '') + (li.indexOf(k) >= 0 ? maru(x - 25, y - 1, 50, 38) : ''); }
    ['h', 't', 'o'].forEach(function (c) { r += T(X[c], 138, 58, D[c]) + (li.indexOf('x' + c) >= 0 ? maru(X[c] - 27, 91, 54, 56) : ''); r += box(X[c] - 31, 222, 62, 66, c) + T(X[c], 276, 58, v[c], s.col || '#1d6b2f', nw.indexOf(c) >= 0 ? 'in' : ''); });
    r += T(X.o, 200, 58, q.b) + (li.indexOf('xb') >= 0 ? maru(X.o - 27, 153, 54, 56) : '') + T(54, 198, 46, '×') + '<path d="M30 214H292" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/>';
    if (s.all) r += [['c2', 76, 0, 72, 44], ['m', 148, 0, 72, 44], ['d', 76, 44, 72, 44], ['c1', 148, 44, 72, 44], ['h', 76, 216, 72, 90], ['t', 148, 216, 72, 90], ['o', 220, 216, 72, 90]].map(function (z) { return '<rect data-c="' + z[0] + '" x="' + z[1] + '" y="' + z[2] + '" width="' + z[3] + '" height="' + z[4] + '" fill="transparent"/>'; }).join('');
    return r;
  }

  function lesson() {
    var two = mix(SET2), three = mix(SET3), E, box, q, s, help, miss;
    function draw() { if (E.cast && E.cast.big(false)) { box.style.animation = 'none'; box.getBoundingClientRect(); box.style.animation = 'hdf .25s .4s both'; }   /* 人が 上の段へ よけてから 紙を出す */ var ay = s.ay; box.innerHTML = '<svg viewBox="0 0 588 318">' + '<g transform="translate(' + (ay ? -14 : 134) + ',8)">' + hissan(q, s) + '</g>' + (ay ? '<g transform="translate(302,6)"><rect x="0" y="0" width="282" height="300" rx="16" fill="#fdeee4" stroke="#8a4d2c" stroke-width="4"/>' + T(47, 36, 25, 'アヤメ', '#8a4d2c') + T(47, 64, 25, 'の 紙', '#8a4d2c') + '<g transform="translate(8,18) scale(.92)">' + hissan(q, { v: ay, li: s.ayl, on: [], col: '#8a4d2c' }) + '</g></g>' : '') + '</svg>'; box.style.visibility = 'visible'; s.nw = []; }   // すっと出るのは 書いた時の1回だけ（かき直すたびに うすく見えると、答えのヒントに見える）
    function put(o, on, li) { s.nw = Object.keys(o); for (var k in o) s.v[k] = o[k]; s.on = on || []; s.li = li || []; draw(); }
    function start(n) { q = n; s = { v: {} }; help = false; miss = 0; draw(); }
    // 数を入れる。two＝2けたまで（できた で決まる）、ちがえば押した時に決まる。入れた数は、式の □ に出る
    function pad(eq, two) {
      var f = E.fresh(), v = '', k = document.querySelector('.hd .sgk'), e = document.querySelector('.hd .eq'); function lit() { e.innerHTML = eq + ' ＝ <b>' + (v || '　') + '</b>'; }
      k.innerHTML = '<div class="sgp' + (two ? '' : ' p1') + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + (two ? '<button data-n="b" aria-label="けす">⌫</button>' : '') + '</div>' + (two ? '<button class="go hp" data-n="k">⭕ できた</button>' : ''); lit();
      return new Promise(function (ok) { k.onclick = function (x) { var b = x.target.closest('button'), n = b && b.dataset.n; if (!n || f() || k.classList.contains('wt')) return; E.S('tap'); if (n === 'b') { v = v.slice(0, -1); return lit(); } if (n !== 'k') { v = (v.length > 1 ? '' : v) + n; lit(); k.querySelector('.go') && k.querySelector('.go').classList.add('lit'); if (two) return; } if (!v) return; k.onclick = null; E.none(); ok(+v); }; });
    }
    // 1つ聞く。まちがえたら 1回目＝言葉、2回目＝別の言葉、3回目＝答えを見せて いっしょに（その問題では からは割れない）
    async function kiku(no, eq, z, h, li) {
      s.li = li; draw(); for (var n = 1; ; n++) { if (n === 1) E.say(no); var v = await pad(eq, z > 9); if (E.out()) return; if (v === z) break; E.S('no'); E.miss(v); miss++; if (n > 2) { help = true; E.hint('Ihg'); break; } E.hint(n < 2 ? h(v) : 'Ih2'); await E.wt(900); if (E.out()) return; }
      document.querySelector('.hd .eq').innerHTML = eq + ' ＝ <b>' + z + '</b>'; if (!(n > 2)) E.S('get'); return true;
    }
    function kuku() { return 'Ih1'; }
    async function rest(ms) { await E.wait(ms); if (n3()) await E.heard(); } function n3() { return help; }
    // 1まい目：アヤメと いっしょに
    async function issho() {
      var p = two.shift(), N = p[0]; two.push(p); start(calc(p[1], p[2]));
      if (!await kiku(N + '1', q.o + ' × ' + q.b, q.p1, kuku, ['xo', 'xb'])) return; put({ o: q.p1 % 10, c1: q.c1 }, [], ['o', 'c1']); await rest(300); if (E.out()) return; await E.tell(N + '2', q.o + ' × ' + q.b + ' ＝ ' + q.p1); if (E.out()) return;
      if (!await kiku(N + '3', q.t + ' × ' + q.b, q.p2, kuku, ['xt', 'xb'])) return; put({ m: q.m, d: q.d }, [], ['m', 'd']); await rest(300); if (E.out()) return; await E.tell(N + '4', q.t + ' × ' + q.b + ' ＝ ' + q.p2); if (E.out()) return;
      // アヤメが たし忘れる。上の3つの小さい数から えらぶ
      s.li = []; s.ay = Object.assign({}, s.v, { t: q.m, h: q.d }); draw(); await E.tell(N + '5'); if (E.out()) return; E.say('I6'); s.ayl = ['c1', 'm', 'd']; draw();
      for (var l = mix([q.c1, q.m, q.d]), bad = 0; ;) { var v = +await E.ask(l.map(function (x) { return [x, x, 'a3']; })); if (E.out()) return; if (v === q.c1) break; E.S('no'); E.miss(v); miss++; bad++; l = l.filter(function (x) { return x !== v; }); if (bad > 1) help = true; E.hint('I6h'); await E.wt(700); if (E.out()) return; }
      s.ayl = ['c1']; draw(); E.S('get'); E.hit(1); E.say(N + '7'); await E.heard(); if (E.out()) return; s.ay = null;
      if (!await kiku(N + '8', q.m + ' ＋ ' + q.c1, q.x, function () { return 'Ihs'; }, ['m', 'c1'])) return; put({ t: q.x }); await rest(300); if (E.out()) return; put({ h: q.d }, [], []); E.hit(2); await E.tell(N + '9'); return !help;
    }
    // 3けたを1つずつ。big＝ムギと いっしょに（3まい目の たすけて）
    async function jun(first, big) {
      if (!await kiku(first ? 'Ib0' : 'Ib1', q.o + ' × ' + q.b, q.p1, kuku, ['xo', 'xb'])) return; put({ o: q.p1 % 10, c1: q.c1 }); await rest(700); if (E.out()) return;
      if (!await kiku('Ib2', q.t + ' × ' + q.b, q.p2, kuku, ['xt', 'xb'])) return; put({ m: q.m, d: q.d }); E.hit(1); await rest(700); if (E.out()) return;
      if (!await kiku(big ? 'Ib3m' : 'Ib3', q.m + ' ＋ ' + q.c1, q.x, function () { return 'Ihs'; }, ['m', 'c1'])) return; put({ t: q.x }); await rest(600); if (E.out()) return;
      if (!await kiku('Ib4', q.h + ' × ' + q.b + ' に ' + q.d + 'を たす', q.y, function () { return 'Ihh'; }, ['xh', 'xb', 'd'])) return; put({ h: q.y }, [], []); E.hit(2); await rest(500); return !E.out();
    }
    // 3まい目：筆算だけ。始めは一の位。どの ますも さわれば入れられる
    function nyuryoku() {
      var k = document.querySelector('.hd .sgk'), f = E.fresh(), was = ''; k.innerHTML = '<div class="sgp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-n="b" aria-label="けす">⌫</button></div><button class="hp" data-n="m">✋ たすけて</button><button class="go hp" data-n="k">⭕ できた</button>';
      var NX = { o: 'c1', c1: 'm', m: 'd', d: 't', t: 'h' };   // 書く順（一の位 → くり上がり → 十のかけ算 → 十の位 → 百の位）。メモは とばして、ますを さわってもよい
      function lit() { s.on = [s.sel]; s.all = true; s.nw = []; draw(); var b = k.querySelector('.go'); if (b) b.classList.toggle('lit', !!(s.v.o != null && s.v.t != null && s.v.h != null)); } lit();
      return new Promise(function (ok) {
        box.onclick = function (e) { var c = e.target.dataset && e.target.dataset.c; if (!c) return; E.S('tap'); s.sel = c; was = ''; lit(); };
        function done(x) { k.onclick = box.onclick = null; E.none(); s.all = false; s.on = []; ok(x); }
        k.onclick = function (e) { var b = e.target.closest('button'), n = b && b.dataset.n, v = s.v, c = s.sel; if (!n || f() || k.classList.contains('wt')) return; E.S('tap'); if (n === 'm') return done('m'); if (n === 'k') { if (v.o != null && v.t != null && v.h != null) done(+(String(v.h) + v.t + v.o)); return; }
          if (n === 'b') { if (v[c] == null && was) s.sel = was; delete v[s.sel]; return lit(); } v[c] = +n; was = c; s.sel = NX[c] || c; lit(); };
      });
    }
    async function hitori() {
      s.sel = 'o'; for (var n = 1; ; n++) {
        if (n === 1) E.say(E.at ? 'Ic2' : 'Ic1', q.a + ' × ' + q.b); var v = await nyuryoku(); if (E.out()) return; if (v === q.z) { draw(); E.S('get'); E.hit(2); return true; }
        E.miss(v); miss++; if (v !== 'm') E.S('no'); if (v === 'm' || n > 1) { help = true; s = { v: {} }; draw(); E.say('Im1'); await E.heard(); if (E.out()) return; await jun(false, true); return false; }
        // どこを見なおすか：くり上がりの たし忘れ → アヤメ「わたしも そこで まちがえた」。ほかは その位だけ
        var O = s.v.o !== q.p1 % 10, W = s.v.t !== q.x, H = s.v.h !== q.y; E.hint(!O && (W && s.v.t === q.m || H && !W && s.v.h === q.h * q.b % 10) ? 'Ica' : O ? 'Ico' : W ? 'Ict' : 'Ich'); s.sel = O ? 'o' : W ? 't' : 'h'; delete s.v[s.sel]; draw(); await E.wt(900); if (E.out()) return;
      }
    }
    return {
      cls: 'ka', css: CSS, ji: true, hello: 'Io1', quick: [['1', '👣 いっしょに', 'go'], ['2', '🔢 ひとりで']], ready: function (o) { return Promise.race([Promise.all([o.bg, o.bg2, o.bgf].concat(o.cast ? o.cast.urls() : []).filter(Boolean).map(function (u) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = u; }); })), new Promise(function (ok) { setTimeout(ok, 8000); })]); },
      al: { h8: 'Io2', h9: 'Io3', mjh: 'Io4', h0: 'Io4', ka: 'Ika', t6: 'It6', k7: 'Ik7', u1: 'Iu1', y1: 'Iy1', y2: 'Iy2', mjg: 'Ign', gn: 'Ign', z1: 'Iz1', z3: 'Iz3', x0b: 'Ix0', kb2: 'Ikb' },
      one: async function (e) {
        E = e; box = E.box; if (E.cast) E.cast.who(['t', 'a']);
        if (!E.at && !E.sub) return issho();
        var x = three.shift(); three.push(x); start(calc(x[0], x[1]));
        if (!E.at && E.sub === 1) { if (!await jun(true)) return; if (help) { return false; } E.say('Ib5'); await E.heard(); return !E.out(); }
        var ok = await hitori(); if (E.out() || !ok) return ok; E.say(miss ? 'Iy1' : 'Iy2'); await E.heard(); if (E.out() || E.at) return true; await E.tell('Ima'); return !E.out();
      }
    };
  }
  root.Kakezan = { lesson: lesson, calc: calc, SET2: SET2, SET3: SET3 };
})(window);
