// すいすい グライダーの問題（画面を知らない）。段 lv＝k はじめて（計算なし）／a〜d 1〜4年
(function (root) {
  'use strict';
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mix(l) { for (var i = l.length - 1; i > 0; i--) { var j = r(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function fix(v) { return Math.round(v * 1000) / 1000; }

  // ---- 輪：きまりの順に くぐる。{ seq 正しい並び（はじめの show 個は 見せる）, dec まざっている ちがう輪, by いくつずつ, show } ----
  //  [いくつずつ, はじめの数の候補…]
  var RULE = {
    k: [[1, 1]],
    a: [[2, 2, 4], [10, 10, 20], [5, 5], [-1, 10]],
    b: [[5, 15, 25, 35], [3, 3, 6], [4, 4, 8], [100, 200, 300], [-10, 90, 100]],
    c: [[6, 6, 12, 18], [7, 7, 14, 21], [8, 8, 16, 24], [9, 9, 18, 27], [50, 350, 850]],
    d: [[0.2, 0.6, 1.4], [25, 25, 50], [15, 15, 30], [0.5, 2.5, 7], [-8, 80, 72], [1000, 7000, 8000]]
  };
  function rings(lv, last) {
    var l = RULE[lv].filter(function (q) { return q[0] !== last; }); if (!l.length) l = RULE[lv]; var q = l[r(0, l.length - 1)], by = q[0], st = q[r(1, q.length - 1)], show = lv === 'k' ? 0 : 2, n = lv === 'k' ? 5 : show + 4, seq = [], i, x;
    for (i = 0; i < n; i++) seq.push(fix(st + by * i));
    // まぎらわしい輪：1つとばし・1だけ ちがう。はじめて の子には 出さない（1から5まで さがすだけ）
    var dec = []; if (lv !== 'k') { var c = [fix(seq[n - 1] + by * 2), fix(seq[show] + (by > 0 ? 1 : -1) * (Math.abs(by) < 1 ? 0.1 : Math.abs(by) >= 100 ? 10 : 1)), fix(seq[show + 2] - Math.sign(by) * (Math.abs(by) < 1 ? 0.1 : Math.abs(by) >= 100 ? 10 : Math.abs(by) === 10 ? 5 : 1))]; mix(c).forEach(function (v) { if (dec.length < 2 && v > 0 && seq.indexOf(v) < 0 && dec.indexOf(v) < 0) dec.push(v); }); }
    return { k: 'wa', seq: seq, dec: dec, by: by, show: show };
  }

  // ---- 島：3×3 に ならぶ（0〜8、上の列が北、まん中の4＝ゆうびん局）。land[i]＝目印（5つの島だけ、ほかは null） ----
  var MARK = ['mill', 'light', 'castle', 'tent', 'bigtree'], NAME = { mill: 'ふうしゃ', light: 'とうだい', castle: 'おしろ', tent: 'テント', bigtree: 'りんごの木《き》' }, DIR = [['北《きた》', 0, -1], ['東《ひがし》', 1, 0], ['南《みなみ》', 0, 1], ['西《にし》', -1, 0], ['北東《ほくとう》', 1, -1], ['南東《なんとう》', 1, 1], ['南西《なんせい》', -1, 1], ['北西《ほくせい》', -1, -1]];
  function lands() { var at = mix([0, 1, 2, 3, 5, 6, 7, 8]), l = [null, null, null, null, null, null, null, null, null]; mix(MARK.slice()).forEach(function (m, i) { l[at[i]] = m; }); return l; }
  function step(i, d, n) { var x = i % 3 + d[1] * n, z = Math.floor(i / 3) + d[2] * n; return x < 0 || x > 2 || z < 0 || z > 2 ? -1 : z * 3 + x; }
  // ---- 手紙：どの島へ とどけるか。how＝pic 目印の絵／map 地図のしるし／dir 目印と方角。used＝もう とどけた島 ----
  function trip(lv, land, used, here) {
    used = used || []; var how = lv === 'k' ? 'pic' : lv === 'a' || lv === 'b' ? 'map' : 'dir', ok = function (i) { return i >= 0 && i !== 4 && i !== here && used.indexOf(i) < 0; }, l = [], i;
    if (how === 'pic') { for (i = 0; i < 9; i++) if (land[i] && ok(i)) l.push({ to: i }); }
    else if (how === 'map') { for (i = 0; i < 9; i++) if (ok(i) && (lv === 'a' || !land[i])) l.push({ to: i }); if (!l.length) for (i = 0; i < 9; i++) if (ok(i)) l.push({ to: i }); }
    else for (i = 0; i < 9; i++) if (land[i]) DIR.slice(0, lv === 'd' ? 8 : 4).forEach(function (d) { [1, 2].forEach(function (n) { var t = step(i, d, n); if (ok(t) && (lv === 'c' ? true : d[1] && d[2] || n === 2)) l.push({ to: t, from: i, dir: d[0], n: n }); }); });
    var q = l[r(0, l.length - 1)]; q.k = 'tegami'; q.how = how; q.mark = land[q.to]; if (how === 'dir') q.text = NAME[land[q.from]] + 'の島《しま》から ' + q.dir + 'へ ' + q.n + 'つ目《め》の 島《しま》'; return q;
  }
  root.SoraCore = { rings: rings, lands: lands, trip: trip, step: step, NAME: NAME, DIR: DIR, MARK: MARK, RULE: RULE };
  if (typeof module !== 'undefined') module.exports = root.SoraCore;
})(typeof window !== 'undefined' ? window : globalThis);
