// こおりの島の問題の点検：node asobu/mini/test/shima2.js
require('../shima2_core.js'); const C = globalThis.Shima2Core; let bad = 0; const ok = (n, v, m) => { if (!v && bad++ < 9) console.log('だめ', n, m); };
for (const lv of C.LV) {
  const ex = {}, len = {}; let easy = 0; const M = 600;
  for (let i = 0; i < M; i++) {
    const o = C.make(lv, 'omori'); let s = 0, v = o.val; o.u.forEach(w => { while (C.fix(v - w) >= 0) { v = C.fix(v - w); s = C.fix(s + w); } }); ok('てんびん', s === o.val && o.n >= 3 && o.n <= 7 && C.tilt(o.val, s) === 0 && C.tilt(o.val, C.fix(s + o.u[o.u.length - 1])) > 0.2 && C.tilt(o.val, 0) === -1, JSON.stringify(o)); ex.omori = o.val + ' = ' + o.u + ' で' + o.n;
    const b = C.make(lv, 'suberi'), p = C.solve(b, b.s, C.N - 1); ok('すべり', p.length === b.n && C.safe(b), JSON.stringify(b)); let x = b.s, y = C.N - 1, g = false; for (const k of p) { const q = C.slide(b, x, y, k); x = q.x; y = q.y; g = q.goal; } ok('すべって着く', g); ex.suberi = p; len[b.n] = (len[b.n] || 0) + 1;
x = b.s; y = C.N - 1; g = false; for (let k = 1; k < C.many(b, lv) && !g;) { const q = C.slide(b, x, y, 'urdl'[Math.floor(Math.random() * 4)]); if (!q.path.length) continue; k++; x = q.x; y = q.y; g = q.goal; } if (g) easy++;   // 遊びと同じ数え方（動かない向きは 数えない）
    const t = C.make(lv, 'tumiki'); ok('つみき', t.h.reduce((a, c) => a + c) === t.n && t.t.length === t.w * t.w && Math.max(...t.t) <= t.max && (t.mode === 'copy' ? t.t + '' === t.h + '' : t.t + '' !== t.h + ''), JSON.stringify(t)); ex.tumiki = t.mode + ' ' + t.h.join('') + '→' + t.t.join('');
    const z = C.make(lv, 'suzu'); ok('すず', z.seq.length === z.len + 1 && z.seq.every((q, i) => q < z.n && q !== z.seq[i - 1]) && C.ans(z, 1).length === z.len + 1, JSON.stringify(z)); ex.suzu = z.seq.join('') + (z.back ? ' 反対' : '');
  }
  console.log(lv, ex, 'すべり回数', len, 'でたらめで まちがいなし', Math.round(easy / M * 100) + '%');
}
const T = C.twist([1, 2, 3, 4, 5, 6, 7, 8, 9], 3, 'turn') + ''; ok('右へ90度', T === '7,4,1,8,5,2,9,6,3', T);
console.log(bad ? bad + '件だめ' : '全部よい'); process.exit(bad ? 1 : 0);
