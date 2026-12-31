// 歩くマップとダンジョンの絵。Blender で作ったブロックの立体の部品（img/map/）を、マップの文字の表のとおりに並べる。作り方は README「立体のマップ」。
// 部品の表（json）は 名前→[左,上,幅,高さ,足もとの横,足もとの縦,（影は半分の大きさなので 2）]。px＝1マスの点の数
(function (root) {
  'use strict';
  var U = 16, UP = 4, SH = {}, now = null, mono = null;   // UP＝1つの物が上へ はみ出すマスの数（いちばん高い塔は別に見る）
  function rnd(s) { s = s >>> 0; for (var i = 0; i < 3; i++) s = (Math.imul(s ^ (s >>> 15), 1664525) + 1013904223) >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) / 16777216; }; }
  // 部品を読む。1度読んだ物は使い回す。景色の違う地方へ移ったら、前の地方の絵は手放す（古い iPad のメモリのため）
  function sheet(n, v) {
    return SH[n] || (SH[n] = Promise.all([fetch('img/map/' + n + '.json' + (v || '')).then(function (r) { if (!r.ok) throw new Error(n); return r.json(); }), new Promise(function (ok, ng) { var i = new Image(); i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(function () { ok(i); }, function () { ok(i); }); }; i.onerror = function () { ng(new Error('img ' + n)); }; i.src = 'img/map/' + n + '.webp' + (v || ''); })])
      .then(function (a) { return { n: n, s: a[0].s, px: a[0].px, img: a[1] }; }).catch(function (e) { delete SH[n]; throw e; }));
  }
  function again(n, v) { return sheet(n, v).catch(function () { return new Promise(function (ok) { setTimeout(ok, 900); }).then(function () { return sheet(n, v); }); }); }   // 電波が切れたときは、少し待ってもう1回
  function use(n, v, ex) { var E = ex || []; return Promise.all(E.map(function (k) { return again(k, v); })).then(function (l) { more.forEach(function (a) { if (E.indexOf(a.n) < 0) delete SH[a.n]; }); more = l; return use1(n, v); }); }   // ex＝その土地だけの大きい目印（ピラミッドなど）の部品
  var more = [];
  function use1(n, v) { return Promise.all([again('mono', v), again(n, v).catch(function (e) { if (now) return now; throw e; })]).then(function (a) { mono = a[0]; if (now && now.n !== n) delete SH[now.n]; now = a[1]; return now.n; }); }   // どうしても読めない景色は、前の景色のまま歩ける
  // 部品 k を、足もとが (x,y) に来るように描く。B＝1マスの大きさ
  function put(g, A, k, x, y, B, z) { if (A === now && !(A && A.s[k])) A = more.filter(function (a) { return a.s[k]; })[0] || mono; var q = A && A.s[k]; if (!q) return; var s = B / A.px * (q[6] || 1) * (z || 1); g.drawImage(A.img, q[0], q[1], q[2], q[3], x - q[4] * s, y - q[5] * s, q[2] * s, q[3] * s); }
  function tile(g, A, k, X, Y, W, H) { var q = A && A.s[k]; if (!q) return; g.drawImage(A.img, q[0] + q[4], q[1] + q[5], q[2] - 2 * q[4], q[3] - 2 * q[5], X, Y, W, H); }

  var FLAT = { g: '#8ccb68', p: '#ecd29c', s: '#d3ccbf', w: '#4fb0e6', b: '#c98f55' }, SOLID = 'T#', KIND = { ':': 'p', '=': 's', '~': 'w', '-': 'b' };
  function build(F) {
    var w = F.rows[0].length, h = F.rows.length, big = {}, memo = {};
    F.objects.concat((F.plots || []).map(function (p) { return { x: p[0], y: p[1], w: 2, h: 2 }; })).forEach(function (o) { for (var i = 0; i < o.w; i++) for (var j = 0; j < o.h; j++) big[(o.x + i) + ',' + (o.y + j)] = 1; });
    function at(x, y) { return F.rows[Math.max(0, Math.min(h - 1, y))][Math.max(0, Math.min(w - 1, x))]; }   // 地図の外は、はしのマスが続く
    function kind(x, y) { return KIND[at(x, y)] || 'g'; }
    function open(x, y) { return y < h && y >= 0 && x >= 0 && x < w && SOLID.indexOf(at(x, y)) < 0; }
    // 1マスに何を置くか。人が上を通る所では、人がかくれないように低い物にする
    function cell(x, y) {
      var key = x + ',' + y; if (memo[key]) return memo[key]; var c = at(x, y), k = kind(x, y), r = rnd(x * 7919 + y * 104729 + 11), m = 0, o = { k: k, over: [], tall: null }, up = 1, d, i, j;
      if (k !== 'g') { [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (d, i) { var n = kind(x + d[0], y + d[1]); if (k === 'b' ? n === 'w' : k === 'w' ? n === 'w' || n === 'b' : n !== 'g' && n !== 'w') m |= 1 << i; }); o.t = k + m + (m === 15 && k !== 'b' ? '_' + Math.floor(r() * 3) : ''); }
      else o.t = 'g' + Math.floor(r() * 6);
      if (big[key]) d = 0; else if (c === ',') o.over.push('y' + Math.floor(r() * 3)); else if (c === '*') o.over.push('f' + Math.floor(r() * 3)); else if (c === '.') { d = r(); if (d < 0.1) o.over.push('q1'); else if (d < 0.15) o.over.push('q0'); else if (d < 0.19) o.over.push('f' + Math.floor(r() * 3)); }
      if (c === 'o') o.tall = ['o', 0, 0.86, 1]; if (c === 'h') o.tall = ['u' + (y & 1), 0, 0.92, 0.95];   // h＝低い植えこみ（家族の街との境）
      if (c === 'T' || c === '#') while (up < 5 && !open(x, y - up)) up++;                                      // up＝上へ何マス目で歩ける所に出るか
      if (c === 'T') { if (up === 1 && !F.tall) o.tall = ['u' + (r() < 0.25 ? 1 : 0), r() * 0.12 - 0.06, 0.9, 1 + r() * 0.12]; else { var z = rnd(Math.floor(x / 3) * 31 + Math.floor(y / 3) * 57)(), t = r() < 0.55 ? Math.floor(z * 4) : Math.floor(r() * 4); if (t === 2 && r() < 0.6) t = 0; o.tall = ['t' + t, r() * 0.24 - 0.12, 0.82 + r() * 0.1, up === 2 ? 0.92 : 0.96 + r() * 0.26]; } }
      if (c === '#') { d = 9; for (j = -3; j <= 3; j++) for (i = -3; i <= 3; i++) if (open(x + i, y + j) || at(x + i, y + j) === 'T') d = Math.min(d, Math.max(Math.abs(i), Math.abs(j))); var l = Math.min(up - 1, d === 9 ? 3 : d, 3); if (l > 1 && r() < 0.3) l--; o.tall = ['r' + l + '_' + Math.floor(r() * 3), 0, 1, 1]; }
      if (o.tall) { o.tall[4] = false; for (j = -1; j <= 0; j++) for (i = 0; i <= 1; i++) if (SOLID.indexOf(at(x + i, y + j)) < 0) o.tall[4] = true; }   // 影は、すぐ右か上が開いている物だけ。森の中ほどの木の影が、離れた所に ぽつんと出ないように
      return (memo[key] = o);
    }
    var K = { house: function (o) { return 'house' + (o.x > (F.w0 || w) / 2 ? 1 : 0); } };
    function objs(y0, y1, f) { F.objects.forEach(function (o) { var b = o.y + o.h; if (b > y0 && b - 8 < y1) f(o, K[o.kind] ? K[o.kind](o) : o.kind, o.x + o.w / 2, b - 0.05); }); }
    var A = { U: U, w: w, h: h, cell: cell, get rev() { return F.town ? root.ShuMap.rev : 0; } };
    // 地面（x0〜x1、y0〜y1 のマス）を、左上のマスが (ox,oy)、何も書かなければ (0,0) に来るように描く
    A.floor = function (g, B, x0, y0, x1, y1, ox, oy) {
      var x, y, c, q; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.setTransform(1, 0, 0, 1, ox || 0, oy || 0);
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { c = cell(x, y); if (!now) { g.fillStyle = FLAT[c.k]; g.fillRect((x - x0) * B, (y - y0) * B, B, B); } else tile(g, now, c.t, (x - x0) * B, (y - y0) * B, B, B); }
      if (F.town) root.ShuMap.floor(F.town, g, B, x0, y0, x1, y1);   // 家族の街の道
      (F.plots || []).forEach(function (p) { if (p[0] + 2 >= x0 && p[0] <= x1 && p[1] + 2 >= y0 && p[1] <= y1) put(g, now, 'plot', (p[0] + 1 - x0) * B, (p[1] + 2 - y0) * B, B); });
      for (y = y0; y <= y1 + 1; y++) for (x = x0 - 1; x <= x1 + 1; x++) { c = cell(x, y); c.over.forEach(function (k) { put(g, now, k, (x + 0.5 - x0) * B, (y + 0.62 - y0) * B, B); }); }
      g.globalAlpha = 0.6; for (y = y0; y <= y1 + UP; y++) for (x = x0 - UP; x <= x1 + 1; x++) if ((q = cell(x, y).tall) && q[4]) put(g, now, q[0] + '~', (x + 0.5 + q[1] - x0) * B, (y + q[2] - y0) * B, B, q[3]);   // 影は右上へ のびる
      objs(y0 - 1, y1 + 8, function (o, k, X, Y) { put(g, now, k + '~', (X - x0) * B, (Y - y0) * B, B); if (o.flat) { g.globalAlpha = 1; put(g, now, k, (X - x0) * B, (Y - y0) * B, B); g.globalAlpha = 0.6; } }); if (F.town) root.ShuMap.shade(F.town, g, B, x0, y0, x1, y1); g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
    };
    // y 行目に立つ物。画面の (ox,oy) が地図の左上
    A.row = function (g, B, y, x0, x1, ox, oy) {
      var x, q; if (!now) return; F.objects.forEach(function (o) { if (!o.flat && o.y + o.h - 1 === y) put(g, now, K[o.kind] ? K[o.kind](o) : o.kind, (o.x + o.w / 2) * B + ox, (o.y + o.h - 0.05) * B + oy, B); });
      for (x = x0 - 1; x <= x1 + 1; x++) if ((q = cell(x, y).tall)) { if (q[0][0] === 'r') { var s = now.s[q[0]], hh = s[5] * B / now.px; g.drawImage(now.img, s[0], s[1], s[2], s[3], Math.round(x * B + ox) - 0.5, (y + 1) * B + oy - hh, B + 1, s[3] * B / now.px); } else put(g, now, q[0], (x + 0.5 + q[1]) * B + ox, (y + q[2]) * B + oy, B, q[3]); }
    };
    return A;
  }
  // 小さな物（看板・宝箱・ワープ石・木の門・店など）。1枚の canvas にして返す。u＝1マスの点の数
  function prop(k, blocks) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), M = more.filter(function (a) { return a.s[k]; })[0] || mono, q = M && M.s[k];
    if (k === 'mats' && blocks) { c.width = 64; c.height = 56; g.fillStyle = 'rgba(20,40,20,.28)'; g.beginPath(); g.ellipse(32, 48, 26, 7, 0, 0, 7); g.fill(); blocks.forEach(function (b) { g.drawImage(b, 14, 12, 36, 36); }); c.u = 96; return c; }
    if (!q) { c.width = c.height = 16; c.u = 16; return c; }
    var w = Math.ceil(Math.max(q[4], q[2] - q[4])) * 2, dn = Math.max(0, Math.ceil(q[3] - q[5])), z = M.s[k + '~']; if (z) w = Math.max(w, Math.ceil(Math.max(z[4], z[2] - z[4])) * 4);
    c.width = w; c.height = Math.ceil(q[5]) + dn + 8; c.u = M.px; c.dn = dn + 8; g.imageSmoothingQuality = 'high'; put(g, M, k + '~', w / 2, Math.ceil(q[5]), M.px); put(g, M, k, w / 2, Math.ceil(q[5]), M.px); return c;
  }
  // ---- ダンジョンの1階ぶん。map の文字：# かべ、. へや、+ 通路、D しまった扉、O 開いた扉 ----
  // 正面の少し上から見た立体。ゆかは1マス 16×CH（奥行きをちぢめる）、かべの高さは UP（奥と横）か、人の手前に来る低いかべ（l で始まる部品）
  var CH = 13, UPW = 20, ana = null;
  function cave(map, fl) {
    var at = function (x, y) { return (map[y] || '')[x] || '#'; }, walk = function (x, y) { return '.+'.indexOf(at(x, y)) >= 0; }, n = (fl - 1) % 3 + 1, F = [], C = { CH: CH, UP: UPW, torch: F }, k = {};
    map.forEach(function (row, y) { for (var x = 0; x < row.length; x++) {
      var t = row[x], r = rnd(x * 733 + y * 2917 + fl * 97)(), key = x + ',' + y;
      if (walk(x, y)) k[key] = 'f' + n + '_' + (r < 0.1 ? 1 : r < 0.2 ? 2 : r < 0.6 ? 3 : 0);
      else if (t === 'D' || t === 'O') k[key] = t + n;
      else if (walk(x, y - 1) && !walk(x, y + 1)) k[key] = 'l' + n + '_' + Math.floor(r * 3);
      else if (at(x, y + 1) === '.' && (x * 7 + y * 5) % 4 === 0 && at(x - 1, y) === '#' && at(x + 1, y) === '#') { k[key] = 'T' + n; F.push([x, y]); }
      else k[key] = 'w' + n + '_' + (r < 0.45 || !walk(x, y + 1) && r < 0.5 ? 0 : r < 0.8 || !walk(x, y + 1) ? 1 : r < 0.92 ? 2 : 3);
    } });
    C.near = function (x, y) { for (var i = 0; i < 9; i++) if (walk(x - 1 + i % 3, y - 1 + Math.floor(i / 3))) return true; return false; };
    C.floor = function (g, x, y, X, Y, B, V) { if (!walk(x, y)) return; tile(g, ana, k[x + ',' + y], X, Y, B, V); g.fillStyle = 'rgba(20,10,30,.16)'; if (!walk(x, y - 1)) { g.fillRect(X, Y, B, V * 0.3); g.fillRect(X, Y, B, V * 0.14); } if (!walk(x - 1, y)) { g.fillRect(X, Y, B * 0.2, V); g.fillRect(X, Y, B * 0.09, V); } };
    C.wall = function (g, x, y, X, Y, B) { var n = k[x + ',' + y], q = n[0] === 'l' && ana && ana.s[n], z = 24; if (!q) return put(g, ana, n, X + B / 2, Y, B); var s = B / ana.px; g.drawImage(ana.img, q[0], q[1], q[2], q[3] - z, X + B / 2 - q[4] * s, Y - (q[5] - z) * s, q[2] * s, (q[3] - z) * s); };   // 手前の低いかべは、人の足が かくれないように もう少し低くする   // X＝左、Y＝足もとの線
    return C;
  }
  function useCave(v) { return Promise.all([again('mono', v), again('ana', v)]).then(function (a) { mono = a[0]; ana = a[1]; }); }
  root.FieldArt = { cave: cave, useCave: useCave, build: build, prop: prop, use: use, sheet: sheet, put: put, tile: tile, rnd: rnd, U: U, get now() { return now; } };
})(this);
