// 家のまわりの町の計算だけ（画面を知らない）。場所8つ＋新しい区画8つ・建物17種・住人のお願い・人の数。
// d.v=1 と古い欄は残す。k2 からは正解数だけを使い、段は引っこしても変わらない種類で持つ。
// 立体の座標は 土地と同じ（1マス＝1、土地は -16〜16、地面の上＝0）
(function (root) {
  'use strict';
  var C = root.TochiCore || typeof require !== 'undefined' && require('./core.js'), STEP = 10, DAY = 2, EDGE = 38, S = 9, FIRST = 8, SIGN = [4, 19];
  // 場所：x, z＝9×9マスの左奥、r＝向き（家のほうを向く）
  var LOTS = [[-4, 21, 2], [-4, -30, 0], [-30, -4, 1], [21, -4, 3], [-30, 21, 2], [21, 21, 2], [-30, -30, 0], [21, -30, 0],
    // ここから 新しい区画（12-29、本人「町に人が増えるのを喜んでいた。広がりがほしい」）。はじめの8つがうまると開く。南の2つは、地下と海の家の入口（z 21.5）を さけて奥
    [-16, 27, 2], [7, 27, 2], [-16, -30, 0], [7, -30, 0], [-30, -16, 1], [-30, 7, 1], [21, -16, 3], [21, 7, 3]].map(function (l, i) { return { i: i, x: l[0], z: l[1], r: l[2] }; });
  function front(l) { var o = [[4.5, 10], [10, 4.5], [4.5, -1], [-1, 4.5]][l.r]; return [l.x + o[0], l.z + o[1]]; }   // 場所の前（住人が立つ所・道のそば）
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
  // 下の段には手を加えず、屋根裏・庭・塔などを積み足す。手前の中央は入口。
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
        deck(1, 7, 3, 7, 8, 'ita');
        row(2, 6, 4, 8, 'shiro'); p(4, 5, 8, 'hoshi');
        pennant(4, 9, 4, 'c_aka');
      }
      break;
    case 'hatake':
      pair(0, function (a) { post(a, 1, 1, 4, 'maruta'); post(a, 5, 1, 4, 'maruta'); });
      [1, 5].forEach(function (j) { row(0, 8, 5, j, 'ha'); });
      for (z = 2; z < 5; z++) pair(0, function (a) { p(a, 5, z, 'ha'); });
      if (high) {
        for (x = 1; x < 8; x += 2) { p(x, 4, 5, 'c_murasaki'); p(x, 3, 5, 'c_pink'); }
        loft(2, 6, 6, 2, 'ita', 'akayane');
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
      if (high) { loft(5, 7, 5, 2, 'ita', 'akayane'); pennant(6, 8, 2, 'c_ki'); p(4, 8, 7, 'hoshi'); }
      break;
    case 'ike':
      pair(3, function (a) { [2, 6].forEach(function (j) { post(a, j, 1, 3, 'c_aka'); }); });
      for (z = 2; z <= 6; z++) { p(3, 4, z, 'kawara', 3); p(4, 4, z, 'kawarab'); p(5, 4, z, 'kawara', 1); }
      if (high) { loft(3, 5, 5, 4, 'c_aka', 'kawara'); p(4, 8, 4, 'kin'); p(4, 9, 4, 'hoshi'); }
      break;
    case 'fusha': case 'tokei':
      var mill = k === 'fusha', middle = mill ? 3 : 4;
      pair(3, function (a) { post(a, middle, 7, 8, mill ? 'shiro' : 'ishi'); });
      if (mill) p(4, 7, middle, 'glass');
      p(4, 8, middle, 'kin'); gable(2, 6, 9, middle, mill ? 'akayane' : 'kawara');
      if (high && mill) {
        pair(1, function (a) { p(a, 6, 5, a === 1 ? 'c_ki' : 'c_aka'); p(a, 2, 5, a === 1 ? 'c_aka' : 'c_ki'); p(a, 7, 5, a === 1 ? 'c_ki' : 'c_aka'); p(a, 1, 5, a === 1 ? 'c_aka' : 'c_ki'); });
        row(1, 3, 8, 5, 'c_ki'); row(5, 7, 8, 5, 'c_aka'); p(4, 10, 3, 'hoshi');
      } else if (high) {
        pair(2, function (a) { post(a, 4, 0, 7, 'renga'); p(a, 8, 4, 'kin'); });
        row(3, 5, 10, 4, 'kin'); p(4, 11, 4, 'hoshi');
      }
      break;
    case 'tosho':
      loft(2, 6, 6, 2, 'renga', 'kawara');
      row(3, 5, 7, 4, 'kin');
      if (high) {
        pair(1, function (a) { post(a, 5, 6, 9, 'dairi'); p(a, 10, 5, 'kin'); });
        row(2, 6, 9, 5, 'dairi'); row(3, 5, 10, 5, 'kawarab'); p(4, 11, 5, 'hoshi');
      }
      break;
    case 'shokudo': case 'kajiba': case 'butai':
      var stage = k === 'butai', iron = k === 'kajiba', y0 = stage ? 6 : 5;
      loft(iron ? 1 : 2, iron ? 4 : 6, y0, 3, stage ? 'c_aka' : iron ? 'ishi' : 'ita', iron ? 'kawara' : 'akayane');
      if (high && iron) {
        post(6, 2, 7, 10, 'renga'); deck(5, 7, 11, 1, 3, 'c_kuro');
        post(2, 3, 8, 9, 'c_daidai'); p(3, 8, 3, 'kin'); p(3, 9, 3, 'c_aka'); p(3, 10, 3, 'c_aka');
      } else if (high && stage) {
        pair(1, function (a) { post(a, 5, 6, 8, 'kin'); p(a, 9, 5, 'hoshi'); });
        row(2, 6, 8, 5, 'c_aka'); row(3, 5, 9, 5, 'kin'); p(4, 10, 5, 'hoshi');
      } else if (high) {
        row(3, 5, 8, 3, 'c_aka'); row(2, 6, 9, 3, 'shiro'); row(1, 7, 10, 3, 'c_aka');
        row(2, 6, 11, 3, 'shiro');
      }
      break;
    case 'fune':
      deck(1, 3, 3, 3, 4, 'ita'); pair(2, function (a) { post(a, 4, 2, 6, 'maruta'); });
      row(2, 6, 7, 4, 'ita');
      if (high) {
        post(6, 4, 8, 9, 'maruta'); row(4, 8, 10, 4, 'ita');
        for (y = 8; y < 10; y++) { row(4, 5, y, 4, 'c_ki'); row(7, 8, y, 4, 'c_ki'); }
        p(6, 11, 4, 'c_aka');
      }
      break;
    case 'pool':
      pair(2, function (a) { post(a, 0, 1, 4, 'c_mizu'); });
      deck(2, 6, 5, 0, 2, 'shiro'); row(3, 5, 5, 3, 'c_ao');
      if (high) {
        pair(2, function (a) { post(a, 1, 6, 8, 'c_ao'); });
        row(2, 6, 9, 1, 'shiro'); for (z = 2; z <= 5; z++) p(4, 9, z, 'c_ki');
        p(2, 10, 1, 'maruta'); row(2, 4, 11, 1, 'c_aka');
      }
      break;
    case 'onshitsu':
      for (x = 2; x <= 6; x++) { p(x, 4, 1, 'glass'); p(x, 4, 5, 'glass'); }
      for (z = 2; z <= 4; z++) { p(2, 4, z, 'shiro'); p(6, 4, z, 'shiro'); }
      deck(2, 6, 5, 1, 5, 'glass');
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
    BY[kind].f(put); if (dan > 1) grow(kind, dan, put); [[0, 8], [8, 8], [2, 8]].slice(0, love || 0).forEach(function (c) { put(c[0], 0, c[1], 'hana'); }); return memo[key] = o;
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

  function make(d, power, lv, tane, rule) {
    if (!rule && typeof require !== 'undefined') rule = require('../data/rules.json').machi;
    if (tane == null) tane = power || 0;
    d = d && d.v === 1 && d.b ? d : { v: 1, p0: power || 0, b: {}, w: [], q: null };
    var M = { d: d, lv: lv || 0, rule: rule };
    d.w = (d.w || []).filter(function (w) { return BY[w[0]]; });
    Object.keys(d.b).forEach(function (i) { if (!LOTS[i] || !BY[d.b[i][0]]) delete d.b[i]; });
    if (d.q && !BY[d.q.k]) d.q = null;
    var up = Math.max(0, (power || 0) - (d.p0 || 0));
    M.open = function () {
      if (d.x != null) return false;
      for (var i = 0; i < FIRST; i++) if (!d.b[i]) return false;
      d.x = up; return true;
    };
    M.max = function () { return d.x == null ? FIRST : LOTS.length; };
    M.lots = function () { return LOTS.slice(0, M.max()); };
    M.count = function () { return Object.keys(d.b).length; };
    if (!d.k2) {
      // 旧版で開いた時と同じ順（区画を開く → stock の引っこし以外 → step の端数）。
      M.wide = M.open();
      var earned = Math.max(0, up - (d.x || 0));
      var made = Math.min(M.max(), (d.x == null ? 0 : FIRST) + 1 + Math.floor(earned / STEP));
      d.free = Math.max(0, made - M.count() - d.w.length);
      d.t0 = tane - (made >= M.max() ? 0 : earned % STEP);
      d.use = 0; d.k2 = 1; d.dan = {}; d.rank = 0; d.fete = 0;
    }
    M.stock = function () { return d.free + d.w.length; };
    M.dan = function (k) { return d.dan[k] || 1; };
    M.pop = function () {
      function add(n, b) { return n + BY[b[0]].p * (1 << (M.dan(b[0]) - 1)) + (b[1] || 0); }
      return Object.keys(d.b).reduce(function (n, i) { return add(n, d.b[i]); }, d.w.reduce(add, 0));
    };
    function rank() {
      var n = M.pop();
      while (n >= rule.rank[d.rank + 1]) d.rank++;
    }
    rank();
    M.celebrate = function () {
      if (d.fete >= d.rank) return 0;
      return d.fete = d.rank;
    };
    M.offer = function () {
      if (d.w.length) return d.w.map(function (w) { return w[0]; });
      var on = Object.keys(d.b).map(function (i) { return d.b[i][0]; });
      return KIND.filter(function (k) { return on.indexOf(k.k) < 0; }).slice(0, 3).map(function (k) { return k.k; });
    };
    M.cash = function () { return tane - d.t0 - d.use; };
    M.price = function (k, n) { return n === 1 && d.free ? 0 : rule.price[k][n - 1]; };
    M.cost = function () { return d.job ? M.price(d.job.k, d.job.n) : 0; };
    M.progress = function () { return Math.max(0, Math.min(M.cost(), M.cash())); };
    // seen は最後に町で見た時点の正解総数。再生の開始位置だけに使う。
    M.replay = function () {
      var j = d.done || d.job;
      if (!j || j.i == null) return null;
      var price = rule.price[j.k][j.n - 1], end = d.done ? price : M.progress();
      var from = Math.max(0, d.seen - d.t0 - d.use + (d.done ? price : 0));
      if (!d.done && from >= end) return null;
      d.seen = tane; delete d.done;
      return { job: j, from: Math.min(from, end) / price, to: end / price };
    };
    M.update = function (t) {
      tane = t;
      var j = d.job, b = j && d.b[j.i];
      if (!j || j.i == null) return false;
      // 別の端末で場所が変わっていたら、上書きも引き落としもしない。
      if (j.n === 1 ? b || d.w.some(function (w) { return w[0] === j.k; }) ||
          Object.keys(d.b).some(function (i) { return d.b[i][0] === j.k; }) :
          !b || b[0] !== j.k || M.dan(j.k) + 1 !== j.n) { delete d.job; return false; }
      var price = M.cost();
      if (M.cash() < price) return false;
      if (!price) d.free--;
      else { d.use += price; d.done = j; }
      if (!b) d.b[j.i] = [j.k, 0];
      d.dan[j.k] = j.n; delete d.job; rank(); return true;
    };
    M.build = function (i, k) {
      if (!LOTS[i] || i >= M.max()) return false;
      var b = d.b[i], n = b ? M.dan(b[0]) + 1 : 1;
      if (b ? b[0] !== k || n > 3 || d.rank < n - 1 : M.offer().indexOf(k) < 0) return false;
      if (!b && d.w.length) {
        var w = d.w.filter(function (x) { return x[0] === k; })[0];
        d.b[i] = d.w.splice(d.w.indexOf(w), 1)[0];
        if (d.job && d.job.i === i) delete d.job;
        if (d.job && d.job.k === k) d.job.i = i;
      } else {
        d.job = { i: i, k: k, n: n }; d.seen = tane;
      }
      M.update(tane); return true;
    };
    M.move = function (i) {
      if (!d.b[i]) return false;
      if (d.job && d.job.i === i) d.job.i = null;
      d.w.push(d.b[i]); delete d.b[i]; return true;
    };
    M.at = function (i) {
      var b = d.b[i], n = b && M.dan(b[0]);
      return b ? { kind: BY[b[0]], love: b[1], dan: n, cells: cells(b[0], LOTS[i].r, b[1], n) } : null;
    };
    var cache;
    M.site = function (i) {
      var b = d.b[i], j = d.job;
      if (!j || j.i !== i) return b ? cells(b[0], LOTS[i].r, b[1], M.dan(b[0])) : null;
      var love = b ? b[1] : 0, paid = M.progress();
      if (!cache || cache.job !== j || cache.i !== i || cache.love !== love || cache.paid !== paid)
        cache = { job: j, i: i, love: love, paid: paid, cells: pile(j.k, LOTS[i].r, love, j.n, paid / M.cost()) };
      return cache.cells;
    };
    M.update(tane);
    M.solid = function (x, y, z) {
      if (y < 0) return true; if (x < -EDGE || x >= EDGE || z < -EDGE || z >= EDGE) return y < 24;
      var ex = x === -17 || x === 16, ez = z === -17 || z === 16; if (x >= -17 && x <= 16 && z >= -17 && z <= 16 && (ex || ez)) return y < 24 && !(ex ? z >= -2 && z < 2 : x >= -2 && x < 2);   // 土地のまわりの さく。東西南北のまん中が門
      if (z === SIGN[1] && x >= SIGN[0] && x < SIGN[0] + 3) return y < 3;   // 人の数の看板
      for (var i = 0; i < M.max(); i++) { var l = LOTS[i], X = x - l.x, Z = z - l.z; if (X < 0 || Z < 0 || X >= S || Z >= S) continue; var site = M.site(i); if (!site) return X === 4 && Z === 4 && y < 1; var v = site[X + ',' + y + ',' + Z]; if (v == null) return false; if (v >> 2 === C.FILL) return !(v & 1); return !C.BY[v >> 2].pass; }
      return false;
    };
    // 建物 [種類, なかよし, できた注文の数, 最後にできた日, その日の数]。注文は1人1日 DAY こまで（また明日）。町の だれかに まだ注文があれば M.any が場所の番号
    M.ask = function (i, day) { var b = d.b[i]; if (!b || !M._w || day && b[3] === day && b[4] >= DAY) return null; return pickAsk(M._w, M.lv, (i + 1) * 31 + (b[2] || 0) * 13 + b[0].charCodeAt(0) * 7 + b[0].length * 101); };
    M.any = function (day) { var l = Object.keys(d.b).filter(function (i) { var b = d.b[i]; return !(day && b[3] === day && b[4] >= DAY); }).sort(function (a, b) { return (d.b[a][2] || 0) - (d.b[b][2] || 0) || a - b; }); return l.length ? +l[0] : null; };
    M.love = function (k, day) { for (var i in d.b) if (d.b[i][0] === k) { var b = d.b[i]; b[1] = Math.min(3, b[1] + 1); b[2] = (b[2] || 0) + 1; b[4] = day && b[3] === day ? (b[4] || 0) + 1 : 1; b[3] = day || ''; rank(); return +i; } return -1; };
    return M;
  }
  root.TochiMachi = { LOTS: LOTS, FIRST: FIRST, SIGN: SIGN, KIND: KIND, BY: BY, SIZE: S, STEP: STEP, front: front, make: make, pile: pile, cells: cells, size: size, check: check, PLAN: PLAN, pickAsk: pickAsk }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiMachi;
})(typeof window !== 'undefined' ? window : globalThis);
