// 名前のボタンの点検（画面なし）。node asobu/test/namae.js　名前は、点検用の作り物だけを使う
var N = require('../js/namae.js'), K = Object.keys(require('../data/rules.json').osusume), bad = 0;
function is(n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', n, JSON.stringify(a), JSON.stringify(b)); } }
var L = [{ n: '点検 一', k: 'g3', c: false }, { n: 'てんけん<b>', k: 'y5', c: true }], u = N.make(L);
is('記号だけのリンク', /^#namae=[\w-]+$/.test(u), true); is('もどる', N.parse('https://example.com/asobu/' + u, K), L); is('文の中から', N.parse('これです ' + u + '\nどうぞ', K), L);
is('こわれたリンク', [N.parse('#namae=!!', K), N.parse('#namae=abc', K), N.parse('', K), N.parse(N.make([{ n: 'x', k: 'なし' }]), K)], [null, null, null, null]);
is('長さと人数', N.clean([1, 2, 3, 4, 5].map(function () { return ['あいうえおかきくけこさしすせそ', 'g1', 0]; }), K).map(function (x) { return x.n.length; }), [12, 12, 12, 12]); is('空の名前', N.clean([['  ', 'g1', 0]], K), []);
is('置き場所', N.place([{ n: 'a', k: 'g1' }, { n: 'b', k: 'g1', id: 'main' }, { n: 'c', k: 'g1' }], ['main', 'p2']).map(function (x) { return x.id; }), ['p3', 'main', 'p4']);
is('4人とも新しく、4つ埋まっている時', N.place([1, 2, 3, 4].map(function () { return { n: 'a', k: 'g1' }; }), ['main', 'p2', 'p3', 'p4']).map(function (x) { return x.id; }), ['p5', 'p6', 'p7', 'p8']);
console.log(bad ? 'NG ' + bad : 'OK 名前'); process.exit(bad ? 1 : 0);
