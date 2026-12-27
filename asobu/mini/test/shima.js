// 島の問題の点検：node asobu/mini/test/shima.js
require('../shima_core.js'); const C = globalThis.ShimaCore; let bad = 0; const ok = (n, v, m) => { if (!v) { bad++; console.log('だめ', n, m); } };
for (const lv of C.LV) {
  const ex = {}; for (let i = 0; i < 2000; i++) {
    for (const no of [0, 1]) { const o = C.span(lv, no), w = C.subsets(o.v, o.val); ok('橋の答え', w.length >= 1 && w.length <= 2, JSON.stringify(o)); ok('同じ板', new Set(o.v).size === o.v.length); ok('橋の長さ', o.len >= 3 && o.len <= 14); ok('渡れる', C.lay(o, w[0]).k === 'ok'); if (lv !== 'k') ok('1まいで渡れない', !o.v.includes(o.val), JSON.stringify(o)); ex['hashi' + no] = o.val + ' ← ' + o.v; }
    const s = C.stones(lv); ok('とび石', s.rows.every((r, k) => r.length === 3 && new Set(r).size === 3 && r.includes(s.seq[k]) && r.every(v => v > 0)), JSON.stringify(s)); ok('とどく石', s.rows.every((r, k) => !k || Math.abs(r.indexOf(s.seq[k]) - s.rows[k - 1].indexOf(s.seq[k - 1])) < 2)); ex.ishi = s.rule + ' ' + s.rows.map(r => r.join('/')).join(' ');
    const r = C.route(lv), p = C.short(r); ok('カメ', p && p.length === r.n && C.walk(r, p).ok, JSON.stringify(r)); ex.kame = p + ' 石' + r.b.length;
    const t = C.tiles(lv); ok('もよう', t.t.filter(Boolean).length === t.n && (t.mode === 'copy' || t.s + '' !== t.t + '')); ex.moyou = t.mode + ' ' + t.s.join('') + '→' + t.t.join('');
  }
  // でたらめに板を選ぶ子が 1回目で渡れる割合
  let hit = 0; const M = 4000; for (let i = 0; i < M; i++) { const o = C.span(lv, 1), put = []; for (;;) { const rest = o.v.map((_, j) => j).filter(j => !put.includes(j)); put.push(rest[Math.floor(Math.random() * rest.length)]); const q = C.lay(o, put).k; if (q === 'ok') { hit++; break; } if (q !== 'more') break; } }
  console.log(lv, ex, 'でたらめで橋', Math.round(hit / M * 100) + '%'); ok('でたらめ', hit / M < 0.4);
}
console.log(bad ? bad + '件だめ' : '全部よい'); process.exit(bad ? 1 : 0);
