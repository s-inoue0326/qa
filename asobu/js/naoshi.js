// まちがえっぱなしにしない・むずかしさを合わせる、の決まり（2026-12-27、本人依頼）。計算だけで、画面・音・保存には触らない。数字は rules.json の learn.naoshi と learn.level
// まちがえた問題は、①その場で、途中を1つ空欄にした小さい問題（blank）を通ってから、同じ問題をもう一度（1回まで）②2問あとに、数や言葉を変えた同じ種類（算数は hint.js の later・due、ほかの教科は下の q）
// ③別の日に2回（次の日・その3日あと）。2回とも自分の力で1回目に合ったら終わり（s.nao.l）④2問続けて外れたら1つ下の段へ、5問続けて合ったら1つ上の段へ（flow。grow.js の g.now）。上げた直後に外れたら、もとへ戻す
// 助けのあとの正解は、どの数え方でも「自分の力の正解」に入れない（kiroku の w・h が残る）
// s.nao = { l: { 'ma|段|問題': { d: 次に出す日（日の番号）, i: 別の日に合った回数, w: まちがえた回数 } }, q: [{ b, id, k, n }], g: 前に出してからの問題の数, now: { k, key } }
(function (root) {
  'use strict';
  function no(day) { return Math.round(Date.parse(day + 'T00:00:00Z') / 864e5); }
  function make(L) {
    var V = L.naoshi, N = {};
    function box(s) { return s.nao = s.nao || { l: {}, q: [], g: 0 }; }
    // 1問の結果を書きとめる。good＝1回目に、助けなしで合った。出し直しで数を変えた問題（now）は、もとの問題の結果として数える
    N.done = function (s, key, good, day, k) {
      var o = box(s), n = no(day), w = o.now; if (w && w.k === k) key = w.key; if (w) delete o.now; var z = o.l[key];
      if (!good) { if (!z) { var ks = Object.keys(o.l); if (ks.length >= V.max) delete o.l[ks.sort(function (x, y) { return o.l[x].d - o.l[y].d; })[0]]; } o.l[key] = { d: n + V.days[0], i: 0, w: (z ? z.w : 0) + 1 }; return; }
      if (!z || n < z.d) return; if (++z.i >= V.days.length) delete o.l[key]; else z.d = n + V.days[z.i];
    };
    // 今日出す物（古い順）。b＝教科。3週間より前の物は、もう出さずに片付ける
    N.due = function (s, day, b) {
      var o = s.nao, n = no(day); if (!o) return []; Object.keys(o.l).forEach(function (k) { if (n - o.l[k].d > V.old) delete o.l[k]; });
      return Object.keys(o.l).filter(function (k) { return o.l[k].d <= n && k.split('|')[0] === b; }).sort(function (x, y) { return o.l[x].d - o.l[y].d || o.l[y].w - o.l[x].w; }).map(function (k) { var a = k.split('|'); return { key: k, id: a[1], k: a.slice(2).join('|'), i: o.l[k].i }; });
    };
    // 出し直しをはさむ番か。V.every 問に1回まで（出し直しばかりにならないように）
    N.turn = function (s) { var o = box(s); return ++o.g >= V.every; };
    N.give = function (s, z, k) { var o = box(s); o.g = 0; o.now = { k: k, key: z.key }; };
    // 算数のほかの教科：2問あとに、同じ種類のちがう問題
    N.later = function (s, b, id, k) { var q = box(s).q; if (q.some(function (x) { return x.b === b && x.id === id; })) return; q.push({ b: b, id: id, k: k, n: V.after }); if (q.length > 3) q.shift(); };
    N.tick = function (s) { var q = s.nao && s.nao.q || []; q.forEach(function (x) { x.n--; }); return q.filter(function (x) { return x.n <= 0; })[0] || null; };
    N.take = function (s, b) { var q = s.nao && s.nao.q || [], i = q.findIndex(function (x) { return x.b === b && x.n <= 0; }); return i < 0 ? null : q.splice(i, 1)[0]; };

    // ---- むずかしさ（算数・ほかの教科・小さい子の遊びで、同じ決まり。それぞれ別に数える） ----
    // z＝数を書く所（z.run＝続けて1回目に合った数、z.bad＝続けて外れた数）。fresh＝上げたばかりの段の問題か。返す物：1＝1つ上へ、-1＝1つ下へ（上げたばかりなら、もとへ）、0＝そのまま
    // o.hasty＝読めないほど早い まちがい（下げる数には入れない）、o.early＝読めないほど早い正解（続いた数には入れない）
    N.flow = function (z, good, o, fresh) {
      var M = L.level; if (good) { z.bad = 0; if (!o.early) z.run = (z.run || 0) + 1; if (z.run < M.up) return 0; z.run = 0; return 1; }
      z.run = 0; if (fresh) { z.bad = 0; return -1; } if (o.hasty) return 0; z.bad = (z.bad || 0) + 1; if (z.bad < M.down) return 0; z.bad = 0; return -1;
    };
    // 段が番号だけの物（ほかの教科・小さい子の遊び）。at＝いまの段、max＝いちばん上。新しい段を返す
    N.level = function (z, at, max, good, o) {
      var r = N.flow(z, good, o || {}, !!z.up); if (good && z.up && --z.up.n < 1) delete z.up; if (!r) return at; if (r < 0) { delete z.up; return Math.max(0, at - 1); } if (at >= max) return at; z.up = { n: 2 }; return at + 1;
    };
    return N;
  }

  // ---- 途中を1つ空欄にした、小さい問題 ----
  function near(a) { var c = [a]; [1, -1, 2, 10, 3].forEach(function (d) { if (c.length < 4 && a + d > 0) c.push(a + d); }); return c.map(String); }
  // 算数。{ q: □のある式か文, a, c, n: うまった式 }。h＝Hint.make の返した物（③の小さな問題を使う）。作れない問題は null
  // mi＝まちがえた直後の一言（Hint.miss）。小問題と一言が ちがう所を指すと、何をするのか分からなくなるので、「十の位の…を、見直そう」なら その位の小問題を選ぶ。合う物が無ければ、一言の方を小問題に合わせる。返す物の m＝画面に出す一言
  function blank(x, h, mi) {
    var p = /^(?:答えの )?(.+?の位)[のを]/.exec(mi || ''), i, b, S = h && h.steps || [];
    if (p) for (i = 0; i < S.length - 1; i++) if (S[i].q.indexOf(p[1] + '：') === 0 && S[i].a !== x.a) { b = ofStep(x, S[i]); b.m = mi; return b; }
    b = blank1(x, h); if (b) b.m = b.e ? '絵を 見て、数えてみよう。' : /^どの式/.test(b.q) ? 'まず、式を考えよう。' : p || /^答えを たしかめよう/.test(mi || '') ? 'まず、とちゅうの計算を してみよう。' : mi || ''; return b;
  }
  function ofStep(x, s) { return { q: s.q.replace(/^([\d ＋−×÷]+) は？$/, '$1 ＝ □'), a: s.a, c: s.c.slice(), n: s.q.replace(/ は？$/, ' ＝ ' + s.a).replace(/？$/, '？ → ' + s.a) + (s.n && s.n.indexOf(String(x.a)) < 0 ? '。' + s.n : '') }; }
  function blank1(x, h) {
    var m = /^(\d+)([-+])(\d+)$/.exec(x.k), z = function (q, a) { return { q: q, a: String(a), c: near(a), n: q.replace('□', a) }; };
    if (m) {
      var a = +m[1], b = +m[3], f = Math.max(a, b), l = Math.min(a, b), t;
      if (m[2] === '+') { if (f < 10 && a + b > 10) return z('先に 10を作ろう。' + f + ' ＋ □ ＝ 10', 10 - f); if (b > 9 && a > 9 && a < 100 && b < 100 && (a % 10) + (b % 10)) { t = a - a % 10 + b - b % 10; return z('十の位は 合わせて ' + t + '。一の位は ' + a % 10 + ' ＋ ' + b % 10 + ' ＝ □', a % 10 + b % 10); } }
      else if (a > 10 && a < 20 && b < 10 && a % 10 < b) return z(a + 'を 10と いくつに分ける？ ' + a + ' ＝ 10 ＋ □', a - 10); else if (a < 100 && b > 10 && b % 10) return z(a + ' − ' + (b - b % 10) + ' ＝ ' + (a - b + b % 10) + '。' + b + 'を引くには、あと □を引く', b % 10);
    }
    m = /^(\d+)x(\d+)$/.exec(x.k); if (m && +m[2] > 2) return z(m[1] + ' × ' + (m[2] - 1) + ' ＝ ' + m[1] * (m[2] - 1) + '。' + m[1] + ' × ' + m[2] + ' ＝ ' + m[1] * (m[2] - 1) + ' ＋ □', +m[1]);
    // 10までの小さい たし算・ひき算：「5の1つ前の数は？」（答え4）のような、答えにつながらない途中は聞かない（4 を そのまま答えに入れて「合っているよ、とちゅう」と言われた。2027-01-02）。数を ならべた絵で、答えになる数を聞く。ふえた・ちがいは「3 ＋ □ ＝ 5」
    function sm(t) {
      var m = /^(\d+) ?([-+−＋]) ?(\d+)$/.exec(t) || /（(\d+) ([＋−]) (\d+)）/.exec(t) || /^(\d+) (＋) (\d+) は？$/.exec(t), a, b, p; if (!m) return null; a = +m[1]; b = +m[3]; p = m[2] === '+' || m[2] === '＋';
      if (a > 10 || b > 10 || (p ? a + b > 10 && a !== 10 && b !== 10 : a < b)) return null;
      return Object.assign(p ? z(a + ' ＋ ' + b + ' ＝ □', a + b) : h && h.mu === 'heri' ? z(a + ' − □ ＝ ' + b, a - b) : h && h.mu === 'fue' ? z(b + ' ＋ □ ＝ ' + a, a - b) : z(a + ' − ' + b + ' ＝ □', a - b), { e: 1 });
    }
    m = sm(x.k); if (m) return m;
    var s = h && h.steps && h.steps.length > 1 ? h.steps[h.steps.length - 2] : null; if (s && /の(?:1つ前|次)の数は/.test(s.q)) return sm(h.steps[h.steps.length - 1].q) || null; if (s && /わたすよ/.test(s.q) && h.steps.length > 2) s = h.steps[h.steps.length - 3]; if (s && s.a !== x.a) return ofStep(x, s);
    // 小さすぎて途中が無い物（5 ＋ 1、10 − 9、6 × 2、25 ÷ 5 など）：入れかえた式・逆の式で考える。引き算・わり算は □ が答えと同じになる
    m = /^(\d+)([-+x])(\d+)$/.exec(x.k); if (m) return m[2] === '+' ? z(m[1] + ' ＋ ' + m[3] + ' ＝ ' + m[3] + ' ＋ □', +m[1]) : m[2] === '-' ? z(m[3] + ' ＋ □ ＝ ' + m[1], m[1] - m[3]) : +m[3] === 2 ? z(m[1] + ' × 2 ＝ ' + m[1] + ' ＋ □', +m[1]) : null;
    m = /^d?(\d+)[/÷](\d+)$/.exec(x.k); return m && m[1] % m[2] === 0 ? z(m[2] + ' × □ ＝ ' + m[1], m[1] / m[2]) : null;
  }
  // 小さい問いに付ける絵（hintbox.js の PIC）。b＝小さい問い、x＝数だけの問題、h＝ヒント。問いの式から決め、作れない時は、もとの問題のヒントの絵
  function fig(b, x, h) {
    var q = String(b.q).replace(/《[^》]*》/g, ''), a = /^\d+$/.test(b.a) ? +b.a : null, t = q.replace(/□/g, a), m, l = [], re = /(\d+) ([＋−×]) (?=(\d+))/g, p, s = h && [h.show, h.show1].filter(function (v) { return v && v.t !== 'lines' && v.t !== 'yomu'; }) || [];
    if (a !== null) {
      if ((m = /^(\d+)を 10と いくつに/.exec(q))) return { t: 'frame', n: [10, +m[1] - 10] };
      if ((m = /^(1|10|100)が (\d+)[^\d、。]{1,3}で いくつ/.exec(q)) && +m[2] < 13) return { t: 'blk', l: [{ n: m[1] === '1' ? [+m[2], 0, 0] : m[1] === '10' ? [0, +m[2], 0] : [0, 0, +m[2]] }] };   // 聞いている位だけを出す（ばらも出すと、数がちがう）
      if ((m = /^(\d+)に いくつ たすと 10/.exec(q))) return { t: 'frame', n: [+m[1]] };
      if ((m = /^(\d+)は、10と いくつを/.exec(q))) return { t: 'frame', n: [10, +m[1] - 10] };
      if ((m = /(\d+)の1つ前の数/.exec(q)) && +m[1] < 21) return { t: 'frame', n: [Math.min(10, +m[1])].concat(+m[1] > 10 ? [+m[1] - 10] : []), cut: 1 };
      if ((m = /(\d+)の次の数/.exec(q)) && +m[1] < 10) return { t: 'frame', n: [+m[1], 1] };
      if ((m = /^(\d+)の中に、(\d+)は/.exec(q)) && m[2] < 11 && m[1] / m[2] <= 10) return { t: 'rows', n: +m[1], w: +m[2] };
      if ((m = /^\d\d+ × \d+ ＝ (\d+)。(\d+)まで/.exec(q))) return { t: 'tape', all: m[2], p: [[+m[1], m[1]], [Math.max(+m[2] - m[1], m[2] / 5), '？']] };
      m = /^(\d+)[x×](\d+)$/.exec(x && x.k || ''); if (m && m[1] < 10 && m[2] < 10) return { t: 'rows', n: m[1] * m[2], w: +m[1] };
      m = /^d?(\d+)[/÷](\d+)$/.exec(x && x.k || ''); if (m && m[1] < 82 && m[2] < 10 && m[1] / m[2] <= 10) return { t: 'rows', n: +m[1], w: +m[2] };
      // 3つ以上の足し算（くり上がりの 7 ＋ 4 ＋ 1 など）は、全部の数を描く。足し算と引き算がまざる物は、ここでは描かない
      m = /\d+(?: [＋−×] \d+){2,}/g; while ((p = m.exec(t))) l.push(p[0]); if (l.length) { m = l[l.length - 1]; if (/[−×]/.test(m)) return s[0] || null; m = m.split(' ＋ ').map(Number); return m.reduce(function (u, v) { return u + v; }, 0) < 100 ? { t: 'rods', n: m } : s[0] || null; }
      while ((p = re.exec(t))) l.push(p); p = l[l.length - 1];
      if (p) { var u = +p[1], v = +p[3]; if (p[2] === '＋' && u < 11 && v < 11) return { t: 'frame', n: [u, v] }; if (p[2] === '＋' && u + v < 100) return { t: 'rods', n: [u, v] }; if (p[2] === '−' && u < 21 && u > v && v < 11) return { t: 'frame', n: [Math.min(10, u)].concat(u > 10 ? [u - 10] : []), cut: v }; if (p[2] === '−' && u < 100 && u > v) return { t: 'rods', n: [u], b: v }; if (p[2] === '×' && u < 10 && v < 10 && u && v) return { t: 'rows', n: u * v, w: u }; }
    }
    return s[0] || null;
  }
  // 言葉の答え：1文字だけ空欄にした形（「き□うしつ」）。数の答え・1文字の答えは ''。まん中に近い字をかくす
  // c＝選択肢。ほかの選択肢にも全部ある字はかくさない（かくしても手がかりにならないため）
  function moji(a, c) { var t = String(a).replace(/《[^》]*》/g, ''), l = Array.from(t); if (l.length < 2 || l.length > 9 || /[\d０-９a-zA-Z＋−×÷＝]/.test(t)) return ''; 
    var m = Math.floor(l.length / 2), ot = (c || []).map(function (x) { return String(x).replace(/《[^》]*》/g, ''); }).filter(function (x) { return x !== t; }), ok = l.map(function (_, i) { return i; }).filter(function (i) { return !ot.length || !ot.every(function (x) { return x.indexOf(l[i]) >= 0; }); }), pick = function (re) { var o = ok.filter(function (i) { return re.test(l[i]); }); return o.sort(function (a, b) { return Math.abs(a - m) - Math.abs(b - m) || b - a; })[0]; }, i = pick(/[一-龠々]/); if (i === undefined) i = /^[ぁ-んー]+$/.test(t) ? pick(/./) : pick(/[^のはをがにでとも・、。 　]/);   // 漢字があれば漢字をかくす（「の」「は」などをかくしても、意味を考えないため）
    if (i === undefined) return '';
    // 漢字の言葉の途中を空けると、残った字のふりがなが出せない（意味→意□）。前後の漢字もいっしょに空ける。答えが全部空く時だけ1文字
    var kj = /[一-龠々]/, p = i, q = i; if (kj.test(l[i])) { while (p > 0 && kj.test(l[p - 1])) p--; while (q < l.length - 1 && kj.test(l[q + 1])) q++; } if (q - p + 1 === l.length) p = q = i;
    for (; p <= q; p++) l[p] = '□'; t = l.join(''); var rb = typeof module !== 'undefined' ? require('./ruby.js') : root.Ruby, no = []; if (rb) rb.parse(t, no); return no.length ? '' : t;   // 残った字が読めない形になる物（太□・仙□市）は出さない
  }
  var X = { make: make, blank: blank, moji: moji, no: no, fig: fig };
  if (typeof module !== 'undefined') module.exports = X; else root.Naoshi = X;
})(typeof window === 'undefined' ? globalThis : window);
