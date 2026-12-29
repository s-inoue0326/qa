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
    var m = /(?:^|[：。])(?:[^。：]*?)(\d+) ([＋−×÷]) (\d+)(?: ([＋−]) (\d+))?(?:（くり上がり）|（くり下げた分）)? は？/.exec(s.q); if (m) { var a = +m[1], b = +m[3], z = { '＋': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]]; if (m[4]) z += (m[4] === '＋' ? 1 : -1) * m[5]; if (j < h.steps.length - 1 && String(z) !== s.a) ng(k, '計算ちがい ' + s.q + s.a, x); }
    if (/\d(こ)?と \d+で|わたすと、のこり|位をそろえてならべる|あまりをならべる|^答えは？$|合わせると、?$|大きい数は？$/.test(s.q)) ng(k, '何をするのか・どの数を使うのかが書いていない ' + s.q, x);   // 本人の決まり（README「ヒントの文の決まり」）
    all.push(s.q, s.n, s.a);
  });
  // まちがえた直後の一言：答えの数を言わない（問題や選んだ答えにある数は別）・短い。数字を変えた問題：同じ段で、別の問題
  x.c.forEach(function (c) { if (c === x.a) return; var t = Hint.miss(st, x, c); all.push(t); if (!t || /undefined|NaN|null/.test(t) || t.length > 34) ng(k, '一言 ' + t, x); nums(x.a).forEach(function (v) { if (nums(t.replace('2つ目', '')).indexOf(v) >= 0 && nums(x.q).indexOf(v) < 0 && nums(c).indexOf(v) < 0 && v !== '1' && v !== '10') ng(k, '一言に答え ' + t, x); }); });
  if (n < 150) { var u = Quiz.similar(st, x.k, r); if (!u || u.k === x.k || u.c.indexOf(u.a) < 0 || !Hint.make(st, u)) ng(k, '数字を変えた問題 ' + x.k, u || x); if (V && n < 3) console.log('  もう一度', u.q, '｜一言', x.c.filter(function (c) { return c !== x.a; }).map(function (c) { return c + '→' + Hint.miss(st, x, c); }).join(' ／ ')); }
  all.forEach(function (t) { if (Ruby.HAN.test(t)) han.add(t.replace(/[\d.]+/g, '0')); });
  if (V && n < 3) console.log(k, '｜', x.q, '＝', x.a, '\n  ①', h.look, '\n  ②', JSON.stringify(h.show), h.say, '\n  ③', h.steps.map(function (s) { return s.q + '［' + s.c.join('・') + '］' + s.a + (s.n ? '→' + s.n : ''); }).join(' ／ '));
}
Hint.NAME.forEach(function (t) { han.add(t); }); var s = {}; Hint.log(s, { st: 3, lv: 2, m: 1 }); if (s.hint.st[3].lv.join() !== '0,1,0' || s.hint.l.length !== 1) ng('記録', '合わない');
// 「数字を変えて もう一度」の出番：2問あとに出る・自力で合えば終わり・合わなければ2回まで
var g = {}, t2 = function (b, st, good) { Hint.after(g, b, st, 'k' + st, good); return Hint.due(g); }; t2(null, 3, false); if (Hint.due(g)) ng('もう一度', 'すぐ出た'); t2(null, 5, true); var d1 = t2(null, 5, true); if (!d1 || d1.st !== 3) ng('もう一度', '2問あとに出ない');
if (t2(d1, 3, true) || g.hint.q.length || g.hint.st[3].re.join() !== '1,1') ng('もう一度', '合っても終わらない'); t2(null, 3, false); for (var c9 = 0, w9 = 0; w9 < 30; w9++) { d1 = Hint.due(g); if (d1) c9++; t2(d1, d1 ? 3 : 5, !d1); } if (c9 !== 3 || g.hint.q.length) ng('もう一度', '終わらない ' + c9);
module.exports = han; if (require.main === module) { console.log(bad ? 'NG ' + bad : 'OK 全部の段（' + Quiz.MAX + '）'); process.exit(bad ? 1 : 0); }
