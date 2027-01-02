// 町の場所、建物と注文。d.b は旧区画、d.plots は自由配置と収納。番号は移動・収納で変えない。
// 立体の座標は 土地と同じ（1マス＝1、土地は -16〜16、地面の上＝0）
(function (root) {
  'use strict';
  var C = root.TochiCore || typeof require !== 'undefined' && require('./core.js'), STEP = 10, DAY = 2, EDGE = 38, S = 9, FIRST = 8, SIGN = [4, 19];
  // 町の看板から行く専用広場。座標は広場内だけで使う。通常の区画・道・外の地形とは重ねない。
  var MONSTER_HOUSE = { k: 'monster_house', n: 'モンスターハウス', width: 28, depth: 32, x: 4, z: 4, size: 20, radii: [5, 5, 7, 8, 9, 10] };
  // 場所：x, z＝9×9マスの左奥、r＝向き（家のほうを向く）
  var LOTS = [[-4, 21, 2], [-4, -30, 0], [-30, -4, 1], [21, -4, 3], [-30, 21, 2], [21, 21, 2], [-30, -30, 0], [21, -30, 0],
    // ここから 新しい区画（12-29、本人「町に人が増えるのを喜んでいた。広がりがほしい」）。はじめの8つがうまると開く。南の2つは、地下と海の家の入口（z 21.5）を さけて奥
    [-16, 27, 2], [7, 27, 2], [-16, -30, 0], [7, -30, 0], [-30, -16, 1], [-30, 7, 1], [21, -16, 3], [21, 7, 3]].map(function (l, i) { return { i: i, x: l[0], z: l[1], r: l[2] }; });
  // 場所の前（住人が立つ所・道のそば）
  function front(l) { var o = [[4.5, 9.5], [9.5, 4.5], [4.5, -0.5], [-0.5, 4.5]][l.r]; return [l.x + o[0], l.z + o[1]]; }
  // ---- 建物：put(x,y,z,名前,向き) で 9×9 の中に積む。手前（家のほう）が z＝8 ----
  function house(p, wall, roof, top) {
    var x, y, z; for (x = 1; x < 8; x++) for (z = 1; z < 7; z++) p(x, 0, z, 'ita');
    for (y = 0; y < 3; y++) for (x = 1; x < 8; x++) for (z = 1; z < 7; z++) { if (x > 1 && x < 7 && z > 1 && z < 6) { if (!y) p(x, y, z, 'ita'); continue; } if (x === 4 && z === 6 && y < 2) continue; p(x, y, z, y === 1 && (x === 2 || x === 6) && z === 6 || y === 1 && z === 3 ? 'glass' : (x === 1 || x === 7) && (z === 1 || z === 6) ? 'maruta' : wall); }
    p(4, 0, 6, 'door'); for (x = 0; x < 9; x++) { for (var k = 0; k < 3; k++) { p(x, 3 + k, 6 - k, roof, 0); p(x, 3 + k, 1 + k, roof, 2); } } for (x = 1; x < 8; x += 6) { for (z = 2; z < 6; z++) p(x, 3, z, wall); p(x, 4, 3, wall); p(x, 4, 4, wall); }
    if (top) top(p);
  }
  var KIND = [
    { k: 'ie', n: '赤《あか》い やねの家《いえ》', who: 'kodomo', p: 4, f: function (p) { house(p, 'shiro', 'akayane'); p(1, 0, 8, 'hana'); p(7, 0, 8, 'hana'); } },
    { k: 'hatake', n: '畑《はたけ》', who: 'hana', p: 2, dark: 1, f: function (p) { for (var x = 0; x < 9; x++) for (var z = 0; z < 8; z++) { if (x === 0 || x === 8 || z === 0) p(x, 0, z, 'saku', x === 0 || x === 8 ? 1 : 0); else if (x % 2) { p(x, 0, z, 'tsuchi'); if (x === 3 ? z % 3 === 1 : x === 5 ? 1 : z % 2) p(x, 1, z, x === 3 ? 'kabocha' : x === 5 ? 'ninjin' : 'hana'); } } p(4, 0, 2, 'maruta'); p(4, 1, 2, 'c_ao'); p(3, 1, 2, 'ita'); p(5, 1, 2, 'ita'); p(4, 2, 2, 'shiro'); p(4, 3, 2, 'akayane', 0); } },
    { k: 'mise', n: '果物《くだもの》の店《みせ》', who: 'shonin', p: 2, f: function (p) { var x, y, z; for (y = 0; y < 4; y++) { p(1, y, 2, 'maruta'); p(7, y, 2, 'maruta'); if (y < 3) { p(1, y, 6, 'maruta'); p(7, y, 6, 'maruta'); } } for (x = 1; x < 8; x++) { for (y = 0; y < 3; y++) if (x > 1 && x < 7) p(x, y, 2, 'ita'); p(x, 0, 5, 'ita'); p(x, 3, 6, x % 2 ? 'akayane' : 'kawara', 0); p(x, 4, 5, x % 2 ? 'akayane' : 'kawara', 0); for (z = 3; z < 5; z++) p(x, 4, z, x % 2 ? 'akayaneb' : 'kawarab'); p(x, 4, 2, x % 2 ? 'akayaneb' : 'kawarab'); } p(2, 1, 5, 'ringo'); p(3, 1, 5, 'banana'); p(4, 1, 5, 'ringo'); p(5, 1, 5, 'kabocha'); p(6, 1, 5, 'banana'); } },
    { k: 'kouen', n: '公園《こうえん》', who: 'yukiko', p: 2, dark: 1, f: function (p) { p(2, 0, 4, 'suberidai', 0); p(6, 0, 2, 'maruta'); p(6, 1, 2, 'maruta'); for (var x = 5; x < 8; x++) for (var z = 1; z < 4; z++) { p(x, 2, z, 'ha'); p(x, 3, z, 'ha'); } p(6, 4, 2, 'ha'); p(5, 0, 6, 'isu'); p(6, 0, 6, 'isu'); p(0, 0, 0, 'hana'); p(1, 0, 0, 'hana'); p(8, 0, 6, 'hana'); p(0, 0, 7, 'hana'); p(3, 0, 0, 'funsui'); } },
    { k: 'ike', n: '池《いけ》と橋《はし》', who: 'tsuri', p: 1, dark: 1, f: function (p) { for (var x = 0; x < 9; x++) for (var z = 1; z < 8; z++) { var e = x === 0 || x === 8 || z === 1 || z === 7; if (x === 4) { p(x, e ? 0 : 1, z, 'ita'); if (e) continue; } p(x, 0, z, e ? 'ishi' : 'mizu'); } p(3, 1, 1, 'saku', 1); p(5, 1, 1, 'saku', 1); p(1, 1, 1, 'hana'); p(7, 1, 7, 'hana'); p(0, 1, 4, 'ueki'); p(2, 0, 4, 'ha'); p(6, 0, 3, 'ha'); } },
    { k: 'pan', n: 'パンの店《みせ》', who: 'pati', p: 3, f: function (p) { house(p, 'c_ki', 'akayane', function (p) { p(6, 5, 2, 'renga'); p(6, 6, 2, 'renga'); p(6, 7, 2, 'renga'); }); p(4, 2, 7, 'pankan'); p(2, 0, 7, 'pandai'); p(6, 0, 7, 'pandai'); p(1, 0, 8, 'ueki'); p(7, 0, 8, 'ueki'); } },
    { k: 'fusha', n: '風車《ふうしゃ》', who: 'hiko', p: 1, f: function (p) { for (var y = 0; y < 6; y++) for (var x = 3; x < 6; x++) for (var z = 2; z < 5; z++) if (!(x === 4 && z === 4 && y < 2) && (x !== 4 || z !== 3)) p(x, y, z, 'shiro'); p(4, 0, 4, 'door'); for (var i = 3; i < 6; i++) { p(i, 6, 4, 'kawara', 0); p(i, 6, 2, 'kawara', 2); p(i, 6, 3, 'kawarab'); } p(4, 4, 5, 'maruta'); for (i = 1; i < 3; i++) { p(4 + i, 4 + i, 5, 'c_aka'); p(4 - i, 4 - i, 5, 'c_aka'); p(4 - i, 4 + i, 5, 'c_ki'); p(4 + i, 4 - i, 5, 'c_ki'); } p(1, 0, 7, 'hana'); p(7, 0, 7, 'hana'); } },
    { k: 'tosho', n: '図書館《としょかん》', who: 'sensei', p: 2, f: function (p) { var x, y, z; for (y = 0; y < 5; y++) for (x = 0; x < 9; x++) for (z = 1; z < 7; z++) { if (x > 0 && x < 8 && z > 1 && z < 6) continue; if (x === 4 && z === 6 && y < 2) continue; p(x, y, z, x % 2 && y > 0 && y < 4 && x !== 4 && z === 6 ? 'glass' : y === 4 ? 'ishi' : 'renga'); } for (x = 0; x < 9; x++) for (z = 1; z < 7; z++) p(x, 5, z, x === 0 || x === 8 || z === 1 || z === 6 ? 'ishi' : 'shiro'); p(4, 0, 6, 'door'); [1, 2, 3, 5, 6, 7].forEach(function (x) { p(x, 0, 2, 'tana'); p(x, 1, 2, 'tana'); }); [3, 5].forEach(function (x) { p(x, 6, 4, 'c_aka'); }); p(1, 0, 8, 'ueki'); p(7, 0, 8, 'ueki'); } },
    { k: 'tokei', n: '時計《とけい》の塔《とう》', who: 'hoshi', p: 1, f: function (p) { for (var y = 0; y < 6; y++) for (var x = 3; x < 6; x++) for (var z = 3; z < 6; z++) if ((x !== 4 || z !== 4) && !(x === 4 && z === 5 && y < 2)) p(x, y, z, x === 4 ? 'renga' : 'ishi'); p(4, 0, 5, 'door'); for (x = 3; x < 6; x++) { for (y = 2; y < 5; y++) p(x, y, 6, x === 4 && y > 2 || x === 5 && y === 3 ? 'c_kuro' : 'shiro'); p(x, 6, 5, 'kawara', 0); p(x, 6, 3, 'kawara', 2); p(x, 6, 4, 'kawarab'); } p(4, 7, 4, 'c_ki'); p(2, 0, 7, 'lamp'); p(6, 0, 7, 'lamp'); } },
    { k: 'ie2', n: 'ピンクの家《いえ》', who: 'gaka', p: 3, f: function (p) { house(p, 'c_pink', 'kawara'); p(1, 0, 8, 'ueki'); p(7, 0, 8, 'ueki'); } },
    // 新しい区画と いっしょに ふえた物（12-29）。中へ入れない建物なので、ドアは付けない
    { k: 'shokudo', n: 'ごはんの店《みせ》', who: 'gohan', p: 3, f: function (p) { var x, z; for (x = 0; x < 9; x++) for (z = 1; z < 8; z++) p(x, 0, z, (x + z) % 2 ? 'ishidatami' : 'ita'); [[0, 1], [8, 1], [0, 4], [8, 4]].forEach(function (c) { for (var y = 1; y < 4; y++) p(c[0], y, c[1], 'maruta'); }); for (x = 1; x < 8; x++) { p(x, 1, 1, 'renga'); p(x, 2, 1, x % 2 ? 'renga' : 'shiro'); p(x, 3, 1, 'renga'); } for (x = 0; x < 9; x++) { p(x, 4, 4, x % 2 ? 'c_daidai' : 'shiro'); p(x, 4, 3, x % 2 ? 'c_daidai' : 'shiro'); p(x, 4, 2, x % 2 ? 'c_daidai' : 'shiro'); p(x, 4, 1, x % 2 ? 'c_daidai' : 'shiro'); } for (x = 2; x < 7; x++) p(x, 1, 3, 'ita'); p(2, 2, 3, 'pankan'); p(4, 2, 3, 'ringo'); p(6, 2, 3, 'banana'); [2, 6].forEach(function (x) { p(x, 1, 6, 'maruta'); p(x - 1, 1, 6, 'isu'); p(x + 1, 1, 6, 'isu'); }); } },
    { k: 'fune', n: '船《ふね》の 広場《ひろば》', who: 'sencho', p: 2, dark: 1, f: function (p) { var x, y, z, e; for (x = 0; x < 9; x++) for (z = 0; z < 8; z++) { e = x === 0 || x === 8 || z === 0 || z === 7; p(x, 0, z, e ? 'suna' : 'mizu'); } for (x = 1; x < 8; x++) for (z = 2; z < 6; z++) { if ((x === 1 || x === 7) && (z === 2 || z === 5)) continue; p(x, 0, z, 'maruta'); p(x, 1, z, x === 1 || x === 7 || z === 2 || z === 5 ? 'c_cha' : 'ita'); } p(1, 2, 3, 'c_cha'); p(1, 2, 4, 'c_cha'); p(7, 2, 3, 'c_cha'); p(7, 2, 4, 'c_cha'); for (y = 2; y < 8; y++) p(4, y, 3, 'maruta'); for (y = 4; y < 7; y++) for (x = 2; x < 7; x++) if (x !== 4) p(x, y, 3, y === 5 ? 'c_mizu' : 'shiro'); p(4, 8, 3, 'c_aka'); p(5, 8, 3, 'c_aka'); } },
    { k: 'koubou', n: '木《き》の 工房《こうぼう》', who: 'daiku', p: 2, f: function (p) { var x, y, z; for (x = 0; x < 9; x++) for (z = 1; z < 7; z++) p(x, 0, z, 'ita'); [[0, 1], [8, 1], [0, 6], [8, 6]].forEach(function (c) { for (y = 1; y < 4; y++) p(c[0], y, c[1], 'maruta'); }); for (x = 1; x < 8; x++) for (y = 1; y < 4; y++) p(x, y, 1, 'ita'); for (x = 0; x < 9; x++) { for (var k = 0; k < 3; k++) { p(x, 4 + k, 6 - k, 'kawara', 0); p(x, 4 + k, 1 + k, 'kawara', 2); } } p(1, 1, 3, 'maruta'); p(1, 1, 4, 'maruta'); p(1, 2, 3, 'maruta'); p(3, 1, 3, 'ita'); p(4, 1, 3, 'ita'); p(5, 1, 3, 'ita'); p(7, 1, 3, 'isu'); p(7, 1, 5, 'c_ki'); p(1, 0, 8, 'kirikabu'); p(7, 0, 8, 'kirikabu'); } },
    { k: 'pool', n: 'プール', who: 'mise', p: 2, dark: 1, f: function (p) { for (var x = 0; x < 9; x++) for (var z = 0; z < 8; z++) p(x, 0, z, x === 0 || x === 8 || z === 0 || z === 7 ? (x + z) % 2 ? 'shiro' : 'c_mizu' : 'mizu'); p(1, 1, 1, 'suberidai', 0); p(7, 1, 7, 'isu'); p(8, 1, 0, 'maruta'); p(8, 2, 0, 'maruta'); [[7, 0], [8, 0], [8, 1], [7, 1]].forEach(function (c) { p(c[0], 3, c[1], 'c_aka'); }); p(3, 1, 3, 'c_ki'); p(5, 1, 5, 'c_pink'); } },
    { k: 'onshitsu', n: '花《はな》の 温室《おんしつ》', who: 'dougu', p: 2, f: function (p) { var x, y, z; for (x = 1; x < 8; x++) for (z = 1; z < 7; z++) { var side = x === 1 || x === 7 || z === 1; if (side) for (y = 0; y < 3; y++) p(x, y, z, (x === 1 || x === 7) && (z === 1 || z === 6) ? 'shiro' : 'glass'); p(x, 3, z, side || z === 6 ? 'shiro' : 'glass'); if (!side && x !== 4) { p(x, 0, z, 'tsuchi'); p(x, 1, z, (x + z) % 2 ? 'hana' : 'ueki'); } } p(0, 0, 8, 'hana'); p(8, 0, 8, 'hana'); } },
    { k: 'kajiba', n: 'かじ屋《や》の 仕事場《しごとば》', who: 'kajiya', p: 2, f: function (p) { var x, y, z; for (x = 1; x < 8; x++) for (z = 1; z < 7; z++) p(x, 0, z, 'ishidatami'); for (x = 1; x < 8; x++) for (y = 1; y < 4; y++) p(x, y, 1, 'ishi'); for (z = 2; z < 4; z++) for (y = 1; y < 4; y++) { p(1, y, z, 'ishi'); p(7, y, z, 'ishi'); } p(1, 1, 6, 'maruta'); p(1, 2, 6, 'maruta'); p(1, 3, 6, 'maruta'); p(7, 1, 6, 'maruta'); p(7, 2, 6, 'maruta'); p(7, 3, 6, 'maruta'); for (x = 0; x < 9; x++) for (z = 1; z < 7; z++) if (!(x === 6 && z === 2)) p(x, 4, z, 'c_kuro'); for (y = 1; y < 7; y++) p(6, y, 2, 'renga'); p(5, 1, 2, 'hikaru'); p(5, 2, 2, 'renga'); p(3, 1, 4, 'c_kuro'); p(3, 0, 8, 'lamp'); } },
    { k: 'butai', n: 'おまつりの 舞台《ぶたい》', who: 'yado', p: 2, f: function (p) { var x, y, z; for (x = 0; x < 9; x++) for (z = 1; z < 6; z++) p(x, 0, z, 'ita'); [[0, 1], [8, 1], [0, 5], [8, 5]].forEach(function (c) { for (y = 1; y < 5; y++) p(c[0], y, c[1], 'c_aka'); }); for (x = 1; x < 8; x++) for (y = 1; y < 5; y++) p(x, y, 1, y === 4 ? 'c_ki' : y === 3 && x % 2 === 0 ? 'hoshi' : 'c_murasaki'); for (x = 0; x < 9; x++) { p(x, 5, 5, x % 2 ? 'c_aka' : 'shiro'); p(x, 5, 1, 'c_aka'); for (z = 2; z < 5; z++) p(x, 5, z, 'akayaneb'); } p(1, 1, 5, 'lamp'); p(7, 1, 5, 'lamp'); [2, 4, 6].forEach(function (x) { p(x, 0, 7, 'kirikabu'); }); } }
  ], BY = {}; KIND.forEach(function (k) { BY[k.k] = k; });
  // 記念品は通常の17種と別に保つ。回転と描画は同じ cells を通す。
  var SPECIAL = {
    hanamon: { n: '花《はな》の 門《もん》', f: function (p) {
      [1, 7].forEach(function (x) {
        for (var y = 0; y < 6; y++) {
          p(x, y, 4, y === 0 || y === 5 ? 'kin' : 'dairi');
          p(x, y, 3, 'ha');
        }
        p(x, 0, 6, 'himawari'); p(x, 0, 2, 'himawari');
        [0, 2].forEach(function (a) { p(x - 1 + a, 0, 5, 'hana'); });
      });
      for (var x = 0; x <= 8; x++) {
        var h = 8 - Math.floor(Math.abs(x - 4) / 2);
        for (var y = x < 3 || x > 5 ? 6 : 7; y <= h; y++) p(x, y, 4, 'ha');
        p(x, h, 5, x % 2 ? 'c_pink' : 'c_aka');
        if (x % 2) p(x, h + 1, 4, 'hana');
      }
      p(4, 9, 4, 'kin'); p(4, 10, 4, 'c_pink');
      p(3, 9, 4, 'c_pink'); p(5, 9, 4, 'c_pink'); p(4, 9, 5, 'c_pink');
    } },
    izumi: { n: 'にじの 噴水《ふんすい》', f: function (p) {
      for (var x = 0; x < 9; x++) for (var z = 0; z < 9; z++) {
        var r = Math.hypot(x - 4, z - 4);
        if (r <= 4.3) p(x, 0, z, r > 3.4 ? 'dairi' : 'mizu');
        if (r <= 2.3) p(x, 3, z, r > 1.5 ? 'niji' : 'mizu');
        if (r === 2) for (var y = 1; y < 3; y++) p(x, y, z, 'mizu');
      }
      for (var j = 1; j <= 6; j++) p(4, j, 4, j === 3 ? 'kin' : 'dairi');
      [3, 5].forEach(function (a) { p(a, 6, 4, 'niji'); p(4, 6, a, 'niji'); });
      p(4, 7, 4, 'funsui');
    } },
    akari: { n: '灯《あか》りの 広場《ひろば》', f: function (p) {
      for (var x = 0; x < 9; x++) for (var z = 0; z < 9; z++) {
        if (Math.abs(x - 4) + Math.abs(z - 4) < 7) p(x, 0, z, x === 4 || z === 4 ? 'kin' : 'tairu');
      }
      [1, 7].forEach(function (x) {
        [1, 7].forEach(function (z) {
          for (var y = 1; y < 6; y++) p(x, y, z, 'maruta');
          p(x, 6, z, 'gaitou');
        });
        for (var i = 2; i <= 6; i++) {
          p(x, 5, i, 'ita'); p(i, 5, 1, 'ita');
          if (!(i % 2)) { p(x, 4, i, 'hikaru'); p(i, 4, 1, 'hikaru'); }
        }
      });
      [3, 5].forEach(function (x) { p(x, 1, 3, 'isu'); });
      p(4, 1, 4, 'kin'); p(4, 2, 4, 'gaitou');
    } },
    hoshitou: { n: '星《ほし》の 塔《とう》', f: function (p) {
      for (var y = 0; y <= 11; y++) {
        var w = y < 2 ? 3 : y < 5 || y === 8 ? 2 : 1;
        for (var x = -w; x <= w; x++) for (var z = -w; z <= w; z++) {
          if (Math.abs(x) + Math.abs(z) > w + 1) continue;
          p(4 + x, y, 4 + z, y === 1 || y === 8 || y === 11 ? 'kin' :
            (y === 3 || y === 9 || y === 10) && (!x || !z) ? 'irob' : 'dairi');
        }
      }
      [0, 8].forEach(function (a) { p(4, 0, a, 'hana'); p(a, 0, 4, 'hana'); });
      p(4, 12, 4, 'kin'); p(4, 13, 4, 'hoshi');
    } }
  };
  Object.keys(SPECIAL).forEach(function (k) { BY[k] = SPECIAL[k]; });

  // 屋根裏・庭・塔などを積み足す。手前の中央は入口。
  function grow(k, n, p) {
    var x, y, z, high = n === 3;
    function post(x, z, a, b, key) { for (var j = a; j <= b; j++) p(x, j, z, key); }
    function row(a, b, y, z, key) { for (var j = a; j <= b; j++) p(j, y, z, key); }
    function deck(a, b, y, c, d, key) { for (var j = c; j <= d; j++) row(a, b, y, j, key); }
    function pair(a, f) { f(a); f(8 - a); }
    function gable(a, b, y, z, key) {
      for (var j = a; j <= b; j++) { p(j, y, z + 1, key); p(j, y, z - 1, key, 2); p(j, y, z, key + 'b'); }
    }
    function pennant(x, y, z, col) { post(x, z, y, y + 2, 'maruta'); row(x + 1, x + 2, y + 2, z, col); p(x + 1, y + 1, z, col); }
    function loft(a, b, y, z, wall, roof) {
      deck(a, b, y, z - 1, z + 1, wall);
      for (var j = a; j <= b; j++) {
        p(j, y + 1, z + 1, j === a || j === b ? wall : 'glass');
        p(j, y + 1, z - 1, wall);
      }
      p(a, y + 1, z, wall); p(b, y + 1, z, wall);
      gable(a - 1, b + 1, y + 2, z, roof);
    }
    switch (k) {
    case 'ie': case 'ie2': case 'pan': case 'koubou':
      var wood = k === 'koubou', pink = k === 'ie2', bread = k === 'pan', h = wood ? 7 : 6;
      if (wood) pair(0, function (a) {
        p(a, 4, 2, 'maruta'); p(a, 4, 5, 'maruta');
        p(a, 5, 3, 'maruta'); p(a, 5, 4, 'maruta');
      });
      loft(bread ? 1 : 2, bread ? 4 : 6, h, 4, wood ? 'ita' : pink ? 'c_pink' : bread ? 'c_ki' : 'shiro', pink || wood ? 'kawara' : 'akayane');
      if (!high) break;
      if (bread) {
        for (x = 1; x <= 7; x++) {
          p(x, 3, 7, x % 2 ? 'c_daidai' : 'shiro');
          p(x, 3, 8, x % 2 ? 'akayane' : 'kawara');
        }
        post(6, 2, 8, 10, 'renga'); p(6, 11, 2, 'ishi');
        row(1, 4, 9, 4, 'c_daidai'); row(2, 3, 10, 4, 'c_ki'); p(2, 9, 5, 'pankan');
      } else if (wood) {
        pair(1, function (a) { post(a, 7, 0, 5, 'maruta'); });
        row(0, 8, 6, 7, 'maruta'); row(1, 7, 6, 6, 'ita');
        for (x = 2; x <= 6; x++) p(x, 5, 7, x % 2 ? 'c_cha' : 'kin');
      } else if (pink) {
        pair(1, function (a) { post(a, 7, 0, 4, 'dairi'); p(a, 5, 7, 'c_pink'); });
        row(2, 6, 4, 7, 'c_murasaki'); row(3, 5, 5, 7, 'c_pink'); p(4, 6, 7, 'hoshi');
        pair(2, function (a) { post(a, 4, 9, 10, 'dairi'); p(a, 11, 4, 'c_pink'); });
        row(3, 5, 9, 4, 'c_murasaki'); p(4, 10, 4, 'hoshi');
      } else {
        pair(1, function (a) { post(a, 7, 0, 2, 'maruta'); p(a, 4, 7, 'kin'); });
        pair(1, function (a) {
          p(a, 3, 7, 'ita'); p(a, 3, 8, 'akayane');
          p(a < 4 ? 2 : 6, 3, 7, 'ita');
        });
        pennant(4, 9, 4, 'c_aka');
      }
      break;
    case 'hatake':
      pair(0, function (a) { post(a, 1, 1, 4, 'maruta'); post(a, 5, 1, 4, 'maruta'); });
      [1, 5].forEach(function (j) { row(0, 8, 5, j, 'ha'); });
      for (z = 2; z < 5; z++) pair(0, function (a) { p(a, 5, z, 'ha'); });
      if (high) {
        for (x = 1; x < 8; x += 2) { p(x, 4, 5, 'c_murasaki'); p(x, 3, 5, 'c_pink'); }
        for (x = 0; x <= 3; x++) for (z = 0; z <= 2; z++) {
          if (z < 2 || x === 0 || x === 3) post(x, z, 0, 2, x === 0 || x === 3 ? 'maruta' : 'c_aka');
          else p(x, 2, z, 'ita');
        }
        gable(0, 3, 3, 1, 'akayane');
        pair(0, function (a) { post(a, 7, 1, 4, 'maruta'); p(a, 5, 6, 'ha'); });
        row(0, 8, 5, 7, 'ha');
        for (x = 1; x <= 7; x += 2) p(x, 4, 7, 'c_murasaki');
      }
      break;
    case 'mise':
      loft(2, 6, 5, 3, 'c_midori', 'akayane');
      if (high) {
        deck(3, 5, 8, 3, 4, 'c_aka'); deck(3, 5, 9, 3, 4, 'c_aka');
        p(3, 9, 5, 'c_pink'); p(4, 10, 3, 'maruta'); row(5, 6, 10, 3, 'ha');
      }
      break;
    case 'kouen':
      pair(1, function (a) { post(a, 7, 0, 4, 'maruta'); });
      row(1, 7, 5, 7, 'c_mizu'); row(2, 6, 6, 7, 'c_ki'); row(3, 5, 7, 7, 'c_aka');
      if (high) { deck(5, 7, 5, 1, 3, 'ita'); [5, 7].forEach(function (a) { p(a, 6, 2, 'maruta'); }); gable(4, 8, 7, 2, 'akayane'); pennant(6, 8, 2, 'c_ki'); p(4, 8, 7, 'hoshi'); }
      break;
    case 'ike':
      pair(3, function (a) { [2, 6].forEach(function (j) { post(a, j, 1, 3, 'c_aka'); }); });
      for (z = 2; z <= 6; z++) { p(3, 4, z, 'kawara', 3); p(4, 4, z, 'kawarab'); p(5, 4, z, 'kawara', 1); }
      if (high) {
        p(6, 1, 4, 'funsui');
        pair(3, function (a) { p(a, 1, 7, 'gaitou'); p(a, 1, 1, 'gaitou'); });
        deck(0, 2, 0, 1, 3, 'ishi');
        [0, 2].forEach(function (a) { post(a, 1, 1, 3, 'maruta'); post(a, 3, 1, 3, 'maruta'); });
        gable(0, 2, 4, 2, 'akayane'); p(1, 5, 2, 'kin');
      }
      break;
    case 'fusha':
      for (x = 3; x <= 5; x++) for (z = 2; z <= 4; z++) if (x !== 4 || z !== 3) post(x, z, 6, 8, 'shiro');
      gable(2, 6, 9, 3, 'kawara');
      p(4, 6, 5, 'kin');
      for (x = 1; x <= (high ? 4 : 3); x++) {
        if (high) {
          pair(4 - x, function (a) { p(a, 6, 5, x === 4 ? 'hoshi' : 'c_aka'); if (x > 1) p(a, a < 4 ? 7 : 5, 5, 'c_ki'); });
          p(4, 6 + x, 5, x === 4 ? 'hoshi' : 'c_aka'); p(4, 6 - x, 5, x === 4 ? 'hoshi' : 'c_aka');
          if (x > 1) { p(5, 6 + x, 5, 'c_ki'); p(3, 6 - x, 5, 'c_ki'); }
        } else pair(4 - x, function (a) {
          p(a, 6 + x, 5, 'c_aka'); p(a, 6 - x, 5, 'c_ki');
          p(a, 5 + x, 5, 'c_aka'); p(a, 7 - x, 5, 'c_ki');
        });
      }
      break;
    case 'tokei':
      for (x = 3; x <= 5; x++) for (z = 3; z <= 5; z++) if (x !== 4 || z !== 4) post(x, z, 6, 7, x === 4 ? 'renga' : 'ishi');
      row(3, 5, 4, 6, 'shiro');
      row(3, 5, 5, 6, 'shiro'); row(3, 5, 6, 6, 'shiro');
      if (high) {
        pair(2, function (a) { post(a, 6, 3, 7, 'kin'); });
        row(3, 5, 3, 6, 'kin'); row(3, 5, 7, 6, 'kin');
        pair(3, function (a) { post(a, 4, 8, 9, 'maruta'); });
        p(4, 9, 4, 'kin'); row(3, 5, 8, 5, 'kin'); p(4, 8, 4, 'kin');
      }
      gable(2, 6, high ? 10 : 8, 4, 'kawara'); p(4, high ? 11 : 9, 4, 'hoshi');
      break;
    case 'tosho':
      loft(2, 6, 6, 2, 'renga', 'kawara');
      row(3, 5, 7, 4, 'kin');
      if (high) {
        pair(1, function (a) { post(a, 5, 6, 9, 'dairi'); p(a, 10, 5, 'kin'); });
        row(2, 6, 9, 5, 'dairi'); row(3, 5, 10, 5, 'kawarab'); p(4, 11, 5, 'hoshi');
      }
      break;
    case 'shokudo':
      row(3, 5, 5, 3, 'c_kuro'); row(2, 6, 6, 3, 'c_aka'); row(1, 7, 7, 3, 'c_aka');
      row(2, 6, 8, 3, 'shiro'); row(3, 5, 9, 3, 'shiro');
      row(0, 8, 4, 5, 'maruta');
      for (x = 0; x <= 8; x += 2) p(x, 3, 5, x % 4 ? 'hikaru' : 'c_aka');
      if (high) {
        pair(0, function (a) { post(a, 7, 0, 4, 'maruta'); p(a, 4, 6, 'maruta'); });
        row(1, 7, 4, 7, 'maruta');
        for (x = 1; x <= 7; x += 2) p(x, 3, 7, 'hikaru');
        pair(3, function (a) { post(a, 3, 10, 11, 'glass'); });
      }
      break;
    case 'kajiba':
      var eave = high ? 6 : 5;
      for (y = 4; y < eave; y++) {
        row(1, 7, y, 1, 'renga');
        pair(1, function (a) { p(a, y, 6, 'maruta'); p(a, y, 2, 'ishi'); p(a, y, 3, 'ishi'); });
      }
      row(1, 7, eave - 1, 6, 'maruta');
      for (x = 0; x <= 8; x++) {
        for (z = 1; z <= 6; z++) {
          var trim = x % 4 === 0;
          p(x, eave, z, z === 6 || z === 1 ? (trim ? 'akayane' : 'kawara') : (trim ? 'renga' : 'kawarab'), z === 1 ? 2 : 0);
        }
        if (high) { p(x, 7, 3, 'akayane', 2); p(x, 7, 4, 'akayane'); }
      }
      for (x = 5; x <= 6; x++) for (z = 1; z <= 2; z++) post(x, z, 1, high ? 10 : 8, 'renga');
      for (x = 4; x <= 7; x++) post(x, 3, 1, 3, 'ishi');
      p(5, 1, 3, 'hikaru'); p(6, 1, 3, 'c_daidai');
      if (high) { row(4, 7, 3, 3, 'kin'); deck(5, 6, 11, 1, 2, 'renga'); pair(1, function (a) { p(a, 4, 6, 'kin'); }); }
      break;
    case 'butai':
      pair(0, function (a) { post(a, 2, 6, 9, 'maruta'); post(a === 0 ? 1 : 7, 2, 7, 9, 'c_aka'); });
      row(0, 8, 5, 6, 'maruta');
      for (x = 1; x < 8; x += 2) p(x, 4, 6, 'hikaru');
      if (high) {
        pair(1, function (a) { post(a, 5, 6, 8, 'kin'); p(a, 9, 5, 'hoshi'); });
        row(2, 6, 8, 5, 'c_aka'); row(3, 5, 9, 5, 'kin'); p(4, 10, 5, 'hoshi');
      }
      break;
    case 'fune':
      pair(0, function (a) { deck(a, a, 1, 3, 4, 'maruta'); deck(a, a, 2, 3, 4, high && a ? 'kin' : 'c_cha'); });
      [2, 6].forEach(function (a) {
        post(a, 3, 2, a === 2 ? 8 : 7, 'maruta');
        for (y = 4; y <= (a === 2 ? 7 : 6); y++) row(a - 1, a + 1, y, 4, y === 5 ? 'c_mizu' : 'shiro');
      });
      if (high) {
        deck(1, 3, 8, 2, 4, 'ita'); post(2, 3, 9, 11, 'maruta'); row(3, 5, 11, 3, 'c_aka');
        row(3, 4, 10, 3, 'c_aka'); p(8, 3, 3, 'kin'); p(8, 3, 4, 'kin');
      }
      break;
    case 'pool':
      pair(2, function (a) { post(a, 0, 1, 4, 'c_mizu'); });
      deck(2, 6, 5, 0, 2, 'shiro');
      if (high) {
        p(2, 6, 1, 'hata');
        row(3, 6, 6, 0, 'saku');
        post(6, 2, 1, 4, 'shiro');
        for (z = 2; z <= 6; z++) {
          row(5, 6, 6 - z, z, 'c_mizu');
          row(5, 6, 7 - z, z, 'akayane');
        }
      } else row(3, 5, 5, 3, 'c_ao');
      break;
    case 'onshitsu':
      for (x = 1; x <= 7; x++) for (z = 1; z <= 6; z++) {
        var rim = x === 1 || x === 7 || z === 1 || z === 6;
        p(x, 4, z, rim ? 'shiro' : 'glass');
        if (!rim) p(x, 5, z, 'glass');
        if (x === 1 || x === 7 || z === 1) p(x, 3, z, 'glass');
      }
      pair(1, function (a) { p(a, 0, 7, 'himawari'); p(a, 0, 8, 'hana'); });
      pair(2, function (a) { p(a, 0, 7, 'hana'); p(a, 1, 4, 'himawari'); });
      if (high) {
        deck(3, 5, 6, 2, 4, 'c_midori'); post(4, 3, 7, 8, 'c_midori');
        row(3, 5, 9, 3, 'c_pink'); p(4, 10, 3, 'c_pink'); p(4, 8, 4, 'c_pink'); p(4, 9, 4, 'kin');
      }
    }
  }
  var memo = {};
  // 建物のマス：'x,y,z' → 番号*4＋向き（場所の向き r に回してある。x,z は 0〜8）。なかよし1つごとに、手前に花が増える
  function cells(kind, r, love, dan) {
    var key = kind + ':' + r + (love || 0) + (dan || 1); if (memo[key]) return memo[key]; var o = {}, spin = function (x, z) { for (var i = 0; i < r; i++) { var t = x; x = z; z = S - 1 - t; } return [x, z]; };
    function put(x, y, z, k, t) { var b = C.KEY[k], q = spin(x, z), v = (t || 0) + r & 3; o[q[0] + ',' + y + ',' + q[1]] = b.id * 4 + (b.s ? v : 0); if (b.tall) o[q[0] + ',' + (y + 1) + ',' + q[1]] = C.FILL * 4 + (b.pass ? 1 : 0); if (b.long) { var d = C.DIR[v]; o[(q[0] - d[0]) + ',' + y + ',' + (q[1] - d[2])] = C.FILL * 4; } }
    BY[kind].f(function (x, y, z, k, t) {
      if (dan > 1 && (kind === 'fusha' && (y >= 6 || z === 5) ||
          kind === 'tokei' && (y >= 6 || z === 6) || kind === 'fune' && (y >= 3 || x === 4 && y === 2) ||
          kind === 'kajiba' && y === 4 || kind === 'onshitsu' && y === 3 || kind === 'hatake' && dan === 3 && x <= 3 && z <= 2)) return;
      put(x, y, z, k, t);
    }); if (dan > 1) grow(kind, dan, put); [[0, 8], [8, 8], [2, 8]].slice(0, love || 0).forEach(function (c) { put(c[0], 0, c[1], 'hana'); }); return memo[key] = o;
  }

  // 飾りは表示用の写しにだけ積む。元の形・通れる場所・積み上げの順は共通。
  function dressed(base, kind, r, adorn) {
    if (!adorn || !adorn[0] && !adorn[1]) return base;
    var out = Object.assign({}, base), normal = adorn[0], winter = adorn[1];
    function put(x, y, z, k) {
      for (var i = 0; i < r; i++) { var a = x; x = z; z = 8 - a; }
      var key = x + ',' + y + ',' + z;
      out[key] = C.KEY[k].id * 4 + (C.KEY[k].s ? r : 0);
      return base[key] >> 2;
    }
    function sides(x, fn) { fn(x); fn(8 - x); }
    var x, y;
    if (kind === 'ie' || kind === 'pan') {
      if (winter) Object.keys(base).forEach(function (k) {
        var b = C.BY[base[k] >> 2];
        if (b && (b.k === 'akayane' || b.k === 'akayaneb')) out[k] = C.KEY[winter].id * 4;
      });
      if (normal && kind === 'ie') {
        sides(2, function (x) {
          put(x, 0, 6, normal); put(x, 2, 6, normal);
          put(x, 1, 6, 'hikaru'); put(x, 3, 6, normal);
        });
        for (x = 3; x <= 5; x++) put(x, 2, 6, normal);
      }
      if (normal && kind === 'pan') {
        // 金のひさしを既存のひさしの先まで伸ばし、中央の看板に山形の縁をつける。
        for (x = 1; x <= 7; x++) {
          put(x, 3, 7, normal); put(x, 3, 8, normal);
          if (x >= 2 && x <= 6) put(x, 4, 7, normal);
        }
        put(4, 2, 7, normal); put(4, 5, 7, normal); put(4, 4, 8, 'pankan');
        sides(1, function (x) { put(x, 2, 8, normal); });
      }
    } else if (kind === 'mise') {
      if (normal) for (x = 1; x <= 7; x++) {
        put(x, 3, 6, normal); put(x, 4, 5, x % 2 ? normal : 'shiro');
        if (x % 2) put(x, 2, 6, normal);
      }
      if (winter) sides(1, function (x) {
        for (y = 0; y < 3; y++) put(x, y, 6, winter);
        put(x, 0, 7, 'ita'); put(x, 1, 7, winter); put(x, 2, 7, 'ha');
        put(x, 3, 2, winter); put(x, 4, 2, winter); put(x, 5, 2, 'ha');
      });
    } else if (kind === 'kouen') {
      if (normal) sides(0, function (x) {
        // 両脇から入口まで続くタイルの花壇。門の柱と中央の通り道は空ける。
        function bed(a, z, color) {
          var flower = put(a, 0, z, normal) === C.KEY.hana.id;
          put(a, 1, z, z === 8 && a === x ? normal : 'ha');
          if (color) put(a, 2, z, color);
          if (flower) put(a, color ? 3 : 2, z, 'hana');
        }
        for (var z = 4; z <= 8; z++) bed(x, z, z % 2 ? null : z === 6 ? 'c_ki' : 'c_pink');
        for (var j = 1; j <= 3; j++) bed(x ? 8 - j : j, 8, j === 2 ? 'c_daidai' : null);
      });
      if (winter) {
        for (x = 0; x < 5; x++) {
          for (y = 0; y <= (x % 2 ? 1 : 3); y++) put(x, y, 0, winter);
          if (!(x % 2)) put(x, 4, 0, 'yukihana');
        }
        put(2, 5, 0, 'hoshi');
      }
    } else if (kind === 'fusha') {
      if (normal) {
        // 羽根の手前に青い帯の大理石の門。
        sides(2, function (x) {
          put(x, 0, 7, normal); put(x, 1, 7, 'c_ao'); put(x, 2, 7, normal);
          put(x, 0, 6, normal); put(x, 1, 6, normal);
        });
        sides(3, function (x) { put(x, 2, 7, normal); });
        for (x = 2; x <= 6; x++) put(x, 3, 7, x === 4 ? 'c_ao' : normal);
        put(4, 4, 7, normal);
      }
      if (winter) {
        Object.keys(base).forEach(function (k) {
          var b = C.BY[base[k] >> 2];
          if (b && (b.k === 'kawara' || b.k === 'kawarab')) out[k] = C.KEY[winter].id * 4;
        });
        sides(2, function (x) {
          for (y = 0; y <= 2; y++) put(x, y, 2, winter);
          put(x, 3, 2, 'yukihana');
        });
      }
    }
    return out;
  }

  // ---- お願い・注文 ---- 建てる動きが、そのまま数・形の問題になる。lv＝0 5・6さい（計算なし）、1〜4 学年
  // q＝{ t: 種類, h, g: 使う色, … , s: 受けた時に もう置いてあった その色の場所 }。前からある物は数えない（こわさなくてよい）
  //  count n こ／rect a こずつ b 列（かけ算の形）／frame 外がわ a×b の わく（中は空ける）／area 広さ n の四角／peri まわりの長さ n の四角／sym 左右が同じ／plan 設計図 p（'0' 空き・'1' h・'2' g の行）と同じ形と色
  //  tot＝受ける前に「材料は全部で何こ？」と聞く、[正しい数, ほかの2つ]
  var HUE = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29];
  var PLAN = [[['1212'], ['1122'], ['121'], ['11', '10'], ['11', '11'], ['12', '12'], ['010', '111']],
    [['12121'], ['12', '21'], ['111', '101', '101'], ['010', '111', '010'], ['122', '112', '111'], ['111', '121', '111']],
    [['0110', '1111', '1221', '1221'], ['01010', '11111', '01110', '00100'], ['1212', '2121', '1212'], ['00100', '01110', '11111', '00200'], ['1111', '1221', '1221', '1111'], ['10101', '11111', '12121', '11211']]];
  function pickAsk(W, lv, seed) {
    var n = seed * 7919 % 2147483647 || 1, R = function (k) { n = n * 16807 % 2147483647; return n % k; }, use = {}, i, a, b; for (i = 0; i < 9; i++) R(2); for (i = 0; i < W.a.length; i++) use[W.a[i] >> 2] = (use[W.a[i] >> 2] || 0) + 1;
    var l = HUE.map(function (h) { return [use[h] ? 1 : 0, use[h] || 0, R(1000), h]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }), h = l[0][3], g = l[1][3], q;   // まだ使っていない色から。無ければ、いちばん少ない色
    var t = [['count', 'plan', 'plan'], ['count', 'sym', 'plan', 'plan'], ['rect', 'rect', 'count', 'sym', 'plan'], ['rect', 'frame', 'frame', 'sym', 'plan'], ['area', 'area', 'peri', 'peri', 'frame', 'plan']][lv]; t = t[R(t.length)];
    // 正解と、よくある まちがい2つ。正解が 小・中・大のどれになるかは毎回かわる（並びで当てられないように）
    var tot = function (c, l) { var up = R(3), o = [c], add = function (k, m) { l.concat([c + 2 * k, c + 4 * k, c + k]).forEach(function (v) { if (o.length < m && v > 1 && (v - c) * k > 0 && o.indexOf(v) < 0) o.push(v); }); }; add(1, 1 + up); add(-1, 3); add(1, 3); return o; };
    if (t === 'sym') q = { t: t, h: h, g: g, n: 8 };
    else if (t === 'plan') { a = PLAN[Math.min(lv, 2)]; q = { t: t, h: h, g: g, p: a[R(a.length)] }; if (q.p.join('').indexOf('2') < 0) delete q.g; }
    else if (t === 'rect') { a = 2 + R(lv > 2 ? 4 : 3); b = a + 1 + R(lv > 2 ? 4 : 2); q = { t: t, h: h, a: a, b: b, tot: tot(a * b, [a * b + a, a * b - a, a * b + b, a + b]) }; }
    else if (t === 'frame') { a = 3 + R(3); b = a + R(3); q = { t: t, h: h, a: a, b: b, tot: tot(2 * (a + b) - 4, [2 * (a + b), a * b, 2 * (a + b) - 8, a + b]) }; }
    else if (t === 'area') q = { t: t, h: h, n: [12, 16, 18, 20, 24][R(5)] }; else if (t === 'peri') q = { t: t, h: h, n: [12, 14, 16, 18][R(4)] };
    else q = { t: 'count', h: h, n: lv < 1 ? 2 + R(4) : lv < 2 ? 6 + R(5) : 11 + R(8) };
    q.s = []; for (i = 0; i < W.a.length; i++) if (W.a[i] >> 2 === q.h || q.g && W.a[i] >> 2 === q.g) q.s.push(i); return q;
  }
  // 使うブロックの数（決まっていない物は 0）
  function size(q) { return q.t === 'rect' ? q.a * q.b : q.t === 'frame' ? 2 * (q.a + q.b) - 4 : q.t === 'plan' ? q.p.join('').replace(/0/g, '').length : q.t === 'peri' ? 0 : q.n; }
  // できたか。why＝less 足りない・more 多い・shape 形がちがう、n＝いま置いてある数（受けた後に置いた分だけ）
  function check(W, q) {
    var l = [], hs = [q.h, q.g], old = {}; (q.s || []).forEach(function (i) { old[i] = 1; }); for (var i = 0; i < W.a.length; i++) { var v = W.a[i] >> 2; if ((v === q.h || q.g && v === q.g) && !old[i]) l.push([i % C.W, Math.floor(i / (C.W * C.D)), Math.floor(i / C.W) % C.D, v]); }
    var r = look(l, q, hs); r.n = l.length; if (r.ok) delete r.why; return r;
  }
  function look(l, q, hs) {
    var need = size(q), diff = l.length < need ? 'less' : l.length > need ? 'more' : 'shape', map = {}; l.forEach(function (c) { map[c.slice(0, 3).join()] = c[3]; });
    if (q.t === 'count') return { ok: l.length === need, why: diff }; if (!l.length) return { ok: false, why: 'less' };
    var lo = [0, 1, 2].map(function (k) { return Math.min.apply(null, l.map(function (c) { return c[k]; })); }), hi = [0, 1, 2].map(function (k) { return Math.max.apply(null, l.map(function (c) { return c[k]; })); }), sz = [0, 1, 2].map(function (k) { return hi[k] - lo[k] + 1; }), s = sz.slice().sort(function (a, b) { return a - b; }), full = s[0] === 1 && l.length === s[1] * s[2];
    if (q.t === 'rect') return { ok: full && s[1] === q.a && s[2] === q.b, why: diff };
    if (q.t === 'area') return { ok: full && s[1] > 1 && l.length === q.n, why: diff };
    if (q.t === 'peri') return { ok: full && 2 * (s[1] + s[2]) === q.n, why: full ? 2 * (s[1] + s[2]) < q.n ? 'less' : 'more' : 'shape' };
    if (q.t === 'frame') return { ok: l.length === need && s[0] === 1 && s[1] === q.a && s[2] === q.b && l.every(function (c) { return [0, 1, 2].some(function (k) { return sz[k] > 1 && (c[k] === lo[k] || c[k] === hi[k]); }); }), why: diff };
    if (q.t === 'plan') {
      if (l.length !== need) return { ok: false, why: diff }; var P = q.p.map(function (r) { return r.split('').map(function (c) { return c === '0' ? 0 : c === '1' ? q.h : q.g; }); }), H = P.length, w = P[0].length;
      var same = function (at, rows, cols) { if (rows !== H || cols !== w) return false; for (var y = 0; y < H; y++) for (var x = 0; x < w; x++) if ((map[at(x, y).join()] || 0) !== P[y][x]) return false; return true; };
      // たて（かべ）：表からでも うらからでも。床：どの向きから見てもよい
      var ok = [0, 2].some(function (k) { var o = 2 - k; return sz[o] === 1 && [0, 1].some(function (m) { return same(function (x, y) { var c = [0, hi[1] - y, 0]; c[o] = lo[o]; c[k] = m ? hi[k] - x : lo[k] + x; return c; }, sz[1], sz[k]); }); });
      ok = ok || sz[1] === 1 && [[1, 1, 0], [1, -1, 1], [-1, -1, 0], [-1, 1, 1]].some(function (m) { return same(function (x, y) { var X = m[2] ? y : x, Z = m[2] ? x : y; return [m[0] > 0 ? lo[0] + X : hi[0] - X, lo[1], m[1] > 0 ? lo[2] + Z : hi[2] - Z]; }, sz[m[2] ? 0 : 2], sz[m[2] ? 2 : 0]); });
      return { ok: ok, why: 'shape' };
    }
    var both = hs.every(function (h) { return l.some(function (c) { return c[3] === h; }); }); if (l.length < q.n || !both) return { ok: false, why: l.length < q.n ? 'less' : 'color' };
    return { ok: [0, 2].some(function (k) { return sz[k] > 1 && l.every(function (c) { var m = c.slice(0, 3); m[k] = lo[k] + hi[k] - c[k]; return map[m.join()] === c[3]; }); }), why: 'shape' };   // 左右（どの向きから見てもよい）で同じ
  }

  // 前の段と、今回ふえたマスを分ける。建てかけの形は保存しない。
  function pile(k, r, love, dan, part) {
    var full = cells(k, r, love, dan), base = dan > 1 ? cells(k, r, love, dan - 1) : {};
    if (part >= 1) return full;
    var keys = Object.keys(full).filter(function (s) { return base[s] == null; });
    keys.sort(function (a, b) { return a.split(',')[1] - b.split(',')[1]; });
    var out = Object.assign({}, base), end = Math.floor(keys.length * part);
    for (var i = 0; i < end; i++) out[keys[i]] = full[keys[i]];
    return out;
  }

  // 石だたみの場所を歩行画面・配置画面・判定で共有する。
  function streets(lots) {
    var all = {}, i, j;
    function q(x, z) { all[x + ',' + z] = 1; }
      for (i = -19; i < 19; i++) for (j = 0; j < 2; j++) { q(i, 17 + j); q(i, -19 + j); q(17 + j, i); q(-19 + j, i); } for (i = -1; i < 1; i++) { q(i, 16); q(i, -17); q(16, i); q(-17, i); }
      lots.forEach(function (l) { if (l.i > 7) { if (l.r % 2) q(l.r === 1 ? -20 : 19, l.z + 4), q(l.r === 1 ? -21 : 20, l.z + 4); else for (j = 19; j < (l.r ? l.z : 21); j++) q(l.x + 4, l.r ? j : -1 - j); return; }   /* 新しい区画：まっすぐ 家のまわりの道へ */
        if (l.x === -30 || l.x === 21) { if (Math.abs(l.z) < 10) for (j = 19; j < 21; j++) q(l.x < 0 ? -1 - j : j, 0); else { for (j = 0; j < 8; j++) q(l.x < 0 ? -20 - j : 19 + j, l.z < 0 ? -19 : 18); for (j = 19; j < 21; j++) q(l.x + 4, l.z < 0 ? -1 - j : j); } } else for (j = 19; j < 21; j++) q(0, l.z < 0 ? -1 - j : j); });
    return all;
  }
  // 川と坂は町の境界の外。駅の線路・駅前の道・門と階段も除く。
  function terrain(x, z) {
    if (x < -EDGE || z < -EDGE || x >= EDGE || z >= EDGE) return 'out';
    if (x >= -17 && x < 17 && z >= -17 && z < 17) return 'home';
    if (x >= 3 && x < 35 && z >= -37 && z <= -36 ||
        x >= 5 && x <= 32 && z >= -35 && z <= -32 ||
        x >= 18 && x <= 19 && z >= -32 && z <= -21 ||
        x >= 20 && z >= -32 && z < -30 ||
        x >= 17 && x <= 22 && z >= -22 && z <= -20) return 'eki';
    if (z >= 20 && z <= 23 && (x >= 6 && x <= 10 || x >= -11 && x <= -8)) return x < 0 ? 'umi' : 'chika';
    if (z === SIGN[1] && x >= SIGN[0] && x < SIGN[0] + 3) return 'sign';
    return '';
  }
  function integer(n, max) { return Number.isSafeInteger(n) && n >= 0 && n <= max; }
  function kind(k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(BY, k) && !SPECIAL[k]; }
  function resident(b) { return Array.isArray(b) && kind(b[0]) && integer(b[1], 3); }
  function make(d, power, lv, tane, rule) {
    if (!rule && typeof require !== 'undefined') rule = require('../data/rules.json').machi;
    var raw = d;
    if (!d || d.v !== 1 || !d.b || typeof d.b !== 'object') d = { v: 1, p0: power || 0, b: {}, w: [], q: null };
    function bad(key, value) {
      (d.broken = Array.isArray(d.broken) ? d.broken : []).push([key, JSON.stringify(value)]);
    }
    if (raw != null && raw !== d) bad('town', raw);
    function map(key) {
      var m = d[key];
      if (m && typeof m === 'object' && !Array.isArray(m)) return m;
      if (m !== undefined) bad(key, m);
      return d[key] = {};
    }
    var M = { d: d, lv: lv || 0, rule: rule }, by = {}, active = [], cache = {};
    var plots = map('plots'), stages = map('stages'), bank = map('bank'), paths = map('paths');
    if (!Array.isArray(d.w)) { if (d.w != null) bad('w', d.w); d.w = []; }
    d.w = d.w.filter(function (w) { if (resident(w)) return true; bad('w', w); });
    Object.keys(d.b).forEach(function (i) {
      if (!LOTS[i] || !resident(d.b[i]) || String(LOTS[i].i) !== i) { bad('b.' + i, d.b[i]); delete d.b[i]; }
    });
    if (d.q && !kind(d.q.k)) { bad('q', d.q); d.q = null; }
    if (!d.k2) {
      var up = Math.max(0, (power || 0) - (d.p0 || 0));
      if (d.x == null && LOTS.slice(0, FIRST).every(function (l) { return d.b[l.i]; })) d.x = up;
      var earned = Math.max(0, up - (d.x || 0)), max = d.x == null ? FIRST : LOTS.length;
      var made = Math.min(max, (d.x == null ? 0 : FIRST) + 1 + Math.floor(earned / STEP));
      d.free = Math.max(d.free || 0, made - Object.keys(d.b).length - d.w.length, 0);
      d.carry = made >= max ? 0 : earned % STEP;
      d.k2 = 1;
    }
    ['free', 'carry', 'tiles', 'rank', 'fete'].forEach(function (k) {
      if (!integer(d[k], k === 'tiles' ? rule.roadMax : k === 'rank' || k === 'fete' ? 3 : Number.MAX_SAFE_INTEGER)) {
        if (d[k] != null) bad(k, d[k]); d[k] = 0;
      }
    });
    Object.keys(bank).forEach(function (k) {
      if (!kind(k) || !integer(bank[k], Number.MAX_SAFE_INTEGER)) { bad('bank.' + k, bank[k]); delete bank[k]; }
    });
    var fixed = M.fixed = streets(LOTS.slice(0, d.x == null ? FIRST : LOTS.length));
    M.lots = function () { return active; };
    M.get = function (i) { return by[i]; };
    M.count = function () { return active.filter(function (l) { return !l.special; }).length; };
    M.signs = function () { return active.reduce(function (n, l) { return n + (l.job ? 1 : 0); }, d.roadJob ? 1 : 0); };
    M.stored = function () { return Object.values(by).filter(function (l) { return l.stored && !l.special; }); };
    M.stock = function () { return d.free + M.stored().length + medals.filter(function (l) { return l.stored; }).length; };
    M.price = function (k, n) { return n === 1 && d.free ? 0 : rule.price[k][n - 1]; };
    M.cost = function (l) { return rule.price[l.k][l.n]; };
    M.left = function (l) { return M.cost(l) - l.paid; };
    var population, links = [], medals = [], places = map('places'), hint;
    ['awards', 'shown', 'stars', 'lit'].forEach(function (key) {
      if (integer(d[key], key === 'stars' || key === 'lit' ? rule.stars.length : rule.monuments.length)) return;
      if (d[key] != null) bad(key, d[key]);
      d[key] = 0;
    });
    d.awards = Math.max(d.awards, d.shown); d.stars = Math.max(d.stars, d.lit);
    M.pop = function () { return population; };
    M.links = function () { return links; };
    M.medals = function () { return medals; };
    M.nextGift = function () { return rule.monuments[d.awards]; };
    M.nextStar = function () { return hint; };
    function is(k, category) {
      return rule.groups[category] ? rule.groups[category].indexOf(k) >= 0 : k === category;
    }
    function near(a, b) {
      return Math.hypot(Math.max(0, Math.abs(a.x - b.x) - S), Math.max(0, Math.abs(a.z - b.z) - S)) <= rule.near;
    }
    // 1行ごとに一対一。相手を選び直せばもう1組できる時は、先に置いた順で損をしないようにする。
    function pairs(list) {
      var out = [];
      rule.pairs.forEach(function (row, j) {
        var right = list.filter(function (l) { return is(l.k, row[1]); }), used = [];
        function match(a, seen) {
          return right.some(function (b, i) {
            if (seen[i] || !near(a, b)) return false;
            seen[i] = true;
            if (used[i] && !match(used[i], seen)) return false;
            used[i] = a; return true;
          });
        }
        list.forEach(function (a) { if (is(a.k, row[0])) match(a, []); });
        used.forEach(function (a, i) { out.push({ a: a, b: right[i], row: j, plus: row[2] }); });
      });
      return out;
    }
    function built(l) { return l.n && !l.special; }
    function order(a, b) { return a.i - b.i; }
    M.preview = function (k, x, z, skip) {
      if (!kind(k)) return [];
      var list = active.filter(function (l) { return built(l) && l.i !== skip; }).sort(order);
      var test = { i: skip == null ? next() : skip, x: x, z: z, k: k };
      var base = pairs(list), after = pairs(list.concat(test).sort(order)), gain = [];
      base.forEach(function (p) { gain[p.row] = (gain[p.row] || 0) - 1; });
      after.forEach(function (p) { gain[p.row] = (gain[p.row] || 0) + 1; });
      return after.filter(function (p) { return gain[p.row] && (p.a === test || p.b === test); })
        .map(function (p) { return { other: p.a === test ? p.b : p.a, plus: p.plus }; });
    };
    function stars(list) {
      var total = { built: list.length, pairs: links.length, road: nRoad, level: 0 };
      Object.keys(rule.groups).forEach(function (k) { total[k] = list.filter(function (l) { return is(l.k, k); }).length; });
      list.forEach(function (l) { if (l.n >= 2) total.level++; });
      hint = null;
      rule.stars.every(function (goal, i) {
        var k = Object.keys(goal).find(function (k) { return total[k] < goal[k]; });
        if (k) {
          if (d.stars < rule.stars.length) hint = { key: k, left: goal[k] - total[k] };
          return false;
        }
        d.stars = Math.max(d.stars, i + 1); return true;
      });
    }
    function rank() {
      var list = active.filter(built).sort(order);
      links = pairs(list);
      population = Object.values(by).reduce(function (n, l) { return built(l) ? n + BY[l.k].p * (1 << (l.n - 1)) + l.b[1] : n; }, 0);
      links.forEach(function (p) { population += p.plus; });
      while (population >= rule.rank[d.rank + 1]) d.rank++;
      while (M.nextGift() && population >= M.nextGift()[0]) d.awards++;
      while (medals.length < d.awards) {
        var index = medals.length, k = rule.monuments[index][1];
        var l = { i: 1000000001 + index, special: true, k: k, n: 1, b: [k, 0], stored: true }, v = places[k];
        if (v && M.can(v.x, v.z, v.r)) {
          l.x = v.x; l.z = v.z; l.r = v.r; delete l.stored;
        } else if (v !== undefined) { bad('places.' + k, v); delete places[k]; }
        medals.push(l); add(l);
      }
      stars(list);
    }
    M.news = function () { return d.shown < d.awards || d.lit < d.stars; };
    M.claim = function () {
      if (!M.news()) return null;
      var note = { gift: d.shown < d.awards ? medals[d.awards - 1].k : null, stars: d.lit < d.stars ? d.stars : 0 };
      d.shown = d.awards; d.lit = d.stars; return note;
    };
    M.celebrate = function () { return d.fete < d.rank ? d.fete = d.rank : 0; };
    // 入口側の1列は通れる状態を保つ。道と通路は重ねてよい。
    function rect(l, frontOnly) {
      return frontOnly ? [[l.x, l.z + 9, 9, 1], [l.x + 9, l.z, 1, 9], [l.x, l.z - 1, 9, 1], [l.x - 1, l.z, 1, 9]][l.r] : [l.x, l.z, 9, 9];
    }
    function overlaps(a, b) { return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; }
    function blocked(a, entry) {
      for (var x = a[0]; x < a[0] + a[2]; x++) for (var z = a[1]; z < a[1] + a[3]; z++) {
        if (terrain(x, z) || !entry && (fixed[x + ',' + z] || !restoring && paths[x + ',' + z])) return true;
      }
      return false;
    }
    M.can = function (x, z, r, skip) {
      if (!Number.isInteger(x) || !Number.isInteger(z) || !integer(r, 3) || x < -EDGE || z < -EDGE || x + S > EDGE || z + S > EDGE) return false;
      var l = { x: x, z: z, r: r }, a = rect(l), f = rect(l, true);
      return !active.some(function (b) {
        return b.i !== skip && (overlaps(a, rect(b)) || overlaps(a, rect(b, true)) || overlaps(f, rect(b)));
      }) && !blocked(a) && !blocked(f, true);
    };
    function roadOK(x, z) {
      return Number.isInteger(x) && Number.isInteger(z) && !terrain(x, z) && !fixed[x + ',' + z] &&
        !active.some(function (l) { return overlaps([x, z, 1, 1], rect(l)); });
    }
    function add(l) { by[l.i] = l; if (!l.stored) active.push(l); }
    // 元の区画は移動するまで b の配列をそのまま使う。増築の情報だけ別欄。
    function save(l) {
      delete cache[l.i];
      if (l.special) {
        if (l.stored) delete places[l.k];
        else places[l.k] = { x: l.x, z: l.z, r: l.r };
        return;
      }
      if (d.b[l.i]) stages[l.i] = { n: l.n, paid: l.paid, job: l.job };
      else plots[l.i] = l;
    }
    function valid(l) {
      return integer(l.n, 3) && (l.n || l.job) && (!l.job || l.n < 3) &&
        integer(l.paid, l.n < 3 ? M.cost(l) - 1 : 0) && typeof l.job === 'boolean';
    }
    Object.keys(d.b).forEach(function (i) {
      var b = d.b[i], n = (d.dan || {})[b[0]], l = Object.assign({ k: b[0], b: b, n: integer(n, 3) && n || 1, paid: 0, job: false }, LOTS[i]);
      var t = stages[i];
      if (t && valid(Object.assign({}, l, { n: t.n, paid: t.paid, job: t.job }))) { l.n = t.n; l.paid = t.paid; l.job = t.job; }
      else if (t != null) { bad('stages.' + i, t); delete stages[i]; }
      add(l);
    });
    d.w.forEach(function (b, i) {
      add({ i: -1 - i, k: b[0], b: b, n: integer((d.dan || {})[b[0]], 3) && d.dan[b[0]] || 1, paid: 0, job: false, stored: true });
    });
    // 復元では建物を優先する。重なった道だけを退避し、石だたみは手元に戻す。
    var restoring = true;
    Object.keys(plots).forEach(function (i) {
      var l = plots[i];
      if (!l || !integer(l.i, 1e9) || String(l.i) !== i || by[i] || l.special || !resident(l.b) || l.k !== l.b[0] || !valid(l) ||
          (l.stored ? !l.n || l.job : !M.can(l.x, l.z, l.r) || M.count() >= rule.limit || l.job && M.signs() >= rule.signs)) {
        bad('plots.' + i, l); delete plots[i]; return;
      }
      add(l);
    });
    restoring = false;
    // 区画から自由配置への引っ越しでも建物番号はそのまま。外す時は預かった実数を返す。
    var decorations = map('decorations');
    M.patterns = function (l) { return l && l.n && !l.special && rule.decoration.patterns[l.k] || null; };
    Object.keys(decorations).forEach(function (i) {
      var pair = decorations[i], patterns = M.patterns(by[i]);
      if (!patterns || !Array.isArray(pair) || pair.length !== 2) {
        bad('decorations.' + i, pair); delete decorations[i]; return;
      }
      pair.forEach(function (a, slot) {
        if (a !== null && (!a || a.k !== patterns[slot][0] || a.n !== rule.decoration.cost[slot])) {
          bad('decorations.' + i + '.' + slot, a); pair[slot] = null;
        }
      });
    });
    M.adorn = function (l) {
      var pair = l && decorations[l.i];
      return pair ? pair.map(function (a) { return a && a.k; }) : [null, null];
    };
    M.decorate = function (i, slot, attach, left) {
      var l = by[i], patterns = M.patterns(l), pair = decorations[i] || [null, null];
      if (!patterns || l.stored || slot !== 0 && slot !== 1 || typeof attach !== 'boolean' || !!pair[slot] === attach) return null;
      var k = patterns[slot][0], n = attach ? rule.decoration.cost[slot] : pair[slot].n;
      if (attach && !(left(k) >= n)) return null;
      pair[slot] = attach ? { k: k, n: n } : null;
      if (pair[0] || pair[1]) decorations[i] = pair;
      else delete decorations[i];
      return { k: k, delta: attach ? -n : n };
    };
    M.nearDecor = function (q) {
      function dist(l) { return Math.hypot(l.x + 4.5 - q.x, l.z + 4.5 - q.z); }
      return active.filter(function (l) {
        var pair = decorations[l.i];
        return M.patterns(l) && (!pair || !pair[0] || !pair[1]);
      }).sort(function (a, b) { return dist(a) - dist(b) || a.i - b.i; }).slice(0, 2);
    };
    var nRoad = 0;
    Object.keys(paths).forEach(function (k) {
      var a = k.split(',').map(Number);
      if (a.length !== 2 || a.join() !== k || !roadOK(a[0], a[1]) || paths[k] !== 1 || nRoad >= rule.roadMax) {
        bad('paths.' + k, paths[k]); delete paths[k];
      } else nRoad++;
    });
    if (d.roadJob != null && (typeof d.roadJob !== 'boolean' || M.signs() > rule.signs)) { bad('roadJob', d.roadJob); delete d.roadJob; }
    d.tiles = Math.max(d.tiles, nRoad);
    M.tiles = function () { return d.tiles - nRoad; };
    M.pave = function (x, z, erase) {
      var key = x + ',' + z;
      if (erase && paths[key]) { delete paths[key]; nRoad--; stars(active.filter(built)); return true; }
      if (erase || paths[key] || !M.tiles() || !roadOK(x, z)) return false;
      paths[key] = 1; nRoad++; stars(active.filter(built)); return true;
    };
    M.roadStart = function () {
      if (d.tiles >= rule.roadMax || M.signs() >= rule.signs || d.roadJob) return false;
      d.roadJob = true; return true;
    };
    M.roadFinish = function () {
      if (!d.roadJob) return false;
      d.tiles = Math.min(rule.roadMax, d.tiles + rule.pave); d.roadJob = false; return true;
    };
    function next() { var i = LOTS.length; while (by[i]) i++; return i; }
    function settle(l) {
      if (l.job && l.paid >= M.cost(l)) {
        l.paid -= M.cost(l); l.job = false; l.n++;
        if (l.paid) { bank[l.k] = (bank[l.k] || 0) + l.paid; l.paid = 0; }
        rank();
      }
      save(l);
    }
    M.place = function (k, x, z, r) {
      if (!kind(k) || M.count() >= rule.limit || !M.can(x, z, r)) return null;
      var free = d.free > 0, paid = free ? 0 : (bank[k] || 0) + d.carry;
      if (!free && paid < rule.price[k][0] && M.signs() >= rule.signs) return null;
      var l = { i: next(), k: k, x: x, z: z, r: r, b: [k, 0], n: free ? 1 : 0, paid: paid, job: !free };
      if (free) d.free--; else { delete bank[k]; d.carry = 0; }
      add(l); settle(l); rank(); return l;
    };
    M.upgrade = function (i) {
      var l = by[i];
      if (!l || l.special || l.stored || l.job || !l.n || l.n === 3 || d.rank < l.n || M.signs() >= rule.signs) return false;
      l.job = true; save(l); return true;
    };
    M.answer = function (i) {
      var l = by[i]; if (!l || !l.job) return false;
      l.paid++; settle(l); return true;
    };
    M.cancel = function (i) {
      var l = by[i]; if (!l || !l.job) return false;
      if (l.n) { l.job = false; save(l); }
      else {
        bank[l.k] = (bank[l.k] || 0) + l.paid;
        active.splice(active.indexOf(l), 1); delete plots[i]; delete by[i]; delete cache[i];
      }
      return true;
    };
    function detach(l) {
      if (d.b[l.i]) { delete d.b[l.i]; delete stages[l.i]; }
      if (l.i < 0) {
        d.w.splice(d.w.indexOf(l.b), 1); delete by[l.i];
        if (d.client === l.i) d.client = next();
        else if (d.client < l.i) d.client++;
        for (var j = l.i - 1; by[j]; j--) {
          by[j + 1] = by[j]; by[j + 1].i = j + 1; delete by[j];
        }
        l.i = next(); by[l.i] = l;
      }
    }
    M.store = function (i) {
      var l = by[i]; if (!l || l.stored || !l.n) return false;
      detach(l); active.splice(active.indexOf(l), 1); l.stored = true; l.job = false; save(l); rank(); return true;
    };
    M.move = function (i, x, z, r) {
      var l = by[i];
      if (!l || !l.special && l.stored && M.count() >= rule.limit || !M.can(x, z, r, i)) return false;
      detach(l); if (l.stored) active.push(l);
      l.x = x; l.z = z; l.r = r; delete l.stored; save(l); rank(); return true;
    };
    M.at = function (i) {
      var l = by[i]; if (!l || l.special || l.stored || !l.n) return null;
      return { kind: BY[l.k], love: l.b[1], dan: l.n, cells: cells(l.k, l.r, l.b[1], l.n) };
    };
    M.site = function (i) {
      var l = by[i]; if (!l || l.stored) return null;
      if (l.special) return cells(l.k, l.r, 0, 1);
      return cache[i] || (cache[i] = l.job ? pile(l.k, l.r, l.b[1], l.n + 1, l.paid / M.cost(l)) : M.at(i).cells);
    };
    M.solid = function (x, y, z) {
      if (y < 0) return true; if (x < -EDGE || x >= EDGE || z < -EDGE || z >= EDGE) return y < 24;
      var ex = x === -17 || x === 16, ez = z === -17 || z === 16;
      if (x >= -17 && x <= 16 && z >= -17 && z <= 16 && (ex || ez)) return y < 24 && !(ex ? z >= -2 && z < 2 : x >= -2 && x < 2);
      if (z === SIGN[1] && x >= SIGN[0] && x < SIGN[0] + 3) return y < 3;
      for (var i = 0; i < active.length; i++) {
        var l = active[i], X = x - l.x, Z = z - l.z;
        if (X < 0 || Z < 0 || X >= S || Z >= S) continue;
        var v = M.site(l.i)[X + ',' + y + ',' + Z];
        if (v == null) return false;
        return v >> 2 === C.FILL ? !(v & 1) : !C.BY[v >> 2].pass;
      }
      return false;
    };
    function available(l, day) { return l && !l.special && l.n && !l.stored && !(day && l.b[3] === day && l.b[4] >= DAY); }
    M.ask = function (i, day) {
      var l = by[i]; if (!available(l, day) || !M._w) return null;
      return pickAsk(M._w, M.lv, (i + 1) * 31 + (l.b[2] || 0) * 13 + l.k.charCodeAt(0) * 7 + l.k.length * 101);
    };
    M.any = function (day) {
      var l = active.filter(function (l) { return available(l, day); }).sort(function (a, b) { return (a.b[2] || 0) - (b.b[2] || 0) || a.i - b.i; });
      return l.length ? l[0].i : null;
    };
    M.love = function (i, day) {
      var l = by[i]; if (!available(l, day)) return false;
      var b = l.b; b[1] = Math.min(3, b[1] + 1); b[2] = (b[2] || 0) + 1;
      b[4] = day && b[3] === day ? (b[4] || 0) + 1 : 1; b[3] = day || '';
      delete cache[i]; rank(); return true;
    };
    if (d.q && (!by[d.client] || by[d.client].k !== d.q.k)) {
      var owner = Object.values(by).find(function (l) { return l.n && l.k === d.q.k; });
      if (owner) d.client = owner.i;
    }
    rule.monuments.forEach(function (a, i) {
      if (places[a[1]] && SPECIAL[a[1]]) d.awards = Math.max(d.awards, i + 1);
    });
    rank(); return M;
  }
  root.TochiMachi = { streets: streets, terrain: terrain, LOTS: LOTS, FIRST: FIRST, SIGN: SIGN, KIND: KIND, SPECIAL: SPECIAL, BY: BY, SIZE: S, STEP: STEP, front: front, make: make, dressed: dressed, pile: pile, cells: cells, size: size, check: check, PLAN: PLAN, pickAsk: pickAsk };
  root.TochiMachi.MONSTER_HOUSE = MONSTER_HOUSE;
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiMachi;
})(typeof window !== 'undefined' ? window : globalThis);
