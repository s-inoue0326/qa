// にっぽん アイランドの点検：node asobu/mini/test/nihon.js（47都道府県の名前・台の場所・歩いて行けるか・方角・お題の選び方）
const C = require('../nihon_core.js'), M = require('../nihon_map.js'), G = C.grid(M); let bad = 0; const ok = (n, v, m) => { if (!v && bad++ < 20) console.log('だめ', n, m == null ? '' : m); };
ok('47', C.P.length === 47 && M.at.length === 47 && M.c.length === 47); ok('名前が重ならない', new Set(C.P.map(p => p[0])).size === 47 && new Set(C.P.map(p => p[1])).size === 47);
ok('地方', C.R.length === 8 && C.R.flatMap(r => r.p).sort((a, b) => a - b).join() === [...Array(47)].map((_, i) => i + 1).join());
C.P.forEach((p, i) => { ok('読み', /^[ぁ-ん]+(とう|と|ふ|けん)$|^ほっかいどう$/.test(C.kana(i + 1)), C.kana(i + 1)); p.slice(0, 3).forEach(s => ok('ふりがな', !/[一-龥々《》]/.test(s.replace(/[一-龥々]+《[ぁ-ん]+》/g, '')), s)); ok('形', C.boxes(i + 1).every(b => b.length === 7 && b.slice(1).every(n => isFinite(n)) && Math.abs(b[1]) + b[4] / 2 <= 10.5 && b[2] >= 0), i + 1); });
// 地形：全部の県に ますがあり、台は自分の県の中、色は となりとちがう
const n = {}; for (let z = M.z0; z < M.z0 + M.h; z++) for (let x = M.x0; x < M.x0 + M.w; x++) { const k = G.get(x, z); if (!k) continue; n[k] = (n[k] || 0) + 1; ok('高さ', G.high(x, z) >= 2 && G.high(x, z) <= 13); [[1, 0], [0, 1]].forEach(d => { const q = G.get(x + d[0], z + d[1]); if (q && q !== k && q < 48 && k < 48) ok('となりと色がちがう', M.c[q - 1] !== M.c[k - 1], C.kanji(k) + C.kanji(q)); }); }
for (let k = 1; k < 48; k++) { ok('ます', n[k] > 8, C.kanji(k) + n[k]); ok('台', G.get(...M.at[k - 1]) === k, C.kanji(k)); }
// 歩いて行ける（1段まで、名物の立体は通れない）。沖縄だけは飛行機
const block = new Set(M.at.flatMap(a => [-1, 0, 1].flatMap(i => [-1, -2].map(j => [a[0] + i, a[1] + j] + '')))), seen = new Set([M.at[12] + '']), q = [M.at[12]];
while (q.length) { const c = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const e = [c[0] + d[0], c[1] + d[1]]; if (seen.has(e + '') || !G.get(...e) || block.has(e + '') || G.high(...e) - G.high(...c) > 1) return; seen.add(e + ''); q.push(e); }); }
for (let k = 1; k < 48; k++) ok('歩いて行ける', seen.has(M.at[k - 1] + '') === (k !== 47), C.kanji(k)); ok('飛行機', C.AIR.includes(47) && C.AIR.includes(1));
// 方角ときょり（本物の地図で分かっている組）
[[13, 27, '西'], [13, 1, '北'], [27, 30, '南西'], [40, 46, '南'], [13, 15, '北西'], [34, 32, '北'], [27, 13, '東'], [38, 44, '西']].forEach(([a, b, d]) => { const s = M.at[a - 1], t = M.at[b - 1], v = C.D8[C.dir(...s, ...t)].replace(/《.*》/, ''); ok('方角', v.includes(d) || d.includes(v), C.kanji(a) + '→' + C.kanji(b) + ' ' + v); });
[[13, 27, 400], [13, 1, 830], [27, 40, 480], [13, 46, 960]].forEach(([a, b, d]) => { const v = C.km(...M.at[a - 1], ...M.at[b - 1]); ok('きょり', Math.abs(v - d) <= d * 0.08 + 30, C.kanji(a) + '→' + C.kanji(b) + ' ' + v); });
for (const lv of 'kabcd') { const c = new Set(); for (let i = 0; i < 800; i++) { const l = C.make(lv); l.forEach(o => c.add(o.k)); ok('8つの地方', l.length === 8 && new Set(l.map(o => o.r)).size === 8 && l.every(o => C.region(o.k).id === o.r && o.k !== C.START)); ok('沖縄', !(lv === 'k' || lv === 'a') || l.every(o => o.k !== 47)); } console.log(lv, '出る県', c.size); }
console.log(bad ? bad + '件だめ' : '全部よい'); process.exit(bad ? 1 : 0);
