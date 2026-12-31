// ライブの群舞（2026-12-31）。拍（beat）で全部を決める：並び FORM、振りつけ plan。絵は1つの帯に同じ大きさのコマが横にならぶ
// ・時計は使う側がくれる（歌の再生位置、秒。止まったら null）。音には触らない
// ・歩く時は、歩数を動くきょりに合わせ、コマと位置を同じだけ進める（足をすべらせない）
(function (g) {
  'use strict';
  var COL = { P: 3, D: 12, I: 12, J: 12, K: 12, E: 20, F: 20, G: 15, H: 14 };
  // 新しい振り。1つ＝4拍24コマ。同じ形のコマは1枚にまとめ、NM で何枚目かを引く
  var NM = { E: [0, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15, 15, 16, 17, 18, 19, 0], F: [0, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15, 15, 16, 17, 18, 19, 0], G: [0, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13, 14, 0, 0, 0, 0, 0, 0, 0], H: [0, 1, 2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 0, 0, 0] };
  // 場所：0＝まん中の子、1・2＝となり。[横 -1〜1, おく 0〜1]
  var FORM = { V: [[0, 0], [-0.8, 0.7], [0.8, 0.7]], line: [[0, 0.25], [-0.86, 0.25], [0.86, 0.25]], L: [[-0.72, 0.05], [0.08, 0.6], [0.86, 0.4]], R: [[0.72, 0.05], [-0.86, 0.4], [-0.08, 0.6]], W: [[0, 0], [-0.86, 0.5], [0.86, 0.5]] };
  var ZURE = [0, 1, 2];
  // H（両手を上げる）：うでは立った絵と同じ長さ（本人 12-31「腕が長過ぎる」で直した絵）。子を足す時も、のばさない
  // 1行＝[拍, 並び, 動く拍数, おどり, 時間差]。W＝歩いて動く、D＝軽いステップ、P0〜P2＝止まった形、E〜H＝新しい振り
  function S(b, f, x, y, d) { return [[b, f, 0, x, d], [b + 4, f, 0, y, d]]; }                    // その場で8拍
  function M(b, f, x) { return [[b, f, 2, 'W'], [b + 2, f, 0, x], [b + 6, f, 0, 'D']]; }          // 歩いて2拍、おどって6拍
  function sabi(b) { return [].concat(S(b, 'V', 'E', 'E'), M(b + 8, 'line', 'G'), M(b + 16, 'L', 'F'), M(b + 24, 'R', 'F'), M(b + 32, 'V', 'E'), S(b + 40, 'V', 'E', 'G'), M(b + 48, 'W', 'H'), M(b + 56, 'line', 'G')); }
  function uta(b, a) { return [].concat(S(b, 'V', 'D', 'D', a), M(b + 8, 'line', 'D'), M(b + 16, 'L', 'F'), S(b + 24, 'L', 'D', 'D', a), M(b + 32, 'R', 'F'), S(b + 40, 'R', 'D', 'D', a), M(b + 48, 'line', 'H'), S(b + 56, 'line', 'D', 'D', a)); }
  // 届いている歌の作り（音の強さを8拍ごとに調べた物）。0＝2回目のサビの頭
  var UTA = { sec: 151.2, b0: 107.8, bt: 0.4508, plan: [[-999, 'V', 0, 'P0'], [-232, 'V', 0, 'P1'], [-228, 'V', 0, 'P2']].concat(S(-224, 'V', 'D', 'D', 1), M(-216, 'line', 'D'), uta(-208, 1), M(-144, 'V', 'H'), sabi(-136), uta(-72, 1), S(-8, 'V', 'H', 'P1'), sabi(0).slice(0, -3), M(56, 'V', 'D'), S(64, 'V', 'E', 'E'), M(72, 'line', 'G'), M(80, 'V', 'F').slice(0, 2), [[86, 'V', 0, 'P2'], [88, 'V', 0, 'P1']]) };
  function loop(n) { var p = [[-999, 'V', 0, 'P0']], i; for (i = 0; i < n; i++) p = p.concat(sabi(i * 64)); return p; }   // 歌が無い時：弾ける曲で、サビの振りをくり返す
  // ステージの明かり（同じ形で 明かりだけ ちがう4枚、st0 暗い〜st3 全部）。[拍, 段]。音が進むと ともっていき、サビで全部つく
  var HI = [[-999, 0], [-236, 1], [-208, 2], [-136, 3], [-72, 2], [-40, 1], [-8, 2], [0, 3]], HI0 = [[-999, 0], [1, 1], [8, 2], [16, 3]];
  function akari(L, b) { var i = L.length - 1; while (i > 0 && b < L[i][0]) i--; var q = L[Math.max(0, i - 1)][1], p = i ? ez((b - L[i][0]) / 4) : 1; return [q, L[i][1], p]; }   // 前の段・今の段・かわり具合
  function ez(p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }
  // キレ：1拍の前半で次の形まで一気に動き、後ろは形を止める
  function koma(b) { var n = Math.floor(b), q = 1 - Math.pow(1 - Math.min(1, (b - n) / 0.62), 2.4); return ((n * 6 + Math.floor(q * 5.99) + 10) % 12 + 12) % 12; }
  // b 拍目に、k 番目の子が どこで何コマ目か。hw＝横いっぱいの幅 ÷ 1歩の幅
  function pose(P, b, k, hw) {
    var i = P.length - 1; while (i > 0 && b < P[i][0]) i--; var s = P[i], F = FORM[s[1]][k], G = FORM[P[Math.max(0, i - 1)][1]][k], d = s[3], lb = b - s[0] - (s[4] || 0) * 0.5 * ZURE[k], dx = F[0] - G[0], p = s[2] ? Math.max(0, Math.min(1, (b - s[0]) / s[2])) : 1, img = d, f = 0, st, n, q;
    if (d === 'W') { st = Math.abs(dx) * hw; if (st < 1.3) { img = 'K'; f = Math.min(11, Math.floor(p * 12)); } else { n = Math.max(2, Math.round(st)); q = Math.min(n * 3, Math.floor(p * n * 3 + 0.001)); p = q / (n * 3); img = dx > 0 ? 'I' : 'J'; f = q % 12; } }
    else if (d[0] === 'P') { img = 'P'; f = +d[1]; }
    else if (NM[d]) f = NM[d][Math.floor((Math.max(0, lb) + 0.01) * 6) % 24];
    else f = koma(b - (s[4] || 0) * 0.5 * ZURE[k]);
    return { k: k, img: img, f: f, X: G[0] + dx * p, Z: G[1] + (F[1] - G[1]) * p };
  }
  // o＝{ cv, ids（先頭が まん中）, dir, sec, bt, clock, end }。返す物の stop() で必ず止める
  function start(o) {
    var U = o.sec && Math.abs(o.sec - UTA.sec) < 1 ? UTA : { b0: 0, bt: o.bt || 0.5, plan: loop(8) }, cv = o.cv, x = cv.getContext('2d'), I = {}, raf = 0, on = true, run = false, dpr = Math.min(1.5, g.devicePixelRatio || 1), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    var c0 = -1, n0 = 0, T = [], last = 0, w = 0, h = 0;
    // 帯は開くと大きい（1本 約5MB）ので、先に全部 読みに行って端末に置いてもらい（warm）、開くのは 今の振りと この先5拍（約2秒）に使う分だけ。使い終わった帯は手放す
    var LT = U === UTA ? HI : HI0, Z = {}, bn = null, t1 = 0, told = false; function warm(f) { if (!Z[f]) { Z[f] = 1; fetch(o.dir + f).then(function (r) { return r.blob(); }).catch(function () { delete Z[f]; }); } }
    function im(k, f) { if (I[k]) return; var e = I[k] = new Image(); e.onerror = function () { if (I[k] === e) delete I[k]; }; e.src = o.dir + f; if (e.decode) e.decode().catch(function () {}); }
    function file(id, k) { return k === 'D' ? 'b_' + id + '_dance_D.webp' : 'r_' + id + '_' + k + '.webp'; }
    function need(b) {
      var n = Math.floor(b), y = {}, l = LT.length - 1; if (n === bn) return; bn = n;
      o.ids.forEach(function (id, k) { y[id + 'P'] = 1; im(id + 'P', file(id, 'P')); if (!still) for (var d = -1; d <= 5; d += 0.5) { var a = pose(U.plan, b + d, k, 5).img; y[id + a] = 1; im(id + a, file(id, a)); } });
      while (l > 0 && b < LT[l][0]) l--; [l - 1, l, l + 1].forEach(function (i) { var r = LT[i]; if (!r || i < l && b > LT[l][0] + 5 || i > l && b < r[0] - 8) return; y['st' + r[1]] = 1; im('st' + r[1], 'st' + r[1] + '.webp'); });
      for (var k in I) if (!y[k]) { I[k].onerror = null; I[k].src = ''; delete I[k]; }
    }
    need(-U.b0 / U.bt); if (!still) o.ids.forEach(function (id) { 'DEFGHIJK'.split('').forEach(function (k) { warm(file(id, k)); }); }); [1, 2, 3].forEach(function (i) { warm('st' + i + '.webp'); });
    function ok(e) { return e && e.complete && e.naturalWidth; }
    function size() { var r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    function draw(b) {
      var u = Math.min(w * 0.56, h * 0.54), hw = Math.min(w * 0.325, u * 1.15), y0 = h - (w > h ? (h < 500 ? 16 : 108) : Math.max(150, h * 0.165)), z = still ? 1 : 1 + 0.05 * (b < -999 ? 0 : 0.5 - 0.5 * Math.cos(b / 16 * Math.PI)), m = akari(LT, b), r;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.translate(w / 2, y0); x.scale(z, z); x.translate(-w / 2, -y0);
      [[m[0], 1], [m[1], m[2]]].forEach(function (l) { var e = I['st' + l[0]]; if (!ok(e) || !l[1]) return; r = Math.max(w, h); x.globalAlpha = l[1]; x.drawImage(e, (w - r) / 2, (h - r) / 2, r, r); }); x.globalAlpha = 1;
      if (!o.ids.every(function (id) { return ok(I[id + 'P']); }) && performance.now() - t1 < 4000) return;   // 1人ずつ ばらばらに出さない
      o.ids.map(function (id, k) { var a = still ? { k: k, img: 'P', f: b > 0 ? 1 : 0, X: FORM.V[k][0], Z: FORM.V[k][1] } : pose(U.plan, b, k, hw / (u * 0.9 * 77 / 512)); if (!ok(I[id + a.img])) { a.img = 'P'; a.f = 0; } a.id = id; return a; }).sort(function (a, c) { return c.Z - a.Z; }).forEach(function (a) {
        var t = I[a.id + a.img]; if (!ok(t)) return; var s = u * (1 - 0.24 * a.Z), cx = w / 2 + a.X * hw * (1 - 0.1 * a.Z), fy = y0 - h * (w > h ? 0.05 : 0.065) * a.Z, m = t.naturalWidth / COL[a.img], q = s * 0.3, l;
        l = x.createRadialGradient(0, 0, 0, 0, 0, q); l.addColorStop(0, 'rgba(24,24,70,.62)'); l.addColorStop(1, 'rgba(30,30,80,0)'); x.save(); x.translate(cx, fy); x.scale(1, 0.24); x.fillStyle = l; x.fillRect(-q, -q, q * 2, q * 2); x.restore();
        x.drawImage(t, a.f * m, 0, m, t.naturalHeight, cx - s / 2, fy - s * 0.95, s, s);
      });
    }
    // 歌の再生位置は 間をあけて進む機種があるので、間は本当の時間でうめる
    function now(n) { var c = o.clock(); if (c === null) return null; if (c !== c0) { c0 = c; n0 = n; } return c + Math.min(0.3, (n - n0) / 1000); }
    function step(n) {
      if (!on) return; if (!t1) t1 = n; if (cv.getBoundingClientRect().width !== w || !h) size(); var t = now(n);
      if (t !== null) { if (!run) { run = told = true; last = 0; T = []; bn = null; o.play && o.play(); } if (last) { T.push(n - last); if (T.length === 90 && dpr > 1 && mid() > 26) { dpr = 1; size(); } } last = n; }
      else if (run) { run = false; o.end && o.end(kazu()); }
      else if (!told && n - t1 > 3000) { told = true; o.end && o.end(null); }   // 音が始まらなかった時も「もう1かい」を出す
      var b = t === null ? (c0 > 0 ? 9999 : -9999) : (t - U.b0) / U.bt; if (t !== null) need(b); draw(b);
      if (t === null && (told || c0 > 0)) setTimeout(function () { if (on) raf = requestAnimationFrame(step); }, 200); else raf = requestAnimationFrame(step);   // 止まっている間は、たまに見るだけ
    }
    function mid() { return T.slice().sort(function (a, b) { return a - b; })[T.length >> 1]; }
    function kazu() { return T.length > 30 ? { ms: Math.round(mid() * 10) / 10, oso: Math.round(T.filter(function (d) { return d > 50; }).length / T.length * 1000) / 10, d: dpr, n: T.length } : null; }   // 軽さの記録：1コマの時間のまん中と、カクついた割合（％）
    raf = requestAnimationFrame(step);
    return { stop: function () { on = false; cancelAnimationFrame(raf); for (var k in I) { I[k].onerror = null; I[k].src = ''; } I = {}; }, kazu: kazu, draw: function (b) { size(); draw(b); } };
  }
  var X = { start: start, pose: pose, plan: UTA.plan, U: UTA, COL: COL, NM: NM, FORM: FORM };
  if (typeof module !== 'undefined') module.exports = X; else g.Raibu = X;
})(typeof window !== 'undefined' ? window : {});
