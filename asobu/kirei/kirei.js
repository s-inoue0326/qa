// 「きれいに かこう」：冒険の合間に、2〜4文字の言葉を1つ、きれいに書く練習の画面。判定は han.js
// 流れ：見る（書き順が動く・見る所1つ）→ 1字ずつ書く → きれいな字だけ光る → 直すのは1字だけ・1回だけ → 読めない字だけ、うすい線をなぞる → つづきへ
// 「ちがう」「ハズレ」「×」は出さない。どう書いても、必ず つづきへ 進める
// Kirei.play({ el: 置く所, T: Han.load(ten.json), w: { w: 言葉, e: 絵文字, n: 見る字（何番目）, t: 見る所の文, i: 見る線, p: 丸を付ける点 [x, y] }, pal: { idle, joy } }) → Promise { w, list: [{ k, g, d, g2, d2, ink, ink2 }] }
(function (root) {
  'use strict';
  var still = root.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function P(l) { if (l.length < 3) return 'M' + l.map(function (p) { return p.join(' '); }).join('L') + (l.length === 1 ? 'l.1 0' : ''); var d = 'M' + l[0].join(' '); for (var i = 1; i < l.length - 1; i++) d += 'Q' + l[i].join(' ') + ' ' + (l[i][0] + l[i + 1][0]) / 2 + ' ' + (l[i][1] + l[i + 1][1]) / 2; return d + 'L' + l[l.length - 1].join(' '); }
  function lines(s, c) { return s.map(function (l) { return '<path class="' + c + '" d="' + P(l) + '"/>'; }).join(''); }
  var GRID = '<path class="gr" d="M54.5 3V106M3 54.5H106"/>';
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  // 番号：書き始めの外がわ（字のまん中から遠い向き）に置く
  function nums(s, on) { var used = []; return s.map(function (l, i) {
    var a = l[0], b = l[Math.min(4, l.length - 1)], t = Math.atan2(a[1] - b[1], a[0] - b[0]), best = null, bs = -1e9;
    for (var k = 0; k < 16; k++) { var u = t + k * Math.PI / 8, p = [a[0] + 10 * Math.cos(u), a[1] + 10 * Math.sin(u)]; if (p[0] < 5 || p[0] > 104 || p[1] < 6 || p[1] > 103) continue; var m = 12; s.forEach(function (z) { z.forEach(function (q) { m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1])); }); }); used.forEach(function (q) { m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1]) - 2); }); if (m > bs + .5) { bs = m; best = p; } }
    used.push(best || a); return '<text class="no' + (on === i ? ' on' : '') + '" x="' + used[i][0].toFixed(1) + '" y="' + used[i][1].toFixed(1) + '" dy=".36em">' + (i + 1) + '</text>'; }).join(''); }
  // 1本の線を、書く速さで動かす
  function run(p, live) { return new Promise(function (ok) {
    var L = p.getTotalLength(), D = still ? 1 : Math.max(450, L * 11), s0 = performance.now(); p.style.opacity = 1;
    (function f() { if (!live()) return ok(); var u = Math.min(1, (performance.now() - s0) / D); p.style.strokeDasharray = L * u + ' ' + (L + 9); if (u < 1) requestAnimationFrame(f); else ok(); })(); }); }

  // 直す所の言葉。責める言い方をしない
  var MUKI = { u: 'うえ', d: 'した', l: 'ひだり', r: 'みぎ' };
  function tip(f) {
    var t = f && f.t, a = 'あおい せん'; return t === 'big' ? 'ちいさい じは、ひだりしたに ちいさく' : t === 'small' ? 'もっと おおきく' : t === 'less' ? a + 'も かこう' : t === 'more' ? 'せんの かずを みてね' : t === 'short' ? a + 'を ながく' : t === 'long' ? a + 'を みじかく'
      : t === 'pos' && MUKI[f.d] ? a + 'を もっと ' + MUKI[f.d] + 'に' : t === 'order' ? 'あおい せんが さきだよ' : t === 'dir' ? 'まるい ところから かこう' : a + 'の かたちを みてね'; }

  function play(o) { return new Promise(function (done) {
    var T = o.T, W = o.w, ks = W.w.split(''), L = ks.map(function (k) { return { k: k }; }), alive = true, token = 0, shown = false;
    var d = document.createElement('div'); d.className = 'kr'; o.el.appendChild(d);
    function live(t) { return function () { return alive && t === token && d.isConnected; }; }
    function q(s) { return d.querySelector(s); }
    function strip(on) { return '<div class="st">' + L.map(function (v, i) { var s = v.ink2 || v.ink; return '<span class="sm' + (i === on ? ' on' : '') + (shown && v.fin === 'kirei' ? ' hk' : '') + '"><svg viewBox="0 0 109 109">' + (s ? lines(s, 'ik') : '') + '</svg></span>'; }).join('') + '</div>'; }
    // 形の直しで、始めに見せた字なら、同じ言葉で言う（見る所をふやさない）
    function say(i) { var f = L[i].f; return i === W.n && f && (f.t === 'form' || f.t === 'tilt' || f.t === 'pos') ? W.t : tip(f); }
    function go(t) { return '<button class="go" data-k="go">' + t + '</button>'; }
    function press(f) { d.onclick = function (e) { var b = e.target.closest('button'); if (b && !b.disabled) f(b.dataset.k); }; }

    // ① 見る：きれいに・書き順 を先に知らせる。見る所は1つだけ
    async function miru() {
      var t = ++token, me = live(t), n = W.n;
      d.innerHTML = '<div class="pn mr"><div class="hd"><img src="' + o.pal.idle + '" alt=""><div><b class="ti">きれいに かこう！</b><p>きれいな じだけが ひかるよ</p></div><span class="em">' + W.e + '</span></div>' +
        '<div class="ms">' + ks.map(function (k, i) { return '<span class="m' + (T[k].chi ? ' chi' : '') + '"><svg viewBox="0 0 109 109">' + GRID + (T[k].chi ? '<rect class="rm" x="5" y="42" width="62" height="62" rx="4"/>' : '') + lines(T[k].s, 'bs') + lines(T[k].s, 'mv') + '<g class="nb"></g>' + (i === n && W.p ? '<circle class="ring" cx="' + W.p[0] + '" cy="' + W.p[1] + '" r="' + (W.r || 15) + '"/>' : '') + '</svg></span>'; }).join('') + '</div>' +
        '<div class="tp"><i class="dot"></i><b>' + esc(W.t) + '</b></div><div class="jn"><b class="n1">1</b><b class="n1">2</b><b class="n1">3</b><span>すうじの じゅんに、ゆっくり</span></div><div class="bt">' + go('かく') + '</div></div>';
      var b = q('.go'); b.disabled = true; press(function () { kaku(0); });
      var S = d.querySelectorAll('.m'); d.querySelectorAll('.mv').forEach(function (p) { p.style.opacity = 0; });
      for (var i = 0; i < ks.length; i++) { S[i].classList.add('on'); S[i].querySelector('.nb').innerHTML = nums(T[ks[i]].s); var ps = S[i].querySelectorAll('.mv'); for (var j = 0; j < ps.length; j++) { await run(ps[j], me); if (!me()) return; await wait(still ? 0 : 130); } S[i].classList.remove('on'); }
      if (!me()) return; q('.mr').classList.add('foc'); b.disabled = false; b.classList.add('rdy');
    }

    // ② 書く。mode：0 はじめて・1 書き直し・2 うすい線をなぞる
    function kaku(i, mode) {
      var t = ++token, x = T[ks[i]], ink = [], cur = null, v = L[i]; mode = mode || 0;
      d.innerHTML = '<div class="pn kk"><div class="lf">' + strip(i) + '<div class="oh"><svg viewBox="0 0 109 109">' + GRID + x.s.map(function (l, j) { return lines([l], 'md' + (mode === 1 && v.f && (v.f.i === j || v.f.i < 0) ? ' bl' : '')); }).join('') + nums(x.s, mode === 1 && v.f ? v.f.i : -1) + '</svg><small>おてほん</small></div><p class="nt">' + (mode === 2 ? 'うすい せんを なぞろう' : mode ? esc(say(i)) : x.chi ? 'ちいさく かこう' : 'ゆっくり きれいに') + '</p></div>' +
        '<div class="pad"><svg viewBox="0 0 109 109">' + GRID + (x.chi ? '<rect class="rm" x="5" y="42" width="62" height="62" rx="4"/>' : '') + (mode === 2 ? lines(x.s, 'us') : '') + '<circle class="sd" cx="' + x.s[0][0][0] + '" cy="' + x.s[0][0][1] + '" r="4"/><g class="ink"></g></svg></div>' +
        '<div class="bt"><button data-k="un">1つ もどす</button><button data-k="cl">ぜんぶ けす</button>' + go('できた') + '</div></div>';
      var pad = q('.pad'), S = q('.pad svg'), G = q('.ink'), okb = q('.go');
      function put() { okb.disabled = !ink.length; okb.classList.toggle('rdy', ink.length >= x.s.length); q('[data-k=un]').disabled = q('[data-k=cl]').disabled = !ink.length; }
      function at(e) { var r = S.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1090) / 10, Math.round((e.clientY - r.top) / r.height * 1090) / 10]; }
      function span(l) { return Han.box(l.length ? [l] : [[[0, 0]]]).m; }
      function end() { if (!cur) return; ink.push(cur.l); cur = null; put(); }
      pad.addEventListener('pointerdown', function (e) {
        e.preventDefault(); if (cur) { if (e.pointerType !== 'pen' && span(cur.l) > 5) return; if (cur.id !== e.pointerId) { cur.p.remove(); cur = null; } }   // じっとしている物は手のひら
        try { pad.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e), n = document.createElementNS('http://www.w3.org/2000/svg', 'path'); n.setAttribute('class', 'ik'); cur = { id: e.pointerId, l: [p], p: n }; n.setAttribute('d', P([p])); G.appendChild(n); });
      pad.addEventListener('pointermove', function (e) { if (!cur || e.pointerId !== cur.id) return; e.preventDefault(); var l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach(function (c) { var p = at(c), z = cur.l[cur.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.8) cur.l.push(p); }); cur.p.setAttribute('d', P(cur.l)); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { pad.addEventListener(k, function (e) { if (cur && e.pointerId === cur.id) end(); }); });
      put();
      press(function (k) {
        if (k === 'un') { ink.pop(); G.lastChild && G.lastChild.remove(); return put(); } if (k === 'cl') { ink = []; G.innerHTML = ''; return put(); }
        if (k !== 'go' || !ink.length || t !== token) return; var h = Han.han(T, x.k, ink);
        if (!mode) { v.ink = ink; v.g = h.g; v.d = h.d; v.f = h.f; v.fin = h.g; if (i + 1 < ks.length) return kaku(i + 1); return miseru(); }
        v.ink2 = ink; v.g2 = h.g; v.d2 = h.d; v.nazo = mode === 2 ? 1 : 0; if (mode === 1 && h.g === 'yomenai') { v.f = h.f; return kaku(i, 2); }
        v.fin = mode === 2 ? 'nazo' : h.g; yoku(i);
      });
    }

    function big(cls) { return '<div class="ms rs">' + L.map(function (v) { return '<span class="m' + (v.fin === 'kirei' ? ' hk' : '') + '"><svg viewBox="0 0 109 109">' + lines(v.ink2 || v.ink, 'ik') + '</svg></span>'; }).join('') + '</div>'; }
    // ③ きれいな字だけ光る。直す字は1つだけ（読めない字 → 形 → 書き順 の順に選ぶ）
    async function miseru() {
      var t = ++token, me = live(t), R = { yomenai: 3, ato: 2, jun: 1, kirei: 0 }, w = -1; L.forEach(function (v, i) { if (R[v.g] && (w < 0 || R[v.g] * 100 + v.d > R[L[w].g] * 100 + L[w].d)) w = i; });
      d.innerHTML = '<div class="pn ed"><b class="ti">かけた！</b>' + big() + '</div>'; press(function () {}); var S = d.querySelectorAll('.rs .m'); S.forEach(function (e) { e.classList.remove('hk'); });
      for (var i = 0; i < L.length; i++) { await wait(still ? 60 : 420); if (!me()) return; if (L[i].g === 'kirei') S[i].classList.add('hk'); }
      await wait(700); if (!me()) return; shown = true; if (w < 0) return owari(); naosu(w);
    }
    // ④ 直す所を1つだけ、自分の字の上に青い線で見せる
    async function naosu(i) {
      var t = ++token, me = live(t), v = L[i], x = T[v.k], f = v.f || { i: -1 }, one = f.i >= 0 ? [x.s[f.i]] : x.s;
      var a = one[0][0];
      d.innerHTML = '<div class="pn ns">' + strip(i) + '<b class="ti">' + (v.g === 'jun' ? 'かたちは きれい！' : 'ここを なおすと もっと きれい') + '</b><div class="pad vw"><svg viewBox="0 0 109 109">' + GRID + (x.chi ? '<rect class="rm" x="5" y="42" width="62" height="62" rx="4"/>' : '') + lines(v.ink, 'old') + lines(one, 'bl') + '<circle class="bd" cx="' + a[0] + '" cy="' + a[1] + '" r="5"/></svg></div><p class="nt">' + esc(say(i)) + '</p><div class="bt"><button data-k="nx">つぎへ</button>' + go('もう1かい') + '</div></div>';
      press(function (k) { if (k === 'nx') return owari(); kaku(i, 1); });
      var ps = d.querySelectorAll('.bl'); while (me()) { for (var j = 0; j < ps.length; j++) ps[j].style.opacity = 0; for (j = 0; j < ps.length; j++) { await run(ps[j], me); if (!me()) return; } if (still) return; await wait(1100); }
    }
    // ⑤ 前と今を並べる
    function yoku(i) {
      ++token; var v = L[i], up = v.fin === 'kirei' || v.d2 < v.d - 1;
      d.innerHTML = '<div class="pn yk"><b class="ti">' + (v.fin === 'kirei' ? 'ひかった！' : up ? 'よくなった！' : 'かけた！') + '</b><div class="ms rs ab"><span class="m sm1"><svg viewBox="0 0 109 109">' + lines(v.ink, 'old') + '</svg></span><i class="ar">▶</i><span class="m' + (v.fin === 'kirei' ? ' hk' : '') + '"><svg viewBox="0 0 109 109">' + lines(v.ink2, 'ik') + '</svg></span></div><div class="bt">' + go('つぎへ') + '</div></div>'; press(owari);
    }
    function owari() {
      ++token; var n = L.filter(function (v) { return v.fin === 'kirei'; }).length;
      d.innerHTML = '<div class="pn ow"><img src="' + o.pal.joy + '" alt=""><b class="ti">' + (n === L.length ? 'ぜんぶ ひかった！' : n ? n + 'つ ひかった！' : 'さいごまで かけた！') + '</b>' + big() + '<div class="bt">' + go('ぼうけんの つづきへ') + '</div></div>';
      press(function () { alive = false; d.remove(); done({ w: W.w, list: L }); });
    }
    miru();
  }); }
  root.Kirei = { play: play, tip: tip };
})(window);
