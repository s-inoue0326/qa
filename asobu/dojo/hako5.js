// 道場の「はこを かぞえる」（5さい用）。字は使わず、絵・数字・声だけ。dojo.js の部品（先生・生徒・声・止め方）を使う
//  ①さわって数える：はこの モンスターを さわると、はねて、声が「いち、に…」。同じ子を2回さわっても ふえない
//  ②同じはこを ふやす：はこを置いて、つづきから数える（1はこに同じ数ずつ、の芽。式も「かける」も出さない）。ぜんぶで10まで
//  ③ふたの中：見てから ふたが しまる。絵のカード3まいから えらぶ（数字も付くが、絵だけで分かる）。外れたら ふたが開き、いっしょに数えてから、残りから えらぶ
//  音が聞こえなくても分かる事（本人 2026-12-30「絵で見て、絵で伝える。音声は補助」）：次にさわる所は指、同じはこは すべっていく見本、右には数えた分だけ育つ絵（ふたの中のカードと同じ絵）、当たりは ⭕。声は待たせず、かぶせるだけ
//  時間せいげん・点数・へる物は無し。手が止まったら、つぎに さわる物が ゆれる
// Hako5.play({ box, dir, v, n, me, sound, pay(はこの数)＝1人で1回目に当てた瞬間に呼ぶ, out(終わらせる関数)＝「ホーム」で外から終わる時用 }) → { n, clear, solo, help }　Hako5.home({ …, st }) → えらんだ数（0＝もどる）
(function (root) {
  'use strict';
  var K = { 1: 5, 2: 4, 3: 3, 4: 2, 5: 2 }, WAIT = 7000;   // 1はこの数 → はこの数（かけて10まで）
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // ふたの中の えらぶ3つ：正しい数・1つ足りない・1はこ ちがい
  function cards(n, k) { var z = n * k, l = [z], add = function (x) { if (x > 0 && x <= 12 && l.indexOf(x) < 0) l.push(x); }; add(z - 1); add(k < K[n] ? z + n : z - n); add(z + 1); add(z + 2); return mix(l.slice(0, 3)); }
  if (typeof module !== 'undefined') { module.exports = { K: K, cards: cards }; return; }
  var CSS = '.dj-root.dj-h5 .dj-tp>button{min-width:54px;font-size:24px}.dj-root.dj-h5 .dj-bb b,.dj-h5 .dj-bb u{font-size:clamp(40px,7.4vmin,68px);line-height:1;text-decoration:none}.dj-h5 .dj-bb span{display:flex;align-items:center;gap:10px}.dj-h5 .dj-bb img{position:static!important;height:clamp(46px,8.4vmin,80px)!important;max-width:none!important;width:auto;filter:none!important;transform:none!important}'
    + '.dj-root.dj-h5 .dj-yb{display:none}.dj-root.dj-h5 .dj-ps div{display:flex;align-items:center;justify-content:center;gap:6px;padding:3px}.dj-h5 .dj-ps img{height:34px;width:auto}.dj-h5 .dj-ps div:not(.dj-on):not(.dj-ok) img{opacity:.45}'
    + '.dj-h5 .dj-tr button{position:absolute;border:0;background:none;padding:0;touch-action:none}.dj-h5 .dj-p5{position:absolute;transition:transform .3s,opacity .3s}.dj-h5 .dj-p5.dj-no{opacity:0;transform:translateY(-40px)}.dj-h5 .dj-p5>img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(50,22,0,.5))}.dj-h5 .dj-m5 img,.dj-h5 .dj-c5 img{width:100%;display:block;pointer-events:none;transition:filter .2s}.dj-h5 .dj-m5.dj-f:after{content:attr(data-c);position:absolute;right:-6%;top:2%;min-width:1.5em;height:1.5em;line-height:1.38em;border:2px solid #fff;border-radius:1em;background:#e06a00;color:#fff;font-size:clamp(15px,2.8vmin,28px);text-align:center;pointer-events:none;z-index:1}.dj-h5 .dj-m5.dj-hop img{animation:h5h .45s ease-out}@keyframes h5h{40%{transform:translateY(-26%) scale(1.06)}}.dj-h5 .dj-lit5{animation:h5l .7s ease-in-out infinite alternate}@keyframes h5l{to{transform:scale(1.14)}}'
    + '.dj-h5 .dj-tr .dj-gh5{border:5px dashed #ffe14d;border-radius:18px;background:rgba(255,225,77,.35);animation:djg 1s ease-in-out infinite alternate}'
    + '.dj-root.dj-h5 .dj-cl{align-items:center;justify-content:center}.dj-h5 .dj-n5{font-size:clamp(90px,19vmin,170px);line-height:1;color:#c25400}.dj-h5 .dj-n5.dj-pop{animation:h5p .3s}@keyframes h5p{50%{transform:scale(1.22)}}.dj-h5 .dj-c3{width:min(100%,640px);display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(8px,2vmin,16px)}.dj-h5 .dj-c3 button{border:4px solid #4a3320;border-radius:18px;background:#fff;box-shadow:0 5px 0 #b79b74;padding:8px 6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:clamp(34px,6.4vmin,56px);line-height:1;min-height:clamp(120px,19vh,190px)}.dj-h5 .dj-c3 i{font-style:normal;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-content:center;flex:1}.dj-h5 .dj-c3 .dj-v5{flex-direction:column;flex-wrap:nowrap;align-items:center}.dj-h5 .dj-c3 i s{text-decoration:none;display:grid;grid-template-columns:repeat(var(--c),auto);gap:2px;padding:3px;border:3px solid #2b7de0;border-radius:7px;background:#fbeed6}.dj-h5 .dj-c3 i img{width:clamp(16px,3.6vmin,34px);display:block}'
    + '.dj-h5 .dj-ar{width:clamp(84px,15vmin,120px);height:clamp(84px,15vmin,120px);border:4px solid #7a3600;border-radius:50%;background:#ff8a1f;box-shadow:0 6px 0 rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}.dj-h5 .dj-ar svg{width:58%}.dj-h5 .dj-pn .dj-mk div{inset:20% 10%}.dj-h5 .dj-pn .dj-mk div img{width:min(23%,104px)}.dj-h5 .dj-pn .dj-mk .dj-r5{position:static;display:flex;flex-direction:row;flex-wrap:wrap;gap:6px;inset:auto}.dj-root.dj-h5 .dj-pn .dj-mk b{font-size:2.5em;line-height:1}'
    + '.dj-h5 .dj-sh.dj-s5{grid-template-columns:repeat(6,1fr)}.dj-root.dj-h5 .dj-s5 button{grid-column:span 2;font-size:clamp(40px,7.4vmin,72px);line-height:1.05}.dj-root.dj-h5 .dj-s5 button:nth-child(4){grid-column:2/span 2}.dj-h5 .dj-s5 em{padding:0 6%;display:flex;justify-content:center;align-items:flex-end;gap:2%;height:clamp(24px,5vmin,46px)}.dj-root.dj-h5 .dj-sh.dj-s5 em img{width:19%;max-width:46px;margin:0}.dj-h5 .dj-t5{height:clamp(150px,24vh,250px);margin-bottom:-24px}'
    + '.dj-h5 .dj-hd5{position:absolute;left:50%;top:58%;z-index:3;font-size:clamp(44px,9vmin,88px);line-height:1;pointer-events:none;animation:h5d .7s ease-in-out infinite alternate}.dj-h5 .dj-s5 .dj-hd5{left:74%;top:44%}@keyframes h5d{to{transform:translateY(14px)}}.dj-h5 .dj-y5{display:inline-block;width:1.3em;height:.95em;border:5px dashed #d79b00;border-radius:.2em;background:#ffd84d;font-size:clamp(40px,7.4vmin,68px)}.dj-h5 .dj-c3.dj-go5 button{animation:h5c 2.4s ease-in-out infinite}@keyframes h5c{0%,24%,to{transform:none}12%{transform:translateY(-10px)}}.dj-root.dj-h5 .dj-bb button{width:60px;height:60px;font-size:26px}'
    + '.dj-h5 .dj-g5{display:flex;align-items:center;justify-content:center;gap:clamp(14px,4vmin,40px)}.dj-h5 .dj-g5 i{font-style:normal;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}.dj-h5 .dj-g5 i.dj-w5{flex-direction:row;flex-wrap:wrap;max-width:240px}.dj-h5 .dj-g5 s{text-decoration:none;display:grid;grid-template-columns:repeat(var(--c),auto);gap:2px;padding:3px;border:3px solid #2b7de0;border-radius:7px;background:#fbeed6}.dj-h5 .dj-g5 i img{width:clamp(18px,min(5.4vmin,3.9vh),46px);display:block}.dj-h5 .dj-g5 .dj-u5{opacity:.16;filter:grayscale(1)}.dj-h5 .dj-g5 .dj-a5{animation:h5p .35s}.dj-h5 .dj-g5.dj-z5{animation:h5z .6s ease-in-out 2 alternate;border-radius:24px;padding:6px 18px;background:#fff1c9;box-shadow:0 0 0 6px #ffb52e}@keyframes h5z{to{transform:scale(1.08)}}'
    + '.dj-h5 .dj-fl5{position:absolute;pointer-events:none;z-index:2;transition:none!important}.dj-h5 .dj-p5.dj-cl5>img{animation:h5s .35s ease-in}@keyframes h5s{0%{transform:translateY(-34%);opacity:.2}70%{transform:none;opacity:1}85%{transform:translateY(-4%)}}'
    + '.dj-h5 .dj-q5{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;width:1.5em;height:1.5em;line-height:1.5em;border-radius:50%;background:#fffdf6;border:5px solid #d9480f;color:#d9480f;font-size:clamp(48px,11vmin,100px);line-height:1.35em;text-align:center;pointer-events:none;animation:h5q .8s ease-in-out infinite alternate}@keyframes h5q{to{transform:translate(-50%,-50%) scale(1.12)}}.dj-h5 .dj-k5{display:inline-flex;gap:5px}.dj-h5 .dj-k5:before,.dj-h5 .dj-k5:after,.dj-h5 .dj-k5 a{content:"";width:clamp(22px,4.4vmin,40px);height:clamp(34px,6.6vmin,60px);border:4px solid #4a3320;border-radius:8px;background:#fff}'
    + '.dj-h5 .dj-c3{position:relative}.dj-h5 .dj-c3.dj-n2{grid-template-columns:repeat(2,minmax(0,32%));justify-content:center}.dj-h5 .dj-c3 button{position:relative;transition:transform .3s,opacity .3s}.dj-h5 .dj-c3.dj-dn5 button{animation:none;opacity:.15}.dj-h5 .dj-c3.dj-dn5 .dj-ok5{opacity:1;transform:scale(1.05)}.dj-h5 .dj-ok5 i{position:relative}.dj-h5 .dj-ok5 i:after{content:"";position:absolute;left:50%;top:50%;width:var(--m);height:var(--m);border:clamp(7px,1.6vmin,13px) solid #e23b2a;border-radius:50%;transform:translate(-50%,-50%);animation:h5m .35s ease-out}@keyframes h5m{from{transform:translate(-50%,-50%) scale(1.7);opacity:0}}.dj-h5 .dj-c3.dj-dn5 .dj-ng5{opacity:0;animation:h5n 1s ease-in}@keyframes h5n{0%,20%,40%{transform:translateX(-9px);opacity:1}10%,30%,50%{transform:translateX(9px);opacity:1}60%{transform:none;opacity:1}to{transform:translateY(70px) rotate(8deg);opacity:0}}.dj-h5 .dj-ar svg{animation:h5l .7s ease-in-out infinite alternate}'
    + '@media(orientation:landscape) and (min-height:481px){.dj-h5 .dj-g5{flex-direction:column}.dj-h5 .dj-g5 i img{width:clamp(26px,6.6vmin,58px)}.dj-h5 .dj-c3 button{min-height:44vh}.dj-h5 .dj-c3 i img{width:clamp(24px,4.6vmin,46px)}}'
    + '.dj-root.dj-h5 .dj-g5.dj-b5 i img{width:clamp(30px,min(9vmin,6.6vh),76px)}'
    + '@media(max-height:480px){.dj-root.dj-h5 .dj-bb button{width:46px;height:46px}.dj-h5 .dj-m5.dj-f:after{font-size:12px}.dj-h5 .dj-t5{height:110px;margin-bottom:-12px}.dj-root.dj-h5 .dj-hm0{padding-bottom:0}.dj-h5 .dj-n5{font-size:96px}.dj-h5 .dj-c3 button{min-height:110px;font-size:30px}.dj-root.dj-h5 .dj-sh.dj-s5{grid-template-columns:repeat(5,1fr)}.dj-root.dj-h5 .dj-s5 button,.dj-root.dj-h5 .dj-s5 button:nth-child(4){grid-column:auto}.dj-h5 .dj-ps img{height:24px}}';
  var GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5v17l14-8.5z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
  function css() { if (document.getElementById('h5css')) return; var c = document.createElement('style'); c.id = 'h5css'; c.textContent = CSS; document.head.appendChild(c); }
  function im(o, f, alt) { return '<img alt="' + (alt || '') + '" src="' + Dojo.kit.url(o, 'img/' + f + '.webp') + '">'; }
  // 数えた分だけの絵。1はこ＝1つの青いわく（カードと、数えている時の絵は同じ形）。y＝まだ数えていない分は うすく
  function pic(o, n, x, y) { var h = '', c = n === 4 ? 2 : Math.min(n, 3), a = im(o, 'mon' + n); for (var i = 0; i < (y || x); i += n) { h += '<s style="--c:' + c + '">'; for (var j = i; j < Math.min(i + n, y || x); j++) h += j < x ? j === x - 1 && y ? a.replace('<img', '<img class="dj-a5"') : a : a.replace('<img', '<img class="dj-u5"'); h += '</s>'; } return h; }
  var HAND = '<span class="dj-hd5">👆</span>';
  function rep(x, n) { return new Array(n + 1).join(x); }

  function home(o) {
    var T = Dojo.kit; return T.ready(o).then(function () {
      css(); var st = o.st || {}, h = '', nx = [1, 2, 3, 4, 5].filter(function (n) { return !st[n]; })[0], W;
      for (var n = 1; n < 6; n++) h += '<button data-n="' + n + '" aria-label="' + n + '"' + (n === nx ? ' class="dj-on"' : '') + '>' + im(o, st[n] ? 'maki' : 'maki0') + n + '<em>' + rep(im(o, 'mon' + n), n) + '</em>' + (n === nx ? HAND : '') + '</button>';
      W = T.frame(o, '<div class="dj-tp"><button data-x aria-label="もどる">🚪</button></div><div class="dj-hm0"><img class="dj-t5" alt="先生" src="' + T.url(o, 'img/sen_idle.webp') + '"><div class="dj-sh dj-s5">' + h + '</div></div>'); W.classList.add('dj-h5');
      var V = T.voice(o); T.cur(function () { V.end(); }); V.say('5home');
      return new Promise(function (ok) { W.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; T.cur(null); if (o.sound) o.sound('tap'); W.remove(); ok(+b.dataset.n || 0); }); });
    });
  }

  function play(o) {
    var T = Dojo.kit; return T.ready(o).then(function () { return new Promise(function (done) {
      css(); var n = o.n, res = { n: n, clear: false, solo: 0, help: 0 }, dead = false, snd = function (x) { if (o.sound) o.sound(x); }, idle = 0, last = '', now = null;
      var W = T.frame(o, '<div class="dj-tp"><button data-x aria-label="やめる">🚪</button><div class="dj-ps"><div>' + im(o, 'mon' + n) + '</div><div>' + im(o, 'hako') + im(o, 'hako') + '</div><div>' + im(o, 'hakof') + '</div></div></div><div class="dj-bd"><div class="dj-md"><div class="dj-tk"><img class="dj-yo" alt="きみ"><div class="dj-bb"><span></span><button data-r aria-label="もう1かい きく">🔊</button></div><img class="dj-te" alt="先生"></div><div class="dj-tr"></div></div><div class="dj-cl"></div></div>');
      W.classList.add('dj-h5'); W.querySelector('.dj-md').style.backgroundImage = W.style.backgroundImage;
      var $ = function (q) { return W.querySelector(q); }, tr = $('.dj-tr'), cl = $('.dj-cl'), D = T.duo(o, W), V = T.lips(T.voice(o), D), never = new Promise(function () {});
      function shut() { if (dead) return; dead = true; clearTimeout(idle); V.end(); removeEventListener('resize', lay); }
      T.cur(shut); addEventListener('resize', lay); if (o.out) o.out(function () { if (dead) return null; shut(); return res; });
      function fin() { if (dead) return; T.cur(null); W.remove(); done(res); }
      function say(no) { last = no; return V.say(no).then(function () { return dead ? never : 0; }); }
      function wait(ms) { return new Promise(function (ok) { var f = function () { if (dead) return; if (T.held()) return setTimeout(f, 200); ok(); }; setTimeout(f, root.DJT ? Math.min(ms, root.DJT) : ms); }); }
      function turn(w, h) { $('.dj-te').classList.toggle('dj-on', w === 's'); $('.dj-yo').classList.toggle('dj-on', w === 'y'); $('.dj-bb').className = 'dj-bb dj-' + w; $('.dj-bb span').innerHTML = h; }
      function step(i) { [].forEach.call(W.querySelectorAll('.dj-ps div'), function (d, j) { d.className = j < i ? 'dj-ok' : j === i ? 'dj-on' : ''; }); }
      function num(x, z) { cl.innerHTML = M.length ? '<div class="dj-g5' + (z ? ' dj-z5' : '') + (M.length <= n ? ' dj-b5' : '') + '"><i' + (n === 1 ? ' class="dj-w5"' : '') + '>' + pic(o, n, x || 0, M.length) + '</i><div class="dj-n5 dj-pop" aria-live="polite">' + (x || '&nbsp;') + '</div></div>' : ''; }
      function hand(e) { var h = $('.dj-hd5'); if (h) h.remove(); if (e) { h = document.createElement('span'); h.className = 'dj-hd5'; h.textContent = '👆'; if (e.classList.contains('dj-m5')) h.style.fontSize = Math.max(30, Math.min(88, e.clientWidth * .5)) + 'px'; e.appendChild(h); } }   // つぎに さわる所の指
      function nudge(e) { clearTimeout(idle); var f = function () { if (dead) return; if (T.held()) { idle = setTimeout(f, 1000); return; } var x = e(); if (x) { x.classList.add('dj-lit5'); hand(x); res.nud = 1; } }; idle = setTimeout(f, root.DJT ? 3000 : WAIT); }
      $('[data-r]').onclick = function () { if (last) V.say(last); };
      $('[data-x]').onclick = fin;
      // はこの置き方：いつも同じ場所。k＝いま出ている数、go＝つぎに置く場所を出す
      var B = [], M = [], go = null, all = 1, FL = null;
      function lay() {
        var w = tr.clientWidth, h = tr.clientHeight, c = all < 2 ? 1 : all < 3 ? (w > h * 1.1 ? 2 : 1) : all === 3 && w > h * 2.2 ? 3 : all < 5 ? 2 : 3, r = Math.ceil(all / c), p = Math.min(w / c * .94, h / r * .92 / .8, 430), q = Math.min(p / 1, 430);
        function at(e, i) { var y = Math.floor(i / c), m = y === r - 1 ? all - y * c : c, x = i % c; e.style.width = q + 'px'; e.style.height = q * .8 + 'px'; e.style.left = (w / 2 + (x - (m - 1) / 2) * q * 1.05 - q / 2) + 'px'; e.style.top = (h / 2 + (y - (r - 1) / 2) * q * .86 - q * .4) + 'px'; }
        B.forEach(at); if (go) { at(go, B.length); var f = $('.dj-fl5'), b = B[B.length - 1]; if (f && b) { f.style.cssText = b.style.cssText; var to = 'translate(' + (parseFloat(go.style.left) - parseFloat(b.style.left)) + 'px,' + (parseFloat(go.style.top) - parseFloat(b.style.top)) + 'px)'; if (FL) FL.cancel(); FL = f.animate([{ transform: 'translate(0px,0px)', opacity: .9 }, { transform: 'translate(0px,0px)', opacity: .9, offset: .12, easing: 'ease-in-out' }, { transform: to, opacity: .9, offset: .7 }, { transform: to, opacity: 0, offset: .88 }, { transform: to, opacity: 0 }], { duration: 2200, iterations: Infinity }); } }
        var s = [0, .5, .41, .33, .3, .245][n], dx = [0, 0, .36, .3, .3, .28][n], dy = [0, 0, 0, .28, .28, .235][n], X = T.XY[n]; M.forEach(function (m, i) { var g = X[i % n]; m.style.width = q * s + 'px'; m.style.left = q * (.5 + (g[0] - 1) * dx - s / 2) + 'px'; m.style.top = q * (.4 + (g[1] - 1) * dy - s * .48) + 'px'; });
      }
      function clear(a) { all = a; tr.innerHTML = ''; B = []; M = []; go = null; }
      function add(fresh) { var d = document.createElement('div'); d.className = 'dj-p5' + (fresh ? ' dj-no' : ''); d.innerHTML = im(o, 'hako'); for (var i = 0; i < n; i++) { var b = document.createElement('button'); b.className = 'dj-m5'; b.innerHTML = im(o, 'mon' + n, 'モンスター'); d.appendChild(b); M.push(b); } B.push(d); tr.appendChild(d); lay(); if (fresh) { snd('put'); setTimeout(function () { d.classList.remove('dj-no'); }, 40); } }
      function lid(on) { var q = $('.dj-q5'); if (q) q.remove(); B.forEach(function (d) { d.classList.toggle('dj-cl5', on); d.firstChild.src = T.url(o, 'img/' + (on ? 'hakof' : 'hako') + '.webp'); d.firstChild.style.objectFit = on ? 'contain' : ''; [].forEach.call(d.querySelectorAll('.dj-m5'), function (m) { m.style.visibility = on ? 'hidden' : ''; }); }); }
      // c から ぜんぶ さわるまで数える。声を待たせず、どんどん さわれる（声は最後の数に追いつく）
      function count(c, line, guide) {   // line＝かぶせる声（待たない）、guide＝さいごの1つまで指が案内する
        return new Promise(function (ok) {
          var z = M.length, free = function () { return M.filter(function (m) { return !m.classList.contains('dj-f'); })[0]; };
          turn('y', '<u>👆</u>' + im(o, 'mon' + n)); num(c); hand(free()); nudge(free); if (line) say(line);
          tr.onpointerdown = function (e) {
            var m = e.target.closest('.dj-m5'); if (!m || dead || T.held()) return; m.classList.remove('dj-hop'); void m.offsetWidth; m.classList.add('dj-hop'); if (m.classList.contains('dj-f')) return; hand();
            M.forEach(function (x) { x.classList.remove('dj-lit5'); }); m.classList.add('dj-f'); m.dataset.c = ++c; num(c); var s = V.say('n' + c); if (c < z) { if (guide) hand(free()); return nudge(free); }
            clearTimeout(idle); tr.onpointerdown = null; s.then(function () { return dead ? never : wait(250); }).then(function () { turn('s', '<b>' + z + '</b>'); num(z, true); hop(); return Promise.all([say('5z' + z), wait(1500)]); }).then(function () { return wait(350); }).then(ok);
          };
        });
      }
      async function shutlid() { lid(true); snd('put'); await wait(600); var q = document.createElement('div'); q.className = 'dj-q5'; q.textContent = '？'; tr.appendChild(q); }   // ふたが閉まり、上に「？」
      function hop(b) { M.forEach(function (m, i) { if (b >= 0 && Math.floor(i / n) !== b) return; m.classList.remove('dj-hop'); void m.offsetWidth; m.classList.add('dj-hop'); }); }
      function unmark() { M.forEach(function (m) { m.classList.remove('dj-f', 'dj-hop', 'dj-lit5'); }); }
      function slot(line, demo) { return new Promise(function (ok) { go = document.createElement('button'); go.className = 'dj-gh5'; go.setAttribute('aria-label', 'はこを おく'); tr.appendChild(go); var f = null; if (demo) { f = B[B.length - 1].cloneNode(true); f.className = 'dj-fl5 dj-p5'; f.setAttribute('aria-hidden', 'true'); [].forEach.call(f.querySelectorAll('.dj-m5'), function (m) { m.className = 'dj-c5'; }); tr.appendChild(f); } lay(); say(line); turn('y', '<u>👆</u><i class="dj-y5"></i>'); hand(go); nudge(function () { return go; }); go.onpointerdown = function () { if (T.held()) return; clearTimeout(idle); go.remove(); go = null; if (f) f.remove(); add(true); wait(400).then(ok); }; }); }
      async function guess(k, end) {
        clear(k); for (var i = 0; i < k; i++) add(); cl.innerHTML = ''; turn('s', '<u>👀</u>' + im(o, 'hako')); say('5mi'); await wait(500); for (i = 0; i < k; i++) { hop(i); await wait(550); } await wait(900); await shutlid();
        var l = cards(n, k), z = n * k, first = true;
        for (;;) {
          cl.innerHTML = '<div class="dj-c3 dj-go5' + (l.length < 3 ? ' dj-n2' : '') + '">' + l.map(function (x) { return '<button data-c="' + x + '" aria-label="' + x + '"><i' + (n > 1 ? ' class="dj-v5"' : '') + '>' + pic(o, n, x) + '</i>' + x + '</button>'; }).join('') + '</div>';
          turn('y', '<u>👆</u><i class="dj-k5"><a></a></i>'); var t0 = Date.now(); say('5nan');
          var v = await new Promise(function (ok) { cl.onclick = function (e) { var b = e.target.closest('[data-c]'); if (!b || dead || T.held() || Date.now() - t0 < (root.DJT ? 0 : 400)) return; cl.onclick = null; var i5 = b.querySelector('i'); b.style.setProperty('--m', Math.min(i5.clientWidth, i5.clientHeight, 200) + 'px'); b.classList.add(+b.dataset.c === z ? 'dj-ok5' : 'dj-ng5'); ok(+b.dataset.c); }; });
          V.hush(); hand(); $('.dj-c3').classList.add('dj-dn5'); lid(false);
          if (v === z) { if (first) { res.solo++; if (o.pay) o.pay(k); } if (end) res.clear = true; snd('ok'); D.joy(true); turn('s', '<b>' + z + '</b>'); hop(); await Promise.all([say('5soda'), wait(1200)]); hop(); await Promise.all([say('5z' + z), wait(1200)]); await wait(300); D.joy(false); unmark(); return; }
          if (first) { first = false; res.help++; } l = l.filter(function (x) { return x !== v; }); await wait(1000); await count(0, '5issho'); unmark(); if (l.length < 2) l = l.concat(z > 1 ? z - 1 : z + 1).filter(function (x, i, a) { return a.indexOf(x) === i; }); cl.innerHTML = ''; await shutlid();
        }
      }
      (async function () {
        step(0); clear(1); add(true); await count(0, '5kazu', true);
        step(1); clear(K[n]); add(); M.forEach(function (m, i) { m.classList.add('dj-f'); m.dataset.c = i + 1; }); num(n);
        for (var k = 2; k <= K[n]; k++) { await slot(k === 2 ? '5onaji' : '5mou', k === 2); await count(n * (k - 1), k === 2 && '5tsuzu'); }
        step(2); var q = K[n] > 2 ? [2, K[n]] : [1, 2]; for (var i = 0; i < 2; i++) await guess(q[i], i === 1);   // 最後に当てた瞬間に「できた」。まき物の前にホームへ戻っても、技がのこる
        step(3); res.clear = true; snd('win'); D.joy(true); clear(1); cl.innerHTML = '';
        var p = document.createElement('div'); p.className = 'dj-pn'; p.innerHTML = '<div class="dj-mk">' + im(o, 'hiraku') + '<div><b>' + n + '</b><div class="dj-r5">' + rep(im(o, 'mon' + n), n) + '</div></div></div><button class="dj-ar" aria-label="おわり">' + GO + '</button>'; W.appendChild(p); W.classList.add('dj-pz'); V.say('5maki'); var t1 = Date.now();
        p.lastChild.onclick = function () { if (Date.now() - t1 > (root.DJT ? 0 : 400)) fin(); };
      })();
    }); });
  }
  root.Hako5 = { play: play, home: home, K: K, cards: cards };
})(typeof window !== 'undefined' ? window : globalThis);
