// 本の登録と、紙の時間の許可（kyoka.js）：node asobu/test/kyoka.js
const K = require('../js/kyoka.js'), E = require('../js/enkaku.js'); let ng = 0; const is = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { ng++; console.log('NG', t, x, '≠', y); } else console.log('ok', t); };
const B = (i, t) => ({ id: 'b0000000' + i, t }), A = B(1, '算数ドリル'), C = B(2, '漢字ドリル'), D = '2027-01-02', P = (b, x) => Object.assign({ bk: b, raw: {} }, x), at = 1798765144131;
const reg = (b, m, n, t, g) => K.read({ bk: b, g: g || 2, t: K.dai(m, n, t || at) }), S = l => { const s = { mt: { left: 600, top: 600, g: {} } }; K.take(s, l, 2); return s; };
is('題の長さは24字まで', K.dai('p', 999, at).length <= 24, true);
is('登録が無い子は、今までどおり通す', K.ok({ mt: {} }, P(null), D), true);
let s = S([reg(A, 'm'), reg(C, 'p', 12), reg(B(3, '古い本'), 'o'), reg(B(4, '上の子の本'), 'm', 0, at, 3)]);
is('ほかの学年の登録は入らない', Object.keys(s.kh).length, 3);
is('まだの本は通す', K.ok(s, P(A), D), true); is('iPadで先に撮った同じ名前の本も通す', K.ok(s, P(B(9, '算数 ドリル')), D), true);
is('途中の本：前のページ・ちょうど・次・ページ不明', ['5', '12', '13', ''].map(g => K.ok(s, P(C, { raw: { pg: g } }), D)), [false, false, true, false]);
is('終わった本・登録なしの本・本なしは通さない', [B(3, '古い本'), B(8, 'ちがう本'), null].map(b => K.ok(s, P(b), D)), [false, false, false]);
is('選んだ本と中身の本がちがう', K.ok(s, P(A, { raw: { bk: C.id } }), D), false); is('大人が通した紙', K.ok(s, P(null, { pass: 1 }), D), true); is('5歳は対象にしない', K.ok({ small: { age: 5 }, kh: s.kh, mt: {} }, P(null), D), true);
is('古い登録で上書きしない', [K.take(s, [reg(A, 'o', 0, at - 5)], 2), K.take(s, [reg(A, 'o', 0, at + 5)], 2), s.kh[A.id].m], [0, 1, 'o']);
// 時間：1日に1面分はすぐ、残りは預かる
const give = (s, id, p, n) => { s.mt.left += n; s.mt.top = s.mt.left; return K.azu(s, id, p, n, D); }; s = S([reg(A, 'm')]); s.mt.left = 0;
is('登録なし1枚目はすぐ・同じ紙を直した分も・2枚目は預かる・まだの本はすぐ', [give(s, 'x1', P(null), 300), give(s, 'x1', P(null), 300), give(s, 'x2', P(null), 600), give(s, 'x3', P(A), 600), s.mt.left, K.mati(s)], [300, 300, 0, 600, 1200, 1]);
give(s, 'x2', P(null), 0); const DD = { C: { kyou: () => D } }; s.friend = 'p1'; s.friends = ['p1'];
is('リモコンのOK（2回届いても1回）', [E.apply(s, 'aaaaaa1', { friend: 'j0' }, DD).ok, E.apply(s, 'aaaaaa1', { friend: 'j0' }, DD).again, s.mt.left, K.mati(s)], [1, 1, 1800, 0]);
give(s, 'x4', P(null), 600); is('付けない', [E.apply(s, 'aaaaaa2', { friend: 'j99' }, DD).ok, s.mt.left, K.mati(s)], [1, 1800, 0]);
give(s, 'x5', P(null), 600); is('今日は全部OK：預かった分も、その後の紙も', [E.apply(s, 'aaaaaa3', { friend: 'j50' }, DD).ok, s.mt.left, give(s, 'x6', P(null), 600), s.mt.left], [1, 2400, 600, 3000]);
is('ほかの j は通さない', ['j13', 'j98', 'j00'].map(v => E.apply(s, 'bbbbb' + v, { friend: v }, DD).ok || 0), [0, 0, 0]);
console.log(ng ? 'NG ' + ng : '全部 ok'); process.exitCode = ng ? 1 : 0;
