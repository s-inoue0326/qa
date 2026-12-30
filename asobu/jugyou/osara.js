// かけ算の意味の 短い授業「もんだい文から しきへ」（1つ分×いくつ分。約2分）。文章題の文を さいしょから さいごまで 画面に残し、文→くばる→しき→答え とつなぐ。絵の部品は js/kakezu.js（fig・html）を そのまま使う
// 本人 2026-12-30「同じ数を配るのも大切でいい感じですが、そもそもの問題文があったと思います。問題文をベースにお願いします」
// Osara.play({ box, au, koe, dir, at, onAt(次の番号), sound(名前), img(名前) }) → { clear, at, log }
// 2つ：0＝いっしょに（文を聞く→1つ分の数を 文の中で さわる→その数だけ のせる→いくつ分を 文の中で さわる→ならべる→絵を見ながら しきにして 計算） 1＝ひとりで（いくつ分が 先に書いてある文。しきと答えを 自分で入れる。「えで かんがえる」を おしてもよい）
// 決まり：絵を作る順は 文に数が出る順、しきは 1つ分×いくつ分（1つ分＝だいだい、いくつ分＝青）。1回外れたら さわる所を光らせて 先へ進める。答えの数は 文にも案内にも出さない。ベル・OKを押すまで合否を出さない。聞き方は ゲームの「順番に聞く」（quiz.js の kzSteps）と そろえる
//   適当に押しても終わらない：1 で 2つの数を 逆に入れたら、直せても 別の文で もう1回（順番は2通りしか無いため）。しきの まちがい2回で 絵を いっしょに作り、別の文で もう1回。計算だけの まちがいは、絵で いっしょに数える（さいごの数は 3回目まで 言わない）。3回つづいたら「つづきは とっておくね」（at は そのまま）
//   責めない：赤い×・ゆれ・大きい音は無し。いまの数が 文の どの数なのかを言って、のせた物は そのまま残す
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
    + '.os-e{position:absolute;inset:0;margin:auto;width:min(300px,80%);height:min(200px,92%);border:4px dashed #8a6a3a!important;border-radius:20px;background:rgba(255,248,230,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:22px!important;box-shadow:none}.os-e .kzh{margin:0;width:110px}.os-hd{position:absolute;z-index:5;font-size:54px;pointer-events:none;line-height:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))}'
    + '@media(max-width:480px){.os{padding:6px 8px 12px}.os-y{grid-template-columns:repeat(4,minmax(0,58px))}.os-q{gap:8px;padding:6px 8px}.os-d{gap:8px;padding:8px;height:146px}.os-b{padding:6px 12px;font-size:20px}}'
    + '@media(max-width:480px) and (max-height:700px){.os{gap:5px;padding:5px 7px 8px}.os-x{min-height:44px;font-size:17px;padding:2px 12px}.os-n b{font-size:26px}.os-q{padding:4px 7px}.os-r{font-size:20px;padding:2px 7px}.os-t p{font-size:17px;line-height:1.25}.os .ask .ph{padding:9px 5px;margin:0 2px}.os-s{font-size:15px;line-height:1.25;margin-top:2px;padding-top:2px}.os-d{height:112px;padding:5px}.os-y{grid-template-columns:repeat(4,minmax(0,48px))}.os-y.pl{grid-template-columns:minmax(0,92px)}.os-d.pd{gap:4px}.os .os-np button{height:45px}.os .os-f button,.os-f output{height:40px;font-size:26px}.os-f>span{padding-bottom:7px;font-size:26px}.os-f label{font-size:12px}.os-e .kzh{width:76px}.os-e{font-size:19px!important}}'
    + '@media(max-height:480px) and (orientation:landscape){.os{display:grid;grid-template:auto auto minmax(0,1fr)/minmax(0,1fr) 43%;gap:6px 10px;padding:6px 10px}.os-h{grid-area:1/2}.os-q{grid-area:2/2;padding:4px 8px;gap:8px}.os-g{grid-area:1/1/4/2}.os-d{grid-area:3/2;height:auto;padding:6px 8px}.os-y{grid-template-columns:repeat(4,minmax(0,50px))}.os-y.pl{grid-template-columns:minmax(0,96px)}.os-t p{font-size:16px;line-height:1.25}.os .ask .ph{padding:9px 6px}.os-s{font-size:15px;margin-top:2px;padding-top:2px}.os-r{font-size:20px;padding:2px 8px}.os-f{font-size:24px;gap:5px}.os .os-f button,.os-f output{height:40px;min-width:48px;font-size:25px}.os-f>span{padding-bottom:8px}.os-f label{font-size:12px}.os-d.pd{padding:4px 6px;gap:4px}.os-np{gap:4px;grid-template-columns:repeat(6,minmax(44px,1fr))}.os .os-np button{height:44px;font-size:22px}.os .os-np .c{font-size:14px}.os-e{font-size:18px!important}.os-x{min-height:44px;font-size:17px}.os-b{font-size:18px;padding:4px 12px}}';
  var SAY = {}, AU = {}, BL = {}, LU = '', GO = null, MU = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  // 文：[h:…]＝1つ分の数、[n:…]＝いくつ分の数、[z:…]＝きかれている所。｜＝声の切れ目
  var KID = ['k022', 'k001', 'k061', 'k025', 'k006', 'k099'], Q = {
    a: { ireru: 'さら', mono: 'クッキー', img: 'cookie', h: 4, n: 3, u: 'ma', t: '1さらに クッキーが [h:4こずつ] のって\u00a0います。｜おさらは [n:3まい] あります。｜クッキーは ぜんぶで [z:何こ] ありますか。' },
    b: { ireru: 'はこ', mono: 'みかん', img: 'mikan', h: 5, n: 3, u: 'tu', t: 'はこが [n:3つ] あります。｜どの はこにも、みかんが [h:5こ] 入って\u00a0います。｜みかんは ぜんぶで [z:何こ] ありますか。' },
    c: { ireru: 'ふくろ', mono: 'あめ', img: 'ame', h: 2, n: 4, u: 'tu', t: 'ふくろが [n:4つ] あります。｜どの ふくろにも、あめが [h:2こ] 入って\u00a0います。｜あめは ぜんぶで [z:何こ] ありますか。' },
    d: { ireru: 'さら', mono: 'いちご', img: 'ichigo', h: 4, n: 5, u: 'ma', t: 'おさらが [n:5まい] あります。｜どの おさらにも、いちごが [h:4こ] のって\u00a0います。｜いちごは ぜんぶで [z:何こ] ありますか。' } };
  function kz(q, n) { return { ireru: q.ireru, mono: q.mono, hitotsu: q.h, ikutsu: n, tani: 'こ', kazoe: '', kiku: 'zenbu' }; }
  // 文と声。o.koe＝1つの紙にまとめた見本の時（{say, mp3}）
  function load(o) {
    if (GO) return GO; var u = function (n) { return fetch((o.dir || '') + n + (o.v || '')).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r; }); };
    GO = (o.koe ? Promise.resolve(o.koe) : u('osa.json').then(function (r) { return r.json(); })).then(function (a) {
      return Promise.all(a.say.map(function (x) { SAY[x[0]] = x[1]; return (a.mp3 ? Promise.resolve(new Blob([Uint8Array.from(atob(a.mp3[x[0]]), function (c) { return c.charCodeAt(0); })], { type: 'audio/mpeg' })) : u('koe/osa/' + x[0] + '.mp3').then(function (r) { return r.blob(); }).then(function (b) { return new Blob([b], { type: 'audio/mpeg' }); })).then(function (b) { BL[x[0]] = b; AU[x[0]] = URL.createObjectURL(b); }).catch(function (e) { console.error(e); }); }));
    }); GO.catch(function () { GO = null; }); return GO;
  }
  function unlock(a) { a.src = MU; var p = a.play(); if (p && p.catch) p.catch(function () {}); }

  function play(o) {
    var res = { clear: false, at: Math.min(1, o.at || 0), log: [] }, dead = false, over, au = o.au || new Audio(), box = o.box, S = o.sound || function () {}, img = o.img || function (n) { return '../img/' + n + '.webp'; }, T = 0, last = [], cells = [], G, D, idle = 0, SP = root.OSSP || 1;
    if (!document.getElementById('oscss')) { var c = document.createElement('style'); c.id = 'oscss'; c.textContent = CSS; document.head.appendChild(c); } Kakezu.css();
    box.innerHTML = '<div class="os novb noic noruby"><div class="os-h"><button class="os-x">✕ やめる</button><div class="os-n" role="img" aria-label="あと いくつか"></div></div><div class="os-q"><button class="os-r" aria-label="もう1かい きく">🔊</button><div class="os-t"><p></p><div class="os-s" aria-live="polite"></div></div></div><div class="os-g"></div><div class="os-d"></div></div>';
    var W = box.firstChild; W.style.backgroundImage = 'url(' + img('bg/okashi_n') + ')'; G = $('.os-g'); D = $('.os-d'); var P0 = null;   // P0＝いまの問題
    $('.os-x').onclick = function () { end(); }; $('.os-r').onclick = function () { if (last.length) say.apply(null, last); }; var ro = root.ResizeObserver ? new ResizeObserver(lay) : null; if (ro) ro.observe(G);   /* 下の箱の高さが変わっても、客の並びを合わせる */
    function $(s) { return W.querySelector(s); }
    function end() { if (dead) return; dead = true; T++; au.pause(); clearTimeout(idle); if (ro) ro.disconnect(); document.querySelectorAll('.os-go').forEach(function (e) { e.remove(); }); box.innerHTML = ''; over(res); }
    function wait(ms) { return new Promise(function (ok) { setTimeout(function () { if (!dead) ok(); }, ms / SP); }); }
    function paint(t) { return t.replace(/(^(?=\dこ。 )|いま )(\d)こ。/, '$1<b class="kz1">$2こ</b>。').replace(/ぜんぶ (?=\d)/, 'ぜんぶ\u00a0').replace(/ だね/, '\u00a0だね').replace(/(\d)こずつ/g, '<b class="kz1">$1こずつ</b>').replace(/(\d)(まい|つ)/g, '<b class="kz2">$1$2</b>').replace(/(\d) × (\d)/g, '<i><b class="kz1">$1</b> × <b class="kz2">$2</b></i>'); }
    // 声をつなげて言う。画面の文も同じ（問題の文を読む時は、読んでいる所を黄色にし、下の案内は消す）。新しい声が来たら前の声は止まる。言い終わったら解ける（声が出ない端末でも、文の長さだけ待って進む）
    async function say() {
      var l = [].slice.call(arguments), t = ++T; last = l; $('.os-s').innerHTML = paint(l.filter(function (x) { return !/^p\w_/.test(x); }).map(function (x, i, m) { return (SAY[x] || '') + (m[i - 1] === 'ima' && /^(ma|tu)/.test(x) ? '。' : ''); }).join(' ')); yomi();
      if (SP > 1) { for (var i = 0; i < l.length; i++) { yomi(l[i]); await new Promise(function (ok) { setTimeout(ok, 30); }); if (t !== T || dead) return; } return yomi(); }
      // つづけて言う声は 1つの音にまとめて鳴らす（1つずつ鳴らすと、読みこみの分だけ とぎれる。mp3 は 48kbps の一定・頭の情報なしで作ってある＝大きさから長さが分かる）
      var bs = l.map(function (x) { return BL[x]; }).filter(Boolean), at = 0, ed = l.map(function (x) { return (at += BL[x] ? BL[x].size / 6000 : 0); }), n = -1, tm; if (LU) URL.revokeObjectURL(LU); LU = URL.createObjectURL(new Blob(bs, { type: 'audio/mpeg' }));
      await new Promise(function (ok) { var t0 = Date.now(); tm = setInterval(function () { if (t !== T || dead) return clearInterval(tm); for (var i = 0; i < l.length - 1 && au.currentTime > ed[i] - .05;) i++; if (i !== n) yomi(l[n = i]); if (Date.now() - t0 > at * 1000 + 1500) f(); }, 60); function f() { clearInterval(tm); ok(); } au.onended = f; au.src = LU; var p = au.play(); if (p && p.catch) p.catch(function () {}); }); if (t !== T || dead) return; yomi();
    }
    function yomi(x) { var m = /^p\w_(\d)/.exec(x || ''); [].forEach.call(W.querySelectorAll('.os-t p>span'), function (e, i) { e.classList.toggle('yo', !!m && i === m[1] - 1); }); if (m) [].forEach.call(W.querySelectorAll('.os-k'), function (e, i) { e.classList.toggle('on', i === m[1] - 1); }); }
    // さわっている間の短い数え声（文は変えない・いまの案内も消さない）
    function kazoe(n) { T++; if (SP > 1 || !AU[n]) return; au.onended = null; au.src = AU[n]; var p = au.play(); if (p && p.catch) p.catch(function () {}); }
    function nav() { $('.os-n').innerHTML = [0, 1].map(function (i) { return '<b class="' + (i < res.at ? 'on' : i === res.at ? 'now' : '') + '">★</b>'; }).join(''); }
    // 問題の文を出す。さわる所は、聞いている時だけ 点線の箱になる
    function mondai(q) { P0 = q; $('.os-t p').innerHTML = q.t.split('｜').map(function (x) { return '<span>' + x.replace(/\[(\w):([^\]]+)\]/g, '<button class="ph" data-p="$1" tabindex="-1">$2</button>') + '</span>'; }).join(' '); }
    function iro(k) { $('.ph[data-p=' + k + ']').classList.add(k === 'h' ? 'f1' : 'f2'); }
    function hk(k) { var b = $('.ph[data-p=' + k + ']'); b.classList.add('hk'); setTimeout(function () { b.classList.remove('hk'); }, 3500 / SP); }
    // 音が無くても分かるように：文の1つずつに 絵の札をつける（だいだい＝1つ分、青＝いくつ分、茶＝ぜんぶ）。まだ分からない数は「？」。物の数は 絵からは分からない
    function ic(k) {
      var d = { 'さら': 'sara', 'はこ': 'hako', 'ふくろ': 'fukuro' }[P0.ireru], m = 'kakezu/' + P0.img, v = 'kakezu/' + d, f = function (n, l, t, w) { return '<img alt="" src="' + img(n) + '" style="left:' + l + '%;top:' + t + '%;width:' + w + '%;height:' + w + '%">'; };
      return '<span class="os-ic">' + (k === 'h' ? (d === 'sara' ? f(v, 5, 12, 90) + f(m, 32, 22, 38) : f(m, 32, 0, 42) + f(v, 12, 24, 76)) : k === 'n' ? f(v, 0, 0, 58) + f(v, 20, 18, 58) + f(v, 40, 36, 58) : f(m, 4, 38, 48) + f(m, 46, 40, 48) + f(m, 25, 6, 48)) + '</span>';
    }
    function fuda() { D.innerHTML = '<div class="os-ks">' + (P0.t.indexOf('[h') < P0.t.indexOf('[n') ? 'hnz' : 'nhz').split('').map(function (k) { return '<div class="os-k k' + 'hnz'.indexOf(k) + '" data-k="' + k + '">' + ic(k) + '<b>？</b></div>'; }).join('') + '</div>'; ['h', 'n'].forEach(function (k) { if ($('.ph[data-p=' + k + ']').className.indexOf('f') > 0) ireK(k); }); }
    function ireK(k) { var c = $('.os-k[data-k=' + k + ']'); if (!c) return; c.querySelector('b').textContent = $('.ph[data-p=' + k + ']').textContent.replace('ずつ', ''); c.classList.remove('q', 'pu'); void c.offsetWidth; c.classList.add('aru', 'pu'); }
    // 数えた数を、その場所の上に出す（声と同じ数）。c＝''（1つ分）・b（いくつ分）・t（ぜんぶ）・q（？）
    function kn(e, t, c) { var b = e.d.querySelector('.os-kn'); if (b) b.remove(); if (t == null) return; b = document.createElement('b'); b.className = 'os-kn ' + (c || ''); b.textContent = t; e.d.appendChild(b); }
    function yomu() { var k = P0.k; return ['p' + k + '_1', 'p' + k + '_2', 'p' + k + '_3']; }
    // 文の中の 数を さわって答える。ちがう所なら、その数が何の数かを言って もう一度。返す物＝まちがえた回数
    // 文を読んでいる とちゅうでも さわってよい（pre＝先に読む文）
    function sagasu(k, pre) {
      return new Promise(function (ok) {
        var ng = 0, p = $('.os-t p'), t0 = Date.now(), ids = ['q' + k + '_' + P0.k].concat(k === 'h' && !res.at ? ['sawa'] : []); p.classList.add('ask'); fuda(); var c = $('.os-k[data-k=' + k + ']'), aru = 0; function te() { W.querySelectorAll('.os-k').forEach(function (x) { x.classList.toggle('on', x === c); }); c.classList.add('q'); p.classList.add('pi'); if (ng) hand(c, $('.ph.ko'), null, 900); else hand(p, null, ids, 9000); } if (pre) { var T1 = say.apply(null, pre); T1.then(function () { if (p.classList.contains('ask') && !ng && !aru) { say.apply(null, ids); te(); } }); } else { say.apply(null, ids); te(); }
        p.onclick = function (e) { var b = e.target.closest('.ph'); if (!b || Date.now() - t0 < 500 / SP) return; t0 = Date.now(); var v = b.dataset.p; if (v === k) { hand(); S('get'); p.onclick = null; p.classList.remove('ask', 'pi', 'one'); b.classList.remove('ko'); aru = 1; iro(k); ireK(k); say('f' + k); return wait(1700).then(function () { ok(ng); }); } ng++; res.log.push(['s' + k, P0.k, v]); S('tap'); hk(v); if (v !== 'z') ireK(v); p.classList.add('one'); b = $('.ph[data-p=' + k + ']'); b.classList.add('ko'); say(v === 'z' ? 'kik' : 'c' + v + '_' + P0.k, ids[0]); te(); };
      });
    }

    // ---- 客と おさらの場所 ----
    function lay() { var w = G.clientWidth, h = G.clientHeight - 14, n = cells.length, m = cells.filter(function (e) { return e.F.n; }).length || n, r = { s: 0, c: 1 }, g = 8; if (!n) return; for (var c = 1; c <= n; c++) { if (n === 4 && c === 3) continue; var q = Math.ceil(n / c), s = Math.min((w - (c - 1) * g) / c, (h - (q - 1) * g) / q / 1.5, 320); if (s >= r.s) r = { s: s, c: c }; } var C = m === 4 && r.c === 3 ? 2 : Math.min(r.c, m), q2 = Math.ceil(m / C), H = r.s * 1.5; cells.forEach(function (e, i) { e.d.style.visibility = i < m ? '' : 'hidden'; e.d.style.width = r.s + 'px'; e.d.style.height = H + 'px'; e.d.style.left = (w - C * r.s - (C - 1) * g) / 2 + i % C * (r.s + g) + 'px'; e.d.style.top = 7 + Math.max(0, (h - q2 * H - (q2 - 1) * g) / 2) + Math.floor(i / C) * (H + g) + 'px'; e.F.fit(); }); }
    function seats(n, show) {
      G.innerHTML = ''; cells = []; var k0 = Math.floor(Math.random() * KID.length);
      for (var i = 0; i < n; i++) (function (i) { var d = document.createElement('div'), e = { d: d, k: KID[(k0 + i) % KID.length] }; d.className = 'os-c' + (P0.ireru === 'ふくろ' ? ' fk' : ''); d.innerHTML = '<div class="os-i' + (show ? '' : ' no') + '"><img alt="" src="' + img('kid/' + e.k + '_1_idle') + '"></div><div class="os-p"></div>'; G.appendChild(d); e.m = d.firstChild; new Image().src = img('kid/' + e.k + '_1_joy'); e.F = Kakezu.fig(d.lastChild, kz(P0, 1), { max: 1, n: 0, fill: 0, tap: function () { if (e.tap) e.tap(); } }); cells.push(e); })(i); lay();
    }
    function kao(e, f) { var m = e.m.firstChild; m.src = img('kid/' + e.k + '_1_' + f); m.style.cssText = f === 'joy' ? 'width:266%;left:-83%;bottom:-11%' : ''; }
    // 山から つまむ・おす。f が true を返したら 置けた
    function tane(b, f) {
      var id = null, g, x0, y0; function mv(e) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; } function drop() { id = null; if (g) g.remove(); g = null; b.classList.remove('up'); }
      b.addEventListener('pointerdown', function (e) { if (id !== null || b.style.visibility) return; e.preventDefault(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; try { b.setPointerCapture(id); } catch (z) {} g = document.createElement('div'); g.className = 'os-go'; g.innerHTML = b.innerHTML; g.style.width = b.clientWidth * 1.2 + 'px'; document.body.appendChild(g); mv(e); b.classList.add('up'); hand(); });
      b.addEventListener('pointermove', function (e) { if (e.pointerId === id && g) mv(e); });
      b.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; var r = G.getBoundingClientRect(), t = Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < 14; drop(); if (t || e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 10) f(b); });
      b.addEventListener('pointercancel', drop); b.addEventListener('click', function (e) { if (e.detail === 0) f(b); });
    }
    // しばらく さわらない時：手の絵が 山→おさらへ動いて見せ、案内をもう一度
    function hand(from, to, ids, ms) {   // to が無い時は、声だけ もう一度
      clearTimeout(idle); var h = $('.os-hd'); if (h) h.remove(); if (!from) return;
      idle = setTimeout(function () { if (dead || !from.isConnected) return; if (!to) { say.apply(null, ids); return hand(from, to, ids, 12000); } var a = W.getBoundingClientRect(), p = from.getBoundingClientRect(), q = (typeof to === 'function' ? to() : to).getBoundingClientRect(), e = document.createElement('div'); e.className = 'os-hd'; e.textContent = '👆'; W.appendChild(e); var X = function (r) { return r.left - a.left + r.width / 2 - 20 + 'px'; }, Y = function (r) { return r.top - a.top + r.height * .55 + 'px'; }; e.style.left = X(p); e.style.top = Y(p); if (e.animate) e.animate([{ left: X(p), top: Y(p) }, { left: X(p), top: Y(p), offset: .25 }, { left: X(q), top: Y(q), offset: .85 }, { left: X(q), top: Y(q) }], { duration: 1700, iterations: 3 }).onfinish = function () { hand(from, to, ids, 7000); }; if (ids) say.apply(null, ids); }, (ms || 9000) / SP);
    }
    // 1つでも のせたら、少し待って「できたら ベルを おしてね」。数が合ったかは 言わない（うすい絵に そろえた時だけ すぐ言う）
    function bel(ms) { hand(); if (ms) idle = setTimeout(function () { if (!dead) say('bell'); }, ms / SP); }
    function bell(f) { var b = document.createElement('button'), t0 = Date.now(); b.className = 'os-b'; b.innerHTML = '<span>🔔</span>できた'; b.onclick = function () { if (Date.now() - t0 < 500 / SP) return; t0 = Date.now(); hand(); f(); }; D.appendChild(b); return b; }

    // ① 1つ分を作る。返す物＝まちがえた回数。us＝はじめての所：手の絵を早めに出す
    function hitotsu(ids, us) {
      var h = P0.h;
      return new Promise(function (ok) {
        D.innerHTML = ''; var e = cells[0], k = 0, ng = 0, off = [], ghost = false, y = document.createElement('div'), b; y.className = 'os-y'; D.appendChild(y); e.F.set(1);
        e.tap = function () { if (!k) return; off.pop().style.visibility = ''; k--; S('tap'); put(); };
        for (var i = 0; i < 8; i++) { var s = document.createElement('button'); s.className = 'os-a'; s.setAttribute('aria-label', P0.mono); s.innerHTML = '<img alt="" draggable="false" src="' + img('kakezu/' + P0.img) + '">'; y.appendChild(s); tane(s, function (s) { if (k > 7 || s.style.visibility) return; s.style.visibility = 'hidden'; off.push(s); k++; S('put'); put(); kazoe('ko' + k); }); }
        // うすい絵：足りない分は うすく、多い分は そのまま。並び方は できあがりの形に そろう
        function put() { e.F.fill(0, ghost ? Math.max(k, h) : k); kn(e, k ? k + 'こ' : null); if (ghost) e.d.querySelectorAll('.kzm').forEach(function (m, i) { m.classList.toggle('gh', i >= k); m.classList.toggle('om', i >= h); }); b.classList.toggle('lit', k > 0); if (k) bel(!ghost ? 4500 : k === h ? 700 : 0); else hand(y.querySelector('.os-a:not([style*=hidden])') || y, e.d, ids); }
        b = bell(function () {
          if (k === h) { S('get'); e.tap = null; kn(e); D.innerHTML = ''; return ok(ng); }
          ng++; res.log.push(['h', h, k]); S('tap'); e.m.classList.add('ha'); setTimeout(function () { e.m.classList.remove('ha'); }, 1300); if (ng > 1) ghost = true; put();
          if (!k) say('mada', 'no_' + P0.k); else if (ng > 1) say(k > h ? 'ooi' : 'usui'); else { hk('h'); say('ima', 'ko' + k, 'ni' + h); }
        }); put(); say.apply(null, ids); hand(y.firstChild, e.d, us ? null : ids, us ? 2600 : 6500);
      });
    }
    // ② 同じ おさらを ならべる。きまった場所はなく、左から順に出る。さいごの おさらを さわると へる
    function ikutsu(ids, us, h0) {   // h0＝中の物の数（0＝入れ物だけ ならべる）
      var h = h0 == null ? P0.h : h0, n = P0.n, U = P0.u;
      return new Promise(function (ok) {
        D.innerHTML = ''; var k = 1, ng = 0, ghost = false, y = document.createElement('div'), b, s; y.className = 'os-y pl'; D.appendChild(y);
        cells.forEach(function (e, i) { e.tap = function () { if (i !== k - 1 || k < 2) return; k--; S('tap'); put(); }; });
        for (var j = 0; j < 1; j++) {   // 山は1つだけ（数えられると、山を ぜんぶ出してしまう）
          var t = document.createElement('button'); t.className = 'os-a'; t.setAttribute('aria-label', P0.ireru); t.innerHTML = Kakezu.html(kz(P0, 1), { max: 128 }); if (!h) t.querySelectorAll('.kzi').forEach(function (x) { x.remove(); }); y.appendChild(t); tane(t, function () { if (k >= cells.length) return; k++; S('put'); put(); kazoe(U + k); }); s = s || t; }   // 山のおさらは へらない
        function put() { cells.forEach(function (e, i) { var on = i < k, g = ghost && i < n && !on; e.F.set(on || g ? 1 : 0); if (on || g) e.F.fill(0, h); kn(e, on ? i + 1 : null, 'b'); e.d.classList.toggle('us', !!g); e.d.classList.toggle('ov', ghost && on && i >= n); }); lay(); b.classList.toggle('lit', k > 1); if (k > 1) bel(!ghost ? 4500 : k === n ? 700 : 0); else hand(s, cells[1].d, ids); }
        b = bell(function () {
          if (k === n) { S('get'); cells.forEach(function (e) { e.tap = null; kn(e); }); D.innerHTML = ''; return ok(ng); }
          ng++; res.log.push(['i', n, k]); S('tap'); cells.forEach(function (e, i) { if (i >= k && i < n) { e.m.classList.add('ha'); setTimeout(function () { e.m.classList.remove('ha'); }, 1300); } }); if (ng > 1) ghost = true; put();
          if (ng > 1) say(k > n ? 'ooi' : 'usui'); else { hk('n'); say('ima', U + k, 'nn_' + P0.k); }
        }); put(); say.apply(null, ids); hand(s, cells[1].d, us ? null : ids, us ? 4200 : 6500);
      });
    }
    // 絵を いっしょに作る：文の中で 1つ分を さわる→その数だけ のせる→いくつ分を さわる→同じ物を ならべる
    // 絵を作る順は、文に数が出てくる順と同じ（「はこが 3つ」が先の文で 中の物から始めると、3を中の物の数と取りちがえる。絵のヒントの担当からの指摘 12-30）
    async function tsukuru(us, pre) {
      if (P0.t.indexOf('[n') < P0.t.indexOf('[h')) {
        D.classList.remove('pd'); G.innerHTML = ''; cells = []; seats(6, false); cells[0].F.set(1); lay(); await sagasu('n', pre); await ikutsu(['na_' + P0.k], us, 0); cells.splice(P0.n).forEach(function (e) { e.F.off(); e.d.remove(); }); lay(); await wait(200);
        await sagasu('h'); await hitotsu(['ko' + P0.h, 'no_' + P0.k], us); for (var i = 1; i < P0.n; i++) { await wait(320); S('put'); cells[i].F.fill(0, P0.h); } return wait(400);
      }
      D.classList.remove('pd'); G.innerHTML = ''; cells = []; seats(1, false); cells[0].F.set(1); await sagasu('h', pre); await hitotsu(['ko' + P0.h, 'no_' + P0.k], us); await wait(200);
      await sagasu('n'); seats(6, false); cells[0].F.set(1); cells[0].F.fill(0, P0.h); await ikutsu(['na_' + P0.k], us); cells.splice(P0.n).forEach(function (e) { e.F.off(); e.d.remove(); }); lay();
    }
    // しきと ぜんぶの数を 自分で入れる。esc＝絵が まだ無い（「えで かんがえる」を出す）。返す物＝{ rev 逆に入れた, e 絵へ（1＝しきの まちがい2回、2＝自分で おした） }
    function shiki(esc, pre) {
      return new Promise(function (ok) {
        var v = ['', '', ''], cur = 0, fm = 0, km = 0, R = { rev: 0, e: 0 }, t0 = 0, L = ['1つ分', 'いくつ分', 'ぜんぶ'], ids = ['sik'], bx = function () { return $('.os-f .cur') || D; }, bun = $('.os-t p'); D.innerHTML = '<div class="os-f"></div><div class="os-np">' + ['1', '2', '3', '4', '5', 'けす', '6', '7', '8', '9', '0', 'OK'].map(function (x) { return '<button class="' + (x === 'OK' ? 'k' : x === 'けす' ? 'c' : '') + '" data-n="' + x + '">' + x + '</button>'; }).join('') + '</div>'; D.classList.add('pd');
        function put() { $('.os-f').innerHTML = v.map(function (x, i) { return '<label>' + L[i] + '<button class="s' + i + (i === cur ? ' cur' : '') + '" data-i="' + i + '" aria-label="' + L[i] + '">' + (x || ic('hnz'[i])) + '</button></label>' + ['<span>×</span>', '<span>＝</span>', ''][i]; }).join(''); }
        function out(e) { R.e = e; hand(); D.onclick = null; ok(R); }
        D.onclick = function (e) {
          var b = e.target.closest('button'), x; if (!b) return; if (b.dataset.i) { hand(bun, bx, ids, 12000); cur = +b.dataset.i; S('tap'); return put(); } if (!(x = b.dataset.n)) return; hand(bun, bx, ids, 12000);
          if (x === 'けす') { S('tap'); if (!v[cur] && cur) cur--; v[cur] = v[cur].slice(0, -1); return put(); }
          if (x !== 'OK') { S('put'); if (cur < 2) { v[cur] = x; cur = v[cur + 1] && cur < 1 ? cur + 1 : v[1] ? 2 : cur + 1; } else if (v[2].length < 2) v[2] += x; return put(); }
          if (Date.now() - t0 < 400 / SP) return; t0 = Date.now(); if (v.indexOf('') >= 0) { cur = v.indexOf(''); put(); return say('aite'); }
          var a = +v[0], n = +v[1], z = +v[2], h = P0.h, m = P0.n; if (a === h && n === m && z === h * m) { S('get'); D.innerHTML = ''; D.classList.remove('pd'); return out(0); }
          res.log.push(['k', P0.k, v.join(',')]); S('tap');
          if (a === h && n === m) {   // しきは合っている：絵を出して（無ければ作って）いっしょに数える
            v[2] = ''; cur = 2; put(); if (!cells.length) naraberu(); km++; return say(z === h + m ? 'tasu_' + P0.k : 'kazu').then(function () { return kazu(km > 2); });
          }
          fm++; if (a === m && n === h) R.rev = 1; if (esc && fm > 1) return out(1); v = ['', '', '']; cur = 0; put();
          if (a === m && n === h) { hk('n'); iro('n'); return say('cn_' + P0.k); }   // 先に書いてある数を 先に入れた時：その数が何の数かを言う
          hk('h'); hk('n'); say.apply(null, ['mou'].concat(yomu()));
        }; if (esc) { G.innerHTML = '<button class="os-e">' + Kakezu.html(kz(P0, 1), { max: 110 }).replace(/<span class="kzi">.*?<\/span>/, '') + 'えで かんがえる</button>'; cells = []; $('.os-e').onclick = function () { S('tap'); res.log.push(['e', P0.k]); out(2); }; } put(); say.apply(null, (pre || []).concat(ids)); hand(bun, bx, ids, 12000);
      });
    }
    function naraberu() { seats(P0.n, false); cells.forEach(function (e) { e.F.set(1); e.F.fill(0, P0.h); }); lay(); }
    // 1つ分ずつ 光らせて いっしょに数える。さいごの1つは 言わずに きく（all＝3回目からは言う）
    async function kazu(all) { var n = P0.n, me = T; for (var i = 0; i < n; i++) { if (T !== me || dead || !cells[i]) return; cells[i].d.classList.add('hi'); kn(cells[i], i < n - 1 || all ? P0.h * (i + 1) : '？', i < n - 1 || all ? 't' : 'q'); if (i < n - 1 || all) await Promise.all([say('ko' + P0.h * (i + 1)), wait(800)]); else await say('sai'); if (cells[i]) cells[i].d.classList.remove('hi'); me = T; } }
    // できあがり：客が来て、1つ分ずつ光る
    async function dekita() {
      var n = P0.n; if (cells.length < n) naraberu(); iro('h'); iro('n'); D.classList.remove('pd'); D.innerHTML = '<div class="os-f"><output class="s0">' + P0.h + '</output><span>×</span><output class="s1">' + n + '</output><span>＝</span><output class="s2">' + P0.h * n + '</output><span style="margin-left:.4em;white-space:nowrap">こたえ ' + P0.h * n + 'こ</span></div>';
      cells.forEach(function (e, i) { if (i < n) { e.m.classList.remove('no'); kao(e, 'joy'); } }); await wait(350);
      var p = say('x_' + P0.k); for (var i = 0; i < n; i++) { cells[i].d.classList.add('hi'); kn(cells[i], P0.h * (i + 1), 't'); await wait(700); cells[i].d.classList.remove('hi'); } await p; await wait(250); S('win'); cells.forEach(function (e, i) { if (i < n) e.m.classList.add('ya'); }); await say('kue'); await wait(300);
    }
    function dasu(k) { nav(); D.innerHTML = ''; D.classList.remove('pd'); G.innerHTML = ''; cells = []; Q[k].k = k; mondai(Q[k]); }
    async function issho() { dasu('a'); await tsukuru(true, yomu()); await shiki(false); await dekita(); return true; }
    async function hitori() {
      var l = ['b'].concat(['c', 'd'].sort(function () { return Math.random() - .5; }));
      for (var i = 0; i < 3; i++) {
        dasu(l[i]); var r = await shiki(true, [i ? 'chigau' : 'kondo'].concat(yomu())), r2 = { rev: 0 }; if (r.e) { D.innerHTML = ''; D.onclick = null; if (r.e === 1) await say('ede'); await tsukuru(false); r2 = await shiki(false); }
        await dekita(); if (r.e !== 1 && !r.rev && !r2.rev) return true;   // 数を逆に入れた・しきを2回まちがえた時は、別の文で もう1回。自分から「えで かんがえる」を選ぶのは 自分の力
      }
      return false;
    }
    var P = new Promise(function (ok) { over = ok; });
    (async function () {
      while (!dead) {
        var ok = await [issho, hitori][res.at](); if (dead) return;
        if (!ok) { await say('mata'); return end(); }
        res.at++; if (o.onAt) o.onAt(res.at); nav(); if (res.at > 1) { res.clear = true; S('win'); D.innerHTML = '<span style="font-size:64px">🎉</span>'; await say('owa'); await wait(500); return end(); }
      }
    })();
    return P;
  }
  root.Osara = { play: play, load: load, unlock: unlock, Q: Q };
})(window);
