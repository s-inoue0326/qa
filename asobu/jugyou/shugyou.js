// しゅぎょう（短い授業の新しい形）。3つの石を1つずつ。①アメを自分の指で はこんで気づく ②先に答えて、まちがえたら自分で うごかして確かめる ③数字だけ。3つ目が解けた時だけ、ここでしか もらえない「わざ」を渡す
// Shugyou.play({ box: 画面いっぱいの箱, dir: このフォルダの場所, v: '?v=…', at: 終わっている石の数（0〜2。つづきから）, mon: なかまの絵 { idle, joy, attack }, foe: てきの絵 { idle, hit, ko }, bg: 背景の絵, sound(名), onStone(終わった石の数), rnd: 乱数（点検用） }) → { at: 終わった石の数, clear: 3つともできたか, n: 解いた数, ok: 1回目で合った数, w: [まちがえた答え] }
// 決まり（README「しゅぎょう」）：始める前に、もらえる物と残りの長さを見せる／声が終わるのを待たせない・ボタンを灰色にしない／まちがえても減らない・責めない。見せ直すのでなく、自分で うごかす所へ進む（当てずっぽうの方が時間がかかる）／1つの石ごとに「つづきは あとで」を同じ大きさで出す／続けて別の しゅぎょうを出さない
// 保存・通信・コインのことは何も知らない。声は koe/shu/（VOICEVOX:九州そら。表記を消さない）
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', AU = {}, SAY = {}, WHO = {}, KUCHI = {}, GO = {}, ON = null;
  var CSS = '.sg{position:absolute;inset:0;display:flex;flex-direction:column;background:#23304d;color:#2b2340;font-weight:700;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);overflow:hidden;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}.sg img{pointer-events:none}'
    + '.sg button{font:inherit;min-height:60px;padding:6px 22px;border:3px solid #4a3a2a;border-radius:14px;background:#fff8e6;color:#2b2340;box-shadow:0 4px 0 rgba(0,0,0,.45);font-size:22px;touch-action:manipulation}.sg button:active{transform:translateY(3px);box-shadow:none}.sg button.go{background:#ff8a1f;border-color:#7a3600;color:#fff;text-shadow:0 2px 0 #b85400}.sg[hidden],.sg [hidden]{display:none!important}.sge.hid{visibility:hidden}.sgr .gl{display:flex;align-items:center;gap:8px;font-size:clamp(17px,3vmin,24px);color:#ffe9a3;white-space:nowrap}.sgr .gl img{width:50px;height:50px;object-fit:contain}'
    // 上の道：石①②③と、右はしに もらえる物
    + '.sgh{flex:none;display:flex;align-items:center;gap:10px;padding:8px 12px;color:#fff}.sg .sgh button{min-height:48px;font-size:17px;padding:4px 14px}.sgr{flex:1;min-width:0;display:flex;align-items:center;justify-content:center}.sgr b{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:22px;background:#53648a;color:#dfe7f7;border:3px solid #8fa0c6}.sgr b.on{background:#ffd84d;color:#2b2340;border-color:#fff;box-shadow:0 0 0 4px rgba(255,216,77,.35)}.sgr b.dn{background:#3fae5a;color:#fff;border-color:#c9f2d2}.sgr i{flex:0 1 46px;height:6px;background:#53648a}.sgr i.dn{background:#3fae5a}.sgr svg{flex:none;width:58px;height:58px}'
    + '.sgb{flex:1;min-height:0;position:relative;margin:0 12px;background:#fffdf6;border:3px solid #c9d3dc;border-radius:18px;overflow:hidden;display:flex;flex-direction:column}.sge{flex:none;text-align:center;font-size:clamp(36px,8vmin,72px);line-height:1.1;padding:.42em 0 0;white-space:nowrap}.sge span{position:relative;display:inline-block}.sge .t{color:#b34700}.sge .o{color:#1463ad}.sge em{position:absolute;left:50%;bottom:92%;transform:translateX(-50%);font-style:normal;font-size:.46em;line-height:1;color:#c2185b}.sge .cx::after{content:"";position:absolute;left:-.08em;right:-.08em;top:50%;height:.08em;background:#c2185b;transform:rotate(-32deg)}.sge u{display:inline-block;min-width:1.5em;text-decoration:none;border-bottom:5px solid #ff8a1f;color:#c24a00}'
    + '.sgb>svg{flex:1;min-height:0;width:100%;touch-action:none}.sgb.big{justify-content:center}.sgb.big>svg{display:none}.sgb.big .sge{font-size:clamp(40px,12.5vmin,120px);padding:0}'
    + '.sg .c{cursor:grab;transition:transform .28s ease-out}.sg .c.drag,.sg .nt .c{transition:none}.sg .lk{filter:drop-shadow(0 0 7px #ff8a1f) drop-shadow(0 0 3px #ff8a1f)}.sg .c.fly{transition:transform .5s cubic-bezier(.3,.6,.4,1)}.sg text{font-weight:800;text-anchor:middle;pointer-events:none}.sg .hop{animation:sghop .5s 3}@keyframes sghop{50%{transform:translateY(-16px)}}.sg .wig{animation:sgwig .7s infinite}@keyframes sgwig{25%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}}.sg .hop,.sg .wig{transform-box:fill-box;transform-origin:50% 60%}'
    + '.sgs{flex:none;margin:10px 12px 0;background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:8px 14px;font-size:clamp(20px,3.6vmin,32px);line-height:1.35;min-height:2.1em;display:flex;align-items:center;gap:10px;color:#2b2340}.sgs span{flex:1;text-align:center;word-break:keep-all;overflow-wrap:anywhere}.sg .sgs button{min-height:46px;min-width:54px;padding:0;font-size:24px}'
    + '.sgk{flex:none;display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-content:center;padding:12px 12px 18px;min-height:104px}.sg .sgk .a{font-size:34px;min-width:min(110px,21%);min-height:72px;padding:0 10px}.sgp{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:9px;width:100%;max-width:640px}.sg .sgp button{padding:0;font-size:30px;min-height:58px}.sg .sgp .ok{font-size:clamp(14px,3.2vmin,26px);white-space:nowrap;letter-spacing:-.06em}.sgk .no{opacity:.4;text-decoration:line-through}'
    + '.sg0{position:absolute;inset:0;z-index:3;background:#23304d;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2vmin,18px);padding:14px;text-align:center}.sg0 h2{margin:0;word-break:keep-all;text-wrap:balance;font-size:clamp(24px,5.4vmin,46px);line-height:1.25}.sg0 p{margin:0;font-size:clamp(18px,3.2vmin,27px)}.sg0 .mv{width:min(94%,760px,88vh);aspect-ratio:760/420;flex:none;border:4px solid #ffd84d;border-radius:18px;overflow:hidden;background:#7fb8dd;position:relative}.sg0 .mv svg{width:100%;height:100%;display:block}.sg0 .row{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}.sg0 .row button{min-width:min(230px,44vw);min-height:72px;font-size:25px}.sg0 .j{height:min(26vh,240px);animation:sghop .5s 3}.sg0 .rd{flex:none}.sg0 .rd i{flex:0 0 26px}.sg0 .t{font-size:clamp(17px,3vmin,25px);color:#ffe9a3}.sg small{font-size:13px;font-weight:600;color:#c3cfe6}.sgy{background:rgba(20,28,48,.93)}'
    + '@media(max-width:480px){.sg button{padding:6px 12px;font-size:19px}.sgr b{width:36px;height:36px;font-size:18px}.sgr svg{width:46px;height:46px}.sg0 .row button{font-size:20px;min-height:62px}.sgk{gap:8px;padding:10px 8px 14px}.sg .sgk .a{font-size:28px;min-height:60px}}'
    // 横向き：左に絵、右に言葉と答え
    + '@media(orientation:landscape){.sg:not(.st){display:grid;grid-template:"h h" auto "b s" auto "b k" minmax(0,1fr)/minmax(0,1fr) minmax(0,34%)}.sgh{grid-area:h}.sgb{grid-area:b;margin:0 0 12px 12px}.sgs{grid-area:s;margin:0 12px;min-height:4.2em}.sgk{grid-area:k;align-content:start}.sg .sgk .a{min-width:44%}.sgp{grid-template-columns:repeat(3,minmax(0,1fr))}}'
    + '@media(max-height:480px){.sgh{padding:4px 10px}.sg .sgh button{min-height:44px}.sgr b{width:34px;height:34px;font-size:17px}.sgr svg{width:42px;height:42px}.sgb{margin-bottom:6px}.sgs{font-size:17px;padding:4px 8px;min-height:3.4em}.sgk{padding:6px 10px;gap:7px;min-height:0}.sg .sgk .a{min-height:50px;font-size:24px}.sg .sgp button{min-height:44px;font-size:21px}.sg .sgp .ok{font-size:17px}.sg .sgs button{min-width:40px;min-height:44px;font-size:18px}.sgs{gap:6px}.sg .sgk [data-n=m]{font-size:17px;white-space:nowrap;padding:0 10px}.sgp{gap:5px}.sg0{gap:6px;padding:8px}.sg0 .mv{width:min(60%,62vh)}.sg0 .t,.sg0 p{font-size:15px;line-height:1.2}.sg0 .row button{min-height:50px;font-size:19px}.sge{font-size:32px}}'
    + '@media(prefers-reduced-motion:reduce){.sg .hop,.sg .wig{animation:none}}';

  function mk(n, a, p, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; if (p) p.appendChild(e); return e; }
  function tr(e, x, y, s) { e.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (s || 1) + ')'; }
  // アメ（半径20）と、10こ入りの ふくろ（幅124×高さ128、左上が原点）
  function candy(p) { var g = mk('g', { 'class': 'c' }, p); mk('circle', { r: 27, fill: 'transparent' }, g); mk('path', { d: 'M-15 0l-9-10v20zM15 0l9-10v20z', fill: '#a9d5ff', stroke: '#174a7c', 'stroke-width': 2 }, g); mk('circle', { r: 18, fill: '#4aa8ff', stroke: '#174a7c', 'stroke-width': 2.4 }, g); mk('path', { d: 'M-10-6q4-7 11-6', fill: 'none', stroke: '#fff', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g); return g; }
  function bag(p) { var g = mk('g', { 'class': 'c' }, p), h = mk('g', {}, g); mk('path', { d: 'M46 4h32l-7 17q47 4 47 32v50q0 18-18 18H24q-18 0-18-18V53q0-28 47-32z', fill: '#ffe3c2', stroke: '#b34700', 'stroke-width': 4 }, h); for (var k = 0; k < 10; k++) mk('circle', { cx: 26 + k % 5 * 18, cy: 50 + Math.floor(k / 5) * 19, r: 8, fill: '#4aa8ff', stroke: '#174a7c', 'stroke-width': 1.5 }, h); mk('rect', { x: 31, y: 82, width: 62, height: 30, rx: 9, fill: '#b34700' }, h); mk('text', { x: 62, y: 105, 'font-size': 23, fill: '#fff' }, h, '10こ'); g.h = h; return g; }
  // ---- 立体の絵（img/bannin/）---- バリアは 1024×1024 の中に、番人（640）が x=152・y=236 で入る大きさで描いてある。kd＝属性（玉の名前と絵が変わる）
  var TAMA = { hi: 'ひのたま', ku: 'はっぱだま', tu: 'いわだま', ka: 'かみなりだま', mi: 'みずだま', li: 'ひかりだま', ya: 'やみだま', kz: 'かぜだま', 'do': 'どくだま', te: 'てつだま' }, WARE = 8, ATE = 6;
  function tama(o) { return TAMA[o.kd] || 'ひかりだま'; }
  function fx(o, n) { return o.fx ? o.fx(n) : (o.dir + '../img/bannin/' + n + '.webp' + (o.v || '')); }
  function pic(o, n, z, p) { return mk('image', { href: fx(o, n), x: -z / 2, y: -z / 2, width: z, height: z }, p); }
  function ball(p, o, z) { var g = mk('g', {}, p); pic(o, 'tama_' + (TAMA[o.kd] ? o.kd : 'li'), z, g); return g; }
  // こまの絵。show(-1) で全部かくす。はじめに全部置くので、iPad でも とちゅうで消えない
  function reel(o, n, len, x, y, z, p) { var g = mk('g', {}, p), l = []; for (var i = 0; i < len; i++) l.push(mk('image', { href: fx(o, n + (len > 9 && i < 10 ? '0' : '') + i), x: x, y: y, width: z, height: z, style: 'visibility:hidden' }, g)); return { g: g, len: len, show: function (k) { l.forEach(function (e, i) { e.style.visibility = i === k ? 'visible' : 'hidden'; }); } }; }
  // バリア。back＝番人の後ろ、front＝番人の前。set(のこり0〜3, ひび0〜2)、ware(k 0〜1)＝いちばん外の1まいが飛び散る、push(0〜1)＝当たった所から へこんで もどる
  function baria(o, back, front, x, y, z, kara) {   // kara＝バリアの かわりに 大魔王の黒い たまご（から3まい。うしろの絵は無い）
    var b = {}, f = {}; [3, 2, 1].forEach(function (n) { b[n] = kara ? mk('g', {}, back) : mk('image', { href: fx(o, 'baria_' + n + '_ushiro'), x: x, y: y, width: z, height: z }, back); f[n] = (kara ? ['kara_' + n, 'kara_' + n + '_a', 'kara_' + n + '_b'] : ['baria_' + n + '_mae', 'hibi_' + n + '_a', 'hibi_' + n + '_b']).map(function (u) { return mk('image', { href: fx(o, u), x: x, y: y, width: z, height: z }, front); }); });
    var w = {}, cur = 3; [3, 2, 1].forEach(function (n) { w[n] = reel(o, (kara ? 'karaware_' : 'ware_') + n + '_', WARE, x, y, z, front); }); front.style.transformOrigin = (x + z / 2) + 'px ' + (y + z * .86) + 'px';
    return { set: function (n, h) { cur = n; [3, 2, 1].forEach(function (i) { b[i].style.visibility = i === n ? 'visible' : 'hidden'; f[i].forEach(function (e, j) { e.style.visibility = i === n && j === (h || 0) ? 'visible' : 'hidden'; }); }); }, ware: function (k) { w[Math.min(3, cur + 1)].show(k >= 1 || k < 0 ? -1 : Math.floor(k * WARE)); }, push: function (k) { var q = Math.sin(k * Math.PI * 3) * (1 - k); front.style.transform = k >= 1 ? '' : 'translateX(' + 9 * q + 'px) scale(' + (1 - .035 * q) + ',' + (1 + .025 * q) + ')'; } };
  }
  // もらえる物の しるし。on＝光っている（もらった）、ちがえば影
  function mark(on, o) { return '<svg viewBox="0 0 60 60" role="img" aria-label="' + (on ? 'もらった わざ' : 'もらえる わざ') + '"><circle cx="30" cy="30" r="27" fill="' + (on ? '#2b3a66' : '#141c30') + '" stroke="#ffd84d" stroke-width="3" ' + (on ? '' : 'stroke-dasharray="7 5"') + '/><image href="' + fx(o, 'tama_' + (TAMA[o.kd] ? o.kd : 'li')) + '" x="8" y="8" width="44" height="44"' + (on ? '' : ' opacity=".35"') + '/></svg>'; }

  // ---- わざの動き ---- 仲間の属性の玉が10こ（5こ×2だん）うかんで、10れんぱつ。始める前の見本と、もらった時で同じ物。loop＝くり返す。返す物＝やめる
  function waza(el, o, loop, done) {
    var s = mk('svg', { viewBox: '0 0 760 420', preserveAspectRatio: 'xMidYMid slice' }, el), t0 = 0, id = 0, hit = 0, dead = false;
    if (o.bg) mk('image', { href: o.bg, x: 0, y: 0, width: 760, height: 420, preserveAspectRatio: 'xMidYMax slice' }, s);
    function im(u, x, y, w) { return mk('image', { href: u, x: x, y: y, width: w, height: w }, s); }
    var gb = mk('g', {}, s), m = [im(o.mon.idle, 20, 150, 250), im(o.mon.attack, 20, 150, 250)], f = o.big ? [im(o.foe.idle, 490, 125, 260), im(o.foe.hit, 490, 125, 260), im(o.foe.ko, 490, 125, 260)] : [im(o.foe.idle, 510, 145, 220), im(o.foe.hit, 466, 101, 308), im(o.foe.ko, 466, 101, 308)], gf = mk('g', {}, s), w = o.wall ? baria(o, gb, gf, 428, 29, 416) : null, cs = []; for (var i = 0; i < 10; i++) cs.push(ball(s, o, 62));
    var pop = reel(o, 'ate_' + (o.kd || 'mi') + '_', ATE, -110, -110, 220, s), n = mk('text', { x: 620, y: 105, 'font-size': 84, fill: '#e0195a', stroke: '#fff', 'stroke-width': 12, 'paint-order': 'stroke' }, s);
    function vis(e, v) { e.style.visibility = v ? 'visible' : 'hidden'; }
    function draw(t) {
      var k = Math.max(0, Math.min(10, Math.floor((t - 1150) / 190))), q = t - 1150 - k * 190, e = t - 3050;   // e＝10こ目が当たってから
      vis(m[0], t < 850 || t > 3300); vis(m[1], t >= 850 && t <= 3300); cs.forEach(function (c, i) { var a = (t - 900 - i * 190) / 250, p = Math.max(0, Math.min(1, (t - i * 55) / 240)), x = 150 + i % 5 * 56, y = 44 + Math.floor(i / 5) * 58 + Math.sin(t / 160 + i) * 3; vis(c, p > 0 && a < 1); if (a > 0) { x += (555 - x) * a; y += (250 - y) * a - Math.sin(Math.PI * a) * 40; } tr(c, x, y, a > 0 ? 1.15 : p); });
      if (w) { w.set(k < 10 ? 1 : 0, k > 6 ? 2 : k > 3 ? 1 : 0); w.push(k && k < 10 ? Math.min(1, q / 180) : 1); w.ware(e < 0 ? -1 : e / 800); } vis(f[0], w ? k < 10 : !k); vis(f[1], !w && k && k < 10); vis(f[2], k >= 10); if (!w) f[1].style.transform = 'translateX(' + (Math.floor(t / 60) % 2 ? 8 : -4) + 'px)';
      pop.show(k ? (q = Math.floor((k === 10 ? e : q) / (k === 10 ? 70 : 32)), q < ATE ? q : -1) : -1); tr(pop.g, k === 10 ? 600 : 545 + k * 37 % 40, k === 10 ? 235 : 225 + k * 53 % 70, k === 10 ? 1.7 : 1); n.textContent = k ? k : ''; n.setAttribute('font-size', k === 10 ? 116 : 78);
      if (k > hit && !loop && o.sound) o.sound(k === 10 ? 'win' : 'put'); hit = k;
    }
    function tick(now) { if (dead || !s.isConnected) return; if (!t0) t0 = now; var t = now - t0; draw(t); if (t > 4600) { if (loop) { t0 = now; hit = 0; } else { if (done) done(); return; } } id = requestAnimationFrame(tick); }
    draw(0); id = requestAnimationFrame(tick); return function () { dead = true; cancelAnimationFrame(id); };
  }

  // 文（すぐ）と声（後から）。声が全部とどくのを待たずに始める。字はいつも出ているので、声が無くても進める
  function load(o) {
    // ido＝アイドルの授業の文と声（ido.json・koe/ido/・口の形 koe_ido.json）も読む。文の4つ目＝話す人（WHO）
    if (o.ido) { var q = Object.assign({}, o); delete q.ido; return Promise.all([load(q), o.koe ? 0 : load(Object.assign({}, q, { set: 'ido' }))]); }
    var set = o.set || 'shu'; if (GO[set]) return GO[set]; var u = function (n) { return fetch(o.dir + n + (o.v || '')).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r; }); }, in1 = function (n) { return new Blob([Uint8Array.from(atob(n), function (c) { return c.charCodeAt(0); })], { type: 'audio/mpeg' }); };
    var p = (o.koe ? Promise.resolve(o.koe) : Promise.race([u(set + '.json').then(function (r) { return r.json(); }), new Promise(function (_, ng) { setTimeout(function () { ng(new Error(set + '.json おそい')); }, 10000); })]))   /* 10秒 届かなければ やめて もどる（始まる前で止まらない） */.then(function (a) {
      a.say.forEach(function (x) { SAY[x[0]] = x[1].replace('{maou}', a.maou ? a.maou[0] : '').replace(/ ([×＋＝]) /g, '\u00a0$1\u00a0');   /* 式は 行の途中で切らない */
        if (x[3]) WHO[x[0]] = x[3]; }); var l = a.say.map(function (x) { return [set + '/' + x[0], x[0]]; }); if (set === 'shu') for (var i = 1; i < 10; i++) l.push(['n' + i, 'n' + i]);
      if (a.kuchi || set === 'ido') Promise.resolve(a.kuchi || u('koe_ido.json').then(function (r) { return r.json(); })).then(function (k) { for (var i in k) KUCHI[i] = k[i].m; }).catch(function (e) { console.error(e); });
      l.forEach(function (x) { (a.mp3 ? Promise.resolve(in1(a.mp3[x[1]])) : u('koe/' + x[0] + '.mp3').then(function (r) { return r.blob(); }).then(function (b) { return new Blob([b], { type: 'audio/mpeg' }); })).then(function (b) { AU[x[1]] = URL.createObjectURL(b); if (ON) ON(x[1]); }).catch(function (e) { console.error(e); }); });
    }); GO[set] = p; p.catch(function () { delete GO[set]; }); return p;
  }
  // ボタンを出してすぐ（0.5秒）の さわりは受けない。前の画面の連打が、次の画面に届かないように（見た目は灰色にしない）
  function fresh() { var t = Date.now(); return function () { return Date.now() - t < (root.SGG == null ? 500 : root.SGG); }; }
  // 音の出ない、とても短い音。さわった すぐ後に1回鳴らしておくと、iPad でも あとから声を出せる
  var MU = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';

  function unlock(a) { a.src = MU; var p = a.play(); if (p && p.catch) p.catch(function () {}); }

  function play(o) {
    var box = o.box, R = o.rnd || Math.random, at = Math.max(0, Math.min(2, o.at || 0)), res = { at: at, clear: false, n: 0, ok: 0, w: [] }, au = o.au || new Audio(), dead = false, last = '', S = function (n) { if (o.sound) o.sound(n); }, seen = {}, stop = null, over, cur = 0, want = '';
    if (!o.au) unlock(au); ON = function (n) { if (n === want && !dead) say(n); };
    if (!document.getElementById('sgcss')) { var c = document.createElement('style'); c.id = 'sgcss'; c.textContent = CSS; document.head.appendChild(c); }
    box.innerHTML = '<div class="sg noruby novb noic"><div class="sgh"><button data-x>✕ やめる</button><div class="sgr"></div></div><div class="sgb"><div class="sge"></div><svg role="img" aria-label="アメと ふくろ"></svg></div><div class="sgs"><button data-r aria-label="もう1かい きく">🔊</button><span></span></div><div class="sgk"></div></div>';
    var W = box.firstChild, $ = function (q) { return W.querySelector(q); }, svg = $('.sgb>svg'), st = null, ends = new Promise(function (ok) { over = function () { if (dead) return; dead = true; ON = null; au.pause(); if (stop) stop(); root.removeEventListener('resize', fit); document.removeEventListener('visibilitychange', vis); W.remove(); ok(res); }; });
    function rg(a, b) { return a + Math.floor(R() * (b - a + 1)); }
    function vis() { if (document.hidden) au.pause(); }
    document.addEventListener('visibilitychange', vis);
    // 声。待たせない：さわれば、いつでも次へ進む（前の声は止まる）。字はいつも出す
    function say(no, quiet) { want = quiet ? '' : no; if (!quiet) { last = no; $('.sgs span').textContent = SAY[no] || ''; } if (!AU[no]) return; want = ''; au.src = AU[no]; var p = au.play(); if (p && p.catch) p.catch(function () {}); }
    $('[data-r]').addEventListener('click', function () { if (last) say(last); });
    // すこし見せて次へ。さわれば すぐ次へ。「やめる」を聞いている間は進まない
    function sleep(ms) { return new Promise(function (ok) { var t = 0, hurry = false, f = function (e) { if (t > 350 && !e.target.closest('.sgh,.sgy')) hurry = true; }; W.addEventListener('pointerup', f); var k = setInterval(function () { if (dead) return clearInterval(k); if ($('.sgy')) return; t += 50; if (t < (root.SGT || ms) && !hurry) return; clearInterval(k); W.removeEventListener('pointerup', f); ok(); }, 50); }); }
    function rec() { if (res.at > cur) return; res.at = cur + 1; if (cur === 2) res.clear = true; if (o.onStone) o.onStone(res.at); }   // 石が1つ終わった。正しく答えたらすぐ残す
    function road(n, lit) { return [1, 2, 3].map(function (k) { return '<b class="' + (k <= n ? 'dn' : k === n + 1 ? 'on' : '') + '">' + (k <= n ? '✓' : k) + '</b><i class="' + (k <= n ? 'dn' : '') + '"></i>'; }).join('') + mark(lit, o); }
    function card(h, cls) { var d = document.createElement('div'); d.className = 'sg0 ' + (cls || ''); d.innerHTML = h; W.appendChild(d); return d; }
    function pick(d) { var f = fresh(); return new Promise(function (ok) { d.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { if (f()) return; S('tap'); ok(b.dataset.g); }); }); }); }
    // やめる：1回きく。途中でも、終わった石は残る
    $('[data-x]').addEventListener('click', function () { if ($('.sgy') || res.clear) return; S('tap'); au.pause(); var d = card('<h2>つづきは あとに する？</h2>' + (o.one ? '' : '<div class="rd sgr">' + road(res.at) + '</div><p>できた ところは とっておくよ</p>') + '<div class="row"><button class="go" data-g="0">▶ つづける</button><button data-g="1">⏸️ あとで</button></div>', 'sgy'); pick(d).then(function (v) { d.remove(); if (v === '1') over(); }); });

    // ---- 問題 ---- a−b。a の一のくらいは1〜5、b はそれより大きい（かならず ふくろを1つ あける）
    function make() { var t, n, b, k, i = 0; do { t = rg(2, 4); n = rg(1, 5); b = rg(Math.max(3, n + 1), 9); k = t + '' + n + '-' + b; } while ((seen[k] || seen['z' + (t * 10 + n - b)] || 10 + n - b === b) && i++ < 40); seen[k] = seen['z' + (t * 10 + n - b)] = 1; return { t: t, o: n, b: b, z: t * 10 + n - b }; }
    function eq(q, op, z) { $('.sge').innerHTML = '<span class="t' + (op ? ' cx' : '') + '">' + q.t + (op ? '<em>' + (q.t - 1) + '</em>' : '') + '</span><span class="o">' + q.o + (op ? '<em>10</em>' : '') + '</span> − ' + q.b + ' ＝ <u>' + (z == null || z === '' ? '　' : z) + '</u>'; }

    // ---- 盤 ---- 縦と横で置き場所が変わる。置き場所はいつも st から決めるので、向きが変わっても並べ直すだけ
    var P = null, foods = [], bags = [];
    function fit() {
      var r = svg.getBoundingClientRect(); if (!st || !r.width || !r.height) return; var L = Math.min(r.width / 900, r.height / 460) > Math.min(r.width / 600, r.height / 640);   // 大きく出せる方
      P = L ? { w: 900, h: 460, b: function (i) { return [16 + i % 2 * 134, 30 + Math.floor(i / 2) * 142]; }, o: function (i) { return [320 + i % 5 * 54, 62 + (i < 5 ? 0 : 74 + Math.floor((i - 5) / 5) * 56)]; }, s: function (i) { return [638 + i % 5 * 54, 356 + Math.floor(i / 5) * 56]; }, m: [660, 36, 210], cap: [745, 312], edge: function (x) { return x > 592; } }
        : { w: 600, h: 640, b: function (i) { return [14 + i % 2 * 134, 24 + Math.floor(i / 2) * 142]; }, o: function (i) { return [332 + i % 5 * 56, 50 + (i < 5 ? 0 : 74 + Math.floor((i - 5) / 5) * 56)]; }, s: function (i) { return [330 + i % 5 * 56, 478 + Math.floor(i / 5) * 58]; }, m: [40, 366, 230], cap: [440, 432], edge: function (x, y) { return y > 330; } };
      svg.setAttribute('viewBox', '0 0 ' + P.w + ' ' + P.h); draw();
    }
    root.addEventListener('resize', fit);
    // st＝{ q, op: ふくろを あけた, gv: わたした数, mode: 'give' | 'count' | '', cnt: 数えた数 }
    function board(q, mode) { $('.sgb').classList.remove('big'); st = { q: q, op: false, gv: 0, mode: mode, cnt: 0, on: null }; foods = []; bags = []; svg.innerHTML = ''; svg.z = mk('g', {}, svg); svg.sl = mk('g', {}, svg); svg.m = mk('g', {}, svg); svg.c = mk('g', { 'class': 'nt' }, svg); for (var i = 0; i < q.t; i++) { var b = bag(svg.c); b.i = i; b.kind = 'b'; bags.push(b); } for (i = 0; i < q.o; i++) food(i); eq(q); fit(); void svg.getBoundingClientRect().width; foods.concat(bags).forEach(function (e) { void getComputedStyle(e).transform; }); svg.c.removeAttribute('class'); }
    function food(i, from) { var c = candy(svg.c); c.i = i; c.kind = 'c'; c.tx = mk('text', { y: 10, 'font-size': 29, fill: '#fff', stroke: '#174a7c', 'stroke-width': 7, 'paint-order': 'stroke' }, c); foods.push(c); if (from) tr(c, from[0], from[1], .5); return c; }
    function draw() {
      if (!P || !st) return; svg.z.innerHTML = ''; svg.sl.innerHTML = ''; svg.m.innerHTML = ''; var L = P.w === 900;
      mk('path', { d: L ? 'M592 14V446' : 'M14 330H586', stroke: '#d7dee5', 'stroke-width': 4, 'stroke-dasharray': '2 12', 'stroke-linecap': 'round' }, svg.z); mk('rect', L ? { x: 604, y: 10, width: 288, height: 440, rx: 20, fill: '#fdeccb' } : { x: 10, y: 342, width: 580, height: 288, rx: 20, fill: '#fdeccb' }, svg.z);
      var g = mk('g', { transform: L ? 'translate(' + (P.m[0] + P.m[2]) + ' ' + P.m[1] + ') scale(-1 1)' : 'translate(' + P.m[0] + ' ' + P.m[1] + ')' }, svg.m), full = st.gv >= st.q.b; mk('image', { href: full ? o.mon.joy : o.mon.idle, width: P.m[2], height: P.m[2], 'class': full && st.mode === 'give' ? 'hop' : '' }, g);
      mk('text', { x: P.cap[0], y: P.cap[1], 'font-size': 32, fill: '#8a4300' }, svg.m, full ? st.q.b + 'こ たべた！' : st.gv ? 'あと ' + (st.q.b - st.gv) + 'こ' : st.q.b + 'こ ちょうだい'); for (var k = st.gv; k < st.q.b; k++) { var p = P.s(k); mk('circle', { cx: p[0], cy: p[1], r: 21, fill: '#fff', stroke: '#c39a5b', 'stroke-width': 3, 'stroke-dasharray': '6 5' }, svg.sl); }
      place();
    }
    function place() {
      var k = 0; foods.forEach(function (c) { if (c === st.on) return; var p = c.g != null ? P.s(c.g) : P.o(c.i); tr(c, p[0], p[1]); c.style.opacity = c.g != null ? .55 : 1; if (c.g == null) k++; });
      bags.forEach(function (b) { if (b === st.on || b.gone) return; var p = P.b(b.i); tr(b, p[0], p[1]); b.h.setAttribute('class', st.mode === 'give' && !st.op && !k && b === top() ? 'wig' : ''); });
    }
    function top() { var l = bags.filter(function (b) { return !b.gone; }); return l[l.length - 1]; }
    function left() { return foods.filter(function (c) { return c.g == null; }); }
    // さわる：ゆびで はこぶ、または ちょんと さわる（どちらでも同じ）。ばらのアメは わたす、ふくろは さわると開く
    // さわった物は、盤の上の場所で決める（アメは いちばん近い1つ）。さわっている間に絵の順番を入れかえると、iPad で指が切れるので しない
    var F = null;
    function xy(ev) { var m = svg.getScreenCTM().inverse(); return [ev.clientX * m.a + m.e, ev.clientY * m.d + m.f]; }
    function hit(p) { var best = null, bd = 38 * 38; foods.forEach(function (c) { if (c.g != null || c.cn) return; var q = P.o(c.i), d = Math.pow(q[0] - p[0], 2) + Math.pow(q[1] - p[1], 2); if (d < bd) { bd = d; best = c; } }); if (!best) bags.forEach(function (b) { var q = P.b(b.i); if (!b.gone && !b.cn && p[0] > q[0] - 4 && p[0] < q[0] + 128 && p[1] > q[1] - 4 && p[1] < q[1] + 132) best = b; }); return best; }
    svg.addEventListener('pointerdown', function (ev) { if (!st || F || (!st.mode && !st.tap)) return; ev.preventDefault(); var p = xy(ev), e = hit(p); if (!e) return; if (!st.mode) { st.mode = 'give'; st.tap(); st.tap = null; } try { svg.setPointerCapture(ev.pointerId); } catch (x) {} var q = e.kind === 'b' ? P.b(e.i) : P.o(e.i); F = { e: e, id: ev.pointerId, p: p, d: [q[0] - p[0], q[1] - p[1]], far: false }; st.on = st.mode === 'count' ? null : e; if (st.mode === 'count') count(e); });
    svg.addEventListener('pointermove', function (ev) { if (!F || ev.pointerId !== F.id || !st) return; var p = xy(ev), c; if (st.mode === 'count') { if ((c = hit(p))) count(c); return; } if (st.mode !== 'give') return; if (!F.far && Math.abs(p[0] - F.p[0]) + Math.abs(p[1] - F.p[1]) < 14) return; F.far = true; F.e.classList.add('drag'); tr(F.e, p[0] + F.d[0], p[1] + F.d[1], 1.12); });
    function up(ev) {
      if (!F || ev.pointerId !== F.id) return; var p = xy(ev), e = F.e, was = F.p, far = F.far; F = null; e.classList.remove('drag'); if (!st) return; st.on = null; if (ev.type === 'pointercancel') return place();
      if (st.mode !== 'give') return place();
      if (e.kind === 'c') { if (far && !P.edge(p[0], p[1]) && Math.abs(p[0] - was[0]) + Math.abs(p[1] - was[1]) > 40) return place(); give(e); }
      else if (far && P.edge(p[0], p[1])) { place(); S('no'); say('w1'); } else if (far && Math.abs(p[0] - was[0]) + Math.abs(p[1] - was[1]) > 60) place(); else open(e);
    }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    function give(c) { if (st.gv >= st.q.b) return place(); c.g = st.gv++; S('put'); draw(); if (st.gv >= st.q.b) { st.mode = ''; draw(); var f = st.done; setTimeout(function () { if (!dead && f) f(); }, 500); return void bounce(); } if (!st.op && !left().length) say('r' + (st.q.b - st.gv)); else say('n' + st.gv, true); }
    function bounce() { var i = svg.m.querySelector('image'); if (i) i.setAttribute('class', 'hop'); }
    function open(b) {
      if (st.op) { place(); return say('w2'); } if (left().length) { place(); left().forEach(function (c) { c.classList.add('lk'); setTimeout(function () { c.classList.remove('lk'); }, 1300); }); return say('w3'); } st.op = true; b.gone = true; var p = P.b(b.i); b.style.display = 'none'; S('get'); for (var k = 0; k < 10; k++) food(5 + k, [p[0] + 62, p[1] + 60]).classList.add('fly'); eq(st.q, true); say('o1');
      void svg.getBoundingClientRect(); requestAnimationFrame(function () { if (!dead) draw(); }); setTimeout(function () { foods.forEach(function (c) { c.classList.remove('fly'); }); }, 700);
    }
    // のこりを自分で さわって数える。ふくろは10こ。さわった順に、そこまでの数が出る
    // ふくろは どれか1つ さわれば 10・20・30 と全部に付く。ばらは、なぞって数えてもよい
    function count(e) { if (st.mode !== 'count' || e.cn) return; if (e.kind === 'b') bags.forEach(function (b) { if (b.gone || b.cn) return; st.cnt += 10; b.cn = mk('text', { x: 62, y: 60, 'font-size': 46, fill: '#e0195a', stroke: '#fff', 'stroke-width': 9, 'paint-order': 'stroke' }, b, st.cnt); }); else { st.cnt++; e.cn = 1; e.tx.textContent = st.cnt; } S('tap'); if (st.cnt < 10) say('n' + st.cnt, true); place(); if (st.cnt >= st.q.z) { st.mode = ''; var f = st.done; setTimeout(function () { if (!dead && f) f(); }, 350); } }
    // 残りを わたし終わるまで／数え終わるまで
    function act(mode) { return new Promise(function (ok) { st.mode = mode; st.done = ok; draw(); }); }

    // ---- 答え ---- 4つから。よくある まちがい（十のくらいを へらし忘れ・一のくらいを さかさに引く）をまぜる
    // 小さい順にならべる。正しい答えが何番目に来るかは毎回かえる（いつも同じ所だと、考えずに押せてしまう）
    function four(q) { var z = q.z, k = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3][rg(0, 9)], u = [q.t * 10 + q.b - q.o, z + 10, z + 1, z + 2, z + 3], d = [z - 10, z - 1, z - 2, z - 3]; function f(l, n) { return l.filter(function (x, i) { return x > 0 && l.indexOf(x) === i; }).slice(0, n); } return f(d, k).concat([z], f(u, 3 - k)).sort(function (a, b) { return a - b; }); }
    function keys(q, extra) { var f = fresh(); return new Promise(function (ok) { $('.sgk').innerHTML = four(q).map(function (n) { return '<button class="a" data-n="' + n + '">' + n + '</button>'; }).join('') + (extra ? '<button data-n="m">✋ うごかして みる</button>' : ''); $('.sgk').querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { if (f()) return; S('tap'); if (st) st.tap = null; ok(b.dataset.n === 'm' ? 'm' : +b.dataset.n); }); }); if (extra) st.tap = function () { ok('m'); }; }); }
    function pad(q) { var f = fresh(); return new Promise(function (ok) { var s = ''; $('.sgk').innerHTML = '<div class="sgp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-n="b" aria-label="けす">⌫</button><button class="go ok" data-n="k">できた</button></div>'; $('.sgp').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || f()) return; var n = b.dataset.n; S('tap'); if (n === 'k') { if (s) ok(+s); return; } s = n === 'b' ? s.slice(0, -1) : (s + n).replace(/^0/, '').slice(0, 2); eq(q, false, s); }); }); }
    function none() { $('.sgk').innerHTML = ''; }
    async function good(q, no, fin) { if (fin) rec(); none(); eq(q, st && st.op, q.z); S('get'); say(no || 'y1'); await sleep(1500); }
    // まちがえた時・「うごかして みる」の時：自分で わたして、自分で数える。答えを言わない
    async function hands(q, no) { none(); if (!st || st.q !== q) board(q, 'give'); if (st.gv < q.b) { if (!st.gv) say(no); await act('give'); } say('m2'); await act('count'); eq(q, true, q.z); S('get'); say('m3'); await sleep(1900); }

    // ①さわって 気づく。わたし終わったら、のこりを4つから
    async function s1() { var q = make(), w = 0; none(); board(q, 'give'); $('.sge').classList.add('hid'); say('g' + q.b); await act('give'); $('.sge').classList.remove('hid'); say('e1'); for (;;) { var v = await keys(q); if (v === q.z) break; w++; res.w.push([q.t * 10 + q.o, q.b, v]); none(); S('no'); say('m2'); await act('count'); eq(q, true, q.z); say('m3'); await sleep(1900); res.n++; return; } res.n++; if (!w) res.ok++; await good(q, 'y1', true); }
    // ②先に答えてよい。まちがえたら うごかす。2問（まちがえた分は1問ふえる。多くて3問）
    async function s2() { for (var k = 0, n = 0; k < 2 && n < 3; n++) { var q = make(); board(q, ''); say('q2'); var v = await keys(q, true); res.n++; if (v === q.z) { k++; res.ok++; await good(q, 'y1', k === 2); continue; } if (v === 'm') { k++; await hands(q, 'g' + q.b); continue; } res.w.push([q.t * 10 + q.o, q.b, v]); S('no'); await hands(q, 'm1'); } }
    // ③数字だけ。1人で2問できたら おわり。できなくなったら（3回まちがえたら）、つづきは とっておく
    async function s3() { for (var k = 0, n = 0; k < 2 && n - k < 3; n++) { var q = make(); st = null; $('.sgb').classList.add('big'); eq(q); say('q3'); var v = await pad(q); res.n++; if (v === q.z) { k++; res.ok++; await good(q, k === 2 ? 'y2' : 'y1', k === 2); continue; } res.w.push([q.t * 10 + q.o, q.b, v]); S('no'); await hands(q, 'm1'); } return k >= 2; }

    async function run() {
      var ld = load(o), d, g; ld.catch(function () {});
      // one＝石を1つだけ（宝の番人 bannin.js から）。始める前と終わりの札は、番人の場面が受けもつ
      if (o.one) { await ld; cur = at; $('.sgh .sgr').innerHTML = o.goal ? '<span class="gl">🍬 ➡ ' + o.goal + ' ➡<img src="' + o.foeimg + '" alt=""></span>' : road(at); var y = await [s1, s2, s3][at](); if (dead) return; if (y !== false) rec(); else res.stop = true; return over(); }
      // 始める前：もらえる わざを、動く絵で見せる。残りの石の数も
      d = card('<h2>' + (at ? 'つづきから！ あと ' + (3 - at) + 'つ' : 'しゅぎょうで わざを もらおう！') + '</h2><div class="mv"></div><p>' + tama(o) + ' 10れんぱつ</p><div class="rd sgr">' + road(at) + '</div><p class="t">' + (at ? 'あと ' + (3 - at) + 'つで もらえるよ（1つ 1ぷんくらい）' : '3つ クリアで もらえるよ（1つ 1ぷんくらい）') + '</p><div class="row"><button class="go" data-g="1">▶ ' + (at ? 'つづける' : 'はじめる') + '</button><button data-g="0">あとで</button></div><small>こえ VOICEVOX:九州そら</small>', 'in'); stop = waza(d.querySelector('.mv'), o, true); say(at ? 'i2' : 'i1');
      g = await pick(d); stop(); d.remove(); if (g === '0') return over(); await ld;
      for (var k = at; k < 3; k++) {
        cur = k; $('.sgh .sgr').innerHTML = road(k); var r = await [s1, s2, s3][k](); if (dead) return;
        if (r === false) { d = card('<h2>きょうは ここまで</h2><div class="rd sgr">' + road(res.at) + '</div><p>つづきは とっておくね</p><div class="row"><button class="go" data-g="0">おわる</button></div>'); say('z1'); await pick(d); return over(); }
        rec(); if (k === 2) break; S('win'); none();
        d = card('<img class="j" src="' + o.mon.joy + '" alt=""><h2>' + (k + 1) + 'つめ クリア！</h2><div class="rd sgr">' + road(k + 1) + '</div><p>あと ' + (2 - k) + 'つで ' + tama(o) + ' 10れんぱつ</p><div class="row"><button class="go" data-g="1">▶ つづける</button><button data-g="0">⏸️ つづきは あとで</button></div>'); say('c' + (k + 1)); g = await pick(d); d.remove(); if (g === '0') return over();
      }
      d = card('<h2>わざを おぼえた！</h2><div class="mv"></div><p>' + tama(o) + ' 10れんぱつ</p><div class="rd sgr">' + road(3, true) + '</div><div class="row"><button class="go" data-g="0">おわる</button><button data-g="2">💥 もう1かい うつ</button></div>'); say('p1');
      for (;;) { var mv = d.querySelector('.mv'); mv.innerHTML = ''; stop = waza(mv, o, false); g = await pick(d); stop(); if (g === '0') return over(); }
    }
    root.SG_ = { q: function () { return st && st.q; }, st: function () { return st; } };   // 点検用
    run().catch(function (e) { console.error(e); over(); });
    return ends;
  }
  // 録音の声を部品に入れる。リモコンの「消す」と音量が効くように、ゲームの中では Sound.koeUse を通す
  function oto(el, u) { if (root.Sound && root.Sound.koeUse) root.Sound.koeUse(el, function () { return u; }); else el.src = u; }
  root.Shugyou = { play: play, load: load, mark: mark, waza: waza, unlock: unlock, kit: { oto: oto, who: WHO, kuchi: KUCHI, mk: mk, tr: tr, candy: candy, bag: bag, say: SAY, au: AU, css: CSS, fresh: fresh, fx: fx, tama: tama, ball: ball, reel: reel, baria: baria, on: function (f) { ON = f; } } };
})(window);
