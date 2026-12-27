// はかって キッチン：注文どおりに 入れる・のせる・焼く・切る で ケーキを3つ作る。かさ・重さ・時間・分数の練習。注文は cook_core.js
(function (root) {
  'use strict';
  var ST = { pour: -9, weigh: -3, bake: 3, cut: 9 }, ICE = ['#ffb3cd', '#fff0b8', '#b98a63'], TOPS = ['いちご', '星《ほし》のクッキー', 'ろうそく', 'チョコ'], WHO = ['ice', 'grass', 'ghost'];
  // 面（お店）：板 l＝[厚さ, 高さ, 色, 半径の割合]（色 0 は 1つ目・2つ目・3つ目で変わる ice）、h 上の高さ、tops のせる物、wall 部屋の色、pour 入れる物の色、one 数える物
  var SHOP = [
    { l: [[0.45, 0.225, '#f3c983', 0.98], [0.12, 0.51, '#fff6e6', 1.005], [0.42, 0.78, '#f3c983', 0.98], [0.2, 1.09, 0, 1]], ice: ICE, h: 1.18, tops: TOPS, mesh: ['top0', 'top1', 'top2', 'top3'], big: 1, one: 'berry', oneS: 0.62 },
    { l: [[0.24, 0.12, '#eebd78', 1], [0.06, 0.27, '#e2512f', 0.9], [0.06, 0.32, 0, 0.84]], ice: ['#ffe08a', '#ffcf6b', '#fff0c0'], h: 0.35, tops: ['サラミ', 'バジル', 'コーン', 'ピーマン'], mesh: ['salami', 'basil', 'corn', 'piman'], big: 1.25, one: 'salami', oneS: 1.05, wall: ['#ffe3c4', '#e2694a'], pour: ['#e8492f', '#ff8a6a'] },
    { l: [[0.24, 0.12, '#e6a352', 1], [0.05, 0.265, '#fff0c9', 0.95], [0.24, 0.41, '#e6a352', 1], [0.05, 0.555, '#fff0c9', 0.95], [0.24, 0.7, '#e6a352', 1], [0.06, 0.85, 0, 0.78]], ice: ['#c9742e', '#ff9fc0', '#fff3cf'], h: 0.88, tops: ['バター', 'ブルーベリー', 'バナナ', 'いちご'], mesh: ['butter', 'blueberry', 'banana', 'top0'], big: 1.1, one: 'blueberry', oneS: 1.05, wall: ['#fff3b8', '#f0b13e'] },
    { l: [[0.34, 0.17, '#d99a55', 1], [0.1, 0.39, 0, 0.86]], ice: ['#ffc4dc', '#bfe8ff', '#fff3c4'], h: 0.44, tops: ['チョコ', 'マシュマロ', 'ナッツ', 'いちご'], mesh: ['choco', 'marsh', 'nuts', 'top0'], big: 1.25, one: 'marsh', oneS: 1.35, wall: ['#d5f3e6', '#57b894'] }
  ];
  root.Mini.add('cook', async function (X) {
    var T3 = X.T3, C = root.CookCore, F = X.F, a = await Promise.all([X.load('cook')].concat(WHO.map(function (n) { return X.load('../race/m/' + n + '.glb'); }))), P = a[0], art = X.opt.art || {}, sc = X.scene, cam = X.cam;
    var S = X.team({}), Gs = {}, team = null, oi = 0, mode = 'menu', G = C.make(S.lv), t = 0, who = 0, own = [], o = null, val = 0, hist = [], busy = false;
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function keep(q) { own.push(q); return q; }
    function lvl() { return X.lv(S, who); } function low() { return /[ka]/.test(lvl()); }
    function mat(c, opt) { return keep(new T3.MeshLambertMaterial(Object.assign({ color: c }, opt || {}))); }

    // ---- 台所 ----
    X.sky('#ffe9c2', '#ffe9c2'); sc.fog = null; var room = X.mesh(P.room), MI = 0, H = SHOP[0], MP = P; sc.add(room); function W(s) { return C.word(s, MI); }
    var pics = await Promise.all([X.pic(art.idle, 3.4), X.pic(art.joy || art.idle, 3.4)]), kid = at(new T3.Group(), -5.9, -0.1, -1.9), joy = 0; pics.forEach(function (p) { if (p) kid.add(p); }); sc.add(kid);
    var fans = WHO.map(function (n, i) { var h = new T3.Group(), g = new T3.Group(), b = new T3.Box3(), l = a[1 + i]; Object.keys(l).forEach(function (k) { g.add(X.mesh(l[k])); }); b.setFromObject(g); var s = 2.1 / Math.max(0.1, b.max.y - b.min.y); g.scale.setScalar(s); g.position.y = -b.min.y * s; h.add(g); sc.add(h); return h; });
    // 入れる：計量カップ（目もりは dL ごと。数字は 1L の所だけ）
    var jug = at(new T3.Group(), ST.pour, 0, 0.4), glass = X.mesh(P.jug, mat('#dff4ff', { transparent: true, opacity: 0.28, depthWrite: false })), milkM = mat('#ffffff'), milk = new T3.Mesh(keep(new T3.CylinderGeometry(1.2, 1.2, 1, 20)), milkM), top = new T3.Mesh(keep(new T3.CylinderGeometry(1.2, 1.2, 0.03, 20)), mat('#e8f1fb')), ticks = new T3.Group(), level = 0; glass.renderOrder = 3; jug.add(X.mesh(P.jugrim), milk, top, ticks, glass); sc.add(jug);
    var carton = at(X.mesh(P.milk), ST.pour - 2.4, 0, 0.2, 0.3), tilt = 0; sc.add(carton);
    var tickM = keep(new T3.MeshBasicMaterial({ color: '#2b4a7a' })), tickG = keep(new T3.BoxGeometry(1, 0.05, 0.04));
    function text(s, size, col, bg) { var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 128; if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 256, 128); } x.font = '900 ' + size + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, 128, 68); var tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; return tx; }
    var TX = {}, planeG = keep(new T3.PlaneGeometry(1, 0.5)); function label(s, size, col, bg) { var k = [s, size, col, bg].join(); if (!TX[k]) TX[k] = keep(new T3.MeshBasicMaterial({ map: keep(text(s, size, col, bg)), transparent: !bg, depthWrite: !!bg })); return new T3.Mesh(planeG, TX[k]); }
    function marks(n) { while (ticks.children.length) ticks.remove(ticks.children[0]); for (var i = 1; i <= n; i++) { var w = i % 10 === 0 ? 1.5 : i % 5 === 0 ? 1.05 : 0.6, m = new T3.Mesh(tickG, tickM); m.scale.x = w; m.position.set(-0.9 + w / 2, 0.16 + i * 3.7 / n, 1.31); ticks.add(m); if (n > 10 && i % 10 === 0) { var l = label(i / 10 + 'L', 88, '#2b4a7a'); l.position.set(0.95, 0.16 + i * 3.7 / n - 0.02, 1.33); ticks.add(l); } } }
    // のせる：はかり
    var scale = at(X.mesh(P.scale), ST.weigh, 0, 0.3), pile = at(new T3.Group(), ST.weigh, 1.54, 0.3), tokM = {}, needle = at(X.mesh(P.needle), 0, 0.52, 1.2), heavy = 0; scale.add(needle); sc.add(scale, pile);
    var TOK = { 1: ['#ff8a9a', 0.5], 10: ['#ffa94d', 0.64], 50: ['#69db9c', 0.62], 100: ['#74a8ff', 0.8], 500: ['#b197fc', 0.98], 1000: ['#ff7fa8', 1.16] };
    function token(v, tag) { var d = TOK[v], g = new T3.Group(); if (v === 1 && low()) { g.add(at(X.mesh(MP[H.one]), 0, 0, 0, 0, H.oneS)); return [g, 0.62]; } var m = X.mesh(P.token, tokM[v] || (tokM[v] = mat(d[0], { vertexColors: true }))); m.scale.setScalar(d[1]); g.add(m); var l = label(tag, tag.length > 3 ? 70 : 88, '#2b2340'); l.scale.setScalar(d[1] * 1.05); l.position.set(0, d[1] * 0.5, d[1] * 0.51); g.add(l); return [g, d[1]]; }
    // 重い順に、左から柱に積む（数えやすいように 1本は5こまで）
    function stack() {
      while (pile.children.length) pile.remove(pile.children[0]); var x = 0, y = 0, l = []; o.tools.forEach(function (q) { var n = hist.filter(function (v) { return v === q[1]; }).length, tag = low() || lvl() === 'b' ? String(q[1]) : q[0]; for (var i = 0; i < n; i += 5) { var w = 0; for (var j = i; j < Math.min(n, i + 5); j++) { var k = token(q[1], tag); w = k[1]; k[0].position.set(x + w / 2, (j - i) * w * (w === 0.62 && low() ? 0.9 : 1), 0); pile.add(k[0]); l.push(k[0]); y = Math.max(y, k[0].position.y + w); } x += w + 0.06; } }); var s = Math.min(1, 4.7 / Math.max(0.1, x), (X.h < 480 ? 2.2 : 2.9) / Math.max(0.1, y)); l.forEach(function (g) { g.position.x -= x / 2; }); pile.scale.setScalar(s);
    }
    // 焼く：時計とタイマー
    var clock = at(new T3.Group(), ST.bake - 2.25, 0, 0.2), oven = at(new T3.Group(), ST.bake + 1.75, 0, -0.5), glowM = keep(new T3.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0 })), glow = X.mesh(P.glow, glowM), h1 = X.mesh(P.hand), h2 = X.mesh(P.hand, mat('#e8483f')), hands = [h1, h2].map(function (h, i) { var g = new T3.Group(); h.scale.set(i ? 0.11 : 0.19, i ? 1.42 : 0.92, 0.6); g.add(h); g.position.set(0, 2.05, 0.88 + i * 0.06); return g; }), shown = 0; oven.add(X.mesh(P.oven), glow); clock.add(X.mesh(P.clock), hands[0], hands[1]); sc.add(oven, clock);
    (function () { var c = document.createElement('canvas'), x = c.getContext('2d'), i, q; c.width = c.height = 512; x.fillStyle = '#fffdf6'; x.beginPath(); x.arc(256, 256, 254, 0, 7); x.fill(); x.strokeStyle = '#3a3f5c'; for (i = 0; i < 60; i++) { q = i * Math.PI / 30; x.lineWidth = i % 5 ? 3 : 8; x.beginPath(); x.moveTo(256 + Math.sin(q) * 246, 256 - Math.cos(q) * 246); x.lineTo(256 + Math.sin(q) * (i % 5 ? 232 : 220), 256 - Math.cos(q) * (i % 5 ? 232 : 220)); x.stroke(); } x.font = '900 62px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2b2340'; for (i = 1; i < 13; i++) { q = i * Math.PI / 6; x.fillText(i, 256 + Math.sin(q) * 182, 260 - Math.cos(q) * 182); } var tx = keep(new T3.CanvasTexture(c)); tx.colorSpace = T3.SRGBColorSpace; tx.anisotropy = 4; var m = new T3.Mesh(keep(new T3.CircleGeometry(1.66, 40)), keep(new T3.MeshBasicMaterial({ map: tx }))); m.position.set(0, 2.05, 0.80); clock.add(m); })();
    var timer = null; function setTimer(v) { if (timer) oven.remove(timer); timer = null; if (o && o.set) return; timer = label(v ? G.span(v).replace(/《[^》]*》/g, '') : '0分', v >= 60 ? 50 : 74, '#7dffb0', '#23263a'); timer.scale.set(2.2, 1.9, 1); timer.position.set(0, 3.22, 0.98); oven.add(timer); }
    // 切る：ケーキ。n等分のくさびを作る（切り口はスポンジの色）
    var board = at(X.mesh(P.board), ST.cut, 0, 0.3), cakeB = at(new T3.Group(), ST.cut - 1.7, 0.2, 0.3), dish = at(new T3.Group(), ST.cut + 1.95, 0, 0.5), knife = at(X.mesh(P.knife), ST.cut - 1.7, 1.6, 0.3), cutN = 1, cutM = 0, geoC = {}; dish.add(X.mesh(P.dish)); sc.add(board, cakeB, dish, knife); board.scale.set(1.0, 1, 1.05); board.position.x = ST.cut - 1.7;
    var CM = {}; function cm(c) { return CM[c] || (CM[c] = mat(c)); }
    function wedge(n, r, h) { var k = [n, r, h].join(); return geoC[k] || (geoC[k] = keep(new T3.CylinderGeometry(r, r, h, Math.max(3, Math.round(36 / n)), 1, false, 0, Math.PI * 2 / n))); }
    function sideG(r, h) { var k = 's' + r + h; return geoC[k] || (geoC[k] = keep(new T3.PlaneGeometry(r, h))); }
    function slice(n, c, r) { var g = new T3.Group(), l = H.l; l.forEach(function (q) { var col = cm(q[2] || H.ice[c]), m = new T3.Mesh(wedge(n, r * q[3], q[0]), col); m.position.y = q[1]; g.add(m); if (n > 1) [0, 1].forEach(function (e) { var f = new T3.Mesh(sideG(r * q[3], q[0]), col), an = e ? Math.PI * 2 / n : 0; f.position.set(Math.sin(an) * r * q[3] * 0.5, q[1], Math.cos(an) * r * q[3] * 0.5); f.rotation.y = an + (e ? Math.PI / 2 : -Math.PI / 2); g.add(f); }); }); return g; }
    function cut() {
      [cakeB, dish].forEach(function (g, d) { while (g.children.length > d) g.remove(g.children[g.children.length - 1]); }); var c = o ? o.cake : 0, i, s, q;
      for (i = 0; i < cutN; i++) { var on = i < cutM; s = slice(cutN, c, on ? 1.18 : 1.5); q = (i + 0.5) * Math.PI * 2 / cutN; if (cutN > 1 && !on) s.position.set(Math.sin(q) * 0.07, 0, Math.cos(q) * 0.07); s.rotation.y = i * Math.PI * 2 / cutN; if (on) { s.children.forEach(function (m) { }); s.position.set(cutN > 1 ? Math.sin(q) * 0.05 : 0, 0.15, cutN > 1 ? Math.cos(q) * 0.05 : 0); dish.add(s); } else { s.children.forEach(function () { }); var w = new T3.Group(); w.add(s); cakeB.add(w); } }
    }
    // できあがったケーキ（奥の台にならべる）
    var done3 = [], stands = [0, 1, 2].map(function (i) { return at(X.mesh(P.stand), 0, 0, 0); }); stands.forEach(function (s) { s.visible = false; sc.add(s); });
    function finished(c, tp) { var g = new T3.Group(); g.add(slice(1, c, 1.5)); for (var i = 0; i < 6; i++) { var q = i * Math.PI / 3; g.add(at(X.mesh(MP[H.mesh[tp]]), Math.sin(q) * 0.94, H.h, Math.cos(q) * 0.94, q, H.big)); } g.add(at(X.mesh(MP[H.mesh[tp]]), 0, H.h, 0, 0, H.big * 1.3)); return g; }

    // ---- 面（お店）：作る物・のせる物・部屋の色 ----
    var yu = X.yuka(6, { row: 1, deep: 1.4 }); sc.add(yu);   // 台の手前に 書いた「すること」
    async function men(m, i) {
      var no = X.menNo = (X.menNo || 0) + 1, q = i ? await X.load('men') : {}, D = root.Men; if (no !== X.menNo) return new Promise(function () {}); MI = i; H = SHOP[i]; MP = Object.assign({}, q, P); D.tint(X, room, H.wall && { brown: H.wall[0], red: H.wall[1], green: H.wall[1] }); D.tint(X, carton, H.pour && { blue: H.pour[0], green: H.pour[0], red: H.pour[0] }); milkM.color.set(H.pour ? H.pour[0] : '#ffffff'); top.material.color.set(H.pour ? H.pour[1] : '#e8f1fb'); X.sky(H.wall ? H.wall[0] : '#ffe9c2', H.wall ? H.wall[0] : '#ffe9c2'); G = C.make(S.lv, null, MI);
    }

    // ---- カメラ ----
    var cx = 0, zoom = 0; function camera(dt) {
      var show = mode === 'menu' || mode === 'party', tn = Math.tan(17 * Math.PI / 180), tall = cam.aspect < 0.9, low = X.h < 480, x = show ? 0 : o ? ST[o.t] : 0, hh = show ? (tall ? 5.4 : 4.4) : low ? 3.5 : 4.0, d = Math.max(hh / tn, (show ? (tall ? 5.6 : 7.6) : o && o.t === 'bake' ? 4.5 : 3.9) / (tn * cam.aspect)), k = X.still ? 1 : 1 - Math.exp(-dt * 5); if (!zoom) { zoom = d; cx = x; } cx += (x - cx) * k; zoom += (d - zoom) * k;
      var y = show ? 2.6 : low ? 1.55 : 2.3; cam.fov = 34; cam.updateProjectionMatrix(); yu.put(cx, 0.06, 2); yu.visible = !!o && !show; cam.position.set(cx + (mode === 'menu' && !X.still ? Math.sin(t * 0.4) * 0.8 : 0), y + zoom * 0.17, zoom); cam.lookAt(cx, y, 0);
    }
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); var k = X.still ? 1 : 1 - Math.exp(-dt * 7);
      level += ((o && o.t === 'pour' ? val : 0) - level) * k; var n = o && o.t === 'pour' ? o.max : 20, h = Math.max(0.001, level * 3.7 / n); milk.scale.y = h; milk.position.y = 0.16 + h / 2; top.position.y = 0.17 + h; milk.visible = top.visible = level > 0.05; tilt = Math.max(0, tilt - dt); var ti = Math.min(1, tilt * 4); carton.rotation.z = -ti * 1.5; carton.position.set(ST.pour - 2.4 + ti * 0.75, ti * 4.1, 0.2 + ti * 0.2); if (tilt > 0.1) X.dot(ST.pour - 0.35 + Math.random() * 0.2, 4.6, 0.45, 0, -4, 0, 0.17, H.pour ? H.pour[0] : '#ffffff', 0.5, 10);
      var want = o && o.t === 'bake' ? o.set ? val : o.now + (mode === 'yes' ? val : 0) : 0; shown += (want - shown) * k; if (Math.abs(want - shown) < 0.3) shown = want; hands[1].rotation.z = -(shown % 60) / 60 * Math.PI * 2; hands[0].rotation.z = -shown / 720 * Math.PI * 2; glowM.opacity += ((mode === 'yes' && o && o.t === 'bake' ? 0.95 : 0) - glowM.opacity) * k;
      knife.visible = !!(o && o.t === 'cut' && !o.pre && mode !== 'party'); knife.position.y = 1.7 + (chop > 0 ? -Math.sin(chop / 0.3 * Math.PI) * 1.2 : X.still ? 0 : Math.sin(t * 2) * 0.05); chop = Math.max(0, chop - dt);
      heavy += ((o && o.t === 'weigh' ? val / o.max : 0) - heavy) * k; needle.rotation.z = -heavy * Math.PI * 1.7; pile.position.y = 1.54 + press * -0.12; scale.position.y = 0; press = Math.max(0, press - dt * 4);
      var party = mode === 'party', bx = o ? ST[o.t] : 0, tall = cam.aspect < 0.9; kid.position.x += ((party ? (tall ? -3.6 : -5.6) : o ? bx - (tall ? 2.6 : o.t === 'bake' ? 5.0 : 4.0) : tall ? -3.4 : -5.6) - kid.position.x) * k; kid.position.y = -0.1 + (joy && !X.still ? Math.abs(Math.sin(t * 10)) * 0.5 : 0); kid.position.z = -1.9; if (pics[0]) pics[0].visible = !(joy && pics[1]); if (pics[1]) pics[1].visible = !!joy;
      fans.forEach(function (f, i) { var me = o && !party && mode !== 'menu', x = me ? bx + (tall ? 2.6 : o.t === 'bake' ? 4.8 : 4.0) : (i - 1) * (tall ? 2.5 : 3.4) + (tall ? 0.9 : 1); f.visible = !me || i === o.cake; f.position.set(x, -0.05 + (X.still ? 0 : Math.abs(Math.sin(t * (joy ? 9 : 2) + i)) * (joy ? 0.6 : 0.07)), -1.9); f.rotation.y = me ? -0.35 : 0; });
      [jug, carton, scale, pile, oven, clock, board, cakeB, dish].forEach(function (g) { g.visible = !party; }); stands.forEach(function (s, i) { s.visible = party; s.position.set((i - 1) * (tall ? 2.5 : 3.4) + (tall ? 0.6 : 1), 0, 0.9); s.scale.setScalar(tall ? 0.68 : 0.9); }); done3.forEach(function (g, i) { var s = tall ? 0.62 : 0.85; g.visible = party; g.position.set(stands[i].position.x, tall ? 0.68 : 0.9, 0.9); g.scale.setScalar(s); if (!X.still) g.rotation.y = t * 0.5; }); camera(dt);
    }
    var chop = 0, press = 0;

    // ---- 操作：ボタンで足す・1つもどす・できた ----
    function frac(s) { return F(s).replace(/\{(\d+)\/(\d+)\}/g, '<span class="ck-f" aria-label="$2分の$1"><i>$1</i><i>$2</i></span>').replace(/(\d+)\/(\d+)/g, '<span class="ck-f" aria-label="$2分の$1"><i>$1</i><i>$2</i></span>'); }
    function hud(say) {
      X.el.classList.toggle('ck-k', !!o && o.t === 'bake'); X.el.classList.toggle('ck-2', S.n !== '1'); X.heads(pts(), '★', o ? '<p>' + (o.cake + 1) + F(W('つ目《め》のケーキ')) + '</p>' : '').classList.add('ck-s');
      var g = X.$('.ck-g'); if (!g) { g = document.createElement('div'); g.className = 'ck-g'; g.setAttribute('role', 'status'); X.hud.appendChild(g); } g.style.visibility = o && say !== false ? '' : 'hidden'; g.innerHTML = o ? frac(o.say) : '';
    }
    function pad() {
      var b = X.$('.ck-b'), l; if (!b) { b = document.createElement('div'); b.className = 'ck-b'; X.hud.appendChild(b); b.addEventListener('click', function (e) { var q = e.target.closest('button'); if (!q || q.disabled) return; if (root.Sound) root.Sound.unlock(); act(q.dataset.v); }); } if (mode !== 'play') { b.innerHTML = ''; return; }
      l = o.t === 'cut' ? (o.pre ? [] : [['切《き》る数《かず》', 'n']]).concat([['1切《き》れ のせる', 'm']]) : o.tools.map(function (q) { return [q[0], q[1]]; });
      b.innerHTML = '<div>' + l.map(function (q) { return '<button data-v="' + q[1] + '"><b>＋</b>' + F(q[0]) + '</button>'; }).join('') + '<button class="ck-u" data-v="undo"' + (hist.length ? '' : ' disabled') + '>' + F('1つ もどす') + '</button></div><button class="go" data-v="ok">できた！</button>'; sel = Math.min(sel, l.length + 1); mark();
    }
    var sel = 0; function mark() { var l = X.hud.querySelectorAll('.ck-b button'); l.forEach(function (b, i) { b.classList.toggle('mi-cur', keyOn && i === sel); }); } var keyOn = false;
    function btn(k, on) { if (!on || mode !== 'play') return; var l = X.hud.querySelectorAll('.ck-b button'); if (!keyOn) { keyOn = true; return mark(); } if (k === 'l' || k === 'u') sel = Math.max(0, sel - 1); if (k === 'r' || k === 'd') sel = Math.min(l.length - 1, sel + 1); mark(); if (k === 'A' && l[sel] && !l[sel].disabled) act(l[sel].dataset.v); if (k === 'B' && hist.length) act('undo'); }
    function act(v) {
      if (mode !== 'play' || X.$('.mi-ov')) return; if (v === 'ok') return check(); if (v === 'undo') { var q = hist.pop(); if (q === 'n') { cutN--; } else if (q === 'm') cutM--; else val -= q; X.tone(300, 0.08, 0.08, 'triangle'); }
      else if (v === 'n') { if (cutM) return X.tip('先《さき》に 切《き》ってから のせるよ。「1つ もどす」で もどせるよ'); if (cutN >= 10) return X.tip('10こまで 切《き》れるよ'); cutN++; hist.push('n'); chop = 0.3; X.noise(0.08, 0.1, 1800); }
      else if (v === 'm') { if (cutN < 2) return X.tip(W('まず ケーキを 切《き》ろう')); if (cutM >= cutN) return X.tip('全部《ぜんぶ》 のせたよ'); cutM++; hist.push('m'); X.tone(520 + cutM * 40, 0.1, 0.1, 'triangle'); }
      else { v = +v; if (val + v > o.max || hist.length > 24) return X.tip('これ以上《いじょう》は ふやせないよ'); val += v; hist.push(v); if (o.t === 'pour') { tilt = 0.55; X.noise(0.35, 0.08, 700); } else if (o.t === 'weigh') { press = 1; X.tone(220 + Math.random() * 40, 0.09, 0.12, 'triangle', 130); } else X.tone(880, 0.05, 0.07, 'square'); }
      draw(); if (o.t === 'cut') X.tip(cutN > 1 ? cutN + 'こに ' + (o.pre ? '切《き》れていて、' : '切《き》って、') + cutM + 'こ のせた' : ''); else X.tip(''); pad();
    }
    function draw() { if (o.t === 'weigh') stack(); if (o.t === 'cut') cut(); if (o.t === 'bake') setTimer(o.set ? 0 : val); }
    function load() { val = 0; sel = 0; hist = []; cutN = o.pre || 1; cutM = 0; if (o.t === 'pour') marks(o.max); if (o.t === 'bake') { shown = o.now; } draw(); }

    // ---- 合っているか ----
    var log = [], first = true, miss = 0, tried = '', okay = null; function pts() { return Array.from({ length: +S.n }, function (_, i) { return X.stars(log, i); }); }
    function check() {
      if (!hist.length) return X.tip('まず ボタンを おしてみよう'); var j = G.judge(o, o.t === 'cut' ? cutN * 100 + cutM : val); if (o.t === 'cut' && !cutM) return X.tip(W('お皿《さら》に ケーキを のせよう'));
      if (j) { first = false; save(); var now = hist.join(); if (now !== tried) miss++; tried = now; X.snd('put'); var same = o.t === 'cut' ? j < 0 ? '注文《ちゅうもん》より 少《すく》ない' : '注文《ちゅうもん》より 多《おお》い' : o.set ? '時計《とけい》の針《はり》が ちがうよ' : o.t === 'bake' ? j < 0 ? '焼《や》く時間《じかん》が 短《みじか》いよ' : '焼《や》く時間《じかん》が 長《なが》いよ' : j < 0 ? 'まだ 足《た》りないよ' : '注文《ちゅうもん》より 多《おお》いよ'; if (low() && o.t === 'cut' && !o.half && cutN !== o.n) same = '切《き》った数《かず》が ちがうよ'; X.tip(F(same) + '<br>' + (miss > 2 ? '答《こた》え：' + frac(o.full) : miss > 1 ? 'ヒント：' + frac(o.hint) : 'もう一度《いちど》 やってみよう')); if (X.small) X.tell(same); return; }
      log.push({ q: X.mine({ full: o.full }, who), ok: first }); mode = 'yes'; joy = 1.6; X.tip(''); pad(); hud(); X.snd(first ? 'friend' : 'get'); X.burst(ST[o.t], 3, 1.6, first ? 36 : 14, 4); X.msg((o.t === 'bake' ? 'こんがり 焼《や》けた！' : 'ぴったり！') + '<small>' + frac(o.full) + '</small>', 'ok dg', 2.1); var f = okay; okay = null; X.later(f, 2200);
    }

    // ---- 1ゲーム：ケーキ3つ ----
    async function game() {
      var re = X.re, i, n; X.re = null; team = X.begin(S, re && re.st); n = team.n; log = X.log = re ? re.log : []; done3.forEach(function (g) { sc.remove(g); }); done3 = []; tops = []; Gs = re ? re.Gs : null; if (!Gs) { Gs = []; for (i = 0; i < n; i++) Gs.push(C.make(X.lv(S, i), null, MI).orders); } if (re) re.tops.forEach(function (tp, c) { cake(c, tp); }); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini ? 'mini' : 'field');
      for (i = re ? re.i : 0; i < 12; i++) {
        oi = i; who = (team.st + i + (n % 2 ? 0 : Math.floor(i / 4))) % n; G = C.make(X.lv(S, who), null, MI); o = Gs[who][i]; first = re && re.i === i ? re.first : true; miss = 0; tried = ''; mode = 'show'; save(); load(); if (n > 1) X.turn(who, 1.1); else if (i % 4 === 0) X.msg((o.cake + 1) + 'つ目《め》の 注文《ちゅうもん》！', 'ok dg', 1.1); hud(); pad(); await X.wait(700); mode = 'play'; pad(); if (X.small) X.later(X.read, 200); if (o.t === 'bake' && !o.set) X.tip(o.easy ? 'オーブンの タイマーを 合《あ》わせよう' : '時計《とけい》が 今《いま》の 時《じ》こくだよ。何分《なんぷん》 焼《や》くと いいかな'); else if (i < 4) X.tip(o.t === 'cut' ? (o.pre ? 'もう 切《き》れているよ。何切《なんき》れ のせる？' : '切《き》る数《かず》を 決《き》めてから のせよう') : ''); await new Promise(function (ok) { okay = ok; });
        if (i % 4 === 3) await decorate(o.cake);
      }
      await finish();
    }
    var tops = []; function save() { X.mark({ i: oi, first: first, st: team.st, Gs: Gs, tops: tops }); } function cake(c, tp) { var g = finished(c, tp); sc.add(g); done3.push(g); tops.push(tp); }
    // かざりは 好きな物を えらぶ（正解は無い）
    function decorate(c) { return new Promise(function (ok) { mode = 'show'; pad(); hud(false); var v = X.ov('<div class="mi-pn"><h2>かざりを えらぼう</h2><div class="ck-t">' + H.tops.map(function (n, i) { return '<button data-t="' + i + '">' + n + '</button>'; }).join('') + '</div></div>', 'low'); v.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b || done3[c] || e.isTrusted && Date.now() - v.made < 300) return; X.off(); cake(c, +b.dataset.t); mode = 'party'; joy = 2; X.snd('friend'); X.burst(0, 4, 2, 50, 5); X.msg((c + 1) + W('つ目《め》の ケーキが できた！'), 'ok dg', 1.8); X.later(ok, 2300); }); }); }
    async function finish() {
      mode = 'party'; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.ck-g,.ck-b').forEach(function (e) { e.style.display = 'none'; }); X.tip(''); X.bgm('win'); joy = 6; X.burst(0, 5, 3, 70, 6); X.msg('ごちそうさま！', 'big', 2.2); await X.wait(2600);
      var v = pts(), mine = log.filter(function (x) { return !x.q.two; }), bad = v.length > 1 ? [] : mine.filter(function (x) { return !x.ok; }).slice(0, 3);
      if (await X.done({ game: 'cook', lv: S.lv, t: W('ケーキが 3つ できた！'), medal: v[0] > 10 ? '金《きん》メダル' : v[0] > 6 ? '銀《ぎん》メダル' : '銅《どう》メダル', v: v, u: '★', more: (v.length < 2 ? X.score(log, false) : '') + (bad.length ? '<br>もう一度《いちど》見《み》よう：' + bad.map(function (x) { return '<span class="ck-w">' + frac(x.q.full) + '</span>'; }).join('　') : ''), right: X.stars(log, 0), total: mine.length, log: log })) start();
    }
    async function start() {
      mode = 'menu'; o = null; who = 0; done3.forEach(function (g) { sc.remove(g); }); done3 = []; X.bgm('town'); marks(20); cutN = 1; cutM = 0; cut(); while (pile.children.length) pile.remove(pile.children[0]);
      await X.menu('はかって キッチン', '注文《ちゅうもん》どおりに はかろう。<br>ケーキが できるよ。', X.rows(), S); game();
    }
    return { men: men, start: start, guide: function () { if (mode !== 'play' || !o) return null; if (miss && G.judge(o, o.t === 'cut' ? cutN * 100 + cutM : val) > 0) return { k: 'less', el: X.$('.ck-b .ck-u'), say: 'おおいよ。1つ もどしてね' }; var l = X.hud.querySelectorAll('.ck-b button[data-v]:not(.ck-u):not(.go)'), c = function (e) { var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; }; return l.length ? { k: 'put' + o.t, path: [c(l[l.length - 1]), c(X.$('.ck-b .go'))] } : null; }, tick: tick, S: S, btn: btn, act: act, mode: function () { return mode; }, get core() { return G; }, get now() { return o; }, end: function () { own.forEach(function (q) { q.dispose(); }); } };
  });
})(window);
