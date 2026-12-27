// せかい アイランドの点検：node asobu/mini/test/sekai.js（国の名前・台の場所・歩いて行けるか・方角・本物のきょり・お題の選び方）
const C = require('../sekai_core.js'), M = require('../sekai_map.js'), G = C.grid(M); let bad = 0; const ok = (n, v, m) => { if (!v && bad++ < 20) console.log('だめ', n, m == null ? '' : m); };
ok('40', C.P.length === 40 && M.at.length === 40 && M.c.length === 40); ok('名前が重ならない', new Set(C.P.map(p => p[0])).size === 40 && new Set(C.P.map(p => p[1])).size === 40);
ok('まとまり', C.R.length === 8 && C.R.flatMap(r => r.p).sort((a, b) => a - b).join() === [...Array(40)].map((_, i) => i + 1).join());
C.P.forEach((p, i) => { ok('読み', /^[ぁ-んァ-ヶー]+$/.test(C.kana(i + 1)), C.kana(i + 1)); p.slice(0, 3).forEach(s => ok('ふりがな', !/[一-龥々《》]/.test(s.replace(/[一-龥々]+《[ぁ-ん]+》/g, '')), s)); ok('形', C.boxes(i + 1).every(b => b.length === 7 && b.slice(1).every(n => isFinite(n)) && Math.abs(b[1]) + b[4] / 2 <= 10.5 && b[2] >= 0), i + 1); });
// 台は自分の国の中、国の色は となりとちがう
const n = {}; for (let z = M.z0; z < M.z0 + M.h; z++) for (let x = M.x0; x < M.x0 + M.w; x++) { const k = G.get(x, z); if (!k) continue; n[k] = 1; ok('高さ', G.high(x, z) >= 2 && G.high(x, z) <= 13); [[1, 0], [0, 1]].forEach(d => { const q = G.get(x + d[0], z + d[1]); if (q && q !== k && q < 37 && k < 37) ok('となりと同じ色', M.c[q - 1] !== M.c[k - 1], C.kanji(k) + ' ' + C.kanji(q)); }); ok('名前の無い所', k <= 40 || C.LAND[k] || k === C.BR, k); }
M.at.forEach((a, i) => { ok('ますがある', n[i + 1], i + 1); ok('台', G.get(a[0], a[1]) === i + 1, C.kanji(i + 1)); ok('名物の下が陸', G.get(a[0], a[1] - 1), C.kanji(i + 1)); M.at.forEach((b, j) => { if (j > i) ok('台が近すぎる', Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) >= 3, C.kanji(i + 1) + ' ' + C.kanji(j + 1)); }); });
// 歩いて行ける（1段まで、名物の立体は通れない）。南極だけは飛行機
const block = new Set(M.at.flatMap(a => [-1, 0, 1].flatMap(i => [-1, -2].map(j => [a[0] + i, a[1] + j] + '')))), seen = new Set([M.at[0] + '']), q = [M.at[0]];
while (q.length) { const c = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const e = [c[0] + d[0], c[1] + d[1]]; if (seen.has(e + '') || !G.get(...e) || block.has(e + '') || G.high(...e) - G.high(...c) > 1) return; seen.add(e + ''); q.push(e); }); }
for (let k = 1; k <= 40; k++) ok('歩いて行ける', seen.has(M.at[k - 1] + '') || k === 37, C.kanji(k)); ok('飛行機', C.AIR.includes(37) && C.AIR.includes(C.START));
// 台どうしの方角が、首都の位置（同じ平らな地図の上）と 1つ分（45度）より ずれていない
const pos = k => { const p = C.P[k - 1]; return [((p[5] < -26 ? p[5] + 360 : p[5]) - 139) / 1.5, (36 - p[4]) / 1.5]; }; let far = []; for (let a = 1; a < 41; a++) for (let b = 1; b < 41; b++) if (a !== b) { const s = M.at[a - 1], t = M.at[b - 1], u = pos(a), v = pos(b), r = Math.abs(((Math.atan2(t[0] - s[0], s[1] - t[1]) - Math.atan2(v[0] - u[0], u[1] - v[1])) * 180 / Math.PI + 540) % 360 - 180); if (r > 25) far.push(C.kanji(a) + '→' + C.kanji(b) + ' ' + Math.round(r)); ok('方角', r < 45, far[far.length - 1]); }
console.log('25度より ずれる組', far.length, far.slice(0, 12).join('、'));
[[1, 2, 2100], [1, 26, 10900], [1, 14, 9560], [1, 34, 7950], [1, 29, 17700], [15, 16, 880], [26, 27, 730]].forEach(([a, b, d]) => { const v = C.km(a, b); ok('きょり', Math.abs(v - d) <= 300, C.kanji(a) + '→' + C.kanji(b) + ' ' + v); });
for (const lv of 'kabcd') { const c = new Set(); for (let i = 0; i < 800; i++) { const l = C.make(lv); l.forEach(o => c.add(o.k)); ok('8つ', l.length === 8 && new Set(l.map(o => o.r)).size === 8 && l.every(o => C.region(o.k).id === o.r && o.k !== C.START)); } ok('ぜんぶ出る', c.size === 39, c.size); }
console.log(bad ? bad + '件だめ' : '全部よい'); process.exit(bad ? 1 : 0);
