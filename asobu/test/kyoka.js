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
is('リモコンのOK（2回届いても1回）', [E.apply(s, 'aaaaaa1', { friend: 'c1' }, DD).ok, E.apply(s, 'aaaaaa1', { friend: 'c1' }, DD).again, s.mt.left, K.mati(s)], [1, 1, 1800, 0]);
give(s, 'x4', P(null), 600); is('付けない', [E.apply(s, 'aaaaaa2', { friend: 'v2' }, DD).ok, s.mt.left, K.mati(s)], [1, 1800, 0]);
give(s, 'x5', P(null), 600); is('今日は全部OK：預かった分も、その後の紙も', [E.apply(s, 'aaaaaa3', { friend: 'z2' }, DD).ok, s.mt.left, give(s, 'x6', P(null), 600), s.mt.left], [1, 2400, 600, 3000]);
// 親が見た後に解いた紙は、まとめて決めない
const jj = (s, v, D2) => E.apply(s, 'cc' + v + 'xxxx', { friend: v }, { C: { kyou: () => D2 || D } }).ok, W = s => Object.values(s.mt.w || {}).map(x => x.i), at2 = Date.parse(D + 'T12:00:00'), N0 = Date.now;
Date.now = () => at2; const held = () => { const s = S([reg(A, 'm')]); s.mt.left = 0; s.friend = 'p1'; s.friends = ['p1']; ['a0', 'a1', 'a2'].forEach(i => give(s, i, P(null), 600)); return s; };
s = held(); give(s, 'a1', P(null), 300); is('見た後に、同じ紙を直して ふえた分は待つ', [jj(s, 'c1'), s.mt.left, W(s)], [1, 1200, ['a2', 'a1']]); s = held(); is('昔の返事は当てない', [jj(s, 'c999'), jj(s, 'c300'), s.mt.left], [1, 1, 600]); s = held(); is('見ていた紙だけ付く', [jj(s, 'c1'), s.mt.left, W(s)], [1, 1200, ['a2']]); s = held(); is('見ていた紙だけ付けない', [jj(s, 'v1'), s.mt.left, W(s)], [1, 600, ['a2']]);
s = held(); Date.now = () => at2 + 864e5; give(s, 'a3', P(null), 600); s.mt.w || 0; is('次の日に届いた「今日は全部」は、押した日の分だけ', [jj(s, 'z2', '2027-01-03'), s.mt.left, W(s), s.mt.ka === undefined], [1, 1800, ['a3'], true]); Date.now = () => at2;
is('年をまたぐ', [['z365', '2027-01-01'], ['z1', '2027-12-31'], ['z367', D], ['z366', '2027-12-31']].map(x => { const s = { mt: { left: 0, g: {} } }; K.henji(s, x[0], x[1]); return s.mt.ka || ''; }), ['', '2028-01-01', '', '']); s = S([reg(A, 'm')]); s.mt.left = 0; s.friend = 'p1'; s.friends = ['p1']; for (let i = 0; i < 52; i++) give(s, 'n' + i, P(null), 600); is('51件 預けても、全部 付く', [K.mati(s), K.tukeru(s, D), s.mt.left], [51, 30600, 31200]); s = S([reg(A, 'm')]); s.mt.left = 0; s.friend = 'p1'; s.friends = ['p1']; for (let i = 0; i < 1001; i++) give(s, 'n' + i, P(null), 600); const w50 = K.mati(s); jj(s, 'c50'); is('1000件 預けても重ならない・c50 は50件だけ', [w50, K.mati(s), s.mt.left], [1000, 950, 600 + 30000]); for (let i = 0; i < 18; i++) jj(s, 'c' + K.ban(K.jun(s.mt)[49])); give(s, 'm1', P(null), 600); is('999番と1番をまたいでも、出ている紙だけ', [K.jun(s.mt).length, jj(s, 'v1'), K.jun(s.mt), s.mt.left], [51, 1, [1001], 600 + 950 * 600]); s.mt.left = 31200; { const s = S([reg(A, 'm')]); s.mt.left = 0; s.friend = 'p1'; s.friends = ['p1']; give(s, 'k', P(null, { kn: 1 }), 600); give(s, 'f', P(null), 600); s.mt.wn = 999; give(s, 'g', P(null), 600); is('待っている紙と同じ番号は飛ばす', K.jun(s.mt), [1, 1001]); jj(s, 'v1'); s.mt.wn = 1998; give(s, 'h', P(null), 600); is('決まったばかりの番号も、7日は使わない', K.jun(s.mt).pop(), 2001); const n0 = Date.now; Date.now = () => at2 + 8 * 864e5; s.mt.wn = 2997; give(s, 'h2', P(null), 600); is('7日たてば使う', K.jun(s.mt).pop(), 2998); Date.now = n0; }
  is('2回の読み取りでページがちがう・読めない時は通さない', [['21', '12'], ['12', '21'], ['21', '21'], ['21', '']].map(x => K.ok(S([reg(C, 'p', 15)]), P(C, { pgm: x[0], raw: { pg: x[1] } }), D)), [false, false, true, false]); s.mt.wn = 941; s.mt.w = { 941: { i: 'q', s: 600, a: at2 } }; is('一回りした昔の返事は当てない', [jj(s, 'c1'), s.mt.left, K.mati(s)], [1, 31200, 1]); is('番号', [K.ban(1), K.ban(999), K.ban(1000)], [1, 999, 1]);
s = { mt: { left: 0, g: {} } }; is('見くらべられなかった紙は、登録の無い子でも預かる', [give(s, 'k1', P(null, { kn: 1 }), 600), s.mt.left, s.mt.w[1].k, give(s, 'k2', P(null), 600)], [0, 0, 1, 600]); K.henji(s, 'z2', D); is('見くらべられなかった紙は、「今日は全部OK」でも待つ。番号のOKなら付く', [K.mati(s), give(s, 'k3', P(null, { kn: 1 }), 600), K.mati(s), K.henji(s, 'c2', D), K.mati(s)], [1, 0, 2, true, 0]); Date.now = N0;
is('ほかの形は通さない', ['j13', 'c0', 'v01', 'z', 'j0', 'j99'].map(v => E.apply(s, 'bbbbb' + v, { friend: v }, DD).ok || 0), [0, 0, 0, 0, 0, 0]);
console.log(ng ? 'NG ' + ng : '全部 ok'); process.exitCode = ng ? 1 : 0;
