// せかい アイランド：本物の世界地図の形をした島の上を歩いて、名物・国旗・方角を手がかりに、6つの地域の国と、南極大陸と、3つの海をさがす。1ます＝緯度・経度 1.5度
//  中身は sekai_core.js、地形は sekai_map.js、遊びは chizu.js（にっぽん アイランドと同じ）、島の共通の部分は shima_base.js。国旗の絵は flag-icons（MIT、img/kokki.txt）
(function (root) {
  'use strict';
  var D = { id: 'sekai', name: 'せかい アイランド', go: 'せかいの たび！', good: 'せかいの たび 大《だい》せいこう！', lead: '世界《せかい》の 地図《ちず》の 上《うえ》を 歩《ある》いて、国《くに》と 海《うみ》を さがそう。<b>8つ 見《み》つけたら クリア！</b><br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。国《くに》の 台《だい》の 上《うえ》で 止《と》まると 答《こた》えに なるよ',
    load: ['shima', 'kuni'], size: [-110, 142, 14, -33, 80], start: [-0.8, 2.3, 5.9], far: 62, sky: ['#49aef2', '#d3f1ff'], sea: ['#46b4ea', '#2f97d8'], pal: null, isle: function (A) { return root.ChizuIsle(A, D); },
    core: 'SekaiCore', map: 'SekaiMap', mapName: '世界の地図', top: null, topSay: 'エベレストの てっぺん！<small>8849m 世界《せかい》で いちばん 高《たか》い 山《やま》</small>', view: [-110, -34, 252, 119, 6], far2: 40, flags: true, fly: true, hito: 'SekaiHito', flat: '地図《ちず》の 上《うえ》で ',
    km: function (C, a, b) { return C.km(a, b); }, wood: function (k) { return k > 37 && k < 41; }, ice: function (k, x, z) { return k === 37 || k === 47 || k === 44 && z < -14 && x > 98; }, bare: function (k, x, z) { return k === 37 || k === 47 || k === 44 && z < -14; },
    bridge: function () { return '海《うみ》の 上《うえ》の うきはし<small>（本物《ほんもの》には ないよ）</small>'; }, deck: [-6, -1, 2, 6], yukaAt: [-3.6, 4.2, 4.7],
    land: function (k) { return k === 37 ? '<small> ✈ 地図《ちず》から 飛行機《ひこうき》で もどれるよ</small>' : ''; } };
  root.Mini.add('sekai', function (X) { var M = root.SekaiMap; D.pal = root.ChizuPal(); if (X.w / X.h < 0.8) { D.start = [-3.2, 2.3, 2.9]; D.yukaAt = [-3.2, 4.8, 3.8]; } else { D.start = [-0.8, 2.3, 5.9]; D.yukaAt = [-3.6, 4.2, 4.7]; } D.top = [M.top[0], M.top[1], 5.2]; return root.ShimaBase(X, D); });
})(window);
