// node asobu/test/kanji.js … 手書きの判定を、わざと くずした字（計算で作ったもの）と ほかの漢字で確かめる
const fs = require('fs'), K = require('../js/kanji.js'), G = require('../js/engine.js');
const D = K.load(JSON.parse(fs.readFileSync(__dirname + '/../data/kanji.json', 'utf8'))), all = Object.values(D), S = all.map(x => x.s), r = G.rng(5);
const n = () => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.7; };
// 子どもの字のまね：かたむき・比・線ごとの ずれ・大きさ・ゆがみ・手のふるえ
function warp(ss, a) {
  const rot = n() * 0.05 * a, sx = 1 + n() * 0.08 * a, sy = 1 + n() * 0.08 * a, sh = n() * 0.06 * a, ph = r() * 6, ph2 = r() * 6, w = 2.2 * a;
  return ss.map(l => { const dx = n() * 2.2 * a, dy = n() * 2.2 * a, k = 1 + n() * 0.09 * a, t = n() * 0.06 * a, cx = l.reduce((x, p) => x + p[0], 0) / l.length, cy = l.reduce((x, p) => x + p[1], 0) / l.length;
    return l.map(p => { let x = (p[0] - cx) * k, y = (p[1] - cy) * k; [x, y] = [x - y * t + cx + dx, y + x * t + cy + dy]; x += Math.sin(y / 20 + ph) * w + n() * 0.5 * a; y += Math.sin(x / 20 + ph2) * w + n() * 0.5 * a; x -= 54; y -= 54; return [(x + y * sh - y * rot) * sx, (y + x * rot) * sy]; }); });
}
let bad = 0; const row = (name, f, reps) => { const c = { good: 0, ok: 0, rough: 0, miss: 0 }, m = {}; for (const x of all) for (let i = 0; i < reps; i++) { const g = f(x); if (!g) continue; c[g.g]++; if (g.g === 'miss') m[x.k] = (m[x.k] || 0) + 1; } const t = Object.values(c).reduce((a, b) => a + b); console.log(name.padEnd(22, '　'), Object.entries(c).map(([k, v]) => k + ' ' + (v / t * 100).toFixed(1) + '%').join('  '), Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]).join('')); return c.miss / t; };
row('お手本どおり', x => K.judge(x.s, warp(x.s, 0), S), 1) && bad++;
row('ていねい', x => K.judge(x.s, warp(x.s, 0.6), S), 2);
if (row('ふつう', x => K.judge(x.s, warp(x.s, 1), S), 2) > 0.01) bad++;
if (row('くずれた', x => K.judge(x.s, warp(x.s, 1.7), S), 2) > 0.08) bad++;
row('とてもくずれた', x => K.judge(x.s, warp(x.s, 2.4), S), 2);
if (row('書き順・向きがちがう', x => K.judge(x.s, warp(x.s, 1).reverse().map(l => l.reverse()), S), 2) > 0.01) bad++;
row('2画をつなげた', x => { if (x.s.length < 3) return; const s = warp(x.s, 1), i = Math.floor(r() * (s.length - 1)); return K.judge(x.s, [...s.slice(0, i), s[i].concat(s[i + 1]), ...s.slice(i + 2)], S); }, 3);
row('1画たりない', x => { if (x.s.length < 3) return; const s = warp(x.s, 0.8); s.splice(Math.floor(r() * s.length), 1); return K.judge(x.s, s, S); }, 3);
let t = 0, ok = 0; const pass = []; for (const a of all) for (const b of all) if (a !== b && (Math.abs(a.s.length - b.s.length) < 2 || r() < 0.03)) { const g = K.judge(a.s, warp(b.s, 1), S); t++; if (g.g !== 'miss') { ok++; pass.push(a.k + '←' + b.k); } }
console.log('ほかの漢字を書いて通った', ok, '/', t, pass.slice(0, 60).join(' ')); if (ok / t > 0.01) bad++;   // 読めれば合格（?v=68〜）にしたので、1字ちがいの似た字は少し通る（前は0.2%まで）
let q = 0; for (let i = 0; i < 20; i++) { const s = Array.from({ length: 1 + Math.floor(r() * 8) }, () => Array.from({ length: 6 }, () => [r() * 100, r() * 100])); for (const x of all) if (K.judge(x.s, s, S).g !== 'miss') q++; } console.log('でたらめの線が通った', q, '/', 20 * all.length); if (q > 200) bad++;
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
