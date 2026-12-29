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

  function medal(r) { return r >= B.medal[0] ? 3 : r >= B.medal[1] ? 2 : r >= B.medal[2] ? 1 : 0; }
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
    G.sum = function (w) { if (w === true) w = null; var r = { n: 0, just: 0, ok: 0 }; h.forEach(function (x) { if (x.pre || w != null && x.who !== w) return; r.n++; if (x.got === 2) r.just++; else if (x.got === 1) r.ok++; }); r.hit = r.just + r.ok; var slip = h.filter(function (x) { return x.slip && !x.pre && (w == null || x.who === w); }).length, over = slip * 2 + (w == null ? Math.max(0, G.extra - r.n * B.free) : 0); r.rate = r.n ? r.hit / (r.n + over) : 0; r.medal = medal(r.rate); return r; };
    return G;
  }
  // みんなで いっしょに（協力、本人の決定 2026-12-29）：全員が 同じ合図で 同時に たたく。点は 全員で1つ。だれが のがしたかは 画面に出さない
  //  たたく所の数は、人ごとに 自動で変わる（年や学年は 聞かない）：2つ続けて のがした人は、間が2拍より広い所（x.ez）だけになり、8つ続けて合えば もとに もどる。その間も、ほかの合図で たたけば 数に入る
  //  ずっと さわらない人（席を はなれた人）は、数から外れる。また たたけば もどる
  //  x.by＝1人ずつの結果（0 まだ、2 ぴったり、1 当たり、3 連打の中、-1 のがした、9 その人には 無かった所）。x.got は だれか1人でも 当たれば 正
  function minna(id, lv, np, lags, ez) {
    var G = make(id, lv, 1, 0, [Lag(0)]), h = G.hits, beat = G.beat, tap = h.filter(function (x) { return x.k !== 'tomaru'; }), l = -9, wez = Math.min(B.ok.k, beat * 2 * 0.42), P = [], i;
    tap.forEach(function (x) { x.ez = x.b - l >= 2; if (x.ez) l = x.b; x.wz = x.ez ? Math.max(x.win, wez) : x.win; }); h.forEach(function (x) { x.by = []; for (i = 0; i < np; i++) x.by.push(0); if (x.k === 'tomaru') x.ez = true; });
    for (i = 0; i < np; i++) P.push({ ez: !!(ez && ez[i]), up: 8, ms: 0, hs: 0, quiet: 0, off: false, from: -9, near: 0, extra: 0, slip: 0, lag: lags[i] });
    G.minna = true; G.P = P; G.soro = 0;
    G.need = function (x, i) { var p = P[i]; return !p.off && (x.ez || !p.ez && x.t > p.from); };
    G.show = function (x, i) { return G.need(x, i) || P[i].off && x.ez; };   // 輪を出すか。様子を見ている人にも 出しておく（いつでも入れるように）
    G.tap = function (t, i) {
      var p = P[i], u = t - p.lag.v, best = null, bd = 9; G.hint = ''; if (!p) return null; p.quiet = 0; if (p.off) { p.off = false; p.ez = true; }
      var s = h.filter(function (x) { return x.k === 'tomaru' && u > x.t + Math.min(0.22, beat * 0.4) && u < x.t1 - beat; })[0]; if (s) { if (s.by[i] !== -1 && !p.ez && !s.pre) p.slip++; s.by[i] = -1; s.slip = true; G.hint = 'stop'; return null; }
      tap.forEach(function (x) { var d = u - x.t; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = x; } }); if (!best) return null;
      if (p.ez && !(Math.abs(bd) < best.win && !best.by[i])) tap.forEach(function (x) { var d = u - x.t; if (x.ez && !x.by[i] && Math.abs(d) < x.wz && (best.by[i] || !best.ez)) { best = x; bd = d; } });
      var w = p.ez ? best.wz : best.win, raw = bd + p.lag.v; best.seen = best.seen || []; if (Math.abs(raw) < Math.min(B.far, best.win * 2.2) && !best.seen[i]) { best.seen[i] = true; p.lag.add(raw); }
      if (best.by[i] || Math.abs(bd) >= w) {
        if ((p.ez || lv === 'k') && G.cues.some(function (x) { return x.k === 'mihon' && u > x.t - best.win && u < x.t + 4 * beat; })) { G.hint = 'mada'; return null; }   // たたく所を 少なくしている人・とてもゆっくり：見本に つられて たたいた分は 数えない
        if (Math.abs(bd) > w * 1.15) { p.near++; if (!best.pre) p.extra++; } return null;
      }
      best.by[i] = p.near >= B.mash ? 3 : Math.abs(bd) <= Math.min(B.just[lv], w) ? 2 : 1; p.near = 0; if (best.by[i] === 3) return null; p.ms = 0; if (p.ez && ++p.hs >= p.up) { p.ez = false; p.hs = 0; p.up = 16; p.from = t + 2 * beat; }
      var first = !(best.got > 0); if (first) best.got = best.by[i]; return { h: best, just: best.by[i] === 2, first: first, all: all(best) };
    };
    function all(x) { if (x.soro) return false; var n = 0, ok = x.by.every(function (v, i) { if (v === 1 || v === 2) { n++; return true; } return v === 9 || v === 0 && !G.need(x, i); }); if (!ok || n < 2) return false; x.soro = true; if (!x.pre) G.soro++; return true; }
    function miss(x, i) {
      var p = P[i]; x.by[i] = G.need(x, i) ? -1 : 9; if (x.by[i] === 9) return; p.near = Math.max(0, p.near - 1); p.hs = 0; p.ms++; p.quiet++; (p.lost = p.lost || []).push(x); if (p.quiet === 1) p.lost = [x];
      if (p.ms >= 2 && !p.ez) p.ez = true; if (p.quiet >= 6) { p.off = true; p.lost.forEach(function (y) { if (y.by[i] === -1) y.by[i] = 9; }); }   // さわらないままの 6つ分は、のがした数からも 外す
    }
    G.pass = function (t) {
      var r = []; h.forEach(function (x) {
        if (x.out) return; var left = false;
        if (x.k === 'tomaru') { if (t <= x.t1 - Math.min(0.3, beat * 0.5)) return; x.by = x.by.map(function (v, i) { return v || (P[i].off ? 9 : 2); }); x.got = x.by.indexOf(2) >= 0 ? 2 : -1; x.out = true; r.push(x); return; }
        x.by.forEach(function (v, i) { if (v) return; if (t - P[i].lag.v > x.t + (P[i].ez ? x.wz : x.win)) miss(x, i); else left = true; }); if (left) return;
        x.out = true; if (!(x.got > 0)) { x.got = -1; r.push(x); }
      }); return r;
    };
    // fin＝終わりの点。割合は「全員の割合」と「銀に とどいた人だけの割合」の 大きい方。でたらめに たたく小さい子が いても、その子のせいで メダルが下がらないように（全員が でたらめなら、全員の割合のまま）
    G.sum = function (fin) {
      var r = { n: 0, just: 0, ok: 0, soro: G.soro }, over = 0, l = P.map(function (p, i) { var q = { n: 0, just: 0, ok: 0 }; h.forEach(function (x) { if (x.pre) return; var v = x.by[i]; if (v === 9 || !v && !G.need(x, i)) return; q.n++; if (v === 2) q.just++; else if (v === 1) q.ok++; }); q.hit = q.just + q.ok; q.over = p.slip * 2 + Math.max(0, p.extra - q.n * B.free); return q; });
      function add(k, f) { return l.filter(f || Boolean).reduce(function (a, q) { return a + q[k]; }, 0); } function good(q) { return q.hit / Math.max(1, q.n + q.over) >= B.medal[1]; }
      r.just = add('just'); r.ok = add('ok'); r.hit = r.just + r.ok; r.n = add('n'); over = add('over'); r.rate = r.n ? r.hit / (r.n + over) : 0;
      if (fin && l.some(good)) { var g = add('hit', good) / (add('n', good) + add('over', good)); if (g > r.rate) { r.rate = g; r.n = add('n', good) + add('hit', function (q) { return !good(q); }); } } r.medal = medal(r.rate); return r;
    };
    return G;
  }
  root.BeatCore = { B: B, make: make, minna: minna, Lag: Lag, IDS: Object.keys(MAKE) }; if (typeof module !== 'undefined') module.exports = root.BeatCore;
})(typeof window === 'undefined' ? globalThis : window);
