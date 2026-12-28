// かざん アイランドの点検：node asobu/mini/test/kazan.js（ふりがな・お題・黒い岩の道・クイズ）
const C = require('../kazan_core.js'); let bad = 0; const ok = (n, v, m) => { if (!v && bad++ < 20) console.log('だめ', n, m == null ? '' : m); }, bare = s => s.replace(/<[^>]*>/g, '').replace(/[一-龥々]+《[ぁ-んー]+》/g, ''), fu = s => ok('ふりがな', s && !/[一-龥々《》]|undefined/.test(bare(s)), s), kj = s => s.replace(/《[^》]*》/g, '');
ok('8つ', C.ID.length === 8 && Object.keys(C.PUZ).every(k => C.ID.includes(k)));
[C.NA, C.RO].forEach(T => { ok('4つ', Object.keys(T).length === 4); Object.keys(T).forEach(k => { T[k].slice(0, 4).forEach(fu); ok('小さい子の文は かな', !/[一-龥]/.test(T[k][3]) && T[k][3].length < 28, T[k][3]); ok('問いに 答えの名前', !kj(T[k][1]).includes(kj(T[k][0])), k); }); }); ok('うくのは 1つ', Object.values(C.RO).filter(r => r[4]).length === 1);
Object.values(C.GOT).forEach(fu); Object.keys(C.GOT).forEach(k => ok('小さい子の文', C.GOTK[k] && !/[一-龥]/.test(C.GOTK[k]) && C.GOTK[k].length < 28, k)); C.JU.forEach(j => { fu(j[0]); ok('かな', !/[一-龥]/.test(j[1])); });
for (const lv of 'kabcd') for (let i = 0; i < 2000; i++) {
  const q = C.make(lv), kid = lv === 'k' || lv === 'a'; ok('4列4段', q.kuro.length === 4 && q.kuro.every(r => r.length && r.length < 4 && r.every(c => c >= 0 && c < 4))); q.kuro.forEach((r, i) => i && ok('道が つづく', r.some(c => q.kuro[i - 1].some(d => Math.abs(c - d) < 2)), JSON.stringify(q.kuro)));
  ok('まぜる', q.na.o.slice().sort().join() === Object.keys(C.NA).sort().join() && q.ka.o.slice().sort().join() === Object.keys(C.RO).sort().join() && q.ju.o.slice().sort().join() === '0,1,2,3');
  if (i < 40) C.ID.forEach(id => [0, 1].forEach(s => [0, 1, 2, 3].forEach(n => { q.ju.n = n; const l = C.lead(id, q, s, kid); l.forEach(fu); if (kid) ok('かな', !/[一-龥]/.test(l.join('')), l); if (!kid && id === 'namae') ok('答えを 言う', !kj(l.join('')).includes(kj(C.NA[q.na.k][0]))); })));
}
console.log(bad ? bad + '件だめ' : '全部よい'); process.exit(bad ? 1 : 0);
