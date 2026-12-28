// あそびかたの動画の表。at＝場面の区切り（秒。toru.js が書きこむ）、s＝場面ごとの文（声で読む。ぜんぶで 声15秒まで）
//   動画を足す：nagare.js に場面を書く → ここに1行足す → node asobu/mini/douga/toru.js 名前。_k＝5・6さい用。動画が無い遊び・無い年は、今までの絵と手本が出る
(function (root) {
  'use strict';
  var V = '1', L = {
    shima: { at: [0, 3.67, 6.2, 11.93, 16.2], s: ['光《ひか》る たねを 8つ さがそう。左《ひだり》の 丸《まる》で 歩《ある》くよ。', 'オレンジの ボタンで ジャンプ。', 'オレンジの 台《だい》に のって ジャンプすると、問題《もんだい》が 出《で》るよ。', 'とけたら、道《みち》が できる！'] },
    shima_k: { at: [0, 3.67, 6.2, 10.47], s: ['光《ひか》る たねを 8つ さがそう。左《ひだり》の 丸《まる》で 歩《ある》くよ。', 'オレンジの ボタンで ジャンプ。', '高《たか》い ところは、ばねに のって ピョーン！'] }
  };
  var D = { of: function (id, small, base) { var k = small ? id + '_k' : id, v = L[k]; return v && v.at.length === v.s.length + 1 ? { src: base + 'douga/' + k + '.mp4?d=' + V, at: v.at, s: v.s } : null; }, all: L };
  if (typeof module !== 'undefined') module.exports = D; else root.MiniDouga = D;
})(typeof window === 'undefined' ? globalThis : window);
