// かけ算道場：1つの段を ①のぼり（読む）→ ②くだり（えらぶ）→ ③ばらばら（絵なしで入れる）の3つで通す（本人 2026-12-29、学校の「先生と生徒の掛け合い」を元に）
// 決まり（README「かけ算道場」）
//  ・先に意味：1さらずつ手で置く・とる。どの段も 同じ場所・同じ言葉・同じ順番
//  ・助けは自動で3段：絵 → 1つ前の答えに1さらぶん足す → 1さらずつ数える。答えだけを教えない。さいごは自分で入れる
//  ・助けのあった問題は、少し後で もう1回。1人でできたら おわり。時間せいげんなし、まちがえても へる物なし
//  ・声は まねして言うだけ。聞き取り・採点はしない。言わなくても進める
// Dojo.play({ box, dir, v, dan, mode:'all'|'check', at（途中の形）, me（子の絵）, sound(名前), save(途中の形|null) }) → { dan, clear, solo, help, log, stop }
// Dojo.home({ box, dir, v, st:{段:回数0〜3}, open:[段] }) → えらんだ段（0＝もどる）
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined', C = {}, KU;
  C.WAIT = 12000; C.AUTO = 25000; C.MAX = 18;   // WAIT＝手が止まってからヒントのボタンを光らせるまで、AUTO＝絵を自動で出すまで（3日後の確かめでは出さない）、MAX＝ばらばらで1日に出す数の上限
  C.mix = function (a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rnd || Math.random)() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // ばらばらの順番。となりの数（×3の次に×4）が続くと、足すだけで答えられるので、続かない順にする
  C.order = function (l, rnd) { for (var t = 0; t < 400; t++) { var a = C.mix(l, rnd); if (l.length < 5 || a.every(function (k, i) { return !i || Math.abs(k - a[i - 1]) > 1; })) return a; } return a; };
  // えらぶ4つ。まちがえやすい物（1さら ちがい・1つ ちがい・たし算）から
  C.four = function (n, k, rnd) {
    var z = n * k, l = [], add = function (x) { if (x > 0 && x !== z && l.indexOf(x) < 0) l.push(x); };
    [n * (k - 1), n * (k + 1), n + k, z + 1, z - 1, n * (k + 2), z + 2, z + 3, z + 4].forEach(add); return C.mix([z].concat(C.mix(l.slice(0, 5), rnd).slice(0, 3)), rnd);
  };
  // ばらばらの列：1人でできたら消える。助けがあったら2つ後ろへ。残りが少ない時は、できた計算 d を間にはさむ（答えを見た直後に同じ物を出さない）
  C.next = function (q, solo, d) { q = q.slice(); var k = q.shift(); if (solo) return q; C.mix((d || []).filter(function (x) { return x !== k && q.indexOf(x) < 0; })).slice(0, Math.max(0, 2 - q.length)).forEach(function (x) { q.push(x); }); q.splice(2, 0, k); return q; };
  if (node) { module.exports = C; return; }

  // さらの中の並べ方（さいころの目のように、ぱっと見て数が分かる形）
  var XY = { 1: [[1, 1]], 2: [[.4, 1], [1.6, 1]], 3: [[1, .3], [.4, 1.5], [1.6, 1.5]], 4: [[.4, .4], [1.6, .4], [.4, 1.6], [1.6, 1.6]], 5: [[.2, .2], [1.8, .2], [1, 1], [.2, 1.8], [1.8, 1.8]], 6: [[0, .45], [1, .45], [2, .45], [0, 1.55], [1, 1.55], [2, 1.55]], 7: [[.5, 0], [1.5, 0], [0, 1], [1, 1], [2, 1], [.5, 2], [1.5, 2]], 8: [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [0, 2], [1, 2], [2, 2]], 9: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]] };
  var CSS = '.dj{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:#c98d52 center 62%/cover;color:#2b2340;font-weight:700;touch-action:manipulation;-webkit-user-select:none;user-select:none}.dj *{box-sizing:border-box}.dj button{font:inherit;color:inherit;cursor:pointer}'
    + '.dj .tp{flex:none;display:flex;align-items:center;gap:8px;padding:8px 10px}.dj .tp>button{flex:none;min-height:46px;padding:4px 12px;border:3px solid #4a3320;border-radius:12px;background:#fffdf6;font-size:17px}.dj .ps{flex:1;display:flex;gap:6px;min-width:0}.dj .ps div{flex:1;min-width:0;background:#fffdf6;border:3px solid #a58a68;border-radius:12px;padding:3px 6px 5px;text-align:center;font-size:clamp(13px,2.2vmin,19px);line-height:1.25;color:#7a6a55;white-space:nowrap}.dj .ps .on{border-color:#d9480f;color:#2b2340}.dj .ps .ok{background:#e4f5dc;border-color:#4d9a3a;color:#2d6420}.dj .ps u{display:flex;gap:2px;margin-top:3px;text-decoration:none}.dj .ps i{flex:1;height:8px;border-radius:4px;background:#e3d8c5}.dj .ps i.f{background:#ff8a1f}.dj .ok i{background:#7fc46a}'
    + '.dj .md{flex:1;min-height:0;display:flex;flex-direction:column;background:center bottom/auto 290%}.dj .tk{flex:none;display:flex;align-items:flex-end;gap:6px;padding:0 10px;height:clamp(112px,17vh,176px)}.dj .tk img{flex:none;height:118%;width:auto;margin:0 -4%;opacity:.5;transform-origin:50% 100%;transform:scale(.8);transition:transform .25s,opacity .25s}.dj .tk img.on{opacity:1;transform:none}.dj .bb{flex:1;min-width:0;align-self:center;position:relative;min-height:80px;display:flex;align-items:center;justify-content:center;gap:8px;background:#fffdf6;border:4px solid #4a3320;border-radius:18px;padding:6px 10px;font-size:clamp(18px,3.1vmin,27px);line-height:1.35;text-align:center;word-break:keep-all;overflow-wrap:anywhere}.dj .bb:before,.dj .bb:after{content:"";position:absolute;top:50%;margin-top:-11px;border:11px solid transparent;opacity:0}.dj .bb:before{left:-21px;border-right-color:#4a3320}.dj .bb:after{right:-21px;border-left-color:#4a3320}.dj .bb.s:before,.dj .bb.y:after{opacity:1}.dj .bb.y{background:#fff1c9;border-color:#d9480f}.dj .bb.y:after{border-left-color:#d9480f}.dj .bb b{display:block;font-size:1.3em;letter-spacing:.03em}.dj .bb small{display:block;font-size:.8em;color:#a03a08}.dj .bb button{flex:none;width:48px;height:48px;border:3px solid #a58a68;border-radius:50%;background:#fff;font-size:20px;padding:0}.dj .bb span{flex:1;min-width:0}'
    + '.dj .tr{flex:1;min-height:0;position:relative;margin:4px 10px}.dj .gd{position:absolute;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}.dj .sl{position:relative;display:flex;align-items:center;justify-content:center;border:0;background:none;padding:0;min-width:0;min-height:0}.dj .sl .p{position:relative;transition:transform .3s,opacity .3s}.dj .sl .p img{position:absolute;pointer-events:none}.dj .sl .p>.s{inset:0;width:100%;height:100%;filter:drop-shadow(0 6px 4px rgba(50,22,0,.5))}.dj .sl .no{opacity:0;transform:translateY(-30px)}.dj .sl .gh{position:absolute;border:4px dashed #fff3d6;border-radius:50%;background:rgba(255,243,214,.2)}.dj .sl .gh.go{border-color:#ffe14d;background:rgba(255,225,77,.35);animation:djg 1s ease-in-out infinite alternate}@keyframes djg{to{background:rgba(255,225,77,.7)}}.dj .sl .rg{position:absolute;inset:-5%;border:5px solid #ffe14d;border-radius:50%}.dj .sl em{position:absolute;left:50%;bottom:-7%;transform:translateX(-50%);z-index:2;font-style:normal;background:#1f5fae;color:#fff;border:2px solid #fff;border-radius:10px;padding:0 9px;font-size:clamp(17px,2.9vmin,27px);line-height:1.3;white-space:nowrap}'
    + '.dj .cl{flex:none;background:#fffdf6;border-top:5px solid #4a3320;padding:8px 12px 14px;height:clamp(286px,37vh,392px);display:flex;flex-direction:column;align-items:center;gap:8px}.dj .fm{flex:none;display:flex;align-items:flex-start;justify-content:center;gap:clamp(6px,1.6vmin,16px);line-height:1.05;font-size:clamp(40px,8vmin,66px)}.dj .fm div{min-width:1.25em;text-align:center}.dj .fm small{display:block;font-size:clamp(14px,2.3vmin,20px);line-height:1.25;white-space:nowrap}.dj .fm .a{color:#c25400}.dj .fm .b{color:#1f5fae}.dj .fm .z{min-width:1.7em}.dj .fm .z b{display:inline-block;min-width:1.5em;border-radius:12px;padding:0 6px}.dj .fm .z.q b{background:#fff1c9;box-shadow:inset 0 0 0 4px #ffb52e;color:#a07b2c}.dj .hr{flex:none;width:min(100%,640px);min-height:46px;display:flex;align-items:center;gap:8px}.dj .hr button{flex:none;min-height:46px;padding:2px 12px;border:3px solid #1f5fae;border-radius:12px;background:#e9f2ff;color:#174a8a;font-size:17px;white-space:nowrap}.dj .hr button.lit{animation:djh .8s ease-in-out infinite alternate}@keyframes djh{to{box-shadow:0 0 0 7px rgba(255,216,77,.9)}}.dj.pz .fm,.dj.pz .hr,.dj.pz .ct,.dj.pz .gd,.dj.pz .tk{visibility:hidden}.dj .hn{flex:1;min-width:0;font-size:clamp(17px,2.9vmin,25px);line-height:1.4;color:#a03a08;text-align:center;word-break:keep-all}'
    + '.dj .ct{flex:1;min-height:0;width:min(100%,640px);display:flex;align-items:center;justify-content:center;gap:10px}.dj .go{min-height:72px;padding:8px 30px;border:3px solid #7a3600;border-radius:16px;background:#ff8a1f;color:#fff;font-size:clamp(21px,3.5vmin,30px);box-shadow:0 5px 0 rgba(0,0,0,.4)}.dj .c4{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.dj .c4 button,.dj .kp button{border:3px solid #4a3320;border-radius:14px;background:#fff;box-shadow:0 4px 0 #b79b74;font-size:clamp(25px,4.6vmin,40px);min-height:74px;padding:0}.dj button:disabled{opacity:.45;box-shadow:none!important}.dj .kp{flex:1;align-self:stretch;display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.dj .kp button{white-space:nowrap;min-height:48px;font-size:clamp(22px,3.8vmin,34px)}.dj .kp .ok{background:#ff8a1f;border-color:#7a3600;color:#fff;font-size:clamp(17px,2.7vmin,24px)}.dj .kp .bs{font-size:clamp(15px,2.6vmin,22px)}.dj button:active:not(:disabled){transform:translateY(3px)}'
    + '.dj .pn{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;background:rgba(43,28,12,.45);text-align:center}.dj .pn .cd{width:min(100%,560px);background:#fffdf6;border:5px solid #4a3320;border-radius:22px;padding:18px 16px;font-size:clamp(20px,3.3vmin,29px);line-height:1.45;word-break:keep-all}.dj .pn .cd h2{margin:0 0 8px;font-size:1.3em;color:#c25400}.dj .pn .cd .ln{display:flex;justify-content:center;gap:8px;margin:10px 0;font-size:.82em}.dj .pn .cd .ln s{white-space:nowrap;text-decoration:none;border:3px solid #a58a68;border-radius:10px;padding:2px 8px}.dj .pn .cd .ln .on{border-color:#d9480f;background:#fff1c9}.dj .bt{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}.dj .su{min-height:60px;padding:6px 22px;border:3px solid #4a3320;border-radius:16px;background:#fffdf6;font-size:clamp(18px,2.8vmin,24px)}'
    + '.dj .mk{position:relative;width:min(88vw,62vh,560px)}.dj .mk>img{width:100%;display:block}.dj .mk div{position:absolute;inset:18% 12%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25em;font-size:clamp(17px,3.2vmin,28px);line-height:1.3}.dj .mk b{font-size:1.75em;color:#a8231a;white-space:nowrap}.dj .mk .hm{display:flex;gap:10px}.dj .mk .hm i{width:1.35em;height:1.35em;border-radius:50%;border:3px solid #a58a68;background:#efe3c8}.dj .mk .hm .f{background:#e23b2a;border-color:#8c2c22}@keyframes djo{from{transform:scaleY(.12)}}.dj .mk{animation:djo .5s ease-out}'
    + '.dj .hm0{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 12px 14px}.dj .hm0 h1{margin:0;color:#fff;background:#4a3320;border-radius:14px;padding:4px 20px;font-size:clamp(23px,4vmin,36px)}.dj .hm0 p{margin:0;width:min(100%,680px);background:#fffdf6;border:3px solid #4a3320;border-radius:14px;padding:6px 14px;font-size:clamp(16px,2.6vmin,23px);line-height:1.4;text-align:center;word-break:keep-all}.dj .sh{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(6px,1.6vmin,16px);width:min(100%,680px)}.dj .sh button{background:rgba(255,253,246,.94);border:4px solid #a58a68;border-radius:16px;padding:8px 6px;font-size:clamp(18px,3vmin,27px);line-height:1.25}.dj .sh button.on{border-color:#d9480f;box-shadow:0 0 0 5px rgba(255,225,77,.85)}.dj .sh img{display:block;width:min(80%,150px);margin:0 auto 2px}.dj .sh small{display:block;font-size:.68em;color:#6a5a45}.dj .cr{position:absolute;right:8px;bottom:2px;font-size:10px;font-weight:400;color:#6a5a45;z-index:4}.dj .hm0+.cr{color:#fff;text-shadow:0 0 3px #000}'
    + '@media(max-width:480px){.dj .tk{height:108px;padding:0 6px}.dj .tk img:not(.on){display:none}.dj .bb{padding:3px 6px;font-size:16px;line-height:1.3;gap:4px}.dj .hn{font-size:16px}.dj .hr button{font-size:15px;padding:2px 8px}.dj .bb button{width:42px;height:42px}.dj .tp>button{font-size:15px;padding:4px 8px}.dj .cl{height:288px}.dj .c4{gap:7px}.dj .kp{gap:6px}.dj .kp .ok{font-size:15px}.dj .pn .cd .ln{gap:4px}.dj .pn .cd .ln s{padding:2px 4px;font-size:14px}}'
    + '@media(orientation:landscape){.dj .bd{flex:1;min-height:0;display:flex}.dj .cl{width:44%;height:auto;border-top:0;border-left:5px solid #4a3320;border-top-left-radius:18px;justify-content:center}.dj .ct{flex:0 1 auto}.dj .c4{grid-template-columns:1fr 1fr}.dj .kp{grid-template-columns:repeat(3,1fr);align-self:auto}.dj .kp button{min-height:60px}}@media(orientation:portrait){.dj .bd{flex:1;min-height:0;display:flex;flex-direction:column}}'
    + '@media(max-height:480px){.dj .tp{padding:4px 8px}.dj .tp>button{min-height:44px;font-size:15px}.dj .ps div{padding:1px 4px 3px;font-size:14px}.dj .ps u{margin-top:1px}.dj .tk{height:84px}.dj .tk img:not(.on){display:none}.dj .bb{min-height:62px;padding:3px 8px;font-size:15px;line-height:1.25}.dj .bb button{width:40px;height:40px}.dj .cl{padding:4px 10px;gap:4px}.dj .fm{font-size:36px}.dj .fm small{font-size:14px}.dj .hn{font-size:16px;line-height:1.2}.dj .hr{min-height:44px}.dj .hr button{min-height:44px;font-size:15px}.dj .kp{grid-template-columns:repeat(4,1fr);gap:5px}.dj .kp button{min-height:44px;font-size:21px}.dj .kp .ok,.dj .kp .bs{font-size:15px}.dj .c4 button{min-height:54px;font-size:26px}.dj .go{min-height:56px;font-size:20px}.dj .pn{gap:8px;padding:8px}.dj .pn .cd{padding:8px 14px;font-size:17px;line-height:1.35}.dj .sh{grid-template-columns:repeat(5,1fr);gap:6px}.dj .sh img{width:70px}.dj .sh button{font-size:16px;padding:4px}.dj .hm0 h1{font-size:18px;padding:1px 14px}.dj .hm0{gap:5px;padding-bottom:6px}.dj .hm0 p{font-size:13px;padding:2px 10px;width:auto}.dj .su{min-height:48px;font-size:16px}.dj .mk{width:min(60vw,72vh)}.dj .mk div{font-size:15px}}'
    + '@media(prefers-reduced-motion:reduce){.dj *{animation:none!important;transition:none!important}}';
  function css() { if (document.getElementById('djcss')) return; var c = document.createElement('style'); c.id = 'djcss'; c.textContent = CSS; document.head.appendChild(c); }
  function url(o, f) { return root.DOJO_IN && root.DOJO_IN[f] || (o.dir || '') + f + (o.v || ''); }   // DOJO_IN＝1枚の見本にまとめた時の中身
  function load(o) { return KU ? Promise.resolve() : root.DOJO_IN ? (KU = root.DOJO_IN['kuku.json'], Promise.resolve()) : fetch(url(o, 'kuku.json')).then(function (r) { return r.json(); }).then(function (j) { KU = j; }); }
  var AU = null, want = '';
  // 声。終わるまで待てる。音が出ない端末でも、長くて5秒で進む
  function voice(o) {
    AU = AU || new Audio(); var stop = false;
    return { say: function (no) { want = no; if (stop) return Promise.resolve(); return new Promise(function (ok) { var t, t0 = Date.now(), cut = false, f = function () { clearTimeout(t); AU.onended = AU.onerror = null; var d = cut || root.DJT ? 0 : 1200 - (Date.now() - t0); if (d > 0) setTimeout(ok, d); else ok(); }; if (AU.cut) AU.cut(); AU.cut = function () { cut = true; f(); }; AU.src = url(o, 'koe/' + no + '.mp3'); AU.onended = AU.onerror = f; t = setTimeout(f, root.DJT || 5600); if (root.DJT) AU.muted = true; var p = AU.play(); if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError') f(); }); }); }, end: function () { stop = true; if (AU.cut) AU.cut(); AU.cut = null; AU.pause(); } };
  }
  function text(no) { for (var i = 0; i < KU.say.length; i++) if (KU.say[i][0] === no) return KU.say[i][1]; return ''; }
  function frame(o, html) { css(); var W = document.createElement('div'); W.className = 'dj dojo'; W.style.backgroundImage = 'url("' + url(o, 'img/haikei.webp') + '")'; W.innerHTML = html + '<div class="cr">VOICEVOX:九州そら</div>'; o.box.innerHTML = ''; o.box.appendChild(W); return W; }

  function home(o) {
    return load(o).then(function () {
      var st = o.st || {}, op = o.open || [1, 2, 3, 4, 5, 6, 7, 8, 9], nx = op.filter(function (n) { return !st[n]; })[0], h = '', n;
      for (n = 1; n < 10; n++) h += '<button data-d="' + n + '"' + (op.indexOf(n) < 0 ? ' disabled' : '') + (n === nx ? ' class="on"' : '') + '><img alt="" src="' + url(o, 'img/' + (st[n] ? 'maki' : 'maki0') + '.webp') + '">' + n + 'のだん<small>' + (op.indexOf(n) < 0 ? 'じゅんび中' : st[n] ? '「' + KU.waza[n - 1] + '」' : (o.half || {})[n] ? 'つづきから' : 'ねむっている') + '</small></button>';
      var W = frame(o, '<div class="tp"><button data-x>🚪 もどる</button></div><div class="hm0"><h1>九つの まきもの</h1><p>' + text('home') + '</p><div class="sh">' + h + '</div></div>'), V = voice(o); V.say('home');
      return new Promise(function (ok) { W.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; V.end(); if (o.sound) o.sound('tap'); W.remove(); ok(+b.dataset.d || 0); }); });
    });
  }

  function play(o) {
    return load(o).then(function () { return new Promise(function (done) {
      var n = o.dan, ck = o.mode === 'check', S = o.at && o.at.dan === n && !ck ? o.at : { dan: n, st: 0, k: 1, q: null, n: 0 }, res = { dan: n, clear: false, solo: 0, help: 0, log: [] }, V = voice(o), dead = false, snd = function (x) { if (o.sound) o.sound(x); }, idle = 0;
      var W = frame(o, '<div class="tp"><button data-x>🚪 やめる</button><div class="ps">' + (ck ? '<div>おぼえているかな<u></u></div>' : ['①のぼり', '②くだり', '③ばらばら'].map(function (t) { return '<div>' + t + '<u></u></div>'; }).join('')) + '</div></div><div class="bd"><div class="md"><div class="tk"><img class="te" alt="先生"><div class="bb"><span></span><button data-r aria-label="もう1かい きく">🔊</button></div><img class="yo" alt="きみ"></div><div class="tr"><div class="gd"></div></div></div><div class="cl"><div class="fm"><div class="a"></div><div>×</div><div class="b"></div><div>＝</div><div class="z"></div></div><div class="hr"><div class="hn"></div><button data-h>💡 ヒント</button></div><div class="ct"></div></div></div>');
      W.querySelector('.md').style.backgroundImage = W.style.backgroundImage; var $ = function (q) { return W.querySelector(q); }, gd = $('.gd'), last = '', pw = 0, now = { k: 0, hide: false };
      face(false); $('.yo').src = o.me || url(o, '../img/people/kodomo_idle.webp');
      function face(joy) { $('.te').src = url(o, '../img/people/kenshi_' + (joy ? 'joy' : 'idle') + '.webp'); }
      function fin() { if (dead) return; dead = true; clearTimeout(idle); V.end(); if (res.clear) keep(); removeEventListener('resize', fit); document.removeEventListener('visibilitychange', vis); W.remove(); done(res); }
      function vis() { if (document.hidden) AU.pause(); } document.addEventListener('visibilitychange', vis);
      function keep() { if (!ck && o.save) o.save(res.clear ? null : JSON.parse(JSON.stringify(S))); }
      function wait(ms) { return new Promise(function (ok) { setTimeout(function () { if (!dead) ok(); }, root.DJT ? Math.min(ms, root.DJT) : ms); }); }
      function say(no) { last = no; return V.say(no).then(function () { return dead ? new Promise(function () {}) : 0; }); }
      // だれの番か：話す人だけ大きく・明るく。ふきだしの しっぽも その人へ
      function turn(w, html) { $('.te').classList.toggle('on', w === 's'); $('.yo').classList.toggle('on', w === 'y'); $('.bb').className = 'bb ' + w; $('.bb span').innerHTML = html; }
      function tell(no, w) { turn(w || 's', text(no)); return say(no); }
      function hint(t) { $('.hn').textContent = t || ''; }
      $('[data-r]').onclick = function () { if (last) V.say(last); };
      $('[data-x]').onclick = function () { if (res.clear) return; res.stop = true; keep(); panel('<h2>やめる？</h2>できた ところは のこるよ。', [['n', 'つづける'], ['y', 'やめる', 1]]).then(function (v) { if (v === 'y') fin(); else res.stop = false; }); };
      function btn(l, box) {   // 出してすぐ（0.4秒）は受けない。前の連打で次が押されないように
        box.innerHTML = l.map(function (x) { return '<button class="' + (x[2] ? 'su' : 'go') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join(''); return pick(box);
      }
      function pick(box) { var t0 = Date.now(); return new Promise(function (ok) { box.onclick = function (e) { var b = e.target.closest('button'); if (dead || !b || b.disabled || Date.now() - t0 < (root.DJT ? 0 : 400)) return; box.onclick = null; snd('tap'); ok(b.dataset.v); }; }); }
      function panel(html, l) { var p = document.createElement('div'); p.className = 'pn'; p.innerHTML = (/^<div class="mk/.test(html) ? html : '<div class="cd">' + html + '</div>') + '<div class="bt"></div>'; W.appendChild(p); W.classList.add('pz'); return btn(l, p.lastChild).then(function (v) { p.remove(); if (!W.querySelector('.pn')) W.classList.remove('pz'); return v; }); }
      function prog(c) { var l = W.querySelectorAll('.ps div'), s = ck ? 0 : S.st; [].forEach.call(l, function (d, i) { d.className = i < s ? 'ok' : i === s ? 'on' : ''; var m = ck ? 3 : 9, h = ''; for (var j = 0; j < m; j++) h += '<i' + (i < s || i === s && j < c ? ' class="f"' : '') + '></i>'; d.lastChild.innerHTML = h; }); }
      function form(k, z, lab) { $('.fm .a').innerHTML = n + '<small>' + (lab ? '1さらに ' + n + 'こ' : '&nbsp;') + '</small>'; $('.fm .b').innerHTML = (k || '&nbsp;') + '<small>' + (lab ? (k || 0) + 'さら' : '&nbsp;') + '</small>'; $('.fm .z').className = 'z' + (z === '' || z == null ? ' q' : typeof z === 'string' ? ' q' : ''); $('.fm .z').innerHTML = '<b>' + (z === '' || z == null ? '？' : z) + '</b><small>' + (lab ? 'ぜんぶで' : '&nbsp;') + '</small>'; }

      // ---- さら ---- 9つの場所は いつも同じ。k枚目までを出す
      function fit() { var b = $('.tr'), w = b.clientWidth, h = b.clientHeight; if (!w || !h) return; pw = Math.min(w / 3 * .94, h / 3 * .9 / .79, 210); var gw = Math.min(w, pw * 3 / .92), gh = Math.min(h, pw * .79 * 3 / .84); gd.style.cssText = 'width:' + gw + 'px;height:' + gh + 'px;left:' + (w - gw) / 2 + 'px;top:' + (h - gh) / 2 + 'px'; draw(); }
      function plate(cls) { var m = pw * .235, l = XY[n], h = '<div class="p ' + (cls || '') + '" style="width:' + pw + 'px;height:' + pw * .79 + 'px"><img class="s" alt="" src="' + url(o, 'img/sara.webp') + '">'; l.forEach(function (c) { h += '<img alt="" src="' + url(o, 'img/mikan.webp') + '" style="width:' + m + 'px;left:' + (pw * .5 + (c[0] - 1) * pw * .225 - m / 2) + 'px;top:' + (pw * .375 + (c[1] - 1) * pw * .185 - m / 2) + 'px">'; }); return h + '</div>'; }
      // a＝{ k 枚数, hide 絵なし, go 次に置く場所を光らせる, take さいごの1さらを光らせる, tag {番号:字}, fresh 今置いた }
      function draw(a) { if (a) now = a; a = now; var h = ''; for (var i = 1; i < 10; i++) { h += '<button class="sl" data-i="' + i + '"' + (a.go && i === a.k + 1 || a.take && i === a.k ? '' : ' tabindex="-1"') + ' aria-label="' + i + 'さらめ">'; if (a.hide) h += i === 5 ? '<img alt="ふた" src="' + url(o, 'img/futa.webp') + '" style="width:' + pw * 1.35 + 'px">' : ''; else if (i <= a.k) h += plate(a.fresh && i === a.k ? 'no' : '').replace('</div>', (a.take && i === a.k || a.mark === i ? '<span class="rg"></span>' : '') + (a.tag && a.tag[i] ? '<em>' + a.tag[i] + '</em>' : '') + '</div>'); else h += '<span class="gh' + (a.go && i === a.k + 1 ? ' go' : '') + '" style="width:' + pw * .8 + 'px;height:' + pw * .62 + 'px"></span>'; h += '</button>'; } gd.innerHTML = h; if (a.fresh) { a.fresh = false; requestAnimationFrame(function () { requestAnimationFrame(function () { var e = gd.querySelector('.no'); if (e) e.classList.remove('no'); }); }); } }
      var ro = root.ResizeObserver && new ResizeObserver(fit); if (ro) ro.observe($('.tr')); addEventListener('resize', fit); fit();
      // 光っている さら（場所）か、下のボタンの どちらでも
      function tapSlot(i, label) { var ct = $('.ct'); return new Promise(function (ok) { var f = function () { gd.onclick = ct.onclick = null; ct.innerHTML = ''; ok(); }; btn([['g', label]], ct).then(f); var t0 = Date.now(); gd.onclick = function (e) { var b = e.target.closest('.sl'); if (b && +b.dataset.i === i && !dead && Date.now() - t0 > (root.DJT ? 0 : 300)) { snd('tap'); f(); } }; }); }

      // ① のぼり：1さら置く → 先生が読む → きみの番（まねして言う）→ 次を置く
      async function nobori() {
        $('[data-h]').style.visibility = 'hidden';
        prog(S.k - 1); draw({ k: S.k - 1 }); $('.fm').style.opacity = S.k > 1 ? '' : '0'; form(S.k > 1 ? S.k - 1 : 0, S.k > 1 ? n * (S.k - 1) : 0, true); hint('');
        tell('up');
        for (; S.k < 10; S.k++) {
          var k = S.k; draw({ k: k - 1, go: true }); await tapSlot(k, k === 1 ? 'おさらを おく' : 'もう 1さら おく'); draw({ k: k, fresh: true, tag: k > 1 ? tg(k, '＋' + n) : null }); snd('put'); $('.fm').style.opacity = ''; form(k, n * k, true); prog(k); keep();
          turn('s', '<b>' + KU.yomi[n - 1][k - 1] + '</b>'); await say('k' + n + k); turn('y', '<small>きみの ばん：まねして 言おう</small><b>' + KU.yomi[n - 1][k - 1] + '</b>'); if (k < 3) await V.say('you'); await wait(900); last = 'k' + n + k; if (k === 9) await btn([['n', 'いえた']], $('.ct')).then(function () { $('.ct').innerHTML = ''; });
        }
        S.st = 1; S.k = 9; keep();
      }
      function tg(i, t) { var r = {}; r[i] = t; return r; }
      // 助け：1＝絵、2＝1つ前の答えに1さらぶん たす、3＝1さらずつ数える。いつも絵つき。言い終わったら、問題を出し直して きみの番へ
      async function help(k, lv, ire) {
        var i, t = {}; $('[data-h]').classList.remove('lit');
        if (lv === 1) { draw({ k: k }); form(k, '', true); hint('ぜんぶで 何こ？'); await tell('e'); }
        else if (lv === 2 && k > 1) { t[k - 1] = (k - 1) + 'さらで ' + n * (k - 1); t[k] = '＋' + n; draw({ k: k, tag: t, mark: k }); form(k, '', true); hint(n * (k - 1) + ' ＋ ' + n + ' ＝ ？'); await tell('mae'); }
        else { draw({ k: k }); form(k, '', true); hint(n + 'こずつ、' + k + 'さら。'); await tell('kazu'); for (i = 1; i <= k; i++) { t[i] = n * i; draw({ k: k, tag: t, mark: i }); await V.say('n' + n * i); await wait(120); } hint('さいごの 数は？'); await tell(ire); }
        toi(k);
      }
      function toi(k) { turn('y', '<small>きみの ばん</small><b>' + n + ' × ' + k + ' は？</b>'); last = 'q' + n + k; }
      // 1つ答えるまで。ans(だめだった数の一覧)→入れた数。1人で1回目にできたら true
      async function solve(k, ans, st, ire) {   // st＝助けの始まり（絵が見えている時は1、無い時は0）
        var z = n * k, miss = 0, bad = [], t0 = Date.now(), early = false, lv = st; $('[data-h]').style.visibility = ''; $('[data-h]').classList.remove('lit');
        for (;;) {
          var v = await ans(bad, !miss && !early);
          if (dead) return new Promise(function () {});
          clearTimeout(idle); $('[data-h]').onclick = null;
          if (v === 'e') { early = true; await help(k, Math.min(3, ++lv), ire); continue; }
          res.log.push([n, k, v, Date.now() - t0]); if (v === z) break;
          bad.push(v); miss++; snd('put'); await help(k, Math.min(3, ++lv), ire);
        }
        $('[data-h]').style.visibility = 'hidden'; snd('ok'); face(true); hint(''); form(k, z, true); turn('s', '<b>' + KU.yomi[n - 1][k - 1] + '</b>'); await say('k' + n + k); face(false); if (miss || early) res.help++; else res.solo++; return !miss && !early;
      }
      // ② くだり：絵は見える。4つから えらぶ → 1さら とる
      async function kudari() {
        prog(9 - S.k); draw({ k: S.k }); form(S.k, '', true); hint('');
        for (; S.k > 0; S.k--) {
          var k = S.k, l = C.four(n, k); draw({ k: k }); form(k, '', true); toi(k); say('q' + n + k);
          await solve(k, function (bad) { var b = document.createElement('div'); b.className = 'c4'; b.innerHTML = l.map(function (x) { return '<button data-v="' + x + '"' + (bad.indexOf(x) < 0 ? '' : ' disabled') + '>' + x + '</button>'; }).join(''); $('.ct').innerHTML = ''; $('.ct').appendChild(b); return Promise.race([pick(b), hbtn()]).then(function (v) { b.onclick = null; b.remove(); return v === 'e' ? v : +v; }); }, 1, 'era'); prog(10 - k);
          if (k > 1) { draw({ k: k, take: true }); turn('y', text('toru')); if (k > 7) say('toru'); await tapSlot(k, '1さら とる'); snd('put'); }
          keep();
        }
        S.st = 2; S.q = C.order([1, 2, 3, 4, 5, 6, 7, 8, 9]); S.d = []; keep();
      }
      // ヒントのボタン。手が止まったら光り、もっと止まったら自動で助けを出す
      function hbtn(auto) { var h = $('[data-h]'); clearTimeout(idle); return new Promise(function (ok) { h.onclick = function () { clearTimeout(idle); h.onclick = null; h.classList.remove('lit'); snd('tap'); ok('e'); }; idle = setTimeout(function () { if (dead || !h.onclick) return; h.classList.add('lit'); if (!W.querySelector('.pn')) V.say('hin'); if (!auto || ck) return; idle = setTimeout(function f() { if (dead || !h.onclick) return; if (W.querySelector('.pn')) idle = setTimeout(f, 5000); else h.onclick(); }, C.AUTO - C.WAIT); }, C.WAIT); }); }
      function keys(first) {   // 数字を入れる。first＝まだ助けが無い時
        var ct = $('.ct'), v = '', b = document.createElement('div'), t0 = Date.now(); b.className = 'kp'; b.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (x) { return '<button data-n="' + x + '">' + x + '</button>'; }).join('') + '<button data-n="b" class="bs">けす</button><button class="ok" data-n="k" disabled>こたえ</button>'; ct.innerHTML = ''; ct.appendChild(b);
        return new Promise(function (ok) {
          var end = function (x) { clearTimeout(idle); $('[data-h]').onclick = null; b.remove(); ok(x); }, arm = function () { hbtn(first).then(end); }; arm();
          b.addEventListener('pointerdown', function (e) { var c = e.target.closest('button'); if (!c || c.disabled || dead || Date.now() - t0 < (root.DJT ? 0 : 250)) return; e.preventDefault(); var x = c.dataset.n; snd('tap'); arm(); if (x === 'k') return end(+v); v = x === 'b' ? v.slice(0, -1) : v.length < 2 ? (v === '0' ? '' : v) + x : v; $('.fm .z b').textContent = v || '？'; b.querySelector('.ok').disabled = !v; });
        });
      }
      function ask(k) { draw({ k: k, hide: true }); form(k, ''); hint(''); toi(k); say('q' + n + k); return solve(k, function (bad, first) { $('.fm .z').className = 'z q'; $('.fm .z b').textContent = '？'; return keys(first); }, 0, 'ire'); }
      // ③ ばらばら：絵は ふたの中。1人でできた計算から消える
      async function bara() {
        S.q = S.q || C.order([1, 2, 3, 4, 5, 6, 7, 8, 9]); S.d = S.d || []; prog(S.d.length); draw({ k: 0, hide: true });
        for (var c = 0; S.q.length; ) { if (c++ >= C.MAX) return false; var ok = await ask(S.q[0]); if (ok && S.d.indexOf(S.q[0]) < 0) S.d.push(S.q[0]); S.q = C.next(S.q, ok, S.d); prog(S.d.length); keep(); if (!ok && S.q.length) { if (c < C.MAX) await tell('ato'); } else await wait(250); }
        return true;
      }
      async function check() { var l = C.order([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), g = 0; prog(0); $('[data-h]').style.visibility = 'hidden'; draw({ k: 0, hide: true }); await tell('tashi'); for (var i = 0; i < 3; i++) { if (await ask(l[i])) g++; prog(i + 1); } return g === 3; }
      function maki(c) { return '<div class="mk"><img alt="" src="' + url(o, 'img/hiraku.webp') + '"><div>' + n + 'のだん ' + (ck ? 'おぼえていた！' : 'クリア') + '<b>' + KU.waza[n - 1] + '</b><span>どうじょうだけの わざ</span><small>おぼえた しるし</small><span class="hm" role="img" aria-label="おぼえた しるし ' + c + 'こ">' + [0, 1, 2].map(function (i) { return '<i' + (i < c ? ' class="f"' : '') + '></i>'; }).join('') + '</span></div></div>'; }
      function steps(i) { return '<div class="ln">' + ['①のぼり', '②くだり', '③ばらばら'].map(function (t, j) { return '<s' + (j === i ? ' class="on"' : '') + '>' + (j < i ? '✓ ' : '') + t + '</s>'; }).join('') + '</div>'; }
      async function gate(i, no) { face(true); S.k = S.st === 1 ? 9 : S.k; V.say(no); var v = await panel('<h2>' + ['', '①のぼり できた！', '②くだり できた！'][i] + '</h2>' + steps(i) + text(no), [['g', 'はじめる'], ['x', 'きょうは ここまで', 1]]); face(false); if (v === 'x') { res.stop = true; keep(); fin(); await new Promise(function () {}); } }
      (async function () {
        if (ck) { var g = await check(); res.clear = g; if (g) { snd('win'); V.say('oboe'); face(true); await panel(maki(Math.min(3, (o.times || 1) + 1)), [['o', 'おわり']]); } else { V.say('mada'); await panel('<h2>もう少し</h2>' + text('mada'), [['o', 'おわり']]); } return fin(); }
        if (S.st === 0 && S.k === 1) { $('.fm').style.opacity = '0'; prog(0); V.say('d' + n); var go = await panel('<h2>' + n + 'のだん</h2>1つの おさらに、' + n + 'こずつ。' + steps(0) + '3つ できたら、わざの まきものが もらえるよ。', [['g', 'はじめる'], ['s', 'おぼえている<br>③から やる', 1], ['b', 'もどる', 1]]); if (go === 'b') return fin(); if (go === 's') { $('.fm').style.opacity = ''; S.st = 2; S.q = null; S.d = []; } }
        if (S.st === 0) { await nobori(); await gate(1, 'down'); } if (S.st === 1) { await kudari(); await gate(2, 'bara'); }
        if (!await bara()) { res.stop = true; keep(); await Promise.race([say('kyou'), wait(50)]); await panel('<h2>よく がんばったね</h2>' + text('kyou'), [['o', 'おわり']]); return fin(); }
        res.clear = true; snd('win'); face(true); V.say('c' + n); await panel(maki(1), [['n', 'つぎへ']]); V.say('tasu'); await panel('<h2>「' + KU.waza[n - 1] + '」を 手に入れた！</h2>' + text('tasu'), [['o', 'おわり']]); fin();
      })();
    }); });
  }
  root.Dojo = { play: play, home: home, C: C };
})(typeof window !== 'undefined' ? window : globalThis);
