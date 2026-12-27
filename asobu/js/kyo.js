// みんなでバトル：家の iPad を1人1台 持ちよって、同じ敵といっしょに戦う（協力）。つなぐのは mini/heya.js（中継と直接の通信）。
// 決まり
//  ・問題は1人ずつ自分の学年（出すのは ui.js の quizBox）。自分のペースで答える。順番・時間切れ・負けは無い
//  ・1回目で合うと2、ヒントを見て合うと1の攻撃。だれが何問合ったかは、画面に出さない
//  ・その回で1問終えると（まちがえても）自分の灯がつく。全員の灯がつくと「合体わざ」。とどめは、かならず合体わざ
//  ・敵の体力は置かない。「1人ずつの答えた数・攻撃の合計」だけを送り合い、どの端末も同じ計算で体力を出す（知らせが落ちても・順番が変わっても、最後は同じになる）
//  ・送るのは、番号・主人公と仲間の見た目・数だけ。名前と問題は送らない
// Kyo.open(X)：X は ui.js の部品（README「みんなでバトル」）。Kyo.Core＝計算だけ（点検は test/kyo.js）
(function (root) {
  'use strict';
  var HP = [6, 6, 10], LAST = HP.length, MAXN = 4;           // 1人あたりの敵の体力。合体わざは、1回で1人あたり1
  function num(v, top) { v = v | 0; return v < 0 ? 0 : v > top ? top : v; }
  function zero() { return HP.map(function () { return 0; }); }
  function core(ids, me) {
    var K = { ids: ids, me: me, st: 0, a: {}, h: {}, c: zero(), off: {} }, low = HP.map(function () { return Infinity; });
    ids.forEach(function (i) { K.a[i] = zero(); K.h[i] = zero(); });
    K.here = function () { return ids.filter(function (i) { return !K.off[i]; }); };
    K.max = function (st) { return HP[Math.min(st, LAST - 1)] * ids.length; };
    K.hp = function (st) {                                   // 休んでいる子の分は、体力から引く
      var n = K.here().length, v = HP[st] * n - K.c[st] * n; ids.forEach(function (i) { v -= K.h[i][st]; }); low[st] = Math.min(low[st], Math.max(0, v)); return low[st];
    };
    K.lit = function (i, st) { return K.a[i][st] > K.c[st]; };
    K.answer = function (pts) { if (K.st >= LAST) return -1; K.a[me][K.st]++; K.h[me][K.st] += pts; return K.st; };
    K.pack = function () { return { st: K.st, a: K.a[me], h: K.h[me], c: K.c }; };
    // ほかの端末から来た数を合わせる。増えた分だけを { id, n: 問, p: 攻撃, c: 合体わざが先に出ていたか } で返す
    K.merge = function (id, m) {
      var o = { id: id, n: 0, p: 0, c: 0 }; if (ids.indexOf(id) < 0 || !m || !Array.isArray(m.a) || !Array.isArray(m.h) || !Array.isArray(m.c)) return o;
      for (var i = 0; i < LAST; i++) { var a = num(m.a[i], 300), h = Math.min(num(m.h[i], 600), a * 2); if (a > K.a[id][i]) { o.n += a - K.a[id][i]; K.a[id][i] = a; } if (h > K.h[id][i]) { o.p += h - K.h[id][i]; K.h[id][i] = h; } var c = num(m.c[i], 300); if (c > K.c[i]) { if (i === K.st) o.c = 1; K.c[i] = c; } }
      K.st = Math.max(K.st, num(m.st, LAST)); return o;
    };
    // 次に起きることを1つ返す：'combo' 合体わざ・'down' たおした・'' 何もない。force＝1問も終えていない子を待たずに進む
    K.next = function (force) {
      if (K.st >= LAST) return ''; var st = K.st, l = K.here(), n = l.length ? Math.min.apply(null, l.map(function (i) { return K.a[i][st]; })) : 0;
      if (n > K.c[st]) { K.c[st]++; K.hp(st); return 'combo'; } if (!K.hp(st) && (K.c[st] || force)) { K.st++; return 'down'; } return '';
    };
    K.wait = function () { return K.st < LAST && !K.hp(K.st) && !K.c[K.st]; };   // 体力0で、とどめの合体わざを待っている
    return K;
  }
  // 「はじめる」の知らせの形。ほかの端末から来るので、かならず通す
  function good(m, me) {
    return !!m && /^[0-9a-f]{6}$/.test(m.g) && Array.isArray(m.ids) && m.ids.length > 1 && m.ids.length <= MAXN && m.ids.indexOf(me) >= 0 && m.ids.every(function (v, i) { return /^[0-9a-f]{12}$/.test(v) && m.ids.indexOf(v) === i; })
      && Array.isArray(m.foes) && m.foes.length === LAST && m.foes.every(function (f) { return f && /^[a-z]\d{1,3}$/.test(f.id) && f.s >= 1 && f.s <= 3; }) && Array.isArray(m.who) && m.who.length === m.ids.length && m.who.every(function (w) { return !!w && typeof w === 'object'; });
  }
  var Core = { HP: HP, LAST: LAST, make: core, good: good }; if (typeof module !== 'undefined') { module.exports = Core; return; }

  var COL = ['#ff5a4d', '#2f8dff', '#2fb457', '#b45cff'], MARK = ['●', '▲', '■', '★'], CHEER = ['👏', '👍', '💪'], OVER = {}, T = root.Clock;
  function hex() { return Array.from(crypto.getRandomValues(new Uint8Array(3)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function open(X) {
    var H = null, net = null, me = -1, all = [], far = false, el = X.el, $ = function (q, p) { return (p || document).querySelector(q); }, tick = 0, closed = false, old = 0, fresh = 0, mates = null, lock = null, said = '';
    var dark = false; function night() { return !!(root.Yoru && Yoru.on && Yoru.on()); }   // 夜の画面が出ている間は、いない事にする。集まる所からは出て、戦いは「お休み」と知らせる（朝や、時刻を延ばした時は もどる）
    function gone() { return X.scene() !== me; }
    function close() { if (closed) return; closed = true; clearInterval(tick); document.removeEventListener('visibilitychange', awake); if (lock) try { lock.release(); } catch (e) {} if (H) H.close(); if (Kyo.now === J) Kyo.now = null; }
    var J = { close: close, get net() { return net; } }; Kyo.now = J;
    tick = setInterval(function () { if (gone()) return close(); var z = night(); if (!net && z !== dark) { dark = z; if (z) { if (H) H.close(); H = null; } else lobby(); return; } dark = z; if (net) net.tick(); else if (old && Date.now() - fresh > 10000) { fresh = Date.now(); X.fresh(); } }, 500);

    // 待っている間に画面が消えると つながりが切れるので、開いている間は点けたままにする（できない端末では何もしない）
    function awake() { if (!closed && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (l) { if (closed) l.release(); else lock = l; }).catch(function () {}); }
    document.addEventListener('visibilitychange', awake); awake();
    function voice(t) { if (t === said) return; said = t; if (Yomi.auto) Yomi.say(t); }   // 字が読めない子へ。同じことは くり返さない

    // ---- 集まる所 ----
    function face(w, cls) { var h = X.heroPic(w), f = X.palPic(w); return '<i class="ky-h ' + (cls || '') + '"><img src="' + h.idle + '" alt=""></i><img class="ky-p' + (f.flip ? ' fl' : '') + '" src="' + f.idle + '" alt="">'; }
    function lobby() {
      net = null; all = []; me = X.show('<div class="top"><div class="me" style="font-size:22px">みんなでバトル</div>' + X.BK + '</div><div class="ky-l" style="background-image:url(' + X.bg + ')"><div class="ky-t"></div><div class="ky-r"></div><button class="go" id="kyg" disabled>はじめる</button></div>'); root.Bgm.play('town');
      X.on('#bk', function () { close(); X.back(); }); X.on('#kyg', start); if (H) H.close(); var h = H = root.Heya.make({ room: 'kyo', me: mine(), zz: function () { return !!T.paused; },
        list: function (l, on, busy) { if (H !== h || net) return; all = l; far = on; if (mates && (Date.now() > mates.end || !mates.ids.some(function (id) { return busy.indexOf(id) >= 0; }))) mates = null; draw(); }, msg: function (id, m) { if (H === h) hear(id, m); }, lost: function (id) { if (net) net.off(id, true); }, back: function (id) { if (net) net.off(id, false); },
        lobby: function (id) { if (net && !net.over()) H.send(Object.assign({}, net.go, { re: net.all() }), id, true); }, rest: function () {} }); draw(); if (Yomi.auto) Yomi.say('みんなで バトル。ほかの こも、おなじ ボタンを おしてね。');
    }
    function mine() { return Object.assign({ v: X.V }, X.me()); }
    function team() { return [{ id: H.id, me: mine(), my: 1 }].concat(all).sort(function (a, b) { return a.id < b.id ? -1 : 1; }).slice(0, MAXN); }
    var shown = '';
    function draw() {
      if (gone() || net) return; var l = team(), out = !l.some(function (q) { return q.my; }), h = '', i; old = all.some(function (q) { return (q.me || {}).v !== X.V; }) ? old || Date.now() : 0;   // 版がちがう端末がいる：古い方は、自分で新しい版に替わって、ここへもどる（koushin.js）
     
      for (i = 0; i < MAXN; i++) h += l[i] ? '<div class="ky-c' + (l[i].my ? ' my' : '') + '" style="--c:' + COL[i] + '">' + face((l[i].me || {})) + '<b>' + MARK[i] + (l[i].my ? ' あなた' : '') + '</b></div>' : '<div class="ky-c no"><b>？</b></div>';
      var hold = !!mates || all.some(function (q) { return !!(q.me || {}).q; }); H.me.q = mates ? 1 : 0;   // だれか1人でも仲間を待っていたら、全員が待つ
      if (h !== shown || !$('.ky-c')) { var more = shown && l.length > 1; shown = h; $('.ky-r').innerHTML = h; if (more) root.Sound.play('get'); }
      $('#kyg').disabled = l.length < 2 || !!old || out || hold; $('#kyg').classList.toggle('hot', !$('#kyg').disabled);
      var w = old ? Date.now() - old > 45000 ? 'おうちの人に見せてね。<div class="sub">おうちの方へ：ゲームの新しさが、iPad ごとにちがいます。それぞれ開き直してください。</div>' : 'ゲームを新しくしているよ。<br>このまま、少し待ってね。' : H.err ? /NOLINK|KEY_NG/.test(H.err) ? 'この iPad は、まだつながっていません。<div class="sub">おうちの方へ：勉強アプリとつなぐ設定が必要です。</div>' : 'つながらない。もう少し待ってね。' : hold ? 'もうすぐ、ほかの子も来るよ。<br>少し待ってね。' : l.length < 2 ? far ? 'ほかの子は、戦っている途中だよ。' : 'ほかの子も、「みんなで」を押してね！' : out ? '4人までだよ。次の回を待ってね。' : l.length + '人いるよ。みんなそろったら「はじめる」！'; if ($('.ky-t').dataset.t !== w) { $('.ky-t').dataset.t = w; $('.ky-t').innerHTML = w; if (!$('.ky-t .sub') && (l.length > 1 || far)) voice(w.replace(/<br>/g, ' ')); }
    }
    function start() {
      var l = team(); if (l.length < 2 || $('#kyg').disabled) return; var m = { k: 'go', g: hex(), ids: l.map(function (q) { return q.id; }), who: l.map(function (q) { return q.me; }), foes: X.foes(LAST) };
      l.forEach(function (q) { if (!q.my) { H.send(m, q.id, true); if (H.direct(q.id)) H.send(m, q.id); } }); begin(m, H.id);
    }
    function hear(id, m) {
      if (!m) return; if (m.k === 'go') {                    // 2台が同時に押した時は、人数の多い方、同じなら番号の小さい端末の方にそろえる
        if (OVER[m.g] || !good(m, H.id)) return; if (!net) return begin(m, id);
        if (m.g === net.g) { if (m.re) net.all2(m.re); return; } if ((Date.now() - net.t0 < 10000 || !net.busy()) && (m.ids.length > net.K.ids.length || m.ids.length === net.K.ids.length && id < net.by)) { net.g = ''; begin(m, id); } return;
      }
      if (m.k === 's' && net && m.g === net.g) net.hear(id, m);
    }

    // ---- 戦い ----
    function begin(m, by) {
      var K = core(m.ids, H.id), at = m.ids.indexOf(H.id), N = m.ids.length, U = [], E = null, seen = 0, downs = 0, Q = [], run = true, e0 = {}, my = { n: 0, k: 0 }, lastSay = 0, waitAt = 0, ended = false, asking = false, did = 0, G = net = { t0: Date.now(), K: K, g: m.g, by: by, go: { k: 'go', g: m.g, ids: m.ids, who: m.who, foes: m.foes } };
      var pal = m.who.map(function (w) { return X.palPic(w); }), hero = m.who.map(function (w, i) { return i === at ? X.myHero() : X.heroPic(w); }), foe = m.foes.map(function (f) { return X.foePic(f); }), kind = m.foes.map(function (f) { return X.kind(f.id); }), ar, cmd, base = 0;
      if (m.re) { m.ids.forEach(function (id) { if (m.re[id]) K.merge(id, m.re[id]); }); seen = Math.min(K.st, LAST - 1); downs = seen; }   // 読み直してもどって来た：ほかの子が覚えていた数から
      mates = null; H.lock(m.ids, m.g); X.log(N);
      me = X.show('<div class="arena ky" style="background-image:url(' + X.bg + ')"><div class="plate ky-e"><b></b><div class="bar foe"><i></i></div></div><div class="ky-g">' + m.ids.map(function (id, i) { return '<i style="--c:' + COL[i] + '">' + MARK[i] + '</i>'; }).join('') + '<span>全部つくと、合体わざ！</span></div><div class="ky-s">' + CHEER.map(function (c, i) { return '<button data-c="' + i + '" class="novb" aria-label="おうえん">' + c + '</button>'; }).join('') + '</div><button id="bt" class="bkb">' + X.BKI + '</button></div><div class="cmd"></div>');
      X.live({ k: 'kyo', t: Date.now() }); X.quit({ say: 'ほかの子は、そのまま続けられるよ。', f: bye }); ar = $('.arena'); cmd = $('.cmd'); var here = me, dead = function () { return X.scene() !== here || net !== G; };
      // 自分でやめた：すぐ知らせる（中継だけの時も届くように、少し置いてから切る）
      function bye() { var h = H, x = Object.assign(state(), { x: 1 }); if (!h || ended) { X.unlive(); return close(); } h.fast(x); h.send(x, null); H = net = null; close(); setTimeout(h.close, 4000); X.unlive(); }
      X.on('#bt', async function () { T.pause(true); var r = await X.ask('やめて、もどる？<div class="sub">ほかの子は、そのまま続けられるよ。</div>', ['つづける', 'もどる']); if (dead()) return; T.pause(false); if (r === 1) { bye(); X.back(); } });
      X.on('[data-c]', function (b) { if (Date.now() - lastSay < 2500) return; lastSay = Date.now(); my.n++; my.k = +b.dataset.c; cheer(at, my.k); tell(); });

      function z(i) { return i === at ? 1 : 0.86; }
      m.ids.forEach(function (id, i) { var o = el('<div class="ky-u' + (i === at ? ' my' : '') + '" style="--c:' + COL[i] + '">' + X.unit('ky-uh', { idle: hero[i].idle, attack: hero[i].attack, joy: hero[i].joy, body: hero[i].body }, '') + X.unit('ky-up', { idle: pal[i].idle, attack: pal[i].attack, joy: pal[i].joy, flip: pal[i].flip, lay: pal[i].lay, wd: pal[i].wd }, '') + '<b>' + MARK[i] + (i === at ? ' あなた' : '') + '</b></div>'); ar.appendChild(o); U.push({ o: o, h: $('.ky-uh', o), p: $('.ky-up', o) }); });
      // 自分は手前の左。ほかの子は後ろに並ぶ
      function place() {
        if (dead()) return ro.disconnect(); var w = ar.clientWidth, h = ar.clientHeight, flat = h < 330, top = flat ? 34 : 92, H1 = h - top, s = Math.min(H1 * (N > 2 ? 0.45 : 0.6), w * (N > 2 ? 0.19 : 0.23)), k = 0, spot = N < 3 ? [[0.24, 0.35]] : [[0.25, 0.2], [0.07, 0.92], [0.31, 1.05]]; base = h * 0.97;
        U.forEach(function (u, i) { var q = i === at ? [0.02, 0] : spot[k++], a = s * z(i), x = w * q[0], y = base - s * q[1]; u.o.style.cssText = '--c:' + COL[i] + ';left:' + x + 'px;top:' + (y - a) + 'px;width:' + a * 1.36 + 'px;height:' + a + 'px;z-index:' + (3 + Math.round(y / h * 4)); u.h.style.cssText = 'left:0;top:0;width:' + a + 'px;height:' + a + 'px'; u.p.style.cssText = 'left:' + a * 0.62 + 'px;top:' + a * 0.28 + 'px;width:' + a * 0.72 + 'px;height:' + a * 0.72 + 'px'; });
        if (E) { var e = Math.min(H1 * (seen === LAST - 1 ? 1 : 0.78), w * (seen === LAST - 1 ? 0.48 : 0.38)); E.style.cssText = 'left:' + (w - 58 - e) + 'px;top:' + (base - e) + 'px;width:' + e + 'px;height:' + e + 'px;z-index:3'; }
      }
      var ro = new ResizeObserver(place); ro.observe(ar);
      function mid(u, o) { return [u.offsetLeft + (o ? o.offsetLeft : 0) + u.offsetWidth / 2, u.offsetTop + (o ? o.offsetTop : 0) + u.offsetHeight / 2, u.offsetWidth]; }
      function hud() {
        if (dead()) return; var st = Math.min(seen, LAST - 1); $('.ky-e i').style.width = K.hp(st) / K.max(st) * 100 + '%';
        [].forEach.call(ar.querySelectorAll('.ky-g i'), function (d, i) { var id = m.ids[i]; d.classList.toggle('on', K.st < LAST && K.lit(id, K.st)); d.classList.toggle('off', !!K.off[id]); }); U.forEach(function (u, i) { u.o.classList.toggle('off', !!K.off[m.ids[i]]); });
        $('.ky-g').classList.toggle('wt', K.wait()); if (K.wait()) voice('とどめは、みんなで！'); var t = ended ? 'やったね！' : K.wait() ? 'とどめは、みんなで！' : '全部つくと、合体わざ！', s = $('.ky-g span'); if (s.dataset.t !== t) { s.dataset.t = t; s.textContent = t; }
      }
      function enter() {
        if (E) E.remove(); var a = foe[seen], boss = seen === LAST - 1; E = el(X.unit('foe', { idle: a.wild, attack: a.attack, hit: a.hit || a.wild, out: a.ko, lay: a.lay, wd: a.wd }, '')); ar.appendChild(E); place(); $('.ky-e b').innerHTML = X.blk(kind[seen]) + ' ' + (boss ? 'でっかい ' : '') + X.name(m.foes[seen].id) + ' <small>' + (seen + 1) + '／' + LAST + '</small>'; hud(); root.Sound.play(boss ? 'charge' : 'put'); root.Bgm.play(boss ? 'boss' : 'battle');
        return T.anim(E, [{ opacity: 0, transform: 'translateX(40%)' }, { opacity: 1, transform: 'none' }], 420);
      }
      function shake(big) { var d = big ? 6 : 4; X.pose(E, 'hit'); return T.anim(E, [0, -d, d, -d, d, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 280).then(function () { X.pose(E, 'idle'); }); }
      function cheer(i, k) { var u = U[i], d; if (!u || !CHEER[k]) return; d = el('<div class="ky-b">' + CHEER[k] + '</div>'); u.o.appendChild(d); root.Sound.play('tap'); setTimeout(function () { d.remove(); }, 1500); }
      // 攻撃1回。弱い時は小さく、まちがえた時は構えるだけ
      async function hit(i, p) {
        var u = U[i], f = pal[i], mo = f.mouth || X.mouth, c = mid(u.p, u.o), b = mid(E); if (!p) { X.pose(u.p, 'attack'); await T.wait(260); if (!dead()) X.pose(u.p, 'idle'); return; }
        X.pose(u.h, 'attack'); X.pose(u.p, 'attack'); await root.Fx.play(ar, { type: X.kind(m.who[i].f), lv: p > 1 ? 2 : 1, a: [u.o.offsetLeft + u.p.offsetLeft + c[2] * (f.flip ? 1 - mo[0] : mo[0]), u.o.offsetTop + u.p.offsetTop + c[2] * mo[1]], b: b, gy: base }); if (dead()) return;
        root.Sound.play(p > 1 ? 'big' : 'hit'); hud(); await shake(); if (dead()) return; X.pose(u.h, 'idle'); X.pose(u.p, 'idle');
      }
      async function combo() {
        var g = el('<div class="hgo ky-m"><b>合体わざ！</b></div>'), b = mid(E), l = U.filter(function (u, i) { return !K.off[m.ids[i]]; }); ar.appendChild(g); root.Sound.play('charge'); l.forEach(function (u) { X.pose(u.h, 'joy'); X.pose(u.p, 'attack'); });
        T.anim(g, [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 1, transform: 'scale(1)', offset: 0.8 }, { opacity: 0 }], 1100, { fill: 'forwards', keep: true }).then(function () { g.remove(); });
        await Promise.all(U.map(function (u, i) { if (K.off[m.ids[i]]) return; var c = mid(u.p, u.o); return T.wait(300 + i * 120).then(function () { if (!dead()) return root.Fx.play(ar, { type: X.kind(m.who[i].f), lv: 1, a: [c[0], c[1]], b: b, gy: base }); }); })); if (dead()) return;
        root.Sound.play('big'); hud(); await shake(true); if (!dead()) l.forEach(function (u) { X.pose(u.h, 'idle'); X.pose(u.p, 'idle'); });
      }
      async function down() {
        E.classList.remove('idle'); E.classList.add('out'); X.pose(E, 'out'); U.forEach(function (u) { X.pose(u.h, 'joy'); X.pose(u.p, 'joy'); }); root.Sound.play('win'); X.met(m.foes[seen].id); await T.wait(1100); if (dead()) return;
        if (seen >= LAST - 1) { ended = true; if (!asking) finish(); else { $('.ky-g').classList.add('wt'); $('.ky-g span').textContent = 'たおした！ 最後の1問だよ'; voice('たおした！ さいごの 1もんだよ。'); } return; } seen++; U.forEach(function (u) { X.pose(u.h, 'idle'); X.pose(u.p, 'idle'); }); await enter();
      }
      // 絵は1つずつ順に見せる。たまった時は、ほかの子の攻撃の絵をはぶく（数は合っている）
      async function show() {
        if (run) return; run = true; while (!dead() && Q.length) { var q = Q.shift(); if (q.k === 'hit') { if (Q.length > 3 && q.i !== at) { hud(); continue; } await hit(q.i, q.p); } else if (q.k === 'combo') await combo(); else await down(); } run = false; if (!dead() && !ended) hud();
      }
      function settle(force) { var x, n = 0; while (n++ < 40 && (x = K.next(force))) { if (x === 'down') put(); else if (!Q.some(function (q) { return q.k === 'combo'; })) Q.push({ k: x }); force = false; } while (downs < K.st) put(); hud(); show(); }
      function put() { downs++; Q.push({ k: 'down' }); }
      function state() { return Object.assign({ k: 's', g: m.g, e: [my.n, my.k], w: G.all() }, K.pack(), night() ? { x: 1 } : {}); }
      function tell() { H.fast(state()); }
      G.busy = function () { return K.a[H.id].some(Boolean); };
      G.over = function () { return ended; };
      G.all = function () { var o = {}; m.ids.forEach(function (id) { o[id] = { st: K.st, a: K.a[id], h: K.h[id], c: K.c }; }); return o; };
      G.hear = function (id, x) {
        var i = m.ids.indexOf(id); if (i < 0 || i === at) return; if (x.x) { K.merge(id, x); G.off(id, true); return; } if (K.off[id]) G.off(id, false); var was = K.st, d = K.merge(id, x), e = Array.isArray(x.e) ? x.e : [0, 0]; if (e0[id] != null && e[0] > e0[id]) cheer(i, e[1] | 0); e0[id] = e[0] | 0;
        if (d.n && !ended) Q.push({ k: 'hit', i: i, p: d.p }); if (d.c && !ended) Q.push({ k: 'combo' }); if (x.w) G.all2(x.w); else settle(); if (K.st !== was) tell();
      };
      // ほかの子が覚えている、全員の数（自分の分も）。開き直した子は、これで元の続きになる
      G.all2 = function (o) { if (!o || typeof o !== 'object') return; m.ids.forEach(function (id, i) { var d = K.merge(id, o[id]); if (d.n && !ended && i !== at) Q.push({ k: 'hit', i: i, p: d.p }); }); settle(); };
      G.off = function (id, v) { if (m.ids.indexOf(id) < 0 || id === H.id || !!K.off[id] === v) return; if (v) K.off[id] = 1; else delete K.off[id]; if (!ended) settle(); };
      var beat = 0, nz = false; G.tick = function () { if (++beat % 4 === 0 || night() !== nz) { nz = night(); tell(); } if (T.paused) { waitAt = 0; return; } if (!K.wait()) waitAt = 0; else if (!waitAt) waitAt = Date.now(); else if (Date.now() - waitAt > 30000) { waitAt = 0; settle(true); tell(); } };

      async function loop() {
        cmd.innerHTML = '<div class="hd"><span class="grow">みんなで力を合わせよう！</span></div>'; if (Yomi.auto) Yomi.say('みんなで たたかおう！'); await X.load([].concat.apply([], hero.map(function (a, i) { return [a.idle, a.attack, pal[i].idle, pal[i].attack]; })).concat(foe[seen].wild, foe[seen].ko).filter(Boolean)); if (dead()) return; place(); await enter(); run = false; if (!dead()) X.load(foe.map(function (f) { return f.wild; })); settle(); tell(); await T.wait(500);
        while (!dead() && !ended && K.st < LAST) {
          asking = true; var r = await X.quiz(cmd); if (dead()) return; asking = false; if (r) did++; if (ended) return finish(); if (!r) continue; X.live({ k: 'kyo', t: Date.now() });
          var p = r.pts; if (K.answer(p) < 0) break; Q.push({ k: 'hit', i: at, p: p }); settle(); tell(); cmd.innerHTML = '<div class="hd"><span class="grow">' + (p ? 'こうげきだ！' : 'だいじょうぶ、次もいっしょに！') + '</span></div>'; await T.wait(1000);
        }
        if (!dead() && !ended) cmd.innerHTML = '<div class="hd"><span class="grow">みんなで、とどめだ！</span></div>';
      }
      async function finish() {
        if (G.fin) return; G.fin = 1; OVER[m.g] = 1; tell(); hud(); cmd.innerHTML = '<div class="hd"><span class="grow">みんなで たおした！</span></div>'; X.unlive(); var c = X.done(did + K.a[H.id].reduce(function (a, b) { return a + b; }, 0), m.g); X.quit(null); root.Bgm.play('win'); if (Yomi.auto) Yomi.say('みんなで たおした！ やったね！');
        var i = await X.ask('<b>みんなで たおした！</b><div class="ky-w">' + m.who.map(function (w, i) { return '<span>' + '<img class="' + (pal[i].flip ? 'fl' : '') + '" src="' + pal[i].joy + '" alt=""></span>'; }).join('') + '</div>' + (c ? X.coins('＋' + c) : '<div class="sub">今日のコインは、もう終わり</div>'), ['もう1回', X.boken() + '冒険へもどる'], 'nw'); if (dead()) return; var ms = { ids: m.ids.filter(function (id) { return id !== H.id && !K.off[id]; }), end: Date.now() + 60000 }; if (i === 1) close(); await X.grew(); close(); if (i === 0) X.again(ms); else X.back();
      }
      loop();
    }
    mates = X.mates || null; lobby(); return J;
  }
  var Kyo = root.Kyo = { open: open, Core: Core, now: null };
})(this);
