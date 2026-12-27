// 伝説のビートの点検：node asobu/mini/test/beat.js
const C = require('../beat_core.js'); let ng = 0; const is = (n, ok, m) => { if (!ok) ng++; if (!ok || m) console.log(ok ? 'ok' : 'NG', n, m || ''); };
const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(7), nor = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(6.283 * rnd());
function run(id, lv, f, L, np = 1) { const G = C.make(id, lv, np, 0, L); let taps = f(G).sort((a, b) => a - b), t = -0.5, i = 0; for (; !G.end(t); t += 1 / 60) { while (i < taps.length && taps[i] <= t) G.tap(taps[i++], null); G.pass(t); } return G; }
const play = (lag, sd, miss = 0) => G => G.hits.filter(h => h.k !== 'tomaru' && rnd() >= miss).map(h => h.t + lag + nor() * sd);
const mash = hz => G => Array.from({ length: Math.ceil(G.len * G.beat * hz) }, (_, i) => G.beat * 4 + (i + rnd() * 0.5) / hz);
const beatOnly = n => G => Array.from({ length: Math.ceil(G.len / n) }, (_, i) => (4 + i * n) * G.beat + nor() * 0.03);   // 合図を聞かずに、拍だけを たたき続ける
for (const id of C.IDS) for (const lv of 'kabc') {
  const G0 = C.make(id, lv, 1, 0), T = G0.hits.filter(h => h.k !== 'tomaru'), N = 30, av = (f, L) => { let s = 0, g = 0; for (let i = 0; i < N; i++) { const r = run(id, lv, f, L ? L() : undefined).sum(); s += r.rate; g += r.medal === 3; } return [s / N, g / N]; };
  const sec = (G0.len + 4) * G0.beat, gap = Math.min(...T.slice(1).map((h, i) => h.t - T[i].t)), good = av(play(0, 0.03)), late = av(play(0.2, 0.04)), kid = av(play(0.05, lv === 'k' ? 0.13 : 0.08, 0.08)), m = [2, 4, 7].map(z => av(mash(z))), bo = av(beatOnly(1)), bo2 = av(beatOnly(2));
  console.log(id, lv, sec.toFixed(0) + '秒 たたく' + T.length + ' 間' + gap.toFixed(2), '上手', good[0].toFixed(2), '0.2秒おくれ', late[0].toFixed(2), '子ども', kid[0].toFixed(2), '連打', m.map(x => x[0].toFixed(2)).join('/'), '拍だけ', bo[0].toFixed(2), bo2[0].toFixed(2));
  is(id + lv + ' 拍だけ たたいても 金にならない', bo[1] < 0.1 && bo2[1] < 0.1); is(id + lv + ' 同じ拍では 見本の始まりが先', G0.cues.every((c, i) => c.k !== 'uti' || G0.cues.slice(0, i).some(d => d.k === 'mihon' && d.p === c.p)));
  is(id + lv + ' 長さ', sec > 20 && sec < 55, ''); is(id + lv + ' 上手なら金', good[1] > 0.95); is(id + lv + ' 音がおくれる端末でも 銀より上', late[0] > 0.7, ''); is(id + lv + ' 連打で金にならない', m.every(x => x[1] < 0.1));
  is(id + lv + ' 幅が となりと重ならない', T.every((h, i) => !i || T[i - 1].t + T[i - 1].win < h.t - h.win)); is(id + lv + ' 合図が たたく所より前', G0.cues.every(c => c.k !== 'nage' || c.t < c.h.t));
  for (const np of [2, 3, 4]) { const G = C.make(id, lv, np, 0), n = Array(np).fill(0); G.hits.filter(h => !h.pre).forEach(h => n[h.who]++); is(id + lv + np + '人 だれにも番がある ' + n, Math.min(...n) > 0); }
}
{ const L = [C.Lag(0)]; run('kaji', 'b', play(0.22, 0.03), L); is('おくれを おぼえる', Math.abs(L[0].v - 0.22) < 0.05, L[0].v.toFixed(3)); const r = run('hosi', 'b', play(0.22, 0.03), L).sum(); is('つぎの回は はじめから合う', r.rate > 0.95, r.rate.toFixed(2)); }
{ const G = C.make('hitomi', 'b', 1, 0), s = G.hits.find(h => h.k === 'tomaru' && !h.pre); G.tap((s.t + s.t1) / 2, null); is('目が開いている時に ふむと 止まれなかった', s.got === -1 && G.hint === 'stop'); }
for (const id of ['kaji', 'kage']) { let g = 0; for (let i = 0; i < 20; i++) { const G = run(id, 'k', G => play(0.03, 0.06)(G).concat(G.cues.filter(c => c.k === 'uti').map(c => c.t + 0.1 + nor() * 0.06))); g += G.sum().rate; } is(id + ' 5・6さいが 見本で たたいても、自分の番が 合えば 金', g / 20 > 0.85, (g / 20).toFixed(2)); }
{ const G = C.make('hitomi', 'k', 1, 0), s = G.hits.find(h => h.k === 'tomaru' && !h.pre); G.tap(s.t1 - G.beat * 0.5, null); is('とじる合図のあとなら ふみ出しても よい', !s.slip); }
console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
