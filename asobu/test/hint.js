// 3段階ヒントの点検：全部の段で、作れるか・①②に答えが出ていないか・③が解けるか・ふりがなの表に無い字がないか。 node asobu/test/hint.js（-v で段ごとの見本）
var Quiz = require('../js/quiz.js'), Hint = require('../js/hint.js'), Ruby = require('../js/ruby.js'), bad = 0, seen = {}, V = process.argv[2] === '-v';
function ng(k, t, x) { if (seen[k] > 3) return; seen[k] = (seen[k] || 0) + 1; bad++; console.log('NG', k, t, x && x.q); }
function nums(t) { return (String(t).match(/\d+(\.\d+)?/g) || []); }
var i = 7, r = function () { i = (i * 16807) % 2147483647; return i / 2147483647; }, han = new Set();
for (var st = 1; st <= Quiz.MAX; st++) for (var n = 0; n < 4000; n++) {
  var x = Quiz.make(st, r), h = Hint.make(st, x), k = '段' + st; if (!h) { ng(k, 'ヒントが無い ' + x.k, x); continue; }
  var front = h.look + ' ' + h.say + ' ' + JSON.stringify(h.show.l || ''), all = [h.look, h.say].concat(h.show.l || []), last = h.steps[h.steps.length - 1];
  if (/undefined|NaN|null|-\d/.test(front + JSON.stringify(h.steps) + JSON.stringify(h.show).replace('"s":-1', ''))) ng(k, 'おかしな値 ' + JSON.stringify(h), x);
  if (last.a !== x.a || last.c.indexOf(x.a) < 0) ng(k, '最後が もとの答えでない', x);
  // 10のまとまり・1/4・直角90° は、説明の言葉として出るので数えない
  nums(x.a).forEach(function (v) { if (nums(front).indexOf(v) >= 0 && nums(x.q).indexOf(v) < 0 && x.a.length > 1 && ['1/', '10', '90°', '0.1', '0.01'].indexOf(x.a.replace(/^1\/\d+/, '1/')) < 0) ng(k, '①②に答えの数 ' + v + '：' + front, x); });
  h.steps.forEach(function (s, j) {
    if (s.c.indexOf(s.a) < 0 || s.c.length < 2 || new Set(s.c).size !== s.c.length) ng(k, '選ぶもの ' + JSON.stringify(s), x);
    var m = /(?:^|[：。])(?:[^。：]*?)(\d+) ([＋−×÷]) (\d+)(?: ([＋−]) (\d+))?(?:（くり上がり）|（貸した分）)? は？/.exec(s.q); if (m) { var a = +m[1], b = +m[3], z = { '＋': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]]; if (m[4]) z += (m[4] === '＋' ? 1 : -1) * m[5]; if (j < h.steps.length - 1 && String(z) !== s.a) ng(k, '計算ちがい ' + s.q + s.a, x); }
    all.push(s.q, s.n, s.a);
  });
  all.forEach(function (t) { if (Ruby.HAN.test(t)) han.add(t.replace(/[\d.]+/g, '0')); });
  if (V && n < 3) console.log(k, '｜', x.q, '＝', x.a, '\n  ①', h.look, '\n  ②', JSON.stringify(h.show), h.say, '\n  ③', h.steps.map(function (s) { return s.q + '［' + s.c.join('・') + '］' + s.a + (s.n ? '→' + s.n : ''); }).join(' ／ '));
}
Hint.NAME.forEach(function (t) { han.add(t); }); var s = {}; Hint.log(s, { st: 3, lv: 2, m: 1 }); if (s.hint.st[3].lv.join() !== '0,1,0' || s.hint.l.length !== 1) ng('記録', '合わない');
module.exports = han; if (require.main === module) { console.log(bad ? 'NG ' + bad : 'OK 全部の段（' + Quiz.MAX + '）'); process.exit(bad ? 1 : 0); }
