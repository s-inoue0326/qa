// 音の下ごしらえ（画面に触らない）
(function (g) {
  var N = 320;   // 0.02秒ぶん（16000Hz）
  function level(x) { var e = []; for (var i = 0; i + N <= x.length; i += N) { var s = 0; for (var j = i; j < i + N; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / N)); } return e; }
  function limit(e) { var s = e.slice().sort(function (a, b) { return a - b; }); return Math.max((s[Math.floor(s.length * .1)] || 0) * 3, (s[s.length - 1] || 0) * .04); }
  // 小さい声でも聞き取れるように、大きさをそろえる
  function norm(x) { var m = 0; for (var i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m < .003) return null; var o = new Float32Array(x.length); for (i = 0; i < x.length; i++) o[i] = x[i] / m * .7; return o; }   // null＝ほとんど無音
  // だまっている所を0.1秒につめる。1語ずつ区切る読み方だと、つめた方が聞き取れることがある
  function squeeze(x) { var e = level(x), th = limit(e), k = [], q = 0; e.forEach(function (v, i) { q = v > th ? 0 : q + 1; if (q <= 5) k.push(i); }); var o = new Float32Array(k.length * N); k.forEach(function (i, n) { o.set(x.subarray(i * N, i * N + N), n * N); }); return o; }
  g.Oto = { norm: norm, squeeze: squeeze };
})(typeof window === 'undefined' ? module.exports : window);
