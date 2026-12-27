// きょうだいのレベルを追い越さない（grow.js の g.lim・enkaku.js の setLim）。node asobu/test/oikosanai.js
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); }, R = J('data/rules.json'), G = require('../js/engine.js'), K = require('../js/enkaku.js'), bad = 0;
var C = require('../js/core.js').make(R, G, J('data/town.json'), require('../js/kyouka.js')), T = C.T;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function kid(lv) { var s = C.newSave(5); C.setMath(s, 1, 1); s.hero.lv = lv; s.hero.pass = 0; return s; }
function solve(s, n) { for (var i = 0; i < n; i++) { T.gain(s.hero, 10); C.solved(s); } }
var a = kid(3), b = kid(3); solve(a, 40); K.setLim(b, 8); solve(b, 40); is('相手より下なら、いつもと同じ', [a.hero.lv, a.hero.exp, a.coin], [b.hero.lv, b.hero.exp, b.coin]);
var s = kid(5), c0 = s.coin, was; K.setLim(s, 6); solve(s, 200); is('並ぶまで上がり、追い越さない', s.hero.lv, 6); is('入らなかった分はコイン', s.coin > c0 + 200, true); is('経験値の棒は満タンの手前', s.hero.exp < G.need(R, 6), true);
var h = s.hero, e0 = h.exp; K.setLim(s, 7); solve(s, 20); is('相手が上がると、また上がる', h.lv, 7);
s = kid(8); K.setLim(s, 5); solve(s, 100); is('もう超えていても、下げない・上げない', s.hero.lv, 8);
is('止まっていても、解いた分でボスの扉は開く', C.door(s).open, true); s = kid(8); K.setLim(s, 5); solve(s, 5); is('少し解いただけでは開かない', C.door(s).open, false);
s = kid(8); K.setLim(s, 5); solve(s, 100); T.bossWon(s.hero); is('ボスに勝っても、レベルは追い越さない', s.hero.lv, 8); is('次の扉は、また解いてから', C.door(s).open, false); K.setLim(s, 9); solve(s, 1); is('まとめて上がらない', s.hero.lv <= 9, true);
s = kid(8); s.hero.bank = 900; s.hero.won = 1; K.setLim(s, 8); solve(s, 50); is('ためた経験値でも追い越さない', s.hero.lv, 8);
s = kid(5); K.setLim(s, 5); solve(s, 100); K.setLim(s, null); solve(s, 30); is('決まりを外すと、いつもどおり', [s.hero.lv > 5, 'lim' in s.hero], [true, false]);
s = kid(5); K.setLim(s, '9'); is('変な数字は入れない', 'lim' in s.hero, false);
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
