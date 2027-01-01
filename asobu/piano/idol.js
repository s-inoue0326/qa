// モンタマ・ライブ！（ピアノを ひくと、アイドルが おどって 育ち、物語が ひらく）。育ちの計算（画面に触らない）と、場面。決まりは asobu/README.md「モンタマ・ライブ！」
// 残す物は D.idol だけ：on この遊びを開いている／intro はじめの場面を見た／mute トップの曲を消している／now きょうの子／sec 1人ずつの弾いた秒／n 1人ずつの ひらいた話の数／day その子の話が ひらいた日
(function (g) {
  'use strict';
  // ALL＝えらべる子（お子さんが選んだ9人、本人 12-31「選んだ9人の中から選びたい」）。CO＝声と物語も ある子。話ができたら CO へ足す。RS＝ライブの群舞の絵（idol/r_子_*.webp）が ある子
  var CO = ['yura', 'sena', 'kurea'], ALL = CO.concat(['hibari', 'fuka', 'ruru', 'suzu', 'beni', 'kotori']), RS = ALL, N = { hibari: 'ヒバリ', fuka: 'フウカ', ruru: 'ルル', suzu: 'スズ', beni: 'アヤメ', kotori: 'コトリ',  sena: 'セナ', kurea: 'ムギ', yura: 'ユラ', jin: 'ジン', tsukino: 'ツキノ', ema: 'エマ' }, C = { hibari: '#ee7d20', fuka: '#8a63c9', ruru: '#f2d257', suzu: '#e0482a', beni: '#b8693a', kotori: '#bf2c5f', sena: '#f2cf2f', kurea: '#ecd08a', yura: '#f0707c', jin: '#b79ade', tsukino: '#8b93b8', ema: '#b5d81f' };
  // その子と弾いた秒が ここまで来ると、1つ育って話が1つひらく。減らない・期限も連続日数も無い。1人につき1日1話（1度に見終わらず、次も弾きたくなるように）
  var NEED = [20, 80, 160, 260, 380], GIFT = ['新しい おどり', 'ステージ', '新しい おどり', 'ステージの ふく', 'さいごの お話'];
  function max(c) { return CO.indexOf(c) >= 0 ? NEED.length : 3; }   // 話が まだの子は、おどりが そろう3つまで。後で話ができたら、その分の話は もう ひらいている
  function ymd(t) { return new Date((t == null ? Date.now() : t) + 9 * 3600000).toISOString().slice(0, 10); }
  function fix(o) {   // こわれた・欠けた記録でも止まらない
    var r = { on: 0, intro: 0, mute: 0, now: CO[1], sec: {}, n: {}, day: {} }, b = function (x) { return x && typeof x === 'object' ? x : {}; }; o = b(o); r.on = o.on ? 1 : 0; r.intro = o.intro ? 1 : 0; r.mute = o.mute ? 1 : 0; if (ALL.indexOf(o.now) >= 0) r.now = o.now;
    ALL.forEach(function (c) { r.sec[c] = Math.max(0, +b(o.sec)[c] || 0); r.n[c] = Math.max(0, Math.min(max(c), Math.floor(+b(o.n)[c] || 0))); if (typeof b(o.day)[c] === 'string') r.day[c] = b(o.day)[c]; }); Object.keys(b(o.gt)).forEach(function (k) { var x = Math.floor(+o.gt[k]); if (x > 0 && x < 1e7) (r.gt = r.gt || {})[k] = x; }); if (typeof b(o.gf).d === 'string') r.gf = { d: o.gf.d, n: Math.max(0, +o.gf.n || 0) }; return r;
  }
  function add(o, sec) { sec = Math.round(sec); if (sec > 0) o.sec[o.now] += sec; }
  // 1回ひくごとの ごほうび（本人 2027-01-01「練習が1回終わったごとに、ちょっとした報酬を」）。モンタマの コイン。えらんだ曲の所を さいごまで ひいたら FIN、とちゅうや「すきに ひく」は SEC秒 鳴っていたら MID。1日 PER回まで。あげた合計 gt（モンタマの記録の名前ごと）を、練習の記録といっしょに1回で保存する。モンタマは、自分の記録にある「受け取った合計」との差だけを受け取る（ui.js の pianoCoin）。だから、とちゅうで閉じても、保存に失敗しても、二重にも 無くなりもしない
  var COIN = { FIN: 10, MID: 3, SEC: 20, PER: 5 };
  function gift(o, fin, sec, day, who) { var n = fin ? COIN.FIN : sec >= COIN.SEC ? COIN.MID : 0, d = o.gf && o.gf.d === day ? o.gf : { d: day, n: 0 }; if (!n || d.n >= COIN.PER) return 0; o.gf = { d: day, n: d.n + 1 }; o.gt = Object.assign({}, o.gt); o.gt[who] = (o.gt[who] || 0) + n; return n; }
  function full(o, c) { return o.n[c] < max(c) && o.sec[c] >= NEED[o.n[c]]; }
  function ready(o, c, d) { return full(o, c) && (Core.FREE || o.day[c] !== d); }   // FREE＝さわれる見本だけ
  function open(o, c, d) { if (!ready(o, c, d)) return false; o.n[c]++; o.day[c] = d; return true; }
  function bar(o, c, more) { var n = o.n[c], a = n ? NEED[n - 1] : 0; return n < max(c) ? Math.max(0, Math.min(1, (o.sec[c] + (more || 0) - a) / (NEED[n] - a))) : 1; }
  function did(o) { return ALL.filter(function (c) { return o.n[c] > 0; }); }   // 1つでも 育った子
  function live(o) { return did(o).length > 2; }
  function trio(o, all) { var a = [o.now].concat(did(o).sort(function (x, y) { return o.sec[y] - o.sec[x]; }), CO); return a.filter(function (c, i) { return (all || RS.indexOf(c) >= 0) && a.indexOf(c) === i; }).slice(0, 3); }   // ライブに出る3人。まん中は きょうの子
  var Core = { CO: CO, ALL: ALL, RS: RS, max: max, did: did, trio: trio, NEED: NEED, ymd: ymd, fix: fix, add: add, full: full, ready: ready, open: open, bar: bar, live: live, COIN: COIN, gift: gift };

  // ---- 場面 ---- c＝{ V, show, D, save, begin, erabu, mine, oya, leave, stop, live, mood }
  function ui(c) {
    var V = c.V, H = g.IdolHanashi, A = new Audio(), T = [], dn = [], U = {}, turn = 0, raf = 0, told = 0, P = 'idol/';
    var MUON = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
    function q(s) { return V.querySelector(s); } function all(s, f) { [].forEach.call(V.querySelectorAll(s), f); } function O() { return c.D().idol; }
    function br(t) { return t.replace(/([。！？、])(?=[^。！？」 ])/g, '$1 ').split(' ').map(function (w) { return '<span>' + w + '</span>'; }).join(' '); }
    function face(id, n) { n--; return '<i class="fc" style="--c:' + C[id] + ';background-image:url(' + P + 'f_' + id + '.webp);background-position:' + n % 3 * 50 + '% ' + (n > 2 ? 100 : 0) + '%"></i>'; }
    function fig(id) { return P + (O().n[id] > 3 ? 's_' : 'k_') + id + '.webp'; }   // 4つ育ったら、ステージの服
    // 声。先に全部読んでから鳴らす（途中の せりふから鳴らすため）。マイクを開く前に、必ず hush で止める
    function get(id) { return U[id] || (U[id] = fetch('koe/' + id + '.mp3').then(function (r) { if (!r.ok) throw id; return r.arrayBuffer(); }).then(function (b) { return Oto.file(b, 'koe'); }).catch(function (e) { delete U[id]; throw e; })); }
    function pre(l) { l.forEach(function (id) { get(id).catch(function () {}); }); }
    var AC = null, woke = false;
    // 歌なしの曲。hajimari＝題だけ、gemuchuu＝題から先の全部（本人 12-30）。[くり返しの始め, 終わり]。声が出ている間はもっと小さく、題の画面だけ少し大きく（vol）。iPad は <audio> の音量を変えられないので WebAudio で鳴らす。弾く画面・ライブの前に、hush で必ず止まる
    var M = null, mbuf = null, mname = '', TU = { hajimari: [1.90476, 55.2381], gemuchuu: [1.93549, 56.12902] };
    function vol() { return Oto.v(!A.paused ? 'shita' : q('.ttl') ? 'hajimari' : 'gemuchuu'); }   // 大きさの数は oto.js
    function lev() { if (M && M.g) M.g.gain.setTargetAtTime(vol(), AC.currentTime, 0.15); }
    if (g.Oto) Oto.on(lev);   // リモコンで大きさが変わった時
    ['play', 'pause', 'ended'].forEach(function (e) { A.addEventListener(e, lev); });
    function tune(n) {
      n = n || M && M.n || mname || 'hajimari'; if (!AC || O().mute || document.hidden || c.stop()) return; AC.resume().catch(function () {}); if (M && M.n === n) return lev(); untune(); var me = M = { n: n }, L = TU[n];
      if (!mbuf || mname !== n) { mname = n; mbuf = fetch('../bgm/idol_' + n + '.mp3').then(function (x) { if (!x.ok) throw 0; return x.arrayBuffer(); }).then(function (b) { return new Promise(function (y, z) { AC.decodeAudioData(b, y, z); }); }).catch(function () { if (mname === n) mbuf = null; }); }   // 開いた曲は大きいので、持つのは1つだけ
      mbuf.then(function (b) { if (M !== me) return; if (!b) { M = null; return; } var t = AC.currentTime; me.g = AC.createGain(); me.g.gain.setValueAtTime(0.0001, t); me.g.gain.linearRampToValueAtTime(vol(), t + 0.4); me.s = AC.createBufferSource(); me.s.buffer = b; me.s.loop = true; me.s.loopStart = L[0]; me.s.loopEnd = L[1]; me.s.connect(me.g); me.g.connect(AC.destination); me.s.start(); });
    }
    function untune() { var m = M; M = null; if (m && m.s) { m.s.stop(); m.g.disconnect(); } }
    function wake() {
      woke = true; A.src = MUON; A.play().catch(function () {}); try { if (!AC) AC = new (g.AudioContext || g.webkitAudioContext)(); AC.resume().catch(function () {}); } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (q('#ma') && !q('#ma.hk') && !q('#l')) tune(); });
    function cut() { turn++; A.onended = A.ontimeupdate = null; A.pause(); }   // 場面がかわる時：声だけ止める（曲は続く）
    function hush() { cut(); untune(); if (AC) AC.suspend().catch(function () {}); }   // 全部止める
    function has(id) { return CO.indexOf(id) >= 0; }   // 声と物語が あるか
    function say(id, ok) { cut(); var my = turn; get(id).then(function (u) { if (my !== turn) return; Oto.put(A, u); if (ok) ok(); A.play().catch(function () {}); }, function () {}); }
    function clear(k) { T.forEach(clearTimeout); T = []; dn = []; cancelAnimationFrame(raf); raf = 0; off(); if (k) cut(); else hush(); }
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
      clear(1); c.show('<div id="ma" class="' + cls + '"><div class="w">' + (no ? '<div id="ms" aria-hidden="true">' + ['えらぶ', 'ひく', 'そだつ', 'おはなし'].slice(0, no > 1 && !has(O().now) ? 3 : 4).map(function (t, i) { return '<i class="' + (i + 1 < no ? 'd' : i + 1 === no ? 'n' : '') + '">' + t + '</i>'; }).join('') + '</div>' : '') + h + '</div></div>', 'idol'); fit();
      T.push(setInterval(function () { if (c.stop()) hush(); }, 500));   // 夜・親のリモコンが出たら、声も止める
      if (woke) tune(kyoku || 'gemuchuu');
    }
    function fit() { var b = q('.bx'), a = q('#ma'); if (b && a) a.style.setProperty('--bx', b.offsetHeight + 14 + 'px'); }
    addEventListener('resize', fit);
    function on(s, f) { var e = q(s); if (e) e.onclick = f; }
    function box(id, n, t, btn, more) { return '<div class="bx"><div class="ln">' + face(id, n) + '<p aria-live="polite"><small>' + N[id] + '</small>' + br(t) + '</p></div>' + (btn ? '<button class="go p" id="g">' + btn + '</button>' : '') + (more || '') + '<div class="er card" id="er" role="alert" hidden></div></div>'; }

    // 題。何のゲームかを1枚で。前と同じ仲間（ユニコたち）で弾く方へ、いつでもかわれる
    function home() {
      var o = O(), t, first = !woke && !O().mute && !(navigator.userActivation && navigator.userActivation.hasBeenActive);   // まだ1回もさわっていない時だけ、先に1回さわってもらう（さわるまで音が鳴らないため）
      draw('stg', '<div class="ttl"><img class="lg" src="' + P + 'logo.webp" alt="モンタマ・ライブ！"><p class="tag"><em>きみの ピアノ</em>で、<br><b>アイドルを</b> <b>デビューさせよう！</b></p><div class="trio">' + (t = trio(o, 1), [t[1], t[0], t[2]]).map(function (x, i) { return bl(x, ['dance_B', 'dance_D', 'dance_A'][i]); }).join('') + '</div><button class="go p" id="g">' + (first ? '👆 おして スタート' : o.intro ? '🎹 きょうの れんしゅう' : '▶ はじめる') + '</button>' + (!first && live(o) ? '<button class="go n" id="li">🎤 ライブを 見る</button>' : '') + '<div class="ft"' + (first ? ' style="visibility:hidden"' : '') + '>' + (o.intro ? '<button id="rd">📖 おはなし</button>' : '') + '<button id="lv">🦄 ユニコたちと ひく</button><button id="oy">おうちの方へ</button>' + (c.back ? '<button id="ad" style="visibility:visible">◀ ぼうけんに もどる</button>' : '') + '</div></div>' + ('<button class="mu" id="bg" aria-label="' + (o.mute ? '曲を ならす' : '曲を けす') + '">' + (o.mute ? '🔇' : '🔊') + '</button>'), 0, 'hajimari');
      dance(function () { return !first; }); if (c.back) on('#ad', function () { clear(); c.back(); }); if (first) { on('#g', function () { wake(); home(); }); on('#bg', function () { O().mute = 1; c.save(); wake(); home(); }); return; }
      if (!woke && !O().mute) { wake(); tune('hajimari'); } on('#bg', function () { wake(); o.mute = o.mute ? 0 : 1; c.save(); if (o.mute) untune(); else tune('hajimari'); this.textContent = o.mute ? '🔇' : '🔊'; this.setAttribute('aria-label', o.mute ? '曲を ならす' : '曲を けす'); });
      on('#g', function () { wake(); O().intro ? pick() : talk(0); }); on('#rd', function () { wake(); road(); }); on('#li', function () { wake(); clear(); c.live(); }); on('#lv', function () { clear(); O().on = 0; c.save(); c.leave(); }); on('#oy', function () { clear(); c.oya(); });
      pre(O().intro ? CO.map(function (x) { return 'p_' + x; }) : ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']);
    }
    // はじめの場面（1回だけ）：教室で たのまれる
    function talk(i) {
      var k = 'k' + (i + 1), l = H.DAI[k], end = i === 5; draw('kyo', '<div class="pp">' + CO.map(function (x) { return '<img class="' + (x === l[0] ? 's' : '') + '" src="' + P + 'k_' + x + '.webp" alt="">'; }).join('') + '</div>' + box(l[0], l[1], l[2], end ? 'いいよ！ てつだう' : 'つぎ ▶')); say(k);
      on('#g', function () { if (!end) return talk(i + 1); O().intro = 1; c.save(); pick(); });
    }
    function pick() {
      rec = null; var o = O(), F = { sena: 3, kurea: 2, yura: 6, hibari: 2, fuka: 2, ruru: 3, suzu: 1, beni: 2, kotori: 2 };
      draw('kyo', '<h2 class="q"><b>きょうは だれと おどる？</b></h2><div class="cs nn">' + ALL.map(function (x) { return '<button data-c="' + x + '" style="--c:' + C[x] + '">' + face(x, F[x]) + '<b>' + N[x] + '</b>' + (ready(o, x, ymd()) ? '<em aria-label="そだったよ">🎁</em>' : '') + '</button>'; }).join('') + '</div><button class="bk" id="b">◀ もどる</button>', 1);
      all('[data-c]', function (b) { b.onclick = function () { O().now = b.dataset.c; c.save(); ready(O(), O().now, ymd()) ? grow() : hello(); }; }); on('#b', home);
    }
    // 弾く前。すきな曲（宿題の曲でもよい）か、おんぷを見て弾くか
    function hello() {
      var id = O().now, k = 'p_' + id, l = H.DAI[k] || [id, 2, 'いっしょに おどろう！ きみの ピアノが なると、おどれるよ。']; if (has(id)) pre(['g_' + id, 'm_' + id, id + '_' + Math.min(5, O().n[id] + 1)]);
      draw(O().n[id] > 1 ? 'stg' : 'kyo', '<div class="pp one"><img src="' + fig(id) + '" alt=""><div class="tw"><b>おどる ときは<br>この すがた！</b>' + bl(id, 'idle') + '</div></div>' + box(id, l[1], l[2], '🎵 きょくを えらんで ひく', '<div class="bks"><button class="bk" id="n">🎹 すきに ひく</button><button class="bk" id="b">◀ ほかの 子に する</button></div>'), 2); dance(); if (has(id)) say(k); else cut();
      on('#g', function () { hush(); c.notes(this, 1); }); on('#n', function () { hush(); c.begin(this); }); on('#b', pick);
    }
    // 弾いている画面（音の聞き取りは index.html の round。ここは見た目だけ）
    var lit = false, base = 0;
    function stage() {
      var id = O().now; clear(); base = 0;
      return '<div id="ma" class="' + (O().n[id] > 1 ? 'stg' : 'kyo') + ' hk"><div class="w"><div class="pl" id="st">' + bl(id, 'all') + '</div><div class="bx"><div class="now" id="sy" aria-hidden="true"></div><p id="rd" class="rd" role="status"></p><div class="vu" id="vb" aria-hidden="true"><i id="vu"></i><u id="vt"></u></div>' + goal() + '<div id="ak"></div><button class="bk" id="x">おわりに する</button></div></div></div>';
    }
    function goal() { var o = O(), id = o.now; return '<div class="mt"><span id="mm">' + (o.n[id] >= max(id) ? 'いっしょに おどろう！' : has(id) ? '📖 ' + N[id] + 'の つぎの おはなしまで' : '🎁 ' + N[id] + 'が そだつまで') + '</span><div><i id="mi" style="width:' + Math.round(bar(o, id) * 100) + '%"></i></div></div>'; }
    function start() { lit = false; dance(function () { return lit; }); fit(); }
    function tick(y, sec) {   // sec＝この回に弾いた秒。いっぱいで、きょう ひらける時だけ、1度だけ本当を返す（もう今日の1話を見た子には「おはなしを 見る」を出さない）
      lit = y; var o = O(), v = bar(o, o.now, sec), e = q('#mi'); if (e) e.style.width = Math.round(v * 100) + '%'; if (v >= 1 && !base && o.n[o.now] < max(o.now)) { var can = Core.FREE || o.day[o.now] !== ymd(); base = can ? 1 : 2; if (q('#mm')) q('#mm').textContent = can ? has(o.now) ? '📖 おはなしが ひらくよ！' : '🎁 そだったよ！' : 'つぎの ぶんも たまったよ！'; return can; } return false;
    }
    function lab() { return has(O().now) ? '📖 おはなしを 見る' : '🎁 そだった！ 見る'; }
    function mini() { return '<i class="pet2 bm">' + bl(O().now, 'all') + '</i>'; }
    // 弾く画面が止まった時に1回だけ（index.html の stash）。保存できた時だけ「あげた」と見せる
    function pay1(fin, sec) { var o = O(), a = o.gf, b = o.gt; got = gift(o, fin, sec, ymd(), c.who()); if (got && !c.save()) { got = 0; o.gf = a; o.gt = b; } }
    // 弾いた後・育った後（秒は index.html が add してある）。ここから すぐ、つぎの曲を えらべる
    function after(o1) {
      var o = O(), id = o.now; rec = o1; if (ready(o, id, ymd())) return grow(); var done = o.n[id] >= max(id), S = has(id), wt = full(o, id);
      draw(o.n[id] > 1 ? 'stg' : 'kyo', '<div class="pl">' + bl(id, 'all') + '</div>' + box(id, 2, done ? 'きみの ピアノで おどるの、大すき！' : wt ? S ? 'もう つぎの ぶんまで たまったよ！ つづきは、べつの 日に ひらくね。' : 'もう つぎの ぶんまで たまったよ！ また べつの 日に そだつね。' : S ? 'ひいて くれて ありがとう！ もう すこしで おはなしが ひらくよ。' : 'ひいて くれて ありがとう！ きみの ピアノ、だいすき。', '🎵 きょくを えらんで ひく', pay() + goal() + faces() + '<div class="bks"><button class="bk" id="n">🎹 すきに ひく</button><button class="bk" id="b">おしまい</button></div>'), S ? 2 : 0); dance(); mood();
      on('#g', function () { hush(); c.notes(this, 1); }); on('#n', function () { c.begin(this, 0, 1); }); on('#b', S || live(o) ? road : home);
    }
    // もらった コイン（1回だけ 見せる）
    var got = 0; function pay() { var n = got; got = 0; return n ? '<p class="pay"><img src="../../game/items/coin.webp" alt="コイン"><b>＋' + n + '</b><span>モンタマで つかえるよ</span></p>' : ''; }
    // 気もち（おしても おさなくてもよい。おうちの方への記録に残る）
    var rec = null; function faces() { return rec ? '<div class="md"><span>どうだった？</span><button data-m="2" aria-label="たのしい">😊</button><button data-m="1" aria-label="ふつう">😐</button><button data-m="0" aria-label="いやだった">😞</button></div>' : ''; }
    function mood() { all('[data-m]', function (e) { e.onclick = function () { rec.mood = +e.dataset.m; c.save(); all('[data-m]', function (b) { b.classList.toggle('on', b === e); }); }; }); }
    // 育った所。前と今を ならべて見せる → 話へ
    function grow() {
      var o = O(), id = o.now, n; if (!open(o, id, ymd())) return hello(); n = o.n[id]; c.save(); var nx = GIFT[n], D4 = ['dance_A', 'dance_B', 'dance_C', 'dance_D'], S = has(id), L = H.DAI['g_' + id] || [id, 3, ['おどれた！ きみの ピアノの おかげだよ。', 'ステージに 立てたよ！ きみの ピアノ、よく 聞こえたよ。', '新しい おどり、できたよ！ 見て 見て！'][n - 1]], v = n < 4 ? L[2] : n === 4 ? '見て！ ステージの ふくだよ。きみの ピアノの おかげだね。' : 'ここまで きたよ。さいごの おはなし、いっしょに 見よう。';
      function pane(k) { return n === 4 ? '<img class="ff" src="' + P + (k ? 's_' : 'k_') + id + '.webp" alt="">' : bl(id, n === 1 && !k ? 'idle' : D4[Math.min(3, n - 1 + k)]); }
      var a = [['音が なくて<br>おどれない', 'きみの 音で<br>おどれる！'], ['きょうしつで<br>れんしゅう', 'ステージに<br>立てた！'], ['ステージの<br>れんしゅう', '新しい おどりが<br>できた！'], ['いつもの<br>ふく', 'ステージの<br>ふく！'], ['はじめは<br>おどれなかった', 'もう アイドル<br>だね！']][n - 1];
      if (n === 5) pane = function (k) { return k ? bl(id, 'dance_D') : bl(id, 'idle'); };
      draw('kyo', '<div class="gr"><h2>🎉 ' + N[id] + 'が そだった！</h2><div class="two2"><div class="' + (n === 3 || n === 4 ? 'b2' : 'b1') + '">' + pane(0) + '<em>まえ</em><u>' + a[0] + '</u></div><div class="b2">' + pane(1) + '<em>いま</em><u>' + a[1] + '</u></div></div>' + (nx && n < max(id) ? '<div class="nx"><img src="' + P + (n > 2 ? 's_' : 'k_') + id + '.webp" alt=""><span><small>つぎに そだつと</small>' + (n === 1 ? 'ステージで おどれるよ' : n === 2 ? 'もう1つ おどりを おぼえるよ' : n === 3 ? 'ステージの 服を きるよ' : 'さいごの おはなしが ひらくよ') + '</span></div>' : '') + '</div>' + box(id, 3, v, S ? '📖 おはなしを 見る' : 'つぎへ ▶', pay() + faces()), 3); dance(); mood(); if (!S) cut(); else if (n < 4) say('g_' + id); on('#g', function () { if (!S) return after(null); story(id, n - 1, function () { next(id, n); }); });
    }
    // 物語。声と いっしょに せりふが進む。おしても進める
    function story(id, no, back) {
      var S = H.STORY[id][no], L = S.l, k = -1, w = [id].concat(L.map(function (l) { return l[1]; }).filter(function (x, i, a) { return x && x !== id && a.indexOf(x) === i; }));
      draw(no > 3 ? 'stg' : 'kyo', '<div class="pp two3">' + w.map(function (x) { return '<img data-p="' + x + '" src="' + (x === id && no === 4 ? fig(x) : P + 'k_' + x + '.webp') + '" alt="">'; }).join('') + '</div><div class="bx"><div class="ln"></div><button class="go" id="g">つぎ ▶</button></div><h3 class="tt">' + (no + 1) + '話　' + S.t + '</h3>', 0);
      function show(i) { if (i === k || !L[i]) return; k = i; var l = L[i], x = l[1]; q('.ln').innerHTML = x ? face(x, l[2]) + '<p><small>' + N[x] + '</small>' + br(l[3]) + '</p>' : '<p style="width:100%;text-align:center">' + br(l[3]) + '</p>'; all('.pp img', function (e) { e.className = !x || e.dataset.p === x ? 's' : ''; }); fit(); }
      show(0); say(id + '_' + (no + 1), function () { A.ontimeupdate = function () { var i = k; while (L[i + 1] && L[i + 1][0] <= A.currentTime + 0.05) i++; show(i); }; A.onended = function () { show(L.length - 1); q('#g').textContent = 'おしまい ▶'; q('#g').className = 'go p'; }; });
      on('#g', function () { var i = k + 1; if (!L[i]) return back(); if (A.ontimeupdate) { A.currentTime = L[i][0] + 0.01; if (A.paused) A.play().catch(function () {}); } show(i); });
    }
    function next(id, n) {   // 次の話の予告で終わる
      var S = H.STORY[id][n]; draw(n > 1 ? 'stg' : 'kyo', '<div class="pp one"><img src="' + fig(id) + '" alt=""></div>' + box(id, 2, n === 1 ? H.DAI['m_' + id][2] : S ? 'またね！ つぎの おはなしは、「' + S.t + '」だよ。' : 'おはなし、ぜんぶ 見て くれて ありがとう！ これからも いっしょに おどろう。', '🎵 もう 1かい ひく', '<button class="bk" id="b">おわりに する</button>'), 4); if (n === 1) say('m_' + id); on('#g', hello); on('#b', road);
    }
    // ひらいた話と、これから。聞き直せる
    function road() {
      var o = O(), L = live(o); draw('stg', '<div class="road"><h2>ピアノを ひくと、つづきが ひらくよ</h2><ol>' + CO.map(function (id) { return '<li>' + face(id, 2) + '<span><b>' + N[id] + '</b><s class="ep">' + H.STORY[id].map(function (e, i) { return i < o.n[id] ? '<button data-s="' + id + ' ' + i + '" aria-label="' + (i + 1) + '話 ' + e.t + ' を きく">▶' + (i + 1) + '</button>' : '<i class="' + (i === o.n[id] ? 'x' : '') + '">' + (i === o.n[id] ? '？' : '🔒') + '</i>'; }).join('') + '</s></span></li>'; }).join('') + '<li class="lv1' + (L ? ' y' : '') + '"><div class="th">' + [0, 1, 2].map(function (i) { var id = L ? trio(o)[i] : did(o)[i]; return id ? '<img src="' + fig(id) + '" alt="">' : '<u>？</u>'; }).join('') + '</div><span>' + (L ? '<button class="go" id="lv">🎤 ライブを 見る</button>' : '<b>みんなで ライブ</b><small>3人 そだつと<br>ライブが できるよ</small>') + '</span></li></ol></div><div class="bx"><p class="sn">' + ALL.filter(function (x) { return !has(x); }).map(function (x) { return face(x, 2); }).join('') + '<span>おはなしは<br>じゅんびちゅう</span></p><button class="bk" id="g">◀ もどる</button><p class="vv">声 ' + H.koe + '</p></div>');
      on('#g', home); on('#lv', function () { clear(); c.live(); }); all('[data-s]', function (b) { b.onclick = function () { var x = b.dataset.s.split(' '); story(x[0], +x[1], road); }; });
    }
    // ライブの舞台（群舞は idol_raibu.js）。音は、歌なら song()、無ければ index.html の live() が鳴らす。まん中は きょうの子。おどっている間は 舞台だけを見せ、終わったら #l を出す
    var RB = null; function off() { if (RB) RB.stop(); RB = null; }
    function hall(name) { clear(); return '<div id="ma" class="stg">' + hallin(name) + '</div>'; }
    function hallin(name) { return '<canvas class="rb" id="rb" role="img" aria-label="みんなが ステージで おどっています"></canvas><p class="tag tn">♪ ' + name + '</p><div class="rf"><button class="go" id="l" hidden>もう1かい 見る</button><div class="ft"><button id="e">おしまい</button></div></div>'; }
    // clock＝音の今の位置（秒。止まったら null）。k＝{ sec 歌の長さ, bt 1拍の秒 }
    function odoru(clock, k) {
      off(); var ids = trio(O()), box = q('#ma'); if (!g.Raibu) { q('#l').hidden = false; return; }
      RB = g.Raibu.start({ cv: q('#rb'), ids: ids, dir: P, sec: k.sec, bt: k.bt, clock: clock, play: function () { box.classList.add('on'); q('#l').hidden = true; }, end: function (n) { box.classList.remove('on'); q('#l').hidden = false; if (n) { n.at = Date.now(); c.D().raibu = n; c.save(); } } });
    }
    // 端末だけに届いた歌（js/uta.js の Uta。無ければ index.html の live() が、弾ける曲で鳴らす）。さわった時に開けた A で鳴らす
    function song(u) { draw('stg', hallin(u.name) + '<p class="cr">' + u.credit + '</p>'); var f = null, out = false, lt = 0, go = function () { if (!f) return load(); hush(); lt = 0; Oto.put(A, f); A.play().catch(function () {}); }; function load() { new Response(u.blob).arrayBuffer().then(function (b) { if (out) return; f = Oto.file(b, 'uta'); if (q('.cr') && q('#l') && !document.hidden) go(); }).catch(function (e) { console.error(e); }); } load();   /* 読めなかった時は「もう1かい」で読み直す */ odoru(function () { return A.paused || A.ended ? null : A.seeking || A.readyState < 2 ? lt : lt = A.currentTime; }, { sec: u.sec });   /* 大きさが変わって入れ直す間は、前の所で待つ（初めの場面に もどさない） */ on('#l', go); on('#e', function () { out = true; hush(); road(); Oto.free(f); }); }
    return { on: function () { return !!(O() && O().on); }, home: home, hello: hello, stage: stage, start: start, tick: tick, mini: mini, lab: lab, goal: goal, after: after, hall: hall, song: song, dance: dance, odoru: odoru, off: off, fit: fit, road: road, clear: clear, hush: hush, full: function () { return base === 1; }, add: function (s) { add(O(), s); }, gift: pay1 };
  }
  Core.ui = ui; if (typeof module !== 'undefined') module.exports = Core; else g.Idol = Core;
})(typeof window !== 'undefined' ? window : {});
