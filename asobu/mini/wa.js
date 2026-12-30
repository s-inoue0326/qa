// 答えの輪：台（星）の上で 1秒 止まると、足もとの輪が うまって 決まる。歩いて 通りすぎただけでは 決まらない。とびのっても 今までどおり すぐ決まる
//  使い方：var wa = ShimaWa(A); 面を作る時 wa.put(w)・台ごとに wa.on(A.plate(…))・毎コマ wa.tick(dt, p, pad, 出してよいか(台))
(function (root) {
  'use strict';
  root.ShimaWa = function (A, free) {
    // 進む所で1問（本人 2026-12-29「問題を解く機会が減ります」）：たねを3つ取るごとに、つぎの場所へ向かう前に1問（A.toi＝土台の道具。まだ無い時・出せる問題が無い時は、そのまま進む）。前の問題から 45秒は あける。さいごの たねの後は 思い出すクイズがあるので 出さない
    function susumu(dt) { var q = A.W.q, n = Object.keys(A.W.found).length; if (!A.toi || !free || A.mode !== 'play' || n - (q.toi || 0) < 3 || n >= q.l.length || me.sa < 45 || !A.p.on || A.X.$('.mi-ov') || !free()) { me.c = 0; return; } me.c = (me.c || 0) + dt; if (me.c < 0.5) return; me.c = 0; q.toi = n; A.save(); A.toi(function () {}); }
    var T3 = A.X.T3, SEC = 1, N = 40, geo = A.keep(new T3.RingGeometry(0.72, 1, N, 1, Math.PI / 2, -Math.PI * 2)), back = A.keep(new T3.RingGeometry(0.66, 1.06, N, 1)), M1 = A.keep(new T3.MeshBasicMaterial({ color: '#2b2340', side: T3.DoubleSide, fog: false })), M2 = A.keep(new T3.MeshBasicMaterial({ color: '#ffd84a', side: T3.DoubleSide, fog: false })), g = null, bar = null, rt = 0, over = false, me = A.wa = { t: 0, b: null, done: null, mv: false };
    geo.rotateX(-Math.PI / 2); back.rotateX(-Math.PI / 2);
    me.put = function (w) { me.still(); me.t = 0; me.b = me.done = null; g = new T3.Group(); var u = new T3.Mesh(back, M1); bar = new T3.Mesh(geo, M2); bar.position.y = 0.02; g.add(u, bar); g.visible = false; w.g.add(g); };
    // 置かれた所（つづきから・飛行機）が 台の上でも、歩き出すまでは 決めない
    me.still = function () { me.mv = false; };
    // done＝決まった台。そこから はなれるまで、同じ台で 2回は決めない
    me.on = function (b) { var f = b.f; b.wa = 1; b.f = function (q) { me.done = b; me.t = 0; f(q); }; return b; };
    // いまの説明を 読んでいる間か（同じ文が出て 5秒まで）
    var tx = '', ts = 0, kq = false, toi_ = function () { return !!document.querySelector('.ov.qd, .hkb.aku'); }, iv = setInterval(function () { if (toi_()) kq = true; }, 700); me.sa = 45; me.yomu = function () { return A.tipOn && tx && ts < 5; };
    // 声で読む。問題が 出ている間は 待つ（問題の声を 消さない）
    me.read = function () { clearTimeout(rt); if (over) return; if (toi_()) { rt = setTimeout(me.read, 500); return; } if (A.mode === 'play') { A.X.quiet(); A.X.read(); } };
    me.end = function () { over = true; clearTimeout(rt); clearInterval(iv); };
    me.tick = function (dt, p, pad, can) {
      var e = A.tipOn && A.X.$('.mi-tip'), s = e ? e.textContent : ''; ts = s === tx ? ts + dt : 0; tx = s;
      if (kq && !toi_()) { kq = false; me.sa = 0; if (A.X.small) me.read(); } me.sa += dt; susumu(dt);   // 問題が 終わった。5・6さいには、つぎに する事を もう一度 声で
      var b = p.on && p.ride && p.ride.wa ? p.ride : null; if (p.speed > 1) me.mv = true; if (b !== me.b) { me.b = b; me.t = 0; } if (me.done && b !== me.done) me.done = null;
      var go = b && me.mv && !me.done && A.mode === 'play' && !A.busy && p.speed < 0.6 && Math.hypot(pad.x, pad.y) < 0.2 && (b.any || can(b)); if (!go) { me.t = 0; if (g) g.visible = false; return; }
      me.t += dt; var u = Math.min(1, Math.max(0, me.t - 0.15) / SEC); g.visible = u > 0; g.position.set(p.x, b.y1 + 0.04, p.z); geo.setDrawRange(0, Math.ceil(u * N) * 6); if (u >= 1) { g.visible = false; b.f(b); }
    };
    return me;
  };
})(window);
