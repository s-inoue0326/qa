// まちがえっぱなしにしない・むずかしさを合わせる、の決まり（2026-12-27、本人依頼）。計算だけで、画面・音・保存には触らない。数字は rules.json の learn.naoshi と learn.level
// まちがえた問題は、①その場で、途中を1つ空欄にした小さい問題（blank）を通ってから、同じ問題をもう一度（1回まで）②2問あとに、数や言葉を変えた同じ種類（算数は hint.js の later・due、ほかの教科は下の q）
// ③別の日に2回（次の日・その3日あと）。2回とも自分の力で1回目に合ったら終わり（s.nao.l）④続けて外れたら、もとになる段にとどまり、できるようになったら戻る（grow.js の g.ez）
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
      if (!good) { if (z || Object.keys(o.l).length < V.max) o.l[key] = { d: n + V.days[0], i: 0, w: (z ? z.w : 0) + 1 }; return; }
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

    // ---- むずかしさ（算数の段） ----
    // g.lvl＝{ s: いま見ている段, r: その段の新しい結果 }、g.ez＝{ t: もとの段, s: とどまっている段 }。上げるのは grow.js の「身についた」（10問中8問＋別の日）。ここでは、下げる・戻すだけを決める
    N.step = function (g, top, step, good, lower, upper, hasty) {   // hasty＝読めないほど早い まちがい（2 と書く）。下げる判断には数えず、戻す判断には まちがいとして数える
      if (g.ez && g.ez.t !== top) delete g.ez; var cur = g.ez ? g.ez.s : top; if (step !== cur) return;
      var z = g.lvl && g.lvl.s === cur ? g.lvl : g.lvl = { s: cur, r: [] }, M = L.level; z.r = z.r.concat(good ? 1 : hasty ? 2 : 0).slice(-10); var n = z.r.length, w = z.r.filter(function (v) { return v < 2; }), one = function (l, k) { return l.slice(-k).filter(function (v) { return v === 1; }).length; };
      if (g.ez && n >= M.back[0] && one(z.r, M.back[0]) >= M.back[1]) { var u = upper(cur); delete g.lvl; g.bad = 0; g.now = u; if (u === top) delete g.ez; else g.ez.s = u; return 'back'; }   // 1段ずつ、もとの段へ戻る（一気に戻すと、また続けて外れる）
      if (!hasty && (w.length >= M.low[0] && one(w, M.low[0]) <= M.low[1] || w.length >= 10 && one(w, 10) < M.ten)) { var l = lower(cur); if (l === cur) return; g.ez = { t: top, s: l }; delete g.lvl; g.now = l; g.bad = 0; return 'down'; }
    };
    // 小さい子の遊び（1回3問）。S＝s.small、ok＝1回目に合った数。3回分で9問中8問なら上へ、2回分で6問中2問以下なら下へ。上げるのは1日に1段まで
    N.small = function (S, kind, ok, day, max) {
      var R = S.run = S.run || {}, l = R[kind] = (R[kind] || []).concat(ok).slice(-3), lv = S.lv[kind] || 0, sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, up = S.up = S.up || {};
      if (l.length > 2 && sum(l) >= 8 && lv < max - 1 && up[kind] !== day) { lv++; up[kind] = day; R[kind] = []; } else if (l.length > 1 && sum(l.slice(-2)) <= 2 && lv > 0) { lv--; R[kind] = []; }
      return S.lv[kind] = lv;
    };
    return N;
  }

  // ---- 途中を1つ空欄にした、小さい問題 ----
  function near(a) { var c = [a]; [1, -1, 2, 10].forEach(function (d) { if (c.length < 3 && a + d > 0) c.push(a + d); }); return c.map(String); }
  // 算数。{ q: □のある式か文, a, c, n: うまった式 }。h＝Hint.make の返した物（③の小さな問題を使う）。作れない問題は null
  function blank(x, h) {
    var m = /^(\d+)([-+])(\d+)$/.exec(x.k), z = function (q, a) { return { q: q, a: String(a), c: near(a), n: q.replace('□', a) }; };
    if (m) {
      var a = +m[1], b = +m[3], f = Math.max(a, b), l = Math.min(a, b), t;
      if (m[2] === '+') { if (f < 10 && a + b > 10) return z(f + ' ＋ ' + l + ' ＝ ' + f + ' ＋ □ ＋ ' + (l - 10 + f), 10 - f); if (b > 9 && a > 9 && a < 100 && b < 100 && (a % 10) + (b % 10)) { t = a - a % 10 + b - b % 10; return z(a + ' ＋ ' + b + ' ＝ ' + t + ' ＋ □', a % 10 + b % 10); } }
      else if (a > 10 && a < 20 && b < 10 && a % 10 < b) return z(a + ' − ' + b + ' ＝ 10 − ' + b + ' ＋ □', a - 10); else if (a < 100 && b > 10 && b % 10) return z(a + ' − ' + b + ' ＝ ' + (a - b + b % 10) + ' − □', b % 10);
    }
    m = /^(\d+)x(\d+)$/.exec(x.k); if (m && +m[2] > 2) return z(m[1] + ' × ' + m[2] + ' ＝ ' + m[1] * (m[2] - 1) + ' ＋ □', +m[1]);
    var s = h && h.steps && h.steps.length > 1 ? h.steps[h.steps.length - 2] : null; return s && s.a !== x.a ? { q: s.q.replace(/^([\d ＋−×÷]+) は？$/, '$1 ＝ □'), a: s.a, c: s.c.slice(), n: s.q.replace(/ は？$/, ' ＝ ' + s.a).replace(/？$/, '？ → ' + s.a) + (s.n ? ' ' + s.n : '') } : null;
  }
  // 言葉の答え：1文字だけ空欄にした形（「き□うしつ」）。数の答え・1文字の答えは ''。まん中に近い字をかくす
  // c＝選択肢。ほかの選択肢にも全部ある字はかくさない（かくしても手がかりにならないため）
  function moji(a, c) { var t = String(a).replace(/《[^》]*》/g, ''), l = Array.from(t); if (l.length < 2 || l.length > 9 || /[\d０-９a-zA-Z＋−×÷＝]/.test(t)) return ''; 
    var m = Math.floor(l.length / 2), ot = (c || []).map(function (x) { return String(x).replace(/《[^》]*》/g, ''); }).filter(function (x) { return x !== t; }), ok = l.map(function (_, i) { return i; }).filter(function (i) { return !ot.length || !ot.every(function (x) { return x.indexOf(l[i]) >= 0; }); }), pick = function (re) { var o = ok.filter(function (i) { return re.test(l[i]); }); return o.sort(function (a, b) { return Math.abs(a - m) - Math.abs(b - m) || b - a; })[0]; }, i = pick(/[一-龠々]/); if (i === undefined) i = /^[ぁ-んー]+$/.test(t) ? pick(/./) : pick(/[^のはをがにでとも・、。 　]/);   // 漢字があれば漢字をかくす（「の」「は」などをかくしても、意味を考えないため）
    if (i === undefined) return ''; l[i] = '□'; return l.join('');
  }
  var X = { make: make, blank: blank, moji: moji, no: no };
  if (typeof module !== 'undefined') module.exports = X; else root.Naoshi = X;
})(typeof window === 'undefined' ? globalThis : window);
