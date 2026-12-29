// 終わり方（2026-12-29、本人依頼「急に終わらせると反発がある。徐々に終わるように、心の準備ができるように」「目で見て分かる方がいい」）。親のリモコン（rimocon.js）の終わりで使う
// 1 夕焼け：終わりの10分前から、画面が少しずつ夕焼けの色になる（dusk。色をぬるのは yoru.js）
// 2 呼びに来る：5分前と1分前に、仲間が下から顔を出して、次にする事を絵と声で言う（visit）。遊びは止めない。さわる所のじゃまもしない
// 3 おしまいの場面：次にする事の部屋（ごはん・かばん・おふろ・ねる・おうち）で、仲間をさわって席に着かせる（lay）。自分の手で終わりにするため。さわらなくても、数秒ごとに1人ずつ自分で動く
// 4 タッチを3回（毎回 同じ「おしまいの きまり」。本人 12-29「儀式」）。どの部屋でも、同じ順・同じ数・同じ音・同じ言葉。変えない事に意味があるので、日によって変える飾りを足さない
//   決まった動きを自分の手ですると「自分で決めた」感じがもどる（Norton & Gino 2014、大人）。子どもは、くり返す中で効いてくる（Rybanska ら 2018、3か月）。ゲームの終わりで確かめた研究ではない
// 5 席が1つ空いていて「きみの ばん！」。字が読めない子でも分かるように、する事は絵と声で見せる。動きは20秒で止まり、1分で暗くなる（見続けたくなる画面にしない）。強さ・コイン・「早く遊ばないと損」は付けない
// 部屋の絵（img/owari/{部屋}_back.webp・_front.webp）は Blender。間に仲間の絵をはさむ。作り直しは img/owari/make.py
(function (root) {
  'use strict';
  var MIN = 60000, DUSK = 10, CALL = [5, 1];   // 分。DUSK＝夕焼けが始まる、CALL＝仲間が呼びに来る
  // 残り left と、入れた長さ all（ms）から、夕焼けの濃さ 0〜0.45。5分だけ入れた時は、5分かけて濃くなる
  function dusk(left, all) { var d = Math.min(DUSK * MIN, all || DUSK * MIN); return left <= 0 ? 0.45 : left >= d ? 0 : +(0.45 * (1 - left / d)).toFixed(3); }
  // 呼びに来る番。入れてすぐ（はじめの1分）は、時計が大きく出ているので来ない。-1＝まだ
  function turn(left, all) { for (var i = CALL.length - 1; i >= 0; i--) if (left > (i ? 8000 : 2 * MIN) && left <= CALL[i] * MIN) return all - left >= (i ? 30000 : MIN) ? i : -1; return -1; }   // ほかのお知らせが出ている間は待って、閉じてから来る（rimocon.js の call）
  var X = { dusk: dusk, turn: turn };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Owari = X;

  var D = document, me = D.currentScript, SRC = me && me.src || 'js/owari.js', DIR = SRC.replace(/js\/owari\.js.*$/, ''), VER = (/\?.*$/.exec(SRC) || [''])[0];
  X.pic = function (k, f) { return DIR + 'img/owari/' + k + '_' + f + '.webp' + VER; }; X.art = function (p) { return DIR + p; }; function ob(k) { return X.art('img/shizu/' + k + '.webp') + VER; }   // 立体の小物（Blender、img/shizu/make.py）
  // 部屋：wall＝上に続く壁の色、x・y＝席（部屋の絵の中の％。まん中は空けておく）、my＝自分の席、size＝仲間の大きさ、end＝席に着いた時の絵、call・done＝声、big＝着いた後の字
  var ROOM = {
    gohan: { wall: '#fedfac', x: [12.5, 30.6, 69.4, 87.5], y: 32, my: [50, 50], end: 'joy', call: 'なかまを さわって、せきに よんであげて。', done: 'みんな、すわったよ。つぎは、きみの せきだよ。', big: 'きみの せき！' },
    kaban: { wall: '#daeaea', x: [12.5, 30.6, 69.4, 87.5], y: 20, my: [50, 40], end: 'joy', call: 'なかまを さわって、でかける じゅんびを させてあげて。', done: 'みんな、じゅんび できたよ。つぎは、きみの かばんだよ。', big: 'きみの かばん！' },
    furo: { wall: '#caece7', x: [12.5, 30.6, 69.4, 87.5], y: 33, my: [50, 55], end: 'joy', call: 'なかまを さわって、おふろに いれてあげて。', done: 'みんな、はいったよ。つぎは、きみの ばんだよ。', big: 'きみの ばん！' },
    neru: { wall: '#3d4186', ink: '#fff', x: [12.5, 30.6, 69.4, 87.5], y: 25, my: [50, 48], end: 'sleep', call: 'なかまを さわって、ねかせてあげて。', done: 'みんな、ねたよ。つぎは、きみの おふとんだよ。', big: 'きみの おふとん！' },
    ie: { wall: '#ffd692', x: [9, 23, 79, 92], y: 10, my: null, end: 'joy', call: 'なかまを さわって、ばいばい しよう。', done: 'みんな、またね。いっぱい あそんだね。', big: 'またね！' }
  };
  var FING = function () { return '<img class="owf" src="' + ob('yubi') + '" alt="">'; };
  var css = '.ow{position:absolute;inset:0;overflow:hidden;color:#3a2a18;-webkit-user-select:none;user-select:none}.ow .ows{position:absolute;left:50%;bottom:0;width:100%;transform:translateX(-50%)}.ow .ows::before{content:"";display:block;padding-top:75%}.ows>img{position:absolute;inset:0;width:100%;height:100%;display:block}.ows>.owb{-webkit-mask-image:linear-gradient(transparent,#000 14%);mask-image:linear-gradient(transparent,#000 14%)}.ows>.owr{z-index:2;pointer-events:none}'
    + '.ow .owt{position:absolute;z-index:6;left:0;right:0;top:max(10px,env(safe-area-inset-top),calc((100vh - 75vw)*.5 - 60px));display:flex;align-items:center;justify-content:center;gap:16px;pointer-events:none}.owt p{margin:0;padding:8px 26px;border-radius:24px;background:#fffdf5;border:4px solid #3a2a18;font-size:clamp(26px,min(6.4vw,7vh),58px);font-weight:900;line-height:1.3;word-break:keep-all;max-width:86vw;text-align:center;box-sizing:border-box}.owt.owz p{animation:owz .7s ease-out}@keyframes owz{0%{transform:scale(.6)}60%{transform:scale(1.12)}}'
    // 仲間。はじめは手前の床（z 3）、席に着いたら部屋の絵の間（z 1）
    + '.ow .owp{position:absolute;z-index:3;width:25%;margin:0 0 0 -12.500%;padding:0;border:0;background:none;box-shadow:none;min-width:0;min-height:0;border-radius:0;transition:left .55s ease-in-out,bottom .55s cubic-bezier(.3,1.5,.5,1);-webkit-tap-highlight-color:transparent;touch-action:none}.ow .owp::before{content:"";display:block;padding-top:100%}.owp img{position:absolute;inset:0;width:100%;height:100%;opacity:0;background:none;border:0;box-shadow:none;animation:owh 1.6s ease-in-out infinite;transform-origin:50% 92%}.owp img.on{opacity:1}.owp img[src*="/kid/"][data-k=joy]{scale:1.4;transform-origin:50% 95.3%}.owp.fl{transform:scaleX(-1)}@keyframes owh{50%{transform:scale(1.03,.96)}}.owp.up{z-index:3}.owp.sit{z-index:1;pointer-events:none}.owp.sit img{animation:owj .9s ease-in-out infinite}@keyframes owj{50%{transform:translateY(-5%)}}.owp.slp img{animation:owh 3.4s ease-in-out infinite}'
    + '.ow .owp:not(.sit):not(.up){width:21%;margin-left:-10.500%}.ow .owp:not(.sit):not(.up),.ow[data-k=ie] .sit,.ow[data-k=kaban] .sit{background:radial-gradient(closest-side,rgba(40,26,30,.42),rgba(40,26,30,.3) 55%,transparent) 46% 99%/66% 15% no-repeat}.owp.now::after{content:"";position:absolute;z-index:-1;left:4%;right:4%;bottom:-12%;aspect-ratio:320/120;background:url(' + ob('wa') + ') 50%/100% 100% no-repeat;animation:owg 1.1s ease-in-out infinite}@keyframes owg{50%{transform:scale(1.14);opacity:.55}}.ow .owf,.ow .owm{top:auto;right:auto;height:auto}.ow .owf{position:absolute;z-index:5;width:17%;margin-left:-6.4%;pointer-events:none;animation:owfi 1.1s ease-in-out infinite;filter:drop-shadow(0 3px 3px rgba(0,0,0,.35));transition:left .3s}@keyframes owfi{0%,100%{transform:translateY(26%)}50%{transform:none}}'
    + '.owh{position:absolute;z-index:6;left:50%;bottom:26%;width:34%;margin:0 0 0 -17%;padding:0;border:0;background:none;box-shadow:none;min-width:0;min-height:0;border-radius:0;touch-action:none;-webkit-tap-highlight-color:transparent;animation:owhi .5s ease-out}.owh>img{display:block;width:100%;animation:owhb 1.1s ease-in-out infinite;filter:drop-shadow(0 6px 5px rgba(0,0,0,.35))}.owh.hit>img{animation:owht .32s ease-out}@keyframes owhi{from{opacity:0;transform:scale(.4)}}@keyframes owhb{50%{transform:scale(1.07)}}@keyframes owht{40%{transform:scale(.8)}75%{transform:scale(1.14)}}.ows3{position:absolute;z-index:6;left:32%;width:36%;bottom:62%;display:flex;justify-content:space-between;pointer-events:none}.ows3 b{position:relative;width:32%;aspect-ratio:1;filter:drop-shadow(0 0 2px #26305c) drop-shadow(0 4px 3px rgba(20,24,60,.55))}.ows3 img{position:absolute;inset:0;width:100%;height:100%}.ows3 img+img{opacity:0}.ows3 .lit img{opacity:0}.ows3 .lit img+img{opacity:1;animation:owz .5s ease-out}.ow .owm{position:absolute;z-index:5;width:20%;margin-left:-10%;pointer-events:none;animation:owfi 1s ease-in-out infinite;filter:drop-shadow(0 3px 0 rgba(0,0,0,.3))}.ow .owy{position:absolute;z-index:4;width:30%;margin-left:-15%;pointer-events:none;animation:owg 1.6s ease-in-out infinite}.ow .oww{position:absolute;z-index:4;width:6%;animation:owzz 3s ease-in-out infinite;pointer-events:none;filter:drop-shadow(0 2px 3px #1c2a6e)}.oww img{display:block;width:100%}.ow[data-k=ie] .sit{width:17%;margin-left:-8.500%}@keyframes owzz{0%{opacity:0;transform:none}40%{opacity:1}100%{opacity:0;transform:translate(60%,-120%)}}.ow.quiet *{animation:none!important}.ow.quiet .oww{opacity:1}.ow .owk{position:absolute;inset:0;z-index:7;background:#0b1526;opacity:0;pointer-events:none;transition:opacity 15s ease-in}.ow.dim .owk{opacity:.94}.ow.dim~.rmw{opacity:.35;transition:opacity 15s}.rmp.ow1 .ow.dim~.rma{opacity:.45;transition:opacity 15s}.ow.in{animation:owin 1.4s ease-out}@keyframes owin{from{opacity:0}}'
    // 呼びに来る仲間
    + '#owv{position:fixed;z-index:97;left:50%;translate:-50% 0;bottom:0;width:max-content;max-width:96vw;display:flex;align-items:flex-end;pointer-events:none;animation:owvi 9s ease-in-out both}@keyframes owvi{0%,100%{transform:translateY(105%)}9%,91%{transform:none}}#owv>img{width:min(24vmin,200px);height:min(24vmin,200px);margin-bottom:-2vmin}#owv>div{display:flex;align-items:center;gap:12px;margin:0 0 min(9vmin,70px) -2vmin;padding:8px 20px 8px 12px;border-radius:26px;background:#fffdf5;border:4px solid #3a2a18;color:#3a2a18;font:900 clamp(20px,3.6vmin,32px)/1.35 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif}#owv.last>div{background:#ffd84d;font-size:clamp(23px,4.4vmin,40px)}#owv.last>img{animation:owj .7s ease-in-out infinite}@media(orientation:portrait){#owv{bottom:auto;top:max(9vh,96px);align-items:center;animation-name:owvt}#owv>div{margin-bottom:0}@keyframes owvt{0%,100%{transform:translateY(-150%);opacity:0}9%,91%{transform:none;opacity:1}}}#owv>div>img{width:min(17vmin,130px);height:min(17vmin,130px);margin:-10px 0;flex:none}/* 横に細長い画面（スマホの横）：部屋を小さくして、仲間の頭が切れないように。左右は壁の色へ ぼかす */@media(min-aspect-ratio:69/50){.ow .ows{width:min(100%,133vh);-webkit-mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent);mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent)}.ow .owt{top:max(6px,env(safe-area-inset-top))}.owt p{font-size:clamp(18px,6.4vh,58px);padding:4px 20px}}@media(min-aspect-ratio:4/5){.owt img{display:none}}@media(max-aspect-ratio:4/5){.ow .owt{flex-direction:column;gap:2vh;top:max(70px,env(safe-area-inset-top));bottom:77vw;justify-content:center}.owt img{width:auto;height:min(26vh,56vw);max-height:62%;filter:drop-shadow(0 10px 8px rgba(40,26,30,.3))}}@media print{.ow,#owv{display:none!important}}@media(prefers-reduced-motion:reduce){.ow *{animation:none!important}#owv{animation-timing-function:step-end}}';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function style() { if (!D.getElementById('owcss')) { var c = D.createElement('style'); c.id = 'owcss'; c.textContent = css; D.head.appendChild(c); } }
  var P = function (n, a, b, c) { return { idle: a, joy: b, sleep: c, n: n }; }, G = '../game/b_pet_';
  // 部屋に出る仲間：いっしょに遊んでいる子＋はじめの4体から
  X.pals = function (f) {
    var l = [P('p1', G + 'phoenix_1_idle.webp', G + 'phoenix_1_joy.webp', G + 'phoenix_1_sleep.webp'), P('p2', G + 'unicorn_1_idle.webp', G + 'unicorn_1_joy.webp', G + 'unicorn_1_sleep.webp'), P('p3', 'img/p3_1_idle.webp', 'img/p3_1_joy.webp', 'img/p3_1_nemu.webp'), P('p4', 'img/p4_1_idle.webp', 'img/p4_1_joy.webp', 'img/p4_1_nemu.webp')].map(function (p) { return { n: p.n, idle: X.art(p.idle), joy: X.art(p.joy), sleep: X.art(p.sleep) }; });
    if (!f || !f.idle) return l;
    // 外のページ（ピアノなど）から来る仲間は、番号も寝顔も無い。絵のファイル名で同じ子を見つけて、2体にならないように
    var nm = function (u) { return String(u).split(/[?#]/)[0].split('/').pop(); }, m = l.filter(function (p) { return p.n === f.n || nm(p.idle) === nm(f.idle); })[0]; if (m) f = { n: m.n, idle: f.idle, joy: f.joy && f.joy !== f.idle ? f.joy : m.joy, sleep: f.sleep || (nm(m.idle) === nm(f.idle) ? m.sleep : ''), flip: f.flip };
    return [f].concat(l.filter(function (p) { return p.n !== f.n; })).slice(0, 4);
  };
  // o＝{ k: 部屋, w: 'これから ごはんだよ', pal: 遊んでいる子 { n, idle, joy, sleep, flip }, say(文), old: 開き直した後（もう着いている） }。返すのは、片づける関数
  X.lay = function (box, o) {
    style(); var R = ROOM[o.k] || ROOM.ie, L = X.pals(o.pal), left = L.length, busy = false, off = false, last = Date.now(), t0 = 0, T = [], at = function (f, ms) { T.push(setTimeout(function () { if (!off) f(); }, ms)); };
    var w = el('<div class="ow in" data-k="' + (ROOM[o.k] ? o.k : 'ie') + '" style="background:' + R.wall + '"><div class="owt">' + (ROOM[o.k] && o.k !== 'ie' ? '<img src="' + ob('ic_' + o.k) + '" alt="">' : '') + '<p>' + o.w.replace(/[<>&]/g, '') + '</p></div><div class="ows"><img class="owb" src="' + X.pic(o.k, 'back') + '" alt=""><img class="owr" src="' + X.pic(o.k, 'front') + '" alt=""></div><div class="owk"></div></div>'), s = w.querySelector('.ows'); box.insertBefore(w, box.firstChild);
    var auto = 0, said = 0, born = Date.now(); w.addEventListener('pointerdown', function () { var n = Date.now(); if (t0 && n - t0 > 4000 && n - said > 5000) { said = n; o.say(R.done); } });   // 着いた後にさわったら、声だけ（絵は変えない）
    var B = L.map(function (p, i) { var b = el('<button class="owp noic' + (!!p.flip !== i > 1 ? ' fl' : '') + '" aria-label="なかま" style="left:' + [21, 38, 56, 73][i] + '%;bottom:4%">' + ['idle', 'joy', 'sleep'].map(function (k) { return p[k] ? '<img data-k="' + k + '" class="' + (k === 'idle' ? 'on' : '') + '" src="' + p[k] + '" alt="">' : ''; }).join('') + '</button>'); s.appendChild(b); ['pointerdown', 'click'].forEach(function (e) { b.addEventListener(e, function () { if (Date.now() - born > 900) go(i); }); }); return b; });
    function beep(same) { if (root.Sound && root.Sound.play) root.Sound.play(R.end === 'sleep' && !same ? 'tap' : 'get'); }   // same＝タッチ3回は、どの部屋でも同じ音
    function face(b, k) { var i = b.querySelector('[data-k=' + k + ']') || b.querySelector('[data-k=idle]'); if (i) b.querySelectorAll('img').forEach(function (x) { x.classList.toggle('on', x === i); }); }
    var f = el(FING()); s.appendChild(f);
    function next() { var i = B.findIndex(function (b) { return !b.dataset.g; }); B.forEach(function (b, j) { b.classList.toggle('now', j === i); }); if (i < 0) f.remove(); else { f.style.left = parseFloat(B[i].style.left) + 6 + '%'; f.style.bottom = '-3%'; } return i; }
    // 締め切り（決めた時刻＋3分、本人の決まり）。近づいたら待ちを短くし、来たら残りを飛ばして最後の画面へ
    var LIM = o.old || !o.until ? Infinity : o.until, rest = function (z) { return LIM - Date.now() - z; };
    if (LIM < Infinity) at(function () { if (t0) return; if (!sent) { sent = true; if (o.fin) o.fin(); } B.forEach(function (b, i) { go(i, true); }); w.querySelectorAll('.owh,.ows3').forEach(function (x) { x.remove(); }); done(); }, Math.max(0, rest(0)));
    function go(i, still) {
      var b = B[i]; if (off || b.dataset.g) return; b.dataset.g = 1; last = Date.now(); left--; next(); face(b, 'joy'); b.classList.add('up');
      var seat = function () { b.classList.add('sit'); b.classList.remove('up'); b.style.bottom = R.y + (R.end === 'sleep' && /sleep/.test(L[i].sleep || '') ? 9 : 0) + '%'; face(b, R.end);   /* 伏せて眠る絵は低いので、ふとんから顔が出る高さに */ if (R.end === 'sleep') { b.classList.add('slp'); s.appendChild(el('<div class="oww" style="left:' + (R.x[i] + 5) + '%;bottom:' + (R.y + 22) + '%;animation-delay:-' + i * 0.7 + 's"><img src="' + ob('zz') + '" alt=""></div>')); } if (!left) at(still ? done : touch, still ? 0 : 900); };
      b.style.left = R.x[i] + '%'; if (still) return seat(); b.style.bottom = Math.max(R.y + 20, 34) + '%'; at(seat, 520); beep();
    }
    // おしまいの きまり：大きい手に、タッチを3回。さわらなくても、自分で進む
    var began = false, sent = false; function touch() {
      if (began || t0) return; began = true; var c = 0, t = w.querySelector('.owt'), h = el('<button class="owh noic" aria-label="タッチ"><img src="' + ob('te') + '" alt=""></button>'), z = el('<div class="ows3">' + ['', '', ''].map(function () { return '<b><img src="' + ob('hosi0') + '" alt=""><img src="' + ob('hosi') + '" alt=""></b>'; }).join('') + '</div>'), tm = 0;
      t.lastChild.textContent = 'タッチ！'; t.classList.add('owz'); s.appendChild(h); s.appendChild(z); o.say('おしまいの、タッチを 3かい！');
      function hit(me) {   // me＝自分の手でさわった。さわる子の番を取らないように、次の自動は遅くする
        if (off || t0 || c > 2) return; z.children[c++].classList.add('lit'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); beep(true); clearTimeout(tm); if (c < 3) return wait(me ? 5500 : 1600);
        sent = true; if (o.fin) o.fin(); o.say('タッチ、タッチ、タッチ！ また あそぼうね。'); at(function () { h.remove(); z.remove(); t.classList.remove('owz'); void t.offsetWidth; done(); }, Math.min(3600, Math.max(600, rest(400))));
      }
      function wait(ms) { T.push(tm = setTimeout(function () { hit(); }, Math.min(ms, Math.max(300, rest(4600) / (3 - c))))); } var last = 0, tap = function () { var n = Date.now(); if (n - last < 220) return; last = n; hit(true); }; h.addEventListener('pointerdown', tap); wait(6500);
    }
    function done() {
      if (t0) return; t0 = Date.now(); var t = w.querySelector('.owt'), p = t.lastChild; p.textContent = R.big; t.classList.add('owz');
      if (R.my) { s.appendChild(el('<img class="owm" src="' + ob('ya') + '" alt="" style="left:' + R.my[0] + '%;bottom:' + R.my[1] + '%">')); }
      clearInterval(auto); if (o.old && !o.late) w.classList.add('quiet'); else o.say(R.done + (o.k === 'kaban' ? 'いって らっしゃい。' : '')); at(function () { w.classList.add('quiet'); }, 20000); at(function () { w.classList.add('dim'); }, o.old && !o.late ? 0 : 5000);   // 「またね！」の後は、ゆっくり暗くして、暗いまま終わる（本人 2026-12-29）。戻すのは、親のリモコンか「おうちの方へ」
    }
    if (o.old) B.forEach(function (b, i) { go(i, true); }); else { next(); at(function () { if (!t0 && !sent) o.say(o.w + '。' + R.call); }, 300); T.push(auto = setInterval(function () { if (!off && !t0 && left && Date.now() - last > Math.min(left === L.length ? 7000 : 3500, Math.max(400, rest(19000) / left))) go(B.findIndex(function (b) { return !b.dataset.g; })); }, 500)); }
    return { end: function () { off = true; T.forEach(function (t) { clearTimeout(t); clearInterval(t); }); w.remove(); }, words: function () { return t0 ? R.done : sent ? 'また あそぼうね。' : began ? 'おしまいの、タッチを 3かい！' : o.w + '。' + R.call; } };
  };
  // 呼びに来る。k＝次にする事（部屋の名前。絵は img/shizu/ic_…）、next＝'ごはん'、n＝0 5分前・1 1分前
  X.visit = function (pal, k, next, n, say) {
    style(); var o = D.getElementById('owv'); if (o) o.remove(); var p = X.pals(pal)[0]; o = el('<div id="owv" class="' + (n ? 'last' : '') + '" role="status"><img src="' + (n ? p.joy : p.idle) + '" alt=""' + (p.flip ? ' style="transform:scaleX(-1)"' : '') + '><div><img src="' + ob('ic_' + (ROOM[k] ? k : 'ie')) + '" alt=""><span>' + (n ? 'いまの ぶんで<br>おしまい！' : (next ? 'もうすぐ<br>' + next.replace(/[<>&]/g, '') : 'もうすぐ<br>おしまい')) + '</span></div></div>');
    D.body.appendChild(o); setTimeout(function () { o.remove(); }, 9000); say(n ? 'いまの ぶんで、おしまいだよ。' : 'もうすぐ、' + (next || 'おしまい') + 'だよ。いまのが おわったら、さいごの 1かいに しようね。');
  };
})(typeof window === 'undefined' ? globalThis : window);
