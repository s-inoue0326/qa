// にっぽん アイランド：本物の地図の形をした日本の上を歩いて、名物と方角を手がかりに 8つの都道府県をさがす。1ます＝およそ10km、画面の奥（はじめの向き）が北
//  中身は nihon_core.js、地形は nihon_map.js、遊びは chizu.js（せかい アイランドと同じ）、島の共通の部分は shima_base.js
(function (root) {
  'use strict';
  var D = { id: 'nihon', name: 'にっぽん アイランド', go: 'にほんの たび！', good: 'にほんの たび 大《だい》せいこう！', lead: '日本《にほん》の 地図《ちず》の 上《うえ》を 歩《ある》いて、8つの 県《けん》を さがそう。<br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。右《みぎ》の オレンジで、県《けん》の 台《だい》に とびのろう',
    load: ['shima'], size: [-141, 97, 14, -113, 128], start: [12.2, 2.3, 8.9], far: 62, sky: ['#49aef2', '#d3f1ff'], sea: ['#46b4ea', '#2f97d8'], pal: null, isle: function (A) { return root.ChizuIsle(A, D); },
    core: 'NihonCore', map: 'NihonMap', mapName: '日本の地図', top: [2, 2, 5.2], topSay: '富士山《ふじさん》の てっぺん！<small>3776m 日本《にほん》で いちばん 高《たか》い 山《やま》</small>', view: [-86, -113, 183, 176, 5], inset: { x0: -141, x1: -72, z0: 63, z1: 128, dx: 57, dz: -174 }, far2: 60,
    bridge: function (p) { return p.z < -40 ? '下《した》は 海《うみ》。本物《ほんもの》は 青函《せいかん》トンネル' : '海《うみ》の 上《うえ》の 橋《はし》'; },
    yuka: ['けんを さがそう'], deck: [7, 12, 5, 9], yukaAt: [9.3, 7.2, 4.4], yukaPic: pic };
  // 床の案内の まん中の絵：日本の形
  function pic(g, x, y) { var M = root.NihonMap, G = root.NihonCore.grid(M); for (var z = 0; z < M.h; z += 3) for (var i = 45; i < M.w; i += 3) { var k = G.get(i + M.x0, z + M.z0); if (!k || k === 48 || z > 185) continue; g.fillStyle = D.pal[1 + M.c[k - 1] * 3]; g.fillRect(x + (i - 145) * 1.35, y + (z - 95) * 1.35, 4.4, 4.4); } }
  root.Mini.add('nihon', function (X) { D.pal = root.ChizuPal(); if (X.w / X.h < 0.8) { D.start = [10.5, 2.3, 6.1]; D.yukaAt = [10.5, 7.9, 3.5]; } else { D.start = [12.2, 2.3, 8.9]; D.yukaAt = [9.3, 7.2, 4.4]; } return root.ShimaBase(X, D); });
})(window);
