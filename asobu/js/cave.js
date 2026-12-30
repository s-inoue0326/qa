// ダンジョンの画面の部品。決まり（dungeon.js の D と st）を絵と動きにする。話・問題・保存は知らない（使う側が関数で渡す）。
// Cave.start({ canvas, mini, D, st, art: FieldArt, hero: { img, attack, leg, body }, friend: { img, flip }, foe(id) → { img, attack, ko, hp }, prop(k, t) → 絵, maxHp, busy(), onTurn(起きたこと), onDoor('D'|'O'), onAsk(敵の番号), onBox(), onOver() })
(function (root) {
  'use strict';
  function start(o) {
    var c = o.canvas, g = c.getContext('2d'), D = o.D, st = o.st, T = root.Clock, S = root.Sound, U = o.art.U, on = true, k = 3, dpr = 1, W = {}, held = null, next = null, route = [], fast = false, playing = false, dirty = true, tw = [], fx = [], base = null, fog = document.createElement('canvas'), last = 0, shown = 0, bob = 0, wait = 0, big = false, bump = '', kuru = false, yasumi = 0;
    var me = { x: st.x, y: st.y, dx: 0, dy: 0, flip: false, walk: 0, on: false }, pal = { x: st.px, y: st.py, flip: false }, foes = {};
    fog.width = D.W; fog.height = D.H;
    function size() { dpr = Math.min(2, window.devicePixelRatio || 1); var w = c.clientWidth, h = c.clientHeight; k = Math.max(2, Math.round(Math.max(46, Math.min(84, Math.min(w, h * 1.15) / 8.2)) * dpr / U)); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); dirty = true; }
    function floor() { base = o.art.cave(st.map, st.f); me.x = st.x; me.y = st.y; pal.x = st.px; pal.y = st.py; foes = {}; st.foes.forEach(function (f) { foes[f.i] = { id: f.id, x: f.x, y: f.y, dx: 0, dy: 0, a: 1, hp: f.hp / f.max, face: 'img' }; }); dim(); }
    function dim() {                          // 見えていない所を暗くする
      var q = fog.getContext('2d'), I = q.createImageData(D.W, D.H); for (var y = 0; y < D.H; y++) for (var x = 0; x < D.W; x++) I.data.set([11, 8, 18], (y * D.W + x) * 4), I.data[(y * D.W + x) * 4 + 3] = st.seen[y][x] !== '1' ? 255 : D.sees(st, x, y) ? 0 : 120; q.putImageData(I, 0, 0); mini(); dirty = true;
    }
    function mini() {
      var m = o.mini; if (!m) return; var z = 6, q = m.getContext('2d'); m.width = D.W * z; m.height = D.H * z; q.clearRect(0, 0, m.width, m.height); var p = function (x, y, col, s) { q.fillStyle = col; q.fillRect(x * z + (z - s) / 2, y * z + (z - s) / 2, s, s); };
      for (var y = 0; y < D.H; y++) for (var x = 0; x < D.W; x++) if (st.seen[y][x] === '1') { var t = D.tile(st, x, y); if (t === '.' || t === '+') p(x, y, '#9fc4e8', z); else if (t !== 'D' && t !== 'O') p(x, y, 'rgba(255,255,255,.1)', 3); else if (t === 'D') p(x, y, '#ffb21f', z); else if (t === 'O') p(x, y, '#7dff8a', z); } else p(x, y, 'rgba(255,255,255,.1)', 3);   // まだ見ていない所は点だけ
      st.items.forEach(function (i) { if (st.seen[i.y][i.x] === '1') p(i.x, i.y, '#ffe14d', 4); }); st.foes.forEach(function (f) { if (f.hp > 0 && D.sees(st, f.x, f.y)) p(f.x, f.y, '#ff4b3a', 5); }); p(st.x, st.y, '#fff', 6);
    }

    // ---- 動き。ms の間 f(0〜1) を呼ぶ ----
    function tween(ms, f) { if (T.still && ms > 90) ms = 90; return new Promise(function (ok) { tw.push({ t: 0, ms: ms, f: f, ok: ok }); }); }
    function text(x, y, t, col, big) { fx.push({ me: x === st.x && y === st.y, x: x, y: y, t: t, c: col, z: big ? 1.35 : 1, a: 0 }); }
    async function lunge(u, d, ms, img) { u.face = img || u.face; await tween(ms, function (p) { var q = Math.sin(p * Math.PI) * 0.42; u.dx = d[0] * q; u.dy = d[1] * q; }); u.dx = u.dy = 0; }
    async function show(ev) {
      var mv = ev.filter(function (e) { return e.t === 'move'; })[0], ws = ev.filter(function (e) { return e.t === 'walk'; }), hit = ev.filter(function (e) { return e.t === 'hit'; })[0], hurt = ev.filter(function (e) { return e.t === 'hurt'; })[0], down = ev.filter(function (e) { return e.t === 'down'; })[0], F = function (e) { return foes[e.foe]; };
      var fl = ev.filter(function (e) { return e.t === 'flee'; })[0]; if (fl && F(fl)) { var r = F(fl); S.play('dodge'); await tween(320, function (p) { r.a = 1 - p; r.dy = -p * 0.8; }); delete foes[fl.foe]; }
      if (hit) {
        var v = D.DIR[hit.d]; if (v[0]) me.flip = v[0] < 0; me.act = true; S.play(hurt ? 'hit' : 'dodge'); var f = hurt && F(hurt); await lunge(me, v, fast ? 90 : 150); me.act = false; if (!f) { var em = D.front(st); text(em.x + v[0] * 0.9, em.y + (v[1] > 0 ? 2.1 : 0), foeIn(hit.d) ? 'もう1かい！' : 'スカッ', '#cfe6ff'); }   // 字は主人公に重ねない（下へは敵の下、横へは外側）
        if (f) { var full = o.foe(f.id).hp, was = f.hp; f.hp = hurt.left; text(f.x, f.y, String(Math.max(1, Math.round((was - f.hp) * full))), hurt.good ? '#ffe14d' : '#fff', hurt.good); fx.push({ spark: true, x: f.x, y: f.y, a: 0 }); await tween(90, function (p) { f.dx = Math.sin(p * 18) * 0.08; }); f.dx = 0; }
        if (down) { var q = F(down); q.face = 'ko'; S.play('big'); await tween(260, function (p) { q.a = 1 - p * p; }); delete foes[down.foe]; }
      }
      if (mv || ws.length) {
        if (mv) { if (st.x !== mv.from[0]) me.flip = st.x < mv.from[0]; if (st.px !== mv.pal[0]) pal.flip = st.px < mv.pal[0]; }
        ws.forEach(function (e) { var u = F(e), x = st.foes.filter(function (z) { return z.i === e.foe; })[0]; e.to = [x.x, x.y]; if (e.to[0] !== e.from[0]) u.left = e.to[0] < e.from[0]; });
        me.on = !!mv; await tween(fast ? 62 : mv ? 135 : 100, function (p) { if (mv) { me.x = mv.from[0] + (st.x - mv.from[0]) * p; me.y = mv.from[1] + (st.y - mv.from[1]) * p; pal.x = mv.pal[0] + (st.px - mv.pal[0]) * p; pal.y = mv.pal[1] + (st.py - mv.pal[1]) * p; me.walk += 0.03; } ws.forEach(function (e) { var u = F(e); u.x = e.from[0] + (e.to[0] - e.from[0]) * p; u.y = e.from[1] + (e.to[1] - e.from[1]) * p; }); }); me.on = false;
      }
      dim();
      for (var i = 0; i < ev.length; i++) { var e = ev[i];
        if (e.t === 'find') { var w = F(e); text(w.x, w.y - 0.6, '！', '#ff5a3a', true); S.play('charge'); wait = 260; }
        if (e.t === 'spawn') { var n = st.foes.filter(function (z) { return z.i === e.foe; })[0]; if (n) { var u2 = foes[n.i] = { id: n.id, x: n.x, y: n.y, dx: 0, dy: 0, a: 0, hp: 1, face: 'img' }; if (D.sees(st, n.x, n.y)) { S.play('charge'); await tween(fast ? 120 : 260, function (p) { u2.a = p; }); } u2.a = 1; } }
        if (e.t === 'lose') { S.play('big'); await tween(300, function (p) { me.ko = Math.max(0.01, p); }); me.ko = 1; await tween(500, function () {}); }   // 目がバツになって倒れる
        if (e.t === 'foe') { var a = F(e); if (e.d[0]) a.left = e.d[0] < 0; S.play('hit'); await lunge(a, e.d, 170, 'attack'); a.face = 'img'; text(st.x, st.y, String(Math.max(1, Math.round(e.dmg * o.maxHp))), '#ff7a6a'); me.red = 1; }
      }
    }
    // 押している間・道のりがある間、1回ずつ進める。とちゅうで失敗しても、ボタンが効かないままにしない
    function go() { if (playing) return; playing = true; return steps().catch(function (x) { console.error(x); playing = false; if (on) W.floor(); }); }
    async function steps() {
      while (on && !o.busy()) {
        if (wait) { var w0 = wait; wait = 0; await tween(w0, function () {}); continue; }
        if (o.due && !big && o.due() && await visit()) break;
        var a = next, auto = false; next = null; if (!a && held) a = { t: 'move', d: held }; if (!a && route.length) { a = { t: 'move', d: route.shift() }; auto = true; } if (!a) break;
        if (a.t === 'hit') aim(); var was = st.d, ev = a.t === 'slip' ? D.slip(st, a.d) : D.act(st, a); dirty = true; if (a.t === 'slip' && ev.length) { S.play('dodge'); if (o.onSlip) o.onSlip(); } else if (!ev.length && auto && route.length && foeIn(st.d)) { ev = D.slip(st, st.d); if (ev.length) S.play('dodge'); }
        if (ev[0] && ev[0].t === 'ask') { ask(ev[0].foe); break; }   // 敵の問題。解いた後、使う側が W.play で続きを見せる
        if (!ev.length) { if (D.DIR[st.d][0]) me.flip = D.DIR[st.d][0] < 0; route = [];
          // 敵の方へ押している：押し続ける（250ms）か、もう向いている敵へもう1回押すと、すりぬけて進む（本人 12-30。前は攻撃＝問題になり、敵が道をふさぐと解くまで進めなかった）。攻撃は A ボタンか、敵をさわる
          if (a.t === 'move' && !auto && foeIn(st.d)) { var tap1 = was === st.d && !held; await tween(tap1 ? 1 : 250, function () {}); if (!on) return; if (foeIn(st.d) && (tap1 || was === st.d || held === st.d) && !next) next = { t: 'slip', d: st.d }; if (next) continue; break; }
          var dr = D.atDoor(st), bx = box(st.d), key = st.x + ',' + st.y + st.d; if ((dr || bx) && a.t === 'move' && (auto || bump !== key)) { bump = key; held = null; if (bx) o.onBox(); else o.onDoor(dr); } break; }
        bump = ''; if (ev.some(function (e) { return e.t === 'find' || e.t === 'foe'; })) route = []; await show(ev); if (!on) return; o.onTurn(ev); if (st.over) { o.onOver(); break; }
      }
      playing = false; if (on && next && !o.busy()) go();
    }
    // 問題の無い時間が続いた時（o.due）、敵がとなりへ来て1問。歩いている途中なら次の1歩で、手が止まっていれば W.tick から
    async function visit() { var v = D.visit(st); if (!v) return false; drop(); kuru = true; try { dirty = true; if (v.ev.length) { await show(v.ev); if (!on) return true; o.onTurn(v.ev); } if (D.DIR[st.d][0]) me.flip = D.DIR[st.d][0] < 0; await tween(250, function () {}); if (on) ask(v.foe, true); return true; } finally { kuru = false; } }
    // 問題を出す：ためていた入力を、ここで全部捨てる（残すと、「あとで」のすぐ後に、押した覚えの無い攻撃で 別の敵の問題がまた出る。12-30 小3の子が怒った件）
    function drop() { held = null; route = []; if (!next || next.t !== 'pot') next = null; }   // 薬だけは残す（もう1つ使った後なので、消すと飲み損になる）
    function ask(n, kita) { drop(); o.onAsk(n, kita); }
    W.tick = function () { if (on && !playing && !big && !o.busy() && o.due && o.due()) go(); };
    function box(d) { return D.boxAt(st, st.x + D.DIR[d][0], st.y + D.DIR[d][1]); }
    // となり（d の向き）の敵。無ければ null
    function foeIn(d) { return D.foeAt(st, st.x + D.DIR[d][0], st.y + D.DIR[d][1]); }
    // 攻撃を押した時、向いている先に敵がいなければ、となりの敵（起きている物・弱っている物が先）の方を向く。敵がいなければ、となりの宝箱
    function aim() { if (foeIn(st.d)) return; var l = Object.keys(D.DIR).filter(foeIn); if (!l.length && !D.atDoor(st) && !box(st.d)) l = Object.keys(D.DIR).filter(box); l = l.sort(function (a, b) { var p = foeIn(a), q = foeIn(b); return !p || !q ? 0 : (q.on ? 1 : 0) - (p.on ? 1 : 0) || p.hp - q.hp; }); if (l.length) { st.d = l[0]; if (D.DIR[st.d][0]) me.flip = D.DIR[st.d][0] < 0; } }
    // 指でさわった所へ：となりの敵なら こうげき、ほかは そこまで歩く
    function path(tx, ty) {
      var q = [[st.x, st.y]], from = {}, n = 0, key = function (x, y) { return x + ',' + y; }; from[key(st.x, st.y)] = null; var door = 'DO'.indexOf(D.tile(st, tx, ty)) >= 0 || !!D.boxAt(st, tx, ty);
      while (n < q.length) { var p = q[n++]; if (p[0] === tx && p[1] === ty) break; Object.keys(D.DIR).forEach(function (d) { var x = p[0] + D.DIR[d][0], y = p[1] + D.DIR[d][1]; if (from[key(x, y)] !== undefined || (st.seen[y] || '')[x] !== '1') return; if (!D.go(st, x, y) && !(door && x === tx && y === ty)) return; from[key(x, y)] = [p, d]; q.push([x, y]); }); }
      var r = [], cur = from[key(tx, ty)]; while (cur) { r.unshift(cur[1]); cur = from[key(cur[0][0], cur[0][1])]; } return r;
    }
    // 入力の見張り。A・方向・画面をさわる、の3つとも、向きや予約を変える前に ここを通す。kuru＝敵の方から来て問題が出るまでの間（全部受けない）、yasumi＝問題が終わったすぐ後（攻撃だけ受けない。連打した分が、となりの敵への攻撃にならないように）
    function can(kind) { return !kuru && !(kind === 'atk' && performance.now() < yasumi); }
    function tap(e) {
      if (o.busy() || !can('move')) return; e.preventDefault(); if (big) return W.map(false); var r = c.getBoundingClientRect(), B = U * k, x = Math.floor(((e.clientX - r.left) * dpr + cam[0]) / B), y = Math.floor(((e.clientY - r.top) * dpr + cam[1]) / (base.CH * k)), f = D.foeAt(st, x, y) || D.foeAt(st, x, y + 1); held = null; bump = '';
      if (f && Math.abs(f.x - st.x) + Math.abs(f.y - st.y) === 1) { if (!can('atk')) return; Object.keys(D.DIR).forEach(function (d) { if (st.x + D.DIR[d][0] === f.x && st.y + D.DIR[d][1] === f.y) st.d = d; }); return W.act(); }
      route = path(x, y); go();
    }
    W.press = function (d) { if (!can('move')) return; if (big) W.map(false); held = d; route = []; bump = ''; go(); }; W.release = function (d) { if (!d || held === d) held = null; }; W.run = function (v) { fast = !!v; };
    W.act = function () { if (o.busy() || !can('atk')) return; if (big) return W.map(false); if (!playing) aim(); if (!playing && D.atDoor(st)) return o.onDoor(D.atDoor(st)); if (!playing && box(st.d)) return o.onBox(); next = { t: 'hit' }; route = []; go(); };
    // 使う側が進めた分（問題を解いて敵に当たった・宝箱が開いた）を見せる
    W.play = async function (ev) { if (playing || !on) return; playing = true; dirty = true; var toi = ev.some(function (e) { return e.t === 'flee' || e.t === 'hit'; }); if (toi) { if (next && next.t === 'hit') next = null; yasumi = 1e15; } try { await show(ev); } catch (x) { console.error(x); W.floor(); } if (toi) yasumi = performance.now() + 700; if (!on) return; o.onTurn(ev); playing = false; if (st.over) o.onOver(); else if (next || held) go(); };   // 動いている間に押した分も、続けて効く
    W.pot = function () { if (next && next.t === 'pot') return false; next = { t: 'pot' }; go(); return true; };   // false＝前の1つを まだ飲んでいない（歩いている間の2回押しで、2個減らさない）
    W.idle = function () { return !playing; };
    W.floor = function () { held = null; route = []; next = null; floor(); }; W.redraw = function () { base = o.art.cave(st.map, st.f); dim(); };
    // 大きい地図。もう一度押す・「とじる」・画面のどこをさわっても・歩いても・攻撃しても閉じる（開いたまま遊べなくならないように）
    W.map = function (v) { big = typeof v === 'boolean' ? v : !big; if (big) { held = null; route = []; } if (o.mini) o.mini.classList.toggle('big', big); if (o.onMap) o.onMap(big); };
    W.pos = function () { return [st.x, st.y]; }; W.state = function () { return st; };

    // ---- 絵 ----
    var cam = [0, 0], side = 0;
    var glow = (function () { var q = document.createElement('canvas'), z = q.getContext('2d'); q.width = q.height = 64; var r = z.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,176,84,.42)'); r.addColorStop(1, 'rgba(255,140,40,0)'); z.fillStyle = r; z.fillRect(0, 0, 64, 64); return q; })();
    // B＝1マスの横、V＝1マスのたて（奥行き）。ゆか → 暗がり → 行ごとに かべ・人 を奥から重ねる
    function draw() {
      var B = U * k, V = base.CH * k, w = c.width, h = c.height, hx = (me.x + 0.5) * B, hy = (me.y + 0.5) * V, foot = document.documentElement.classList.contains('gp') ? 0 : 1, seen = function (x, y) { return (st.seen[y] || '')[x] === '1'; };
      cam = [Math.round(hx - w / 2), Math.round(hy - h * (foot && h < 480 * dpr ? 0.46 : 0.5))]; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0812'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; var fx0 = Math.max(0, Math.floor(cam[0] / B)), fx1 = Math.min(D.W - 1, Math.floor((cam[0] + w) / B)), fy0 = Math.max(0, Math.floor(cam[1] / V)), fy1 = Math.min(D.H - 1, Math.floor((cam[1] + h) / V)); for (var ty = fy0; ty <= fy1; ty++) for (var tx = fx0; tx <= fx1; tx++) if (seen(tx, ty)) base.floor(g, tx, ty, tx * B - cam[0], ty * V - cam[1], B, V);
      var f = D.front(st), hot = D.foeAt(st, f.x, f.y); if (D.free(st, f.x, f.y)) { if (hot) { g.fillStyle = 'rgba(255,80,50,.28)'; g.fillRect(f.x * B - cam[0], f.y * V - cam[1], B, V); } g.strokeStyle = hot ? '#ff6a48' : 'rgba(255,255,255,.5)'; g.lineWidth = k * 0.9; g.strokeRect(f.x * B - cam[0] + k, f.y * V - cam[1] + k, B - 2 * k, V - 2 * k); }   // 向いている先
      g.imageSmoothingEnabled = true; g.drawImage(fog, -cam[0], -cam[1], D.W * B, D.H * V);
      if (st.sign && D.sees(st, st.sign.x, st.sign.y)) { var sx = (st.sign.x + 0.5) * B - cam[0], sy = (st.sign.y + 0.6) * V - cam[1], sr = B * (0.42 + (T.still ? 0 : Math.sin(bob * 6) * 0.05)); g.save(); g.translate(sx, sy); g.scale(1, 0.55); g.fillStyle = 'rgba(40,8,70,.75)'; g.beginPath(); g.arc(0, 0, sr, 0, 7); g.fill(); g.strokeStyle = '#c58bff'; g.lineWidth = k * 1.4; g.stroke(); g.restore(); }   // 敵が出てくる所の印
      var L = []; st.items.forEach(function (i) { if (seen(i.x, i.y)) L.push({ y: i.y - 0.3, d: function () { var p = st.box ? o.prop('box') : o.prop(i.k, i.t), z = B / p.u; g.drawImage(p, (i.x + 0.5) * B - cam[0] - p.width * z / 2, (i.y + 0.74) * V - cam[1] - (p.height - (p.dn || 0)) * z, p.width * z, p.height * z); } }); });
      var mochi = D.motsu ? D.motsu(st) : null; Object.keys(foes).forEach(function (n) { var u = foes[n], fo = st.foes.filter(function (z) { return z.i === +n; })[0], sl = fo && !fo.on; if (!D.sees(st, Math.round(u.x), Math.round(u.y))) return; var beh = fo && fo.x === st.x && fo.y === st.y - 1 ? 0.5 : 0; u.up = u.up == null || T.still ? beh : u.up + (beh - u.up) * 0.2;   // 主人公のすぐ奥の敵は、かくれないように少し上へ
        L.push({ y: u.y, d: function () {
        var F = o.foe(u.id), X = (u.x + u.dx + 0.5) * B - cam[0], Y = (u.y + u.dy + 0.7 - u.up) * V - cam[1]; g.globalAlpha = u.a; shade(X, Y, B); root.Walk.sprite(g, F[u.face] || F.img, X, Y + B * 0.06 - (sl || T.still ? 0 : Math.abs(Math.sin(bob * 2.4 + +n)) * B * 0.05), B * 1.45 * (F.wd && u.face !== 'img' ? 1.4 : 1), u.left === false, null, 0, F.wd && u.face !== 'img' ? [0.5, 0.953] : null); g.globalAlpha = 1;
        if (mochi === +n && o.egg && o.egg()) { var ez = B * 0.62, ei = o.egg(); g.globalAlpha = u.a; g.drawImage(ei, X - ez / 2, Y - ez * 0.86 + B * 0.06, ez, ez); g.globalAlpha = 1; }   // たまごを持っている子（勝てば もらえる）
        if (u.hp < 1 && u.a === 1) { g.fillStyle = '#2b1c10'; g.fillRect(X - B * 0.42, Y - B * 1.42, B * 0.84, k * 3); g.fillStyle = u.hp < 0.4 ? '#ff5a3a' : '#7ddc4a'; g.fillRect(X - B * 0.42 + k / 2, Y - B * 1.42 + k / 2, (B * 0.84 - k) * u.hp, k * 2); } if (sl) label(X + B * 0.3, Y - B * 1.15, 'Z', '#cfe6ff', B * 0.42); else if (fo && u.a === 1 && D.asks(st, fo)) label(X + B * 0.42, Y - B * 1.2, '？', '#ffe14d', B * 0.42);
      } }); });
      if (Math.abs(pal.x - me.x) + Math.abs(pal.y - me.y) > 0.2) L.push({ y: Math.min(pal.y - 0.01, o.friend.st > 1 ? me.y - 0.01 : 1e9), d: function () { var X = (pal.x + 0.5) * B - cam[0], Y = (pal.y + 0.68) * V - cam[1]; var fz = root.Ookisa && root.Ookisa.size(o.friend.img, o.friend.st, 'cave', root.WalkTall(o.hero, B * 1.55)) || B * 1.35; side = root.Ookisa ? root.Ookisa.slide(side, o.friend.st > 1 && Math.abs(pal.x - me.x - me.dx) < 0.5, function (d) { return D.free(st, st.px + d, st.py); }) : 0; X += side * B; shade(X, Y, B); root.Walk.sprite(g, o.friend.img, X, Y + fz * 0.047 - B * 0.013 - (me.on ? Math.abs(Math.sin(me.walk * 5)) * B * (T.still ? 0.06 : 0.12) : 0), fz, pal.flip !== !!o.friend.flip); } });
      L.push({ y: me.y, d: function () { var X = (me.x + me.dx + 0.5) * B - cam[0], Y = (me.y + me.dy + 0.7) * V - cam[1], H = o.hero, im = me.act && H.attack || H.img; shade(X, Y, B); if (me.ko && H.ko) { g.save(); g.translate(X, Y); if (!H.lay) { g.translate(0, -B * 0.3); g.rotate(-Math.PI / 2 * me.ko); g.translate(0, B * 0.6); } root.Walk.sprite(g, H.ko, 0, 0, B * 1.55 * (H.lay && H.body ? H.body[2] : 1), false, null, 0, H.lay ? H.body : null); g.restore(); return; } root.Walk.sprite(g, im, X, Y + B * 0.02, B * 1.55 * (H.body ? H.body[2] : 1), me.flip, me.on ? H.leg : null, me.walk * 9, H.body); } });
      L.sort(function (a, b) { return a.y - b.y; }); var j = 0, W = base.UP + base.CH, x0 = Math.max(0, Math.floor(cam[0] / B)), x1 = Math.min(D.W - 1, Math.floor((cam[0] + w) / B)), y0 = Math.max(0, Math.floor(cam[1] / V)), y1 = Math.min(D.H - 1, Math.ceil((cam[1] + h + base.UP * k) / V));
      for (var y = 0; y < D.H; y++) {
        if (y >= y0 && y <= y1) { for (var x = x0; x <= x1; x++) if (seen(x, y) && !D.free(st, x, y) && base.near(x, y)) { var X = x * B - cam[0], Y = (y + 1) * V - W * k - cam[1]; g.globalAlpha = D.sees(st, x, y) ? 1 : 0.5; if (g.globalAlpha < 1) { g.fillStyle = '#0b0812'; g.globalAlpha = 1; if (!D.free(st, x, y - 1)) g.fillRect(X, Y + base.UP * k, B, V); g.globalAlpha = 0.5; } base.wall(g, x, y, X, (y + 1) * V - cam[1], B); } g.globalAlpha = 1; }
        g.imageSmoothingEnabled = true; while (j < L.length && L[j].y < y + 0.999) L[j++].d();
      }
      g.globalCompositeOperation = 'lighter'; base.torch.forEach(function (q, n) { if (!seen(q[0], q[1]) || !D.sees(st, q[0], q[1])) return; var R = B * (2.5 + (T.still ? 0 : Math.sin(bob * 7 + n * 2) * 0.12)), X = (q[0] + 0.5) * B - cam[0], Y = (q[1] + 1) * V - 15 * k - cam[1]; g.drawImage(glow, X - R, Y - R, 2 * R, 2 * R); }); g.globalCompositeOperation = 'source-over';
      if (seen(st.door.x, st.door.y) && !st.open) label((st.door.x + 0.5) * B - cam[0], (st.door.y + 1) * V - base.UP * k * 1.12 - cam[1], 'あと' + D.need(st) + '問', '#ffe14d', B * 0.4);   // 扉に、残りの問題数を書いておく
      if (me.red > 0) { me.red -= 0.08; g.fillStyle = 'rgba(255,40,30,' + 0.28 * Math.max(0, me.red) + ')'; g.fillRect(0, 0, w, h); }
      fx.forEach(function (e) { var X = (e.x + 0.5) * B - cam[0], Y = (e.y + (e.me ? 1 : 0.2)) * V - cam[1]; if (e.spark) { g.strokeStyle = 'rgba(255,240,160,' + (1 - e.a) + ')'; g.lineWidth = k * 1.6; for (var i = 0; i < 6; i++) { var q = i * Math.PI / 3 + 0.4, r = B * (0.2 + e.a * 0.5); g.beginPath(); g.moveTo(X + Math.cos(q) * r * 0.5, Y - B * 0.2 + Math.sin(q) * r * 0.5); g.lineTo(X + Math.cos(q) * r, Y - B * 0.2 + Math.sin(q) * r); g.stroke(); } return; } g.globalAlpha = Math.min(1, (1 - e.a) * 2.5); label(X, Y - B * (0.7 + e.a * 0.7), e.t, e.c, B * 0.5 * e.z); g.globalAlpha = 1; });
    }
    function shade(X, Y, B) { g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(X, Y, B * 0.38, B * 0.12, 0, 0, 7); g.fill(); }
    function label(X, Y, t, col, z) { g.font = '900 ' + Math.round(z) + 'px "Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * 0.24; g.strokeStyle = '#2b1c10'; g.strokeText(t, X, Y); g.fillStyle = col; g.fillText(t, X, Y); }
    function frame(ms) {
      if (!on) return; requestAnimationFrame(frame); var dt = Math.min(60, ms - last || 0); last = ms; if (T.paused || o.busy()) { if (dirty) { dirty = false; draw(); } return; }
      var d = dt * T.boost, live = tw.length || fx.length || me.red > 0; bob += dt / 1000; tw.slice().forEach(function (q) { q.t += d; var p = Math.min(1, q.t / q.ms); q.f(p); if (p >= 1) { tw.splice(tw.indexOf(q), 1); q.ok(); } }); fx = fx.filter(function (e) { return (e.a += d / (e.spark ? 260 : 700)) < 1; });
      if (live || dirty || (!T.still && ms - shown > 90)) { shown = ms; dirty = false; draw(); }   // 止まっている間は、1秒に11回だけ描く（古い端末のため）
    }
    var KEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }; function kd(e) { var d = KEY[e.key]; if (!d) return; e.preventDefault(); if (!e.repeat && !o.busy()) W.press(d); } function ku(e) { if (KEY[e.key]) W.release(KEY[e.key]); } function blur() { held = null; }
    c.addEventListener('pointerdown', tap); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);
    var ro = new ResizeObserver(function () { size(); if (on && base) draw(); }); ro.observe(c); size(); floor();
    W.stop = function () { on = false; ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); };
    draw(); requestAnimationFrame(function (ms) { last = ms; frame(ms); }); root.Cave.now = W; return W;
  }
  root.Cave = { start: start, now: null };
})(this);
