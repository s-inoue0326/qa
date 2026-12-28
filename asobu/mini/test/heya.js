// 家と洞窟・宝石・かじ屋の点検：地図の形、行ける所、材料が足りるか、もらい放題にならないか
require('../heya_core.js'); const C = globalThis.HeyaCore; let bad = 0; const ok = (n, v, m) => { if (!v) { bad++; console.log('だめ', n, m === undefined ? '' : m); } };
// 行ける所：1マス歩く（上りは2まで）、水や低い所を こえて 3マス先まで跳べる（まっすぐ）
function reach(id, hammer, from) {
  const m = C.ROOM[id].map, at = (x, z) => m[z] && m[z][x] || '#', S = C.find(id, from || 'S')[0], seen = new Set([S[0] + ',' + S[1]]), q = [[S[0], S[1]]]; const solid = c => c === '#' || 'bstkTO'.includes(c) || c === 'X' && !hammer;
  while (q.length) { const [x, z] = q.pop(), h = C.floor(at(x, z)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= 3; k++) { const u = x + a * k, v = z + b * k, c = at(u, v); if (solid(c)) break; const g = C.floor(c); if (g === 0) continue; if (g - h > 2) break; const key = u + ',' + v; if (!seen.has(key)) { seen.add(key); q.push([u, v]); } break; } }
  return seen;
}
for (const id in C.ROOM) {
  const R = C.ROOM[id], w = R.map[0].length; ok(id + ' 幅', R.map.every(s => s.length === w), R.map.map(s => s.length)); ok(id + ' 入口', C.find(id, 'S').length === 1 && C.find(id, 'E').length === 1); const E = C.find(id, 'E')[0], S = C.find(id, 'S')[0]; ok(id + ' 出口の位置', E[0] === S[0] && E[1] === S[1] + 1 && E[1] === R.map.length - 1);
  ok(id + ' 石の数', C.find(id, '*').length === R.gems.length, [C.find(id, '*').length, R.gems.length]); R.gems.forEach(g => ok(id + ' 石', C.GEM[g], g)); ok(id + ' ふち', R.map.every((s, z) => s[0] === '#' && s[w - 1] === '#' && (z || /^#+$/.test(s))));
  const a = reach(id, false), b = reach(id, true), all = (cs, set) => C.find(id, cs).filter(([x, z]) => !set.has(x + ',' + z)); ok(id + ' ハンマー無しで 石へ', !all('*', a).length, all('*', a)); ok(id + ' 行ける', !all('CPfgh', a).length, all('CPfgh', a));
  const near = (cs, set) => C.find(id, cs).filter(([x, z]) => ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => set.has((x + p) + ',' + (z + q)))); ok(id + ' たたける', !near('TO', a).length);
  if (R.rare) { ok(id + ' 岩のおく', all('RB', a).length === C.find(id, 'RB').length && !all('RB', b).length, [all('RB', a), all('RB', b)]); ok(id + ' 岩にさわれる', C.find(id, 'X').length === 1); ok(id + ' めずらしい石', C.GEM[R.rare].r); }
  // どこからでも 入口へ帰れる
  const stuck = [...b].filter(k => { const [x, z] = k.split(',').map(Number), m = C.ROOM[id].map, o = C.ROOM[id].map; const c = m[z][x]; C.ROOM[id].map = m.map((s, i) => i === z ? s.slice(0, x) + '@' + s.slice(x + 1) : s); const r = reach(id, true, '@'); C.ROOM[id].map = o; return !r.has(S[0] + ',' + S[1]); }); ok(id + ' 帰れる', !stuck.length, stuck.slice(0, 5));
  Object.keys(R.foe || {}).forEach(k => ok(id + ' 敵', C.find(id, k).length, k));
}
// 道具：その島の 家と洞窟を 1回まわれば 作れる（ハンマーが無くても 取れる分だけで）
[['hammer', 'shima'], ['lamp', 'shima2'], ['ken', 'shima3']].forEach(([t, s]) => { const d = C.fix(); [s + '_ie', s + '_ana'].forEach(r => C.ROOM[r].gems.forEach((g, i) => C.pick(d, 'x', r + i, g))); C.open(d, s + '_ie', C.ROOM[s + '_ie'].box); ok(t + ' が作れる', C.can(d, t), d.n); });
// もらい放題にならない
{ const d = C.fix(); let n = 0; for (let i = 0; i < 100; i++) if (C.pick(d, '2027-1-1', 'a0', 'kin')) n++; ok('同じ日は1回', n === 1 && d.n.kin === 1); ok('次の日は取れる', C.pick(d, '2027-1-2', 'a0', 'kin') && d.n.kin === 2); let m = 0; for (let i = 0; i < 50; i++) if (C.open(d, 'q', { ruby: 1 })) m++; ok('宝箱は1回', m === 1 && d.n.ruby === 1); ok('足りないと作れない', !C.make(d, 'hammer') && !d.tool.hammer); C.add(d, 'kokuyou', 3); C.add(d, 'kujaku', 2); ok('作ると減る', C.make(d, 'hammer') && d.n.kokuyou === 1 && d.n.kujaku === 0 && !C.make(d, 'hammer')); ok('記録の大きさ', JSON.stringify(d).length < 400); }
// 火の台：かならず ぜんぶ つけられる（16通り ためす）
for (const lv of 'kabcd') for (let i = 0; i < 400; i++) { const h = C.gen('shima2_ie', lv); let y = false; for (let b = 0; b < 16; b++) { let s = h.s; for (let k = 0; k < 4; k++) if (b >> k & 1) s = C.tap(s, k, h.nb); if (!s.includes(0)) y = true; } ok('火 ' + lv, y && h.s.includes(0), h); const o = C.gen('shima_ie', lv); ok('色 ' + lv, o.every((c, j) => c < 4 && c !== o[j - 1])); }
for (const g in C.GEM) { const t = C.GEM[g].t.replace(/《[^》]*》/g, ''); ok('豆知識の長さ ' + g, t.length < 60, t.length); }
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
