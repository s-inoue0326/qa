// 3けたの くり下がりの短い授業。小2のお子さん向け、2まいの からで 1〜2分。kata 1＝127−54 の形（100から 1回 かりる）→ kata 2＝131−57 の形（2回 かりる）の順に、別の日に出す
// 場面・たまご・木は hodoki.js と同じで、1まい分の中身だけ替える。Hodoki.play({ …, les: Hiku3.lesson({ KY, kata: 1か2 }) })。js/kurai.js（位の部屋の絵）が要る
//   1まい目「いっしょに」：位の部屋の絵（100＝青い板・10＝緑の棒・1＝だいだいの玉）で 引ける？→かりる→とる→のこり。宿題のヒントと同じ絵・同じ言葉
//     その後、同じ数の筆算で、となりの数字に さわって 10を かりる（絵で した事が、筆算の どこに書いてあるかを つなぐ。2回とも同じ さわり方＝「同じ事を2回」）
//   2まい目「ひとりで」：筆算だけ。となりの数字に さわると かりられる（さわらずに 答えを書いてもよい）。1回目のまちがい＝見る所を指でさす、2回目か「たすけて」＝絵で、一の位から答えまで通して いっしょに（1つの位だけで切らない。本人 2027-01-01）→ その後、ちがう数で もう一度
// 10−8 を覚えていなくても進める（絵で のこりを数える）。声が無くても分かる。まちがいは「ちがう」と言わない（README「問題と解説の決まり」）
// 効いたかを見るため、宿題で止まった 132−58・143−76 は 授業に出さない（後で その問題が ヒントなしで解けるかを見る）
// 数の選び方：小さい方から引いた答え（8−2 など）が、正しい答えと同じ数になる組（差が5。十の位は 借りた後の数でも見る）は入れない
(function (root) {
  'use strict';
  // KATA[0]＝100から だけ かりる形（小2のお子さんが 12-30 に いちばん多く止まった形。118−45・125−70 は宿題の問題なので 授業には出さない）、KATA[1]＝2回 かりる形
  var KATA = [{ is: [[127, 54], [138, 56], [149, 63]], hi: [[136, 72], [129, 37], [117, 34], [146, 82], [128, 46], [159, 84], [119, 36]] }];
  var IS = [[131, 57], [124, 56], [151, 64], [143, 65]], HI = [[145, 78], [134, 58], [161, 93], [152, 85], [123, 45], [143, 56], [146, 79], [154, 68]]; KATA.push({ is: IS, hi: HI });
  function calc(a, b) { var t = Math.floor(a / 10) % 10, o = a % 10, z = a - b; return { a: a, b: b, h: Math.floor(a / 100), t: t, o: o, bt: Math.floor(b / 10), bo: b % 10, z: z, zt: Math.floor(z / 10), zo: z % 10 }; }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function ruby(t) { return String(t).replace(/([一-龥々]+)《([^》]*)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  var CSS = '.h3 .sgk.mada .sgp button{opacity:.42}.hd.h3 .mj{position:absolute;z-index:2;width:588px;height:318px;transform-origin:0 0;background:#fffdf6;border:4px solid #4a3a2a;border-radius:22px;box-shadow:0 6px 0 rgba(0,0,0,.35);overflow:hidden;visibility:hidden}.hd.h3 .mj svg{position:absolute;inset:0;width:100%;height:100%}.hd.h3 .mj text{font-weight:800}.h3 .mj .now{animation:hdn .9s ease-in-out infinite alternate}.h3 .mj .in{animation:hdf .5s ease-out}.h3 .mj [data-c]{cursor:pointer}'
    + '.hd.h3 .cl{height:clamp(330px,43vh,428px)}.hd.h3 .sgt em.hn{font-size:.92em}.hd.h3 .sgt .eq{white-space:nowrap;font-size:1.2em;letter-spacing:-.02em;line-height:1.2;color:#2b2340}body>.ov.kri{position:fixed;inset:0;z-index:50}'
    + '@media(max-width:480px) and (orientation:portrait){.sg.hd.h3 .cl{height:clamp(320px,47vh,366px)}.sg.hd.h3 .sgp button{min-height:46px}.sg.hd.h3 .sgp{gap:6px}.sg.hd.h3 .sgk .hp,.sg.hd.h3 .sgk .go{min-height:46px}.hd.h3 .sgk{padding:7px 8px 8px;gap:7px}.hd.h3 .sgs{line-height:1.25}}@media(max-width:480px){.sg.hd.h3 .sgs{font-size:17px}.hd.h3 .sgs .do{width:44px;height:44px;font-size:25px}.hd.h3 .sgt:has(.hn:not(:empty)) span{display:none}}@media(max-width:480px) and (max-height:700px) and (orientation:portrait){.sg.hd.h3 .cl{height:318px}.sg.hd.h3 .sgs{font-size:16px}}@media(orientation:landscape){.sg.hd.h3 .cl{width:35%;height:auto;justify-content:center}.hd.h3 .sgs .do{display:none}.hd.h3 .sgt .eq{font-size:1.05em}}@media(max-height:480px){.sg.hd.h3 .sgp{grid-template-columns:repeat(4,minmax(0,1fr))}.hd.h3 .sgk{padding:6px 8px;gap:6px}.sg.hd.h3 .sgs{font-size:14px}}';
  var RED = '#d3203f', X = { h: 188, t: 294, o: 400 }, IRO = { h: '#1f6fd0', t: '#1d8a3c', o: '#d9480f' };
  function T(x, y, z, t, c, cls) { return t === '' || t == null ? '' : '<text x="' + x + '" y="' + y + '" font-size="' + z + '" text-anchor="middle" fill="' + (c || '#2b2340') + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</text>'; }
  // 先が ぬりつぶした三角の、曲がった矢印。(x0,y0)→(x1,y1)、(cx,cy)＝ふくらむ所
  function yj(x0, y0, x1, y1, cx, cy, c, w) { var a = Math.atan2(y1 - cy, x1 - cx), g = 15, p = function (k, t) { return (x1 - g * k * Math.cos(a) - t * Math.sin(a)).toFixed(1) + ' ' + (y1 - g * k * Math.sin(a) + t * Math.cos(a)).toFixed(1); }, d = 'M' + x0 + ' ' + y0 + 'Q' + cx + ' ' + cy + ' ' + p(.8, 0), h = 'M' + p(0, 0) + 'L' + p(1, 9.5) + 'L' + p(1, -9.5) + 'Z'; return '<path d="' + d + h + '" fill="none" stroke="#fffdf6" stroke-width="' + (w + 6) + '" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/><path d="' + h + '" fill="' + c + '" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"/>'; }
  function maru(x, y, n, c) { return '<circle cx="' + x + '" cy="' + y + '" r="11" fill="' + c + '" stroke="#fffdf6" stroke-width="2.5"/>' + T(x, y + 5.8, 16, n, '#fff'); }
  // となりから 10を かりる赤い矢印。n＝①②。u＝今は見なくてよい（うすく）。番号は、線に重ねず 上に置く（重ねると つぶれて見えた。本人 2026-12-31）
  function ya(a, b, y0, y1, n, on, u) { var x0 = X[a] + (a === 't' ? 28 : 17), x1 = X[b] - 29, cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 18, my = y0 / 4 + cy / 2 + y1 / 4; return '<g class="' + (on ? 'in' : '') + '"' + (u ? ' opacity=".25"' : '') + '>' + yj(x0, y0, x1, y1, cx, cy, RED, 5) + (n ? maru(cx, my - 17, n, RED) : '') + '</g>'; }
  // いま ひく所：下の数から 上の数へ 青い矢印（本人 2026-12-31「10と8を戦わせるような」）。かりた後は 10へ向かい、右に 順番を書く（まず 10 − 8、のこりに ＋ 4。①②は かりた順の番号とまぎれるので使わない）。答えの数は書かない
  function tata(q, s, c) { var k = c === 'o' ? s.k1 : s.k2, y1 = !k ? 142 : c === 'o' ? 92 : 56, x = X[c] + 25, ok = c === 'o' || q.K1 || s.v.b === q.t - 1, m = c === 'o' ? q.o : q.K1 ? q.t : s.v.b, B = '#1f6fd6'; return '<g class="in">' + yj(x - 3, 190, x, y1, x + 44, (190 + y1) / 2, B, 5.5) + (k && ok ? '<rect x="462" y="36" width="154" height="' + (m ? 146 : 76) + '" rx="14" fill="#eaf3ff" stroke="' + B + '" stroke-width="2.5"/>' + T(539, 61, 21, 'まず', B) + T(539, 99, 37, '<tspan fill="' + RED + '">10</tspan> − ' + (c === 'o' ? q.bo : q.bt), '#2b2340') + (m ? T(539, 132, 21, 'のこりに', B) + T(539, 170, 37, '＋ <tspan fill="' + (c === 'o' ? IRO.o : q.K1 ? IRO.t : RED) + '">' + m + '</tspan>', '#2b2340') : '') : '') + '</g>'; }
  // 筆算1つ。s＝{ k1・k2：1回目・2回目を かりたか, v: { b 十の位の新しい数, o, t }, sel: いま入れる ます, hot: 目立たせる位, tap: さわれる, nw: いま出た物 }
  // 次に かりる位。'' ＝かりなくてよい・もう かりた
  function karu(q, s) { return s.sel === 'b' || !s.sel ? '' : s.sel === 'o' ? !q.K1 && !s.k1 ? 't' : '' : !q.K1 && !s.k1 && s.v.o == null ? 't' : !s.k2 ? 'h' : ''; }
  function hissan(q, s) {
    var r = '', v = s.v, nw = s.nw || '', ks = s.kar || karu(q, s), ima = !ks && (s.sel === 'o' || s.sel === 't') && v[s.sel] == null ? s.sel : '';   // ks＝先に かりる位（'t'・'h'）。かりるまで 答えの ますは黄色にしない（もう答えを入れる番に見えるため。本人 2026-12-31）
    function box(k, x, y, w, h) { var on = s.sel === k && !(ks && k !== 'b'); return '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="9" stroke-width="4" ' + (on ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : 'fill="#fffdf6" stroke="#b3a684" stroke-dasharray="7 6"') + '/>'; }
    function cut(x) { return '<path class="' + (nw === 'k' ? 'in' : '') + '" d="M' + (x - 24) + ' 158l48 -44" stroke="' + RED + '" stroke-width="6" stroke-linecap="round"/>'; }
    if (ks && (s.oshi || s.kar)) r += '<rect class="now" x="' + (X[ks] - 34) + '" y="107" width="68" height="57" rx="13" fill="#fff0a8" stroke="#ffb52e" stroke-width="5"/>';
    ['h', 't', 'o'].forEach(function (c, i) { if (s.hot === c) r += '<rect x="' + (X[c] - 48) + '" y="2" width="96" height="' + (c === 'h' ? 168 : 304) + '" rx="14" fill="#fff4c2" stroke="#ffb800" stroke-width="5"/>'; r += '<rect x="' + (X[c] - 25) + '" y="5" width="50" height="25" rx="8" fill="' + IRO[c] + '"/>' + T(X[c], 24, 19, ['100', '10', '1'][i], '#fff') + T(X[c], 156, 56, q[c], IRO[c]); if (i) r += T(X[c], 211, 56, i > 1 ? q.bo : q.bt); });
    r += T(92, 208, 46, '−') + '<path d="M66 224H446" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/>';
    if (s.k1) r += cut(X.t) + (s.sel === 'b' || v.b == null ? box('b', X.t, 70, 48, 38) + (v.b == null ? T(X.t, 99, 30, '？', RED) : '') : '') + T(X.t, 102, 36, v.b, RED) + T(X.o, 102, 36, 10, RED, nw === 'k1' ? 'in' : '') + (s.k2 && s.sel === 't' ? '' : ya('t', 'o', 92, 90, 1, nw === 'k1', s.sel === 't' || v.o != null));
    if (s.k2) r += cut(X.h) + T(X.h, 102, 36, q.h - 1, RED) + T(X.t, 64, 36, 10, RED, nw === 'k2' ? 'in' : '') + ya('h', 't', 88, 54, s.k1 ? 2 : '', nw === 'k2');
    r += box('t', X.t, 232, 62, 70) + T(X.t, 288, 60, v.t, '#1d6b2f') + box('o', X.o, 232, 62, 70) + T(X.o, 288, 60, v.o, '#1d6b2f');
    if (ima && s.oshi) r += tata(q, s, ima);
    if (s.tap) r += [['kt', X.t, 108, 62], ['kh', X.h, 108, 62], ['ko', X.o, 108, 116], ['t', X.t, 226, 84], ['o', X.o, 226, 84]].concat(s.k1 ? [['b', X.t, 60, 48]] : []).map(function (z) { return '<rect data-c="' + z[0] + '" x="' + (z[1] - 50) + '" y="' + z[2] + '" width="100" height="' + z[3] + '" fill="transparent"/>'; }).join('');
    return r;
  }
  function lesson(p) {
    p = p || {}; var KY = p.KY || ruby, K1 = p.kata === 1, is = mix(KATA[K1 ? 0 : 1].is), hi = mix(KATA[K1 ? 0 : 1].hi), E, box, q, s, help;
    function draw() { box.innerHTML = '<svg viewBox="36 0 588 318">' + hissan(q, s) + '</svg>'; box.style.visibility = 'visible'; s.nw = ''; }
    function start(x) { q = calc(x[0], x[1]); q.K1 = K1; s = { v: {}, oshi: !E.at }; help = false; E.say_().style.display = ''; draw();   /* oshi＝かりる所・ひく順番を見せる。次の日の1問では、まちがえるまで出さない */ }
    function pt(c, y) { return function () { var m = box.querySelector('svg').getScreenCTM(); return m && [[X[c] * m.a + m.e, y * m.d + m.f]]; }; }
    // 10が となりへ とんで行く
    async function tobu(a, b, y0, y1) { var t = E.mk('text', { 'text-anchor': 'middle', 'font-size': 40, fill: RED, stroke: '#fffdf6', 'stroke-width': 7, 'paint-order': 'stroke' }, box.querySelector('svg')); t.textContent = 10; await E.run(750, function (k) { k = k * k * (3 - 2 * k); t.setAttribute('x', X[a] + (X[b] - X[a]) * k); t.setAttribute('y', y0 + (y1 - y0) * k - 34 * Math.sin(k * Math.PI)); }); t.remove(); }
    async function kari1() { E.S('put'); await tobu('t', 'o', 150, 102); if (E.out()) return; s.k1 = 1; s.nw = 'k1'; draw(); }
    async function kari2() { E.S('put'); await tobu('h', 't', 150, 64); if (E.out()) return; s.k2 = 1; s.nw = 'k2'; draw(); }
    // 位の部屋の絵。i＝1つの位だけ（0＝一の位、1＝十の位）。途中で とじたら false
    async function heya(i) { E.none(); var r = await Kurai.open({ at: i == null ? s.kt : 0, a: q.a, o: '-', b: q.b, only: i, KY: KY, owari: '筆算《ひっさん》へ', tap: function () { E.S('tap'); }, ok: function () { E.S('get'); }, ng: function () { E.S('no'); E.miss('絵'); } }); if (i == null) s.kt = r.at; return r.done; }
    // 筆算の となりの数字に さわって かりる（1回目は指の絵が すぐ さす）
    function sawaru(c, k) { s.kar = c; s.tap = 1; draw(); E.none(); E.te(pt(c, 146), 900); return new Promise(function (ok) { box.onclick = function (e) { var d = e.target.dataset && e.target.dataset.c; if (!d) return; if (d !== k) { E.S('tap'); return; } box.onclick = null; E.te(); s.kar = ''; s.tap = 0; ok(); }; }); }
    async function issho() {
      start(is[0]); is.push(is.shift()); E.sign('👀'); E.say('hqa', q.a + ' − ' + q.b); await E.wait(1500); if (E.out()) return;
      while (!await heya(null)) { if (E.out()) return; if (await E.ask([['1', '▶ つづける', 'go']]) == null || E.out()) return; }
      if (E.out()) return; E.hit(1); E.sign('👆'); if (!K1) E.say('hqb', q.a + ' − ' + q.b); await E.wait(500); if (E.out()) return;
      if (!K1) { await sawaru('t', 'kt'); await kari1(); if (E.out()) return; await E.wait(700); if (E.out()) return; s.v.b = q.t - 1; s.sel = 'o'; draw(); E.S('get'); E.hint('hqo'); await E.wait(3400); if (E.out()) return; } s.sel = ''; s.v.o = q.zo; draw(); E.S('get'); await E.wait(700); if (E.out()) return;
      E.say(K1 ? 'hqh' : 'hqc', q.a + ' − ' + q.b); await sawaru('h', 'kh'); await kari2(); if (E.out()) return; await E.wait(500); if (E.out()) return; s.sel = 't'; draw(); E.hint('hqo'); await E.wait(3400); if (E.out()) return; s.sel = ''; s.v.t = q.zt; draw(); E.S('get'); E.hit(2); await E.wait(600); if (E.out()) return;
      await E.tell(K1 ? 'hqi' : 'hqd', q.a + ' − ' + q.b + ' ＝ ' + q.z); return !E.out();
    }
    // 数を入れる。始めは一の位の答え。かりる番の時は、筆算の どこに さわっても かりる（となりの数字でなくてもよい）。かりた後は、さわった ますへ動く
    function nyuryoku() {
      var k = document.querySelector('.hd .sgk'), f = E.fresh(); k.innerHTML = '<div class="sgp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-n="b" aria-label="けす">⌫</button></div><button class="hp" data-n="m">✋ たすけて</button><button class="go hp" data-n="k">⭕ できた</button>';
      var busy = false, dan = '', dk = function () { return karu(q, s) ? 'k' + karu(q, s) : (s.sel === 'o' && s.k1 || s.sel === 't') && s.v[s.sel] == null ? 'h' + s.sel : ''; };
      // 番が変わった時だけ、文も その番の物に替える
      function bun(no) { if (!E.at) E.say_().style.display = 'none'; E.hint(no); }   // 始めの文（となりに さわると…）は、番が進んだら消す
      function lit() { s.tap = 1; draw(); var n = dk(), mada = s.oshi && n[0] === 'k'; k.classList.toggle('mada', !!mada); E.sign(mada ? '👆' : '✏️'); if (n !== dan) { dan = n; if (s.oshi && n) bun(n === 'kt' ? 'hqn' : n === 'kh' ? 'hqp' : 'hqo'); } var b = k.querySelector('.go'); if (b) b.classList.toggle('lit', s.v.o != null && s.v.t != null); } dan = dk(); lit();
      return new Promise(function (ok) {
        function done(x) { k.onclick = box.onclick = null; k.classList.remove('mada'); E.te(); E.none(); s.tap = 0; s.sel = ''; ok(x); }
        box.onclick = async function (e) {
          var c0 = e.target.dataset && e.target.dataset.c, c; if (!c0 || busy) return; s.hot = ''; E.te(); c = { kt: 't', kh: 'h', ko: 'o' }[c0] || c0;
          // かりる番で、目印を出している時（oshi）は、どこに さわっても その番の位から かりる。目印を出さない時（次の日の1問）は、自分で となりの数字に さわった時だけ（Astra3 hiku3_r5）
          var ban = s.oshi && karu(q, s), k1 = ban ? ban === 't' : !K1 && !s.k1 && c0 === 'kt', k2 = ban ? ban === 'h' : !s.k2 && c0 === 'kh';
          if (k1) { busy = true; await kari1(); busy = false; if (E.out()) return; s.sel = 'b'; lit(); if (!s.oshi) return; E.te(pt('t', 90), 2500); return bun('hqj'); }
          if (k2) { busy = true; await kari2(); busy = false; if (E.out()) return; if (s.v.o != null || s.sel === 't') s.sel = 't'; lit(); if (s.oshi && s.sel === 't') E.te(pt('t', 266), 2500); return; }
          if (s.k1 && s.v.b == null && c === 't') { E.S('tap'); s.sel = 'b'; return lit(); }
          E.S('tap'); s.sel = c === 'h' ? 't' : c; lit();
        };
        k.onclick = function (e) { var b = e.target.closest('button'), n = b && b.dataset.n; if (!n || f() || busy || k.classList.contains('wt')) return; E.S('tap'); E.te(); if (n === 'm') return done('m'); if (n === 'k') { if (s.v.o != null && s.v.t != null) done('k'); return; } s.hot = ''; if (n === 'b') { if (s.v[s.sel] == null) s.sel = s.sel === 't' ? 'o' : s.sel; delete s.v[s.sel]; return lit(); } s.v[s.sel] = +n; s.sel = s.sel === 'b' ? (s.v.o == null ? 'o' : 't') : s.sel === 'o' && s.v.t == null ? 't' : s.sel === 't' && s.v.o == null ? 'o' : s.sel; lit(); };
      });
    }
    async function hitori() {
      var ng = { o: 0, t: 0 }; start(hi[0]); hi.push(hi.shift()); s.sel = 'o'; E.sign('✏️'); E.say(E.at ? 'kr' : K1 ? 'hqr' : 'hqe', q.a + ' − ' + q.b); if (!E.at && !K1) E.te(pt('t', 146), 5000);
      for (;;) {
        var r = await nyuryoku(); if (E.out()) return; var O = s.v.o !== q.zo, W = s.v.t !== q.zt || !K1 && s.v.b != null && s.v.b !== q.t - 1, k = O ? 'o' : 't'; if (r === 'k' && !O && !W) { E.say_().style.display = ''; s.hot = ''; draw(); E.S('get'); E.hit(2); return !help; }
        E.miss(r === 'm' ? 'm' : s.v.t + '' + s.v.o); if (r !== 'm') E.S('no'); s.hot = k; s.oshi = true;
        if (r === 'm' || ++ng[k] > 1) {   // 絵で、一の位から答えまで通して。できた筆算を見せてから、ちがう数で もう一度。とちゅうで とじた時は、もう一度 開くと続きから
          help = true; draw(); E.hint('hqf'); await E.wait(900); if (E.out()) return; var d = await heya(null); if (E.out()) return; if (d) { s.kt = 0; if (!K1) { s.k1 = 1; s.v.b = q.t - 1; } s.k2 = 1; s.v.o = q.zo; s.v.t = q.zt; s.hot = s.sel = ''; E.none(); draw(); E.S('get'); E.hit(2); await E.tell(K1 ? 'hqi' : 'hqd', q.a + ' − ' + q.b + ' ＝ ' + q.z); return false; } s.sel = s.v.o !== q.zo ? 'o' : 't'; if (s.v.t !== q.zt && k === 'o') delete s.v.t; E.hint('hqk'); continue;
        }
        var v = s.v[k], u = k === 'o' ? q.bo - q.o : q.bt - q.t, u2 = k === 't' && !K1 ? u + 1 : u, s2, he = !K1 && k === 't' && (v === q.zt + 1 || s.v.b != null && s.v.b !== q.t - 1); s2 = v === q.zt && k === 't'; delete s.v[k]; s.sel = k; if (he) { delete s.v.b; if (s.k1) { s.sel = 'b'; s.hot = ''; } }   /* 光らせるのは「？」だけ */
         draw(); E.hint(s2 ? 'hql' : v === Math.abs(u) || v === Math.abs(u2) ? 'hr' : he ? 'hql' : k === 'o' ? 'hqm' : 'hqt'); await E.wt(900); if (E.out()) return;
        // 指は「次に さわる所」だけ：まだ かりていない となりの数字か、空いた ます。かりた印のある数字は ささない（さわると印が消えるため）
        E.te(!K1 && !s.k1 ? pt('t', 146) : k === 'o' ? pt('o', 266) : he ? pt('t', 90) : s.k2 ? pt('t', 266) : pt('h', 146), 300);
      }
    }
    return {
      cls: 'h3', css: CSS, ji: true, kara: 2, quick: [['1', '👣 いっしょに', 'go'], ['2', '✏️ ひとりで']], ready: function (o) { return Promise.race([Promise.all([o.bg, o.mon.idle, o.mon.attack, o.fx('mino_1')].map(function (u) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = u; }); })), new Promise(function (ok) { setTimeout(ok, 8000); })]); }, al: { mjh: 'h0', mjg: 'gn', k7: 'hqg' },
      one: async function (e) { E = e; box = E.box; if (!E.at && E.sub < 2) return issho(); var ok = await hitori(); if (E.out() || !ok) return ok; if (!E.at) await E.tell('hqz', q.a + ' − ' + q.b + ' ＝ ' + q.z); return !E.out(); }
    };
  }
  root.Hiku3 = { lesson: lesson, calc: calc, KATA: KATA };
})(window);
