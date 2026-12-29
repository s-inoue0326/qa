// にっぽん アイランド：本物の地図の形をした日本の上を歩いて、名物と方角を手がかりに 8つの都道府県をさがす。1ます＝およそ10km、画面の奥（はじめの向き）が北
//  中身は nihon_core.js、地形は nihon_map.js、遊びは chizu.js（せかい アイランドと同じ）、島の共通の部分は shima_base.js
(function (root) {
  'use strict';
  var D = { id: 'nihon', name: 'にっぽん アイランド', go: 'にほんの たび！', good: 'にほんの たび 大《だい》せいこう！', lead: '日本《にほん》の 地図《ちず》の 上《うえ》を 歩《ある》いて、県《けん》を さがそう。<b>8つ 見《み》つけたら クリア！</b><br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。県《けん》の 台《だい》の 上《うえ》で 止《と》まると 答《こた》えに なるよ',
    load: ['shima', 'norimono'], size: [-141, 97, 14, -113, 128], start: [12.2, 2.3, 8.9], far: 62, sky: ['#49aef2', '#d3f1ff'], sea: ['#46b4ea', '#2f97d8'], pal: null, isle: function (A) { return root.ChizuIsle(A, D); },
    sen: true, core: 'NihonCore', map: 'NihonMap', mapName: '日本の地図', top: [2, 2, 5.2], topSay: '富士山《ふじさん》の てっぺん！<small>3776m 日本《にほん》で いちばん 高《たか》い 山《やま》</small>', view: [-86, -113, 183, 176, 5], inset: { x0: -141, x1: -72, z0: 63, z1: 128, dx: 57, dz: -174 }, far2: 60,
    bridge: function (p) { return p.z < -40 ? '下《した》は 海《うみ》。本物《ほんもの》は 青函《せいかん》トンネル' : '海《うみ》の 上《うえ》の 橋《はし》'; },
    deck: [7, 12, 5, 9], yukaAt: [9.4, 7.3, 4.7] };
  root.Mini.add('nihon', function (X) { D.pal = root.ChizuPal(); if (X.w / X.h < 0.8) { D.start = [10.5, 2.3, 6.1]; D.yukaAt = [10.5, 7.9, 3.8]; } else { D.start = [12.2, 2.3, 8.9]; D.yukaAt = [9.4, 7.3, 4.7]; } return root.ShimaBase(X, D); });
})(window);
