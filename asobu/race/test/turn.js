// やり直しで答えの並びを変える時、絵の札（x.op）も同じ順に動くか（1台の対戦の5歳）。 node asobu/race/test/turn.js
const fs = require('fs'), path = require('path'), L = fs.readFileSync(path.join(__dirname, '../race.js'), 'utf8').split('\n').find(l => /^\s*function turn\(q\)/.test(l)), turn = new Function(L + '\nreturn turn;')();
let ng = 0, mv = 0; for (let i = 0; i < 3000; i++) { const q = { c: ['犬', '猫', '鳥'], a: '猫', x: { key: 'k', op: [{ h: '犬' }, { h: '猫', a: 1 }, { h: '鳥' }] } }, o = turn(q); if (o.c.some((c, j) => o.x.op[j].h !== c) || o.x.op[o.c.indexOf(o.a)].a !== 1 || q.x.op[0].h !== '犬') ng++; if (o.c[0] !== '犬') mv++; }
console.log(ng || !mv ? 'NG ' + ng : 'OK'); process.exit(ng || !mv ? 1 : 0);
