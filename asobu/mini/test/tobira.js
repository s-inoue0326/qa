// node asobu/mini/test/tobira.js … どの遊びも、とびらの どれか1つに入っているか。印の表に 知らない遊びが無いか
var fs = require('fs'), path = require('path'), T = require('../tobira.js'), src = fs.readFileSync(path.join(__dirname, '../mini.js'), 'utf8'), bad = 0;
function is(n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', n, JSON.stringify(a), JSON.stringify(b)); } }
var list = src.slice(src.indexOf('var LIST = ['), src.indexOf('var made = {}')).match(/\{ id: '\w+'/g).map(function (s) { return s.slice(7, -1); }), ue = ['race'], all = [].concat.apply([], T.WAKE.map(function (w) { return w.ids; }));
is('入れ忘れ', list.filter(function (id) { return all.indexOf(id) < 0; }), []); is('2回出る', all.filter(function (id, i) { return all.indexOf(id) !== i; }), []); is('無い遊び', all.filter(function (id) { return list.concat(ue).indexOf(id) < 0; }), []);
is('印の表の 知らない遊び', Object.keys(T.ASOBI).filter(function (id) { return all.indexOf(id) < 0; }), []);
is('分けても数は同じ', T.wake(list.concat(ue, 'atarashii').map(function (id) { return { id: id }; })).reduce(function (n, w) { return n + w.l.length; }, 0), list.length + ue.length + 1);
is('5・6さいも 同じ印', Object.keys(T.ASOBI).filter(function (k) { return T.row(k, true) !== T.row(k, false) || T.mark(k, true) !== T.mark(k, false); }), ['race']); is('ゆびで なぞる は 出さない', all.filter(function (id) { return ['ten', 'musubi', 'meiro'].indexOf(id) >= 0; }), []); console.log(bad ? 'NG ' + bad : 'OK 遊び ' + list.length + '本・とびら ' + T.WAKE.length); process.exit(bad ? 1 : 0);
