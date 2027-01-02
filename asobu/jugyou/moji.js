// ひらがなの授業（字が まだ読めない子むけ）。流れは「たばほどき」と同じ（くもり→黒い たまご→から3まい→木の実→3日後→2週間後）で、中身だけ 字に変える。Hodoki.play({ …, les: Moji.lesson('く') })
// 本人 2026-12-29「文字が読めませんが、ひらがなの練習、勉強ができるように、授業の設定お願いします」
// 決まり：指示は ぜんぶ声と絵。画面の字が読めなくても できる／画面にさわっても 先へ進まない／1つずつ聞く／まちがえた問題は 数えず、別の並び・別の言葉で もう一度（当てずっぽうで進まない）
//   1まい目「みつける」：くちばしの形が 字になる → 字を2回つづけて見つける → その音で はじまる絵を 2回つづけて えらぶ
//   2まい目「かく」：動く お手本 → うすい線を なぞる → 小さい お手本を見て 書く
//   3まい目「ことば」：絵の名前の はじめの字を、お手本なしで書く（2つ）→ その字の つく言葉を読む（採点しない）
//   3日後・2週間後：絵の名前の はじめの字を 1つ、お手本なしで書く
// 根拠：文字と音をいっしょに教える・形の似た絵と結ぶ・見た後に かくして書く（README「ひらがなの授業」）。書けたかは kanji.js の「読めれば合格」
// 字を足す時は JI に1行と、shu.json に声（番号は <id>＋下の名前）を足す。線は data/kana.json（KanjiVG、CC BY-SA 3.0）
(function (root) {
  'use strict';
  // pic＝形の似た絵（とじた・ひらいた）と、字の109の枠に重ねる場所 [x, y, 大きさ]。w＝言葉（1つ目から書く）、yo＝さいごに読む言葉、no＝まぎらわしい字（回ごと）、oto＝音で えらぶ組（1つ目が正しい）
  var JI = { 'く': { id: 'ku', pic: ['tori_0', 'tori_1'], at: [-46.7, -9.4, 146.5], w: [['くま', '🐻'], ['くるま', '🚗'], ['くり', '🌰']], yo: [['くつ', '👟'], ['ねこ', '🐱'], ['ほし', '⭐']], no: ['しの', 'つて', 'へし', 'つへ', 'ての', 'へつ'], oto: [[['くま', '🐻'], ['ねこ', '🐱'], ['いぬ', '🐶']], [['くつ', '👟'], ['かさ', '☂️'], ['ほし', '⭐']], [['くり', '🌰'], ['たこ', '🐙'], ['はな', '🌼']]] },
    'し': { id: 'shi', pic: ['shippo_0', 'shippo_1'], at: [-13, -13, 135], de: [169, 34, 2.3], ms: 2000, w: [['しか', '🦌'], ['しお', '🧂'], ['うし', '🐮', 1]], yo: [['しろ', '🏯'], ['くつ', '👟'], ['ねこ', '🐱']], no: ['くの', 'つい', 'くへ', 'いつ', 'てく', 'のか'], oto: [[['しか', '🦌'], ['くま', '🐻'], ['ねこ', '🐱']], [['しろ', '🏯'], ['いぬ', '🐶'], ['はな', '🌼']], [['しお', '🧂'], ['たこ', '🐙'], ['かさ', '☂️']]] },
    'の': { id: 'no', pic: ['norimaki_0', 'norimaki_1'], at: [-13, -13, 135], de: [169, 34, 2.3], ms: 2400, w: [['のこぎり', '🪚'], ['いのしし', '🐗', 1], ['のみもの', '🥤']], yo: [['きのこ', '🍄'], ['くつ', '👟'], ['しか', '🦌']], no: ['くし', 'つい', 'しく', 'いへ', 'くつ', 'しか'], oto: [[['のこぎり', '🪚'], ['くま', '🐻'], ['しか', '🦌']], [['のみもの', '🥤'], ['ねこ', '🐱'], ['いぬ', '🐶']], [['のりまき', '*norimaki_0'], ['たこ', '🐙'], ['くつ', '👟']]] },
    'い': { id: 'ii', pic: ['inumimi_0', 'inumimi_1'], at: [-13, -13, 135], de: [169, 34, 2.3], ms: 1300, d: 2, w: [['いか', '🦑'], ['いす', '🪑'], ['いちご', '🍓']], yo: [['いぬ', '🐶'], ['くま', '🐻'], ['しか', '🦌']], no: ['しく', 'のつ', 'くし', 'つの', 'への', 'しの'], oto: [[['いぬ', '🐶'], ['くま', '🐻'], ['ほし', '⭐']], [['いか', '🦑'], ['かさ', '☂️'], ['はな', '🌼']], [['いす', '🪑'], ['くつ', '👟'], ['ねこ', '🐱']]] },
    'つ': { id: 'tsu', pic: ['tsue_0', 'tsue_1'], at: [-13, -13, 135], de: [169, 34, 2.3], ms: 2000, d: 1, no: ['かく', 'しか', 'のか', 'くか'], oto: [[['つき', '🌙'], ['いぬ', '🐶'], ['ねこ', '🐱']], [['つり', '🎣'], ['くま', '🐻'], ['ほし', '⭐']]] },
    'か': { id: 'ka', pic: ['kakashi_0', 'kakashi_1'], at: [-13, -13, 135], de: [169, 34, 2.3], ms: 1300, d: 3, no: ['つの', 'いつ', 'くつ', 'つし'], oto: [[['かに', '🦀'], ['くま', '🐻'], ['はな', '🌼']], [['かめ', '🐢'], ['くつ', '👟'], ['いぬ', '🐶']]] } };
  // d＝お手本の声の数（画ごとに1つ、<id>d1…。無ければ <id>d の1つだけ）
  // sumi＝習った字（ほかの字は うすく出す。名前は声で言う）
  // 2字の回：新しい字2つを 1まい目から まぜて見分け、3まい目は 前に習った字（く・し・の・い）と組んだ言葉で書く・読む。w＝[言葉, 絵, 書く所]。yo＝読む言葉（順番だけ ちがう「いか」を まぜる）
  var SET = { 'つか': { id: 'tk', ji: ['つ', 'か'], sumi: 'くしのいつか', w: [['つき', '🌙', 0], ['かに', '🦀', 0], ['くつ', '👟', 1], ['いか', '🦑', 1], ['しか', '🦌', 1]], yo: [['かい', '🐚'], ['いか', '🦑'], ['くつ', '👟']] } };
  var CSS = '.hd.mo .sgs{font-size:clamp(17px,2.6vmin,24px)}.hd.mo .cl{height:clamp(196px,25vh,240px)}.hd.mo .sgk{align-content:center}.hd.mo .sgk [data-g],.hd.mo .sgk [data-w]{font-size:24px;min-height:68px;min-width:0;flex:1 1 0;max-width:270px;padding:4px 6px;white-space:nowrap}.mj{position:absolute;z-index:2;width:588px;height:318px;transform-origin:0 0;background:#fffdf6;border:4px solid #4a3a2a;border-radius:22px;box-shadow:0 6px 0 rgba(0,0,0,.35);overflow:hidden;visibility:hidden}.mj svg.m{position:absolute;inset:0;width:100%;height:100%}.mj .s{fill:none;stroke:#2b2340;stroke-width:7.5;stroke-linecap:round;stroke-linejoin:round}.mj .s.u{stroke:#c9c2ae}.mj .s.o{stroke:#ff7a00}.mj .pd{fill:#fff;stroke:#c9b98f;stroke-width:1.2}.mj .gr{fill:none;stroke:#e6dcc0;stroke-width:.8;stroke-dasharray:3 3}'
    + '@media(max-width:480px) and (max-height:700px) and (orientation:portrait){.sg.hd.mo .sgs{font-size:15px;gap:7px;padding-left:9px;padding-right:9px}.sg.hd.mo .sgs .do{width:44px;height:44px;font-size:26px;line-height:38px}.sg.hd.mo .cl{height:208px}.sg.hd.mo .sgk [data-g]{min-height:60px}}'
    + '.mj .tl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:16px}.sg .mj .tl button{width:176px;height:200px;min-height:0;padding:0;border:5px solid #4a3a2a;border-radius:24px;background:#fff;font-size:104px;line-height:1;display:grid;place-items:center}.mj .tl button svg{width:160px;height:160px}.sg .mj .tl button.no{opacity:.28}.sg .mj .tl button.on{background:#ffe07a;border-color:#d9480f;transform:scale(1.06)}.mj .lo{align-items:flex-end;padding-bottom:14px}.sg .mj .lo button{height:150px;font-size:92px}.sg .mj .tl button.wd{font-size:78px;align-content:center;gap:4px}.sg .mj .tl button.wd svg,.sg .mj .lo button.wd svg{width:auto;height:46px;max-width:164px}.mj .tl button img{width:92px;height:92px;object-fit:contain}.sg .mj .lo button svg.ji{width:130px;height:130px}.mj .cu{position:absolute;left:0;top:0;width:100%;height:100%}.mj .mr{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.mj .mr path{fill:none;stroke:#e8352b;stroke-linecap:round;stroke-dasharray:1;animation:mjm .45s ease-out both}@keyframes mjm{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.mj text{font-weight:400}'
    + '.mj .pk{animation:mjp .5s ease-in-out 6 alternate}@keyframes mjp{to{fill:#ffdf80}}.sg .mj .tl button.yo{border-color:#1f7ae0;animation:mjy .4s ease-in-out infinite alternate}@keyframes mjy{to{transform:translateY(-10px)}}.mj .st{animation:mjs .7s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 50%}@keyframes mjs{to{transform:scale(1.45)}}@media(orientation:landscape){.hd.mo .cl{height:auto}.hd.mo .sgk{flex-direction:column;align-items:stretch}.hd.mo .sgk [data-g],.hd.mo .sgk [data-w]{max-width:none;flex:none;width:100%}}@media(max-width:480px){.hd.mo .sgk [data-g],.hd.mo .sgk [data-w]{font-size:19px;min-height:60px}}@media(max-width:480px) and (orientation:portrait){.hd.mo .sgt:has(.hn:not(:empty)) span{display:none}}@media(max-height:480px){.hd.mo .sgk [data-g],.hd.mo .sgk [data-w]{font-size:18px;min-height:50px}}';
  var B = null, X = 262, Z = 2.82, Y = 5;   // 字の枠（109×Z）の左上
  function load(o) { return B ? Promise.resolve(B) : (o.kana ? Promise.resolve(o.kana) : fetch(o.dir + '../data/kana.json').then(function (r) { return r.json(); })).then(function (j) { return (B = root.Kanji.kana(j).ch); }); }
  function d(l) { var s = 'M' + l[0].join(' '), i = 1; for (; i < l.length - 1; i++) s += 'Q' + l[i].join(' ') + ' ' + (l[i][0] + l[i + 1][0]) / 2 + ' ' + (l[i][1] + l[i + 1][1]) / 2; return l.length < 2 ? s + 'l.1 0' : s + 'L' + l[l.length - 1].join(' '); }
  function ji(c, cls) { return B[c].s.map(function (l) { return '<path class="s ' + (cls || '') + '" d="' + d(l) + '"/>'; }).join(''); }
  function mix(l) { return l.map(function (x) { return [Math.random(), x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); }

  // E＝hodoki.js の play から もらう道具（say・hint・heard・tell・wait・run・S・none・ask・hit・out・at・sub）
  function lesson(c, o) { o = o || {};   // o.tame＝始めに「もう読める字か」を2問で たしかめる
    var U = SET[c], mt = {}, shiru = 0, J, N, YN = (U || JI[c]).id, T, box, last = -1, wn = 0, wk = 0, kd = 0, wc = {}, tm = {}; if (U) c = U.ji[0]; use(c);
    function use(x) { c = x; J = JI[x]; N = J.id; }
    function paper(h) { box.innerHTML = '<svg class="m" viewBox="0 0 588 318">' + h + '</svg>'; box.style.visibility = 'visible'; }
    function g(h, x, y, z) { return '<g transform="translate(' + (x == null ? X : x) + ' ' + (y == null ? Y : y) + ') scale(' + (z || Z) + ')">' + h + '</g>'; }
    function pad(h) { return g('<rect class="pd" x="1" y="1" width="107" height="107" rx="8"/><path class="gr" d="M54.5 3V106M3 54.5H106"/>' + h + '<g class="ik"></g>'); }
    function q(s) { return box.querySelector(s); }
    // 線を1本ずつ動かす。f(点) で 指の絵も いっしょに動かす
    async function draw(E, sel, ms, one) { var l = [].slice.call(box.querySelectorAll(sel)), f = q('.fg'); if (one != null) l = [l[one]]; l.forEach(function (p) { var n = p.getTotalLength(); p.style.strokeDasharray = n + 1; p.style.strokeDashoffset = n + 1; }); for (var i = 0; i < l.length; i++) { var p = l[i], n = p.getTotalLength(); p.style.visibility = 'visible'; await E.run(ms, function (k) { k = k * k * (3 - 2 * k); p.style.strokeDashoffset = (n + 1) * (1 - k); if (f) { var a = p.getPointAtLength(n * k); f.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ')'); f.style.visibility = 'visible'; } }); p.style.strokeDasharray = ''; if (E.out()) return; } if (f) f.style.visibility = 'hidden'; }
    var FG = '<g class="fg" style="visibility:hidden"><circle r="6.5" fill="#ff7a00" opacity=".35"/><text x="1" y="20" font-size="22" text-anchor="middle">👆</text></g>';

    // 絵の形が 字になる
    async function deau(E) {
      for (;;) {
        paper(g('<image class="p0" href="' + E.fx(J.pic[0]) + '" x="' + J.at[0] + '" y="' + J.at[1] + '" width="' + J.at[2] + '" height="' + J.at[2] + '"/><image class="p1" href="' + E.fx(J.pic[1]) + '" x="' + J.at[0] + '" y="' + J.at[1] + '" width="' + J.at[2] + '" height="' + J.at[2] + '" style="visibility:hidden"/><g class="z">' + ji(c, 'o').replace(/class=/g, 'style="visibility:hidden" class=') + '</g>', J.de ? J.de[0] : 255, J.de && J.de[1], J.de && J.de[2]));
        E.sign('👀'); E.say(N + '1'); await E.heard(); if (E.out()) return; await E.wait(250);
        q('.p0').style.visibility = 'hidden'; q('.p1').style.visibility = 'visible'; E.S('put'); E.say(N + '2'); await E.wait(700); await draw(E, '.z path', J.ms || 1500); await E.heard(); if (E.out()) return;
        E.say(N + '3'); await E.run(900, function (k) { q('.p1').style.opacity = 1 - k; }); box.querySelectorAll('.z path').forEach(function (p) { p.setAttribute('class', 's'); }); await E.heard(); if (E.out()) return;
        if (await E.ask([['r', '🔊 もう1かい'], ['n', '▶ つぎへ', 'go']]) === 'n' || E.out()) return;
      }
    }
    // 絵か字を ならべて 1つ えらぶ。12びょう さわらなければ、もう1回だけ聞く → えらんだ番号
    function tiles(l, cue, wd) { box.innerHTML = '<svg class="cu m" viewBox="0 0 588 318">' + cue + '</svg><div class="tl lo">' + l.map(function (h, i) { return '<button data-t="' + i + '"' + (wd ? ' class="wd"' : '') + '>' + h + '</button>'; }).join('') + '</div>'; box.style.visibility = 'visible'; E0.sign('👆'); E0.te(E0.mid('.mj .tl button:not(.no)'), 3500); }
    // 絵の名前の ます。f＝字も出す（はじめの1つは だいだい）。出す前は、はじめの ますだけ だいだいの わく＝「はじめの音」
    function masu(w, f) { return '<svg class="sl" viewBox="0 0 ' + (w.length * 112 + 4) + ' 113">' + w.split('').map(function (x, i) { return '<g transform="translate(' + (2 + i * 112) + ' 2)"><rect x="3" y="3" width="103" height="103" rx="14" fill="' + (i ? '#fff' : '#fff3c4') + '" stroke="' + (i ? '#b9ad93' : '#ff8a1f') + '" stroke-width="' + (i ? 4 : 8) + '"/>' + (f ? ji(x, i ? '' : 'o') : '') + '</g>'; }).join('') + '</svg>'; }
    // 上の見本から 3枚の札 ぜんぶへ わかれる線（まん中の札だけを さして見えないように）
    function eda(y) { return '<path class="ed" d="M294 ' + y + 'v6M102 ' + (y + 13) + 'v-3q0 -4 4 -4H482q4 0 4 4v3M294 ' + (y + 6) + 'v7" fill="none" stroke="#ff8a1f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'; }
    // せいかいの しるし：赤い まる（音が無くても 合った事が分かる）
    function maru(x, y, r) { var e = document.createElement('div'); e.innerHTML = '<svg class="mr" viewBox="0 0 588 318"><path pathLength="1" stroke-width="' + Math.max(8, r / 9) + '" d="M' + x + ' ' + (y - r) + 'a' + r + ' ' + r + ' 0 1 0 .1 0"/></svg>'; box.appendChild(e.firstChild); }
    function maruT(i) { var b = q('[data-t="' + i + '"]'); maru(b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2, 70); }
    function maruP() { maru(X + 54.5 * Z, Y + 54.5 * Z, 128); }
    function pick(E) { var f = E.fresh(), t = setTimeout(function () { if (!E.out() && box.isConnected) (E.re || E.again)(); }, 12000); return new Promise(function (ok) { box.onclick = function (e) { var b = e.target.closest('button'); if (!b || f() || b.classList.contains('no')) return; clearTimeout(t); box.onclick = null; ok(+b.dataset.t); }; }); }
    function mark(i, k) { q('[data-t="' + i + '"]').classList.add(k); }
    // まちがえた時：形の似た絵の上に、字を だいだいで もう一度なぞって見せ、消す
    async function kasane(E) { var z = q('.cu .z'); z.innerHTML = ji(c, 'o').replace(/class=/g, 'style="visibility:hidden" class='); await draw(E, '.cu .z path', 420); await E.wait(900); if (z.isConnected) z.innerHTML = ''; }
    // 字を さがす。上に 形の似た絵（字は書かない）を出すので、声が聞こえなくても どの字を さがすか分かる。1回で見つけた時だけ 数える。まちがえたら、その字の名前を言って もう一度 えらび、次は ならびを変えて もう一度聞く
    async function sagasu(E, one, no) {   // one＝1回 合えば終わり（2字の回）。1回目で合ったかを返す
      for (var n = 0, k = 0; n < 2; k++) {
        if (k > 7) return false; var l, p, clean = true; do { l = mix([c].concat((no || J.no[(k + (one ? sk++ : 0)) % J.no.length]).split(''))); p = l.indexOf(c); } while (p === last); last = p;
        tiles(l.map(function (x) { return '<svg class="ji" viewBox="0 0 109 109">' + ji(x) + '</svg>'; }), g('<image href="' + E.fx(J.pic[1]) + '" x="' + J.at[0] + '" y="' + J.at[1] + '" width="' + J.at[2] + '" height="' + J.at[2] + '"/><g class="z"></g>', 294 - 54.5 * 1.2, 2, 1.2) + eda(135)); E.say(N + (k && !one ? '5' : '4')); if (!mt[c]) { mt[c] = 1; kasane(E); }   // その字を はじめて さがす時は、絵の中の どこが字かを なぞって見せる
        for (;;) { var v = await pick(E); if (E.out()) return; if (v === p) break; clean = false; E.miss(l[v]); E.S('no'); mark(v, 'no'); E.hint(N + 'w' + ID[l[v]]); kasane(E); }
        E.te(); if (clean) maruT(p); mark(p, 'on'); n = clean ? n + 1 : 0; E.S('get'); E.hit(n); E.say(clean ? 'y1' : N + '3'); await E.heard(); if (E.out()) return; await E.wait(250); if (one) return clean;
      }
      return true;
    }
    // 絵の名前を 左から順に言う（さわって答えたら、とちゅうで やめる）
    var sk = 0, turn = 0; async function names(E, s, l) { var me = ++turn; for (var i = 0; i < 3; i++) { var b = q('[data-t="' + i + '"]'); if (!b || b.classList.contains('no')) continue; b.classList.add('yo'); E.voice('w_' + W(s[l[i]][0])); await E.wait(200); await E.heard(); b.classList.remove('yo'); if (E.out() || me !== turn) return false; } return true; }
    // 音：3つの絵の名前を 順に言ってから、その音で はじまる物を えらぶ
    async function oto(E, one, quiet) {
      for (var k = 0, n = 0; k < 6; k++) {
        var s = J.oto[(k + (quiet || 0)) % J.oto.length], l = mix([0, 1, 2]), clean = true; tiles(l.map(function (i) { return em(s[i][1]) + masu(s[i][0]); }), g('<rect x="1" y="1" width="107" height="107" rx="12" fill="#fff3c4" stroke="#ff8a1f" stroke-width="5"/>' + ji(c, 'o'), 294 - 54.5 * 1.18, 4, 1.18) + eda(135), true);
        E.say(N + '7'); hear(E, s, l);   /* 絵の下の ます＝名前の字の数。だいだいの ますに 上の字が入る物を えらぶ */ E.re = function () { names(E, s, l).then(function (x) { if (x && !E.out()) E.voice(N + '7'); }); }; for (;;) { var v = l[await pick(E)]; if (E.out()) return; turn++; box.querySelectorAll('.on,.yo').forEach(function (b) { b.classList.remove('on', 'yo'); }); if (!v) break; clean = false; E.miss(s[v][0]); E.S('no'); mark(l.indexOf(v), 'no'); E.hint(N + '8'); moji(l.indexOf(v), s[v][0]); hear(E, s, l); }
        turn++; E.re = null; box.querySelectorAll('.on,.yo').forEach(function (b) { b.classList.remove('on', 'yo'); }); mark(l.indexOf(0), 'on'); E.S('get'); E.hit(2); E.te(); moji(l.indexOf(0), s[0][0]); if (clean) maruT(l.indexOf(0)); E.say(N + 'o' + J.oto.indexOf(s)); await E.heard(); if (E.out()) return; if (one) return clean; n = clean ? n + 1 : 0; if (n > 1) return true;
      }
      return false;
    }
    function moji(i, w) { var e = q('[data-t="' + i + '"] .sl'); if (e) e.outerHTML = masu(w, true); }   // えらんだ絵の名前を 字で出す（ちがう時も、はじめの字が ちがうと目で分かる）
    function hear(E, s, l) { var me = ++turn; E.heard().then(function () { if (!E.out() && me === turn) names(E, s, l); }); }
    function em(x) { return x[0] === '*' ? '<img alt="" src="' + E0.fx(x.slice(1)) + '">' : x; }   // *＝自作の絵
    // もう読める字か、始めに2問だけ たしかめる（絵の名前の はじめの字を えらぶ）。ちがっても「まちがい」にせず、そのまま授業へ
    async function tameshi(E) {
      for (var n = 0; n < 2; n++) {
        var s = J.oto[n][0], l = mix([c].concat(J.no[n].split(''))), p = l.indexOf(c), z = s[0].length > 3 ? .5 : .62, x0 = 300, i;
        tiles(l.map(function (x) { return '<svg class="ji" viewBox="0 0 109 109">' + ji(x) + '</svg>'; }), '<text x="240" y="108" font-size="104" text-anchor="middle">' + s[1] + '</text>' + s[0].split('').map(function (x, i) { return g('<rect x="3" y="3" width="103" height="103" rx="14" fill="' + (i ? '#fff' : '#fff3c4') + '" stroke="' + (i ? '#b9ad93' : '#ff8a1f') + '" stroke-width="' + (i ? 4 : 8) + '"/>', x0 + i * 109 * z, 36, z); }).join('') + eda(135));
        E.say('mjq'); E.voice('w_' + W(s[0])); (function (me) { E.heard().then(function () { if (!E.out() && me === turn) E.voice('mjq'); }); })(++turn); i = await pick(E); turn++; if (E.out()) return; E.te();
        if (i !== p) { E.say('mjq0'); await E.heard(); await E.wait(200); return false; }
        mark(p, 'on'); maruT(p); E.S('get'); E.hit(1); if (n) E.say('mjq2'); await E.wait(700); await E.heard(); if (E.out()) return;
      }
      return true;
    }
    function W(w) { return w.split('').map(function (x) { return ID[x]; }).join(''); }

    // ---- 書く ---- 指1本ごとに線を持つ。1本が動いている間、じっとしている物（手のひら）は線にしない
    function kaku(E, see, tr) {   // tr＝なぞる時：緑の丸が 次の画へ動く
      var kes = 0, ink = [], cur = {}, IK = q('.ik'), t2 = 0, PD = IK.parentNode.querySelector('.pd'), K = document.querySelector('.hd .sgk'), f = E.fresh(), t = setTimeout(function () { if (!E.out() && !ink.length && box.isConnected) see ? E.voice('mjr') : E.again(); }, see ? 10000 : 14000);
      function at(e) { var r = PD.getBoundingClientRect(); return [1 + (e.clientX - r.left) / r.width * 107, 1 + (e.clientY - r.top) / r.height * 107]; }
      function span(l) { var x = l.map(function (p) { return p[0]; }), y = l.map(function (p) { return p[1]; }); return Math.max(Math.max.apply(0, x) - Math.min.apply(0, x), Math.max.apply(0, y) - Math.min.apply(0, y)); }
      function teK() { E.te(ink.length >= B[c].s.length ? E.mid('.hd .sgk [data-w=k]') : ink.length ? null : tr ? function () { return sen(0); } : see ? E.mid('.hd .sgk [data-w=m]') : function () { var r = PD.getBoundingClientRect(); return [[r.left + r.width / 2, r.top + r.height / 2]]; }, ink.length ? 1300 : tr ? 3000 : see ? 9000 : 4500, tr && !ink.length ? 1500 : 0); }
      function sen(i) { var r = PD.getBoundingClientRect(), z = r.width / 107, e = E.mk('path', { d: d(B[c].s[i]), visibility: 'hidden' }, IK), n = e.getTotalLength(), l = []; for (var j = 0; j <= 40; j++) { var p = e.getPointAtLength(n * j / 40); l.push([r.left + (p.x - 1) * z, r.top + (p.y - 1) * z]); } e.remove(); return l; }
      function put() { teK(); var b = K.querySelector('[data-w=k]'); if (b) b.classList.toggle('lit', ink.length >= B[c].s.length); clearTimeout(t2); if (ink.length >= B[c].s.length) t2 = setTimeout(function () { if (!E.out() && box.isConnected) E.voice('mjo'); }, 2500);   /* 書いたのに おさない時は、声で「オレンジの ボタン」 */ var s = q('.st'), i = ink.length, z = B[c].s[i]; if (tr && han) z = [han[han.length - 1]];  if (s) { s.style.visibility = z && (tr || !ink.length) ? '' : 'hidden'; if (z) { s.setAttribute('cx', z[0][0]); s.setAttribute('cy', z[0][1]); } var m = q('.sn'); if (m) { m.style.visibility = s.style.visibility; if (z) { m.setAttribute('x', z[0][0]); m.setAttribute('y', z[0][1] + 3.4); m.textContent = i + 1; } } } if (ink.length > B[c].s.length && !kes) { kes = 1; E.voice('mjke'); var k = K.querySelector('[data-w=c]'); k.classList.add('lit'); } }
      function stop(id) { var u = cur[id]; if (!u) return; delete cur[id]; if (u.palm || span(u.l) < 3) u.p.remove(); else if (tr) suji(u); else ink.push(u.l); put(); }
      // なぞる時は1本ごとに見る：合えば つぎの画へ、とちゅうまでなら 丸が そこで待つ、外れた線は 消えて 丸は動かない
      var han = null, hz = 0, owari; function suji(u) {
        var a = B[c].s[ink.length], w = han && Math.hypot(han[han.length - 1][0] - u.l[0][0], han[han.length - 1][1] - u.l[0][1]) < 22 ? han.concat(u.l) : u.l;
        if (a && fit(a, w)) { ink.push(w); han = null; return; } if (a && Math.hypot(a[0][0] - w[0][0], a[0][1] - w[0][1]) < 24 && tochu(a, w)) { han = w; return; }
        u.p.style.transition = 'opacity .45s'; u.p.style.opacity = 0; setTimeout(function () { u.p.remove(); }, 500); if (!a) return; E.S('no'); E.hint('mjt'); if (++hz > 2) setTimeout(function () { if (owari) owari(); }, 700);
      }
      E.sign('✏️'); teK(); K.innerHTML = '<button data-w="c">🧽 けす</button>' + (see ? '<button data-w="m">👀 みる</button>' : '') + '<button class="go" data-w="k">⭕ できた</button>';
      return new Promise(function (ok) {
        function fin(v) { owari = null; clearTimeout(t); clearTimeout(t2); K.onclick = box.onpointerdown = box.onpointermove = box.onpointerup = box.onpointercancel = box.onlostpointercapture = null; E.none(); ok(v); } owari = function () { fin(ink.concat([[[0, 0], [1, 1]]])); };
        box.onpointerdown = function (e) { e.preventDefault(); var p = at(e); if (p[0] < -4 || p[0] > 113 || p[1] < -4 || p[1] > 113) { E.voice('mjk'); PD.classList.remove('pk'); void PD.getBoundingClientRect(); PD.classList.add('pk'); return; } try { box.setPointerCapture(e.pointerId); } catch (x) {} if (e.isPrimary) Object.keys(cur).forEach(stop); var u = cur[e.pointerId] = { l: [p], p: E.mk('path', { 'class': 's', d: d([p]) }, IK) }; return u; };
        box.onpointermove = function (e) { var u = cur[e.pointerId]; if (!u) return; ((e.getCoalescedEvents && e.getCoalescedEvents()) || []).concat([e]).forEach(function (x) { var p = at(x), z = u.l[u.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > .8) u.l.push(p); }); u.p.setAttribute('d', d(u.l)); if (!u.big && span(u.l) > 10) { u.big = 1; Object.keys(cur).forEach(function (k) { var o = cur[k]; if (o !== u && span(o.l) < 5) { o.palm = 1; o.p.style.display = 'none'; } }); } };
        box.onpointerup = box.onpointercancel = box.onlostpointercapture = function (e) { stop(e.pointerId); };
        K.onclick = function (e) { var b = e.target.closest('[data-w]'), v = b && b.dataset.w; if (!v || f()) return; Object.keys(cur).forEach(stop); if (v === 'c') { E.S('tap'); ink = []; han = null; IK.innerHTML = ''; return put(); } if (v === 'k' && !ink.length) return E.again(); fin(v === 'm' ? null : ink); };
      });
    }
    function good(E, ink) { var o = Object.keys(B).filter(function (k) { return k !== c; }).map(function (k) { return B[k].s; }), r = root.Kanji.judge(B[c].s, ink, o); if (r.g === 'miss') E.miss('かく'); return r.g !== 'miss'; }
    // なぞる時だけは、書き始め・書き終わり・線からのずれも見る（はじめて習う字の 向きを まちがえて おぼえないように）。自分で書く時は「読めれば合格」
    function D(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }
    function sa(p, l) { var m = 1e9; l.forEach(function (x, k) { var y = l[k + 1] || x, t = Math.max(0, Math.min(1, ((p[0] - x[0]) * (y[0] - x[0]) + (p[1] - x[1]) * (y[1] - x[1])) / (Math.pow(D(x, y), 2) || 1))); m = Math.min(m, D(p, [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t])); }); return m; }   // 点から線までの きょり
    function fit(a, b) { return D(a[0], b[0]) < 24 && D(a[a.length - 1], b[b.length - 1]) < 26 && a.every(function (p) { return sa(p, b) < 20; }); }
    function tochu(a, b) { return b.every(function (p) { return sa(p, a) < 20; }); }   // まだ とちゅう：線からは 外れていない
    function nazo(ink) { var A = B[c].s; return ink.length === A.length && A.every(function (a, i) { return fit(a, ink[i]); }); }
    function dot(n) { var p = B[c].s[0][0]; return '<circle class="st" cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#2f9e44"/>' + (n && B[c].s.length > 1 ? '<text class="sn" x="' + p[0] + '" y="' + (p[1] + 3.4) + '" font-size="9.5" text-anchor="middle" fill="#fff">1</text>' : ''); }
    // お手本：絵を うすく後ろに置き、線を動かす
    async function mite(E, no) { paper(left() + pad('<g class="z">' + ji(c, 'o').replace(/class=/g, 'style="visibility:hidden" class=') + '</g>' + FG)); E.sign('👀'); E.te(); if (!J.d) { E.say(no); await E.wait(300); await draw(E, '.z path', J.ms || 2600); return E.heard(); } await E.wait(300); for (var i = 0; i < J.d; i++) { E.say(no + (i + 1)); if (J.d > 1) ban(i); await E.wait(350); await draw(E, '.z path', J.ms || 1500, i); await E.heard(); if (E.out()) return; } }
    // 書く順番の 数字（1・2・3）を、線の始まりに出す
    function ban(i) { var p = B[c].s[i][0]; q('.z').insertAdjacentHTML('beforeend', '<g><circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#2f9e44"/><text x="' + p[0] + '" y="' + (p[1] + 3.6) + '" font-size="10.5" text-anchor="middle" fill="#fff">' + (i + 1) + '</text></g>'); }
    function left() { return '<image href="' + E0.fx(J.pic[1]) + '" x="4" y="44" width="256" height="256"/>'; }
    var E0, HK = 'class="pd pk" style="fill:#fff3c4;stroke:#ff8a1f;stroke-width:3"', PK = '<path d="M234 164h14m-8 -8l8 8l-8 8" fill="none" stroke="#ff8a1f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';   // HK＝ここに書く（だいだいに光る四角）、PK＝お手本から そこへの矢印
    // 小さすぎた時：書いた字が ふくらんで 四角いっぱいになる
    async function ookiku(E, ink) { var l = [].concat.apply([], ink), a = l.map(function (p) { return p[0]; }), b = l.map(function (p) { return p[1]; }), m = function (f, z) { return f.apply(0, z); }, x = (m(Math.min, a) + m(Math.max, a)) / 2, y = (m(Math.min, b) + m(Math.max, b)) / 2, s = Math.min(6, 80 / Math.max(8, m(Math.max, a) - m(Math.min, a), m(Math.max, b) - m(Math.min, b))); await E.run(1000, function (k) { var z = 1 + (s - 1) * k; q('.ik').setAttribute('transform', 'translate(' + (x + (54.5 - x) * k) + ' ' + (y + (54.5 - y) * k) + ') scale(' + z + ') translate(' + -x + ' ' + -y + ')'); }); await E.wait(500); }
    // 1回で書けなければ 下書き（うすい線＋みどりの丸）をなぞる。なぞりも2回まで。だめなら お手本を見せて、先へ進む（本人 2027-01-02「下書きが必要」「おしいの場合、延々と終わらない」）。その回は tasu＝1（自分の力で書けた数には入れない）
    var tasu = 0;
    async function sita(E, h, a, b) {   // h＝なぞる紙（下書きつき）、a・b＝1回目・2回目に言う声
      for (var n = 0; n < 2; n++) {
        paper(h); E.say(n ? b : a); var ink = await kaku(E, false, true); if (E.out()) return;
        if (nazo(ink) && good(E, ink)) { E.S('get'); E.hit(1); E.say('mjy'); maruP(); await E.heard(); return true; }
        if (!n) { E.S('no'); E.hint('mjt'); await E.heard(); if (E.out()) return; }
      }
      tasu = 1; await mite(E, N + 'd'); return true;
    }
    // 1つ書く。how：t＝なぞる、s＝小さい お手本を見て書く（1回で書けなければ、なぞる）
    async function hitotsu(E, how) {
      var h = left() + pad(ji(c, 'u') + dot(true)); if (how === 't') return sita(E, h, N + 't', 'mjt'); if (tasu) return true;   // なぞりで助けた時は、見て書くのは とばす
      paper(g('<rect class="pd" x="1" y="1" width="107" height="107" rx="8"/>' + ji(c), 40, 74, 1.7) + PK + pad(dot()).replace('class="pd"', HK)); E.say(N + how); var ink = await kaku(E, false); if (E.out()) return;
      if (good(E, ink)) { E.S('get'); E.hit(2); E.say('y1'); maruP(); await E.heard(); return true; }
      if (!await osii(E, ink)) return; tasu = 1; return sita(E, h, 'mjt', 'mjt');
    }
    // 書けなかった：一言（小さい時は ふくらませて見せる）→ お手本を1回
    async function osii(E, ink) { E.S('no'); var f = root.Kanji.look(B[c].s, ink), z = f && f.t === 'small'; E.hint(z ? 'mjs' : 'mjm'); if (z) await ookiku(E, ink); await E.heard(); if (E.out()) return; await mite(E, N + 'd'); return !E.out(); }
    // 言葉の はじめの字を、お手本なしで書く → 書けたら その言葉を読む。ほかの字は 書き終わるまで出さない（「くま」の「ま」を まねて書いたため。本人 2027-01-02）。返す物：true＝自分で書けた、'h'＝助けて書いた
    async function kotoba(E, w) {
      if (U) use(w[0][w[2]]); var at = w[2] || 0, l = w[0].split(''), z = l.length > 3 ? .54 : l.length > 2 ? .72 : .95, dx = 109 * z + 4, x0 = 131 - dx * l.length / 2, slot = function (on) { return l.map(function (x, i) { return g('<rect class="pd' + (i !== at || on ? '' : ' pk') + '" x="1" y="1" width="107" height="107" rx="10"' + (i !== at || on ? on ? '' : ' style="opacity:.45"' : ' style="fill:#fff3c4;stroke:#ff8a1f;stroke-width:4"') + '/>' + (on ? ji(x, i === at ? 'o' : U && U.sumi.indexOf(x) < 0 ? 'u' : '') : ''), x0 + dx * i, 252 - 54 * z, z); }).join(''); }, pic = '<text x="131" y="160" font-size="150" text-anchor="middle">' + w[1] + '</text>', h = !!tasu, V = (U ? YN : N), ink;
      var kami = function (x) { return pic + slot() + pad(x).replace('class="pd"', HK) + (at < l.length - 1 ? '' : '<path d="M' + (x0 + dx * l.length + 2) + ' 250h' + Math.max(8, 246 - x0 - dx * l.length) + 'm-9 -9l9 9l-9 9" fill="none" stroke="#ff8a1f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'); };
      if (!h) { paper(kami('')); E.say(V + 'k_' + W(w[0])); ink = await kaku(E, true); if (E.out()) return; h = !ink || !good(E, ink); if (h) { if (ink) { if (!await osii(E, ink)) return; } else { await mite(E, N + 'd'); if (E.out()) return; } } else { E.S('get'); E.hit(2); q('.ik').querySelectorAll('path').forEach(function (p) { p.setAttribute('class', 's o'); }); await E.wait(350); } }
      if (h) { tasu = 1; await sita(E, kami(ji(c, 'u') + dot(true)), 'mjt', 'mjt'); if (E.out()) return; }
      paper(pic + slot(true) + pad(ji(c, 'o'))); if (!h) maruP(); E.say(V + 'r_' + W(w[0])); await E.heard(); if (E.out()) return; return h ? 'h' : true;
    }
    // さいご：その字の つく言葉を、絵から えらぶ（読めた！）。採点しない
    async function yomu(E) {
      var s = (U || J).yo, l = mix([0, 1, 2]), z = 1.15; paper(''); box.innerHTML = '<svg class="m" viewBox="0 0 588 318">' + s[0][0].split('').map(function (x, i) { return g(ji(x, i || U ? '' : 'o'), 294 - 125 + i * 125, 2, z); }).join('') + '</svg><div class="tl lo">' + l.map(function (i, k) { return '<button class="wd" data-t="' + k + '">' + s[i][1] + '</button>'; }).join('') + '</div>'; E.sign('👆'); E.te(E.mid('.mj .tl button:not(.no)'), 3500);
      E.say(YN + 'y'); for (var h = false; ;) { var v = l[await pick(E)]; if (E.out()) return; if (!v) break; h = true; E.S('no'); mark(l.indexOf(v), 'no'); E.hint(YN + 'yh'); q('[data-t="' + l.indexOf(v) + '"]').insertAdjacentHTML('beforeend', masu(s[v][0], true)); }
      E.te(); mark(l.indexOf(0), 'on'); if (!h) maruT(l.indexOf(0)); E.S('win'); E.say(YN + (h ? 'yx' : 'yo')); await E.heard();
    }
    function set(E) { E0 = E; box = E.box; }
    // ---- 2字の回 ---- 1まい目：1字ずつ出会って1回さがす→2字をまぜて（どちらも札に出す）、1回目で合うのを それぞれ1回→音。2まい目：1字ずつ お手本・なぞる・見て書く。3まい目：2字とも、言葉の中で書く→読む
    async function futatsu(E) {
      var A = U.ji, i, k, L, m;
      if (E.at) return kotoba(E, U.w[(E.at - 1 + wk++) % U.w.length]);
      if (!E.sub) {
        for (i = 0; i < 2; i++) { use(A[i]); if (!wn) await deau(E); if (E.out()) return; await sagasu(E, true, i ? null : 'くし'); if (E.out()) return; } wn++;
        for (L = mix(A), k = 0; L.length; k++) { if (k > 7) return false; use(L.shift()); m = await sagasu(E, true, A[1 - A.indexOf(c)] + 'くしのい'[k % 4]); if (E.out()) return; if (!m) L.push(c); }
        for (L = mix(A), k = 0; L.length; k++) { if (k > 5) return false; use(L.shift()); m = await oto(E, true, k); if (E.out()) return; if (!m) L.push(c); }
        return true;
      }
      if (E.sub === 1) { for (; kd < 4; kd++) { use(A[kd >> 1]); if (!(kd & 1)) { await mite(E, N + 'd'); if (E.out()) return; } if (!await hitotsu(E, kd & 1 ? 's' : 't')) { kd &= 2; return false; } } kd = 0; return true; }   // やり直す時は、できなかった字から
      for (L = A.slice(), k = 0; L.length; k++) { var x = L.shift(), w = U.w.filter(function (y) { return y[0][y[2]] === x; }); m = await kotoba(E, w[(wc[x] = (wc[x] || 0) + 1) % w.length === 0 ? w.length - 1 : wc[x] % w.length - 1]); if (E.out()) return; if (!m) return false; if (m === 'h' && !tm[x]) { tm[x] = 1; L.push(x); } } tm = {}; await yomu(E); return true;
    }
    return {
      ready: load,
      // から1まい分 → 自分の力で できたか（できなければ、から は割れない）
      // 返す物：true＝自分で書けた、'h'＝助けて進んだ（からは割れるが、確かめは次の日）。3日後・2週間後の1問（E.at）は、自分で書けた時だけ合格
      one: async function (E) { tasu = 0; var v = await one1(E); return E.at ? v === true && !tasu : v && tasu ? 'h' : v; }
    };
    async function one1(E) {
        set(E); if (U) return futatsu(E); if (E.at) return kotoba(E, J.w[(E.at - 1 + wk++) % J.w.length]);
        if (!E.sub) { if (!wn++) { if (o.tame && await tameshi(E)) { shiru = 1; return true; } if (E.out()) return; await deau(E); } if (E.out()) return; if (!await sagasu(E)) return false; return oto(E); }
        if (E.sub === 1 && shiru) { shiru = 0; if (await kotoba(E, J.w[wk++ % J.w.length]) === true) return true; if (E.out()) return; tasu = 0; }   // もう読める字：すぐに 書いてみる。書けなければ、お手本から
        if (E.sub === 1) { await mite(E, N + 'd'); if (E.out()) return; if (await E.ask([['r', '🔊 もう1かい'], ['n', '▶ つぎへ', 'go']]) === 'r') { await mite(E, N + 'd'); } if (E.out()) return; if (!await hitotsu(E, 't')) return false; return hitotsu(E, 's'); }
        for (var n = 0; n < 2; n++) { await kotoba(E, J.w[wk++ % J.w.length]); if (E.out()) return; } await yomu(E); return true;
    }
  }
  var ID = { 'く': 'ku', 'し': 'shi', 'の': 'no', 'つ': 'tsu', 'て': 'te', 'へ': 'he', 'ま': 'ma', 'る': 'ru', 'り': 'ri', 'ね': 'ne', 'こ': 'ko', 'い': 'i', 'ぬ': 'nu', 'か': 'ka', 'さ': 'sa', 'ほ': 'ho', 'た': 'ta', 'は': 'ha', 'な': 'na', 'き': 'ki', 'に': 'ni', 'め': 'me', 'お': 'o', 'ろ': 'ro', 'う': 'u', 'す': 'su', 'ち': 'chi', 'ご': 'go', 'ぎ': 'gi', 'み': 'mi', 'も': 'mo' };
  root.Moji = { lesson: lesson, load: load, JI: JI, css: CSS };
})(window);
