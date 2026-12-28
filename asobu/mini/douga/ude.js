// 撮影の腕（toru.js が画面に入れる）：指の絵と、本物と同じ「さわる」知らせ。nagare.js の場面は、1コマごとに yield する
(function () {
  'use strict';
  var css = document.createElement('style'); css.textContent = '.mi .mi-bk,.mi .mi-ps,.mi .mi-vo,.mi .mi-as,.mi .mi-hand,.mi .bw-hand,.mi .mi-tip{display:none!important}.dg-h{position:fixed;left:0;top:0;width:84px;height:104px;z-index:999;pointer-events:none;transform-origin:22px 6px;filter:drop-shadow(0 4px 3px rgba(20,12,40,.45))}.dg-r{position:fixed;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:7px solid #ff2e88;z-index:998;pointer-events:none;opacity:0}.dg-k{position:fixed;inset:0;display:grid;place-items:center;z-index:900;background:rgba(20,14,50,.35)}.dg-k>div{position:relative;width:330px;height:236px;border-radius:14px;background:#fffdf5;border:6px solid #4a3a2a;box-shadow:0 10px 0 rgba(43,28,12,.4)}.dg-k svg{position:absolute;inset:0;width:100%;height:100%}'; document.head.appendChild(css);
  var HAND = '<svg viewBox="-3 0 58 66"><path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3.4" stroke-linejoin="round"/></svg>';
  function finger(n) {   // 1本の指。to＝行きたい所、down＝さわっている
    var h = document.createElement('div'), r = document.createElement('div'), F = { x: 0, y: 0, on: false, seen: false, u: 9 }; h.className = 'dg-h'; h.innerHTML = HAND; r.className = 'dg-r'; h.style.opacity = 0; document.body.append(r, h);
    function ev(t) { var e = document.elementFromPoint(F.x, F.y) || document.body; if (t !== 'pointerdown' && F.el) e = F.el; if (t === 'pointerdown') F.el = e; e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, composed: true, pointerId: 90 + n, pointerType: 'touch', isPrimary: n === 0, clientX: F.x, clientY: F.y, button: t === 'pointermove' ? -1 : 0, buttons: t === 'pointerup' ? 0 : 1 })); }
    F.at = function (x, y) { F.x = x; F.y = y; F.seen = true; F.mv = 3; if (F.on) ev('pointermove'); }; F.down = function (mute) { if (F.on) return; F.on = true; F.u = 0; F.mute = mute; if (!mute) ev('pointerdown'); }; F.up = function () { if (!F.on) return; F.on = false; if (F.mute) return; ev('pointerup'); var e = document.elementFromPoint(F.x, F.y), b = e && e.closest('button'); if (b && F.el && b.contains(F.el)) b.click(); }; F.hide = function () { F.up(); F.seen = false; };
    F.draw = function (dt) { F.u += dt; F.mv = Math.max(0, (F.mv || 0) - 1); h.style.opacity = !F.seen ? 0 : F.on || !n ? 1 : Math.max(0, Math.min(1, (1.1 - F.u) * 4)) || (F.mv ? 1 : 0); h.style.transform = 'translate(' + (F.x - 32) + 'px,' + (F.y - 8) + 'px) scale(' + (F.on ? 0.92 : 1.04) + ')'; var u = F.u / 0.45; r.style.left = F.x + 'px'; r.style.top = F.y + 'px'; r.style.opacity = u < 1 ? 1 - u : 0; r.style.transform = 'scale(' + (0.5 + u) + ')'; };
    return F;
  }
  var A = finger(0), B = finger(1), it = null, DTT = 1 / 15;
  function mid(q) { var r = (typeof q === 'string' ? document.querySelector(q) : q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  var D = window.DG, API = {
    A: A, B: B, mid: mid, get G() { return Mini.now.G; }, get X() { return Mini.now; },
    wait: function* (s) { for (var i = 0; i < s / DTT; i++) yield; },
    move: function* (f, x, y, s) { var x0 = f.seen ? f.x : x + 60, y0 = f.seen ? f.y : y + 90, n = Math.max(1, Math.round(s / DTT)); for (var i = 1; i <= n; i++) { var u = i / n; u = u * u * (3 - 2 * u); f.at(x0 + (x - x0) * u, y0 + (y - y0) * u); yield; } },
    tap: function* (q, s) { var m = Array.isArray(q) ? q : mid(q); yield* API.move(A, m[0], m[1], s || 0.5); A.down(); yield; yield; yield; A.up(); yield; },
    // 3Dの島：左の十字キー（はじめの形）を 指で押して、(x,z) まで歩く。8つの向きだけなので、近い向きを選び直しながら進む。着いたら指をはなす。go＝はなさずに次へ
    walk: function* (x, z, o) {
      o = o || {}; var e = document.querySelector('.ar-s'), m = API.st || (API.st = mid(e)), R = e.getBoundingClientRect().width / 2 * 0.66, n = 0, now = null, near = 1e9, P = function () { return [m[0] + Math.cos(now) * R, m[1] + Math.sin(now) * R]; };
      while (n++ < (o.max || 5) / DTT) {
        var g = Mini.now.G, p = g.p || g.b, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < (o.r || 0.45) || l < 1 && l > near + 0.02) break; near = Math.min(near, l); if (l < 3) { p.x += dx * 0.09; p.z += dz * 0.09; }   // 撮る時だけ、行き先へ そっと寄せる
       
        var a = g.cm ? g.cm.yaw - (g.cm.off || 0) : 0, s = Math.sin(a), k = Math.cos(a), w = Math.atan2(s * dx + k * dz, k * dx - s * dz), d = now == null ? 9 : Math.abs(Math.atan2(Math.sin(w - now), Math.cos(w - now)));
        if (d > 0.5) { now = Math.round(w / (Math.PI / 4)) * Math.PI / 4; var q = P(); if (!A.on) { yield* API.move(A, q[0], q[1], o.in || 0.4); A.down(); near = 1e9; } else { for (var i = 1; i <= 2; i++) { A.at(A.x + (q[0] - A.x) * i / 2, A.y + (q[1] - A.y) * i / 2); yield; } } }
        yield;
      }
      if (!o.go) { A.up(); yield; }
    },
    // 決まりが そろうまで待つ（いちばん長くて max 秒）。そろったら true
    until: function* (f, max) { for (var i = 0; i < (max || 5) / DTT; i++) { if (f()) return true; yield; } return false; },
    // 同じく待つが、撮らない（始まりの待ち時間など）
    skip: function* (f, max) { if (typeof f === 'string') { var m = f; f = function () { return Mini.now.G.mode() === m && !document.querySelector('.mi-ov'); }; } for (var i = 0; i < (max || 15) / DTT; i++) { if (f()) return true; yield 'skip'; } return false; },
    mode: function (m, max) { return API.until(function () { return Mini.now.G.mode() === m && !document.querySelector('.mi-ov') && !D.card; }, max || 8); },
    // 音楽の遊び：当たりの時こくに 指を下ろす（知らせの時こくは 撮影では ずれるので、hit を じかに呼ぶ）。n＝何回うつまで
    beat: function* (m, n, max) {
      var g = Mini.now.G, k = 0, dn = 0; if (!A.seen) yield* API.move(A, m[0] + 16, m[1] + 18, 0.3);
      for (var i = 0; i < max / DTT && k < n; i++) { var h = g.core && g.mode() === 'play' && g.core.hits.filter(function (x) { return !x.got; })[0], left = h ? h.t - g.T : 9, u = Math.max(0, Math.min(1, left / 0.3)); if (dn && --dn === 0) A.up(); if (!dn) A.at(m[0] + 16 * u, m[1] + 18 * u); if (h && left < DTT / 2) { A.at(m[0], m[1]); A.down(true); dn = 3; g.hit(0); k++; } yield; }
      yield; yield; A.up(); yield;
    },
    // ダッシュ：つづきの とびらを さわる
    door: function* () { var g = Mini.now.G; yield* API.tap(g.guide().path[g.now.ans[g.wi]], 0.8); A.hide(); },
    // 点をつないで 指でなぞる。s＝かける秒、l＝[[x, y]…]（画面の点）
    drag: function* (l, s, o) { yield* API.move(A, l[0][0], l[0][1], (o || {}).in || 0.5); A.down(); yield; yield; for (var i = 1; i < l.length; i++) yield* API.move(A, l[i][0], l[i][1], s / (l.length - 1)); for (var k = 0; k < ((o || {}).hold || 0) / DTT; k++) yield; A.up(); yield; },
    stay: function () { A.hide(); API.st = null; },
    jump: function* (s, to) { var m = mid('.ar-j'); if (!B.seen || Math.hypot(B.x - m[0], B.y - m[1]) > 9) yield* API.move(B, m[0], m[1], 0.35); B.down(); for (var i = 0; i < (s || 0.3) / DTT; i++) yield; B.up(); yield; for (i = 0; to && i < 12 && !D.card; i++) { var p = Mini.now.G.p; p.x += (to[0] - p.x) * 0.3; p.z += (to[1] - p.z) * 0.3; yield; } },
    // いまの お題の場所 [x, 高さ, z]（地図・草・星・町・火山）
    goal: function () { var g = Mini.now.G, I = g.I, o = I.cur(), q; if (I.goal) return I.goal(o); if (I.pos) return I.pos(o.k); q = I.at(o.k); return [q[0] + 0.5, g.top(q[0], q[1]), q[1] - 0.4]; },
    toward: function (q) { var p = Mini.now.G.p; return Math.atan2(p.x - q[0], p.z - q[2]); },
    // 撮らずに、q から d はなれた 平らな所へ うつる（長い道は 動画に入れない）
    near: function* (q, d) {
      var g = Mini.now.G, p = g.p, b = 0, v = 1e9, y0 = Math.round(q[1]), i, k; yield* API.skip(function () { return p.on; }, 3);   // 水に落ちた後の もどりが 終わってから
      for (i = 0; i < 16; i++) { var a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, e = i * 0.05; for (k = 1; k <= 5; k++) { var x = Math.floor(q[0] + Math.sin(a) * d * k / 4), z = Math.floor(q[2] + Math.cos(a) * d * k / 4); e += (g.solid(x, y0 - 1, z) ? 0 : 2) + (g.solid(x, y0, z) ? 2 : 0) + (g.solid(x, y0 + 1, z) ? 2 : 0); } if (e < v) { v = e; b = a; } }
      p.x = q[0] + Math.sin(b) * d; p.z = q[2] + Math.cos(b) * d; p.y = q[1] + 0.3; p.vy = 0; API.face(b); for (i = 0; i < 12; i++) yield 'skip'; API.face(b);
    },
    // 空：q {x, y, z} へ 向きを かえながら とぶ。f＝やめる時
    fly: function* (q, max, f) {
      var m = mid('.ar-s'), R = document.querySelector('.ar-s').getBoundingClientRect().width / 2 * 0.66, p = Mini.now.G.p; if (!A.seen) yield* API.move(A, m[0], m[1], 0.4); A.down();
      for (var i = 0; i < max / DTT && !(f && f()); i++) { var d = API.toward([q.x, 0, q.z]) - p.yaw, u = q.y - p.y, x, y; d = Math.atan2(Math.sin(d), Math.cos(d)); x = Math.abs(d) < 0.14 ? 0 : d > 0 ? -1 : 1; y = Math.abs(u) < 0.7 ? 0 : u > 0 ? -1 : 1; if (x && y) { x *= 0.71; y *= 0.71; } if (Math.abs(d) < 0.6) p.yaw += d * 0.05; A.at(A.x + (m[0] + x * R - A.x) * 0.5, A.y + (m[1] + y * R - A.y) * 0.5); yield; }
    },
    // 青いボタンで たたく（n 回）
    hit: function* (n) { var m = mid('.ar-a'); for (var i = 0; i < n; i++) { if (!B.seen || Math.hypot(B.x - m[0], B.y - m[1]) > 9) yield* API.move(B, m[0], m[1], 0.35); B.down(); yield; yield; yield; B.up(); yield* API.wait(0.45); } },
    face: function (yaw, pitch) { var g = Mini.now.G; g.p.yaw = yaw; g.cm.snap(yaw); if (pitch != null) g.cm.pitch = pitch; }
  };
  // 紙の問題の代わりの絵：本当の問題と答えは写さない（紙・えんぴつ・まる だけ）
  function kami() { return new Promise(function (ok) { var o = document.createElement('div'); o.className = 'dg-k'; o.innerHTML = '<div><svg viewBox="0 0 330 236"><g stroke="#b9ad97" stroke-width="7" stroke-linecap="round"><path d="M34 44h190M34 74h230M34 104h120"/></g><rect x="112" y="136" width="106" height="66" rx="10" fill="#fff" stroke="#2b2340" stroke-width="5"/><path class="w" pathLength="100" d="M136 184c14-30 22-34 26-14s8 18 20-6 10-6 14 14" fill="none" stroke="#2f86e8" stroke-width="8" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="100"/><circle class="o" cx="165" cy="118" r="84" pathLength="100" fill="none" stroke="#ff3d5a" stroke-width="15" stroke-dasharray="100" stroke-dashoffset="100"/></svg></div>'; document.body.appendChild(o); D.card = { o: o, u: 0, ok: ok }; }); }
  D.run = function () { var X = Mini.now; return !!(X && X.G && X.G.mode && X.G.mode() !== 'menu' && (document.querySelector('.dg-pn') || !document.querySelector('.mi-ov:not(.low)'))); };
  D.open = function (id) { D.id = id;
    var g = /[?&]s=1/.test(location.search); document.querySelectorAll('.mi').forEach(function (e) { e.remove(); });
    Mini.open({ solo: true, only: id, kami: D.kami ? kami : null, small: g, grade: 2, who: 'boy_fudan', art: { idle: '../img/boy/fudan_w0_idle.webp', joy: '../img/boy/fudan_w0_joy.webp' } });
    var t = setInterval(function () { var X = Mini.now; if (D.run()) return clearInterval(t); var m = document.querySelector('.mi-men [data-m="0"]') || document.querySelector('.ds .go,.ds button:last-child') || document.querySelector('.um-m [data-c="0"]') || document.querySelector('.mi-ov .go'); if (m) m.click(); }, 300);
  };
  D.begin = function (src) { it = (0, eval)('(' + src + ')')(API); };
  D.frame = function (dt) {
    var r = it.next(), sk = r.value === 'skip'; if (r.done) return 'end'; for (var i = 0; i < 2; i++) { Mini.blind = i < 1; Mini.now.step(dt / 2); } A.draw(dt); B.draw(dt);
    var c = D.card; if (c) { c.u += dt; var u = c.u; c.o.querySelector('.w').style.strokeDashoffset = 100 - 100 * Math.min(1, Math.max(0, (u - 0.4) / 0.7)); c.o.querySelector('.o').style.strokeDashoffset = 100 - 100 * Math.min(1, Math.max(0, (u - 1.3) / 0.35)); if (u > 2.1) { D.card = null; c.o.remove(); c.ok({ ok: true }); } }
    return sk ? 'skip' : r.value;
  };
})();
