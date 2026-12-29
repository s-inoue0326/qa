// 目の休憩（2026-12-28、本人依頼「20秒の目のやつはボタンを押されダメでした。ボタンなしにしても目は離さないと思います」）
// ・離れた壁に貼った紙（../tooku/ で印刷）を見ないと答えられない問題にする。画面は暗くして、問題は声だけ。20秒後に、見た絵を選ぶ
// ・紙は12の絵。聞く所は毎回変わる。画面には、紙の絵の並びを出さない（画面だけでは答えられない）。近くへ見に行ってもよい（立って動くので）
// ・まちがえても、減る物は無い。2つともちがった時だけ、もう1回（10秒）見に行く
// ・紙がまだ無い時は、部屋の中の物をさがす（声と暗い画面だけ。答え合わせはできない）
// ・飛ばすボタンは無い
// ・終わり方（2026-12-29、本人「どうやったら終われるんでしょうか」）：始める前に「暗い画面→音→明るい画面」を絵と声と、本物の音で見せる（月の絵は使わない＝夜の終わりの印。押せるボタンに見える絵も使わない）。音を切っている時は、音の話をしない。暗い間は、下に うすい線4本（4分の1ごとに1本 つく。動かさない＝見続ける物にしない。「まるい もの」に数えないよう、丸にしない）と、終わりの4秒前の声。最後のボタンは、押すまで10秒おきに声で言う
(function (root) {
  'use strict';
  // 白黒のプリンターでも、3m先からでも見分けられる、太い線の絵
  var S = 'fill="#fff" stroke="#111" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"', B = 'fill="#111" stroke="none"', N = 'fill="none" stroke="#111" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
  var ART = {
    neko: ['ねこ', '<path d="M18 44 20 12 40 26H60L80 12 82 44Q88 88 50 88T18 44z" ' + S + '/><circle cx="36" cy="50" r="6" ' + B + '/><circle cx="64" cy="50" r="6" ' + B + '/><path d="M44 62H56L50 69z" ' + B + '/><path d="M4 58 26 62M4 76 26 71M96 58 74 62M96 76 74 71" ' + N + '/>'],
    usagi: ['うさぎ', '<path d="M34 46Q14 6 30 5T45 40H55Q54 6 70 5T66 46Q84 54 80 74 74 94 50 94T20 74Q16 54 34 46z" ' + S + '/><circle cx="38" cy="66" r="5.5" ' + B + '/><circle cx="62" cy="66" r="5.5" ' + B + '/><path d="M50 74V82M43 85Q50 88 57 85" ' + N + '/>'],
    zou: ['ぞう', '<path d="M10 82V48Q10 20 40 20H66Q92 20 92 50V90H75V70H55V90H38V62Q25 62 25 74V82Q25 91 17.5 91T10 82z" ' + S + '/><path d="M42 26Q62 28 60 46T40 54 34 40 42 26z" ' + S + '/><circle cx="24" cy="42" r="5" ' + B + '/>'],
    sakana: ['さかな', '<path d="M8 50Q34 16 68 46L92 24V76L68 54Q34 84 8 50z" ' + S + '/><circle cx="28" cy="46" r="5.5" ' + B + '/><path d="M44 34Q54 50 44 66" ' + N + '/>'],
    kame: ['かめ', '<path d="M78 58Q94 40 95 56T78 70" ' + S + '/><path d="M24 70V84H36V72M62 72V84H74V70" ' + S + '/><path d="M10 70Q12 24 46 24T82 70z" ' + S + ' style="fill:#111"/><path d="M34 34 46 46 60 34M46 46V68M26 56 46 46 66 56" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="88" cy="55" r="3" ' + B + '/>'],
    tori: ['とり', '<path d="M10 40 28 30Q34 14 50 18T64 42L94 36Q90 74 56 78 26 80 26 44z" ' + S + '/><circle cx="42" cy="32" r="5" ' + B + '/><path d="M48 52Q60 66 76 52M44 80V94M58 79V94" ' + N + '/>'],
    kuruma: ['くるま', '<path d="M6 72V50L24 46 34 24H66L80 46 94 52V72z" ' + S + '/><path d="M36 32H48V46H31zM55 32H64L72 46H55z" ' + B + '/><circle cx="28" cy="74" r="12" ' + S + ' style="fill:#111"/><circle cx="72" cy="74" r="12" ' + S + ' style="fill:#111"/><circle cx="28" cy="74" r="4" fill="#fff"/><circle cx="72" cy="74" r="4" fill="#fff"/>'],
    kasa: ['かさ', '<path d="M50 14V80Q50 94 38 92T30 80" ' + N + '/><path d="M6 54Q8 12 50 12T94 54Q84 44 72 54 62 44 50 54 38 44 28 54 16 44 6 54z" ' + S + '/><path d="M28 54Q32 26 50 12 68 26 72 54" ' + N + '/>'],
    hoshi: ['ほし', '<path d="M50 6 63 37 96 40 71 62 79 94 50 77 21 94 29 62 4 40 37 37z" ' + S + ' style="fill:#111"/>'],
    tsuki: ['つき', '<path d="M62 8A44 44 0 1 0 92 66 36 36 0 0 1 62 8z" ' + S + '/>'],
    hana: ['はな', '<path d="M50 62V96M50 88Q30 90 26 74 46 72 50 88z" ' + S + '/><g ' + S + '><circle cx="50" cy="17" r="13"/><circle cx="70" cy="31" r="13"/><circle cx="62" cy="54" r="13"/><circle cx="38" cy="54" r="13"/><circle cx="30" cy="31" r="13"/></g><circle cx="50" cy="38" r="11" ' + B + '/>'],
    ki: ['き', '<path d="M42 58H58V94H42z" ' + S + '/><path d="M50 6Q72 4 74 22 94 28 88 46 82 64 62 60 50 70 38 60 18 64 12 46 6 28 26 22 28 4 50 6z" ' + S + ' style="fill:#111"/>'],
    ie: ['いえ', '<path d="M18 46V92H82V46" ' + S + '/><path d="M6 50 50 10 94 50z" ' + S + '/><path d="M42 92V64H58V92z" ' + B + '/>'],
    ringo: ['りんご', '<path d="M50 32Q28 18 16 38 8 62 32 88 42 96 50 90 58 96 68 88 92 62 84 38 72 18 50 32z" ' + S + '/><path d="M50 32Q48 18 54 8" ' + N + '/><path d="M56 20Q66 4 80 10 74 26 56 20z" ' + B + '/>'],
    hune: ['ふね', '<path d="M8 66H92L78 90H22z" ' + S + ' style="fill:#111"/><path d="M46 60V8L14 60z" ' + S + '/><path d="M56 60V20L84 60z" ' + S + '/>'],
    kagi: ['かぎ', '<circle cx="28" cy="50" r="20" ' + S + '/><circle cx="28" cy="50" r="5" ' + B + '/><path d="M48 50H92V68M76 50V64" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>']
  };
  var W = 3, H = 4;                              // 紙は 横3・縦4
  // 紙4種類。番号は、紙の右下と「おうちの方へ」に出る
  var SHEET = [
    ['neko', 'kuruma', 'hoshi', 'kasa', 'usagi', 'ie', 'sakana', 'ki', 'zou', 'tsuki', 'kame', 'ringo'],
    ['tori', 'hana', 'kagi', 'zou', 'hune', 'neko', 'ringo', 'kasa', 'sakana', 'ie', 'usagi', 'hoshi'],
    ['kame', 'ie', 'tori', 'hana', 'tsuki', 'kuruma', 'kagi', 'usagi', 'hune', 'ki', 'neko', 'kasa'],
    ['usagi', 'ringo', 'kagi', 'ki', 'sakana', 'tori', 'hoshi', 'hune', 'kame', 'kuruma', 'zou', 'hana']];
  var DIR = { u: [0, -1, 'すぐ うえ'], d: [0, 1, 'すぐ した'], l: [-1, 0, 'ひだりどなり'], r: [1, 0, 'みぎどなり'] };
  function at(i, m) { var x = i % W, y = i / W | 0; for (var k = 0; k < m.length; k++) { x += DIR[m[k]][0]; y += DIR[m[k]][1]; if (x < 0 || y < 0 || x >= W || y >= H) return -1; } return y * W + x; }
  // 問題をぜんぶ作る。小さい子は うえ・した だけ（左右はまだ むずかしい）。小学生は、2つ進む問題も
  function all(n, small) {
    var l = SHEET[n - 1], ms = small ? ['u', 'd'] : ['u', 'd', 'l', 'r', 'ur', 'ul', 'dr', 'dl', 'uu', 'dd'], q = [];
    l.forEach(function (k, i) { ms.forEach(function (m) { var j = at(i, m); if (j >= 0) q.push({ from: k, m: m, a: l[j] }); }); }); return q;
  }
  function pick(l, rnd) { return l[Math.floor(rnd() * l.length)]; }
  // n 番の紙から2問。前に出した物（last＝'from.m' の並び）は避ける。選ぶ絵は4つ
  function make(n, small, last, rnd) {
    rnd = rnd || Math.random; last = last || []; var q = all(n, small), l = q.filter(function (x) { return last.indexOf(key(x)) < 0; }), a = pick(l.length > 8 ? l : q, rnd), b = pick(l.filter(function (x) { return x.a !== a.a && x.from !== a.from && x.a !== a.from && x.from !== a.a; }), rnd) || pick(q.filter(function (x) { return x.a !== a.a; }), rnd);
    return [a, b].map(function (x) { var o = [x.a], w = SHEET[n - 1].filter(function (k) { return k !== x.a && k !== x.from; }); while (o.length < 4) o.push(w.splice(Math.floor(rnd() * w.length), 1)[0]); for (var i = 3; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; } return Object.assign({ o: o }, x); });
  }
  function key(x) { return x.from + '.' + x.m; }
  function words(x) { var n = ART[x.from][0], m = x.m; return m.length === 1 ? n + 'の、' + DIR[m][2] + 'は、なに？' : m === 'uu' ? n + 'の、2つ うえは、なに？' : m === 'dd' ? n + 'の、2つ したは、なに？' : n + 'から、' + (m[0] === 'u' ? 'うえ' : 'した') + 'へ 1つ、' + (m[1] === 'l' ? 'ひだり' : 'みぎ') + 'へ 1つ すすむと、なに？'; }
  function svg(k) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + ART[k][1] + '</svg>'; }
  // 紙が無い時に、部屋でさがす物。[声, 絵]。色は、形と間違えないよう、絵の具のしみの形で
  function blot(c) { return '<path d="M50 12Q66 6 72 22 92 22 88 42 98 58 80 68 78 90 58 82 42 96 32 78 10 78 16 56 4 40 24 32 30 10 50 12z" fill="' + c + '"/>'; }
  var FIND = [['まるい もの', '<circle cx="50" cy="50" r="38" fill="#fff" stroke="#111" stroke-width="7"/>'], ['しかくい もの', '<rect x="14" y="20" width="72" height="60" fill="#fff" stroke="#111" stroke-width="7"/>'], ['あかい もの', blot('#e2382f')], ['あおい もの', blot('#2f6fe0')], ['きいろい もの', blot('#ffd21f')], ['みどりの もの', blot('#35a04a')], ['しろい もの', '<rect width="100" height="100" rx="10" fill="#5a6480"/>' + blot('#fff')]];
  var X = { ART: ART, SHEET: SHEET, all: all, make: make, words: words, svg: svg, at: at, key: key, W: W, H: H, FIND: FIND };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Tooku = X;

  // ---- ここから画面 ----
  var css = '.kre{z-index:90;background:#0d1330;color:#fff;display:flex;align-items:center;flex-direction:column;justify-content:center;gap:14px;text-align:center;transition:background 1.2s}.kre .krx{width:100%;max-width:720px;padding:0 12px;box-sizing:border-box;transition:opacity 1.2s}.kre h2{font-size:clamp(26px,min(6vw,6.4vh),40px);margin:0 0 14px;line-height:1.35;color:inherit}.kre h2 span,.kre p span{white-space:nowrap}.kre p{font-size:clamp(18px,3.4vw,24px);line-height:1.6;margin:12px 0 0}.kre .krx>img{height:min(24vh,180px);max-width:50vw;object-fit:contain}.kre img.fl{transform:scaleX(-1)}.kre.dk{background:#05070f}.kre.dk .krx{opacity:0;visibility:hidden;transition:opacity 1.2s,visibility 0s 1.2s}.kre.dn{background:#fff3c4;color:#2b2340}'
    + '.krs3{display:flex;align-items:center;justify-content:center;gap:8px;width:min(80%,420px);margin:18px auto 0;padding:16px 0 0;border-top:3px solid #3a4470}.kr2{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:0 56px}.krs3 svg{width:min(15vw,11vh,72px);height:auto;flex:none}.krs3 svg.ya{width:min(6vw,5vh,30px)}.kre p.kr3{margin:6px 0 0}.krd{position:absolute;left:0;right:0;bottom:calc(4vh + env(safe-area-inset-bottom,0px));display:none;color:#66709a;font-size:18px;line-height:1.5}.kre.dk .krd{display:block}.krd i{display:inline-block;width:34px;height:7px;box-sizing:border-box;border:2px solid #4d5680;border-radius:4px;margin:0 5px 8px}.krd i.on{background:#4d5680}.kre button.kro{position:absolute;right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));font-size:15px;min-height:44px;min-width:0;margin:0;padding:4px 14px;background:none;color:inherit;border:2px solid currentColor;border-radius:14px;box-shadow:none;text-shadow:none;opacity:.7}.kre.dk .kro{display:none}.kre .krg{display:block;margin:20px auto 0}.kre button.go svg{width:38px;height:38px;vertical-align:-9px;margin-right:10px}.kre .go.po{animation:krpo 1.4s ease-in-out infinite}@keyframes krpo{50%{outline-color:#ff8a1f77}}.kre .go.po{outline:9px solid #ff8a1f00;outline-offset:2px}.kre .go.po+p{margin-top:24px}.kre h2:has(+.po){margin-bottom:24px}@media(prefers-reduced-motion:reduce){.kre .go.po{animation:none}}'
    + '.krq{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 0 12px}.krq>svg,.krq>b{width:min(20vw,17vh,120px);height:min(20vw,17vh,120px);background:#fff;border-radius:16px;padding:8px;box-sizing:border-box;flex:none}.krq>b{display:flex;align-items:center;justify-content:center;font-size:min(14vw,12vh,84px);line-height:1;color:#2b2340;border:4px dashed #2b2340}.krq.krv{flex-direction:column;gap:6px}.krq.krv.kru{flex-direction:column-reverse}.krq.krv>svg,.krq.krv>b{width:min(18vw,12vh,96px);height:min(18vw,12vh,96px)}.krq.krv>b{font-size:min(13vw,9vh,66px)}.krq>i{display:flex;gap:4px;flex:none}.kre.dn .krq{margin-bottom:22px}.kre.dn .krq>svg{background:none;border:0;padding:0}.krq i svg{width:min(10vw,8vh,58px);height:auto}.kra{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;width:min(100%,620px,130vh);margin:0 auto}.kra button{background:#fff;border:4px solid #2b2340;border-radius:18px;padding:8%;min-width:0;min-height:72px;margin:0;box-shadow:none}.kra svg{width:100%;height:auto;display:block}.kra .ok{border-color:#2f9e44;background:#dff5d5;outline:5px solid #2f9e44}.kra .no{opacity:.35}.kre button.go{font-size:26px;min-height:68px;min-width:180px}'
    + '@media(max-width:520px) and (orientation:portrait){.kre button.kro{min-height:36px;padding:2px 10px;font-size:13px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px))}.kra{grid-template-columns:1fr 1fr;width:min(78vw,44vh)}}@media(max-height:480px){.kre.dn .krx:has(.kra){display:flex;flex-wrap:wrap;gap:4px 40px;align-items:center;justify-content:center}.kre.dn .krx:has(.kra) h2{width:100%}.kre.dn .krx:has(.kra) .krq{margin:0;flex:none}.kre.dn .krx:has(.kra) .kra{margin:0;flex:none}.kre.dn .krq>i svg{width:34px}.krq.krv>svg,.krq.krv>b{width:17vh;height:17vh}.krq.krv>b{font-size:12vh}.kre{gap:4px}.kre h2{margin:0 0 6px}.kre p{margin:4px 0 0;line-height:1.4}.kra{grid-template-columns:1fr 1fr;width:64vh}.kre .krx>img{height:22vh}.krs3{margin:8px auto 0;padding:8px 0 0}.krs3 svg{width:12vh}.krd{bottom:calc(2vh + env(safe-area-inset-bottom,0px))}.kr2{gap:0 40px}.kr2 .krq{margin:0 0 4px}}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var AR = { u: 0, r: 90, d: 180, l: 270 };
  // 矢印の先に「？」を置く。上へは「？」が上、左へは「？」が左
  function row(x) { var m = x.m[0], up = m === 'u', v = up || m === 'd', a = '<i>' + x.m.split('').map(function (k) { return '<svg viewBox="0 0 60 60" aria-label="' + DIR[k][2] + '"><path d="M30 52V12M12 28 30 10 48 28" transform="rotate(' + AR[k] + ' 30 30)" fill="none" stroke="#ff9d2e" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }).join('') + '</i>', l = [svg(x.from), a, '<b>？</b>']; if (x.m === 'l') l.reverse(); return '<div class="krq' + (v ? up ? ' krv kru' : ' krv' : '') + '">' + l.join('') + '</div>'; }
  // 終わり方の絵：暗くなる → 音が鳴る → もどる
  function pad(c, t) { return '<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="3" y="11" width="74" height="58" rx="10" fill="#c9cfe6"/><rect x="11" y="19" width="58" height="42" rx="3" fill="' + c + '"/>' + t + '</svg>'; }
  var YA = '<svg class="ya" viewBox="0 0 30 40" aria-hidden="true"><path d="M6 5 24 20 6 35" fill="none" stroke="#8b94bd" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var BELL = '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 10Q58 12 58 38 58 52 66 58H14Q22 52 22 38 22 12 40 10z" fill="#ffc93c"/><path d="M32 63A8 8 0 0 0 48 63" fill="#ffc93c"/><path d="M10 22Q3 34 8 46M70 22Q77 34 72 46" fill="none" stroke="#ffc93c" stroke-width="5" stroke-linecap="round"/></svg>';
  // snd＝音が出る設定か
  function step(snd) { return '<div class="krs3">' + pad('#05070f', '') + YA + (snd ? BELL + YA : '') + pad('#fff3c4', '<path d="M31 35V37M49 35V37M30 45Q40 55 50 45" fill="none" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/>') + '</div><p class="kr3">' + word(snd) + '</p>'; }
  function word(snd) { return snd ? 'おとが なったら <span>もどってきてね</span>' : 'あかるく なったら <span>もどってきてね</span>'; }
  // 残してあった途中の形を確かめる。絵の名前が変わった後の古い物などは使わない（はじめから）
  function good(b) {
    var num = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0; }; if (!b || typeof b !== 'object' || !/^(see|ask)$/.test(b.at) || ![b.turn, b.i, b.n, b.left, b.up].every(num) || b.turn > 1) return null;
    if (!b.Q) return FIND[b.F] ? b : null; return Array.isArray(b.Q) && b.Q.length && b.Q.length < 3 && b.i <= b.Q.length && b.Q.every(function (q) { return q && ART[q.from] && ART[q.a] && typeof q.m === 'string' && /^[udlr]{1,2}$/.test(q.m) && Array.isArray(q.o) && q.o.length === 4 && q.o.every(function (k) { return ART[k]; }); }) ? b : null;
  }
  X.good = good;
  // c＝{ n: 紙の番号（0＝無い）, small, rest: 秒, last: 前に出した問題, voice(): 声が出るか, say(文), sound(音), pal(喜ぶか): 仲間の絵のHTML, from: 続きから出す時の途中, keep(途中, 進みぐあい): 途中を残す, fin(): 休み終わった, adult(): 大人が外すか（Promise） }。返す物：'done' か ''（ほかの画面に消された）
  X.rest = async function (c) {
    if (!document.getElementById('krcs')) { var st = el('<style id="krcs">' + css + '</style>'); document.head.appendChild(st); }
    var v = c.voice(), snd = !root.Sound || !!root.Sound.on, B = good(c.from), Q = B ? B.Q || null : c.n ? make(c.n, c.small, c.last) : null, fi = B ? B.F : Math.floor(Math.random() * FIND.length), F = Q ? null : FIND[fi], o = el('<div class="ov kre novb noruby"><div class="krx"></div><div class="krd"><i></i><i></i><i></i><i></i><br>' + word(snd) + '</div></div>'), x = o.querySelector('.krx'), cue = '', said = 0, S = B || { Q: Q, F: Q ? null : fi, turn: 0, i: 0, n: 0, at: 'see', left: c.rest, up: 0 }; if (!B && Q && c.small && !v) Q.pop();   // 声が出ない小さい子は、おぼえるのを1つに
    ['pointerdown', 'touchstart', 'click'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); }); });
    o.addEventListener('click', function () { if (!o.classList.contains('dk') || !cue || Date.now() - said < 4000) return; said = Date.now(); c.say(cue); });   // 暗い間にさわると、問題をもう1回言う
    // 途中を残す（tsuzuki.js）。進みぐあい＝休憩の画面が動いていた秒と、答えた数（選ぶ所・ボタンの所では秒を数えない＝押せない不具合なら、開き直すと外れる）。続きから出した画面にだけ、大人が外す入口を付ける
    function note(k) { Object.assign(S, k); if (c.keep) c.keep(S, S.up + S.turn * 100 + S.i * 20 + (S.at === 'ask' ? 10 : 0)); }
    var pm = setInterval(function () { if (!o.isConnected) return clearInterval(pm); if (S.at === 'see' && !document.hidden && !S.end) note({ up: S.up + 1 }); }, 1000);
    function kagi() { return !!document.querySelector('.kgi'); }   // 大人の暗証番号の窓が開いている間は、秒を進めない・暗くしない
    if (B && c.adult) { var ab = el('<button class="kro noic">おうちの方へ</button>'); o.appendChild(ab); ab.addEventListener('click', function () { c.adult().then(function (ok) { if (ok && o.isConnected) { S.adult = 1; o.remove(); } }); }); }
    // 読みこみ直した直後は、1回さわるまで音も声も出せない（Safari の決まり）。その時だけ、ボタンから
    function tapped() { var a = root.navigator && navigator.userActivation; if (!a || a.hasBeenActive) return Promise.resolve(o.isConnected); return new Promise(function (ok) { var b = el('<button class="go noic po krg">' + (Q ? 'みに いく' : 'さがしに いく') + '</button>'), tm = setInterval(function () { if (!o.isConnected) { clearInterval(tm); ok(false); } }, 300); x.appendChild(b); b.addEventListener('click', function () { clearInterval(tm); b.remove(); ok(true); }); }); }
    async function talk(t, min, max) { said = Date.now(); await Promise.race([Promise.all([v ? c.say(t) : 0, sleep(min)]), sleep(max)]); return o.isConnected; }
    async function bell() { c.sound('friend'); await sleep(1400); return o.isConnected; }   // 「この音が鳴ったら終わり」を、先に聞かせる
    async function look(sec) {                   // 暗くして sec 秒。半分で2問目
      while (kagi()) { await sleep(300); if (!o.isConnected) return false; }
      var ds = o.querySelectorAll('.krd i'), t0 = performance.now(), t = 0, sn = 0, half = false, last = sec < 15; ds.forEach(function (d) { d.className = ''; }); o.classList.remove('dn'); o.classList.add('dk');   // 時計が直されても延びないように、performance で数える
      while (t < sec) {
        await sleep(200); if (!o.isConnected) return false; t = (performance.now() - t0) / 1000; if (Math.floor(t) > sn) { sn = Math.floor(t); note({ left: sec - sn }); } ds.forEach(function (d, i) { if (t >= sec * i / 4) d.className = 'on'; });
        if (!half && t > sec / 2) { half = true; if (Q && Q[1] && v) { cue = 'つぎは、' + words(Q[1]); said = Date.now(); c.say(cue); } else if (!Q) c.say('あと はんぶん。まだ あるかな？'); }
        if (!last && t > sec - 4) { last = true; if (Date.now() - said > 5000) c.say('もうすぐ おしまい。'); }
      }
      o.classList.remove('dk'); o.classList.add('dn'); return true;
    }
    function choose(q) { return new Promise(function (ok) {
      x.innerHTML = '<h2>なにが <span>あった？</span></h2>' + row(q) + '<div class="kra">' + q.o.map(function (k) { return '<button class="noic" data-k="' + k + '" aria-label="' + ART[k][0] + '">' + svg(k) + '</button>'; }).join('') + '</div>'; c.say(words(q)); var end = false, tm = setInterval(function () { if (!o.isConnected) { clearInterval(tm); ok(null); } }, 300);
      x.querySelectorAll('.kra button').forEach(function (b) { b.addEventListener('click', function () { if (end) return; end = true; clearInterval(tm); var r = b.dataset.k === q.a; x.querySelectorAll('.kra button').forEach(function (e) { e.className = 'noic ' + (e.dataset.k === q.a ? 'ok' : 'no'); }); x.querySelector('h2').innerHTML = r ? 'あたり！' : ART[q.a][0] + ' <span>だったよ</span>'; c.sound(r ? 'friend' : 'tap'); talk(r ? 'あたり！ ' + ART[q.a][0] + '。' : ART[q.a][0] + ' だったよ。', 1300, 4000).then(function () { ok(r); }); }); });
    }); }
    document.body.appendChild(o); c.sound('get'); note({}); var L0 = B ? 'めの きゅうけいの、つづきだよ。' : 'めの きゅうけいだよ。';
    if (Q) {
      for (var turn = S.turn; turn < 2; turn++) {
        if (S.at === 'see') {
        x.innerHTML = '<h2>' + (turn ? 'もう1かい、<span>かべの かみを</span> <span>みてみよう</span>' : 'かべの かみを <span>みてね</span>') + '</h2>' + (Q[1] && !v ? '<div class="kr2">' + row(Q[0]) + row(Q[1]) + '</div>' : row(Q[0])) + (v ? '' : '<p>おぼえて、かみを <span>みに いこう</span></p>') + (turn ? '' : step(snd)); o.classList.remove('dn'); if (B && !await tapped()) return '';
        cue = words(Q[0]); if (!turn && v && !B && !(await talk(L0 + 'くらく なるよ。この おとが なったら、もどってきてね。', 2500, 11000) && await bell())) return '';
        if (!await talk((turn ? 'もう1かい、かべの かみを みてみよう。' : (B ? L0 : '') + 'かべの かみを みてね。') + cue, v || B && !turn ? 3500 : 7000, 14000) || !await look(Math.min(turn ? c.rest / 2 : c.rest, Math.max(S.left, c.rest / 2)))) return ''; c.sound('friend'); note({ at: 'ask', i: 0, n: 0 });
        } else o.classList.add('dn');
        for (var i = S.i; i < Q.length; i++) { var r = await choose(Q[i]); if (r === null) return ''; note({ i: i + 1, n: S.n + (r ? 1 : 0) }); } if (S.n) break; note({ turn: turn + 1, at: 'see', i: 0, left: c.rest / 2 });
      }
    } else {
      if (S.at === 'see') {
      x.innerHTML = '<h2>へやの なかで <span>さがそう</span></h2><div class="krq">' + [0, 1, 2].map(function () { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + F[1] + '</svg>'; }).join('') + '</div><p>' + F[0].replace(' ', '&nbsp;') + 'を <span>3つ みつけよう</span></p>' + step(snd); if (B && !await tapped()) return ''; cue = 'へやの なかで、' + F[0] + 'を、3つ みつけよう。'; if (!await talk(L0 + cue + (B ? '' : 'くらく なるよ。この おとが なったら、もどってきてね。'), B ? 2500 : v ? 3500 : 6000, 17000) || v && !B && !await bell() || !await look(Math.min(c.rest, Math.max(S.left, 5)))) return ''; c.sound('friend'); note({ at: 'ask' });
      } else o.classList.add('dn');
      x.innerHTML = '<h2>3つ <span>みつかった？</span></h2><button class="go noic po"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M14 42 32 60 66 20" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>みつけた！</button><p>みつからなくても、<span>おせば つづきが</span> <span>できるよ</span></p>';
      var ask = '3つ みつかった？ ボタンを おすと、つづきが できるよ。', n0 = 0; setTimeout(function () { if (x.querySelector('.go')) c.say(ask); }, 1200); if (!await new Promise(function (ok) { var tm = setInterval(function () { if (!o.isConnected) fin(false); else if (++n0 % 34 === 0 && n0 < 210) c.say(ask); }, 300); function fin(z) { clearInterval(tm); ok(z); } x.querySelector('.go').addEventListener('click', function () { fin(true); }); })) return '';
    }
    x.innerHTML = c.pal(true) + '<h2>おかえり！ <span>めが やすまったね</span></h2>'; c.sound('friend'); if (Q) c.last = Q.map(key).concat(c.last || []).slice(0, 8); S.end = 1; if (c.fin) c.fin(); await talk('おかえり！ つづきを やろう。', 1600, 6000); o.remove(); return 'done';
  };
})(typeof window === 'undefined' ? globalThis : window);
