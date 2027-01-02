// 漢字を1字 手で書く画面。判定は kanji.js、数字（ダメージなど）は rules.json。ここは「どう書けたか」を返すだけ
// 単語（ひらがな）のときは x の代わりに list: [{ x, first, cue }…]、pic: 絵文字、say: 読み上げ。1文字ずつ書く → { g, list: [{ k, g, order, peek, cue, first }…], sec }
// Write.ask({ x: 漢字（kanji.js の load の1つ）, all: ほかの漢字の線, head: 上の小さい文, aim: 大きい文, cue: 手がかりに見せる画数, rule: [[書けたぐあい, 結果, 色]…], hide: はじめての字でも、お手本を先に見せない（「みる」を押すまで）, after(g, peek): 書いた後の { t, s, c }, T: 時計, play: 音, snd }) → { g: 'good'|'ok'|'rough'|'miss', k, peek: お手本を見たか, cue, sec }。画面が変わって消えたときは返らない
// hint: { one, all }＝その秒数 書き始めなければ、1画目→全部の線を うすく見せる。見せた字は aid（1・2）が付き、g は rough
// 漢字2〜3文字の言葉のときは list に word: { pre, yomi, post } を付ける。文の□に1字ずつ書く
// 書き順（Kanji.jun）：合否・ダメージ・ごほうびには入れない。書けた後に、ちがう所を1つだけ 動く線と矢印で見せ、「もう1かい」か「つぎへ」を選ぶ（1回の出題で1つまで。lesson）。返す order は true 合っていた／false ちがった／無し＝見分けに自信が無い。jl＝書き順を見せた、jr＝見せた後に 合った順で書けた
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
  var WORD = { good: 'きれい！', ok: 'かけた！', rough: 'おしい！', miss: 'もう すこし！' };
  var ROUGH = 11.5;   // 読めるが、形が大きくくずれている（線のずれ。枠＝100）
  // くずれた所（Kanji.look）を1つだけ、直し方で言う。まちがいを責める言葉は使わない
  var WAY = { u: 'うえに', d: 'したに', l: 'ひだりに', r: 'みぎに' };
  function tip(f, n) {
    if (!f) return 'おてほんを よくみて'; var a = 'あおい せん', t = f.t;
    if (t === 'kagami') return 'みぎと ひだりが はんたい。くるっと すると こう！';
    return t === 'small' ? 'もっと おおきく かいてみよう' : t === 'less' ? f.i < 0 ? 'せんを 1つずつ わけて かこう' : a + 'も かこう' : t === 'more' ? 'せんは ぜんぶで ' + n + 'ほん だよ' : t === 'short' ? a + 'を もっと ながく' : t === 'long' ? a + 'を すこし みじかく' : t === 'pos' ? a + 'を もうすこし ' + WAY[f.d] : t === 'order' ? 'かく じゅんばんを よくみて' : a + 'の ' + (t === 'tilt' ? 'むき' : 'まがりかた') + 'を よくみて';
  }
  function ask(o) {
    return new Promise(function (ok) {
      var AL = o.list, L = AL && AL.filter(function (v) { return !v.given; }), BX = AL && '<span class="bx">' + AL.map(function (v) { return v.given ? '<b class="gv">' + v.x.k + '</b>' : '<b></b>'; }).join('') + '</span>', began = false, KJ = L && o.word, li = 0, done = [], x = o.x = L ? L[0].x : o.x, TR = !!o.trace, F0 = !!(L ? L[0].first : o.first), first = !TR && F0, cue = TR ? x.s.length : L ? L[0].cue : o.cue, HID = !!o.hide && !TR, T = o.T, play = o.play, t0 = T.active, ink = [], cur = {}, pen = false, peek = !!first && !HID, aid = 0, idle = T.active, end = false, re = null, rf = null, jl = 0, jgo = null, ex = 0, d = document.createElement('div');
      d.className = 'ov mid wr' + (KJ ? ' kj' : L ? ' kn' : '') + (o.big ? ' bg' : ''); d.innerHTML = '<div class="panel wp"><div class="wq"><div class="wh">' + o.head + '</div>' + (o.aim ? '<div class="wa">' + o.aim + '</div>' : '') + '<svg class="mhn" viewBox="0 0 109 109"></svg><div class="ws">' + (KJ ? esc(KJ.pre) + '<span class="nw"><span class="cz"><i>' + esc(KJ.yomi) + '</i>' + BX + '</span></span>' + esc(KJ.post) : L ? '<span class="em">' + o.pic + '</span>' + (o.say ? '<button data-w="say">きく</button>' : '') + BX : esc(x.pre) + '<span class="nw"><span class="cz"><i>' + esc(x.yomi) + '</i><b></b></span>' + esc(x.post.match(/^[^ ]{0,4}/)[0]) + '</span>' + esc(x.post.replace(/^[^ ]{0,4}/, ''))) + '</div><div class="wn"></div>' + (o.rule ? '<div class="wlh">うける ダメージ</div><div class="wl">' + o.rule.map(function (r) { return '<span class="' + r[2] + '">' + r[0] + '<b>' + r[1] + '</b></span>'; }).join('') + '</div>' : '') + '</div>' +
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
        e.preventDefault(); if (end) return; began = true; if (e.pointerType === 'pen') { if (!pen) lift(); pen = Date.now(); } else if (pen && Date.now() - pen < 5000 && e.pointerType === 'touch') return;   // ペンで書いている間は、画面についた手を無視する
        if (e.isPrimary) Object.keys(cur).forEach(function (k) { if (cur[k].k === e.pointerType) stop(k); });   // 1本目の指が来た＝前の指は、もう全部はなれている。「はなした」が届かなかった線を しまう
        halt(); try { pad.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e), c = cur[e.pointerId] = { l: [p], k: e.pointerType, p: svg('path', { d: path([p]) }) }; IK.appendChild(c.p);
      });
      pad.addEventListener('pointermove', function (e) {
        var u = cur[e.pointerId]; if (!u) return; e.preventDefault(); if (u.k === 'pen') pen = Date.now(); (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (c) { var p = at(c), z = u.l[u.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 0.8) u.l.push(p); }); u.p.setAttribute('d', path(u.l));
        if (!u.big && span(u) > 10) { u.big = 1; Object.keys(cur).forEach(function (k) { var c = cur[k]; if (c !== u && span(c) < 5) { c.palm = 1; c.p.style.display = 'none'; } }); }   // 1本が動いている間、じっとしている物は手のひら
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { pad.addEventListener(k, function (e) { stop(e.pointerId); }); });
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
        seen(); var me = ++run; TP.innerHTML = NB.innerHTML = ''; for (var i = 0; i < x.s.length; i++) { var p = svg('path', { d: path(x.s[i]) }); TP.appendChild(p); if (num) number(i); if (T.still) continue; var L = p.getTotalLength(); p.style.strokeDasharray = L + 1; await T.anim(p, [{ strokeDashoffset: L + 1 }, { strokeDashoffset: 0 }], Math.max(90, ms / x.s.length)); if (!d.isConnected || me !== run) return; p.style.strokeDasharray = ''; }
      }
      // 動きを見せて、終わったら（か、書き始めたら）枠を空にし、小さい止まったお手本を横に残す
      var show = false;
      async function watch(t) { show = true; seen(); d.classList.remove('cu'); d.classList.add('pk'); note.textContent = t; var me = run + 1; await T.wait(50); if (!d.isConnected || !show) return; await model(Math.min(4500, 420 * x.s.length)); if (me !== run || !show) return; await T.wait(T.still ? 900 : 350); if (d.isConnected && me === run) halt(); }
      function halt() { if (!show) return; show = false; run++; TP.innerHTML = ''; if (TR || re) return open(); note.textContent = 'まねて かこう'; }   // なぞり書きの時は、「みる」の後も うすい線にもどす
      function open() {
        q('.mhn').innerHTML = x.s.map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); if (L) d.querySelectorAll('.bx b:not(.gv)').forEach(function (e, i) { e.classList.toggle('on', i === li); });
        if (first && HID) note.textContent = 'かいて みよう。「みる」も OK';
        else if (first) watch(o.again ? 'よくみてね' : 'はじめて！ よくみてね');
        else if (cue) { seen(); d.classList.add('cu'); TP.innerHTML = x.s.slice(0, cue).map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); note.textContent = TR || re ? 'うすい せんを なぞろう' : 'うすい せんを てがかりに かこう'; }
        else note.textContent = L && !KJ ? 'え を みて かこう' : 'おもいだして かこう';
      }
      open();
      // 外れた字は、その1字だけ うすい線をなぞって1回直す（?v=68〜）。直せたら（字の線を半分より多く書けば）「かけた」で先へ進む。re＝1回目の線。記録は「お手本を見て書けた」にし、外れたことは miss に残す
      function kana() { return /^[ぁ-んァ-ヶ]$/.test(x.k); }
      function mir() { return kana() && Kanji.kagami(x.s, ink); }
      function miru() { return mir() ? { t: 'kagami', i: -1 } : Kanji.look(x.s, ink); }
      function han() { var r = Kanji.judge(x.s, ink, x.all || o.all); return !TR && r.g !== 'miss' && mir() ? Object.assign({}, r, { g: 'miss' }) : r; }   // き・さ のように、反対でも形が似ている字もある
      async function again() {
        var f = miru(), t = tip(f, x.s.length), a = f && f.i >= 0 ? f.i : -1; re = Kanji.pack(ink); rf = f; seen(); d.classList.remove('pk', 'cu'); TP.innerHTML = NB.innerHTML = ''; d.classList.add('ls'); play('put'); note.innerHTML = '<b class="wtp">' + t + '</b>'; if (o.tell) o.tell(t); if (a >= 0) IK.appendChild(svg('path', { d: path(Kanji.even(x.s[a], 12)), 'class': 'hb' })); if (f && f.t === 'kagami') await kuru(); await T.wait(T.still ? 1500 : 1100); if (!d.isConnected) return; IK.innerHTML = ''; await model(Math.min(2400, 480 * x.s.length), true); if (!d.isConnected) return; if (a >= 0 && TP.children[a]) TP.children[a].classList.add('hi'); await T.wait(T.still ? 1200 : 700); if (!d.isConnected) return; d.classList.remove('ls');
        NB.innerHTML = ''; first = false; cue = x.s.length; end = false; clear(); if (q('[data-w=alt]')) q('[data-w=alt]').disabled = false; q('[data-w=peek]').disabled = false; open();
      }
      // 反対に書いた字を、その字のまま くるっと裏返して見せる
      async function kuru() { await T.wait(T.still ? 900 : 700); if (!d.isConnected) return; IK.style.transformBox = 'view-box'; IK.style.transformOrigin = '50% 50%'; if (!T.still) await T.anim(IK, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }], 900); if (!d.isConnected) return; IK.style.transform = 'scaleX(-1)'; await T.wait(900); IK.style.transform = ''; if (d.isConnected) IK.innerHTML = ''; }
      // 記録用：raw＝形だけの結果（合格でも大きくくずれていれば rough）、f＝くずれた所（苦手な字を見つけるため。画面には出さない）
      function mark(r) { var raw = re ? 'miss' : r.g === 'ok' && r.d > ROUGH ? 'rough' : r.g, f = re ? rf : raw === 'miss' || raw === 'rough' ? miru() : null; return { raw: raw, f: f || undefined }; }
      // 書き順を見る。なぞって直した字（re）は、番号つきのお手本を見た後なので、見ない
      function jun(g) { return g === 'miss' || re ? null : Kanji.jun(x.s, ink, x.k); }
      function mark2(v) { return v ? { order: v.ok } : {}; }
      var STAR = '<span class="wst"><i>✓</i>かきじゅん</span>';
      // ちがう所を1つだけ見せる。先に書く線は濃く、その線は動く矢印で くり返し、あとの線は うすく。v＝Kanji.jun の返事、it＝記録に入れる物
      function lesson(v, it) {
        it.jl = 1; spots = re = null; var t1 = T.active, i = v.i, me = ++run;
        return new Promise(function (out) {
          var bz = q('.wz'); if (bz) bz.remove(); d.classList.remove('pk', 'cu', 'dn', 'jr'); d.classList.add('jn'); IK.innerHTML = NB.innerHTML = '';
          TP.innerHTML = x.s.map(function (l, k) { return '<path class="' + (k < i ? 'j0' : 'j2') + '" d="' + path(l) + '"/>'; }).join(''); note.innerHTML = '<b class="wtp">' + (v.t === 'dir' ? 'こっちから かこう' : i ? 'つぎは この せん' : 'さいしょは この せん') + '</b>';
          for (var k = 0; k <= i; k++) number(k); NB.lastChild.classList.add('jb'); var a = x.s[i][0], p = svg('path', { d: path(x.s[i]), 'class': 'j1' }), dot = svg('circle', { cx: a[0], cy: a[1], r: 4.5, 'class': 'j3' }), ya = svg('path', { d: 'M-3 -8L9 0L-3 8Z', 'class': 'j4' }); TP.appendChild(p); TP.appendChild(dot); TP.appendChild(ya);
          var L = p.getTotalLength(), s0 = performance.now(), D = Math.max(700, L * 14), f = function (now) {
            if (!d.isConnected || me !== run) return; var u = T.still ? 1 : Math.min(1, (now - s0) % (D + 900) / D), at = p.getPointAtLength(L * u), b0 = p.getPointAtLength(Math.max(0, L * u - 4)), b1 = u * L < 4 ? p.getPointAtLength(4) : at;
            p.style.strokeDasharray = L * u + ' ' + (L + 9); ya.setAttribute('transform', 'translate(' + at.x + ' ' + at.y + ') rotate(' + Math.atan2(b1.y - b0.y, b1.x - b0.x) * 180 / Math.PI + ')'); if (!T.still) requestAnimationFrame(f);
          }; f(s0);
          var w = document.createElement('div'); w.className = 'wk wj'; w.innerHTML = '<button class="go" data-j="r"><svg viewBox="0 0 24 24"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>もう1かい</button><button data-j="n">つぎへ<svg viewBox="0 0 24 24"><path d="M5 4l12 8-12 8z"/></svg></button>'; q('.wk').after(w);
          var fin = function () { run++; jgo = null; end = true; put(); d.classList.remove('jn', 'jr'); w.remove(); TP.innerHTML = NB.innerHTML = ''; it.ex = T.active - t1; out(); };
          w.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b || !w.isConnected || b.disabled) return; o.unlock(); play('tap'); if (b.dataset.j === 'n') return fin();
            // もう1かい：うすい線と番号を見ながら書く。何を書いても ちがう とは言わず、合った順で書けたら ほめる
            w.remove(); run++; d.classList.remove('jn'); d.classList.add('jr'); note.textContent = 'すうじの じゅんに かこう'; TP.innerHTML = x.s.map(function (l) { return '<path d="' + path(l) + '"/>'; }).join('') + '<circle class="j3" cx="' + a[0] + '" cy="' + a[1] + '" r="4"/>'; NB.innerHTML = ''; x.s.forEach(function (l, k) { number(k); }); NB.children[i].classList.add('jb'); end = false; clear();
            jgo = async function () { jgo = null; lift(); end = true; put(); var z = Kanji.jun(x.s, ink, x.k), good = !!z && z.ok && Kanji.judge(x.s, ink, x.all || o.all).g !== 'miss'; if (good) it.jr = 1; TP.innerHTML = NB.innerHTML = ''; note.innerHTML = '<b class="wg">かけた！</b>' + (good ? STAR : ''); play(good ? 'get' : 'put'); await T.wait(900); if (d.isConnected) fin(); };
          });
        });
      }
      function redo(r) { return re && (r.g !== 'miss' || !r.near && ink.length * 2 > x.s.length && r.like > 0.5); }
      // 単語：1文字書き終わった。形がちがえば、動くお手本を見せてから次の文字へ。書き順だけちがえば lesson
      async function letter() {
        halt(); lift(); end = true; put(); var r = han(); if (r.g === 'miss' && !re && !TR) return again();
        var fx = redo(r), g = fx || r.g !== 'miss' && (peek && !first || helped()) ? 'rough' : r.g, bx = d.querySelectorAll('.bx b:not(.gv)')[li], jv = jun(g), it;
        done.push(it = Object.assign(mark(r), mark2(jv), { k: x.k, kn: x.kn, g: g, peek: !!re || peek && !first, aid: aid || undefined, cue: first ? 0 : cue || 0, first: F0, miss: !!re, ink: re || Kanji.pack(ink), ink2: re ? Kanji.pack(ink) : undefined })); d.classList.remove('pk', 'cu'); d.classList.add('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; bx.textContent = x.k; bx.className = g === 'miss' ? 'ng' : 'ok'; play('put');
        if (g === 'miss') { note.innerHTML = '<b class="wg">こう かくよ</b>'; await T.wait(250); if (!d.isConnected) return; IK.innerHTML = ''; await model(Math.min(2400, 480 * x.s.length), true); if (!d.isConnected) return; await T.wait(T.still ? 1500 : 700); }
        else { note.innerHTML = '<b class="wg">' + WORD[g === 'rough' ? 'ok' : g] + '</b>' + (jv && jv.ok && x.s.length > 1 ? STAR : ''); await T.wait(380); }
        if (!d.isConnected) return; if (jv && !jv.ok && !jl) jl = { v: jv, x: x, it: it };
        if (++li < L.length) { d.classList.remove('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; re = null; x = o.x = L[li].x; F0 = !!L[li].first; first = !TR && F0; cue = TR ? x.s.length : L[li].cue; peek = !!first && !HID; aid = 0; began = false; idle = T.active; spots = null; end = false; clear(); return open(); }
        if (KJ) { L.forEach(function (v, i) { d.querySelectorAll('.bx b:not(.gv)')[i].classList.remove('on'); }); }
        var ms = done.filter(function (v) { return v.g === 'miss'; }).length, ro = done.filter(function (v) { return v.g === 'rough'; }).length, all = (KJ ? ms * 3 >= L.length * 2 : ms * 2 >= L.length) ? 'miss' : ms || ro ? 'rough' : done.every(function (v) { return v.g === 'good'; }) ? 'good' : 'ok';
        play(all === 'miss' || all === 'rough' ? 'put' : 'get'); if (o.after) banner(o.after(all), WORD[all === 'rough' && !ms ? 'ok' : all]); var sc = Math.min(180, T.active - t0); await T.wait(1200); if (!d.isConnected) return;
        if (jl && all !== 'miss') { x = o.x = jl.x; await lesson(jl.v, jl.it); }   // 言葉は、ぜんぶ書き終わってから見せる（とちゅうで見せると、あとの字のお手本になる）
        d.remove(); ok({ g: all, list: done, sec: sc, ex: jl && jl.it.ex || 0 });
      }
      function banner(af, w1) { var bn = document.createElement('div'); bn.className = 'wz ' + af.c; bn.innerHTML = '<small>' + w1 + '</small><b>' + af.t + '</b><span>' + af.s + '</span>'; q('.wq').appendChild(bn); T.anim(bn, [{ transform: 'scale(.6)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 260); }
      // 書き出せない時の下書き（本人 2026-12-29）：hint.one 秒 何も書かなければ1画目、hint.all 秒で全部の線を うすく見せる。書き始めたら数えない。見せた字は「ざつ」の段で、マスターの回数に入れない（aid）
      function aidOn() {
        if (!o.hint) return; var t = setInterval(function () {
          if (!d.isConnected) return clearInterval(t); if (began || end || show || jgo || TR || re || peek || ink.length || Object.keys(cur).length || aid > 1) { idle = T.active; return; }
          if (T.active - idle < (aid ? o.hint.all - o.hint.one : o.hint.one)) return; aid++; seen(); idle = T.active; d.classList.add('cu'); TP.innerHTML = x.s.slice(0, aid > 1 ? x.s.length : Math.max(1, cue || 0)).map(function (l) { return '<path d="' + path(l) + '"/>'; }).join(''); note.textContent = aid > 1 ? 'うすい せんを なぞって みよう' : 'さいしょの せんは ここだよ'; play('tap');
        }, 200);
      }
      function seen() { if (o.saw) o.saw(x.k); }   // 字の形を見せた。「よける」や途中でやめた時も残るように、見せた時に知らせる
      function helped() { return aid || !first && !TR && !re && cue; }   // 下書き・手がかりを見て書いた。単語は、1字でも見たら ぜんぶ「ヒント」のダメージ
      function clear() { cur = {}; ink = []; IK.innerHTML = ''; put(); }
      d.addEventListener('click', async function (e) {
        var b = e.target.closest('button'); if (!b || end) return; o.unlock(); var w = b.dataset.w;
        if (w === 'alt') { end = true; play('tap'); d.remove(); return ok({ g: 'alt' }); }
        if (w === 'undo') { play('tap'); ink.pop(); if (IK.lastChild) IK.lastChild.remove(); put(); } else if (w === 'clear') { play('tap'); clear(); }
        else if (w === 'peek') { play('tap'); peek = true; clear(); watch('よくみてね'); }
        else if (w === 'say') o.say();
        else if (w === 'ok' && ink.length && jgo) jgo();
        else if (w === 'ok' && ink.length && L) letter();
        else if (w === 'ok' && ink.length) {
          halt(); lift(); end = true; put(); q('[data-w=peek]').disabled = true; if (q('[data-w=alt]')) q('[data-w=alt]').disabled = true; var r = han(); if (r.g === 'miss' && !re && !TR) return again(); var g = redo(r) || (peek && !first || helped()) && r.g !== 'miss' ? 'rough' : r.g;
          d.classList.remove('pk', 'cu'); q('.cz b').textContent = x.k; d.classList.add('dn', 'g-' + g); TP.innerHTML = NB.innerHTML = ''; play(g === 'miss' || g === 'rough' ? 'put' : 'get'); var w1 = g === 'rough' ? 'かけた！' : WORD[g], af = o.after && o.after(g, peek || !!re), jv = jun(g); note.innerHTML = '<b class="wg">' + w1 + '</b>' + (jv && jv.ok && x.s.length > 1 ? STAR : '');
          if (af) banner(af, w1);
          await T.wait(g === 'good' || g === 'ok' ? 420 : 250); if (!d.isConnected) return; var res = Object.assign(mark(r), mark2(jv), { g: g, k: x.k, peek: peek || !!re, aid: aid || undefined, miss: !!re, ink: re || Kanji.pack(ink), ink2: re ? Kanji.pack(ink) : undefined, cue: first ? 0 : cue || 0, sec: Math.min(180, T.active - t0) });
          if (g !== 'miss') { await T.wait(af ? 1000 : 480); if (jv && !jv.ok && d.isConnected) await lesson(jv, res); d.remove(); return ok(res); }
          await model(Math.min(2400, 200 * x.s.length), true); if (!d.isConnected) return; var n = document.createElement('button'); n.className = 'go'; n.textContent = 'つぎへ'; q('.wk').innerHTML = ''; q('.wk').appendChild(n); n.addEventListener('click', function () { play('tap'); d.remove(); ok(res); });   // ちがった所は お手本を重ねて見てから進む
        }
      });
      put(); document.body.appendChild(d); aidOn(); if (o.say) o.say();
    });
  }
  root.Write = { ask: ask };
})(window);
