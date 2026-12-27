// きょうりゅうの島の問題（画面を知らない）。段 lv＝k はじめて（計算なし）／a〜d 1〜4年
(function (root) {
  'use strict';
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function fix(v) { return Math.round(v * 1000) / 1000; }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = r(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  var LV = ['k', 'a', 'b', 'c', 'd'];

  // ---- 化石パズル：切られた絵の石を 回して もどす。ふむと 右へ90度。link 1＝右どなりも いっしょに回る、2＝右と 手前も回る（かならず解ける：左上から順に決まる） ----
  //  絵＝1ます6つぶの ドット絵。w＝2 は 12×12、w＝3 は 18×18。. 地、# 骨、o 目や穴
  var PIC = { 2: [
    ['アンモナイト', '............', '...######...', '..#oooooo#..', '.#oo####oo#.', '.#o#oooo#o#.', '.#o#o##oo#o#', '.#o#oo#oo#o#', '.#oo###oo#o#', '..#ooooo#oo#', '...#####ooo#', '......#oooo#', '.......#####'],
    ['きょうりゅうの 足《あし》あと', '..##....##..', '.####..####.', '.####..####.', '.####..####.', '..###..###..', '#..##..##...', '##.######...', '####o#####..', '.##########.', '..#########.', '...#######..', '.....###....']
  ], 3: [
    ['ティラノサウルス', '..#...............', '.###.....#######..', '#####...##oo#####.', '..#.....##oo######', '..#.....##########', '.###....####......', '.......#########..', '#......####.......', '##....######......', '##...##o#o###.##..', '###.##o#o#####.#..', '.######o#o##......', '..####o#o###...#..', '...####.####...#.#', '.....##..###.#.#.#', '.....##...##.#.###', '....##....##.###..', '....####..####.#..'],
    ['トリケラトプス', '..................', '...........##.....', '..........####..#.', '...####..######.#.', '..######.##oo####.', '.#o#o#o##.#oo#####', '.#o#o#o##.########', '##o#o#o##.######.#', '##o#o#o##..#####..', '#.#o#o#######..#..', '#.########.....#..', '#.###..###........', '..##....##........', '..##....##........', '..##....##........', '..###...###.......', '..................', '######.######.####'],
    ['プテラノドン', '#................#', '##..............##', '###.....##.....###', '#o##...####...##o#', '#oo##..#oo#..##oo#', '#ooo##.#oo#.##ooo#', '#oooo########oooo#', '#ooooo##oo##ooooo#', '#ooooo#o##o#ooooo#', '.#oooo##oo##oooo#.', '..#ooo#o##o#ooo#..', '...##o##oo##o##...', '.....########.....', '......##..##......', '......#....#......', '.....##....##.....', '.....#......#.....', '....###....###....']
  ] };
  var KAS = { k: [2, 0], a: [3, 0], b: [3, 0], c: [3, 1], d: [3, 2] };
  function push(o, i) { var w = o.w, l = [i]; if (o.link && i % w < w - 1) l.push(i + 1); if (o.link > 1 && i + w < w * w) l.push(i + w); return l; }   // いっしょに回る石
  function turn(o, rot, i) { rot = rot.slice(); push(o, i).forEach(function (j) { rot[j] = (rot[j] + 1) % 4; }); return rot; }
  // のこりの ふむ回数（左上から順に決まる）
  function plan(o, rot) { rot = rot.slice(); var l = []; for (var i = 0; i < o.w * o.w; i++) while (rot[i]) { l.push(i); rot = turn(o, rot, i); } return l; }
  function kaseki(lv) { var q = KAS[lv], w = q[0], o = { w: w, link: q[1], pic: r(0, PIC[w].length - 1), rot: [] }, need = { k: [3, 5], a: [6, 10], b: [10, 16], c: [6, 11], d: [6, 11] }[lv]; for (;;) { var rot = [], i; for (i = 0; i < w * w; i++) rot.push(0); if (!o.link) rot = rot.map(function () { return r(0, 3); }); else for (i = 0; i < (lv === 'c' ? 5 : 6); i++) { var c = r(0, w * w - 1); for (var j = r(1, 3); j > 0; j--) rot = turn(o, rot, c); } var n = plan(o, rot).length; if (n >= need[0] && n <= need[1]) { o.rot = rot; o.n = n; return o; } } }

  // ---- 石の時計：石に とびのると 針が動く。3回。{ hand 'h' 短い針を動かす／'m' 長い針, h, m はじめの時刻, a こたえの石 0〜11, th, tm こたえの時刻, t 札の言葉 } ----
  function clock(h, m) { return (h % 12 || 12) + '時《じ》' + (m === 30 ? '30分《ぷん》' : m ? m + '分《' + (m % 10 ? 'ふん' : 'ぷん') + '》' : ''); }
  function tokei1(lv) {
    var h = r(1, 12), m, d; if (lv === 'k') { var a = r(0, 11); return { hand: 'h', h: 12, m: 0, a: a, th: a || 12, tm: 0, t: '' }; }
    if (lv === 'a') { var hf = Math.random() < 0.5; return { hand: 'h', h: h % 12 + 1, m: hf ? 30 : 0, a: h % 12, th: h, tm: hf ? 30 : 0, t: h + '時《じ》' + (hf ? '半《はん》' : '') }; }
    if (lv === 'b') { m = r(1, 11) * 5; return { hand: 'm', h: h, m: 0, a: m / 5, th: h, tm: m, t: clock(h, m) }; }
    for (;;) { m = r(0, 11) * 5; d = (lv === 'c' ? r(2, 7) : r(5, 11)) * 5; var back = lv === 'd' && Math.random() < 0.6, v = h * 60 + m + (back ? -d : d), hh = Math.floor((v + 720) / 60) % 12 || 12, mm = (v + 720) % 60; if (hh === h % 12 || hh === h && lv === 'd') continue; return { hand: 'm', h: h, m: m, a: mm / 5, th: hh, tm: mm, d: back ? -d : d, t: d + '分《' + (d % 10 ? 'ふん' : 'ぷん') + '》' + (back ? '前《まえ》' : '後《あと》') }; }
  }
  function tokei(lv) { var l = []; while (l.length < 3) { var q = tokei1(lv); if (l.some(function (o) { return o.a === q.a; }) || q.a === (q.hand === 'h' ? q.h % 12 : q.m / 5)) continue; l.push(q); } return { l: l }; }

  // ---- まねっこ ラプトル：こちらが 1ます動くと、となりの広場の恐竜も動く。mode same 同じ向き／mirror 左右が反対／turn 右へ90度。{ N, d 恐竜のます, g 巣, b 岩, n いちばん少ない歩数 } ----
  var DIR = { u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] }, N = 5, MANE = { k: ['same', 0, 3, 4], a: ['same', 4, 4, 6], b: ['mirror', 3, 4, 6], c: ['mirror', 6, 6, 9], d: ['turn', 5, 5, 8] };
  function map(mode, dx, dy) { return mode === 'mirror' ? [-dx, dy] : mode === 'turn' ? [-dy, dx] : [dx, dy]; }
  function hit(o, x, y) { return x < 0 || y < 0 || x >= N || y >= N || o.b.some(function (q) { return q[0] === x && q[1] === y; }); }
  function path(o, d) { var q = [[d[0], d[1], '']], seen = {}; seen[d] = 1; while (q.length) { var p = q.shift(); if (p[0] === o.g[0] && p[1] === o.g[1]) return p[2]; for (var k in DIR) { var x = p[0] + DIR[k][0], y = p[1] + DIR[k][1]; if (hit(o, x, y) || seen[[x, y]]) continue; seen[[x, y]] = 1; q.push([x, y, p[2] + k]); } } return null; }
  function mane(lv) { var q = MANE[lv]; for (;;) { var o = { mode: q[0], d: [r(0, 4), r(2, 4)], g: [r(0, 4), r(0, 2)], b: [] }; for (var i = 0; i < q[1]; i++) o.b.push([r(0, 4), r(0, 4)]); if (hit(o, o.d[0], o.d[1]) || hit(o, o.g[0], o.g[1]) || o.b.some(function (b, j) { return o.b.some(function (c, m) { return m < j && c + '' === b + ''; }); })) continue; var p = path(o, o.d); if (!p || p.length < q[2] || p.length > q[3]) continue; if (q[0] !== 'same' && !/[lr]/.test(p)) continue; o.n = p.length; return o; } }
  // 恐竜を k へ動かすには、こちらは どちらへ動くか
  function inv(mode, k) { for (var j in DIR) { var v = map(mode, DIR[j][0], DIR[j][1]); if (v[0] === DIR[k][0] && v[1] === DIR[k][1]) return j; } }

  // ---- たまごはこび：たまごの式と 同じ数の巣へ。{ nest [札], egg [札], to [たまご i の 巣] }。k は ●の数と 数字 ----
  var FR = [['1/2', 0.5], ['1/4', 0.25], ['3/4', 0.75], ['1/5', 0.2], ['2/5', 0.4], ['3/5', 0.6], ['4/5', 0.8], ['1/10', 0.1], ['3/10', 0.3], ['7/10', 0.7], ['9/10', 0.9]];
  function egg1(lv) { var a, b; if (lv === 'a') { if (Math.random() < 0.6) { a = r(2, 9); b = r(2, 9); return [a + '＋' + b, a + b]; } a = r(11, 18); b = r(2, 9); return [a + '−' + b, a - b]; } if (lv === 'b') { a = r(2, 9); b = r(3, 9); return [a + '×' + b, a * b]; } if (lv === 'c') { a = r(3, 9); b = r(3, 9); return [a * b + '÷' + a, b]; } return FR[r(0, FR.length - 1)]; }
  function tamago(lv) { var n = lv === 'k' ? 3 : lv === 'a' ? 3 : 4, l = [], v; if (lv === 'k') l = mix([1, 2, 3, 4, 5]).slice(0, 3).map(function (c) { return ['●●●●●'.slice(0, c), c]; }); else while (l.length < n) { v = egg1(lv); if (l.every(function (q) { return q[1] !== v[1]; })) l.push(v); } var nest = mix(l.map(function (q) { return q[1]; })); return { egg: l.map(function (q) { return q[0]; }), nest: nest, to: l.map(function (q) { return nest.indexOf(q[1]); }) }; }

  function make(lv, id) { return id === 'kaseki' ? kaseki(lv) : id === 'tokei' ? tokei(lv) : id === 'mane' ? mane(lv) : tamago(lv); }
  root.Shima3Core = { LV: LV, N: N, DIR: DIR, PIC: PIC, make: make, push: push, turn: turn, plan: plan, map: map, hit: hit, path: path, inv: inv, clock: clock, fix: fix };
})(typeof window === 'undefined' ? globalThis : window);
