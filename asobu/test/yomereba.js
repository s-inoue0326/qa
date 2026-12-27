// node asobu/test/yomereba.js … 子供らしく くずした字（線ごとに始め・中・終わりを別々にずらす、線をつなげる、手がさわった点）が どれだけ通るか。ほかの字・でたらめな線・いちばん長い線が無い字は通らないか
const fs = require('fs'), K = require('../js/kanji.js'), G = require('../js/engine.js'), r = G.rng(+process.env.SEED || 11), read = f => JSON.parse(fs.readFileSync(__dirname + '/../data/' + f, 'utf8'));
const VA = Object.values(K.load(read('kanji.json'))), VB = Object.values(K.kana(read('kana.json')).ch), few = VA.filter(x => x.g <= 2), n = () => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.7; };
const len = l => l.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
function kid(ss, a) {
  const sh = n() * 0.08 * a, sx = 1 + n() * 0.12 * a, sy = 1 + n() * 0.12 * a, o = ss.map(l => {
    const p = K.even(l, 9), dx = n() * 3 * a, dy = n() * 3 * a, c = [0, 1, 2].map(() => [n() * 3.6 * a, n() * 3.6 * a]), q = Math.min(0.7, 0.4 * a * r());   // q＝曲がりが まっすぐに近づく分
    return p.map((z, i) => { const t = i / 8, w = i < 4 ? [1 - i / 4, i / 4, 0] : [0, 2 - i / 4, i / 4 - 1]; let x = z[0] * (1 - q) + (p[0][0] * (1 - t) + p[8][0] * t) * q + dx - 54, y = z[1] * (1 - q) + (p[0][1] * (1 - t) + p[8][1] * t) * q + dy - 54; w.forEach((v, k) => { x += c[k][0] * v; y += c[k][1] * v; }); return [54 + (x + y * sh) * sx, 54 + (y - x * sh) * sy]; });
  });
  if (o.length > 2 && r() < 0.12 * a) { const i = Math.floor(r() * (o.length - 1)); o.splice(i, 2, o[i].concat(o[i + 1])); }
  if (r() < 0.08 * a) o.push([[r() * 100, r() * 100]]); return o;
}
let bad = 0; const row = (name, l, lim, up) => { const p = l.filter(([x, s, S]) => K.judge(x.s, s, S).g !== 'miss').length / l.length, ng = up ? p < lim : p > lim; if (ng) bad++; console.log(ng ? 'NG' : 'ok', name, (p * 100).toFixed(1) + '%', up ? '（' + lim * 100 + '%より多い）' : '（' + lim * 100 + '%まで）'); };
for (const [N, V, S, m, lim] of [['かな', VB, VB.map(x => x.s), 4, [0.95, 0.75, 0.05, 0.05, 0.05]], ['漢字（1・2年）', few, VA.map(x => x.s), 2, [0.95, 0.75, 0.15, 0.05, 0.05]]]) {
  const rep = f => V.flatMap(x => Array.from({ length: m }, () => [x, f(x), S]));
  row(N + ' くずれた字', rep(x => kid(x.s, 1)), lim[0], true); row(N + ' とてもくずれた字', rep(x => kid(x.s, 1.7)), lim[1], true);
  row(N + ' いちばん長い線が無い', rep(x => { const s = kid(x.s, 1), L = s.map(len); if (s.length > 1) s.splice(L.indexOf(Math.max(...L)), 1); return s; }).filter(a => a[0].s.length > 1), lim[2]);
  const o = []; for (const x of V) for (const y of V) if (x !== y && Math.abs(x.s.length - y.s.length) < 3 && r() < (N === 'かな' ? 1 : 0.1)) o.push([x, kid(y.s, 1), S]); row(N + ' ほかの字', o, lim[3]);
  const j = []; for (let i = 0; i < 40; i++) { const s = Array.from({ length: 1 + Math.floor(r() * 5) }, () => { const c = [r() * 100, r() * 100]; return Array.from({ length: 7 }, () => [c[0] + (r() - 0.5) * 90, c[1] + (r() - 0.5) * 90]); }); for (const x of V) if (r() < 0.5) j.push([x, s, S]); } row(N + ' でたらめ', j, lim[4]);
}
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
