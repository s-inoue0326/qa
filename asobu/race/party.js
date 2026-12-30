// 1台の画面を分けて、2〜4人で いっしょに走る：参加する → 1人ずつの問題（同時に）→ レース → 結果。コントローラーを使う
// race.js から RaceParty.make(A) で作る。A は race.js の道具。レースの計算は core.js（humans）、絵は view.js（split）
(function (root) {
  'use strict';
  var COL = ['#ff7a1a', '#2f7dff', '#16a05a', '#b04fd8'], NIN = ['1人《ひとり》目《め》', '2人《ふたり》目《め》', '3人《さんにん》目《め》', '4人《よにん》目《め》'];   // ミニゲーム（mini/）と同じ色と呼び方
  var LVS = 'kabcd', STEP = { a: [2, 3, 4, 16], b: [5, 6, 7, 9], c: [8, 17, 18, 21, 23], d: [22, 25, 33, 38, 41] };   // k＝はじめて（数える）、a〜d＝1〜4年の問題の段（js/quiz.js）
  var HELP = ['自分《じぶん》で', 'おたすけ', 'おまかせ'], WHO = ['boy_fudan', 'girl_fudan_twin5', 'unicorn', 'phoenix', 'ghost', 'grass', 'ice', 'metal', 'water'], ASKS = 4, SLOW = 40;
  function clampI(x, n) { return (x % n + n) % n; }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  // 「はじめて」：数を数える、次の数
  function first() { var n, c, x; if (Math.random() < 0.7) { n = 1 + Math.floor(Math.random() * 6); x = { q: '●●●●●●'.slice(0, n) + ' は いくつ？', a: String(n) }; x.full = '●●●●●●'.slice(0, n) + ' は ' + n; } else { n = 2 + Math.floor(Math.random() * 7); x = { q: (n - 1) + ' の つぎは？', a: String(n) }; x.full = (n - 1) + ' の つぎは ' + n; } c = n < 2 ? [1, 2, 3] : [n - 1, n, n + 1]; x.c = c.map(String).sort(function () { return Math.random() - 0.5; }); return x; }
  function quiz(lv) { if (lv === 'k' || !root.Quiz) return first(); for (var i = 0, x; i < 60; i++) { x = root.Quiz.make(pick(STEP[lv]), Math.random); if (x.q.length <= 16 && x.c.every(function (c) { return c.length <= 7; })) return x; } return x; }
  // 2人目からの問題の難しさ（o＝{ lv, r, w, n: 合った数 }）。選ばせず、正誤で合わせる。まだ1問も合っていない間は 1回外れたら下げ、そのあとは 2問続けて外れたら下げ、5問続けて合ったら上げる
  function fitLv(o, ok) { var i = Math.max(0, LVS.indexOf(o.lv)); o.r = ok ? (o.r || 0) + 1 : 0; o.w = ok ? 0 : (o.w || 0) + 1; if (ok) o.n = (o.n || 0) + 1; if (o.w >= (o.n ? 2 : 1)) { i = Math.max(0, i - 1); o.w = 0; } if (o.r >= 5) { i = Math.min(4, i + 1); o.r = 0; } o.lv = LVS[i]; return o; }
  // 画面の分け方。l＝[[x, y, 幅, 高さ], …]。2人は 横長なら左右・縦長なら上下、3人と4人は 4つに分ける（3人のときの残りは 地図）
  function rects(n, W, H) {
    var w = Math.floor(W / 2), h = Math.floor(H / 2), g = 2; if (n === 2) return W >= H ? [[0, 0, w - g, H], [w + g, 0, W - w - g, H]] : [[0, 0, W, h - g], [0, h + g, W, H - h - g]];
    return [[0, 0, w - g, h - g], [w + g, 0, W - w - g, h - g], [0, h + g, w - g, H - h - g], [w + g, h + g, W - w - g, H - h - g]].slice(0, n);
  }
  function make(A) {
    var F = A.F, S = A.S, el = A.el, P = { on: false, stage: '' }, seats = [], old = [], cpu = [], box = null, panes = [], hudOld = [], half = false, was = {}, lits = null, lock = null, slowT = 0, my = 0;
    function awake(on) { if (!on || lock) { if (lock) try { lock.release(); } catch (e) {} lock = null; if (!on) return; } if (P.on && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (l) { if (P.on) lock = l; else l.release(); }).catch(function () {}); }   // 画面にさわらないので、消えないようにする
    function seen() { if (P.on && !document.hidden) awake(true); }
    P.men = function () { return P.stage === 'lobby' ? 4 : seats.length; }; P.cols = function () { return COL.slice(0, P.men()); };
    P.ids = function () { var l = seats.map(function (s) { return s.who; }); if (P.stage === 'lobby') while (l.length < 4) l.push(WHO[l.length]); if (!cpu.length || cpu.length !== 6 - l.length) cpu = A.cast().slice(1).filter(function (c) { return l.indexOf(c) < 0; }).slice(0, 6 - l.length); return l.concat(cpu); };
    P.core = function () { return { humans: P.men(), lits: P.stage === 'lobby' ? null : lits, grid: P.stage === 'lobby' ? null : seats.map(spot), assists: seats.map(function (s) { return s.help; }) }; };

    function spot(s) { return s.muryo ? 1 : A.share(s.log || [], ASKS); }
    // 問題の間：正解した分だけ、自分の画面の車が前へ進む（s.go＝いま向かう場所）
    P.slide = function (dt) { var g = A.g(); if (P.stage !== 'ask' || !g || g.men.length !== seats.length) return; seats.forEach(function (s, i) { if (s.fin && free) return; if (g.slide(i, s.go || 0, dt)) still = 0; var b = panes[i].querySelector('.rc-up b'), k = g.karts[i].rank; if (b && b.dataset.v !== String(k)) { b.dataset.v = k; b.innerHTML = k + '<small>位</small>'; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }); };
    // スタートダッシュ：まだ なれていない人がいるか・光らせる所
    function fresh(s, i) { return A.dash.fresh(i ? s.who : ''); }
    P.newbie = function () { return seats.some(fresh); };
    P.cue = function (st) { if (P.stage !== 'race') return; panes.forEach(function (p, i) { var s = seats[i], b = p.querySelector('.rc-pa'); if (!b) return; var c = 'rc-pa ' + (st === 's0' || st === 's1' ? s.press != null ? 's2' : st : st) + (st ? ' see' : '') + (fresh(s, i) ? ' nw' : ''); if (b.className !== c) b.className = c; }); };

    // ---- 画面 ----
    function layout() {
      still = 0;
      if (!P.on) return; var W = el.clientWidth, H = el.clientHeight, n = P.men(), l = rects(n, W, H); A.view().split(l); panes.forEach(function (p, i) { var r = l[i], f = Math.max(0.5, Math.min(1.25, Math.min(r[2] / 420, r[3] / 400))); p.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + r[3] + 'px;--f:' + f + ';--c:' + COL[i]; p.classList.toggle('bot', r[1] > 0); p.classList.toggle('rt', r[0] > 0); p.classList.toggle('sm', f < 0.7); });
      box.className = 'rc-pt n' + n + (W >= H ? ' yoko' : ' tate') + ' ' + P.stage; box.style.setProperty('--m', Math.min(W, H) / 810);
    }
    P.size = layout;
    function build(stage) { P.stage = stage; A.off(); if (box) box.remove(); box = document.createElement('div'); panes = []; hudOld = []; for (var i = 0; i < P.men(); i++) { var p = document.createElement('div'); p.className = 'rc-pp'; box.appendChild(p); panes.push(p); hudOld.push({}); } el.insertBefore(box, el.querySelector('canvas').nextSibling); layout(); }
    function badge(i) { return '<i class="rc-nb" aria-label="' + (i + 1) + '人目">' + (i + 1) + '</i>'; }
    function set(i, k, v, f) { if (hudOld[i][k] !== v) { hudOld[i][k] = v; f(v); } }

    // ---- 入力：コントローラー1つ＝1人。half のときは、つながった左右の Joy-Con を 立てて持ち、2人で分ける ----
    function read(p, side) {
      var v = function (i) { return !!(p.buttons[i] && p.buttons[i].pressed); }, ax = p.axes, x, y, n = {}, m, dz = function (q) { return Math.abs(q) > 0.16 ? q : 0; };
      if (side) { var L = side === 'L'; x = ax[L ? 0 : 2] || 0; y = ax[L ? 1 : 3] || 0; n.A = L ? v(12) || v(13) || v(14) || v(15) : v(0) || v(1) || v(2) || v(3); n.R = v(L ? 4 : 5); n.L = v(L ? 6 : 7); n.P = v(L ? 8 : 9); n.x = dz(x); n.y = y; }
      else { m = A.known(p.id); if (m == null && (v(0) || v(1))) A.learn(p.id, m = v(1) ? 1 : 0); m = m || 0; x = ax[0] || 0; y = ax[1] || 0; n.A = v(m); n.B = v(1 - m); n.X = v(m ? 3 : 2); n.L = v(4) || v(6); n.R = v(5) || v(7); n.P = v(9) || v(8); n.x = v(14) ? -1 : v(15) ? 1 : dz(x); n.y = v(12) ? -1 : v(13) ? 1 : y; }
      n.l = n.x < -0.5; n.r = n.x > 0.5; n.u = n.y < -0.6; n.d = n.y > 0.6; return n;
    }
    P.pads = function () {
      var l = navigator.getGamepads ? [].filter.call(navigator.getGamepads(), function (q) { return q && q.connected; }) : [], now = {}, used = {}; seats.forEach(function (s) { used[s.key] = s; });
      l.forEach(function (p) { (half ? ['L', 'R'] : ['']).forEach(function (d) { now[p.index + d] = { n: read(p, d), id: p.id, d: d }; }); });
      if (P.stage === 'lobby') { var c = box.querySelector('[data-n]'); if (c && c.textContent !== String(l.length)) c.textContent = l.length; }
      Object.keys(now).forEach(function (key) {
        var n = now[key].n, o = was[key] || {}, s = used[key], ov = el.querySelector('.rc-ov'); if (s) s.n = n;
        ['l', 'r', 'u', 'd', 'A', 'B', 'P'].forEach(function (k) {
          if (!n[k] || o[k]) return; if (!s) { if (k === 'A' && !(ov && P.stage === 'lobby')) s = join(key, now[key]); else if (k === 'B' && P.stage === 'lobby' && !seats.length) A.menu(); return; }   // 参加していない物は、A だけを受ける
          if (s.lost) { if (k === 'A') { s.lost = false; A.snd('get'); gap(); } return; } if (k === 'P') return stop(); if (ov && P.gone() && k === 'A') { var cu = ov.querySelector('.rc-cur'); if (!cu || cu.classList.contains('go')) return; } if (ov) return A.press(k); if (P.stage === 'lobby') choose(seats.indexOf(s), k); else if (P.stage === 'ask') answer(seats.indexOf(s), k);
        });
      });
      was = {}; Object.keys(now).forEach(function (k) { was[k] = now[k].n; });
      seats.slice().forEach(function (s) { if (!now[s.key]) lost(s); }); if (P.stage === 'race' && P.gone() && (A.mode() === 'race' || A.mode() === 'count')) A.pause();
    };
    P.gone = function () { return seats.some(function (s) { return s.lost; }); }; P.idle = function () { was = {}; seats.forEach(function (s) { s.n = {}; }); };
    function stop() { if (P.stage === 'ask') { if (el.querySelector('.rc-ov')) return; A.sure(function () { mid = true; P.open(); }, A.off, true); } else if (P.stage === 'race') A.pause(); }
    // コントローラーが切れた：参加の画面では ぬける。始まったあとは止めて、つなぎ直したコントローラーの A を待つ
    function lost(s) {
      s.n = {}; if (P.stage === 'lobby') return leave(seats.indexOf(s)); if (s.lost) return; s.lost = true; gap();
    }
    function gap() { var b = el.querySelector('.rc-gone'), l = seats.map(function (s, i) { return s.lost ? NIN[i] : ''; }).filter(Boolean).slice(0, 1); if (b) b.remove(); if (!l.length || P.stage === 'end') return; b = document.createElement('div'); b.className = 'rc-gone'; b.setAttribute('role', 'status'); b.innerHTML = F(l[0] + 'のコントローラーが切《き》れた。<br>つないで、Aを押《お》してね'); el.appendChild(b); }

    // ---- 参加の画面 ----
    function join(key, p) {
      var i, s; if (P.stage !== 'lobby') { s = seats.filter(function (q) { return q.lost; })[0]; if (!s) return null; s.key = key; s.lost = false; s.n = p.n; gap(); A.snd('get'); return s; }
      if (seats.length > 3) return null; i = seats.length; var o = old[i] || {}, girl = /^girl/.test(S.who); s = { key: key, side: p.d, n: p.n, who: o.who || (i === 0 ? S.who : i === 1 ? (girl ? 'boy_fudan' : 'girl_fudan_twin5') : WHO[i]), help: o.help == null ? 1 : o.help, row: 0, ok: false }; seats.push(s); A.snd('get'); A.view().swap(i, s.who); lobby(); return s;
    }
    function leave(i) { if (!i) mid = false; old[i] = null; seats.splice(i, 1); seats.forEach(function (s, k) { s.ok = false; }); seats.forEach(function (s, k) { A.view().swap(k, s.who); }); A.snd('put'); lobby(); }
    function list(i) { var l = WHO.slice(); if (l.indexOf(S.who) < 0) l.unshift(S.who); return l; }
    function name(id) { return A.NAME[id.split('_')[0]]; }
    function shift(i, row, d) {
      var s = seats[i], l; if (!s || s.ok) return; s.row = row; if (row === 0) { l = list(i); s.who = l[clampI(l.indexOf(s.who) + d, l.length)]; A.view().swap(i, s.who); } else s.help = clampI(s.help - d, 3); A.snd('tap'); lobby();
    }
    function choose(i, k) {
      var s = seats[i]; if (k === 'A') { if (!s.ok) { s.ok = true; A.snd('friend'); return lobby(); } if (all()) begin(); return; }
      if (k === 'B') { if (s.ok) { s.ok = false; return lobby(); } return leave(i); }
      if (s.ok) { if (s.side && k === 'd') { s.ok = false; lobby(); } return; } if (k === 'u' || k === 'd') { s.row = clampI(s.row + (k === 'd' ? 1 : -1), 2); A.snd('tap'); return lobby(); } if (k === 'l' || k === 'r') shift(i, s.row, k === 'r' ? 1 : -1);
    }
    function all() { return seats.length > 1 && seats.every(function (s) { return s.ok; }); }
    function lobby() {
      panes.forEach(function (p, i) {
        var s = seats[i], R; if (!s) { p.className = p.className.replace(/ ?(in|ok)\b/g, ''); p.innerHTML = F('<div class="rc-jo">' + badge(i) + '<p><b>A</b>を押《お》すと参加《さんか》</p></div>'); return; }
        R = [['キャラ', name(s.who)], ['ハンドル', HELP[s.help]]]; p.classList.add('in'); p.classList.toggle('ok', s.ok);
        p.innerHTML = F('<div class="rc-jh">' + badge(i) + (s.side ? '<span>' + (s.side === 'L' ? '左《ひだり》のJoy-Con' : '右《みぎ》のJoy-Con') + '</span>' : '') + '</div><div class="rc-jb">' + (s.ok ? '<p class="rc-jk">準備《じゅんび》OK！</p>' : R.map(function (r, k) { return '<div class="rc-jr' + (s.row === k ? ' cur' : '') + '"><span>' + r[0] + '</span><button data-r="' + k + '" data-d="-1" aria-label="前">◀</button><b>' + r[1] + '</b><button data-r="' + k + '" data-d="1" aria-label="次">▶</button></div>'; }).join('') + '<p class="rc-jn"><b>A</b>で決定《けってい》' + (i ? '' : '（1人《ひとり》目《め》は、このiPadの人《ひと》）') + '</p>') + '</div>');
      });
      var m = box.querySelector('.rc-mid'); if (!m) { m = document.createElement('div'); m.className = 'rc-mid'; box.appendChild(m); m.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; A.snd('tap'); if (b.dataset.half != null) { half = !half; seats = []; was = {}; P.open(); } else if (b.dataset.go != null) begin(); }); }
      m.innerHTML = F(all() ? '<button class="go" data-go>スタート</button><p>だれかがもう一度《いちど》<b>A</b></p>' : '<p>つながっているコントローラー <b data-n>' + Object.keys(was).length / (half ? 2 : 1) + '</b></p><p>' + (half ? '立《た》てて持《も》つよ' : seats.length === 1 ? 'あと1人《ひとり》で始《はじ》められる' : seats.length ? '全員《ぜんいん》がAを押《お》すと始《はじ》まる' : '2人《ふたり》から走《はし》れる') + '</p><div><button data-half class="' + (half ? 'on' : '') + '" aria-pressed="' + half + '">2本《ほん》1組《くみ》を2人《ふたり》で使《つか》う</button></div>');
    }
    function tap(e) { var b = e.target.closest('.rc-pp [data-r]'); if (b) shift(panes.indexOf(b.closest('.rc-pp')), +b.dataset.r, +b.dataset.d); }
    P.open = function () { var id = ++my; if (!P.on) document.addEventListener('visibilitychange', seen); P.on = true; awake(true); A.clear(); A.mode('ask'); A.quiet(); el.removeEventListener('click', tap); el.addEventListener('click', tap); seats.forEach(function (s) { s.ok = false; s.lost = false; }); cpu = []; build('lobby'); box.appendChild(A.bk(A.menu)); gap(); lobby(); return A.prepare().then(function () { if (id === my) layout(); }, function () {}); };
    P.close = function () { if (!P.on) return; my++; P.on = false; document.removeEventListener('visibilitychange', seen); awake(false); keep(); if (box) box.remove(); box = null; P.stage = ''; el.removeEventListener('click', tap); var b = el.querySelector('.rc-gone'); if (b) b.remove(); A.view().split(null); };
    // 1人目は この iPad の子＝いつもの問題（記録に残る）。2人目からは キャラごとに前の回の続きの難しさ。はじめての時は 2年（この iPad の子が1年なら1年）
    function levels() { var m = null; try { m = A.store().get('_pt'); } catch (e) {} seats.forEach(function (s, i) { var o = m && m[s.who]; s.fit = i ? (o && LVS.indexOf(o.lv) >= 0 ? Object.assign({}, o) : { lv: A.grade() === 1 ? 'a' : 'b' }) : null; s.lv = i ? s.fit.lv : 'me'; }); }
    function learn(s, ok) { fitLv(s.fit, ok); s.lv = s.fit.lv; try { var m = Object.assign({}, A.store().get('_pt')); m[s.who] = Object.assign({}, s.fit); A.store().set('_pt', m); } catch (e) {} }
    function keep() { seats.forEach(function (s, i) { old[i] = { who: s.who, help: s.help }; }); }

    // ---- 問題：1人3問を、それぞれの画面で同時に。時間は計らない。1問で 門が2つ光る。まちがえた問題は 最後にもう一度 ----
    // 先に終わった人は、待っている間 自分の画面で練習走行（本人 2026-12-28「問題に時間がかかる子が責められないように」）。まだの人の車は スタートの所で止まったまま
    // ほかの人が練習走行をしている間は、スタートの列を描けない（走る場所は1つ）。かわりに、絵の中で車が前へ進む
    function ladder(i, p, g0, id, q) {
      p.insertAdjacentHTML('beforeend', '<div class="rc-lad" style="--c:' + COL[i] + ';--a:' + (62 - 50 * g0) + '%;--b:' + (62 - 50 * (seats[i].go || 0)) + '%"><i></i><svg viewBox="0 0 40 46" aria-hidden="true"><path d="M3 27h7v14H3zM30 27h7v14h-7zM5 6h6v11H5zM29 6h6v11h-6z" fill="#2b2340"/><path d="M14 2h12l5 20-3 20H12L9 22z" fill="var(--c)" stroke="#2b2340" stroke-width="2.600" stroke-linejoin="round"/><circle cx="20" cy="24" r="6.500" fill="#fff8e6" stroke="#2b2340" stroke-width="2.400"/></svg></div>'); A.up();
      A.later(function () { if (id === my && seats[i].q === q) next(i); }, 1500);
    }
    var free = false, mid = false; P.drill = function () { return free && P.stage === 'ask'; };
    function drill() { if (free || seats.every(function (s) { return s.fin; })) return; var id = my; A.drill().then(function (ok) { if (!ok || id !== my || P.stage !== 'ask') return; free = true; seats.forEach(function (s, i) { if (s.fin) loose(i); }); }, function () {}); }
    function loose(i) { hudOld[i] = {}; panes[i].classList.add('dr'); panes[i].innerHTML = hudHtml(i) + '<p class="rc-dl">れんしゅう中</p>'; }
    function begin() {
      var id = ++my; free = false; keep(); levels(); cpu = []; lits = seats.map(function () { return [0, 0, 0, 0, 0, 0]; }); seats.forEach(function (s, i) {
        if (mid && s.log) { s.fin = false; s.log.forEach(function (x) { if (x.ok) A.gates(x.at).forEach(function (k) { lits[i][k] = 1; }); }); if (s.q && !s.over) s.hold = { q: s.q, again: s.again }; return; }   // 問題の途中で参加の画面にもどった：1人ずつ、続きから
        s.log = []; s.re = []; s.at = 0; s.go = 0; s.fin = false; s.used = {}; s.right = 0; s.hold = null; s.rec = s.lv === 'me';
      }); mid = false; if (A.free()) seats.forEach(function (s, i) { s.muryo = true; s.go = 1; s.hold = null; lits[i] = [1, 1, 1, 1, 1, 1]; }); else seats.forEach(function (s) { s.muryo = false; });   // 問題なしで遊べる時間は、全員が同じ条件で すぐ走る
      A.clear(); A.mode('ask'); build('ask'); box.appendChild(A.bk(stop)); gap(); if (seats.length === 3) box.insertAdjacentHTML('beforeend', F('<p class="rc-n4"><span>1人《ひとり》4問《もん》。<br>正解《せいかい》すると、前《まえ》へ進《すす》む！</span></p>')); seats.forEach(function (s, i) { next(i); }); A.prepare().then(function () { if (id === my) layout(); }, function () {});
    }
    P.again = begin;
    function lamps(i) { return '<div class="rc-lamps">' + [0, 1, 2, 3].map(function (j) { var l = seats[i].log.filter(function (x) { return x.at === j; }), ok = l.some(function (x) { return x.ok; }); return '<i class="' + (ok ? 'on' : l.length ? 'no' : '') + (seats[i].q && seats[i].now === j ? ' at' : '') + '">★</i>'; }).join('') + '</div>'; }
    function next(i) {
      var s = seats[i], q = null, r; if (s.muryo) ; else if (s.hold) { q = s.hold.q; s.again = s.hold.again; s.hold = null; } else if (s.again = false, s.at < ASKS) { for (var k = 0; k < 12 && (!q || s.used[A.qid(q)]); k++) { q = s.at === 1 && s.lv !== 'k' && A.shape({ a: 1, b: 2, c: 3, d: 4 }[s.lv]) || (s.lv === 'me' ? A.quiz() : quiz(s.lv)); if (!q) { q = quiz(LVS[A.grade()]); s.rec = false; } } s.used[A.qid(q)] = 1; s.now = s.at++; } else if (s.re.length && s.log.length < ASKS) { r = s.re.shift(); q = r.q; s.now = r.at; s.again = true; } else if (r = A.redo(s.log)) { q = r.q; s.now = r.at; s.again = r.again; }
      s.q = q; s.sel = -1; s.over = false; s.t0 = s.to = Date.now(); s.shut = false; if (!q) { s.fin = true; A.later(function () { if (s.fin && P.stage === 'ask' && seats[i] === s) { if (free) loose(i); else drill(); } }, 1500); panes[i].innerHTML = F('<div class="rc-qa"><div class="rc-qh">' + badge(i) + '</div>' + lamps(i) + '<p class="rc-qs ok">' + (s.go ? '光《ひか》る門《もん》 ' + lits[i].filter(Boolean).length + 'つ' : '後《うし》ろから追《お》いぬこう！') + '</p><p class="rc-qs">みんなを待《ま》とう</p><p class="rc-qk">' + (s.side ? '<span><b>' + s.side + '</b>ドリフト</span> <span><b>Z' + s.side + '</b>アイテム</span>' : (s.help === 2 ? '' : '<span><b>A</b>アクセル</span> ') + '<span><b>R</b>ドリフト</span> <span><b>L</b>アイテム</span>') + '</p></div>'); if (seats.every(function (x) { return x.fin; })) { var id = my; A.later(function go() { if (id !== my) return; if (el.querySelector('.rc-ov') || seats.some(function (x) { return x.lost; })) return A.later(go, 300); P.stage = 'race'; A.start(); }, 1300); } return; }
      var z = A.shapeOf(q), long = z.long, wide = z.wide > 6;
      panes[i].innerHTML = F('<div class="rc-qa' + (long ? ' long' : '') + (wide ? ' wide' : '') + (z.fig ? ' hasf' : '') + (z.pick ? ' pickf' : '') + '"><div class="rc-qh">' + badge(i) + '<span>' + (s.again ? 'もう一度《いちど》' : (s.now + 1) + '問目《もんめ》') + '</span></div>' + lamps(i) + '<b class="rc-qq"></b><div class="rc-qc">' + Array(q.c.length + 1).join('<button></button>') + '</div><p class="rc-qs" role="status">◀ ▶で選《えら》んで、<b>A</b></p></div>'); A.fill(q, panes[i].querySelector('.rc-qq'), [].slice.call(panes[i].querySelectorAll('.rc-qc button')));
      [].forEach.call(panes[i].querySelectorAll('.rc-qc button'), function (b, j) { b.onclick = function () { if (s.over || s.q !== q) return; s.sel = j; answer(i, 'A'); }; }); mark(i);
      // はじめは問題だけ。A か「わかった！」で答えの札が出る（人ごと。声は、ほかの人とまざるので使わない）
      if (s.lv !== 'k' && s.again !== true && !z.pick && A.pace(q) && !A.look(q)) { var pq = panes[i].querySelector('.rc-qa'), w0 = pq.querySelector('.rc-qs'), h0 = w0.innerHTML; pq.classList.add('yom'); w0.innerHTML = F('わかったら <b>A</b>'); s.shut = A.waku(pq.querySelector('.rc-qc'), 45, function () { if (s.q !== q || !panes[i].contains(pq)) return; s.shut = null; s.to = Date.now(); pq.classList.remove('yom'); if (pq.isConnected) w0.innerHTML = h0; }); }
    }
    function mark(i) { [].forEach.call(panes[i].querySelectorAll('.rc-qc button'), function (b, j) { b.classList.toggle('sel', j === seats[i].sel && !seats[i].over); }); }
    function answer(i, k) {
      var s = seats[i], q = s.q; if (!q || Date.now() - s.to < 350) return; if (s.shut) { if (k === 'A') s.shut(); return; } if (s.over) { if (k === 'A' && s.over === 'ng' && Date.now() - s.t1 > 600) next(i); return; }
      if (k === 'l' || k === 'r') { s.sel = s.sel < 0 ? (k === 'l' ? 0 : q.c.length - 1) : Math.max(0, Math.min(q.c.length - 1, s.sel + (k === 'r' ? 1 : -1))); return mark(i); } if (k === 'u' || k === 'd') { if (s.sel < 0) { s.sel = 1; mark(i); } return; } if (k !== 'A' || s.sel < 0) return;
      var ok = q.c[s.sel] === q.a, x = { at: s.now, q: q, ok: ok, pick: q.c[s.sel], again: s.again }, p = panes[i], w = p.querySelector('.rc-qs'); s.log.push(x); if (ok) { A.gates(s.now).forEach(function (k) { lits[i][k] = 1; }); if (!s.again) s.right++; } else if (!s.again) s.re.push({ q: q, at: s.now });
      // 読まずに押したまちがいでは、問題をやさしくしない
      var pc = s.lv === 'k' ? null : A.pace(q), quick = false; if (pc) quick = (Date.now() - s.t0) / 1000 < pc.fast;
      if (s.fit && !s.again && (ok || !quick)) learn(s, ok); if (i === 0 && s.rec) A.note(x, Math.round((Date.now() - s.t0) / 1000)); s.over = ok ? 'ok' : 'ng'; s.t1 = Date.now(); A.snd(ok ? 'friend' : 'put'); mark(i); p.querySelector('.rc-lamps').outerHTML = lamps(i);
      [].forEach.call(p.querySelectorAll('.rc-qc button'), function (b, j) { b.disabled = true; b.classList.toggle('ok', q.c[j] === q.a); b.classList.toggle('ng', j === s.sel && !ok); }); w.className = 'rc-qs ' + s.over;
      if (ok) { w.innerHTML = F('正解《せいかい》！ 前《まえ》へ進《すす》むよ'); var id = my; A.later(function () { if (id !== my || s.q !== q) return; var g0 = s.go || 0; s.go = spot(s); if (free) return ladder(i, p, g0, id, q); still = 0; p.classList.add('mi'); p.insertAdjacentHTML('beforeend', '<div class="rc-up rc-out noruby"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 12h5v9h8v-9h5z" fill="#ffe14d" stroke="#2b2340" stroke-width="2" stroke-linejoin="round"/></svg><b></b></div>'); A.up(); A.later(function () { p.classList.remove('mi'); if (id === my && s.q === q) next(i); }, 1350); }, 450); } else { w.innerHTML = F('答《こた》えは ') + A.told(q, s.sel) + '<br><button class="rc-qn">' + F('<b>A</b> 次《つぎ》へ') + '</button>'; w.querySelector('button').onclick = function () { answer(i, 'A'); }; }
    }

    // ---- レース ----
    function hudHtml(i) { var pic = function (a) { return A.ITEMS.map(function (k) { return '<img data-' + a + '="' + k + '" alt="" src="' + A.icon(k) + '">'; }).join(''); }; return F('<div class="rc-pr rc-out noruby"></div><div class="rc-pi">' + badge(i) + '<span class="rc-pl"></span><span class="rc-ps2">' + A.star + '<b>0</b></span></div><div class="rc-it">' + pic('i') + '<span>' + pic('j') + '</span></div><div class="rc-dr"></div><div class="rc-pm rc-out" role="status"></div><div class="rc-pw rc-out">！ 後《うし》ろ</div><div class="rc-pa"><strong>' + (seats[i].side === 'L' ? '<span class="rc-lb">▲◀▶▼</span>' : 'A') + '</strong>' + A.dash.fg() + '</div>'); }
    P.hud = function (on) {
      if (!on) { if (box) box.remove(); box = null; return; } build('race'); slowT = 0; seats.forEach(function (s) { s.press = null; });
      panes.forEach(function (p, i) { p.innerHTML = hudHtml(i); });
      var c = document.createElement('canvas'); c.width = c.height = 264; c.className = 'rc-pmap'; box.appendChild(c); A.map(c); var b = document.createElement('button'); b.className = 'rc-ps'; b.setAttribute('aria-label', '止める'); b.innerHTML = A.pauseIcon; b.onclick = A.pause; box.appendChild(b); box.appendChild(A.bk(A.leave));
    };
    P.say = function (i, t, cls, sec) { var m = panes[i] && panes[i].querySelector('.rc-pm'); if (!m) return; m.className = 'rc-pm rc-out ' + (cls || ''); m.style.setProperty('--d', (sec || 1.4) + 's'); m.innerHTML = F(t); void m.offsetWidth; m.classList.add('show'); };
    P.all = function (t, cls, sec) { panes.forEach(function (p, i) { P.say(i, t, cls, sec); }); };
    P.arm = function (v) { seats.forEach(function (s) { if (v == null || !s.n.A) s.press = null; else if (s.press == null) s.press = v; }); };
    P.go = function () { var d = seats.map(function (s, i) { var x = A.dash.of(s.press, fresh(s, i)); A.dash.note(s.press, x, i ? s.who : ''); return x; }); A.g().go(d); d.forEach(function (x, i) { P.say(i, x > 0 ? 'スタートダッシュ！' : x < 0 ? '早《はや》すぎた！' : 'スタート！', x < 0 ? 'ng' : x > 0 ? 'ok dash' : 'ok', 1.4); }); if (d.some(function (x) { return x > 0; })) A.snd('dodge'); };
    P.inputs = function (on) { A.view().backs = seats.map(function (s) { return on && (P.stage !== 'ask' || s.fin) && !!s.n.X; }); return seats.map(function (s) { var n = s.n, r; if (!on || P.stage === 'ask' && !s.fin) return {}; r = { steer: n.x || 0, go: !!(n.A || s.help === 2 || s.side), brake: !!n.B, drift: !!n.R, item: !!n.L }; if (Math.abs(n.y) > 0.65 && Math.abs(n.y) > Math.abs(n.x)) r[n.y < 0 ? 'up' : 'down'] = true; return r; }); };
    P.modes = function (m) { var g = A.g(); return panes.map(function (p, i) { return P.stage === 'lobby' ? seats[i] && 'menu' : P.drill() ? seats[i].fin && 'race' : P.stage === 'end' ? 'goal' : g.karts[i].done ? 'goal' : 'race'; }); };
    P.draw = function (dt) {
      var g = A.g(); g.men.forEach(function (k, i) {
        var p = panes[i], q = function (c) { return p.querySelector(c); }; if (!p || !q('.rc-pr')) return; set(i, 'rank', k.rank, function (v) { var r = q('.rc-pr'); r.innerHTML = v + '<small>位</small>'; r.className = 'rc-pr rc-out r' + v; void r.offsetWidth; r.classList.add('pop'); });
        set(i, 'lap', g.lap(k), function (v) { q('.rc-pl').innerHTML = F(v === g.laps ? '最後《さいご》' : v + '周目《しゅうめ》'); }); set(i, 'star', k.stars, function (v) { q('.rc-ps2 b').textContent = v; });
        [['i', k.item, k.roll], ['j', k.item2, k.roll2]].forEach(function (a) { set(i, a[0], a[1] ? a[2] > 0 ? A.ITEMS[Math.floor(a[2] * 12) % 4] : a[1] : '', function (v) { [].forEach.call(p.querySelectorAll('[data-' + a[0] + ']'), function (m) { m.classList.toggle('see', m.getAttribute('data-' + a[0]) === v); }); }); });
        set(i, 'hold', k.trail, function (v) { q('.rc-it').classList.toggle('hold', v); }); set(i, 'drift', k.drift ? k.lv : -1, function (v) { q('.rc-dr').className = 'rc-dr' + (v > 0 ? ' l' + v : ''); }); set(i, 'warn', k.warn > 0 && !k.done, function (v) { q('.rc-pw').classList.toggle('see', v); });
      });
      // 前の人がゴールしてから 40秒 だれもゴールしなければ、そこで終わる
      var left = g.men.filter(function (k) { return !k.done; }).length; if (left && left < g.men.length) { slowT += dt; g.men.forEach(function (k, i) { if (k.done && g.time - k.done > 3) set(i, 'wait', Math.floor((g.time - k.done - 3) / 10), function () { P.say(i, '<small>みんなを待《ま》とう</small>', 'ok low', 9.8); }); }); if (slowT > SLOW) finish(); }
    };
    P.event = function (e) {
      var g = A.g(), i = e.k; if (e.t === 'lap') { P.say(i, e.lap === g.laps ? '最後《さいご》の1周《しゅう》！' : e.lap + '周目《しゅうめ》', 'ok', 1.5); A.snd('get'); }
      else if (e.t === 'goal' && i < g.men.length) { var k = g.karts[i]; A.snd('win'); A.view().confetti(k); P.say(i, 'ゴール！<br>' + k.rank + '位《い》', 'ok', 3); slowT = 0; if (g.over || g.men.every(function (m) { return m.done; })) { var id = my; A.later(function () { if (id === my) finish(); }, 2800); } }
      else if (e.t === 'hit' && i >= g.men.length && e.by != null && e.by < g.men.length || e.t === 'hit' && e.by != null && e.by < g.men.length && e.by !== i) P.say(e.by, '<small>当《あ》たった！</small>', 'ok', 0.9); else if (e.t === 'block' && i < g.men.length) P.say(i, '<small>守《まも》った！</small>', 'ok', 0.9);
    };
    function finish() {
      if (P.stage !== 'race') return; P.stage = 'end'; my++; gap(); var g = A.g(), l = g.order, gift = A.paid(seats[0].rec ? seats[0].log : null, seats[0].muryo);
      if (box) { panes.forEach(function (p) { p.innerHTML = ''; }); [].forEach.call(box.querySelectorAll('.rc-pmap,.rc-ps'), function (x) { x.remove(); }); }
      var top = g.men.slice().sort(function (a, b) { return a.rank - b.rank; })[0].k, o = A.ov('<div class="rc-pn rc-pe">' + (g.karts[top].rank === 1 ? '<h2 style="--c:' + COL[top] + '">' + badge(top) + '<span>がいちばん！</span></h2>' : '<h2>ゴール！</h2>') + '<ol>' + l.map(function (k, r) { var m = k.k < g.men.length, s = seats[k.k]; return '<li class="' + (m ? 'me' : '') + '" style="--c:' + (m ? COL[k.k] : '#8a8397') + '"><b>' + (r + 1) + '位《い》</b>' + (m ? badge(k.k) : '<i class="rc-nb no"></i>') + '<span>' + name(k.id) + '</span>' + (m ? '<em>' + (k.done ? '' : '走《はし》っている途中《とちゅう》') + '</em>' : '') + '</li>'; }).join('') + '</ol>' + (gift ? '<p class="rc-hint">1人《ひとり》目《め》：' + A.esc(gift) + '</p>' : '') + '<div class="rc-c soon"><button data-sel>人《ひと》を選《えら》ぶ</button><button class="go">もう1回《かい》</button></div></div>', 'mid', function () { P.open(); }), made = Date.now();
      function on(q, f) { o.querySelector(q).onclick = function () { if (Date.now() - made > 2000) f(); }; } on('.go', begin); on('[data-sel]', P.open); A.later(function () { o.querySelector('.rc-c').classList.remove('soon'); }, 2000);   // ゴール前の連打で すぐ次へ行かないように
    }
    // 問題の間は、後ろの絵が動かないので、少し描いたら止める（熱と電池のため）
    var still = 0; P.quiet = function () { if (P.stage !== 'ask' || free) { still = 0; return false; } return ++still > 40; };
    P.seats = function () { return seats; }; P.rects = rects; return P;
  }
  root.RaceParty = { make: make, rects: rects };
})(window);
