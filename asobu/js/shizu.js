// 気持ちをしずめる画面（2026-12-28、本人依頼「一旦違うモード画面にして、怒りのパワーを」「病院の入り口で、体に丸するみたいな」）。親のリモコンの「気持ちをしずめる」で出る
// 1 赤い玉：左右の丸に指を1本ずつ、合わせて30秒 静かに置くと、小さく青くなる。たたく・こする・片手では変わらない（発散は怒りを減らさず、しずまる事が減らすため）。ふえもしない
// 2 体の感じ：5・6さい は絵を3つから、ほかは体の絵に丸。選ばなくても進める。正解・採点は無く、選んだ物は残さない
// 3 つづきから／まだ やすむ（木の画面）。どこでも、1分さわらなければ木の画面へ
// ・「おちつけたね」は、親が「おちつけた」を押した時だけ（X.homeru）。1日1回。先に「もらえる」とは出さない（怒ると得、にしない）。コインは出さない
// ・子どもの画面には、だれが・なぜ出したかを書かない。寝かせると止まる決まり（neka.js）は、この間 休む
// ・手のひら全体は置かせない：iPad の4〜5本指の操作で、ほかの画面へ飛ぶことがある
(function (root) {
  'use strict';
  var NEED = 30, STILL = 0.8, GIVE = 60, MOVE = 24, KEEP = 10 * 60000;   // 青くなるまでの秒、置いたとみなす秒、さわらない時に木へ変わる秒、動いたとみなす幅、「おちつけた」が効く長さ
  // いま静かに置いているか。l＝指 [{ s: 'a' 左 か 'b' 右, t: 置いた（動いた）時刻 }]
  function still(l, n) { var f = function (k) { return l.some(function (p) { return p.s === k && n - p.t > STILL * 1000; }); }; return f('a') && f('b'); }
  // 指が動いた。大きく動いたら、置いた時刻から数え直す
  function moved(p, x, y, n) { if (Math.hypot(x - p.x, y - p.y) <= MOVE) return false; p.x = x; p.y = y; p.t = n; return true; }
  // 息の形：4秒ふくらみ、6秒しぼむ（-1〜1 の外には出ない）
  function breath(s) { s = s % 10; return s < 4 ? Math.sin(s / 4 * Math.PI / 2) : Math.cos((s - 4) / 6 * Math.PI / 2); }
  var X = { still: still, moved: moved, breath: breath, NEED: NEED, GIVE: GIVE, KEEP: KEEP };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Shizu = X;

  // ---- ここから画面 ----
  var D = document, KEY = 'kids_shizu', cur = null, down = {}, free = 0, praise = null;
  var css = '.szl{position:absolute;inset:0;z-index:2;overflow:hidden;background:linear-gradient(#070d1c,#13233a 58%,#1d3a44);color:#e6eefc;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:700}.szo{position:fixed;inset:0;z-index:96;animation:szi .6s}@keyframes szi{from{opacity:0}}.szl>.szg{position:absolute;left:0;bottom:0;width:100%;height:28%}.szl canvas{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;border-radius:0;background:none;box-shadow:none}'
    + '.szl button{display:flex;align-items:center;justify-content:center;gap:10px;margin:0;border:0;border-radius:20px;box-shadow:none;background:#2c6a56;color:#fff;font:700 clamp(19px,3.4vmin,28px)/1.3 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;min-height:64px;min-width:0;padding:6px 26px}.szl button:active{transform:none;opacity:.85}.szr{width:34px;height:34px;flex:none}'
    + '.szm{position:absolute;top:60%;width:clamp(84px,17vmin,130px);aspect-ratio:1;box-sizing:border-box;border-radius:50%;border:5px solid #8fb0d8;pointer-events:none}.szm::before{content:"";position:absolute;inset:0;border-radius:50%;background:#5aa7ea;transform:scale(0);transition:transform .15s}.szm.szt{border-color:#fff}.szm.szt::before{transform:none;transition:transform .8s linear}.sza{left:5%}.szb{right:5%}.szm svg{position:absolute;left:18%;top:34%;width:100%;overflow:visible;animation:szd 5s ease-in-out infinite}@keyframes szd{0%,100%{transform:translateY(70%);opacity:0}25%,75%{transform:none;opacity:1}}.szl .szm.szt svg,.szh .szm svg{animation:none;opacity:0}'
    + '.szp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:4vmin;padding:24px 16px;animation:szi .6s}.szp p{margin:0;font-size:clamp(18px,3.2vmin,26px);line-height:1.5;text-align:center}.szf{position:relative;height:min(66vh,120vw);aspect-ratio:2/3;flex:none;touch-action:none}.szf svg{width:100%;height:100%;display:block}.szk{opacity:0;transition:opacity .6s}.szk.szn{opacity:1}'
    + '.szc{display:flex;flex-direction:column;gap:2.4vmin}.szc .szq{justify-content:flex-start;border:3px solid #45608a;background:#1b3050;min-height:76px;padding:8px 20px 8px 10px}.szq>svg{width:clamp(56px,12vmin,100px);height:clamp(56px,12vmin,100px);flex:none}.szc .szq[aria-pressed=true]{border-color:#ffd58a;background:#33507c}.szc .szu{background:#1b3050;border:3px solid #45608a;min-height:56px}'
    + '.szv{flex-direction:column}.szv>div{display:flex;gap:5vmin}.szl .szv .szw{flex-direction:column;gap:6px;width:min(40vw,240px);aspect-ratio:1;border-radius:28px;padding:6px}.szl .szv .szw+.szw{background:#1b3050;border:3px solid #45608a}.szw>*{width:52%;height:52%;position:relative}.szw img,.szw svg{width:100%;height:100%;object-fit:contain;position:static}.szw>b{width:auto;height:auto}.szv>img{width:min(52vmin,320px)}.szv .szy{gap:8px}.szy svg{width:clamp(38px,8vmin,60px)}.szy .szz{animation:szx 1.2s .6s ease-out both}@keyframes szx{0%{opacity:.25}50%{transform:scale(1.35);opacity:1}}'
    + '@media(max-aspect-ratio:3/4){.szm{top:70%}.szp{flex-direction:column;gap:14px}.szf{height:46vh}.szc{width:min(92vw,560px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.szc>p,.szc>.sze{grid-column:1/4}.szc .szq{flex-direction:column;justify-content:center;gap:2px;padding:8px 2px}.szc.szj{grid-template-columns:1fr 1fr}.szc.szj>p{grid-column:1/3}.szc.szj>.sze{grid-column:auto}}@media(max-height:480px){.szp{padding:10px 60px}.szf{height:88vh}.szc{gap:6px}.szc .szq{min-height:58px;padding:2px 16px 2px 8px}.szq>svg{width:44px;height:44px}.szc .sze,.szc .szu{min-height:48px}.szl .szv .szw{width:min(44vh,200px)}.szv{gap:8px}.szv>img{width:40vh}}@media(prefers-reduced-motion:reduce){.szm svg,.szy *,.szp,.szo{animation:none!important}}@media print{.szl{display:none!important}}';
  var HILL = '<svg class="szg" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q25 2 52 7T100 9V24H0z" fill="#16323a"/><path d="M0 17Q30 8 60 12T100 15V24H0z" fill="#1d4038"/></svg>';
  var FING = '<svg viewBox="0 0 60 80"><path d="M18 8a7 7 0 0 1 14 0v26l14 4q9 3 8 12l-3 16q-2 12-14 12H28q-8 0-12-7L5 52q-3-7 3-9 5-1 10 6z" fill="#f4c49a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
  var AR = '<svg class="szr" viewBox="0 0 40 40" aria-hidden="true"><path d="M5 15h15V6l16 14-16 14v-9H5z" fill="#fff"/></svg>', UN = '<svg class="szr" viewBox="0 0 40 40" aria-hidden="true"><path d="M15 5 4 15l11 10v-7h9a7 7 0 0 1 0 14H12v5h12a12 12 0 0 0 0-24h-9z" fill="#fff"/></svg>', GO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8v32l28-16z" fill="#fff"/></svg>';
  var FEEL = [
    ['hot', 'あつい', '<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="16" y="20" width="48" height="48" rx="8" fill="#ff7b5a"/><rect x="27" y="38" width="7" height="9" rx="2" fill="#3b1a14"/><rect x="46" y="38" width="7" height="9" rx="2" fill="#3b1a14"/><path d="M32 57h16" stroke="#3b1a14" stroke-width="4" stroke-linecap="round"/><path d="M24 14q-5-4 0-8M40 14q-5-4 0-8M56 14q-5-4 0-8" stroke="#ffd58a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'],
    ['doki', 'どきどき', '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 66 16 42a14 14 0 0 1 24-17 14 14 0 0 1 24 17z" fill="#ff6f8d"/><path d="M8 24q-4 9 0 18M72 24q4 9 0 18" stroke="#ffc2cf" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'],
    ['gyu', 'ぎゅっ', '<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="18" y="26" width="46" height="36" rx="10" fill="#f4c49a"/><path d="M30 26v17M41 26v17M52 26v17" stroke="#a86c41" stroke-width="3.5" stroke-linecap="round"/><rect x="13" y="43" width="32" height="12" rx="6" fill="#f4c49a" stroke="#a86c41" stroke-width="3"/><path d="M12 18l7 6M40 10v8M68 18l-7 6" stroke="#ffd58a" stroke-width="4" stroke-linecap="round"/></svg>']
  ];
  var FIG = '<svg viewBox="0 0 200 300" aria-hidden="true"><g fill="#f4c49a"><rect x="62" y="10" width="76" height="72" rx="10"/><rect x="88" y="80" width="24" height="16"/><rect x="24" y="162" width="28" height="28" rx="8"/><rect x="148" y="162" width="28" height="28" rx="8"/></g><g class="szk" data-k="hot"><rect x="62" y="10" width="76" height="72" rx="10" fill="#ff7550"/></g><path d="M58 40V18q0-14 14-14h56q14 0 14 14v22h-8V28H66v12z" fill="#5b3c28"/><rect x="58" y="92" width="84" height="98" rx="10" fill="#6f9fd8"/><rect x="26" y="94" width="28" height="70" rx="9" fill="#5d8cc6"/><rect x="146" y="94" width="28" height="70" rx="9" fill="#5d8cc6"/><rect x="60" y="186" width="37" height="88" rx="8" fill="#465a7d"/><rect x="103" y="186" width="37" height="88" rx="8" fill="#465a7d"/><rect x="54" y="268" width="43" height="24" rx="8" fill="#e9eef7"/><rect x="103" y="268" width="43" height="24" rx="8" fill="#e9eef7"/><rect x="80" y="44" width="9" height="11" rx="3" fill="#33241b"/><rect x="111" y="44" width="9" height="11" rx="3" fill="#33241b"/><path d="M92 68h16" stroke="#8d5a3c" stroke-width="4" stroke-linecap="round"/><g class="szk" data-k="doki"><circle cx="100" cy="124" r="25" fill="#ff5a7d" opacity=".75"/><path d="M100 139 87 126a8 8 0 0 1 13-9 8 8 0 0 1 13 9z" fill="#fff"/></g><g class="szk" data-k="gyu"><circle cx="38" cy="176" r="23" fill="none" stroke="#ffd23d" stroke-width="7"/><circle cx="162" cy="176" r="23" fill="none" stroke="#ffd23d" stroke-width="7"/></g><g fill="transparent"><rect data-p="hot" x="50" y="0" width="100" height="90"/><rect data-p="doki" x="58" y="92" width="84" height="94"/><rect data-p="gyu" x="8" y="94" width="48" height="110"/><rect data-p="gyu" x="144" y="94" width="48" height="110"/></g></svg>';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function style() { if (!D.getElementById('szcss')) { var c = D.createElement('style'); c.id = 'szcss'; c.textContent = css; D.head.appendChild(c); } }
  function mem(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); return v || JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return v || {}; } }
  function say(t) { if (root.Rimocon && root.Rimocon.say) root.Rimocon.say(t); else if (root.Yomi && root.Yomi.say) root.Yomi.say(t); }
  // 指が全部離れてから1秒は、ボタンも線も受けない（玉から離した手での押しまちがいを防ぐ）
  root.addEventListener('pointerdown', function (e) { down[e.pointerId] = 1; }, true); ['pointerup', 'pointercancel'].forEach(function (k) { root.addEventListener(k, function (e) { delete down[e.pointerId]; }, true); });
  function lost() { down = {}; if (cur && cur.lost) cur.lost(); } root.addEventListener('blur', lost); root.addEventListener('pagehide', lost); D.addEventListener('visibilitychange', lost);
  function wait(o) { free = Infinity; (function look() { if (!o.isConnected) return; if (Object.keys(down).length) return setTimeout(look, 100); free = performance.now() + 1000; })(); }
  // 押すボタンは click でなく、指を離した時に動かす（ほかの指が触れていると、Safari は click を出さないことがある）
  function tap(b, f) { var at = -1e9; b.addEventListener('pointerup', function () { if (performance.now() < free) return; at = performance.now(); f(); }); b.addEventListener('click', function () { if (performance.now() >= free && performance.now() - at > 600) f(); }); }
  function wall(o) { ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click', 'contextmenu'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); if ((k === 'touchmove' || k === 'contextmenu') && e.cancelable) e.preventDefault(); }, { passive: false }); }); return o; }

  // box の中に敷く。o＝{ go(): 続きから, tree(): 木の画面にする, blue(): 玉が青くなった, small: 5・6さい か（無ければ覚えておいた物） }。返すのは、片づける関数
  X.lay = function (box, o) {
    style(); var w = wall(el('<div class="szl"></div>')), me = cur = { lost: null }, small = o.small == null ? !!mem().small : o.small, seen = performance.now(), n = 0; box.appendChild(w);
    w.addEventListener('pointerdown', function () { seen = performance.now(); });
    var tm = setInterval(function () { if (!w.isConnected) return end(); if (n && performance.now() - seen > GIVE * 1000) tree(); }, 1000);
    function end() { clearInterval(tm); w.remove(); n = -1; if (cur === me) cur = null; }
    function tree() { end(); o.tree(); }
    function page(h) { n++; me.lost = null; seen = performance.now(); w.className = 'szl'; w.innerHTML = HILL + h; wait(w.lastChild); }
    ball(); return end;

    function ball() {
      n = 0; w.innerHTML = HILL + '<canvas aria-hidden="true"></canvas><div class="szm sza">' + FING + '</div><div class="szm szb">' + FING + '</div>';
      var c = w.querySelector('canvas'), g = c.getContext('2d'), P = {}, t0 = performance.now(), last = t0, quiet = t0, done = 0, told = 0, br = 0, a = w.querySelector('.sza'), b = w.querySelector('.szb');
      function dn(e) { if (n) return; try { w.setPointerCapture(e.pointerId); } catch (x) {} P[e.pointerId] = { s: e.clientX < root.innerWidth / 2 ? 'a' : 'b', t: performance.now(), x: e.clientX, y: e.clientY }; } function mv(e) { var p = P[e.pointerId]; if (p) moved(p, e.clientX, e.clientY, performance.now()); } function up(e) { delete P[e.pointerId]; }
      w.addEventListener('pointerdown', dn); w.addEventListener('pointermove', mv); w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); me.lost = function () { P = {}; };
      setTimeout(function () { if (!n && w.isConnected) say('りょうほうの まるに、ゆびを おいてね。'); }, 700);
      (function tick(t) {
        if (n || !w.isConnected) return; var dt = Math.max(0, Math.min(0.1, (t - last) / 1000)), l = Object.keys(P).map(function (k) { return P[k]; }), on = still(l, t), d = (t - t0) / 1000 % 5; last = t;
        a.classList.toggle('szt', l.some(function (p) { return p.s === 'a'; })); b.classList.toggle('szt', l.some(function (p) { return p.s === 'b'; })); w.classList.toggle('szh', done > 0);
        if (l.some(function (p) { return t - p.t > STILL * 1000; })) quiet = t; if (on) { done += dt; if (!told) { told = 1; say('ゆっくり、すって、はいて。'); } }
        if (t - quiet > GIVE * 1000) return tree();   // たたき続けていても、1分で木の画面へ
        br += ((on ? breath(done) : done ? 0 : d > 1.2 && d < 3.8 ? -1 : 0) - br) * Math.min(1, dt * 3); draw(g, c, Math.min(1, done / NEED), br, t / 1000);
        if (done >= NEED) { if (o.blue) o.blue(); setTimeout(function () { if (!n && w.isConnected) body(); }, 900); return; } root.requestAnimationFrame(tick);
      })(t0);
    }
    function body() {
      if (small) {
        page('<div class="szp"><div class="szf">' + FIG + '</div><div class="szc"><p>さっき、<br>どんな かんじ だった？</p>' + FEEL.map(function (f) { return '<button class="szq noic" data-k="' + f[0] + '" aria-pressed="false">' + f[2] + f[1] + '</button>'; }).join('') + '<button class="sze noic">つぎへ' + AR + '</button></div></div>'); say('さっき、どんな かんじ だった？');
        var sel = function (k) { var b = w.querySelector('.szq[data-k=' + k + ']'), on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); w.querySelector('.szk[data-k=' + k + ']').classList.toggle('szn', on); if (on) say(b.textContent + '。'); };
        [].forEach.call(w.querySelectorAll('.szq,[data-p]'), function (b) { tap(b, function () { sel(b.dataset.k || b.dataset.p); }); });
      } else {
        page('<div class="szp"><div class="szf">' + FIG + '<canvas></canvas></div><div class="szc szj"><p>さっき、からだの<br>どこで かんじた？<br>まるを つけてね</p><button class="szu noic">' + UN + 'もどす</button><button class="sze noic">つぎへ' + AR + '</button></div></div>'); say('さっき、からだの どこで かんじた？ まるを つけてね。'); pen(w.querySelector('.szf'), w.querySelector('.szu'));
      }
      tap(w.querySelector('.sze'), pick);
    }
    function pen(f, un) {
      var c = f.querySelector('canvas'), g = c.getContext('2d'), L = [], id = null, W = 0, H = 0;
      function pt(e) { var q = f.getBoundingClientRect(); return [(e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height]; } function seg(a, b) { g.beginPath(); g.moveTo(a[0] * W, a[1] * H); g.lineTo(b[0] * W + 0.1, b[1] * H); g.stroke(); }
      function all() { var r = Math.min(root.devicePixelRatio || 1, 2); if (W !== f.clientWidth || H !== f.clientHeight) { W = f.clientWidth; H = f.clientHeight; c.width = W * r; c.height = H * r; } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); g.lineWidth = Math.max(6, W * 0.035); g.lineCap = 'round'; g.strokeStyle = '#ff5a36'; L.forEach(function (l) { l.forEach(function (p, i) { seg(l[Math.max(0, i - 1)], p); }); }); }
      all(); if (root.ResizeObserver) new root.ResizeObserver(function () { if (f.isConnected) all(); }).observe(f); me.lost = function () { id = null; };
      f.addEventListener('pointerdown', function (e) { if (id != null || performance.now() < free) return; id = e.pointerId; try { f.setPointerCapture(id); } catch (x) {} var p = pt(e); L.push([p]); seg(p, p); }); f.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; var l = L[L.length - 1], p = pt(e); seg(l[l.length - 1], p); l.push(p); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { f.addEventListener(k, function (e) { if (e.pointerId === id) id = null; }); }); tap(un, function () { L.pop(); all(); });
    }
    function pick() {
      page('<div class="szp szv"><p>どうする？</p><div><button class="szw noic" data-a="go"><span>' + GO + '</span><b>つづきから</b></button><button class="szw noic" data-a="ki"><span>' + (root.Yasu && root.Yasu.tree ? root.Yasu.tree(0.8) : '') + '</span><b>まだ やすむ</b></button></div></div>'); say('つづきから？ まだ、やすむ？');
      tap(w.querySelector('[data-a=go]'), function () { end(); o.go(); }); tap(w.querySelector('[data-a=ki]'), tree);
    }
  };
  // 玉。p＝0（赤い）〜1（青い）、br＝息、t＝秒
  function draw(g, c, p, br, t) {
    var r = Math.min(root.devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    var cx = w / 2, cy = h * 0.4, R = Math.min(w, h) * (0.25 - 0.16 * p) * (1 + 0.16 * br), hu = (372 - 162 * p) % 360, sa = 88 - 38 * Math.sin(p * Math.PI), k = 1 - p, i, o, z, a = g.createRadialGradient(cx, cy, R * 0.5, cx, cy, R * 2.3);
    a.addColorStop(0, 'hsla(' + hu + ',' + sa + '%,58%,.45)'); a.addColorStop(1, 'hsla(' + hu + ',' + sa + '%,50%,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.beginPath();
    if (k < 0.12) g.arc(cx, cy, R, 0, 7); else for (i = 0; i < 44; i++) { o = i / 22 * Math.PI; z = i % 2 ? R : R * (1 + k * (0.2 + 0.09 * Math.sin(t * (2 + 3 * k) + i * 2.4))); g.lineTo(cx + Math.cos(o) * z, cy + Math.sin(o) * z); } g.closePath();
    a = g.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.1, cx, cy, R * 1.2); a.addColorStop(0, 'hsl(' + (hu + 25 * k) % 360 + ',' + (sa + 10) + '%,' + (76 + 6 * p) + '%)'); a.addColorStop(0.55, 'hsl(' + hu + ',' + sa + '%,56%)'); a.addColorStop(1, 'hsl(' + hu + ',' + (sa - 8) + '%,38%)'); g.fillStyle = a; g.fill();
  }
  // 「おちつけたね」。o＝{ pic: 仲間の絵, flip, hearts: 今の数, max, up: 増えたか, stop(): 止めて元へ戻す関数を返す }
  X.homeru = function (o) {
    if (praise) return; style(); var back = null, H = function (c) { return '<svg class="' + c + '" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 43 6 25a11 11 0 0 1 18-13 11 11 0 0 1 18 13z" fill="' + (c === 'szo0' ? '#3b4c68' : '#ff5a7d') + '"/></svg>'; }, h = '', i;
    if (o.none) h = ''; else if (o.max) for (i = 0; i < o.max; i++) h += H(i >= o.hearts ? 'szo0' : o.up && i === o.hearts - 1 ? 'szz' : 'szo1'); else h = H('szz');
    var w = praise = wall(el('<div class="szl szo ov novb noruby" role="dialog">' + HILL + '<div class="szp szv">' + (o.pic ? '<img src="' + String(o.pic).replace(/["<>&]/g, '') + '" alt=""' + (o.flip ? ' style="transform:scaleX(-1)"' : '') + '>' : '') + '<p>おちつけたね</p><div class="szy">' + h + '</div><button class="noic">つづきから' + AR + '</button></div></div>'));
    try { back = o.stop(); } catch (e) { console.error(e); } D.body.appendChild(w); wait(w); say('おちつけたね。');
    function end() { if (praise !== w) return; praise = null; w.remove(); if (back) back(); } tap(w.querySelector('button'), end); (function look() { if (praise !== w) return; if (!w.isConnected) return end(); setTimeout(look, 500); })();
  };
  X.on = function () { return !!praise; };
  // あそぶページから、外のページ（ピアノ・自分の家など）へ渡す：5・6さい か
  X.tell = function (small) { var m = mem(); if (!!m.small !== small || !('small' in m)) { m.small = small; mem(m); } };
})(typeof window === 'undefined' ? globalThis : window);
