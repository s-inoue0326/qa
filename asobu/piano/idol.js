// モンタマ・ライブ！（ピアノを ひくと、アイドルが おどって 育ち、物語が ひらく）。育ちの計算（画面に触らない）と、場面。決まりは asobu/README.md「モンタマ・ライブ！」
// 残す物は D.idol だけ：on この遊びを開いている／intro はじめの場面を見た／mute トップの曲を消している／now きょうの子／sec 1人ずつの弾いた秒／n 1人ずつの ひらいた話の数／day その子の話が ひらいた日／p 1人ずつの 3つの力［うた・ダンス・きらめき］／w まだ どの力に のばすか えらんでいない分／e 今日の分（d 日、s 秒、b おんぷの おまけ、k おんぷで弾いた所）
(function (g) {
  'use strict';
  // 遊べる子（声と物語が ある子だけ）。足す時は、絵・声・話をそろえてからここに1行。画面に人数は書かない（本人 12-30「人数は後で考えましょう」）
  var CO = ['yura', 'sena', 'kurea'], N = { hibari: 'ヒバリ', fuka: 'フウカ', ruru: 'ルル', suzu: 'スズ', beni: 'アヤメ', kotori: 'コトリ', sena: 'セナ', kurea: 'ムギ', yura: 'ユラ', jin: 'ジン', tsukino: 'ツキノ', ema: 'エマ' }, C = { hibari: '#ee7d20', fuka: '#8a63c9', ruru: '#f2d257', suzu: '#e0482a', beni: '#b8693a', kotori: '#bf2c5f', sena: '#f2cf2f', kurea: '#ecd08a', yura: '#f0707c', mire: '#8fa4d8', jin: '#b79ade', tsukino: '#8b93b8', ema: '#b5d81f' };
  // 育ち（本人 12-31「練習するたびに レベルや ステータスが 数字で 上がる、育てる楽しみを」）。弾くと、3つの力が必ず上がり、いちばん のばす力は子どもが選ぶ。力の合計で レベルが上がる。下がらない・休んでも減らない。合っていたか・上手さは使わない
  var PW = [['🎤', 'うた'], ['👟', 'ダンス'], ['✨', 'きらめき']], BASE = { yura: [12, 8, 10], sena: [8, 12, 10], kurea: [9, 9, 12] };
  // レベルが GL に なると、話が1つひらき、おどりや ステージが ふえる（1人につき1日1話）。その後は、EL で 新しい ふりを おぼえる（絵が ある子だけ）
  var GL = [2, 4, 6, 8, 10], EL = [12, 14, 16, 18], EX = { sena: ['dance_E', 'dance_F', 'dance_G', 'dance_H'] }, EN = ['ひらく', 'ステップ', 'ターン', 'のびる'];
  // 新しい ふりの絵は、同じ形のコマを1枚にまとめてある。24コマの、何枚目を出すか
  var NM = { dance_E: [0,1,2,3,4,5,5,6,7,8,9,10,10,11,12,13,14,15,15,16,17,18,19,0], dance_F: [0,1,2,3,4,5,5,6,7,8,9,10,10,11,12,13,14,15,15,16,17,18,19,0], dance_G: [0,1,2,3,4,5,5,6,7,8,9,10,10,11,12,13,14,0,0,0,0,0,0,0], dance_H: [0,1,2,3,4,5,5,5,5,5,5,5,5,6,7,8,9,10,11,12,13,0,0,0] };
  function sum(a) { return a[0] + a[1] + a[2]; }
  function cum(L) { var n = L - 1; return 4 * n + 3 * n * (n - 1) / 2; }   // そのレベルまでに要る、のびた力の合計
  function lvOf(x) { var L = 1; while (cum(L + 1) <= x) L++; return L; }
  function lv(o, c) { return lvOf(sum(o.p[c]) - sum(BASE[c])); }
  function frac(o, c) { var x = sum(o.p[c]) - sum(BASE[c]), L = lvOf(x); return (x - cum(L)) / (cum(L + 1) - cum(L)); }
  // 1日に弾いた秒 → のびる分。はじめの1分が いちばん のびて（10）、後は ゆっくり（5分で18、その後は100秒で1）。鳴らし続けるだけで上がり続けないように
  function curve(s) { return s < 60 ? s / 6 : s < 300 ? 10 + (s - 60) / 30 : 18 + (s - 300) / 100; }
  function ymd(t) { return new Date((t == null ? Date.now() : t) + 9 * 3600000).toISOString().slice(0, 10); }
  function fix(o) {   // こわれた・欠けた記録でも止まらない
    var r = { on: 0, intro: 0, mute: 0, now: CO[1], sec: {}, n: {}, day: {}, p: {}, w: {}, e: { d: '', s: 0, b: 0, k: [] } }, b = function (x) { return x && typeof x === 'object' ? x : {}; }; o = b(o); r.on = o.on ? 1 : 0; r.intro = o.intro ? 1 : 0; r.mute = o.mute ? 1 : 0; if (CO.indexOf(o.now) >= 0) r.now = o.now;
    CO.forEach(function (c) { r.sec[c] = Math.max(0, +b(o.sec)[c] || 0); r.n[c] = Math.max(0, Math.min(GL.length, Math.floor(+b(o.n)[c] || 0))); r.w[c] = Math.max(0, Math.round(+b(o.w)[c] || 0)); if (typeof b(o.day)[c] === 'string') r.day[c] = b(o.day)[c];
      var q = b(o.p)[c], B = BASE[c]; if (Array.isArray(q) && q.length === 3 && q.every(function (v, i) { return v >= B[i] && v < 1e6; })) r.p[c] = q.map(Math.round);
      else { var x = Math.max(r.n[c] ? cum(GL[r.n[c] - 1]) : 0, Math.round(r.sec[c] / 3)); r.p[c] = B.map(function (v, i) { return v + Math.floor((x + 2 - i) / 3); }); } });   // 力の数字ができる前に弾いた分は、3つに分けて引きつぐ
    var e = b(o.e); if (typeof e.d === 'string') r.e = { d: e.d, s: Math.max(0, +e.s || 0), b: Math.max(0, +e.b || 0), k: Array.isArray(e.k) ? e.k.slice(-20) : [] }; if (o.fk) r.fk = o.fk; ['aim', 'met', 'aimx'].forEach(function (k) { if (o[k] !== undefined) r[k] = o[k]; }); if (+o.yen > 0) r.yen = Math.round(+o.yen); return r;
  }
  function today(o, d) { d = d || ymd(); if (o.e.d !== d) o.e = { d: d, s: 0, b: 0, k: [] }; return o.e; }
  function gain(o, sec, d) { var a = today(o, d).s; sec *= Core.X; return Math.max(sec >= 3 ? 1 : 0, Math.floor(curve(a + sec)) - Math.floor(curve(a))); }   // 短くても必ず1つは のびる
  function add(o, sec, no, d) {   // no＝おんぷで弾いた所の名前。おまけ2、同じ日に同じ所を くり返したら3（1日15まで）
    sec = Math.round(sec); if (!(sec > 0)) return 0; var e = today(o, d), g = gain(o, sec, d), k = 0; if (no && sec * Core.X >= 3) { k = Math.min(15 - e.b, e.k.indexOf(no) < 0 ? 2 : 3); e.b += k; if (e.k.indexOf(no) < 0) e.k.push(no); }
    e.s += sec * Core.X; o.sec[o.now] += sec; o.w[o.now] += g + k; return g + k;
  }
  function grew(o, c, i) { var G = o.w[c], a = o.p[c].slice(); o.p[c] = a.map(function (v, j) { return v + (j === i ? G : Math.ceil(G / 3)); }); o.w[c] = 0; return a; }   // えらんだ力は全部、ほかの2つも3分の1
  function full(o, c) { return o.n[c] < GL.length && lv(o, c) >= GL[o.n[c]]; }
  function ready(o, c, d) { return full(o, c) && (Core.FREE || o.day[c] !== d); }   // FREE＝さわれる見本だけ
  function open(o, c, d) { if (!ready(o, c, d)) return false; o.n[c]++; o.day[c] = d; return true; }
  function live(o) { return CO.every(function (c) { return o.n[c] > 0; }); }
  // つぎの ごほうびは1つだけ見せる。[レベル, 言葉]
  function gift(o, c) {
    var L = lv(o, c), n = o.n[c], a = []; if (full(o, c)) return [0, '📖 つぎの おはなしは、べつの 日に ひらくよ'];
    if (n < GL.length) a.push([GL[n], '📖 おはなし「' + g.IdolHanashi.STORY[c][n].t + '」']); (EX[c] || []).forEach(function (k, i) { if (EL[i] > L) a.push([EL[i], '👟 新しい ふり「' + EN[i] + '」']); });
    if (Core.MISE === 'lv') FK.forEach(function (f) { if (f[2] > L) a.push([f[2], '👗 ' + f[1]]); }); return a.sort(function (x, y) { return x[0] - y[0]; })[0] || null;
  }
  // 服（さわれる見本だけ。Core.MISE＝'lv' レベルで ひらく／'kin' ライブの お金で買う。無い時は、4話目で ステージの服になる）。[絵の頭, 名前, レベル, 円]
  var FK = [['k_', 'いつもの ふく', 1, 0], ['s_', 'こんの ステージふく', 5, 400], ['r_', 'ワインの ステージふく', 7, 700]];
  function fuku(o, c) { o.fk = o.fk || {}; return o.fk[c] = o.fk[c] || { on: 'k_', own: ['k_'] }; }
  function has(o, c, f) { return Core.MISE === 'lv' ? lv(o, c) >= f[2] : fuku(o, c).own.indexOf(f[0]) >= 0; }
  // これから会える子（さわれる見本だけ。Core.MEM＝'kao' 顔が見える／'kage' 影だけ）。会いたい子を1人えらび、だれとでも弾いて のびた力が AIMX たまると、会いに来る。えらび直しても へらない
  var NEW = ['ruru', 'beni', 'hibari', 'fuka', 'suzu', 'kotori'], AIMX = 60;
  function xp(o) { return CO.reduce(function (a, c) { return a + sum(o.p[c]) - sum(BASE[c]); }, 0); }
  function near(o) { return o.aim ? Math.min(1, (xp(o) - (o.aimx || 0)) / AIMX) : 0; }
  var Core = { X: 1, CO: CO, GL: GL, BASE: BASE, ymd: ymd, fix: fix, add: add, gain: gain, grew: grew, lv: lv, cum: cum, full: full, ready: ready, open: open, live: live };

  // ---- 場面 ---- c＝{ V, show, D, save, begin, erabu, mine, oya, leave, stop, live, mood }
  function ui(c) {
    var V = c.V, H = g.IdolHanashi, A = new Audio(), T = [], dn = [], U = {}, turn = 0, raf = 0, told = 0, P = 'idol/';
    var MUON = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
    function q(s) { return V.querySelector(s); } function all(s, f) { [].forEach.call(V.querySelectorAll(s), f); } function O() { return c.D().idol; }
    function br(t) { return t.replace(/([。！？、])(?=[^。！？」 ])/g, '$1 ').split(' ').map(function (w) { return '<span>' + w + '</span>'; }).join(' '); }
    function face(id, n) { n--; return '<i class="fc" style="--c:' + C[id] + ';background-image:url(' + P + 'f_' + id + '.webp);background-position:' + n % 3 * 50 + '% ' + (n > 2 ? 100 : 0) + '%"></i>'; }
    function fig(id) { if (Core.MISE) return P + fuku(O(), id).on + id + '.webp'; return P + (O().n[id] > 3 ? 's_' : 'k_') + id + '.webp'; }   // 4つ育ったら、ステージの服
    // 声。先に全部読んでから鳴らす（途中の せりふから鳴らすため）。マイクを開く前に、必ず hush で止める
    function get(id) { return U[id] || (U[id] = fetch('koe/' + id + '.mp3').then(function (r) { if (!r.ok) throw id; return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }).catch(function (e) { delete U[id]; throw e; })); }
    function pre(l) { l.forEach(function (id) { get(id).catch(function () {}); }); }
    var AC = null, woke = false;
    // 歌なしの曲。hajimari＝題だけ、gemuchuu＝題から先の全部（本人 12-30）。[くり返しの始め, 終わり, 大きさ]。声が出ている間はもっと小さく、題の画面だけ少し大きく（vol）。iPad は <audio> の音量を変えられないので WebAudio で鳴らす。弾く画面・ライブの前に、hush で必ず止まる
    var M = null, mbuf = null, mname = '', TU = { hajimari: [1.90476, 55.2381, 0.11], gemuchuu: [1.93549, 56.12902, 0.11] };
    function vol() { return !A.paused ? 0.042 : q('.ttl') ? 0.2 : TU[M.n][2]; }
    function lev() { if (M && M.g) M.g.gain.setTargetAtTime(vol(), AC.currentTime, 0.15); }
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
    function say(id, ok) { cut(); var my = turn; get(id).then(function (u) { if (my !== turn) return; A.src = u; if (ok) ok(); A.play().catch(function () {}); }, function () {}); }
    function clear(k) { T.forEach(clearTimeout); T = []; dn = []; cancelAnimationFrame(raf); raf = 0; if (k) cut(); else hush(); }
    function wait(f, ms) { T.push(setTimeout(f, ms)); }
    var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    // ブロックの子。帯（横に12コマ）を、run() が本当の間だけ進める。待っている時は止まる
    function bl(id, k) { return '<i class="bl" data-b="' + id + '" data-k="' + k + '" style="background-image:url(' + P + 'b_' + id + '_idle.webp);background-size:400% 100%"></i>'; }
    function band(id, k) { return 'url(' + P + 'b_' + id + '_' + k + '.webp)'; }
    function dances(id) { return ['dance_A', 'dance_B', 'dance_C', 'dance_D'].slice(0, 1 + Math.min(3, O().n[id])).concat((EX[id] || []).filter(function (k, i) { return lv(O(), id) >= EL[i]; })); }   // 育つたびに、おどりが1つふえる
    function dance(run) {
      all('.bl', function (e) { var L = e.dataset.k === 'all' ? dances(e.dataset.b) : [e.dataset.k]; L.forEach(function (k) { if (k !== 'idle') new Image().src = P + 'b_' + e.dataset.b + '_' + k + '.webp'; }); dn.push({ e: e, id: e.dataset.b, L: L, j: 0, run: run, now: '', t0: 0, f: -1 }); });
      if (!raf) raf = requestAnimationFrame(step);
    }
    function step(t) {
      raf = requestAnimationFrame(step); dn.forEach(function (d) {
        var on = d.L[0] !== 'idle' && (!d.run || d.run(d)), k, i, m, n; if (on && d.now && d.now !== 'idle' && t - d.t0 > 4000 && d.L.length > 1) { d.j++; d.now = ''; } k = on ? d.L[d.j % d.L.length] : 'idle'; m = NM[k]; n = m ? Math.max.apply(0, m) + 1 : on ? 12 : 4;
        if (d.now !== k) { d.now = k; d.t0 = t; d.f = -1; d.e.style.backgroundImage = band(d.id, k); d.e.style.backgroundSize = n + '00% 100%'; } i = on ? Math.floor((t - d.t0) / 1000 * (still ? 2 : 12)) % (m ? 24 : n) : 0; if (m) i = m[i]; if (i !== d.f) { d.f = i; d.e.style.backgroundPosition = i * 100 / (n - 1) + '% 0'; }
      });
    }
    function draw(cls, h, no, kyoku) {
      clear(1); c.show('<div id="ma" class="' + cls + '"><div class="w">' + (no ? '<div id="ms" aria-hidden="true">' + ['えらぶ', 'ひく', 'そだつ', 'おはなし'].map(function (t, i) { return '<i class="' + (i + 1 < no ? 'd' : i + 1 === no ? 'n' : '') + '">' + t + '</i>'; }).join('') + '</div>' : '') + h + '</div></div>', 'idol'); fit();
      T.push(setInterval(function () { if (c.stop()) hush(); }, 500));   // 夜・親のリモコンが出たら、声も止める
      if (woke) tune(kyoku || 'gemuchuu');
    }
    function fit() { var b = q('.bx'), a = q('#ma'); if (b && a) a.style.setProperty('--bx', b.offsetHeight + 14 + 'px'); }
    addEventListener('resize', fit);
    function on(s, f) { var e = q(s); if (e) e.onclick = f; }
    function box(id, n, t, btn, more) { return '<div class="bx"><div class="ln">' + face(id, n) + '<p aria-live="polite"><small>' + N[id] + '</small>' + br(t) + '</p></div>' + (btn ? '<button class="go p" id="g">' + btn + '</button>' : '') + (more || '') + '<div class="er card" id="er" role="alert" hidden></div></div>'; }

    // 題。何のゲームかを1枚で。前と同じ仲間（ユニコたち）で弾く方へ、いつでもかわれる
    function home() {
      var o = O(), first = !woke && !O().mute && !(navigator.userActivation && navigator.userActivation.hasBeenActive);   // まだ1回もさわっていない時だけ、先に1回さわってもらう（さわるまで音が鳴らないため）
      draw('stg', '<div class="ttl"><img class="lg" src="' + P + 'logo.webp" alt="モンタマ・ライブ！"><p class="tag"><em>きみの ピアノ</em>で、<br><b>アイドルを</b> <b>デビューさせよう！</b></p><div class="trio">' + CO.map(function (x, i) { return bl(x, ['dance_B', 'dance_D', 'dance_A'][i]); }).join('') + '</div><button class="go p" id="g">' + (first ? '👆 おして スタート' : o.intro ? '🎹 きょうの れんしゅう' : '▶ はじめる') + '</button><div class="ft"' + (first ? ' style="visibility:hidden"' : '') + '>' + (o.intro ? '<button id="rd">📖 おはなし</button>' : '') + (o.intro && Core.MEM ? '<button id="mb">👥 なかま</button>' : '') + '<button id="lv">🦄 ユニコたちと ひく</button><button id="oy">おうちの方へ</button>' + (c.back ? '<button id="ad" style="visibility:visible">ぼうけんに もどる</button>' : '') + '</div></div>' + ('<button class="mu" id="bg" aria-label="' + (o.mute ? '曲を ならす' : '曲を けす') + '">' + (o.mute ? '🔇' : '🔊') + '</button>'), 0, 'hajimari');
      dance(function () { return !first; }); if (c.back) on('#ad', function () { clear(); c.back(); }); if (first) { on('#g', function () { wake(); home(); }); on('#bg', function () { O().mute = 1; c.save(); wake(); home(); }); return; }
      if (!woke && !O().mute) { wake(); tune('hajimari'); } on('#bg', function () { wake(); o.mute = o.mute ? 0 : 1; c.save(); if (o.mute) untune(); else tune('hajimari'); this.textContent = o.mute ? '🔇' : '🔊'; this.setAttribute('aria-label', o.mute ? '曲を ならす' : '曲を けす'); });
      on('#g', function () { wake(); O().intro ? pick() : talk(0); }); on('#rd', function () { wake(); road(); }); on('#mb', function () { wake(); mem(home); }); on('#lv', function () { clear(); O().on = 0; c.save(); c.leave(); }); on('#oy', function () { clear(); c.oya(); });
      pre(O().intro ? CO.map(function (x) { return 'p_' + x; }) : ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']);
    }
    // はじめの場面（1回だけ）：教室で たのまれる
    function talk(i) {
      var k = 'k' + (i + 1), l = H.DAI[k], end = i === 5; draw('kyo', '<div class="pp">' + CO.map(function (x) { return '<img class="' + (x === l[0] ? 's' : '') + '" src="' + P + 'k_' + x + '.webp" alt="">'; }).join('') + '</div>' + box(l[0], l[1], l[2], end ? 'いいよ！ てつだう' : 'つぎ ▶')); say(k);
      on('#g', function () { if (!end) return talk(i + 1); O().intro = 1; c.save(); pick(); });
    }
    function stat(p) { return '<s class="pw">' + p.map(function (v, i) { return '<i>' + PW[i][0] + v + '</i>'; }).join('') + '</s>'; }
    function gauge(id) { var o = O(); return '<small class="lv"><em>レベル</em> <u>' + lv(o, id) + '</u>' + (o.w[id] ? '　⬆ ＋' + o.w[id] : full(o, id) && o.day[id] !== ymd() ? '　📖' : '') + '</small><s class="gg"><i style="width:' + Math.round(frac(o, id) * 100) + '%"></i></s>' + stat(o.p[id]); }
    function pick() {
      rec = null; var F = { sena: 3, kurea: 2, yura: 6 };
      draw('kyo', '<h2 class="q"><b>ほうかご だよ。<br>きょうは だれと おどる？</b></h2><div class="cs">' + CO.map(function (x) { return '<button data-c="' + x + '" style="--c:' + C[x] + '">' + face(x, F[x]) + '<span><b>' + N[x] + '</b>' + gauge(x) + '</span></button>'; }).join('') + '</div>' + (Core.MEM ? '<div class="bk2 lo"><button class="bk" id="b">もどる</button><button class="bk" id="mb">👥 なかまを 見る</button></div>' : '<button class="bk" id="b">もどる</button>'), 1);
      all('[data-c]', function (b) { b.onclick = function () { O().now = b.dataset.c; c.save(); O().w[O().now] ? choose() : ready(O(), O().now, ymd()) ? grow() : hello(); }; }); on('#b', home); on('#mb', function () { mem(pick); });
    }
    // 弾く前。すきな曲（宿題の曲でもよい）か、おんぷを見て弾くか
    function hello() {
      var id = O().now, k = 'p_' + id, l = H.DAI[k]; pre(['g_' + id, 'm_' + id, id + '_' + Math.min(5, O().n[id] + 1)]);
      draw(O().n[id] > 1 ? 'stg' : 'kyo', '<div class="pp one"><img src="' + fig(id) + '" alt=""><div class="tw"><b>おどる ときは<br>この すがた！</b>' + bl(id, 'idle') + '</div></div>' + box(id, l[1], l[2], '🎹 すきな きょくを ひく', '<button class="go n" id="n">🎵 おんぷを 見て ひく</button><div class="bk2"><button class="bk" id="b">ほかの 子に する</button>' + (Core.MISE ? '<button class="bk" id="fk">👗 ふくを えらぶ</button>' : '') + '</div>'), 2); dance(); say(k);
      on('#g', function () { hush(); c.begin(this); }); on('#n', function () { hush(); c.notes(this); }); on('#b', pick); on('#fk', function () { closet(hello); });
    }
    // 弾いている画面（音の聞き取りは index.html の round。ここは見た目だけ）
    var lit = false, base = 0;
    function stage() {
      var id = O().now; clear(); base = 0;
      return '<div id="ma" class="' + (O().n[id] > 1 ? 'stg' : 'kyo') + ' hk"><div class="w"><div class="pl" id="st">' + bl(id, 'all') + '</div><div class="bx"><div class="now" id="sy" aria-hidden="true"></div><p id="rd" class="rd" role="status"></p><div class="vu" id="vb" aria-hidden="true"><i id="vu"></i><u id="vt"></u></div>' + goal() + '<div id="ak"></div><button class="bk" id="x">おわりに する</button></div></div></div>';
    }
    function goal() { return '<div class="mt"><span id="mm">' + N[O().now] + 'の 力が のびるよ</span><div><i id="mi" style="width:0"></i></div></div>'; }
    function start() { lit = false; dance(function () { return lit; }); fit(); }
    function tick(y, sec) {   // sec＝この回に弾いた秒。のびる分が ふえていくのを、弾いている間に見せる。終わりは子どもが決めるので、いつも偽を返す
      lit = y; var o = O(), G = sec > 0 ? gain(o, sec) : 0, a = curve(today(o).s + sec * Core.X), e = q('#mi'), m = q('#mm'); if (e) e.style.width = sec > 0 ? Math.round(a % 1 * 100) + '%' : '0'; if (m && sec > 0 && G !== base) { base = G; m.innerHTML = 'のびた 力 <b class="up">＋' + G + '</b>'; } return false;
    }
    function mini() { return '<i class="pet2 bm">' + bl(O().now, 'all') + '</i>'; }
    // 弾いた後（のびる分は index.html が add してある）。どの力を のばすか えらぶ → 数字が上がる → 話
    function after(o1) { var o = O(), id = o.now; rec = o1; if (o.w[id]) return choose(); if (ready(o, id, ymd())) return grow(); hello(); }
    function choose() {
      var o = O(), id = o.now, G = o.w[id]; draw(o.n[id] > 1 ? 'stg' : 'kyo', '<div class="pl">' + bl(id, 'all') + '</div><div class="bx ch"><h2>どの 力を のばす？</h2><div class="tri">' + PW.map(function (w, i) { return '<button data-v="' + i + '"><i>' + w[0] + '</i>' + w[1] + '<b>' + o.p[id][i] + '</b><em>＋' + G + '</em></button>'; }).join('') + '</div><p class="vv">ほかの 2つも ＋' + Math.ceil(G / 3) + ' のびるよ。</p></div>', 3); dance(); fit();
      all('[data-v]', function (b) { b.onclick = function () { var L = lv(o, id), a, was = frac(o, id); a = grew(o, id, +b.dataset.v); c.save(); up(a, +b.dataset.v, L, was); }; });
    }
    function up(a, k, L0, was) {
      var o = O(), id = o.now, L = lv(o, id), r = ready(o, id, ymd()), gf = gift(o, id), ex = (EX[id] || []).filter(function (x, i) { return EL[i] > L0 && EL[i] <= L; }), fx = Core.MISE === 'lv' ? FK.filter(function (f) { return f[2] > L0 && f[2] <= L; }) : [], t0 = 0;
      draw(o.n[id] > 1 ? 'stg' : 'kyo', '<div class="pl">' + bl(id, ex.length ? ex[ex.length - 1] : 'all') + '</div><div class="bx up1"><div class="lvl' + (L > L0 ? ' big' : '') + '"><b>' + N[id] + '　レベル <u id="lu">' + L0 + '</u></b><s class="gg"><i id="lb" style="width:' + Math.round(was * 100) + '%"></i></s></div><div class="tri r">' + PW.map(function (w, i) { return '<div class="' + (i === k ? 'n' : '') + '"><i>' + w[0] + '</i>' + w[1] + '<b data-u="' + i + '">' + a[i] + '</b><em>＋' + (o.p[id][i] - a[i]) + '</em></div>'; }).join('') + '</div>' + (ex.length ? '<p class="gf y">👟 新しい ふり「' + EN[EX[id].indexOf(ex[ex.length - 1])] + '」を おぼえた！</p>' : fx.length ? '<p class="gf y">👗 「' + fx[fx.length - 1][1] + '」が きられるよ！</p>' : r ? '<p class="gf y">📖 おはなしが ひらくよ！</p>' : gf ? '<p class="gf"><small>つぎの ごほうび' + (gf[0] ? '　レベル ' + gf[0] : '') + '</small>' + gf[1] + '</p>' : '')
        + (r ? '<button class="go p" id="g">📖 つづきを 見る</button>' : Core.MEM && near(o) >= 1 ? '<button class="go p" id="mb">👋 だれかが 会いに 来たよ！</button>' : Core.MISE === 'kin' ? '<button class="go p" id="lk">🎤 ライブに 出る</button><button class="go n" id="g">🎹 もっと ひく</button>' : '<button class="go p" id="g">🎹 もっと ひく</button>') + faces() + '<div class="bk2"><button class="bk" id="b">おしまい</button>' + (Core.MISE ? '<button class="bk" id="fk">👗 ふくを えらぶ</button>' : '') + '</div></div>', 3); dance(); mood(); fit();
      var fin = function () { all('[data-u]', function (e) { e.textContent = o.p[id][+e.dataset.u]; }); if (q('#lu')) q('#lu').textContent = L; if (q('#lb')) q('#lb').style.width = Math.round(frac(o, id) * 100) + '%'; if (q('.lvl') && L > L0) q('.lvl').classList.add('on'); };
      if (still) fin(); else { T.push(setInterval(function () { t0 += 50; var v = Math.min(1, t0 / 1100); all('[data-u]', function (e) { var i = +e.dataset.u; e.textContent = Math.round(a[i] + (o.p[id][i] - a[i]) * v); }); if (L > L0 && q('#lb') && v < 1) q('#lb').style.width = '100%'; if (v === 1 && t0 < 1160) fin(); }, 50)); }
      on('#g', function () { r ? grow() : c.begin(this, 0, 1); }); on('#b', road); on('#fk', function () { closet(road); }); on('#lk', gig); on('#mb', function () { mem(road); });
    }
    // ---- なかまの一覧と、つぎに会う子（さわれる見本だけ）----
    function kage(id) { return '<i class="kg"><img src="' + P + 'h_' + id + '.webp" alt=""></i>'; }
    function mem(back) {
      var o = O(), met = o.met || [], K = Core.MEM === 'kage', rest = NEW.filter(function (x) { return met.indexOf(x) < 0; }), v = near(o), st = CO.reduce(function (a, x) { return a + o.n[x]; }, 0); Core.re = function () { mem(back); };
      draw('stg', '<div class="mem' + (met.length ? ' s' : '') + (o.aim ? ' a' : '') + '"><h2>いまの なかま</h2><div class="mm3">' + CO.concat(met).map(function (x) { return '<div>' + face(x, 2) + N[x] + '</div>'; }).join('') + '</div>' + (rest.length ? '<h2>これから 会える 子</h2><div class="mm3 r">' + rest.map(function (x) { return '<button data-a="' + x + '" class="' + (o.aim === x ? 'n' : '') + '">' + (K ? kage(x) : face(x, 2)) + (K ? '？' : N[x]) + '</button>'; }).join('') + '</div>' : '') + (o.aim ? '<div class="nr"><p>' + (v < 1 ? 'ピアノを ひくと、近づいて くるよ' : 'もう そこまで 来てるよ！') + '</p><div class="nl"><b>🎹</b><s><i style="width:' + Math.round(v * 100) + '%"></i></s>' + (K ? kage(o.aim) : face(o.aim, 2)) + '</div></div>' : rest.length ? '<div class="nr"><p>会いたい 子を 1人 おしてね</p></div>' : '') + (st > 0 ? '<p class="rv">' + (st > 2 ? face('mire', 2) : kage('mire')) + '<span>' + (st > 2 ? 'ライバルの ミレ。<br>ほかの 学校の アイドルだよ。' : 'ほかの 学校の アイドル……？　だれだろう。') + '</span></p>' : '') + (o.aim ? '<button class="go" id="g">' + (v >= 1 ? '👋 会いに 行く' : '🎹 ひきに 行く') + '</button>' : '') + '<button class="bk" id="b">もどる</button></div>', 0);
      all('[data-a]', function (b) { b.onclick = function () { if (!o.aim) o.aimx = xp(o); o.aim = b.dataset.a; c.save(); mem(back); }; }); on('#b', back); on('#g', function () { o.aim && v >= 1 ? meet() : o.aim ? pick() : back(); });
    }
    function meet() {   // 影 → 顔が見える → おどる
      var o = O(), id = o.aim; o.met = (o.met || []).concat(id); o.aim = ''; o.aimx = 0; c.save(); draw('stg', '<div class="pp one mt1"><img src="' + P + 'k_' + id + '.webp" alt=""><div class="tw">' + bl(id, 'dance_A') + '</div></div><div class="bx"><div class="ln">' + face(id, 2) + '<p><small>' + N[id] + '</small>ピアノ、聞こえたよ。<br>いっしょに おどりたい！</p></div><button class="go p" id="g">👥 なかまに なった！</button></div>', 0); dance(); fit(); on('#g', function () { mem(home); });
    }
    // ---- 服と お金（さわれる見本だけ）----
    function gig() {   // ひとりの小さいライブ。力が高いほど、もらえるお金がふえる
      var o = O(), id = o.now, Y = 100 + sum(o.p[id]) * 2; draw('stg', '<div class="pp one gg1"><img src="' + fig(id) + '" alt=""><div class="tw">' + bl(id, 'all') + '</div></div><h3 class="tt">🎤 ' + N[id] + 'の ライブ</h3><div class="bx"><p class="yen" id="yn">きょくに あわせて おどってるよ ♪</p><button class="go p" id="g" hidden></button></div>', 0); dance(); fit();
      wait(function () { o.yen = (o.yen || 0) + Y; c.save(); q('#yn').innerHTML = 'ライブの お金を もらったよ！<b>＋' + Y + '円</b><small>いま ' + o.yen + '円</small>'; var b = q('#g'); b.hidden = false; b.textContent = '👗 お店へ 行く'; fit(); }, 5000); on('#g', function () { closet(road); });
    }
    function closet(back) {
      var o = O(), id = o.now, W = fuku(o, id), kin = Core.MISE === 'kin'; Core.re = function () { closet(back); }; draw('kyo', '<div class="pp one cl"><img src="' + fig(id) + '" alt=""></div><h3 class="tt">👗 ' + N[id] + 'の ふく' + (kin ? '　<b>' + (o.yen || 0) + '円</b>' : '　<b>レベル ' + lv(o, id) + '</b>') + '</h3><div class="bx"><div class="tri fk">' + FK.map(function (f, i) { var h = has(o, id, f), w = W.on === f[0], can = h || kin && (o.yen || 0) >= f[3]; return '<button data-f="' + i + '" class="' + (w ? 'n' : '') + '"' + (can ? '' : ' disabled') + '><img src="' + P + f[0] + id + '.webp" alt="">' + f[1] + '<em>' + (w ? '✓ きてるよ' : h ? 'きる' : kin ? f[3] + '円' + (can ? 'で かう' : '') : '🔒 レベル ' + f[2]) + '</em></button>'; }).join('') + '</div><button class="go" id="g">これで いく！</button></div>', 0); fit();
      all('[data-f]', function (b) { b.onclick = function () { var f = FK[+b.dataset.f]; if (!has(o, id, f)) { if (!kin || (o.yen || 0) < f[3]) return; o.yen -= f[3]; W.own.push(f[0]); } W.on = f[0]; c.save(); closet(back); }; }); on('#g', back);
    }
    // 気もち（おしても おさなくてもよい。おうちの方への記録に残る）
    var rec = null; function faces() { return rec ? '<div class="md"><span>どうだった？</span><button data-m="2" aria-label="たのしい">😊</button><button data-m="1" aria-label="ふつう">😐</button><button data-m="0" aria-label="いやだった">😞</button></div>' : ''; }
    function mood() { all('[data-m]', function (e) { e.onclick = function () { rec.mood = +e.dataset.m; c.save(); all('[data-m]', function (b) { b.classList.toggle('on', b === e); }); }; }); }
    // 育った所。前と今を ならべて見せる → 話へ
    function grow() {
      var o = O(), id = o.now, n; if (!open(o, id, ymd())) return hello(); n = o.n[id]; c.save(); var nx = n < 5, D4 = ['dance_A', 'dance_B', 'dance_C', 'dance_D'], L = H.DAI['g_' + id], v = n < 4 ? L[2] : n === 4 && !Core.MISE ? '見て！ ステージの ふくだよ。きみの ピアノの おかげだね。' : 'ここまで きたよ。さいごの おはなし、いっしょに 見よう。';
      function pane(k) { return n === 4 && !Core.MISE ? '<img class="ff" src="' + P + (k ? 's_' : 'k_') + id + '.webp" alt="">' : bl(id, n === 1 && !k ? 'idle' : D4[Math.min(3, n - 1 + k)]); }
      var a = [['音が なくて<br>おどれない', 'きみの 音で<br>おどれる！'], ['きょうしつで<br>れんしゅう', 'ステージに<br>立てた！'], ['ステージの<br>れんしゅう', '新しい おどりが<br>できた！'], Core.MISE ? ['ふりは<br>まだ すこし', 'ふりが<br>ぜんぶ できた！'] : ['いつもの<br>ふく', 'ステージの<br>ふく！'], ['はじめは<br>おどれなかった', 'もう アイドル<br>だね！']][n - 1];
      if (n === 5) pane = function (k) { return k ? bl(id, 'dance_D') : bl(id, 'idle'); };
      draw('kyo', '<div class="gr"><h2>🎉 ' + N[id] + 'が そだった！</h2><div class="two2"><div class="' + (n === 3 || n === 4 ? 'b2' : 'b1') + '">' + pane(0) + '<em>まえ</em><u>' + a[0] + '</u></div><div class="b2">' + pane(1) + '<em>いま</em><u>' + a[1] + '</u></div></div>' + (nx && n < 5 ? '<div class="nx"><img src="' + P + (n > 2 ? 's_' : 'k_') + id + '.webp" alt=""><span><small>レベル ' + GL[n] + 'に なると</small>' + (n === 1 ? 'ステージで おどれるよ' : n === 2 ? 'もう1つ おどりを おぼえるよ' : n === 3 ? (Core.MISE ? 'ぜんぶの ふりで おどるよ' : 'ステージの 服を きるよ') : 'さいごの おはなしが ひらくよ') + '</span></div>' : '') + '</div>' + box(id, 3, v, '📖 おはなしを 見る', faces()), 3); dance(); mood(); if (n < 4) say('g_' + id); on('#g', function () { story(id, n - 1, function () { next(id, n); }); });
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
      var S = H.STORY[id][n]; draw(n > 1 ? 'stg' : 'kyo', '<div class="pp one"><img src="' + fig(id) + '" alt=""></div>' + box(id, 2, n === 1 ? H.DAI['m_' + id][2] : S ? 'またね！ つぎの おはなしは、「' + S.t + '」だよ。' : 'おはなし、ぜんぶ 見て くれて ありがとう！ これからも いっしょに おどろう。', 'つぎへ ▶'), 4); if (n === 1) say('m_' + id); on('#g', road);
    }
    // ひらいた話と、これから。聞き直せる
    function road() {
      var o = O(), L = live(o); draw('stg', '<div class="road"><h2>ピアノを ひくと、つづきが ひらくよ</h2><ol>' + CO.map(function (id) { return '<li>' + face(id, 2) + '<span><b>' + N[id] + '　<small class="lv">レベル ' + lv(o, id) + '</small></b><s class="ep">' + H.STORY[id].map(function (e, i) { return i < o.n[id] ? '<button data-s="' + id + ' ' + i + '" aria-label="' + (i + 1) + '話 ' + e.t + ' を きく">▶' + (i + 1) + '</button>' : '<i class="' + (i === o.n[id] ? 'x' : '') + '">' + (i === o.n[id] ? '？' : '🔒') + '</i>'; }).join('') + '</s></span></li>'; }).join('') + '<li class="lv1' + (L ? ' y' : '') + '"><div class="th">' + CO.map(function (id) { return '<img src="' + fig(id) + '" alt="">'; }).join('') + '</div><span>' + (L ? '<button class="go" id="lv">🎤 ライブを 見る</button>' : '<b>みんなで ライブ</b><small>みんなと 1かいずつ<br>ひくと できるよ</small>') + '</span></li></ol></div><div class="bx"><button class="go" id="g">おしまい</button><p class="vv">声 ' + H.koe + '</p></div>');
      on('#g', home); on('#lv', function () { clear(); c.live(); }); all('[data-s]', function (b) { b.onclick = function () { var x = b.dataset.s.split(' '); story(x[0], +x[1], road); }; });
    }
    // ライブの舞台。音は index.html の live() が鳴らす
    function hall(name) { clear(); return '<div id="ma" class="stg">' + hallin(name) + '</div>'; }
    function hallin(name) { return '<div class="w ttl"><img class="lg" src="' + P + 'logo.webp" alt="モンタマ・ライブ！"><p class="tag tn">♪ ' + name + '</p><div class="trio">' + CO.map(function (x) { return bl(x, 'all'); }).join('') + '</div><button class="go" id="l">もう1かい 見る</button><div class="ft"><button id="e">おしまい</button></div></div>'; }
    // 端末だけに届いた歌（js/uta.js の Uta。無ければ index.html の live() が、弾ける曲で鳴らす）。さわった時に開けた A で鳴らす
    function song(u) { draw('stg', hallin(u.name) + '<p class="cr">' + u.credit + '</p>'); var url = URL.createObjectURL(u.blob), go = function () { hush(); A.src = url; A.play().catch(function () {}); }; go(); dance(function () { return !A.paused; }); on('#l', go); on('#e', function () { hush(); URL.revokeObjectURL(url); road(); }); }
    return { on: function () { return !!(O() && O().on); }, home: home, hello: hello, stage: stage, start: start, tick: tick, mini: mini, goal: goal, after: after, hall: hall, song: song, dance: dance, fit: fit, road: road, clear: clear, hush: hush, full: function () { return false; }, add: function (s, k) { add(O(), s, k); } };
  }
  Core.ui = ui; if (typeof module !== 'undefined') module.exports = Core; else g.Idol = Core;
})(typeof window !== 'undefined' ? window : {});
