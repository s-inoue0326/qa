// モンタマ・ライブ！（ピアノを ひくと、アイドルが おどって 育ち、物語が ひらく）。育ちの計算（画面に触らない）と、場面。決まりは asobu/README.md「モンタマ・ライブ！」
// 残す物は D.idol だけ：on この遊びを開いている／intro はじめの場面を見た／mute トップの曲を消している／now きょうの子／sec 1人ずつの弾いた秒／n 1人ずつの ひらいた話の数／day その子の話が ひらいた日
(function (g) {
  'use strict';
  // 遊べる子（声と物語が ある子だけ）。足す時は、絵・声・話をそろえてからここに1行。画面に人数は書かない（本人 12-30「人数は後で考えましょう」）
  var CO = ['yura', 'sena', 'kurea'], N = { sena: 'セナ', kurea: 'ムギ', yura: 'ユラ', jin: 'ジン', tsukino: 'ツキノ', ema: 'エマ' }, C = { sena: '#f2cf2f', kurea: '#ecd08a', yura: '#f0707c', jin: '#b79ade', tsukino: '#8b93b8', ema: '#b5d81f' };
  // その子と弾いた秒が ここまで来ると、1つ育って話が1つひらく。減らない・期限も連続日数も無い。1人につき1日1話（1度に見終わらず、次も弾きたくなるように）
  var NEED = [20, 80, 160, 260, 380], GIFT = ['新しい おどり', 'ステージ', '新しい おどり', 'ステージの ふく', 'さいごの お話'];
  function ymd(t) { return new Date((t == null ? Date.now() : t) + 9 * 3600000).toISOString().slice(0, 10); }
  function fix(o) {   // こわれた・欠けた記録でも止まらない
    var r = { on: 0, intro: 0, mute: 0, now: CO[1], sec: {}, n: {}, day: {} }, b = function (x) { return x && typeof x === 'object' ? x : {}; }; o = b(o); r.on = o.on ? 1 : 0; r.intro = o.intro ? 1 : 0; r.mute = o.mute ? 1 : 0; if (CO.indexOf(o.now) >= 0) r.now = o.now;
    CO.forEach(function (c) { r.sec[c] = Math.max(0, +b(o.sec)[c] || 0); r.n[c] = Math.max(0, Math.min(NEED.length, Math.floor(+b(o.n)[c] || 0))); if (typeof b(o.day)[c] === 'string') r.day[c] = b(o.day)[c]; }); return r;
  }
  function add(o, sec) { sec = Math.round(sec); if (sec > 0) o.sec[o.now] += sec; }
  function full(o, c) { return o.n[c] < NEED.length && o.sec[c] >= NEED[o.n[c]]; }
  function ready(o, c, d) { return full(o, c) && (Core.FREE || o.day[c] !== d); }   // FREE＝さわれる見本だけ
  function open(o, c, d) { if (!ready(o, c, d)) return false; o.n[c]++; o.day[c] = d; return true; }
  function bar(o, c, more) { var n = o.n[c], a = n ? NEED[n - 1] : 0; return n < NEED.length ? Math.max(0, Math.min(1, (o.sec[c] + (more || 0) - a) / (NEED[n] - a))) : 1; }
  function live(o) { return CO.every(function (c) { return o.n[c] > 0; }); }
  var Core = { CO: CO, NEED: NEED, ymd: ymd, fix: fix, add: add, full: full, ready: ready, open: open, bar: bar, live: live };

  // ---- 場面 ---- c＝{ V, show, D, save, begin, erabu, mine, oya, leave, stop, live, mood }
  function ui(c) {
    var V = c.V, H = g.IdolHanashi, A = new Audio(), T = [], dn = [], U = {}, turn = 0, raf = 0, told = 0, P = 'idol/';
    var MUON = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
    function q(s) { return V.querySelector(s); } function all(s, f) { [].forEach.call(V.querySelectorAll(s), f); } function O() { return c.D().idol; }
    function br(t) { return t.replace(/([。！？、])(?=[^。！？」 ])/g, '$1 ').split(' ').map(function (w) { return '<span>' + w + '</span>'; }).join(' '); }
    function face(id, n) { n--; return '<i class="fc" style="--c:' + C[id] + ';background-image:url(' + P + 'f_' + id + '.webp);background-position:' + n % 3 * 50 + '% ' + (n > 2 ? 100 : 0) + '%"></i>'; }
    function fig(id) { return P + (O().n[id] > 3 ? 's_' : 'k_') + id + '.webp'; }   // 4つ育ったら、ステージの服
    // 声。先に全部読んでから鳴らす（途中の せりふから鳴らすため）。マイクを開く前に、必ず hush で止める
    function get(id) { return U[id] || (U[id] = fetch('koe/' + id + '.mp3').then(function (r) { if (!r.ok) throw id; return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }).catch(function (e) { delete U[id]; throw e; })); }
    function pre(l) { l.forEach(function (id) { get(id).catch(function () {}); }); }
    // トップの曲（端末だけに届いた歌。js/uta.js の Uta。届いていない端末では何も出さない）。iPad は音量を変えられないので、WebAudio の gain で小さくする。題の画面だけで鳴らし、hush で必ず止まる
    var B = null, GN = null, AC = null, uta = null, burl = '', woke = false, onTop = false;
    if (g.Uta) Uta.get().then(function (u) { if (!u || !u.blob) return; uta = u; if (onTop) home(); }, function () {});
    // 歌なしの曲。hajimari＝スタートの後・えらぶ・育つ・一覧、gemuchuu＝話を聞く間。[くり返しの始め, 終わり, 大きさ]。声が出ている間はもっと小さく。弾く画面・ライブの前に、hush で必ず止まる
    var M = null, mbuf = null, mname = '', TU = { hajimari: [1.90476, 55.2381, 0.11], gemuchuu: [1.93549, 56.12902, 0.11] };
    function lev(v) { if (M && M.g) M.g.gain.setTargetAtTime(v, AC.currentTime, 0.15); }
    A.addEventListener('play', function () { lev(0.042); }); ['pause', 'ended'].forEach(function (e) { A.addEventListener(e, function () { if (M) lev(TU[M.n][2]); }); });
    function tune(n) {
      n = n || M && M.n || mname || 'hajimari'; if (!AC || O().mute || document.hidden || c.stop()) return; AC.resume().catch(function () {}); if (M && M.n === n) return; untune(); var me = M = { n: n }, L = TU[n];
      if (!mbuf || mname !== n) { mname = n; mbuf = fetch('../bgm/idol_' + n + '.mp3').then(function (x) { if (!x.ok) throw 0; return x.arrayBuffer(); }).then(function (b) { return new Promise(function (y, z) { AC.decodeAudioData(b, y, z); }); }).catch(function () { if (mname === n) mbuf = null; }); }   // 開いた曲は大きいので、持つのは1つだけ
      mbuf.then(function (b) { if (M !== me) return; if (!b) { M = null; return; } var t = AC.currentTime; me.g = AC.createGain(); me.g.gain.setValueAtTime(0.0001, t); me.g.gain.linearRampToValueAtTime(A.paused ? L[2] : 0.042, t + 0.4); me.s = AC.createBufferSource(); me.s.buffer = b; me.s.loop = true; me.s.loopStart = L[0]; me.s.loopEnd = L[1]; me.s.connect(me.g); me.g.connect(AC.destination); me.s.start(); });
    }
    function untune() { var m = M; M = null; if (m && m.s) { m.s.stop(); m.g.disconnect(); } }
    function wake() {
      woke = true; A.src = MUON; A.play().catch(function () {}); try { if (!AC) AC = new (g.AudioContext || g.webkitAudioContext)(); AC.resume().catch(function () {}); if (uta && !B) { B = new Audio(); B.loop = true; B.src = burl = URL.createObjectURL(uta.blob); GN = AC.createGain(); GN.gain.value = 0.3; AC.createMediaElementSource(B).connect(GN); GN.connect(AC.destination); } } catch (e) { B = null; }
    }
    function bgm() { if (!uta) return tune(); if (!B || O().mute || !onTop || document.hidden || c.stop()) return; AC.resume().catch(function () {}); B.play().catch(function () {}); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (q('#bg')) { onTop = true; bgm(); } else if (q('#ma') && !q('#ma.hk') && !q('#l')) tune(); });
    function cut() { if (B) B.pause(); onTop = false; turn++; A.onended = A.ontimeupdate = null; A.pause(); }   // 場面がかわる時：声とトップの歌だけ止める
    function hush() { cut(); untune(); if (AC) AC.suspend().catch(function () {}); }   // 全部止める
    function say(id, ok) { cut(); var my = turn; get(id).then(function (u) { if (my !== turn) return; A.src = u; if (ok) ok(); A.play().catch(function () {}); }, function () {}); }
    function clear(k) { T.forEach(clearTimeout); T = []; dn = []; cancelAnimationFrame(raf); raf = 0; if (k) cut(); else hush(); }
    function wait(f, ms) { T.push(setTimeout(f, ms)); }
    var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    // ブロックの子。帯（横に12コマ）を、run() が本当の間だけ進める。待っている時は止まる
    function bl(id, k) { return '<i class="bl" data-b="' + id + '" data-k="' + k + '" style="background-image:url(' + P + 'b_' + id + '_idle.webp);background-size:400% 100%"></i>'; }
    function band(id, k) { return 'url(' + P + 'b_' + id + '_' + k + '.webp)'; }
    function dances(id) { return ['dance_A', 'dance_B', 'dance_C', 'dance_D'].slice(0, 1 + Math.min(3, O().n[id])); }   // 育つたびに、おどりが1つふえる
    function dance(run) {
      all('.bl', function (e) { var L = e.dataset.k === 'all' ? dances(e.dataset.b) : [e.dataset.k]; L.forEach(function (k) { if (k !== 'idle') new Image().src = P + 'b_' + e.dataset.b + '_' + k + '.webp'; }); dn.push({ e: e, id: e.dataset.b, L: L, j: 0, run: run, now: '', t0: 0, f: -1 }); });
      if (!raf) raf = requestAnimationFrame(step);
    }
    function step(t) {
      raf = requestAnimationFrame(step); dn.forEach(function (d) {
        var on = d.L[0] !== 'idle' && (!d.run || d.run(d)), k, i, n = on ? 12 : 4; if (on && d.now && d.now !== 'idle' && t - d.t0 > 4000 && d.L.length > 1) { d.j++; d.now = ''; } k = on ? d.L[d.j % d.L.length] : 'idle';
        if (d.now !== k) { d.now = k; d.t0 = t; d.f = -1; d.e.style.backgroundImage = band(d.id, k); d.e.style.backgroundSize = n + '00% 100%'; } i = on ? Math.floor((t - d.t0) / 1000 * (still ? 2 : 12)) % n : 0; if (i !== d.f) { d.f = i; d.e.style.backgroundPosition = i * 100 / (n - 1) + '% 0'; }
      });
    }
    function draw(cls, h, no, kyoku) {
      clear(1); c.show('<div id="ma" class="' + cls + '"><div class="w">' + (no ? '<div id="ms" aria-hidden="true">' + ['えらぶ', 'ひく', 'そだつ', 'おはなし'].map(function (t, i) { return '<i class="' + (i + 1 < no ? 'd' : i + 1 === no ? 'n' : '') + '">' + t + '</i>'; }).join('') + '</div>' : '') + h + '</div></div>', 'idol'); fit();
      T.push(setInterval(function () { if (c.stop()) hush(); }, 500));   // 夜・親のリモコンが出たら、声も止める
      if (woke) tune(kyoku || 'hajimari');
    }
    function fit() { var b = q('.bx'), a = q('#ma'); if (b && a) a.style.setProperty('--bx', b.offsetHeight + 14 + 'px'); }
    addEventListener('resize', fit);
    function on(s, f) { var e = q(s); if (e) e.onclick = f; }
    function box(id, n, t, btn, more) { return '<div class="bx"><div class="ln">' + face(id, n) + '<p aria-live="polite"><small>' + N[id] + '</small>' + br(t) + '</p></div>' + (btn ? '<button class="go p" id="g">' + btn + '</button>' : '') + (more || '') + '<div class="er card" id="er" role="alert" hidden></div></div>'; }

    // 題。何のゲームかを1枚で。前と同じ仲間（ユニコたち）で弾く方へ、いつでもかわれる
    function home() {
      var o = O(), first = uta && !woke && !O().mute && !(navigator.userActivation && navigator.userActivation.hasBeenActive);   // 曲がある端末で、まだ1回もさわっていない時だけ、先に1回さわってもらう（さわるまで音が鳴らないため）
      draw('stg', '<div class="ttl"><img class="lg" src="' + P + 'logo.webp" alt="モンタマ・ライブ！"><p class="tag"><em>きみの ピアノ</em>で、<br><b>アイドルを</b> <b>デビューさせよう！</b></p><div class="trio">' + CO.map(function (x, i) { return bl(x, ['dance_B', 'dance_D', 'dance_A'][i]); }).join('') + '</div><button class="go p" id="g">' + (first ? '👆 おして スタート' : o.intro ? '🎹 きょうの れんしゅう' : '▶ はじめる') + '</button><div class="ft"' + (first ? ' style="visibility:hidden"' : '') + '>' + (o.intro ? '<button id="rd">📖 おはなし</button>' : '') + '<button id="lv">🦄 ユニコたちと ひく</button><button id="oy">おうちの方へ</button></div>' + (uta ? '<p class="cr">♪ ' + uta.name + '　' + uta.credit + '</p>' : '') + '</div>' + ('<button class="mu" id="bg" aria-label="' + (o.mute ? '曲を ならす' : '曲を けす') + '">' + (o.mute ? '🔇' : '🔊') + '</button>'));
      onTop = true; if (uta) untune(); dance(function () { return !first; }); if (first) { on('#g', function () { wake(); home(); }); on('#bg', function () { O().mute = 1; c.save(); wake(); home(); }); return; }
      if (uta && !B || navigator.userActivation && navigator.userActivation.hasBeenActive && !AC) wake(); bgm(); on('#bg', function () { wake(); o.mute = o.mute ? 0 : 1; c.save(); if (o.mute) { if (B) B.pause(); untune(); } else bgm(); this.textContent = o.mute ? '🔇' : '🔊'; this.setAttribute('aria-label', o.mute ? '曲を ならす' : '曲を けす'); });
      on('#g', function () { wake(); O().intro ? pick() : talk(0); }); on('#rd', function () { wake(); road(); }); on('#lv', function () { clear(); O().on = 0; c.save(); c.leave(); }); on('#oy', function () { clear(); c.oya(); });
      pre(O().intro ? CO.map(function (x) { return 'p_' + x; }) : ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']);
    }
    // はじめの場面（1回だけ）：教室で たのまれる
    function talk(i) {
      var k = 'k' + (i + 1), l = H.DAI[k], end = i === 5; draw('kyo', '<div class="pp">' + CO.map(function (x) { return '<img class="' + (x === l[0] ? 's' : '') + '" src="' + P + 'k_' + x + '.webp" alt="">'; }).join('') + '</div>' + box(l[0], l[1], l[2], end ? 'いいよ！ てつだう' : 'つぎ ▶')); say(k);
      on('#g', function () { if (!end) return talk(i + 1); O().intro = 1; c.save(); pick(); });
    }
    function gauge(id) { var o = O(), n = o.n[id]; return n >= NEED.length ? '<small>おはなし ぜんぶ ひらいたよ</small>' : '<small>' + (full(o, id) ? o.day[id] === ymd() ? 'つづきは また べつの日' : '📖 おはなしが ひらくよ！' : '📖 つぎの おはなしまで') + '</small><s class="gg"><i style="width:' + Math.round(bar(o, id) * 100) + '%"></i></s>'; }
    function pick() {
      rec = null; var F = { sena: 3, kurea: 2, yura: 6 };
      draw('kyo', '<h2 class="q"><b>ほうかご だよ。<br>きょうは だれと おどる？</b></h2><div class="cs">' + CO.map(function (x) { return '<button data-c="' + x + '" style="--c:' + C[x] + '">' + face(x, F[x]) + '<span><b>' + N[x] + '</b>' + gauge(x) + '</span></button>'; }).join('') + '</div><button class="bk" id="b">もどる</button>', 1);
      all('[data-c]', function (b) { b.onclick = function () { O().now = b.dataset.c; c.save(); ready(O(), O().now, ymd()) ? grow() : hello(); }; }); on('#b', home);
    }
    // 弾く前。すきな曲（宿題の曲でもよい）か、おんぷを見て弾くか
    function hello() {
      var id = O().now, k = 'p_' + id, l = H.DAI[k]; pre(['g_' + id, 'm_' + id, id + '_' + Math.min(5, O().n[id] + 1)]);
      draw(O().n[id] > 1 ? 'stg' : 'kyo', '<div class="pp one"><img src="' + fig(id) + '" alt=""><div class="tw"><b>おどる ときは<br>この すがた！</b>' + bl(id, 'idle') + '</div></div>' + box(id, l[1], l[2], '🎹 すきな きょくを ひく', '<button class="go n" id="n">🎵 おんぷを 見て ひく</button><button class="bk" id="b">ほかの 子に する</button>'), 2); dance(); say(k);
      on('#g', function () { hush(); c.begin(this); }); on('#n', function () { hush(); c.notes(this); }); on('#b', pick);
    }
    // 弾いている画面（音の聞き取りは index.html の round。ここは見た目だけ）
    var lit = false, base = 0;
    function stage() {
      var id = O().now; clear(); base = 0;
      return '<div id="ma" class="' + (O().n[id] > 1 ? 'stg' : 'kyo') + ' hk"><div class="w"><div class="pl" id="st">' + bl(id, 'all') + '</div><div class="bx"><div class="now" id="sy" aria-hidden="true"></div><p id="rd" class="rd" role="status"></p><div class="vu" id="vb" aria-hidden="true"><i id="vu"></i><u id="vt"></u></div>' + goal() + '<div id="ak"></div><button class="bk" id="x">おわりに する</button></div></div></div>';
    }
    function goal() { var o = O(), id = o.now; return '<div class="mt"><span id="mm">' + (o.n[id] >= NEED.length ? 'いっしょに おどろう！' : '📖 ' + N[id] + 'の つぎの おはなしまで') + '</span><div><i id="mi" style="width:' + Math.round(bar(o, id) * 100) + '%"></i></div></div>'; }
    function start() { lit = false; dance(function () { return lit; }); fit(); }
    function tick(y, sec) {   // sec＝この回に弾いた秒。いっぱいで、きょう ひらける時だけ、1度だけ本当を返す（もう今日の1話を見た子には「おはなしを 見る」を出さない）
      lit = y; var o = O(), v = bar(o, o.now, sec), e = q('#mi'); if (e) e.style.width = Math.round(v * 100) + '%'; if (v >= 1 && !base && o.n[o.now] < NEED.length) { var can = Core.FREE || o.day[o.now] !== ymd(); base = can ? 1 : 2; if (q('#mm')) q('#mm').textContent = can ? '📖 おはなしが ひらくよ！' : 'つぎの ぶんも たまったよ！'; return can; } return false;
    }
    function mini() { return '<i class="pet2 bm">' + bl(O().now, 'all') + '</i>'; }
    // 弾いた後（秒は index.html が add してある）
    function after(o1) {
      var o = O(), id = o.now; rec = o1; if (ready(o, id, ymd())) return grow(); var done = o.n[id] >= NEED.length, wt = full(o, id);
      draw(o.n[id] > 1 ? 'stg' : 'kyo', '<div class="pl">' + bl(id, 'all') + '</div>' + box(id, 2, done ? 'きみの ピアノで おどるの、大すき！' : wt ? 'もう つぎの ぶんまで たまったよ！ つづきは、べつの 日に ひらくね。' : 'ひいて くれて ありがとう！ もう すこしで おはなしが ひらくよ。', '🎹 もっと ひく', goal() + faces() + '<button class="bk" id="b">おしまい</button>'), 2); dance(); mood();
      on('#g', function () { c.begin(this, 0, 1); }); on('#b', road);
    }
    // 気もち（おしても おさなくてもよい。おうちの方への記録に残る）
    var rec = null; function faces() { return rec ? '<div class="md"><span>どうだった？</span><button data-m="2" aria-label="たのしい">😊</button><button data-m="1" aria-label="ふつう">😐</button><button data-m="0" aria-label="いやだった">😞</button></div>' : ''; }
    function mood() { all('[data-m]', function (e) { e.onclick = function () { rec.mood = +e.dataset.m; c.save(); all('[data-m]', function (b) { b.classList.toggle('on', b === e); }); }; }); }
    // 育った所。前と今を ならべて見せる → 話へ
    function grow() {
      var o = O(), id = o.now, n; if (!open(o, id, ymd())) return hello(); n = o.n[id]; c.save(); var nx = GIFT[n], D4 = ['dance_A', 'dance_B', 'dance_C', 'dance_D'], L = H.DAI['g_' + id], v = n < 4 ? L[2] : n === 4 ? '見て！ ステージの ふくだよ。きみの ピアノの おかげだね。' : 'ここまで きたよ。さいごの おはなし、いっしょに 見よう。';
      function pane(k) { return n === 4 ? '<img class="ff" src="' + P + (k ? 's_' : 'k_') + id + '.webp" alt="">' : bl(id, n === 1 && !k ? 'idle' : D4[Math.min(3, n - 1 + k)]); }
      var a = [['音が なくて<br>おどれない', 'きみの 音で<br>おどれる！'], ['きょうしつで<br>れんしゅう', 'ステージに<br>立てた！'], ['ステージの<br>れんしゅう', '新しい おどりが<br>できた！'], ['いつもの<br>ふく', 'ステージの<br>ふく！'], ['はじめは<br>おどれなかった', 'もう アイドル<br>だね！']][n - 1];
      if (n === 5) pane = function (k) { return k ? bl(id, 'dance_D') : bl(id, 'idle'); };
      draw('kyo', '<div class="gr"><h2>🎉 ' + N[id] + 'が そだった！</h2><div class="two2"><div class="' + (n === 3 || n === 4 ? 'b2' : 'b1') + '">' + pane(0) + '<em>まえ</em><u>' + a[0] + '</u></div><div class="b2">' + pane(1) + '<em>いま</em><u>' + a[1] + '</u></div></div>' + (nx && n < 5 ? '<div class="nx"><img src="' + P + (n > 2 ? 's_' : 'k_') + id + '.webp" alt=""><span><small>つぎに そだつと</small>' + (n === 1 ? 'ステージで おどれるよ' : n === 2 ? 'もう1つ おどりを おぼえるよ' : n === 3 ? 'ステージの 服を きるよ' : 'さいごの おはなしが ひらくよ') + '</span></div>' : '') + '</div>' + box(id, 3, v, '📖 おはなしを 見る', faces()), 3); dance(); mood(); if (n < 4) say('g_' + id); on('#g', function () { story(id, n - 1, function () { next(id, n); }); });
    }
    // 物語。声と いっしょに せりふが進む。おしても進める
    function story(id, no, back) {
      var S = H.STORY[id][no], L = S.l, k = -1, w = [id].concat(L.map(function (l) { return l[1]; }).filter(function (x, i, a) { return x && x !== id && a.indexOf(x) === i; }));
      draw(no > 3 ? 'stg' : 'kyo', '<div class="pp two3">' + w.map(function (x) { return '<img data-p="' + x + '" src="' + (x === id && no === 4 ? fig(x) : P + 'k_' + x + '.webp') + '" alt="">'; }).join('') + '</div><div class="bx"><div class="ln"></div><button class="go" id="g">つぎ ▶</button></div><h3 class="tt">' + (no + 1) + '話　' + S.t + '</h3>', 0, 'gemuchuu');
      function show(i) { if (i === k || !L[i]) return; k = i; var l = L[i], x = l[1]; q('.ln').innerHTML = x ? face(x, l[2]) + '<p><small>' + N[x] + '</small>' + br(l[3]) + '</p>' : '<p style="width:100%;text-align:center">' + br(l[3]) + '</p>'; all('.pp img', function (e) { e.className = !x || e.dataset.p === x ? 's' : ''; }); fit(); }
      show(0); say(id + '_' + (no + 1), function () { A.ontimeupdate = function () { var i = k; while (L[i + 1] && L[i + 1][0] <= A.currentTime + 0.05) i++; show(i); }; A.onended = function () { show(L.length - 1); q('#g').textContent = 'おしまい ▶'; q('#g').className = 'go p'; }; });
      on('#g', function () { var i = k + 1; if (!L[i]) return back(); if (A.ontimeupdate) { A.currentTime = L[i][0] + 0.01; if (A.paused) A.play().catch(function () {}); } show(i); });
    }
    function next(id, n) {   // 次の話の予告で終わる
      var S = H.STORY[id][n]; draw(n > 1 ? 'stg' : 'kyo', '<div class="pp one"><img src="' + fig(id) + '" alt=""></div>' + box(id, 2, n === 1 ? H.DAI['m_' + id][2] : S ? 'またね！ つぎの おはなしは、「' + S.t + '」だよ。' : 'おはなし、ぜんぶ 見て くれて ありがとう！ これからも いっしょに おどろう。', 'つぎへ ▶'), 4, 'gemuchuu'); if (n === 1) say('m_' + id); on('#g', road);
    }
    // ひらいた話と、これから。聞き直せる
    function road() {
      var o = O(), L = live(o); draw('stg', '<div class="road"><h2>ピアノを ひくと、つづきが ひらくよ</h2><ol>' + CO.map(function (id) { return '<li>' + face(id, 2) + '<span><b>' + N[id] + '</b><s class="ep">' + H.STORY[id].map(function (e, i) { return i < o.n[id] ? '<button data-s="' + id + ' ' + i + '" aria-label="' + (i + 1) + '話 ' + e.t + ' を きく">▶' + (i + 1) + '</button>' : '<i class="' + (i === o.n[id] ? 'x' : '') + '">' + (i === o.n[id] ? '？' : '🔒') + '</i>'; }).join('') + '</s></span></li>'; }).join('') + '<li class="lv1' + (L ? ' y' : '') + '"><div class="th">' + CO.map(function (id) { return '<img src="' + fig(id) + '" alt="">'; }).join('') + '</div><span>' + (L ? '<button class="go" id="lv">🎤 ライブを 見る</button>' : '<b>みんなで ライブ</b><small>みんなと 1かいずつ<br>ひくと できるよ</small>') + '</span></li></ol></div><div class="bx"><button class="go" id="g">おしまい</button><p class="vv">声 ' + H.koe + '</p></div>');
      on('#g', home); on('#lv', function () { clear(); c.live(); }); all('[data-s]', function (b) { b.onclick = function () { var x = b.dataset.s.split(' '); story(x[0], +x[1], road); }; });
    }
    // ライブの舞台。音は index.html の live() が鳴らす
    function hall(name) { clear(); return '<div id="ma" class="stg">' + hallin(name) + '</div>'; }
    function hallin(name) { return '<div class="w ttl"><img class="lg" src="' + P + 'logo.webp" alt="モンタマ・ライブ！"><p class="tag tn">♪ ' + name + '</p><div class="trio">' + CO.map(function (x) { return bl(x, 'all'); }).join('') + '</div><button class="go" id="l">もう1かい 見る</button><div class="ft"><button id="e">おしまい</button></div></div>'; }
    // 端末だけに届いた歌（js/uta.js の Uta。無ければ index.html の live() が、弾ける曲で鳴らす）。さわった時に開けた A で鳴らす
    function song(u) { draw('stg', hallin(u.name) + '<p class="cr">' + u.credit + '</p>'); var url = URL.createObjectURL(u.blob), go = function () { hush(); A.src = url; A.play().catch(function () {}); }; go(); dance(function () { return !A.paused; }); on('#l', go); on('#e', function () { hush(); URL.revokeObjectURL(url); road(); }); }
    return { on: function () { return !!(O() && O().on); }, home: home, hello: hello, stage: stage, start: start, tick: tick, mini: mini, goal: goal, after: after, hall: hall, song: song, dance: dance, fit: fit, road: road, clear: clear, hush: hush, full: function () { return base === 1; }, add: function (s) { add(O(), s); } };
  }
  Core.ui = ui; if (typeof module !== 'undefined') module.exports = Core; else g.Idol = Core;
})(typeof window !== 'undefined' ? window : {});
