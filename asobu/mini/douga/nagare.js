// 動画の場面。1つの遊び＝1つの関数。yield＝1コマ進める、yield 'cut'＝次の場面（文が次へ進む所。文は douga.js）。順番は「何をするか → どう動かすか → できたら何が起きるか」。答え・きまりの中身は写さない
module.exports = {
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
