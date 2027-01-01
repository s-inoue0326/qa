// 「きれいに かこう」：冒険の合間に、2〜4文字の言葉を1つ、きれいに書く練習の画面。判定は han.js
// 流れ：見る（書き順が動く・見る所1つ）→ 1字ずつ書く → 70点からの字が光る → 70点未満は もう一度：2回目は直す所1つを見て書く、3回目は うすい線の上に書く → つづきへ
// 3回目でも70点に届かなければ、先へ進む（同じ画面で止めない）。r.list の asu: 1＝「できた」にせず、次の日にまた出す（なぞって届いた字も入る。自分で書けたかは まだ分からないため）
// 点の数字は子どもに見せない。金色が下からたまり、点線（70点）をこえると光る
// 「ちがう」「ハズレ」「×」は出さない
// Kirei.play({ el: 置く所, T: Han.load(ten.json), w: { w: 言葉, e: 絵文字, n: 見る字（何番目）, t: 見る所の文, i: 見る線, p: 丸を付ける点 [x, y] }, pal: { idle, joy } }) → Promise { w, list: [{ k, t: [1回目・2回目・3回目の { g, p, d, f, ink }], ok, asu }] }
// o.kaita(list)＝1字の点が決まるたびに呼ぶ（list は書いた字だけ）。ここで記録するので、最後の画面や途中で閉じても残る。画面が外から消された時は null、中で失敗した時は reject（どちらも待ったままにしない）
(function (root) {
  'use strict';
  var still = root.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function P(l) { if (l.length < 3) return 'M' + l.map(function (p) { return p.join(' '); }).join('L') + (l.length === 1 ? 'l.1 0' : ''); var d = 'M' + l[0].join(' '); for (var i = 1; i < l.length - 1; i++) d += 'Q' + l[i].join(' ') + ' ' + (l[i][0] + l[i + 1][0]) / 2 + ' ' + (l[i][1] + l[i + 1][1]) / 2; return d + 'L' + l[l.length - 1].join(' '); }
  function lines(s, c) { return s.map(function (l) { return '<path class="' + c + '" d="' + P(l) + '"/>'; }).join(''); }
  var GRID = '<path class="kry-gr" d="M54.5 3V106M3 54.5H106"/>';
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  // 番号：書き始めの外がわ（字のまん中から遠い向き）に置く
  function nums(s, on) { var used = []; return s.map(function (l, i) {
    var a = l[0], b = l[Math.min(4, l.length - 1)], t = Math.atan2(a[1] - b[1], a[0] - b[0]), best = null, bs = -1e9;
    for (var k = 0; k < 16; k++) { var u = t + k * Math.PI / 8, p = [a[0] + 10 * Math.cos(u), a[1] + 10 * Math.sin(u)]; if (p[0] < 5 || p[0] > 104 || p[1] < 6 || p[1] > 103) continue; var m = 12; s.forEach(function (z) { z.forEach(function (q) { m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1])); }); }); used.forEach(function (q) { m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1]) - 2); }); if (m > bs + .5) { bs = m; best = p; } }
    used.push(best || a); return '<text class="kry-no' + (on === i ? ' on' : '') + '" x="' + used[i][0].toFixed(1) + '" y="' + used[i][1].toFixed(1) + '" dy=".36em">' + (i + 1) + '</text>'; }).join(''); }
  // 1本の線を、書く速さで動かす
  function run(p, live) { return new Promise(function (ok) {
    var L = p.getTotalLength(), D = still ? 1 : Math.max(450, L * 11), s0 = performance.now(); p.style.opacity = 1;
    (function f() { if (!live()) return ok(); var u = Math.min(1, (performance.now() - s0) / D); p.style.strokeDasharray = L * u + ' ' + (L + 9); if (u < 1) requestAnimationFrame(f); else ok(); })(); }); }

  // 直す所の言葉。責める言い方をしない
  var MUKI = { u: 'うえ', d: 'した', l: 'ひだり', r: 'みぎ' };
  function tip(f) {
    var t = f && f.t, a = 'あおい せん'; return t === 'big' ? 'ちいさい じは、ひだりしたに ちいさく' : t === 'gata' ? 'ゆっくり なめらかに' : t === 'small' ? 'もっと おおきく' : t === 'less' ? a + 'も かこう' : t === 'more' ? 'せんの かずを みてね' : t === 'short' ? a + 'を ながく' : t === 'long' ? a + 'を みじかく'
      : t === 'pos' && MUKI[f.d] ? a + 'を もっと ' + MUKI[f.d] + 'に' : t === 'order' ? 'あおい せんが さきだよ' : t === 'dir' ? 'まるい ところから かこう' : a + 'の かたちを みてね'; }

  function play(o) { return new Promise(function (done, ng) {
    if (o.still) still = true; var Han = root.Han, snd = o.sound || function () {}, T = o.T, W = o.w, ks = W.w.split(''), L = ks.map(function (k) { return { k: k, t: [] }; }), alive = true, token = 0, shown = false;
    var d = document.createElement('div'); d.className = (o.cls ? o.cls + ' ' : '') + 'kry'; o.el.appendChild(d);
    var gone = setInterval(function () { if (!d.isConnected) owaru(null); }, 400);
    function owaru(r, e) { if (!alive) return; alive = false; clearInterval(gone); d.remove(); if (e) ng(e); else done(r); }
    function safe(f) { try { Promise.resolve(f()).catch(function (e) { owaru(null, e || new Error('kirei')); }); } catch (e) { owaru(null, e || new Error('kirei')); } }
    // ok＝70点に届いた、asu＝次の日にまた出す（届いていない・なぞって届いた）
    function kiroku() { L.forEach(function (v) { if (!v.t.length) return; v.ok = good(v) ? 1 : 0; v.asu = !v.ok || v.t.length > 2 ? 1 : 0; }); if (o.kaita) o.kaita(L.filter(function (v) { return v.t.length; })); }
    function live(t) { return function () { return alive && t === token && d.isConnected; }; }
    function q(s) { return d.querySelector(s); }
    function last(v) { return v.t[v.t.length - 1]; }
    function good(v) { return last(v).p >= Han.GOU; }
    // 金色のたまり方。h＝点。点線＝合格の所
    function gold(z, c, cls) { return '<svg viewBox="0 0 109 109"><rect class="kry-gd" x="0" y="' + (109 - 1.09 * z.p).toFixed(1) + '" width="109" height="' + (1.09 * z.p).toFixed(1) + '"/><path class="kry-gl" d="M0 ' + (109 - 1.09 * Han.GOU).toFixed(1) + 'H109"/>' + lines(z.ink, cls || 'kry-ik') + '</svg>'; }
    function strip(on) { return '<div class="kry-st">' + L.map(function (v, i) { var z = last(v); return '<span class="kry-sm' + (i === on ? ' on' : '') + (shown && z && good(v) ? ' kry-hk' : '') + '">' + (z ? '<svg viewBox="0 0 109 109">' + lines(z.ink, 'kry-ik') + '</svg>' : '') + '</span>'; }).join('') + '</div>'; }
    // 形の直しで、始めに見せた字なら、同じ言葉で言う（見る所をふやさない）
    function say(i) { var f = last(L[i]).f; return i === W.n && f && (f.t === 'form' || f.t === 'tilt' || f.t === 'pos') ? W.t : tip(f); }
    function go(t) { return '<button class="go" data-k="go">' + t + '</button>'; }
    function press(f) { d.onclick = function (e) { var b = e.target.closest('button'); if (b && !b.disabled) { snd('tap'); safe(function () { return f(b.dataset.k); }); } }; }

    // ① 見る：きれいに・書き順 を先に知らせる。見る所は1つだけ
    async function miru() {
      var t = ++token, me = live(t), n = W.n;
      d.innerHTML = '<div class="kry-pn kry-mr"><div class="kry-hd"><img src="' + o.pal.idle + '" alt=""><div><b class="kry-ti">きれいに かこう！</b><p>きれいな じだけが ひかるよ</p></div><span class="kry-em">' + W.e + '</span></div>' +
        '<div class="kry-ms">' + ks.map(function (k, i) { return '<span class="kry-m' + (T[k].chi ? ' kry-chi' : '') + '"><svg viewBox="0 0 109 109">' + GRID + (T[k].chi ? '<rect class="kry-rm" x="5" y="42" width="62" height="62" rx="4"/>' : '') + lines(T[k].s, 'kry-bs') + lines(T[k].s, 'kry-mv') + '<g class="kry-nb"></g>' + (i === n && W.p ? '<circle class="kry-ring" cx="' + W.p[0] + '" cy="' + W.p[1] + '" r="' + (W.r || 15) + '"/>' : '') + '</svg></span>'; }).join('') + '</div>' +
        '<div class="kry-tp"><i class="kry-dot"></i><b>' + esc(W.t) + '</b></div><div class="kry-jn"><b class="kry-n1">1</b><b class="kry-n1">2</b><b class="kry-n1">3</b><span>すうじの じゅんに、ゆっくり</span></div><div class="kry-bt">' + go('かく') + '</div></div>';
      var b = q('.go'); b.disabled = true; press(function () { kaku(0); });
      var S = d.querySelectorAll('.kry-m'); d.querySelectorAll('.kry-mv').forEach(function (p) { p.style.opacity = 0; });
      for (var i = 0; i < ks.length; i++) { S[i].classList.add('on'); S[i].querySelector('.kry-nb').innerHTML = nums(T[ks[i]].s); var ps = S[i].querySelectorAll('.kry-mv'); for (var j = 0; j < ps.length; j++) { await run(ps[j], me); if (!me()) return; await wait(still ? 0 : 130); } S[i].classList.remove('on'); }
      if (!me()) return; q('.kry-mr').classList.add('kry-foc'); b.disabled = false; b.classList.add('kry-rdy');
    }

    // ② 書く。mode：0 はじめて・1 直す所を見て書く・2 うすい線の上に書く
    function kaku(i, mode) {
      var t = ++token, x = T[ks[i]], ink = [], cur = null, v = L[i]; mode = mode || 0;
      d.innerHTML = '<div class="kry-pn kry-kk"><div class="kry-lf">' + strip(i) + '<div class="kry-oh"><svg viewBox="0 0 109 109">' + GRID + x.s.map(function (l, j) { return lines([l], 'kry-md' + (mode === 1 && last(v).f && (last(v).f.i === j || last(v).f.i < 0) ? ' kry-bl' : '')); }).join('') + nums(x.s, mode === 1 && last(v).f ? last(v).f.i : -1) + '</svg><small>おてほん</small></div><p class="kry-nt">' + (mode === 2 ? 'うすい せんを なぞろう' : mode ? esc(say(i)) : x.chi ? 'ちいさく かこう' : 'ゆっくり きれいに') + '</p></div>' +
        '<div class="kry-pad"><svg viewBox="0 0 109 109">' + GRID + (x.chi ? '<rect class="kry-rm" x="5" y="42" width="62" height="62" rx="4"/>' : '') + (mode === 2 ? lines(x.s, 'kry-us') : '') + '<circle class="kry-sd" cx="' + x.s[0][0][0] + '" cy="' + x.s[0][0][1] + '" r="4"/><g class="kry-ink"></g></svg></div>' +
        '<div class="kry-bt"><button data-k="un">1つ もどす</button><button data-k="cl">ぜんぶ けす</button>' + go('できた') + '</div></div>';
      var pad = q('.kry-pad'), S = q('.kry-pad svg'), G = q('.kry-ink'), okb = q('.go');
      function put() { okb.disabled = !ink.length; okb.classList.toggle('kry-rdy', ink.length >= x.s.length); q('[data-k=un]').disabled = q('[data-k=cl]').disabled = !ink.length; }
      function at(e) { var r = S.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1090) / 10, Math.round((e.clientY - r.top) / r.height * 1090) / 10]; }
      function span(l) { return Han.box(l.length ? [l] : [[[0, 0]]]).m; }
      function end() { if (!cur) return; ink.push(cur.l); cur = null; put(); }
      pad.addEventListener('pointerdown', function (e) {
        e.preventDefault(); if (cur) { if (e.pointerType !== 'pen' && (cur.pen || span(cur.l) > 5)) return; if (cur.id !== e.pointerId) { cur.p.remove(); cur = null; } }   // じっとしている物は手のひら
        try { pad.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e), n = document.createElementNS('http://www.w3.org/2000/svg', 'path'); n.setAttribute('class', 'kry-ik'); cur = { id: e.pointerId, pen: e.pointerType === 'pen', l: [p], p: n }; n.setAttribute('d', P([p])); G.appendChild(n); });
      pad.addEventListener('pointermove', function (e) { if (!cur || e.pointerId !== cur.id) return; e.preventDefault(); var l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach(function (c) { var p = at(c), z = cur.l[cur.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.8) cur.l.push(p); }); cur.p.setAttribute('d', P(cur.l)); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { pad.addEventListener(k, function (e) { if (cur && e.pointerId === cur.id) end(); }); });
      put();
      press(function (k) {
        if (cur) return;   // 書いている途中に ほかの指が当たっても、決めない・消さない
        if (k === 'un') { ink.pop(); G.lastChild && G.lastChild.remove(); return put(); } if (k === 'cl') { ink = []; G.innerHTML = ''; return put(); }
        if (k !== 'go' || !ink.length || t !== token) return; var h = Han.han(T, x.k, ink);
        h.ink = ink; v.t.push(h); kiroku();
        if (!mode) return i + 1 < ks.length ? kaku(i + 1) : miseru();
        yoku(i, mode);
      });
    }

    function big() { return '<div class="kry-ms kry-rs">' + L.map(function (v) { return '<span class="kry-m' + (good(v) ? ' kry-hk' : '') + '">' + gold(last(v)) + '</span>'; }).join('') + '</div>'; }
    // 次に直す字。70点未満が無くなったら、書き順がちがう字を1つだけ見せる（点はもう合格なので「つぎへ」で進める）
    var junDone = false;
    function tsugi() {
      for (var i = 0; i < L.length; i++) if (!good(L[i]) && L[i].t.length < 3) return naosu(i);
      if (!junDone) for (i = 0; i < L.length; i++) if (L[i].t.length === 1 && L[i].t[0].g === 'jun') { junDone = true; return naosu(i); }
      owari();
    }
    // ③ 1字ずつ、金色がたまる
    async function miseru() {
      var t = ++token, me = live(t); shown = true;
      d.innerHTML = '<div class="kry-pn kry-ed"><b class="kry-ti">かけた！</b>' + big() + '</div>'; press(function () {}); var S = d.querySelectorAll('.kry-rs .kry-m'); S.forEach(function (e) { e.classList.remove('kry-hk'); e.classList.add('kry-wt'); });
      for (var i = 0; i < L.length; i++) { await wait(still ? 60 : 350); if (!me()) return; S[i].classList.remove('kry-wt'); await wait(still ? 0 : 450); if (!me()) return; if (good(L[i])) { S[i].classList.add('kry-hk'); snd('get'); } }
      await wait(800); if (me()) return tsugi();
    }
    // ④ 直す所を1つだけ、自分の字の上に青い線で見せる
    async function naosu(i) {
      var t = ++token, me = live(t), v = L[i], z = last(v), x = T[v.k], f = z.f || { i: -1 }, one = f.i >= 0 ? [x.s[f.i]] : x.s, a = one[0][0], jn = z.g === 'jun';
      d.innerHTML = '<div class="kry-pn kry-ns">' + strip(i) + '<b class="kry-ti">' + (jn ? 'かたちは きれい！' : 'ここを なおすと ひかるよ') + '</b><div class="kry-pad kry-vw"><svg viewBox="0 0 109 109">' + GRID + (x.chi ? '<rect class="kry-rm" x="5" y="42" width="62" height="62" rx="4"/>' : '') + lines(z.ink, 'kry-old') + lines(one, 'kry-bl') + '<circle class="kry-bd" cx="' + a[0] + '" cy="' + a[1] + '" r="5"/></svg></div><p class="kry-nt">' + esc(say(i)) + '</p><div class="kry-bt">' + (jn ? '<button data-k="nx">つぎへ</button>' : '') + go('もう1かい') + '</div></div>';
      press(function (k) { if (k === 'nx') return tsugi(); kaku(i, 1); });
      var ps = d.querySelectorAll('.kry-bl'); while (me()) { for (var j = 0; j < ps.length; j++) ps[j].style.opacity = 0; for (j = 0; j < ps.length; j++) { await run(ps[j], me); if (!me()) return; } if (still) return; await wait(1100); }
    }
    // ⑤ 前と今を並べる。まだなら、うすい線の上に書く。3回目の後は、必ず次へ
    function yoku(i, mode) {
      ++token; var v = L[i], z = last(v), b = v.t[v.t.length - 2], ok = good(v), nx = !ok && mode === 1;
      d.innerHTML = '<div class="kry-pn kry-yk"><b class="kry-ti">' + (ok ? 'ひかった！' : z.p > b.p ? 'よくなった！' : 'かけた！') + '</b><div class="kry-ms kry-rs kry-ab"><span class="kry-m kry-sm1">' + gold(b, 0, 'kry-old') + '</span><i class="kry-ar">▶</i><span class="kry-m' + (ok ? ' kry-hk' : '') + '">' + gold(z) + '</span></div>' + (nx ? '<p class="kry-nt">つぎは うすい せんの うえに かこう</p>' : ok ? '' : '<p class="kry-nt">また あした かこう</p>') + '<div class="kry-bt">' + go(nx ? 'かく' : 'つぎへ') + '</div></div>';
      if (ok) snd('get');
      press(function () { if (nx) return kaku(i, 2); return tsugi(); });
    }
    function owari() {
      ++token; var n = L.filter(good).length;
      d.innerHTML = '<div class="kry-pn kry-ow"><img src="' + o.pal.joy + '" alt=""><b class="kry-ti">' + (n === L.length ? 'ぜんぶ ひかった！' : n ? n + 'つ ひかった！' : 'さいごまで かけた！') + '</b>' + big() + '<div class="kry-bt">' + go('ぼうけんの つづきへ') + '</div></div>';
      press(function () { owaru({ w: W.w, list: L }); });
    }
    safe(miru);
  }); }
  root.Kirei = { V: 2, play: play, tip: tip };
})(window);
