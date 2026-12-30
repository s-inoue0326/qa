// 歩く画面の部品。マップを描き、指・十字ボタン・矢印キーで主人公を動かす。話・出来事の中身・保存のことは知らない（使う側が関数で渡す）。
// Walk.start({ canvas, map（field.js）, art（tiles.js）, pos, state(), hero:{img,leg:[x,y]}, friend:{img,flip}, actor(出来事)→{img,size,…}, extras()→[…], onEvent, onMove, onLook（向きだけ変わった時）, busy() })
(function (root) {
  'use strict';
  var FLIP = { left: true, right: false };
  function sprite(g, im, px, py, s, flip, leg, ph, at) {   // px,py＝足もとの中心、s＝よこの大きさ、at＝絵の中の足もとの場所（割合。無ければ下のまん中）
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; if (!iw) return; var h = s * ih / iw, X0 = -s * (at ? at[0] : 0.5), Y0 = -h * (at ? at[1] : 1); g.save(); g.translate(px, py); if (flip) g.scale(-1, 1);
    if (!leg) { g.drawImage(im, X0, Y0, s, h); g.restore(); return; }
    // 足を左と右に分けて、付け根から前と後ろへ かわりばんこに振る。前へ出す足は少し持ち上げる。体は一歩ごとに上下し、少し左右にゆれる
    var q = s / iw, lx = leg[0] * iw, ly = leg[1] * ih, x0 = leg[2] * iw, a = Math.sin(ph), b = Math.cos(ph), legH = (ih - ly) * q, bob = Math.abs(a) * s * 0.036, ov = leg[3] || 0;   // leg[3]＝足の絵を上へ足す幅（ズボンの時だけ。スカートでは すそが動いてしまう）
   
    [[lx, iw - lx, -a, -b], [x0, lx - x0, a, b]].forEach(function (p, i) {
      var hx = X0 + (i ? lx - iw * 0.075 : lx + iw * 0.055) * q, hy = Y0 + ly * q + bob * 0.5; g.save(); g.translate(hx, hy - Math.max(0, p[3]) * legH * 0.22); g.rotate(-p[2] * 0.62);
      g.drawImage(im, p[0], ly - ov, p[1], ih - ly + ov, X0 + p[0] * q - hx, -ov * q, p[1] * q, (ih - ly + ov) * q); g.restore();
    });
    g.translate(0, Y0 + ly * q); g.rotate(a * 0.075); g.translate(0, -(Y0 + ly * q));
    g.drawImage(im, 0, 0, iw, ly + 2, X0, Y0 + bob, s, (ly + 2) * q); if (x0) g.drawImage(im, 0, ly, x0, ih - ly, X0, Y0 + bob + ly * q, x0 * q, (ih - ly) * q); g.restore();
  }
  root.WalkSprite = sprite;   // 点検で、歩く形だけを並べて見るため
  function tallOf(h, s) { var b = root.Ookisa.box(h.img), iw = h.img.naturalWidth || h.img.width, ih = h.img.naturalHeight || h.img.height; return b ? s * (h.body ? h.body[2] : 1) * ih / iw * (b[3] - b[1]) : 0; }   // 主人公の見える背たけ
  root.WalkTall = tallOf;
  function start(o) {
    var side = 0, spot = null, stopAt = performance.now();   // spot＝立ち止まった所の前に出す物（家を建てられる所。o.spot が決める）。ほかに話す相手がいる時は出さない
    var c = o.canvas, g = c.getContext('2d'), M = o.map, U = o.art.U, on = true, last = 0, st = o.state(), sol = M.solids(st), W = {}, T = root.Clock;
    var x = o.pos[0], y = o.pos[1], fx = x, fy = y, t = 1, face = false, walked = 0, held = null, since = 0, used = true, tap = null, slow = 1, route = [], want = null, tail = [x, y], tf = [x, y], tface = false, hint = [], look = 'down', fast = 1, dpr = 1, k = 3, cam = [0, 0], boxes = [], pid = null, moved = false, time = 0, dirty = true, at = 0;
    function size() { dpr = Math.min(2, window.devicePixelRatio || 1); var w = c.clientWidth, h = c.clientHeight; k = Math.max(2, Math.round(Math.max(46, Math.min(84, Math.min(w, h * 1.15) / 8.2)) * dpr / U)); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); dirty = true; }
    function guide() { var e = M.goal(st); hint = []; if (e && !o.noGuide) { var b = M.blocksOf(e, st), p = b[b.length - 1]; hint = M.path([x, y], e.block ? e.at : p, sol); } W.goal = e; }
    W.refresh = function () { dirty = true; st = o.state(); sol = M.solids(st); guide(); };
    function fire(e) { held = tap = null; route = []; want = null; o.onEvent(e); }
    function unseen(e) { return e && st.hide && st.hide(e) ? e : null; }   // 見えない相手
    function calm(e) { return !!(st.wait && st.wait(e)) || M.quiet(e, st) && W.goal !== e; }              // 話しかけるまで始まらない相手（次の目的の相手は、今までどおり当たれば始まる）
    function step(nx, ny) {                 // となりのマスへ1歩。出来事があれば起こす
      look = nx < x ? 'left' : nx > x ? 'right' : ny < y ? 'up' : 'down';
      if (nx !== x) face = nx < x; var e = M.eventAt(nx, ny, st); if (e && (unseen(e) || !calm(e))) { route = []; fire(e); return true; } if (M.free(nx, ny, sol)) { tf = tail; tail = [x, y]; if (tail[0] !== tf[0]) tface = tail[0] < tf[0]; fx = x; fy = y; x = nx; y = ny; t = 0; return true; }
      route = []; if (o.onLook) o.onLook(); return false;
    }
    function next() {                       // マスに着いたとき、つぎの1歩を決める
      // ちょんと押したら1マスだけ。押し続けたとき（HOLD 以上）だけ続けて歩く。止まった所からの1歩目は少しゆっくり
      var dir = tap || held && (!used || performance.now() - since >= HOLD / fast) && held; tap = null; slow = 1;
      if (dir) { var d = M.DIR[dir]; if (performance.now() - ended > 60) slow = 0.75; used = true; return step(x + d[0], y + d[1]); }
      if (held) return false;
      if (route.length) { var p = route.shift(); return step(p[0], p[1]); }
      if (want) { var w = want; want = null; var near = M.blocksOf(w, st).filter(function (p) { return Math.abs(p[0] - x) + Math.abs(p[1] - y) <= 1; })[0] || M.touch(w, x, y, st) && w.at; if (near) { if (near[0] !== x) face = near[0] < x; fire(w); } }
      return false;
    }
    function go(tx, ty, e) { var b = e ? M.blocksOf(e, st)[0] : [tx, ty], bn = 1e9; if (e && e.block && !st.done(e)) M.blocksOf(e, st).forEach(function (p) { var r = M.path([x, y], p, sol), z = r.length ? r[r.length - 1] : [x, y]; if (Math.abs(z[0] - p[0]) + Math.abs(z[1] - p[1]) <= 1 && r.length < bn) { b = p; bn = r.length; } });   // 何マスもある相手は、本当に となりまで行けるマスのうち いちばん近い所へ（まっすぐ近くても、店や木の向こうなら行けない）
      route = M.path([x, y], b, sol); if (e && route.length && route[route.length - 1][0] === b[0] && route[route.length - 1][1] === b[1]) route.pop(); want = e || null;
      if (e && e.over) { var q = route.length ? route[route.length - 1] : [x, y], ok = M.touch(e, q[0], q[1], st), best = ok ? route : null; e.over.forEach(function (p) { var r = p[0] === x && p[1] === y ? [] : M.path([x, y], p, sol), z = r.length ? r[r.length - 1] : [x, y]; if (z[0] === p[0] && z[1] === p[1] && (!best || r.length < best.length)) best = r; }); if (best) route = best; }   // 植えこみごしの方が近ければ、そこへ
    }
    W.go = go; W.pos = function () { return [x, y]; }; W.idle = function () { return t >= 1 && !held && !route.length && !want; };
    var HOLD = 280, ended = 0;
    W.press = function (d) { if (held !== d) { since = t < 1 && since ? since : performance.now(); at = performance.now(); used = false; } held = look = d; route = []; want = null; if (t >= 1 && o.onLook) o.onLook(); };
    W.release = function (d) { if (d && held !== d) return; if (held && !used && (t >= 1 || performance.now() - at >= 60)) tap = held; held = null; };   // 歩いている間に ちょんと押した分も1マス。指をはなすときの小さなぶれは数えない
    W.run = function (v) { fast = v ? 1.7 : 1; };
    // となりの出来事を起こす（A ボタン）。向いている方を先に見る。何も無ければ false
    W.near = function () {
      if (spot) return spot; var e = [look, '', 'up', 'left', 'right', 'down'].map(function (d) { var q = M.DIR[d] || [0, 0]; return M.eventAt(x + q[0], y + q[1], st); }).filter(function (q) { return q && !unseen(q); })[0], ov = M.overAt(x, y)[0]; if (ov && (!e || look === 'up' && ov.at[1] < y)) e = ov; return e || null;
    };
    W.spot = function () { return spot; }; W.act = function () {
      if (o.busy()) return true; if (t < 1) return true; var e = W.near(); if (!e) return false;
      var p = M.blocksOf(e, st)[0]; if (p[0] !== x) face = p[0] < x; fire(e); return true;
    };
    function tileAt(ev) { var r = c.getBoundingClientRect(), z = c.clientWidth / (r.width || 1), px = (ev.clientX - r.left) * z * dpr + cam[0], py = (ev.clientY - r.top) * z * dpr + cam[1]; return [Math.floor(px / (U * k)), Math.floor(py / (U * k)), px, py]; }
    W.screen = function (tx, ty) { var r = c.getBoundingClientRect(); return [((tx + 0.5) * U * k - cam[0]) / dpr + r.left, ((ty + 0.5) * U * k - cam[1]) / dpr + r.top, r]; };
    function aim(ev, first) {
      var p = tileAt(ev), hit = first && boxes.filter(function (b) { return p[2] >= b[0] && p[2] <= b[2] && p[3] >= b[1] && p[3] <= b[3]; }).pop(), e = hit ? hit[4] : M.eventAt(p[0], p[1], st); if (unseen(e)) e = null;
      if (!first && e) return; if (p[0] === x && p[1] === y && !e) { route = []; want = null; return; } go(p[0], p[1], e);
    }
    function down(ev) { if (o.busy()) return; if (pid !== null) { pid = null; route = []; want = null; return; } pid = ev.pointerId; moved = false; held = null; aim(ev, true); ev.preventDefault(); }
    function move(ev) { if (ev.pointerId !== pid || o.busy() || want) return; moved = true; aim(ev, false); }
    function up(ev) { if (ev.pointerId === pid) { pid = null; if (moved) route = route.slice(0, 1); } }   // 指でなぞって歩いているときは、はなすと止まる。2本目の指がふれたら、歩くのをやめる（つまんで大きさを変えようとした時に、歩き出さないように）
    var KEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    function kd(ev) { var d = KEY[ev.key]; if (d && !ev.repeat && !o.busy()) W.press(d); if (d) ev.preventDefault(); } function ku(ev) { var d = KEY[ev.key]; if (d) W.release(d); }
    function blur() { held = null; pid = null; } function hide() { if (document.hidden) blur(); }
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', hide);
    var ro = new ResizeObserver(function () { size(); if (on) draw(); }); ro.observe(c); size(); guide();

    function shadow(px, py, w) { g.fillStyle = 'rgba(20,40,20,.28)'; g.beginPath(); g.ellipse(px, py, w * 0.34, w * 0.1, 0, 0, 7); g.fill(); }
    // 地面は、画面より1マス広い下絵に描いておき、マスがずれたときだけ描き直す
    // 地面は bed に描いておく。1マス動いたら、前の絵をずらして写し、新しく見えた所だけを描き足す（古い iPad でも歩きが引っかからないように）
    var bed = document.createElement('canvas'), old = document.createElement('canvas'), bk = null;
    function floor(B, x0, y0, nx, ny) {
      var a = o.art, b = bk, key = [B, nx, ny, a.skin, a.rev || 0].join(), dx, dy, t; if (b && b.a === a && b.key === key && b.x === x0 && b.y === y0) return;
      bk = { a: a, key: key, x: x0, y: y0 }; dx = b ? x0 - b.x : 0; dy = b ? y0 - b.y : 0;
      if (!b || b.a !== a || b.key !== key || Math.abs(dx) >= nx || Math.abs(dy) >= ny) { [bed, old].forEach(function (c) { if (c.width !== nx * B || c.height !== ny * B) { c.width = nx * B; c.height = ny * B; } }); a.floor(bed.getContext('2d'), B, x0, y0, x0 + nx - 1, y0 + ny - 1); return; }
      t = bed; bed = old; old = t; var c = bed.getContext('2d'); c.drawImage(old, -dx * B, -dy * B);
      function strip(x, y, w, h) { if (!w || !h) return; c.save(); c.beginPath(); c.rect(x * B, y * B, w * B, h * B); c.clip(); a.floor(c, B, x0 + x, y0 + y, x0 + x + w - 1, y0 + y + h - 1, x * B, y * B); c.restore(); }
      strip(dx > 0 ? nx - dx : 0, 0, Math.abs(dx), ny); strip(0, dy > 0 ? ny - dy : 0, nx, Math.abs(dy));
    }
    // そばに来た時の、頭の上の印。人と看板は ふきだしに点3つ、お店や入口は右向きの三角
    function bubble(px, py, B, e) {
      var w = B * 0.42, h = B * 0.52, i; py = Math.max(py, h + B * 0.25); g.fillStyle = '#fff'; g.strokeStyle = '#14285e'; g.lineWidth = Math.max(2, B * 0.05); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(px - w, py - h - B * 0.12); g.lineTo(px + w, py - h - B * 0.12); g.lineTo(px + w, py - B * 0.12); g.lineTo(px + B * 0.12, py - B * 0.12); g.lineTo(px, py + B * 0.06); g.lineTo(px - B * 0.12, py - B * 0.12); g.lineTo(px - w, py - B * 0.12); g.closePath(); g.stroke(); g.fill();
      boxes.push([px + cam[0] - w, py + cam[1] - h - B * 0.12, px + cam[0] + w, py + cam[1], e]); py -= h / 2 + B * 0.12; g.fillStyle = '#14285e';
      if (['shop', 'mini', 'race', 'rest', 'warp', 'cave'].indexOf(e.kind) >= 0) { g.beginPath(); g.moveTo(px - B * 0.12, py - B * 0.17); g.lineTo(px + B * 0.18, py); g.lineTo(px - B * 0.12, py + B * 0.17); g.closePath(); g.fill(); }
      else for (i = -1; i < 2; i++) g.fillRect(px + i * B * 0.22 - B * 0.055, py - B * 0.055, B * 0.11, B * 0.11);
    }
    // お店の屋根に付ける名前の札（ひらがなだけ。詳しい札は ui.js の KANBAN）
    function tagOn(t, px, py, B) {
      var f = Math.max(12 * dpr, B * 0.23), w, h = f * 1.35; g.font = '800 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; w = g.measureText(t).width + f * 0.7;
      g.fillStyle = '#5a3216'; g.fillRect(px - w / 2 - 2 * dpr, py - h / 2 - 2 * dpr, w + 4 * dpr, h + 4 * dpr); g.fillStyle = '#fff8e6'; g.fillRect(px - w / 2, py - h / 2, w, h); g.fillStyle = '#33291c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, px, py + f * 0.05);
    }
    function draw() {
      var B = U * k, w = c.width, h = c.height, e = t < 1 ? t : 1, hx = (fx + (x - fx) * e + 0.5) * B, hy = (fy + (y - fy) * e + 0.86) * B, mw = M.w * B, mh = M.h * B, foot = o.foot && o.foot() ? 190 * dpr : 0;   // foot＝画面のボタンが出ている間は、地図の下の端でも主人公がボタンに隠れないよう、下をあける
      cam = [Math.round(mw < w ? (mw - w) / 2 : Math.max(0, Math.min(mw - w, hx - w / 2))), Math.round(mh < h ? (mh - h) / 2 : Math.max(0, Math.min(mh - h + foot, hy - h * (foot && h < 480 * dpr ? 0.42 : 0.52))))];
      var still = T && T.still, /* 動きを止める設定。歩く足は止めない（棒立ちで滑って見えるため。本人の指摘 2026-12-27 が2回） */ cx0 = Math.floor(cam[0] / B), cy0 = Math.floor(cam[1] / B), cx1 = Math.floor((cam[0] + w) / B), cy1 = Math.floor((cam[1] + h) / B);
      floor(B, cx0, cy0, Math.ceil(w / B) + 1, Math.ceil(h / B) + 1); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(bed, cx0 * B - cam[0], cy0 * B - cam[1]); g.imageSmoothingEnabled = true;
      hint.forEach(function (p, i) { if (i > 7) return; var z = k * (still ? 5 : 4.5 + 1.2 * Math.sin(time * 5 - i * 0.9)), px = (p[0] + 0.5) * B - cam[0], py = (p[1] + 0.5) * B - cam[1]; g.fillStyle = 'rgba(122,82,0,.55)'; g.fillRect(px - z / 2 - k, py - z / 2 - k, z + 2 * k, z + 2 * k); g.fillStyle = '#ffe14d'; g.fillRect(px - z / 2, py - z / 2, z, z); });
      var L = [], near = [], top = [] /* ほかの物の上に描く印 */, me0 = W.near(); boxes = [];
      M.F.ev.forEach(function (ev, i) { var a = o.actor(ev, hx / B); if (!a) return; var p = M.where(ev, st); L.push({ y: p[1], x: p[0], a: a, e: ev, n: i }); if (a.gate && !st.done(ev)) (ev.block || []).forEach(function (q) { L.push({ y: q[1], x: q[0], a: a.gate, e: ev, n: i }); }); });
      (o.extras ? o.extras() : []).forEach(function (a) { L.push({ y: a.y, x: a.x, a: a, n: 0 }); }); if (spot && o.spotLook) L.push({ y: spot.at[1], x: spot.at[0], a: o.spotLook(spot), e: spot, n: 0 });
      var fr = o.friend, te = e; if (fr) L.push({ me: 2, y: Math.min(tf[1] + (tail[1] - tf[1]) * te, fr.st > 1 ? fy + (y - fy) * e - 0.01 : 1e9), at: tf[1] + (tail[1] - tf[1]) * te }); L.push({ me: 1, y: fy + (y - fy) * e });
      L.sort(function (a, b) { return a.y - b.y || (b.me || 0) - (a.me || 0); }); var j = 0, r0 = cy0, r1 = cy1 + 7;
      function put(m) {
        g.imageSmoothingEnabled = true;
        if (m.me === 1) { var mv = t < 1; shadow(hx - cam[0], hy - cam[1], B * 1.1); sprite(g, o.hero.img, hx - cam[0], hy - cam[1] + B * (o.hero.body ? 0.02 : 0.06), B * 2 * (o.hero.body ? o.hero.body[2] : 1), face, mv ? o.hero.leg : null, walked * 5.2, o.hero.body); return; }
        if (m.me === 2) { var ax = (tf[0] + (tail[0] - tf[0]) * te + 0.5) * B - cam[0], ay = (m.at + 0.8) * B - cam[1], go = t < 1 ? Math.abs(Math.sin(walked * 4)) * B * (still ? 0.08 : 0.16) : 0; if (tail[0] === x && tail[1] === y) return; var fz = root.Ookisa && root.Ookisa.size(fr.img, fr.st, 'map', tallOf(o.hero, B * 2)) || B * 1.55; side = root.Ookisa ? root.Ookisa.slide(side, fr.st > 1 && Math.abs(ax - (hx - cam[0])) < B * 0.5, function (d) { return M.free ? M.free(tail[0] + d, tail[1], sol) : true; }) : 0; ax += side * B; shadow(ax, ay, Math.max(B * 0.9, fz * 0.6)); sprite(g, fr.img, ax, ay - go + fz * 0.047 - B * 0.03, fz, tface !== !!fr.flip); return; }   // 大きい仲間は、たてに歩く時も主人公にかくれないよう、横へ少しずれて付いてくる
        var a = m.a, s = (a.size || 1) * B, X = (m.x + (a.dx || 0) + 0.5) * B - cam[0], Y = (m.y + (a.dy || 0) + 0.9) * B - cam[1], z1 = (a.wide || 0) * B + s; if (X < -z1 || X > w + z1 || Y < (a.draw ? -8 * B : -B) || Y > h + 2 * z1) return;
        var ue = a.draw && a.draw(g, X, (m.y + 0.92) * B - cam[1], B, time, still, Math.hypot(m.x - x, m.y - y)); if (ue) { if (ue.call) top.push(ue); s = 2.8 * B; if (ue.hit) boxes.push([X + cam[0] + ue.hit[0] * B, Y + cam[1] + ue.hit[1] * B, X + cam[0] + ue.hit[2] * B, Y + cam[1] + ue.hit[3] * B, m.e]); else if (m.e) boxes.push([X + cam[0] - s / 2, Y + cam[1] - 2.9 * B, X + cam[0] + s / 2, Y + cam[1], m.e]); return; }   // 近づくと とびらが開くので、頭の上の印は出さない（中の世界が かくれる）
        if (a.pixel) { var z0 = B / a.img.u; Y = (m.y + 0.92) * B - cam[1]; if (a.back && Math.abs(fx + (x - fx) * e - m.x) < 2 && fy + (y - fy) * e < m.y - 1 && fy + (y - fy) * e > m.y - a.back) g.globalAlpha = 0.45; /* 主人公が家のうらにいる間は、家をすかす */ g.drawImage(a.img, X - a.img.width * z0 / 2, Y - (a.img.height - (a.img.dn || 0)) * z0, a.img.width * z0, a.img.height * z0); g.globalAlpha = 1; if (a.tag && m.e !== me0) /* 目の前の店は、下の札が出るので、屋根の札は出さない */ tagOn(a.tag, X, Y - (a.img.height - (a.img.dn || 0) - a.tagY * a.img.u) * z0, B); s = B; }
        else { if (!a.flat) shadow(X, Y, s * 0.8); sprite(g, a.img, X, Y + s * 0.03 + (still || !a.live ? 0 : -Math.abs(Math.sin(time * 2.4 + m.n)) * B * 0.06), s, a.flip); }
        if (m.e) boxes.push([X + cam[0] - s * (a.pixel ? 0.5 : 0.36), Y + cam[1] - s * (a.pixel ? 1 : 0.8), X + cam[0] + s * (a.pixel ? 0.5 : 0.36), Y + cam[1], m.e]);
        if (m.e && calm(m.e) && (Math.abs(m.x - x) + Math.abs(m.y - y) <= 1 || m.e.over && M.touch(m.e, x, y, st) && m.x === m.e.at[0] && m.y === m.e.at[1])) near.push([X, Y - (a.pixel ? Math.min(1.5 * B, a.img.height * B / a.img.u) : s * 0.95), m.e]);
        if (m.e && W.goal === m.e && a.gate !== true) { var yy = Y - (a.pixel ? 1.7 * B : s * 0.95) - (still ? 0 : Math.abs(Math.sin(time * 3.2)) * B * 0.18), z = B * 0.22; g.fillStyle = '#ffd22e'; g.strokeStyle = '#7a3600'; g.lineWidth = k * 1.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X - z, yy - z * 1.3); g.lineTo(X + z, yy - z * 1.3); g.lineTo(X, yy); g.closePath(); g.stroke(); g.fill(); }
      }
      W.lit = [(hx - cam[0]) / dpr, (hy - cam[1]) / dpr];   // 夜の明かりが付いてくる所（yoru.js）
      if (o.onHero) o.onHero((hx - cam[0]) / dpr, (hy - cam[1]) / dpr);
      for (var ry = r0; ry <= r1; ry++) {
        o.art.row(g, B, ry, cx0, cx1, -cam[0], -cam[1]);
        while (j < L.length && L[j].y < ry + 0.999) { if (L[j].y >= r0 - 2 || L[j].a && L[j].a.draw) put(L[j]); j++; }
      }
      top.forEach(function (f) { f(); }); near.forEach(function (n) { bubble(n[0], n[1] - (still ? 0 : Math.abs(Math.sin(time * 3)) * B * 0.07), B, n[2]); });
    }
    function frame(ms) {
      if (!on) return; requestAnimationFrame(frame); var dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; time += dt; if (t < 1 || held || route.length || !spot && o.busy()) { stopAt = ms; if (spot) { spot = null; if (o.onLook) o.onLook(); } } else if (o.spot && !spot && stopAt !== Infinity && ms - stopAt > 450) { stopAt = Infinity; spot = !W.near() && o.spot([x, y]) || null; if (spot && o.onLook) o.onLook(); } if (o.busy()) { held = tap = null; pid = null; route = []; if (dirty) { dirty = false; draw(); } return; } dirty = true;
      var left = dt * (o.speed || 4.4) * fast * slow * (T ? T.boost : 1), guard = 0;
      while (left > 0 && on && guard++ < 20) { if (t >= 1) { if (!next() || t >= 1) break; } var a = Math.min(left, 1 - t); t += a; walked += a; left -= a; if (t >= 0.9999) { t = 1; fx = x; fy = y; ended = performance.now(); guide(); if (o.onMove([x, y]) === false) break; } }
      if (on) draw();
    }
    W.stop = function () { on = false; ro.disconnect(); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hide); };
    W.hint = function () { return hint; }; W.canvas = c; draw(); requestAnimationFrame(function (ms) { last = ms; frame(ms); }); root.Walk.now = W; return W;
  }
  // 全体図（ちず）。1マス B 点で描く
  function overview(can, M, art, marks) {
    var B = 24, y, w = M.F.w0 || M.w; can.width = w * B; can.height = M.h * B; var g = can.getContext('2d'); art.floor(g, B, 0, 0, w - 1, M.h - 1); for (y = 0; y < M.h; y++) art.row(g, B, y, 0, w - 1, 0, 0);   // w0＝地図に出す幅（家族の街は、右へ足した分なので出さない）
    marks.forEach(function (m) { var z = m.size * B; g.drawImage(m.img, (m.x + 0.5) * B - z * (m.at ? m.at[0] : 0.5), (m.y + 1) * B - z, z, z * (m.img.naturalHeight || m.img.height) / (m.img.naturalWidth || m.img.width)); });
  }
  root.Walk = { start: start, sprite: sprite, overview: overview, now: null };
})(this);
