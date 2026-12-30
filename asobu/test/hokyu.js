// 数で補給（js/hokyu.js）の計算だけの点検。node asobu/test/hokyu.js
const H = require('../js/hokyu.js'); let ng = 0; const is = (n, v) => { if (!v) { ng++; console.log('NG', n); } };
for (const g of [0, 1, 2, 3, 4]) {
  const K = H.kata(g), kiri = new Set(), basho = [0, 0, 0]; let log = [], h = H.make({ gaku: g, kiroku: r => log.push(r) }), t = 0, last = 0, ma = [];
  for (let k = 0; k < 3000; k++) {
    let s = 0; while (!h.hoshii) { h.tick(0.5, true); s += 0.5; if (s > 400) { is(g + ' 出ない', 0); break; } } ma.push(s);
    let q = h.dasu(), a = q.kara * q.one, n0 = h.ari; is('3つ', q.nums.length === 3 && new Set(q.nums).size === 3 && q.nums.every(x => Number.isInteger(x) && x > 0) && q.nums.filter(x => x === a).length === 1); is('範囲 ' + q.nums, q.nums.every(x => x <= (g > 2 ? 81 : K.n)) && q.kara >= 1 && q.kara < K.n); basho[q.nums.indexOf(a)]++; kiri.add(q.kara + 'x' + q.one);
    for (let i = 0; i < 50; i++) h.tick(1, true); is('出ている間は 減らない', h.ari === n0);
    if (k % 7 === 3) { h.yame(); is('すぐは出ない', !h.hoshii); continue; }
    let c = 0; while (k % 3 === 0 && c++ < 12) { const x = q.nums.find(x => x !== q.kara * q.one), b = h.ari, r = h.toru(x); is('ちがう数で 満タンにならない・減らない', r.r !== 'man' && h.ari >= b && h.ari < K.n && !h.hayai); q = h.dasu(); is('もう一度 出る', q.nums.includes(q.kara * q.one)); }
    const r = h.toru(q.kara * q.one); is('満タン', r.r === 'man' && h.ari === K.n && h.hayai === (c ? 3 : 7));
  }
  for (let i = 0; i < 2000; i++) h.tick(1, true); is('空でも出せる', h.ari === 0 && h.dasu().kara < K.n); h.yame(); const v = h.jotai(); h.reset(); h.modosu(v); is('保存', JSON.stringify(h.jotai()) === JSON.stringify(v));
  console.log(K.k, '出た形', kiri.size, '答えの場所', basho.join('/'), '間の秒 平均', Math.round(ma.reduce((a, b) => a + b) / ma.length), '最長', Math.max(...ma));
}
console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
