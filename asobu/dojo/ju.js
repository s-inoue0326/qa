// 10の どうじょう：「10から ひく」を、さわる → 見る → ふた → 数だけ の順に、絵を少しずつ減らして育てる（本人 2026-12-30「そのレベルから育てていく」）
// 決まり（README「10の どうじょう」）
//  ・指はいつでも使ってよい。まちがい・ヒントは1つ前の見え方へもどるだけ。へる物も時間せいげんも無い
//  ・答えは先に言わない。助けの後も自分で入れる。答えた後だけ「8と 2で 10。だから 10−8＝2」とつなぐ
//  ・1日10問まで（はじめの「8と いくつで 10？」も入れて）。数だけの5問が1人でできたら その日は合格、別の日にもう1回で 次の かいだん
//  ・合格2回の後は、3日後と2週間後に「数だけ」を3問（mode:'check'）
//  ・箱は木の色で、いつも「10」の札（青い箱は かけ算の「1つ分」）。名前は全部 juj- で始める（ゲームのCSSとぶつからないように）
// Ju.play({ box, dir, v, mode（'all'｜'check'）, at（途中の形）, max（きょう あと何問）, kai（前に合格した日の数）, me, sound(名前), dekita（きょう「数だけ」で もうできた数）, save(途中の形, { n, lv, solo })＝1問が合った瞬間に1回だけ, kotae(1回答えるごとの記録), out(f)＝外から終わる時の「ここまで」を返す関数 }) → { clear, solo, help, log, stop }
// Ju.tasuke({ …, a, b }) → 筆算の一の位（くり下がり）で止まった時の小さい部品。{ ok, log, stop }。使えるのは Ju.can(a, b) の時だけ
// Ju.home({ …, kai, kyou（きょうの分は終わり）, due（確かめの日）, ta:[a, b]（前に止まった式）}) → 'ju' | 'ch' | 'ta' | 0
// Ju.open()＝入る時に1回、Ju.close()＝急に閉じる時の後始末、Ju.pause(理由の名前, 止めるか)＝声・手助けの待ちを止める（全部の理由がはずれたら動く）。形は dojo.js と同じ
(function (root) {
  'use strict';
  var C = { MAX: 10, WAIT: 15000, AUTO: 45000, KAZU: 5, CHECK: 3 };
  // その日の問題。lv＝見え方（1さわる 2見る 3ふた 4数だけ、0＝「8と いくつで 10」）。となりに同じ数・同じ答えを置かない
  // done＝きょう「数だけ」で もう1人でできた数（やめて入り直しても引きつぐ）。残りの分だけ出す
  C.list = function (at, rnd, done) {
    rnd = rnd || Math.random; done = done || []; var mix = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    var k = mix([8, 7, 6, 4, 3, 9, 2].filter(function (n) { return done.indexOf(n) < 0; })).slice(0, Math.max(1, C.KAZU - done.length)); if (k.indexOf(8) < 0 && done.indexOf(8) < 0) k[Math.min(2, k.length - 1)] = 8;
    if (at && at.lv === 4) return [[k[1] || (k[0] === 7 ? 3 : 7), 0]].concat(k.map(function (n) { return [n, 4]; }));
    if (at && at.lv === 3) return [[8, 0], [8, 3], [6, 3]].concat(k.map(function (n) { return [n, 4]; }));
    var m = mix([9, 6]); return [[8, 0], [8, 1], [7, 1], [m[0], 2], [m[1], 3]].concat(k.map(function (n) { return [n, 4]; }));
  };
  // 筆算の助けが使える式か：一の位だけくり下がり、十の位から10をもらえる（十の位が0の 102−58 などは、百の位からもらうので使わない）
  C.can = function (a, b) { return a > 10 && a < 1000 && b > 0 && b < a && a % 10 < b % 10 && Math.floor(a / 10) % 10 > 0; };
  // 助けの文。声（koe_ju/ の a・b・c・e ＋ 数字）と同じ言葉
  C.bun = { a: function (x, y) { return '一のくらいで とまったね。' + x + 'から ' + y + 'は ひけないね。'; }, b: function (x) { return '十のくらいから 10を もらうよ。' + (x ? '10と ' + x + 'で ' + (10 + x) + '。' : ''); }, c: function (x, y) { return 'はこに のこった ' + (10 - y) + 'と、ばらの ' + x + 'を たすと、いくつ？'; }, e: function (x, y) { return '<i>' + (10 + x) + ' − ' + y + ' ＝ ' + (10 + x - y) + '</i>。一のくらいに ' + (10 + x - y) + 'を 書くよ。'; } };
  if (typeof module !== 'undefined') { module.exports = C; return; }

  var P = '.juj ', CSS = '.juj{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:#c98d52 center 62%/cover;color:#2b2340;font-weight:700;touch-action:manipulation;-webkit-user-select:none;user-select:none}.juj *{box-sizing:border-box}.juj button{font:inherit;color:inherit;cursor:pointer;margin:0;padding:0;min-width:0;min-height:0;border:0;background:none;box-shadow:none;text-shadow:none;opacity:1}.eb .juj .juj-tp{padding-left:calc(76px + env(safe-area-inset-left))}'
    + '.juj .juj-tp{flex:none;display:flex;align-items:center;gap:8px;padding:8px 10px}.juj .juj-x{flex:none;min-height:46px;padding:4px 12px;border:3px solid #4a3320;border-radius:12px;background:#fffdf6;font-size:17px}.juj .juj-ps{flex:1;display:flex;gap:0;min-width:0}.juj .juj-ps div{flex:1;min-width:0;background:rgba(255,253,246,.78);clip-path:polygon(0 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,0 100%,10px 50%);padding:7px 12px 7px 14px;text-align:center;font-size:clamp(14px,2.2vmin,19px);line-height:1.35;color:#7a6a55;white-space:nowrap}.juj .juj-ps .juj-on{color:#fff;background:#d9480f}.juj .juj-ps .juj-ok{background:#cfeac2;color:#2d6420}'
    + '.juj .juj-bd{flex:1;min-height:0;display:flex;flex-direction:column}.juj .juj-md{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}.juj .juj-tk{flex:none;display:flex;align-items:flex-end;padding:0 8px;height:clamp(130px,19vh,210px)}.juj .juj-tk img{flex:none;height:100%;width:auto;max-width:27vw;object-fit:contain;object-position:50% 100%}.juj .juj-tk .juj-yo{height:88%}.juj .juj-tk .juj-te{margin-left:10px}.juj .juj-bb{flex:1;min-width:0;align-self:center;position:relative;min-height:84px;display:flex;align-items:center;justify-content:center;gap:8px;background:#fffdf6;border:4px solid #4a3320;border-radius:18px;padding:6px 10px;font-size:clamp(19px,3.3vmin,30px);line-height:1.35;text-align:center;word-break:keep-all;overflow-wrap:anywhere}.juj .juj-bb:after{content:"";position:absolute;top:50%;right:-22px;margin-top:-11px;border:11px solid transparent;border-left-color:#4a3320}.juj .juj-bb i{font-style:normal;color:#c25400;white-space:nowrap}.juj .juj-bb span{flex:1;min-width:0}.juj .juj-bb em{font-style:normal;display:inline-block;white-space:nowrap;margin:0 .12em}.juj .juj-bb button{flex:none;width:48px;height:48px;border:3px solid #1f5fae;border-radius:50%;background:#e9f2ff;font-size:21px;line-height:1}'
    + '.juj .juj-st{flex:1;min-height:0;position:relative;margin:6px 10px}.juj .juj-st>*{position:absolute}.juj .juj-hk{background:center/100% 100%}.juj .juj-hk.juj-f{z-index:4}.juj .juj-fu{background:#d9480f;color:#fff;border:3px solid #fff;border-radius:12px;padding:0 10px;font-size:clamp(18px,3vmin,28px);line-height:1.35;white-space:nowrap;z-index:5;transform:translate(-50%,-50%)}.juj .juj-fu.juj-ao{background:#1f5fae}.juj .juj-st .juj-mo{transition:left .35s,top .35s,width .35s,height .35s;z-index:2}.juj .juj-mo img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 4px 3px rgba(50,22,0,.4))}.juj .juj-mo.juj-rd,.juj .juj-sl{border:3px dashed #d9480f;border-radius:12px}.juj .juj-mo img{transition:opacity .5s}.juj .juj-mo.juj-rd img{opacity:.32}.juj .juj-sl{z-index:1;border:2px solid #d9480f;border-radius:4px;background:#fff6e6}.juj .juj-mo.juj-tq{border-radius:12px;box-shadow:0 0 0 4px #ffd200,0 0 0 6px #8a4b00;background:rgba(255,236,140,.7);animation:jujq .7s ease-in-out infinite alternate}@keyframes jujq{to{box-shadow:0 0 0 2px #ffd200,0 0 0 4px #8a4b00}}.juj .juj-deru{animation:jujd .6s ease-out}@keyframes jujd{from{transform:translateY(-55%);opacity:0}}.juj .juj-ps s{text-decoration:none;margin-right:.25em}.juj .juj-tr{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px}.juj .juj-tr span{flex:none;width:clamp(33px,6vmin,52px);aspect-ratio:1;border:3px dashed #d9480f;border-radius:9px;background:#fff6e6}.juj .juj-tr .juj-iru{border-style:solid;border-color:transparent;background:none}.juj .juj-tr img{width:100%;height:100%;object-fit:contain;display:block}.juj .juj-cd .juj-tr{margin:4px 0 8px}.juj .juj-cd .juj-tr img,.juj .juj-su .juj-tr img{width:100%;margin:0}.juj .juj-su .juj-tr{display:inline-flex;gap:1px;vertical-align:middle;margin-right:8px}.juj .juj-su .juj-tr span{width:clamp(26px,4.8vmin,46px);border:0}.juj .juj-cd .juj-mk2{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:6px}.juj .juj-cd .juj-mk2 img{width:min(34%,150px);margin:0}.juj .juj-cd .juj-mk2 .juj-mada{filter:grayscale(1);opacity:.38}.juj .juj-kd .juj-on .juj-ko{height:1.9em;width:auto;margin:-.5em 0}.juj .juj-mo.juj-kr{border-color:#ffb52e;background:rgba(255,241,201,.55)}.juj .juj-mo.juj-kr img{opacity:0}.juj .juj-us{opacity:.42}.juj .juj-sk{background:center/100% 100%;z-index:1}.juj .juj-te1{animation:jujt .9s ease-in-out infinite alternate}@keyframes jujt{to{transform:translateY(-12px)}}.juj .juj-mo.juj-te1:after{content:"👆";position:absolute;left:38%;top:58%;font-size:clamp(28px,5vmin,46px);z-index:6}.juj .juj-mo b{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);background:#1f5fae;color:#fff;border:2px solid #fff;border-radius:9px;padding:0 8px;font-size:clamp(16px,2.8vmin,26px);line-height:1.25}'
    + '.juj .juj-mk{left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;background:center/100% 100% no-repeat}.juj .juj-cl{flex:none;background:#fffdf6;border-top:5px solid #4a3320;padding:8px 12px 14px;height:clamp(290px,38vh,400px);display:flex;flex-direction:column;align-items:center;gap:8px}.juj .juj-fm{flex:none;display:flex;align-items:center;justify-content:center;gap:clamp(6px,1.6vmin,16px);line-height:1.1;font-size:clamp(40px,7.6vmin,66px);white-space:nowrap}.juj .juj-fm .juj-n{color:#c25400}.juj .juj-fm .juj-n2{color:#1f5fae}.juj .juj-fm small{font-size:.5em;color:#a03a08}.juj .juj-fm .juj-z{min-width:1.5em;text-align:center;border-radius:12px;padding:0 6px}.juj .juj-fm .juj-q{background:#fff1c9;box-shadow:inset 0 0 0 4px #ffb52e;color:#a07b2c}'
    + '.juj .juj-hr{flex:none;width:min(100%,640px);min-height:46px;display:flex;align-items:center;gap:8px}.juj .juj-hn{flex:1;min-width:0;font-size:clamp(17px,2.8vmin,25px);line-height:1.35;color:#a03a08;text-align:center;word-break:keep-all}.juj .juj-h{flex:none;min-height:46px;padding:2px 12px;border:3px solid #1f5fae;border-radius:12px;background:#e9f2ff;color:#174a8a;font-size:17px;white-space:nowrap}.juj .juj-h.juj-lit{animation:jujh .8s ease-in-out infinite alternate}@keyframes jujh{to{box-shadow:0 0 0 7px rgba(255,216,77,.9)}}.juj .juj-ct{flex:1;min-height:0;width:min(100%,640px);display:flex;align-items:center;justify-content:center;gap:10px}.juj .juj-go{min-height:68px;padding:8px 28px;border:3px solid #7a3600;border-radius:16px;background:#ff8a1f;color:#fff;font-size:clamp(20px,3.3vmin,29px);box-shadow:0 5px 0 rgba(0,0,0,.4)}.juj .juj-su{min-height:60px;padding:6px 22px;border:3px solid #4a3320;border-radius:16px;background:#fffdf6;font-size:clamp(18px,2.8vmin,24px)}'
    + '.juj .juj-kp{flex:1;align-self:stretch;display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.juj .juj-kp button{border:3px solid #4a3320;border-radius:14px;background:#fff;box-shadow:0 4px 0 #b79b74;min-height:48px;font-size:clamp(23px,4vmin,36px);white-space:nowrap}.juj .juj-kp .juj-bs{font-size:clamp(15px,2.6vmin,22px)}.juj .juj-kp .juj-k{background:#ff8a1f;border-color:#7a3600;color:#fff;font-size:clamp(16px,2.6vmin,24px)}.juj .juj-kp .juj-k:disabled{background:#f0dfc8;border-color:#a58a68;color:#6a5a45;box-shadow:none}.juj button:active:not(:disabled){transform:translateY(3px)}'
    + '.juj .juj-pn{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;background:rgba(43,28,12,.8);text-align:center}.juj .juj-cd{width:min(100%,560px);background:#fffdf6;border:5px solid #4a3320;border-radius:22px;padding:18px 16px;font-size:clamp(20px,3.3vmin,29px);line-height:1.5;word-break:keep-all}.juj .juj-cd h2{margin:0 0 6px;font-size:1.3em;line-height:1.3;color:#c25400}.juj .juj-cd img{display:block;width:min(60%,260px);margin:0 auto 10px}.juj .juj-cd .juj-bt{margin-top:14px}.juj .juj-bt{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}'
    + '.juj .juj-hm{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:0 12px 16px}.juj .juj-hm h1{margin:0;color:#fff;background:#4a3320;border-radius:14px;padding:4px 20px;font-size:clamp(23px,4vmin,36px)}.juj .juj-kd{width:min(100%,680px);display:flex;flex-direction:column;gap:7px}.juj .juj-kd div{display:flex;align-items:center;gap:10px;background:rgba(255,253,246,.95);border:4px solid #a58a68;border-radius:14px;padding:5px 12px;font-size:clamp(17px,2.9vmin,26px);line-height:1.3;min-height:52px;color:#6a5a45}.juj .juj-kd div>b{flex:none;width:1.7em;height:1.7em;line-height:1.7em;border-radius:50%;background:#a58a68;color:#fff;text-align:center}.juj .juj-kd span{flex:1;min-width:0;white-space:nowrap}.juj .juj-ow{flex:1 0 100%;color:#fff;text-shadow:0 2px 0 #4a3320,0 0 6px #4a3320;padding:4px 10px;font-size:clamp(19px,3.2vmin,28px);line-height:1.35;text-align:center;word-break:keep-all}.juj .juj-kd small{flex:none;font-size:.78em;white-space:nowrap}.juj .juj-kd .juj-ok{background:#e4f5dc;border-color:#4d9a3a;color:#2d6420}.juj .juj-kd .juj-ok>b{background:#4d9a3a}.juj .juj-kd .juj-on{border-color:#d9480f;color:#2b2340;background:#fff1c9;box-shadow:0 0 0 5px rgba(255,225,77,.85);min-height:70px;font-size:clamp(21px,3.6vmin,32px)}.juj .juj-kd .juj-on>b{background:#d9480f}.juj .juj-cr{position:absolute;right:8px;bottom:2px;font-size:10px;font-weight:400;color:#6a5a45;z-index:4}.juj .juj-hm+.juj-cr{color:#fff;text-shadow:0 0 3px #000}'
    + '.juj .juj-hs{display:grid;grid-template-columns:repeat(4,1.2em);padding:.4em .4em 0 0;line-height:1.12;text-align:center}.juj .juj-hs i{font-style:normal;border-radius:10px}.juj .juj-hs .juj-l{border-top:4px solid #2b2340;border-radius:0}.juj .juj-hs .juj-r{box-shadow:inset 0 0 0 4px #e2261a}.juj .juj-hs .juj-a{color:#d9480f}.juj .juj-hs i{position:relative}.juj .juj-hs u{position:absolute;left:0;right:0;top:-.95em;font-size:.5em;line-height:1;text-decoration:none;color:#d9480f}.juj .juj-hs .juj-ka:after{content:"";position:absolute;left:12%;right:12%;top:50%;height:5px;background:#d9480f;transform:rotate(-38deg)}'
    + '@media(max-width:480px){.juj .juj-tk{height:154px;padding:0 4px}.juj .juj-bb{padding:4px 6px;font-size:17px;gap:2px;flex-direction:column}.juj .juj-bb span{flex:none}.juj .juj-bb button{width:44px;height:44px}.juj .juj-cl{height:300px}.juj .juj-ps div{padding:6px 7px 6px 10px;font-size:12px}.juj .juj-kp{gap:6px}.juj .juj-x{font-size:15px;padding:4px 7px}.juj .juj-ps div{flex:1;font-size:0;padding-left:11px;padding-right:9px}.juj .juj-ps s{font-size:14px;margin:0}.juj .juj-ps .juj-on{flex:4;font-size:14px}.juj .juj-ps div:not(.juj-on) rt{display:none}.juj .juj-hn{font-size:16px}}'
    + '@media(orientation:landscape){.juj .juj-bd{flex-direction:row}.juj .juj-cl{width:42%;height:auto;border-top:0;border-left:5px solid #4a3320;border-top-left-radius:18px;justify-content:center}.juj .juj-ct{flex:0 1 auto}.juj .juj-kp{grid-template-columns:repeat(3,1fr)}.juj .juj-kp button{min-height:60px}.juj .juj-fm{font-size:clamp(34px,7.4vmin,60px)}}'
    + '@media(orientation:landscape) and (min-height:481px){.juj .juj-tk{height:clamp(140px,20vh,200px);padding:0 2px}.juj .juj-tk img{max-width:12.5vw}.juj .juj-tk .juj-te{margin-left:16px}.juj .juj-bb{font-size:clamp(19px,2.9vmin,26px)}}@media(max-height:480px){.juj .juj-tp{padding:4px 8px}.juj .juj-x{min-height:44px;font-size:15px}.juj .juj-ps div{padding:3px;font-size:14px}.juj .juj-tk{height:88px}.juj .juj-bb{min-height:64px;padding:3px 8px;font-size:16px;line-height:1.25}.juj .juj-bb button{width:44px;height:44px}.juj .juj-cl{padding:4px 10px;gap:4px}.juj .juj-fm{font-size:34px}.juj .juj-hr{min-height:44px}.juj .juj-hn{font-size:15px;line-height:1.2}.juj .juj-h{min-height:44px;font-size:15px}.juj .juj-kp{grid-template-columns:repeat(4,1fr);gap:5px}.juj .juj-kp button{min-height:46px;font-size:21px}.juj .juj-kp .juj-bs,.juj .juj-kp .juj-k{font-size:15px}.juj .juj-go{min-height:54px;font-size:19px}.juj .juj-su{min-height:48px;font-size:16px}.juj .juj-pn{gap:8px;padding:8px}.juj .juj-cd{padding:8px 14px;font-size:18px;line-height:1.35}.juj .juj-cd img{width:110px;margin-bottom:4px}.juj .juj-hm{gap:6px;padding-bottom:8px}.juj .juj-hm h1{font-size:18px;padding:1px 14px}.juj .juj-ow{font-size:16px;padding:6px 12px}.juj .juj-kd{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:min(100%,760px)}.juj .juj-kd div,.juj .juj-kd .juj-on{min-height:36px;font-size:15px;padding:1px 10px;border-width:3px}}'
    + '@media(prefers-reduced-motion:reduce){.juj *{animation:none!important;transition:none!important}}';
  var KU, AU = null, now = null, HOLD = {}, GEN = 0;   // HOLD＝止めている理由の組、GEN＝開いた・閉じた回数（読み込み中に閉じたら、後から始めない）
  function held() { for (var k in HOLD) return true; return false; }
  function ready(o) { var g = GEN; return load(o).then(function () { return g === GEN ? 0 : new Promise(function () {}); }); }
  function url(o, f) { return root.DOJO_IN && root.DOJO_IN[f] || (o.dir || '') + f + (o.v || ''); }
  function load(o) { if (!document.getElementById('jujcss')) { var c = document.createElement('style'); c.id = 'jujcss'; c.textContent = CSS; document.head.appendChild(c); } if (KU) return Promise.resolve(); if (root.DOJO_IN) { KU = root.DOJO_IN['ju.json']; return Promise.resolve(); } return fetch(url(o, 'ju.json')).then(function (r) { return r.json(); }).then(function (j) { KU = j; }); }
  function text(no) { for (var i = 0; i < KU.say.length; i++) if (KU.say[i][0] === no) return KU.say[i][1]; return ''; }
  function frame(o, html) { var W = document.createElement('div'); W.className = 'juj'; W.style.backgroundImage = 'url("' + url(o, 'img/haikei.webp') + '")'; W.innerHTML = html + '<div class="juj-cr">VOICEVOX:九州そら</div>'; o.box.innerHTML = ''; o.box.appendChild(W); return W; }
  function koe(u, go) { if (root.Sound && root.Sound.koe && !root.DOJO_IN) root.Sound.koe(AU, u, go); else { AU.src = u; go(); } }   // ゲームの中では、全体の音量に合わせた大きさで鳴らす（clock.js）
  // 声。終わるまで待てる。音が出ない端末でも12秒で進む
  function voice(o) {
    AU = AU || new Audio(); var stop = false, cut = null;
    return { say: function (no) { if (stop) return Promise.resolve(); if (cut) cut(); return new Promise(function (ok) {
      var t, wa = false, f = function () { clearTimeout(t); if (cut === f) { cut = null; AU.cut = 0; } AU.koe = AU.onended = AU.onerror = null; AU.pause(); ok(); }, late = function () { if (held()) { wa = true; t = setTimeout(late, 300); } else if (wa) { wa = false; t = setTimeout(late, root.DJT || 12000); } else f(); };
      cut = f; AU.cut = f; t = setTimeout(late, root.DJT || 12000); if (root.DJT) AU.muted = true; koe(url(o, 'koe_ju/' + no + '.mp3'), function () { AU.onended = f; AU.onerror = function () { clearTimeout(t); t = setTimeout(late, root.DJT || 1500); }; if (held()) return;
      var p = AU.play(); if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError' && cut === f) AU.onerror(); }); }); }); }, end: function () { stop = true; if (cut) cut(); AU.pause(); } };
  }

  function home(o) {
    return ready(o).then(function () {
      var d = (o.kai || 0) >= 2, S = [['10までを ぱっと見る', 'できる'], ['8と いくつで 10', 'できる'], ['10 − 8', d ? 'できた' : 'いま ここ'], ['13は 10と 3', d ? 'もうすぐ' : ''], ['13 − 8', ''], ['43 − 28', ''], ['132 − 58', '']];
      var B = o.due ? '<button class="juj-go" data-v="ch">おぼえて いるかな？（3問）</button>' : o.kyou ? '<div class="juj-ow">⭕ きょうの 分は おわり　🌙 → ☀️ また あした</div>' : d ? '<div class="juj-ow">つぎの かいだんは、もうすぐ できるよ</div>' : '<button class="juj-go" data-v="ju">▶ 3の かいだんを はじめる</button>';
      var W = frame(o, '<div class="juj-tp"><button class="juj-x" data-v="0">🚪 もどる</button></div><div class="juj-hm"><h1>10の どうじょう</h1><div class="juj-kd">' + S.map(function (s, i) { var c = i < 2 || d && i === 2 ? 'juj-ok' : i === 2 ? 'juj-on' : ''; return '<div class="' + c + '"><b>' + (c === 'juj-ok' ? '✓' : i + 1) + '</b><span>' + s[0] + '</span><small>' + (i === 2 && !d && o.kai ? '1かい できた' : s[1]) + '</small>' + (c === 'juj-on' ? '<img alt="" class="juj-ko" src="' + (o.me && o.me.idle || url(o, 'img/ko_idle.webp')) + '">' : '') + '</div>'; }).reverse().join('') + '</div><div class="juj-bt">' + B + (o.ta ? '<button class="juj-su" data-v="ta">' + o.ta[0] + ' − ' + o.ta[1] + 'を いっしょに やる</button>' : '') + '</div></div>'), V = voice(o), end = function () { V.end(); W.remove(); now = null; }; now = { close: end }; V.say(o.due ? 'kakunin' : o.kyou ? 'ashita' : d ? 'mousugu' : 'home');
      return new Promise(function (ok) { W.onclick = function (e) { var b = e.target.closest('button'); if (!b || held()) return; end(); if (o.sound) o.sound('tap'); ok(b.dataset.v === '0' ? 0 : b.dataset.v); }; });
    });
  }

  // 画面の部品（道場と、筆算の助けの両方で使う）
  function room(o, steps, done) {
    var W = frame(o, '<div class="juj-tp"><button class="juj-x">🚪 やめる</button><div class="juj-ps">' + steps.map(function (t) { return '<div>' + (/ /.test(t) ? '<s>' + t.replace(' ', '</s>') : t) + '</div>'; }).join('') + '</div></div><div class="juj-bd"><div class="juj-md"><div class="juj-tk"><img class="juj-yo" alt="きみ"><div class="juj-bb"><span></span><button aria-label="もう1かい きく">🔊</button></div><img class="juj-te" alt="先生"></div><div class="juj-st"></div></div><div class="juj-cl"><div class="juj-fm"></div><div class="juj-hr"><div class="juj-hn"></div><button class="juj-h">💡 ヒント</button></div><div class="juj-ct"></div></div></div>');
    var $ = function (q) { return W.querySelector(q); }, st = $('.juj-st'), V0 = voice(o), R = { W: W, $: $, dead: false, log: [] }, last = '', idle = 0, fl = 0, joy = false, D = null, OUT = [], me = o.me || { idle: url(o, 'img/ko_idle.webp'), joy: url(o, 'img/ko_joy.webp') }, never = function () { return new Promise(function () {}); };
    function face(t) { $('.juj-te').src = url(o, 'img/sen_' + (t ? 'talk' : joy ? 'joy' : 'idle') + '.webp'); $('.juj-yo').src = joy && me.joy || me.idle; } face();
    R.joy = function (j) { joy = j; face(); }; R.snd = function (x) { if (o.sound) o.sound(x); };
    var sc = 0; R.say = function (no) { if (R.dead) return never(); last = no; var c = ++sc, i = 0; clearInterval(fl); face(1); fl = setInterval(function () { face(i++ % 2); }, 150); return V0.say(no).then(function () { if (c === sc) { clearInterval(fl); face(); } return R.dead ? never() : 0; }); };
    R.wait = function (ms) { return new Promise(function (ok) { setTimeout(function f() { if (R.dead) return; if (held()) setTimeout(f, 300); else ok(); }, root.DJT || ms); }); };
    $('.juj-bb button').onclick = function () { if (last) R.say(last); };
    R.turn = function (h) { $('.juj-bb span').innerHTML = h.replace(/(?:<i>[^<]*<\/i>|[^ <>、。])+[、。]?(?![^<]*>)/g, '<em>$&</em>'); }; R.hint = function (h) { $('.juj-hn').innerHTML = h || ''; };
    R.tell = function (no) { R.hint(text(no)); return R.say(no); };
    R.prog = function (i) { [].forEach.call(W.querySelectorAll('.juj-ps div'), function (d, j) { d.className = j < i ? 'juj-ok' : j === i ? 'juj-on' : ''; }); };
    R.form = function (a, m, b, z, q, mk) { var f = $('.juj-fm'); f.dataset.q = a + m + b; if (z === '') { f.innerHTML = '<span>' + a + '</span><span>' + m + '</span><span class="juj-n">' + b + '</span>' + (q || ''); return; } f.innerHTML = (mk ? '' : '<span' + (m === '＋' ? ' class="juj-n"' : '') + '>' + a + '</span><span>' + m + '</span><span class="' + (m === '＋' ? 'juj-n2' : 'juj-n') + '">' + b + '</span>') + '<span>＝</span><span class="juj-z' + (q ? ' juj-q' : '') + '">' + z + '</span>'; };
    // 舞台：D＝{ v:'hako'（ふたの無い箱）|'futa'|'suji'|'hissan', out:外へ出した場所の番号, red:赤い枠の数, bara:ばらの数, sl:外の空いた席（オレンジの点線）の数, toi:聞いている子を黄色で囲む, deru:箱・ふたが入って来る動き, tag:{場所:数}, fu:[箱の札, 外の札] }
    R.draw = function (d) {
      D = d || D; if (!D || R.dead) return; var w = st.clientWidth, h = st.clientHeight, b = D.bara || 0, old = {}, out = D.out || [];
      if (D.v === 'suji' || D.v === 'hissan') { var sw = Math.min(w, h * 1.216, 520); st.innerHTML = '<div class="juj-mk" style="width:' + sw + 'px;height:' + sw * .822 + 'px;background-image:url(&quot;' + url(o, 'img/hiraku.webp') + '&quot;);font-size:' + sw * (D.v === 'suji' ? .138 : .118) + 'px">' + D.html + '</div>'; return; }
      var tray = D.v === 'hako', u = Math.min(w / (6.2 + (b ? 1.7 : 0)), h / (2.95 + (tray ? 1.55 : .15)), 110), bw = 6 * u, bh = 2.7 * u, x0 = (w - bw - (b ? 1.6 * u : 0)) / 2, y0 = (h - (bh + .35 * u + (tray ? 1.35 * u : 0))) / 2 + .35 * u;
      [].forEach.call(st.querySelectorAll('.juj-mo'), function (e) { old[e.dataset.i] = e; });
      [].forEach.call(st.querySelectorAll(':scope>:not(.juj-mo)'), function (e) { e.remove(); });
      var add = function (c, s, t) { var e = document.createElement('div'); e.className = c; e.style.cssText = s; e.innerHTML = t || ''; st.appendChild(e); return e; };
      var fs = ';font-size:' + Math.max(13, Math.min(28, u * .36)) + 'px';
      var px = function (x, y, a, c) { return 'left:' + x + 'px;top:' + y + 'px;width:' + a + 'px;height:' + c + 'px;'; };
      var dr = D.deru; D.deru = 0;
      var hk = add('juj-hk' + (D.v === 'futa' ? ' juj-f' : '') + (dr ? ' juj-deru' : ''), px(x0, y0, bw, bh) + 'background-image:url("' + url(o, 'img/' + (D.v === 'futa' ? 'hako10f' : 'hako10') + '.webp') + '")'); hk.dataset.b = 1;
      add('juj-fu', 'left:' + (x0 + bw / 2) + 'px;top:' + y0 + 'px' + fs, (D.fu || ['10この はこ'])[0]);
      if (tray && (out.length || D.soto) && !D.gone) add('juj-sk', px(x0 - .06 * u, y0 + bh + .16 * u, 6.12 * u, .74 * u) + 'background-image:url("' + url(o, 'img/shiki.webp') + '")');
      for (var q = 0; tray && !D.gone && q < (D.sl || 0); q++) add('juj-sl', px(x0 + .08 * u + q * .61 * u + (q > 4 ? .25 * u : 0), y0 + bh + .22 * u, .58 * u, .58 * u));
      if (b) add('juj-fu juj-ao' + (D.ato ? ' juj-us' : ''), 'left:' + (x0 + bw + .85 * u) + 'px;top:' + y0 + 'px' + fs, 'ばら ' + b);
      if (tray && !D.gone && (out.length || D.soto)) add('juj-fu juj-ao', 'left:' + (x0 + bw / 2) + 'px;top:' + (y0 + bh + 1.13 * u) + 'px' + fs, D.fu && D.fu[1] || '外に ' + out.length + 'こ');
      for (var i = 0; i < 10 + b; i++) {
        var e = old[i], k = out.indexOf(i), s, hide = D.v === 'futa' && i < 10 || D.gone && k >= 0; delete old[i];
        if (!e) { e = document.createElement('button'); e.className = 'juj-mo'; e.dataset.i = i; e.innerHTML = '<img alt="" src="' + url(o, 'img/mon1.webp') + '">'; } st.appendChild(e);
        if (i >= 10) s = b < 3 ? px(x0 + bw + .32 * u, y0 + .4 * u + (i - 10) * 1.1 * u, u * 1.05, u * 1.05) : px(x0 + bw + (.17 + (i - 10) % 2 * .7) * u, y0 + (.4 + ((i - 10) >> 1) * .68) * u, u * .62, u * .62);   // ばらが3こからは、小さくして2列
         else if (k >= 0 && !D.gone) s = px(x0 + .08 * u + k * .61 * u + (k > 4 ? .25 * u : 0), y0 + bh + .22 * u, .6 * u, .6 * u); else s = px(x0 + .42 * u + (i % 5) * 1.04 * u, y0 + (i < 5 ? .32 : 1.4) * u, u, u);
        e.style.cssText = s + (hide ? 'visibility:hidden;' : ''); e.className = 'juj-mo' + (k < 0 && i < 10 && D.usu && D.usu(i) ? ' juj-rd' + (D.kara ? ' juj-kr' : '') : '') + (i >= 10 && D.ato ? ' juj-us' : '') + (D.toi && k < 0 && (i < 10 ? !(D.usu && D.usu(i)) : !D.ato) ? ' juj-tq' : '') + (D.te && !out.length && i === 0 ? ' juj-te1' : ''); var g = e.querySelector('b'); if (g) g.remove(); if (D.tag && D.tag[i]) e.insertAdjacentHTML('beforeend', '<b>' + D.tag[i] + '</b>');
        e.tabIndex = -1; e.setAttribute('aria-hidden', 'true');
      }
      for (var x in old) old[x].remove();
    };
    var fit = function () { R.draw(); }, vis = function () { if (document.hidden) AU.pause(); }; addEventListener('resize', fit); document.addEventListener('visibilitychange', vis);
    // 入れた数を返す。ヒントなら 'e'。手が止まると光り、もっと止まったら自動で助ける
    R.keys = function (auto) {
      var ct = $('.juj-ct'), h = $('.juj-h'), v = '', b = document.createElement('div'), t0 = Date.now(), z = $('.juj-z'); z.className = 'juj-z juj-q'; z.textContent = '？'; h.style.visibility = '';
      b.className = 'juj-kp'; b.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (x) { return '<button data-n="' + x + '">' + x + '</button>'; }).join('') + '<button data-n="b" class="juj-bs">けす</button><button class="juj-k" data-n="k" disabled>こたえ</button>'; ct.innerHTML = ''; ct.appendChild(b);
      return new Promise(function (ok) {
        var end = function (x) { if (R.dead) return; clearTimeout(idle); h.onclick = null; h.classList.remove('juj-lit'); h.style.visibility = 'hidden'; b.remove(); ok(x); }, arm = function () { clearTimeout(idle); h.classList.remove('juj-lit'); idle = setTimeout(function () { if (R.dead) return; h.classList.add('juj-lit'); if (auto) idle = setTimeout(function f() { if (R.dead) return; if (document.hidden || held() || $('.juj-pn')) idle = setTimeout(f, 5000); else end('e'); }, C.AUTO - C.WAIT); }, C.WAIT); }; arm();
        h.onclick = function () { R.snd('tap'); end('e'); };
        b.addEventListener('pointerdown', function (e) { var c = e.target.closest('button'); if (!c || c.disabled || R.dead || held() || Date.now() - t0 < (root.DJT ? 0 : 400)) return; e.preventDefault(); var x = c.dataset.n; R.snd('tap'); arm(); if (x === 'k') return end(+v); v = x === 'b' ? v.slice(0, -1) : v.length < 2 ? (v === '0' ? '' : v) + x : v; z.textContent = v || '？'; b.querySelector('.juj-k').disabled = !v; });
      });
    };
    R.pick = function (el, l) { el.innerHTML = l.map(function (x) { return '<button class="' + (x[2] ? 'juj-su' : 'juj-go') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join(''); var t0 = Date.now(); return new Promise(function (ok) { el.onclick = function (e) { var b = e.target.closest('button'); if (!b || R.dead || Date.now() - t0 < (root.DJT ? 0 : 450)) return; el.onclick = null; el.innerHTML = ''; R.snd('tap'); ok(b.dataset.v); }; }); };
    R.panel = function (h, l, no) { var p = document.createElement('div'); p.className = 'juj-pn'; p.innerHTML = '<div class="juj-cd">' + h + '<div class="juj-bt"></div></div>'; W.appendChild(p); if (no) R.say(no); return R.pick(p.querySelector('.juj-bt'), l).then(function (v) { p.remove(); return v; }); };
    // 手で外へ出す。n こ出したら終わり。出すたびに数を声で言う。外の子をさわると箱へもどる
    R.dasu = function (n, bx) {
      var out = [], b5; $('.juj-ct').innerHTML = n >= 5 ? '<button class="juj-su">' + retu(o, 5, 5) + '5こ 出す</button>' : ''; b5 = $('.juj-ct button'); $('.juj-h').style.visibility = 'hidden'; $('.juj-z').className = 'juj-z'; R.draw({ v: 'hako', out: out, soto: 1, sl: n, te: 1, bara: bx, ato: 1, fu: ['10こ', '外へ ' + n + 'こ'] }); R.hint('');
      return new Promise(function (ok) {
        var f = function (l) { l.forEach(function (i) { var k = out.indexOf(i); if (k < 0) out.push(i); else out.splice(k, 1); }); R.snd('put'); R.draw({ v: 'hako', out: out, soto: 1, sl: n, te: 1, bara: bx, ato: 1, toi: out.length === n, fu: out.length === n ? ['のこりは ？こ'] : [out.length ? 'はじめ 10こ' : '10こ', out.length + 'こ 出した'] }); if (b5) b5.style.visibility = out.length ? 'hidden' : ''; if (out.length === n) { st.onclick = null; $('.juj-ct').innerHTML = ''; } if (out.length) R.say('z' + out.length).then(function () { if (!st.onclick && out.length === n) { ok(out); } }); };
        if (b5) b5.onclick = function () { if (!out.length) f([0, 1, 2, 3, 4]); };
        st.onclick = function (e) { var m = e.target.closest('.juj-mo'); if (m && !R.dead && out.length < n) f([+m.dataset.i]); };
      });
    };
    // のこりを声と数で1つずつ数える。数え終わったら数の札は消す（答えを写さないように）
    R.kazoe = async function (out, bx) { var t = {}, c = 0, i; await R.tell('kazoe'); for (i = 0; i < 10; i++) if (out.indexOf(i) < 0) { t[i] = ++c; R.draw({ v: 'hako', out: out, tag: t, bara: bx, ato: 1, fu: ['のこりは ？こ'] }); await R.say('z' + c); } await R.wait(500); R.draw({ v: 'hako', out: out, bara: bx, ato: 1, toi: 1, fu: ['のこりは ？こ'] }); };
    // 音が無くても分かるように、見え方が変わる時は動きで見せる。miseru＝10こ いる → n こが うすくなる、tojiru＝10こ いる → ふたが しまる
    R.miseru = async function (n, bx) { R.draw({ v: 'hako', bara: bx, ato: 1, fu: ['10こ'] }); await R.wait(900); R.draw({ v: 'hako', usu: function (i) { return i < n; }, bara: bx, ato: 1, fu: ['10こ − ' + n + 'こ'] }); await R.wait(700); };
    R.tojiru = async function (bx) { R.draw({ v: 'hako', bara: bx, ato: 1, fu: ['10こ'] }); await R.wait(900); R.draw({ v: 'futa', deru: 1, fu: ['中に 10こ'] }); await R.wait(700); };
    // 10−n を1問。lv＝はじめの見え方。1人で1回目にできたら true
    R.toku = async function (n, lv0, src, bx) {
      var usu = function (i) { return i < n; };
      var z = 10 - n, lv = lv0, miss = 0, out = null, t0, v, q = '<i>10</i>から <i>' + n + '</i>を ひくと いくつ？';
      R.hint('');
      for (;;) {
        R.form(10, '−', n, '？', true, lv >= 4); if (!src) R.prog(Math.max(0, lv - 1));
        R.joy(false); if (lv >= 4) { R.draw({ v: 'suji', html: '10 − ' + n }); if (!miss) R.hint(''); }
        else if (lv === 3) R.draw({ v: 'futa', fu: ['中に 10こ'] });
        else if (lv === 2) { if (!miss) { $('.juj-hr .juj-h').style.visibility = 'hidden'; $('.juj-ct').innerHTML = ''; R.turn(q); await R.miseru(n, bx); } R.draw({ v: 'hako', usu: usu, toi: 1, bara: bx, ato: 1, fu: ['10こ − ' + n + 'こ'] }); }
        if (lv === 1) { R.turn('はこから <i>' + n + 'こ</i> 外へ 出してみよう。'); R.say('o' + n); out = await R.dasu(n, bx); await R.wait(400); R.hint(''); R.turn('はこに のこったのは、なんこ？'); R.say('nokori'); }
        else if (lv === 0) { await R.kazoe(out, bx); R.turn('はこに のこったのは、なんこ？'); R.tell('ire'); }
        else { R.turn(q); if (lv === 2) R.hint('うすい ' + n + 'こを ひくよ。'); else if (lv === 3) R.hint(miss ? '中に 10こ いるよ。' : ''); R.say('m' + n); }
        t0 = Date.now(); v = await R.keys(true); var e = { t: src || 'ju', n: n, lv: lv, v: v === 'e' ? null : v, ms: Date.now() - t0, ok: v === z, solo: v === z && !miss }; R.log.push(e); if (o.kotae) o.kotae(e);   // 答えた瞬間に書く（急に閉じても残る）
        if (v === z) break; miss++; R.snd('put'); if (v !== 'e') { R.turn(q); if (v >= 10) { R.form(10, '−', n, v, true); R.draw({ v: 'hako', bara: bx, ato: 1, fu: ['10こ'] }); var vk = R.tell('ookii'); await R.wait(1500); R.draw({ v: 'hako', usu: usu, bara: bx, ato: 1, fu: ['10こより へるよ'] }); await R.wait(1200); await vk; } else if (v === 0) { R.form(10, '−', n, v, true); var al = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; R.draw({ v: 'hako', out: al, gone: true, bara: bx, ato: 1, fu: ['0こ ＝ からっぽ'] }); await R.tell('zero'); } }
        var nx = Math.max(0, lv - 1); if (nx === 0 && !out) nx = 1; lv = nx; if (!src) R.prog(Math.max(0, lv - 1)); R.form(10, '−', n, '？', true); R.hint(''); if (lv === 3) { await R.tojiru(bx); await R.tell('futa'); } else if (lv === 2) { await R.miseru(n, bx); await R.tell('miru'); } else if (lv === 1) { R.draw({ v: 'hako', bara: bx, ato: 1 }); await R.tell('ake'); }
      }
      if (R.fin) R.fin(n, lv0, !miss); R.snd('ok'); R.joy(true); if (!out) { out = []; for (var i = 0; i < n; i++) out.push(i); } R.form(10, '−', n, z); R.draw({ v: 'hako', out: out, bara: bx, ato: 1, fu: ['のこり ' + z + 'こ', '外に ' + n + 'こ'] }); R.turn('<i>' + n + '</i>と <i>' + z + '</i>で 10。<br>だから <i>10 − ' + n + ' ＝ ' + z + '</i>'); R.hint('⭕ せいかい'); await R.say('d' + n); await R.wait(500); R.joy(false); return !miss;
    };
    // 「8と いくつで 10？」。できている事から始める
    R.awase = async function (n) { var z = 10 - n, miss = 0, v, t0; $('.juj-fm').dataset.q = n + 'と'; $('.juj-fm').innerHTML = '<span class="juj-n">' + n + '</span><span>と</span><span class="juj-z juj-q">？</span><span>で 10</span>'; R.hint(''); R.draw({ v: 'suji', html: n + 'と ？で 10' });
      for (;;) { R.turn('<i>' + n + '</i>と いくつで <i>10</i>？'); R.say('l' + n); t0 = Date.now(); v = await R.keys(true); var e = { t: 'awase', n: n, lv: miss, v: v === 'e' ? null : v, ms: Date.now() - t0, ok: v === z, solo: v === z && !miss }; R.log.push(e); if (o.kotae) o.kotae(e); if (v === z) break; miss++; R.snd('put'); R.draw({ v: 'hako', usu: function (i) { return i >= n; }, kara: 1, toi: 0, fu: ['10こ 入る はこ'] }); R.hint('いま ' + n + 'こ。あいている 所は いくつ？'); }
      if (R.fin) R.fin(n, 0, !miss); R.snd('ok'); R.joy(true); $('.juj-z').className = 'juj-z'; $('.juj-z').textContent = z; R.hint('⭕ せいかい'); await R.wait(900); R.joy(false); return !miss; };
    R.close = function (r) { if (R.dead) return; R.dead = true; now = null; clearTimeout(idle); clearInterval(fl); V0.end(); removeEventListener('resize', fit); document.removeEventListener('visibilitychange', vis); W.remove(); done(r); };
    $('.juj-x').onclick = function () { if ($('.juj-pn')) return; R.snd('tap'); R.stop(); };
    now = { close: function () { R.stop(); } };
    return R;
  }

  function play(o) {
    return ready(o).then(function () { return new Promise(function (done) {
      var ck = o.mode === 'check', at = o.at || { lv: 1 }, max = Math.min(C.MAX, o.max || C.MAX), ki = ck ? [] : o.dekita || [], L = C.list(ck || ki.length ? { lv: 4 } : at, null, ki), res = { clear: false, solo: 0, help: 0 }, R = room(o, ck ? ['1問め', '2問め', '3問め'] : ['👆 さわる', '👀 見る', '📦 ふた', '🔢 数だけ'], done), saw = 0, pg = R.prog;
      if (ck) L = [[8, 4]].concat(L.filter(function (x) { return x[1] === 4 && x[0] !== 8; }).slice(0, C.CHECK - 1)); else if ((at.lv === 4 || ki.length) && max < L.length) L = L.slice(1);   // きょうの残りが少ない日は、はじめの1問をとばす
      var out = function () { res.log = R.log; return res; }; if (o.out) o.out(out); R.stop = function () { res.stop = true; R.close(out()); };
      // 1問が合った瞬間（声の前）に1回だけ書く。この後すぐ閉じても、問題の数・できた数・合格がずれない
      R.fin = function (n, lv, ok) { if (lv === 4) { if (ok) res.solo++; else res.help++; } if (lv === 3 && ok && at.lv < 4 || lv === 2 && ok && at.lv < 3) at = { lv: lv + 1 }; res.clear = ck ? res.solo >= C.CHECK : ki.length + res.solo >= C.KAZU; if (res.clear && !ck) at = { lv: 4 }; if (o.save) o.save(at, { n: n, lv: lv, solo: ok }); };
      (async function () {
        for (var i = 0; i < L.length && i < max && (ck || !res.clear); i++) {
          var n = L[i][0], lv = L[i][1], ok; if (ck) { R.prog = function () {}; pg(i); } else R.prog(lv - 1);   // はじめの「8と いくつで 10」は、4つの段のどれでもない
          if (lv > 2 && lv !== saw) { var no = ck ? 'kakunin' : lv === 3 ? 'futa' : 'kazu'; R.form(10, '−', n, '？', true); R.turn(text(no)); if (ck) R.$('.juj-fm').innerHTML = ''; $('ct', R).innerHTML = ''; R.hint(''); R.$('.juj-h').style.visibility = 'hidden'; var vo = R.say(no); if (!ck) { if (lv === 3) await R.tojiru(); else { R.draw({ v: 'futa', fu: ['中に 10こ'] }); await R.wait(900); } } if (lv === 4) R.draw({ v: 'suji', html: ck ? '10 − ？' : '10 − ' + n }); await vo; } saw = lv;
          ok = lv ? await R.toku(n, lv) : await R.awase(n);
          if (ck || res.clear) continue;
          if (!ok && lv === 4 && i + 1 < max && L.length < max) L.push([n, 4]);
          if (!ok && L.slice(i + 1, max).some(function (x) { return x[0] === n; })) await R.tell('ato');
        }
        pg(ck ? 3 : res.clear ? 4 : 3); R.snd(res.clear ? 'win' : 'ok'); R.joy(true);
        if (o.tame && !res.clear) { await R.wait(600); return R.close(out()); }   // 技のおためし（3問だけ）。終わりの知らせは ui.js が出す
        var ow = !res.clear ? 'kyou' : ck ? 'oboe' : o.kai ? 'owari2' : 'owari', H = { kyou: '<h2>よく がんばったね</h2>きょうは ここまで。<br>できた ところは のこって いるよ。', oboe: '<h2>おぼえて いたね！</h2>10から ひくのが、<br>じぶんの ものに なったね。', owari: '<h2>10から ひく、できた！</h2>べつの 日に もう1回 できたら、<br>つぎの かいだんへ。', owari2: '<h2>3の かいだん、のぼったよ！</h2>すこし たった 日に、<br>3問だけ きくね。' };
        var mk = function (ok) { return '<img alt="" class="' + (ok ? '' : 'juj-mada') + '" src="' + url(o, 'img/maki.webp') + '">'; }, dk = Math.min(C.KAZU, ki.length + res.solo);
        await R.panel((ow === 'owari' ? '<div class="juj-mk2">' + mk(1) + mk(0) + '</div>' : ow === 'owari2' ? '<div class="juj-mk2">' + mk(1) + mk(1) + '</div>' : res.clear ? mk(1) : ck ? '' : retu(o, C.KAZU, dk)) + H[ow], [['o', 'おわり']], ow); R.close(out());
      })();
    }); });
  }
  // 席を並べた絵。iru こだけ子がいて、残りは空いた席（オレンジの点線）
  function retu(o, n, iru) { var h = ''; for (var i = 0; i < n; i++) h += i < iru ? '<span class="juj-iru"><img alt="" src="' + url(o, 'img/mon1.webp') + '"></span>' : '<span></span>'; return '<div class="juj-tr">' + h + '</div>'; }
  function $(c, R) { return R.$('.juj-' + c); }

  // 筆算の一の位で止まった時：10を1つもらう → 箱の10から引く → ばらと合わせる → 筆算へもどる
  function tasuke(o) {
    return ready(o).then(function () { return new Promise(function (done) {
      var a = o.a, b = o.b, x = a % 10, y = b % 10, R = room(o, a % 10 ? ['📦 10もらう', '➖ ひく', '➕ あわせる', '📝 ひっ算へ'] : ['📦 10もらう', '➖ ひく', '📝 ひっ算へ'], done), r = { ok: false }, A = ('  ' + a).slice(-3), B = ('  ' + b).slice(-3);
      R.stop = function () { r.stop = true; r.log = R.log; R.close(r); };
      var hs = function (z, kari) { return { v: 'hissan', html: '<div class="juj-hs"><i></i><i>' + A[0] + '</i><i' + (kari ? ' class="juj-ka"><u>' + (A[1] - 1) + '</u' : '') + '>' + A[1] + '</i><i class="' + (z === '' ? 'juj-r' : '') + (kari ? ' juj-ju' : '') + '">' + (kari ? '<u>10</u>' : '') + A[2] + '</i><i>−</i><i>' + B[0] + '</i><i>' + B[1] + '</i><i class="' + (z === '' ? 'juj-r' : '') + '">' + B[2] + '</i><i class="juj-l"></i><i class="juj-l"></i><i class="juj-l"></i><i class="juj-l juj-a">' + (z === '' ? '？' : z) + '</i></div>' }; };
      (async function () {
        R.prog(0); $('h', R).style.visibility = 'hidden'; R.form(x, '−', y, '', '<small>は ひけない</small>'); R.draw(hs('')); $('h', R).style.display = 'none'; R.hint(retu(o, y, x)); R.turn(C.bun.a(x, y)); await R.say('a' + x + y); await R.pick($('ct', R), [['n', 'つぎへ']]);
        $('h', R).style.display = ''; R.hint(''); R.form(10 + x, '−', y, ''); R.draw(hs('', true)); R.turn(C.bun.b(x)); await R.say('b' + x); await R.wait(900); R.draw({ v: 'hako', deru: 1, bara: x }); R.turn(x ? '10と ' + x + 'で <i>' + (10 + x) + '</i>。' : 'はこに <i>10</i>。ばらは 0だよ。'); await R.wait(400); await R.pick($('ct', R), [['n', 'つぎへ']]);
        R.prog(1); await R.toku(y, 2, 'tasu', x); var z = 10 - y, s = z + x, miss = 0, v, out = [], i; for (i = 0; i < y; i++) out.push(i);
        if (x) { R.prog(2); R.form(z, '＋', x, '？', true); R.hint(''); }
        for (; x;) { R.draw({ v: 'hako', bara: x, out: out, gone: true, toi: 1, fu: ['のこり ' + z] }); R.turn('はこに のこった <i>' + z + '</i>と、ばらの <i>' + x + '</i>を たすと、いくつ？'); R.say('c' + x + y); var t0 = Date.now(); v = await R.keys(true); var e = { t: 'tasu2', n: y, lv: miss, v: v === 'e' ? null : v, ms: Date.now() - t0, ok: v === s, solo: v === s && !miss }; R.log.push(e); if (o.kotae) o.kotae(e); if (v === s) break; miss++; R.snd('put'); var tg = {}, ct = 0, vt = R.tell('t2h'); for (var i = 0; i < 10 + x; i++) if (out.indexOf(i) < 0) { tg[i] = ++ct; R.draw({ v: 'hako', bara: x, out: out, gone: true, tag: tg, fu: ['のこり ' + z] }); await R.wait(450); } await vt; }
        R.snd('ok'); R.joy(true); R.prog(x ? 3 : 2); R.form(10 + x, '−', y, s); R.draw(hs(s, true)); R.hint(''); R.turn(C.bun.e(x, y)); await R.say('e' + x + y); await R.pick($('ct', R), [['n', 'もとの もんだいに もどる']]); r.ok = true; r.log = R.log; R.close(r);
      })();
    }); });
  }
  root.Ju = { play: play, tasuke: tasuke, home: home, can: C.can, C: C,
    open: function () { GEN++; if (now) now.close(); HOLD = {}; }, close: function () { GEN++; if (now) now.close(); HOLD = {}; },
    pause: function (k, v) { var was = held(); if (v) HOLD[k] = 1; else delete HOLD[k]; if (was === held() || !AU || !AU.cut) return; if (v) AU.pause(); else { var c = AU.cut, p = AU.play(); if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError' && AU.cut === c) c(); }); }   // 断られたら、待たずに進む
      } };
})(typeof window !== 'undefined' ? window : globalThis);
