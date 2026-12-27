// ひとやすみ（2026-12-28、本人依頼「怒ってしまった時に、字を読まなくても気持ちを落ち着けられる方法を」）
// ・どの画面でも、左のはしの雲のボタンを1回押すと（家を建てる画面と、横向きの電話の戦いだけは右のはし）、音と動きが止まり、大きな丸が息に合わせてふくらむ。字は読まなくてよい。押し続けなくてよい
// ・いつでも ▶ で、していた所へ戻れる。もらえる物・減る物・まちがいは無い。連打や、まちがいが続いた時は、ボタンがそっと光るだけ
// ・自分から開くのは、iPad を何度も激しく振った・落ちた（投げた）時だけ（本人の依頼 2026-12-28）。すぐ戻したら、しばらく出さない。動きの値は残さない
// ・息を3回したら、「今の気持ち」を顔の絵で1つ選べる（とばせる）。気持ちの名前は、少し落ち着いてから。強い時に聞くと、落ち着くのをじゃますることがあるため
// ・いちばん右の絵は「iPadを置いて、家の人の所へ」。画面だけで落ち着かせる形にしないため
// ・記録は s.kimo：{ t 時刻, p していた所, n 息の数, k 気持ち }。新しい60回だけ。大人が「どんな時に起きやすいか」を見るため（おうちの方へ）
(function (root) {
  'use strict';
  var IN = 3000, OUT = 5000, N = 3, ASK = 3, KEEP = 60, TAP = 10, TAPMS = 2500, GLOW = 12000;   // 吸う・吐く（吐く方を長く）、星の数、気持ちを聞くまでの息の数、記録の数、連打とみなす数と時間、光る長さ
  var KS = ['oko', 'kana', 'tsuka', 'daijo'], NAME = { oko: 'おこってた', kana: 'かなしかった', tsuka: 'つかれた', daijo: 'だいじょうぶ' };
  var PLACE = { f: '地図', b: '戦い', q: '問題', r: 'レース', m: 'ゲームセンター', h: '自分の家', d: 'ダンジョン', k: 'みんなでバトル', o: 'そのほか' };
  // 息の丸の大きさ（0〜1）と、何回終わったか。ms＝始めてからの時間
  function wave(ms) { var c = IN + OUT, n = Math.floor(ms / c), t = ms - n * c, u = t < IN ? t / IN : 1 - (t - IN) / OUT; return { n: n, out: t >= IN, v: (1 - Math.cos(Math.PI * u)) / 2 }; }
  // 連打か。l＝押した時刻の並び（新しい物が後ろ）
  function rush(l, now) { while (l.length && now - l[0] > TAPMS) l.shift(); return l.length >= TAP; }
  // ---- 動き ---- a＝重力を除いた強さ、g＝重力を含む強さ（m/s²）、t＝時刻。z に続きを覚える。返す物：throw 落ちて（投げて）ぶつかった／swing 何度も激しく振った・たたきつけた／some 少し強い／''
  // 目安：ふつうに持ちかえる・歩く時は 8 くらいまで。数は、本物の iPad で確かめて直す
  var HIT = 16, FALL = 3, FALLMS = 180, LAND = 22;
  function motion(z, a, g, t) {
    var r = ''; z.p = z.p || []; if (z.t && t - z.t > 500) { z.p = []; z.f = z.fe = 0; } z.t = t;
    if (g < FALL) { z.f = z.f || t; if (t - z.f >= FALLMS) z.fe = t; } else z.f = 0;
    if (z.fe && t - z.fe < 700 && a >= LAND) { z.p = []; z.f = z.fe = 0; return 'throw'; }
    if (a >= HIT && !z.up) { z.up = 1; z.p.push(t); while (z.p.length && t - z.p[0] > 2000) z.p.shift(); r = z.p.length >= 5 ? 'swing' : z.p.length === 3 ? 'some' : ''; if (r === 'swing') z.p = []; } else if (a < HIT * 0.6) z.up = 0;
    return r;
  }
  // 動きで出した後、次に出してよくなるまで。すぐ戻された（ちがった）時は、10分・20分・40分…と長くする
  function calm(z, now, quick) { z.no = quick ? (z.no || 0) + 1 : 0; z.til = now + (quick ? 10 * Math.pow(2, Math.min(z.no, 5) - 1) : 3) * 60000; }
  function add(s, e) { var l = s.kimo = Array.isArray(s.kimo) ? s.kimo : []; l.push(e); while (l.length > KEEP) l.shift(); }
  var X = { wave: wave, rush: rush, motion: motion, calm: calm, add: add, NAME: NAME, PLACE: PLACE, KS: KS, N: N, ASK: ASK, CYCLE: IN + OUT };
  // 顔の絵。壁に貼る紙と同じ物（色だけでなく、形でも分かる）
  var F = {
    oko: ['#ff7a66', '<path d="M24 34l18 9M76 34l-18 9" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/><circle cx="36" cy="50" r="5"/><circle cx="64" cy="50" r="5"/><path d="M34 74q16-14 32 0" fill="none" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/>'],
    kana: ['#7db8f5', '<path d="M26 40l14-6M74 40l-14-6" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="50" r="5"/><circle cx="64" cy="50" r="5"/><path d="M38 74q12-9 24 0" fill="none" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/><path d="M68 58q9 13 0 17-9-4 0-17z" fill="#fff" stroke="#2f6fd0" stroke-width="3"/>'],
    tsuka: ['#c9b8e8', '<path d="M27 50q9 7 18 0M55 50q9 7 18 0" fill="none" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/><ellipse cx="50" cy="71" rx="8" ry="6"/>'],
    daijo: ['#8fdc8a', '<circle cx="36" cy="46" r="5"/><circle cx="64" cy="46" r="5"/><path d="M30 60q20 22 40 0" fill="none" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/>']
  };
  function face(k) { return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="' + F[k][0] + '" stroke="#2b2340" stroke-width="5"/><g fill="#2b2340">' + F[k][1] + '</g></svg>'; }
  X.face = face; X.hug = function () { return HUG; };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Ochi = X;

  // ---- ここから画面 ----
  var D = document, O = null, btn = null, box = null, taps = [], glowAt = 0;
  var CLOUD = '<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M13 31a10 10 0 0 1-1-20 13 13 0 0 1 24-2 11 11 0 0 1 0 22z" fill="#fff" stroke="#2c6a8a" stroke-width="3"/><path d="M17 18q3 3 6 0M27 18q3 3 6 0M22 24h5" fill="none" stroke="#2c6a8a" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var PLAY = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8l26 16-26 16z" fill="currentColor"/></svg>';
  // iPadは置いて休ませ（画面に月）、大人と子がならんでいる絵
  var HUG = '<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M20 88V60q0-20 21-20t21 20v28z" fill="#5aa7d6" stroke="#2b2340" stroke-width="4"/><circle cx="41" cy="25" r="17" fill="#ffdfc4" stroke="#2b2340" stroke-width="4"/><path d="M24 23q3-17 17-17t17 17q-17-9-34 0z" fill="#4a3a2a"/><path d="M58 88V70q0-14 15-14t15 14v18z" fill="#ffb84d" stroke="#2b2340" stroke-width="4"/><circle cx="71" cy="45" r="13" fill="#ffdfc4" stroke="#2b2340" stroke-width="4"/><path d="M58 43q3-13 13-13t13 13q-13-7-26 0z" fill="#4a3a2a"/><path d="M50 62q22-2 34 14" fill="none" stroke="#2b2340" stroke-width="13" stroke-linecap="round"/><path d="M50 62q22-2 34 14" fill="none" stroke="#5aa7d6" stroke-width="7" stroke-linecap="round"/><path d="M36 26h.1M46 26h.1M66 47h.1M75 47h.1" stroke="#2b2340" stroke-width="4.5" stroke-linecap="round"/><path d="M37 33q4 4 8 0M67 53q4 3 7 0" fill="none" stroke="#2b2340" stroke-width="3" stroke-linecap="round"/><rect x="92" y="68" width="27" height="20" rx="3.500" fill="#2b2340" stroke="#fff" stroke-width="1.500"/><rect x="95" y="71" width="18" height="14" rx="1.500" fill="#4f78a8"/><path d="M106 74a4.500 4.500 0 1 0 2.500 7.500 5 5 0 0 1-2.500-7.500z" fill="#ffe58a"/><circle cx="116" cy="78" r="1.500" fill="#fff"/></svg>';
  var css = '#och{display:none;position:fixed;z-index:69;left:env(safe-area-inset-left);top:50%;width:46px;height:58px;min-height:0;margin-top:-29px;padding:0 3px 0 0;background:#d8f1f7;border:3px solid #2c6a8a;border-left:0;border-radius:0 16px 16px 0;box-shadow:0 3px 0 rgba(0,0,0,.35);align-items:center;justify-content:center}#och svg{width:38px;display:block}#och:active{transform:none}.eb #och{display:flex}.eb:has(.oc,.endp,.adx) #och{display:none}.eb:has(.tc:not(.walk)) #och{left:auto;right:0;top:34%;transform:scaleX(-1)}'
    + '#och.gl::after{content:"";position:absolute;inset:-9px -9px -9px 0;border-radius:0 24px 24px 0;border:6px solid #ffe58a;border-left:0;animation:ocg 1.8s ease-in-out infinite;pointer-events:none}@keyframes ocg{0%,100%{opacity:.15}50%{opacity:1}}'
    + '.oc{position:fixed;inset:0;z-index:96;overflow:hidden;color:#fff;background:linear-gradient(#17375c,#23607a);touch-action:none;animation:oci .5s ease-out}@keyframes oci{from{opacity:0}to{opacity:1}}.oc>div{position:absolute;left:0;right:0}'
    + '.ocs{top:calc(4vh + env(safe-area-inset-top));display:flex;justify-content:center;gap:14px}.ocs i{width:min(8vmin,54px);height:min(8vmin,54px)}.ocs svg{width:100%;height:100%;display:block}.ocs path{fill:rgba(255,255,255,.1);stroke:rgba(255,255,255,.5);stroke-width:3;transition:fill 1.4s,stroke 1.4s}.ocs .y path{fill:#ffe58a;stroke:#ffe58a}'
    + '.ocm{top:46%;height:0}.ocm>*{position:absolute;left:50%;top:0;width:62vmin;height:62vmin;margin:-31vmin 0 0 -31vmin;border-radius:50%}.ocr{border:4px dashed rgba(255,255,255,.35)}.ocb{background:radial-gradient(circle at 50% 42%,#c9f3ee,#7fcfd6 70%,#5fb5c4);will-change:transform;transform:scale(.42)}.ocm img{width:26vmin;height:26vmin;margin:-13vmin 0 0 -13vmin;border-radius:0;object-fit:contain}.ocm img.fl{transform:scaleX(-1)}'
    + '.oc button{background:rgba(10,30,50,.35);color:#fff;border:3px solid rgba(255,255,255,.7);box-shadow:none;border-radius:20px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.oc button:active{transform:none;opacity:.7}.ocg{bottom:calc(3vh + env(safe-area-inset-bottom));display:flex;justify-content:center}.ocg button{width:84px;height:72px;transition:background 1s}.ocg svg{width:44px;height:44px}.ocg .big{background:#ffd84d;color:#14285e;width:132px}'
    + '.oct{position:absolute;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;background:rgba(255,255,255,.28);pointer-events:none;animation:ocw 1.4s ease-out forwards}@keyframes ocw{from{transform:scale(.3);opacity:1}to{transform:scale(1.7);opacity:0}}'
    + '.ocq{top:0;bottom:calc(3vh + 90px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center}.ocq>div{display:flex;flex-wrap:wrap;gap:20px;justify-content:center;max-width:720px;padding:0 14px}.ocq .x{padding:6px}.ocq .x svg{width:96%}.ocq button{width:min(38vw,24vh,150px);height:auto;padding:10px 6px 8px;font-size:17px;line-height:1.3;gap:4px;white-space:nowrap}.ocq svg{width:80%}.ocq .w{width:min(80vw,40vh,300px);padding:14px}.ocq.h svg{width:min(80vw,52vh,420px)}'
    + '@media(max-height:480px){.ocm{top:48%}.ocq>div{flex-wrap:nowrap}.ocs{left:auto!important;right:18px!important;top:0!important;bottom:0;flex-direction:column;align-items:center;gap:8px}.ocg{left:18px!important;right:auto!important}.ocq{bottom:0;left:120px!important}.ocq .w{width:46vh}.ocq button{font-size:13px}.ocq>div{gap:14px}#och{width:40px;height:50px;margin-top:-25px}}@media(max-width:480px){#och{width:36px;height:50px}#och svg{width:30px}.eb:has(.arena):not(:has(.wr,.mi,.rc)) #och{top:32%}}@media(max-height:480px){.eb:has(.arena):not(:has(.wr,.mi,.rc)) #och{left:auto;right:0;top:32%;transform:scaleX(-1)}}@media print{#och,.oc{display:none!important}}';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  var STAR = '<i><svg viewBox="0 0 50 50" aria-hidden="true"><path d="M25 4l6.500 13.500 14.500 2-10.600 10.300 2.600 14.700L25 37.500 12 44.500l2.600-14.700L4 19.500l14.500-2z"/></svg></i>';

  function open(why) {
    if (box || !O || !O.save()) return; glow(false); var at = Date.now(), last = 0; var p = O.place(), back = O.stop(), pal = O.pal(), t0 = 0, n = 0, raf = 0, hit = [], ended = false, ev = null;
    var o = box = el('<div class="ov oc novb noruby" role="dialog" aria-label="ひとやすみ"><div class="ocs">' + new Array(N + 1).join(STAR) + '</div><div class="ocm"><i class="ocr"></i><i class="ocb"></i><img class="' + (pal.flip ? 'fl' : '') + '" src="' + pal.idle + '" alt=""></div><div class="ocg"><button class="noic" aria-label="つづける">' + PLAY + '</button></div></div>');
    var ball = o.querySelector('.ocb'), go = o.querySelector('.ocg button'), st = o.querySelectorAll('.ocs i');
    function step(ms) {
      if (!o.isConnected) return fin(); if (ended) return; raf = requestAnimationFrame(step); if (!t0) t0 = ms; if (last && ms - last > 1000) t0 += ms - last; last = ms;   // 裏に回っていた間は、息の数に入れない
      var w = wave(ms - t0); ball.style.transform = 'scale(' + (0.42 + 0.58 * w.v).toFixed(4) + ')'; if (w.n > n) { n = w.n; if (st[n - 1]) st[n - 1].classList.add('y'); if (n === ASK) { keep(); setTimeout(function () { if (!ended) ask(); }, 1200); } }
    }
    // 怒って何度もたたいても、しからない・ボタンも押されない。さわった所に、やわらかい波が広がるだけ
    o.addEventListener('pointerdown', function (e) { hit.push(Date.now()); while (hit.length > 6) hit.shift(); if (o.querySelectorAll('.oct').length > 5) return; var r = el('<i class="oct" style="left:' + e.clientX + 'px;top:' + e.clientY + 'px"></i>'); o.appendChild(r); setTimeout(function () { r.remove(); }, 1500); });
    o.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    function wild() { var l = hit.length; return l >= 6 && hit[l - 1] - hit[l - 6] < 1500; }   // この1回の前に、5回続けてたたいていた
    var look = setInterval(function () { if (!o.isConnected) fin(); }, 500);   // ほかの画面に消された時も、後始末をする
    function fin() { if (ended) return; ended = true; clearInterval(look); cancelAnimationFrame(raf); keep(); if (why) calm(MZ, Date.now(), !n); if (box === o) box = null; o.remove(); O.hush(); back(); }
    function keep(k) { var s = O.save(); if (!s) return; if (!ev) { ev = { t: at, p: p, n: 0, m: O.mins() }; if (why) ev.w = why; add(s, ev); } ev.n = n; if (k) ev.k = k; O.put(); }
    function press(b, f) { b.addEventListener('click', function (e) { e.stopPropagation(); if (!wild()) f(); }); }
    press(go, fin);
    function page(h, c) { cancelAnimationFrame(raf); ['.ocs', '.ocm', '.ocq'].forEach(function (q) { var x = o.querySelector(q); if (x) x.remove(); }); var q = el('<div class="ocq ' + (c || '') + '"><div>' + h + '</div></div>'); o.insertBefore(q, o.firstChild); return q; }
    var asked = false;
    function ask() {
      if (asked || !o.isConnected) return; asked = true; var q = page(KS.map(function (k) { return '<button class="noic" data-k="' + k + '">' + face(k) + NAME[k] + '</button>'; }).join('') + '<button class="noic x" data-x aria-label="おうちの人の所へ">' + HUG + '</button>'), g = o.querySelector('.ocg'); g.innerHTML = '<button class="noic" aria-label="つづける">' + PLAY + '</button>'; press(g.firstChild, fin); O.say('いまの きもちは、どれかな？');
      press(q.querySelector('[data-x]'), away); [].forEach.call(q.querySelectorAll('[data-k]'), function (b) { press(b, function () { keep(b.dataset.k); next(b.dataset.k); }); });
    }
    function next(k) {
      O.hush(); O.say({ oko: 'おこってたんだね。', kana: 'かなしかったんだね。', tsuka: 'つかれたんだね。', daijo: 'だいじょうぶ なんだね。' }[k] + 'おしえてくれて、ありがとう。');
      var q = page('<button class="noic w" aria-label="おうちの人の所へ">' + HUG + '</button>'); press(q.querySelector('button'), away); o.querySelector('.ocg button').classList.add('big');
    }
    function away() { O.hush(); page(HUG, 'h'); O.say('アイパッドを おいて、おうちの ひとの ところへ いこう。'); o.querySelector('.ocg button').classList.add('big'); }
    D.body.appendChild(o); raf = requestAnimationFrame(step);
  }
  function glow(v) { if (!btn) return; btn.classList.toggle('gl', !!v); if (v) { var t = glowAt = Date.now(); setTimeout(function () { if (glowAt === t) glow(false); }, GLOW); } }
  X.hint = function () { if (!box && O && O.save() && !O.save().opt.nohikari && Date.now() - glowAt > 60000) glow(true); };   // そっと光らせる。1分に1回まで。音も言葉も出さない
  X.open = open; X.on = function () { return !!box; };
  // 大人向け：この14日に押した時の一覧
  X.html = function (s) {
    var l = (Array.isArray(s.kimo) ? s.kimo : []).filter(function (e) { return e && isFinite(e.t) && Date.now() - e.t < 14 * 864e5; }).slice(-20).reverse(), z = function (v) { return ('0' + v).slice(-2); };
    return '<p>画面の左はしの雲のボタンを押すと、音と動きが止まり、丸が息に合わせてふくらみます。使うのは「おこり始め」です。落ち着いている時に、一緒に3回ためしておいてください。丸にぴったり合わせなくてよく、息をはく方だけまねしても大丈夫です。</p>'
      + (l.length ? '<table class="ad"><tr><th>日時</th><th>始めてから</th><th>していた事</th><th>きっかけ</th><th>息</th><th>気持ち</th></tr>' + l.map(function (e) { var d = new Date(e.t); return '<tr><td>' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + z(d.getMinutes()) + '</td><td>' + (isFinite(e.m) ? +e.m + '分' : '−') + '</td><td>' + (PLACE[e.p] || PLACE.o) + '</td><td>' + ({ swing: 'ふった', throw: '落ちた・投げた' }[e.w] || 'ボタン') + '</td><td>' + (+e.n || 0) + '回</td><td>' + (NAME[e.k] || '−') + '</td></tr>'; }).join('') + '</table>' : '<p>この14日は、まだ使っていません。</p>')
      + '<p class="sub">「どんな時に起きやすいか」を見るための記録です。回数が多くても少なくても、よい・悪いはありません。「息」は、丸が動いた回数です。同じ問題で何度も休む時は、難しさが合っていないかを先に見てください。本人に見せて問いただすのには使わないでください。強くおこっている間は、iPadを置いて、大人がそばにいる方が先です。</p>';
  };
  // o＝{ save(): 今の記録, put(): 保存, move(): 動きを読んでよいか, busy(): 夜やほかのお知らせの間か, mins(): 開いてからの分, stop(): 止めて、元へ戻す関数を返す, place(): していた所, pal(): 相棒の絵, say(文), hush() }
  var MZ = {}, hear = false;
  function moved(e) {
    var g = e.accelerationIncludingGravity, a = e.acceleration, L = function (v) { return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z); }; if (!g || g.x == null) return;
    var G = L(g), k = motion(MZ, a && a.x != null ? L(a) : Math.abs(G - 9.8), G, Date.now()), s = k && O.save(); if (!k || box || !s || s.opt.nofuri || O.busy() || !btn.getClientRects().length) return;   // はじめの画面など、雲のボタンが無い所では出さない
    if (k === 'some') return X.hint(); if (Date.now() >= (MZ.til || 0)) open(k);
  }
  X.start = function (o) {
    O = o; D.head.appendChild(el('<style>' + css + '</style>')); btn = el('<button id="och" class="noic novb" aria-label="ひとやすみ">' + CLOUD + '</button>'); btn.addEventListener('click', function (e) { e.stopPropagation(); open(); }); D.body.appendChild(btn);
    // 動き：姿勢の見守り（shisei.js）がもらった許可を使う（WebKit では、傾きと動きは同じ1つの許可）。ここからは聞かない
    setInterval(function () { var v = o.move() && !(o.save() && o.save().opt.nofuri); if (v !== hear) { hear = v; root[v ? 'addEventListener' : 'removeEventListener']('devicemotion', moved); MZ.p = []; } }, 2000);
    // 連打に気づく。早く押すのがふつうの所（レース・ゲームセンター・家・数字のボタン・手書き・十字ボタン）では数えない
    D.addEventListener('pointerdown', function (e) { if (box || !e.target.closest || D.querySelector('.rc,.mi,.tc') || e.target.closest('.kyp,.wr,.wb,.pad,.abxy,canvas,input,textarea')) return; taps.push(Date.now()); if (rush(taps, Date.now())) { taps = []; X.hint(); } }, true);
  };
})(typeof window === 'undefined' ? globalThis : window);
