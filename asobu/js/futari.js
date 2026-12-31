// 「2人で こうげき！」（連携わざ）を、字を読まなくても分かるように見せる（本人 2026-12-31「子供が分かっていません。押して何がどうなるか分かっていません」）
//   pic() ボタンと問題の上の小さい絵「主人公＋仲間 ▶ 敵に大きい星」／demo() はじめて出た時の短い動く見本（約3秒、さわると終わる）
//   wait() 問題の間、2人が構えて待つ／cmp() 当たった後に「いつも」と「2人で」の数を、星の大きさで並べる
// 絵は今ある立体の物だけ（img/chu/hoshi_on 星、img/shizu/gyu2 ブロックのかけら、戦っている3人の本物の絵）。線や平らな図形の光は足さない
// 決まり（倍率・いつ出るか）は変えない。README「連携わざ」
(function (root) {
  'use strict';
  var STAR = 'img/chu/hoshi_on.webp', BITS = 'img/shizu/gyu2.webp';
  var CSS = '.fu-p{display:inline-flex;align-items:flex-end;flex:none;height:1em;font-size:56px}.fu-p>img,.fu-p>span{height:1em;width:auto;display:block}.fu-p>img{width:1.3em;height:1.3em;max-width:none;margin:-.2em -.18em -.1em -.22em;object-fit:contain;object-position:50% 100%}.fu-p>img+img{margin-left:-.3em}.fu-p .fl{transform:scaleX(-1)}.fu-p>i{font-style:normal;font-size:.36em;line-height:2.77em;color:#fff;margin:0 .12em;text-shadow:none}.fu-p>span{position:relative;width:1.24em}.fu-p>span img{position:absolute;object-fit:contain}.fu-p .st{inset:-8% auto auto -4%;width:108%;height:116%}.fu-p .fo{left:8%;bottom:2%;width:84%;height:84%;filter:drop-shadow(0 0 1px #2b2340) drop-shadow(0 1px 1px rgba(43,35,64,.8))}.fu-p>img,.fu-p .fo{transform-origin:50% 100%}'
    + '.reb.fu{padding:4px 47px 4px 4px;gap:5px;min-height:66px;font-size:19px;line-height:1.2;text-align:left}.reb.fu .fu-p{font-size:50px}.reb.fu .fu-t{display:block;white-space:nowrap}.reb.fu .fo{animation:fu-h .5s ease-in-out infinite alternate}@keyframes fu-h{to{transform:translate(5%,-3%) rotate(6deg)}}.still .reb.fu .fo{animation:none}'
    + '.flw .y .fu-p{font-size:46px}.flw .y:has(.fu-p){background:#e23a68}.flw .y:has(.fu-p)>i{color:#fff}@media(orientation:portrait),(max-height:500px){.arena:has(.reb.fu) .tmb:not(.big){top:150px}}.fu-q{position:absolute;z-index:12;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;font-size:24px;font-weight:900;line-height:1;background:#fff;color:#c22a56;display:grid;place-items:center}.fu-v{position:absolute;inset:0;z-index:14;background:rgba(24,12,46,.55);cursor:pointer}'
    + '.fu-w .in{animation:fu-w .55s ease-in-out infinite alternate;transform-origin:50% 100%}@keyframes fu-w{from{transform:translateX(-2%) scale(1,.97)}to{transform:translateX(3%) scale(1,1.02)}}.still .fu-w .in{animation:none}'
    + '.fu-d{position:absolute;z-index:14;left:50%;top:50%;width:min(94%,520px);aspect-ratio:2/1;max-height:92%;margin:0;transform:translate(-50%,-50%);border:5px solid #fff;border-radius:22px;overflow:hidden;background-size:cover;background-position:50% 100%;box-shadow:0 0 0 4px #2b2340}.fu-d>img{position:absolute;object-fit:contain;object-position:50% 100%}.fu-d .h{left:3%;bottom:5%;width:27%;height:66%}.fu-d .p{left:22%;bottom:3%;width:25%;height:54%}.fu-d .f{right:6%;bottom:5%;width:32%;height:68%}.fu-d .s{right:-3%;bottom:-4%;width:50%;height:100%;opacity:0}.fu-d .b{right:-3%;bottom:0;width:50%;height:96%;opacity:0}.fu-d .hp{position:absolute;right:7%;top:7%;width:32%;height:16px;border:3px solid #2b2340;border-radius:9px;background:#5a5068;overflow:hidden}.fu-d .hp i{display:block;height:100%;width:100%;background:#4fc04a;transform-origin:0 50%}.fu-d .fl{scale:-1 1}'
    + '.fu-c{position:absolute;z-index:12;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:flex-end;gap:6px;padding:6px 18px 10px;background:rgba(43,35,64,.96);border:4px solid #fff;border-radius:22px;cursor:pointer;color:#fff;font-weight:800;white-space:nowrap}.fu-c>div{display:grid;justify-items:center;font-size:20px;line-height:1.3}.fu-c>div>span:first-child{position:relative;display:grid;place-items:center;width:var(--w);height:var(--w);background:url(' + STAR + ') 50% 50%/contain no-repeat;color:#2b2340;font-size:calc(var(--w)*.27);line-height:1;padding-top:6%}.fu-c>i{font-style:normal;font-size:30px;align-self:center;color:#ffd84d}.fu-c .n>span:first-child{filter:saturate(.35)}.fu-c .m{color:#ffd84d;font-size:26px}'
    + '.fu-c .fu-p{font-size:56px;margin:2px 0 4px}.fu-c .n .fu-p{gap:14px;font-size:38px}.fu-c .n .fu-p>img+img{margin-left:0}.fu-c.mo{align-items:center;gap:12px;font-size:23px;padding:10px 20px}.fu-c.mo .fu-p{font-size:54px}.fu-b{display:none}html:has(.yov) .fu-b{position:fixed;left:8px;bottom:8px;z-index:90;display:flex;padding:4px 8px;border-radius:16px;background:#e23a68;border:3px solid #fff;pointer-events:none}.fu-b .fu-p{font-size:min(50px,12vw)}.arena:has(.fu-c) .ygi{opacity:0}.reb.fu .tk-h{left:26%;top:88%}'
    + '@media(orientation:landscape) and (min-height:501px){.arena:has(.tmb:not(.big)) .reb.fu{top:70px;left:76px}}@media(max-width:480px){.reb.fu{min-height:58px;font-size:16px;padding:3px 46px 3px 5px;gap:5px}.reb.fu .fu-p{font-size:46px}.flw .y .fu-p{font-size:36px}}@media(max-height:500px){.arena:has(.reb.fu) .ygi{opacity:0}.arena:has(.reb.fu) .tmb:not(.big){top:70px;left:92px}.reb.fu,.reb.fu.dn2{min-height:50px;font-size:15px;padding:2px 46px 2px 5px;gap:5px}.reb.fu .fu-p{font-size:42px}.flw .y .fu-p{font-size:32px}.fu-d{width:auto;height:88%}.fu-c{padding:2px 12px 4px}.fu-c>div{font-size:16px}.fu-c .fu-p{font-size:34px}.fu-c .n .fu-p{font-size:26px}.reb.fu,.reb.fu.dn2{top:10px;left:92px}html:has(.yov) .fu-b .fu-p{font-size:38px}}';
  if (root.document) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }

  // E＝{ s(), hero(), friendArt(id), el, play }、T＝時計
  function make(E, T) {
    var M = {};
    function img(src, fl, cls) { return '<img src="' + src + '" alt="" class="' + (cls || '') + (fl ? ' fl' : '') + '">'; }
    // 今 戦っている絵を、そのまま使う（着がえ・進化した姿・ボスも同じに見える）
    function art(u, p) { var a = u.querySelector('img[data-p=' + p + ']') || u.querySelector('img[data-p=idle]'); return a.getAttribute('src'); }
    function fl(u) { return u.classList.contains('flip'); }
    M.name = function () { return E.s().small ? 'ふたりで こうげき！' : '2人で こうげき！'; };
    // 絵の余白は子ごとにちがう。小さく描かれた子が豆つぶにならないように、体の大きさから広げる
    function fat(u, p, most) { var a = u.querySelector('img[data-p=' + p + ']') || u.querySelector('img[data-p=idle]'), b = root.Ookisa && a.naturalWidth && Ookisa.box(a); return b ? Math.max(1, Math.min(most, 0.8 / (b[3] - b[1]), 0.9 / (b[2] - b[0]))) : 1; }
    function z(h, k) { return h.replace('<img ', '<img style="scale:' + k.toFixed(2) + '" '); }
    function duo(U, p) { return img(art(U.hero, p), fl(U.hero)) + z(img(art(U.friend, p), fl(U.friend)), fat(U.friend, p, 1.6)); }
    var YA = '<i>▶\uFE0E</i>';
    M.pic = function (U) { return '<span class="fu-p noruby" aria-hidden="true">' + duo(U, 'attack') + YA + '<span>' + img(STAR, 0, 'st') + z(img(art(U.enemy, 'hit'), fl(U.enemy), 'fo'), fat(U.enemy, 'hit', 1.5)) + '</span></span>'; };
    // 戦いの外（ごはん）で使う小さい絵。h・a＝主人公と仲間の絵の一覧
    M.pic0 = function (h, a) { return '<span class="fu-p noruby" aria-hidden="true">' + img(h.idle, h.flip) + z(img(a.idle, a.flip), a.st === 1 ? 1.5 : 1.1) + YA + '<span>' + img(STAR, 0, 'st') + '</span></span>'; };
    M.btn = function (U, low) { return E.el('<button class="reb fu' + (low ? ' dn2' : '') + '" data-yo="ふたりで こうげき">' + M.pic(U) + '<span class="fu-t">' + M.name().replace(' ', '<br>') + '</span></button>'); };
    // 「？」と長押し：いつでも、自分で見本を見直せる
    M.help = function (btn, f) {
      var q = btn.q = E.el('<button class="fu-q noruby" aria-label="みほんを みる">？</button>'), t = 0, long = false; btn.after(q); q.style.left = btn.offsetLeft + btn.offsetWidth - 49 + 'px'; q.style.top = btn.offsetTop + (btn.offsetHeight - 44) / 2 + 'px'; q.addEventListener('click', f);
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); }); btn.addEventListener('pointerdown', function () { long = false; clearTimeout(t); t = setTimeout(function () { long = true; f(); }, 600); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (k) { btn.addEventListener(k, function () { clearTimeout(t); }); });
      btn.addEventListener('click', function (e) { if (long) { long = false; e.stopImmediatePropagation(); } }, true);
    };
    // 見本：2人が走って、敵に大きく当たり、敵のHPがぐんとへる → ボタンの所へ小さくなって入る
    M.demo = async function (ar, U, btn) {
      var old = ar.querySelector('.fu-v'); if (old) old.click(); var soft = T.still || E.s().opt.calm, V = E.el('<div class="fu-v"></div>'), d = E.el('<div class="fu-d noruby" role="img" aria-label="ふたりで いっしょに こうげきする みほん" style="background-image:' + (ar.style.backgroundImage || '').replace(/"/g, "'") + '">' + img(STAR, 0, 's') + img(BITS, 0, 'b') + img(art(U.enemy, 'idle'), fl(U.enemy), 'f') + img(art(U.friend, 'idle'), fl(U.friend), 'p') + img(art(U.hero, 'idle'), fl(U.hero), 'h') + '<div class="hp"><i></i></div></div>'), $ = function (q) { return d.querySelector(q); }, stop = false, W;
      function live() { return !stop && btn.isConnected && d.isConnected; }
      V.addEventListener('click', function () { stop = true; V.remove(); }); V.appendChild(d); ar.appendChild(V); W = d.clientWidth; E.play('charge');
      function pose(q, u, p) { $(q).src = art(u, p); }
      await T.wait(650); if (!live()) return V.remove(); pose('.h', U.hero, 'attack'); pose('.p', U.friend, 'attack'); E.play('dodge');
      if (!soft) { [['.h', 0.36, 0], ['.p', 0.25, 0.13]].forEach(function (x) { T.anim($(x[0]), [{ transform: 'none' }, { transform: 'translateX(-4%)', offset: .25 }, { transform: 'translate(' + W * x[1] * (x[2] ? 0.6 : 0.75) + 'px,' + -W * x[2] * 1.4 + 'px)', offset: .7 }, { transform: 'translate(' + W * x[1] + 'px,' + -W * x[2] + 'px)' }], 480, { fill: 'forwards', easing: 'ease-in' }); }); await T.wait(450); if (!live()) return V.remove(); }
      pose('.f', U.enemy, 'hit'); E.play('big');
      T.anim($('.s'), soft ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.12) rotate(8deg)', offset: .6 }, { opacity: 1, transform: 'none' }], 320, { fill: 'forwards' });
      if (!soft) { T.anim($('.b'), [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.1)', offset: .6 }, { opacity: 0, transform: 'scale(1.35)' }], 800, { fill: 'forwards' }); T.anim($('.f'), [{ transform: 'none' }, { transform: 'translateX(9%) rotate(9deg)' }, { transform: 'translateX(4%) rotate(4deg)' }], 320, { fill: 'forwards' }); }
      T.anim($('.hp i'), [{ transform: 'none' }, { transform: 'scaleX(.18)' }], 600, { fill: 'forwards', easing: 'ease-out' }); setTimeout(function () { var i = $('.hp i'); if (i) i.style.background = '#e5533d'; }, 350);
      await T.wait(1350); if (!live()) return V.remove();
      var a = d.getBoundingClientRect(), b = btn.getBoundingClientRect(); if (!soft) await T.anim(d, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-50%) translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(' + b.width / a.width + ')', opacity: .3 }], 330, { easing: 'ease-in' }); V.remove();
    };
    // 問題の間：2人が構えて待つ。まちがえても そのまま（なくなっていないと分かる）
    // 小さい子の問題は画面いっぱいに開くので、すみに同じ絵を出しておく
    M.wait = function (U, on) { [U.hero, U.friend].forEach(function (u) { u.classList.toggle('fu-w', !!on); }); var b = document.querySelector('.fu-b'); if (b) b.remove(); if (on && E.s().small) document.body.appendChild(E.el('<div class="fu-b noruby">' + M.pic(U) + '</div>')); };
    function card(ar, d, ms) { ar.appendChild(d); var end; d.addEventListener('click', function () { if (end) end(); }); return Promise.race([T.wait(ms), new Promise(function (ok) { end = ok; })]).then(function () { d.remove(); }); }   // さわれば早く終わる
    // まちがえた時：なくなっていない事を、ボタンと同じ絵で見せる
    M.nokoru = function (ar, U) { var d = E.el('<div class="fu-c mo" role="status">' + M.pic(U) + '<span>また<br>できるよ！</span></div>'); var Y = root.Yomi; if (Y && Y.auto) Y.say('また ふたりで こうげき できるよ！'); if (!T.still) T.anim(d, [{ opacity: 0 }, { opacity: 1 }], 200); return card(ar, d, 1700); };
    // 当たった後：いつもの数と、2人での数。星の大きさは、数の比のまま
    M.cmp = async function (ar, usual, now, U) {
      if (!(usual > 0) || now < usual * 1.1) return; var w = Math.min(170, ar.clientWidth * 0.36, ar.clientHeight * 0.52), k = usual / now, kana = E.s().small;
      var d = E.el('<div class="fu-c" role="status"><div class="n"><span class="noruby" style="--w:' + w * k + 'px">' + usual + '</span><span class="fu-p noruby">' + duo(U, 'idle') + '</span>いつも</div><i class="noruby">▶\uFE0E</i><div class="m"><span class="noruby" style="--w:' + w + 'px">' + now + '</span><span class="fu-p noruby">' + duo(U, 'attack') + '</span>' + (kana ? 'ふたりで！' : '2人で！') + '</div></div>'), fin = card(ar, d, 3200);
      var m = d.querySelector('.m>span'); if (!T.still) T.anim(m, [{ transform: 'scale(' + k + ')' }, { transform: 'scale(' + k + ')', offset: .4 }, { transform: 'scale(1.12)', offset: .8 }, { transform: 'none' }], 750); E.play('get'); await fin;
    };
    return M;
  }
  root.Futari = { make: make };
})(typeof window !== 'undefined' ? window : globalThis);
