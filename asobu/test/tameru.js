// ちからをためる の点検：node asobu/test/tameru.js
var T = require('../js/tameru.js'), fs = require('fs'), path = require('path'), R = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/rules.json'), 'utf8')), G = require('../js/engine.js'), bad = 0;
function ok(n, v) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n); }
var a = T.at(0, 3500, 4500, 3), b = T.at(3500, 3500, 4500, 3), c = T.at(7999, 3500, 4500, 3), d = T.at(24000, 3500, 4500, 3);
ok('丸は小さく始まり、すうと大きく、はくと小さく', a.r < 0.01 && a.up && b.r > 0.99 && !b.up && c.r < 0.01); ok('3回で終わる', !T.at(23900, 3500, 4500, 3).end && d.end);
var B = { hero: { hp: 10 } }; ok('1戦1回・合体中・倒れた時は出ない', T.can(B, R.tame) && !T.can({ hero: { hp: 10 }, tamed: 1 }, R.tame) && !T.can({ hero: { hp: 10 }, fuse: {} }, R.tame) && !T.can({ hero: { hp: 0 } }, R.tame) && !T.can(B, null));
// 攻撃：engine.js の step を そのまま使う
var st = { hp: 500, atk: 40, def: 20, mag: 30, spd: 10, mp: 30, lv: 10 };
function foe() { return { hp: 9999, s: Object.assign({}, st, { hp: 9999 }), type: 'normal' }; }
function run(set, act) { var X = Object.assign({ hero: { hp: 500, mp: 30, s: Object.assign({}, st) }, friend: { hp: 500, mp: 30, s: Object.assign({}, st) }, enemy: foe(), next: 'charge', turn: 1, log: [] }, set), r = G.step(R, X, Object.assign({ hero: 'tap', friend: 'tap', guard: 'b' }, act), 1); return { B: X, r: r, hp: 9999 - X.enemy.hp }; }
module.exports = run;
try {
  var n = run({}, {}), t = run({ tame: 2 }, {}), m = run({ tame: 2 }, { miss: true }), w = run({ tame: 2 }, { weak: 0.5 }), u = run({ tame: 1.3, up: 1.5 }, {}), u1 = run({ up: 1.5 }, {}), g = run({ tame: 1.3, gk: 1.1 }, {}), g1 = run({ tame: 1.3 }, {});
  ok('正解した攻撃が強くなり、1回で消える', t.hp > n.hp * 1.35 && t.hp < n.hp * 1.65 && !t.B.tame); ok('まちがえた時は残る', m.hp === 0 && m.B.tame === 2); ok('弱い攻撃では使わない', w.B.tame === 2);
  ok('強くなる技とは大きい方だけ', u.hp === u1.hp && u.B.tame === 0 || u.B.tame === 1.3 && u.hp === u1.hp); ok('早寝とは掛け合わせない', Math.abs(g.hp - g1.hp) <= n.hp * 0.06);
} catch (e) { ok('engine.js ' + e.message, false); }
ok('倍率（ふつうは1.3まで）', R.tame.n.hit <= 1.3 && R.tame.boss.hit <= 2); process.exit(bad ? 1 : 0);
