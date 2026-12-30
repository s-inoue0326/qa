// 道場の「はこを かぞえる」（5さい用）。字は使わず、絵・数字・声だけ。dojo.js の部品（先生・生徒・声・止め方）を使う
//  ①さわって数える：はこの モンスターを さわると、はねて、声が「いち、に…」。同じ子を2回さわっても ふえない
//  ②同じはこを ふやす：はこを置いて、つづきから数える（1はこに同じ数ずつ、の芽。式も「かける」も出さない）。ぜんぶで10まで
//  ③ふたの中：見てから ふたが しまる。絵のカード3まいから えらぶ（数字も付くが、絵だけで分かる）。外れたら ふたが開き、いっしょに数えてから、残りから えらぶ
//  時間せいげん・点数・へる物は無し。手が止まったら、つぎに さわる物が ゆれる
// Hako5.play({ box, dir, v, n, me, sound }) → { n, clear, solo, help }　Hako5.home({ …, st }) → えらんだ数（0＝もどる）
(function (root) {
  'use strict';
  var K = { 1: 5, 2: 4, 3: 3, 4: 2, 5: 2 }, WAIT = 7000;   // 1はこの数 → はこの数（かけて10まで）
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // ふたの中の えらぶ3つ：正しい数・1つ足りない・1はこ ちがい
  function cards(n, k) { var z = n * k, l = [z], add = function (x) { if (x > 0 && x <= 12 && l.indexOf(x) < 0) l.push(x); }; add(z - 1); add(k < K[n] ? z + n : z - n); add(z + 1); add(z + 2); return mix(l.slice(0, 3)); }
  if (typeof module !== 'undefined') { module.exports = { K: K, cards: cards }; return; }
  var CSS = '.dj-root.dj-h5 .dj-tp>button{min-width:54px;font-size:24px}.dj-root.dj-h5 .dj-bb b,.dj-h5 .dj-bb u{font-size:clamp(40px,7.4vmin,68px);line-height:1;text-decoration:none}.dj-h5 .dj-bb span{display:flex;align-items:center;gap:10px}.dj-h5 .dj-bb img{position:static!important;height:clamp(46px,8.4vmin,80px)!important;max-width:none!important;width:auto;filter:none!important;transform:none!important}'
    + '.dj-root.dj-h5 .dj-yb{display:none}.dj-root.dj-h5 .dj-ps div{display:flex;align-items:center;justify-content:center;gap:6px;padding:3px}.dj-h5 .dj-ps img{height:34px;width:auto}.dj-h5 .dj-ps div:not(.dj-on):not(.dj-ok) img{opacity:.45}'
    + '.dj-h5 .dj-tr button{position:absolute;border:0;background:none;padding:0;touch-action:none}.dj-h5 .dj-p5{position:absolute;transition:transform .3s,opacity .3s}.dj-h5 .dj-p5.dj-no{opacity:0;transform:translateY(-40px)}.dj-h5 .dj-p5>img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(50,22,0,.5))}.dj-h5 .dj-m5 img{width:100%;display:block;pointer-events:none;transition:filter .2s}.dj-h5 .dj-m5.dj-f:after{content:attr(data-c);position:absolute;right:-6%;top:2%;min-width:1.5em;height:1.5em;line-height:1.38em;border:2px solid #fff;border-radius:1em;background:#e06a00;color:#fff;font-size:clamp(15px,2.8vmin,28px);text-align:center;pointer-events:none;z-index:1}.dj-h5 .dj-m5.dj-hop img{animation:h5h .45s ease-out}@keyframes h5h{40%{transform:translateY(-26%) scale(1.06)}}.dj-h5 .dj-lit5{animation:h5l .7s ease-in-out infinite alternate}@keyframes h5l{to{transform:scale(1.14)}}'
    + '.dj-h5 .dj-tr .dj-gh5{border:5px dashed #ffe14d;border-radius:18px;background:rgba(255,225,77,.35);animation:djg 1s ease-in-out infinite alternate}'
    + '.dj-root.dj-h5 .dj-cl{align-items:center;justify-content:center}.dj-h5 .dj-n5{font-size:clamp(90px,19vmin,170px);line-height:1;color:#c25400}.dj-h5 .dj-n5.dj-pop{animation:h5p .3s}@keyframes h5p{50%{transform:scale(1.22)}}.dj-h5 .dj-c3{width:min(100%,640px);display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(8px,2vmin,16px)}.dj-h5 .dj-c3 button{border:4px solid #4a3320;border-radius:18px;background:#fff;box-shadow:0 5px 0 #b79b74;padding:8px 6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:clamp(34px,6.4vmin,56px);line-height:1;min-height:clamp(120px,19vh,190px)}.dj-h5 .dj-c3 i{font-style:normal;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-content:center;flex:1}.dj-h5 .dj-c3 .dj-v5{flex-direction:column;flex-wrap:nowrap;align-items:center}.dj-h5 .dj-c3 i s{text-decoration:none;display:grid;grid-template-columns:repeat(var(--c),auto);gap:2px;padding:3px;border:3px solid #2b7de0;border-radius:7px;background:#fbeed6}.dj-h5 .dj-c3 i img{width:clamp(16px,3.6vmin,34px);display:block}'
    + '.dj-h5 .dj-ar{width:clamp(84px,15vmin,120px);height:clamp(84px,15vmin,120px);border:4px solid #7a3600;border-radius:50%;background:#ff8a1f;box-shadow:0 6px 0 rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}.dj-h5 .dj-ar svg{width:58%}.dj-h5 .dj-pn .dj-mk div{inset:20% 10%}.dj-h5 .dj-pn .dj-mk div img{width:min(18%,80px)}.dj-h5 .dj-pn .dj-mk .dj-r5{position:static;display:flex;flex-direction:row;flex-wrap:wrap;gap:6px;inset:auto}.dj-root.dj-h5 .dj-pn .dj-mk b{font-size:2.5em;line-height:1}'
    + '.dj-h5 .dj-sh.dj-s5{grid-template-columns:repeat(6,1fr)}.dj-root.dj-h5 .dj-s5 button{grid-column:span 2;font-size:clamp(40px,7.4vmin,72px);line-height:1.05}.dj-root.dj-h5 .dj-s5 button:nth-child(4){grid-column:2/span 2}.dj-h5 .dj-s5 em{padding:0 6%;display:flex;justify-content:center;align-items:flex-end;gap:2%;height:clamp(24px,5vmin,46px)}.dj-root.dj-h5 .dj-sh.dj-s5 em img{width:19%;max-width:46px;margin:0}.dj-h5 .dj-t5{height:clamp(150px,24vh,250px);margin-bottom:-24px}'
    + '.dj-h5 .dj-hd5{position:absolute;left:50%;top:58%;z-index:3;font-size:clamp(44px,9vmin,88px);line-height:1;pointer-events:none;animation:h5d .7s ease-in-out infinite alternate}@keyframes h5d{to{transform:translateY(14px)}}.dj-h5 .dj-y5{display:inline-block;width:1.3em;height:.95em;border:5px dashed #d79b00;border-radius:.2em;background:#ffd84d;font-size:clamp(40px,7.4vmin,68px)}.dj-h5 .dj-c3.dj-go5 button{animation:h5c 2.4s ease-in-out infinite}.dj-h5 .dj-c3.dj-go5 button:nth-child(2){animation-delay:.3s}.dj-h5 .dj-c3.dj-go5 button:nth-child(3){animation-delay:.6s}@keyframes h5c{0%,24%,to{transform:none}12%{transform:translateY(-10px)}}.dj-root.dj-h5 .dj-bb button{width:60px;height:60px;font-size:26px}'
    + '@media(orientation:landscape) and (min-height:481px){.dj-h5 .dj-c3 button{min-height:44vh}.dj-h5 .dj-c3 i img{width:clamp(24px,4.6vmin,46px)}}'
    + '@media(max-height:480px){.dj-root.dj-h5 .dj-bb button{width:46px;height:46px}.dj-h5 .dj-m5.dj-f:after{font-size:12px}.dj-h5 .dj-t5{height:110px;margin-bottom:-12px}.dj-root.dj-h5 .dj-hm0{padding-bottom:0}.dj-h5 .dj-n5{font-size:96px}.dj-h5 .dj-c3 button{min-height:110px;font-size:30px}.dj-root.dj-h5 .dj-sh.dj-s5{grid-template-columns:repeat(5,1fr)}.dj-root.dj-h5 .dj-s5 button,.dj-root.dj-h5 .dj-s5 button:nth-child(4){grid-column:auto}.dj-h5 .dj-ps img{height:24px}}';
  var GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5v17l14-8.5z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
  function css() { if (document.getElementById('h5css')) return; var c = document.createElement('style'); c.id = 'h5css'; c.textContent = CSS; document.head.appendChild(c); }
  function im(o, f, alt) { return '<img alt="' + (alt || '') + '" src="' + Dojo.kit.url(o, 'img/' + f + '.webp') + '">'; }
  function rep(x, n) { return new Array(n + 1).join(x); }

  function home(o) {
    var T = Dojo.kit; return T.ready(o).then(function () {
      css(); var st = o.st || {}, h = '', nx = [1, 2, 3, 4, 5].filter(function (n) { return !st[n]; })[0], W;
      for (var n = 1; n < 6; n++) h += '<button data-n="' + n + '" aria-label="' + n + '"' + (n === nx ? ' class="dj-on"' : '') + '>' + im(o, st[n] ? 'maki' : 'maki0') + n + '<em>' + rep(im(o, 'mon' + n), n) + '</em></button>';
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
      T.cur(shut); addEventListener('resize', lay);
      function fin() { if (dead) return; T.cur(null); W.remove(); done(res); }
      function say(no) { last = no; return V.say(no).then(function () { return dead ? never : 0; }); }
      function wait(ms) { return new Promise(function (ok) { var f = function () { if (dead) return; if (T.held()) return setTimeout(f, 200); ok(); }; setTimeout(f, root.DJT ? Math.min(ms, root.DJT) : ms); }); }
      function turn(w, h) { $('.dj-te').classList.toggle('dj-on', w === 's'); $('.dj-yo').classList.toggle('dj-on', w === 'y'); $('.dj-bb').className = 'dj-bb dj-' + w; $('.dj-bb span').innerHTML = h; }
      function step(i) { [].forEach.call(W.querySelectorAll('.dj-ps div'), function (d, j) { d.className = j < i ? 'dj-ok' : j === i ? 'dj-on' : ''; }); }
      function num(x) { cl.innerHTML = '<div class="dj-n5 dj-pop" aria-live="polite">' + (x || '&nbsp;') + '</div>'; }
      function hand(e) { var h = $('.dj-hd5'); if (h) h.remove(); if (e) { h = document.createElement('span'); h.className = 'dj-hd5'; h.textContent = '👆'; e.appendChild(h); } }   // つぎに さわる所の指
      function nudge(e) { clearTimeout(idle); var f = function () { if (dead) return; if (T.held()) { idle = setTimeout(f, 1000); return; } var x = e(); if (x) { x.classList.add('dj-lit5'); res.nud = 1; } }; idle = setTimeout(f, root.DJT ? 3000 : WAIT); }
      $('[data-r]').onclick = function () { if (last) V.say(last); };
      $('[data-x]').onclick = fin;
      // はこの置き方：いつも同じ場所。k＝いま出ている数、go＝つぎに置く場所を出す
      var B = [], M = [], go = null, all = 1;
      function lay() {
        var w = tr.clientWidth, h = tr.clientHeight, c = all < 2 ? 1 : all < 3 ? (w > h * 1.1 ? 2 : 1) : all === 3 && w > h * 2.2 ? 3 : all < 5 ? 2 : 3, r = Math.ceil(all / c), p = Math.min(w / c * .94, h / r * .92 / .8, 430), q = Math.min(p / 1, 430);
        function at(e, i) { var y = Math.floor(i / c), m = y === r - 1 ? all - y * c : c, x = i % c; e.style.width = q + 'px'; e.style.height = q * .8 + 'px'; e.style.left = (w / 2 + (x - (m - 1) / 2) * q * 1.05 - q / 2) + 'px'; e.style.top = (h / 2 + (y - (r - 1) / 2) * q * .86 - q * .4) + 'px'; }
        B.forEach(at); if (go) at(go, B.length);
        var s = [0, .5, .41, .33, .3, .245][n], dx = [0, 0, .36, .3, .3, .28][n], dy = [0, 0, 0, .28, .28, .235][n], X = T.XY[n]; M.forEach(function (m, i) { var g = X[i % n]; m.style.width = q * s + 'px'; m.style.left = q * (.5 + (g[0] - 1) * dx - s / 2) + 'px'; m.style.top = q * (.4 + (g[1] - 1) * dy - s * .48) + 'px'; });
      }
      function clear(a) { all = a; tr.innerHTML = ''; B = []; M = []; go = null; }
      function add(fresh) { var d = document.createElement('div'); d.className = 'dj-p5' + (fresh ? ' dj-no' : ''); d.innerHTML = im(o, 'hako'); for (var i = 0; i < n; i++) { var b = document.createElement('button'); b.className = 'dj-m5'; b.innerHTML = im(o, 'mon' + n, 'モンスター'); d.appendChild(b); M.push(b); } B.push(d); tr.appendChild(d); lay(); if (fresh) { snd('put'); setTimeout(function () { d.classList.remove('dj-no'); }, 40); } }
      function lid(on) { B.forEach(function (d) { d.firstChild.src = T.url(o, 'img/' + (on ? 'hakof' : 'hako') + '.webp'); d.firstChild.style.objectFit = on ? 'contain' : ''; [].forEach.call(d.querySelectorAll('.dj-m5'), function (m) { m.style.visibility = on ? 'hidden' : ''; }); }); }
      // c から ぜんぶ さわるまで数える。声を待たせず、どんどん さわれる（声は最後の数に追いつく）
      function count(c) {
        return new Promise(function (ok) {
          var z = M.length, free = function () { return M.filter(function (m) { return !m.classList.contains('dj-f'); })[0]; };
          turn('y', '<u>👆</u>' + im(o, 'mon' + n)); num(c); if (!c) hand(free()); nudge(free);
          tr.onpointerdown = function (e) {
            var m = e.target.closest('.dj-m5'); if (!m || dead || T.held()) return; m.classList.remove('dj-hop'); void m.offsetWidth; m.classList.add('dj-hop'); if (m.classList.contains('dj-f')) return; hand();
            M.forEach(function (x) { x.classList.remove('dj-lit5'); }); m.classList.add('dj-f'); m.dataset.c = ++c; num(c); var s = V.say('n' + c); if (c < z) return nudge(free);
            clearTimeout(idle); tr.onpointerdown = null; s.then(function () { return dead ? never : wait(250); }).then(function () { turn('s', '<b>' + z + '</b>'); return say('5z' + z); }).then(function () { return wait(350); }).then(ok);
          };
        });
      }
      function unmark() { M.forEach(function (m) { m.classList.remove('dj-f', 'dj-hop', 'dj-lit5'); }); }
      function slot() { return new Promise(function (ok) { go = document.createElement('button'); go.className = 'dj-gh5'; go.setAttribute('aria-label', 'はこを おく'); tr.appendChild(go); lay(); turn('y', '<u>👆</u><i class="dj-y5"></i>'); hand(go); nudge(function () { return go; }); go.onpointerdown = function () { if (T.held()) return; clearTimeout(idle); go.remove(); go = null; add(true); wait(400).then(ok); }; }); }
      async function guess(k) {
        clear(k); num(''); for (var i = 0; i < k; i++) add(); turn('s', im(o, 'hakof')); await say('5mi'); await wait(1600); lid(true); snd('put'); await wait(500);
        var l = cards(n, k), z = n * k, first = true;
        for (;;) {
          cl.innerHTML = '<div class="dj-c3">' + l.map(function (x) { var h = ''; for (var i = x; i > 0; i -= n) h += '<s style="--c:' + (n === 4 ? 2 : Math.min(n, 3)) + '">' + rep(im(o, 'mon' + n), Math.min(n, i)) + '</s>'; return '<button data-c="' + x + '" aria-label="' + x + '"><i' + (n > 1 ? ' class="dj-v5"' : '') + '>' + h + '</i>' + x + '</button>'; }).join('') + '</div>';
          turn('y', '<b>？</b>' + im(o, 'mon' + n)); var t0 = Date.now(); say('5nan').then(function () { var g = cl.querySelector('.dj-c3'); if (g) g.classList.add('dj-go5'); });
          var v = await new Promise(function (ok) { cl.onclick = function (e) { var b = e.target.closest('[data-c]'); if (!b || dead || T.held() || Date.now() - t0 < (root.DJT ? 0 : 400)) return; cl.onclick = null; ok(+b.dataset.c); }; });
          V.hush(); lid(false);
          if (v === z) { if (first) res.solo++; snd('ok'); D.joy(true); turn('s', '<b>' + z + '</b>'); M.forEach(function (m) { m.classList.add('dj-hop'); }); await say('5soda'); await say('5z' + z); await wait(300); D.joy(false); unmark(); return; }
          if (first) { first = false; res.help++; } l = l.filter(function (x) { return x !== v; }); turn('s', im(o, 'mon' + n)); num(''); await say('5issho'); await count(0); unmark(); if (l.length < 2) l = l.concat(z > 1 ? z - 1 : z + 1).filter(function (x, i, a) { return a.indexOf(x) === i; }); lid(true); await wait(400);
        }
      }
      (async function () {
        step(0); clear(1); num(''); add(true); turn('s', im(o, 'mon' + n)); await say('5kazu'); await count(0);
        step(1); clear(K[n]); add(); M.forEach(function (m, i) { m.classList.add('dj-f'); m.dataset.c = i + 1; }); num(n);
        for (var k = 2; k <= K[n]; k++) { turn('s', im(o, 'hako')); await say(k === 2 ? '5onaji' : '5mou'); await slot(); if (k === 2) { turn('s', '<u>👆</u>' + im(o, 'mon' + n)); await say('5tsuzu'); } await count(n * (k - 1)); }
        step(2); var q = K[n] > 2 ? [2, K[n]] : [1, 2]; for (var i = 0; i < 2; i++) await guess(q[i]);
        step(3); res.clear = true; snd('win'); D.joy(true); clear(1); cl.innerHTML = '';
        var p = document.createElement('div'); p.className = 'dj-pn'; p.innerHTML = '<div class="dj-mk">' + im(o, 'hiraku') + '<div><b>' + n + '</b><div class="dj-r5">' + rep(im(o, 'mon' + n), n) + '</div></div></div><button class="dj-ar" aria-label="おわり">' + GO + '</button>'; W.appendChild(p); W.classList.add('dj-pz'); V.say('5maki'); var t1 = Date.now();
        p.lastChild.onclick = function () { if (Date.now() - t1 > (root.DJT ? 0 : 400)) fin(); };
      })();
    }); });
  }
  root.Hako5 = { play: play, home: home, K: K, cards: cards };
})(typeof window !== 'undefined' ? window : globalThis);
