// ボウリングの計算の点検：node asobu/mini/test/bowl.js
require('../lib/cannon.js'); require('../bowl_core.js'); const C = globalThis.BowlCore, G = C.make(globalThis.CANNON);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sp = () => (rnd() + rnd() - 1);
function one(x, a, p, c, big, bump) { G.rack(); G.ready(big, bump); G.place(x); G.throwBall(a, p, c); let n = 0; while (G.state === 'roll' && n++ < 3000) G.step(1 / 60); return G; }
// ならべただけで倒れない
G.rack(); G.ready(); G.place(-2); G.state = 'roll'; G.curve = 0; G.ball.position.set(0, .5, 5); G.t = 0; for (let i = 0; i < 200; i++) G.step(1 / 60); console.log('立ったまま', G.pins.filter(b => !G.down(b)).length, '本（10ならよい）');
function stat(name, f, n = 60) { const h = Array(11).fill(0); let t = 0, T = 0; for (let i = 0; i < n; i++) { const g = f(); h[10 - g.left]++; t += 10 - g.left; T += g.t; } console.log(name, '平均', (t / n).toFixed(1), 'ストライク', Math.round(h[10] / n * 100) + '%', '秒', (T / n).toFixed(1), h.join(' ')); return [t / n, h[10] / n]; }
for (const x of [0, .2, .35, .5, .8, 1.2, 1.6]) stat('まっすぐ x=' + x, () => one(x + sp() * .05, 0, .6, 0), 20);
stat('子ども（ばらばら）', () => one(sp() * 1.2, sp() * .06, rnd(), 0)); stat('なれた子', () => one(sp() * .4, sp() * .02, .5 + rnd() * .4, 0)); stat('光るボール', () => one(sp() * 1.2, sp() * .06, rnd(), 0, true)); stat('かべなし', () => one(sp() * 1.2, sp() * .09, rnd(), 0, false, false)); stat('カーブ', () => one(1.2, -.03, .6, -.6 + sp() * .3), 30);
const t0 = Date.now(); for (let i = 0; i < 10; i++) one(.3, 0, .6, 0); console.log('1投の計算', (Date.now() - t0) / 10, 'ミリ秒');

// 面ごと：ならべただけで倒れない・ピンの間・子どもが投げた時の本数と秒（はじめの面と大きく ちがわない）
const assert = require('assert'), kid = (b) => () => one(sp() * 1.2, sp() * .06, rnd(), 0, b); let base;
C.MEN.forEach((m, i) => { G.men(i); G.ready(); G.place(-2); G.state = 'roll'; G.curve = 0; G.ball.position.set(0, .5, 5); G.t = 0; for (let k = 0; k < 200; k++) G.step(1 / 60); assert.equal(G.pins.filter(b => !G.down(b)).length, 10); const s = C.B.spots; s.forEach((p, a) => s.forEach((q, b) => a < b && assert(Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.95, '近すぎる ' + i + ' ' + a + ' ' + b))); const r = stat('面' + i + ' 子ども', kid(false), 150); stat('面' + i + ' 光るボール', kid(true), 60); if (!i) base = r[0]; assert(Math.abs(r[0] - base) < 1.6, '本数が ちがいすぎる'); }); G.men(0);
