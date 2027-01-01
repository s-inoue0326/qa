// かけ算の意味の 短い授業「お皿の絵から しきへ」（1つ分×いくつ分。約1分）。文章題の文を さいしょから さいごまで 画面に残し、文→くばる→しき→答え とつなぐ。絵の部品は js/kakezu.js（fig・html）を そのまま使う
// 本人 2026-12-30「同じ数を配るのも大切でいい感じですが、そもそもの問題文があったと思います。問題文をベースにお願いします」
// Osara.play({ box, au, koe, dir, at, onAt(次の番号), sound(名前), img(名前) }) → { clear, at, log }
// 2つ：0＝いっしょに（紙のプリントと同じ形。絵は はじめから全部見えていて、文の□に 上から順に 3つ入れる → 入れた数が そのまま しきになる：「1つ分 × いくつ分 ＝ ぜんぶ」） 1＝ひとりで（ふつうの文章題を2問。絵は 0と同じく はじめから全部見えている＝数えれば答えまで行ける。はじめは ①と同じ言い方、次は いくつ分が 先に書いてある文。しきと答えを 自分で入れる）
// 本人 12-30 21:49：紙では、箱と 上にのった物の絵が はじめから全部見えていた。数えれば答えまで行けるくらいでないと、まず答えまで たどり着けない → 絵を かくす問題と「えで かんがえる」のボタンは やめた。絵を減らすのは、この形で解けるようになってから
// 本人 12-30：小2のお子さんは「お皿の絵＋文の□」の紙なら 1人で全部できた。＝かけ算の場面は分かっていて、アプリの言い方（1つ分・いくつ分）と 絵の無い文で止まる。だから、できる形から始めて、アプリの言い方へ つなぐ。物を指で運ぶ形はやめた（運ぶヒントは js/kakezu.js にある）
// 決まり：しきは 1つ分×いくつ分（1つ分＝だいだい、いくつ分＝青）。答えの数は 案内に出さない。OKを押すまで合否を出さない。まちがえたら、見る所を光らせて 1つずつ数える番号を絵に出す（ぜんぶの数だけは、さいごを「？」にして、3回目から出す）
//   適当に押しても終わらない：1 で 2つの数を 逆に入れたら、直せても 別の文で もう1回（順番は2通りしか無いため）。しきの まちがい2回で 絵を出し、別の文で もう1回。3回つづいたら「つづきは とっておくね」（at は そのまま）
//   責めない：赤い×・ゆれ・大きい音は無し。いまの数が 文の どの数なのかを言う
(function (root) {
  'use strict';
  var CSS = '.os{position:absolute;inset:0;overflow:hidden;display:flex;flex-direction:column;gap:8px;padding:8px 12px max(12px,env(safe-area-inset-bottom));background:#f9d9dc center bottom/cover;color:#2b2340;font-weight:700}.os button{font:inherit;color:inherit;touch-action:manipulation}'
    + '.os-h{flex:none;display:flex;align-items:center;justify-content:space-between}.os-x,.os-r,.os-b{border:3px solid #4a3a2a;border-radius:14px;background:#fff8e6;box-shadow:0 4px 0 rgba(0,0,0,.4);min-height:48px;padding:4px 16px;font-size:19px}.os-n{display:flex;gap:10px;padding-right:8px}.os-n b{font-size:34px;line-height:1;color:#fff;-webkit-text-stroke:2px #4a3a2a}.os-n .on{color:#ffcf2e}.os-n .now{transform:scale(1.25)}'
    + '.os-q{flex:none;display:flex;align-items:center;gap:12px;background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:8px 12px}.os-r{flex:none;min-width:46px;font-size:26px;padding:4px 12px}.os-t{flex:1;min-width:0;word-break:keep-all}.os-s{font-size:clamp(18px,3.3vmin,27px);line-height:1.35}.os i{font-style:normal;white-space:nowrap}.os .kz1{color:#c2410c}.os .kz2{color:#0b57b0}'
    + '.os-g{flex:1 1 0;min-height:0;position:relative}.os-c{position:absolute}.os-p{position:absolute;left:0;right:0;bottom:0;aspect-ratio:1}.os-p .kzf{inset:0}.os-i{position:absolute;left:12%;width:76%;top:0;aspect-ratio:1;overflow:hidden;transition:transform .35s,opacity .3s;transform-origin:50% 90%}.os-i img{position:absolute;width:200%;left:-50%;bottom:-8.6%;pointer-events:none}.os-i.no{opacity:0;transform:translateY(-14px)}.os-i.ha{transform:rotate(-9deg)}.os-i.ya{animation:osy .45s ease-out 2}@keyframes osy{50%{transform:translateY(-10%)}}'
    + '.os-c .kzc{transition:opacity .2s}.os-c.us .kzc{opacity:.4;pointer-events:none}.os-c .gh{opacity:.35}.os-p{transition:transform .18s}.os-c.hi .os-p{transform:scale(1.13)!important;z-index:2}.os-c.ov .kzb{filter:grayscale(1) brightness(.82)}.os-c .om{filter:grayscale(1) brightness(.9)}.os-c.ov .os-p{animation:osv .7s ease-in-out infinite alternate}@keyframes osv{to{transform:translateY(7px)}}'
    + '.os-d{flex:none;display:flex;align-items:center;justify-content:center;gap:14px;height:140px;background:#fff8e6;border:3px solid #4a3a2a;border-radius:18px;padding:8px 12px}.os-d:empty{visibility:hidden}.os-y{flex:1;display:grid;grid-template-columns:repeat(8,minmax(0,72px));justify-content:center;gap:2px}.os-y.pl{grid-template-columns:minmax(0,124px)}.os-y.pl .kzc{filter:drop-shadow(0 5px 0 #fff) drop-shadow(0 1.5px 0 #8fb6d8)}.os-c.fk .os-p{transform:scale(.8);transform-origin:50% 100%}.os .os-a{position:relative;border:0;background:none;padding:0;min-width:0;min-height:44px;touch-action:none;aspect-ratio:1}.os-a>*{pointer-events:none}.os-a img{width:100%;display:block}.os-a.up>*{opacity:.25}.os-a .kzh{margin:0;display:block}.os-a .kzc{width:100%}'
    + '.os-b{flex:none;background:#ff8a1f;border-color:#7a3600;color:#fff!important;text-shadow:0 2px 0 #7a3600;font-size:23px;min-height:76px;padding:6px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.2}.os-b span{font-size:36px;text-shadow:none}.os-b.lit{animation:osb .8s ease-in-out infinite alternate}@keyframes osb{to{transform:scale(1.07)}}.os-go{position:fixed;z-index:200;pointer-events:none;transform:translate(-50%,-60%)}.os-go img{width:100%;display:block}.os-go .kzh{margin:0;display:block}.os-go .kzc{width:100%}'
    + '.os-ks{display:flex;gap:10px;height:100%;width:100%;justify-content:center}.os-k{position:relative;flex:1 1 0;max-width:210px;border:4px solid #d8cba8;border-radius:16px;background:#fff;opacity:.45;transition:opacity .25s,transform .25s}.os-k.k0{border-color:#ff9d5c}.os-k.k1{border-color:#6aa9ee}.os-k.on{opacity:1;transform:scale(1.04)}.os-k.aru{opacity:1}.os-k.q b{animation:osb .7s ease-in-out infinite alternate}.os-k b{position:absolute;right:4px;bottom:3px;min-width:38px;padding:3px 6px;border-radius:12px;background:#8a6a3a;color:#fff;font-size:23px;line-height:1.15;text-align:center;white-space:nowrap}.os-k.k0 b{background:#d9560b}.os-k.k1 b{background:#0b57b0}.os-k.pu b{animation:ospu .5s ease-out}@keyframes ospu{0%{transform:scale(2.2)}}'
    + '.os .ask.one .ph:not(.ko){border-color:transparent;background:none;animation:none}.os .ask .ph.ko{border:4px solid #ff8a1f;background:#ffe08a}.os .ask.pi .ph{animation:osph .7s ease-in-out infinite alternate}@keyframes osph{to{background:#ffe08a;border-color:#ff8a1f}}.os-ic{position:absolute;left:4%;top:4%;width:78%;height:78%}.os-ic img{position:absolute;object-fit:contain}.os-f .os-ic{position:relative;left:0;top:0;display:block;width:44px;height:36px;opacity:.55}'
    + '.os-kn{position:absolute;z-index:4;right:0;top:34%;min-width:46px;padding:2px 8px;border:3px solid #fff;border-radius:16px;background:#d9560b;color:#fff;font-size:28px;line-height:1.2;text-align:center;box-shadow:0 2px 5px rgba(0,0,0,.35);animation:ospu .35s ease-out}.os-kn.b{background:#0b57b0}.os-kn.t{background:#1d6b2f}.os-kn.q{background:#c8102e;animation:osb .6s ease-in-out infinite alternate}'
    + '.os-t p{margin:0;font-size:clamp(20px,3.9vmin,34px);line-height:1.35}.os-t p span{border-radius:8px;padding:2px 0}.os-t p .yo{background:#fff0a8}.os .ph{display:inline-block;border:0;border-radius:8px;background:none;padding:1px 0;margin:0;font-weight:800;pointer-events:none;white-space:nowrap}.os .ask .ph{pointer-events:auto;border:3px dashed #8a6a3a;background:#fff8e6;padding:7px 9px;margin:2px 3px}.os .ph.f1{color:#c2410c;background:#ffe6d2}.os .ph.f2{color:#0b57b0;background:#dcebff}@media(min-height:701px){.os-t p>span{display:table;margin:0 0 3px}}@media(min-width:600px) and (min-height:481px){.os-t p>span{display:table;margin:0}.os .ph,.os .ask .ph{border:3px dashed transparent;padding:5px 8px;margin:1px 0;min-height:44px}.os .ask .ph{border-color:#8a6a3a}.os-f label{font-size:19px!important}}.os .ph.hk{outline:4px solid #ffb020;outline-offset:1px}.os-s{margin-top:4px;padding-top:4px;border-top:2px dotted #c9b98f;color:#5a3200;min-height:1.6em}'
    + '.os-d.pd{height:auto;flex-direction:column;gap:8px}.os-f{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:8px;font-size:32px;line-height:1}.os-f>span{padding-bottom:9px}.os-f label{display:grid;gap:2px;justify-items:center;font-size:15px;line-height:1.1}.os .os-f button,.os-f output{display:grid;place-items:center;min-width:64px;height:50px;padding:0 6px;border:3px solid #b9a98a;border-radius:12px;background:#fff;font-size:32px;font-weight:800;line-height:1}.os .os-f .s0{color:#c2410c}.os .os-f .s1{color:#0b57b0}.os .os-f .s2{min-width:84px}.os .os-f .cur{border-color:#ff8a1f;background:#fff3c4;box-shadow:0 0 0 3px rgba(255,138,31,.35)}.os-np{display:grid;grid-template-columns:repeat(6,minmax(44px,92px));gap:6px;width:100%;justify-content:center}.os .os-np button{height:54px;border:3px solid #4a3a2a;border-radius:12px;background:#fff;box-shadow:0 3px 0 rgba(0,0,0,.35);font-size:28px;font-weight:800;padding:0}.os .os-np .c{font-size:18px;background:#efe6d2}.os .os-np .k{background:#ff8a1f;border-color:#7a3600;color:#fff;font-size:24px}'
    + '.eb .os-h{padding-left:66px}'
    + '@media(max-width:480px){.os{padding:6px 8px 12px}.os-y{grid-template-columns:repeat(4,minmax(0,58px))}.os-q{gap:8px;padding:6px 8px}.os-d{gap:8px;padding:8px;height:146px}.os-b{padding:6px 12px;font-size:20px}}'
    + '@media(max-width:480px) and (max-height:700px){.os{gap:5px;padding:5px 7px 8px}.os-x{min-height:44px;font-size:17px;padding:2px 12px}.os-n b{font-size:26px}.os-q{padding:4px 7px}.os-r{font-size:20px;padding:2px 7px}.os-t p{font-size:17px;line-height:1.25}.os .ask .ph{padding:9px 5px;margin:0 2px}.os-s{font-size:15px;line-height:1.25;margin-top:2px;padding-top:2px}.os-d{height:112px;padding:5px}.os-y{grid-template-columns:repeat(4,minmax(0,48px))}.os-y.pl{grid-template-columns:minmax(0,92px)}.os-d.pd{gap:4px}.os .os-np button{height:45px}.os .os-f button,.os-f output{height:40px;font-size:26px}.os-f>span{padding-bottom:7px;font-size:26px}.os-f label{font-size:12px}}'
    + '@media(max-height:480px) and (orientation:landscape){.os{display:grid;grid-template:auto auto minmax(0,1fr)/minmax(0,1fr) 43%;gap:6px 10px;padding:6px 10px}.os-h{grid-area:1/2}.os-q{grid-area:2/2;padding:4px 8px;gap:8px}.os-g{grid-area:1/1/4/2}.os-d{grid-area:3/2;height:auto;padding:6px 8px}.os-y{grid-template-columns:repeat(4,minmax(0,50px))}.os-y.pl{grid-template-columns:minmax(0,96px)}.os-t p{font-size:16px;line-height:1.25}.os .ask .ph{padding:9px 6px}.os-s{font-size:15px;margin-top:2px;padding-top:2px}.os-r{font-size:20px;padding:2px 8px}.os-f{font-size:24px;gap:5px}.os .os-f button,.os-f output{height:40px;min-width:48px;font-size:25px}.os-f>span{padding-bottom:8px}.os-f label{font-size:12px}.os-d.pd{padding:4px 6px;gap:4px}.os-np{gap:4px;grid-template-columns:repeat(6,minmax(44px,1fr))}.os .os-np button{height:44px;font-size:22px}.os .os-np .c{font-size:14px}.os-x{min-height:44px;font-size:17px}.os-b{font-size:18px;padding:4px 12px}}';
  CSS += '.os.tome *,.os.tome *::before,.os.tome *::after{animation-play-state:paused!important}.os-c.wk1 .os-p::after,.os-c.wk .os-p::after{content:"";position:absolute;inset:23% -3px -4px;border:5px solid #ff8a1f;border-radius:14px;pointer-events:none}.os-c.wk .os-p::after{border-color:#3f8fe6}.os-c.fk .os-p::after{top:-3%}.os .ph.cur[data-p=n],.os .os-f .s1.cur{border-color:#3f8fe6!important;background:#e2efff!important;box-shadow:0 0 0 3px rgba(63,143,230,.35)!important}.os .os-ko{animation:osko .6s ease-in-out infinite alternate!important}@keyframes osko{to{transform:scale(1.14);box-shadow:0 0 0 6px rgba(255,138,31,.6)}}.os-f output{transition:transform .15s}.os .os-f output.ku{background:#ffe07a;border-color:#ff8a1f;transform:scale(1.14);transform-origin:50% 0}.os .ph.cur{border:4px solid #ff8a1f!important;background:#fff3c4!important;animation:osph .7s ease-in-out infinite alternate}.os-km .ph{border:3px solid #b9a98a!important;background:#fff!important;border-radius:10px;min-width:2.1em;text-align:center;padding:2px 6px!important;margin:2px 3px}.os-km .ph.f1{color:#c2410c}.os-km .ph.f2{color:#0b57b0}.os-kj{position:absolute;z-index:4;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#d9560b;border:2px solid #fff;color:#fff;line-height:1;animation:none}.os .os-t p>span{display:block!important}.os-f small{display:block;font-size:max(11.5px,.86em);margin-bottom:3px;white-space:nowrap; font-weight:700;color:#6b5a3a}@media(max-height:480px) and (orientation:landscape){.os-f small{display:none}}@media(max-height:480px) and (orientation:landscape){.os-s{font-size:13px;line-height:1.2}}@media(max-width:480px) and (max-height:700px){.os-f small{margin-bottom:0;font-size:11px}.os-d:not(.pd){height:124px}}.os .os-kn.b{top:auto;bottom:calc(100% - 44%);left:50%;right:auto;margin-left:-23px}.os-sn{font-size:44px;font-weight:800;text-shadow:0 0 6px #fff,0 0 6px #fff}';
  var SAY = {}, BL = {}, LU = '', GO = null, MU = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  // 文：[h:…]＝1つ分の数、[n:…]＝いくつ分の数、[z:…]＝きかれている所。｜＝声の切れ目
  var KID = ['k022', 'k001', 'k061', 'k025', 'k006', 'k099'], Q = {
    a: { kami: '1まいの おさらに {クッキーが [h:　]こずつ。}｜おさらは [n:　]まい。｜クッキーは ぜんぶで [z:　]こ。',  ireru: 'さら', mono: 'クッキー', img: 'cookie', h: 4, n: 3, u: 'ma', ku: [.33, .75], t: '1さらに クッキーが [h:4こずつ] のって\u00a0います。｜おさらは [n:3まい] あります。｜クッキーは ぜんぶで [z:何こ] ありますか。' },
    b: { ireru: 'はこ', mono: 'みかん', img: 'mikan', h: 5, n: 3, u: 'tu', ku: [.26, .7], t: '1つの はこに、みかんが [h:5こずつ] 入って\u00a0います。｜はこは [n:3つ] あります。｜みかんは ぜんぶで [z:何こ] ありますか。' },
    c: { ireru: 'ふくろ', mono: 'あめ', img: 'ame', h: 2, n: 4, u: 'tu', ku: [.21, .71], t: 'ふくろが [n:4つ] あります。｜どの ふくろにも、あめが [h:2こ] 入って\u00a0います。｜あめは ぜんぶで [z:何こ] ありますか。' },
    d: { ireru: 'さら', mono: 'いちご', img: 'ichigo', h: 4, n: 5, u: 'ma', ku: [.41, .64], t: 'おさらが [n:5まい] あります。｜どの おさらにも、いちごが [h:4こ] のって\u00a0います。｜いちごは ぜんぶで [z:何こ] ありますか。' } };
  function kz(q, n) { return { ireru: q.ireru, mono: q.mono, hitotsu: q.h, ikutsu: n, tani: 'こ', kazoe: '', kiku: 'zenbu' }; }
  // 文と声。o.koe＝1つの紙にまとめた見本の時（{say, mp3}）
  function load(o) {
    if (GO) return GO; var u = function (n) { return fetch((o.dir || '') + n + (o.v || '')).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r; }); };
    GO = (o.koe ? Promise.resolve(o.koe) : u('osa.json').then(function (r) { return r.json(); })).then(function (a) {
      return Promise.all(a.say.map(function (x) { SAY[x[0]] = x[1]; return (a.mp3 ? Promise.resolve(Uint8Array.from(atob(a.mp3[x[0]]), function (c) { return c.charCodeAt(0); })) : u('koe/osa/' + x[0] + '.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); })).then(function (b) { BL[x[0]] = b; }).catch(function (e) { console.error(e); }); }));
    }); GO.catch(function () { GO = null; }); return GO;
  }
  // 声を部品に入れる。リモコンの「消す」と音量が効くように、ゲームの中では Sound.koeData・koeUse を通す
  function oto(au, l) {
    var n = l.reduce(function (m, b) { return m + b.length; }, 0), d = new Uint8Array(n), i = 0, D0 = null, SD = root.Sound; l.forEach(function (b) { d.set(b, i); i += b.length; }); if (LU) URL.revokeObjectURL(LU);
    if (SD && SD.koeUse && SD.koeData) SD.koeUse(au, function () { D0 = SD.koeData(d.buffer, D0); return (LU = D0.u); }); else au.src = LU = URL.createObjectURL(new Blob([d], { type: 'audio/mpeg' }));
  }
  function unlock(a) { a.src = MU; var p = a.play(); if (p && p.catch) p.catch(function () {}); }

  // 外から止める：pause(名前, true/false)＝確認の札・親の停止の間（声も 動きも 待つ）、stop＝画面を閉じた時
  var HO = {}, NOW = null; function held() { for (var k in HO) return true; return false; }
  function pause(k, y) { if (y) HO[k] = 1; else delete HO[k]; if (NOW) NOW.hold(held()); }
  function stop() { HO = {}; if (NOW) NOW.end(); }
  function play(o) {
    var res = { clear: false, at: Math.min(1, o.at || 0), log: [], n: 0, solo: 0, skip: false }, dead = false, over, au = o.au || new Audio(), box = o.box, S = o.sound || function () {}, img = o.img || function (n) { return '../img/' + n + '.webp'; }, T = 0, last = [], cells = [], G, D, idle = 0, MATI = null, KIKI = null, UG = null, SP = root.OSSP || 1;
    if (!document.getElementById('oscss')) { var c = document.createElement('style'); c.id = 'oscss'; c.textContent = CSS; document.head.appendChild(c); } Kakezu.css();
    box.innerHTML = '<div class="os novb noic noruby"><div class="os-h"><button class="os-x">✕ やめる</button><div class="os-n" role="img" aria-label="あと いくつか"></div></div><div class="os-q"><button class="os-r" aria-label="もう1かい きく">🔊</button><div class="os-t"><p></p><div class="os-s" aria-live="polite"></div></div></div><div class="os-g"></div><div class="os-d"></div></div>';
    var W = box.firstChild; W.style.backgroundImage = 'url(' + img('bg/okashi_n') + ')'; G = $('.os-g'); D = $('.os-d'); var P0 = null;   // P0＝いまの問題
    $('.os-x').onclick = function () { res.skip = true; end(); }; $('.os-r').onclick = function () { if (!last.length) return; KIKI = MATI; say.apply(null, last); }; var ro = root.ResizeObserver ? new ResizeObserver(lay) : null; if (ro) ro.observe(G);   /* 下の箱の高さが変わっても、客の並びを合わせる */
    function $(s) { return W.querySelector(s); }
    function end() { if (dead) return; dead = true; NOW = null; T++; au.pause(); clearTimeout(idle); if (ro) ro.disconnect(); if (UG) UG.cancel(); UG = null; document.querySelectorAll('.os-go').forEach(function (e) { e.remove(); }); box.innerHTML = ''; over(res); }
    // 止めている間は進まない時計（idle に入れる。clearTimeout(idle) で消える）
    function ato(f, ms) { var left = ms, t = Date.now(); (function g() { idle = setTimeout(function () { var n = Date.now(); if (dead) return; if (!held()) left -= Math.min(400, n - t); t = n; if (left > 0) return g(); f(); }, Math.max(10, Math.min(250, left))); })(); }
    function wait(ms) { return new Promise(function (ok) { var left = ms / SP, t = Date.now(); (function f() { setTimeout(function () { var n = Date.now(); if (dead) return; if (!held()) left -= Math.min(400, n - t); t = n; if (left > 0) return f(); ok(); }, Math.max(4, Math.min(120, left))); })(); }); }   // 止めている間の時間は数えない
    function paint(t) { return t.replace(/って い(?=[るま])/g, 'って\u00a0い').replace(/(^(?=\dこ。 )|いま )(\d)こ。/, '$1<b class="kz1">$2こ</b>。').replace(/ぜんぶ (?=\d)/, 'ぜんぶ\u00a0').replace(/ だね/, '\u00a0だね').replace(/(\d)こずつ/g, '<b class="kz1">$1こずつ</b>').replace(/([2-9])(まい|つ)/g, '<b class="kz2">$1$2</b>').replace(/(\d) × (\d)/g, '<i><b class="kz1">$1</b> × <b class="kz2">$2</b></i>'); }
    // 声をつなげて言う。画面の文も同じ（問題の文を読む時は、読んでいる所を黄色にし、下の案内は消す）。新しい声が来たら前の声は止まる。言い終わったら解ける（声が出ない端末でも、文の長さだけ待って進む）
    async function say() {
      var l = [].slice.call(arguments), t = ++T, mae = KIKI; KIKI = null;   // mae＝🔊で聞き直した時に止まった、前の声の終わり待ち。聞き直しが終わったら いっしょに解く（解かないと、そこで先へ進まなくなる。Astra3 r1）
      last = l; $('.os-s').innerHTML = paint(l.filter(function (x) { return !/^p\w_/.test(x); }).map(function (x, i, m) { return (SAY[x] || '') + (m[i - 1] === 'ima' && /^(ma|tu)/.test(x) ? '。' : ''); }).join(' ')); yomi();
      if (SP > 1) { for (var i = 0; i < l.length; i++) { yomi(l[i]); await new Promise(function (ok) { setTimeout(ok, 30); }); if (t !== T || dead) return; } return yomi(); }
      // つづけて言う声は 1つの音にまとめて鳴らす（1つずつ鳴らすと、読みこみの分だけ とぎれる。mp3 は 48kbps の一定・頭の情報なしで作ってある＝大きさから長さが分かる）
      var bs = l.map(function (x) { return BL[x]; }).filter(Boolean), at = 0, ed = l.map(function (x) { return (at += BL[x] ? BL[x].length / 6000 : 0); }), n = -1, tm;
      await new Promise(function (ok) { var t0 = Date.now(), t9 = t0; tm = setInterval(function () { if (t !== T || dead) return clearInterval(tm); var t8 = Date.now(); if (held()) { t0 += t8 - t9; t9 = t8; return; } t9 = t8; for (var i = 0; i < l.length - 1 && au.currentTime > ed[i] - .05;) i++; if (i !== n) yomi(l[n = i]); if (Date.now() - t0 > at * 1000 + 1500) f(); }, 60); function f() { clearInterval(tm); MATI = null; ok(); if (mae) mae(); } MATI = f; au.onended = f; oto(au, bs); var p = au.play(); if (p && p.catch) p.catch(function () {}); if (held()) { tome = true; au.pause(); } }); if (t !== T || dead) return; yomi();
    }
    function yomi(x) { var m = /^p\w_(\d)/.exec(x || ''); [].forEach.call(W.querySelectorAll('.os-t p>span'), function (e, i) { e.classList.toggle('yo', !!m && i === m[1] - 1); }); if (m) [].forEach.call(W.querySelectorAll('.os-k'), function (e, i) { e.classList.toggle('on', i === m[1] - 1); }); }
    function nav() { $('.os-n').innerHTML = [0, 1].map(function (i) { return '<b class="' + (i < res.at ? 'on' : i === res.at ? 'now' : '') + '">★</b>'; }).join(''); }
    // 問題の文を出す。さわる所は、聞いている時だけ 点線の箱になる
    function mondai(q, kami) { P0 = q; $('.os-t p').innerHTML = (W.classList.toggle('os-km', !!kami), kami ? q.kami : q.t).split('｜').map(function (x) { return '<span>' + x.replace(/\[(\w):([^\]]+)\]/g, '<button class="ph" data-p="$1" tabindex="-1">$2</button>').replace('{', '<i>').replace('}', '</i>') + '</span>'; }).join(' '); }
    function iro(k) { $('.ph[data-p=' + k + ']').classList.add(k === 'h' ? 'f1' : 'f2'); }
    function hk(k, one) { if (one) W.querySelectorAll('.ph.hk').forEach(function (e) { e.classList.remove('hk'); }); var b = $('.ph[data-p=' + k + ']'); b.classList.add('hk'); wait(3500).then(function () { b.classList.remove('hk'); }); }
    // 式の枠の名前。アプリの言い方の下に、何の数かを そえる。枠の中に絵は入れない（絵を数えて、その数を入れてしまう。写真の点検 12-30）
    function na() { var s = P0.u === 'ma', I = { 'さら': 'おさら' }[P0.ireru] || P0.ireru; return ['1つ分<small>' + (s ? '1まい' : '1\u2009' + I) + 'に 何こ</small>', 'いくつ分<small>' + I + 'の かず</small>', 'ぜんぶで<small>' + P0.mono + 'の かず</small>']; }
    // 数えた数を、その場所の上に出す（声と同じ数）。c＝''（1つ分）・b（いくつ分）・t（ぜんぶ）・q（？）
    function kn(e, t, c) { var b = e.d.querySelector('.os-kn'); if (b) b.remove(); if (t == null) return; b = document.createElement('b'); b.className = 'os-kn ' + (c || ''); b.textContent = t; e.d.appendChild(b); }
    function yomu() { var k = P0.k; return ['p' + k + '_1', 'p' + k + '_2', 'p' + k + '_3']; }
    // ---- 客と おさらの場所 ----
    function lay() { var w = G.clientWidth, h = G.clientHeight - 14, n = cells.length, m = cells.filter(function (e) { return e.F.n; }).length || n, r = { s: 0, c: 1 }, g = 8; if (!n) return; for (var c = 1; c <= n; c++) { if (n === 4 && c === 3) continue; var q = Math.ceil(n / c), s = Math.min((w - (c - 1) * g) / c, (h - (q - 1) * g) / q / 1.5, 320); if (s >= r.s) r = { s: s, c: c }; } var C = m === 4 && r.c === 3 ? 2 : Math.min(r.c, m), q2 = Math.ceil(m / C), H = r.s * 1.5; cells.forEach(function (e, i) { e.d.style.visibility = i < m ? '' : 'hidden'; e.d.style.width = r.s + 'px'; e.d.style.height = H + 'px'; e.d.style.left = (w - C * r.s - (C - 1) * g) / 2 + i % C * (r.s + g) + 'px'; e.d.style.top = 7 + Math.max(0, (h - q2 * H - (q2 - 1) * g) / 2) + Math.floor(i / C) * (H + g) + 'px'; e.F.fit(); }); }
    function seats(n, show) {
      G.innerHTML = ''; cells = []; var k0 = Math.floor(Math.random() * KID.length);
      for (var i = 0; i < n; i++) (function (i) { var d = document.createElement('div'), e = { d: d, k: KID[(k0 + i) % KID.length] }; d.className = 'os-c' + (P0.ireru === 'ふくろ' ? ' fk' : ''); d.innerHTML = '<div class="os-i' + (show ? '' : ' no') + '"><img alt="" src="' + img('kid/' + e.k + '_1_idle') + '"></div><div class="os-p"></div>'; G.appendChild(d); e.m = d.firstChild; new Image().src = img('kid/' + e.k + '_1_joy'); e.F = Kakezu.fig(d.lastChild, kz(P0, 1), { max: 1, n: 0, fill: 0, tap: function () { if (e.tap) e.tap(); } }); cells.push(e); })(i); lay();
    }
    function kao(e, f) { var m = e.m.firstChild; m.src = img('kid/' + e.k + '_1_' + f); m.style.cssText = f === 'joy' ? 'width:266%;left:-83%;bottom:-11%' : ''; }
    // しばらく さわらない時：案内をもう一度出し、いま入れる□だけが ふくらむ。指の絵は出さない（文の上を動いて文をかくし、どこを指すのか分からなかった。本人 2026-12-30「指の位置が変なところを指してる」）。to＝いま入れる□
    function hand(to, ids, ms) {
      clearTimeout(idle); W.querySelectorAll('.os-ko').forEach(function (e) { e.classList.remove('os-ko'); }); if (!to) return;
      ato(function () { var e = to(); if (dead || !e) return; e.classList.add('os-ko'); say.apply(null, ids); ato(function () { hand(to, ids, 9000); }, 6000 / SP); }, (ms || 12000) / SP);
    }
    // いま入れる数を 絵のどこで見るか：0＝1つ分（1つだけ だいだいのわく） 1＝いくつ分（1つずつ 青いわく） 2＝ぜんぶ。ほかの絵も うすくしない（全部いつも見えている）
    function miru(i) { cells.forEach(function (e, j) { e.d.style.filter = ''; e.d.classList.toggle('wk', i === 1); e.d.classList.toggle('wk1', i === 0 && !j); }); }
    var PAD = '<div class="os-np">' + ['1', '2', '3', '4', '5', 'けす', '6', '7', '8', '9', '0', 'OK'].map(function (x) { return '<button class="' + (x === 'OK' ? 'k' : x === 'けす' ? 'c' : '') + '" data-n="' + x + '">' + x + '</button>'; }).join('') + '</div>';
    // 紙と同じ形：絵は全部見えている。文の□に 上から順に入れる。まちがえたら、見る所だけ 光らせて数える
    function ana() {
      return new Promise(function (ok) {
        var L = ['h', 'n', 'z'], want = [P0.h, P0.n, P0.h * P0.n], ids = [['qh_' + P0.k], ['qn_' + P0.k], ['qz_' + P0.k]], i = -1, v = '', m = 0, t0 = 0, b; naraberu(); D.innerHTML = PAD; D.classList.add('pd');
        function hikaru() { cells.forEach(function (e) { e.d.classList.remove('hi'); kn(e); }); miru(i); kjoff(); }
        function next() { if (b) b.classList.remove('cur'); if (++i > 2) { D.onclick = null; hand(); hikaru(); return ok(); } v = ''; m = 0; b = $('.ph[data-p=' + L[i] + ']'); b.classList.add('cur'); hikaru(); say.apply(null, ids[i]); hand(function () { return b; }, ids[i]); }
        D.onclick = async function (e) {
          var x = e.target.closest('button'); if (!x || !(x = x.dataset.n) || i > 2) return; hand(function () { return b; }, ids[i]);
          if (x !== 'OK') { S(x === 'けす' ? 'tap' : 'put'); v = x === 'けす' ? v.slice(0, -1) : v.length < 2 ? v + x : v; b.textContent = v || '　'; return; }
          if (Date.now() - t0 < 400 / SP || !v) return; t0 = Date.now(); T++; if (+v === want[i]) { S('get'); b.textContent = +v; if (i < 2) iro(L[i]); return next(); }
          res.log.push(['a' + L[i], P0.k, v]); S('tap'); v = ''; b.textContent = '　'; m++; hikaru(); if (i === 2) return kazu(m);
var c = i, me = T, k;   // 声の順番（T）が変わったら、次の数を押したという事
          for (k = 1; k <= want[c]; k++) { if (T !== me || dead) return; if (c) { cells[k - 1].d.classList.add('hi'); kn(cells[k - 1], k, 'b'); } else kj(0, k - 1, k); await Promise.all([say((c ? P0.u : 'ko') + k), wait(500)]); if (c) cells[k - 1].d.classList.remove('hi'); me = T; }
        }; next();
      });
    }
    // 入れた数を、そのまま しきへ：1つ分 × いくつ分 ＝ ぜんぶ
    async function tsunagu() {
      var y = ['h', 'n', 'z'], w = [P0.h, P0.n, P0.h * P0.n], n = na(); D.classList.remove('pd'); D.innerHTML = '<div class="os-f">' + w.map(function (x, i) { return '<label style="visibility:hidden">' + n[i] + '<output class="s' + i + '">' + x + '</output></label>' + ['<span>×</span>', '<span>＝</span>', ''][i]; }).join('') + '</div>';
      for (var i = 0; i < 3; i++) { var l = D.querySelectorAll('label')[i], b = $('.ph[data-p=' + y[i] + ']'), a = b.getBoundingClientRect(), c = l.querySelector('output').getBoundingClientRect(), g = document.createElement('div'); hk(y[i], true); if (i === 2) say('ko' + w[2]); cells.forEach(function (e, j) { if (i === 1) kn(e, j + 1, 'b'); else kn(e); e.d.style.filter = i === 0 && j ? 'opacity(.45)' : ''; }); g.className = 'os-go os-sn'; g.textContent = w[i]; g.style.color = ['#c2410c', '#0b57b0', ''][i]; g.style.left = a.left + a.width / 2 + 'px'; g.style.top = a.top + a.height / 2 + 'px'; document.body.appendChild(g); if (g.animate) UG = g.animate([{ left: g.style.left, top: g.style.top }, { left: c.left + c.width / 2 + 'px', top: c.top + c.height * .6 + 'px' }], { duration: 800 / SP, fill: 'forwards', easing: 'ease-in-out' }); if (UG && held()) UG.pause(); await wait(800); if (UG) UG.cancel(); UG = null; g.remove(); l.style.visibility = ''; S('put'); if (i < 2) await Promise.all([say(['fh', 'fn'][i]), wait(1400)]); }
      await wait(300);
    }
    // しきと ぜんぶの数を 自分で入れる。返す物＝{ rev 逆に入れた, e しきを2回まちがえて 数え方の番号を出した }
    function shiki(pre) {
      return new Promise(function (ok) {
        var v = ['', '', ''], cur = 0, fm = 0, km = 0, R = { rev: 0, e: 0 }, t0 = 0, L = na(), ids = ['sik'], bx = function () { return $('.os-f .cur'); }; D.innerHTML = '<div class="os-f"></div>' + PAD; D.classList.add('pd');
        function put() { $('.os-f').innerHTML = v.map(function (x, i) { return '<label>' + L[i] + '<button class="s' + i + (i === cur ? ' cur' : '') + '" data-i="' + i + '" aria-label="' + L[i].replace(/<.*/, '') + '">' + (x || '') + '</button></label>' + ['<span>×</span>', '<span>＝</span>', ''][i]; }).join(''); miru(cur); if (R.e) cells.forEach(function (e, j) { kn(e, cur === 1 ? j + 1 : null, 'b'); }); }   // 番号の札は、いくつ分を入れる時だけ（1つ分を聞いている時に出すと、その数を入れてしまう）
        function out() { R.ng = fm + km; hand(); miru(2); D.onclick = null; ok(R); }
        function dasuE() { if (R.e) return; R.e = 1; iro('h'); iro('n'); }
        D.onclick = function (e) {
          var b = e.target.closest('button'), x; if (!b) return; if (b.dataset.i) { hand(bx, ids); cur = +b.dataset.i; S('tap'); return put(); } if (!(x = b.dataset.n)) return; hand(bx, ids);
          if (x === 'けす') { S('tap'); if (cur === 2) R.nokori = 0; if (!v[cur] && cur) cur--; v[cur] = v[cur].slice(0, -1); return put(); }
          if (x !== 'OK') { S('put'); if (cur < 2) { v[cur] = x; cur = v[cur + 1] && cur < 1 ? cur + 1 : v[1] ? 2 : cur + 1; } else if (R.nokori) { R.nokori = 0; v[2] = x; } else if (v[2].length < 2) v[2] += x; return put(); }
          if (Date.now() - t0 < 400 / SP) return; t0 = Date.now(); if (v.indexOf('') >= 0) { cur = v.indexOf(''); put(); return say('aite'); }
          var a = +v[0], n = +v[1], z = +v[2], h = P0.h, m = P0.n; if (a === h && n === m && z === h * m) { S('get'); D.innerHTML = ''; D.classList.remove('pd'); return out(); }
          res.log.push(['k', P0.k, v.join(',')]); S('tap');
          if (a === h && n === m) {   // しきは合っている：絵を出して（無ければ作って）いっしょに数える
            v[2] = ''; cur = 2; put(); km++; return say(z === h + m ? 'tasu_' + P0.k : 'kazu').then(function () { return kazu(km); });
          }
          fm++; if (a === m && n === h) R.rev = 1; v = ['', '', R.rev && a === m && n === h && z === h * m ? v[2] : '']; R.nokori = !!v[2]; cur = 0; put();   /* 数を逆に入れただけで ぜんぶの数が合っている時は、その数を残す */
          if (fm > 1) { dasuE(); return v[2] ? say('zen', 'qh_' + P0.k) : say('ede', 'qh_' + P0.k); }
          if (a === m && n === h) { hk('n'); iro('n'); return v[2] ? say('zen', 'cn_' + P0.k) : say('cn_' + P0.k); }   // 先に書いてある数を 先に入れた時：その数が何の数かを言う
          hk('h'); hk('n'); say.apply(null, ['mou'].concat(yomu()));
        }; put(); naraberu(); miru(cur); say.apply(null, (pre || []).concat(ids)); hand(bx, ids);
      });
    }
    function naraberu() { seats(P0.n, false); cells.forEach(function (e) { e.F.set(1); e.F.fill(0, P0.h); }); lay(); }
    // 物の上に番号。c＝何番目の お皿、k＝その中の何番目、x＝出す数
    function kj(c, k, x) { var d = cells[c].d, a = d.querySelectorAll('.kzm')[k], e = document.createElement('b'), g = a.getBoundingClientRect(), o = d.getBoundingClientRect(); e.className = 'os-kj'; e.textContent = x; e.style.left = g.left - o.left + g.width / 2 + 'px'; e.style.top = g.top - o.top + g.height / 2 + 'px'; e.style.width = e.style.height = Math.min(34, g.width * .8) + 'px'; e.style.fontSize = Math.min(20, g.width * .46) + 'px'; d.appendChild(e); }
    function kjoff() { W.querySelectorAll('.os-kj').forEach(function (x) { x.remove(); }); }
    // ぜんぶを いっしょに数える：1から通しの番号を、お皿ごとに出す。lv 1＝さいごの お皿は 数えずに きく、2＝さいごの1つだけ残す、3＝全部
    async function kazu(lv) { var n = P0.n, h = P0.h, me = T; kjoff(); cells.forEach(function (e) { kn(e); }); for (var i = 0; i < n; i++) { if (T !== me || dead || !cells[i]) return; var z = i < n - 1 || lv > 2, m = z ? h : lv > 1 ? h - 1 : 0; for (var k = 0; k < m; k++) kj(i, k, h * i + k + 1); if (z) await Promise.all([say('ko' + h * (i + 1)), wait(900)]); else await say('sai'); me = T; } }
    // できあがり：客が来て、1つ分ずつ光る
    async function dekita() { kjoff();
      var n = P0.n; if (cells.length < n) naraberu(); iro('h'); iro('n'); D.classList.remove('pd'); D.innerHTML = '<div class="os-f"><label>' + na()[0] + '<output class="s0">' + P0.h + '</output></label><span>×</span><label>' + na()[1] + '<output class="s1">' + n + '</output></label><span>＝</span><label>' + na()[2] + '<output class="s2">' + P0.h * n + '</output></label><span style="margin-left:.4em;white-space:nowrap">こたえ ' + P0.h * n + 'こ</span></div>'; lay();
      cells.forEach(function (e, i) { if (i < n) { e.m.classList.remove('no'); kao(e, 'joy'); } }); await wait(350);
      var p = say('x_' + P0.k); for (var i = 0; i < n; i++) { for (var k = 0; k < P0.h; k++) kj(i, k, P0.h * i + k + 1); await wait(700); } await p; await wait(250); S('win'); cells.forEach(function (e, i) { if (i < n) e.m.classList.add('ya'); }); await kuku(); await wait(300);
    }
    // しきの順に 九九を言う（本人 2026-12-30「いただきます→さんしじゅーに」。しきが 4×3 なので「しさん じゅうに」）。声に合わせて 4・3・12 が順に大きくなる。P0.ku＝2つ目と 3つ目の数を言い始める時（秒）
    async function kuku() { var l = D.querySelectorAll('.os-f output'), p = say('ku_' + P0.k), ta = 0; for (var i = 0; i < 3; i++) { var s = i ? P0.ku[i - 1] : 0; while (SP === 1 && au.currentTime < s && ta < s * 1000 + 700) { await wait(30); ta += 30; } l.forEach(function (e, j) { e.classList.toggle('ku', i === j); }); if (SP > 1) await wait(300); } await Promise.all([p, wait(1300)]); l.forEach(function (e) { e.classList.add('ku'); }); await wait(700); l.forEach(function (e) { e.classList.remove('ku'); }); }
    function dasu(k, kami) { nav(); D.innerHTML = ''; D.classList.remove('pd'); G.innerHTML = ''; cells = []; Q[k].k = k; mondai(Q[k], kami); }
    async function issho() { dasu('a', true); await ana(); await tsunagu(); await dekita(); res.n++; return true; }
    async function hitori() {
      var l = ['b'].concat(['c', 'd'].sort(function () { return Math.random() - .5; })); l.push(l[1]);   // 絵は どの問題も はじめから全部見えている。b＝①と同じ言い方、c・d＝いくつ分が先に書いてある文
      for (var i = 0; i < 4; i++) {
        dasu(l[i]); var r = await shiki([i ? 'chigau' : 'kondo'].concat(yomu()));
        await dekita(); res.n++; if (!r.ng) { res.solo++; if (i || o.check) return true; }   // 1人で できた＝しきも答えも 1回目で合った問題だけ。まちがえた・数えてもらった問題の後は、別の文で もう1回（いつもは2問め から合格、次の日の確かめ o.check は1問め から）
      }
      return false;
    }
    var P = new Promise(function (ok) { over = ok; }), tome = false;
    NOW = { end: end, hold: function (h) { W.classList.toggle('tome', h); if (UG) UG[h ? 'pause' : 'play'](); if (h) { if (!au.paused) { tome = true; au.pause(); } } else if (tome) { tome = false; var p = au.play(); if (p && p.catch) p.catch(function () {}); } } };
    (async function () {
      while (!dead) {
        var ok = await [issho, hitori][res.at](); if (dead) return;
        if (!ok) { await say('mata'); return end(); }
        res.at++; if (o.onAt) o.onAt(res.at); nav(); if (res.at > 1) { res.clear = true; S('win'); D.innerHTML = '<span style="font-size:64px">🎉</span>'; await say('owa'); await wait(500); return end(); }
      }
    })();
    return P;
  }
  root.Osara = { play: play, load: load, unlock: unlock, pause: pause, stop: stop, Q: Q };
})(window);
