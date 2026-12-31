// ふりがなの点検：画面に出る文の漢字が、全部 js/ruby.js の表で読めるか。 node asobu/test/ruby.js（-v で読みを全部出す）
var fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), Ruby = require('../js/ruby.js'), Quiz = require('../js/quiz.js'), L = new Set();
var add = function (s) { if (Ruby.HAN.test(s)) s.replace(/<[^>]+>/g, '\n').split('\n').forEach(function (x) { if (Ruby.HAN.test(x)) L.add(x); }); };
function walk(o) { if (typeof o === 'string') add(o); else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (k[0] !== '_') walk(o[k]); }); }
['town', 'rules', 'dex', 'field', 'kaiwa'].forEach(function (f) { var j = JSON.parse(fs.readFileSync(D + '/data/' + f + '.json', 'utf8')); if (f === 'rules') delete j.learn; walk(j); });
fs.readdirSync(D + '/js').filter(function (f) { return ['ruby.js', 'quiz.js', 'kyouka.js', 'pack.js', 'eoto.js', 'densetsu.js', 'jiji.js', 'gakkou.js'].indexOf(f) < 0; }).forEach(function (f) {
  var t = fs.readFileSync(D + '/js/' + f, 'utf8').replace(/\/\*ADULT\*\/[\s\S]*?\/\*END\*\//, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, ''); (t.match(/'(?:[^'\\\n]|\\.)*'/g) || []).forEach(function (s) { add(s.slice(1, -1)); });
});
(fs.readFileSync(D + '/js/gakkou.js', 'utf8').replace(/(^|\s)\/\/.*$/gm, '').match(/'(?:[^'\\\n]|\\.)*'/g) || []).forEach(function (s) { add(s.slice(1, -1).replace(/[一-龥々]+《[^》]*》/g, '・')); });   // 学校の宿題の画面は、《》で ふりがなを付けてある
add(fs.readFileSync(D + '/toru/index.html', 'utf8').replace(/<style>[\s\S]*?<\/style>|<details[\s\S]*?<\/details>/g, '')); (fs.readFileSync(D + '/toru/toru.js', 'utf8').replace(/(^|\s)\/\/.*$/gm, '').match(/'(?:[^'\\\n]|\\.)*'/g) || []).forEach(function (s) { add(s.slice(1, -1)); });   // 問題集の取り込みのページ
if (Ruby.dup.length) console.log('同じ書き方が2つ:', Ruby.dup.join(' ')); for (var st = 1; st <= Quiz.MAX; st++) for (var n = 0; n < 300; n++) walk(Quiz.vary(st, Quiz.make(st, Math.random), Math.random));
require('./hint.js').forEach(add);   // 3段階ヒントの文
var Ky = require('../js/kyouka.js'); Ky.ids.forEach(function (id) { if (!/^sa/.test(id)) for (var n = 0; n < 300; n++) { var x = Ky.make(id, Math.random); var mj = require('../js/naoshi.js').moji(x.a, x.c); if (mj) add(mj); [x.q].concat(x.c, x.see.lines).forEach(function (t) { add(t.replace(/[一-龥々]+《[^》]*》/g, '・')); }); } });   // 《》のふりがなは、問題の側に入っている
var bad = 0; L.forEach(function (s) { var m = [], p = Ruby.parse(s, m); if (m.length) { bad++; console.log('表に無い:', m.join(''), '｜', s); } if (process.argv[2] === '-v') console.log(p.map(function (x) { return x[1] ? x[0] + '(' + x[1] + ')' : x[0]; }).join('')); });
// 部品と家具の名前は、一覧の「漢字《かな》」と、画面に出る ふりがな が同じか
require('../race/parts.js'); globalThis.RaceParts.list.map(function (x) { return x.name; }).concat(require('../tochi/core.js').LIST.filter(function (x) { return x.buy; }).map(function (x) { return x.n; })).forEach(function (n) { var m = [], a = Ruby.parse(n.replace(/《.*?》/g, ''), m).map(function (x) { return x[1] || x[0]; }).join(''), b = n.replace(/[一-龥々]+《(.*?)》/g, '$1'); if (m.length || a !== b) { bad++; console.log('名前の読みがちがう:', n, a); } });
// 数だけ色の箱に入って、「126」と「人」が分かれている時も、続けて書いた時と同じ読みか（本人 12-31「126人」が「ひと」になっていた）
[['126', '人 います', 'にん'], ['11', '人が', 'にん'], ['12', '人', 'にん'], ['1', '人は', 'ひとり'], ['2', '人で', 'ふたり'], ['21', '人', 'にん'], ['こった ', '人は', 'ひと'], ['', '人は', 'ひと'], ['12', '本', 'ほん']].forEach(function (v) { var y = function (a, m) { return (Ruby.parse(a, null, m).filter(function (p) { return p[1]; })[0] || [])[1]; }, a = y(v[1], v[0]), b = y(v[0] + v[1]); if (a !== v[2] || b !== v[2]) { bad++; console.log('分かれた数の読み:', v.join(), a, b); } });
console.log(L.size + '文', bad ? '足りない ' + bad : 'OK'); process.exit(bad ? 1 : 0);
