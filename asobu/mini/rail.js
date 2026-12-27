// すごろく鉄道：2枚のきっぷから1枚を選んで進み、しごとのお金を数え、お店を買う。お金の数え方・はらい方・おつりの練習。決まりは rail_core.js
(function (root) {
  'use strict';
  var TYPE = { home: '#ff9db8', job: '#ffd84a', shop: '#7fe0a0' };
  root.Mini.add('rail', async function (X) {
    var T3 = X.T3, C = root.RailCore, F = X.F, N = C.N, a = await Promise.all([X.load('rail'), X.load('../race/m/props.glb')]), P = a[0], R = a[1], art = X.opt.art || {};
    var S = X.team({}), COL = X.COL, team = null, I4 = [0, 1, 2, 3], sc = X.scene, cam = X.cam, mode = 'menu', G = C.make('b'), t = 0, who = 0;

    // ---- 島と線路 ----
    X.sky('#46b0f5', '#c9efff', '#3fbfe0'); sc.fog = new T3.Fog('#c9efff', 60, 170);
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    var geo = [], sea = new T3.Mesh(new T3.PlaneGeometry(500, 300), new T3.MeshBasicMaterial({ color: '#35bfe0' })); sea.rotation.x = -Math.PI / 2; at(sea, 0, -1.2, -50); sc.add(sea); geo.push(sea);
    // 線路の形（面ごと）：少しゆがんだ輪・ひょうたん・おむすび・四つ葉。同じ長さで区切って駅を置く。FORM＝[へこむ数, 深さ, 向き, 大きさ]
    var FORM = [[3, 0.07, 0.6, 1], [2, 0.12, 1.57, 1], [3, 0.12, 1.2, 0.99], [4, 0.09, 0, 1]], fo = FORM[0], MI = 0, way = new T3.Group(), GC = ['#7ccc58', '#63b344', '#86d45f'], LC = ['#ffe2a4', '#6fc04e']; sc.add(way);
    function form(q) { return fo[3] * (1 + fo[1] * Math.sin(fo[0] * q + fo[2])); }
    function curve(u) { var q = u * Math.PI * 2, r = form(q); return [-Math.cos(q) * 10.6 * r, -Math.sin(q) * 6.6 * r]; }
    var LEN = [0], SEG = 640, total = 0, sq = [], ps, edge, stop, home, col = new T3.Color(), BZ = -1.75, k; function measure() { LEN = [0]; total = 0; for (var i = 1; i <= SEG; i++) { var p = curve((i - 1) / SEG), q = curve(i / SEG); total += Math.hypot(q[0] - p[0], q[1] - p[1]); LEN.push(total); } }
    function pos(s) { s = (s % N + N) % N / N * total; var lo = 0, hi = SEG; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (LEN[m] <= s) lo = m; else hi = m; } var u = (lo + (s - LEN[lo]) / (LEN[hi] - LEN[lo])) / SEG, p = curve(u), q = curve(u + 0.002); return { x: p[0], z: p[1], r: -Math.atan2(q[1] - p[1], q[0] - p[0]) }; }      // s＝駅の番号（小数）
    function shore() { sq = []; for (k = 0; k <= 72; k++) { var e = k / 72 * Math.PI * 2, rr = form(e) + 0.025 * Math.sin(9 * e); sq.push([-Math.cos(e) * 14.2 * rr, -Math.sin(e) * 9.9 * rr]); } }
    function land(k, y, h, c) { var s = new T3.Shape(); sq.forEach(function (p, i) { var x = Math.round(p[0] * k * 1.2) / 1.2, z = Math.round(p[1] * k * 1.2) / 1.2; if (i) { s.lineTo(x, s.pz); s.lineTo(x, -z); } else s.moveTo(x, -z); s.pz = -z; }); var m = new T3.Mesh(new T3.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), new T3.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; }      // 角ばったブロックの岸
    // 陸・線路・駅を つくる（面が変わったら 作り直す）
    function lay() {
      way.children.slice().forEach(function (o) { way.remove(o); if (o.isInstancedMesh) o.dispose(); if (o.own) { o.geometry.dispose(); o.material.dispose(); } }); function own(m) { m.own = true; way.add(m); return m; } measure(); shore(); own(land(1.07, -1.3, 0.5, LC[0])); own(land(1, -1.0, 1, LC[1]));
      // 草地のもよう・花・岩（線路のそばは空ける）
      var bits = [], fl = [], rk = [], rnd = 7; function rn() { rnd = rnd * 16807 % 2147483647; return rnd / 2147483647; } for (k = 0; k < 260; k++) { var bx = Math.round((rn() * 2 - 1) * 12.5), bz = Math.round((rn() * 2 - 1) * 8.6), f = form(Math.atan2(-bz / 8, -bx / 12.2)), bd = Math.hypot(bx / 14.2, bz / 9.9) / f, rd = Math.hypot(bx / 10.6, bz / 6.6) / f; if (bd > 0.88) continue; bits.push([bx, 0.006 + k * 0.00004, bz, 0, 0.7 + rn() * 1.5]); if (Math.abs(rd - 1) > 0.22 && k % 3 === 0) fl.push([bx + rn() - 0.5, 0.1, bz + rn() - 0.5, rn() * 3, 0.7 + rn() * 0.6]); if (Math.abs(rd - 1) > 0.26 && k % 31 === 0) rk.push([bx, 0, bz, rn() * 6, 0.5]); }
      var gr = own(X.many({ g: new T3.BoxGeometry(1, 0.01, 1), m: new T3.Matrix4() }, bits, new T3.MeshLambertMaterial())), fw = own(X.many({ g: new T3.BoxGeometry(0.2, 0.2, 0.2), m: new T3.Matrix4() }, fl, new T3.MeshLambertMaterial())); bits.forEach(function (_, i) { gr.setColorAt(i, col.set(GC[i % 3])); }); fl.forEach(function (_, i) { fw.setColorAt(i, col.set(['#ff8fb8', '#fff3b0', '#ffffff', '#ffb347'][i % 4])); }); fw.visible = MI === 0 || MI === 3; if (!MI) way.add(X.many(R.rock, rk));
      way.add(X.many(P.rail, Array.from({ length: Math.round(total / 0.52) }, function (_, i) { var p = pos(i / Math.round(total / 0.52) * N); return [p.x, 0, p.z, p.r]; }))); ps = Array.from({ length: N }, function (_, i) { return pos(i); }); edge = X.many(P.edge, ps.map(function (p) { return [p.x, 0.05, p.z]; })); stop = X.many(P.stop, ps.map(function (p) { return [p.x, 0.08, p.z]; })); way.add(edge, stop); paintStops();
      home = at(X.mesh(P.home), ps[0].x - 2.1, 0, ps[0].z + 0.2, 0.6, 0.95); way.add(home, X.many(P.coins, ps.filter(function (p, i) { return C.MEN[MI][i] === 'job'; }).map(function (p) { return [p.x, 0.08, p.z + BZ * 0.75]; })));
    }
    function paintStops(l) { for (var i = 0; i < N; i++) stop.setColorAt(i, col.set(l && l.indexOf(i) >= 0 ? '#ff4f9a' : TYPE[C.MEN[MI][i]])); stop.instanceColor.needsUpdate = true; }
    lay();
    var own0 = new T3.Group(); sc.add(own0); own0.add(at(X.mesh(P.mount), 1.2, 0, 0.6, 0.2, 0.9), at(X.mesh(P.mount), -3.4, 0, 1.2, 1.4, 0.6), at(X.mesh(P.wind), 5.2, 0, 1.4)); var vane = X.mesh(P.vane); at(vane, 5.2, 2.6, 2.0); own0.add(vane); var ship = X.mesh(P.ship); sc.add(ship);
    own0.add(X.many(R.tree, [[-6, 0, 1.2, 0, 0.6], [-5.2, 0, 2.3, 1, 0.5], [3.6, 0, 2.6, 2, 0.5], [-12.4, 0, -4.8, 0, 0.55], [12.2, 0, 4.4, 0, 0.6], [7.4, 0, 0.4, 1, 0.5]]), X.many(R.palm, [[-12.6, -0.2, 5, 0, 0.6], [12.6, -0.2, -5, 2, 0.6], [2, -0.2, 9.6, 1, 0.55]]), X.many(R.cloud, [[-26, 12, -50, 0, 1.2], [24, 14, -56, 0, 1.4]]));

    // ---- お店・旗・目的駅 ----
    function dye(h, c) { var m = X.mat.clone(); m.color.set(c); h.traverse(function (o) { if (o.isMesh) o.material = m; }); return h; }
    var spots = []; function lots() { spots.forEach(function (o) { if (o) { sc.remove(o.h); o.flags.forEach(undye); } }); spots = C.MEN[MI].map(function (kd, i) { if (kd !== 'shop') return null; var h = new T3.Group(); at(h, ps[i].x, 0, ps[i].z + BZ); h.scale.setScalar(0.86); sc.add(h); var o = { h: h, lot: X.mesh(P.lot), shop: null, flags: I4.map(function (w) { var f = dye(X.mesh(P.flag), COL[w]); at(f, 0.62, 1.4, 0.3); f.visible = false; h.add(f); return f; }), t: 9 }; h.add(o.lot); return o; }); }
    function undye(h) { h.traverse(function (x) { if (x.isMesh && x.material !== X.mat) x.material.dispose(); }); } lots();
    function shopsReset() { spots.forEach(function (o, i) { if (!o) return; if (o.shop) o.h.remove(o.shop); o.shop = null; o.lot.visible = true; o.flags.forEach(function (f) { f.visible = false; }); o.h.scale.setScalar(0.86); o.big = false; }); }
    function openShop(i) { var o = spots[i], s = G.st[i]; o.lot.visible = false; o.shop = X.mesh(P['s' + s.s]); o.h.add(o.shop); o.flags[s.own].visible = true; o.t = 0; o.big = s.big; X.burst(ps[i].x, 1.4, ps[i].z + BZ, 34, 4); }
    var star = X.mesh(P.star); sc.add(star);

    // ---- 汽車 ----
    var pics = await Promise.all([X.pic(art.idle, 1.5), X.pic(art.joy || art.idle, 1.5)]), kid = new T3.Group(), joy = 0; pics.forEach(function (p) { if (p) kid.add(p); }); sc.add(kid);
    var train = I4.map(function (w) { var l = new T3.Group(), c = new T3.Group(); l.add(dye(X.mesh(P.loco), COL[w]), X.mesh(P.loco2)); c.add(dye(X.mesh(P.car), COL[w]), X.mesh(P.car2)); l.scale.setScalar(0.92); c.scale.setScalar(0.92); sc.add(l, c); return { l: l, c: c, s: 0, to: 0, v: 0, f: null }; });
    // 同じ駅にいる汽車は、番の人が前。待っている汽車は 後ろに小さくならべる
    function setTrain(w) {
      var o = train[w], np = G.np, on = w < np; o.l.visible = o.c.visible = on; if (!w) kid.visible = on; if (!on) return; var same = Math.abs(((o.s - train[who].s) % N + N) % N) < 0.6 && w !== who, k = 0, z; if (same) for (z = 0; z <= w; z++) if (z !== who && Math.abs(train[z].s - o.s) < 0.6) k++;
      z = same && np > 2 ? 0.55 : 0.92; var back = !same ? 0 : np > 2 ? 0.42 + k * 0.4 : 0.86, p = pos(o.s + 0.06 - back), q = pos(o.s + 0.06 - back - 0.42 * z / 0.92); o.l.scale.setScalar(z); o.c.scale.setScalar(z); o.l.position.set(p.x, 0.12, p.z); o.l.rotation.y = p.r; o.c.position.set(q.x, 0.12, q.z); o.c.rotation.y = q.r; if (!w) { kid.position.set(q.x, 0.12 + 1.12 * z, q.z); kid.scale.setScalar(z / 0.92); }
    }

    // ---- 面 ----
    var yu = X.yuka(7).put(0, 0.05, -3); sc.add(yu);   // 線路の内がわに 書いた「すること」
    async function men(m, i) {
      var w = await root.Men.set(X, m, { main: [[1.2, 0, 1.2, 0.2, m.id === 'yuki' ? 1.05 : 0.68]], big: [[-13.6, -0.4, -10.4, 0.4, 0.7], [14.6, -0.4, 9, -0.4, 0.5]], mid: [[-3.6, 0, 1.2, 0, 0.75], [4.6, 0, 1.4, 1, 0.75], [-12.6, -0.1, -4.8, 0, 0.7], [12.4, -0.1, 4.4, 0, 0.7], [-1.2, 0, 2.4, 2, 0.6]], low: [[3, 0, 2.7, 0, 0.8], [-5.2, 0, 2.4, 1, 0.8], [12.6, -0.1, -5, 1, 0.8], [-12.6, -0.1, 5, 1, 0.8]], air: [[-26, 12, -50, 0, 1.2], [24, 14, -56, 0, 1.4]] }, [own0], 16);
      MI = i; fo = FORM[i]; LC = w ? [w.side, w.top] : ['#ffe2a4', '#6fc04e']; GC = w ? [w.top2, w.top, '#ffffff'] : ['#7ccc58', '#63b344', '#86d45f']; if (m.id === 'sabaku') GC[2] = '#ffe9b8'; sea.material.color.set(w ? w.sea : '#35bfe0'); lay(); lots(); G = fresh();
    }

    // ---- カメラ：選ぶ時は 汽車の少し先まで、見わたす時は島全体 ----
    var cp = null, cl = new T3.Vector3(), wide = false; function camera(dt) {
      var tall = cam.aspect < 0.9, tn, d, x, z; if (tall) yu.put(-5.5, 0.05, -2.7, 0.76); else yu.put(-2.6, 0.05, -3, 0.95); cam.fov = 36; cam.updateProjectionMatrix(); tn = Math.tan(18 * Math.PI / 180);
      if (mode === 'menu' || wide) { d = Math.max(11.5 / tn, 14.6 / (tn * cam.aspect)); x = mode === 'menu' ? Math.sin(t * 0.2) * 2 : 0; z = tall ? 1 : 0.6; }
      else { var o = train[who], h = pos(o.s), f = pos(o.s + 3); x = (h.x * 1.2 + f.x) / 2.2; z = (h.z * 1.2 + f.z) / 2.2 - 0.4; d = Math.max(6.2 / tn, 6.6 / (tn * cam.aspect)); if (mode === 'ask') z += tall ? 1.5 : 2.6; if (mode === 'pick') { var l3 = [h, pos(o.s - 0.8)].concat(tk.map(function (n) { return ps[dest(n)]; })), xs = l3.map(function (p) { return p.x; }), zs = l3.map(function (p) { return p.z; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), z0 = Math.min.apply(0, zs) - 2.6, z1 = Math.max.apply(0, zs); x = (x0 + x1) / 2; z = (z0 + z1) / 2 + (tall ? 0.6 : 1); d = Math.min(Math.max(11.5 / tn, 14.6 / (tn * cam.aspect)), Math.max(d, ((z1 - z0) * 0.44 + 3.4) / tn, ((x1 - x0) / 2 + 2.2) / (tn * cam.aspect))); } }
      var e = 0.9, g = new T3.Vector3(x, Math.sin(e) * d, z + Math.cos(e) * d), l = new T3.Vector3(x, 0, z), k = 1 - Math.exp(-dt * 4); if (!cp) { cp = g.clone(); cl.copy(l); } cp.lerp(g, k); cl.lerp(l, k); cam.position.copy(cp); cam.lookAt(cl);
    }

    // ---- 1コマ ----
    var puff = 0; function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); vane.rotation.z = X.still ? 0 : t * 0.9; at(ship, Math.cos(t * 0.06) * 21, -1.1 + Math.sin(t) * 0.05, -Math.sin(t * 0.06) * 14 - 1); ship.rotation.y = t * 0.06 + Math.PI / 2;
      train.forEach(function (o, w) { if (o.f) { var left = o.to - o.s, v = Math.min(3.1, 0.7 + left * 2.4); o.s = Math.min(o.to, o.s + v * dt); puff -= dt; if (puff < 0) { puff = 0.17; var p = o.l.position; X.dot(p.x, 1.6, p.z, 0, 1.6, 0, 0.26, '#ffffff', 0.7, -0.5); X.noise(0.06, 0.09, 900); } if (o.s >= o.to - 0.002) { o.s = o.to % N; var f = o.f; o.f = null; f(); } } setTrain(w); });
      if (pics[0]) pics[0].visible = !(joy && pics[1]); if (pics[1]) pics[1].visible = !!joy; kid.position.y += joy && !X.still ? Math.abs(Math.sin(t * 10)) * 0.35 : 0;
      var gp = ps[G.goal]; star.position.set(gp.x + 0.75, 0.1, gp.z - 0.5); star.rotation.y = X.still ? 0 : Math.sin(t * 2) * 0.15; star.visible = true;
      spots.forEach(function (o) { if (!o || o.t > 1) return; o.t += dt; var u = Math.min(1, o.t / 0.6), s = (o.big ? 1.12 : 0.86) * (X.still ? 1 : u < 1 ? 1 + Math.sin(u * Math.PI * 2.5) * 0.3 * (1 - u) : 1); o.h.scale.set(s, s * (0.3 + 0.7 * u), s); }); camera(dt);
    }

    // ---- お金の絵（この遊び用に描いた丸と札） ----
    var CC = { 1: ['#e6e9f0', 34], 5: ['#e9c25a', 38], 10: ['#d38a4e', 40], 50: ['#d5dbe6', 40], 100: ['#dfe5ee', 44], 500: ['#f0cf62', 50] };
    function money(v) { if (v >= 1000) return '<svg class="rl-n" viewBox="0 0 76 40"><rect x="1.5" y="1.5" width="73" height="37" rx="4" fill="' + (v === 1000 ? '#bfe3f0' : '#e3d0f2') + '" stroke="#4a3a2a" stroke-width="2.5"/><path d="M6 6h64v28H6z" fill="none" stroke="#4a3a2a" stroke-opacity=".35"/><text x="38" y="27" font-size="20" font-weight="900" text-anchor="middle" fill="#2b2340">' + v + '</text></svg>'; var c = CC[v]; return '<svg class="rl-n" style="width:' + c[1] + 'px" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="' + c[0] + '" stroke="#4a3a2a" stroke-width="2.5"/><circle cx="24" cy="24" r="17.5" fill="none" stroke="#4a3a2a" stroke-opacity=".4" stroke-width="1.5"/><text x="24" y="' + (v > 99 ? 30.5 : 31.5) + '" font-size="' + (v > 99 ? 17 : 21) + '" font-weight="900" text-anchor="middle" fill="#2b2340">' + v + '</text></svg>'; }
    function pile(v) { return '<div class="rl-pile">' + G.split(v, who).map(function (x) { return '<span>' + (x[1] > 5 ? '<i>' + Array(6).join(money(x[0])) + '</i><i>' + Array(x[1] - 4).join(money(x[0])) + '</i>' : Array(x[1] + 1).join(money(x[0]))) + '</span>'; }).join('') + '</div>'; }
    function yen(v) { return v + '円《えん》'; }
    function sum(v) { var l = G.split(v, who); return l.map(function (x) { return x[0] + '円《えん》が ' + x[1] + '枚《まい》で ' + x[0] * x[1] + '円《えん》'; }).join('、'); }
    function note(q) { X.mine(q, who); q.mute = q.two || !q.step; return q; }

    // ---- 問題：①もらったお金を数える ②ぴったり はらう ③おつり ----
    function count(v, lead) { var c = G.lev(who).coin, d = []; G.split(v, who).forEach(function (x) { d.push(x[0], -x[0]); }); if (c.length < 2) d.push(2, -2); else d.push(c[c.length - 1] * 10, -c[c.length - 1] * 10); return X.ask(note({ step: null, lead: lead + pile(v), q: 'ぜんぶで 何円《なんえん》？', a: yen(v), c: X.near(v, d.filter(function (x) { return v + x > 0; })).map(yen), full: yen(v), pic: '<p>' + F(sum(v)) + '</p>' }), log); }
    function change(p, s) { var b = G.lev(who).bill[0], v = b - p; return X.ask(note({ step: b === 500 && p > 114 && v > 100 ? 24 : b === 50 && v > 10 ? 6 : b === 10 ? 1 : null, k: b + (b < 51 ? '-' : '−') + p, lead: C.SHOP[s.s] + 'は ' + yen(p) + '。' + yen(b) + 'で はらった。おつりは？', q: b + ' − ' + p + ' は？', a: String(v), c: X.near(v, b === 10 ? [1, -1, 2, -2] : b === 50 ? [10, -10, 1, -1].filter(function (x) { return v + x > 0; }) : b === 500 ? [-100, 100, -10, 10].concat(G.lev(who).step === 1 ? [1] : []).filter(function (x) { return v + x > 0; }) : [-1000, 1000, -100, 100, 10].filter(function (x) { return v + x > 0; })), full: b + ' − ' + p + ' ＝ ' + v, see: b < 51 ? { t: 'sub', n: [v, p] } : { t: 'how', lines: [p + ' に いくつたすと ' + b + ' になるか考える', p + ' ＋ ' + v + ' ＝ ' + b] }, pic: '<p>' + p + ' ＋ <b>' + v + '</b> ＝ ' + b + '</p>' }), log); }
    function pay(p, s) {
      return new Promise(function (ok) {
        var put = [], first = true, o = X.ov('<div class="mi-pn mi-ask"><p class="mi-lead">' + C.SHOP[s.s] + 'を買《か》おう。ぴったり はらってね</p><b class="mi-q">' + yen(p) + '</b><div class="rl-tray" aria-label="はらうお金"></div><div class="rl-coins">' + G.lev(who).coin.map(function (c) { return '<button data-c="' + c + '" aria-label="' + c + '円">' + money(c) + '</button>'; }).join('') + '</div><p class="mi-say" role="status">お金《かね》をタッチして 出《だ》そう。出《だ》したお金《かね》をタッチすると もどるよ</p><div class="mi-c"><button data-back>全部《ぜんぶ》もどす</button><button class="go">はらう</button></div></div>', 'low'), tray = o.querySelector('.rl-tray'), say = o.querySelector('.mi-say');
        function draw() { put.sort(function (a, b) { return b - a; }); tray.innerHTML = put.map(function (c, i) { return '<button data-r="' + i + '" aria-label="' + c + '円を もどす">' + money(c) + '</button>'; }).join(''); }
        o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { if (put.length > 19) { say.className = 'mi-say ng'; say.innerHTML = F('いっぱいだよ。お金《かね》をタッチして もどしてね'); } else { put.push(+b.dataset.c); draw(); X.tone(900 + put.length * 30, 0.08, 0.08, 'triangle'); } }  else if (b.dataset.r != null) { put.splice(+b.dataset.r, 1); draw(); } if (X.small && put.length && (b.dataset.c || b.dataset.r != null)) X.tell(put.reduce(function (n, c) { return n + c; }, 0) + '円'); });
        o.querySelector('[data-back]').onclick = function () { put = []; draw(); };
        o.querySelector('.go').onclick = function () {
          var v = put.reduce(function (n, c) { return n + c; }, 0); if (!v) { say.innerHTML = F('お金《かね》を出《だ》してね'); return; } if (v === p) { log.push({ q: note({ q: yen(p), full: '' }), ok: first }); X.snd('friend'); o.querySelectorAll('button').forEach(function (b) { b.disabled = true; }); say.className = 'mi-say ok'; say.innerHTML = F('ぴったり！'); return X.later(function () { X.off(); ok(first); }, 800); }
          first = false; X.snd('put'); say.className = 'mi-say ng'; say.innerHTML = F(v > p ? 'いま ' + yen(v) + '。' + yen(v - p) + ' 多《おお》いよ' : 'いま ' + yen(v) + '。あと ' + yen(p - v)); if (X.small) X.tell(v > p ? yen(v - p) + ' 多《おお》いよ。お金《かね》を タッチすると もどるよ' : 'あと ' + yen(p - v) + ' だよ'); };
      });
    }

    // ---- 表示 ----
    function hud() {
      if (S.n !== '1') { X.who = who; X.heads(G.p.map(function (_, i) { return G.stars(i); }), '★', '<p>' + F('お金《かね》 ' + G.p[who].money + '円《えん》<br>' + (mode === 'pick' ? '旗《はた》まで ' + G.far(who) + '駅《えき》' : 'あと ' + Math.max(0, G.turns - turn) + '回《かい》')) + '</p>'); return; }
      var o = X.$('.pt-s'); if (!o) { o = document.createElement('div'); o.className = 'pt-s rl-s'; X.hud.appendChild(o); } o.innerHTML = [0, 1].map(function (i) { return '<div class="' + (i === who ? 'on' : '') + '" style="--c:' + COL[i] + '"><span>' + F(i ? 'ライバル' : 'きみ') + '</span><b>' + G.p[i].money + '</b><small>' + F('円《えん》') + '</small><span>' + F('お店《みせ》') + '</span><b>' + (G.total(i) - G.p[i].money) + '</b><small>' + F('円《えん》') + '</small></div>'; }).join('') + '<p>' + F('あと ' + Math.max(0, G.turns - turn) + '回《かい》') + (mode === 'pick' ? '<br>' + F('旗《はた》まで ' + G.far(who) + '駅《えき》') : '') + '</p>'; }
    var tk = [], sel = -1, picked = null, turn = 0;
    function cards() { var o = X.$('.pt-b'); if (!o) { o = document.createElement('div'); o.className = 'pt-b'; X.hud.appendChild(o); } o.innerHTML = mode !== 'pick' ? '' : '<div class="pt-c rl-c">' + tk.map(function (n, i) { return '<button data-t="' + i + '" class="' + (i === sel ? 'on' : '') + '" aria-label="' + n + '駅 すすむ"><small>' + F('きっぷ') + '</small><b>' + n + '</b></button>'; }).join('') + '</div><div class="pt-act"><button class="go rl-go"' + (sel < 0 ? ' disabled' : '') + '>' + F('出発《しゅっぱつ》') + '</button></div>'; o.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { if (root.Sound) root.Sound.unlock(); X.snd('tap'); look(+b.dataset.t); }; }); var g = o.querySelector('.rl-go'); if (g) g.onclick = leave; }
    // きっぷを選ぶと、着く駅が光って、何の駅か分かる
    function dest(n) { var f = G.far(who); return (G.p[who].at + (n >= f ? f : n)) % N; }
    function look(i) { if (mode !== 'pick') return; sel = i; var n = tk[i], d = dest(n), s = G.st[d]; paintStops([d]); cards(); X.tip((n >= G.far(who) ? '星《ほし》の旗《はた》に着《つ》く！ ' + yen(G.lev(who).goal) + (S.n === '1' ? '' : 'と ★1つ') + 'もらえる。そこは ' : n + 'つ先《さき》は ') + (s.t !== 'shop' ? 'しごとの駅《えき》' + (s.t === 'home' ? '（家《いえ》）' : '') : C.SHOP[s.s] + (s.own === who ? '（自分《じぶん》のお店《みせ》）' : s.own >= 0 ? '（相手《あいて》のお店《みせ》）' : ' ' + yen(G.price(who, s)) + (G.can(who, s) ? '' : '（お金《かね》が足《た》りない）')))); }
    function leave() { if (mode !== 'pick' || sel < 0) return; var f = picked; picked = null; mode = 'go'; cards(); X.tip(''); if (f) f(tk[sel]); }
    function btn(k, on) { if (!on || mode !== 'pick') return; if (/^[lrud]$/.test(k)) look(sel < 0 ? (k === 'l' || k === 'u' ? 0 : 1) : 1 - sel); else if (k === 'A') { if (sel < 0) look(0); else leave(); } }

    // ---- 1ゲーム ----
    var log = [];
    async function game() {
      var re = X.re, two, np, first; X.re = null; team = X.begin(S, re && re.st); two = team.n > 1; np = two ? team.n : 2; first = two ? team.st : 0; G = fresh(); log = X.log = re ? re.log : []; turn = 0; shopsReset(); paintStops(); if (re) { G.p = re.p; G.st = re.sh; G.goal = re.goal; G.star = re.star; G.st.forEach(function (s, i) { if (s.t === 'shop' && s.own >= 0) openShop(i); }); } train.forEach(function (o, i) { o.s = G.p[i] ? G.p[i].at : 0; }); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field');
      who = first; if (!re) { mode = 'show'; wide = true; hud(); X.msg('ゴールは 星《ほし》の旗《はた》！' + (two ? '<small>お店《みせ》★1、大《おお》きいお店《みせ》★2、旗《はた》★1</small>' : ''), 'ok dg', 2); await X.wait(2100); wide = false; }
      for (turn = re ? re.turn : 0; turn < G.turns; turn++) for (var o = re ? re.o : 0; o < np; o++) { re = null; who = (first + (np > 2 ? 0 : turn) + o) % np; X.mark({ turn: turn, o: o, st: team.st, p: G.p, sh: G.st, goal: G.goal, star: G.star }); hud(); await one(who === 1 && !two, np < 3 && turn > 0 && !o); }
      who = 0; mode = 'show'; wide = true; hud(); paintStops(); await X.wait(700); await finish(two);
    }
    function fresh() { return C.make(S.lv, null, S.n === '1' ? null : Array.from({ length: +S.n }, function (_, i) { return X.lv(S, i); }), MI); }
    async function one(cpu, again) {
      var me = who, p = G.p[me], n; tk = G.tickets(); sel = -1; paintStops(); if (cpu) { mode = 'cpu'; X.msg(again ? 'もう1回《かい》 ライバルの番《ばん》' : 'ライバルの番《ばん》', 'dg', 1); await X.wait(900); n = G.cpu(me, tk); } else { if (S.n !== '1') X.turn(me, 1.3); else if (again) X.msg('もう1回《かい》 きみの番《ばん》', 'ok dg', 1.3); mode = 'pick'; hud(); paintStops(tk.map(dest)); cards(); X.tip('きっぷを選《えら》ぼう。ピンクの駅《えき》に 着《つ》くよ'); n = await new Promise(function (ok) { picked = ok; }); }
      var from = p.at, m = G.move(me, n), tr = train[me]; X.tone(700, 0.25, 0.1, 'square', 690); tr.s = from; tr.to = from + m.went; await new Promise(function (ok) { tr.f = ok; }); paintStops(); hud();
      if (m.hit) { if (!me) joy = 2; X.snd('friend'); X.burst(ps[p.at].x, 1.5, ps[p.at].z, 50, 5); X.msg('星《ほし》の旗《はた》に着《つ》いた！<small>＋' + yen(G.lev(me).goal) + (S.n === '1' ? '' : ' ★1') + '</small>', 'ok dg', 1.9); await X.wait(1900); }
      var s = m.st, i = p.at, ok, v; mode = cpu ? 'cpu' : 'ask';
      if (s.own === me) { v = G.sale(me, s); X.snd('get'); X.msg('自分《じぶん》のお店《みせ》！<small>売《う》れたお金《かね》 ＋' + yen(v) + '</small>', 'ok dg', 1.7); hud(); await X.wait(1700); }
      else if (G.can(me, s)) {
        if (cpu) { G.buy(me, s, Math.random() < C.CPU); openShop(i); X.snd('get'); X.msg('ライバルが ' + C.SHOP[s.s] + 'を買《か》った', 'dg', 1.5); hud(); await X.wait(1500); }
        else { var pr = G.price(me, s), bl = G.lev(me).bill[0]; ok = pr < bl && G.p[me].money >= bl && X.lv(S, S.n === '1' ? 0 : me) !== 'k' && Math.random() < 0.6 ? await change(pr, s) : await pay(pr, s); G.buy(me, s, ok); openShop(i); if (!me) joy = 1.6; X.snd('get'); X.msg(ok ? '大《おお》きいお店《みせ》になった！<small>1回《かい》で正解《せいかい》！ ' + (S.n === '1' ? 'ねうち2ばい' : '★2') + '</small>' : 'お店《みせ》を買《か》った！', 'ok dg', 1.7); hud(); mode = 'show'; await X.wait(1700); }
      } else {
        var help = s.t === 'shop'; v = G.pay(help, me); if (cpu) { G.work(me, v, Math.random() < C.CPU); X.snd('get'); X.msg('ライバルは しごとをした', 'dg', 1.3); hud(); await X.wait(1300); }
        else { ok = await count(v, help ? (s.own >= 0 ? '相手《あいて》のお店《みせ》で ' : 'お金《かね》が足《た》りないので、') + 'お手伝《てつだ》い。お金《かね》をもらった' : 'しごとをして お金《かね》をもらった'); var tip = G.work(me, v, ok); if (!me && ok) joy = 1.4; X.snd('get'); X.msg('＋' + yen(v) + (tip ? '<small>正解《せいかい》のごほうび ＋' + yen(tip) + '</small>' : ''), 'ok dg', 1.7); hud(); mode = 'show'; await X.wait(1600); }
      }
    }
    async function finish(two) {
      var tt = [G.total(0), G.total(1)], win = tt[0] === tt[1] ? -1 : tt[0] > tt[1] ? 0 : 1; mode = 'menu'; wide = false; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.pt-b').forEach(function (e) { e.style.display = 'none'; }); X.tip(''); X.bgm('win'); if (two || win === 0) joy = 5; X.burst(0, 4, 2, 70, 6);
      var mine = log.filter(function (x) { return !x.q.two; }), bad = mine.filter(function (x) { return !x.ok && x.q.full && x.q.full.indexOf('＝') > 0; }).slice(0, 3);
      if (two) { if (await X.done({ game: 'rail', lv: S.lv, v: G.p.map(function (_, i) { return G.stars(i); }), u: '★', sub: G.p.map(function (_, i) { return 'お店《みせ》 ' + G.shops(i).length + '、旗《はた》 ' + G.star[i]; }), right: X.stars(log, 0), total: mine.length, log: log })) start(); return; }
      var h = '<div class="bw-res">' + tt.map(function (v, i) { var g = G.p[i].money; return '<div style="border-color:' + COL[i] + '"><span>' + (i ? 'ライバル' : 'きみ') + '</span><span class="rl-r">お金《かね》 ' + g + ' ＋ お店《みせ》 ' + (v - g) + '</span><b>' + yen(v) + '</b></div>'; }).join('') + '</div><p>' + X.score(log, false) + (bad.length ? '<br>もう一度《いちど》見《み》よう：' + bad.map(function (x) { return '<span style="white-space:nowrap">' + x.q.full + '</span>'; }).join('　') : '') + '</p>';
      if (await X.result(win < 0 ? '引《ひ》き分《わ》け！' : win ? 'ライバルの勝《か》ち' : 'きみの勝《か》ち！', h, { game: 'rail', lv: S.lv, score: tt[0], win: win === 0, right: mine.filter(function (x) { return x.ok; }).length, total: mine.length, log: log })) start();
    }
    async function start() { mode = 'menu'; who = 0; wide = false; team = null; G = fresh(); shopsReset(); paintStops(); train.forEach(function (o) { o.s = 0; o.f = null; }); X.bgm('town'); await X.menu('すごろく鉄道《てつどう》', '島《しま》を 回《まわ》って お店《みせ》を 買《か》おう。<br>お金《かね》が 多《おお》いと 勝《か》ち。', X.rows(), S); game(); }
    return { men: men, start: start, guide: function () { return mode !== 'pick' ? null : sel < 0 ? { k: 'tk', el: X.$('.rl-c button'), say: 'きっぷを 1枚《まい》 えらんでね' } : { k: 'go2', el: X.$('.rl-go'), say: '出発《しゅっぱつ》を おしてね' }; }, tick: tick, S: S, look: look, leave: leave, pick: function () { G = fresh(); }, mode: function () { return mode; }, get core() { return G; }, btn: btn, end: function () { way.children.forEach(function (o) { if (o.own) { o.geometry.dispose(); o.material.dispose(); } }); geo.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); [train, spots].forEach(function (l) { l.forEach(function (o) { if (o) (o.flags || [o.l, o.c]).forEach(function (h) { h.traverse(function (x) { if (x.isMesh && x.material !== X.mat) x.material.dispose(); }); }); }); }); sc.fog = null; } };
  });
})(window);
