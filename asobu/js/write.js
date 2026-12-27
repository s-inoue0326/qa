// 漢字を1字 手で書く画面。判定は kanji.js、数字（ダメージなど）は rules.json。ここは「どう書けたか」を返すだけ
// 単語（ひらがな）のときは x の代わりに list: [{ x, first, cue }…]、pic: 絵文字、say: 読み上げ。1文字ずつ書き、書き順も見る → { g, list: [{ k, g, order, peek, cue, first }…], sec }
// Write.ask({ x: 漢字（kanji.js の load の1つ）, all: ほかの漢字の線, head: 上の小さい文, aim: 大きい文, cue: 手がかりに見せる画数, rule: [[書けたぐあい, 結果, 色]…], hide: はじめての字でも、お手本を先に見せない（「みる」を押すまで）, after(g, peek): 書いた後の { t, s, c }, T: 時計, play: 音, snd }) → { g: 1回目の結果 'good'|'ok'|'rough'|'miss', best: ガードに使う結果, g2: 書き直した結果, f: くずれた所（Kanji.look）, eff: まじめに書いたか, ink・ink2: 線, k, peek: お手本を見たか, cue, sec }。
// z（字ごと。1字のときは o.z、並びのときは list の z）＝苦手の度合い 0〜3（core.js の jiMark）。tell(文)＝直し方を読み上げる。画面が変わって消えたときは返らない
// 漢字2〜3文字の言葉のときは list に word: { pre, yomi, post } を付ける。文の□に1字ずつ書く。書き順では減点しない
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
  var WORD = { good: 'きれい！', ok: 'かけた！', rough: 'おしい！', miss: 'もう すこし！' }, SC = { miss: 0, rough: 1, ok: 2, good: 3 };
  // くずれた所（Kanji.look）を1つだけ、直し方で言う。まちがいを責める言葉は使わない
  var WAY = { u: 'うえに', d: 'したに', l: 'ひだりに', r: 'みぎに' };
  function tip(f, n) {
    if (!f) return 'おてほんを よくみて'; var a = 'あおい せん', t = f.t;
    return t === 'small' ? 'もっと おおきく かいてみよう' : t === 'less' ? f.i < 0 ? 'せんを 1つずつ わけて かこう' : a + 'も かこう' : t === 'more' ? 'せんは ぜんぶで ' + n + 'ほん だよ' : t === 'short' ? a + 'を もっと ながく' : t === 'long' ? a + 'を すこし みじかく' : t === 'pos' ? a + 'を もうすこし ' + WAY[f.d] : t === 'order' ? 'かく じゅんばんを よくみて' : a + 'の ' + (t === 'tilt' ? 'むき' : 'まがりかた') + 'を よくみて';
  }
  function ask(o) {
    return new Promise(function (ok) {
      var L = o.list, KJ = L && o.word, li = 0, done = [], rd = null, redone = false, x = o.x = L ? L[0].x : o.x, first = L ? L[0].first : o.first, cue = L ? L[0].cue : o.cue, HID = !!o.hide, T = o.T, play = o.play, t0 = T.active, ink = [], cur = {}, pen = false, peek = !!first && !HID, end = false, d = document.createElement('div');
      d.className = 'ov mid wr' + (KJ ? ' kj' : L ? ' kn' : '') + (o.big ? ' bg' : ''); d.innerHTML = '<div class="panel wp"><div class="wq"><div class="wh">' + o.head + '</div>' + (o.aim ? '<div class="wa">' + o.aim + '</div>' : '') + '<svg class="mhn" viewBox="0 0 109 109"></svg><div class="ws">' + (KJ ? esc(KJ.pre) + '<span class="nw"><span class="cz"><i>' + esc(KJ.yomi) + '</i><span class="bx">' + L.map(function () { return '<b></b>'; }).join('') + '</span></span></span>' + esc(KJ.post) : L ? '<span class="em">' + o.pic + '</span>' + (o.say ? '<button data-w="say">きく</button>' : '') + '<span class="bx">' + L.map(function () { return '<b></b>'; }).join('') + '</span>' : esc(x.pre) + '<span class="nw"><span class="cz"><i>' + esc(x.yomi) + '</i><b></b></span>' + esc(x.post.match(/^[^ ]{0,4}/)[0]) + '</span>' + esc(x.post.replace(/^[^ ]{0,4}/, ''))) + '</div><div class="wn"></div>' + (o.rule ? '<div class="wlh">うける ダメージ</div><div class="wl">' + o.rule.map(function (r) { return '<span class="' + r[2] + '">' + r[0] + '<b>' + r[1] + '</b></span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="wb"><svg viewBox="0 0 109 109"><path class="gr" d="M54.5 2V107M2 54.5H107"/><g class="tp"></g><g class="ik"></g><g class="nb"></g></svg></div>' +
        '<div class="wk"><button data-w="undo">1つ もどす</button><button data-w="clear">ぜんぶ けす</button><button data-w="peek">みる</button>' + (o.alt ? '<button data-w="alt">' + o.alt + '</button>' : '') + '<button class="go" data-w="ok">できた</button></div></div>';
      var q = function (s) { return d.querySelector(s); }, pad = q('.wb'), S = q('.wb svg'), IK = q('.ik'), TP = q('.tp'), NB = q('.nb'), note = q('.wn'), okb = q('[data-w=ok]');
      function put() { q('[data-w=undo]').disabled = q('[data-w=clear]').disabled = okb.disabled = !ink.length || end; okb.classList.toggle('rdy', ink.length >= x.s.length); }
      function at(e) { var r = S.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1090) / 10, Math.round((e.clientY - r.top) / r.height * 1090) / 10]; }
      // 指の1本ごとに線を持つ。手のひらが先に触れていても、書いている指の線は消えない
      function stop(id) { var c = cur[id]; if (!c) return; delete cur[id]; if (c.palm || c.l.length < 2 && o.dot === false) c.p.remove(); else ink.push(c.l); put(); }
      function span(c) { var x = c.l.map(function (p) { return p[0]; }), y = c.l.map(function (p) { return p[1]; }); return Math.max(Math.max.apply(null, x) - Math.min.apply(null, x), Math.max.apply(null, y) - Math.min.apply(null, y)); }
      function lift() { Object.keys(cur).forEach(function (k) { cur[k].p.remove(); }); cur = {}; }
      pad.addEventListener('pointerdown', function (e) {
        e.preventDefault(); if (end) return; if (e.pointerType === 'pen') { if (!pen) lift(); pen = true; } else if (pen && e.pointerType === 'touch') return;   // ペンで書いている間は、画面についた手を無視する
        halt(); try { pad.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e), c = cur[e.pointerId] = { l: [p], p: svg('path', { d: path([p]) }) }; IK.appendChild(c.p);
      });
      pad.addEventListener('pointermove', function (e) {
        var u = cur[e.pointerId]; if (!u) return; e.preventDefault(); (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (c) { var p = at(c), z = u.l[u.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.8) u.l.push(p); }); u.p.setAttribute('d', path(u.l));
        if (!u.big && span(u) > 10) { u.big = 1; Object.keys(cur).forEach(function (k) { var c = cur[k]; if (c !== u && span(c) < 5) { c.palm = 1; c.p.style.display = 'none'; } }); }   // 1本が動いている間、じっとしている物は手のひら
      });
      ['pointerup', 'pointercancel'].forEach(function (k) { pad.addEventListener(k, function (e) { stop(e.pointerId); }); });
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
      function open() {
        q('.mhn').innerHTML = x.s.map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); if (L) d.querySelectorAll('.bx b').forEach(function (e, i) { e.classList.toggle('on', i === li); });
        if (first && HID) note.textContent = 'かいて みよう。「みる」も OK';
        else if (first) watch(o.again ? 'よくみてね' : 'はじめて！ よくみてね');
        else if (cue) { d.classList.add('cu'); TP.innerHTML = x.s.slice(0, cue).map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); note.textContent = 'うすい せんを てがかりに かこう'; }
        else note.textContent = L && !KJ ? 'え を みて かこう' : 'おもいだして かこう';
      }
      open();
      // 単語：1文字書き終わった。形か書き順がちがえば、動くお手本を見せてから次の文字へ
      async function letter() {
        halt(); lift(); end = true; put(); var r = Kanji.judge(x.s, ink, x.all || o.all), rec, od = r.g !== 'miss' && (!!KJ || Kanji.order(x.s, ink)), g = r.g === 'miss' ? 'miss' : !od || peek && !first ? 'rough' : r.g, bx = d.querySelectorAll('.bx b')[li];
        done.push(rec = { k: x.k, kn: x.kn, g: g, raw: r.g, order: od, peek: peek && !first, cue: first ? 0 : cue || 0, first: !!first }); grade(rec, r, KJ ? null : !od); d.classList.remove('pk', 'cu'); d.classList.add('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; bx.textContent = x.k; bx.className = g === 'miss' || !od ? 'ng' : 'ok'; play(g === 'miss' ? 'guard' : 'put');
        if (!redone && (g === 'miss' || !od || r.g === 'rough' && (first || L[li].z >= 1))) { redone = true; await T.wait(200); if (!d.isConnected || !(await lesson(rec, bx))) return; }
        else if (g === 'miss' || !od) { note.innerHTML = '<b class="wg">' + (g === 'miss' ? 'こう かくよ' : 'かきじゅんは こう') + '</b>'; await T.wait(250); if (!d.isConnected) return; IK.innerHTML = ''; await model(Math.min(2400, 480 * x.s.length), true); if (!d.isConnected) return; await T.wait(T.still ? 1500 : 700); }
        else { note.innerHTML = '<b class="wg">' + WORD[g] + '</b>'; await T.wait(380); }
        if (!d.isConnected) return;
        if (++li < L.length) { d.classList.remove('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; x = o.x = L[li].x; first = L[li].first; cue = L[li].cue; peek = !!first && !HID; spots = null; end = false; clear(); return open(); }
        if (KJ) { L.forEach(function (v, i) { d.querySelectorAll('.bx b')[i].classList.remove('on'); }); }
        var ms = done.filter(function (v) { return v.best === 'miss'; }).length, ro = done.filter(function (v) { return v.best === 'rough'; }).length, all = (KJ ? ms * 3 >= L.length * 2 : ms * 2 >= L.length) ? 'miss' : ms || ro * 2 >= L.length ? 'rough' : done.every(function (v) { return v.best === 'good'; }) ? 'good' : 'ok'; if (all === 'miss' && done.some(function (v) { return v.eff; })) all = 'rough';
        play(all === 'miss' ? 'lose' : all === 'rough' ? 'put' : 'get'); if (o.after) banner(o.after(all), WORD[all]); await T.wait(1200); if (!d.isConnected) return; d.remove(); ok({ g: all, list: done, sec: Math.min(180, T.active - t0) });
      }
      // 1回分の記録に、くずれた所・線・まじめに書いたかを足す。best＝ガードに使う結果（書き直したら良い方。書き直しは「かけた」まで）
      function grade(rec, r, ord) { rec.best = rec.g; rec.eff = ink.length >= Math.ceil(x.s.length / 2) && r.like > 0.6; if (r.g === 'rough' || r.g === 'miss' || ord) rec.f = Kanji.look(x.s, ink, ord); rec.ink = Kanji.pack(ink); }
      // くずれた所を1つだけ教えて、お手本を番号つきで動かし、隠してから もう1回書く。苦手が続く字ほど手助けを残す（2＝小さいお手本を横に、3＝うすい字の上から）。とばしてもよい。画面が消えたら false
      async function lesson(rec, bx) {
        var f = rec.f, t = tip(f, x.s.length), z = (L ? L[li].z : o.z) || 0, K = q('.wk'), J = document.createElement('div'); note.innerHTML = '<b class="wtp">' + t + '</b>'; if (o.tell) o.tell(t); d.classList.add('ls'); d.classList.remove('dn'); NB.innerHTML = TP.innerHTML = '';
        J.className = 'wk'; J.innerHTML = '<button data-r="0">つぎへ</button><button class="go" data-r="1">もう 1かい かく</button>'; K.style.display = 'none'; K.after(J); var pick = new Promise(function (y) { J.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) { play('tap'); y(+b.dataset.r); } }); });
        if (f && f.i >= 0) hint(f.i); model(Math.min(3000, 380 * x.s.length), true).then(function () { if (f && f.i >= 0 && d.classList.contains('ls') && TP.children[f.i]) TP.children[f.i].classList.add('hi'); });
        var go = await pick; if (!d.isConnected) return false; run++; J.remove(); K.style.display = ''; d.classList.remove('ls', 'g-' + rec.g); TP.innerHTML = NB.innerHTML = ''; if (!go) { put(); return true; }
        if (bx) { bx.textContent = ''; bx.className = 'on'; } clear(); end = false; put(); q('[data-w=peek]').disabled = false; var pk0 = peek; if (z >= 3) { d.classList.add('cu'); TP.innerHTML = x.s.map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); note.textContent = 'うすい せんの うえから かこう'; } else { if (z === 2) d.classList.add('pk'); note.textContent = z === 2 ? 'みながら かこう' : 'おもいだして かこう'; }
        await new Promise(function (y) { rd = y; }); if (!d.isConnected) return false; rd = null; halt(); lift(); end = true; peek = pk0; put(); d.classList.remove('pk', 'cu'); TP.innerHTML = '';
        var r = Kanji.judge(x.s, ink, x.all || o.all), g = r.g === 'good' ? 'ok' : r.g; if (rec.order === false && !KJ && L && g === 'ok' && !Kanji.order(x.s, ink)) g = 'rough'; rec.g2 = r.g; rec.ink2 = Kanji.pack(ink); var up = SC[g] > SC[rec.g] || rec.order === false && g === 'ok'; if (SC[g] > SC[rec.best]) rec.best = g;
        if (bx) { bx.textContent = x.k; bx.className = 'ok'; } d.classList.add('dn', 'g-' + rec.best); play(up ? 'get' : 'put'); var w = up ? 'よくなったね！' : 'また あとで かいてみよう'; note.innerHTML = '<b class="wg">' + w + '</b>'; if (o.tell) o.tell(w); await T.wait(T.still ? 900 : 800); if (!d.isConnected) return false; d.classList.remove('g-' + rec.best); d.classList.add('g-' + rec.g); return true;
      }
      function hint(i) { var l = Kanji.even(x.s[i], 12), p = svg('path', { d: path(l), 'class': 'hb' }); IK.appendChild(p); }
      function banner(af, w1) { var bn = document.createElement('div'); bn.className = 'wz ' + af.c; bn.innerHTML = '<small>' + w1 + '</small><b>' + af.t + '</b><span>' + af.s + '</span>'; q('.wq').appendChild(bn); T.anim(bn, [{ transform: 'scale(.6)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 260); }
      function clear() { cur = {}; ink = []; IK.innerHTML = ''; put(); }
      d.addEventListener('click', async function (e) {
        var b = e.target.closest('button'); if (!b || end || !b.dataset.w) return; o.unlock(); var w = b.dataset.w;
        if (w === 'alt') { end = true; play('tap'); d.remove(); return ok({ g: 'alt' }); }
        if (w === 'undo') { play('tap'); ink.pop(); if (IK.lastChild) IK.lastChild.remove(); put(); } else if (w === 'clear') { play('tap'); clear(); }
        else if (w === 'peek') { play('tap'); peek = true; clear(); watch('よくみてね'); }
        else if (w === 'say') o.say();
        else if (w === 'ok' && ink.length && rd) rd();
        else if (w === 'ok' && ink.length && L) letter();
        else if (w === 'ok' && ink.length) {
          halt(); lift(); end = true; put(); q('[data-w=peek]').disabled = true; if (q('[data-w=alt]')) q('[data-w=alt]').disabled = true; var pk0 = peek, r = Kanji.judge(x.s, ink, o.all), g = peek && !first && (r.g === 'good' || r.g === 'ok') ? 'rough' : r.g;
          d.classList.remove('pk', 'cu'); q('.cz b').textContent = x.k; d.classList.add('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; play(g === 'miss' ? 'lose' : g === 'rough' ? 'put' : 'get'); var w1 = peek && !first && r.g !== 'rough' && g === 'rough' ? 'かけた！' : WORD[g], res = { g: g, raw: r.g, k: x.k, peek: pk0, cue: first ? 0 : cue || 0, z: o.z }; grade(res, r);
          if (r.g === 'miss' || r.g === 'rough' && (first || o.z >= 1)) { note.innerHTML = '<b class="wg">' + w1 + '</b>'; await T.wait(350); if (!d.isConnected || !(await lesson(res, q('.cz b')))) return; if (res.best === 'miss' && res.eff) res.best = 'rough'; res.sec = Math.min(180, T.active - t0); if (o.after) banner(o.after(res.best, res.best === res.g && pk0), WORD[res.best]); await T.wait(o.after ? 1000 : 300); if (!d.isConnected) return; d.remove(); return ok(res); }
          var af = o.after && o.after(g, peek); note.innerHTML = '<b class="wg">' + w1 + '</b>';
          if (af) banner(af, w1);
          await T.wait(g === 'good' || g === 'ok' ? 420 : 250); if (!d.isConnected) return; res.sec = Math.min(180, T.active - t0);
          if (g === 'good' || g === 'ok') { await T.wait(af ? 1000 : 480); d.remove(); return ok(res); }
          await model(Math.min(2400, 200 * x.s.length), true); if (!d.isConnected) return; var n = document.createElement('button'); n.className = 'go'; n.textContent = 'つぎへ'; q('.wk').innerHTML = ''; q('.wk').appendChild(n); n.addEventListener('click', function () { play('tap'); d.remove(); ok(res); });   // ちがった所は お手本を重ねて見てから進む
        }
      });
      put(); document.body.appendChild(d); if (o.say) o.say();
    });
  }
  root.Write = { ask: ask };
})(window);
