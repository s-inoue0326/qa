// つらい合図と、やさしい助け手（2026-12-30、本人依頼）。大人がそばにいなくても、ゲームだけで「気づく→助け手→続き」まで進む
// ・合図は3つ：でたらめな数字の入力（typed）、強くふった・大人が「しずめる」を押した（hot。記録は ochi.js の s.kimo）、続けて足止めされた（tome。敵の側が呼ぶ）
// ・選ぶ問題の連打は合図にしない。つらいのか、読まずに押したのかを分けられないため
// ・助け手は「すすむ」「たすけて」「やすむ」を絵で並べるだけ。叱らない・決めつけない・終わらせない。どれを選んでも損をしない。ごほうび（コイン・物）も付けない（わざと出す物にしない）
// ・でたらめな数字は、まちがいに数えない（w でなく z に残す）。助け手の後は同じ問題へもどり、絵か、選ぶ形で出す（押せば消える、と覚えないため）
// ・助け手が出た日は、助け手の画面の中で、先に やさしい1問（前に自分で解けた問題。何も書きとめない）。その日の残りの宿題は soft：同じ問題を、選ぶ形で出す
// 数は rules.json の tsurai。記録は s.tsu ＝ { d 日, l [[時刻, 点]], t [足止めの時刻], n 出た回数, soft, k 呼んだ問題, u {出した回数}, at 出た時刻, g {選んだ回数} }
(function (root) {
  'use strict';
  var DEF = { need: 3, min: 15, hot: 30, hotNeed: 2, now: 10, tome: 3, tomeMin: 10, show: 10 }, X = {};
  function K() { return X.K || DEF; }
  function nums(t) { return (String(t == null ? '' : t).normalize('NFKC').replace(/《[^》]*》/g, '').match(/\d+(?:\.\d+)?/g) || []); }
  // 1つの答えの、でたらめらしさ。2＝けたが2つ以上多い・20倍以上、1＝5倍より大きい・同じ数字が3つ以上・0、0＝ふつうの まちがい
  function wild(v, a, q) {
    var V = nums(v), A = nums(a), big, top = 0; if (!V.length || !A.length || V.length !== A.length) return 0;
    big = Math.max.apply(null, [10].concat(nums(q).map(Number), A.map(Number))); if (big >= 1e4) return 0;   // もともと大きい数の問題は、打ちまちがいと分けられない
    V.forEach(function (w, i) { var n = +w, p, d = w.replace(/\..*/, ''); p = d.length >= String(Math.floor(big)).length + 2 || n >= big * 20 ? 2 : n > big * 5 || /^(\d)\1\1+$/.test(d) && w !== A[i] || n === 0 && +A[i] > 0 ? 1 : 0; if (p > top) top = p; });
    return top;
  }
  function day(s, d) { return s.tsu && s.tsu.d === d ? s.tsu : (s.tsu = { d: d, l: [], t: [], n: 0, u: {}, g: {} }); }
  // 直前に強くふった・落とした・大人が「しずめる」を押した。hot＝まず休む時間（now 分）。long＝合図を早めに受ける長さ
  function hot(s, now, min) { return (Array.isArray(s.kimo) ? s.kimo : []).slice(-6).some(function (e) { return e && e.w && now - e.t >= 0 && now - e.t < (min || K().now) * 60000; }); }
  function soft(s, d) { return !!(s.tsu && s.tsu.d === d && s.tsu.soft); }
  // 数字の答えが外れた時に呼ぶ。0 ふつうの まちがい、1 数えずに もう一度入れてもらう、2 助け手を出す
  function typed(s, v, x, now, d) {
    var p = wild(v, x.a, x.q), o, k = K(), t; if (!p) return 0; o = day(s, d); o.l = o.l.filter(function (e) { return now - e[0] < k.min * 60000; }); o.l.push([now, p]);
    t = o.l.reduce(function (a, e) { return a + e[1]; }, 0); if (t >= (hot(s, now, k.hot) ? k.hotNeed : k.need)) return 2; return p > 1 ? 1 : 0;
  }
  // 敵や問題で足止めされるたびに呼ぶ。続いたら true
  function tome(s, now, d) { var o, k = K(); if (!k.tome) return false; o = day(s, d); o.t = (o.t || []).filter(function (t) { return now - t < k.tomeMin * 60000; }); o.t.push(now); if (o.t.length < k.tome) return false; o.t = []; return true; }
  // 助け手が出た。key＝いまの問題。宿題の数（s.ow・s.pack）・コイン・まちがいには、いっさい さわらない（何度も数が合わなくなったため、単純にした）
  function came(s, key, now, d, why) { var o = day(s, d); o.l = []; o.t = []; o.n++; o.at = now; if (why === 'tome') return; o.soft = 1; if (key) o.k = key; }
  function key(x) { return x.k + (x.like || x.bu ? '|' + x.q : ''); }   // 問題を見分ける名前。類題（like）と 小さく分けた問題（bu）は元の問題と k が同じなので、文も付けて分ける
  function hard(s, key, d) { return soft(s, d) && s.tsu.k === key; }   // 助け手を呼んだ問題か。もどってきた時は、はじめから絵を出す
  // 前に解けた問題が1つも無く、紙にほかの問題も無い時の、小さい足し算（元の問題と同じ式にはしない。q＝元の問題）
  function mini(id, key, make, rand, q) { var ng = nums(q).join('+'), a, b, n, x; do { a = 2 + Math.floor(rand() * 4); b = 1 + Math.floor(rand() * 3); n = a + b; } while (a + '+' + b === ng || b + '+' + a === ng); x = make({ id: id, g: 1, q: [[a + '＋' + b + 'は？', String(n), String(n + 1), String(n - 1), a + 'と ' + b + 'で ' + n]] }, 0, rand); if (x) x.k = key; return x && { id: id, x: x }; }
  // 確実にできる1問：前に自分で解けて、一度も まちがえていない問題。無ければ、今は解けている問題。少なく出した物から
  function sure(s, packs, make, rand, d, not) {
    var o = day(s, d), a = [], b = [], l; packs.forEach(function (p) { var S = s.pack && s.pack.st[p.id] || {}; p.q.forEach(function (q, i) { var z = S[i], k = p.id + ':' + i; if (!q || !z || !(z.r > 0) || k === not) return; (z.w ? b : a).push({ p: p, i: i, k: k, v: (o.u[k] || 0) + rand() * 0.9 }); }); });
    l = (a.length > 2 ? a : a.concat(b)).sort(function (x, y) { return x.v - y.v; }); for (var i = 0; i < l.length; i++) { var x = make(l[i].p, l[i].i, rand); if (x && x.c && x.c.length > 1) { o.u[l[i].k] = (o.u[l[i].k] || 0) + 1; return { id: l[i].p.id, x: x }; } } return null;
  }
  // 助け手の画面の中で出す、やさしい1問。小さく出せる短い物だけ。無ければ小さい足し算
  function easy(s, packs, make, rand, d, x) { var L = function (t) { return String(t).replace(/《[^》]*》/g, '').length; }, z; for (var i = 0; i < 4; i++) { z = sure(s, packs, make, rand, d, x.k); if (z && L(z.x.q) <= 18 && !z.x.fig && z.x.c.every(function (c) { return L(c) <= 6; })) return z.x; } return mini('p', x.k, make, rand, x.q).x; }
  // 大人のリモコンに「見に行ってあげてください」を出す間
  function near(s, now) { return !!(s && s.tsu && s.tsu.at && now - s.tsu.at >= 0 && now - s.tsu.at < K().show * 60000); }
  // 前の記録（z の印が無い頃）の、でたらめな数字を まちがいから除く
  function clean(e) { return (e.w || []).filter(function (v) { return !(/^\s*\d+\D*$/.test(String(v)) && !(e.c || []).some(function (c) { return String(c) === String(v); }) && wild(v, e.a, e.q) > 1); }); }
  Object.assign(X, { wild: wild, typed: typed, tome: tome, hot: hot, soft: soft, came: came, key: key, hard: hard, mini: mini, sure: sure, easy: easy, near: near, clean: clean });
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Tsurai = X;

  // ---- ここから画面 ----
  var D = document, SRC = D.currentScript && D.currentScript.src || 'js/tsurai.js', DIR = SRC.replace(/js\/tsurai\.js.*$/, ''), VER = (/\?.*$/.exec(SRC) || [''])[0], cur = null;
  function pic(k) { return DIR + 'img/' + k + '.webp' + VER; }
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  // 助け手は7大天使のうち1人（同じ人が続けては出ない）。だれが来ても、場所（左下）・言葉・ボタン・助けの中身は同じ。光・大きい音は使わない。絵は test/tenshi_e.py
  var TEN = [['sasaeru', 'ササエル'], ['kazoeru', 'カゾエル'], ['oboeru', 'オボエル'], ['kangaeru', 'カンガエル'], ['kotaeru', 'コタエル'], ['tsutaeru', 'ツタエル'], ['totonoeru', 'トトノエル']], mae = -1;
  function dare() { var i = Math.floor(Math.random() * (mae < 0 ? 7 : 6)); if (mae >= 0 && i >= mae) i++; mae = i; return TEN[i]; }
  var css = '.tu{position:fixed;inset:0;z-index:90;display:grid;place-items:stretch;place-content:stretch;grid-template:minmax(0,1fr) auto/minmax(0,40%) minmax(0,1fr);gap:0 2vmin;padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:rgba(112,138,184,.98);touch-action:manipulation;-webkit-user-select:none;user-select:none;color:#3a2a18;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:800}@keyframes tui{from{opacity:0}}.tu.tu1{animation:tui 1.2s ease-out}'
    + '.tu .tuk{grid-area:1/1/3/2;align-self:end;justify-self:center;width:min(100%,62vh);max-height:100%;object-fit:contain;pointer-events:none}.tu .tuf{grid-area:1/2;align-self:end;justify-self:start;position:relative;margin:0 0 3vmin;padding:14px 24px;background:#fffdf5;border:4px solid #3a2a18;border-radius:22px;font-size:clamp(20px,3.6vmin,32px);line-height:1.45}.tu .tuf span{display:inline-block}.tu .tun{display:block;font-size:.72em;line-height:1.3;color:#7a5a2c}.tu .tuf::before{content:"";position:absolute;left:-15px;bottom:22px;width:20px;height:20px;background:#fffdf5;border:solid #3a2a18;border-width:0 0 4px 4px;transform:rotate(45deg)}'
    + '.tu .tub{grid-area:2/2;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2vmin;margin-bottom:4vmin}.tu button{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;min-width:0;min-height:88px;margin:0;padding:8px 4px 10px;background:#fffdf5;color:#3a2a18;border:4px solid #3a2a18;border-radius:22px;box-shadow:0 5px 0 rgba(58,42,24,.6);font:900 clamp(18px,3.3vmin,30px)/1.25 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;text-shadow:none}.tu button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(58,42,24,.6)}.tu .tub i{position:relative;display:block;width:100%;height:min(24vh,20vw);overflow:hidden}.tu .tub i img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.tu .tub i .szhr{position:absolute;left:50%;top:0;height:100%;translate:-50% 0}.tu .tub i .tuy{inset:auto 2% 2% auto;width:36%;height:44%;transform:rotate(-90deg)}'
    + '.tu .tug{grid-area:1/2;position:relative;min-height:0;margin:0 0 2vmin;border-radius:22px;background:#e9f0d6;border:4px solid #3a2a18}.tu .tug{display:flex;flex-wrap:wrap;align-content:center;align-items:center;justify-content:center;gap:2vmin;padding:2vmin;box-sizing:border-box}.tu .tug button{background:none;border:0;box-shadow:none;padding:0;position:relative;width:46%;max-width:62vh;min-height:0;justify-content:center}.tu .tug3 button{width:46%}.tu .tug button img:first-child{width:100%;max-height:34vh;object-fit:contain}.tu .tuyb{position:absolute;left:46%;top:42%;width:42%;pointer-events:none;animation:tuyb 1.6s ease-in-out infinite}@keyframes tuyb{50%{transform:translateY(-14px)}}.tu [hidden]{display:none}.tu .tub i .tu2{inset:0 auto auto 0;width:62%;height:72%}.tu .tub i .tu3{inset:auto 0 0 auto;width:66%;height:52%}.tu .tub .tuz>img:first-child{transform:scale(1.5)}.tu .tub i .tuzz{inset:0 4% auto auto;width:26%;height:34%}.tu.tue{grid-template-rows:auto minmax(0,1fr) auto}.tu.tue .tuk{grid-area:1/1/4/2}.tu.tue .tuf{margin-bottom:2vmin}.tu.tue .tug{grid-area:2/2}.tu.tue .tub{grid-area:3/2;grid-template-columns:minmax(0,340px);justify-content:center;margin-bottom:1vmin}.tu.tue .tub button{flex-direction:row;justify-content:center;min-height:76px}.tu.tue .tub button img{width:46px;height:46px;transform:rotate(-90deg)}.tu.tue .tub button[hidden]{display:flex;visibility:hidden}'
    + '.tu.tut{grid-template-rows:auto minmax(0,1fr)}.tu.tut .tug{align-content:center;gap:2.4vmin}.tu.tut .tug p{width:100%;margin:0;text-align:center;font-size:clamp(28px,6vmin,54px);line-height:1.5}.tu.tut .tug button{width:42%;max-width:none;min-height:clamp(64px,13vmin,120px);background:#fffdf5;border:4px solid #3a2a18;box-shadow:0 5px 0 rgba(58,42,24,.6);font-size:clamp(26px,5.4vmin,48px)}.tu.tut .tug button:disabled{opacity:.3}.tu.tut .tug button.on{background:#ffd84a}'
    + '@media (orientation:landscape){.tu.tue .tuf{align-self:start}.tu.tue .tuf::before{display:none}.tu .tug3 button{width:30%}@media (min-height:600px){.tu .tug3 button{width:46%}}}.tu.tue{background:#708ab8}@media (orientation:portrait){.tu{padding-top:max(26px,env(safe-area-inset-top));grid-template:minmax(0,1fr) auto auto/minmax(0,44%) minmax(0,1fr)}.tu .tuk{grid-area:1/1/3/2}.tu .tuf{grid-area:2/2;align-self:center}.tu .tub{grid-area:3/1/4/3;margin-top:2vmin}.tu .tub i{height:min(20vh,24vw)}.tu.tue{grid-template-rows:auto minmax(0,1fr) auto}.tu.tue .tuk{grid-area:1/1;width:min(100%,26vh)}.tu.tue .tuf{grid-area:1/2;align-self:end}.tu.tue .tug{grid-area:2/1/3/3}.tu.tue .tub{grid-area:3/1/4/3;margin-top:0}}'
    + '.turk{position:absolute;left:max(3%,calc(50% - 78vmin));bottom:46%;height:min(32vh,30vw);pointer-events:none;animation:turf 6s ease-in-out infinite}@keyframes turf{50%{transform:translateY(-4%)}}@media (orientation:portrait){.turk{left:50%;translate:-50% 0;bottom:63%;height:min(20vh,40vw)}}@media (prefers-reduced-motion:reduce){.tu,.tuyb,.turk{animation:none}}@media print{.tu{display:none}}';
  function style() { if (!D.getElementById('tucss')) { var c = D.createElement('style'); c.id = 'tucss'; c.textContent = css; D.head.appendChild(c); } }
  // 助け手を出す。o＝{ KY ふりがな, say(文) 声, tap() 押した音, stat(選んだ物), n 何回目か、x＝やさしい1問、ok() 合った音 }。すすむ・やすむの後は やさしい1問、たすけての後は そのまま終わる。返すのは 'go' か 'e'
  X.help = function (o) {
    style(); o = o || {}; if (cur) return cur.p; var me = cur = { w: null }, free = 0, W = dare(), wp = function (k) { return pic('tasuke/' + W[0] + '_' + k); }; ['joy', 'sleep'].forEach(function (k) { new Image().src = wp(k); }); me.p = new Promise(function (ok) {
      function end(v) { if (cur !== me) return; cur = null; if (me.w) me.w.remove(); ok(v); }
      function open(c, h) { if (me.w) me.w.remove(); me.w = el('<div class="ov tu novb noruby ' + c + '" role="dialog" aria-label="助け手">' + h + '</div>'); D.body.appendChild(me.w); free = performance.now() + 900; ['pointerdown', 'touchstart', 'click'].forEach(function (k) { me.w.addEventListener(k, function (e) { e.stopPropagation(); }); }); return me.w; }   // 出てすぐの0.9秒は、連打していた指を受けない
      function tap(b, f) { b.addEventListener('click', function () { if (performance.now() < free) return; if (o.tap) o.tap(); f(); }); }
      function say(t) { if (o.say) o.say(t); }
      function pick() {
        var S = root.Shizu, P = S && S.parts, h = P ? P.hero('idle') : '<img src="' + pic('shizu/ya') + '" alt="">', z = P ? P.pal('sleep', '', true) : '<img src="' + wp('sleep') + '" alt="">', T = 'ここに いるよ。どれに する？';
        if (P) P.style(); var w = open('tu1', '<img class="tuk" src="' + wp('idle') + '" alt=""><div class="tuf"><b class="tun">' + W[1] + '</b><span>ここに いるよ。</span><span>どれに する？</span></div><div class="tub"><button data-a="go"><i>' + h + '<img class="tuy" src="' + pic('shizu/ya') + '" alt=""></i>すすむ</button>' + '<button data-a="e"><i><img class="tu2" src="' + wp('joy') + '" alt=""><img class="tu3" src="' + pic('tasuke/sara2') + '" alt=""></i>たすけて</button>' + '<button data-a="z"><i class="tuz">' + z + '<img class="tuzz" src="' + pic('shizu/zz') + '" alt=""></i>やすむ</button></div>');
        [].forEach.call(w.querySelectorAll('[data-a]'), function (b) { tap(b, function () { var a = b.dataset.a; if (o.stat) o.stat(a); if (a === 'go') return toi(); if (a === 'e') return e(); rest(); }); }); say(T + 'すすむ。たすけて。やすむ。');
      }
      // やすむ：しずかな夜の のはら（強くふった時と同じ画面）。5秒たって、さわっていなければ「つづきから」が出る（20秒で必ず出る）
      function rest() {
        var S = root.Shizu, t0 = performance.now(), last = t0, w, r, k; if (!S || !S.rest) return toi(); w = open('', ''); w.className = 'ov novb noruby'; w.style.cssText = 'position:fixed;inset:0;z-index:90;background:#05080f'; w.addEventListener('pointerdown', function () { last = performance.now(); }, true);
        r = S.rest(w, function () { if (me.w !== w) return; clearInterval(k); r.end(); toi(); }, { say: 'ゆっくり やすんでね。つづきは、やじるしを おしてね。', oya: '問題で つかれた時の、休む画面です。「つづきから」を押すと戻ります。時間の決まりは ありません。となりで、少し待ってあげてください。' });
        w.querySelector('.szki').appendChild(el('<img class="turk" src="' + wp('sleep') + '" alt="">')); say('ここで、いっしょに やすもう。');
        k = setInterval(function () { if (!w.isConnected) return clearInterval(k); var n = performance.now(); if (n - t0 > 20000 || n - t0 > 5000 && n - last > 1000) { clearInterval(k); r.on(true); } }, 250);
      }
      // たすけて：指で動かす小さい絵を1つだけ。おさらを さわると、いちごが のる。まちがいは起こらない
      function e() {
        var ns = String(o.q || '').match(/\d+/g) || [], LS = [[3, 2], [2, 3], [3, 3], [2, 2]].filter(function (l) { return ns.indexOf(String(l[0] * l[1])) < 0; }); if (!LS.length) LS = [[2, 2]]; var L = LS[(o.n || 0) % LS.length], n = L[0], h = L[1], c = 0, T = 'おさらを さわってね。', P = '';
        for (var i = 0; i < n; i++) P += '<button aria-label="おさら ' + (i + 1) + '"><img src="' + pic('tasuke/sara0') + '" alt="">' + (i ? '' : '<img class="tuyb" src="' + pic('shizu/yubi') + '" alt="">') + '</button>'; new Image().src = pic('tasuke/sara' + h);
        var w = open('tue', '<img class="tuk" src="' + wp('idle') + '" alt=""><div class="tuf">' + T + '</div><div class="tug tug' + n + '">' + P + '</div><div class="tub"><button data-a="ok" hidden><img src="' + pic('shizu/ya') + '" alt="">すすむ</button></div>'), f = w.querySelector('.tuf'), y = w.querySelector('.tuyb'); free -= 500;
        [].forEach.call(w.querySelectorAll('.tug button'), function (b) { tap(b, function () { if (b.classList.contains('on')) return; b.classList.add('on'); b.firstChild.src = pic('tasuke/sara' + h); y.hidden = true; c++; f.textContent = c < n ? h * c + 'こ。' : h + 'こずつ ' + n + 'まいで、' + h * n + 'こ。'; say(f.textContent); if (c === n) { w.querySelector('[data-a=ok]').hidden = false; free = performance.now() + 500; } }); });
        tap(w.querySelector('[data-a=ok]'), function () { end('e'); }); say(T);
      }
      // やさしい1問：この画面の中だけ。合うまで選べて、まちがえた札は うすくなるだけ。点・コイン・記録には入らない
      function toi() {
        var x = o.x, T = 'これは できるかな。', K0 = o.KY || function (t) { return String(t).replace(/《[^》]*》/g, ''); }; if (!x) return end('go');
        var w = open('tue tut', '<img class="tuk" src="' + wp('idle') + '" alt=""><div class="tuf">' + T + '</div><div class="tug"><p>' + K0(x.q) + '</p>' + x.c.map(function (c, i) { return '<button data-c="' + i + '">' + K0(c) + '</button>'; }).join('') + '</div>'), k = false; free -= 400; say(T);
        [].forEach.call(w.querySelectorAll('[data-c]'), function (b) { tap(b, function () { if (k || b.disabled) return; if (x.c[+b.dataset.c] !== x.a) { b.disabled = true; return; } k = true; b.classList.add('on'); w.querySelector('.tuk').src = wp('joy'); w.querySelector('.tuf').textContent = 'できたね。'; say('できたね。'); if (o.ok) o.ok(); setTimeout(function () { end('go'); }, 1500); }); });
      }
      pick();
    });
    return me.p;
  };
  X.on = function () { return !!cur; };
})(typeof window === 'undefined' ? globalThis : window);
