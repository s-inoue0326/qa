// しゅうかんの街（js/shu_machi.js・js/shuukan.js・../enkaku/shuukan.js）の計算。node asobu/test/shuukan.js
var M = require('../js/shu_machi.js'), S = require('../js/shuukan.js'), O = require('../../enkaku/shuukan.js'), fs = require('fs'), bad = 0;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var all = []; for (var i = 0; i < 400; i++) all.push(M.place(i).join()); is('土地は重ならない', new Set(all).size, 400); is('はじめの16こは 4×4 の中・土地の広がり方', [all.slice(0, 16).every(function (x) { return x.split(',').every(function (n) { return n < 4; }); }), M.size([]), M.size([[15]]), M.size([[16]]), M.size([[36]])], [true, 4, 4, 6, 8]);
is('場所は変わらない（変えると、前に建った物が動く）', all.slice(0, 6), ['0,0', '1,2', '3,1', '2,0', '2,1', '2,2']);
is('ブロックの数：1・4・9…49で止まる', [1, 2, 3, 6, 7, 8, 30].map(M.blocks), [1, 4, 9, 36, 49, 49, 49]); is('見え方は増えるだけ', [1, 0].every(function (f) { for (var r = 1, a = 0; r <= 7; r++) { var b = M.part(r, f); if (!(b > a) || b > 1) return false; a = b; } return a === 1; }), true);
is('建物の絵が全部ある', M.KIND.concat('ki').filter(function (k) { return !M.SP[k] || !fs.existsSync(__dirname + '/../img/shu/' + k + '.webp'); }), []);
is('形のちがう返事は捨てる', [null, {}, { l: 1 }, { l: [], me: {} }, { l: [], me: { n: 'x' } }, { l: [], me: 5 }].map(S.safe), [null, null, null, null, null, null]);
var G = { t: '2026-12-28', l: [[0, 'ie', 7, 1, '', 'x'], [1, 'mise', 2, 0, '', 'fam']], me: { c: [['歯をみがく', '🪥']], h: ['歯をみがく', '🪥'], n: 8, w: 3, st: ['', 'o'] }, dad: null, fam: { k: 'mise', p: 0.3, n: 1 }, row: [{ i: 'x', h: '🪥', s: 'o', y: 1, w: 3, g: 3, a: 0, f: 'p1' }], in: [[1, 'x', 'i']], out: ['x'] }, good = S.safe(G);
is('正しい返事は変えない', [good.l, good.row, good.fam, good.in, good.out, good.me.w, good.me.st], [G.l, G.row, G.fam, G.in, G.out, 3, ['', 'o']]);
var Z = S.safe({ l: [null, ['x']], me: { n: 3 }, dad: { y: 'ok' }, row: [null, 5, { h: 1 }], fam: { k: 1 }, in: [[1, 'x', 'nazo'], 3] }); is('足りない所は空で埋める・前の中継なら列は空', [Z.l, Z.row, Z.fam, Z.in, Z.out, Z.me.c, Z.me.h, Z.me.w, Z.dad.d], [[], [], null, [], [], [], null, null, []]);
is('印：できた・いっしょに・休み・これから・付けていない', [['o', 0, 0], ['o', 1, 3], ['o', 1, 1], ['t', 1, 2], ['r', 1, 3], ['m', 1, 2], ['m', 0, 0], ['m', 0, null], ['', 0, 3]].map(function (x) { return S.look({ h: 'H', s: x[0], y: x[1], w: x[2] }); }), [['', 'H', '✓', '☀️'], ['', 'H', '✓', '🌙'], ['', 'H', '✓', 'きのう'], ['', 'H', '🤝', '🌙'], ['z', '⛱️', '', '🌙'], ['no', 'H', '', '🌙🍚'], ['no', 'H', '', '🌅'], ['no', 'H', '', 'これから'], ['q', '？', '', '🛏️']]);
is('呼び方は学年・年だけ', [{ i: 'dad' }, { i: 'x', g: 3 }, { i: 'x', a: 5 }, { i: 'x' }].map(S.lab), ['おとうさん', '3ねん', '5さい', 'かぞく']);
is('絵と言葉', [O.ic('お風呂に入る'), O.ic('手を洗う'), O.ic('なにか'), O.clean(' <b>あ"い\n'), O.before('2027-01-01')], ['🛁', '🧼', '⭐', 'bあい', '2026-12-31']);
console.log('NG', bad); process.exit(bad ? 1 : 0);
