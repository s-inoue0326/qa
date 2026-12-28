// 動画の場面。1つの遊び＝1つの関数。yield＝1コマ進める、yield 'cut'＝次の場面（文が次へ進む所。文は douga.js）。順番は「何をするか → どう動かすか → できたら何が起きるか」。答え・きまりの中身は写さない
module.exports = {
  // ぼうけん アイランド：歩いて たねを取る → ジャンプ → オレンジの台で問題 → 橋が かかる
  shima: { kami: true, f: function* (T) {
    var h = function () { return T.G.W; };
    T.face(0, 0.4); yield* T.wait(0.4); yield* T.walk(2, 11, { max: 4 }); yield* T.wait(1.3);
    yield 'cut'; yield* T.jump(0.3); yield* T.wait(0.7); yield* T.jump(0.3); yield* T.wait(0.6);
    yield 'cut'; yield* T.walk(4.9, 6.4, { max: 4 }); yield* T.walk(6.6, 4.5, { go: 1, r: 1.35 }); yield* T.jump(0.25); yield* T.walk(6.6, 4.5, { r: 0.25, max: 1.2 }); yield* T.wait(2.6);
    yield 'cut'; yield* T.wait(0.6); yield* T.walk(h().b1 + 0.8, 4.5, { max: 4.5 }); yield* T.wait(0.5);
  } },
  // 5・6さい：歩いて たねを取る → ジャンプ → ばねで 高い所の たねを取る（紙の問題は出ない）
  shima_k: { f: function* (T) {
    T.face(0, 0.4); yield* T.wait(0.4); yield* T.walk(2, 11, { max: 4 }); yield* T.wait(1.3);
    yield 'cut'; yield* T.jump(0.3); yield* T.wait(0.7); yield* T.jump(0.3); yield* T.wait(0.6);
    T.G.p.put(9, 3.2, -7, 0); T.face(0.35, 0.3); yield 'cut'; yield* T.wait(0.3); yield* T.walk(10.5, -11.4, { go: 1, r: 0.5, max: 3 }); var n = 0; while (T.G.p.y < 8.6 && n++ < 40) yield; yield* T.walk(14.8, -11, { max: 3 }); yield* T.wait(1.6);
  } }
};
