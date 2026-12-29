// 旅先の土地（本人 12-29「世界を全部つなぐ・国々の変わった材料・ブロックをこわせる」）。家と同じ 32×32×18 の土地を、行き先ごとに1つ。口の形は 家の担当と決めた物（root.TochiTabi.LAND[id]）
//  土地は毎回 同じ形（乱数は使わない。ほった所だけ 家の側が記録する）。ふつうの土や石は、ほっても数は増えない。増えるのは、問題を解いた分と 1日1回のおみやげだけ
//  tochigi＝栃木の大谷石の地下の採掘場（本物：宇都宮市大谷町。四角い柱を残して ほった、広い地下の空間）、tai＝タイの ゴムの木の林（木を まっすぐ並べて植え、みきに きずを付けて 白いしるを うつわに集める）
(function (root) {
  'use strict';
  var LAND = {}, B = 2;                                                         // B＝床の上（core.js の BASE）
  function h2(x, z) { var a = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return a - Math.floor(a); }   // 場所で決まる ばらつき
  // 塗る道具：無い名前（まだ core.js に無い材料）は、似た物で代わりにする
  function kit(W, C) { var K = C.KEY, SUB = { oya: 'suna' }, o = { set: function (x, y, z, k, r) { var b = k && (K[k] || K[SUB[k]]); W.a[(y * 32 + z) * 32 + x] = b ? b.id * 4 + (r || 0) : 0; }, box: function (x0, y0, z0, x1, y1, z1, k) { for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) o.set(x, y, z, k); } }; o.end = function () { W.nature(0, 0, 0, W.a[0]); }; return o; }   // end＝数え直しを 1回だけ（1マスずつ nature を呼ぶと、古い iPad で 重い）

  // ---- 栃木：まわりは高いかべ（切り出した段）。まん中は 四角い柱4本の広間。奥に、まだ切っていない石の山と、ほりかけの部屋 ----
  var PIL = [[9, 9], [20, 9], [9, 19], [20, 19]];
  function wall(x, z) {                                                         // かべの高さ。はしから 3マス、奥（z が小さい）は厚く、段々に切ってある
    var e = Math.min(x, 31 - x, 31 - z), n = z; if (e < 1 || n < 1) return 12; if (n < 3) return 11; if (e < 2) return 10; if (n < 5 && (x < 12 || x > 19)) return x < 6 || x > 25 ? 9 : 5 + (x + 1 >> 2) % 3; if (e < 3 && z < 26) return (z >> 2) % 2 ? 6 : 3; return 0;
  }
  LAND.tochigi = {
    id: 'tochigi', n: '栃木県《とちぎけん》・大谷《おおや》', at: [15.5, B, 25.5, 0], back: [12.4, 24.6, 2.1], iro: '#e6dfb8', ore: 'oya', per: 20, n1: 6, gift: { k: 'oya', n: 10 }, cave: true, keep: true,
    HANASI: ['ここは 栃木県《とちぎけん》の 大谷《おおや》。<br>人《ひと》が 石《いし》を 切《き》って できた、<br>大《おお》きな 地下《ちか》の 部屋《へや》だよ。', '大谷石《おおやいし》は やわらかくて、<br>けずりやすい 石《いし》だよ。', '大谷石《おおやいし》は、石《いし》の くらや<br>へいに つかわれて きたよ。'],
    kaeru: true, oreAt: [[17, B + 1, 21], [10, B + 1, 21], [18, B + 1, 4], [20, B + 1, 9], [9, B + 1, 26], [1, B + 1, 10]],   // 石切り場の面。はじめの4つは 見えている。あとの2つは 色のちがう石の おくに かくれていて、ほると 光が出る
    KAKUSI: [[10, B + 1, 26], [2, B + 1, 10]],
    tick: function (dt, ctx) { kikai(this, dt, ctx); }, onOre: function (ctx, p) { this.go = { p: p, t: 0 }; if (this.o) this.o.got = this.o.got || 0.001; if (ctx.snd) ctx.snd('put'); }, close: function () { end(this); },
    fill: function (W, C) {
      var o = kit(W, C), x, y, z, h; o.box(0, 0, 0, 31, B - 1, 31, 'oya');
      for (z = 0; z < 32; z++) for (x = 0; x < 32; x++) { h = wall(x, z); if (h) o.box(x, B, z, x, B + h - 1, z, 'oya'); else if ((x + z) % 7 === 0 && h2(x, z) > 0.7) o.set(x, B - 1, z, 'ishidatami'); }
      PIL.forEach(function (p) { o.box(p[0], B, p[1], p[0] + 2, B + 10, p[1] + 2, 'oya'); o.box(p[0] - 1, B, p[1] - 1, p[0] + 3, B, p[1] + 3, 'oya'); });
      // 左の手前の石の山（自由に ほる所）。まん中は あけて、入口から 奥の門が見えるようにと、奥のアーチの門（「家にも作りたい」と思う手本）
      o.box(6, B, 24, 10, B + 2, 28, 'oya'); o.box(6, B + 3, 25, 9, B + 3, 28, 'oya'); o.box(9, B + 1, 24, 10, B + 2, 24, ''); o.set(10, B + 2, 28, '');
      o.box(12, B, 3, 19, B + 7, 4, 'oya'); o.box(14, B, 3, 17, B + 3, 4, ''); o.box(15, B + 4, 3, 16, B + 4, 4, ''); o.box(13, B, 1, 18, B + 5, 2, '');
      // 段々（上から見わたせる）
      for (var i = 0; i < 6; i++) o.box(3, B, 21 - i, 5, B + i, 21 - i, 'oya'); o.box(3, B, 13, 5, B + 5, 15, 'oya');
      // 入口：明るい外から おりてきた階段
      o.box(13, B, 30, 18, B + 9, 31, ''); o.box(13, B, 31, 18, B + 1, 31, 'oya'); o.box(13, B, 30, 18, B, 30, 'oya'); o.box(12, B, 29, 12, B + 6, 31, 'oya'); o.box(19, B, 29, 19, B + 6, 31, 'oya'); o.box(14, B, 28, 17, B, 29, '');
      o.box(17, B, 20, 18, B + 1, 21, 'oya'); o.set(18, B + 1, 20, '');   // 着いた所の 正面に、切りかけの石（せまい画面でも 光るわくが1つ見える）
      this.KAKUSI.forEach(function (p) { o.set(p[0], p[1], p[2], 'renga'); });
      [[8, 13], [23, 13], [13, 22], [25, 18], [14, 6], [17, 6]].forEach(function (p) { o.set(p[0], B, p[1], 'n_akari'); }); o.end();
    }
  };

  // ---- タイ：ゴムの木を まっすぐ並べた林。高い床の家、小川、赤い土の道 ----
  var TREE = []; for (var tz = 3; tz <= 19; tz += 4) for (var tx = 3; tx <= 28; tx += 5) if (!(tx > 12 && tx < 19 && (tz > 14 || tz > 6 && tz < 15))) TREE.push([tx, tz]); TREE.push([18, 22]);   // 家の所は 植えない。最後の1本は 着いた所の すぐ前
  function river(z) { return 24 + Math.round(Math.sin(z * 0.35) * 1.4); }
  LAND.tai = {
    id: 'tai', n: 'タイ', at: [15.5, B, 26.5, 0], back: [12.4, 24.6, 2.1], iro: '#fffdf4', ore: 'gomu', per: 10, n1: 6, gift: { k: 'gomu', n: 5 }, cave: false, keep: true, HANASI: ['ゴムの 木《き》の みきに きずを つけると、<br>白《しろ》い しるが 出《で》るよ。', '白《しろ》い しるを かためると、<br>のびて はねる ゴムに なるよ。', 'タイは、ゴムの 木《き》から とれる ゴムを<br>世界《せかい》で いちばん 多《おお》く 作《つく》る 国《くに》だよ。'], sky: '#8fdcff', TREE: TREE,
    kaeru: true, oreAt: [[18, 22], [8, 19], [23, 19], [3, 15], [28, 15], [8, 11]].map(function (p) { return [p[0], B + 1, p[1]]; }),   // ゴムの木のみき（手のとどく高さ。手前の2本は 着いた所から見える）
    tick: function (dt, ctx) { siru(this, dt, ctx); }, onOre: function (ctx, p) { this.go = { p: p, t: 0 }; if (this.o) this.o.got = this.o.got || 0.001; if (ctx.snd) ctx.snd('put'); }, close: function () { end(this); },
    fill: function (W, C) {
      var o = kit(W, C), x, z, i; o.box(0, 0, 0, 31, 0, 31, 'tsuchi'); o.box(0, 1, 0, 31, 1, 31, 'kusa');
      for (z = 22; z < 32; z++) for (x = 0; x < 32; x++) { var r = Math.abs(z - river(x)); if (x < 13 || x > 18) { if (r < 1) { o.set(x, 1, z, 'mizu'); o.set(x, 0, z, 'suna'); } } }
      o.box(14, 1, 5, 17, 1, 31, 'tsuchi'); for (z = 5; z < 32; z++) { if (h2(3, z) > 0.55) o.set(14, 1, z, 'kusa'); if (h2(9, z) > 0.55) o.set(17, 1, z, 'kusa'); }
      TREE.forEach(function (p, n) {                                            // みき5〜6マス、葉は上だけ（下は 歩きやすい）
        var t = 5 + n % 2; o.box(p[0], B, p[1], p[0], B + t - 1, p[1], 'maruta'); o.box(p[0] - 1, B + t, p[1] - 1, p[0] + 1, B + t, p[1] + 1, 'ha'); o.box(p[0] - 1, B + t + 1, p[1], p[0] + 1, B + t + 1, p[1], 'ha'); o.box(p[0], B + t + 1, p[1] - 1, p[0], B + t + 1, p[1] + 1, 'ha'); [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (d) { if (h2(p[0] + d[0], p[1] + d[1]) > 0.35 && p[0] + d[0] >= 0 && p[0] + d[0] < 32) o.set(p[0] + d[0], B + t, p[1] + d[1], 'ha'); });
      });
      // 高い床の家（雨の多い土地の くふう）
      [[13, 9], [18, 9], [13, 13], [18, 13]].forEach(function (p) { o.box(p[0], B, p[1], p[0], B + 2, p[1], 'maruta'); }); o.box(13, B + 3, 9, 18, B + 3, 13, 'ita'); o.box(13, B + 4, 9, 18, B + 6, 9, 'ita'); o.box(13, B + 4, 9, 13, B + 6, 12, 'ita'); o.box(18, B + 4, 9, 18, B + 6, 12, 'ita'); o.set(13, B + 5, 11, ''); o.set(18, B + 5, 11, '');
      for (i = 0; i < 4; i++) { o.box(12, B + 7 + i, 8 + i, 19, B + 7 + i, 8 + i, 'akayaneb'); o.box(12, B + 7 + i, 14 - i, 19, B + 7 + i, 14 - i, 'akayaneb'); if (i < 3) { o.box(13, B + 7 + i, 9 + i, 13, B + 7 + i, 13 - i, 'ita'); o.box(18, B + 7 + i, 9 + i, 18, B + 7 + i, 13 - i, 'ita'); } }
      for (i = 0; i < 4; i++) o.box(15, B, 17 - i, 16, B + i, 17 - i, 'ita');
      [[2, 28], [6, 30], [26, 29], [29, 27], [9, 27], [22, 28]].forEach(function (p) { if (!W.id(p[0], B, p[1]) && W.info(p[0], 1, p[1]).k === 'kusa') o.set(p[0], B, p[1], 'yashi'); }); o.end();
    }
  };

  // ---- 動く物：正解した時だけ 動く（石切り機＝丸い のこぎりが 石の面を切る、ゴム＝みきの きずから 白いしるが うつわへ） ----
  function mk(L, ctx) { var T3 = ctx.T3, own = [], g = new T3.Group(), box = new T3.BoxGeometry(1, 1, 1); own.push(box); ctx.scene.add(g); L.o = { g: g, own: own, b: box, box: function (c, x, y, z, w, h, d) { var m = new T3.MeshLambertMaterial({ color: c }), e = new T3.Mesh(box, m); own.push(m); e.position.set(x, y, z); e.scale.set(w, h, d); g.add(e); return e; } }; return L.o; }
  function end(L) { if (!L.o) return; if (L.o.g.parent) L.o.g.parent.remove(L.o.g); if (L.o.robo) L.o.robo.close(); (L.o.w || []).forEach(function (q) { if (q.g.parent) q.g.parent.remove(q.g); q.m.dispose(); }); (L.o.cut || []).forEach(function (e) { if (e.parent) e.parent.remove(e); }); L.o.own.forEach(function (x) { x.dispose(); }); L.o = L.go = null; }
  function front(W, p) { var d = [[0, 1], [1, 0], [-1, 0], [0, -1]].filter(function (d) { return !W.id(p[0] + d[0], p[1], p[2] + d[1]) && !W.id(p[0] + d[0] * 2, p[1], p[2] + d[1] * 2); })[0]; return d || [0, 1]; }   // 手前の あいている向き
  // 光る 小さなブロックの輪：まだ取っていない所の 手前の面を まわる。取ったら消える。かくれている所は、前の石を ほると出てくる
  //  着いてからの話は1つだけ（行くたびに 次の話。L.no＝何回目か、tabi_go.js が入れる）：1つ目を取った後、取らない子には 14秒たったら。問題の間は 時間を止める
  function open(W, p) { return [[0, 1], [1, 0], [-1, 0], [0, -1]].some(function (d) { return !W.id(p[0] + d[0], p[1], p[2] + d[1]); }); }
  function waku(L, dt, ctx) {
    var o = L.o, N = root.Tochi && root.Tochi.now, Y = N && N.yuku, T3 = ctx.T3, i; if (!(N && N.busy)) { o.t = (o.t || 0) + dt; if (o.got) o.got += dt; } o.k = (o.k || 0) + dt;
    if (!o.han && (o.got > 1.2 || o.t > 14)) { o.han = 1; var h = L.HANASI[((L.no || 1) - 1) % L.HANASI.length]; if (ctx.msg) ctx.msg(h, 6); if (ctx.small && ctx.say) ctx.say(h.replace(/<br>/g, '')); }
    if (!o.w) { o.w = L.oreAt.map(function (p) { var g = new T3.Group(), m = new T3.InstancedMesh(o.b, o.wm = o.wm || mat(o, T3), 16); m.frustumCulled = false; g.add(m); g.visible = false; ctx.scene.add(g); return { g: g, m: m, p: p, f: null }; }); o.m4 = new T3.Matrix4(); o.col = new T3.Color();
      if (L.part && root.TochiDeai) o.robo = root.TochiDeai.make({ T3: T3, scene: ctx.scene, part: L.part, x: L.back[0] - 1.2, y: B, z: L.back[1] - 1.4, ry: 0.8, ok: true, still: ctx.still }); }   // 着いた所の 左に レールルが 待っている。そばへ行くと「帰る」のボタン
    if (o.robo) { var a = ctx.at ? ctx.at() : [0, 0, 0]; o.robo.tick(dt, { x: a[0], z: a[2], cam: ctx.cam }); }
    o.w.forEach(function (q) { var on = (!Y || !!Y.gem(q.p[0], q.p[1], q.p[2])) && open(ctx.W, q.p); if (on && !q.f) { q.f = front(ctx.W, q.p); q.g.position.set(q.p[0] + 0.5 + q.f[0] * 0.54, q.p[1] + 0.5, q.p[2] + 0.5 + q.f[1] * 0.54); q.g.rotation.y = Math.atan2(q.f[0], q.f[1]); } q.g.visible = on; if (!on) return;
      for (i = 0; i < 16; i++) { var s = i % 4 / 4 - 0.375, k = i >> 2, x = [s, 0.46, -s, -0.46][k], y = [0.46, -s, -0.46, s][k], u = ctx.still ? 0.6 : Math.pow(0.5 + 0.5 * Math.cos((i / 16 - o.k * 0.55) * Math.PI * 4), 2), z = 0.11 + u * 0.1; o.m4.makeScale(z, z, z).setPosition(x, y, u * 0.05); q.m.setMatrixAt(i, o.m4); q.m.setColorAt(i, o.col.setRGB(1, 0.62 + u * 0.36, 0.08 + u * 0.6)); } q.m.instanceMatrix.needsUpdate = true; q.m.instanceColor.needsUpdate = true; });
  }
  function mat(o, T3) { var m = new T3.MeshBasicMaterial(); o.own.push(m); return m; }
  function kikai(L, dt, ctx) {
    var o = L.o, T3 = ctx.T3, i; if (!o) { o = mk(L, ctx); o.box('#4a4f6a', 0, 0.18, 0, 1.5, 0.22, 1.1); [[-0.55, 0.4], [0.55, 0.4], [-0.55, -0.4], [0.55, -0.4]].forEach(function (q) { o.box('#2b2340', q[0], 0.12, q[1], 0.26, 0.26, 0.2); }); o.box('#ffb02e', 0, 0.62, -0.18, 1.2, 0.68, 0.62); o.box('#2b2340', 0, 0.98, -0.18, 0.9, 0.1, 0.44); o.box('#ffb02e', 0, 0.95, 0.32, 0.24, 0.2, 0.7);
      o.saw = new T3.Group(); for (i = 0; i < 4; i++) { var e = o.box('#cfd6e4', 0, 0, 0, 0.09, 0.86, 0.32); e.rotation.x = i * Math.PI / 4; o.saw.add(e); } var c = o.box('#ff6f4a', 0, 0, 0, 0.14, 0.2, 0.2); o.saw.add(c); o.saw.position.set(0, 0.95, 0.72); o.g.add(o.saw); o.g.position.set(24.5, B, 21.5); o.g.rotation.y = -0.7; }
    waku(L, dt, ctx); if (!o.cut) kizu(L, ctx); var G = L.go; if (!G) return; if (!G.f) { G.f = front(ctx.W, G.p); G.home = [24.5, B, 21.5, -0.7]; } G.t += dt; var t = G.t, n = t < 1.5 ? 1 : 0;   // 石の前へ あらわれて 切り、終わったら もとの場所へ
    if (!G.s) { var tx = G.f[1], tz = G.f[0]; G.s = [1, -1].filter(function (k) { var x = G.p[0] + G.f[0] + tx * k, z = G.p[2] + G.f[1] + tz * k; return !ctx.W.id(x, G.p[1], z); })[0] || 1; }   // 子どもの 横へ（体に重ならない）
    if (n) { var X = G.p[0] + 0.5 + G.f[0] * 0.95 + G.f[1] * G.s * ((ctx.cam && ctx.cam.aspect < 1 ? 1.08 : 1.35) - Math.min(0.2, t * 0.2)), Z = G.p[2] + 0.5 + G.f[1] * 0.95 + G.f[0] * G.s * ((ctx.cam && ctx.cam.aspect < 1 ? 1.08 : 1.35) - Math.min(0.2, t * 0.2)); var tl = ctx.cam && ctx.cam.aspect < 1; o.g.scale.setScalar(tl ? 0.56 : 0.72); o.g.position.set(X, G.p[1], Z); o.g.rotation.y = Math.atan2(G.p[0] + 0.5 + G.f[0] * 0.3 - X, G.p[2] + 0.5 + G.f[1] * 0.3 - Z); o.saw.rotation.x += dt * 22; o.saw.position.y = 0.95 + Math.sin(t * 4) * 0.18; } else { o.g.scale.setScalar(1); o.g.position.set(G.home[0], G.home[1], G.home[2]); o.g.rotation.y = G.home[3]; L.go = null; }
    kizu(L, ctx);
  }
  // 取った所には、のこぎりで切った みぞが残る（その日のうち）
  function kizu(L, ctx) { var o = L.o, N = root.Tochi && root.Tochi.now, Y = N && N.yuku, T3 = ctx.T3; if (!Y) return; o.cut = o.cut || []; o.km = o.km || (function () { var m = new T3.MeshLambertMaterial({ color: '#8a7a58' }); o.own.push(m); return m; })(); L.oreAt.forEach(function (p) { var k = p.join(); if (Y.gem(p[0], p[1], p[2]) || o.cut[k] || !open(ctx.W, p)) return; o.cut[k] = 1; var f = front(ctx.W, p); [-0.28, 0, 0.28].forEach(function (y) { var e = new T3.Mesh(o.b, o.km); e.position.set(p[0] + 0.5 + f[0] * 0.5, p[1] + 0.5 + y, p[2] + 0.5 + f[1] * 0.5); e.scale.set(f[0] ? 0.03 : 0.9, 0.05, f[0] ? 0.9 : 0.03); ctx.scene.add(e); o.cut.push(e); }); }); }
  function siru(L, dt, ctx) {
    var o = L.o; if (!o) { o = mk(L, ctx); o.cup = {}; L.oreAt.forEach(function (p) { var f = front(ctx.W, p), x = p[0] + 0.5 + f[0] * 0.56, z = p[2] + 0.5 + f[1] * 0.56, s = f[0] ? 1 : 0, c = o.box('#7a4a28', x + f[0] * 0.14, p[1] - 0.05, z + f[1] * 0.14, 0.34, 0.2, 0.34), k = o.box('#fffdf4', x + f[0] * 0.14, p[1] + 0.04, z + f[1] * 0.14, 0.26, 0.06, 0.26), l = o.box('#fffdf4', x - f[0] * 0.03, p[1] + 0.45, z - f[1] * 0.03, s ? 0.05 : 0.11, 0.72, s ? 0.11 : 0.05), n = o.box('#5a3018', x - f[0] * 0.05, p[1] + 0.45, z - f[1] * 0.05, s ? 0.04 : 0.2, 0.8, s ? 0.2 : 0.04), Y = root.Tochi && root.Tochi.now && root.Tochi.now.yuku, d = !!Y && !Y.gem(p[0], p[1], p[2]); [l, n].forEach(function (e) { e.rotation[s ? 'x' : 'z'] = s ? -0.55 : 0.55; e.visible = d; }); k.visible = d; if (d) { k.scale.y = 0.2; k.position.y = p[1] + 0.11; } o.cup[p.join()] = { m: k, l: l, n: n, y: p[1] + 0.81, c: c }; }); }
    waku(L, dt, ctx); var G = L.go, c; if (!G) return; c = o.cup[G.p.join()]; G.t += dt; if (c) { var u = Math.min(1, G.t / 0.6), v = Math.max(0, Math.min(1, (G.t - 0.5) / 0.9)); c.l.visible = c.n.visible = c.m.visible = true; c.l.scale.y = 0.05 + 0.67 * u; c.m.scale.y = 0.06 + 0.14 * v; c.m.position.y = G.p[1] + 0.01 + c.m.scale.y / 2; } if (G.t > 1.6 || !c) L.go = null;
  }
  root.TochiTabi = { LAND: LAND }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiTabi;
})(typeof window !== 'undefined' ? window : globalThis);
