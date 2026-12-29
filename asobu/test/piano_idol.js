// ピアノのアイドルの、育ち・席・曲の計算の点検。node asobu/test/piano_idol.js
const fs = require('fs'), path = require('path'), P = path.join(__dirname, '../piano/'), { Idol: I } = require(P + 'idol.js'), { IdolList: L } = require(P + 'meibo.js');
let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
ok('36人・id の重なりなし', L.length === 36 && new Set(L.map(x => x.id)).size === 36); ok('全員の絵がある', L.every(x => ['k_', 's_', 'f_', 'm_'].every(k => fs.existsSync(P + 'idol/' + k + x.id + '.webp')) && Object.keys(x.b || {}).every(k => fs.existsSync(`${P}idol/b_${x.id}_${k}.webp`)))); ok('なかよしの子が名簿にいる', L.every(x => L.some(y => y.n === x.ai)));
ok('はじめの9人は名簿にいる', I.HAJI.length === 9 && I.HAJI.every(i => L.some(x => x.id === i)));
let o = I.start(null, 'sena', 40); ok('前に弾いた分も数える・9人から始まる', o.sec.sena === 40 && o.all === 40 && I.count(o) === 9 && I.seats(o.all) === 9 && o.now === 'sena');
let r = I.add(o, 140); ok('弾いた分だけ育つ・席がふえる', JSON.stringify(r) === '[1,3,9,10]', r); I.add(o, -5); I.add(o, NaN); ok('減らない', o.sec.sena === 180);
I.start(o, 'yura', 999); I.add(o, 30); ok('日ごとに替えても、1人ずつ残る', o.sec.sena === 180 && o.sec.yura === 30 && o.now === 'yura' && o.all === 210);
ok('まだ無い席には入れない', !I.join(o, 10, 'riku')); ok('10人目', I.join(o, 9, 'riku') && I.at(o, 6) === 'riku'); I.start(o, 'sena'); I.join(o, 1, 'towa'); ok('今の子を替えると、新しい子とひく', o.now === 'towa' && !o.team.includes('sena')); I.join(o, 1, 'sena'); ok('戻しても、育てた分は消えない', o.sec.sena === 180 && o.now === 'sena'); I.join(o, 0, 'sena'); ok('いる子を選ぶと、席の入れかえ・重ならない', o.team[0] === 'sena' && o.team[1] === 'yura' && new Set(o.team).size === o.team.length);
o.all = 900; L.slice(0, 12).forEach((x, i) => I.join(o, i, x.id)); ok('12人で、12の音に1人ずつ', I.count(o) === 12 && new Set([...Array(12).keys()].map(p => I.at(o, p))).size === 12);
ok('段の終わりでも棒がこわれない', [0, 29, 30, 630, 99999].every(s => I.bar(s) >= 0 && I.bar(s) <= 1));
const sum = n => n.reduce((a, x) => a + x[1], 0); ok('4つより少ない時は曲にしない', I.song([[0, 60]]) === null && I.song(null) === null);
const m = I.song([60, 64, 67, 72, 48, 65, 69, 67, 100].map((k, i) => [i * 0.5, k])); ok('曲：1オクターブにそろう・小節がそろう・和音は小節の数・飛び抜けた音は外す', m.n.every(x => x[0] >= 60 && x[0] < 72) && sum(m.n) % 4 === 0 && m.c.length === sum(m.n) / 4 && m.n.length === 8, m); ok('ドミソの小節はドの和音', m.c[0].map(x => x % 12).join() === '0,4,7');
let sd = 3; const rnd = n => (sd = sd * 16807 % 2147483647) % n; let e = 0; for (let k = 0; k < 500; k++) { let t = 0; const s = I.song(Array.from({ length: 4 + rnd(70) }, () => [t += rnd(400) / 100, 36 + rnd(50)])); if (s && (sum(s.n) % 4 || s.c.length !== sum(s.n) / 4 || sum(s.n) > 32 || s.c.some(c => !c || c.length !== 3))) e++; } ok('どんな弾き方でも曲がこわれない（500通り）', !e, e);
console.log(bad ? 'NG ' + bad : 'piano_idol OK'); process.exit(bad ? 1 : 0);
