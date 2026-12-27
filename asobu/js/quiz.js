// べんきょうの もんだいを1問つくる部品。画面・音・保存には触らない（戦いの手番ごとに ui.js が使う）。
// 中身を替えるときは SETS だけを替える：1つ＝1段、make(乱数) → { k: 問題の名前（別の日にまた出たかを見る）, q: 問い, a: 答え, c: えらぶもの（答えを入れて3つ）, see: 目で見て分かる絵 }
// see は { t: 'add'（a と b を合わせる）/ 'sub'（のこり a、とった分 b）/ 'mul'（a こずつ b つ）, n: [a, b] }
(function (root) {
  'use strict';
  function range(lo, hi, r) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function shuffle(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function near(n, d, r) { var c = [n]; shuffle(d, r).forEach(function (x) { if (c.length < 3 && n + x > 0 && c.indexOf(n + x) < 0) c.push(n + x); }); return c.map(String); }   // よくある まちがいに近い数
  var ONE = [-2, -1, 1, 2], TEN = [-10, -1, 1, 10], TENS = [-20, -10, 10, 20], HUN = [-100, -10, 10, 100];
  function plus(a, b, d, r) { return { k: a + '+' + b, q: a + ' ＋ ' + b + ' は？', a: String(a + b), c: near(a + b, d, r), see: { t: 'add', n: [a, b] } }; }
  function minus(a, b, d, r) { return { k: a + '-' + b, q: a + ' − ' + b + ' は？', a: String(a - b), c: near(a - b, d, r), see: { t: 'sub', n: [a - b, b] } }; }
  function times(rows, r) { return mul(rows[range(0, rows.length - 1, r)], range(2, 9, r), r); }
  function mul(a, b, r) { return { k: a + 'x' + b, q: a + ' × ' + b + ' は？', a: String(a * b), c: near(a * b, [-a, a, -1, 1], r), see: { t: 'mul', n: [a, b] } }; }
  var SETS = [
    function (r) { var a = range(1, 9, r); return { k: '10-' + a, q: a + ' と いくつで 10？', a: String(10 - a), c: near(10 - a, ONE, r), see: { t: 'add', n: [a, 10 - a] } }; },   // 10をつくる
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
    function (r) { var n = range(2, 98, r), w = range(0, 2, r), U = ['万', '億', '兆'], m = [10, 100][range(0, 1, r)]; if (n % 10 === 0) n++; var a = n * m, u = U[w]; return pickText(n + u + 'を ' + m + '倍した数は？', a + u, [n * (m === 10 ? 100 : 10) + u, (a + m) + u, a + (w < 2 ? U[w + 1] : '億')], [m + '倍すると、位が ' + (m === 10 ? 1 : 2) + 'つ上がる', n + ' × ' + m + ' ＝ ' + a], n + u + m, r); }   // 44 大きな数
  ];
  // see の t:'how' は 考え方の文（lines）。絵の代わりに そのまま並べて見せる
  function ask(x, n, d, lines, r) { return { k: x.replace(/ /g, ''), q: x + ' □は？', a: String(n), c: near(n, d, r), see: { t: 'how', lines: lines } }; }
  function calc(x, n, d, lines, r) { var o = ask(x, n, d, lines, r); o.q = x + ' は？'; return o; }
  function pickText(q, a, wrong, lines, k, r) { var c = [a]; shuffle(wrong, r).forEach(function (x) { if (c.length < 3 && c.indexOf(x) < 0) c.push(x); }); return { k: k.replace(/ /g, ''), q: q, a: a, c: c, see: { t: 'how', lines: lines } }; }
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
  function hole(a, b, r) { return { k: 'd' + a * b + '/' + a, q: a + ' × □ ＝ ' + a * b + ' □は？', a: String(b), c: near(b, ONE, r), see: { t: 'mul', n: [a, b] } }; }
  // 前に まちがえた問題を、名前 k からもう一度つくる（とっくん用）。分からない名前なら null
  function again(step, k, r) {
    var w = /^(\d+)([＋−×])(\d+)$/.exec(k); if (w && step >= 23 && step <= 27) { var u = +w[1], v = +w[3]; x = w[2] === '×' ? (step === 27 ? two : split)(u, v, r) : calc(u + ' ' + w[2] + ' ' + v, w[2] === '＋' ? u + v : u - v, HUN, column(u, v, w[2] === '＋' ? 1 : -1), r); x.c = shuffle(x.c, r); return x; }
    if (step > 10) { for (var i = 0; i < 20000; i++) { x = SETS[step - 1](r); if (x.k === k) { x.c = shuffle(x.c, r); return x; } } x = SETS[step - 1](r); x.c = shuffle(x.c, r); return x; }   // 新しい段は、同じ名前が出るまで作る（出なければ 同じ段の別の問題）
    var m = /^(d?)(\d+)([-+x\/])(\d+)$/.exec(k), a = m && +m[2], b = m && +m[4], x; if (!m) return null;
    if (m[1]) x = hole(b, a / b, r); else if (step === 1 && a === 10) x = { k: k, q: b + ' と いくつで 10？', a: String(10 - b), c: near(10 - b, ONE, r), see: { t: 'add', n: [b, 10 - b] } }; else x = m[3] === 'x' ? mul(a, b, r) : (m[3] === '+' ? plus : minus)(a, b, step > 4 ? TEN : ONE, r);
    x.c = shuffle(x.c, r); return x;
  }
  // 数字だけを変えた、同じ種類の問題（つまずいた問題が、自分の力で解けるようになったかを見る）。種類＝同じ段・同じ形・同じけた数・くり上がり（下がり）の有る無し。九九・わり算は同じ段の数。作れなければ null
  function kind(k) {
    var m = /^(\d+)x\d+$/.exec(k) || /^d\d+\/(\d+)$/.exec(k) || /^\d+÷(\d)$/.exec(k); if (m) return 'r' + m[1];
    m = /^(\d+)([-+＋−])(\d+)$/.exec(k); var c = ''; if (m) c = /[+＋]/.test(m[2]) ? m[1] % 10 + m[3] % 10 > 9 : m[1] % 10 < m[3] % 10;
    return k.replace(/^w\d+/, function (w) { return w.replace(/\d/g, function (d) { return 'abcdefghij'[d]; }); }).replace(/^w(.*),.*/, 'w$1').replace(/\d/g, '#') + c;
  }
  // 数字を入力して答える形にできるか。3つの選択肢の「数字ではない所」が同じなら [前の字, 間の字…, 後の字] を返す（21こ・24こ → ['', 'こ']）。だめなら null（選ぶ形のまま）
  var NUM = /\d+(?:\.\d+)?/g;
  function bare(t) { return String(t).replace(/《[^》]*》/g, ''); }
  function form(x) { var f = function (t) { return bare(t).split(NUM); }, a = f(x.a), k = a.join('#'); if (a.length < 2 || a.length > 3 || !x.c.every(function (c) { return f(c).join('#') === k; }) || /^[\-−]/.test(k)) return null; return a; }
  // 入力した数を、選択肢と同じ書き方にする。合っているかは same（3.0 と 3、2/8 と 1/4 も同じ数とみる）
  function typed(fm, v) { return fm.reduce(function (o, t, i) { return o + t + (i < v.length ? String(+v[i]) : ''); }, ''); }
  function same(a, b) { a = bare(a); b = bare(b); if (a === b) return true; var p = /^(\d+)\/(\d+)$/, x = p.exec(a), y = p.exec(b); return !!(x && y && +x[2] && x[1] * y[2] === y[1] * x[2]); }
  function similar(step, k, r) { var g = kind(k), f = function (v) { return v.replace(/\d+/g, '#'); }, x, y = null, z = null; for (var i = 0; i < 1500; i++) { x = SETS[step - 1](r); if (x.k === k) continue; if (kind(x.k) === g) { y = x; break; } if (!z && f(x.k) === f(k)) z = x; y = y || x; } if (y && kind(y.k) !== g && z) y = z; if (y) y.c = shuffle(y.c, r); return y; }
  var Q = { form: form, typed: typed, same: same, MAX: SETS.length, similar: similar, kind: kind, shuffle: shuffle, again: again, make: function (lv, r) { var x = SETS[Math.max(1, Math.min(SETS.length, lv)) - 1](r); x.c = shuffle(x.c, r); return x; } };
  if (typeof module !== 'undefined') module.exports = Q; else root.Quiz = Q;
})(this);
