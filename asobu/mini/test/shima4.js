// うみの島の問題の点検：node asobu/mini/test/shima4.js
require('../shima4_core.js'); const C = globalThis.Shima4Core; let bad = 0; const no = (m, o) => { if (bad++ < 12) console.log('だめ', m, JSON.stringify(o)); }, plain = s => s.replace(/《.*?》/g, '');
for (const lv of C.LV) {
  const seen = { n: {}, k: {} }; let t0 = Date.now(), slow = 0;
  for (let i = 0; i < 300; i++) {
    let t = Date.now(), o = C.make(lv, 'amida'), a = C.amiSolve(o), on = C.start(o); seen.n[o.n] = (seen.n[o.n] || 0) + 1;
    if (C.good(o, on)) no('はじめから できている', o); a.on.forEach((v, s) => { if (v && !on[s]) on = C.kake(o, on, s); }); if (!C.good(o, on)) no('あみだが とけない', o);
    const e = C.arrive(o, on).filter(v => v >= 0); if (new Set(e).size !== e.length) no('同じ家に2羽', o); let q = C.start(o); for (let j = 0; j < 40; j++) { q = C.kake(o, q, Math.floor(Math.random() * q.length)); const k = o.w - 1; q.forEach((v, s) => { if (v && s % k < k - 1 && q[s + 1]) no('となりの橋', o); }); if (o.fix.some(f => !q[f])) no('動かせない橋が動いた', o); }
    o = C.make(lv, 'kagami'); if (C.trace(o, o.k).ok) no('はじめから 光っている', o); const l = C.kagSolve(o, o.k), k = o.k.map((v, j) => l.includes(j) ? 1 - v : v); if (!C.trace(o, k).ok || l.length !== o.n) no('光が とどかない', o); seen.k[o.n] = (seen.k[o.n] || 0) + 1;
    const all = [...o.m, ...o.g, ...o.b].map(String); if (new Set(all).size !== all.length) no('ますが重なる', o);
    o = C.make(lv, 'takara'); if (o.l.length !== 3) no('宝が3つでない', o); o.l.forEach(q => { if (q.g.some(v => v < 0 || v >= o.n)) no('外', q); const s = plain(q.t); if (lv === 'k') return; if (lv === 'd') { const m = s.match(/よこ (\d)、たて (\d)/); if (m[1] - 1 !== q.g[0] || m[2] - 1 !== q.g[1]) no('座標', q); return; }
      let [x, y] = q.s; for (const m of s.split('、')) { const v = +m.match(/\d+/)[0] / (lv === 'c' ? 10 : 1), d = { 右: [1, 0], 東: [1, 0], 左: [-1, 0], 西: [-1, 0], お: [0, 1], 北: [0, 1], 手: [0, -1], 南: [0, -1] }[m[0]]; x += d[0] * v; y += d[1] * v; if (x < 0 || y < 0 || x >= o.n || y >= o.n) no('道が外へ出る', q); } if (x !== q.g[0] || y !== q.g[1]) no('言葉と場所', q); });
    o = C.make(lv, 'kai'); for (let p = 0; p < o.c.length / 2; p++) { const w = o.c.filter(c => c.p === p); if (w.length !== 2) no('2つでない', o); if (o.sum ? Math.abs(+w[0].s + +w[1].s - o.sum) > 1e-9 : w[0].s !== w[1].s) no('なかま', w); } o.c.forEach((c, i) => o.c.forEach((e, j) => { if (o.sum && j > i && c.p !== e.p && Math.abs(+c.s + +e.s - o.sum) < 1e-9) no('ほかの なかまも できる', o); }));
    slow = Math.max(slow, Date.now() - t);
  }
  console.log(lv, '橋の数', JSON.stringify(seen.n), '鏡', JSON.stringify(seen.k), 'いちばん遅い', slow + 'ms');
}
console.log(bad ? 'だめ ' + bad : '全部よい'); process.exit(bad ? 1 : 0);
