// べんきょうの もんだいを1問つくる部品。画面・音・保存には触らない（戦いの手番ごとに ui.js が使う）。
// 中身を替えるときは SETS だけを替える：1つ＝1段、make(乱数) → { k: 問題の名前（別の日にまた出たかを見る）, q: 問い, a: 答え, c: えらぶもの（答えを入れて4つ。3つだと、たまたま当たりやすい：本人 2026-12-28）, see: 目で見て分かる絵 }
// see は { t: 'add'（a と b を合わせる）/ 'sub'（のこり a、とった分 b）/ 'mul'（a こずつ b つ）, n: [a, b] }
(function (root) {
  'use strict';
  function range(lo, hi, r) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function shuffle(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function near(n, d, r) { var c = [n]; shuffle(d, r).concat([1, -1, 2, -2, 3]).forEach(function (x) { if (c.length < 4 && n + x > 0 && c.indexOf(n + x) < 0) c.push(n + x); }); return c.map(String); }   // よくある まちがいに近い数
  var ONE = [-2, -1, 1, 2], TEN = [-10, -1, 1, 10], TENS = [-20, -10, 10, 20], HUN = [-100, -10, 10, 100];
  function plus(a, b, d, r) { return { k: a + '+' + b, q: a + ' ＋ ' + b + ' は？', a: String(a + b), c: near(a + b, d, r), see: { t: 'add', n: [a, b] } }; }
  function minus(a, b, d, r) { return { k: a + '-' + b, q: a + ' − ' + b + ' は？', a: String(a - b), c: near(a - b, d, r), see: { t: 'sub', n: [a - b, b] } }; }
  function times(rows, r) { return mul(rows[range(0, rows.length - 1, r)], range(2, 9, r), r); }
  function mul(a, b, r) { return { k: a + 'x' + b, q: a + ' × ' + b + ' は？', a: String(a * b), c: near(a * b, [-a, a, -1, 1], r), see: { t: 'mul', n: [a, b] } }; }
  var SETS = [
    function (r) { var a = range(1, 9, r); return { k: '10-' + a, q: a + 'に いくつ たすと 10？', a: String(10 - a), c: near(10 - a, ONE, r), see: { t: 'add', n: [a, 10 - a] } }; },   // 10をつくる
    function (r) { var a = range(2, 10, r), b = range(1, a - 1, r); return r() < 0.5 ? plus(a - b, b, ONE, r) : minus(a, b, ONE, r); },     // 10までの たし・ひき
    function (r) { var a = range(2, 9, r); return plus(a, range(11 - a, 9, r), ONE, r); },                                              // くりあがり
    function (r) { var a = range(11, 18, r); return minus(a, range(a - 9, 9, r), ONE, r); },                                            // くりさがり
    function (r) { var a = range(11, 89, r), b = range(1, 9, r); return r() < 0.5 ? plus(a, b, TEN, r) : minus(a, b, TEN, r); },         // 2けた と 1けた
    function (r) { var a = range(11, 79, r), b = range(11, 89 - Math.min(a, 78), r); return r() < 0.5 ? plus(a, b, TEN, r) : minus(a + b, b, TEN, r); },   // 2けた と 2けた
    function (r) { return times([2, 5], r); },                                                                                          // 九九：2と5の段から
    function (r) { return times([2, 5, 3, 4], r); },
    function (r) { return times([3, 4, 6, 7, 8, 9], r); },
    function (r) { return hole(range(2, 9, r), range(2, 9, r), r); },  // 10 あなあき九九（わり算の入口）
    function (r) { var a = range(1, 7, r), b = range(1, 9 - a, r), c = range(1, a + b, r); return r() < 0.5 && a + b < 10 ? calc(a + ' ＋ ' + b + ' ＋ ' + (c = range(1, 10 - a - b, r)), a + b + c, ONE, [a + ' ＋ ' + b + ' ＝ ' + (a + b), (a + b) + ' ＋ ' + c + ' ＝ ' + (a + b + c)], r) : calc(a + ' ＋ ' + b + ' − ' + c, a + b - c, ONE, [a + ' ＋ ' + b + ' ＝ ' + (a + b), (a + b) + ' − ' + c + ' ＝ ' + (a + b - c)], r); },   // 11 3つの数
    function (r) { var a = range(1, 8, r), b = range(1, 9 - a, r); return r() < 0.5 ? calc(a * 10 + ' ＋ ' + b * 10, (a + b) * 10, TENS, ['10が ' + a + 'こと ' + b + 'こで ' + (a + b) + 'こ'], r) : calc((a + b) * 10 + ' − ' + b * 10, a * 10, TENS, ['10が ' + (a + b) + 'こから ' + b + 'こ へって ' + a + 'こ'], r); },   // 12 何十の計算
    function (r) { var b = range(2, 9, r), c = range(11, b + 9, r), a = c - b; return r() < 0.5 ? ask(b + ' ＋ □ ＝ ' + c, a, ONE, [c + ' − ' + b + ' ＝ ' + a], r) : ask(c + ' − □ ＝ ' + a, b, ONE, [c + ' − ' + a + ' ＝ ' + b], r); },   // 13 □に入る数
    function (r) { var t = range(2, 9, r), a = range(1, 8, r), b = range(1, 9 - a, r); return r() < 0.5 ? plus(t * 10 + a, b, TEN, r) : minus(t * 10 + a + b, b, TEN, r); },   // 14 2けたと1けた（くり上がりなし）
    function (r) { var a = range(2, 9, r), b = range(11 - a, 9, r); return r() < 0.4 ? (r() < 0.5 ? calc(a * 10 + ' ＋ ' + b * 10, (a + b) * 10, TENS, ['10が ' + a + 'こと ' + b + 'こで ' + (a + b) + 'こ'], r) : calc((a + b) * 10 + ' − ' + b * 10, a * 10, TENS, ['10が ' + (a + b) + 'こから ' + b + 'こ へって ' + a + 'こ'], r)) : over(range(21, 98, r), r); },   // 15 100をこえる計算
    function (r) { var a = range(1, 8, r), b = range(1, 9 - a, r); return r() < 0.5 ? plus(10 + a, b, ONE, r) : minus(10 + a + b, b, ONE, r); },   // 16 10といくつ
    function (r) { return times([6, 7], r); }, function (r) { return times([8, 9], r); },          // 17・18 九九
    function (r) { return UNIT2[range(0, UNIT2.length - 1, r)](r); }, function (r) { return UNIT3[range(0, UNIT3.length - 1, r)](r); },   // 19 長さ・かさ・時間（2年） 20 長さ・重さ・時間（3年）
    function (r) { var b = range(2, 9, r), q = range(1, 9, r); return calc(b * q + ' ÷ ' + b, q, ONE, [b + ' × □ ＝ ' + b * q, b + ' × ' + q + ' ＝ ' + b * q], r); },   // 21 わり算
    function (r) { var b = range(3, 9, r), q = range(2, 9, r), m = range(1, b - 1, r); return divrem(b, q, m, r); },   // 22 あまりのある わり算
    function (r) { var a = range(125, 799, r), b = range(115, 998 - a, r); return calc(a + ' ＋ ' + b, a + b, HUN, column(a, b, 1), r); },   // 23 3けたの たし算
    function (r) { var a = range(311, 998, r), b = range(115, a - 101, r); return calc(a + ' − ' + b, a - b, HUN, column(a, b, -1), r); },   // 24 3けたの ひき算
    function (r) { return split(range(12, 98, r), range(2, 9, r), r); }, function (r) { return split(range(112, 498, r), range(2, 9, r), r); },   // 25・26 かけ算の筆算
    function (r) { return two(range(12, 49, r), range(11, 39, r), r); },   // 27 2けた×2けた
    function (r) { var a = range(2, 69, r), b = range(2, 30, r); if (r() < 0.5) { a += b; return dec(a + '', a, b, -1, r); } return dec('', a, b, 1, r); },   // 28 小数
    function (r) { var d = range(3, 9, r), a = range(1, d - 2, r), b = range(1, d - 1 - a, r), up = r() < 0.5; var n = up ? a + b : a, x = up ? a + '/' + d + ' ＋ ' + b + '/' + d : (a + b) + '/' + d + ' − ' + b + '/' + d;
      return pickText(x + ' は？', n + '/' + d, [n + '/' + d * 2, (n + 1) + '/' + d, (n > 1 ? n - 1 : n + 2) + '/' + d], ['分母は そのまま、分子だけ 計算する', (up ? a + ' ＋ ' + b : (a + b) + ' − ' + b) + ' ＝ ' + n], x, r); },   // 29 分数
    function (r) { return word(0, r); }, function (r) { return word(1, r); }, function (r) { return word(2, r); },   // 30〜32 文章題（1年・2年・3年）
    // 33〜44 小学4年
    function (r) { var b = range(2, 7, r); return longdiv(b, range(11, Math.floor(98 / b), r), r); }, function (r) { var b = range(3, 9, r); return longdiv(b, range(Math.ceil(101 / b), Math.min(199, Math.floor(990 / b)), r), r); },   // 33・34 わり算の筆算
    function (r) { var a = range(4, 32, r) * 5, t = r() < 0.5 ? 180 : 360, w = t === 180 ? '一直線' : '1回転'; if (t === 360) a += range(8, 34, r) * 5; return pickText(w + 'の角から ' + a + '°をとると、のこりは何度？', (t - a) + '°', [(t - a + 10) + '°', (t - a > 10 ? t - a - 10 : t - a + 20) + '°', (t - a + 5) + '°'], [w + 'の角は ' + t + '°', t + ' − ' + a + ' ＝ ' + (t - a)], t + '-' + a, r); },   // 35 角
    function (r) { return mixed(r); },   // 36 計算のじゅんじょ
    function (r) { var u = r() < 0.5 ? 1000 : 10000, n = range(12, 97, r) * u + range(1, 9, r) * u / 10 + range(1, 9, r) * u / 100, x = Math.floor(n / u), d = Math.floor(n % u / (u / 10)), up = d >= 5 ? 1 : 0, nm = u === 1000 ? '千' : '一万', f = function (v) { return String(v * u); };
      return pickText(n + 'を 四捨五入して、' + nm + 'の位までのがい数にすると？', f(x + up), [f(x + 1 - up), f(x + up + (up ? 1 : -1)), f(x + 10)], [nm + 'の位の1つ下の数字は ' + d, up ? '5・6・7・8・9は 切り上げ' : '0・1・2・3・4は 切り捨て'], n + 'r' + u, r); },   // 37 がい数
    function (r) { var b = range(12, 39, r), q = range(2, 9, r); return calc(b * q + ' ÷ ' + b, q, ONE, [b + ' × ' + q + ' ＝ ' + b * q], r); },   // 38 2けたで わる
    function (r) { var a = range(3, 19, r), b = range(3, 12, r); if (a === b) a++; return pickText('たて ' + a + 'cm、よこ ' + b + 'cmの長方形の面積は？', a * b + '㎠', [(a + b) * 2 + '㎠', (a * b + a) + '㎠', (a * b - b) + '㎠', (a * b + 10) + '㎠'], ['長方形の面積 ＝ たて × よこ', a + ' × ' + b + ' ＝ ' + a * b], 'S' + a + 'x' + b, r); },   // 39 面積
    function (r) { var a = range(105, 899, r), b = range(12, 480, r), up = r() < 0.5; if (!up && b > a) { var z = a; a = b; b = z; } if (a === b) a++; var n = up ? a + b : a - b, x = hun(a) + (up ? ' ＋ ' : ' − ') + hun(b); return pickText(x + ' は？', hun(n), [hun(n + 10), hun(n > 10 ? n - 10 : n + 20), hun(n + 1), hun(n + 100)], ['0.01 が ' + a + 'こと ' + b + 'こ', a + (up ? ' ＋ ' : ' − ') + b + ' ＝ ' + n, '0.01 が ' + n + 'こで ' + hun(n)], x, r); },   // 40 小数（1/100の位）
    function (r) { var a = range(12, 98, r), b = range(2, 9, r); if (a % 10 === 0) a++; if (r() < 0.5) return decx(one(a) + ' × ' + b, a * b, ['0.1 が ' + a + 'こ', a + ' × ' + b + ' ＝ ' + a * b, '0.1 が ' + a * b + 'こで ' + one(a * b)], r); return decx(one(a * b) + ' ÷ ' + b, a, ['0.1 が ' + a * b + 'こ', a * b + ' ÷ ' + b + ' ＝ ' + a, '0.1 が ' + a + 'こで ' + one(a)], r); },   // 41 小数×整数・小数÷整数
    function (r) { var d = range(3, 9, r), a = range(2, d * 2 - 1, r), b = range(Math.max(1, d + 1 - a), d * 2 - 1, r), up = r() < 0.5, p = up ? a : a + b, n = up ? a + b : a, x = p + '/' + d + (up ? ' ＋ ' : ' − ') + b + '/' + d, l = ['分母は そのまま', p + (up ? ' ＋ ' : ' − ') + b + ' ＝ ' + n]; if (n % d === 0) l.push(n + '/' + d + ' ＝ ' + n / d);
      return pickText(x + ' は？', n % d ? n + '/' + d : String(n / d), [n + '/' + d * 2, n + 1 === d || (n + 1) % d === 0 ? (n + 2) + '/' + d : (n + 1) + '/' + d, (n > 2 && (n - 1) % d ? n - 1 : n + 3) + '/' + d], l, x, r); },   // 42 1より大きい分数
    function (r) { return word4(r); },   // 43 文章題（4年）
    function (r) { var n = range(2, 98, r), w = range(0, 2, r), U = ['万', '億', '兆'], m = [10, 100][range(0, 1, r)]; if (n % 10 === 0) n++; var a = n * m, u = U[w]; return pickText(n + u + 'を ' + m + '倍した数は？', a + u, [n * (m === 10 ? 100 : 10) + u, (a + m) + u, r() < 0.34 ? (a - m) + u : a + (w < 2 ? U[w + 1] : '億')], [m + '倍すると、位が ' + (m === 10 ? 1 : 2) + 'つ上がる', n + ' × ' + m + ' ＝ ' + a], n + u + m, r); }   // 44 大きな数
  ];
  // see の t:'how' は 考え方の文（lines）。絵の代わりに そのまま並べて見せる
  function ask(x, n, d, lines, r) { return { k: x.replace(/ /g, ''), q: x + '。□に 入る数は？', a: String(n), c: near(n, d, r), see: { t: 'how', lines: lines } }; }
  function calc(x, n, d, lines, r) { var o = ask(x, n, d, lines, r); o.q = x + ' は？'; return o; }
  function pickText(q, a, wrong, lines, k, r) { var c = [a]; shuffle(wrong, r).concat(more(a)).forEach(function (x) { if (c.length < 4 && !c.some(function (y) { return same(x, y); })) c.push(x); }); return { k: k.replace(/ /g, ''), q: q, a: a, c: c, see: { t: 'how', lines: lines } }; }
  // 候補が足りない時の、近い数のまちがい。答え t の数字を1つだけ変えた物を、近い順に返す（形・単位・けたの丸めはそのまま）。分数は上の数、「あまり」は前の数、ほかは最後の数
  function more(t) {
    var s = String(t), l = [], m; s.replace(/\d+(?:\.\d+)?/g, function (v, i) { l.push([v, i]); }); if (!l.length) return []; m = /あまり|\//.test(s) ? l[l.length > 2 ? 1 : 0] : l[l.length - 1];
    var v = m[0], p = (v.split('.')[1] || '').length, e = Math.pow(10, p), n = Math.round(+v * e), min = s.charAt(m[1] + v.length) === '分' && /時/.test(s), z = p ? 0 : /0*$/.exec(v)[0].length, u = min ? n % 10 ? 5 : 10 : Math.pow(10, Math.min(z, v.length - 1));
    return [1, -1, 2, -2, 3, 4].map(function (k) { return n + k * u; }).filter(function (x) { return x > 0 && (!min || x < 60); }).map(function (x) { return s.slice(0, m[1]) + (p ? String(+(x / e).toFixed(p)) : x) + s.slice(m[1] + v.length); });
  }
  function over(a, r) { var b = range(101 - a, 98, r); return r() < 0.5 ? calc(a + ' ＋ ' + b, a + b, HUN, column(a, b, 1), r) : calc((a + b) + ' − ' + b, a, TEN, column(a + b, b, -1), r); }
  function column(a, b, s) {                     // 筆算：一の位から。くり上がり・くり下がりも書く
    var P = ['一', '十', '百'], o = [], c = 0; for (var i = 0; i < 3 && (a || b || c); i++) {
      var x = a % 10, y = b % 10, z = s > 0 ? x + y + c : x - y - c, t = P[i] + 'の位：' + (s > 0 ? x + ' ＋ ' + y + (c ? ' ＋ 1' : '') : (z < 0 ? x + 10 : x) + ' − ' + y + (c ? ' − 1' : '')) + ' ＝ ';
      if (s > 0) { o.push(t + z + (z > 9 ? '（1 くり上がる）' : '')); c = z > 9 ? 1 : 0; } else { o.push(t + (z < 0 ? z + 10 : z) + (z < 0 ? '（上の位から 10 借りる）' : '')); c = z < 0 ? 1 : 0; }
      a = (a - x) / 10; b = (b - y) / 10; } return o;
  }
  function split(a, b, r) { var p = [], l = [], u = 1, x = a; while (x) { if (x % 10) { p.unshift(x % 10 * u * b); l.unshift(x % 10 * u + ' × ' + b + ' ＝ ' + x % 10 * u * b); } x = Math.floor(x / 10); u *= 10; } if (p.length > 1) l.push(p.join(' ＋ ') + ' ＝ ' + a * b); return calc(a + ' × ' + b, a * b, [-10, 10, -b, b, -20, 20], l, r); }
  function two(a, b, r) { var t = b - b % 10, o = b % 10; return calc(a + ' × ' + b, a * b, [-10, 10, -a, a, -100, 100], (o ? [a + ' × ' + o + ' ＝ ' + a * o] : []).concat([a + ' × ' + t + ' ＝ ' + a * t], o ? [a * o + ' ＋ ' + a * t + ' ＝ ' + a * b] : []), r); }
  function divrem(b, q, m, r) { var n = b * q + m, f = function (x, y) { return x + ' あまり ' + y; }; return pickText(n + ' ÷ ' + b + ' は？', f(q, m), [f(q - 1, m + b), f(q, m < b - 1 ? m + 1 : m - 1 || m + 1), f(q + 1, m)], [b + ' × ' + q + ' ＝ ' + b * q, n + ' − ' + b * q + ' ＝ ' + m + '（あまりは ' + b + 'より小さい）'], n + ' ÷ ' + b, r); }
  function one(n) { return Math.floor(n / 10) + (n % 10 ? '.' + n % 10 : ''); }                      // 0.1 のいくつ分 → 小数
  function dec(_, a, b, s, r) { var n = a + s * b, x = one(a) + (s > 0 ? ' ＋ ' : ' − ') + one(b); return pickText(x + ' は？', one(n), [one(n + 1), one(n + 10), one(n > 1 ? n - 1 : n + 2), one(n > 10 ? n - 10 : n + 20)], ['0.1が ' + a + 'こと ' + b + 'こ', a + (s > 0 ? ' ＋ ' : ' − ') + b + ' ＝ ' + n + ' → ' + one(n)], x, r); }
  function conv(big, small, rate, a, b, r) { var n = a * rate + b, x = a + big + (b ? b + small : ''); return pickText(x + ' は 何' + small + '？', n + small, [(a * (rate === 10 ? 100 : rate / 10) + b) + small, (n + rate) + small, (a * rate + b * 10) + small, (n + (b ? -b : 1)) + small].filter(function (z) { return z !== n + small; }), ['1' + big + ' ＝ ' + rate + small, a + big + ' ＝ ' + a * rate + small].concat(b ? [a * rate + ' ＋ ' + b + ' ＝ ' + n] : []), x + '=' + small, r); }
  function clock(r) { var h = range(1, 10, r), m = range(1, 5, r) * 10, p = range(1, 5, r) * 10, t = h * 60 + m + p, f = function (x) { return Math.floor(x / 60) + '時' + (x % 60 ? x % 60 + '分' : ''); }; return pickText(f(h * 60 + m) + 'の ' + p + '分後は？', f(t), [f(t + 10), f(t - 10), f(t + 60)], ['60分で 1時間 すすむ', m + ' ＋ ' + p + ' ＝ ' + (m + p) + '分'], f(h * 60 + m) + '+' + p, r); }
  var UNIT2 = [function (r) { return conv('cm', 'mm', 10, range(2, 15, r), range(1, 9, r), r); }, function (r) { return conv('m', 'cm', 100, range(1, 5, r), range(1, 9, r) * 5, r); }, function (r) { return conv('L', 'dL', 10, range(1, 9, r), range(1, 9, r), r); }, function (r) { return conv('時間', '分', 60, 1, range(1, 5, r) * 10, r); }, clock];
  var UNIT3 = [function (r) { return conv('km', 'm', 1000, range(1, 5, r), range(1, 9, r) * 50, r); }, function (r) { return conv('kg', 'g', 1000, range(1, 5, r), range(1, 9, r) * 50, r); }, function (r) { return conv('分', '秒', 60, range(1, 3, r), range(1, 5, r) * 10, r); }, function (r) { return conv('時間', '分', 60, range(1, 3, r), range(1, 11, r) * 5, r); }, clock];
  var THING = ['りんご', 'カード', 'シール', 'どんぐり', 'ビー玉'];
  function word(g, r) {                          // 文章題。式を えらんでから 計算する力を見る
    var t = THING[range(0, THING.length - 1, r)], u = t === 'カード' || t === 'シール' ? 'まい' : 'こ', a, b, q, n, l, d;
    var w = g === 0 ? range(0, 2, r) : g === 1 ? range(0, 3, r) : range(3, 6, r);
    if (w < 3) { a = g ? range(18, 60, r) : range(4, 9, r); b = g ? range(12, 38, r) : range(2, 9, r); d = g ? TEN : ONE; if (w === 1 && b >= a) { var z = a; a = b + 1; b = z; } if (w === 2) { n = a; a = a + b; }
      if (w === 0) { q = t + 'が ' + a + u + 'あります。' + b + u + 'もらうと、ぜんぶで何' + u + '？'; n = a + b; l = [a + ' ＋ ' + b + ' ＝ ' + n]; }
      if (w === 1) { q = 'わたしは ' + t + 'を ' + a + u + '、友だちは ' + b + u + '持っています。ちがいは何' + u + '？'; n = a - b; l = [a + ' − ' + b + ' ＝ ' + n]; }
      if (w === 2) { q = t + 'が ' + a + u + 'あります。' + b + u + '使うと、のこりは何' + u + '？'; l = [a + ' − ' + b + ' ＝ ' + n]; } }
    else { a = range(2, 9, r); b = range(2, 9, r); d = ONE.concat([-a, a]);
      if (w === 3) { q = t + 'を 1人に ' + a + u + 'ずつ、' + b + '人にくばります。ぜんぶで何' + u + '？'; n = a * b; l = ['1人分 × 人数', a + ' × ' + b + ' ＝ ' + n]; }
      if (w === 4) { q = t + a * b + u + 'を ' + a + '人で同じ数ずつ分けます。1人分は何' + u + '？'; n = b; l = [a * b + ' ÷ ' + a + ' ＝ ' + b]; d = ONE; }
      if (w === 5) { q = t + a * b + u + 'を ' + a + u + 'ずつ ふくろに入れます。ふくろは何まい？'; n = b; l = [a * b + ' ÷ ' + a + ' ＝ ' + b]; d = ONE; }
      if (w === 6) { b = range(11, 29, r); q = t + 'の ふくろが ' + a + 'ふくろあります。1ふくろに ' + b + u + '入っています。ぜんぶで何' + u + '？'; n = a * b; l = ['1ふくろ分 × ふくろの数', b + ' × ' + a + ' ＝ ' + n]; d = [-10, 10, -a, a]; } }
    var o = calc('', n, d, l, r); o.k = 'w' + g + w + ':' + a + ',' + b; o.q = q; return o;
  }
  function longdiv(b, q, r) { var n = b * q, l = [], c = 0; String(n).split('').forEach(function (x) { c = c * 10 + +x; var y = Math.floor(c / b); if (y || l.length) l.push(c + ' ÷ ' + b + ' → ' + y + (c % b ? '、のこり ' + c % b : '')); c %= b; }); l.push('たしかめ：' + b + ' × ' + q + ' ＝ ' + n); return calc(n + ' ÷ ' + b, q, [-10, -1, 1, 10], l, r); }
  function hun(n) { return String(Math.floor(n / 100)) + (n % 100 ? '.' + ('0' + n % 100).slice(-2).replace(/0$/, '') : ''); }   // 0.01 のいくつ分 → 小数
  function decx(x, n, l, r) { return pickText(x + ' は？', one(n), [n % 10 ? String(n) : one(n + 1), one(n + 10), one(n > 10 ? n - 10 : n + 20), one(n + 1)], l, x, r); }
  function mixed(r) {                              // かけ算・わり算が先、（ ）の中が いちばん先
    var a = range(5, 40, r), b = range(2, 9, r), c = range(2, 9, r), w = range(0, 2, r), n, x, e, l;
    if (w === 0) { x = a + ' ＋ ' + b + ' × ' + c; n = a + b * c; e = (a + b) * c; l = ['かけ算が先', b + ' × ' + c + ' ＝ ' + b * c, a + ' ＋ ' + b * c + ' ＝ ' + n]; }
    if (w === 1) { a += b * c; x = a + ' − ' + b + ' × ' + c; n = a - b * c; e = (a - b) * c; l = ['かけ算が先', b + ' × ' + c + ' ＝ ' + b * c, a + ' − ' + b * c + ' ＝ ' + n]; }
    if (w === 2) { a = range(3, 19, r); x = '（' + a + ' ＋ ' + b + '） × ' + c; n = (a + b) * c; e = a + b * c; l = ['（ ）の中が先', a + ' ＋ ' + b + ' ＝ ' + (a + b), (a + b) + ' × ' + c + ' ＝ ' + n]; }
    return pickText(x + ' は？', String(n), [String(e), String(n + 10), String(n + c)], l, x, r);
  }
  function word4(r) {
    var w = range(0, 2, r), a, b, c, t = THING[range(0, THING.length - 1, r)], u = t === 'カード' || t === 'シール' ? 'まい' : 'こ';
    if (w === 0) { b = range(3, 8, r); a = range(12, 48, r); return pickText(t + 'が ' + a * b + u + 'あります。' + b + '人で同じ数ずつ分けると、1人分は何' + u + '？', a + u, [(a + 1) + u, (a - 1) + u, (a + 10) + u], [a * b + ' ÷ ' + b + ' ＝ ' + a], 'w40:' + a + ',' + b, r); }
    if (w === 1) { a = range(3, 9, r) * 10; b = range(2, 6, r); c = b * a; c = c + (1000 - c) % 1000; return pickText(a + '円のえんぴつを ' + b + '本買って、' + c + '円出しました。おつりは何円？', (c - a * b) + '円', [(c - a) + '円', (c - a * b + 10) + '円', a * b + '円', (c - a * b + 100) + '円'], ['代金：' + a + ' × ' + b + ' ＝ ' + a * b, 'おつり：' + c + ' − ' + a * b + ' ＝ ' + (c - a * b)], 'w41:' + a + ',' + b, r); }
    a = range(2, 9, r); b = range(2, 9, r); return pickText('赤いリボンは ' + a + 'm、青いリボンは ' + a * b + 'mです。青は赤の何倍？', b + '倍', [(a * b - a || b + 2) + '倍', (b + 1) + '倍', (b > 2 ? b - 1 : b + 3) + '倍'], [a * b + ' ÷ ' + a + ' ＝ ' + b], 'w42:' + a + ',' + b, r);
  }
  function hole(a, b, r) { return { k: 'd' + a * b + '/' + a, q: a + ' × □ ＝ ' + a * b + '。□に 入る数は？', a: String(b), c: near(b, ONE, r), see: { t: 'mul', n: [a, b] } }; }
  // 前に まちがえた問題を、名前 k からもう一度つくる（とっくん用）。分からない名前なら null
  function again(step, k, r) {
    var w = /^(\d+)([＋−×])(\d+)$/.exec(k); if (w && step >= 23 && step <= 27) { var u = +w[1], v = +w[3]; x = w[2] === '×' ? (step === 27 ? two : split)(u, v, r) : calc(u + ' ' + w[2] + ' ' + v, w[2] === '＋' ? u + v : u - v, HUN, column(u, v, w[2] === '＋' ? 1 : -1), r); x.c = shuffle(x.c, r); return x; }
    if (step > 10) { for (var i = 0; i < 20000; i++) { x = SETS[step - 1](r); if (x.k === k) { x.c = shuffle(x.c, r); return x; } } x = SETS[step - 1](r); x.c = shuffle(x.c, r); return x; }   // 新しい段は、同じ名前が出るまで作る（出なければ 同じ段の別の問題）
    var m = /^(d?)(\d+)([-+x\/])(\d+)$/.exec(k), a = m && +m[2], b = m && +m[4], x; if (!m) return null;
    if (m[1]) x = hole(b, a / b, r); else if (step === 1 && a === 10) x = { k: k, q: b + 'に いくつ たすと 10？', a: String(10 - b), c: near(10 - b, ONE, r), see: { t: 'add', n: [b, 10 - b] } }; else x = m[3] === 'x' ? mul(a, b, r) : (m[3] === '+' ? plus : minus)(a, b, step > 4 ? TEN : ONE, r);
    x.c = shuffle(x.c, r); return x;
  }
  // 数字だけを変えた、同じ種類の問題（つまずいた問題が、自分の力で解けるようになったかを見る）。種類＝同じ段・同じ形・同じけた数・くり上がり（下がり）の有る無し。九九・わり算は同じ段の数。作れなければ null
  function kind(k) {
    var m = /^(\d+)x\d+$/.exec(k) || /^d\d+\/(\d+)$/.exec(k) || /^\d+÷(\d)$/.exec(k); if (m) return 'r' + m[1];
    m = /^(\d+)([-+＋−])(\d+)$/.exec(k); var c = ''; if (m) c = /[+＋]/.test(m[2]) ? m[1] % 10 + m[3] % 10 > 9 : m[1] % 10 < m[3] % 10;
    return k.replace(/^w\d+/, function (w) { return w.replace(/\d/g, function (d) { return 'abcdefghij'[d]; }); }).replace(/^w(.*),.*/, 'w$1').replace(/\d/g, '#') + c;
  }
  // 数字を入力して答える形にできるか。選択肢の「数字ではない所」が同じなら [前の字, 間の字…, 後の字] を返す（21こ・24こ → ['', 'こ']）。だめなら null（選ぶ形のまま）
  var NUM = /\d+(?:\.\d+)?/g;
  function bare(t) { return String(t).replace(/《[^》]*》/g, ''); }
  // 紙から読んだ全角の数（１４・３．０・１，２００・１／２）を、半角にそろえる。ほかの字は変えない
  function han(t) { return String(t).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/(\d)[．，](?=\d)/g, function (m, d) { return d + String.fromCharCode(m.charCodeAt(1) - 65248); }).replace(/(\d\s*)／(?=\s*\d)/g, '$1/'); }
  function flat(t) { return han(bare(t)); }
  // 答えが1つに決まらない問い（「□＋○＝10に あてはまる くみは？」は、3と7でも 4と6でも正しい）。数を入れる形にすると、正しい答えを まちがいにしてしまうので、選ぶ形で出す
  function many(q) {
    q = bare(q).replace(/\s/g, ''); var k = { '▢': '□', '◯': '○' }, o = {}; (q.match(/[□▢○◯△☆◇]/g) || []).forEach(function (c) { o[k[c] || c] = 1; }); if (Object.keys(o).length > 1) return true;
    return /(?:くみ|[^\d]組)[はを](どれ|なに|何|[？?]|えら|選|こた|答)|(れい|例)を|[＞＜><≧≦≠]|\d[^、。]{0,4}より(大きい|おおきい|小さい|ちいさい|多い|おおい|少ない|すくない)(数|かず)[はを]|\d[^、。]{0,3}(以上|以下|未満)の(数|かず|整数)[はを]|の(約数|倍数)[はを]|^(ぐう数|き数|偶数|奇数)[はを]/.test(q) && !/いくつ(ある|あり)|何(こ|個)/.test(q);
  }
  // 数を入れる形にしない答え：1,200 のように点を打った数（数の並び 100,200 と見分けられない）、6文字より長い数（レースの欄に入りきらない）、日付の 1/2（分数と見分けられない）、札の中に書き方だけがちがう同じ数がある物（1.20 と 1.2。書き方を聞いている）
  function hard(x) { var a = bare(x.a), g = function (t) { return bare(t).replace(/\s/g, ''); }; return /\d,\d/.test(a) || (a.match(NUM) || []).some(function (n) { return n.length > 6; }) || /^\s*\d+\/\d+\s*$/.test(a) && hizuke(x.q) || /\d\.\d/.test(flat(x.q)) && /書き方|かき方|かきかた|0を(取|と|消|け)|右はし/.test(flat(g(x.q))) || x.c.some(function (c) { return g(c) !== g(a) && !pick(c, a) && same(c, a); }); }
  // 札を見ないとくらべられない問い（一番大きい数は？）。何けた・カードで作る、は問いだけで解けるので入れない。ただし「次の中で」のように札を指していれば、入れる
  function kura(q) { q = flat(q).replace(/\s/g, ''); return ichi(q) && /(番|ばん|もっとも|最も)(大き|おおき|小さ|ちいさ|多|おお|少|すくな|長|なが|短|みじか|重|おも|軽|かる|安|やす|高|たか|低|ひく|近|ちか|遠|とお|早|速|はや|遅|おそ|広|ひろ|せま|古|ふる|新し|あたらし)/.test(q) && (!/けた|カード|作|つく/.test(q) || /(中|なか|うち)(で|から|の|に|、)|次の|つぎの|どれ/.test(q)); }
  function ichi(q) { return /いちばん|いち番|一番|一ばん|1番|1ばん|もっとも|最も/.test(flat(q).replace(/\s/g, '')); }
  // 日付を聞く問い（答えの 1/2 は、分数ではない）
  function hizuke(q) { q = bare(q).replace(/\s/g, ''); return /(何|なん)(月|がつ)(何|なん)(日|にち)/.test(q) || !/全体|何分の|なん分の|なんぶんの|分数/.test(q) && /何月|なんがつ|なんにち|なん月|何日|なん日|日づけ|日付|日は(どれ|何|なん)?(です|でしょう)?か?[？?。]?$|いつ(です|でしょう|かな|[？?。]|$)/.test(q); }
  function form(x) { if (many(x.q) || hard(x)) return null; var f = function (t) { return bare(t).split(NUM); }, a = f(x.a), k = a.join('#'); if (a.length < 2 || a.length > 3 || !x.c.every(function (c) { return f(c).join('#') === k; }) || /^[\-−]/.test(k)) return null; return a; }
  // 紙の問題用。選ぶ物の単位の書き方がちがう時（11ぴき・12ひき）も、答えが「数＋単位」なら数字で答えられる
  // 選ぶ物を見ないと答えられない問い（「いちばん大きい数はどれ？」で、数が問いの中に無い）は、選ぶ形のまま
  // 「男の子が 12人、女の子が 9人。どちらが なん人 おおい？」（答え「男の子が 3人」）は、どちらかをさわって、数を入れる（本人 2026-12-29「なぜ三択に」）。who＝選ぶ名前（答えの、数より前の字）、nm＝札の字、at＝さわった札（無ければ -1）
  function dochi(x) {
    var q = bare(x.q).replace(/\s/g, ''), l = x.c.map(function (c) { return /^([^\d]{1,40}?)(\d+(?:\.\d+)?)([^\d]{0,14})$/.exec(c); }), a = /^([^\d]{1,40}?)(\d+(?:\.\d+)?)([^\d]{0,14})$/.exec(x.a), who = [], nm = [], ok; if (!a || !l.every(Boolean) || !/どちら|どっち|だれ|どれ|どの/.test(q)) return null;
    ok = [a].concat(l).every(function (m) { var n = m[1].replace(/\s*(の\s*(ほう|方(《[^》]*》)?))?\s*(が|は)?\s*$/, ''), b = bare(n).replace(/\s/g, ''), i = nm.map(bare).map(function (t) { return t.replace(/\s/g, ''); }).indexOf(b); if (!b || q.indexOf(b) < 0) return false; if (i < 0) { who.push(m[1]); nm.push(n); } return true; });
    if (!ok || nm.length < 2 || nm.length > 3) return null; ok = nm.map(function (n, i) { return [q.indexOf(bare(n).replace(/\s/g, '')), who[i], n]; }).sort(function (y, z) { return y[0] - z[0]; });   // 札は、問題に出てくる順（正解がいつも左、にしない）
    var f = ['', a[3]]; f.who = ok.map(function (o) { return o[1]; }); f.nm = ok.map(function (o) { return o[2]; }); f.mid = /は\s*$/.test(a[1]) ? 'は' : /の\s*(ほう|方)/.test(bare(a[1])) ? 'の ほうが' : /が\s*$/.test(a[1]) ? 'が' : ''; f.at = -1; return f;
  }
  function formK(x) { if (hard(x)) return null; var W = dochi(x); if (W) return W; var q = bare(x.q).replace(/\s/g, '').replace(/[1１](?=番|ばん)/g, ''), a, b; if ((/どれ(?!だけ|くらい|ぐらい|ほど)|どっち|どちら|えら|選|正しい|ただしい|あう|合う/.test(q) || kura(x.q)) && (bare(x.a).match(NUM) || []).some(function (n) { return (q.match(NUM) || []).indexOf(n) < 0; })) return null; if (many(x.q)) return null; a = form(x); if (a) return a; b = bare(x.a).split(NUM); return b.length === 2 && !b[0].trim() && x.c.every(function (c) { c = bare(c).split(NUM); return c.length === 2 && !c[0].trim(); }) ? b : null; }
  // 紙の漢字の問題を、プリントと同じ形で答えるための形（本人 2026-12-28）。ほかの形は null（選ぶ形のまま）
  // 「…」の「せん」の 漢字は？ → { t: 'ji', ks: 書く漢字, pre・yomi・post: 文の中の書く所 }／「…」の「船」の よみは？ → { t: 'yomi', a: ひらがな, ok(入れた読み) }
  function hira(t) { return bare(t).replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 96); }).replace(/\s/g, ''); }
  function kaku(x) {
    var q = bare(x.q), a = bare(x.a).replace(/\s/g, ''), at = /「([^「」]*)」\s*[のをは]\s*(?:漢字|かん[字じ]|読み|よみ|ひらがな|(?:何|なん|どう)と?\s*[読よ])/.exec(q), qs = (q.match(/「[^「」]*」/g) || []).map(function (t) { return t.slice(1, -1); }), out = q.replace(/「[^「」]*」/g, '「」'), aim = at && at[1], sen = at && at.index ? qs[0] : '', KJ = /[一-龥々]/, i, m;
    if (!at || /「[^」]*「/.test(q) || /ちがう|ちがい|まちが|おなじ|同じ|なかま|仲間|いくつ|何個|画|部首|ぶしゅ|おくりがな|送りがな/.test(out)) return null;
    if (/^[ぁ-んァ-ヶー]{1,9}$/.test(a) && KJ.test(aim) && /(読み|よみ)(方|かた|がな)?\s*[はをがで]|(何|なん|どう)と?\s*(読|よ)(む|み)|ひらがなで/.test(out)) {
      a = hira(a); i = sen.indexOf(aim); var af = '', be = '';   // af・be＝聞かれた字のすぐ後ろ・前の かな。「待」だけ聞かれて「まつ」と入れても、文の中の読みとして合っていれば正解
      if (i >= 0) { af = hira((/^[ぁ-んァ-ヶー]*/.exec(sen.slice(i + aim.length)) || [''])[0]); be = hira((/[ぁ-んァ-ヶー]*$/.exec(sen.slice(0, i)) || [''])[0]); }
      return { t: 'yomi', a: a, ok: function (v) { v = hira(v); if (v === a) return true; var p = v.indexOf(a), b = v.slice(0, p), e = v.slice(p + a.length); return p >= 0 && be.slice(be.length - b.length) === b && af.slice(0, e.length) === e; } };
    }
    m = /^([一-龥々]{1,3})([ぁ-ん]{0,3})$/.exec(a); if (!m || !/漢字|かん字|かんじ/.test(out) || !/^[ぁ-んァ-ヶー]{1,10}$/.test(aim)) return null;
    var y = aim, tail = m[2]; if (tail) { if (y.slice(-tail.length) !== tail || y.length <= tail.length) return null; y = y.slice(0, -tail.length); }
    i = sen.indexOf(aim); if (i < 0 || sen.indexOf(aim, i + 1) >= 0) return { t: 'ji', ks: Array.from(m[1]), pre: sen ? '「' + sen + '」の ' : '', yomi: y, post: tail };   // 同じ読みが2か所ある文は、どちらか決められないので、文をそのまま前に出す
    return { t: 'ji', ks: Array.from(m[1]), pre: sen.slice(0, i), yomi: y, post: tail + sen.slice(i + aim.length) };
  }
  // 入力した数を、選択肢と同じ書き方にする。合っているかは same
  function typed(fm, v) { return (fm.who ? fm.who[fm.at] || '' : '') + fm.reduce(function (o, t, i) { return o + t + (i < v.length ? num(v[i]) : ''); }, ''); }
  // 数の書き方をそろえる：05 → 5、3.0 → 3
  function num(n) { n = String(n).replace(/^0+(?=\d)/, ''); return n.indexOf('.') < 0 ? n : n.replace(/\.?0+$/, ''); }
  // 選んだ札が、正しい答えか。書き方を聞く問題があるので、数の書き方はそろえない。同じ大きさの分数（2/4 と 1/2）だけは、どちらも正しい（q＝問い。日付を聞く問いでは、分数とみない）
  function pick(a, b, q) { a = bare(a); b = bare(b); if (a === b) return true; if (q && hizuke(q)) return false; var p = /^(\d+)\/(\d+)$/, x = p.exec(a), y = p.exec(b); return !!(x && y && +x[2] && +y[2] && x[1] * y[2] === y[1] * x[2]); }
  // 入れた数が、正しい答えと同じか。数を入れる形の時だけ使う。数は値でくらべ、数でない所（単位・「あまり」・「時」）は、すき間のほかは同じ字かをみる（3.0 と 3、3時05分 と 3時5分、１４まい と 14まい は同じ。14まい と 14こ はちがう）。数を入れる答え方を足す時も、必ずここでくらべる
  function same(a, b) { var k = function (t) { return flat(t).replace(NUM, function (n) { return '<' + num(n) + '>'; }).replace(/\s/g, ''); }; return pick(flat(a), flat(b)) || k(a) === k(b); }
  function similar(step, k, r) { var g = kind(k), f = function (v) { return v.replace(/\d+/g, '#'); }, x, y = null, z = null; for (var i = 0; i < 1500; i++) { x = SETS[step - 1](r); if (x.k === k) continue; if (kind(x.k) === g) { y = x; break; } if (!z && f(x.k) === f(k)) z = x; y = y || x; } if (y && kind(y.k) !== g && z) y = z; if (y) y.c = shuffle(y.c, r); return y; }
  // ---- 聞き方を変える ----
  // 同じ計算でも、式・言葉・場面・絵文字で聞き方を変える。名前 k と答えと選ぶ物は変えないので、ヒント・記録・特訓はそのまま使える。x.f＝聞き方の印（同じ聞き方を続けないため）
  // 足すとき：下の並びに1行足すだけ。{a}{b}{c}{n} に数が入る。答えは数字だけなので、「何こ」「何円」のように聞く。漢字は test/ruby.js で点検する
  var SAY = {
    add: ['w:{a}と {b}を 合わせると いくつ？', 'w:{a}より {b} 大きい数は？', 'どんぐりが {a}こと {b}こ。合わせて何こ？', '{a}人いる所に、{b}人来た。みんなで何人？', '青い車が {a}台、赤い車が {b}台。全部で何台？', '本を {a}ページ読んで、また {b}ページ読んだ。全部で何ページ？', '{a}cmのテープに、{b}cmのテープをつなぐと何cm？', '花が {a}本。{b}本ふえると何本？', '{a}円のガムと {b}円のあめ。合わせて何円？'],
    sub: ['w:{a}から {b}を 引くと いくつ？', 'w:{a}より {b} 小さい数は？', 'w:{a}は {b}より いくつ 大きい？', 'シールが {a}まい。{b}まい使うと、のこりは何まい？', '{a}人のうち、{b}人帰った。のこりは何人？', '赤い花が {a}本、白い花が {b}本。赤は何本多い？', '{a}cmのひもから {b}cm切ると、のこりは何cm？', 'ふうせんが {a}こ。{b}こ とんでいった。のこりは何こ？', '{a}円持っている。{b}円使うと、のこりは何円？'],
    mul: ['w:{a}の {b}つ分は いくつ？', 'w:{a}の {b}倍は いくつ？', '1さらに {a}こずつ、{b}さら分では何こ？', '1はこに {a}こ入っている。{b}はこで何こ？', '{a}人ずつの組が {b}組。みんなで何人？', '{a}cmのテープを {b}本つなぐと何cm？', '1日に {a}ページ読む。{b}日で何ページ？', '1まい {a}円の紙を {b}まい買うと何円？'],
    div: ['w:{b} × □ ＝ {a}。□に 入る数は？', 'w:{a}の中に、{b}は いくつ分ある？', 'クッキー {a}こを {b}人で同じ数ずつ分ける。1人何こ？', '{a}こを {b}こずつ ふくろに入れる。何ふくろ？', '{a}cmのひもを {b}cmずつ切ると何本？', '{a}ページの本を {b}日で同じだけ読む。1日何ページ？'],
    rem: ['あめ {a}こを {b}人で同じ数ずつ分ける。1人何こで、いくつあまる？', '{a}まいの紙を {b}まいずつ配る。何人分で、いくつあまる？', '{a}cmのひもを {b}cmずつ切る。何本で、いくつあまる？'],
    hole: ['w:{a}のだんで、答えが {n}になるのは {a} × いくつ？', 'w:{n}は {a}の 何倍？', '1ふくろに {a}こ。何ふくろで {n}こ？', '{a}人ずつの組を作る。{n}人なら何組？'],
    ten: ['w:10を 2つに 分ける。{a}と いくつ？', 'w:{a} ＋ □ ＝ 10。□に 入る数は？', 'w:10 − {a} は？', '10こ入る箱に {a}こ。あと何こ入る？', '10人のれる車に {a}人。あと何人のれる？', '10まいのうち {a}まい使った。のこりは何まい？'],
    three: { '＋＋': ['あめが {a}こと {b}こと {c}こ。全部で何こ？', '{a}人いた。{b}人来て、また {c}人来た。みんなで何人？'], '＋−': ['バスに {a}人。{b}人のって、{c}人おりた。今何人？', 'りんごが {a}こ。{b}こもらって、{c}こ食べた。今何こ？'] },
    more: ['w:{a}に いくつたすと {b}？', 'あめが {a}こ。何こかもらって {b}こになった。もらったのは何こ？', '{a}人いた。何人か来て {b}人になった。来たのは何人？'],
    less: ['w:{a}から いくつ引くと {b}？', 'あめが {a}こ。何こか食べて {b}こになった。食べたのは何こ？', '{a}人いた。何人か帰って {b}人になった。帰ったのは何人？'],
    dadd: ['w:{a}と {b}を 合わせると いくつ？', '水が {a}Lと {b}L。合わせて何L？', '{a}mのひもに {b}mのひもをつなぐと何m？', '{a}kgの箱と {b}kgの箱。合わせて何kg？'],
    dsub: ['w:{a}から {b}を 引くと いくつ？', '水が {a}L。{b}L使うと、のこりは何L？', '{a}mのひもから {b}m切ると、のこりは何m？', '赤いテープは {a}m、青いテープは {b}m。ちがいは何m？'],
    dmul: ['1本 {a}Lの水が {b}本。全部で何L？', '{a}mのひもを {b}本つなぐと何m？'], ddiv: ['{a}Lの水を {b}人で同じだけ分ける。1人何L？', '{a}mのひもを同じ長さで {b}本に切る。1本は何m？'],
    mix0: ['{a}円のガムを1つと、{b}円のあめを {c}こ買う。全部で何円？', '本を {a}ページ読んだ。明日から毎日 {b}ページ、{c}日読むと全部で何ページ？'], mix1: ['{a}円持って、{b}円のあめを {c}こ買った。のこりは何円？', 'シールが {a}まい。{b}まいずつ {c}人に配った。のこりは何まい？'], mix2: ['{a}円のガムと {b}円のあめを1組にして、{c}組買う。全部で何円？', '赤い花 {a}本と白い花 {b}本の花たばを {c}つ作る。花は全部で何本？'],
    area: ['たて {a}cm、よこ {b}cmのカードの面積は？', 'たて {a}cm、よこ {b}cmの紙。広さは何㎠？', '{a}cmと {b}cmの辺でできた長方形の面積は？'], angle: ['{t}°から {a}°をのぞくと、のこりは何度？', '{w}を2つの角に分けた。1つが {a}°のとき、もう1つは何度？']
  };
  // 文章題（word・word4）の場面。並びは w の番号ごと。{t}＝物、{u}＝数え方
  var TALE = {
    0: ['{t}を きのう {a}{u}、今日 {b}{u}集めました。合わせて何{u}？', '箱に {t}が {a}{u}入っています。{b}{u}足すと、全部で何{u}？', '兄は {t}を {a}{u}、弟は {b}{u}持っています。2人合わせて何{u}？', '{t}を {a}{u}ならべました。あと {b}{u}ならべると何{u}？'],
    1: ['{t}が 右の箱に {a}{u}、左の箱に {b}{u}。右は何{u}多い？', '{t}を {a}{u}集めたいです。今 {b}{u}あります。あと何{u}いる？', '姉は {t}を {a}{u}、妹は {b}{u}集めました。姉は何{u}多い？'],
    2: ['{t}が {a}{u}ありました。友だちに {b}{u}あげました。のこりは何{u}？', '箱の {t} {a}{u}のうち、{b}{u}取り出しました。箱には何{u}のこっている？', '{t}が {a}{u}あります。{b}{u}なくなると、何{u}になる？'],
    3: ['{t}が {a}{u}ずつ、{b}れつに ならんでいます。全部で何{u}？', '{t}を 1日に {a}{u}ずつ集めます。{b}日で何{u}？', '1つの箱に {t}が {a}{u}。{b}箱では何{u}？'],
    4: ['{n}{u}の {t}を、{a}つの箱に同じ数ずつ入れます。1箱は何{u}？', '{t}が {n}{u}あります。{a}日で同じ数ずつ使うと、1日何{u}？'],
    5: ['{n}{u}の {t}を、1人に {a}{u}ずつ配ります。何人に配れる？', '{t} {n}{u}を {a}{u}ずつ ならべると、何れつできる？'],
    6: ['{t}を 1人に {b}{u}ずつ、{a}人に配ります。全部で何{u}いる？', '{t}が {b}{u}入った箱が {a}箱。全部で何{u}？'],
    40: ['{n}{u}の {t}を、{b}つの箱に同じ数ずつ入れます。1箱は何{u}？', '{t} {n}{u}を {b}日で同じ数ずつ使います。1日に使うのは何{u}？'],
    41: ['1こ {a}円のあめを {b}こ買って、{c}円出しました。おつりは何円？', '{a}円のノートを {b}さつ買って、{c}円出しました。おつりは何円？'],
    42: ['ねこの重さは {a}kg、犬は {n}kgです。犬はねこの何倍？', '小さい箱に {a}こ、大きい箱に {n}こ入ります。大きい箱は小さい箱の何倍？']
  };
  var EMO = ['🍎', '🍪', '🍓', '🍩'];
  function rep(t, n) { return Array(n + 1).join(t); }
  function fill(t, o) { return t.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); }
  function say(x, list, o, r) { var i = range(0, list.length - 1, r), t = list[i], w = t.slice(0, 2) === 'w:'; x.q = fill(w ? t.slice(2) : t, o); x.f = w ? 'w' + i : 's' + i; return x; }
  function vary(step, x, r) {
    var k = x.k, m, e = EMO[range(0, EMO.length - 1, r)]; x.f = 'p'; if (r() < 0.3) return x;     // p＝もとの聞き方
    if (step === 1 && (m = /^10-(\d+)$/.exec(k))) { if (r() < 0.3) { x.q = rep(e, +m[1]) + ' あと何こで 10こ？'; x.f = 'e'; return x; } return say(x, SAY.ten, { a: m[1] }, r); }
    if ((m = /^w(4\d|\d\d):(\d+),(\d+)$/.exec(k))) {
      var w = m[1][0] === '4' ? +m[1] : +m[1][1], c = /、(\d+)円出/.exec(x.q), t = THING.filter(function (v) { return x.q.indexOf(v) >= 0; })[0]; return say(x, TALE[w], { t: t, u: t === 'カード' || t === 'シール' ? 'まい' : 'こ', a: m[2], b: m[3], n: m[2] * m[3], c: c && c[1] }, r); }
    if (step === 35 && (m = /^(\d+)-(\d+)$/.exec(k))) return say(x, SAY.angle, { t: m[1], a: m[2], w: m[1] === '180' ? '一直線' : '1回転' }, r);
    if ([28, 40, 41, 42].indexOf(step) < 0 && (m = /^(\d+)([-+＋−x×÷])(\d+)$/.exec(k))) {
      var a = +m[1], b = +m[3], s = '-−'.indexOf(m[2]) >= 0 ? 'sub' : '+＋'.indexOf(m[2]) >= 0 ? 'add' : m[2] === '÷' ? 'div' : 'mul';
      if (s === 'div' && a % b) return say(x, SAY.rem, { a: a, b: b }, r);
      if (r() < 0.35) { var q = s === 'add' && a + b <= 10 ? rep(e, a) + ' と ' + rep(e, b) + ' 合わせて何こ？' : s === 'sub' && a <= 10 ? rep(e, a) + ' ' + b + 'こ食べた。のこりは何こ？' : s === 'mul' && a * b <= 16 ? Array(b).join(rep(e, a) + '　') + rep(e, a) + ' 全部で何こ？' : ''; if (q) { x.q = q; x.f = 'e'; return x; } }
      var l = SAY[s]; if ((s === 'add' || s === 'sub') && Math.min(a, b) < 10) l = l.slice(0, -1);    // 1けたの円は使わない
      if (s === 'mul') l = l.filter(function (t) { return !(b > 9 && /つ分/.test(t) || a > 20 && /さら/.test(t)); });
      return say(x, l, { a: a, b: b }, r); }
    if ((m = /^d(\d+)\/(\d+)$/.exec(k))) return say(x, SAY.hole, { n: m[1], a: m[2] }, r);
    if ((m = /^(\d+)＋(\d+)([＋−])(\d+)$/.exec(k))) return say(x, SAY.three['＋' + m[3]], { a: m[1], b: m[2], c: m[4] }, r);
    if ((m = /^(\d+)＋□＝(\d+)$/.exec(k))) return say(x, SAY.more, { a: m[1], b: m[2] }, r);
    if ((m = /^(\d+)−□＝(\d+)$/.exec(k))) return say(x, SAY.less, { a: m[1], b: m[2] }, r);
    if ((m = /^(\d+(?:[.\/]\d+)?)([＋−×÷])(\d+(?:[.\/]\d+)?)$/.exec(k))) return say(x, SAY[{ '＋': 'dadd', '−': 'dsub', '×': 'dmul', '÷': 'ddiv' }[m[2]]], { a: m[1], b: m[3] }, r);
    if ((m = /^(\d+)([＋−])(\d+)×(\d+)$/.exec(k))) return say(x, SAY[m[2] === '＋' ? 'mix0' : 'mix1'], { a: m[1], b: m[3], c: m[4] }, r);
    if ((m = /^（(\d+)＋(\d+)）×(\d+)$/.exec(k))) return say(x, SAY.mix2, { a: m[1], b: m[2], c: m[3] }, r);
    if ((m = /^S(\d+)x(\d+)$/.exec(k))) return say(x, SAY.area, { a: m[1], b: m[2] }, r);
    if (step === 44 && (m = /^(\d+\D)を (\d+)倍した数は？$/.exec(x.q))) return say(x, ['w:{a}の {b}倍は？', 'w:{a}を {b}こ集めた数は？'], { a: m[1], b: m[2] }, r);
    if (step === 37 && (m = /^(\d+)を .+、(\D+)の位まで/.exec(x.q))) return say(x, ['w:{a}は およそいくつ？ {b}の位までのがい数で答えよう。', '{a}人が来た。{b}の位までのがい数にすると約何人？'], { a: m[1], b: m[2] }, r);
    if ((m = /^(.+) は 何(\D+)？$/.exec(x.q))) return say(x, ['w:{x}を {u}だけで表すと？', 'w:{x} ＝ □{u}。□に 入る数は？'], { x: m[1], u: m[2] }, r);
    if ((m = /^(\d+時\d+分)の (\d+)分後は？$/.exec(x.q))) return say(x, ['今 {t}。{p}分たつと、何時何分？', '{t}に家を出て、{p}分歩いた。着いたのは？', '{t}から {p}分間 遊んだ。終わったのは？'], { t: m[1], p: m[2] }, r);
    return x;
  }
  // ---- 答えが、問題の文に そのまま書いてある問題（本人 2026-12-30「お皿に4個乗ってて、答えもお皿に4個乗ってるって、もう文章に書いてる」） ----
  // 「おさらが 3まい。どの おさらにも いちごが 4こ。1まいに 何こずつ？」のように、写すだけで答えになる物は、そのまま1問では出さない。x＝[問い, 答え, ちがう答え, ちがう答え, 考え方]
  //   かけ算の「1つ分」「いくつ分」を聞く物 → { x: 全部の数を聞く問題, e: 4つめの選択肢, z: { ireru 入れ物, mono 中の物（人だけ書く。ほかは空＝絵はブロック。文から読んだ名前で、ちがう物の絵を出さないため）, hitotsu, ikutsu, tani 数え方, kazoe 入れ物の数え方 } }。画面は z を見て、1つ分→いくつ分→全部 の順に聞く（kzSteps）
  //   ほかの物 → { drop: 1 }（使わない）／写すだけではない物 → null
  var KZ = '(まい|枚|つ|はこ|箱|ふくろ|袋|さら|皿|人|本|ほん|台|だい|れつ|列|くみ|組|かご|こ|個)', IRE = [['さら', /さら|皿/], ['はこ', /はこ|箱/], ['ふくろ', /ふくろ|袋/], ['かご', /かご/]];
  function kaite(x) {
    var q = han(x[0]).trim(), a = /^(\d{1,3})\s*([^\d\s]{0,4}?)(ずつ|分)?$/.exec(flat(x[1]).trim()), cut = q.replace(/[。\s]+$/, '').lastIndexOf('。'); if (!a || cut < 0) return null;
    var body = q.slice(0, cut + 1), bb = bare(body), ask = bare(q.slice(cut + 1)).replace(/\s/g, ''), N = +a[1], u = a[2], P = 0, G = 0, tani = '', kazo = '', m, l = [], r;
    if (/いくつ分|(何|なん)[^\d、。]{1,4}分/.test(ask)) r = 'ikutsu'; else if (/1つ分/.test(ask) || /1[^\d、。]{1,4}(に|には|は|の).*(何|なん|いくつ).*ずつ/.test(ask)) r = 'hitotsu';
    if (!r) {                                      // かけ算でない物：同じ「数＋単位」が文にあり、くらべる・計算する問いではなく、文の数から計算しても出ない
      if (!u || !new RegExp('(^|[^\\d.])' + N + '\\s*' + u.replace(/[^぀-ヿ一-龥a-zA-Z]/g, '.')).test(bb) || /どちら|どっち|だれ|どれ|どの|いちばん|一番|多|おお|少|すくな|大き|小さ|ちいさ|長|なが|短|みじか|重|おも|軽|かる|ちがい|のこ|残|ぜんぶ|全部|あわせ|合わせ|みんな|あと|はじめ|初め|もと|□|位|くらい|倍/.test(ask)) return null;
      l = (bb.match(NUM) || []).map(Number); return l.some(function (v, i) { return l.some(function (w, j) { return i !== j && (v + w === N || Math.abs(v - w) === N || v * w === N && v !== 1 && w !== 1 || w > 1 && v / w === N); }); }) ? null : { drop: 1 };
    }
    var t = bb.replace(/(^|[^\d＋])1(?=\s*[^\d\s＋])/g, '$1'), e = /(\d+)((?:\s*＋\s*\1(?!\d))+)/.exec(t), to = /(\d+)\s*([^\d\s、。]{1,2}?)と\s*\1\s*\2(?:と\s*\1\s*\2)*/.exec(t), re = new RegExp('(\\d+)\\s*([^\\d\\s、。]{0,3})', 'g');   // 「1さらに」「1はこに」の1は、数えない
    if (e) { P = +e[1]; G = e[0].split('＋').length; tani = u || (/^[（(]?([^\d\s）)、。]{1,3})/.exec(t.slice(e.index + e[0].length)) || [])[1] || ''; } else if (to) { P = +to[1]; G = to[0].split('と').length; tani = to[2]; }
    while ((m = re.exec(e ? t.replace(e[0], ' ') : to ? t.replace(to[0], ' ') : t))) l.push({ n: +m[1], u: m[2], z: m[2].indexOf('ずつ') > 0 });
    var ko = function (o) { var k = new RegExp('^' + KZ).exec(o.u); return k ? k[1] : ''; };
    if (P) { if (l.length > 1 || l[0] && l[0].n !== G) return P === N || G === N ? { drop: 1 } : null; kazo = l[0] ? ko(l[0]) : ''; }
    else {
      if (l.length !== 2) return null; var p = l.filter(function (o) { return o.z; })[0] || (r === 'hitotsu' && u ? l.filter(function (o) { return o.u.indexOf(u) === 0; }).pop() : null), g = l[p === l[0] ? 1 : 0]; if (!p || !g) return null;
      P = p.n; G = g.n; tani = p.u.replace(/ずつ.*$|[がをはのにで].*$/, ''); kazo = ko(g);
    }
    if ((r === 'hitotsu' ? P : G) !== N) return null; if (P < 1 || P > 12 || G < 2 || G > 9 || !/^[^\d\s]{1,3}$/.test(tani)) return { drop: 1 };
    var ire = (IRE.filter(function (o) { return o[1].test(bb); })[0] || [''])[0], sub = function (s) { return (s.match(/[^\s、。「」（）\d＋]{1,9}?(?=[がをは](?:\s|、|$|\d))/g) || []).filter(function (w) { return !/さら|皿|はこ|箱|ふくろ|袋|かご|どの|同じ|おなじ|中の|数|かず|つ分|ぜんぶ/.test(w); })[0] || ''; }, mono = sub(bb.replace(new RegExp('[^\\s、。]+が\\s*' + G + '\\s*' + kazo), '')) || sub(bare(q.slice(cut + 1))), T = P * G, iru = /^(人|にん|ひき|びき|ぴき|匹|わ|羽|とう|頭)$/.test(tani) ? 'いますか' : 'ありますか';
    var end = 'ぜんぶで 何《なん》' + tani, full = body + (mono ? mono + 'は ' : '') + end + ' ' + iru + '？', w = [P + G, T + P, T - P, T + 1, T + 10].filter(function (v, i, y) { return v > 0 && v !== T && y.indexOf(v) === i; }); if (bare(full).length > 70) full = body + end + '？'; if (bare(full).length > 70) return { drop: 1 };
    return { x: [full, T + tani, w[0] + tani, w[1] + tani, P + tani + 'ずつの ' + G + 'つ分《ぶん》で、' + Array(G + 1).join('＋' + P).slice(1) + '＝' + T + '。' + P + '×' + G + '＝' + T + '。'], e: w[2] + tani, z: { ireru: ire, mono: tani === '人' ? '人' : '', hitotsu: P, ikutsu: G, tani: tani, kazoe: kazo } };
  }
  // 全部の数を聞く前に、順に聞く2つ。a 正しい札・c 札・n できた時の文・h(選んだ札) まちがえた時の一言
  function kzSteps(z) {
    var P = z.hitotsu, G = z.ikutsu, t = z.tani, one1 = '1' + (z.kazoe && z.kazoe !== 'つ' ? z.kazoe : z.ireru || 'つ'), ie = z.ireru === 'さら' ? 'おさら' : z.ireru || 'まとまり', c = function (v, l, f) { return [v].concat(l.filter(function (n, i) { return n > 0 && n !== v && l.indexOf(n) === i; })).slice(0, 4).map(f); }, f1 = function (n) { return n + t + 'ずつ'; }, f2 = function (n) { return n < 10 ? n + 'つ分《ぶん》' : n + 'こ分《ぶん》'; };
    return [{ kiku: 'hitotsu', q: one1 + 'に 何《なん》' + t + 'ずつ ありますか？', a: f1(P), c: c(P, [G, P * G, P + G, P + 1, P + 2, P + 3], f1), n: '1つ分《ぶん》は ' + P + t, h: function (v) { return (v === f1(G) && G !== P ? G + 'は、' + ie + 'の 数《かず》だよ。' : v === f1(P * G) ? P * G + 'は、ぜんぶの 数《かず》だよ。' : '') + one1 + 'の 中《なか》だけを 見《み》よう。'; } },
      { kiku: 'ikutsu', q: P + t + 'ずつが、いくつ分《ぶん》 ありますか？', a: f2(G), c: c(G, [P, P + G, G + 1, G + 2, G + 3], f2), n: P + t + 'ずつが ' + G + 'つ分《ぶん》', h: function () { return ie + 'が いくつ あるかを 見《み》よう。'; } }];
  }
  function kzNote(z, miss) { var P = z.hitotsu, G = z.ikutsu; return miss ? P + z.tani + 'ずつが ' + G + 'つ分《ぶん》だから、' + P + 'を ' + G + '回《かい》 たすよ。' : P + z.tani + 'ずつが ' + G + 'つ分《ぶん》。ぜんぶの 数《かず》を 計算《けいさん》しよう。'; }
  var Q = { kaite: kaite, kzSteps: kzSteps, kzNote: kzNote, vary: vary, form: form, many: many, dochi: dochi, formK: formK, kaku: kaku, typed: typed, same: same, pick: pick, kura: kura, ichi: ichi, han: han, MAX: SETS.length, more: more, similar: similar, kind: kind, shuffle: shuffle, again: again, make: function (lv, r) { var x = SETS[Math.max(1, Math.min(SETS.length, lv)) - 1](r); x.c = shuffle(x.c, r); return x; } };
  if (typeof module !== 'undefined') module.exports = Q; else root.Quiz = Q;
})(this);
