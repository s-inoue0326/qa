// みんなでバトル：家の iPad を1人1台 持ちよって、同じ敵といっしょに戦う（協力）。つなぐのは mini/heya.js（中継と直接の通信）。
// 決まり
//  ・問題は1人ずつ自分の学年（出すのは ui.js の quizBox）。自分のペースで答える。順番・時間切れ・負けは無い
//  ・1回目で合うと2、ヒントを見て合うと1の攻撃。だれが何問合ったかは、画面に出さない
//  ・時間のかかる子が責められないように（本人 2026-12-28）：だれも、だれかを待たない。だれを待っているか・だれが何問目かは、どの画面にも出さない
//  ・1問終えると（まちがえても）みんなの力が1つたまる（だれの分かは出さない）。人数分たまると「合体わざ」。とどめは、かならず合体わざ
//  ・人数を先に決める。そろう前に「先に あそぶ」か「みんなを まつ」かは、1人ずつ自分で選ぶ（本人 2026-12-28）。あとの子は「助っ人」として途中から入る。敵の体力は増えず、来た時に合体わざ1回分の力がたまる＝来ると全員が得をする
//  ・敵の体力は置かない。「1人ずつの答えた数・攻撃の合計」だけを送り合い、どの端末も同じ計算で体力を出す（知らせが落ちても・順番が変わっても、最後は同じになる）
//  ・送るのは、番号・主人公と仲間の見た目・数だけ。名前と問題は送らない
// Kyo.open(X)：X は ui.js の部品（README「みんなでバトル」）。Kyo.Core＝計算だけ（点検は test/kyo.js）
(function (root) {
  'use strict';
  var HP = [6, 6, 10], LAST = HP.length, MAXN = 4, WALL = [1, 0.67, 0.34];           // 1人あたりの敵の体力。合体わざは、1回で1人あたり1
  // WALL＝最後の敵が、声でつなぐバリア（koe.js）をはる体力。開くまで、それより下がらない（攻撃はむだにならず、開いた時にまとめて効く）
  function num(v, top) { v = v | 0; return v < 0 ? 0 : v > top ? top : v; }
  function zero() { return HP.map(function () { return 0; }); }
  // ids＝いる子の番号（助っ人は後ろに足す）、n0＝始めた時の人数。体力と合体わざは n0 で決まるので、助っ人が来ても敵は強くならない
  function core(ids, me, n0) {
    var K = { ids: ids, me: me, st: 0, o: 0, a: {}, h: {}, c: zero(), off: {} }, N0 = n0 || ids.length, FULL = Math.max(2, N0), low = HP.map(function () { return Infinity; });
    ids.forEach(function (i) { K.a[i] = zero(); K.h[i] = zero(); }); K.n0 = N0; K.full = FULL;   // FULL＝合体わざに要る力
    K.add = function (i) { if (ids.indexOf(i) >= 0) return false; ids.push(i); K.a[i] = zero(); K.h[i] = zero(); return true; };
    K.gift = function () { if (K.st < LAST) { K.a[me][K.st] += FULL; K.h[me][K.st] += FULL; } };   // 助っ人が来た時の力（自分の分として足す）
    K.here = function () { return ids.filter(function (i) { return !K.off[i]; }); };
    K.max = function (st) { return HP[Math.min(st, LAST - 1)] * N0; };
    K.hp = function (st) {                                   // 休んでいる子の分は、体力から引く
      var n = Math.max(1, ids.slice(0, N0).filter(function (i) { return !K.off[i]; }).length), v = HP[st] * n - K.c[st] * n; ids.forEach(function (i) { v -= K.h[i][st]; }); if (st === LAST - 1 && K.o < WALL.length) v = Math.max(v, Math.ceil(HP[st] * n * WALL[K.o])); low[st] = Math.min(low[st], Math.max(0, v)); return low[st];
    };
// いま、バリアがあるか。覚えた最小の体力（low）は使わず、みんなで合わせた数だけから出す（抜けて戻った時に、端末でちがわないように）
    K.up = function () { if (K.st !== LAST - 1 || K.o >= WALL.length) return false; var t = K.st, n = Math.max(1, ids.slice(0, N0).filter(function (i) { return !K.off[i]; }).length), v = (HP[t] - K.c[t]) * n; ids.forEach(function (i) { v -= K.h[i][t]; }); return v <= Math.ceil(HP[t] * n * WALL[K.o]); };
    K.open = function (i, now) { if (i !== K.o || !(now ? K.st === LAST - 1 && K.o < WALL.length : K.up())) return false; K.o++; return true; };
    function sum(st) { return ids.reduce(function (n, i) { return n + K.a[i][st]; }, 0); }
    K.fill = function (st) { return Math.max(0, Math.min(FULL, sum(st) - K.c[st] * FULL)); };   // たまっている力（0〜FULL）
    K.answer = function (pts) { if (K.st >= LAST) return -1; K.a[me][K.st]++; K.h[me][K.st] += pts; return K.st; };
    K.pack = function () { return { st: K.st, o: K.o, a: K.a[me], h: K.h[me], c: K.c }; };
    // ほかの端末から来た数を合わせる。増えた分だけを { id, n: 問, p: 攻撃, c: 合体わざが先に出ていたか } で返す
    K.merge = function (id, m) {
      var o = { id: id, n: 0, p: 0, c: 0 }; if (ids.indexOf(id) < 0 || !m || !Array.isArray(m.a) || !Array.isArray(m.h) || !Array.isArray(m.c)) return o;
      for (var i = 0; i < LAST; i++) { var a = num(m.a[i], 300), h = Math.min(num(m.h[i], 600), a * 2); if (a > K.a[id][i]) { o.n += a - K.a[id][i]; K.a[id][i] = a; } if (h > K.h[id][i]) { o.p += h - K.h[id][i]; K.h[id][i] = h; } var c = num(m.c[i], 300); if (c > K.c[i]) { if (i === K.st) o.c = 1; K.c[i] = c; } }
      K.st = Math.max(K.st, num(m.st, LAST)); K.o = Math.max(K.o, num(m.o, WALL.length)); return o;
    };
    // 次に起きることを1つ返す：'combo' 合体わざ・'down' たおした・'' 何もない
    K.next = function () {
      if (K.st >= LAST) return ''; var st = K.st;
      if (sum(st) >= (K.c[st] + 1) * FULL) { K.c[st]++; K.hp(st); return 'combo'; } if (!K.hp(st) && K.c[st]) { K.st++; return 'down'; } return '';
    };
    return K;
  }
  // 「はじめる」の知らせの形。ほかの端末から来るので、かならず通す
  function good(m, me) {
    return !!m && /^[0-9a-f]{6}$/.test(m.g) && Array.isArray(m.ids) && m.ids.length > 0 && m.ids.length <= MAXN && m.ids.indexOf(me) >= 0 && (m.n === undefined || typeof m.n === 'number' && m.n > 0 && m.n <= m.ids.length && m.n % 1 === 0) && m.ids.every(function (v, i) { return /^[0-9a-f]{12}$/.test(v) && m.ids.indexOf(v) === i; })
      && Array.isArray(m.foes) && m.foes.length === LAST && m.foes.every(function (f) { return f && /^[a-z]\d{1,3}$/.test(f.id) && f.s >= 1 && f.s <= 3; }) && Array.isArray(m.who) && m.who.length === m.ids.length && m.who.every(function (w) { return !!w && typeof w === 'object'; });
  }
  var Core = { HP: HP, WALL: WALL.length, LAST: LAST, make: core, good: good }; if (typeof module !== 'undefined') { module.exports = Core; return; }

  var COL = ['#ff5a4d', '#2f8dff', '#2fb457', '#b45cff'], MARK = ['●', '▲', '■', '★'], CHEER = ['👏', '👍', '💪'], OVER = {}, T = root.Clock;
  // ほかの端末から来た見た目は、知っている物だけ写す
  function clean(w) { var o = {}; ['v', 'h', 'o', 'a', 'w', 'f', 's'].forEach(function (k) { var x = w[k]; if (typeof x === 'number' && isFinite(x) || typeof x === 'string' && x.length < 24) o[k] = x; }); return o; }
  function hex() { return Array.from(crypto.getRandomValues(new Uint8Array(3)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function open(X) {
    var H = null, net = null, me = -1, all = [], el = X.el, $ = function (q, p) { return (p || document).querySelector(q); }, tick = 0, closed = false, old = 0, fresh = 0, vx = 0, call = 0, calls = 0, asked = '', lock = null, said = '';
    var dark = false; function night() { return !!(root.Yoru && Yoru.on && Yoru.on()); }   // 夜の画面が出ている間は、いない事にする。集まる所からは出て、戦いは「お休み」と知らせる（朝や、時刻を延ばした時は もどる）
    function gone() { return X.scene() !== me; }
    function close() { if (closed) return; closed = true; clearInterval(tick); document.removeEventListener('visibilitychange', awake); if (lock) try { lock.release(); } catch (e) {} if (H) H.close(); if (Kyo.now === J) Kyo.now = null; }
    var J = { close: close, get net() { return net; } }; Kyo.now = J;
    tick = setInterval(function () { if (gone()) return close(); var z = night(); if (!net && z !== dark) { dark = z; if (z) { if (H) H.close(); H = null; } else lobby(); return; } dark = z; if (net) net.tick(); else ready(); if (!net && old && Date.now() - fresh > 10000) { fresh = Date.now(); X.fresh(); } }, 500);

    // 待っている間に画面が消えると つながりが切れるので、開いている間は点けたままにする（できない端末では何もしない）
    function awake() { if (!closed && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (l) { if (closed) l.release(); else lock = l; }).catch(function () {}); }
    document.addEventListener('visibilitychange', awake); awake();
    function voice(t) { if (t === said) return; said = t; if (Yomi.auto) Yomi.say(t); }   // 字が読めない子へ。同じことは くり返さない

    // ---- 集まる所 ----
    function face(w, cls) { var h = X.heroPic(w), f = X.palPic(w); return '<i class="ky-h ' + (cls || '') + '"><img src="' + h.idle + '" alt=""></i><img class="ky-p' + (f.flip ? ' fl' : '') + '" src="' + f.idle + '" alt="">'; }
    // 順番は、説明（ui.js の densetsu）→ 人数 → そろう前に始めるか待つか → 問題。人数は、だれか1人が選べば全員に伝わる（前に選んだ数を覚えておく）
    var want = 0, wantAt = 0, going = 0, waits = false, far = [], busy = [], skip = {}, help = false;   // going＝「先に あそぶ」「助けに行く」（help）を押した時刻、far＝戦っている子、busy＝そのうち入れそうな子（skip＝入れないと分かった子と、その期限）、waits＝「みんなを まつ」を選んだ
    function lobby() {
      net = null; all = []; far = []; busy = []; going = 0; waits = false; shown = ''; me = X.show('<div class="top"><div class="me" style="font-size:22px">みんなでバトル</div>' + X.BK + '</div><div class="ky-l" style="background-image:url(' + X.bg + ')"><div class="ky-t"></div><div class="ky-r"></div><div class="ky-n" hidden>' + [2, 3, 4].map(function (n) { return '<button data-n="' + n + '" aria-label="' + n + '人">' + Array(n + 1).join('<i></i>') + '<b>' + n + '人</b></button>'; }).join('') + '</div><button class="ky-d" hidden aria-label="ならし"></button><div class="ky-a"></div></div>'); root.Bgm.play('town');
      X.on('#bk', function () { close(); X.back(); }); X.on('[data-n]', function (b) { pick(+b.dataset.n, Math.max(Date.now(), wantAt + 1)); H.poke(); draw(); }); X.on('.ky-d', drill); if (H) H.close(); var h = H = root.Heya.make({ room: 'kyo', me: mine(), zz: function () { return !!T.paused; }, pace: function () { return !net || Date.now() - net.t0 > 1800000 ? 0 : net.over() || net.K.ids.length < Math.max(want, 2) || Date.now() - net.t0 < 60000 ? 2500 : net.K.ids.length < MAXN ? 5000 : 0; },
        list: function (l, on, bz) { if (H !== h || net) return; if (h.err) return draw(); all = l; far = bz || []; sift(); l.forEach(function (q) { var n = (q.me || {}).n; if (Array.isArray(n) && typeof n[1] === 'number' && n[1] > wantAt && n[1] < Date.now() + 60000) pick(n[0], n[1]); }); draw(); }, msg: function (id, m) { if (H === h) hear(id, m); }, lost: function (id) { if (net) net.off(id, true); }, back: function (id) { if (net) net.off(id, false); },
        busy: function (l) { if (H === h && net) net.join(l); },
        lobby: function (id) { if (net && !net.over()) H.send(net.pass(), id, true); }, rest: function () {} }); if (!want) try { want = num(localStorage.kyo_n, MAXN); } catch (e) {} if (want < 2) want = 0; if (want && !wantAt) wantAt = 1; if (wantAt) H.me.n = [want, wantAt]; draw(); if (Yomi.auto && want) Yomi.say('みんなで バトル。ほかの こも、おなじ ボタンを おしてね。');
    }
    function sift() { busy = far.filter(function (id) { return !(skip[id] > Date.now()); }); }
    function rethink() { going = 0; asked = ''; if (H) H.me.r = 0; sift(); draw(); }   // 選ぶ所へもどる
    function pass(ids, ms) { ids.forEach(function (id) { skip[id] = Date.now() + ms; }); }
    function pick(n, at) { if (n !== 2 && n !== 3 && n !== 4) return; want = n; wantAt = at; H.me.n = [n, at]; try { localStorage.kyo_n = n; } catch (e) {} }
    function mine() { return Object.assign({ v: X.V }, X.me()); }
    function team() { return [{ id: H.id, me: mine(), my: 1 }].concat(all).sort(function (a, b) { return a.id < b.id ? -1 : 1; }).slice(0, MAXN); }
    var shown = '', acts = '';
    // だれが来ていないか・だれが待っているかは書かない
    function draw() {
      if (gone() || net || !H) return; var l = team(), out = !l.some(function (q) { return q.my; }), h, more; old = all.some(function (q) { return (q.me || {}).v !== X.V; }) || Date.now() - vx < 60000 ? old || Date.now() : 0;   // 版がちがう端末がいる：古い方は、自分で新しい版に替わって、ここへもどる（koushin.js）
      h = l.map(function (q, i) { return '<div class="ky-c' + (q.my ? ' my' : '') + '" style="--c:' + COL[i] + '">' + face(q.me || {}) + '<b>' + MARK[i] + (q.my ? ' あなた' : '') + '</b></div>'; }).join('');
      if (h !== shown) { more = shown && l.length > 1; shown = h; $('.ky-r').innerHTML = h; if (more) root.Sound.play('get'); }
      var on = busy.length > 0, full = !!want && l.length + busy.length >= want, stop = !!old || out || !!H.err, a = going || !want || stop ? '' : on ? full ? 'h' : waits ? 'h' : 'hw' : full ? 'g' : waits ? 's' : 'sw';
      $('.ky-n').hidden = waits || !!going || !!old || on; [].forEach.call($('.ky-n').children, function (b) { b.classList.toggle('on', +b.dataset.n === want); }); $('.ky-d').hidden = !waits || full && !on || !!going; if (!$('.ky-d').hidden && !$('.ky-d').firstChild) { $('.ky-d').innerHTML = '<img src="' + X.foePic(X.foes(1)[0]).wild + '" alt="">'; }
      if (acts !== a || !$('.ky-a').dataset.d) {
        acts = a; $('.ky-a').dataset.d = 1; $('.ky-a').innerHTML = (/g/.test(a) ? '<button class="go hot" id="kyg">はじめる</button>' : '') + (/s/.test(a) ? '<button class="go" id="kys">先に あそぶ</button>' : '') + (/h/.test(a) ? '<button class="go" id="kys">助けに行く</button>' : '') + (/w/.test(a) ? '<button class="go" id="kyw">みんなを まつ</button>' : '');
        X.on('#kyg', function () { start(team()); }); X.on('#kys', function () { going = Date.now(); help = busy.length > 0; call = 0; H.me.r = 1; H.poke(); draw(); ready(); }); X.on('#kyw', function () { waits = true; draw(); });
      }
      var w = old ? Date.now() - old > 45000 ? 'おうちの人に見せてね。<div class="sub">おうちの方へ：ゲームの新しさが、iPad ごとにちがいます。それぞれ開き直してください。</div>' : 'ゲームを新しくしているよ。<br>このまま、少し待ってね。' : H.err ? /NOLINK|KEY_NG/.test(H.err) ? 'この iPad は、まだつながっていません。<div class="sub">おうちの方へ：勉強アプリとつなぐ設定が必要です。</div>' : 'つながらない。もう少し待ってね。' : out ? '4人までだよ。次の回を待ってね。' : going ? 'もうすぐ始まるよ！' : !want ? '何人で遊ぶ？' : on ? '戦いが始まっているよ。<br>助けに行くと、みんなが強くなるよ！' : full ? l.length + '人そろったよ。「はじめる」を押そう！' : waits ? '敵を押して、技のならしをしよう！' : '先に遊んでも、待っても いいよ。<br>あとから来た子も、入れるよ。';
      if ($('.ky-t').dataset.t !== w) { $('.ky-t').dataset.t = w; $('.ky-t').innerHTML = w; if (!$('.ky-t .sub')) voice(w.replace(/<br>/g, ' ')); }
    }
    // 「先に あそぶ」を押した後：もう戦いがあれば助っ人に入る（返事が無ければ、10秒ごとに次の子にたのむ）。無ければ、同じころに押した子と一緒に始める
    function ready() {
      if (!going || net || night() || !H) return; if (old) return rethink(); if (H.err) { going = Date.now(); call = 0; return; }
      if (busy.length) { if (asked && Date.now() - call > 12000) { pass([asked], 30000); asked = ''; sift(); if (!busy.length) return rethink(); } if (!asked) { asked = busy.slice().sort()[calls++ % busy.length]; call = Date.now(); both({ k: 'in', me: mine() }, asked); } return; }
      if (help) return rethink();                             // 助けに行く先が無くなった時は、かってに1人で始めない
      var l = team().filter(function (q) { return q.my || (q.me || {}).r; }), t = Date.now() - going; if (!l.length || !team().some(function (q) { return q.my; })) return rethink(); if (t > 3500 && l[0].my || t > 9000) start(t > 9000 ? l.filter(function (q) { return q.my; }) : l);
    }
    // 待つ子のならし遊び。敵を押すと、自分の仲間が技を出す。問題もコインも無い
    function drill() {
      var b = $('.ky-d'), l = $('.ky-l'), c = $('.ky-c.my .ky-p'); if (!b || !c || Date.now() - lastD < 700) return; lastD = Date.now(); var o = l.getBoundingClientRect(), p = c.getBoundingClientRect(), q = b.getBoundingClientRect();
      root.Fx.play(l, { type: X.kind(X.me().f), lv: 1, a: [p.left - o.left + p.width / 2, p.top - o.top + p.height / 2 + l.scrollTop], b: [q.left - o.left + q.width / 2, q.top - o.top + q.height / 2 + l.scrollTop, q.width], gy: q.bottom - o.top + l.scrollTop }).then(function () { if (net || gone()) return; root.Sound.play('hit'); T.anim(b, [0, -5, 5, -5, 5, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 280); });
    }
    var lastD = 0;
    function both(m, id) { H.send(m, id, true); if (H.direct(id)) H.send(m, id); }   // 直接つながっていれば すぐ、そうでなくても中継で必ず届く
    function start(l) {
      if (net || !l.length) return; var m = { k: 'go', g: hex(), n: l.length, ids: l.map(function (q) { return q.id; }), who: l.map(function (q) { return q.me; }), foes: X.foes(LAST) };
      l.forEach(function (q) { if (!q.my) both(m, q.id); }); begin(m, H.id);
    }
    function hear(id, m) {
      if (!m) return; if (m.k === 'go') {                    // 2台が同時に押した時は、人数の多い方、同じなら番号の小さい端末の方にそろえる
        if (!good(m, H.id)) return; if (OVER[m.g]) { both({ k: 'won', g: m.g }, id); pass([id], 30000); if (!net && asked === id) rethink(); return; }   // もう勝った戦いに、まだ残っている子がいる
        m.who = m.who.map(clean); if (!net) return begin(m, id);
        if (m.g === net.g) { if (m.re) net.all2(m.re); return; } if ((net.ask === id && net.K.ids.length === 1 && Date.now() - net.t0 < 30000 || Date.now() - net.t0 < 10000 || !net.busy()) && (m.ids.length > net.K.ids.length || m.ids.length === net.K.ids.length && id < net.by)) { net.g = ''; begin(m, id); } return;
      }
      if (m.k === 'in') { if (!m.me || typeof m.me !== 'object') return; if (!net || net.over()) return both({ k: 'end' }, id); if (m.me.v !== X.V) return both({ k: 'ver', v: X.V }, id); var nw = net.add(id, m.me); if (net.has(id)) both(Object.assign(net.pass(), nw ? { nw: 1 } : {}), id); else both({ k: 'full', ids: net.K.ids }, id); return; }
      if (m.k === 'won') { if (net && m.g === net.g && net.has(id)) net.won(); return; }
      // 入れてもらえなかった：終わった戦い・満員・版ちがい（自分の方が古い時は、新しい版に替わる）
      if (/^(end|full|ver)$/.test(m.k)) { if (net || asked !== id) return; var up = m.k === 'ver' && +String(m.v).slice(3) > +X.V.slice(3); if (up) vx = Date.now(); pass(m.k === 'full' && Array.isArray(m.ids) ? m.ids.slice(0, MAXN) : [id], m.k === 'end' ? 12000 : 30000); asked = ''; sift(); if (!busy.length || up) rethink(); return; }
      if (m.k === 's' && net && m.g === net.g) net.hear(id, m);
    }

    // ---- 戦い ----
    function begin(m, by) {
      var n0 = m.n || m.ids.length, K = core(m.ids, H.id, n0), at = m.ids.indexOf(H.id), U = [], E = null, seen = 0, downs = 0, Q = [], run = true, e0 = {}, my = { n: 0, k: 0 }, lastSay = 0, ended = false, asking = false, did = 0, G = net = { t0: Date.now(), K: K, g: m.g, by: by, go: { k: 'go', g: m.g, n: n0, ids: m.ids, who: m.who, foes: m.foes } };
      var pal = m.who.map(function (w) { return X.palPic(w); }), hero = m.who.map(function (w, i) { return i === at ? X.myHero() : X.heroPic(w); }), foe = m.foes.map(function (f) { return X.foePic(f); }), kind = m.foes.map(function (f) { return X.kind(f.id); }), ar, cmd, base = 0;
      if (m.re) { m.ids.forEach(function (id) { if (m.re[id]) K.merge(id, m.re[id]); }); seen = Math.min(K.st, LAST - 1); downs = seen; }   // 読み直してもどって来た：ほかの子が覚えていた数から
      if (m.nw && !(m.re && m.re[H.id] && K.a[H.id].some(Boolean))) K.gift(); else m.nw = 0;   // 助っ人で来た
      H.lock(m.ids, m.g); X.log(m.ids.length);
      me = X.show('<div class="arena ky" style="background-image:url(' + X.bg + ')"><div class="plate ky-e"><b></b><div class="bar foe"><i></i></div></div><div class="ky-g">' + Array(K.full + 1).join('<i></i>') + '<span>みんなでためて、合体わざ！</span></div><div class="ky-s">' + CHEER.map(function (c, i) { return '<button data-c="' + i + '" class="novb" aria-label="おうえん">' + c + '</button>'; }).join('') + '</div><button id="bt" class="bkb">' + X.BKI + '</button></div><div class="cmd"></div>');
      X.live({ k: 'kyo', t: Date.now() }); X.quit({ say: 'ほかの子は、そのまま続けられるよ。', f: bye }); ar = $('.arena'); cmd = $('.cmd'); var here = me, dead = function () { return X.scene() !== here || net !== G; };
      // 自分でやめた：すぐ知らせる（中継だけの時も届くように、少し置いてから切る）
      function bye() { var h = H, x = Object.assign(state(), { x: 1 }); if (!h || ended) { X.unlive(); return close(); } h.fast(x); h.send(x, null); H = net = null; close(); setTimeout(h.close, 4000); X.unlive(); }
      X.on('#bt', async function () { T.pause(true); var r = await X.ask('やめて、もどる？<div class="sub">ほかの子は、そのまま続けられるよ。</div>', ['つづける', 'もどる']); if (dead()) return; T.pause(false); if (r === 1) { bye(); X.back(); } });
      X.on('[data-c]', function (b) { if (Date.now() - lastSay < 2500) return; lastSay = Date.now(); my.n++; my.k = +b.dataset.c; cheer(at, my.k); tell(); });

      var B = root.Koe.make(X, { K: K, g: m.g, id: H.id, pal: pal[at].idle, ids: function () { return m.ids; }, arena: function () { return ar; }, cmd: function () { return cmd; }, foe: function () { return E; }, boss: function () { return seen === LAST - 1 && !ended && !run0; }, unit: function () { var u = U[at], c = mid(u.p, u.o); return [c[0], c[1]]; }, face: function (id) { var i = m.ids.indexOf(id); return { hero: hero[i].idle, pal: pal[i].idle, flip: pal[i].flip, c: COL[i], mark: MARK[i], name: X.name(X.fr(m.who[i])) }; },
        call: function (l) { l.forEach(function (id) { var u = U[m.ids.indexOf(id)]; if (u) T.anim(u.o, [0, -14, 0, -9, 0].map(function (v) { return { transform: 'translateY(' + v + '%)' }; }), 900); }); },
        direct: function (id) { return H && H.direct(id); }, tell: tell, settle: settle, dead: dead, hex: hex }), run0 = false;   // run0＝敵が入れ替わる間
      function z(i) { return i === at ? 1 : 0.86; }
      function unit(id, i) { var o = el('<div class="ky-u' + (i === at ? ' my' : '') + '" style="--c:' + COL[i] + '">' + X.unit('ky-uh', { idle: hero[i].idle, attack: hero[i].attack, joy: hero[i].joy, body: hero[i].body }, '') + X.unit('ky-up', { idle: pal[i].idle, attack: pal[i].attack, joy: pal[i].joy, flip: pal[i].flip, lay: pal[i].lay, wd: pal[i].wd }, '') + '<b>' + MARK[i] + (i === at ? ' あなた' : '') + '</b></div>'); ar.appendChild(o); U.push({ o: o, h: $('.ky-uh', o), p: $('.ky-up', o) }); }
      m.ids.forEach(unit);
      // 自分は手前の左。ほかの子は後ろに並ぶ
      function place() {
        if (dead()) return ro.disconnect(); var N = U.length, w = ar.clientWidth, h = ar.clientHeight, flat = h < 330, top = flat ? 34 : 92, H1 = h - top, s = Math.min(H1 * (N > 2 ? 0.45 : 0.6), w * (N > 2 ? 0.19 : 0.23)), k = 0, big = pal[at].st > 2, spot = N < 3 ? [big ? [0.31, 0.5] : [0.24, 0.35]] : [big ? [0.3, 0.28] : [0.25, 0.2], [0.07, 0.92], [big ? 0.34 : 0.31, 1.05]];   // big＝自分の仲間が大きい時は、となりの子の顔にかぶらないよう、少し右へ
        base = h * 0.97;
        U.forEach(function (u, i) { var q = i === at ? [0.02, 0] : spot[k++], a = s * z(i), x = w * q[0], y = base - s * q[1]; u.o.style.cssText = '--c:' + COL[i] + ';left:' + x + 'px;top:' + (y - a) + 'px;width:' + a * 1.36 + 'px;height:' + a + 'px;z-index:' + (3 + Math.round(y / h * 4)); u.h.style.cssText = 'left:0;top:0;width:' + a + 'px;height:' + a + 'px'; var pi = $('img', u.p), hi = $('img', u.h), pz = a * 0.72, pb = pi && root.Ookisa && root.Ookisa.box(pi), hx = pb && root.Ookisa.box(hi); if (pb && hx) pz = Math.min(root.Ookisa.size(pi, pal[i].st, 'cave', a * (hx[3] - hx[1]) * (hero[i].body ? hero[i].body[3] : 1)), (y - top * 0.6) / (pb[3] - pb[1])); var pl = pb ? a * 0.55 - (pal[i].flip ? 1 - pb[2] : pb[0]) * pz : a * 0.62; u.p.style.cssText = 'left:' + pl + 'px;top:' + (a - pz + pz * 0.047 - 4) + 'px;width:' + pz + 'px;height:' + pz + 'px'; u.h.style.zIndex = 3; });
        if (E) { var e = Math.min(H1 * (seen === LAST - 1 ? 1 : 0.78), w * (seen === LAST - 1 ? 0.48 : 0.38)); E.style.cssText = 'left:' + (w - 58 - e) + 'px;top:' + (base - e) + 'px;width:' + e + 'px;height:' + e + 'px;z-index:3'; }
      }
      var ro = new ResizeObserver(place); ro.observe(ar);
      function mid(u, o) { return [u.offsetLeft + (o ? o.offsetLeft : 0) + u.offsetWidth / 2, u.offsetTop + (o ? o.offsetTop : 0) + u.offsetHeight / 2, u.offsetWidth]; }
      function hud() {
        if (dead()) return; var st = Math.min(seen, LAST - 1); $('.ky-e i').style.width = K.hp(st) / K.max(st) * 100 + '%';
        var fl = K.st < LAST ? K.fill(K.st) : 0; [].forEach.call(ar.querySelectorAll('.ky-g i'), function (d, i) { d.classList.toggle('on', i < fl); }); U.forEach(function (u, i) { u.o.classList.toggle('off', !!K.off[m.ids[i]]); });
        var t = ended ? 'やったね！' : 'みんなでためて、合体わざ！', s = $('.ky-g span'); if (s.dataset.t !== t) { s.dataset.t = t; s.textContent = t; }
      }
      function enter() { run0 = true;
        if (E) E.remove(); var a = foe[seen], boss = seen === LAST - 1; E = el(X.unit('foe', { idle: a.wild, attack: a.attack, hit: a.hit || a.wild, out: a.ko, lay: a.lay, wd: a.wd }, '')); ar.appendChild(E); place(); $('.ky-e b').innerHTML = X.blk(kind[seen]) + ' ' + (boss ? 'でっかい ' : '') + X.name(m.foes[seen].id) + ' <small>' + (seen + 1) + '／' + LAST + '</small>'; hud(); root.Sound.play(boss ? 'charge' : 'put'); root.Bgm.play(boss ? 'boss' : 'battle');
        return T.anim(E, [{ opacity: 0, transform: 'translateX(40%)' }, { opacity: 1, transform: 'none' }], 420).then(function () { run0 = false; B.sync(); });
      }
      function shake(big) { var d = big ? 6 : 4; X.pose(E, 'hit'); return T.anim(E, [0, -d, d, -d, d, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 280).then(function () { X.pose(E, 'idle'); }); }
      function cheer(i, k) { var u = U[i], d; if (!u || !CHEER[k]) return; d = el('<div class="ky-b">' + CHEER[k] + '</div>'); u.o.appendChild(d); root.Sound.play('tap'); setTimeout(function () { d.remove(); }, 1500); }
      // 攻撃1回。弱い時は小さく、自分がまちがえた時は構えるだけ。ほかの子の まちがいは、小さい攻撃に見せる（だれがまちがえたか、分からないように）
      async function hit(i, p) {
        var u = U[i], f = pal[i], mo = f.mouth || X.mouth, c = mid(u.p, u.o), b = mid(E); if (!p && i === at) { X.pose(u.p, 'attack'); await T.wait(260); if (!dead()) X.pose(u.p, 'idle'); return; }
        X.pose(u.h, 'attack'); X.pose(u.p, 'attack'); await root.Fx.play(ar, { type: X.kind(m.who[i].f), lv: p > 1 ? 2 : 1, a: [u.o.offsetLeft + u.p.offsetLeft + c[2] * (f.flip ? 1 - mo[0] : mo[0]), u.o.offsetTop + u.p.offsetTop + c[2] * mo[1]], b: b, gy: base }); if (dead()) return;
        root.Sound.play(p > 1 ? 'big' : 'hit'); hud(); await shake(); if (dead()) return; X.pose(u.h, 'idle'); X.pose(u.p, 'idle');
      }
      // 助っ人が来た：前の子は動かさず、大きい字と声で知らせる
      async function helper(i) {
        var g = el('<div class="hgo ky-m"><b>助っ人が 来た！</b></div>'), u = U[i]; ar.appendChild(g); root.Sound.play('friend'); voice(i === at ? 'たすけに きたよ！' : 'すけっとが きた！'); said = ''; X.pose(u.h, 'joy'); X.pose(u.p, 'joy');
        T.anim(u.o, [{ transform: 'translateX(-120%)' }, { transform: 'none' }], 500); await T.anim(g, [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.2 }, { opacity: 1, transform: 'scale(1)', offset: 0.85 }, { opacity: 0 }], 1500, { fill: 'forwards', keep: true }); g.remove(); if (dead()) return; X.pose(u.h, 'idle'); X.pose(u.p, 'idle');
      }
      async function combo() {
        var g = el('<div class="hgo ky-m"><b>合体わざ！</b></div>'), b = mid(E), l = U.filter(function (u, i) { return !K.off[m.ids[i]]; }); ar.appendChild(g); root.Sound.play('charge'); l.forEach(function (u) { X.pose(u.h, 'joy'); X.pose(u.p, 'attack'); });
        T.anim(g, [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 1, transform: 'scale(1)', offset: 0.8 }, { opacity: 0 }], 1100, { fill: 'forwards', keep: true }).then(function () { g.remove(); });
        await Promise.all(U.map(function (u, i) { if (K.off[m.ids[i]]) return; var c = mid(u.p, u.o); return T.wait(300 + i * 120).then(function () { if (!dead()) return root.Fx.play(ar, { type: X.kind(m.who[i].f), lv: 1, a: [c[0], c[1]], b: b, gy: base }); }); })); if (dead()) return;
        root.Sound.play('big'); hud(); await shake(true); if (!dead()) l.forEach(function (u) { X.pose(u.h, 'idle'); X.pose(u.p, 'idle'); });
      }
      async function down() {
        E.classList.remove('idle'); E.classList.add('out'); X.pose(E, 'out'); U.forEach(function (u) { X.pose(u.h, 'joy'); X.pose(u.p, 'joy'); }); root.Sound.play('win'); X.met(m.foes[seen].id); await T.wait(1100); if (dead()) return;
        if (seen >= LAST - 1) { ended = true; H.me.e = 1; tell(); H.poke(); if (!asking) finish(); else { $('.ky-g').classList.add('ky-e1'); $('.ky-g span').textContent = 'たおした！ 最後の1問、ゆっくりどうぞ'; voice('たおした！ さいごの 1もん、ゆっくり どうぞ。'); } return; } seen++; U.forEach(function (u) { X.pose(u.h, 'idle'); X.pose(u.p, 'idle'); }); await enter();
      }
      // 絵は1つずつ順に見せる。たまった時は、ほかの子の攻撃の絵をはぶく（数は合っている）
      async function show() {
        if (run) return; run = true; while (!dead() && Q.length) { var q = Q.shift(); if (q.k === 'help') await helper(q.i); else if (q.k === 'hit') { if (Q.length > 3 && q.i !== at) { hud(); continue; } await hit(q.i, q.p); } else if (q.k === 'combo') await combo(); else await down(); } run = false; if (!dead() && !ended) hud();
      }
      function settle() { var x, n = 0; while (n++ < 40 && (x = K.next())) { if (x === 'down') put(); else if (!Q.some(function (q) { return q.k === 'combo'; })) Q.push({ k: x }); } while (downs < K.st) put(); hud(); show(); }
      function put() { downs++; Q.push({ k: 'down' }); }
      function state() { return Object.assign({ k: 's', g: m.g, e: [my.n, my.k], w: G.all(), j: m.ids.slice(n0).map(function (id, i) { return [id, m.who[n0 + i]]; }) }, { b: B.pack() }, K.pack(), night() ? { x: 1 } : {}); }
      function tell() { H.fast(state()); }
      G.busy = function () { return K.a[H.id].some(Boolean); };
      G.over = function () { return ended; };
      G.won = function () { if (!ended) { K.st = LAST; settle(); } };   // ほかの子は、もう勝っていた
      // ほぼ同時に「先に あそぶ」を押して、別々に1人で始まった時：番号の大きい方が、小さい方の戦いへ移る
      G.join = function (l) { var id = l.slice().sort()[0]; if (!id || id > H.id || ended || m.ids.length > 1 || Date.now() - G.t0 > 20000 || G.ask && Date.now() - G.askAt < 6000) return; G.ask = id; G.askAt = Date.now(); both({ k: 'in', me: mine() }, id); };
      G.has = function (id) { return m.ids.indexOf(id) >= 0; };
      G.pass = function () { return Object.assign({}, G.go, { re: G.all() }); };   // 入る子・もどる子に渡す物
      // 助っ人を足す。知らせ（state の j）にも入れるので、1台が足せば全員に広がる
      G.add = function (id, w) {
        if (ended || !/^[0-9a-f]{12}$/.test(id) || !w || typeof w !== 'object' || G.has(id) || m.ids.length >= MAXN) return false; var i = m.ids.length; w = clean(w); K.add(id); m.who.push(w); pal.push(X.palPic(w)); hero.push(X.heroPic(w)); H.lock(m.ids, m.g); unit(id, i); place(); Q.push({ k: 'help', i: i }); X.load([hero[i].idle, hero[i].attack, pal[i].idle, pal[i].attack].filter(Boolean)); tell(); show(); return true;
      };
      G.all = function () { var o = {}; m.ids.forEach(function (id) { o[id] = { st: K.st, o: K.o, a: K.a[id], h: K.h[id], c: K.c }; }); return o; };
      G.hear = function (id, x) {
        if (Array.isArray(x.j)) x.j.slice(0, MAXN).forEach(function (q) { if (Array.isArray(q)) G.add(q[0], q[1]); });
        var i = m.ids.indexOf(id); if (i < 0 || i === at) return; if (x.x) { K.merge(id, x); B.left(id); G.off(id, true); B.sync(); return; } if (K.off[id]) G.off(id, false); var was = K.st, d = K.merge(id, x), e = Array.isArray(x.e) ? x.e : [0, 0]; if (e0[id] != null && e[0] > e0[id]) cheer(i, e[1] | 0); e0[id] = e[0] | 0;
        if (d.n && !ended) Q.push({ k: 'hit', i: i, p: d.p }); if (d.c && !ended) Q.push({ k: 'combo' }); if (x.w) G.all2(x.w); else settle(); B.sync(); B.hear(id, x.b); if (K.st !== was) tell();
      };
      // ほかの子が覚えている、全員の数（自分の分も）。開き直した子は、これで元の続きになる
      G.all2 = function (o) { if (!o || typeof o !== 'object') return; m.ids.forEach(function (id, i) { var d = K.merge(id, o[id]); if (d.n && !ended && i !== at) Q.push({ k: 'hit', i: i, p: d.p }); }); settle(); };
      G.off = function (id, v) { if (m.ids.indexOf(id) < 0 || id === H.id || !!K.off[id] === v) return; if (v) K.off[id] = 1; else delete K.off[id]; if (!ended) settle(); };
      var beat = 0, nz = false; G.B = B; G.tick = function () { B.tick(); if (++beat % 4 === 0 || night() !== nz) { nz = night(); tell(); } };

      async function loop() {
        cmd.innerHTML = '<div class="hd"><span class="grow">' + (waits && !m.nw ? '待ってくれて ありがとう！' : 'みんなで力を合わせよう！') + '</span></div>'; if (Yomi.auto) Yomi.say(waits && !m.nw ? 'まってくれて ありがとう！' : 'みんなで たたかおう！'); await X.load([].concat.apply([], hero.map(function (a, i) { return [a.idle, a.attack, pal[i].idle, pal[i].attack]; })).concat(foe[seen].wild, foe[seen].ko).filter(Boolean)); if (dead()) return; place(); await enter(); if (m.nw) Q.unshift({ k: 'help', i: at }); run = false; if (!dead()) X.load(foe.map(function (f) { return f.wild; })); settle(); tell(); await T.wait(500); if (!dead() && !ended && !K.st && !did && !m.re) { await B.himitsu(); if (dead()) return; }
        while (!dead() && !ended && K.st < LAST) {
          if (K.up()) { while (!dead() && !ended && (run || Q.length || seen < K.st)) await T.wait(150); if (dead() || ended) return; if (K.up()) { await B.gate(); if (dead()) return; cmd.innerHTML = '<div class="hd"><span class="grow">今だ！ みんなで こうげき！</span></div>'; await T.wait(1200); } continue; }
          asking = true; var r = await X.quiz(cmd); if (dead()) return; asking = false; if (r) did++; if (ended) return finish(); if (!r) continue; X.live({ k: 'kyo', t: Date.now() });
          var p = r.pts; if (K.answer(p) < 0) break; Q.push({ k: 'hit', i: at, p: p }); settle(); tell(); cmd.innerHTML = '<div class="hd"><span class="grow">' + (p ? 'こうげきだ！' : 'だいじょうぶ、次もいっしょに！') + '</span></div>'; await T.wait(1000);
        }
      }
      async function finish() {
        if (G.fin) return; G.fin = 1; B.close(); OVER[m.g] = 1; tell(); hud(); cmd.innerHTML = '<div class="hd"><span class="grow">みんなで たおした！</span></div>'; X.unlive(); var c = X.done(did + K.a[H.id].reduce(function (a, b) { return a + b; }, 0), m.g); X.quit(null); root.Bgm.play('win'); if (Yomi.auto) Yomi.say(K.o ? 'みんなで たおした！ やったね！ さっきの バリア、どうやって あけたの？ みんなで はなしてみてね。' : 'みんなで たおした！ やったね！');
        var i = await X.ask('<b>みんなで たおした！</b>' + (K.o ? '<div class="koe-f">さっきの バリア、どうやって あけたの？</div>' : '') + '<div class="ky-w">' + m.who.map(function (w, i) { return '<span>' + '<img class="' + (pal[i].flip ? 'fl' : '') + '" src="' + pal[i].joy + '" alt=""></span>'; }).join('') + '</div>' + (c ? X.coins('＋' + c) : '<div class="sub">今日のコインは、もう終わり</div>'), ['もう1回', X.boken() + '冒険へもどる'], 'nw'); if (dead()) return; if (i === 1) close(); await X.grew(); close(); if (i === 0) X.again(); else X.back();
      }
      loop();
    }
    lobby(); return J;
  }
  var Kyo = root.Kyo = { open: open, Core: Core, now: null };
})(this);
