// リズムの計算（いつ太鼓が来るか・当たりの判定）。画面を知らない。数字は B だけで変える
(function (root) {
  'use strict';
  var B = {
    rate: { 2: 1.9, 3: 1.95, 4: 2.2, 5: 2.35, 6: 2.75, 7: 2.95, 8: 3.15, 9: 3.3 },   // 1秒に進む足場の数（段が大きいほど速い。1曲を25秒より短くする）
    up: [1, 1, 1.1], count: 4,                                                     // 回ごとの速さ、始まる前の合図の数
    just: 0.085, ok: 0.19, lag: 0.12, mash: 2                                      // ぴったり・当たりの幅（秒）、くせの直しの限り、太鼓と太鼓の間に これだけ空打ちしたら数えない（連打では金にならない）
  };
  // n＝段、round＝0〜2、times＝いくつ目まで
  function make(n, round, times) {
    var rate = B.rate[n] * B.up[round], G = { n: n, rate: rate, times: times, len: n * times, hits: [], lag: G0.lag, log: [], extra: 0, near: 0 };
    for (var i = 1; i <= times; i++) G.hits.push({ v: n * i, i: i, t: (n * i + B.count - 1) / rate, who: (i + 1) % 2, got: 0 });       // got：0 まだ、2 ぴったり、1 当たり、3 連打の中で当たった、-1 のがした
    G.at = function (t) { return t * rate - B.count + 1; };                                                    // いま何番の足場か（小数）
    G.tap = function (t, who) {                                                                                // 当たった太鼓を返す。早すぎ・関係ない所は null
      var u = t - G.lag, best = null; G.hits.forEach(function (h) { if (!h.got && (who == null || h.who === who) && Math.abs(h.t - u) < Math.min(B.ok, 0.46 / rate) && (!best || Math.abs(h.t - u) < Math.abs(best.t - u))) best = h; }); if (!best) { G.extra++; G.near++; return null; }
      var d = u - best.t; best.d = d; best.got = G.near >= B.mash ? 3 : Math.abs(d) <= B.just ? 2 : 1; G.near = 0; if (best.got === 3) return best; G.log.push(d + G.lag); if (G.log.length >= 4) { var s = G.log.slice(-8).sort(function (a, b) { return a - b; }), m = s[Math.floor(s.length / 2)]; G.lag = G0.lag = Math.max(-B.lag, Math.min(B.lag, G.lag + (m - G.lag) * 0.35)); }   // 音のおくれと その子の くせに 少しずつ合わせる
      return best;
    };
    G.miss = function (t) { var l = []; G.hits.forEach(function (h) { if (!h.got && t - G.lag > h.t + Math.min(B.ok, 0.46 / rate)) { h.got = -1; G.near = 0; l.push(h); } }); return l; };
    G.end = function (t) { return G.at(t) > G.len + 2.2; };
    G.sum = function () { var r = { just: 0, ok: 0, miss: 0 }; G.hits.forEach(function (h) { if (h.got === 2) r.just++; else if (h.got === 1) r.ok++; else r.miss++;  }); return r; };
    return G;
  }
  var G0 = { lag: 0 };
  root.RhythmCore = { B: B, make: make, reset: function () { G0.lag = 0; } };
})(typeof window === 'undefined' ? globalThis : window);
