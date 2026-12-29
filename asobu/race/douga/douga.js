// レースの「あそびかたの動画」の表。at＝場面の区切り（秒。toru.js が書きこむ）、s＝場面ごとの文（声で読む。ぜんぶで 声15秒まで、test/annai.js が長さを見る）
//   of(遊び方, { auto: アクセルが自動か, pad: コントローラーがあるか }, 置き場所)。動画と ちがう操作になる時（コントローラー・アクセルを自分で・1台で2〜4人）は null＝今までの絵と手本（bun.js）
(function (root) {
  'use strict';
  var V = '2', L = {
    solo: { at: [0, 3.6, 7.8, 11.07, 14.6, 17.67], s: ['問題《もんだい》に 正解《せいかい》すると、前《まえ》から スタート。', '「2」で Aを 押《お》したまま、ダッシュ。', '左《ひだり》の 丸《まる》で 曲《ま》がろう。', '箱《はこ》を とって、Lで 使《つか》おう。', '3周《しゅう》 走《はし》って、1位《い》を めざそう。'] },
    small: { at: [0, 3.8, 8, 11.27, 14.33], s: ['もんだいに せいかいすると、まえから スタート。', '「2」で Aを おしたまま、ダッシュ。', 'ひだりの まるで まがれるよ。', '3しゅう はしって、1ばんを めざそう。'] }
  };
  // 同じ動画で、さいごの場面の文だけ替える遊び方
  var END = { cup: '3つの コースで、点《てん》を 競《きそ》おう。', vs: '3周《しゅう》 走《はし》って、相手《あいて》に 勝《か》とう。' };
  function of(k, o, base) { var n = k === 'small' ? k : 'solo', v = L[n]; o = o || {}; if (k === 'party' || o.pad || !o.auto || v.at.length !== v.s.length + 1) return null; return { src: (base || '') + 'douga/' + n + '.mp4?d=' + V, at: v.at, s: END[k] ? v.s.slice(0, -1).concat(END[k]) : v.s }; }
  root.RaceDouga = { of: of, all: L }; if (typeof module !== 'undefined') module.exports = root.RaceDouga;
})(typeof window === 'undefined' ? globalThis : window);
