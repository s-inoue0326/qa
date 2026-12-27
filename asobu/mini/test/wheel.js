// おたのしみルーレットの点検：node asobu/mini/test/wheel.js  いちばんの人が いちばん勝ちやすく、だれでも勝つことがあるか
const src = require('fs').readFileSync(__dirname + '/../mini.js', 'utf8'), assert = require('assert'), X = {}; eval(src.match(/X\.wheel = function[^\n]*?\}\); \};/)[0]);
for (const v of [[9, 8, 6, 5], [14, 9, 7, 4], [7, 4, 3, 2], [52, 48, 41, 30], [7, 4, 3], [6, 6, 5, 1], [4, 4, 4, 4]]) {
  const w = v.map(() => 0), N = 20000; for (let i = 0; i < N; i++) { const a = X.wheel(v), s = v.map((x, k) => x + a[k][Math.floor(Math.random() * a[k].length)]), h = Math.max(...s), l = s.map((x, k) => x === h ? k : -1).filter(k => k >= 0); l.forEach(k => w[k] += 1 / l.length / N); }
  console.log(v.join('・'), '→ 勝つ割合', w.map(x => Math.round(x * 100) + '%').join(' ')); assert(Math.max(...w) - w[v.indexOf(Math.max(...v))] < .02); assert(Math.min(...w) > .12);
} console.log('OK');
