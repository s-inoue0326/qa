// 漢字を1字 手で書く画面。判定は kanji.js、数字（ダメージなど）は rules.json。ここは「どう書けたか」を返すだけ
// Write.ask({ x: 漢字（kanji.js の load の1つ）, all: ほかの漢字の線, head: 上の小さい文, aim: 大きい文, cue: 手がかりに見せる画数, rule: [[書けたぐあい, 結果, 色]…], after(g, peek): 書いた後の { t, s, c }, T: 時計, play: 音, snd }) → { g: 'good'|'ok'|'rough'|'miss', k, peek: お手本を見たか, cue, sec }。画面が変わって消えたときは返らない
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function svg(n, a) { var e = document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function path(l) {                       // 点を なめらかに つなぐ
    if (l.length < 3) return 'M' + l.map(function (p) { return p.join(' '); }).join('L') + (l.length === 1 ? 'l.1 0' : '');
    var d = 'M' + l[0].join(' '); for (var i = 1; i < l.length - 1; i++) d += 'Q' + l[i].join(' ') + ' ' + (l[i][0] + l[i + 1][0]) / 2 + ' ' + (l[i][1] + l[i + 1][1]) / 2; return d + 'L' + l[l.length - 1].join(' ');
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  // この画面の文字に漢字を使わない（答えが見えてしまうため）
  var WORD = { good: 'きれい！', ok: 'かけた！', rough: 'おしい！', miss: 'ちがう…' };
  function ask(o) {
    return new Promise(function (ok) {
      var x = o.x, T = o.T, play = o.play, t0 = T.active, ink = [], cur = null, id = null, pen = false, peek = !!o.first, end = false, d = document.createElement('div');
      d.className = 'ov mid wr' + (o.big ? ' bg' : ''); d.innerHTML = '<div class="panel wp"><div class="wq"><div class="wh">' + o.head + '</div>' + (o.aim ? '<div class="wa">' + o.aim + '</div>' : '') + '<svg class="mhn" viewBox="0 0 109 109">' + x.s.map(function (l) { return '<path d="' + path(l) + '"/>'; }).join('') + '</svg><div class="ws">' + esc(x.pre) + '<span class="cz"><i>' + esc(x.yomi) + '</i><b></b></span>' + esc(x.post) + '</div><div class="wn"></div>' + (o.rule ? '<div class="wl">' + o.rule.map(function (r) { return '<span class="' + r[2] + '">' + r[0] + '<b>' + r[1] + '</b></span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="wb"><svg viewBox="0 0 109 109"><path class="gr" d="M54.5 2V107M2 54.5H107"/><g class="tp"></g><g class="ik"></g><g class="nb"></g></svg></div>' +
        '<div class="wk"><button data-w="undo">1つ もどす</button><button data-w="clear">ぜんぶ けす</button><button data-w="peek">みる</button>' + (o.alt ? '<button data-w="alt">' + o.alt + '</button>' : '') + '<button class="go" data-w="ok">できた</button></div></div>';
      var q = function (s) { return d.querySelector(s); }, pad = q('.wb'), S = q('.wb svg'), IK = q('.ik'), TP = q('.tp'), NB = q('.nb'), note = q('.wn'), okb = q('[data-w=ok]');
      function put() { q('[data-w=undo]').disabled = q('[data-w=clear]').disabled = okb.disabled = !ink.length || end; okb.classList.toggle('rdy', ink.length >= x.s.length); }
      function at(e) { var r = S.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1090) / 10, Math.round((e.clientY - r.top) / r.height * 1090) / 10]; }
      function stop() { if (!cur) return; var l = cur.l; if (l.length > 1 || o.dot !== false) ink.push(l); cur = null; id = null; put(); }
      pad.addEventListener('pointerdown', function (e) {
        e.preventDefault(); if (end) return; if (e.pointerType === 'pen') { if (!pen && cur) { cur.p.remove(); cur = null; } pen = true; } else if (pen && e.pointerType === 'touch') return;   // ペンで書いている間は、画面についた手を無視する
        if (cur) return; halt(); id = e.pointerId; try { pad.setPointerCapture(id); } catch (x) {} var p = at(e); cur = { l: [p], p: svg('path', { d: path([p]) }) }; IK.appendChild(cur.p);
      });
      pad.addEventListener('pointermove', function (e) {
        if (!cur || e.pointerId !== id) return; e.preventDefault(); (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (c) { var p = at(c), z = cur.l[cur.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.8) cur.l.push(p); }); cur.p.setAttribute('d', path(cur.l));
      });
      ['pointerup', 'pointercancel'].forEach(function (k) { pad.addEventListener(k, function (e) { if (e.pointerId === id) stop(); }); });
      // 書き順の番号。書き始めの近くで、ほかの線や番号とぶつかりにくい所に置く
      var spots = null;
      function places() {
        var pts = [], out = []; x.s.forEach(function (l) { l.forEach(function (p, i) { pts.push(p); if (i) for (var k = 1; k < 4; k++) pts.push([l[i - 1][0] + (p[0] - l[i - 1][0]) * k / 4, l[i - 1][1] + (p[1] - l[i - 1][1]) * k / 4]); }); });
        x.s.forEach(function (l) {
          var a = l[0], best = null, bs = -1e9; [7, 9, 11].forEach(function (r) { for (var i = 0; i < 16; i++) {
            var t = i * Math.PI / 8, p = [a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]; if (p[0] < 5 || p[0] > 104 || p[1] < 6 || p[1] > 103) continue;
            var d = 9; pts.forEach(function (z) { d = Math.min(d, Math.hypot(z[0] - p[0], z[1] - p[1])); }); var n = 9; out.forEach(function (z) { n = Math.min(n, Math.hypot(z[0] - p[0], z[1] - p[1])); });
            var v = d + n * 1.6 - r * 0.45; if (v > bs) { bs = v; best = p; }
          } }); out.push(best || a);
        }); return out;
      }
      function number(i) { spots = spots || places(); var e = svg('text', { x: spots[i][0].toFixed(1), y: spots[i][1].toFixed(1), dy: '.36em', 'font-size': x.s.length > 12 ? 7 : 9 }); e.textContent = i + 1; NB.appendChild(e); }
      // お手本：1画ずつ順番に動かす。num＝番号も付ける（まちがいを見直すとき）
      var run = 0;
      async function model(ms, num) {
        var me = ++run; TP.innerHTML = NB.innerHTML = ''; for (var i = 0; i < x.s.length; i++) { var p = svg('path', { d: path(x.s[i]) }); TP.appendChild(p); if (num) number(i); if (T.still) continue; var L = p.getTotalLength(); p.style.strokeDasharray = L + 1; await T.anim(p, [{ strokeDashoffset: L + 1 }, { strokeDashoffset: 0 }], Math.max(90, ms / x.s.length)); if (!d.isConnected || me !== run) return; p.style.strokeDasharray = ''; }
      }
      // 動きを見せて、終わったら（か、書き始めたら）枠を空にし、小さい止まったお手本を横に残す
      var show = false;
      async function watch(t) { show = true; d.classList.remove('cu'); d.classList.add('pk'); note.textContent = t; var me = run + 1; await T.wait(50); if (!d.isConnected || !show) return; await model(Math.min(4500, 420 * x.s.length)); if (me !== run || !show) return; await T.wait(T.still ? 900 : 350); if (d.isConnected && me === run) halt(); }
      function halt() { if (!show) return; show = false; run++; TP.innerHTML = ''; note.textContent = 'まねて かこう'; }
      if (o.first) watch('はじめて！ よくみてね');
      else if (o.cue) { d.classList.add('cu'); TP.innerHTML = x.s.slice(0, o.cue).map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); note.textContent = 'うすい せんを てがかりに かこう'; }
      else note.textContent = 'おもいだして かこう';
      function clear() { ink = []; IK.innerHTML = ''; put(); }
      d.addEventListener('click', async function (e) {
        var b = e.target.closest('button'); if (!b || end) return; o.unlock(); var w = b.dataset.w;
        if (w === 'alt') { end = true; play('tap'); d.remove(); return ok({ g: 'alt' }); }
        if (w === 'undo') { play('tap'); ink.pop(); if (IK.lastChild) IK.lastChild.remove(); put(); } else if (w === 'clear') { play('tap'); clear(); }
        else if (w === 'peek') { play('tap'); peek = true; clear(); watch('よくみてね'); }
        else if (w === 'ok' && ink.length) {
          halt(); end = true; put(); q('[data-w=peek]').disabled = true; if (q('[data-w=alt]')) q('[data-w=alt]').disabled = true; var r = Kanji.judge(x.s, ink, o.all), g = peek && !o.first && (r.g === 'good' || r.g === 'ok') ? 'rough' : r.g;
          d.classList.remove('pk', 'cu'); q('.cz b').textContent = x.k; d.classList.add('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; play(g === 'miss' ? 'lose' : g === 'rough' ? 'put' : 'get'); var w1 = peek && !o.first && g === 'rough' ? 'かけた！' : WORD[g], af = o.after && o.after(g, peek); note.innerHTML = '<b class="wg">' + w1 + '</b>';
          if (af) { var bn = document.createElement('div'); bn.className = 'wz ' + af.c; bn.innerHTML = '<small>' + w1 + '</small><b>' + af.t + '</b><span>' + af.s + '</span>'; q('.wq').appendChild(bn); T.anim(bn, [{ transform: 'scale(.6)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 260); }
          await T.wait(g === 'good' || g === 'ok' ? 420 : 250); if (!d.isConnected) return; var res = { g: g, k: x.k, peek: peek, cue: o.first ? 0 : o.cue || 0, sec: Math.min(180, T.active - t0) };
          if (g === 'good' || g === 'ok') { await T.wait(af ? 1000 : 480); d.remove(); return ok(res); }
          await model(Math.min(2400, 200 * x.s.length), true); if (!d.isConnected) return; var n = document.createElement('button'); n.className = 'go'; n.textContent = 'つぎへ'; q('.wk').innerHTML = ''; q('.wk').appendChild(n); n.addEventListener('click', function () { play('tap'); d.remove(); ok(res); });   // ちがった所は お手本を重ねて見てから進む
        }
      });
      put(); document.body.appendChild(d);
    });
  }
  root.Write = { ask: ask };
})(window);
