// 「3問だけ」（小学1年の算数）。はじめの画面から1回押すと最初の1問が出て、3問で終わる。
// 13の単元を、答えやすい順に1つずつ出す。単元ごとの「1回目に自分で正解した数」が、どこから始めるかの目安になる。
// 画面・音・保存には触らない（画面は ui.js の san、記録は core.js の C.sanDone）。
// 記録 s.san = { on: 出すか（無ければ算数の学年で決める）, now: { id, n: 何問目まで, ok }, r: { 単元: { ok: 1回目に正解した数, d: 日, c: 何回やったか, h: [[日, 正解した数], …]（成長を見るための記録。新しい20回） } } }
// 問題 x = quiz.js と同じ形。fig＝問題の上に出す絵（SVG）、only＝絵が無いと解けない問題（A4の紙には出さない）
(function (root) {
  'use strict';
  function rg(lo, hi, r) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function mix(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  // 問題を1つ作る。wrong＝ちがう答えの候補（子供がしやすい まちがい）。先の物から3つ使う。あ・い・う・え は並べかえない
  function Q(q, a, wrong, lines, r, fig, only) {
    var c = [String(a)]; wrong.forEach(function (x) { x = String(x); if (c.length < 4 && c.indexOf(x) < 0 && !/^-/.test(x)) c.push(x); });
    return { k: q.replace(/[ 　]/g, ''), q: q, a: String(a), c: wrong === AB ? AB.slice() : mix(c, r), see: { t: 'how', lines: lines }, fig: fig || '', only: !!only };
  }
  function num(q, n, d, lines, r, fig) { return Q(q, n, mix(d.map(function (x) { return n + x; }), r), lines, r, fig); }
  var ONE = [-1, 1, 2, -2], TEN = [-10, 10, 1, -1], AB = ['あ', 'い', 'う', 'え'];

  // ---- 絵。見る所は 320×170 ----
  function svg(h) { return '<svg viewBox="0 0 320 170" role="img">' + h + '</svg>'; }
  function tx(x, y, t, n) { return '<text x="' + x + '" y="' + y + '" font-size="' + (n || 22) + '" font-weight="900" text-anchor="middle" fill="#2b2440">' + t + '</text>'; }
  function hit(i, x, y, w, h, b) { return '<g data-p="' + AB[i] + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" opacity="0"/>' + b + '</g>'; }   // さわると、その答えをえらべる
  var COL = ['#ff8a3d', '#4aa8ff', '#5cc46a', '#b48cf0'];
  function tapes(l) { return svg(l.map(function (n, i) { var y = 9 + i * 41; return hit(i, 0, y - 6, 320, 40, tx(20, y + 22, AB[i]) + '<rect x="44" y="' + y + '" width="' + n * 26 + '" height="28" rx="3" fill="' + COL[i] + '" stroke="#2b2440" stroke-width="2"/>'); }).join('')); }
  function cups(l) { return svg(l.map(function (n, i) { var x = 13 + i * 80, h = n * 11; return hit(i, x - 12, 0, 78, 170, '<rect x="' + x + '" y="' + (130 - h) + '" width="54" height="' + h + '" fill="#7cc4ff"/><path d="M' + x + ' 8V130H' + (x + 54) + 'V8" fill="none" stroke="#2b2440" stroke-width="4"/>' + tx(x + 27, 160, AB[i])); }).join('')); }
  function cells(l) { return svg(l.map(function (n, i) { var x = 7 + i * 80, h = ''; for (var k = 0; k < 12; k++) h += '<rect x="' + (x + k % 3 * 22) + '" y="' + (24 + Math.floor(k / 3) * 22) + '" width="22" height="22" fill="' + (k < n ? COL[i] : '#fff') + '" stroke="#8d86a3" stroke-width="1.500"/>'; return hit(i, x - 6, 0, 78, 170, h + tx(x + 33, 142, AB[i])); }).join('')); }
  function dots(a, b, off) {                       // たし算は2つの色、ひき算（off）は とる分に ×
    var n = a + b, h = ''; for (var i = 0; i < n; i++) { var x = 48 + i % 5 * 56, y = (n > 5 ? 50 : 85) + Math.floor(i / 5) * 70, o = i >= a; h += '<circle cx="' + x + '" cy="' + y + '" r="21" fill="' + (off ? o ? '#ddd8e6' : '#ff8a3d' : o ? '#4aa8ff' : '#ff8a3d') + '" stroke="#2b2440" stroke-width="2"/>' + (off && o ? '<path d="M' + (x - 13) + ' ' + (y - 13) + 'l26 26m0 -26l-26 26" stroke="#d8315b" stroke-width="5"/>' : ''); } return svg(h);
  }
  function rods(t, o) {                            // 10のぼう と 1のつぶ
    var h = '', w = t * 20 + (o ? 14 + Math.ceil(o / 5) * 20 : 0), x0 = (320 - w) / 2, sq = function (x, y, c) { return '<rect x="' + x + '" y="' + y + '" width="14" height="14" fill="' + c + '" stroke="#2b2440"/>'; };
    for (var i = 0; i < t; i++) for (var k = 0; k < 10; k++) h += sq(x0 + i * 20, 15 + k * 14, '#ff8a3d'); for (i = 0; i < o; i++) h += sq(x0 + t * 20 + 14 + Math.floor(i / 5) * 20, 141 - i % 5 * 18, '#4aa8ff'); return svg(h);
  }
  function clock(h, m) {
    var o = '<circle cx="160" cy="85" r="81" fill="#fff" stroke="#2b2440" stroke-width="4"/>', at = function (d, r) { var a = d * Math.PI / 180; return [160 + r * Math.sin(a), 85 - r * Math.cos(a)]; }, i, p, q;
    for (i = 0; i < 60; i++) { p = at(i * 6, 78); q = at(i * 6, i % 5 ? 74 : 70); o += '<path d="M' + p.map(f1) + 'L' + q.map(f1) + '" stroke="#2b2440" stroke-width="' + (i % 5 ? 1 : 3) + '"/>'; }
    for (i = 1; i < 13; i++) { p = at(i * 30, 58); o += tx(f1(p[0]), f1(p[1] + 6), i, 17); }
    p = at(h % 12 * 30 + m / 2, 30); q = at(m * 6, 47); return svg(o + '<path d="M160 85L' + p.map(f1) + '" stroke="#d8315b" stroke-width="8" stroke-linecap="round"/><path d="M160 85L' + q.map(f1) + '" stroke="#2b2440" stroke-width="4.500" stroke-linecap="round"/><circle cx="160" cy="85" r="6" fill="#2b2440"/>');
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function grid(x, y, u, pts, c) { var h = '<path d="M' + pts.map(function (p) { return (x + p[0] * u) + ' ' + (y + p[1] * u); }).join('L') + 'Z" fill="' + c + '" stroke="#2b2440" stroke-width="2.500" stroke-linejoin="round"/>'; for (var i = 0; i < 16; i++) h += '<circle cx="' + (x + i % 4 * u) + '" cy="' + (y + Math.floor(i / 4) * u) + '" r="2.200" fill="#2b2440"/>'; return h; }
  function shapes(t, l) { return svg('<rect x="2" y="16" width="74" height="138" rx="8" fill="#fff3bf"/>' + tx(39, 42, '見本', 17) + grid(15, 62, 16, t, '#ffd84d') + l.map(function (p, i) { var x = 89 + i * 59; return hit(i, x - 7, 16, 58, 138, grid(x, 62, 15, p, '#fff') + tx(x + 23, 142, AB[i])); }).join('')); }
  // 点をつないだ形。1つの組の4つは、まわしても うら返しても重ならない
  var FORM = [
    [[[0, 3], [3, 3], [0, 0]], [[0, 0], [3, 0], [3, 3], [0, 3]], [[0, 1], [3, 1], [3, 3], [0, 3]], [[0, 2], [3, 2], [3, 3], [0, 3]]],
    [[[0, 1], [1, 0], [2, 1], [2, 3], [0, 3]], [[0, 1], [1, 0], [2, 1], [2, 2], [0, 2]], [[1, 0], [2, 0], [3, 3], [0, 3]], [[0, 0], [2, 1], [2, 3], [0, 3]]],
    [[[0, 0], [1, 0], [1, 2], [3, 2], [3, 3], [0, 3]], [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [0, 3]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 3], [0, 3]], [[0, 1], [1, 1], [1, 2], [3, 2], [3, 3], [0, 3]]]
  ];

  // ---- 問題の部品 ----
  function most(q, pick, gap, draw, line) { return function (r) { var l = pick(r); return Q(q, AB[l.indexOf(Math.max.apply(null, l))], AB, line(l), r, draw(l), true); }; }
  function three(lo, hi, gap) { return function (r) { var top = rg(lo + gap + 2, hi, r), l = []; for (var i = lo; i <= top - gap; i++) l.push(i); return mix([top].concat(mix(l, r).slice(0, 3)), r); }; }   // 4つ。いちばん大きい物は1つだけ
  function add(a, b, d, r, fig) { return num(a + ' ＋ ' + b + ' は？', a + b, d, [a + ' ＋ ' + b + ' ＝ ' + (a + b)], r, fig); }
  function sub(a, b, d, r, fig) { return num(a + ' − ' + b + ' は？', a - b, d, [a + ' − ' + b + ' ＝ ' + (a - b)], r, fig); }
  function up(a, b, r) { var x = add(a, b, ONE, r), m = Math.max(a, b), n = Math.min(a, b); x.see.lines = [m + 'は、あと' + (10 - m) + 'で 10', n + 'を ' + (10 - m) + 'と ' + (n - 10 + m) + 'に分ける', '10と ' + (n - 10 + m) + 'で ' + (a + b)]; return x; }
  function down(a, b, r) { var x = sub(a, b, ONE, r); x.see.lines = [a + 'を 10と ' + (a - 10) + 'に分ける', '10 − ' + b + ' ＝ ' + (10 - b), (10 - b) + ' ＋ ' + (a - 10) + ' ＝ ' + (a - b)]; return x; }
  function tm(h, m) { return h + '時' + (m ? m + '分' : ''); }
  function time(h, m, r) {
    var n = h % 12 + 1, p = (h + 10) % 12 + 1, w = m === 0 ? [tm(n, 0), tm(p, 0), tm(12, 0), tm(n % 12 + 1, 0)] : m >= 30 ? [tm(n, m), tm(h, m / 5), tm(p, m)] : [tm(h, m / 5), tm(n, m), tm(p, m)];
    return Q('時計は 何時' + (m ? '何分' : '') + '？', tm(h, m), w, ['短いはりで ' + h + '時', m ? '長いはりは 1から数えて ' + m / 5 + 'つ目。5とびで ' + m + '分' : '長いはりが 12なら ちょうど'].concat(m > 30 ? ['短いはりが ' + n + 'に近くても、まだ' + h + '時'] : []), r, clock(h, m), true);
  }
  function same(i) { return function (r) { var l = mix(FORM[i], r), t = rg(0, 3, r); return Q('見本と ぴったり同じ形は どれ？', AB[t], AB, ['点を1つずつ数えて、角の場所を くらべる'], r, shapes(l[t], l), true); }; }
  function three3(k) { return function (r) {
    var a, b, c, n, m, t; if (k === 0) { a = rg(2, 6, r); b = rg(1, 9 - a, r); m = a + b; c = rg(1, m - 1, r); n = m - c; t = a + ' ＋ ' + b + ' − ' + c; }
    if (k === 1) { a = rg(5, 9, r); b = rg(1, a - 2, r); m = a - b; c = rg(1, 9 - m, r); n = m + c; t = a + ' − ' + b + ' ＋ ' + c; }
    if (k === 2) { a = 10; b = rg(5, 9, r); m = 10 - b; c = rg(2, 10 - m, r); n = m + c; t = a + ' − ' + b + ' ＋ ' + c; }
    return num(t + ' は？', n, ONE, ['左から じゅんに', (k ? a + ' − ' : a + ' ＋ ') + b + ' ＝ ' + m, m + (k ? ' ＋ ' : ' − ') + c + ' ＝ ' + n], r); }; }
  function one(l, r) { return l[rg(0, l.length - 1, r)]; }   // 場面を1つえらぶ
  function word(q, n, d, line, u, r) { return Q(q, n + u, mix(d.map(function (x) { return n + x + u; }), r), [line + ' ＝ ' + n], r); }

  // 単元。答えやすい順。step＝対応する算数の段（rules.json の steps の番号。無い物は 0）
  var SETS = [
    { id: 'a01', name: 'くらべよう', unit: '長さ・かさ・広さを くらべる', step: 0, q: [
      most('一番長いのは どれ？', three(3, 10, 2), 2, tapes, function (l) { return ['左のはしが そろっている', '右に一番のびている物が 長い']; }),
      most('水が一番多いのは どれ？', three(2, 10, 2), 2, cups, function () { return ['入れ物は 同じ大きさ', '水の高さが 一番高い物が 多い']; }),
      most('色のところが 一番広いのは どれ？', three(3, 12, 1), 1, cells, function (l) { return [AB.map(function (a, i) { return a + 'は ' + l[i] + 'こ'; }).join('、'), 'ますの数が 多いほうが 広い']; })] },
    { id: 'a02', name: 'たし算', unit: '10までの たし算', step: 2, q: [
      function (r) { var a = rg(2, 5, r), b = rg(1, 2, r); return add(a, b, ONE, r, dots(a, b)); }, function (r) { var a = rg(3, 6, r), b = rg(2, 10 - a, r); return add(a, b, ONE, r, dots(a, b)); }, function (r) { var a = rg(2, 7, r), b = rg(2, 9 - a, r); return add(a, b, ONE, r); }] },
    { id: 'a03', name: '時計', unit: '時計を 読む', step: 0, q: [
      function (r) { return time(rg(1, 12, r), 0, r); }, function (r) { return time(rg(1, 11, r), 30, r); }, function (r) { return time(rg(1, 11, r), [5, 40, 45, 50, 55][rg(0, 4, r)], r); }] },
    { id: 'a04', name: 'ひき算', unit: '10までの ひき算', step: 2, q: [
      function (r) { var a = rg(4, 6, r), b = rg(1, 2, r); return sub(a, b, ONE, r, dots(a - b, b, 1)); }, function (r) { var a = rg(7, 9, r), b = rg(2, 5, r); return sub(a, b, ONE, r, dots(a - b, b, 1)); }, function (r) { return sub(10, rg(3, 8, r), ONE, r); }] },
    { id: 'a05', name: '数のしくみ', unit: '10のまとまりと 100', step: 0, q: [
      function (r) { var a = rg(3, 9, r), b = rg(2, 9, r); if (a === b) b = b > 2 ? b - 1 : 9; return Q('10が ' + a + 'こと 1が ' + b + 'こで いくつ？', a * 10 + b, [b * 10 + a, a + b, a * 10 + b + 10], ['10が ' + a + 'こで ' + a * 10, a * 10 + 'と ' + b + 'で ' + (a * 10 + b)], r, rods(a, b)); },
      function (r) { return r() < 0.5 ? Q('10が 10こで いくつ？', 100, [20, 110, 1000], ['10、20、30、…、90、100'], r, rods(10, 0)) : Q('100は、10が 何こ？', 10, [1, 100, 9], ['10、20、30、…、90、100'], r, rods(10, 0)); },
      function (r) { var b = rg(1, 4, r); return Q('100と、10が ' + b + 'こで いくつ？', 100 + b * 10, [100 + b, 110 + b * 10, b * 10], ['10が ' + b + 'こで ' + b * 10, '100と ' + b * 10 + 'で ' + (100 + b * 10)], r); }] },
    { id: 'a06', name: '大きい数の たし算', unit: '2けたの たし算（くり上がりなし）', step: 14, q: [
      function (r) { var a = rg(1, 6, r), b = rg(1, 9 - a, r), x = add(a * 10, b * 10, TEN, r); x.see.lines = ['10が ' + a + 'こと ' + b + 'こで ' + (a + b) + 'こ', x.see.lines[0]]; return x; }, function (r) { return add(rg(2, 9, r) * 10, rg(2, 9, r), TEN, r); }, function (r) { var a = rg(1, 7, r); return add(rg(3, 9, r) * 10 + a, rg(1, 9 - a, r), TEN, r); }] },
    { id: 'a07', name: '形', unit: '点をつないだ 形を 見分ける', step: 0, q: [same(0), same(1), same(2)] },
    { id: 'a08', name: '大きい数の ひき算', unit: '2けたの ひき算（くり下がりなし）', step: 14, q: [
      function (r) { var a = rg(4, 9, r), b = rg(1, a - 2, r), x = sub(a * 10, b * 10, TEN, r); x.see.lines = ['10が ' + a + 'こから ' + b + 'こ とると ' + (a - b) + 'こ', x.see.lines[0]]; return x; }, function (r) { var a = rg(2, 9, r); return sub(rg(3, 9, r) * 10 + a, a, TEN, r); }, function (r) { var a = rg(4, 9, r); return sub(rg(3, 9, r) * 10 + a, rg(1, a - 1, r), TEN, r); }] },
    { id: 'a09', name: 'いくつ大きい', unit: '10をつくる・いくつ大きい・いくつ小さい', step: 1, q: [
      function (r) { var a = rg(5, 9, r); return num(a + 'に あといくつ たすと 10？', 10 - a, ONE, [a + ' ＋ ' + (10 - a) + ' ＝ 10'], r, dots(a, 10 - a)); },
      function (r) { var a = rg(3, 8, r) * 10 + rg(7, 9, r), b = rg(4, 6, r); return num(a + 'より ' + b + ' 大きい数は？', a + b, [-10, 1, -1], [a + 'は、あと' + (10 - a % 10) + 'で ' + (a - a % 10 + 10), 'のこりは ' + (b - 10 + a % 10) + 'だから ' + (a + b)], r); },
      function (r) { var a = rg(4, 9, r) * 10 + rg(1, 3, r), b = rg(5, 8, r); return num(a + 'より ' + b + ' 小さい数は？', a - b, [10, 1, -1], [a % 10 + 'へると ' + (a - a % 10), 'あと' + (b - a % 10) + 'へって ' + (a - b)], r); }] },
    { id: 'a10', name: '3つの数', unit: '3つの数の 計算', step: 11, q: [three3(0), three3(1), three3(2)] },
    { id: 'a11', name: '10をこえる たし算', unit: 'くり上がりの たし算', step: 3, q: [
      function (r) { return up(9, rg(2, 6, r), r); }, function (r) { return up(8, rg(3, 9, r), r); }, function (r) { return up(rg(4, 7, r), rg(7, 9, r), r); }] },
    { id: 'a12', name: '10より大きい数の ひき算', unit: 'くり下がりの ひき算', step: 4, q: [
      function (r) { return down(rg(11, 15, r), 9, r); }, function (r) { return down(rg(11, 16, r), 8, r); }, function (r) { var a = rg(11, 15, r); return down(a, rg(a - 9, 7, r), r); }] },
    { id: 'a13', name: 'お話の問題', unit: '文章題（合わせて・のこり・ちがい）', step: 30, q: [
      function (r) { var a = rg(3, 6, r), b = rg(2, 9 - a, r); return word(one(['赤い石が ' + a + 'こ、青い石が ' + b + 'こあります。合わせて何こ？', 'あめが ' + a + 'こあります。' + b + 'こもらいました。全部で何こ？', 'たまごが ' + a + 'こと ' + b + 'こ。合わせて何こ？', 'ボールを ' + a + 'こ入れました。また ' + b + 'こ入れました。全部で何こ？'], r), a + b, ONE, a + ' ＋ ' + b, 'こ', r); },
      function (r) { var a = rg(7, 10, r), b = rg(2, 5, r); return word(one(['木の実が ' + a + 'こあります。' + b + 'こ食べました。のこりは何こ？', 'ふうせんが ' + a + 'こあります。' + b + 'ことんでいきました。のこりは何こ？', 'クッキーが ' + a + 'こあります。友だちに ' + b + 'こあげました。のこりは何こ？'], r), a - b, ONE, a + ' − ' + b, 'こ', r); },
      function (r) { var b = rg(6, 9, r), a = rg(11, Math.min(15, b + 6), r); return word(one(['赤いカードが ' + a + 'まい、青いカードが ' + b + 'まいあります。赤は何まい多い？', 'わたしはシールを ' + a + 'まい、弟は ' + b + 'まい持っています。ちがいは何まい？', 'シールを ' + a + 'まい集めたいです。今 ' + b + 'まいあります。あと何まいいる？'], r), a - b, ONE, a + ' − ' + b, 'まい', r); }] }
  ];
  var MORE = [];                                   // 1年の単元が全部できたあとの、2年の算数の段（init で作る。番号は 'm'＋段の番号）
  function find(id) { return SETS.concat(MORE).filter(function (x) { return x.id === id; })[0] || null; }

  var San = {
    N: 3, sets: SETS, find: find,
    on: function (s) { var v = s.san && s.san.on; return !!s.friend && (v == null ? s.hero.grade === 1 || s.hero.grade === 2 : !!v); },   // はじめは、算数が1年か2年の子にだけ出す
    // steps＝段の名前、ids＝2年の段の並び（rules.json の learn）、Quiz＝quiz.js
    init: function (steps, ids, Quiz) { MORE = ids.map(function (n) { var f = function (r) { return Quiz.vary(n, Quiz.make(n, r), r); }, t = steps[n - 1].replace(/（\d年）/, ''); return { id: 'm' + n, name: t, unit: t, step: n, more: 1, q: [f, f, f] }; }); San.more = MORE; },
    // 次にやる単元。とちゅうの物→まだの物→別の日に、3問そろわなかった物をもう一度→計算が全部そろったら 2年の段を1つずつ（3問そろうまで、別の日に同じ段）。今日はもう無ければ null
    next: function (s, day) { var v = s.san || {}, r = v.r || {}; if (v.now && find(v.now.id)) return find(v.now.id); return SETS.filter(function (x) { return !r[x.id]; })[0] || SETS.filter(function (x) { return r[x.id].ok < San.N && r[x.id].d < day; })[0] || (SETS.every(function (x) { return !x.step || r[x.id].ok >= San.N; }) && MORE.filter(function (x) { return !r[x.id] || r[x.id].ok < San.N; }).slice(0, 1).filter(function (x) { return !r[x.id] || r[x.id].d < day; })[0]) || null; },
    make: function (id, n, r) { return find(id).q[n](r); },
    // 1問終わった。3問目なら単元の結果にして true
    done: function (s, id, right, day) {
      var v = s.san = s.san || {}, w = v.now && v.now.id === id ? v.now : v.now = { id: id, n: 0, ok: 0 }; w.n++; if (right) w.ok++; if (w.n < San.N) return false;
      v.r = v.r || {}; var o = v.r[id]; v.r[id] = { ok: w.ok, d: day, c: (o ? o.c : 0) + 1, h: (o && o.h || []).concat([[day, w.ok]]).slice(-20) }; delete v.now; return true;
    },
    // どこから始めるか。steps＝1年の段の並び（rules.json）。計算の単元のうち、3問そろっていない いちばん手前の段。まだ1つもやっていなければ null、全部そろっていれば 0
    from: function (s, steps) { var r = s.san && s.san.r || {}, l = SETS.filter(function (x) { return x.step && r[x.id]; }), b; if (!l.length) return null; b = l.filter(function (x) { return r[x.id].ok < San.N; }).map(function (x) { return steps.indexOf(x.step) + 1; }).sort(function (x, y) { return x - y; }); return b[0] || 0; }
  };
  if (typeof module !== 'undefined') module.exports = San; else root.San = San;
})(this);
