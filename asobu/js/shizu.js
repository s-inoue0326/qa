// 気持ちをしずめる画面（2026-12-28、本人依頼「一旦違うモード画面にして、怒りのパワーを」「病院の入り口で、体に丸するみたいな」）。親のリモコンの「気持ちをしずめる」で出る
// 1 ふしぎな玉：たまたま空から来た玉（本人 12-29「たまたまのガチャに当たったような」）。「落ち着こう」とは言わない。左右の丸に指を1本ずつ置いている間だけ、ゆっくりパワーがたまる。合わせて24秒（息 3回分。本人 12-29「少し長くしてもいい」）。
//   離しても、たまった分は残る。たたく・こする・片手ではたまらない（発散は怒りを減らさず、しずまる事が減らすため）。強い光・大きな音は使わない
// 2 たまると開いて、主人公と仲間が、本編の景色の中に出てくる（GIFT。どの景色かは毎回ちがう）。見るだけで、強さ・コイン・新しい仲間は出さない
// ・絵は本編とそろえる（本人 12-29「チープ」）：景色は img/bg/、主人公と仲間はその子の絵（X.tell で受け取る）、玉と気持ちの絵は Blender（img/shizu/、make.py）。線や平らな図形で飾らない
// ・字が読めない子だけで進める：する事は絵と声で分かり、字は付けたし
// 3 さっきの感じを、絵3つから（全員同じ）。問いも絵の言葉も声で読む。選んで6秒さわらなければ、自動で次へ。選ばなくても進める。正解・採点は無く、選んだ物は残さない
// 4 つづきから／まだ やすむ（木の画面）。どこでも、1分さわらなければ木の画面へ
// ・「おちつけたね」は、親が「おちつけた」を押した時だけ（X.homeru）。1日1回。先に「もらえる」とは出さない。コインは出さない
// ・子どもの画面には、だれが・なぜ出したかを書かない。寝かせると止まる決まり（neka.js）は、この間 休む
// ・手のひら全体は置かせない：iPad の4〜5本指の操作で、ほかの画面へ飛ぶことがある
(function (root) {
  'use strict';
  var NEED = 24, STILL = 0.4, GIVE = 60, MOVE = 40, KEEP = 10 * 60000, COME = 3.4;   // たまるまでの秒、置いたとみなす秒、さわらない時に木へ変わる秒、動いたとみなす幅、「おちつけた」が効く長さ、玉が空から来る秒
  // いま静かに置いているか。l＝指 [{ s: 'a' 左 か 'b' 右, t: 置いた（動いた）時刻 }]
  function still(l, n) { var f = function (k) { return l.some(function (p) { return p.s === k && n - p.t > STILL * 1000; }); }; return f('a') && f('b'); }
  // 指が動いた。大きく動いたら、置いた時刻から数え直す
  function moved(p, x, y, n) { if (Math.hypot(x - p.x, y - p.y) <= MOVE) return false; p.x = x; p.y = y; p.t = n; return true; }
  // 息の形：3秒ふくらみ、5秒しぼむ（0〜1）
  function breath(s) { s = s % 8; return s < 3 ? Math.sin(s / 3 * Math.PI / 2) : Math.cos((s - 3) / 5 * Math.PI / 2); }
  var X = { still: still, moved: moved, breath: breath, NEED: NEED, GIVE: GIVE, KEEP: KEEP };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Shizu = X;

  // ---- ここから画面 ----
  var D = document, KEY = 'kids_shizu', cur = null, free = 0, praise = null, SRC = D.currentScript && D.currentScript.src || 'js/shizu.js', DIR = SRC.replace(/js\/shizu\.js.*$/, ''), VER = (/\?.*$/.exec(SRC) || [''])[0];
  X.src = function (p) { return DIR + p; }; function pic(k) { return X.src('img/shizu/' + k + '.webp') + VER; }
  var IM = {}; function im(k) { if (!IM[k]) { IM[k] = new Image(); IM[k].src = pic(k); } return IM[k]; } function put(g, k, x, y, z) { var i = im(k); if (i.complete && i.naturalWidth) g.drawImage(i, x - z / 2, y - z / 2, z, z); }
  // だれが出るか。ui.js が X.tell で、遊んでいる主人公 h（idle・joy の絵、c＝体のまん中の横の割合、cell＝女の子の絵の何番目か）と仲間 p を覚えさせる。外のページ（ピアノ・レースなど）でも同じ子が出る
  X.tell = function (v) { var j = JSON.stringify(v); try { if (localStorage.getItem('kids_who') !== j) localStorage.setItem('kids_who', j); } catch (e) {} };
  function who() { var v = null; try { v = JSON.parse(localStorage.getItem('kids_who')); } catch (e) {} return { h: v && v.h || { idle: X.src('img/boy/tabi_w0_idle.webp'), joy: X.src('img/boy/tabi_w0_joy.webp'), c: 0.68 }, p: v && v.p || { idle: X.src('../game/b_pet_phoenix_1_idle.webp'), joy: X.src('../game/b_pet_phoenix_1_joy.webp') } }; }
  function safe(u) { return String(u).replace(/["'<>()\\]/g, ''); }
  function hero(k, c) { var h = who().h, n = h.cell && h.cell[k], u = safe(h[k] || h.idle); return '<div class="szhr ' + (c || '') + '" aria-hidden="true"><i style="background-image:url(' + u + ');left:' + (50 - h.c * 100).toFixed(1) + '%;' + (n == null ? 'background-size:100% 100%' : 'background-size:400% 200%;background-position:' + (n % 4 / 3 * 100).toFixed(2) + '% ' + (n >> 2) * 100 + '%') + '"></i></div>'; }
  function pal(k, c, right) { var p = who().p; return '<img class="' + c + '" src="' + safe(p[k] || p.idle) + '" alt="" style="scale:' + (!!p.flip !== !!right ? -1 : 1) + ' 1">'; }   // right＝左を向く（主人公の方）
  function stage(b) { return '<div class="szbg" style="background-image:url(' + X.src('img/bg/' + b + '.webp') + ')"></div>'; }
  var css = '.szl{position:absolute;inset:0;z-index:2;overflow:hidden;color:#e6eefc;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:700}.szl::before{content:"";position:absolute;inset:0;background:#0a1026}.szbg{position:absolute;inset:0;background-size:cover;background-position:50% 100%}.szbg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(8,12,40,.62),rgba(8,12,40,.3))}.szlt .szbg::after{background:rgba(20,24,60,.12)}.szpg .szbg::after{background:rgba(16,24,70,.34)}.szpg .szp p{background:#fffdf5;color:#3a2a18;border:4px solid #3a2a18;border-radius:22px;padding:6px 22px;font-weight:900}.szin::before,.szin>.szbg{animation:szi 2.8s}.szo{position:fixed;inset:0;z-index:96;animation:szi .6s}@keyframes szi{from{opacity:0}}.szl canvas{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;border-radius:0;background:none;box-shadow:none}'
    + '.szl button{text-shadow:none;display:flex;align-items:center;justify-content:center;gap:10px;margin:0;border:4px solid #3a2a18;border-radius:20px;box-shadow:0 5px 0 rgba(58,42,24,.6);background:#fffdf5;color:#3a2a18;font:900 clamp(19px,3.4vmin,28px)/1.3 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;min-height:64px;min-width:0;padding:6px 26px}.szl button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(58,42,24,.6)}.szl .von{border-radius:28px!important}.szl .szr{width:46px;height:46px;flex:none;object-fit:contain;transform:rotate(-90deg)}.szye{animation:szpp .8s ease-in-out infinite;background:#ffd84d!important}'
    + '.szm{position:absolute;top:60%;width:clamp(96px,20vmin,160px);aspect-ratio:1;pointer-events:none;filter:drop-shadow(0 8px 8px rgba(0,0,0,.4))}.szm::before,.szm::after{content:"";position:absolute;inset:0;background:url(' + pic('maru0') + ') 50%/100% 100%}.szm::after{background-image:url(' + pic('maru1') + ');opacity:0;transition:opacity .25s}.szm.szt::before{opacity:0}.szm.szt::after{opacity:1}.sza{left:4%}.szb{right:4%}.szm img{position:absolute;z-index:1;left:14%;top:26%;width:150%;max-width:none;animation:szd 5s ease-in-out infinite}@keyframes szd{0%,100%{transform:translateY(70%);opacity:0}25%,75%{transform:none;opacity:1}}.szl .szm.szt img,.szh .szm img{animation:none;opacity:0}'
    + '.szp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:4vmin;padding:24px 16px;animation:szi .6s}.szp p{margin:0;font-size:clamp(18px,3.2vmin,26px);line-height:1.5;text-align:center}.szf{position:relative;height:min(76vh,66vw);aspect-ratio:300/320;flex:none;touch-action:none;margin:0 -4vw}.szf .szhr{position:absolute;inset:0;z-index:1}.szf .szk{position:absolute;pointer-events:none}.szk[data-k=hot]{left:20%;top:-6%;width:60%}.szk[data-k=doki]{z-index:2;left:39%;top:58%;width:22%;animation:szdk 1s ease-in-out infinite}@keyframes szdk{50%{scale:1.2}}.szk[data-k=gyu]{z-index:2;width:25%;top:62%;left:15%}.szk.szg2{left:60%;scale:-1 1}.szf [data-p]{position:absolute;z-index:3}.szk{opacity:0;transition:opacity .6s}.szk.szn{opacity:1}'
    + '.szc{display:flex;flex-direction:column;gap:2.4vmin}.szc .szq{justify-content:flex-start;border:4px solid #3a2a18;background:#fffdf5;color:#3a2a18;box-shadow:0 5px 0 rgba(58,42,24,.55);min-height:76px;padding:8px 20px 8px 10px}.szq>img{width:clamp(60px,14vmin,118px);height:clamp(60px,14vmin,118px);flex:none}.szc .szq[aria-pressed=true]{background:#ffd84d}'
    + '.szv{flex-direction:column}.szv>div{display:flex;gap:5vmin}.szl .szv .szw{flex-direction:column;gap:6px;width:min(40vw,240px);aspect-ratio:1;border-radius:28px;padding:6px}.szw>*{width:52%;height:52%;position:relative}.szw img,.szw svg{width:100%;height:100%;object-fit:contain;position:static}.szw>b{width:auto;height:auto}.szl .szv .szw>span{width:66%;height:66%;display:flex;justify-content:center}.szgo .szhr{height:112%;margin-top:-12%}.szl .szgo .szr{position:absolute;right:-8%;bottom:-2%;width:46%;height:46%;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))}.szv>img{width:min(52vmin,320px)}.szv .szy{gap:8px}.szy img{width:clamp(44px,9vmin,70px)}.szy .szz{animation:szx 1.2s .6s ease-out both}@keyframes szx{0%{opacity:.25}50%{transform:scale(1.35);opacity:1}}'
    + '@media all{.szin .szm{opacity:0}.szin .szm img{animation:none}.sza img{left:-64%;scale:-1 1}.szm:not(.szt)::after{animation:szde 5s ease-in-out infinite}.szin .szm::after,.szh .szm::after{animation:none}@keyframes szde{0%,24%,80%,100%{opacity:0}32%,72%{opacity:.8}}.szpu{animation:szpp .7s ease-in-out 2}@keyframes szpp{50%{transform:scale(1.22)}}.szm{transition:opacity .8s}.szgi{position:absolute;inset:0;animation:szi 2.2s ease-out}.szgi .szs{position:absolute;width:clamp(26px,5vmin,48px);animation:sztw 6s ease-in-out infinite}@keyframes sztw{0%,100%{opacity:.25;transform:none}50%{opacity:1;transform:translateY(-26px) rotate(14deg)}}.szhr{position:relative;aspect-ratio:300/320;flex:none}.szhr i{position:absolute;top:0;width:100%;height:100%;background-repeat:no-repeat}.szgi .szhr,.szgi .szpa{position:absolute;bottom:7%;height:min(58vh,74vw);animation:szho 1.5s ease-in-out infinite}.szgi .szhr{right:47%}.szgi .szpa{left:50%;height:min(46vh,59vw);bottom:9%;animation-delay:-.75s}.szgi .szpa>img{display:block;position:relative;height:100%}.szgi .szpa::before,.szgi .szhr::before,.szf .szhr::before{content:"";position:absolute;left:14%;right:14%;bottom:-3%;height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(24,20,50,.5),rgba(24,20,50,.34) 55%,transparent)}.szgi .szpa::before,.szgi .szhr::before{animation:szsh 1.5s ease-in-out infinite}.szgi .szpa::before{animation-delay:-.75s}@keyframes szsh{50%{transform:translateY(33%) scale(.82)}}@keyframes szho{0%,100%{transform:none}50%{transform:translateY(-4%)}}.szq0 p,.szl .sze{white-space:nowrap}.szq0{display:flex;align-items:center;justify-content:center;gap:12px}.szl .sze1{width:64px;padding:0;border-radius:50%;flex:none}.sze1 svg{width:38px;height:38px}}@media(max-aspect-ratio:3/4){.szm{top:70%}.sza{left:10%}.szb{right:10%}.szgi .szhr{right:43%}.szp{flex-direction:column;gap:14px}.szf{height:min(44vh,86vw);margin:0}.szc{width:min(92vw,560px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.szc>.szq0,.szc>.sze{grid-column:1/4}.szc .szq{flex-direction:column;justify-content:center;gap:2px;padding:8px 2px}}@media(max-height:480px){.szp{padding:10px 60px}.szf{height:92vh;margin:0 -8vh}.szc{gap:6px}.szc .szq{min-height:58px;padding:2px 16px 2px 8px}.szq>img{width:48px;height:48px}.szc .sze,.szl .szv .szw{width:min(44vh,200px)}.szv{gap:8px}.szv>img{width:40vh}}@media(prefers-reduced-motion:reduce){.szm img,.szy *,.szp,.szo,.szgi *{animation:none!important}}@media print{.szl{display:none!important}}';
  var FING = '<img src="' + X.src('img/shizu/yubi.webp') + VER + '" alt="">';
  var AR = '<img class="szr" src="' + pic('ya') + '" alt="">', GO = AR;
  var FEEL = [['hot', 'あつい'], ['doki', 'どきどき'], ['gyu', 'ぎゅっ']].map(function (f) { return f.concat('<img src="' + pic(f[0]) + '" alt="">'); });
  var EAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 18h8l11-9v30L15 30H7z" fill="#3a2a18"/><path d="M32 19q4 5 0 10M37 13q8 11 0 22" fill="none" stroke="#3a2a18" stroke-width="3.500" stroke-linecap="round"/></svg>';
  // 玉から出る景色。[番号, 声で言う名前, 絵]
  function rnd(i) { var x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }   // いつも同じ、ばらばらの数 0〜1
  function many(n, f) { for (var h = '', i = 0; i < n; i++) h += f(i); return h; }
  var GIFT = [['sakura_n', 'さくらの のはら'], ['umi_n', 'うみべ'], ['sora_n', 'にじの のはら'], ['aki_n', 'もみじの のはら'], ['yuki_n', 'ゆきの のはら']], SCENE = GIFT[0][0], TALK = { hot: 'あつい かんじ、だったんだね。', doki: 'どきどき、したんだね。', gyu: 'ぎゅっと、なったんだね。' };
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function style() { if (!D.getElementById('szcss')) { var c = D.createElement('style'); c.id = 'szcss'; c.textContent = css; D.head.appendChild(c); } }
  function mem(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); return v || JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return v || {}; } }
  // 声。押した時の声は、click の中で出す（iPad は、押した時でないと声が出ないことがある）。この画面では、押しても声を止めない（yomi.js の .szl）
  function speak(t) { if (root.Rimocon && root.Rimocon.say) root.Rimocon.say(t); else if (root.Yomi && root.Yomi.say) root.Yomi.say(t); }
  var soon = 0, next = ''; function say(t) { next = t; clearTimeout(soon); soon = setTimeout(flush, 380); } function flush() { clearTimeout(soon); var t = next; next = ''; if (t) speak(t); }
  // 画面が変わって1秒は、ボタンを受けない（押しまちがいを防ぐ）。玉に置いたままの指は、玉の画面がつかんでいるので、ボタンには当たらない
  function lost() { if (cur && cur.lost) cur.lost(); } root.addEventListener('blur', lost); root.addEventListener('pagehide', lost); D.addEventListener('visibilitychange', lost);
  function wait() { free = performance.now() + 1000; }
  // 押すボタンは click でなく、指を離した時に動かす（ほかの指が触れていると、Safari は click を出さないことがある）
  function tap(b, f) { var at = -1e9; b.addEventListener('pointerup', function () { if (performance.now() < free) return; at = performance.now(); f(); }); b.addEventListener('click', function () { if (performance.now() >= free && performance.now() - at > 600) f(); flush(); }); }
  function wall(o) { ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click', 'contextmenu'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); if ((k === 'touchmove' || k === 'contextmenu') && e.cancelable) e.preventDefault(); }, { passive: false }); }); return o; }

  // box の中に敷く。o＝{ go(): 続きから, tree(): 木の画面にする, blue(): パワーが たまりきった }。返すのは、片づける関数
  // 読み込み直しても、続きから：id＝止めた番号（終わる時刻）。どこまで進んだか p（0 玉・1 気持ち・2 えらぶ・3 木）と、たまった秒 d を残す。親がもう一度押した時は、新しい番号なので はじめから
  function keep(id, p, d) { var m = mem(); m.st = { id: id, p: p, d: d }; mem(m); }
  function kept(o) { var t = o.old && mem().st; return t && t.id === o.id && t.d >= 0 && t.d < NEED + 1 ? t : null; }
  X.lay = function (box, o) {
    var K = kept(o); if (o.old && (!K || K.p === 3)) { o.tree(); return function () {}; }
    style(); var w = wall(el('<div class="szl"></div>')), me = cur = { lost: null }, seen = performance.now(), n = 0; box.appendChild(w);
    w.addEventListener('pointerdown', function () { seen = performance.now(); });
    var tm = setInterval(function () { if (!w.isConnected) return end(); if (n && performance.now() - seen > GIVE * 1000) tree(); }, 1000);
    function end() { clearInterval(tm); w.remove(); n = -1; if (cur === me) cur = null; }
    function tree() { keep(o.id, 3, 0); end(); o.tree(); }
    function page(h) { n++; me.lost = null; seen = performance.now(); w.className = 'szl'; w.className = 'szl szpg'; w.innerHTML = stage(SCENE) + h; wait(); }
    if (K && mem().g) GIFT.forEach(function (x) { if (x[0] === mem().g) SCENE = x[0]; }); if (K && K.p === 2) pick(); else if (K && K.p === 1) gift(SCENE); else ball(K ? K.d : 0); return end;

    function ball(d0) {
      ['tama0', 'tama1', 'ue', 'sita', 'hosi', 'hosi0'].forEach(im); n = 0; w.innerHTML = stage('yoru_n') + '<canvas aria-hidden="true"></canvas><div class="szm sza">' + FING + '</div><div class="szm szb">' + FING + '</div>'; w.classList.add('szin');
      var c = w.querySelector('canvas'), g = c.getContext('2d'), P = {}, t0 = performance.now(), last = t0, quiet = t0, done = d0, sv = 0, br = 0, a = w.querySelector('.sza'), b = w.querySelector('.szb'), S = { a: 0, b: 0 }, one = 0, step = -1, had = false, free0 = t0, nud = -1e9;
      function near(e) { return Math.hypot(e.clientX - root.innerWidth / 2, e.clientY - root.innerHeight * 0.4) < Math.min(root.innerWidth, root.innerHeight) * 0.24; }   // 玉そのものをさわった指は、丸に置いた指と数えない
      function dn(e) { if (n) return; try { w.setPointerCapture(e.pointerId); } catch (x) {} P[e.pointerId] = { s: near(e) ? '' : e.clientX < root.innerWidth / 2 ? 'a' : 'b', t: performance.now(), x: e.clientX, y: e.clientY }; poke(e); }
      // 玉をさわったら、玉がゆれて、下の丸がふくらむ
      function poke(e) { var m = performance.now(); if (m - t0 < COME * 1000 || m - nud < 3500 || w.classList.contains('szh') || !near(e)) return; nud = m; [a, b].forEach(function (x) { x.classList.remove('szpu'); void x.offsetWidth; x.classList.add('szpu'); }); speak('したの まるに、ゆびを おいてね。'); } function mv(e) { var p = P[e.pointerId]; if (p) moved(p, e.clientX, e.clientY, performance.now()); } function up(e) { delete P[e.pointerId]; }
      w.addEventListener('pointerdown', dn); w.addEventListener('pointermove', mv); w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); me.lost = function () { P = {}; };
      // 指を離した時の声。まだ1度も声が出せていない iPad でも、ここからは出る。離しても失敗にしない事も伝える
      var told = -1e9; w.addEventListener('touchend', function (e) { var m = performance.now(); if (n || m - t0 < COME * 1000 || e.touches.length || done >= NEED || m - told < 6000 || m - nud < 3500) return; told = m; speak(done > 0.5 ? 'だいじょうぶ。パワーは、のこっているよ。' : 'まるに、ゆびを そっと おいてみて。'); });
      speak(d0 > 0.5 ? 'パワーは、のこっているよ。' : 'あ！ ふしぎな たまが、おちてきたよ。'); if (!d0) keep(o.id, 0, 0); setTimeout(function () { if (n || !w.isConnected) return; w.classList.remove('szin'); free0 = performance.now(); if (!had) speak('まるに、ゆびを おくと、パワーが たまるよ。'); }, COME * 1000);
      (function tick(t) {
        if (n || !w.isConnected) return; var dt = Math.max(0, Math.min(0.1, (t - last) / 1000)), l = Object.keys(P).map(function (k) { return P[k]; }), s = (t - t0) / 1000, on = s > COME && still(l, t), has = function (k) { return l.some(function (p) { return p.s === k && t - p.t > STILL * 1000; }); }; last = t;
        a.classList.toggle('szt', l.some(function (p) { return p.s === 'a'; })); b.classList.toggle('szt', l.some(function (p) { return p.s === 'b'; })); w.classList.toggle('szh', on);
        ['a', 'b'].forEach(function (k) { S[k] += ((has(k) ? 1 : 0) - S[k]) * Math.min(1, dt * 2.5); });
        if (on) { quiet = t; had = true; one = 0; done += dt; if (t - sv > 1000) { sv = t; keep(o.id, 0, +done.toFixed(1)); } var q = Math.floor(done / 8) * 2 + (done % 8 < 3 ? 0 : 1); if (q !== step && done < NEED - 1.5) { step = q; speak(q === 1 ? 'はいてー。パワーが、たまってきたよ。' : q % 2 ? 'はいてー。' : 'すってー。'); } }
        else if (l.length && s > COME) { one += dt; if (one > 3 && one - dt <= 3) speak('もう ひとつの まるにも、ゆびを おいてね。'); } else one = 0;
        if (t - quiet > GIVE * 1000) return tree();   // たたき続けていても、片手を置いたままでも、1分で木の画面へ
        if (l.length) free0 = t; var u = s > COME && !l.length ? (t - free0) / 5000 % 1 : 0, dm = Math.max(0, Math.min(1, (u - 0.26) * 14, (0.78 - u) * 14)) * 0.55;   // お手本：指の絵が着いている間だけ、光が少し流れる
        br += ((on ? breath(done) : 0) - br) * Math.min(1, dt * 3); draw(g, c, { p: Math.min(1, Math.max(done / NEED, dm * 0.16)), q: Math.min(1, done / NEED), br: br, t: s, a: Math.max(S.a, dm), b: Math.max(S.b, dm), k: (t - nud) / 1000, A: mid(a), B: mid(b) });
        if (done >= NEED) {
          if (o.blue) o.blue(); w.classList.add('szh'); var e0 = t, A = mid(a), B = mid(b), up = false;
          (function glow(t) { if (!w.isConnected || !c.isConnected) return; var e = Math.min(1, Math.max(0, (t - e0) / 1500)); if (e > 0.3 && !up) { up = true; gift(); } draw(g, c, { p: 1, q: 1, br: 1 - e, t: (t - t0) / 1000, a: 0, b: 0, A: A, B: B, e: e || 0.001 }); if (e >= 1) c.remove(); else root.requestAnimationFrame(glow); })(t); return;
        } root.requestAnimationFrame(tick);
      })(t0);
      function mid(x) { return [x.offsetLeft + x.offsetWidth / 2, x.offsetTop + x.offsetHeight / 2]; }
    }
    // 開いた玉から出る景色。前の回と同じ物は続けて出さない
    function gift(same) {   // same＝読み込み直した時は、同じ景色
      var m = mem(), l = GIFT.filter(function (x) { return same ? x[0] === same : x[0] !== m.g; }), x = l[Math.floor(Math.random() * l.length)], me2; m.g = x[0]; mem(m); SCENE = x[0]; keep(o.id, 1, 0);
      me2 = ++n; me.lost = null; seen = performance.now(); w.className = 'szl szlt'; [].forEach.call(w.querySelectorAll('.szm'), function (b) { b.remove(); });
      if (same) wait(); w.insertBefore(el('<div class="szgi">' + stage(x[0]) + many(9, function (i) { return '<img class="szs" src="' + pic('hosi') + '" alt="" style="left:' + (4 + rnd(i) * 88).toFixed(1) + '%;top:' + (6 + rnd(i + 50) * 34).toFixed(1) + '%;animation-delay:-' + i * 0.7 + 's">'; }) + hero('joy') + '<div class="szpa">' + pal('joy', '', true) + '</div>' + '</div>'), w.querySelector('canvas')); speak((same ? '' : 'ぱかっ。 ') + x[1] + 'に、ついたよ。もう、ゆびを はなして いいよ。'); setTimeout(function () { if (n === me2 && w.isConnected) body(); }, 7000);
    }
    function body() {
      var Q = function () { say([{ t: 'さっき、どんな かんじ だった？' }].concat([['hot', 'あつい かんじ？'], ['doki', 'どきどき？'], ['gyu', 'ぎゅっと した？']].map(function (q) { return { t: q[1], el: w.querySelector('.szq[data-k=' + q[0] + ']') }; }))); };
      var au = 0, me3; page('<div class="szp"><div class="szf">' + hero('idle') + '<img class="szk" data-k="hot" src="' + pic('hot') + '" alt=""><img class="szk" data-k="doki" src="' + pic('doki') + '" alt=""><img class="szk" data-k="gyu" src="' + pic('gyu') + '" alt=""><img class="szk szg2" data-k="gyu" src="' + pic('gyu') + '" alt=""><b data-p="hot" style="left:22%;top:14%;width:56%;height:42%"></b><b data-p="doki" style="left:34%;top:57%;width:32%;height:22%"></b><b data-p="gyu" style="left:10%;top:57%;width:23%;height:28%"></b><b data-p="gyu" style="left:67%;top:57%;width:23%;height:28%"></b></div><div class="szc"><div class="szq0"><p>さっき、<br>どんな かんじ だった？</p><button class="sze1 noic" aria-label="もう一度 読む">' + EAR + '</button></div>' + FEEL.map(function (f) { return '<button class="szq noic" data-k="' + f[0] + '" aria-pressed="false">' + f[2] + f[1] + '</button>'; }).join('') + '<button class="sze noic">つぎへ' + AR + '</button></div></div>'); me3 = n; Q();
      var at0 = {}, sel = function (k) { var m0 = performance.now(); if (m0 - (at0[k] || -1e9) < 700) return; at0[k] = m0; var b = w.querySelector('.szq[data-k=' + k + ']'), on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); [].forEach.call(w.querySelectorAll('.szk[data-k=' + k + ']'), function (x) { x.classList.toggle('szn', on); }); clearTimeout(au); au = setTimeout(function () { if (n === me3 && w.isConnected && w.querySelector('.szq[aria-pressed=true]')) pick(); }, 6000); say(on ? TALK[k] : b.textContent + 'を、やめたよ。'); };
      [].forEach.call(w.querySelectorAll('.szq,[data-p]'), function (b) { tap(b, function () { sel(b.dataset.k || b.dataset.p); }); }); tap(w.querySelector('.sze1'), Q);
      tap(w.querySelector('.sze'), pick); me3 = n; setTimeout(function () { if (n !== me3 || !w.isConnected || w.querySelector('.szq[aria-pressed=true]')) return; w.querySelector('.sze').classList.add('szye'); say('えらばなくても いいよ。やじるしを おしてね。'); }, 14000);
    }
    function pick() {
      keep(o.id, 2, 0);
      page('<div class="szp szv"><p>どうする？</p><div><button class="szw noic" data-a="go"><span class="szgo">' + hero('joy') + GO + '</span><b>つづきから</b></button><button class="szw noic" data-a="ki"><span>' + '<img src="' + pic('ki') + '" alt="">' + '</span><b>まだ やすむ</b></button></div></div>'); say([{ t: 'つづきから する？', el: w.querySelector('[data-a=go]') }, { t: 'それとも、まだ やすむ？', el: w.querySelector('[data-a=ki]') }]);
      tap(w.querySelector('[data-a=go]'), function () { end(); o.go(); }); tap(w.querySelector('[data-a=ki]'), tree);
    }
  };
  // 玉。o＝{ p: 見せる たまり方 0〜1, q: 本当に たまった量 0〜1, br: 息 0〜1, t: 秒, a・b: 左右の指から星が流れる強さ 0〜1, A・B: 左右の丸の真ん中, k: 玉をさわってからの秒, e: 開く 0〜1 }
  function draw(g, c, o) {
    var r = Math.min(root.devicePixelRatio || 1, 1.5), w = c.clientWidth, h = c.clientHeight, p = o.p, t = o.t, i, a; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    var fall = Math.min(1, t / (COME - 0.6)), f = 1 - Math.pow(1 - fall, 3), m = Math.min(w, h), cx = w / 2 + (1 - f) * w * 0.22 + (o.k < 0.9 ? Math.sin(o.k * 21) * m * 0.018 * (1 - o.k / 0.9) : 0), cy = -m * 0.2 + (h * 0.4 + m * 0.2) * f + (fall === 1 ? Math.sin(t * 1.3) * m * 0.008 : 0), R = m * (0.15 + 0.045 * p) * (1 + 0.1 * o.br), Z = R * 2.9, y, z;
    // うしろの ほんのりした明かり
    a = g.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * (2 + 0.6 * p)); a.addColorStop(0, 'rgba(' + (p > 0.5 ? '255,205,110,' : '150,190,255,') + (0.3 + 0.25 * p) + ')'); a.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = a; if (!o.e) g.fillRect(0, 0, w, h);
    if (fall < 1) for (i = 1; i < 6; i++) { y = Math.max(0, fall - i * 0.05); y = 1 - Math.pow(1 - y, 3); g.globalAlpha = 0.9 - i * 0.15; put(g, 'hosi', w / 2 + (1 - y) * w * 0.22 + Math.sin(i * 2.4) * R * 0.5, -m * 0.2 + (h * 0.4 + m * 0.2) * y - R * (0.7 + i * 0.35), R * (0.5 - i * 0.05)); }
    g.globalAlpha = 1;
    // 指から玉へ流れる星。置いていない側は出さない
    if (fall === 1 && !o.e) [[o.A, o.a], [o.B, o.b]].forEach(function (q) { if (q[1] < 0.03) return; var x0 = q[0][0], y0 = q[0][1], mx = (x0 + cx) / 2, my = Math.max(y0, cy) + m * 0.06, j, u, v, x, y; for (j = 0; j < 7; j++) { u = (j / 7 + t * 0.13) % 1; v = 1 - u; x = v * v * x0 + 2 * v * u * mx + u * u * cx; y = v * v * y0 + 2 * v * u * my + u * u * cy; if (Math.hypot(x - cx, y - cy) < R || Math.hypot(x - x0, y - y0) < m * 0.08) continue; g.globalAlpha = q[1]; put(g, 'hosi', x, y, m * (0.05 - 0.015 * u)); } });
    g.globalAlpha = 1;
    if (o.e) { g.globalAlpha = Math.max(0, 1 - o.e * o.e); put(g, 'sita', cx, cy + R * 1.5 * o.e, Z); put(g, 'ue', cx, cy - R * 1.7 * o.e, Z); for (i = 0; i < 10; i++) { a = i * 0.628 + 0.3; put(g, 'hosi', cx + Math.cos(a) * R * (0.5 + 3 * o.e), cy + Math.sin(a) * R * (0.5 + 2.4 * o.e), R * 0.42); } g.globalAlpha = 1; return; }
    // 青い玉の下から、金色が ゆっくり満ちる
    put(g, 'tama0', cx, cy, Z); if (p > 0) { y = cy + R * 1.02 - R * 2.04 * p; g.save(); g.beginPath(); g.moveTo(cx - Z / 2, cy + Z / 2); for (i = 0; i <= 20; i++) g.lineTo(cx - Z / 2 + Z * i / 20, (p >= 1 ? cy - Z : y) + Math.sin(i * 0.9 + t * 1.6) * R * 0.04); g.lineTo(cx + Z / 2, cy + Z / 2); g.closePath(); g.clip(); put(g, 'tama1', cx, cy, Z); g.restore(); }
    // あとどれだけ＝玉の上に ならぶ星。3秒ごとに1つ ともる
    if (fall === 1) for (i = 0; i < 8; i++) { a = Math.PI * (1.12 + 0.76 * i / 7); y = Math.min(1, Math.max(0, o.q * 8 - i)); z = [cx + Math.cos(a) * R * 1.72, cy + Math.sin(a) * R * 1.6, m * (0.055 + 0.015 * y)]; g.globalAlpha = 1 - y; put(g, 'hosi0', z[0], z[1], z[2]); g.globalAlpha = y; put(g, 'hosi', z[0], z[1], z[2]); } g.globalAlpha = 1;
  }
  // 「おちつけたね」。o＝{ pic: 仲間の絵, flip, hearts: 今の数, max, up: 増えたか, stop(): 止めて元へ戻す関数を返す }
  X.homeru = function (o) {
    if (praise) return; style(); var back = null, H = function (c) { return '<img class="' + c + '" src="' + pic('doki') + '" alt=""' + (c === 'szo0' ? ' style="filter:grayscale(1) brightness(.55)"' : '') + '>'; }, h = '', i;
    if (o.none) h = ''; else if (o.max) for (i = 0; i < o.max; i++) h += H(i >= o.hearts ? 'szo0' : o.up && i === o.hearts - 1 ? 'szz' : 'szo1'); else h = H('szz');
    var w = praise = wall(el('<div class="szl szo szpg ov novb noruby" role="dialog">' + stage('sakura_n') + '<div class="szp szv">' + (o.pic ? '<img src="' + String(o.pic).replace(/["<>&]/g, '') + '" alt=""' + (o.flip ? ' style="transform:scaleX(-1)"' : '') + '>' : '') + '<p>おちつけたね</p><div class="szy">' + h + '</div><button class="noic">つづきから' + AR + '</button></div></div>'));
    try { back = o.stop(); } catch (e) { console.error(e); } D.body.appendChild(w); wait(); say('おちつけたね。');
    function end() { if (praise !== w) return; praise = null; w.remove(); if (back) back(); } tap(w.querySelector('button'), end); (function look() { if (praise !== w) return; if (!w.isConnected) return end(); setTimeout(look, 500); })();
  };
  X.on = function () { return !!praise; };
})(typeof window === 'undefined' ? globalThis : window);
