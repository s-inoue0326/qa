// 宝の番人（しゅぎょうの入口）。冒険の途中で会う→ふつうの攻撃は バリアできかない→効く わざを動く絵で見せる→1つ目（1分くらい）が終わったら、弱い わざ（3れんぱつ）をすぐ うてて、バリアが1まい われる→続けるほど強くなる（6→10れんぱつ）→ぜんぶ われたら、番人が なかまになる
// Bannin.play({ box, dir, v, at: 終わっている石の数（0〜3）, shot: うった わざの数（0〜3。at より少なければ、うつ所から）, au: もう音を出せる <audio>（ゲームに入れる時は渡す。さわった すぐ後でないと、iPad は新しい <audio> を鳴らせない）, mon: なかまの絵 { idle, joy, attack }, ban: 番人の絵 { idle, joy, ko }, chest: { shut, open }, kd: なかまの属性（hi・mi など。玉の絵と名前）, fx: 立体の絵の場所を返す(名)（無ければ img/bannin/）, bg, sound(名), onStone(数), onShot(数) }) → { at, shot, clear: なかまに なったか, log: [しゅぎょうの結果] }
// 決まり（README「宝の番人」）：「じゅぎょう」「ひき算」と書かない／いつでも「さきへ すすむ」を同じ大きさで出す。やらなくても冒険は止まらない／われたバリアは もどらない。次は続きから／まちがえた すぐ後には出さない（罰に見えないように。出す時を決めるのは使う側）
(function (root) {
  'use strict';
  var K = null, SHOT = [3, 6, 10], CSS = '.bn .fd{flex:1;min-height:0;width:100%;display:block}.bn .sgs{margin-top:10px}.bn .sgk button{min-width:min(250px,44vw);min-height:76px;font-size:24px}.bn{background:#23304d}'
    + '.bn .sgk{min-height:112px}@media(max-width:480px){.sg.bn .sgk{min-height:158px}.sg.bn .sgs{min-height:72px}.sg0 .rw{gap:5px;font-size:15px}.sg0 .rw b{padding:4px 6px}.bn .sg0 h2{padding:0 50px}.bn .sgk button{font-size:18px;min-height:62px;padding:4px 8px}}@media(orientation:landscape) and (min-height:481px){.bn .sg0 .mv{width:min(94%,72vh)}}@media(orientation:landscape){.sg.bn .sgs{min-height:0}.sg.bn.st .sgk{min-height:98px;padding:10px;box-sizing:border-box}}@media(max-height:480px){.bn .sgk button{min-height:48px;font-size:18px}.sg.bn.st .sgk{min-height:62px;padding:6px}.sg0 .mv+p{display:none}.bn .sg0 .mv{width:min(48%,50vh)}.sg.bn .sgs{min-height:0;margin:4px 12px 0;padding:2px 10px}}'
    + '.sg0 .rw{display:flex;align-items:center;justify-content:center;gap:clamp(8px,2vmin,18px);font-size:clamp(17px,3vmin,25px);color:#ffe9a3}.sg0 .rw svg,.sg0 .rw img{width:clamp(44px,11vmin,92px);height:auto}.sg0 .rw b{white-space:nowrap;color:#fff;background:#3a4a72;border-radius:12px;padding:4px 10px;line-height:1.15}.sg0 .rw b i{display:block;font-style:normal;font-size:1.5em}.sg0 .rw b.f{background:#ff8a1f}.sg0 .sp{position:absolute;right:12px;top:12px;min-width:56px;padding:0}';
  function play(o) {
    K = root.Shugyou.kit; var mk = K.mk, tr = K.tr, dead = false, au = o.au || new Audio(), at = Math.max(0, Math.min(3, o.at || 0)), shot = Math.max(0, Math.min(at, o.shot == null ? at : o.shot)), res = { at: at, shot: shot, clear: false, log: [] }, fresh = K.fresh, want = '', last = '', over, S = function (n) { if (o.sound) o.sound(n); };
    [['sgcss', K.css], ['bncss', CSS]].forEach(function (x) { if (document.getElementById(x[0])) return; var c = document.createElement('style'); c.id = x[0]; c.textContent = x[1]; document.head.appendChild(c); });
    if (!o.au) root.Shugyou.unlock(au); var ld = root.Shugyou.load(o); ld.catch(function () {});
    var W = document.createElement('div'); W.className = 'sg bn st noruby novb noic'; W.innerHTML = '<svg class="fd" role="img" aria-label="宝の番人"></svg><div class="sgs"><button data-r aria-label="もう1かい きく">🔊</button><span></span></div><div class="sgk"></div>'; o.box.innerHTML = ''; o.box.appendChild(W);
    var $ = function (q) { return W.querySelector(q); }, svg = $('.fd'), end = new Promise(function (ok) { over = function () { if (dead) return; dead = true; au.pause(); K.on(null); root.removeEventListener('resize', fit); if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', vis); W.remove(); ok(res); }; });
    function vis() { if (document.hidden) au.pause(); } document.addEventListener('visibilitychange', vis);
    function hear() { K.on(function (n) { if (n === want && !dead) say(n); }); } hear();
    var mute = false; function say(no) { want = last = no; $('.sgs span').textContent = K.say[no] || ''; if (!K.au[no]) return; want = ''; au.src = K.au[no]; var p = au.play(); if (p && p.catch) p.catch(function (e) { if (e.name === 'NotAllowedError') mute = true; }); }
    W.addEventListener('pointerup', function () { if (mute) { mute = false; if (last) say(last); } });   // 音を止められていたら、さわった時に言い直す
    // 言い終わるまで待つ（自分で進む所だけ）。さわれば すぐ次へ
    function heard() { if (root.SGT) return wait(root.SGT); return new Promise(function (ok) { var t = 0, go = false, f = function () { if (t > 300) go = true; }; W.addEventListener('pointerup', f); var k = setInterval(function () { if (dead) return clearInterval(k); t += 50; if (!go && t < 1200) return; if (!go && !au.paused && !au.ended && t < 6500) return; if (!go && au.paused && t < 1800) return; clearInterval(k); W.removeEventListener('pointerup', f); ok(); }, 50); }); }
    $('[data-r]').addEventListener('click', function () { if (last) say(last); });
    // 動き。f(0〜1) を ms の間 くり返す
    function run(ms, f) { if (root.SGT) ms = Math.min(ms, root.SGT); return new Promise(function (ok) { var t0 = 0; (function go(n) { if (dead) return; if (n) { t0 = t0 || n; var k = Math.min(1, (n - t0) / ms); f(k); if (k >= 1) return ok(); } requestAnimationFrame(go); })(0); }); }
    function wait(ms) { return run(ms, function () {}); }
    function ask(l) { var f = fresh(); return new Promise(function (ok) { $('.sgk').innerHTML = l.map(function (x) { return '<button class="' + (x[2] || '') + '" data-g="' + x[0] + '">' + x[1] + '</button>'; }).join(''); $('.sgk').querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { if (f()) return; $('.sgk').innerHTML = ''; S('tap'); ok(b.dataset.g); }); }); }); }

    // ---- 場面 ---- 横幅 760 以上、下から 16% を地面に。左に なかま、右に 番人と宝箱、その外に バリア（3まい。外から われて、小さくなる）
    // 絵は初めに全部置いて、出す・隠すだけを切りかえる（作り直すと、iPad で一瞬 消えることがある）。向きが変わった時だけ置き直す
    var P, A = {}, wall = 3 - shot, px = 0, mood = 'idle', me = 'idle', box = 'shut', note = '', busy = false, hibi = 0;
    function fit() { var r = svg.getBoundingClientRect(); if (!r.width || !r.height) return; var a = r.width / r.height, w = Math.max(760, 500 * a), h = w / a; if (P && Math.abs(P.w - w) < 12 && Math.abs(P.h - h) < 12) return; P = { w: w, h: h, g: h - 78, c: w / 2 }; build(); }
    function im(u, x, y, w, g) { return mk('image', { href: u, x: x, y: y, width: w, height: w }, g); }
    function each(m, f) { for (var k in m) f(k, m[k]); }
    function build() {
      svg.setAttribute('viewBox', '0 0 ' + P.w + ' ' + P.h); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice'); svg.innerHTML = ''; mk('image', { href: o.bg, x: 0, y: 0, width: P.w, height: P.h, preserveAspectRatio: 'xMidYMax slice' }, svg);
      A.box = {}; A.b = {}; A.m = {}; each(o.chest, function (k, u) { A.box[k] = im(u, P.c + 188, P.g - 118, 150, svg); }); A.wb = mk('g', {}, svg); A.gb = mk('g', {}, svg); each(o.ban, function (k, u) { A.b[k] = im(u, P.c - 40, P.g - 300, 320, A.gb); });
      A.w = mk('g', {}, svg); A.d = K.baria(o, A.wb, A.w, P.c - 116, P.g - 418, 512);
      A.pip = mk('text', { x: P.c + 140, y: P.g + 64, 'font-size': 36 }, svg); A.me = mk('g', {}, svg); each(o.mon, function (k, u) { A.m[k] = im(u, P.c - 360, P.g - 205, 235, A.me); }); tr(A.me, px, 0); A.fx = mk('g', {}, svg); draw();
    }
    function draw() {
      if (!P) return; function vis(m, on) { each(m, function (k, e) { e.style.visibility = k === on ? 'visible' : 'hidden'; }); }
      vis(A.box, box); vis(A.b, mood); vis(A.m, me); A.d.set(wall, hibi); A.pip.textContent = ['', '🛡️', '🛡️🛡️', '🛡️🛡️🛡️'][wall]; if (A.note) A.note.remove(); A.note = note ? text(note, P.c, Math.max(66, P.g - 345), Math.min(62, P.w / 12)) : null;
    }
    root.addEventListener('resize', fit); var ro = root.ResizeObserver ? new ResizeObserver(function () { if (!busy) fit(); }) : null; if (ro) ro.observe(svg); fit();   // 言葉の行の数で場面の高さが変わった時も。わざの動きの間は置き直さない
    function text(t, x, y, z) { return mk('text', { x: x, y: y, 'font-size': z, fill: '#e0195a', stroke: '#fff', 'stroke-width': z / 7, 'paint-order': 'stroke' }, A.fx, t); }
    // なかまの体当たり。バリアは へこんで もどるだけで、ひびも入らない
    async function bump() { me = 'attack'; draw(); await run(320, function (k) { tr(A.me, 90 * k * k, 0); }); S('no'); var t = text('カキーン！', P.c - 60, P.g - 235, 62); await run(420, function (k) { tr(A.me, 90 - 130 * k, -60 * Math.sin(Math.PI * k)); A.d.push(k); }); await wait(500); t.remove(); me = 'idle'; draw(); }
    // わざ：仲間の属性の玉を n れんぱつ。当たるたびに ひびが ふえ、さいごの1つで バリアが1まい われる
    async function fire(n) {
      fit(); busy = true;
      var x0 = P.c - 290, y0 = Math.max(48, P.g - 330), tx = P.c - 30, cs = [], i, t; function at(i) { return [x0 + i % 5 * 56, y0 + Math.floor(i / 5) * 62]; }
      for (i = 0; i < n; i++) { cs.push(K.ball(A.fx, o, 66)); tr(cs[i], at(i)[0], at(i)[1], 0); } S('get'); await run(260 + n * 55, function (k) { cs.forEach(function (c, i) { tr(c, at(i)[0], at(i)[1], Math.max(0, Math.min(1, (k * (260 + n * 55) - i * 55) / 260))); }); }); await wait(200); me = 'attack'; draw();
      for (i = 0; i < n; i++) { var c = cs[i], a = at(i), hx = tx - 14 + i * 37 % 40, hy = P.g - 175 + i * 53 % 80; await run(170, function (k) { tr(c, a[0] + (hx - a[0]) * k, a[1] + (hy - a[1]) * k - 40 * Math.sin(Math.PI * k), 1.2); }); c.remove(); if (t) t.remove(); t = text(i + 1, tx - 50, P.g - 250, i === n - 1 ? 130 : 84); if (i === n - 1) break; S('put'); hibi = i + 1 >= n * .66 ? 2 : i + 1 >= n * .33 ? 1 : 0; A.d.set(wall, hibi); splash(hx, hy, 1); run(180, A.d.push); }
      splash(tx + 40, P.g - 150, 1.8); hibi = 0; await crack(); t.remove(); me = 'idle'; busy = false; draw(); fit();
    }
    function splash(x, y, z) { var r = K.reel(o, 'ate_' + (o.kd || 'mi') + '_', 6, -115, -115, 230, A.fx); tr(r.g, x, y, z); run(z > 1 ? 420 : 260, function (k) { r.show(k >= 1 ? -1 : Math.floor(k * 6)); if (k >= 1) r.g.remove(); }); }
    async function crack() {
      S('win'); wall--; draw(); var h = text('パリーン！', P.c + 140, Math.max(62, P.g - 345), 66); await run(950, function (k) { A.d.ware(k); svg.style.transform = k < .3 ? 'translate(' + Math.sin(k * 90) * 6 * (1 - k * 3) + 'px,0)' : ''; }); h.remove(); draw();
    }
    // わざを ならう前の見せ場。もらえる物2つ（わざ・なかまになる番人）と長さ
    function offer() {
      var d = document.createElement('div'); d.className = 'sg0 in'; d.innerHTML = '<button class="sp" aria-label="もう1かい きく">🔊</button><h2>この わざなら やぶれる！</h2><div class="mv"></div><p>' + K.tama(o) + ' 10れんぱつ</p><div class="rw">' + SHOT.map(function (n, i) { return '<b class="' + (i ? '' : 'f') + '"><i>💥' + n + '</i>1ぷん</b><span>➡</span>'; }).join('') + '<img src="' + o.ban.joy + '" alt="なかまになる"></div><div class="row"><button class="go" data-g="1">✨ わざを 手に入れる</button><button data-g="0">🚶 さきへ すすむ</button></div><small>こえ VOICEVOX:九州そら</small>'; W.appendChild(d); d.querySelector('.sp').addEventListener('click', function () { say('k3'); });
      var stop = root.Shugyou.waza(d.querySelector('.mv'), { mon: o.mon, foe: { idle: o.ban.idle, hit: o.ban.idle, ko: o.ban.ko }, bg: o.bg, kd: o.kd, fx: o.fx, dir: o.dir, v: o.v, wall: true, big: true }, true); say('k3'); var f = fresh();
      return new Promise(function (ok) { d.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { if (f()) return; S('tap'); stop(); d.remove(); ok(b.dataset.g === '1'); }); }); });
    }
    async function learn() { au.pause(); W.hidden = true; var b = document.createElement('div'); b.style.cssText = 'position:absolute;inset:0'; o.box.appendChild(b); var r = await root.Shugyou.play(Object.assign({}, o, { box: b, one: true, au: au, at: res.at, goal: '💥 ' + SHOT[res.at] + 'れんぱつ', foeimg: o.ban.idle, onStone: function (n) { res.at = n; if (o.onStone) o.onStone(n); } })); b.remove(); W.hidden = false; res.log.push(r); hear(); fit(); return r; }
    async function leave(no) { say(no || 'ka'); me = 'joy'; draw(); if (no) await heard(); await run(1000, function (k) { px = -420 * k; tr(A.me, px, -18 * Math.abs(Math.sin(k * 14))); }); over(); }

    (async function () {
      try { await ld; } catch (e) { console.error(e); return over(); }
      if (dead) return; px = -420; tr(A.me, px, 0); say(at ? 'kb' : 'k1'); await run(900, function (k) { px = -420 * (1 - k); tr(A.me, px, -18 * Math.abs(Math.sin(k * 12))); }); px = 0;
      if (!at) { if (await ask([['a', '⚔️ こうげき', 'go'], ['0', '🚶 さきへ すすむ']]) === '0') return leave(); say('k2'); await bump(); await heard(); if (!(await offer())) return leave(); if (!(await learn1())) return; }
      while (shot < 3) {
        if (shot === res.at) { if (await ask([['a', '💪 もっと つよくする（' + SHOT[shot] + 'れんぱつ）', 'go'], ['0', '🚶 さきへ すすむ']]) === '0') return leave(); if (!(await learn1())) return; }
        me = 'joy'; draw(); say('k5'); await ask([['a', '💥 ' + K.tama(o) + ' ' + SHOT[shot] + 'れんぱつ！', 'go']]); await fire(SHOT[shot]); shot = res.shot = shot + 1; if (shot === 3) res.clear = true; if (o.onShot) o.onShot(shot); if (shot < 3) say(shot === 1 ? 'k6' : 'k7');
      }
      // ぜんぶ われた：宝箱から わざの しるし（ずっと使える）が出て、番人が なかまになる
      mood = 'ko'; draw(); say('k8'); await heard(); box = 'open'; draw(); S('get'); var g = mk('g', {}, A.fx); g.innerHTML = root.Shugyou.mark(true, o); var v = g.firstChild; v.setAttribute('width', 120); v.setAttribute('height', 120); await run(900, function (k) { tr(g, P.c + 215, P.g - 90 - 60 * k); });
      mood = 'joy'; me = 'joy'; note = 'なかまに なった！'; draw(); S('win'); say('k9'); await run(1200, function (k) { var y = -36 * Math.abs(Math.sin(k * 9)); tr(A.me, 0, y); A.gb.style.transform = 'translateY(' + y + 'px)'; }); await ask([['0', '🚶 いっしょに すすむ', 'go']]); over();
    })().catch(function (e) { console.error(e); over(); });
    // しゅぎょうを1つ。やめた・今日は ここまで の時は、冒険へもどって false
    async function learn1() { var was = res.at, r = await learn(); if (dead) return false; if (res.at > was) return true; await leave(r.stop ? 'z1' : ''); return false; }
    root.BN_ = { at: function () { return res.at; }, wall: function () { return wall; } };   // 点検用
    return end;
  }
  root.Bannin = { play: play };
})(window);
