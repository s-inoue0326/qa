// リズムの計算（いつ太鼓が来るか・当たりの判定）。画面を知らない。数字は B だけで変える
(function (root) {
  'use strict';
  var B = {
    rate: { 2: 1.9, 3: 1.95, 4: 2.2, 5: 2.35, 6: 2.75, 7: 2.95, 8: 3.15, 9: 3.3 },   // 1秒に進む足場の数（段が大きいほど速い。1曲を25秒より短くする）
    up: [1, 1, 1.1], count: 4,                                                     // 回ごとの速さ、始まる前の合図の数
    just: 0.085, ok: 0.19,                                                         // ぴったり・当たりの幅（秒）
    lag: 0.3, far: 0.36,                                                           // くせの直しの限り、くせとして数えるずれの限り（秒）
    mash: function (n) { return n === 2 ? 1 : 2; }                                 // 太鼓と太鼓の間に、ほかの足場を これだけたたいたら数えない（連打では金にならない）
  };
  var KEEP = [];                                                                    // 人ごとの くせ（回をまたいで残す）
  function me(w) { return KEEP[w] || (KEEP[w] = { lag: 0, log: [] }); }
  // n＝段、round＝0〜2、times＝いくつ目まで、np＝人数（1人の時も2でよい）、st＝始める人、sp＝面ごとの速さ（1が ふつう）
  function make(n, round, times, np, st, sp) {
    np = np || 2; st = st || 0;
    var rate = B.rate[n] * B.up[round] * (sp || 1), win = Math.min(B.ok, 0.46 / rate), G = { n: n, rate: rate, times: times, len: n * times, hits: [], extra: 0, near: [0, 0, 0, 0], hint: '' };
    for (var i = 1; i <= times; i++) G.hits.push({ v: n * i, i: i, t: (n * i + B.count - 1) / rate, who: (st + i - 1) % np, got: 0 });       // got：0 まだ、2 ぴったり、1 当たり、3 連打の中で当たった、-1 のがした
    G.at = function (t) { return t * rate - B.count + 1; };                                                                            // いま何番の足場か（小数）
    // who＝0・1…（2人からのとき、だれがたたいたか）、null（1人）。当たった太鼓を返す。はずれは null で、G.hint に 早い・おそい
    G.tap = function (t, who) {
      var w = who || 0, m = me(w), u = t - m.lag, best = null, bd = 9; G.hint = '';
      G.hits.forEach(function (h) { if (who != null && h.who !== who) return; var d = u - h.t; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = h; } });
      var raw = bd + m.lag; if (best && Math.abs(raw) < B.far && best.tapped !== w + 1) { m.log.push(raw); best.tapped = w + 1; learn(m); }                      // 幅の外でも、くせとして覚える（おくれる子が ずっと外れないように）
      if (!best || best.got || Math.abs(bd) >= win) { G.extra++; if (Math.abs(bd) > 0.5 / rate && !(who != null && np > 1 && G.hits.some(function (h) { return Math.abs(u - h.t) < win; }))) G.near[w]++; if (best && best.got < 1 && Math.abs(bd) < B.far) G.hint = bd < 0 ? 'early' : 'late'; return null; }
      best.d = bd; best.got = G.near[w] >= B.mash(n) ? 3 : Math.abs(bd) <= B.just ? 2 : 1; G.near[w] = 0; return best;
    };
    function learn(m) { if (m.log.length < 3) return; var s = m.log.slice(-7).sort(function (a, b) { return a - b; }); m.lag = Math.max(-B.lag, Math.min(B.lag, m.lag + (s[Math.floor(s.length / 2)] - m.lag) * 0.45)); }
    G.miss = function (t, two) { var l = []; G.hits.forEach(function (h) { var w = two ? h.who : 0; if (!h.got && t - me(w).lag > h.t + win) { h.got = -1; G.near[w] = 0; l.push(h); } }); return l; };
    G.end = function (t) { return G.at(t) > G.len + 2.2; };
    G.sum = function () { var r = { just: 0, ok: 0, miss: 0 }; G.hits.forEach(function (h) { if (h.got === 2) r.just++; else if (h.got === 1) r.ok++; else r.miss++; }); return r; };
    return G;
  }
  root.RhythmCore = { B: B, make: make, reset: function () { KEEP = []; } };
})(typeof window === 'undefined' ? globalThis : window);
