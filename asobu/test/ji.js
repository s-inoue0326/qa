// node asobu/test/ji.js … くずれた所の見分け（Kanji.look）を、わざと1か所だけ くずした字で確かめる
const fs = require('fs'), K = require('../js/kanji.js'), G = require('../js/engine.js'), r = G.rng(9), P = __dirname + '/../data/';
const all = Object.values(K.load(JSON.parse(fs.readFileSync(P + 'kanji.json', 'utf8')))), n = () => (r() + r() + r() - 1.5) * 1.3;
const len = l => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), mid = l => [0, 1].map(j => l.reduce((s, p) => s + p[j], 0) / l.length);
const hand = ss => ss.map(l => { const a = n() * 1.5, b = n() * 1.5; return l.map(p => [p[0] + a + n() * 0.4, p[1] + b + n() * 0.4]); });   // ふつうの手のゆれ
const at = (l, f) => { const c = mid(l); return l.map(p => { const q = f(p[0] - c[0], p[1] - c[1]); return [q[0] + c[0], q[1] + c[1]]; }); };
let bad = 0;
function row(name, want, f, min, exact) {
  let t = 0, ok = 0, same = 0; const cnt = {}; for (const x of all) { if (x.s.length < 2) continue; let i = Math.floor(r() * x.s.length); if (len(x.s[i]) < 30) i = x.s.reduce((b, l, j) => len(l) > len(x.s[b]) ? j : b, 0); const s = f(hand(x.s), i); if (!s) continue; const q = K.look(x.s, s); t++; cnt[q ? q.t : "無し"] = (cnt[q ? q.t : "無し"] || 0) + 1; if (want === null ? !q : q && want.includes(q.t)) ok++; if (q && q.i === i) same++; }
  console.log(name, '見分け', (ok / t * 100).toFixed(0) + '%', exact ? '線も合った ' + (same / t * 100).toFixed(0) + '%' : '', t, JSON.stringify(cnt)); if (ok / t < min || exact && same / t < exact) bad++;
}
const one = g => (s, i) => s.map((l, j) => j === i ? g(l) : l);
row('きれいな字（何も言わない）', null, s => s, 0.9);
row('1画たりない', ['less'], (s, i) => s.filter((_, j) => j !== i), 0.99, 0.7);
row('1画おおい', ['more'], s => s.concat([[[20, 20], [40, 40]]]), 0.99);
row('小さい', ['small'], s => s.map(l => l.map(p => [30 + p[0] * 0.3, 30 + p[1] * 0.3])), 0.99);
row('1画が短い', ['short', 'pos'], one(l => at(l, (x, y) => [x * 0.45, y * 0.45])), 0.6, 0.6);
row('1画の場所がずれた', ['pos'], one(l => { const v = mid(l)[0] > 54 ? -17 : 17; return l.map(p => [p[0] + v, p[1]]); }), 0.6, 0.6);
row('1画がかたむいた', ['tilt'], one(l => at(l, (x, y) => [x * 0.77 - y * 0.64, x * 0.64 + y * 0.77])), 0.6, 0.6);
const ink = hand(all[5].s), back = K.pack(ink).map(K.unpack); if (K.judge(all[5].s, back).g === 'miss' || back.length !== ink.length) { bad++; console.log('NG 線の記録'); }
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
