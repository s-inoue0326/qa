// おもいだし クイズ の点検：node asobu/mini/test/omoi.js
const O = require('../omoi.js'), N = require('../nihon_core.js'), S = require('../sekai_core.js'), K = require('../kusa_core.js'), H = require('../hosi_core.js'), MC = require('../machi_core.js'), KZ = require('../kazan_core.js'), M = require('../nihon_map.js'), M2 = require('../sekai_map.js');
let ng = 0, n = 0; const bad = (...a) => { ng++; if (ng < 20) console.log('NG', ...a); };
const kan = s => s.replace(/[一-龥々]+《[^》]*》/g, '');
function look(l, id, small, had) {
  const q = O.choose(l, small ? 2 : 3, had); if (q.length !== (small ? 2 : 3)) bad(id, '数', q.length); if (new Set(q.map(x => x.k)).size !== q.length) bad(id, '同じ問い', q.map(x => x.k));
  l.forEach(o => { n++; const c = O.four(o.a, o.w); if (c.length !== 4 || new Set(c).size !== c.length || !c.includes(o.a)) bad(id, o.k, '選ぶ物', c); if (!o.full || /undefined/.test(o.q + o.full)) bad(id, o.k, o.q, o.full); if (/[一-龥々]/.test(kan(o.q + o.full + o.a + o.w.join('')))) bad(id, o.k, '読みがなが無い', kan(o.q + o.full + c.join(''))); if (small && /[一-龥々]/.test(O.kana(o.q + o.full + c.join('')))) bad(id, o.k, '漢字が残る'); if (id !== 'kusa' && o.q.includes(o.a) && !/muki|ten/.test(o.k)) bad(id, o.k, '問いに答え', o.q); });
}
const at = m => k => (m.at || (m.NihonMap || m.SekaiMap).at)[k - 1], atN = at(M), atS = at(M2);
for (let i = 0; i < 600; i++) { const small = i % 3 === 0, hard = i % 3 === 1, lv = small ? 'k' : hard ? 'd' : 'b';
  const a = O.chizu(N.make(lv).map(o => o.k), N, { at: atN, small, hard }); look(a, 'nihon', small); look(a, 'nihon', small, O.choose(a, 1)); look(O.chizu(S.make(lv).map(o => o.k), S, { at: atS, wide: (M2.SekaiMap || M2).w, small, hard, flags: true, flat: '地図の 上で、'.replace('地図', '地図《ちず》').replace('上', '上《うえ》') }), 'sekai', small); look(O.kusa(K.make(lv).l.map(o => o.k), K), 'kusa', small); look(O.hosi(H.R.map(r => r[1][i % r[1].length]), H, { small }), 'hosi', small); look(O.machi(MC.make().l.map(o => o.k), MC, { small }), 'machi', small); look(KZ.quiz(KZ.ID, small), 'kazan', small); { const q = KZ.make(lv); q.seen[q.na.k] = q.seen.karu = 1; look(KZ.quiz(KZ.ID, small, q), 'kazan', small); if (!KZ.quiz(['fumoto', 'kuro', 'namae'], small, q).length) bad('kazan', '宝箱の問い'); } }
// 方角：代表の組を 地図の数字で確かめる
O.chizu([1, 2], N, { at: atN }).filter(o => o.g === 'muki').forEach(o => { if (!o.a.startsWith('南')) bad('北海道→青森', o.a); });
console.log(ng ? ng + 'こ NG' : '全部よい（' + n + '問）'); process.exit(ng ? 1 : 0);
