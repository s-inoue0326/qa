// 「2人で こうげき！」（連携わざ）を、字を読まなくても分かるように見せる（本人 2026-12-31「子供が分かっていません。押して何がどうなるか分かっていません」）
//   pic() ボタンと問題の上の小さい絵「主人公＋仲間 ▶ 敵に大きい星」／demo() はじめて出た時の短い動く見本「ボタンを押す → 問題に○ → 2人で当たる」（約4秒、さわると終わる）
//   wait() 問題の間、2人が構えて待つ／cmp() 当たった後に「いつも」と「2人で」の数を、星の大きさで並べる
// 絵は今ある立体の物だけ（img/chu/hoshi_on 星、img/shizu/gyu2 ブロックのかけら、戦っている3人の本物の絵）。線や平らな図形の光は足さない
// 決まり（倍率・いつ出るか）は変えない。README「連携わざ」
(function (root) {
  'use strict';
  var STAR = 'img/chu/hoshi_on.webp', TE = 'img/shizu/yubi.webp', BITS = 'img/shizu/gyu2.webp';
  var CSS = '.fu-p{display:inline-flex;align-items:flex-end;flex:none;height:1em;font-size:56px}.fu-p>img,.fu-p>span{height:1em;width:auto;display:block}.fu-p>img{width:1.3em;height:1.3em;max-width:none;margin:-.2em -.18em -.1em -.22em;object-fit:contain;object-position:50% 100%}.fu-p>img+img{margin-left:-.3em}.fu-p .fl{transform:scaleX(-1)}.fu-p>i{font-style:normal;font-size:.36em;line-height:2.77em;color:#fff;margin:0 .12em;text-shadow:none}.fu-p>span{position:relative;width:1.24em}.fu-p>span img{position:absolute;object-fit:contain}.fu-p .st{inset:-8% auto auto -4%;width:108%;height:116%}.fu-p .fo{left:8%;bottom:2%;width:84%;height:84%;filter:drop-shadow(0 0 1px #2b2340) drop-shadow(0 1px 1px rgba(43,35,64,.8))}.fu-p>img,.fu-p .fo{transform-origin:50% 100%}'
    + '.reb.fu{padding:4px 47px 4px 4px;gap:5px;min-height:66px;font-size:19px;line-height:1.2;text-align:left}.reb.fu .fu-p{font-size:50px}.reb.fu .fu-t{display:block;white-space:nowrap}.reb.fu .fo{animation:fu-h .5s ease-in-out infinite alternate}@keyframes fu-h{to{transform:translate(5%,-3%) rotate(6deg)}}.still .reb.fu .fo{animation:none}'
    + '.flw .y .fu-p{font-size:46px}.flw .y:has(.fu-p){background:#e23a68}.flw .y:has(.fu-p)>i{color:#fff}@media(orientation:portrait),(max-height:500px){.arena:has(.reb.fu) .tmb:not(.big){top:150px}}.fu-q{position:absolute;z-index:13;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;font-size:24px;font-weight:900;line-height:1;background:#fff;color:#c22a56;display:grid;place-items:center}.fu-v{position:absolute;inset:0;z-index:14;background:rgba(24,12,46,.55);cursor:pointer}'
    + '.fu-w .in{animation:fu-w .55s ease-in-out infinite alternate;transform-origin:50% 100%}@keyframes fu-w{from{transform:translateX(-2%) scale(1,.97)}to{transform:translateX(3%) scale(1,1.02)}}.still .fu-w .in{animation:none}'
    + '.fu-d{position:absolute;z-index:14;left:50%;top:50%;width:min(94%,520px);aspect-ratio:2/1;max-height:92%;margin:0;transform:translate(-50%,-50%);border:5px solid #fff;border-radius:22px;overflow:hidden;background-size:cover;background-position:50% 100%;box-shadow:0 0 0 4px #2b2340}.fu-d>img{position:absolute;object-fit:contain;object-position:50% 100%}.fu-d .h{left:3%;bottom:5%;width:27%;height:66%}.fu-d .p{left:22%;bottom:3%;width:25%;height:54%}.fu-d .f{right:6%;bottom:5%;width:32%;height:68%}.fu-d .s{right:-3%;bottom:-4%;width:50%;height:100%;opacity:0}.fu-d .b{right:-3%;bottom:0;width:50%;height:96%;opacity:0}.fu-d .hp{position:absolute;right:7%;top:7%;width:32%;height:16px;border:3px solid #2b2340;border-radius:9px;background:#5a5068;overflow:hidden}.fu-d .hp i{display:block;height:100%;width:100%;background:#4fc04a;transform-origin:0 50%}.fu-d .fl{scale:-1 1}'
    + '.fub.fu{display:flex;align-items:center;gap:5px;min-height:60px;padding:3px 47px 3px 5px;font-size:19px;text-align:left}.fub.fu .fu-p{font-size:46px}.fu-p>b.fz{display:block;overflow:hidden;position:relative;width:1.15em;height:1.2em;margin:-.2em 0 -.02em}.fz i{position:absolute;left:50%;bottom:0;width:240%;aspect-ratio:1;transform:translate(-50%,20%) scaleX(-1);background-size:800% 500%;background-position:71.4286% 100%}'
    + '.arena.fu-y:has(>.reb,>.fub,>.tmb) .ygi{opacity:0}.arena>.fu.mi .fu-t{display:none}@media(max-width:480px),(max-height:500px){.arena>.fub.fu.mi,.arena>.reb.fu.mi{padding:3px 47px 3px 2px;min-height:50px}.arena>.fu.mi .fu-p{font-size:31px!important}.arena>.tmb.fu.mi{min-height:50px;padding:3px 4px}}.arena .tk-on{z-index:13}.tmb.fu{padding:3px 5px;background:linear-gradient(180deg,#5aa9ff,#2f62d9);color:#fff;border-color:#173a8c;text-shadow:0 2px 0 #173a8c}.tmb.fu.big{padding:4px 14px 4px 6px}.tmb.fu .fu-p{font-size:46px}.fu-p.ta .sm{scale:.8;transform-origin:50% 100%}.arena>.tmb.mi>span:not(.fu-p){display:none!important}.fu-k .tmb.fu,.fu-k .fub.fu{position:static!important;animation:none;pointer-events:none;scale:1.35}.fu-k .fub.fu{padding-right:12px}'
    + '.fu-d>.fz{position:absolute;left:18%;bottom:4%;width:34%;height:86%;opacity:0}.fu-d>.fz i{width:230%;transform:translate(-50%,19%) scaleX(-1)}.fu-d .g{left:9%;bottom:24%;width:26%;height:62%;opacity:0}'
    + '.fu-k{position:absolute;inset:0;display:grid;place-items:center;background:rgba(24,12,46,.5)}.fu-k .reb.fu{position:static!important;animation:none;pointer-events:none;font-size:22px;min-height:0;padding:8px 14px;gap:8px}.fu-k .reb.fu .fu-p{font-size:68px}.fu-k .te{position:absolute;z-index:12;left:50%;top:56%;width:22%;height:auto}.fu-k .mo{position:relative;width:52%;height:74%;display:grid;place-items:center;background:#fffaf0;border:4px solid #4a3a2a;border-radius:16px;color:#2b2340;font-weight:800;font-size:38px;white-space:nowrap}.fu-k .mo svg{height:80%;width:auto}.fu-k .mo b{color:#e0572b}.fu-k .mo .o{position:absolute;inset:3%;width:94%;height:94%;opacity:0}'
    + '@media(max-height:500px),(max-width:480px){.fu-k .mo{font-size:28px}.fu-k .reb.fu{font-size:17px}.fu-k .reb.fu .fu-p{font-size:52px}}@media(max-width:480px){.yov:has(.fu-b)>button{margin:0 0 0 auto;font-size:16px;padding:4px 10px}.fu-b .fu-p{font-size:36px}}'
    + '.fu-c{position:absolute;z-index:12;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:flex-end;gap:6px;padding:6px 18px 10px;background:rgba(43,35,64,.96);border:4px solid #fff;border-radius:22px;cursor:pointer;color:#fff;font-weight:800;white-space:nowrap}.fu-c>div{display:grid;justify-items:center;font-size:20px;line-height:1.3}.fu-c>div>span:first-child{position:relative;display:grid;place-items:center;width:var(--w);height:var(--w);background:url(' + STAR + ') 50% 50%/contain no-repeat;color:#2b2340;font-size:calc(var(--w)*.27);line-height:1;padding-top:6%}.fu-c>i{font-style:normal;font-size:30px;align-self:center;color:#ffd84d}.fu-c .n>span:first-child{filter:saturate(.35)}.fu-c .m{color:#ffd84d;font-size:26px}'
    + '.fu-c .fu-p{font-size:56px;margin:2px 0 4px}.fu-c .n .fu-p{gap:14px;font-size:38px}.fu-c .n .fu-p>img+img{margin-left:0}.fu-c.mo{align-items:center;gap:12px;font-size:23px;padding:10px 20px}.fu-c.mo .fu-p{font-size:54px}.fu-b{position:absolute;left:8px;bottom:8px;z-index:3;display:flex;padding:4px 8px;border-radius:16px;background:#e23a68;border:3px solid #fff;pointer-events:none}.fu-b .fu-p{font-size:min(50px,12vw)}.arena:has(.fu-c) .ygi{opacity:0}.reb.fu .tk-h{left:26%;top:88%}'
    + '@media(orientation:landscape) and (min-height:501px){.arena:not(:has(.fub)):has(.tmb:not(.big)) .reb.fu{top:70px;left:76px}}@media(max-width:480px){.reb.fu{min-height:58px;font-size:16px;padding:3px 46px 3px 5px;gap:5px}.reb.fu .fu-p{font-size:46px}.flw .y .fu-p{font-size:36px}}@media(max-width:480px),(max-height:500px){.fub.fu{min-height:50px;font-size:15px;padding:2px 45px 2px 4px;gap:4px}.fub.fu .fu-p{font-size:36px}.arena:has(.fub) .tmb.big>span:not(.fu-p){display:none}}@media(max-height:500px){.arena:has(.fub) .ygi,.arena:has(.reb.fu) .ygi{opacity:0}.arena:has(.reb.fu) .tmb:not(.big){top:70px;left:92px}.reb.fu,.reb.fu.dn2{min-height:50px;font-size:15px;padding:2px 46px 2px 5px;gap:5px}.reb.fu .fu-p{font-size:42px}.flw .y .fu-p{font-size:32px}.fu-d{width:auto;height:88%}.fu-c{padding:2px 12px 4px}.fu-c>div{font-size:16px}.fu-c .fu-p{font-size:34px}.fu-c .n .fu-p{font-size:26px}.reb.fu,.reb.fu.dn2{top:10px;left:92px}.fu-b .fu-p{font-size:38px}}';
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
    // 合体した姿＝合体の動きの絵の、さいごのこま。join が無い子は、主人公の よろこぶ姿
    function fused(U, join) { return join ? '<b class="fz"><i style="background-image:url(' + join + ')"></i></b>' : img(art(U.hero, 'joy'), fl(U.hero)); }
    M.gbtn = function (U, join) { return E.el('<button class="fub fu" data-yo="がったい"><span class="fu-p noruby" aria-hidden="true">' + duo(U, 'idle') + YA + fused(U, join) + '</span><span class="fu-t">' + (E.s().small ? 'がったい！' : '合体！') + '</span></button>'); };
    // 「ためる」の印：小さい主人公 ▶ 大きい星をせおって なぐる主人公＝強くなる
    M.tpic = function (U) { return '<span class="fu-p ta noruby" aria-hidden="true">' + img(art(U.hero, 'idle'), fl(U.hero), 'sm') + YA + '<span>' + img(STAR, 0, 'st') + img(art(U.hero, 'attack'), fl(U.hero), 'fo') + '</span></span>'; };
    // 合体のボタンがある時の並び：1段目に 合体・ためる、2段目に 2人で こうげき
    // ボタンの並び：左から 合体・2人で。両方ある時は、絵だけの短い形（mi）にして1段に。「ためる」は、となり → 上の空き → 下 の順で、空いている所へ。だれの顔も隠さずに置ける所が無い時（小さい画面で3つ重なった時だけ）は、「ためる」を出さない
    M.narabe = function (ar, fb, tb, rb) {
      if (!fb && !rb) return;
      if (fb && rb) [fb, rb].forEach(function (b) { b.classList.add('mi'); });
      if (tb && rb && !fb && (ar.clientHeight < 300 || ar.clientWidth < 480)) [rb, tb].forEach(function (b) { b.classList.add('mi'); });
      function put() {
        var A = ar.getBoundingClientRect(); if (!(tb || fb).isConnected || !A.width) return ro.disconnect();
        var low = ar.clientHeight < 300, x = fb && low ? 76 : 8, y = low ? 6 : 70, top = fb || rb, set = function (b, x, y) { b.style.setProperty('left', x + 'px', 'important'); b.style.setProperty('top', y + 'px', 'important'); };
        if (!fb && low && tb) set(rb, x = 92, y = 10); else if (!fb && (low || !tb)) { x = rb.offsetLeft; y = rb.offsetTop; } else set(top, x, y);
        if (fb && rb) { var side = x + fb.offsetWidth + 12, ps = document.querySelector('#ps'), R = ps && ps.getBoundingClientRect(), lim = low && R && R.left - A.left > x ? R.left - A.left : A.width; if (side + rb.offsetWidth + 4 <= lim) set(rb, side, y); else set(rb, 8, y + fb.offsetHeight + 8); }
        yagi(); if (!tb) return;
        tb.style.display = ''; var big = tb.classList.contains('big'); tb.classList.add('big'); var w = tb.offsetWidth, h = tb.offsetHeight; if (!big) tb.classList.remove('big');
        var NG = [].slice.call(document.querySelectorAll('.hmb,#ps,#bt,#pH,#pF')).concat(fb || [], rb || []).map(function (e) { return e.getBoundingClientRect(); }).concat([].slice.call(ar.querySelectorAll('.u')).map(function (u) { var q = u.getBoundingClientRect(); return { left: q.left + q.width * .2, right: q.right - q.width * .2, top: q.top, bottom: q.top + q.height * .5, width: q.width }; })).filter(function (r) { return r.width; });
        var last = fb && rb ? rb : top, low1 = Math.max(top.offsetTop + top.offsetHeight, last.offsetTop + last.offsetHeight), C = [[x + top.offsetWidth + 6, y], [last.offsetLeft + last.offsetWidth + 6, last.offsetTop]]; [76, 200, 270, 330].forEach(function (q) { C.push([q, 6]); }); C.push([8, low1 + 8]); C.push([A.width - w - 8, low1 + 8]);
        var Y = [].slice.call(ar.querySelectorAll('.ygi')).map(function (e) { return e.getBoundingClientRect(); }), free = function (NG) { return C.filter(function (c) { var l = A.left + c[0], t = A.top + c[1]; return l + w <= A.right && !NG.some(function (r) { return l < r.right + 2 && r.left < l + w + 2 && t < r.bottom + 2 && r.top < t + h + 2; }); })[0]; }, c = free(NG.concat(Y)) || free(NG); tb.style.display = c ? '' : 'none'; if (c) set(tb, c[0], c[1]); yagi();
      }
      // ヤギの札がボタンの下に半分かくれる時は、選んでいる間だけ しまう
      function yagi() { ar.classList.remove('fu-y'); var g = ar.querySelector('.ygi'), q = g && g.getBoundingClientRect(); if (q && [fb, rb, tb].some(function (b) { if (!b) return false; var k = b.getBoundingClientRect(); return k.left < q.right - 1 && q.left < k.right - 1 && k.top < q.bottom - 1 && q.top < k.bottom - 1; })) ar.classList.add('fu-y'); }
      var ro = new ResizeObserver(put); ro.observe(ar); put();
    };
    // 「？」と長押し：いつでも、自分で見本を見直せる
    M.help = function (btn, f, noq) {
      function put() { q.style.left = btn.offsetLeft + btn.offsetWidth - 49 + 'px'; q.style.top = btn.offsetTop + (btn.offsetHeight - 44) / 2 + 'px'; }   // 画面を回した時も、ボタンの中に置き直す
      var q = btn.q = E.el('<button class="fu-q noruby" aria-label="みほんを みる">？</button>'), t = 0, long = false; if (!noq) btn.after(q); put(); if (!noq && root.ResizeObserver) { var ro = new ResizeObserver(function () { if (q.isConnected) requestAnimationFrame(put); else ro.disconnect(); }); ro.observe(btn.parentNode); } q.addEventListener('click', f);
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); }); btn.addEventListener('pointerdown', function () { long = false; clearTimeout(t); t = setTimeout(function () { long = true; f(); }, 600); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (k) { btn.addEventListener(k, function () { clearTimeout(t); }); });
      btn.addEventListener('click', function (e) { if (long) { long = false; e.stopImmediatePropagation(); } }, true);
    };
    // 見本：ボタンを押す → 問題に答えて○ → 2人が走って、敵に大きく当たり、敵のHPがぐんとへる → ボタンの所へ小さくなって入る
    M.demo = async function (ar, U, btn, kind, join) {
      var old = ar.querySelector('.fu-v'); if (old) old.click(); var soft = T.still || E.s().opt.calm, V = E.el('<div class="fu-v"></div>'), d = E.el('<div class="fu-d noruby" role="img" aria-label="ボタンを おすと どうなるかの みほん" style="background-image:' + (ar.style.backgroundImage || '').replace(/"/g, "'") + '">' + img(STAR, 0, 's') + img(BITS, 0, 'b') + img(art(U.enemy, 'idle'), fl(U.enemy), 'f') + img(art(U.friend, 'idle'), fl(U.friend), 'p') + img(art(U.hero, 'idle'), fl(U.hero), 'h') + '<div class="hp"><i></i></div></div>'), $ = function (q) { return d.querySelector(q); }, stop = false, W;
      function live() { return !stop && btn.isConnected && d.isConnected; }
      V.addEventListener('click', function () { stop = true; V.remove(); }); V.appendChild(d); ar.appendChild(V); W = d.clientWidth; E.play('charge');
      // ①押す ②問題に○。問題の絵は、小さい子は線をつなぐ絵、ほかは たし算
      var sm = E.s().small, K = E.el('<div class="fu-k"></div>'), B2 = btn.cloneNode(true), te = E.el('<img class="te" src="' + TE + '" alt="">'); B2.querySelectorAll('.tk-h').forEach(function (x) { x.remove(); }); B2.classList.remove('tk-on', 'dn2'); B2.removeAttribute('style'); K.appendChild(B2); K.appendChild(te); d.appendChild(K);
      if (!soft) T.anim(te, [{ transform: 'translate(30%,40%)' }, { transform: 'none', offset: .55 }, { transform: 'none', offset: .8 }, { transform: 'translate(10%,14%)' }], 800, { fill: 'forwards' });
      await T.wait(450); if (!live()) return V.remove(); E.play('tap'); if (!soft) T.anim(B2, [{ transform: 'none' }, { transform: 'translateY(4px) scale(.93)' }, { transform: 'none' }], 260); await T.wait(480); if (!live()) return V.remove();
      if (kind !== 'gattai' && kind !== 'tame') {
      K.innerHTML = '<div class="mo">' + (sm ? '<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="9"><path stroke="#c98b3a" d="M18 82V18H82V82" pathLength="1" stroke-dasharray="1"/></g><g fill="#2b2340"><circle cx="18" cy="18" r="8"/><circle cx="82" cy="18" r="8"/><circle cx="18" cy="82" r="8"/><circle cx="82" cy="82" r="8"/></g></svg>' : '<span>3 ＋ 2 ＝ <b>？</b></span>') + '<svg class="o" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse cx="50" cy="50" rx="46" ry="43" fill="none" stroke="#e5383b" stroke-width="9" vector-effect="non-scaling-stroke"/></svg></div>'; var ln = $('.mo path'); if (ln && !soft) T.anim(ln, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 420, { fill: 'forwards' });
      await T.wait(480); if (!live()) return V.remove(); if (!sm) $('.mo b').textContent = '5'; await T.wait(180); if (!live()) return V.remove(); E.play('get'); if (soft) $('.o').style.opacity = 1; T.anim($('.o'), soft ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], 200, { fill: 'forwards' }); await T.wait(620); if (!live()) return V.remove();
      }
      K.remove(); if (kind === 'tame') { await tameD(); if (!live()) return V.remove(); } else if (kind === 'gattai') { await gattaiD(); if (!live()) return V.remove(); }
      function pose(q, u, p) { $(q).src = art(u, p); }
      // ためる：息をすって 大きくなり、はいて もどる。その間に、後ろの星が育つ
      async function tameD() {
        var g = E.el(img(STAR, 0, 'g')), h = $('.h'); d.insertBefore(g, h); if (soft) g.style.opacity = 1; E.play('charge');
        T.anim(g, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(.75)', offset: .5 }, { opacity: 1, transform: 'none' }], 1500, { fill: 'forwards' }); T.anim(h, [{ transform: 'none' }, { transform: 'scale(1.28)', offset: .5 }, { transform: 'none' }], 1500, { easing: 'ease-in-out' }); await T.wait(1550);
      }
      // 合体：2人が よって、ブロックが ちり、1人の 強い姿になる
      async function gattaiD() {
        var z = E.el(join ? fused(U, join) : '<b class="fz">' + img(art(U.hero, 'joy'), fl(U.hero)) + '</b>'); d.insertBefore(z, $('.s')); E.play('charge');
        T.anim($('.h'), [{ transform: 'none' }, { transform: 'translateX(' + W * .16 + 'px) scale(.8)' }], 520, { fill: 'forwards', easing: 'ease-in' }); T.anim($('.p'), [{ transform: 'none' }, { transform: 'translateX(' + W * .01 + 'px) scale(.8)' }], 520, { fill: 'forwards', easing: 'ease-in' }); await T.wait(540); if (!live()) return;
        $('.h').style.visibility = $('.p').style.visibility = 'hidden'; z.style.opacity = 1; E.play('win'); if (!soft) { var b = $('.b').cloneNode(); b.style.cssText = 'left:10%;right:auto'; d.appendChild(b); T.anim(b, [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.1)', offset: .6 }, { opacity: 0, transform: 'scale(1.35)' }], 700, { fill: 'forwards' }); T.anim(z, [{ transform: 'scale(.6)' }, { transform: 'scale(1.15)', offset: .6 }, { transform: 'none' }], 420); } await T.wait(700);
      }
      await T.wait(250); if (!live()) return V.remove(); if (kind !== 'gattai') { pose('.h', U.hero, 'attack'); if (kind !== 'tame') pose('.p', U.friend, 'attack'); } E.play('dodge');
      if (!soft) { (kind === 'gattai' ? [['.fz', 0.24, 0]] : kind === 'tame' ? [['.h', 0.36, 0], ['.g', 0.36, 0]] : [['.h', 0.36, 0], ['.p', 0.25, 0.13]]).forEach(function (x) { T.anim($(x[0]), [{ transform: 'none' }, { transform: 'translateX(-4%)', offset: .25 }, { transform: 'translate(' + W * x[1] * (x[2] ? 0.6 : 0.75) + 'px,' + -W * x[2] * 1.4 + 'px)', offset: .7 }, { transform: 'translate(' + W * x[1] + 'px,' + -W * x[2] + 'px)' }], 480, { fill: 'forwards', easing: 'ease-in' }); }); await T.wait(450); if (!live()) return V.remove(); }
      pose('.f', U.enemy, 'hit'); E.play('big'); if (soft) $('.s').style.opacity = 1;   // 動きを止める設定では、T.anim が何もしない
      T.anim($('.s'), soft ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.12) rotate(8deg)', offset: .6 }, { opacity: 1, transform: 'none' }], 320, { fill: 'forwards' });
      if (!soft) { T.anim($('.b'), [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.1)', offset: .6 }, { opacity: 0, transform: 'scale(1.35)' }], 800, { fill: 'forwards' }); T.anim($('.f'), [{ transform: 'none' }, { transform: 'translateX(9%) rotate(9deg)' }, { transform: 'translateX(4%) rotate(4deg)' }], 320, { fill: 'forwards' }); }
      T.anim($('.hp i'), [{ transform: 'none' }, { transform: 'scaleX(.18)' }], 600, { fill: 'forwards', easing: 'ease-out' }); setTimeout(function () { var i = $('.hp i'); if (i) i.style.background = '#e5533d'; }, 350);
      await T.wait(1350); if (!live()) return V.remove();
      var a = d.getBoundingClientRect(), b = btn.getBoundingClientRect(); if (!soft) await T.anim(d, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-50%) translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(' + b.width / a.width + ')', opacity: .3 }], 330, { easing: 'ease-in' }); V.remove();
    };
    // 問題の間：2人が構えて待つ。まちがえても そのまま（なくなっていないと分かる）
    M.wait = function (U, on) { [U.hero, U.friend].forEach(function (u) { u.classList.toggle('fu-w', !!on); }); };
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
