// せかい アイランド：本物の世界地図の形をした島の上を歩いて、名物・国旗・方角を手がかりに、6つの地域の国と、南極大陸と、3つの海をさがす。1ます＝緯度・経度 1.5度
//  中身は sekai_core.js、地形は sekai_map.js、遊びは chizu.js（にっぽん アイランドと同じ）、島の共通の部分は shima_base.js。国旗の絵は flag-icons（MIT、img/kokki.txt）
(function (root) {
  'use strict';
  var D = { id: 'sekai', name: 'せかい アイランド', go: 'せかいの たび！', good: 'せかいの たび 大《だい》せいこう！', lead: '世界《せかい》の 地図《ちず》の 上《うえ》を 歩《ある》いて、国《くに》と 海《うみ》を 8つ さがそう。<br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。右《みぎ》の オレンジで、国《くに》の 台《だい》に とびのろう',
    load: ['shima'], size: [-110, 142, 14, -33, 80], start: [-0.8, 2.3, 5.9], far: 62, sky: ['#49aef2', '#d3f1ff'], sea: ['#46b4ea', '#2f97d8'], pal: null, isle: function (A) { return root.ChizuIsle(A, D); },
    core: 'SekaiCore', map: 'SekaiMap', mapName: '世界の地図', top: null, topSay: 'エベレストの てっぺん！<small>8849m 世界《せかい》で いちばん 高《たか》い 山《やま》</small>', view: [-110, -34, 252, 119, 6], far2: 40, flags: true, fly: true, flat: '地図《ちず》の 上《うえ》で ',
    km: function (C, a, b) { return C.km(a, b); }, wood: function (k) { return k > 37 && k < 41; }, ice: function (k, x, z) { return k === 37 || k === 44 && z < -14 && x > 98; }, bare: function (k, x, z) { return k === 37 || k === 44 && z < -14; },
    bridge: function () { return '海《うみ》の 上《うえ》の うきはし<small>（本物《ほんもの》には ないよ）</small>'; }, yuka: ['くにを さがそう'], deck: [-6, -1, 2, 6], yukaAt: [-3.7, 4.2, 4.4], yukaPic: pic };
  // 床の案内の まん中の絵：地球
  function pic(g, x, y) { var M = root.SekaiMap, G = root.SekaiCore.grid(M), r = 96; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#4db3ec'; g.fill(); g.clip(); for (var a = -r; a < r; a += 4) for (var b = -r; b < r; b += 4) { var d = r * r - a * a - b * b; if (d < 0) continue; var la = Math.asin(-b / r), lo = Math.atan2(a, Math.sqrt(d)), k = G.get(Math.floor((lo * 57.3 + 115 - 139) / 1.5), Math.floor((36 - la * 57.3) / 1.5)); if (k && k < 48 && !(k > 37 && k < 41)) { g.fillStyle = k === 37 ? '#fff' : k === 1 ? '#e0453c' : '#7ccb62'; g.fillRect(x + a, y + b, 4.6, 4.6); } } g.restore(); g.strokeStyle = '#2b2340'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  root.Mini.add('sekai', function (X) { var M = root.SekaiMap; D.pal = root.ChizuPal(); if (X.w / X.h < 0.8) { D.start = [-3.2, 2.3, 2.9]; D.yukaAt = [-3.2, 4.8, 3.5]; } else { D.start = [-0.8, 2.3, 5.9]; D.yukaAt = [-3.7, 4.2, 4.4]; } D.top = [M.top[0], M.top[1], 5.2]; return root.ShimaBase(X, D); });
})(window);
