// 算数の問題の「3段階のヒント」を作る部品。画面・音・保存には触らない（見せるのは hintbox.js）。AI は使わない。
// Hint.make(段, 問題) → { look: ①どこを見るか（文）, show: ②図, say: ②の図にそえる文, steps: ③いっしょに解く小さな問題 [{ q, a, c, n: 合ったあとの一言 }] }。ヒントの無い段は null
// 決まり：①と②の文に答えを書かない。③の最後の1つだけが、もとの問題の答えになる。
// 足すとき：H[段の番号] に関数を1つ足すだけ。問題は x.k（名前）から読みとる。点検は node asobu/test/hint.js
// show の形：frame（10のわく）rods（10の棒と1）rows（同じ数のならび）tape（帯）calc（筆算）mark（式の先に見る所）digits（位）lines（文）clock angle rect frac
(function (root) {
  'use strict';
  function uniq(l) { return l.filter(function (v, i) { return l.indexOf(v) === i; }); }
  // 小さな問題を1つ。まちがいは近い数から3つ（0より小さい数は出さない）
  function st(q, a, d, n) {
    var c = [a]; (d || [1, -1, 2, 10]).concat([1, 2, 3]).forEach(function (x) { if (c.length < 4 && a + x >= 0 && c.indexOf(a + x) < 0) c.push(a + x); });
    return { q: q, a: String(a), c: c.map(String), n: n || '' };
  }
  function pick(q, a, wrong, n) { return { q: q, a: String(a), c: uniq([a].concat(wrong).map(String)).slice(0, 4), n: n || '' }; }
  function fin(x, q) { return { q: q, a: x.a, c: x.c.slice(), n: '' }; }                         // さいごの1つ：もとの問題の答え
  var P = ['一', '十', '百', '千'];
  function digits(n) { return String(n).split('').reverse().map(Number); }
  // 位ごとの計算。1つの位に1問。足す数の無い位は聞かない
  function places(a, b, s) {
    var A = digits(a), B = digits(b), o = [], c = 0;
    for (var i = 0; i < A.length || i < B.length; i++) {
      var u = A[i] || 0, v = B[i] || 0, p = P[i] + 'の位：', z = s > 0 ? u + v + c : u - v - c, last = i >= Math.max(A.length, B.length) - 1;
      if (!c && i >= B.length) { if (o.length) o[o.length - 1].n += A.slice(i).map(function (d, j) { return P[i + j] + 'の位は ' + d + 'のまま。'; }).join(''); break; }
      if (i >= B.length && z >= 0) { if (!(last && z === 0)) o.push(st(p + (s > 0 ? u + 'に、くり上がった 1をたすと？' : u + 'から、くり下げた 1を引くと？'), z, null, z > 9 && !last ? '0を書いて、' + P[i + 1] + 'の位へ 1くり上がる。' : '')); c = z > 9 ? 1 : 0; continue; }
      if (s > 0) { o.push(st(p + u + ' ＋ ' + v + (c ? ' ＋ 1（くり上がり）' : '') + ' は？', z, null, z > 9 && !last ? (z - 10) + 'を書いて、' + P[i + 1] + 'の位へ 1くり上がる。' : '')); c = z > 9 ? 1 : 0; }
      else if (z < 0) { o.push(st(p + (!c ? u + 'から ' + v + 'は引けない。上の位から 1もらって ' + (u + 10) + '。' : u ? u + 'は 1へって ' + (u - 1) + '。' + (u - 1) + 'から ' + v + 'は引けない。上の位から 1もらって ' + (u + 9) + '。' : '0は、上の位から 1もらって 10。下の位に 1わたして 9。') + (u + 10 - c) + ' − ' + v + ' は？', z + 10, null, P[i + 1] + 'の位は 1へる。')); c = 1; }
      else { if (!(last && u === c && !v)) o.push(st(p + (c ? u + 'は 1へって ' + (u - 1) + '。' : '') + (u - c) + ' − ' + v + ' は？', z)); c = 0; }
    }
    return o;
  }
  // 出てきた数を言ってから、ならべてもらう（どの数を使うかが、その1行だけで分かるように）
  function line(n) { return digits(n).map(function (d, i) { return P[i] + 'の位は ' + d; }).reverse().join('、') + '。ならべると いくつ？'; }
  function pm(x) { var m = /^(\d+)([-+＋−])(\d+)$/.exec(x.k); return m && { a: +m[1], b: +m[3], s: m[2] === '+' || m[2] === '＋' ? 1 : -1 }; }
  function sign(s) { return s > 0 ? ' ＋ ' : ' − '; }

  // ── 1けたどうし
  function make10(a, b, x) {                       // くり上がり：近い方を10にする
    var g = Math.max(a, b), l = Math.min(a, b), need = 10 - g;
    if (!need) return { look: '10は もう できているね。のこりは いくつかな？', show: { t: 'frame', n: [10, l] }, say: '青とオレンジを合わせると？', steps: [fin(x, '10と ' + l + 'で いくつ？')] };   // 10＋3 は、10を作らなくてよい
    return { look: a === b ? '先に 10を作ろう。' + a + 'は、あといくつで 10になるかな？' : a + 'と' + b + '、10に近いのは どっちかな？ 近い方を 先に10にしよう。', show: { t: 'frame', n: [g, l] }, say: '空いている所に、オレンジを動かすと？',
      steps: [st(g + 'に いくつ たすと 10？', need, [1, -1, 2], l + 'から ' + need + 'を ' + g + 'に わたして、10を作るよ。'), st(l + 'から ' + need + 'を わたすよ。' + l + ' − ' + need + ' は？', l - need, [1, 2, -1]), fin(x, 'できた 10と、のこりの ' + (l - need) + 'を たすと いくつ？')] };
  }
  function break10(a, b, x) {                      // くり下がり：10の方から引く
    var o = a - 10; return { look: o + 'から ' + b + 'は引けないね。' + a + 'を、10と ' + o + 'に分けて考えよう。', show: { t: 'frame', n: [10, o], cut: b }, say: '10のわくから ' + b + ' とったよ。のこっているのは？',
      steps: [st(a + 'は、10と いくつを 合わせた数？', o, [1, -1, 2]), st('10 − ' + b + ' は？', 10 - b, [1, -1, 2]), fin(x, '10からとった のこりの ' + (10 - b) + 'と、' + o + 'を たすと いくつ？')] };
  }
  function small(a, b, s, x) {
    if (s > 0) { var g = Math.max(a, b), l = Math.min(a, b); return { look: '合わせる計算だね。大きい方の数から、続きを数えてみよう。', show: { t: 'frame', n: [a, b] }, say: '青とオレンジを合わせると？', steps: [st(g + 'の次の数は？', g + 1, [1, -1, 2])].concat(l > 1 ? [fin(x, g + 'から ' + l + 'つ進むと いくつ？（' + g + ' ＋ ' + l + '）')] : [fin(x, g + ' ＋ 1 は？')]) }; }
    return { look: 'へらす計算だね。' + a + 'から、1つずつもどって数えてみよう。', show: { t: 'frame', n: [a], cut: b }, say: '点線は、とった分。のこりはいくつ？', steps: [st(a + 'の1つ前の数は？', a - 1, [1, 2, -1]), fin(x, a + 'から ' + b + 'つもどると いくつ？（' + a + ' − ' + b + '）')] };
  }
  // ── 2けた・3けた
  function column(a, b, s, x) {
    var big = Math.max(a, b) > 99, l = places(a, b, s), up = l.length > 0;
    return { look: '同じ位どうしで計算するよ。まず一の位の ' + a % 10 + 'と ' + b % 10 + 'を見よう。', show: big ? { t: 'calc', a: String(a), b: String(b), s: s > 0 ? '＋' : '−', hot: 1 } : { t: 'rods', n: s > 0 ? [a, b] : [a], b: s > 0 ? 0 : b, s: s },
      say: big ? '右はしの、一の位から計算しよう。' : s > 0 ? '棒は10、つぶは1。棒どうし、つぶどうしを合わせよう。' : '棒は10、つぶは1。点線は、とった分。' + (a % 10 < b % 10 ? 'つぶが足りないので、棒を1本、つぶ10個にしたよ。' : 'のこりはいくつ？'), steps: up ? l.concat(fin(x, line(a + s * b))) : [fin(x, a + sign(s) + b + ' は？')] };
  }
  function tens(a, b, s, x) {                      // 何十の計算
    var p = a / 10, q = b / 10, z = p + s * q; return { look: '10のまとまりで考えよう。' + a + 'は、10がいくつかな？', show: { t: 'rods', n: s > 0 ? [a, b] : [a], b: s > 0 ? 0 : b, s: s }, say: '棒1本が10。' + (s > 0 ? '合わせて何本？' : '点線は、とった分。のこりは何本？'), steps: [st(a + 'は、10が何こ？', p, [1, -1, 2]), st(b + 'は、10が ' + q + 'こ。' + p + sign(s) + q + ' は？', z, [1, -1, 2]), fin(x, '10が ' + z + 'こで いくつ？')] };
  }
  function addsub(x) { var m = pm(x); if (!m) return null; var a = m.a, b = m.b, s = m.s; if (a % 10 === 0 && b % 10 === 0 && b < 100 && a < 200) return tens(a, b, s, x); if (a <= 10 && b <= 10) return s > 0 && a + b > 10 ? make10(a, b, x) : small(a, b, s, x); return s < 0 && a > 10 && a < 20 && b < 10 && a % 10 < b ? break10(a, b, x) : column(a, b, s, x); }
  // ── かけ算・わり算
  function times(x) {
    var m = /^(\d+)x(\d+)$/.exec(x.k), a = +m[1], b = +m[2], p = a * (b - 1);
    return { look: a + 'が ' + b + 'つ分、という意味だよ。' + a + 'の段を、小さい方からとなえてみよう。', show: { t: 'rows', n: a * b, w: a }, say: 'よこ1列に ' + a + '個。' + a + 'ずつ数えてみよう。',
      steps: b === 2 ? [fin(x, a + ' ＋ ' + a + ' は？')] : [st(a + ' × ' + b + ' は、' + a + ' × ' + (b - 1) + ' より いくつ大きい？', a, [1, -1, 2]), fin(x, a + ' × ' + (b - 1) + ' ＝ ' + p + '。' + p + ' ＋ ' + a + ' は？')] };
  }
  function group(b, n, q, x, sq) {                 // b のいくつ分で n になるか（あなあき九九・わり算）
    var p = b * (q - 1); return { look: b + 'の段で、答えが ' + n + 'になるのは どこかな？', show: { t: 'rows', n: n, w: b }, say: n + '個を、' + b + '個ずつ、よこにならべたよ。何列ある？',
      steps: q < 2 ? [fin(x, b + 'の中に、' + b + 'は いくつ分ある？')] : [st(b + ' × ' + (q - 1) + ' ＝ ' + p + '。' + n + 'まで あといくつ？', b, [1, -1, 2]), fin(x, p + ' ＋ ' + b + ' ＝ ' + n + '。' + b + ' × ' + (q - 1) + ' の次は、' + b + ' × いくつ？')] };
  }
  function hole(x) { var m = /^d(\d+)\/(\d+)$/.exec(x.k), n = +m[1], b = +m[2]; return group(b, n, n / b, x); }
  function div(x) { var m = /^(\d+)÷(\d+)$/.exec(x.k), n = +m[1], b = +m[2]; return group(b, n, n / b, x); }
  function divrem(x) {
    var m = /^(\d+)÷(\d+)$/.exec(x.k), n = +m[1], b = +m[2], q = Math.floor(n / b), r = n % b;
    return { look: b + 'の段で、' + n + 'をこえない、いちばん大きい答えをさがそう。', show: { t: 'rows', n: n, w: b }, say: b + '個ずつ よこにならべると、最後の列は足りないね。それが「あまり」。',
      steps: [pick(b + ' × ' + q + ' ＝ ' + b * q + '、' + b + ' × ' + (q + 1) + ' ＝ ' + b * (q + 1) + '。' + n + 'をこえないのは どっち？', '× ' + q, ['× ' + (q + 1)], 'だから、わり算の答えは ' + q + '。'), st(n + 'から ' + b * q + 'を引いた のこりは？ ' + n + ' − ' + b * q + ' は？', r, [1, -1, 2], 'これが、あまり。' + b + 'より小さいね。'), fin(x, 'わり算の答えは ' + q + '、あまりは ' + r + '。ならべて書くと？')] };
  }
  function parts(a) { return digits(a).map(function (d, i) { return d * Math.pow(10, i); }).filter(Boolean).reverse(); }
  function partSteps(a, b) { return parts(a).map(function (v) { var u = Math.pow(10, String(v).length - 1); return st(v + ' × ' + b + ' は？' + (u > 1 ? '（' + v / u + ' × ' + b + ' の ' + u + '倍）' : ''), v * b, [u, -u, b, 10]); }); }
  function split(x) {
    var m = /^(\d+)×(\d+)$/.exec(x.k), a = +m[1], b = +m[2], p = parts(a), l = partSteps(a, b);
    return { look: a + 'を、位ごとに分けて かけてみよう。', show: { t: 'lines', l: p.map(function (v) { return v + ' × ' + b + ' ＝ □'; }) }, say: p.length > 1 ? '分けてかけて、最後に全部たすよ。' : '0を取って計算して、取った分だけ 最後に0をつけるよ。', steps: p.length > 1 ? l.concat(fin(x, p.map(function (v) { return v * b; }).join(' ＋ ') + ' は？')) : [st(String(a).replace(/0+$/, '') + ' × ' + b + ' は？', +String(a).replace(/0+$/, '') * b, [1, -1, b]), fin(x, '取った0をもどすと？')] };
  }
  function two(x) {
    var m = /^(\d+)×(\d+)$/.exec(x.k), a = +m[1], b = +m[2], o = b % 10, t = b - o;
    return { look: 'かける数の ' + b + 'を、' + (o ? t + 'と ' + o + 'に分けて考えよう。' : '10の ' + t / 10 + 'つ分と考えよう。'), show: { t: 'lines', l: (o ? [a + ' × ' + o + ' ＝ □'] : []).concat([a + ' × ' + t + ' ＝ □' + (t > 10 ? '（' + a + ' × ' + t / 10 + ' の10倍）' : '')]) }, say: o ? '2つに分けてかけて、最後にたすよ。' : '10倍は、最後に0を1つつけるよ。',
      steps: (o ? partSteps(a, o).concat(parts(a).length > 1 && o ? [st(parts(a).map(function (v) { return v * o; }).join(' ＋ ') + ' は？', a * o, [10, -10, 1], a + ' × ' + o + ' ＝ ' + a * o)] : []) : []).concat([st(a + ' × ' + t / 10 + ' は？', a * t / 10, [10, -10, 1], o ? '10倍して、' + a + ' × ' + t + ' ＝ ' + a * t : ''), fin(x, o ? a * o + ' ＋ ' + a * t + ' は？' : '0を1つつけると？')]) };
  }
  function longdiv(x) {
    var m = /^(\d+)÷(\d+)$/.exec(x.k), n = +m[1], b = +m[2], ds = String(n).split(''), c = 0, o = [], first = 0, h = '';
    ds.forEach(function (d, i) { c = c * 10 + +d; var y = Math.floor(c / b); if (y || o.length) { if (!o.length) { first = i + 1; h = String(c); } o.push(st(c + 'の中に、' + b + 'は いくつ分入る？', y, [1, -1, 2], c % b || i === ds.length - 1 ? (c % b ? 'のこりは ' + c % b + (i < ds.length - 1 ? '。次の位の ' + ds[i + 1] + 'を下ろして ' + (c % b * 10 + +ds[i + 1]) + '。' : '。') : '') : 'のこりは0。次の位の ' + ds[i + 1] + 'を下ろす。')); } c %= b; });
    return { look: '大きい位から順に割っていこう。まず ' + h + 'の中に、' + b + 'は いくつ分入るかな？', show: { t: 'digits', d: ds, hot: ds.map(function (_, i) { return i < first; }) }, say: '色のついた ' + h + 'から始めよう。のこりは、次の位といっしょに割るよ。', steps: o.concat(fin(x, '出てきた数は、左から ' + String(Math.floor(n / b)).split('').join('、') + '。ならべると いくつ？')) };
  }
  function div2(x) {
    var m = /^(\d+)÷(\d+)$/.exec(x.k), n = +m[1], b = +m[2], q = n / b, k = [2, 5, 10, 3].filter(function (v) { return v !== q; }).slice(0, 3).sort(function (u, v) { return u - v; }), p = b * (q - 1);
    return { look: b + 'の いくつ分で ' + n + 'になるかな？ ' + b + 'を何十とみて、見当をつけよう。', show: { t: 'lines', l: k.map(function (v) { return b + ' × ' + v + ' ＝ ' + b * v; }) }, say: n + 'は、このどのあたりかな？', steps: [st(b + ' × ' + (q - 1) + ' ＝ ' + p + '。' + n + 'まで あといくつ？', b, [10, -10, 1]), fin(x, p + ' ＋ ' + b + ' ＝ ' + n + '。' + b + ' × ' + (q - 1) + ' の次は、' + b + ' × いくつ？')] };
  }
  // ── いろいろな形
  function three(x) {
    var m = /^(\d+)＋(\d+)([＋−])(\d+)$/.exec(x.k), a = +m[1], b = +m[2], c = +m[4], s = m[3] === '＋' ? 1 : -1;
    return { look: '数が3つあるね。左から順に、2つずつ計算しよう。', show: { t: 'mark', hot: a + ' ＋ ' + b, post: sign(s) + c }, say: '色のついた所を先に計算するよ。', steps: [st(a + ' ＋ ' + b + ' は？', a + b, [1, -1, 2]), fin(x, a + ' ＋ ' + b + ' の答えは ' + (a + b) + '。だから、' + (a + b) + sign(s) + c + ' は？')] };
  }
  function box(x) {
    var m = /^(\d+)([＋−])□＝(\d+)$/.exec(x.k), a = +m[1], c = +m[3], up = m[2] === '＋', all = up ? c : a, part = up ? a : c;
    return { look: up ? a + 'に いくつたすと、' + c + 'になるかな？ 全体は ' + c + 'だね。' : a + 'から いくつとると、' + c + 'になるかな？ 全体は ' + a + 'だね。', show: { t: 'tape', all: String(all), p: [[part, String(part)], [all - part, '□']] }, say: '全体から、分かっている分をとると □がのこるよ。', steps: [pick('全体の数は どれ？', all, [part, all + part, all + (part === 1 ? 2 : 1)]), fin(x, '全体の ' + all + 'から、分かっている ' + part + 'を引くよ。' + all + ' − ' + part + ' は？')] };
  }
  function mixed(x) {
    var m = /^（(\d+)＋(\d+)）×(\d+)$/.exec(x.k), a, b, c, s; if (m) { a = +m[1]; b = +m[2]; c = +m[3]; return { look: '（ ）があるね。（ ）の中を いちばん先に計算するよ。', show: { t: 'mark', hot: '（' + a + ' ＋ ' + b + '）', post: ' × ' + c }, say: '色のついた所を先に計算するよ。', steps: [st(a + ' ＋ ' + b + ' は？', a + b, [1, -1, 10], '（ ）の中が ' + (a + b) + 'だから、つぎは ' + (a + b) + ' × ' + c + '。' + (a + b > 10 && (a + b) % 10 ? (a + b) + 'を、位ごとに分けて かけるよ。' : ''))].concat(a + b > 10 && (a + b) % 10 ? partSteps(a + b, c) : [], fin(x, a + b > 10 && (a + b) % 10 ? parts(a + b).map(function (v) { return v * c; }).join(' ＋ ') + ' は？' : (a + b) + ' × ' + c + ' は？')) }; }
    m = /^(\d+)([＋−])(\d+)×(\d+)$/.exec(x.k); a = +m[1]; s = m[2] === '＋' ? 1 : -1; b = +m[3]; c = +m[4];
    return { look: 'たし算・ひき算と、かけ算がまざっているね。どちらを先に計算するんだった？', show: { t: 'mark', pre: a + sign(s), hot: b + ' × ' + c }, say: 'かけ算が先。色のついた所から計算するよ。', steps: [st(b + ' × ' + c + ' は？', b * c, [b, -b, 1]), fin(x, b + ' × ' + c + ' の答えは ' + b * c + '。だから、' + a + sign(s) + b * c + ' は？')] };
  }
  // ── 単位・時こく
  function unit(x) {
    var m = /^(\d+)時(?:(\d+)分)?\+(\d+)$/.exec(x.k); if (m) return clock(+m[1], +(m[2] || 0), +m[3], x);
    m = /^(\d+)(km|kg|cm|m|L|分|時間)(?:(\d+)[^=]+)?=(.+)$/.exec(x.k); var a = +m[1], B = m[2], b = +(m[3] || 0), S = m[4], rate = { kmm: 1000, kgg: 1000, cmmm: 10, mcm: 100, LdL: 10, '分秒': 60, '時間分': 60 }[B + S], v = a * rate, tu = a < 10 ? 'つ' : 'こ';
    var l = [pick('1' + B + 'は 何' + S + '？', rate + S, [10, 100, 1000, 60].filter(function (r) { return r !== rate; }).map(function (r) { return r + S; }))];
    if (b && a > 1) l.push(st(a + B + 'は、' + rate + S + 'が ' + a + tu + '分。何' + S + '？', v, [rate, -rate, 10])); l.push(fin(x, b ? v + S + 'と ' + b + S + 'を合わせると？' : rate + S + 'が ' + a + tu + '分で 何' + S + '？'));
    return { look: '1' + B + 'は 何' + S + 'だったかな？ 全部を その単位にそろえよう。', show: { t: 'lines', l: ['1' + B + ' ＝ ' + rate + S, x.k.split('=')[0] + ' ＝ ' + Array(Math.min(a, 5)).fill('1' + B).join('と ') + (a > 5 ? '…（全部で ' + a + tu + '）' : '') + (b ? 'と ' + b + S : '')] }, say: '1' + B + 'が ' + a + tu + (b ? 'と、' + b + S : '') + '。', steps: l };
  }
  function clock(h, m, p, x) {
    var t = m + p, f = m + '分から ' + p + '分進む'; return { look: '長いはりが何分進むかを見よう。60分で ひと回りして、1時間進むよ。', show: { t: 'clock', h: h, m: m, p: p }, say: 'オレンジの分だけ、長いはりが進むよ。' + (t >= 60 ? '12をこえるかな？' : ''),
      steps: [st('長いはりは、' + m + '分から ' + p + '分進む。' + m + ' ＋ ' + p + ' は？', t, [10, -10, 20])].concat(t > 60 ? [st('60分で1時間。' + t + ' − 60 は？', t - 60, [10, -10, 20])] : [], [fin(x, t < 60 ? h + '時の ' + t + '分。答えは？' : t === 60 ? '60分は ちょうど1時間。' + h + '時の1時間後は？' : h + '時の1時間後と、' + (t - 60) + '分。答えは？')]) };
  }
  // ── 小数・分数・大きな数
  function dcount(t, u) { return Math.round(+t * u); }
  function dec(u) { return function (x) {                                                        // u = 10（0.1 のいくつ分）か 100（0.01 のいくつ分）
    var m = /^([\d.]+)([＋−×÷])([\d.]+)$/.exec(x.k), w = u === 10 ? '0.1' : '0.01', a = dcount(m[1], u), mul = m[2] === '×' || m[2] === '÷', b = mul ? +m[3] : dcount(m[3], u), z = m[2] === '＋' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b, op = ' ' + m[2] + ' ';
    var show = mul ? { t: 'lines', l: [m[1] + 'は、' + w + 'が ' + a + 'こ'].concat('それを ' + b + (m[2] === '×' ? '倍する' : 'つに分ける')) } : u === 10 ? { t: 'rods', n: m[2] === '＋' ? [a, b] : [a], b: m[2] === '＋' ? 0 : b, s: 1 } : { t: 'calc', a: (a / u).toFixed(2), b: (b / u).toFixed(2), s: m[2] };
    return { look: '小数は、' + w + 'がいくつ分かで考えると、ふつうの計算になるよ。', show: show, say: show.t === 'rods' ? '棒は1、つぶは0.1。' + (m[2] === '＋' ? '棒どうし、つぶどうしを合わせよう。' : '点線は、とった分。' + (a % 10 < b % 10 ? 'つぶが足りないので、棒を1本、つぶ10個にしたよ。' : 'のこりはいくつ？')) : show.t === 'calc' ? '小数点をそろえて、同じ位どうしで計算しよう。' : '最後に、' + w + 'のこ数を小数にもどすよ。',
      steps: [st(m[1] + 'は、' + w + 'が何こ？', a, [a * 9, -Math.floor(a * 0.9), 1])].concat(mul ? [st(a + op + b + ' は？', z, [1, 10, -1])] : [st(m[3] + 'は、' + w + 'が何こ？', b, [b * 9, -Math.floor(b * 0.9), 1]), st(a + op + b + ' は？', z, [10, -10, 1])], [fin(x, w + 'が ' + z + 'こで いくつ？')]) };
  }; }
  function frac(x) {
    var m = /^(\d+)\/(\d+)([＋−])(\d+)\/\d+$/.exec(x.k), a = +m[1], d = +m[2], b = +m[4], s = m[3] === '＋' ? 1 : -1, n = a + s * b;
    return { look: '分母（下の数）は同じ ' + d + 'だね。分子（上の数）だけを見よう。', show: { t: 'frac', d: d, n: s > 0 ? [a, b] : [a], cut: s > 0 ? 0 : b }, say: '1つ分は 1/' + d + '。' + (s > 0 ? '青とオレンジを合わせて、いくつ分？' : '点線は、とった分。のこりは いくつ分？'),
      steps: [st('分子の計算：' + a + sign(s) + b + ' は？', n, [1, -1, 2]), fin(x, n % d ? '分母は ' + d + 'のまま。答えは？' : '1/' + d + 'が ' + n + 'こ。' + d + 'こで1だから？')] };
  }
  function round(x) {
    var m = /^(\d+)r(\d+)$/.exec(x.k), n = +m[1], u = +m[2], nm = u === 1000 ? '千' : '一万', ds = String(n).split(''), i = ds.length - String(u).length + 1, d = +ds[i], up = d >= 5;
    return { look: nm + 'の位までのがい数だね。その1つ下の位の数字だけを見るよ。', show: { t: 'digits', d: ds, hot: ds.map(function (_, j) { return j === i; }) }, say: '0〜4なら切り捨て、5〜9なら切り上げ。', steps: [st(nm + 'の位の、1つ下の数字は？', d, [1, -1, 2]), pick(d + 'は どっち？', up ? '切り上げ' : '切り捨て', [up ? '切り捨て' : '切り上げ'], up ? nm + 'の位を 1ふやして、下は全部0にする。' : nm + 'の位はそのまま、下は全部0にする。'), fin(x, 'がい数にすると？')] };
  }
  function big(x) {
    var m = /^(\d+)(万|億|兆)(10|100)$/.exec(x.k), n = m[1], u = m[2], k = +m[3], z = k === 10 ? 1 : 2, e = n === '3' ? 4 : 3; return { look: k + '倍すると、位はいくつ上がるかな？', show: { t: 'lines', l: [e + 'を ' + k + '倍すると ' + e * k, e + '万を ' + k + '倍すると ' + e * k + '万'] }, say: '同じように、' + n + u + 'でも考えてみよう。', steps: [pick(k + '倍すると、0は何こふえる？', z + 'こ', [(3 - z) + 'こ', '3こ', '4こ']), fin(x, n + ' × ' + k + ' に「' + u + '」をつけると？')] };
  }
  // ── 図形
  function angle(x) { var m = /^(180|360)-(\d+)$/.exec(x.k), t = +m[1], a = +m[2]; return { look: t === 180 ? '一直線の角は、直角（90°）の2つ分。何度かな？' : '1回転の角は、直角（90°）の4つ分。何度かな？', show: { t: 'angle', all: t, a: a }, say: 'オレンジの所が知りたい角だよ。', steps: [pick(t === 180 ? '一直線の角は 何度？' : '1回転の角は 何度？', t + '°', ['90°', (540 - t) + '°', '270°']), fin(x, '全体の ' + t + '°から、' + a + '°を引くよ。' + t + ' − ' + a + ' は？')] }; }
  function area(x) {
    var m = /^S(\d+)x(\d+)$/.exec(x.k), a = +m[1], b = +m[2], l = [pick('長方形の面積 ＝ たて □ よこ', '×', ['＋', '−', '÷'])]; if (a > 10) l.push(st('10 × ' + b + ' は？', 10 * b, [10, -10, b]), st((a - 10) + ' × ' + b + ' は？', (a - 10) * b, [b, -b, 1]));
    return { look: '面積は、1辺1cmの正方形（1㎠）が いくつならぶかだよ。', show: { t: 'rect', a: a, b: b }, say: 'たてに ' + a + '個、よこに ' + b + '個ならんでいるよ。', steps: l.concat(fin(x, a > 10 ? 10 * b + ' ＋ ' + (a - 10) * b + ' は？' : a + ' × ' + b + ' は？')) };
  }
  // ── 文章題：何を聞かれているか → 図 → 式 → 計算
  function wari(a, b) { return Math.max(a, b) + ' ÷ ' + Math.min(a, b); }   // 式をえらぶ所の、わり算のまちがい
  function word(x) {
    var m = /^w(\d+):(\d+),(\d+)$/.exec(x.k), w = m[1], a = +m[2], b = +m[3], k = w.slice(-1), n = a * b, sub = 0, end = '', look, show, say, f, calc = [];
    if (w === '40') { k = '4'; var t = a; a = b; b = t; } if (w === '41') return change(a, b, x); if (w === '42') k = 'x';
    if (k === '0') { look = '「もらうと、ぜんぶで」とあるね。ふえるのかな、へるのかな？'; show = { t: 'tape', all: '？', p: [[a, a], [b, b]] }; say = '2つを合わせた長さが、知りたい数だよ。'; f = [a + ' ＋ ' + b, a + ' − ' + b]; if (a < b) f[1] = b + ' − ' + a; sub = 1; f.push(a + ' × ' + b, wari(a, b)); }
    if (k === '1') { look = '「ちがいは」とあるね。2つの数の どちらが どれだけ多いかな？'; show = { t: 'tape2', p: [[a, a], [b, b]] }; say = '長さのちがう所が、知りたい数だよ。'; f = [a + ' − ' + b, a + ' ＋ ' + b, a + ' × ' + b, wari(a, b)]; sub = -1; }
    if (k === '2') { look = '「使うと、のこりは」とあるね。ふえるのかな、へるのかな？'; show = { t: 'tape', all: a, p: [[b, b], [a - b, '？']] }; say = '全体から、使った分をとったのこりだよ。'; f = [a + ' − ' + b, a + ' ＋ ' + b, a + ' × ' + b, wari(a, b)]; sub = -1; }
    if (k === '3') { look = '同じ数ずつ、何人分あるかな？ 1人分の数と、人数をさがそう。'; show = { t: 'rows', n: n, w: a }; say = 'よこ1列が 1人分。' + a + 'が ' + b + '人分あるよ。'; f = [a + ' × ' + b, a + ' ＋ ' + b, b > a ? b + ' − ' + a : a + ' − ' + b, wari(a, b)]; if (a === 2 && b === 2) f.splice(1, 1); }   // 2つを2人分は 2＋2 でも正しいので、出さない
    if (k === '4') { look = '同じ数ずつ分けるんだね。全部の数と、人数をさがそう。'; show = { t: 'tape', all: n, p: Array.apply(null, Array(a)).map(function () { return [1, '？']; }) }; say = '全体を ' + a + '人で、同じ長さに分けるよ。'; f = [n + ' ÷ ' + a, n + ' × ' + a, n + ' − ' + a, n + ' ＋ ' + a]; }
    if (k === '5') { look = a + 'ずつ、ふくろに入れるんだね。全部の中に、' + a + 'のまとまりは いくつあるかな？'; show = { t: 'rows', n: n, w: a }; say = 'よこ1列が 1ふくろ分。何列ある？'; f = [n + ' ÷ ' + a, n + ' × ' + a, n + ' − ' + a, n + ' ＋ ' + a]; }
    if (k === '6') { look = '1ふくろに ' + b + '入っていて、それが何ふくろあるかな？'; show = { t: 'tape', all: '？', p: Array.apply(null, Array(a)).map(function () { return [1, b]; }) }; say = b + 'が ' + a + 'ふくろ分あるよ。'; f = [b + ' × ' + a, b + ' ＋ ' + a, b + ' − ' + a, b + ' ÷ ' + a]; calc = partSteps(b, a); }
    if (k === 'x') { look = '「何倍？」だから、赤の長さを1と見よう。青の中に、赤はいくつ分入るかな？'; show = { t: 'tape', all: n + 'm', p: Array.apply(null, Array(b)).map(function () { return [1, a]; }) }; say = '青いリボンを、赤の ' + a + 'mずつで区切ったよ。'; f = [n + ' ÷ ' + a, n + ' − ' + a, n + ' × ' + a, n + ' ＋ ' + a]; }
    if (sub) { calc = addsub({ k: a + (sub > 0 ? '+' : '-') + b, a: x.a, c: x.c }).steps; end = calc.pop().q; }   // 計算の所は、同じ数の計算問題と同じ考え方で
    if (w === '40') { calc = longdiv({ k: n + '÷' + a, a: x.a, c: x.c }).steps; end = calc.pop().q; }
    else if (k === '4' || k === '5' || k === 'x') end = a + 'の段で考えよう。' + a + ' × いくつ ＝ ' + n + '？';
    if (k === '6' && calc.length > 1) end = calc.map(function (z) { return z.a; }).join(' ＋ ') + ' は？';
    return { look: look, show: show, say: say, steps: [pick('どの式で計算する？', f[0], f.slice(1))].concat(calc, fin(x, end || f[0] + ' を計算すると？')) };
  }
  function change(a, b, x) { var c = +/、(\d+)円出/.exec(x.q)[1]; return { look: '「おつり」を聞かれているね。先に、全部でいくら使ったかを考えよう。', show: { t: 'tape', all: c + '円', p: [[a * b, '代金 ' + a + '円が ' + b + '本'], [c - a * b, 'おつり ？']] }, say: '出したお金から、代金をとったのこりが おつり。', steps: [st('代金は ' + a + ' × ' + b + '。いくら？', a * b, [10, -10, a]), fin(x, 'おつりは ' + c + ' − ' + a * b + '。いくら？')] }; }

  function ten(x) { var a = +x.k.split('-')[1]; return { look: a + 'から数えて、10まで あといくつ進むかな？', show: { t: 'frame', n: [a] }, say: '10のわくの、空いている所はいくつ？', steps: a > 8 ? [fin(x, a + 'の次が10。あといくつ？')] : [st(a + 'の次の数は？', a + 1, [1, -1, 2]), fin(x, Array.apply(null, Array(10 - a)).map(function (_, i) { return a + 1 + i; }).join('、') + '。数えた数は 何こ？')] }; }
  // ── まちがえた直後の一言：選んだ答え c から分かる「見直す所」だけ。答え・大きい小さい・ほかの選択肢のことは言わない。理由が分からないときは決めつけず、たしかめ方をすすめる
  var WAY = 'とちゅうの計算を、もう一度見直してみよう。', PL = ['一', '十', '百', '千', '一万'];
  function place(a, c, carry) { var d = Math.abs(a - c), i = 0; if (!d) return WAY; while (d % 10 === 0) { d /= 10; i++; } return '答えの ' + PL[i] + 'の位を、見直そう。' + (carry && carry(i) || ''); }
  // たし算・ひき算：その位の計算を言う（どこを見ればよいかが、その1行だけで分かるように）
  function placeAt(a, b, s, c) { var d = Math.abs(a + s * b - c), i = 0; if (!d) return WAY; while (d % 10 === 0) { d /= 10; i++; } var A = digits(a), B = digits(b), t = lowCarry(a, b, s)(i); if (t || A[i] === undefined || B[i] === undefined) return place(a + s * b, c, lowCarry(a, b, s));
    var u = A[i] + (s < 0 && a % Math.pow(10, i + 1) < b % Math.pow(10, i + 1) ? 10 : 0), z = a + s * b; return u === z || B[i] === z ? place(z, c, lowCarry(a, b, s)) : PL[i] + 'の位の「' + u + sign(s) + B[i] + '」を、見直そう。'; }   // 前の位から くり上がり・くり下がりが来る時（t）は、式を書くと小問題と数がずれるので、位の名前だけ
  function lowCarry(a, b, s) { return function (i) { if (!i) return ''; var t = Math.pow(10, i); return s > 0 ? (a % t + b % t >= t ? 'くり上がりは たしたかな？' : '') : (a % t < b % t ? 'くり下げた 1は 引いたかな？' : ''); }; }
  function back(q, n) { return '答えを たしかめよう。' + q + 'は、' + n + 'になるかな？'; }                                     // 選んだ数を、もとの式に入れてみる
  function missAs(x, c) {
    var m = pm(x), a = m && m.a, b = m && m.b; if (!m) return null; if (a % 10 === 0 && b % 10 === 0) return a + 'と ' + b + 'は、10が 何こずつかな？ 数えてみよう。';
    if (m.s > 0 && a + b < 20) return a < 10 && b < 10 && a + b > 10 ? Math.max(a, b) + 'に いくつ たすと 10かな？ そこから考えよう。' : Math.max(a, b) + 'から ' + Math.min(a, b) + 'つ進むよ。ゆっくり数えてみよう。'; if (m.s < 0 && a < 20) return back(c + ' ＋ ' + b, a); return placeAt(a, b, m.s, +c);
  }
  function missWord(x, c) {
    var m = /^w(\d+):(\d+),(\d+)$/.exec(x.k), a = +m[2], b = +m[3], n = parseInt(c, 10), z = parseInt(x.a, 10);
    if (m[1] === '41') return n === a * b ? 'それは代金だね。聞かれているのは 何かな？' : n === z + a * b - a ? 'えんぴつを 何本買ったかな？ 代金を見直してみよう。' : 'おつりは「出したお金 − 代金」。計算を見直そう。';
    if (m[1] === '42') return n === a * b - a ? 'ちがいではなく、「何倍」を聞かれているよ。' : back(a + ' × ' + n, a * b); var k = m[1].slice(-1);
    if (m[1] === '40') return z < 12 ? back(b + ' × ' + n, a * b) : place(z, n); if (k === '0') return z < 20 ? a + 'と ' + b + 'を 合わせた数を、もう一度数えてみよう。' : placeAt(a, b, 1, n); if (k === '1' || k === '2') return a < 20 ? back(n + ' ＋ ' + b, a) : placeAt(a, b, -1, n);
    if (k === '3') return (n - z) % a === 0 ? a + 'が いくつ分か、もう一度数えてみよう。' : a + 'の段を、もう一度となえてみよう。'; return k === '6' ? place(z, n, mulCarry(b, a)) : back(a + ' × ' + n, a * b);
  }
  function missUnit(x, c) {
    var m = /^(\d+)(km|kg|cm|m|L|分|時間)(?:(\d+)[^=]+)?=(.+)$/.exec(x.k), n = parseInt(c, 10), z = parseInt(x.a, 10); if (!m) { m = /^(\d+)時(?:(\d+)分)?$/; var f = function (t) { var q = m.exec(t); return q[1] * 60 + +(q[2] || 0); }; return Math.abs(f(c) - f(x.a)) === 60 ? '何時になるかを、もう一度見てみよう。' : '何分になるかを、もう一度見てみよう。'; }
    var a = +m[1], b = +(m[3] || 0), R = (z - b) / a; if (n === z - b) return 'さいごのたし算を、もう一度見てみよう。'; if (n === z + b * 9) return 'さいごにたす ' + b + m[4] + 'を、もう一度見てみよう。';
    return n === z + R ? '1' + m[2] + 'が いくつ分あるか、もう一度数えてみよう。' : '1' + m[2] + 'は 何' + m[4] + 'だったかな？';
  }
  function missDec(u) { return function (x, c) {
    var d = Math.abs(Math.round(x.a * u) - Math.round(c * u)); if (/[×÷]/.test(x.k) && +c === Math.round(x.a * 10) && String(c).indexOf('.') < 0) return '小数点の場所を、もう一度見てみよう。';
    return d % u === 0 ? '小数点の左の数を、もう一度見てみよう。' : u === 100 && d % 10 ? '小数点の右の、2つ目の数を見直してみよう。' : '小数点の右の' + (u === 100 ? '、1つ目の' : '') + '数を、もう一度見てみよう。';
  }; }
  function missFrac(x, c) { var d = +/\/(\d+)/.exec(x.k)[1], e = String(c).split('/')[1]; return e && +e !== d ? '分母（下の数）を、もう一度見てみよう。' : '分子（上の数）の「' + x.k.replace(/^(\d+)\/\d+([＋−])(\d+)\/\d+$/, '$1 $2 $3') + '」を、見直そう。'; }
  function missTimes(x, c) { var a = parseInt(x.k, 10); return (c - x.a) % a === 0 ? a + 'が いくつ分か、もう一度数えてみよう。' : a + 'の段を、もう一度となえてみよう。'; }
  function mulCarry(a, b) { return function (i) { var t = Math.pow(10, i); return i && String(b).split('').some(function (d) { return a % t * d >= t; }) ? 'くり上がりは たしたかな？' : ''; }; }
  function missMul(x, c) { var m = x.k.split('×'); return place(+x.a, +c, mulCarry(+m[0], m[1])); }
  function missDiv(x, c) { var m = /^d?(\d+)[\/÷](\d+)$/.exec(x.k); return +x.a < 10 || +c < 12 ? back(m[2] + ' × ' + c, m[1]) : place(+x.a, +c); }
  function missRem(x, c) { var m = /^(\d+)÷(\d+)$/.exec(x.k), v = c.split(' あまり ').map(Number), b = +m[2]; return v[1] >= b ? 'あまりは、わる数より小さいかな？' : v[0] * b > +m[1] ? b + ' × ' + v[0] + ' が、' + m[1] + 'をこえていないかな？' : b + ' × ' + v[0] + ' に、あまりをたすと ' + m[1] + 'になるかな？'; }
  function missMixed(x, c) {
    var m = /^（(\d+)＋(\d+)）×(\d+)$/.exec(x.k); if (m) return +c === +m[1] + m[2] * m[3] ? '（ ）の中を、先に計算したかな？' : '「' + m[1] + ' ＋ ' + m[2] + '」の答えと、かけ算を見直そう。'; m = /^(\d+)([＋−])(\d+)×(\d+)$/.exec(x.k); return +c === (m[2] === '＋' ? +m[1] + +m[3] : m[1] - m[3]) * m[4] ? 'たし算・ひき算と かけ算、先にするのは どっちかな？' : '「' + m[3] + ' × ' + m[4] + '」の答えから、見直してみよう。';
  }
  function missRound(x, c) { var m = /^(\d+)r(\d+)$/.exec(x.k), q = Math.floor(m[1] / m[2]), v = c / m[2]; return v === q || v === q + 1 ? '切り捨てか 切り上げかを、もう一度考えてみよう。' : '左の方の数字を、もう一度見てみよう。'; }
  function missBig(x, c) { return c.replace(/\d/g, '') !== x.a.replace(/\d/g, '') ? '「万・億・兆」の所を、もう一度見てみよう。' : /^10+$/.test(parseInt(c, 10) / parseInt(x.k, 10)) ? '0の数を、もう一度見てみよう。' : 'かけ算の所を、もう一度見直してみよう。'; }
  function missAngle(x, c) { var m = x.k.split('-'); return back(m[1] + '° ＋ ' + c, m[0] + '°'); }
  function missArea(x, c) { var m = /^S(\d+)x(\d+)$/.exec(x.k), n = parseInt(c, 10); return n === (+m[1] + +m[2]) * 2 ? 'まわりの長さではなく、面積を聞かれているよ。' : 'たて × よこ の計算を、もう一度見てみよう。'; }
  var M = { 1: function (x, c) { return back(x.k.split('-')[1] + 'と ' + c, 10); }, 7: missTimes, 8: missTimes, 9: missTimes, 17: missTimes, 18: missTimes, 10: missDiv, 21: missDiv, 33: missDiv, 34: missDiv, 38: missDiv, 11: function () { return '左から順に、もう一度計算してみよう。'; },
    13: function (x, c) { var m = /^(\d+)([＋−])□＝(\d+)$/.exec(x.k); return back(m[1] + ' ' + m[2] + ' ' + c, m[3]); }, 19: missUnit, 20: missUnit, 22: missRem, 25: missMul, 26: missMul, 27: missMul, 28: missDec(10), 29: missFrac, 30: missWord, 31: missWord, 32: missWord, 35: missAngle, 36: missMixed, 37: missRound, 39: missArea, 40: missDec(100), 41: missDec(10), 42: missFrac, 43: missWord, 44: missBig };
  var H = { 1: ten, 2: addsub, 3: addsub, 4: addsub, 5: addsub, 6: addsub, 7: times, 8: times, 9: times, 10: hole, 11: three, 12: addsub, 13: box, 14: addsub, 15: addsub, 16: addsub, 17: times, 18: times, 19: unit, 20: unit, 21: div, 22: divrem, 23: addsub, 24: addsub, 25: split, 26: split, 27: two, 28: dec(10), 29: frac, 30: word, 31: word, 32: word, 33: longdiv, 34: longdiv, 35: angle, 36: mixed, 37: round, 38: div2, 39: area, 40: dec(100), 41: dec(10), 42: frac, 43: word, 44: big };
  var Hint = { MAX: 3, NAME: ['どこを見るか', '図で見てみよう', 'いっしょに解こう'],
    make: function (step, x) { try { return H[step] && x && H[step](x) || null; } catch (e) { if (root.console) console.error('hint', step, x.k, e); return null; } },   // 読みとれない問題は、ヒントなし（前からの「考え方」が出る）
    miss: function (step, x, c) { try { return (M[step] || missAs)(x, String(c)) || WAY; } catch (e) { if (root.console) console.error('miss', step, x.k, c, e); return WAY; } },
    // まちがえた・ヒントを見た問題は、2問あとに 数字を変えて もう一度出す（s.hint.q）。c＝くり返した回数。自分の力で合えば終わり、2回くり返しても合わなければ そこで終わり（特訓と段の上げ下げに まかせる）
    later: function (s, st, k, c) { var h = s.hint = s.hint || { l: [], st: {} }, q = h.q = h.q || []; if (c > 2) return; for (var i = 0; i < q.length; i++) if (q[i].st === st) return; q.push({ st: st, k: k, n: 2, c: c || 0 }); if (q.length > 3) q.shift(); },
    due: function (s) { return (s.hint && s.hint.q || []).filter(function (v) { return v.n <= 0; })[0] || null; },
    // 算数が1問終わった。back＝その問題が「数字を変えて もう一度」だったとき、その印（due の返した物）。good＝ヒントなしで1回目で合った。段ごとの合計 re＝[出した数, 自分の力で合った数]
    after: function (s, back, st, k, good) {
      var h = s.hint; if (h && h.q) { if (back) { h.q = h.q.filter(function (v) { return !(v.st === back.st && v.k === back.k); }); var t = h.st[back.st] = h.st[back.st] || { n: 0, lv: [0, 0, 0], m: 0, g: 0 }; t.re = t.re || [0, 0]; t.re[0]++; if (good) t.re[1]++; } h.q.forEach(function (v) { v.n--; }); }
      if (!good) Hint.later(s, st, k, back ? back.c + 1 : 0);
    },
    // 記録。1問につき1つ：t 日時・st 段・k 問題・lv 見た所（1〜3）・how 自分で押した ask／まちがえて出た miss・m ③でまちがえた回数・g 答えまで見せた・ok 最後に合った。新しい400問だけ残し、段ごとの合計は ずっと残す
    log: function (s, r) {
      var h = s.hint = s.hint || { l: [], st: {} }, t = h.st[r.st] = h.st[r.st] || { n: 0, lv: [0, 0, 0], m: 0, g: 0 }; h.l.push(r); if (h.l.length > 400) h.l.shift();
      t.n++; if (r.lv) t.lv[r.lv - 1]++; t.m += r.m || 0; if (r.g) t.g++; return h;
    } };
  if (typeof module !== 'undefined') module.exports = Hint; else root.Hint = Hint;
})(this);
