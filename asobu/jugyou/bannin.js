// 宝の番人（しゅぎょうの入口）。冒険の途中で会う→ふつうの攻撃は バリアできかない→効く わざを動く絵で見せる→1つ目（1分くらい）が終わったら、弱い わざ（3れんぱつ）をすぐ うてて、バリアが1まい われる→続けるほど強くなる（6→10れんぱつ）→ぜんぶ われたら、番人が なかまになる
// Bannin.play({ box, dir, v, at: 終わっている石の数（0〜2）, mon: なかまの絵 { idle, joy, attack }, ban: 番人の絵 { idle, joy, ko }, chest: { shut, open }, bg, sound(名), onStone(数) }) → { at, clear, go: 冒険へもどったか, log: [しゅぎょうの結果] }
// 決まり（README「宝の番人」）：「じゅぎょう」「ひき算」と書かない／いつでも「さきへ すすむ」を同じ大きさで出す。やらなくても冒険は止まらない／われたバリアは もどらない。次は続きから／まちがえた すぐ後には出さない（罰に見えないように。出す時を決めるのは使う側）
(function (root) {
  'use strict';
  var K = null, SHOT = [3, 6, 10], CSS = '.bn .fd{flex:1;min-height:0;width:100%;display:block}.bn .sgs{margin-top:10px}.bn .sgk button{min-width:min(250px,44vw);min-height:76px;font-size:24px}.bn{background:#23304d}'
    + '.bn .sgk{min-height:112px}@media(max-width:480px){.bn .sgk button{font-size:18px;min-height:62px;padding:4px 8px}}@media(orientation:landscape) and (min-height:481px){.bn .sg0 .mv{width:min(94%,72vh)}}@media(orientation:landscape){.sg.bn.st .sgk{min-height:98px;padding:10px;box-sizing:border-box}}@media(max-height:480px){.bn .sgk button{min-height:48px;font-size:18px}.sg.bn.st .sgk{min-height:62px;padding:6px}.sg0 .mv+p{display:none}.sg.bn .sgs{min-height:0;margin:4px 12px 0;padding:2px 10px}}'
    + '.sg0 .rw{display:flex;align-items:center;justify-content:center;gap:clamp(8px,2vmin,18px);font-size:clamp(17px,3vmin,25px);color:#ffe9a3}.sg0 .rw svg,.sg0 .rw img{width:clamp(36px,8vmin,62px);height:auto}.sg0 .rw b{color:#fff}';
  function play(o) {
    K = root.Shugyou.kit; var mk = K.mk, tr = K.tr, dead = false, au = new Audio(), at = Math.max(0, Math.min(2, o.at || 0)), res = { at: at, clear: false, go: false, log: [] }, want = '', last = '', over, S = function (n) { if (o.sound) o.sound(n); };
    [['sgcss', K.css], ['bncss', CSS]].forEach(function (x) { if (document.getElementById(x[0])) return; var c = document.createElement('style'); c.id = x[0]; c.textContent = x[1]; document.head.appendChild(c); });
    root.Shugyou.unlock(au); var ld = root.Shugyou.load(o); ld.catch(function () {});
    var W = document.createElement('div'); W.className = 'sg bn st noruby novb noic'; W.innerHTML = '<svg class="fd" role="img" aria-label="宝の番人"></svg><div class="sgs"><button data-r aria-label="もう1かい きく">🔊</button><span></span></div><div class="sgk"></div>'; o.box.innerHTML = ''; o.box.appendChild(W);
    var $ = function (q) { return W.querySelector(q); }, svg = $('.fd'), end = new Promise(function (ok) { over = function () { if (dead) return; dead = true; au.pause(); K.on(null); root.removeEventListener('resize', fit); document.removeEventListener('visibilitychange', vis); W.remove(); ok(res); }; });
    function vis() { if (document.hidden) au.pause(); } document.addEventListener('visibilitychange', vis);
    function hear() { K.on(function (n) { if (n === want && !dead) say(n); }); } hear();
    function say(no) { want = last = no; $('.sgs span').textContent = K.say[no] || ''; if (!K.au[no]) return; want = ''; au.src = K.au[no]; var p = au.play(); if (p && p.catch) p.catch(function () {}); }
    $('[data-r]').addEventListener('click', function () { if (last) say(last); });
    // 動き。f(0〜1) を ms の間 くり返す
    function run(ms, f) { if (root.SGT) ms = Math.min(ms, root.SGT); return new Promise(function (ok) { var t0 = 0; (function go(n) { if (dead) return; if (n) { t0 = t0 || n; var k = Math.min(1, (n - t0) / ms); f(k); if (k >= 1) return ok(); } requestAnimationFrame(go); })(0); }); }
    function wait(ms) { return run(ms, function () {}); }
    function ask(l) { return new Promise(function (ok) { $('.sgk').innerHTML = l.map(function (x) { return '<button class="' + (x[2] || '') + '" data-g="' + x[0] + '">' + x[1] + '</button>'; }).join(''); $('.sgk').querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { $('.sgk').innerHTML = ''; S('tap'); ok(b.dataset.g); }); }); }); }

    // ---- 場面 ---- 横幅 760 以上、下から 22% を地面に。左に なかま、右に 番人と宝箱、その外に バリア（3まい）
    var P, A = {}, wall = 3 - at, px = 0, mood = 'idle', me = 'idle', box = 'shut';
    function fit() { var r = svg.getBoundingClientRect(); if (!r.width || !r.height) return; var a = r.width / r.height, w = Math.max(760, 470 * a), h = w / a; P = { w: w, h: h, g: h * .84, c: w / 2 }; draw(); }
    function im(u, x, y, w, g) { return mk('image', { href: u, x: x, y: y, width: w, height: w }, g); }
    function draw() {
      if (!P) return; svg.setAttribute('viewBox', '0 0 ' + P.w + ' ' + P.h); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice'); svg.innerHTML = ''; mk('image', { href: o.bg, x: 0, y: 0, width: P.w, height: P.h, preserveAspectRatio: 'xMidYMax slice' }, svg);
      A.ban = mk('g', {}, svg); if (mood !== 'gone') { im(o.chest[box], P.c + 205, P.g - 118, 150, A.ban); A.b = im(o.ban[mood], P.c - 40, P.g - 300, 320, A.ban); }
      A.w = mk('g', {}, svg); for (var i = 0; i < wall; i++) A['w' + i] = mk('path', { d: dome(1 - i * .085), fill: 'rgba(120,225,255,.16)', stroke: ['#ffffff', '#8df0ff', '#4fc3ff'][i], 'stroke-width': 7 }, A.w);
      A.me = mk('g', {}, svg); im(o.mon[me], P.c - 360, P.g - 205, 235, A.me); tr(A.me, px, 0); A.fx = mk('g', {}, svg);
    }
    function dome(k) { var x = P.c + 140, rx = 215 * k, ry = 320 * k; return 'M' + (x - rx) + ' ' + (P.g + 22) + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (x + rx) + ' ' + (P.g + 22) + 'Z'; }
    root.addEventListener('resize', fit); fit();
    function text(t, x, y, z) { return mk('text', { x: x, y: y, 'font-size': z, fill: '#e0195a', stroke: '#fff', 'stroke-width': z / 7, 'paint-order': 'stroke' }, A.fx, t); }
    // なかまの体当たり。バリアに はね返される
    async function bump() { me = 'attack'; draw(); await run(320, function (k) { tr(A.me, 90 * k * k, 0); }); S('no'); var t = text('カキーン！', P.c - 60, P.g - 235, 62); await run(420, function (k) { tr(A.me, 90 - 130 * k, -60 * Math.sin(Math.PI * k)); A.w.style.opacity = k * 12 % 2 < 1 ? 1 : .35; }); A.w.style.opacity = 1; await wait(500); t.remove(); me = 'idle'; draw(); }
    // わざ：n れんぱつ。さいごの1つで バリアが1まい われる
    async function fire(n) {
      var b = K.bag(A.fx), x0 = P.c - 300, y0 = Math.max(14, P.g - 350), tx = P.c - 68, ty = P.g - 130; await run(700, function (k) { tr(b, x0, y0 + (1 - Math.min(1, k * 3)) * -60, 1); b.h.style.transformOrigin = '62px 64px'; b.h.style.transform = 'rotate(' + Math.sin(k * 30) * 6 * k + 'deg)'; });
      me = 'attack'; draw(); S('get'); var cs = [], i, t; for (i = 0; i < n; i++) { cs.push(K.candy(A.fx)); tr(cs[i], x0 + 12 + i % 5 * 42, y0 + 40 + Math.floor(i / 5) * 46); } await wait(250);
      for (i = 0; i < n; i++) { var c = cs[i], ax = x0 + 12 + i % 5 * 42, ay = y0 + 40 + Math.floor(i / 5) * 46; await run(170, function (k) { tr(c, ax + (tx - ax) * k, ay + (ty - ay) * k - 40 * Math.sin(Math.PI * k), 1.15); }); c.remove(); if (t) t.remove(); t = text(i + 1, tx + 10, ty - 90, i === n - 1 ? 130 : 84); if (i < n - 1) S('put'); A.w.style.transform = 'translateX(' + (i % 2 ? 6 : -6) + 'px)'; }
      A.w.style.transform = ''; await crack(); t.remove(); me = 'idle'; draw();
    }
    async function crack() {
      S('win'); wall--; var w = A['w' + wall], q = [], x = P.c + 140; for (var i = 0; i < 22; i++) { var a = Math.PI * (1 + i / 21); q.push([mk('path', { d: 'M0-26L22 14-20 18z', fill: '#c9f8ff', stroke: '#fff', 'stroke-width': 3 }, A.fx), x + 205 * Math.cos(a), P.g + 305 * Math.sin(a), Math.cos(a) * 190, Math.sin(a) * 90]); }
      var h = text('パリーン！', P.c + 60, Math.max(64, P.g - 345), 64); await run(900, function (k) { w.style.opacity = Math.max(0, 1 - k * 5); q.forEach(function (s, i) { s[0].style.transform = 'translate(' + (s[1] + s[3] * k) + 'px,' + (s[2] + s[4] * k + 330 * k * k) + 'px) rotate(' + (i % 2 ? 1 : -1) * 400 * k + 'deg)'; s[0].style.opacity = 1 - k; }); }); h.remove();
    }
    // わざを ならう前の見せ場。もらえる物2つ（わざ・なかまになる番人）と長さ
    function offer() {
      var d = document.createElement('div'); d.className = 'sg0 in'; d.innerHTML = '<h2>この わざなら やぶれる！</h2><div class="mv"></div><p>アメだま 10れんぱつ</p><div class="rw">' + root.Shugyou.mark(true) + '<span>1ぷんで 3れんぱつが うてるよ</span></div><div class="rw"><img src="' + o.ban.joy + '" alt=""><span>ぜんぶ やぶると、なかまに なるよ</span></div><div class="row"><button class="go" data-g="1">✨ わざを 手に入れる</button><button data-g="0">🚶 さきへ すすむ</button></div><small>こえ VOICEVOX:九州そら</small>'; W.appendChild(d);
      var stop = root.Shugyou.waza(d.querySelector('.mv'), { mon: o.mon, foe: { idle: o.ban.idle, hit: o.ban.idle, ko: o.ban.ko }, bg: o.bg, wall: true, big: true }, true); say('k3');
      return new Promise(function (ok) { d.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { S('tap'); stop(); d.remove(); ok(b.dataset.g === '1'); }); }); });
    }
    async function learn() { au.pause(); W.hidden = true; var b = document.createElement('div'); b.style.cssText = 'position:absolute;inset:0'; o.box.appendChild(b); var r = await root.Shugyou.play(Object.assign({}, o, { box: b, one: true, au: au, at: res.at, onStone: function (n) { res.at = n; if (o.onStone) o.onStone(n); } })); b.remove(); W.hidden = false; res.log.push(r); hear(); fit(); return r; }
    async function leave(no) { say(no || 'ka'); me = 'joy'; draw(); await wait(700); await run(1500, function (k) { tr(A.me, -420 * k, -18 * Math.abs(Math.sin(k * 14))); }); over(); }

    (async function () {
      try { await ld; } catch (e) { console.error(e); return over(); }
      if (dead) return; px = -420; draw(); say(at ? 'kb' : 'k1'); await run(1100, function (k) { px = -420 * (1 - k); tr(A.me, px, -18 * Math.abs(Math.sin(k * 12))); }); px = 0;
      if (!at) { if (await ask([['a', '⚔️ こうげき', 'go'], ['0', '🚶 さきへ すすむ']]) === '0') return leave(); say('k2'); await bump(); await wait(500); if (!(await offer())) return leave(); }
      else if (await ask([['a', '💪 わざを つよくする', 'go'], ['0', '🚶 さきへ すすむ']]) === '0') return leave();
      for (;;) {
        var was = res.at, r = await learn(); if (dead) return; if (res.at === was) return leave(r.stop ? 'z1' : 'ka');   // とちゅうで やめた／今日は ここまで
        me = 'joy'; draw(); say('k5'); await ask([['a', '💥 アメだま ' + SHOT[res.at - 1] + 'れんぱつ！', 'go']]); await fire(SHOT[res.at - 1]);
        if (res.at >= 3) break; say(res.at === 1 ? 'k6' : 'k7'); if (await ask([['a', '💪 もっと つよくする（' + SHOT[res.at] + 'れんぱつ）', 'go'], ['0', '🚶 さきへ すすむ']]) === '0') return leave();
      }
      res.clear = true; mood = 'ko'; draw(); say('k8'); await wait(1500); mood = 'joy'; box = 'open'; me = 'joy'; draw(); S('win'); say('k9'); text('なかまに なった！', P.c, Math.max(70, P.g - 340), Math.min(64, P.w / 11)); await run(1200, function (k) { var y = -40 * Math.abs(Math.sin(k * 9)); tr(A.me, 0, y); A.b.style.transform = 'translateY(' + y + 'px)'; }); await ask([['0', '🚶 いっしょに すすむ', 'go']]); over();
    })();
    root.BN_ = { at: function () { return res.at; }, wall: function () { return wall; } };   // 点検用
    end.then(function () { res.go = true; }); return end;
  }
  root.Bannin = { play: play };
})(window);
