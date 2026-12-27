// node asobu/mini/test/golf.js … ピタッと ゴルフの決まりの点検
// 「2回目は反対がわ」は、0〜10 のコース（星の幅が ±1）がある k・a で 45% ほど。長いコースの b〜d は 30〜36%
require('../golf_core.js'); const C = globalThis.GolfCore, A = require('assert');
for (const lv of Object.keys(C.COURSE)) {
  let taps = 0, worst = 0, n = 0, luck = 0, hio = 0, putt = 0, mid = 0, opp = 0, no2 = 0, ex = new Set();
  for (let g = 0; g < 1500; g++) { let p = null, last = 0; for (let i = 0; i < C.HOLES; i++) {
    const h = C.make(lv, i, p); A(Number.isInteger(h.t) && h.t > 0 && h.t < h.N, lv + JSON.stringify(h)); A(!(h.kind === 'frac' && h.t % h.den === 0)); if (p && i % 2) A(h.kind === p.kind && (h.kind === 'frac' || h.N === p.N)); p = h; if (g < 3) ex.add(C.fmt(h, h.t) + '〔0〜' + C.fmt(h, h.N) + '〕');
    A(C.shot(h, h.t / h.N).in); A(C.shot(h, 0).at === 0 && C.shot(h, 1).at === h.N);
    const s = C.shot(h, Math.random()); n++; if (s.near) luck++; if (s.in) hio++; if (C.shot(h, 0.5).near) mid++; if (i % 2) { no2++; if (C.shot(h, last > 0.5 ? 0.25 : 0.75).near) opp++; } last = h.t / h.N; if (s.in) continue;
    let d = Math.abs(h.t - s.at), k = 0; for (const [, v] of h.tools) { k += Math.floor(d / v); d %= v; } A(d === 0, 'ボタンで作れない'); taps += k; worst = Math.max(worst, k); A(C.putt(h, s.at, Math.abs(h.t - s.at)).in);
    let v = 0; const m = 1 + Math.floor(Math.random() * 6); for (let j = 0; j < m; j++) v += h.tools[Math.floor(Math.random() * h.tools.length)][1]; if (C.putt(h, s.at, v).in) putt++;
  } }
  const pc = x => Math.round(x / n * 100) + '%'; A(luck / n < 0.35 && mid / n < 0.35 && opp / no2 < 0.5 && putt / n < 0.25 && worst <= 24, lv + ' 当てずっぽう ' + [luck / n, mid / n, opp / no2, putt / n, worst]);
  console.log(lv, '当てずっぽうの1打目', pc(luck), '（穴に入る', pc(hio) + '） いつも まんなか', pc(mid), ' 2回目は反対がわ', Math.round(opp / no2 * 100) + '%', ' 2打目', pc(putt), ' 押す回数 平均', (taps / n).toFixed(1), '最大', worst, '例', [...ex].slice(0, 9).join(' '));
}
console.log('OK');
