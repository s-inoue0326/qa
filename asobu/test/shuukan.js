// しゅうかんの街（js/shu_machi.js・js/shuukan.js・../enkaku/shuukan.js）の計算。node asobu/test/shuukan.js
var M = require('../js/shu_machi.js'), S = require('../js/shuukan.js'), O = require('../../enkaku/shuukan.js'), fs = require('fs'), bad = 0;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var all = []; for (var i = 0; i < 400; i++) all.push(M.place(i).join()); is('土地は重ならない', new Set(all).size, 400); is('はじめの16こは 4×4 の中・土地の広がり方', [all.slice(0, 16).every(function (x) { return x.split(',').every(function (n) { return n < 4; }); }), M.size([]), M.size([[15]]), M.size([[16]]), M.size([[36]])], [true, 4, 4, 6, 8]);
is('場所は変わらない（変えると、前に建った物が動く）', all.slice(0, 6), ['0,0', '1,2', '3,1', '2,0', '2,1', '2,2']);
is('ブロックの数：1・4・9…49で止まる', [1, 2, 3, 6, 7, 8, 30].map(M.blocks), [1, 4, 9, 36, 49, 49, 49]); is('見え方は増えるだけ', [1, 0].every(function (f) { for (var r = 1, a = 0; r <= 7; r++) { var b = M.part(r, f); if (!(b > a) || b > 1) return false; a = b; } return a === 1; }), true);
is('建物の絵が全部ある', M.KIND.concat('ki').filter(function (k) { return !M.SP[k] || !fs.existsSync(__dirname + '/../img/shu/' + k + '.webp'); }), []);
var mine = [[0, 'eki', 7, 1, 'p1', 'me'], [3, '', 1, 0, '', 'me']]; is('前の日の街にもどして見せる', [S.rows(mine, 6), S.rows(mine, 7), S.rows(mine, 8)], [[[0, 'eki', 6, 1, '', 'me']], [[0, 'eki', 7, 1, 'p1', 'me'], [3, '', 0, 0, '', 'me']], [[0, 'eki', 7, 1, 'p1', 'me'], [3, '', 1, 0, '', 'me']]]);
is('見ていない日は、多くて3日分だけ動かす', [S.due(0, 1), S.due(5, 5), S.due(0, 20), S.due(9, 5)], [[1], [], [18, 19, 20], []]);
is('形のちがう返事は捨てる', [null, {}, { l: 1 }, { l: [], me: {} }, { l: [], me: { n: 'x' } }, { l: [], me: 5 }].map(S.safe), [null, null, null, null, null, null]);
is('足りない所は空で埋める', S.safe({ l: [null, [0, 'ie', 7, 1, '', 'me'], ['x']], me: { n: 3 }, dad: { y: 'ok' } }), { l: [[0, 'ie', 7, 1, '', 'me']], me: { n: 3, c: [], h: null, k: '', of: [] }, dad: { y: 'ok', d: [] } }); var good = { t: '2026-12-28', l: mine, me: { c: [['歯をみがく', '🪥']], h: ['歯をみがく', '🪥'], n: 8, k: '', q: 3, on: [], of: ['eki'] }, dad: null, cl: 0 }; is('正しい返事は変えない', S.safe(good), good);
is('絵と言葉', [O.ic('お風呂に入る'), O.ic('手を洗う'), O.ic('なにか'), O.clean(' <b>あ"い\n'), O.before('2027-01-01')], ['🛁', '🧼', '⭐', 'bあい', '2026-12-31']);
console.log('NG', bad); process.exit(bad ? 1 : 0);
