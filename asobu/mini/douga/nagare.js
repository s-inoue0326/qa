// 動画の場面。1つの遊び＝1つの関数。yield＝1コマ進める、yield 'cut'＝次の場面（文が次へ進む所。文は douga.js）。順番は「何をするか → どう動かすか → できたら何が起きるか」。答え・きまりの中身は写さない
module.exports = {
  // ボウリング：はじく → たおれる → 問題（5・6さいは もう1回 投げる）
  bowl: { kami: true, f: function* (T) {
    yield* T.wait(0.6); var b = T.G.guide().path[0]; yield* T.drag([b, [b[0] + 2, b[1] - 40], [b[0] + 4, b[1] - 170]], 0.4, { in: 0.8 }); T.A.hide(); yield* T.wait(0.5);
    yield 'cut'; yield* T.until(function () { return DG.card || document.querySelector('.mi-ov'); }, 7);
    yield 'cut'; yield* T.wait(3);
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
    yield* T.wait(0.5); yield 'cut'; yield* T.tap('.ck-b .go', 0.6); T.A.hide(); yield* T.wait(2);
  } },
  // ころころ工場：玉を なぞって つなぐ
  koro: { f: function* (T) {
    yield* T.skip('pick'); for (var k = 0; k < 2; k++) { yield* T.mode('pick', 8); yield* T.wait(0.7); var l = T.G.guide().path; yield* T.drag(l, 0.45 * l.length, { in: 0.6, hold: 0.25 }); T.A.hide(); yield* T.wait(k ? 2 : 1.2); if (!k) yield 'cut'; }
  } },
  // いろぬり：カード → うごかす → 投げる → ライバル
  paint: { kami: true, f: function* (T) {
    yield* T.skip('card'); yield* T.wait(0.6); yield* T.tap('.pt-c button:nth-child(2)', 0.7); yield* T.wait(0.5);
    yield 'cut'; var c = T.G.cur, z = T.G.core.n, at = function (x, y) { return T.X.px(x - z / 2, 0.1, y - z / 2); }; yield* T.drag([at(c.x + c.w / 2, c.z + c.h / 2), at(z / 2, z / 2)], 1.2, { in: 0.6 }); yield* T.wait(0.3);
    yield 'cut'; yield* T.tap('.pt-go', 0.6); T.A.hide(); yield* T.wait(3.4);
  } },
  // たからほり：地図を見る → おなじ所を ほる
  dig: { f: function* (T) {
    yield* T.wait(2.4); if (document.querySelector('.dg-pn')) { yield* T.tap('.dg-pn .go', 0.6); T.A.hide(); yield* T.skip('dig'); } yield 'cut'; yield* T.wait(0.6);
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
    yield 'cut'; yield* T.until(function () { return DG.card || document.querySelector('.mi-ov'); }, 8); yield* T.wait(3);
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
// 5・6さいも 同じ動きの遊び（問題の紙は出ない）
['dash', 'cook', 'koro', 'paint', 'dig', 'rhythm', 'beat', 'picnic', 'rail'].forEach(function (k) { module.exports[k + '_k'] = { f: module.exports[k].f }; });
