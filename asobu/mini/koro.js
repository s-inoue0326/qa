// なぞって ころころ：となりどうしの玉を指でなぞって、注文の数（10・100・九九の答え）をつくる。決まりと動きは koro_core.js
(function (root) {
  'use strict';
  // TURN＝人数ごとの 1人の回数。2人から：1人に1つずつ 自分の箱（学年がちがってもよい）。1回でつくる★3つ（かけ算は長くつなぐ道が少ないので4つ）・まちがえた後★1つ、3つ以上つなぐと＋1、星の玉も＋1
  var TURN = [0, 10, 5, 4, 3], PAL = ['#ff8a8a', '#ffa94d', '#ffd43b', '#a9e34b', '#51cf8a', '#4dd4e6', '#74a8ff', '#b197fc', '#f58ad0'];
  root.Mini.add('koro', async function (X) {
    var T3 = X.T3, C = root.KoroCore, B = C.B, F = X.F, a = await Promise.all([X.load('koro'), X.load('../race/m/props.glb')]), P = a[0], R = a[1], art = X.opt.art || {}, sc = X.scene, cam = X.cam;
    var S = X.team({}), Gs = [], team = null, no = 0, all = 10, star = [0, 0, 0, 0], mode = 'menu', G = C.make(S.lv), t = 0, who = 0, OX = B.w / 2, own = [];
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function keep(o) { own.push(o); return o; }

    // ---- 場所 ----
    X.sky('#5cc0f7', '#d6f3ff', '#a7e07f'); sc.fog = null;
    var chute = at(X.mesh(P.chute), 0, B.h + 1.1, 0); var hill = at(X.mesh(P.hill), 0, -0.6, -1), crate = X.mesh(P.crate), pipe = at(X.mesh(P.pipe), 0, B.h, 0), step = at(X.mesh(P.step), 7.2, -0.6, 1.2), wood = new T3.Group(), inn = new T3.Group(), MI = 0; sc.add(hill, crate, pipe, chute, step, wood, inn);
    wood.add(X.many(R.tree, [[-9.5, -0.6, -5, 0, 0.9], [-14, 0.6, -8, 1, 1.1], [11, -0.6, -4.5, 2, 0.8], [15.5, 0.8, -8, 0, 1.1]]), X.many(R.bush, [[-7.2, -0.6, 0.6, 0, 0.8], [9.6, -0.6, 0.4, 1, 0.8]]), X.many(R.cloud, [[-15, 13, -26, 0, 1], [16, 16, -30, 0, 1.2]]), X.many(R.house1, [[-19, 0.6, -10, 0.4, 0.8]]));
    var pics = await Promise.all([X.pic(art.idle, 3), X.pic(art.joy || art.idle, 3)]), kid = at(new T3.Group(), 7.2, 0.4, 1.2), joy = 0; pics.forEach(function (p) { if (p) kid.add(p); }); sc.add(kid);

    // ---- 面：景色と、箱の中の うきわ・雪の坂 ----
    var redM = keep(new T3.MeshLambertMaterial({ color: '#ff5a4d' })), whiteM = keep(new T3.MeshLambertMaterial({ color: '#ffffff' })), snowM = keep(new T3.MeshLambertMaterial({ color: '#eaf5ff' }));
    var yu = X.yuka(6); sc.add(yu);   // 箱の前の 地面に 書いた「すること」
    async function men(m, i) {
      var D = root.Men, w = await D.set(X, m, { big: [[-11, -0.6, -6, 0.3, 1.1], [12, -0.6, -6.5, -0.3, 1]], mid: [[-8.6, -0.6, -2.6, 0, 0.9], [-14, 0.3, -7, 0, 1.1], [15.5, 0.5, -8, 0, 1.1]], low: [[-7.2, -0.6, 0.8, 0, 1], [9.8, -0.6, 0.6, 1, 1]], air: [[-13, 12, -26, 0, 1.1], [15, 15, -30, 0, 1.2]] }, [wood], 14); MI = i;
      D.tint(X, hill, w && { green: w.top, brown: w.side, gray: w.side }); D.tint(X, step, w && { green: w.top, brown: w.side }); inn.children.slice().forEach(function (o) { inn.remove(o); });
      var W = C.MEN[i]; (W.peg || []).forEach(function (p) { [[p[2], 0.9, redM], [p[2] * 0.62, 0.96, whiteM], [p[2] * 0.3, 1.02, redM]].forEach(function (q) { var c = new T3.Mesh(keep(new T3.CylinderGeometry(q[0], q[0], q[1], 20)), q[2]); c.rotation.x = Math.PI / 2; at(c, p[0] - OX, p[1], 0); inn.add(c); }); });
      if (W.cut) [1, -1].forEach(function (k) { var s = new T3.Shape(); s.moveTo(0, 0); s.lineTo(k * W.cut[0], 0); s.lineTo(0, W.cut[1]); s.lineTo(0, 0); inn.add(at(new T3.Mesh(keep(new T3.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false })), snowM), -k * OX, 0, -0.55)); });
      clear(); G = C.make(S.lv, null, MI);
    }

    // ---- 玉：形は1つ、色と顔（数の絵）は 数ごとに1つを使い回す ----
    var MAT = {}, FACE = {}, plane = keep(new T3.PlaneGeometry(1.7, 1.7)), earM = X.mat, ringM = keep(new T3.MeshBasicMaterial()), barM = keep(new T3.MeshBasicMaterial({ color: '#ffffff' }));
    function color(n) { return G.L.big === 9 ? PAL[n - 1] : '#' + new T3.Color(PAL[Math.floor(n / 10) - 1]).lerp(new T3.Color('#ffffff'), n % 10 ? 0.45 : 0).getHexString(); }   // 100のとき：20と25は同じ色あいで、25の方がうすい
    function mat(n) { var c = n ? color(n) : '#ffffff'; if (!MAT[c]) { MAT[c] = keep(X.mat.clone()); MAT[c].color.set(c); } return MAT[c]; }
    function face(n) {
      if (FACE[n]) return FACE[n]; var c = document.createElement('canvas'), x = c.getContext('2d'), s = String(n); c.width = c.height = 128; x.fillStyle = '#2b2340'; [-1, 1].forEach(function (d) { x.beginPath(); x.ellipse(64 + d * 19, 27, 6, 9, 0, 0, 7); x.fill(); }); x.fillStyle = 'rgba(255,110,130,.55)'; [-1, 1].forEach(function (d) { x.beginPath(); x.ellipse(64 + d * 36, 38, 8, 5, 0, 0, 7); x.fill(); });
      x.font = '900 ' + (s.length > 1 ? 62 : 78) + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#ffffff'; x.strokeText(s, 64, 80); x.fillStyle = '#2b2340'; x.fillText(s, 64, 80);
      var tx = keep(new T3.CanvasTexture(c)); tx.colorSpace = T3.SRGBColorSpace; return (FACE[n] = keep(new T3.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })));
    }
    var views = new Map(), dying = [];
    function view(b) {
      var v = views.get(b); if (v && v.n === b.n) return v; if (v) sc.remove(v.h); v = { n: b.n, h: new T3.Group(), pop: v ? 0.5 : 0, s: b.r }; v.roll = b.n ? X.mesh(P.ball, mat(b.n)) : X.mesh(P.star); if (b.n) { v.roll.add(X.mesh(P.ear)); var f = new T3.Mesh(plane, face(b.n)); f.position.set(0, 0, 0.53); f.renderOrder = 2; v.h.add(f); } v.h.add(v.roll); sc.add(v.h); views.set(b, v); return v;
    }
    var rings = new T3.InstancedMesh(P.ring.g, ringM, 10), bars = new T3.InstancedMesh(keep(new T3.BoxGeometry(1, 0.26, 0.01)), barM, 8), M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), W = new T3.Vector3(); rings.frustumCulled = bars.frustumCulled = false; sc.add(rings, bars); (function () { var c = new T3.Color(); for (var i = 0; i < 10; i++) rings.setColorAt(i, c.set(i < 8 ? '#fff27a' : i < 9 ? '#2b5bff' : '#ffffff')); })();   // 0〜7 なぞった玉、8 キーで えらんでいる玉、9 ヒントの玉
    function lines() {
      for (var i = 0; i < 10; i++) { var pick = mode === 'pick', b = i < 8 ? path[i] : i < 9 ? pick && cur && !cur.dead && cur : pick && tipBall, c = path[i], d = path[i + 1]; M.compose(V.set(b ? b.x - OX : 0, b ? b.y : -99, 0.3), Q.identity(), W.setScalar(b ? b.r * (i === 8 ? 1.18 : 1.06) : 0.001)).multiply(P.ring.m); rings.setMatrixAt(i, M); if (i > 7) continue; var l = c && d ? Math.hypot(d.x - c.x, d.y - c.y) : 0; M.compose(V.set(l ? (c.x + d.x) / 2 - OX : 0, l ? (c.y + d.y) / 2 : -99, 0.63), Q.setFromEuler(E.set(0, 0, l ? Math.atan2(d.y - c.y, d.x - c.x) : 0)), W.set(l || 0.001, 1, 1)); bars.setMatrixAt(i, M); }
      rings.instanceMatrix.needsUpdate = bars.instanceMatrix.needsUpdate = true;
    }

    // ---- 1コマ ----
    function camera() { var tn = Math.tan(17 * Math.PI / 180), tall = cam.aspect < 0.9, low = X.h < 480, d = Math.max((low ? 6.9 : 7.4) / tn, (tall ? 5.5 : 6.4) / (tn * cam.aspect)) + 1, y = low ? 5.2 : tall ? 5 : 5.1; cam.fov = 34; cam.updateProjectionMatrix(); if (tall) yu.put(0, -0.1, 3.4, 1.15); else yu.put(-7.3, 0.75, 2.2, 0.85); yu.rotation.x = tall ? 0.42 : 0.75; cam.position.set(mode === 'menu' && !X.still ? Math.sin(t * 0.3) * 1.2 : 0, y + 1.2, d); cam.lookAt(0, y, 0); }
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); G.step(dt); var hit = 0; G.ev.splice(0).forEach(function (e) { hit = Math.max(hit, e.v); }); if (hit > 9) X.tone(150 + Math.random() * 60, 0.07, Math.min(0.06, hit * 0.004), 'triangle', 90);
      G.balls.forEach(function (b) { var v = view(b), on = path.indexOf(b) >= 0, s = b.r * (on ? 1.08 : 1); v.pop = Math.max(0, v.pop - dt); if (v.pop) s *= 1 + Math.sin(v.pop * 12) * 0.2; if ((b === tipBall || b === tip2) && !X.still) s *= 1 + Math.sin(t * 9) * 0.07; v.h.position.set(b.x - OX, b.y, on ? 0.62 - 0.5 * s : 0); v.h.scale.setScalar(s); if (b.n) v.roll.rotation.z = b.a; else v.roll.rotation.z = Math.sin(t * 4) * 0.15; });
      views.forEach(function (v, b) { if (b.dead) { views.delete(b); dying.push({ v: v, t: 0, x: b.x - OX, y: b.y, to: b.to2 || [b.x - OX, b.y], r: b.r }); } });
      dying = dying.filter(function (d) { d.t += dt / 0.32; var u = Math.min(1, d.t), k = u * u; d.v.h.position.set(d.x + (d.to[0] - d.x) * k, d.y + (d.to[1] - d.y) * k, 0.7 + u); d.v.h.scale.setScalar(d.r * (1 + 0.25 * Math.sin(u * Math.PI)) * (u < 1 ? 1 - k * 0.6 : 0.001)); if (u < 1) return true; sc.remove(d.v.h); return false; });
      chute.position.x = X.still ? 0 : Math.sin(t * 1.3) * 0.25; if (pics[0]) pics[0].visible = !(joy && pics[1]); if (pics[1]) pics[1].visible = !!joy; kid.position.y = 0.4 + (joy && !X.still ? Math.abs(Math.sin(t * 10)) * 0.5 : 0); lines(); camera();
    }

    // ---- なぞる：指でつなぐ。1つ前へ もどると 取り消し。はなしたら 決まり。玉の無い所ではなしたら やめる（数に入れない） ----
    var cv = X.$('canvas'), path = [], pid = null, cur = null, tipBall = null, tip2 = null, done = null, first = true, miss = 0, log = [];
    function spot(e) { var r = cv.getBoundingClientRect(), v = new T3.Vector3((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, 0.5).unproject(cam), o = cam.position, k = (0.4 - o.z) / (v.z - o.z), x = o.x + (v.x - o.x) * k + OX, y = o.y + (v.y - o.y) * k, best = null, bd = 9; G.balls.forEach(function (b) { var d = Math.hypot(b.x - x, b.y - y); if (d < b.r * 0.98 && d < bd) { bd = d; best = b; } }); return best; }
    function expr(p) { return G.L.same ? p.length + 'こ' : p.map(function (b) { return b.n; }).join(G.L.mul ? ' × ' : ' ＋ '); }
    function add(b) { if (!b || path[path.length - 1] === b) return; if (path.length > 1 && path[path.length - 2] === b) { path.pop(); X.tone(380, 0.06, 0.06); } else if (path.length < 8 && G.can(path, b)) { path.push(b); X.tone(420 * Math.pow(1.12, path.length), 0.12, 0.1, 'triangle'); } else return false; X.tip(path.length ? expr(path) : ''); return true; }
    function pd(e) { if (mode !== 'pick' || pid != null || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); var b = spot(e); if (!b) return; cur = null; path = []; if (!b.n) return boom(b); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} add(b); }
    function pm(e) { if (e.pointerId === pid && mode === 'pick') add(spot(e)); }
    function pu(e) { if (e.pointerId !== pid) return; pid = null; if (e.type === 'pointercancel' || mode !== 'pick' || X.$('.mi-ov') || !spot(e) && G.sum(path) !== G.to) { path = []; if (mode === 'pick') guide(); return; } fire(); }
    var EV = [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu]]; EV.forEach(function (x) { cv.addEventListener(x[0], x[1]); });
    // キーボード・コントローラー：上下左右で玉をえらび、A でつなぐ。最後の玉で もう一度 A なら 決まり、B で やめる
    function btn(k, on) {
      if (!on || mode !== 'pick') return; if (k === 'B') { path = []; return guide(); } if (!cur || cur.dead) cur = G.balls.slice().sort(function (x, y) { return y.y - x.y; })[0];
      if (k === 'A') { if (!cur.n) { path = []; return boom(cur); } if (path[path.length - 1] === cur) return path.length > 1 ? fire() : null; if (!add(cur)) { X.tone(160, 0.12, 0.08, 'square'); var v = views.get(cur); if (v) v.pop = 0.4; } return; } if (!/^[lrud]$/.test(k)) return;
      var best = null, bd = 99, dx = k === 'l' ? -1 : k === 'r' ? 1 : 0, dy = k === 'd' ? -1 : k === 'u' ? 1 : 0; G.balls.forEach(function (b) { if (b === cur) return; var x = b.x - cur.x, y = b.y - cur.y, f = x * dx + y * dy, s = Math.abs(x * dy) + Math.abs(y * dx); if (f > 0.3 && f + s * 1.8 < bd) { bd = f + s * 1.8; best = b; } }); if (best) { cur = best; X.snd('tap'); }
    }

    // ---- 記録：2こでつくった・まちがえた時だけ「7 と いくつで 10？」「4 × □ ＝ 24」と同じ問題として残す ----
    function note(p, good) {
      if (G.L.same || p.length !== 2) return null; var x = p[0].n, ans = G.L.mul ? G.to / x : G.to - x, q; if (ans < 1 || ans % 1 || x > 9 || !G.L.mul && G.L.to[0] !== 10 || G.L.mul && (ans < 2 || ans > 9)) return null;
      q = G.L.mul ? { step: 10, k: 'd' + G.to + '/' + x, q: x + ' × □ ＝ ' + G.to + ' □は？', see: { t: 'mul', n: [x, ans] } } : { step: 1, k: '10-' + x, q: x + ' と いくつで 10？', see: { t: 'add', n: [x, ans] } }; q.a = String(ans); q.c = [ans]; [p[1].n, ans + 1, ans - 1, ans + 2, ans + 3].forEach(function (v) { if (q.c.length < 4 && v > 0 && q.c.indexOf(v) < 0) q.c.push(v); }); q.c = q.c.map(String).sort(); q.full = G.L.mul ? x + ' × ' + ans + ' ＝ ' + G.to : x + ' ＋ ' + ans + ' ＝ 10'; return q;
    }
    function fire() {
      var p = path, two = who > 0, many = team.n > 1, e, z; if (p.length < 2) { path = []; return guide(); } e = p[p.length - 1]; var q = note(p), s = expr(p), old = first; z = G.trace(p, 0, first); path = [];
      var over = G.L.mul ? z.v > G.to || G.to % z.v : z.v > G.to; if (old && q && !two && X.opt.onAnswer && (z.ok || over)) try { X.opt.onAnswer(q, z.ok, { ok: z.ok, pick: String(p[1].n), sec: 0 }); } catch (err) { console.error(err); }
      if (!z.ok) { first = false; miss++; X.snd('put'); p.forEach(function (b) { var v = views.get(b); if (v) v.pop = 0.4; }); var d = G.to - z.v; X.msg((G.L.same ? s : s + ' ＝ ' + z.v) + '<small>' + (G.L.mul ? (d > 0 ? G.to + 'より 小《ちい》さい' : G.to + 'より 大《おお》きい') : d > 0 ? 'あと ' + d : d === 0 ? '' : -d + ' 多《おお》い') + '</small>', 'dg', 1.8); if (miss > 1) { var h = G.find(G.to, 2) || G.find(G.to, 4); tipBall = h && h[0]; tip2 = miss > 3 && h ? h[1] : null; } return guide(); }
      log.push({ q: X.mine({ full: G.L.same ? s : s + ' ＝ ' + G.to }, who), ok: old }); var sr = (old ? (G.L.mul ? 4 : 3) : 1) + (old && p.length > 2 ? 1 : 0); star[who] += sr; no++; save(); mode = 'show'; tipBall = tip2 = null; var ex = e.x - OX, ey = e.y; p.forEach(function (b) { b.to2 = [ex, ey]; }); joy = 1.4; X.tip(''); hud(); X.snd(p.length > 2 ? 'friend' : 'get'); X.burst(ex, ey, 1.4, 14 + p.length * 8, 4); X.msg((G.L.same ? s : s + ' ＝ ' + G.to) + '！<small>＋' + (many ? sr + '★' : z.pt + '点《てん》') + (z.star ? ' 星《ほし》の玉《たま》が 出《で》た！' : p.length > 2 ? ' ' + p.length + 'つ つなげた！' : '') + '</small>', 'ok dg', 1.9); var f = done; done = null; X.later(f, 1100);
    }
    function boom(s) { var z = G.boom(s); X.snd('friend'); joy = 1.2; X.burst(s.x - OX, s.y, 1.4, 50, 7); star[who]++; X.msg('星《ほし》の玉《たま》！<small>＋' + (team.n > 1 ? '1★' : z.pt + '点《てん》') + '</small>', 'ok dg', 1.4); tipBall = tip2 = null; mode = 'show'; path = []; hud(); X.tip(''); var f = again; X.later(f, 500); }

    // ---- 表示 ----
    function goal() { return (G.L.same ? 'おなじ いろを <b>' + G.to + '</b>こ つなごう' : (G.L.mul ? 'かけて' : 'たして') + ' <b>' + G.to + '</b>' + F('を つくろう')) + '<small>' + F('あと ' + Math.max(0, Math.ceil((all - no) / (team ? team.n : 1))) + '回《かい》') + '</small>'; }
    function hud() {
      if (+S.n > 1) X.heads(star.slice(0, +S.n), '★').classList.add('ko-s'); else X.heads([G.score[0]], '点《てん》').classList.add('ko-s');
      var g = X.$('.ko-g'); if (!g) { g = document.createElement('div'); g.className = 'ko-g'; g.setAttribute('role', 'status'); X.hud.appendChild(g); } g.style.visibility = G.to ? '' : 'hidden'; g.innerHTML = goal();
    }
    function guide() { X.tip(G.L.same && (tipBall || miss || G.turn < 2 && cam.aspect >= 0.9) ? tipBall ? '白《しろ》い輪《わ》の 玉《たま》から おなじ色《いろ》を つなごう' : 'おなじ 色《いろ》の 玉《たま》を ' + G.to + 'こ 指《ゆび》で つなごう' : G.L.same ? '' : tip2 ? 'ヒント：' + tipBall.n + 'から ' + tip2.n + 'へ つないでみよう' : tipBall ? 'ヒント：白《しろ》い輪《わ》の ' + tipBall.n + 'から つないでみよう' : G.balls.some(function (b) { return !b.n; }) ? '星《ほし》の玉《たま》を タッチすると まわりが 消《き》えるよ' : miss ? 'もう一度《いちど》 なぞってみよう' : cam.aspect < 0.9 ? '' : G.turn < 2 ? 'となりの玉《たま》を 指《ゆび》でなぞって ' + G.to + 'をつくろう。1回目《かいめ》で できると 点《てん》が高《たか》い' : ''); }

    // ---- 1ゲーム ----
    var again = null;
    function calm() { return new Promise(function (ok) { (function f() { if (G.calm()) ok(); else X.later(f, 80); })(); }); }
    function clear() { views.forEach(function (v) { sc.remove(v.h); }); views.clear(); dying.forEach(function (d) { sc.remove(d.v.h); }); dying = []; path = []; pid = null; cur = tipBall = tip2 = null; }
    async function turn(keepTo) {
      mode = 'show'; X.tip('玉《たま》が 落《お》ちてくるよ'); await calm(); if (!keepTo || !G.find(G.to, 4)) { first = true; miss = 0; var ch = G.order(); if (ch) { X.msg('玉《たま》の数《かず》が かわったよ', 'dg', 1.2); await X.wait(900); } }
      hud(); mode = 'pick'; guide();
    }
    // 1人ずつの箱：玉の場所と数だけ おぼえて 入れかえる
    function box(lv, o) { var g = C.make(lv, null, MI); if (o) { o.b.forEach(function (b) { var q = g.add(b[0], b[1], b[2]); q.t = 1; q.vx = q.vy = 0; }); g.score = o.s; g.turn = o.t; g.to = o.to; } return g; }
    function save() { X.mark({ no: no, st: team.st, star: star, box: Gs.map(function (g) { return { b: g.balls.map(function (b) { return [b.n, b.x, b.y]; }), s: g.score, t: g.turn, to: g.to }; }) }); }
    async function game() {
      var re = X.re, n; X.re = null; team = X.begin(S, re && re.st); n = team.n; all = TURN[n] * n; log = X.log = re ? re.log : []; star = re ? re.star : [0, 0, 0, 0]; no = re ? re.no : 0; Gs = Array.from({ length: n }, function (_, i) { return box(X.lv(S, i), re && re.box[i]); }); clear(); G = Gs[(team.st + no) % n]; X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.puzzle ? 'puzzle' : 'field'); hud();
      again = function () { turn(true); }; save();
      while (no < all) { who = (team.st + no) % n; if (G !== Gs[who]) { clear(); G = Gs[who]; } first = true; miss = 0; var got = new Promise(function (ok) { done = ok; }); if (n > 1) X.turn(who, 1.1); await turn(false); await got; }
      await X.wait(500); await finish();
    }
    async function finish() {
      var many = team.n > 1, s = Gs[0].score[0], m = Gs[0].L.medal, mine = log.filter(function (x) { return !x.q.two; }), medal = s >= m[1] ? '金《きん》メダル' : s >= m[0] ? '銀《ぎん》メダル' : '銅《どう》メダル'; mode = 'menu'; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.ko-g').forEach(function (e) { e.style.display = 'none'; }); X.tip(''); X.bgm('win'); joy = 6; X.burst(0, 6, 2, 70, 6);
      if (await X.done({ game: 'koro', lv: S.lv, t: 'ころころ 終《お》わり！', medal: medal, v: many ? star.slice(0, team.n) : [s], u: many ? '★' : '点《てん》', more: many ? '' : X.score(log, false) + (s >= m[1] ? '' : '<br>' + (s >= m[0] ? '金《きん》' : '銀《ぎん》') + 'は ' + (s >= m[0] ? m[1] : m[0]) + '点《てん》から。3つ、4つと 長《なが》くつなぐと 点《てん》が高《たか》いよ'), right: X.stars(log, 0), total: mine.length, log: log })) start();
    }
    async function start() {
      mode = 'menu'; team = null; clear(); G = C.make(S.lv); who = 0; X.bgm('town');
      await X.menu('なぞって ころころ', 'となりの 玉《たま》を なぞろう。<br>数《かず》が できると 消《き》えるよ。', X.rows(), S); game();
    }
    return { men: men, start: start, guide: function () { if (mode !== 'pick' || pid != null) return null; var l = G.find(G.to, 4); return l && { k: 'same', once: true, path: l.map(function (b) { return X.px(b.x - OX, b.y, 0.4); }), say: 'おなじ 色《いろ》を ' + G.to + 'こ つないでね' }; }, tick: tick, S: S, btn: btn, pick: function () { clear(); G = C.make(S.lv, null, MI); }, mode: function () { return mode; }, get core() { return G; }, end: function () { EV.forEach(function (x) { cv.removeEventListener(x[0], x[1]); }); clear(); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
