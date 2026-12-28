// 気持ちをしずめる画面（2026-12-28、本人依頼「一旦違うモード画面にして、怒りのパワーを」「病院の入り口で、体に丸するみたいな」）。親のリモコンの「気持ちをしずめる」で出る
// 1 ふしぎな玉：たまたま空から来た玉（本人 12-29「たまたまのガチャに当たったような」）。「落ち着こう」とは言わない。左右の丸に指を1本ずつ置いている間だけ、ゆっくりパワーがたまる。合わせて16秒。
//   離しても、たまった分は残る。たたく・こする・片手ではたまらない（発散は怒りを減らさず、しずまる事が減らすため）。強い光・大きな音は使わない
// 2 たまると開いて、しずかな景色が1つ出る（GIFT。どれが出るかは毎回ちがう）。見るだけで、強さ・コインは変えない
// 3 さっきの感じを、絵3つから（全員同じ）。問いも絵の言葉も声で読む。選ばなくても進める。正解・採点は無く、選んだ物は残さない
// 4 つづきから／まだ やすむ（木の画面）。どこでも、1分さわらなければ木の画面へ
// ・「おちつけたね」は、親が「おちつけた」を押した時だけ（X.homeru）。1日1回。先に「もらえる」とは出さない。コインは出さない
// ・子どもの画面には、だれが・なぜ出したかを書かない。寝かせると止まる決まり（neka.js）は、この間 休む
// ・手のひら全体は置かせない：iPad の4〜5本指の操作で、ほかの画面へ飛ぶことがある
(function (root) {
  'use strict';
  var NEED = 16, STILL = 0.4, GIVE = 60, MOVE = 40, KEEP = 10 * 60000, COME = 3.4;   // たまるまでの秒、置いたとみなす秒、さわらない時に木へ変わる秒、動いたとみなす幅、「おちつけた」が効く長さ、玉が空から来る秒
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
  var D = document, KEY = 'kids_shizu', cur = null, down = {}, free = 0, praise = null;
  var css = '.szl{position:absolute;inset:0;z-index:2;overflow:hidden;background:linear-gradient(#070d1c,#13233a 58%,#1d3a44);color:#e6eefc;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:700}.szo{position:fixed;inset:0;z-index:96;animation:szi .6s}@keyframes szi{from{opacity:0}}.szl>.szg{position:absolute;left:0;bottom:0;width:100%;height:28%}.szl canvas{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;border-radius:0;background:none;box-shadow:none}'
    + '.szl button{display:flex;align-items:center;justify-content:center;gap:10px;margin:0;border:0;border-radius:20px;box-shadow:none;background:#2c6a56;color:#fff;font:700 clamp(19px,3.4vmin,28px)/1.3 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;min-height:64px;min-width:0;padding:6px 26px}.szl button:active{transform:none;opacity:.85}.szr{width:34px;height:34px;flex:none}'
    + '.szm{position:absolute;top:60%;width:clamp(84px,17vmin,130px);aspect-ratio:1;box-sizing:border-box;border-radius:50%;border:5px solid #8fb0d8;pointer-events:none}.szm::before{content:"";position:absolute;inset:0;border-radius:50%;background:#5aa7ea;transform:scale(0);transition:transform .15s}.szm.szt{border-color:#fff}.szm.szt::before{transform:none;transition:transform .8s linear}.sza{left:5%}.szb{right:5%}.szm svg{position:absolute;left:18%;top:34%;width:100%;overflow:visible;animation:szd 5s ease-in-out infinite}@keyframes szd{0%,100%{transform:translateY(70%);opacity:0}25%,75%{transform:none;opacity:1}}.szl .szm.szt svg,.szh .szm svg{animation:none;opacity:0}'
    + '.szp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:4vmin;padding:24px 16px;animation:szi .6s}.szp p{margin:0;font-size:clamp(18px,3.2vmin,26px);line-height:1.5;text-align:center}.szf{position:relative;height:min(66vh,72vw);aspect-ratio:2/3;flex:none;touch-action:none}.szf svg{width:100%;height:100%;display:block}.szk{opacity:0;transition:opacity .6s}.szk.szn{opacity:1}'
    + '.szc{display:flex;flex-direction:column;gap:2.4vmin}.szc .szq{justify-content:flex-start;border:3px solid #45608a;background:#1b3050;min-height:76px;padding:8px 20px 8px 10px}.szq>svg{width:clamp(56px,12vmin,100px);height:clamp(56px,12vmin,100px);flex:none}.szc .szq[aria-pressed=true]{border-color:#ffd58a;background:#33507c}'
    + '.szv{flex-direction:column}.szv>div{display:flex;gap:5vmin}.szl .szv .szw{flex-direction:column;gap:6px;width:min(40vw,240px);aspect-ratio:1;border-radius:28px;padding:6px}.szl .szv .szw+.szw{background:#1b3050;border:3px solid #45608a}.szw>*{width:52%;height:52%;position:relative}.szw img,.szw svg{width:100%;height:100%;object-fit:contain;position:static}.szw>b{width:auto;height:auto}.szv>img{width:min(52vmin,320px)}.szv .szy{gap:8px}.szy svg{width:clamp(38px,8vmin,60px)}.szy .szz{animation:szx 1.2s .6s ease-out both}@keyframes szx{0%{opacity:.25}50%{transform:scale(1.35);opacity:1}}'
    + '@media all{.szin .szm{opacity:0}.szm{transition:opacity .8s}.szgi{position:absolute;inset:0;animation:szi 1.6s}.szgi i{position:absolute;width:10px;height:10px;border-radius:50%;background:#ffeeb0;box-shadow:0 0 14px 5px rgba(255,232,150,.45);animation:sztw 5s ease-in-out infinite}@keyframes sztw{0%,100%{opacity:.15;transform:none}50%{opacity:.95;transform:translate(14px,-18px)}}.szg_hota i{width:13px;height:13px;background:#e4ff9a;box-shadow:0 0 18px 8px rgba(205,255,120,.45)}.szwh{position:absolute;top:22%;left:50%;width:min(58vw,560px);margin-left:calc(min(58vw,560px)/-2);filter:drop-shadow(0 0 22px rgba(150,215,255,.55));animation:szsw 7.5s ease-in-out both}@keyframes szsw{from{transform:translate(45vw,6vh)}50%{transform:translate(4vw,-3vh)}to{transform:translate(-14vw,3vh)}}.szgi b{position:absolute;width:min(24vw,200px);height:4px;border-radius:4px;background:linear-gradient(90deg,#fff3c4,rgba(255,243,196,0));transform:rotate(-35deg);opacity:0;animation:szfa 3.4s linear infinite}@keyframes szfa{0%{opacity:0;transform:rotate(-35deg) translateX(0)}20%{opacity:.9}100%{opacity:0;transform:rotate(-35deg) translateX(-42vw)}}.szst,.szbu{position:absolute;top:24%;left:50%;width:min(34vmin,260px);margin-left:calc(min(34vmin,260px)/-2);filter:drop-shadow(0 0 22px rgba(255,224,138,.6));animation:szbo 4s ease-in-out infinite}@keyframes szbo{50%{transform:translateY(-12px)}}.szra{position:absolute;left:50%;bottom:16%;width:min(92vw,120vh);margin-left:calc(min(92vw,120vh)/-2);opacity:.85}.szra path{stroke-dasharray:100;animation:szdr 3s ease-out both}@keyframes szdr{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}.szq0 p{white-space:nowrap}.szq0{display:flex;align-items:center;justify-content:center;gap:12px}.szl .sze1{width:64px;padding:0;border-radius:50%;flex:none;background:#2f6fb5}.sze1 svg{width:38px;height:38px}}@media(max-aspect-ratio:3/4){.szm{top:70%}.szp{flex-direction:column;gap:14px}.szf{height:46vh}.szc{width:min(92vw,560px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.szc>.szq0,.szc>.sze{grid-column:1/4}.szc .szq{flex-direction:column;justify-content:center;gap:2px;padding:8px 2px}}@media(max-height:480px){.szp{padding:10px 60px}.szf{height:88vh}.szc{gap:6px}.szc .szq{min-height:58px;padding:2px 16px 2px 8px}.szq>svg{width:44px;height:44px}.szc .sze,.szl .szv .szw{width:min(44vh,200px)}.szv{gap:8px}.szv>img{width:40vh}}@media(prefers-reduced-motion:reduce){.szm svg,.szy *,.szp,.szo,.szgi b,.szst,.szbu,.szwh,.szra path{animation:none!important}}@media print{.szl{display:none!important}}';
  var HILL = '<svg class="szg" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q25 2 52 7T100 9V24H0z" fill="#16323a"/><path d="M0 17Q30 8 60 12T100 15V24H0z" fill="#1d4038"/></svg>';
  var FING = '<svg viewBox="0 0 60 80"><path d="M18 8a7 7 0 0 1 14 0v26l14 4q9 3 8 12l-3 16q-2 12-14 12H28q-8 0-12-7L5 52q-3-7 3-9 5-1 10 6z" fill="#f4c49a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
  var AR = '<svg class="szr" viewBox="0 0 40 40" aria-hidden="true"><path d="M5 15h15V6l16 14-16 14v-9H5z" fill="#fff"/></svg>', GO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8v32l28-16z" fill="#fff"/></svg>';
  var FEEL = [
    ['hot', 'あつい', '<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="16" y="20" width="48" height="48" rx="8" fill="#ff7b5a"/><rect x="27" y="38" width="7" height="9" rx="2" fill="#3b1a14"/><rect x="46" y="38" width="7" height="9" rx="2" fill="#3b1a14"/><path d="M32 57h16" stroke="#3b1a14" stroke-width="4" stroke-linecap="round"/><path d="M24 14q-5-4 0-8M40 14q-5-4 0-8M56 14q-5-4 0-8" stroke="#ffd58a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'],
    ['doki', 'どきどき', '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 66 16 42a14 14 0 0 1 24-17 14 14 0 0 1 24 17z" fill="#ff6f8d"/><path d="M8 24q-4 9 0 18M72 24q4 9 0 18" stroke="#ffc2cf" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'],
    ['gyu', 'ぎゅっ', '<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="18" y="26" width="46" height="36" rx="10" fill="#f4c49a"/><path d="M30 26v17M41 26v17M52 26v17" stroke="#a86c41" stroke-width="3.5" stroke-linecap="round"/><rect x="13" y="43" width="32" height="12" rx="6" fill="#f4c49a" stroke="#a86c41" stroke-width="3"/><path d="M12 18l7 6M40 10v8M68 18l-7 6" stroke="#ffd58a" stroke-width="4" stroke-linecap="round"/></svg>']
  ];
  var EAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 18h8l11-9v30L15 30H7z" fill="#fff"/><path d="M32 19q4 5 0 10M37 13q8 11 0 22" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/></svg>', FIG = '<svg viewBox="0 0 200 300" aria-hidden="true"><g fill="#f4c49a"><rect x="62" y="10" width="76" height="72" rx="10"/><rect x="88" y="80" width="24" height="16"/><rect x="24" y="162" width="28" height="28" rx="8"/><rect x="148" y="162" width="28" height="28" rx="8"/></g><g class="szk" data-k="hot"><rect x="62" y="10" width="76" height="72" rx="10" fill="#ff7550"/></g><path d="M58 40V18q0-14 14-14h56q14 0 14 14v22h-8V28H66v12z" fill="#5b3c28"/><rect x="58" y="92" width="84" height="98" rx="10" fill="#6f9fd8"/><rect x="26" y="94" width="28" height="70" rx="9" fill="#5d8cc6"/><rect x="146" y="94" width="28" height="70" rx="9" fill="#5d8cc6"/><rect x="60" y="186" width="37" height="88" rx="8" fill="#465a7d"/><rect x="103" y="186" width="37" height="88" rx="8" fill="#465a7d"/><rect x="54" y="268" width="43" height="24" rx="8" fill="#e9eef7"/><rect x="103" y="268" width="43" height="24" rx="8" fill="#e9eef7"/><rect x="80" y="44" width="9" height="11" rx="3" fill="#33241b"/><rect x="111" y="44" width="9" height="11" rx="3" fill="#33241b"/><path d="M92 68h16" stroke="#8d5a3c" stroke-width="4" stroke-linecap="round"/><g class="szk" data-k="doki"><circle cx="100" cy="124" r="25" fill="#ff5a7d" opacity=".75"/><path d="M100 139 87 126a8 8 0 0 1 13-9 8 8 0 0 1 13 9z" fill="#fff"/></g><g class="szk" data-k="gyu"><circle cx="38" cy="176" r="23" fill="none" stroke="#ffd23d" stroke-width="7"/><circle cx="162" cy="176" r="23" fill="none" stroke="#ffd23d" stroke-width="7"/></g><g fill="transparent"><rect data-p="hot" x="50" y="0" width="100" height="90"/><rect data-p="doki" x="58" y="92" width="84" height="94"/><rect data-p="gyu" x="8" y="94" width="48" height="110"/><rect data-p="gyu" x="144" y="94" width="48" height="110"/></g></svg>';
  // 玉から出る景色。[番号, 声で言う名前, 絵]
  function rnd(i) { var x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }   // いつも同じ、ばらばらの数 0〜1
  function many(n, f) { for (var h = '', i = 0; i < n; i++) h += f(i); return h; }
  var GIFT = [
    ['kuji', 'ひかりの くじら', '<svg class="szwh" viewBox="0 0 240 130"><g fill="#8fd0ff"><rect x="30" y="38" width="140" height="66" rx="24"/><rect x="160" y="54" width="42" height="26" rx="8"/><path d="M190 60l34-26q8 14-6 28 16 10 8 26z"/></g><rect x="34" y="78" width="120" height="25" rx="12" fill="#e6f5ff"/><path d="M52 90h22M84 92h22M116 90h22" stroke="#a9cfe8" stroke-width="3" stroke-linecap="round"/><rect x="52" y="60" width="9" height="12" rx="3" fill="#17324f"/><path d="M40 78q8 7 16 0" stroke="#17324f" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M96 98l-10 24q20 0 28-22z" fill="#6fb6ee"/><path d="M84 36V20M84 20q-14-14-20 0M84 20q14-14 20 0" stroke="#d7f0ff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>' + many(14, function (i) { return '<i style="left:' + (rnd(i) * 98).toFixed(1) + '%;top:' + (6 + rnd(i + 50) * 62).toFixed(1) + '%;animation-delay:-' + i * 0.7 + 's"></i>'; })],
    ['hosi', 'ながれぼし', many(12, function (i) { return '<b style="left:' + (18 + i * 41 % 88) + '%;top:' + (-4 + i * 17 % 46) + '%;animation-delay:' + (i * 0.55 % 5) + 's"></b>'; }) + '<svg class="szst" viewBox="0 0 100 100"><path d="M50 8l12 27 29 3-22 20 6 29-25-15-25 15 6-29L9 38l29-3z" fill="#ffe08a" stroke="#fff3c4" stroke-width="3" stroke-linejoin="round"/><rect x="38" y="44" width="6" height="9" rx="2" fill="#5a4210"/><rect x="56" y="44" width="6" height="9" rx="2" fill="#5a4210"/><path d="M43 60q7 6 14 0" stroke="#5a4210" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'],
    ['hota', 'ほたるの ひかり', '<svg class="szbu" viewBox="0 0 120 120"><circle cx="60" cy="88" r="30" fill="#d9ff8a" opacity=".28"/><rect x="40" y="66" width="40" height="38" rx="16" fill="#e4ff9a"/><path d="M40 62Q8 40 12 70q8 20 30 6zM80 62q32-22 28 8-8 20-30 6z" fill="#cfe6ff" opacity=".85"/><rect x="34" y="28" width="52" height="44" rx="12" fill="#4c6a8c"/><path d="M48 28Q44 12 34 12M72 28q4-16 14-16" stroke="#8fb0d8" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="45" y="44" width="7" height="10" rx="2" fill="#fff"/><rect x="68" y="44" width="7" height="10" rx="2" fill="#fff"/><path d="M53 60q7 5 14 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' + many(26, function (i) { return '<i style="left:' + (rnd(i) * 96).toFixed(1) + '%;top:' + (12 + rnd(i + 50) * 76).toFixed(1) + '%;animation-delay:-' + i * 0.63 + 's;animation-duration:' + (4 + i % 4) + 's"></i>'; })],
    ['niji', 'よるの にじ', '<svg class="szra" viewBox="0 0 200 110">' + ['#ff9a8f', '#ffc98a', '#ffe99a', '#a9e5a8', '#9ccdf8', '#c7b3f3'].map(function (c, i) { return '<path pathLength="100" d="M' + (12 + i * 9) + ' 108a' + (88 - i * 9) + ' ' + (88 - i * 9) + ' 0 0 1 ' + (176 - i * 18) + ' 0" fill="none" stroke="' + c + '" stroke-width="9.500" style="animation-delay:' + i * 0.25 + 's"/>'; }).join('') + '</svg>' + many(12, function (i) { return '<i style="left:' + (rnd(i) * 98).toFixed(1) + '%;top:' + (4 + rnd(i + 50) * 40).toFixed(1) + '%;animation-delay:-' + i * 0.7 + 's"></i>'; })]
  ], TALK = { hot: 'あつい かんじ、だったんだね。', doki: 'どきどき、したんだね。', gyu: 'ぎゅっと、なったんだね。' };
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function style() { if (!D.getElementById('szcss')) { var c = D.createElement('style'); c.id = 'szcss'; c.textContent = css; D.head.appendChild(c); } }
  function mem(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); return v || JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return v || {}; } }
  // 声。押した時の声は、click の中で出す：yomi.js は、どこかを押すと前の声を止めるので、その後に読む。iPad は、押した時でないと声が出ないことがある
  function speak(t) { if (root.Rimocon && root.Rimocon.say) root.Rimocon.say(t); else if (root.Yomi && root.Yomi.say) root.Yomi.say(t); }
  var soon = 0, next = ''; function say(t) { next = t; clearTimeout(soon); soon = setTimeout(flush, 380); } function flush() { clearTimeout(soon); var t = next; next = ''; if (t) speak(t); }
  // 指が全部離れてから1秒は、ボタンも線も受けない（玉から離した手での押しまちがいを防ぐ）
  root.addEventListener('pointerdown', function (e) { down[e.pointerId] = 1; }, true); ['pointerup', 'pointercancel'].forEach(function (k) { root.addEventListener(k, function (e) { delete down[e.pointerId]; }, true); });
  function lost() { down = {}; if (cur && cur.lost) cur.lost(); } root.addEventListener('blur', lost); root.addEventListener('pagehide', lost); D.addEventListener('visibilitychange', lost);
  function wait(o) { free = Infinity; (function look() { if (!o.isConnected) return; if (Object.keys(down).length) return setTimeout(look, 100); free = performance.now() + 1000; })(); }
  // 押すボタンは click でなく、指を離した時に動かす（ほかの指が触れていると、Safari は click を出さないことがある）
  function tap(b, f) { var at = -1e9; b.addEventListener('pointerup', function () { if (performance.now() < free) return; at = performance.now(); f(); }); b.addEventListener('click', function () { if (performance.now() >= free && performance.now() - at > 600) f(); flush(); }); }
  function wall(o) { ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click', 'contextmenu'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); if ((k === 'touchmove' || k === 'contextmenu') && e.cancelable) e.preventDefault(); }, { passive: false }); }); return o; }

  // box の中に敷く。o＝{ go(): 続きから, tree(): 木の画面にする, blue(): パワーが たまりきった }。返すのは、片づける関数
  X.lay = function (box, o) {
    style(); var w = wall(el('<div class="szl"></div>')), me = cur = { lost: null }, seen = performance.now(), n = 0; box.appendChild(w);
    w.addEventListener('pointerdown', function () { seen = performance.now(); });
    var tm = setInterval(function () { if (!w.isConnected) return end(); if (n && performance.now() - seen > GIVE * 1000) tree(); }, 1000);
    function end() { clearInterval(tm); w.remove(); n = -1; if (cur === me) cur = null; }
    function tree() { end(); o.tree(); }
    function page(h) { n++; me.lost = null; seen = performance.now(); w.className = 'szl'; w.innerHTML = HILL + h; wait(w.lastChild); }
    ball(); return end;

    function ball() {
      n = 0; w.innerHTML = HILL + '<canvas aria-hidden="true"></canvas><div class="szm sza">' + FING + '</div><div class="szm szb">' + FING + '</div>'; w.classList.add('szin');
      var c = w.querySelector('canvas'), g = c.getContext('2d'), P = {}, t0 = performance.now(), last = t0, quiet = t0, done = 0, br = 0, a = w.querySelector('.sza'), b = w.querySelector('.szb'), S = { a: 0, b: 0 }, one = 0, step = -1, had = false;
      function dn(e) { if (n) return; try { w.setPointerCapture(e.pointerId); } catch (x) {} P[e.pointerId] = { s: e.clientX < root.innerWidth / 2 ? 'a' : 'b', t: performance.now(), x: e.clientX, y: e.clientY }; } function mv(e) { var p = P[e.pointerId]; if (p) moved(p, e.clientX, e.clientY, performance.now()); } function up(e) { delete P[e.pointerId]; }
      w.addEventListener('pointerdown', dn); w.addEventListener('pointermove', mv); w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); me.lost = function () { P = {}; };
      // 指を離した時の声。まだ1度も声が出せていない iPad でも、ここからは出る。離しても失敗にしない事も伝える
      var told = -1e9, off = function (e) { var m = performance.now(), re = e.type === 'click' && m - told < 600; if (n || m - t0 < COME * 1000 || e.touches && e.touches.length || !re && m - told < 6000) return; told = re ? m - 600 : m; speak(done > 0.5 ? 'だいじょうぶ。パワーは、のこっているよ。' : 'まるに、ゆびを おいて、じっとしてね。'); };
      w.addEventListener('touchend', off); w.addEventListener('click', off);
      speak('あ！ ふしぎな たまが、おちてきたよ。'); setTimeout(function () { if (n || !w.isConnected) return; w.classList.remove('szin'); if (!had) speak('まるに、ゆびを おくと、パワーが たまるよ。'); }, COME * 1000);
      (function tick(t) {
        if (n || !w.isConnected) return; var dt = Math.max(0, Math.min(0.1, (t - last) / 1000)), l = Object.keys(P).map(function (k) { return P[k]; }), s = (t - t0) / 1000, on = s > COME && still(l, t), has = function (k) { return l.some(function (p) { return p.s === k && t - p.t > STILL * 1000; }); }; last = t;
        a.classList.toggle('szt', l.some(function (p) { return p.s === 'a'; })); b.classList.toggle('szt', l.some(function (p) { return p.s === 'b'; })); w.classList.toggle('szh', on);
        ['a', 'b'].forEach(function (k) { S[k] += ((has(k) ? 1 : 0) - S[k]) * Math.min(1, dt * 2.5); });
        if (on) { quiet = t; had = true; one = 0; done += dt; var q = Math.floor(done / 8) * 2 + (done % 8 < 3 ? 0 : 1); if (q !== step && done < NEED - 1.5) { step = q; speak(q === 0 ? 'パワーが たまってきた。すってー。' : q % 2 ? 'はいてー。' : 'すってー。'); } }
        else if (l.length && s > COME) { one += dt; if (one > 3 && one - dt <= 3) speak('もう ひとつの まるにも、ゆびを おいてね。'); } else one = 0;
        if (t - quiet > GIVE * 1000) return tree();   // たたき続けていても、片手を置いたままでも、1分で木の画面へ
        br += ((on ? breath(done) : 0) - br) * Math.min(1, dt * 3); draw(g, c, { p: Math.min(1, done / NEED), br: br, t: s, a: S.a, b: S.b, A: mid(a), B: mid(b) });
        if (done >= NEED) { if (o.blue) o.blue(); w.classList.add('szh'); var e0 = t; (function glow(t) { if (n || !w.isConnected) return; var e = (t - e0) / 1100; draw(g, c, { p: 1, br: 1, t: (t - t0) / 1000, a: 0, b: 0, A: mid(a), B: mid(b), e: Math.min(1, Math.max(0, e)) }); if (e >= 1) gift(); else root.requestAnimationFrame(glow); })(t); return; } root.requestAnimationFrame(tick);
      })(t0);
      function mid(x) { return [x.offsetLeft + x.offsetWidth / 2, x.offsetTop + x.offsetHeight / 2]; }
    }
    // 開いた玉から出る景色。前の回と同じ物は続けて出さない
    function gift() {
      var m = mem(), l = GIFT.filter(function (x) { return x[0] !== m.g; }), x = l[Math.floor(Math.random() * l.length)], me2; m.g = x[0]; mem(m);
      page('<div class="szgi szg_' + x[0] + '">' + x[2] + '</div>'); me2 = n; w.classList.add('szgo'); speak('ぱかっ。 ' + x[1] + 'が、でてきたよ。きれいだね。'); setTimeout(function () { if (n === me2 && w.isConnected) body(); }, 7000);
    }
    function body() {
      var Q = 'さっき、どんな かんじ だった？ えを おしてね。';
      page('<div class="szp"><div class="szf">' + FIG + '</div><div class="szc"><div class="szq0"><p>さっき、<br>どんな かんじ だった？</p><button class="sze1 noic" aria-label="もう一度 読む">' + EAR + '</button></div>' + FEEL.map(function (f) { return '<button class="szq noic" data-k="' + f[0] + '" aria-pressed="false">' + f[2] + f[1] + '</button>'; }).join('') + '<button class="sze noic">つぎへ' + AR + '</button></div></div>'); say(Q);
      var sel = function (k) { var b = w.querySelector('.szq[data-k=' + k + ']'), on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); w.querySelector('.szk[data-k=' + k + ']').classList.toggle('szn', on); say(on ? TALK[k] : b.textContent + 'を、やめたよ。'); };
      [].forEach.call(w.querySelectorAll('.szq,[data-p]'), function (b) { tap(b, function () { sel(b.dataset.k || b.dataset.p); }); }); tap(w.querySelector('.sze1'), function () { say(Q); });
      tap(w.querySelector('.sze'), pick);
    }
    function pick() {
      page('<div class="szp szv"><p>どうする？</p><div><button class="szw noic" data-a="go"><span>' + GO + '</span><b>つづきから</b></button><button class="szw noic" data-a="ki"><span>' + (root.Yasu && root.Yasu.tree ? root.Yasu.tree(0.8) : '') + '</span><b>まだ やすむ</b></button></div></div>'); say('つづきから する？ それとも、まだ やすむ？');
      tap(w.querySelector('[data-a=go]'), function () { end(); o.go(); }); tap(w.querySelector('[data-a=ki]'), tree);
    }
  };
  // 玉。o＝{ p: たまった量 0〜1, br: 息 0〜1, t: 秒, a・b: 左右の指から光が流れる強さ 0〜1, A・B: 左右の丸の真ん中, e: 開く 0〜1 }
  function draw(g, c, o) {
    var r = Math.min(root.devicePixelRatio || 1, 1.5), w = c.clientWidth, h = c.clientHeight, p = o.p, t = o.t, i, k, a; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    var fall = Math.min(1, t / (COME - 0.6)), f = 1 - Math.pow(1 - fall, 3), m = Math.min(w, h), cx = w / 2 + (1 - f) * w * 0.22, cy = -m * 0.2 + (h * 0.4 + m * 0.2) * f + (fall === 1 ? Math.sin(t * 1.3) * m * 0.008 : 0), R = m * (0.13 + 0.05 * p) * (1 + 0.1 * o.br), mix = function (x, y) { return Math.round(x + (y - x) * p); }, col = function (q) { return 'rgba(' + mix(120, 255) + ',' + mix(175, 208) + ',' + mix(235, 110) + ',' + q + ')'; };
    for (i = 0; i < 26; i++) { g.fillStyle = 'rgba(214,228,255,' + (0.25 + 0.2 * Math.sin(t * 0.8 + i * 1.7)).toFixed(2) + ')'; g.fillRect(rnd(i) * w, rnd(i + 40) * h * 0.62, 3, 3); }
    if (fall < 1) for (i = 1; i < 9; i++) { k = Math.max(0, fall - i * 0.025); k = 1 - Math.pow(1 - k, 3); g.fillStyle = 'rgba(190,220,255,' + (0.28 - i * 0.03) + ')'; g.beginPath(); g.arc(w / 2 + (1 - k) * w * 0.22, -m * 0.2 + (h * 0.4 + m * 0.2) * k, R * (1 - i * 0.09), 0, 7); g.fill(); }
    // 指から玉へ流れる光。置いていない側は、薄い点の道だけ
    if (fall === 1 && !o.e) [[o.A, o.a], [o.B, o.b]].forEach(function (q) { var x0 = q[0][0], y0 = q[0][1], mx = (x0 + cx) / 2, my = Math.max(y0, cy) + m * 0.06, j, u, v, x, y; for (j = 0; j < 12; j++) { u = (j / 12 + t * 0.11) % 1; v = 1 - u; x = v * v * x0 + 2 * v * u * mx + u * u * cx; y = v * v * y0 + 2 * v * u * my + u * u * cy; if (Math.hypot(x - cx, y - cy) < R * 1.1 || Math.hypot(x - x0, y - y0) < m * 0.08) continue; g.fillStyle = 'rgba(255,224,140,' + (0.16 + 0.74 * q[1]) + ')'; g.beginPath(); g.arc(x, y, m * (0.006 + 0.007 * q[1]), 0, 7); g.fill(); } });
    a = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * (2 + 0.6 * p)); a.addColorStop(0, col(0.3 + 0.2 * p)); a.addColorStop(1, col(0)); g.fillStyle = a; g.fillRect(0, 0, w, h);
    // カプセルの玉。上と下の2つに分けて描き、開く時は上下に離れる
    (o.e ? [-1, 1] : [0]).forEach(function (hf) {
    g.save(); if (hf) { g.globalAlpha = 1 - o.e; g.translate(0, hf * R * 0.8 * o.e); g.beginPath(); g.rect(cx - R * 1.2, hf < 0 ? cy - R * 1.2 : cy, R * 2.4, R * 1.2); g.clip(); }
    g.beginPath(); g.arc(cx, cy, R, 0, 7); a = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R); a.addColorStop(0, 'rgba(235,245,255,.55)'); a.addColorStop(1, 'rgba(70,110,165,.55)'); g.fillStyle = a; g.fill();
    // 中にたまる光（下から、ゆっくり満ちる）
    if (p > 0) { g.save(); g.beginPath(); g.arc(cx, cy, R * 0.93, 0, 7); g.clip(); var y = cy + R * 0.93 - R * 1.9 * p; a = g.createLinearGradient(0, y, 0, cy + R); a.addColorStop(0, '#ffe9a6'); a.addColorStop(1, '#ffb84a'); g.fillStyle = a; g.beginPath(); g.moveTo(cx - R, cy + R); for (i = 0; i <= 16; i++) g.lineTo(cx - R + R * i / 8, y + Math.sin(i * 0.8 + t * 1.6) * R * 0.035); g.lineTo(cx + R, cy + R); g.closePath(); g.fill(); g.restore(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx - R * 0.42, cy - R * 0.48, R * 0.2, R * 0.11, -0.7, 0, 7); g.fill(); 
    if (!o.e) { g.globalAlpha = 0.9 - 0.5 * p; g.fillStyle = p > 0.5 ? '#8a5a10' : '#fff'; g.font = '700 ' + Math.round(R * 0.95) + 'px "Hiragino Maru Gothic ProN",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('？', cx, cy - R * 0.02); g.globalAlpha = 1; }
    g.strokeStyle = 'rgba(235,245,255,.7)'; g.lineWidth = R * 0.05; g.beginPath(); g.ellipse(cx, cy + R * 0.2, R * 0.97, R * 0.2, 0, 0.12, Math.PI - 0.12); if (!hf) g.stroke();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = 'rgba(235,245,255,.55)'; g.stroke(); g.restore(); });
    // まわりの輪＝あとどれだけ
    if (fall === 1 && !o.e) { g.lineCap = 'round'; g.lineWidth = m * 0.018; g.strokeStyle = 'rgba(160,190,230,.25)'; g.beginPath(); g.arc(cx, cy, R * 1.32, 0, 7); g.stroke(); if (p > 0.005) { g.strokeStyle = '#ffd566'; g.beginPath(); g.arc(cx, cy, R * 1.32, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * p); g.stroke(); } }
    if (o.e) { a = g.createRadialGradient(cx, cy, 0, cx, cy, m * 0.75 * o.e + 1); a.addColorStop(0, 'rgba(255,226,150,' + 0.5 * (1 - o.e * 0.6) + ')'); a.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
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
})(typeof window === 'undefined' ? globalThis : window);
