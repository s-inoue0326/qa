// きょうりゅうの島の問題の点検：node asobu/mini/test/shima3.js
require('../shima3_core.js'); const C = globalThis.Shima3Core; let bad = 0; const ok = (n, v, m) => { if (!v && bad++ < 9) console.log('だめ', n, m); };
// 化石の絵：大きさ・どの石も 回すと ちがって見える（向きが1つに決まる）
for (const w of [2, 3]) for (const P of C.PIC[w]) { const l = P.slice(1), S = w * 6; ok('絵の大きさ', l.length === S && l.every(s => s.length === S), P[0] + ' ' + l.map(s => s.length)); for (let i = 0; i < w * w; i++) { const t = []; for (let y = 0; y < 6; y++) t.push(l[Math.floor(i / w) * 6 + y].substr(i % w * 6, 6)); let q = t; for (let k = 1; k < 4; k++) { q = q.map((_, y) => q.map((__, x) => q[5 - x][y]).join('')); let d = 0; q.forEach((s, y) => [...s].forEach((c, x) => { if (c !== t[y][x]) d++; })); ok('向きが分かる', d >= 6, P[0] + ' ' + i + ' ' + k * 90 + '度で ちがい' + d + '\n' + t.join('\n')); } } }
for (const lv of C.LV) {
  const ex = {};
  for (let i = 0; i < 500; i++) {
    const o = C.make(lv, 'kaseki'); let rot = o.rot; C.plan(o, rot).forEach(j => { rot = C.turn(o, rot, j); }); ok('化石', rot.every(v => !v) && o.rot.some(v => v), JSON.stringify(o)); ex.kaseki = C.PIC[o.w][o.pic][0] + ' ' + o.rot.join('') + ' ' + o.n + '回';
    const t = C.make(lv, 'tokei'); ok('時計', t.l.length === 3 && t.l.every(q => { const v = q.d == null ? null : ((q.h % 12 * 60 + q.m + q.d + 720) % 720); return q.a >= 0 && q.a < 12 && q.a % 1 === 0 && (q.hand === 'h' ? q.a === q.th % 12 : q.a === q.tm / 5) && (v == null || v === q.th % 12 * 60 + q.tm); }), JSON.stringify(t)); ex.tokei = t.l.map(q => (q.d ? q.h + ':' + q.m + ' ' : '') + q.t.replace(/《.*?》/g, '') + '→' + q.th + ':' + q.tm).join(' ');
    const m = C.make(lv, 'mane'); let [x, y] = m.d; const p = C.path(m, m.d); for (const k of p) { const j = C.inv(m.mode, k), v = C.map(m.mode, ...C.DIR[j]); x += v[0]; y += v[1]; ok('岩', !C.hit(m, x, y), JSON.stringify(m)); } ok('まねっこ', x === m.g[0] && y === m.g[1] && p.length === m.n, JSON.stringify(m)); ex.mane = m.mode + ' ' + p;
    const e = C.make(lv, 'tamago'); ok('たまご', new Set(e.nest).size === e.nest.length && new Set(e.to).size === e.to.length && e.to.every((n, j) => { if (lv === 'k') return e.egg[j].length === e.nest[n]; const s = String(e.egg[j]).replace('＋', '+').replace('−', '-').replace('×', '*').replace('÷', '/'); return C.fix(eval(s)) === e.nest[n]; }), JSON.stringify(e)); ex.tamago = e.egg.join(' ') + ' → ' + e.nest.join(' ');
  }
  console.log(lv, ex);
}
console.log(bad ? bad + '件だめ' : '全部よい'); process.exit(bad ? 1 : 0);
