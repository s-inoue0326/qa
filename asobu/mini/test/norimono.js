// 新幹線の点検：node asobu/mini/test/norimono.js（駅の県・線路のつながり・台や名物に ぶつからないか・坂）
const C = require('../nihon_core.js'), M = require('../nihon_map.js'), S = require('../nihon_sen.js'), G = C.grid(M), N = require('../norimono.js'); let bad = 0; const ok = (n, v, m) => { if (!v && bad++ < 20) console.log('だめ', n, m == null ? '' : m); };
const ek = Object.keys(C.EKI).map(Number), nai = [...Array(47)].map((_, i) => i + 1).filter(k => !C.EKI[k]).map(k => C.kanji(k).slice(0, -1)).sort().join();
ok('駅のない15県', nai === ['茨城', '千葉', '山梨', '三重', '奈良', '和歌山', '鳥取', '島根', '徳島', '香川', '愛媛', '高知', '大分', '宮崎', '沖縄'].sort().join(), nai); ek.forEach(k => ok('ふりがな', /^[一-龥]+《[ぁ-ん]+》$/.test(C.EKI[k]), C.EKI[k]));
const nb = {}, st = {}; Object.keys(S).forEach(key => {
  const [a, b] = key.split('-').map(Number), l = S[key].split(',').map(s => s.split(' ').map(Number)); (nb[a] = nb[a] || []).push(b); (nb[b] = nb[b] || []).push(a); ok('駅のある県どうし', C.EKI[a] && C.EKI[b], key);
  [[a, l[0]], [b, l[l.length - 1]]].forEach(([k, p]) => { ok('駅は 自分の県の中', G.get(Math.floor(p[0]), Math.floor(p[1])) === k, C.kanji(k)); const q = JSON.stringify(p); ok('同じ駅は 同じ所', !st[k] || st[k] === q, C.kanji(k)); st[k] = q; ok('駅は 台の近く', Math.hypot(p[0] - M.at[k - 1][0] - 0.5, p[1] - M.at[k - 1][1] - 0.5) < 3.8, C.kanji(k)); });
  for (let i = 1; i < l.length; i++) for (let u = 0; u <= 1; u += 0.1) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * u, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * u; M.at.forEach((q, k) => { ok('台に ぶつからない', Math.hypot(q[0] + 0.5 - x, q[1] + 0.5 - z) > 1.5, key + ' ' + C.kanji(k + 1)); ok('名物に ぶつからない', Math.hypot(q[0] + 0.5 - x, q[1] - 1.05 - z) > 1.45, key + ' ' + C.kanji(k + 1)); }); }
});
const seen = new Set([13]), q = [13]; while (q.length) nb[q.shift()].forEach(n => { if (!seen.has(n)) { seen.add(n); q.push(n); } }); ok('全部の駅へ 行ける', ek.every(k => seen.has(k)) && seen.size === ek.length); ek.forEach(k => ok('分かれ道は 3つまで', nb[k].length <= 3, C.kanji(k)));
const y = N.deck([2, 2, 2, 9, 2, 2, 2, 2], 3, 0); ok('地面より下にならない', y.every((v, i) => v >= [2, 2, 2, 9, 2, 2, 2, 2][i]) && y[0] >= 3); ok('坂が ゆるい', y.slice(1).every((v, i) => Math.abs(v - y[i]) <= 0.2501), y.join());
console.log(bad ? bad + '件だめ' : '全部よい（駅' + ek.length + '・区間' + Object.keys(S).length + '）'); process.exit(bad ? 1 : 0);
