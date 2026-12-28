// ピアノの音かどうかを、端末の中だけで見分ける（画面・マイクには触らない。音は残さない）
// 見分け方：ピアノの1つの音は、出てから消えるまで高さが動かない。話し声は、同じ「あー」でも高さがいつも少しずつ動く。
//   → 音の中の強い高さ（山）を拾い、同じ高さのまま続いている山が、音の強さのどれだけを占めるかを見る
// 分からない事：本物のピアノか、テレビやスピーカーのピアノか。歌をまっすぐのばした声や、笛などの楽器も「弾いている」になることがある
(function (g) {
  'use strict';
  var N = 8192, STEP = 0.06;      // 1回に見る長さ（48000Hz で 0.17秒）と、見る間隔（秒）
  var K = { lo: 100, hi: 3000, peak: 6, top: 8, cent: 14, age: 4, share: 0.3, rise: 1.6, gap: 0.12, win: 1.5, need: 5, hold: 1.6, slow: 2.6, floor: 0.00025, soft: 0.0015, start: 0.0002 };
  function fft(re, im) {
    var n = re.length, i, j = 0, k, m, t; for (i = 0; i < n - 1; i++) { if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } m = n >> 1; while (m <= j) { j -= m; m >>= 1; } j += m; }
    for (var s = 2; s <= n; s <<= 1) { var h = s >> 1, a = -2 * Math.PI / s, wr = Math.cos(a), wi = Math.sin(a); for (i = 0; i < n; i += s) { var cr = 1, ci = 0; for (k = 0; k < h; k++) { var p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  }
  function make(rate) {
    var re = new Float32Array(N), im = new Float32Array(N), w = new Float32Array(N), A = Math.ceil(K.lo * N / rate), B = Math.floor(K.hi * N / rate), mag = new Float32Array(B + 2), tr = [], ev = [], hs = [], room = 0, last = -9, lastOn = -9, raw = [], t0 = -1, up = -9, was = 0, z = -1, i;
    function song() { return raw.some(function (a) { return raw.some(function (b) { var q = a.f / b.f; return Math.abs(a.t - b.t) < 3 && q > 1.046 && !(q > 1.9 && Math.abs(q / Math.round(q) - 1) < 0.02); }); }); }
    function tune(t) { return raw.length && t - raw[raw.length - 1].t < 0.75 || song(); }   // 曲かどうか：新しい音が鳴って0.75秒の間か、この6秒に、3秒以内に続いた、半音以上ちがう高さが2つ。鳴りっぱなしのうなりは、新しい音にならない（ちょうど2倍・3倍などは、1つの音の倍音かもしれないので数えない）。raw＝room に関係なく聞き分けた音。強さの割合も半分まで許す（速く弾くと、前の音と重なって割合が下がるため）。room で消えた音も数えないと、弾いているのに room が上がり、上がるほど聞こえなくなる
    function hum(f) { return f < 330 && [50, 60].some(function (h) { return Math.abs(f - Math.round(f / h) * h) < 0.8; }); }   // 家電のうなり（電気の50・60Hzの倍）。ピアノの音はこの範囲では1Hz以上はなれている
    // その高さに、まわりから飛び出した山があるか（次に弾く音が分かっている時用）。返す物：[山の強さ, まわりの何倍か, 高さ]
    function at(f) { var c = f * N / rate, j = Math.round(c), b = j, s = 0, n = 0, k; for (k = j - 2; k <= j + 2; k++) if (mag[k] > mag[b]) b = k; if (Math.abs(b - c) > Math.max(1, c * 0.025)) return [0, 0, 0]; for (k = b - 9; k <= b + 9; k++) if (Math.abs(k - b) > 3 && k >= A && k <= B) { s += mag[k]; n++; } var u = Math.log(mag[b - 1] + 1e-20), v = Math.log(mag[b] + 1e-20), y = Math.log(mag[b + 1] + 1e-20); return [mag[b - 1] + mag[b] + mag[b + 1], mag[b] / (s / n + 1e-20), (b + (u - y) / (2 * (u - 2 * v + y))) * rate / N]; }
    // その高さの強さを、細かい時間ごとに（古い順に4つ、0.01秒ずらし、1つは0.04秒ぶん）。同じ鍵盤を弾き直した短い切れ目を見る用（at は0.17秒ぶんなので、切れ目がうもれる）
    function now(x, f) { var n = Math.round(rate * 0.04), h = Math.round(rate * 0.01), W = 2 * Math.PI * f / rate, out = [], j, o, c, s, k, a; for (j = 3; j >= 0; j--) { o = N - n - j * h; c = s = 0; for (k = 0; k < n; k++) { a = x[o + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / n)); c += a * Math.cos(W * k); s += a * Math.sin(W * k); } out.push((c * c + s * s) / n / n); } return out; }
    // 音ぜんたいの、いちばん新しい0.04秒の大きさが、0.12秒前までのいちばん小さい時の何倍か（鍵盤をはなしただけの時は、大きくならない）
    function jump(x) { var n = Math.round(rate * 0.04), h = Math.round(rate * 0.01), P = [0], lo = 1, v = 0, j, k, b = N - n - 12 * h; for (k = b; k < N; k++) P.push(P[P.length - 1] + x[k] * x[k]); for (j = 0; j <= 12; j++) { v = P[j * h + n] - P[j * h]; if (v < lo) lo = v; } return v / (lo + 1e-12); }
    for (i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    // x＝いちばん新しい N 個の音、t＝秒。返す物：on 弾いている、hit 今あたらしい音が鳴った、hz その高さ、share 高さの動かない音の割合、vol 大きさ、loud 聞き分けられるだけの大きさがある、line その境目
    return function (x, t) {
      var s = 0, all = 0, l = [], v, d, y; for (i = 0; i < N; i++) { v = x[i]; s += v * v; re[i] = v * w[i]; im[i] = 0; } var vol = Math.sqrt(s / N); fft(re, im);
      for (i = A - 1; i <= B + 1; i++) { v = mag[i] = re[i] * re[i] + im[i] * im[i]; if (i >= A && i <= B) all += v; }
      // room＝まわりの静かな時の大きさ（ゆっくり上がり、すぐ下がる）。ちがう高さの音が続く間は曲なので、上げない（上げると、弾き続けた時に自分の音が基準になって聞こえなくなる）
      // 初めの音がもう鳴っていても基準にしないよう、小さい値から始めて、初めの4秒は速く合わせる（音が立ち上がった後の0.75秒は、次の音を待って、ゆっくりにする）。始めの完全な0と、0が混じる間は、マイクの準備中なので数えない
      // 途中で完全な0が入った時は、それまでの room を残して、音が戻ってから待ち直す
      if (vol > was * 1.3) up = t; was = vol; if (vol <= 1e-6) z = -1; else if (z < 0) z = t; var ready = z >= 0 && t - z > 0.25;
      if (ready) { if (t0 < 0) { t0 = t; room = K.start; } room = Math.min(vol, tune(t) ? room : room * (t - t0 < 4 && t - up > 0.75 ? 1.06 : 1.004)); } var line = Math.max(K.floor, room * (vol < K.soft && !song() ? 1.8 : 1.25)), loud = ready && vol > line;
      if (ready && vol > K.floor) for (i = A + 1; i < B; i++) if (mag[i] > mag[i - 1] && mag[i] >= mag[i + 1]) {
        var lo = Math.max(A, i - 9), hi = Math.min(B, i + 9), side = 0, c = 0; for (var j = lo; j <= hi; j++) if (Math.abs(j - i) > 3) { side += mag[j]; c++; } if (mag[i] < K.peak * K.peak * side / c || mag[i] < all * 0.004) continue;
        var a = Math.log(mag[i - 1] + 1e-20), b = Math.log(mag[i]), e = Math.log(mag[i + 1] + 1e-20); d = (a - e) / (2 * (a - 2 * b + e)); var F = (i + d) * rate / N, E = mag[i - 1] + mag[i] + mag[i + 1] + (mag[i - 2] || 0) + (mag[i + 2] || 0);
        if (hum(F)) all = Math.max(0, all - E); else l.push({ f: F, p: mag[i], e: E });
      }
      l.sort(function (p, q) { return q.p - p.p; }); l = l.slice(0, K.top); var hit = 0, st = 0;
      var nx = l.map(function (p) {
        var o = null, best = K.cent; tr.forEach(function (q) { var c = Math.abs(1200 * Math.log(p.f / q.f) / Math.LN2); if (c < best && !q.u) { best = c; o = q; } });
        var n = { f: p.f, p: p.p, age: 1, low: p.p, told: false }; if (o) { o.u = 1; n.age = o.age + 1; n.told = o.told; n.low = Math.min(o.low, p.p); if (o.told && p.p > n.low * K.rise * K.rise * 2) { n.told = false; n.age = Math.max(n.age, K.age); n.low = p.p; } }
        if (n.age >= K.age) { st += p.e; if (!n.told && p.p > all * 0.02) { n.told = true; n.low = p.p; if (!hit) hit = n.f; else hit = Math.min(hit, n.f); } } return n;
      }); tr = nx;
      var share = all ? Math.min(1, st / all) : 0; if (hit && share > K.share / 2) raw.push({ t: t, f: hit }); while (raw.length && raw[0].t < t - 6) raw.shift(); if (!loud) { hit = 0; share = 0; } if (share > K.share) ev.push(t); while (ev.length && ev[0] < t - K.win) ev.shift();
      if (ev.length >= K.need && t - ev[ev.length - 1] < 0.2) last = t; var on = t - last < K.hold;
      if (hit && (share <= K.share || t - lastOn < K.gap)) hit = 0; if (hit) { lastOn = t; hs.push({ t: t, f: hit }); } while (hs.length && hs[0].t < t - 6) hs.shift(); if (hs.length > 1 && hs[hs.length - 1].t - hs[hs.length - 2].t < K.slow) on = on || t - hs[hs.length - 1].t < K.slow;   // 音が2つ続けて鳴ったら、すぐ「弾いている」。ゆっくり弾くと次の音の前に消えるので、少し長く待つ
      return { on: on, hit: hit > 0, hz: hit, share: share, vol: vol, room: room, loud: loud, line: line, at: at, now: function (f) { return now(x, f); }, jump: function () { return jump(x); } };
    };
  }
  g.Kiku = { N: N, STEP: STEP, K: K, make: make };
})(typeof module !== 'undefined' ? module.exports : window);
