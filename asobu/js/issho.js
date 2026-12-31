// いっしょの せかい：同じ家で遊んでいる子の姿を、自分の冒険の地図に重ねて見せる（本人 2026-12-30「同時に同じ世界にプレイヤーを表示」「進み具合がちがっても邪魔にならないように」）
// 決まり（README「いっしょの せかい」）：
//   ・重ねるのは「姿と位置と動き」だけ。地図・敵・宝箱・家・物語・景色は、それぞれ自分の物のまま。当たり判定・出来事・記録には何も入れない
//   ・相手が、自分のまだ行けない所・別の画面にいる時は出さず、小さい顔の印だけにする。行けるかは「見る側」が自分の地図で決める（章や進み具合は送らない）
//   ・送る物：見た目の番号・マスの道のり・絵の合図だけ。名前・レベル・章・正解数・お金は送らない
//   ・だれもいない・つながらない時は、何も出さず、1人の冒険のまま
// つなぐのは mini/heya.js の room 'mori'。Issho.Core＝計算だけ（点検は test/issho.js）
(function (root) {
  'use strict';
  var KEEP = 24, MAXD = 8000, STEP = 330, SIG = ['👋', '👏', '😆'], ICON = 1800;
  function num(v, a, b) { return typeof v === 'number' && isFinite(v) && v >= a && v <= b; }
  // ---- 自分の道のり ---- [時刻, x, y] を新しい順でなく、古い順に持つ
  function trail() {
    var L = [], R = {}; R.list = L;
    R.add = function (t, x, y) { var q = L[L.length - 1]; if (q && q[1] === x && q[2] === y) return false; L.push([Math.round(t), x, y]); if (L.length > KEEP) L.shift(); return true; };
    R.cut = function (now, ms) { var i = L.length - 1; while (i > 0 && now - L[i][0] < ms) i--; return L.slice(i); };   // ms 前から今までの分（と、その1つ前）
    return R;
  }
  // ---- 届いた道のりを、少しおくれて同じ速さでたどる ---- 中継だけの時は2秒に1回しか来ないので、来るまでの間もとぎれないだけの おくれ（D）を、届き方から自分で決める
  function ghost() {
    var P = [], G = { D: 400, fast: false }, last = -1, lastAt = 0, slow = 0, base = null, gap = [], play = null, was = 0;
    // t＝相手の時計の「今」、p＝道のり、now＝こちらの時計
    G.hear = function (t, p, now) {
      if (!num(t, 0, 1e14)) return false; if (t <= last) { return false; }
      var r = now - t; slow = base !== null && r - base > 3000 ? slow + 1 : 0; if (slow > 5) { base = null; gap = []; slow = 0; } base = base === null ? r : Math.min(base + 2, r);                                                     // いちばん早く届いた時の、時計の差
      if (lastAt) { gap.push(now - base - last); if (gap.length > 6) gap.shift(); } else gap.push(r - base); last = t; lastAt = now;   // 次が届く直前に、手もとの物がどれだけ古かったか
      (Array.isArray(p) ? p : []).slice(-KEEP).forEach(function (q) { if (!Array.isArray(q) || !num(q[0], 0, 1e14) || !num(q[1], 0, 200) || !num(q[2], 0, 200) || q[1] % 1 || q[2] % 1) return; var z = P[P.length - 1]; if (z && q[0] <= z[0]) return; P.push([q[0], q[1], q[2]]); }); if (P.length > 80) P = P.slice(-80); return true;
    };
    // fast＝直接つながっている。動いた時はすぐ届くので、おくれは短くてよく、何も来ない間は「動いていない」と分かる
    // 今の場所。{ x, y（小数）, tx, ty（向かっているマス）, fx, fy（出たマス）, k（0〜1）, go（歩いている）, hop（飛んだ） }
    G.at = function (now) {
      if (!P.length || base === null) return null; var want = G.fast ? 260 : Math.min(MAXD, Math.max.apply(null, gap.concat(150)) + 120), dt = Math.max(0, now - was), to = now - base - want; was = now;   // 見せる時計（play）は、目ざす時刻との差を、まだ届いていない先へは進まずに、歩く速さが変わって見えない程度（0.8〜1.3倍）で つめる。大きくずれた時だけ飛ぶ
      if (play === null || Math.abs(to - play - dt) > 6000) play = to; else play += dt * Math.max(0.8, Math.min(1.3, 1 + (to - play - dt) / 1500)); if (!G.fast) play = Math.min(play, last); var T = play; G.D = now - base - play; while (P.length > 2 && P[1][0] <= T - STEP) P.shift();
      var i = 0; while (i < P.length - 1 && P[i + 1][0] <= T) i++; var a = P[i], b = P[i + 1]; if (!b) { b = a; a = P[i - 1] || a; if (T >= b[0]) return { x: b[1], y: b[2], tx: b[1], ty: b[2], fx: a[1], fy: a[2], k: 1, go: false }; return null; }
      var far = Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 1, st = Math.max(a[0], b[0] - STEP), k = far ? 0 : Math.max(0, Math.min(1, (T - st) / Math.max(1, b[0] - st)));   // 時刻は「着いた時」。着く前の STEP の間に歩く
      return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, tx: k > 0 ? b[1] : a[1], ty: k > 0 ? b[2] : a[2], fx: a[1], fy: a[2], k: k, go: k > 0 };
    };
    G.old = function (now) { return lastAt ? now - lastAt : 1e9; }; G.clear = function () { P = []; base = null; gap = []; play = null; last = -1; lastAt = 0; };
    return G;
  }
  // ---- 自分の地図で、歩いて行ける所 ---- M＝field.js の地図、st＝今の状態。返す see(x, y)＝相手を出してよいマス（近くへ よけた [x, y]）か null
  function reach(M, st, from) {
    var sol = M.solids(st), K = M.key, R = {}, q = [from], c; R[K(from[0], from[1])] = 1;
    while ((c = q.pop())) [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) { var x = c[0] + d[0], y = c[1] + d[1], k = K(x, y); if (R[k] || !M.free(x, y, sol)) return; R[k] = 1; q.push([x, y]); });
    M.F.ev.forEach(function (e) { if (!(st.hide && st.hide(e))) M.blocksOf(e, st).forEach(function (p) { delete R[K(p[0], p[1])]; }); });   // 人・敵・宝箱と重ならないように、そのマスには立たせない
    var NEAR = [[0, 0], [0, 1], [-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]];
    var U = {}; M.F.ev.forEach(function (e) { if (!(st.hide && st.hide(e))) M.blocksOf(e, st).forEach(function (p) { U[K(p[0], p[1] + 1)] = 1; }); });
    function see(x, y) { for (var i = 0; i < NEAR.length; i++) { var a = x + NEAR[i][0], b = y + NEAR[i][1]; if (R[K(a, b)]) return [a, b]; } return null; }
    see.ura = function (x, y) { return !!U[K(x, y)]; }; return see;   // ura＝すぐ後ろに看板・人・宝箱があるマス。相手をうすくして、隠さない
  }
  function look(w) { var o = {}; if (!w || typeof w !== 'object') return o; ['h', 'o', 'a', 'w', 'f', 's'].forEach(function (k) { var v = w[k]; if (typeof v === 'number' && isFinite(v) || typeof v === 'string' && v.length < 24) o[k] = v; }); return o; }
  var Core = { trail: trail, ghost: ghost, reach: reach, look: look, SIG: SIG, STEP: STEP }; if (typeof module !== 'undefined') { module.exports = Core; return; }

  var COL = ['#ff8a1f', '#2fb457', '#b45cff', '#2f8dff', '#ff5a8a', '#c9a100'], PAGE = Math.floor(Math.random() * 1e9), T = root.Clock, H = null, X = null, me = null, peers = {}, road = null, sig = [0, 0], idle = 0, chip = null, tray = 0, seeF = null, seeAt = 0, openAt = 0, awayAt = 0, evAt = 0, linked = null, tryAt = 0, timer = 0, lastSig = 0, heard = 0, key = '';
  function now() { return Date.now(); }   // 眠っている間も進む時計。相手とは、差だけを見る
  function here() { return X && X.here(); }                                                          // 地図を歩ける画面にいる時の、今のマス。戦い・問題・別の画面・止まっている間は null
  // 相手に「地図にいる」と伝えてよいか。地図の上に重なるミニゲームの間と、話・店などが3秒より長い時は「どこかで冒険中」にする
  function out() { var h = here(); if (!h || X.play()) return null; if (!X.ev()) { evAt = 0; return h; } evAt = evAt || now(); return now() - evAt > 3000 ? null : h; }
  function lost(p) { return p.g.old(now()) > (p.g.fast ? 5000 : 13000); }   // しばらく何も届かない子は、姿を出さない
  // 送る物
  function pack(ms) { var h = out(), t = now(); return { v: 1, b: PAGE, t: t, m: h ? 1 : 0, p: h ? road.cut(t, ms) : [], e: sig, w: me }; }
  function live() { return Object.keys(peers).map(function (k) { return peers[k]; }).filter(function (p) { return p.on; }); }
  // 中継を見に行く間：だれもいない＝8秒、直接つながっている・どちらかが地図の外＝6秒、中継だけで一緒に歩く＝2秒（だれも動いていなければ4秒）
  function pace() { var l = live(); if (document.hidden) return 12000; if (!l.length) return 8000; if (!here() || !l.some(function (p) { return p.m && !H.direct(p.id); })) return 6000; return now() - Math.max(idle, heard) < 9000 ? 2000 : 4000; }
  // 絵は、その子の分を自分で持っておく（服の絵は着がえると片づけられるため）
  function read(p, u, k) { var key0 = p.k; u.then(function (s) { var i = new Image(); i.onload = function () { if (p.k !== key0) return; p[k] = i; if (k === 'im') faces(); }; i.src = s; }).catch(function (e) { console.error(e); }); }
  function hear(id, d, fast) {
    if (!d || d.v !== 1) return; var p = peers[id], t = now(); if (!p) { if (Object.keys(peers).length >= 6) return; p = peers[id] = { id: id, g: ghost(), m: 0, a: 0, e: null, sig: null, hist: [], side: 0, walk: 0, on: true }; }
    if (p.b !== d.b) { p.b = d.b; p.g.clear(); p.e = null; }   // 相手がページを開き直した
    if (!fast && H && H.direct(id) && p.g.fast) return p.at = t, undefined; if (!p.g.hear(d.t, d.p, t)) return; p.g.fast = !!fast; if (d.m && p.lm !== (d.p && d.p.length ? String(d.p[d.p.length - 1]) : '')) { p.lm = String(d.p[d.p.length - 1]); heard = t; } p.m = d.m ? 1 : 0; p.on = true; p.at = t; var w = look(d.w), k = JSON.stringify(w); if (p.k !== k) { p.k = k; p.w = w; p.h = X.hero(w); p.f = X.pal(w); p.im = p.fi = null; read(p, p.h.make || Promise.resolve(p.h.idle), 'im'); read(p, Promise.resolve(p.f.idle), 'fi'); chipPut(); }
    var e = Array.isArray(d.e) ? d.e : [0, 0]; if (p.e !== null && num(e[0], 0, 1e9) && e[0] > p.e && SIG[e[1]]) { p.sig = { k: e[1], t: t }; if (p.show && here() && !X.ev() && !X.play() && t - lastSig > 5000) { lastSig = t; X.sound('put'); } chipWave(p, e[1]); } p.e = num(e[0], 0, 1e9) ? e[0] : 0;
  }
  function list(l) { var by = {}; l.forEach(function (o) { by[o.id] = 1; hear(o.id, o.me); }); Object.keys(peers).forEach(function (id) { var p = peers[id]; if (!by[id] && !(H && H.err) && !(H && H.direct(id))) p.m = 0; if (!by[id] && !(H && H.direct(id)) && now() - p.at > 20000) { delete peers[id]; chipPut(); } }); }
  function open() { if (H && !H.closed || !root.Heya) return; peers = {}; H = root.Heya.make({ room: 'mori', get me() { return pack(6500); }, list: list, msg: function (id, m) { hear(id, m, H && H.direct(id)); }, hiroba: pace }); openAt = now(); }
  function close() { if (H) { H.close(); H = null; } peers = {}; chipPut(); }
  function cast() { if (H && !H.closed) H.cast(pack(6500)); }
  // 0.5秒ごとの見回り。地図から4分離れたら、つなぐのをやめる（もどった時に つなぎ直す）
  function tick() {
    if (!X) return; if (Issho.ng) { if (H) close(); return; } var h = out(), t = now(), was = tick.h; if (here()) awayAt = 0; else if (!awayAt) awayAt = t; if (!H || H.closed) { if (linked === X && out() && !X.off() && t - tryAt > 4000) { tryAt = t; awayAt = 0; open(); chipPut(); } return; } if (X.off() || awayAt && t - awayAt > 240000) return close(); if (!!h !== was) { tick.h = !!h; cast(); H.poke(); } else if ((tick.n = (tick.n || 0) + 1) % 2 === 0) cast(); chipTurn();
  }
  var Issho = { Core: Core };
  // 地図を開くたびに呼ぶ。E＝{ me, hero(見た目)→{ idle, leg, body, make＝あとから できる絵の場所 }, pal(見た目)→{ idle, flip }, map, state(), here()→[x, y] か null, ev()→話や店の間か, play()→地図の上に重なる遊びの間か, off()→出さない時, sound(名前), chip＝顔の印を置く所, link()→つながっているか, script() }
  Issho.start = function (E) {
    X = E; chip = null; key = ''; me = look(E.me); if (!road) road = trail(); seeF = null; if (!timer) timer = setInterval(safe(tick), 500); if (E.off()) return close();
    E.link().then(function (ok) { if (!ok || X !== E) return; return E.script().then(function () { if (X === E && !E.off()) { linked = E; open(); chipPut(); } }); }).catch(function () {});
  };
  Issho.step = function (p) { if (!X || !road) return; if (road.add(now(), p[0], p[1])) { idle = now(); cast(); } };
  Issho.stop = close; Issho.live = live; Issho.room = function () { return H; };
  Issho.wave = function (k) { if (!H || now() - (Issho.at || 0) < 2000) return false; Issho.at = now(); sig = [Math.max(sig[0] + 1, Math.floor(Date.now() / 1000) % 1e8), k]; Issho.mine = { k: k, t: now() }; X.sound('tap'); cast(); if (live().some(function (p) { return !H.direct(p.id); })) H.poke(); return true; };

  // ---- 地図に重ねる ---- walk.js の extras の形。M＝地図、my＝自分のマス
  function color(p) { var l = live().map(function (q) { return q.id; }).concat(H ? H.id : []).sort(); return COL[l.indexOf(p.id) % COL.length] || COL[0]; }
  // ここで何か起きても、自分の地図は止めない（姿を出すのをやめて、1人の冒険を続ける）
  function safe(f) { return function () { try { return f.apply(null, arguments); } catch (e) { if (!Issho.ng) console.error(e); Issho.ng = String(e && e.message || e); return false; } }; }
  Issho.extras = function () { if (Issho.ng) return []; var l = safe(extras)() || []; l.forEach(function (o) { var f = o.draw; o.draw = safe(function (g, x, y, B) { g.save(); try { return f(g, x, y, B) || true; } finally { g.restore(); } }); }); return l; };
  function extras() {
    var out = [], h = here(), t = now(); if (!X || !h) return out;
    if (Issho.mine && t - Issho.mine.t < ICON) out.push({ x: h[0], y: h[1], size: 1, draw: function (g, x, y, B) { var s = Issho.mine; return function () { var W = root.Walk.now, d = W && W.lit && W.canvas.width / W.canvas.clientWidth; bubble(g, d ? W.lit[0] * d : x, (d ? W.lit[1] * d : y) - B * 2.15, B, s, '#14285e'); }; } });
    var l = live(); if (!l.length) return out; if (!seeF || t - seeAt > 1500) { seeAt = t; seeF = reach(X.map, X.state(), h); }
    l.forEach(function (p) {
      var q = p.m && !lost(p) && p.g.at(t), a = q && seeF(q.tx, q.ty), im = p.im, ok = !!(a && im), dt = Math.min(80, t - (p.dt || t)); p.dt = t; p.a = Math.max(0, Math.min(1, p.a + (ok ? dt : -dt) / 350)); p.show = ok; if (!q) { p.pos = null; p.fol = null; p.hist = []; }
      if (ok) {                                    // 自分の地図では立てないマスなら、となりへ よけた所へ向かう
        var b = q.k < 1 && seeF(q.fx, q.fy) || a, X1 = b[0] + (a[0] - b[0]) * q.k, Y1 = b[1] + (a[1] - b[1]) * q.k, P = p.pos; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 2) { X1 = a[0]; Y1 = a[1]; } var dd = P ? Math.hypot(X1 - P[0], Y1 - P[1]) : 0, mx = Math.max(16, dt) * 0.011; if (dd > mx && dd <= 2) { X1 = P[0] + (X1 - P[0]) * mx / dd; Y1 = P[1] + (Y1 - P[1]) * mx / dd; }   // 届くのがおくれた後も、すべるように追いつく
        p.go = !!P && Math.abs(P[0] - X1) + Math.abs(P[1] - Y1) > 0.0005;
        if (P && Math.abs(P[0] - X1) + Math.abs(P[1] - Y1) > 2) { p.hist = []; p.fol = null; p.a = 0; } if (P && Math.abs(X1 - P[0]) > 0.0005) p.left = X1 < P[0]; if (P) p.walk += Math.min(1, Math.hypot(X1 - P[0], Y1 - P[1])); p.pos = [X1, Y1];
        var z = p.hist[p.hist.length - 1]; if (!z || Math.hypot(z[0] - X1, z[1] - Y1) > 0.12) { p.hist.push([X1, Y1]); if (p.hist.length > 24) p.hist.shift(); }   // 仲間は、1マス後ろの道のりをたどる
        for (var i = p.hist.length - 1; i > 0 && Math.hypot(p.hist[i][0] - X1, p.hist[i][1] - Y1) < 0.95; i--); var f = p.hist[Math.max(0, i)]; if (p.fol && Math.abs(f[0] - p.fol[0]) > 0.02) p.fl = f[0] < p.fol[0]; p.fol = Math.hypot(f[0] - X1, f[1] - Y1) > 0.6 ? f : null;
      }
      if (p.a <= 0 || !p.pos || !im) return; var same = Math.hypot(p.pos[0] - h[0], p.pos[1] - h[1]) < 0.6; var sd = same ? free(seeF, h[0] + 1, h[1]) ? 0.8 : free(seeF, h[0] - 1, h[1]) ? -0.8 : 0.4 : 0; p.side += (sd - p.side) * Math.min(1, dt / 160);   // 同じマスに立ったら、少し横にずれて2人とも見えるように
      var c = color(p), fi = p.fi, front = p.pos[1] - h[1] > 0.05 && p.pos[1] - h[1] < 1.9 && Math.abs(p.pos[0] - h[0]) < 0.9 || seeF.ura(Math.round(p.pos[0]), Math.round(p.pos[1]));
      if (p.fol && fi) out.push({ x: p.fol[0], y: p.fol[1], size: 1.4, draw: function (g, x, y, B) { g.save(); g.globalAlpha = p.a * (front ? 0.55 : 1); foot(g, x, y - B * 0.06, B * 0.8, ''); var hop = p.go ? Math.abs(Math.sin(p.walk * 4)) * B * 0.1 : 0; root.Walk.sprite(g, fi, x, y - hop, B * 1.3, !!p.fl !== !!p.f.flip); g.restore(); return true; } });
      out.push({ x: p.pos[0] + p.side, y: p.pos[1] - 0.001, size: 2, draw: function (g, x, y, B) {
        var s = p.sig && t - p.sig.t < ICON ? p.sig : null, up = s ? Math.abs(Math.sin((t - s.t) / 170)) * B * 0.16 * Math.max(0, 1 - (t - s.t) / 1100) : 0; g.save(); g.globalAlpha = p.a * (front && !s ? 0.55 : 1); foot(g, x, y - B * 0.06, B * 1.1, c);
        root.Walk.sprite(g, im, x, y - B * 0.04 - up, B * 2 * (p.h.body ? p.h.body[2] : 1), !!p.left, p.go ? p.h.leg : null, p.walk * 5.2, p.h.body); g.restore(); return s ? function () { bubble(g, x, y - B * 2.15, B, s, c); } : true; } });
    });
    return out;
  }
  function free(f, x, y) { var q = f(x, y); return q && q[0] === x && q[1] === y; }
  // 足もとの影。相手には、顔の印と同じ色の ふちを付ける
  function foot(g, x, y, w, c) { g.fillStyle = 'rgba(20,40,20,.28)'; g.beginPath(); g.ellipse(x, y, w * 0.36, w * 0.12, 0, 0, 7); g.fill(); if (c) { g.strokeStyle = c; g.lineWidth = Math.max(2, w * 0.05); g.stroke(); } }
  function bubble(g, x, y, B, s, c) {               // 形は walk.js の ふきだしと同じ
    var t = Math.max(0, (now() - s.t) / ICON), z = Math.min(1, t * 9), w = B * 0.46 * z, h = B * 0.86 * z, r = SIG[s.k]; if (t > 1) return; y = Math.max(y, h + B * 0.2); g.save(); g.fillStyle = '#fff'; g.strokeStyle = c; g.lineWidth = Math.max(3, B * 0.07); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - w, y - h - B * 0.12); g.lineTo(x + w, y - h - B * 0.12); g.lineTo(x + w, y - B * 0.12); g.lineTo(x + B * 0.12, y - B * 0.12); g.lineTo(x, y + B * 0.06); g.lineTo(x - B * 0.12, y - B * 0.12); g.lineTo(x - w, y - B * 0.12); g.closePath(); g.stroke(); g.fill();
    g.translate(x, y - h / 2 - B * 0.1); g.rotate((T && T.still ? 0 : Math.sin(t * 22) * 0.22) * (1 - t)); g.fillStyle = '#000'; g.font = B * 0.58 * z + 'px "Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r, 0, B * 0.03); g.restore();
  }

  // ---- 顔の印と、手をふるボタン ---- 同じ家の子がいる時だけ出る。地図にいて姿の見える子＝そちらを指す矢印。見えない子＝うすい顔と「どこかで冒険中」の地図の印
  function chipPut() {
    var box = X && X.chip(); if (!box) return; var l = live().sort(function (a, b) { return a.id < b.id ? -1 : 1; }), k = l.map(function (p) { return p.id + p.k; }).join(); if (chip === box && k === key) return; chip = box; key = k; box.hidden = !l.length; if (!l.length) { box.innerHTML = ''; return; }
    box.innerHTML = l.map(function (p) { return '<div class="iss-f" data-i="' + p.id + '" style="--c:' + color(p) + '"><i class="iss-y"></i><canvas class="iss-h" width="104" height="104"></canvas><em>🗺️</em></div>'; }).join('') + '<div class="iss-b">' + SIG.map(function (s, i) { return '<button data-s="' + i + '" class="novb" aria-label="' + ['手をふる', 'はくしゅ', 'わらう'][i] + '"' + (i ? ' hidden' : '') + '>' + s + '</button>'; }).join('') + '</div>';
    [].forEach.call(box.querySelectorAll('[data-s]'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); if (Issho.wave(+b.dataset.s)) more(); }); }); faces(); chipTurn();
  }
  // 顔の所だけを丸の中に描く
  function faces() { if (chip) live().forEach(function (p) { var c = chip.querySelector('[data-i="' + p.id + '"] canvas'), g, b, im = p.im, w, h, z; if (!c || !im) return; g = c.getContext('2d'); w = im.naturalWidth; h = im.naturalHeight; b = root.Ookisa.box(im); z = (b[3] - b[1]) * h * 0.6; g.clearRect(0, 0, 104, 104); g.drawImage(im, (p.h.body ? p.h.body[0] : 0.5) * w - z / 2, b[1] * h - z * 0.04, z, z, 0, 0, 104, 104); }); }
  function more() { var b = chip && chip.querySelectorAll('[data-s]'); if (!b) return; [].forEach.call(b, function (q) { q.hidden = false; }); clearTimeout(tray); tray = setTimeout(function () { [].forEach.call(b, function (q, i) { q.hidden = i > 0; }); }, 5000); }   // 1回押すと手をふり、ほかの2つも5秒だけ出る
  function chipWave(p, k) { var f = chip && chip.querySelector('[data-i="' + p.id + '"]'); if (!f || p.show && near(p)) return; var d = document.createElement('b'); d.textContent = SIG[k]; f.appendChild(d); setTimeout(function () { d.remove(); }, 1600); }   // 姿が画面に見えていない時は、顔の印のそばに出す
  function near(p) { var h = here(); return h && p.pos && Math.abs(p.pos[0] - h[0]) < 4 && Math.abs(p.pos[1] - h[1]) < 5; }
  function chipTurn() {
    if (!chip) return; var h = here(); live().forEach(function (p) { var f = chip.querySelector('[data-i="' + p.id + '"]'), on = p.show && p.pos && h, a; if (!f) return; f.classList.toggle('no', !on); a = on && !near(p) ? Math.round(Math.atan2(p.pos[1] - h[1], p.pos[0] - h[0]) * 180 / Math.PI) : null; f.classList.toggle('to', a !== null); if (a !== null) f.style.setProperty('--r', a + 'deg'); });
  }
  root.Issho = Issho;
})(typeof window === 'undefined' ? globalThis : window);
