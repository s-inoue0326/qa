// 動画の場面。1つの遊び＝1つの関数。yield＝1コマ進める、yield 'cut'＝次の場面（文が次へ進む所。文は douga.js）。順番は「何をするか → どう動かすか → できたら何が起きるか」。答え・きまりの中身は写さない
module.exports = {
  // ボウリング：はじく → たおれる → 問題（5・6さいは もう1回 投げる）
  bowl: { kami: true, f: function* (T) {
    yield* T.wait(0.6); var b = T.G.guide().path[0]; yield* T.drag([b, [b[0] + 2, b[1] - 40], [b[0] + 4, b[1] - 170]], 0.4, { in: 0.8 }); T.A.hide(); yield* T.wait(0.5);
    yield 'cut'; yield* T.until(function () { return DG.card || document.querySelector('.mi-ov'); }, 7);
    yield 'cut'; yield* T.wait(4);
  } },
  bowl_k: { f: function* (T) {
    yield* T.wait(0.6); var b = T.G.guide().path[0]; yield* T.drag([b, [b[0] + 2, b[1] - 40], [b[0] + 4, b[1] - 170]], 0.4, { in: 0.8 }); T.A.hide(); yield* T.wait(0.5);
    yield 'cut'; yield* T.until(function () { return document.querySelector('.mi-ov'); }, 7); yield* T.wait(0.8);
  } },
  // ゴルフ：旗の数の あたりを さわる → うつ → のこりを ボタンで
  golf: { f: function* (T) {
    yield* T.skip('aim'); yield* T.wait(0.7); var h = T.G.hole, x = Math.min(0.97, h.t / h.N + 0.12), p = T.X.px(T.G.xOf(x * h.N), 0.4, 0.4);
    yield* T.drag([[p[0] - 90, p[1]], p], 0.9, { hold: 0.3 }); yield* T.wait(0.4);
    yield 'cut'; yield* T.tap('.ck-b .go', 0.6); T.A.hide(); yield* T.mode('putt', 8); yield* T.wait(0.6);
    yield 'cut'; var n = Math.abs(h.t - T.G.at); for (var i = 0; i < h.tools.length; i++) while (n >= h.tools[i][1]) { n -= h.tools[i][1]; yield* T.tap('.ck-b [data-v="' + i + '"]', 0.35); yield* T.wait(0.15); }
    yield* T.tap('.ck-b .go', 0.5); T.A.hide(); yield* T.wait(2.2);
  } },
  golf_k: { f: function* (T) {
    yield* T.skip('putt'); yield* T.wait(0.7); yield* T.drag(T.G.guide().path, 2, { hold: 0.3, in: 0.7 }); yield* T.wait(0.6);
    yield 'cut'; yield* T.tap('.ck-b .go', 0.6); T.A.hide(); yield* T.wait(3);
  } },
  // ダッシュ：つづきの とびらを さわる
  dash: { kami: true, f: function* (T) { yield* T.skip('pick'); yield* T.wait(1.2); yield* T.door(); yield* T.wait(0.8); yield 'cut'; yield* T.mode('pick', 8); yield* T.wait(0.8); yield* T.door(); yield* T.wait(1.2); } },
  // キッチン：入れる → ぴったりで「できた」
  cook: { f: function* (T) {
    yield* T.skip(function () { return document.querySelector('.ck-b .go'); }); yield* T.wait(1); var o = T.G.now, n = o.goal;
    var l = [].map.call(document.querySelectorAll('.ck-b button[data-v]:not(.ck-u):not(.go)'), function (b) { return +b.dataset.v; }).sort(function (a, b) { return b - a; });
    for (var i = 0; i < l.length; i++) while (n >= l[i]) { n -= l[i]; yield* T.tap('.ck-b [data-v="' + l[i] + '"]', 0.3); yield* T.wait(0.25); }
    yield* T.wait(0.5); yield 'cut'; yield* T.tap('.ck-b .go', 0.6); T.A.hide(); yield* T.wait(1.7);
  } },
  // ころころ工場：玉を なぞって つなぐ
  koro: { f: function* (T) {
    yield* T.skip('pick'); for (var k = 0; k < 2; k++) { yield* T.mode('pick', 8); yield* T.wait(0.7); var l = T.G.guide().path; yield* T.drag(l, 0.45 * l.length, { in: 0.6, hold: 0.25 }); T.A.hide(); yield* T.wait(k ? 2 : 1.2); if (!k) yield 'cut'; }
  } },
  // いろぬり：カード → うごかす → 投げる → ライバル
  paint: { kami: true, f: function* (T) {
    yield* T.skip('card'); yield* T.wait(0.6); yield* T.tap('.pt-c button:nth-child(2)', 0.7); yield* T.wait(0.5);
    yield 'cut'; var c = T.G.cur, z = T.G.core.n, at = function (x, y) { return T.X.px(x - z / 2, 0.1, y - z / 2); }; yield* T.drag([at(c.x + c.w / 2, c.z + c.h / 2), at(z / 2, z / 2)], 1.2, { in: 0.6 }); yield* T.wait(0.3);
    yield 'cut'; yield* T.tap('.pt-go', 0.6); T.A.hide(); yield* T.until(function () { return DG.card || document.querySelector('.mi-ov'); }, 3);
  } },
  // たからほり：地図を見る → おなじ所を ほる
  dig: { f: function* (T) {
    yield* T.wait(2.4); if (document.querySelector('.dg-pn')) { yield* T.tap('.dg-pn .go', 0.9); T.A.hide(); yield* T.skip('dig'); } yield 'cut'; yield* T.wait(0.6);
    for (var g = T.G.core, k = 0; k < Math.min(2, g.tr.length); k++) { yield* T.mode('dig', 6); var o = g.tr[k], v = T.G.isl.localToWorld(T.G.isl.position.clone().set(o.x - g.n / 2 + 0.5, 0, o.z - g.n / 2 + 0.5)), n = 0; while (!o.got && n++ < 4) { yield* T.tap(T.X.px(v.x, v.y, v.z), n > 1 ? 0.15 : 0.6); yield* T.wait(0.8); } yield* T.wait(0.6); }
    T.A.hide(); yield* T.wait(0.8);
  } },
  // リズム：太鼓に のった時に さわる
  rhythm: { f: function* (T) { var m = [T.X.w * 0.5, T.X.h * 0.72]; yield* T.skip(function () { return T.G.core && T.G.T > T.G.core.hits[0].t - 3; }); yield* T.move(T.A, m[0] + 14, m[1] + 14, 0.5); yield* T.beat(m, 2, 9); yield 'cut'; yield* T.beat(m, 3, 9); yield* T.wait(0.5); } },
  // ビート：見本 → おなじに うつ
  beat: { f: function* (T) { var m = [T.X.w * 0.5, T.X.h * 0.8]; yield* T.skip(function () { return T.G.core && T.G.core.cues.length && T.G.T > T.G.core.cues[0].t - 0.4; }); yield* T.until(function () { return T.G.T > T.G.core.hits[0].t - 0.9; }, 14); yield 'cut'; yield* T.beat(m, 3, 9); yield* T.wait(0.5); } },
  // ピクニック：食べ物を さわる → シートへ
  picnic: { f: function* (T) {
    var p = T.G.pl[0], l = p.items.filter(function (q) { return q.on === 'field'; }), go = null; yield* T.wait(1.2);
    if (p.o.k === 'cnt') go = l.slice(0, p.o.t); else l.forEach(function (a, i) { l.forEach(function (b, j) { if (!go && i < j && (p.o.k === 'mul' ? a.v * b.v : a.v + b.v) === p.o.t) go = [a, b]; }); });
    for (var i = 0; i < go.length; i++) { yield* T.tap(T.X.px(go[i].x, 0.4, go[i].z), 0.6); yield* T.until(function () { return p.bag.indexOf(go[i]) >= 0; }, 5); yield* T.wait(0.2); }
    yield 'cut'; yield* T.tap(T.X.px(p.hx, 0.2, p.hz), 0.6); T.A.hide(); yield* T.wait(3.6);
  } },
  // 鉄道：きっぷ → 出発 → 駅で お店
  rail: { kami: true, f: function* (T) {
    yield* T.skip('pick'); yield* T.wait(1.2); yield* T.tap('.rl-c button', 0.6); yield* T.wait(0.8); yield* T.tap('.rl-go', 0.5); T.A.hide();
    yield 'cut'; yield* T.until(function () { return DG.card || document.querySelector('.mi-ov'); }, 8); yield* T.wait(1.8);
  } },
  // 地図・草・星・町を 歩く遊び：お題の ほうへ歩く → 台の上で止まる
  chizu: { f: function* (T) {
    var q = T.goal(); T.face(T.toward(q), 0.3); yield* T.wait(1.2); yield* T.walk(q[0], q[2], { max: 1.7, r: 3 }); yield* T.wait(0.5);
    yield* T.near(q, 3.2); yield 'cut'; yield* T.wait(0.3); yield* T.walk(q[0], q[2], { max: 1.6, r: 0.5 }); T.A.hide(); yield* T.wait(3.8);
  } },
  // 日本・世界：始まる所が 海の上の床なので、陸の上から歩く。世界は 先に 飛行機（5・6さいは ボタン、小学生は 地図から）
  tabi: { f: function* (T) {
    var q = T.goal(), b, D = document; T.face(T.toward(q), 0.3);
    if (DG.id === 'sekai') {
      if (T.X.small) { yield* T.skip(function () { b = D.querySelector('.nh-f'); return b && !b.hidden; }, 8); yield* T.wait(1.4); yield* T.tap('.nh-f', 0.7); }
      else { yield* T.wait(1); yield* T.tap('.nh-m', 0.6); yield* T.wait(0.9); var m = D.querySelector('.nh-mp').getBoundingClientRect(), g = D.querySelector('.nh-sc').getBoundingClientRect(), l = [].slice.call(D.querySelectorAll('[data-air]')).filter(function (e) { var r = e.getBoundingClientRect(); return e.dataset.air !== '1' && r.left > g.left + 10 && r.right < g.right - 10; }).sort(function (a, b) { var d = function (e) { var z = T.G.I.at(+e.dataset.air); return Math.hypot(z[0] - q[0], z[1] - q[2]); }; return d(a) - d(b); }); yield* T.tap('[data-air="' + l[0].dataset.air + '"]', 0.7); }
      T.A.hide(); T.stay(); yield* T.wait(1.6); yield* T.near(q, 6); yield 'cut';
    } else yield* T.near(q, 6);
    yield* T.wait(0.8); yield* T.walk(q[0], q[2], { max: 2, r: 2.2 }); yield* T.wait(0.6);
    yield 'cut'; yield* T.wait(0.3); yield* T.walk(q[0], q[2], { max: 1.8, r: 0.5 }); T.A.hide(); yield* T.wait(3.8);
  } },
  // 火山：光る柱の たねを取る → 黒い岩を わたる
  kazan: { f: function* (T) {
    var q = T.goal(); T.face(T.toward(q), 0.3); yield* T.wait(0.8); yield* T.walk(q[0], q[2], { max: 4 }); yield* T.wait(1.4);
    var g = T.G, p = g.p, l = g.W.q.kuro, i, j = l[0][0]; p.x = -2.5 + j * 2.5; p.z = 37.4; p.y = 3.6; p.vy = 0; T.face(0); for (i = 0; i < 14; i++) yield 'skip'; T.face(0);
    yield 'cut'; yield* T.wait(0.6); for (i = 0; i < l.length; i++) { if (l[i].indexOf(j) < 0) j = l[i].slice().sort(function (a, b) { return Math.abs(a - j) - Math.abs(b - j); })[0]; yield* T.walk(-2.5 + j * 2.5, 34.95 - i * 2.5, { max: 2, go: i < l.length - 1, r: 0.4 }); } yield* T.wait(1.2);
  } },
  // ゆき・恐竜・海の島：たねを取る → ジャンプ → 紙の台（5・6さいは モンスター）
  shima2: { kami: true, f: function* (T) {
    var g = T.G, q = g.I.go.michi; T.face(T.toward([q[0], 0, q[1]]), 0.4); yield* T.wait(0.4); yield* T.walk(q[0], q[1], { max: 4 }); yield* T.wait(1.3);
    yield 'cut'; yield* T.jump(0.3); yield* T.wait(0.7); yield* T.jump(0.3); yield* T.wait(0.6);
    if (g.X && g.X.small || !g.W.dk0.length) { var e = g.W.tk.T.list.filter(function (x) { return !x.row && x.move === 'hane'; }).pop(), i; yield* T.near([e.x, g.top(Math.floor(e.x), Math.floor(e.z)), e.z], 3.6); T.face(T.toward([e.x, 0, e.z])); yield 'cut'; yield* T.wait(0.3); for (i = 0; i < 4 && !g.W.q.foe[e.id]; i++) { yield* T.walk(e.x, e.z, { max: i ? 0.4 : 1.4, r: 1.9 }); yield* T.hit(1); } T.A.hide(); T.B.hide(); yield* T.wait(1.6); return; }
    var d = g.W.dk0[0], y = g.top(Math.floor(d.x), Math.floor(d.z)); yield* T.near([d.x, y, d.z], 4); yield 'cut'; yield* T.wait(0.2); yield* T.walk(d.x, d.z, { max: 3, r: 1.5 }); yield* T.jump(0.25, [d.x, d.z]); yield* T.wait(4);
  } },
  // 海：泳いで しんじゅ → 上へ → たたく
  umi: { f: function* (T) {
    var g = T.G, w = g.W, q = w.pearl[0], e = w.foe[0], p = g.p, i, d; yield* T.wait(0.8); yield* T.walk(q.x, q.z, { max: 2.2 }); yield* T.wait(1.2);
    yield 'cut'; yield* T.jump(1.5); yield* T.wait(0.9);
    d = w.G.at(w.G.near(e.x, e.z).u); for (i = 0; i < 10; i++) { p.x = e.x - d.dx * 2.2; p.z = e.z - d.dz * 2.2; p.y = e.y; T.face(T.toward([e.x, 0, e.z])); yield 'skip'; }
    yield 'cut'; for (i = 0; i < 3 && w.foe.indexOf(e) >= 0; i++) { p.y = Math.max(p.y, e.y - 0.3); yield* T.walk(e.x, e.z, { max: 0.5, r: 1.8 }); yield* T.hit(1); } T.A.hide(); T.B.hide(); yield* T.wait(1.6);
  } },
  // 空：みほん（自動で2つ くぐって、数が 上の ならびに入る）→ 向きを かえて つぎの輪 → はやく
  sora: { f: function* (T) {
    yield* T.skip('mihon'); var g = T.G, w = g.W, q = w.q, n0; yield* T.mode('play', 9); n0 = w.got; yield* T.wait(0.5); yield 'cut';
    var next = function () { return w.rings.filter(function (r) { return r.v === q.seq[q.show + w.got]; })[0]; }, o = next(), m = T.mid('.ar-j'); yield* T.fly(o, 7, function () { return w.got > n0; }); yield* T.wait(0.8);
    o = next(); yield* T.fly(o, 1, function () { return false; }); yield* T.move(T.B, m[0], m[1], 0.3); T.B.down(); yield* T.fly(o, 6, function () { return w.got > n0 + 1; }); T.B.up(); yield* T.wait(0.8);
  } },
  // 雪：ころがして かたまりに当てる → 輪の中で ボタン
  yuki: { f: function* (T) {
    yield* T.skip('play'); var g = T.G, w = g.W, b = g.b, n = 0, s = g.SPOT[0]; yield* T.wait(0.6);
    for (; n < 2; n++) { var o = w.lumps.slice().sort(function (c, d) { return Math.hypot(c.x - b.x, c.z - b.z) - Math.hypot(d.x - b.x, d.z - b.z); })[0]; yield* T.walk(o.x, o.z, { max: 2.6, go: 1, r: 0.2 }); }
    T.A.up(); yield* T.wait(0.5); b.cm = w.q.a; b.x = s[0] + 3; b.z = s[1] + 5; b.vx = b.vz = 0; for (n = 0; n < 20; n++) yield 'skip';
    yield 'cut'; yield* T.walk(s[0], s[1], { max: 2.4, r: 1 }); yield* T.jump(0.25); yield* T.wait(2.6);
  } },
  // ぼうけん アイランド：歩いて たねを取る → ジャンプ → オレンジの台で問題 → 橋が かかる
  shima: { kami: true, f: function* (T) {
    var h = function () { return T.G.W; };
    T.face(0, 0.4); yield* T.wait(0.4); yield* T.walk(2, 11, { max: 4 }); yield* T.wait(1.3);
    yield 'cut'; yield* T.jump(0.3); yield* T.wait(0.7); yield* T.jump(0.3); yield* T.wait(0.6);
    yield 'cut'; yield* T.walk(6.6, 6.3, { max: 4 }); yield* T.jump(0.25, [6.6, 4.5]); yield* T.wait(2.15);
    yield 'cut'; yield* T.wait(1.05); yield* T.walk(9.5, 4.5, { go: 1, max: 2 }); yield* T.walk(h().b1 + 1, 4.5, { max: 3.5 }); yield* T.wait(0.5);
  } },
  // 5・6さい：歩いて たねを取る → ジャンプ → 川の数と おなじ数の板に とびのる → 橋が かかる（数は 遊ぶたびに変わる）
  shima_k: { f: function* (T) {
    var W = T.G.W, h = W.hs[0], o = W.pl.filter(function (p) { return p.v === h.q.val; })[0], x = o.x + 0.8;
    T.face(0, 0.4); yield* T.wait(0.4); yield* T.walk(2, 11, { max: 4 }); yield* T.wait(1.1);
    yield 'cut'; yield* T.jump(0.3); yield* T.wait(0.7); yield* T.jump(0.3); yield* T.wait(0.6);
    yield 'cut'; yield* T.walk(2.4, o.z, { max: 4 }); yield* T.wait(0.9); yield* T.jump(0.3, [x, o.z]);
    yield 'cut'; yield* T.wait(1.3); yield* T.walk(9.8, 4.5, { go: 1, max: 3 }); yield* T.walk(h.x + h.q.len + 1.2, 4.5, { max: 3.5 }); yield* T.wait(0.5);
  } }
};
var M = module.exports; ['sekai', 'nihon', 'kusa', 'hosi', 'machi'].forEach(function (k) { M[k] = { f: k === 'sekai' || k === 'nihon' ? M.tabi.f : M.chizu.f }; }); ['shima3', 'shima4'].forEach(function (k) { M[k] = M.shima2; });
// 5・6さいも 同じ動きの遊び（問題の紙は出ない）
['dash', 'cook', 'koro', 'paint', 'dig', 'rhythm', 'beat', 'picnic', 'rail', 'kazan', 'shima2', 'shima3', 'shima4', 'sekai', 'nihon', 'kusa', 'hosi', 'machi', 'umi', 'sora', 'yuki'].forEach(function (k) { module.exports[k + '_k'] = { f: module.exports[k].f }; });
