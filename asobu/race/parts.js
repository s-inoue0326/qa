// 車の部品の一覧。お店（あそぶページ）と レースが 同じ物を読む。見た目と音だけで、速さは変わらない
//   RaceParts.list = [{ id, kind: 'body'（車体の色）| 'tire' | 'flag' | 'horn', name, color（お店の絵に使う色） }]
//   Race.open({ cart: { body: id, tire: id, flag: id, horn: id } })。無い物・知らない番号は 今のまま
(function (root) {
  'use strict';
  var list = [
    { id: 'aka', kind: 'body', name: '赤《あか》', color: '#e23b34' }, { id: 'ao', kind: 'body', name: '青《あお》', color: '#2f86e8' }, { id: 'midori', kind: 'body', name: '緑《みどり》', color: '#3aa845' }, { id: 'kiiro', kind: 'body', name: '黄色《きいろ》', color: '#f5b81c' }, { id: 'momo', kind: 'body', name: 'ピンク', color: '#ff7fb8' }, { id: 'murasaki', kind: 'body', name: 'むらさき', color: '#8d5fe0' }, { id: 'mizu', kind: 'body', name: '水色《みずいろ》', color: '#5cc8ef' }, { id: 'kuro', kind: 'body', name: '黒《くろ》', color: '#3c3a4e' }, { id: 'shiro', kind: 'body', name: '白《しろ》', color: '#f4f2ec' }, { id: 'kin', kind: 'body', name: '金色《きんいろ》', color: '#e0a21a' },
    { id: 'w_ao', kind: 'tire', name: '青《あお》いタイヤ', color: '#2566c8' }, { id: 'w_momo', kind: 'tire', name: '花《はな》のタイヤ', color: '#f06a9e' }, { id: 'w_hoshi', kind: 'tire', name: '星《ほし》のタイヤ', color: '#5a4a8a' }, { id: 'w_kin', kind: 'tire', name: '金《きん》のタイヤ', color: '#d99a17' },
    { id: 'f_hoshi', kind: 'flag', name: '星《ほし》の旗《はた》', color: '#3b4fb8' }, { id: 'f_heart', kind: 'flag', name: 'ハートの旗《はた》', color: '#f0364a' }, { id: 'f_kan', kind: 'flag', name: '王様《おうさま》の旗《はた》', color: '#8a3fb0' }, { id: 'f_niji', kind: 'flag', name: 'にじの旗《はた》', color: '#43b649' },
    { id: 'h_pupu', kind: 'horn', name: 'プップー', color: '#ffc62e' }, { id: 'h_rappa', kind: 'horn', name: 'ラッパ', color: '#e0a21a' }, { id: 'h_ahiru', kind: 'horn', name: 'アヒル', color: '#ff8f2a' }, { id: 'h_kisha', kind: 'horn', name: '汽車《きしゃ》', color: '#5a4a8a' }];
  // ホーンの音：[始まり（秒）, 高さ, 長さ, 終わりの高さ]
  var HORN = { h_pupu: [[0, 440, 0.12, 440], [0.18, 440, 0.32, 440]], h_rappa: [[0, 523, 0.12, 523], [0.14, 659, 0.12, 659], [0.28, 784, 0.12, 784], [0.42, 1047, 0.36, 1047]], h_ahiru: [[0, 620, 0.13, 380], [0.2, 620, 0.13, 380]], h_kisha: [[0, 370, 0.3, 392], [0, 466, 0.3, 494], [0.4, 370, 0.55, 370], [0.4, 466, 0.55, 466]] };
  root.RaceParts = { list: list, get: function (id, kind) { return list.filter(function (p) { return p.id === id && (!kind || p.kind === kind); })[0] || null; }, horn: HORN };
})(typeof window !== 'undefined' ? window : globalThis);
