// 伝説のビートの計算（いつ何が来るか・当たりの判定・音のおくれの合わせ方）。画面を知らない。数字は B だけで変える
//  拍で書いた「ならび」を作り、秒にして 判定する。1つの動作（さわる）だけで、5つの場所の ならび方がちがう
(function (root) {
  'use strict';
  var B = {
    bpm: { k: 92, a: 104, b: 116, c: 126 },                // むずかしさ（k は 5・6さい、a やさしい、b ふつう、c はやい）
    just: { k: 0.12, a: 0.1, b: 0.09, c: 0.08 },           // ぴったりの幅（秒）
    ok: { k: 0.3, a: 0.24, b: 0.2, c: 0.17 },              // 当たりの幅（秒）。となりの合図との間の 0.42 倍より 広くはしない
    count: 4,                                              // 始まる前の合図の拍
    lag: 0.32, far: 0.36,                                  // おくれの直しの限り、おくれとして数える ずれの限り（秒）
    mash: 3,                                               // つぎの合図までに 関係のない所を これだけたたいたら、その1つは 数えない（でたらめの連打で 金メダルにならない）
    free: 0.25,                                            // 関係のない所を たたいた数は、合図の数の 0.25 倍までは 気にしない。こえた分は 合図が増えたのと同じに数える
    medal: [0.85, 0.62, 0.35]                              // 金・銀・銅（合図のうち いくつ当たったか）
  };
  function Lag(v) {                                        // 音のおくれ と その子のくせ。人ごとに持つ
    var o = { v: v || 0, log: [] };
    o.add = function (raw) { o.log.push(raw); if (o.log.length < 3) return; var s = o.log.slice(-7).sort(function (a, b) { return a - b; }); o.v = Math.max(-B.lag, Math.min(B.lag, o.v + (s[Math.floor(s.length / 2)] - o.v) * 0.5)); };
    return o;
  }

  // ---- ならび：b＝拍（合図の4拍の後が 0）。cue＝見本や前ぶれ、hit＝たたく所。p＝まとまりの番号（2人からは まとまりごとに交代）、pre＝練習（点に入れない） ----
  var PT = {                                               // つるぎ：1小節の打ち方（拍）。だんだん むずかしく
    k: [[0, 2], [0, 2], [0, 1, 2], [0, 2], [0, 1, 2], [0, 2], [0, 1, 2]],
    a: [[0, 2], [0, 1, 2], [0, 2, 3], [0, 1, 2], [1, 2, 3], [0, 1, 3], [0, 1, 2, 3], [0, 2, 3]],
    b: [[0, 1, 2], [0, 2, 3], [0, 1, 1.5, 2], [0, 1, 3], [0, 0.5, 1, 2], [1, 2, 3], [0, 1, 2, 2.5, 3], [0, 1, 1.5, 2, 3]],
    c: [[0, 1, 2], [0, 1, 1.5, 2], [0, 1.5, 3], [0, 0.5, 1, 2], [0, 1.5, 2, 3], [0.5, 1.5, 2.5], [0, 1, 1.5, 2, 3], [0, 0.5, 1, 1.5, 2, 3]]
  };
  var ST = {                                               // いんせき：[着く拍, 飛んでくる拍の数]。2＝青（ふつう）、1＝赤（はやい）
    k: [[4, 2], [8, 2], [12, 2], [15, 2], [18, 2], [22, 2], [25, 2], [28, 2], [32, 2], [34, 2], [38, 2], [40, 2], [44, 2], [46, 2]],
    a: [[4, 2], [7, 2], [10, 2], [12, 2], [16, 1], [19, 1], [22, 2], [24, 1], [27, 2], [29, 2], [32, 1], [34, 2], [37, 1], [40, 2], [42, 2], [44, 1], [46, 2]],
    b: [[4, 2], [7, 2], [10, 1], [12, 2], [14, 1], [17, 2], [18, 2], [21, 1], [23, 2], [24, 1], [27, 2], [28, 1], [31, 2], [32, 2], [34, 1], [36, 2], [37, 1], [40, 2], [41, 2], [43, 1], [45, 2], [46, 1]],
    c: [[4, 2], [6, 1], [9, 2], [10, 1], [12, 2], [13, 2], [15, 1], [17, 2], [18, 1], [19, 1], [22, 2], [23, 2], [25, 1], [26, 1], [29, 2], [30, 1], [31, 2], [33, 1], [34, 1], [36, 2], [37, 1], [40, 2], [41, 2], [42, 1], [44, 1], [45, 1], [46, 2], [47, 1]]
  };
  var SP = {                                               // しっぽ：とぶ所の間（拍）。1 の続く所は「はやい！」の合図が前に付く
    k: [4, 4, 4, 2, 2, 3, 2, 2, 4, 2, 2, 3, 4, 2, 2, 2],
    a: [4, 4, 2, 2, 3, 4, 2, 2, 2, 2, 3, 1, 1, 2, 4, 2, 2, 1, 1, 2],
    b: [4, 4, 2, 2, 2, 1, 1, 2, 2, 4, 1, 1, 1, 1, 2, 2, 4, 2, 1, 1, 2, 1, 1, 2, 2],
    c: [4, 2, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 1, 1, 2, 1, 1, 1, 1, 2, 3, 1, 1, 1, 1, 1, 1, 2, 2]
  };
  var HI = {                                               // ひとみ：[歩く拍の数, 止まる拍の数]。step は 何拍ごとに ふむか
    k: { step: 2, l: [[8, 4], [8, 4], [8, 4], [4, 4], [8, 4]] }, a: { step: 2, l: [[8, 4], [8, 4], [4, 4], [8, 4], [4, 4], [8, 4]] },
    b: { step: 1, l: [[8, 4], [8, 4], [4, 4], [6, 2], [8, 4], [4, 4], [6, 2]] }, c: { step: 1, l: [[8, 4], [6, 2], [4, 4], [6, 2], [6, 2], [8, 4], [4, 2], [6, 2], [8, 4]] }
  };
  var BOSS = {                                             // きょじん：t＝なげる（いんせきと同じ）、r＝まねする（つるぎと同じ）。1つ 8拍
    k: [['r', [0, 2]], ['t', [[4, 2], [7, 2]]], ['r', [0, 2]], ['t', [[3, 2], [6, 2]]], ['r', [0, 1, 2]], ['t', [[3, 2], [5, 2], [7, 2]]], ['r', [0, 1, 2]]],
    a: [['r', [0, 1, 2]], ['t', [[3, 2], [6, 2]]], ['r', [0, 2, 3]], ['t', [[2, 2], [4, 1], [7, 2]]], ['r', [0, 1, 2]], ['t', [[3, 1], [5, 1], [7, 2]]], ['r', [0, 1, 3]], ['r', [0, 1, 2, 3]]],
    b: [['r', [0, 1, 2]], ['t', [[2, 2], [4, 1], [7, 2]]], ['r', [0, 1, 1.5, 2]], ['t', [[2, 2], [3, 2], [5, 1], [7, 1]]], ['r', [0, 2, 3]], ['t', [[2, 1], [4, 2], [5, 2], [7, 1]]], ['r', [0, 0.5, 1, 2]], ['r', [0, 1, 1.5, 2, 3]]],
    c: [['r', [0, 1, 1.5, 2]], ['t', [[2, 2], [3, 1], [5, 2], [6, 1]]], ['r', [0, 1.5, 3]], ['t', [[2, 1], [3, 1], [5, 2], [6, 2], [7, 1]]], ['r', [0, 1.5, 2, 3]], ['t', [[2, 2], [3, 2], [4, 1], [6, 1], [7, 1]]], ['r', [0, 0.5, 1, 2]], ['r', [0, 0.5, 1, 1.5, 2, 3]]]
  };
  function throws(l, at, h, c, p0, pre) { l.forEach(function (x, i) { var q = { b: at + x[0], k: 'hosi', d: x[1], p: p0 + i, pre: i < pre }; c.push({ b: q.b - q.d, k: 'nage', d: q.d, h: q }); h.push(q); }); }
  function copy(l, at, h, c, p, pre) { c.push({ b: at, k: 'mihon', n: l.length, p: p }, { b: at + 4, k: 'kimi', n: l.length, p: p, l: l }); l.forEach(function (x, i) { c.push({ b: at + x, k: 'uti', i: i, n: l.length, p: p, x: x }); h.push({ b: at + 4 + x, k: 'uti', i: i, n: l.length, p: p, x: x, pre: pre }); }); }
  var MAKE = {
    kaji: function (lv, h, c) { PT[lv].forEach(function (l, i) { copy(l, i * 8, h, c, i, !i); }); return PT[lv].length * 8; },
    hosi: function (lv, h, c) { throws(ST[lv], 0, h, c, 0, 2); return 48; },
    sippo: function (lv, h, c) { var b = 0, was = 4; SP[lv].forEach(function (d, i) { if (d === 1 && was !== 1) c.push({ b: b, k: 'hayai' }); if (d !== 1 && was === 1) c.push({ b: b, k: 'futuu' }); b += d; if (d > 1) c.push({ b: b - 1, k: 'furi' }); h.push({ b: b, k: 'sippo', d: d, p: Math.floor(i / 2), pre: i < 2 }); was = d; }); return Math.ceil(b / 4) * 4 + 4; },
    hitomi: function (lv, h, c) { var b = 0, q = HI[lv], p = 0; q.l.forEach(function (x, j) { for (var i = 0; i < x[0]; i += q.step) h.push({ b: b + i, k: 'aruku', p: p, pre: !j }); b += x[0]; c.push({ b: b - 2, k: 'yokoku' }, { b: b, k: 'aku', n: x[1] }, { b: b + x[1] - 1, k: 'tojiru' }, { b: b + x[1], k: 'toji' }); h.push({ b: b, k: 'tomaru', n: x[1], p: p, pre: !j }); b += x[1]; p++; }); return b; },
    kage: function (lv, h, c) { var p = 0; BOSS[lv].forEach(function (x, i) { if (x[0] === 'r') { copy(x[1], i * 8, h, c, p++, !i); } else { throws(x[1], i * 8, h, c, p, 0); p += x[1].length; c.push({ b: i * 8, k: 'kuru' }); } }); return BOSS[lv].length * 8; }
  };

  // id＝場所、lv＝k・a・b・c、np＝人数、st＝始める人、lags＝人ごとの おくれ（Lag の並び）、lead＝この回の前の拍（秒の始まり）
  function make(id, lv, np, st, lags) {
    np = np || 1; st = st || 0; var h = [], c = [], bar = MAKE[id](lv, h, c), beat = 60 / B.bpm[lv], G = { id: id, lv: lv, beat: beat, len: bar, hits: h, cues: c, near: 0, extra: 0, hint: '', lags: lags || [Lag(0)] };
    h.sort(function (a, b) { return a.b - b.b; }); c.sort(function (a, b) { return a.b - b.b; });
    var tap = h.filter(function (x) { return x.k !== 'tomaru'; });
    h.forEach(function (x) { x.t = (x.b + B.count) * beat; x.who = (st + x.p) % np; x.got = 0; if (x.k === 'tomaru') x.t1 = (x.b + x.n + B.count) * beat; });
    tap.forEach(function (x, i) { var a = i ? x.t - tap[i - 1].t : 9, b = i < tap.length - 1 ? tap[i + 1].t - x.t : 9; x.win = Math.min(B.ok[lv], Math.min(a, b) * 0.42); });
    c.forEach(function (x) { x.t = (x.b + B.count) * beat; });
    G.at = function (t) { return t / beat - B.count; };                                             // いま 何拍目か（小数。はじめの合図は -4〜0）
    function lag(w) { return G.lags[w] || G.lags[0]; }
    // たたいた。who＝だれ（null は いま番の人）。当たった物を返す。はずれは null（G.hint＝early・late・stop）
    G.tap = function (t, who) {
      var best = null, bd = 9, w, u; G.hint = '';
      tap.forEach(function (x) { if (who != null && x.who !== who) return; var d = t - lag(x.who).v - x.t; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = x; } });
      if (!best) return null; w = best.who; u = t - lag(w).v; var raw = bd + lag(w).v;
      var s = h.filter(function (x) { return x.k === 'tomaru' && u > x.t + Math.min(0.22, beat * 0.4) && u < x.t1 - beat; })[0];   // 「とじる」の合図（1拍前）からは、ふみ出しても よい
      if (s) { if (!s.got) { s.got = -1; s.slip = true; } G.hint = 'stop'; return null; }
      if (Math.abs(raw) < Math.min(B.far, best.win * 2.2) && !best.seen) { best.seen = true; lag(w).add(raw); }
      if (best.got || Math.abs(bd) >= best.win) { if (lv === 'k' && c.some(function (x) { return x.k === 'mihon' && u > x.t - best.win && u < x.t + 4 * beat; })) { G.hint = 'mada'; return null; }   // 5・6さい：見本に つられて たたいた分は 数えない
        if (Math.abs(bd) > best.win * 1.15) { G.near++; if (!best.pre) G.extra++; } if (!best.got && Math.abs(bd) < B.far) G.hint = bd < 0 ? 'early' : 'late'; return null; }
      best.d = bd; best.got = G.near >= B.mash ? 3 : Math.abs(bd) <= Math.min(B.just[lv], best.win) ? 2 : 1; G.near = 0; return best;
    };
    // すぎた物：のがした物（-1）と、止まれた物（1）を返す
    G.pass = function (t) { var l = []; h.forEach(function (x) { if (x.got || x.out) return; if (x.k === 'tomaru') { if (t - lag(x.who).v > x.t1 - Math.min(0.3, beat * 0.5)) { x.got = 2; x.out = true; l.push(x); } } else if (t - lag(x.who).v > x.t + x.win) { x.got = -1; x.out = true; G.near = Math.max(0, G.near - 1); l.push(x); } }); return l; };
    G.end = function (t) { return G.at(t) > bar + 1; };
    G.sum = function (w) { var r = { n: 0, just: 0, ok: 0 }; h.forEach(function (x) { if (x.pre || w != null && x.who !== w) return; r.n++; if (x.got === 2) r.just++; else if (x.got === 1) r.ok++; }); r.hit = r.just + r.ok; var slip = h.filter(function (x) { return x.slip && !x.pre && (w == null || x.who === w); }).length, over = slip * 2 + (w == null ? Math.max(0, G.extra - r.n * B.free) : 0); r.rate = r.n ? r.hit / (r.n + over) : 0; r.medal = r.rate >= B.medal[0] ? 3 : r.rate >= B.medal[1] ? 2 : r.rate >= B.medal[2] ? 1 : 0; return r; };
    return G;
  }
  root.BeatCore = { B: B, make: make, Lag: Lag, IDS: Object.keys(MAKE) }; if (typeof module !== 'undefined') module.exports = root.BeatCore;
})(typeof window === 'undefined' ? globalThis : window);
