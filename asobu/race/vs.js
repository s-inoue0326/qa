// 2台の対戦の画面：つなぐ → 部屋（コースを決める）→ 問題 → 相手を待つ → 同時にスタート。レースの計算は core.js、通信は link.js
// race.js から RaceVs.make(A) で作る。A は race.js の道具（ov・row・S など）
(function (root) {
  'use strict';
  function make(A) {
    var F = A.F, V = { far: 0, on: false, host: false, peer: null, ids: null }, L = null, eye = null, room = false, peerRoom = false, rdy = [false, false], away = false, fired = false, sent = 0, seq = 0, seen = 0, my = 0, lock = null;
    function say(o, t) { var p = o.querySelector('[data-say]'); if (p) p.innerHTML = F(t); }
    function box(h, p, b) { return A.ov('<div class="rc-pn rc-ask"><h2>' + h + '</h2><p class="rc-hint">' + p + '</p><div class="rc-c">' + b + '</div></div>', 'mid'); }
    // 「対戦をやめる」は、2回押すとやめる（つなぎ直しになるので、押しまちがいを防ぐ）
    V.stop = function (b) { var t = 0, h = b.innerHTML, made = Date.now(); b.onclick = function () { var n = Date.now(); if (n - made < 350) return; if (t && n - t > 350) return V.quit(); if (t) return; t = n; b.innerHTML = F('本当《ほんとう》にやめる？'); b.classList.add('sure'); setTimeout(function () { t = 0; b.innerHTML = h; b.classList.remove('sure'); }, 3000); }; };
    // 待っている間に画面が消えると 通信が切れるので、対戦の間は 点けたままにする（できない端末では何もしない）
    function awake(on) { if (!on) { if (lock) try { lock.release(); } catch (e) {} lock = null; return; } if (V.on && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (l) { if (V.on) lock = l; else l.release(); }).catch(function () {}); }
    document.addEventListener('visibilitychange', function () { if (V.on && !document.hidden) awake(true); });
    function shut() { if (eye) eye.close(); eye = null; }
    // ---- つなぐ ----
    V.open = function () {
      V.close(); my++; var id = my; A.mode('link');
      var o = A.ov('<div class="rc-pn rc-link"><h2>2台《だい》で対戦《たいせん》</h2><div class="rc-lk"><canvas class="rc-qr" width="10" height="10" aria-label="つなぐためのQRコード"></canvas><div class="rc-eye"><video playsinline muted autoplay></video></div></div><p class="rc-lkt" data-say></p><div class="rc-c"><button data-turn>カメラを切《き》りかえる</button></div></div>', 'mid lk', function () { V.close(); A.menu(); }), cv = o.querySelector('canvas'), ok = function () { return id === my && !A.dead(); };
      o.querySelector('[data-turn]').onclick = function () { if (eye) eye.turn().catch(function () { say(o, 'このカメラは使《つか》えなかった。もう一度《いちど》押《お》すともどる'); }); };
      var TEXT = { wait: 'もう1台《だい》でも「2台《だい》で対戦《たいせん》」を開《ひら》き、<b>どちらも縦《たて》に持《も》って、画面《がめん》どうしを向《む》かい合《あ》わせ</b>にする。30cmくらいはなして、相手《あいて》のQRコードを小《ちい》さい画面《がめん》に入《い》れよう', read: '<b>読《よ》めた！</b> 次《つぎ》は、相手《あいて》の小《ちい》さい画面《がめん》に、こちらのQRコードが入《はい》るように動《うご》かそう', join: '<b>つないでいるところ…</b>', retry: '<b>つながらなかった。</b>もう一度《いちど》やってみよう。2台《だい》とも同《おな》じWi-Fiかも確《たし》かめよう', fail: '<b>つなぐ準備《じゅんび》ができなかった。</b>Wi-Fiにつながっているか確《たし》かめて、「やめる」からやり直《なお》そう' }, hold = 0;
      var P = L = root.RaceLink.make({
        code: function (t) { if (ok()) root.RaceLink.draw(cv, t); },
        state: function (s) { if (!ok()) return; if (s === 'open') return joined(); if (s === 'lost') return lost(); if (s === 'retry') hold = Date.now(); if (s === 'wait' && Date.now() - hold < 9000) return; cv.classList.toggle('ok', s === 'read' || s === 'join'); if (s === 'read') A.snd('get'); say(o, TEXT[s]); },
        msg: function (m) { if (ok()) heard(m); }, pos: function (m) { if (ok() && A.g() && A.racing() && m.n > seen) { seen = m.n; A.g().take(m.k, Math.max(0, performance.now() - (m.c - P.offset)) / 1000); } }
      });
      say(o, 'カメラを使《つか》ってよいか聞《き》かれたら「許可《きょか》」を押《お》す。QRコードを読《よ》むためだけに使《つか》い、映像《えいぞう》はどこにも送《おく》らない');
      eye = root.RaceLink.eye(o.querySelector('video'), function (t) { if (ok() && L === P) P.read(t); });
      eye.open().then(function () { if (!ok()) return; say(o, 'QRコードを作《つく》っているところ…'); return P.begin(); }).catch(function (e) { if (root.console) console.error(e); if (!ok()) return; shut(); o.querySelector('.rc-link').classList.add('none'); say(o, !/NotAllowed|NotFound|NotReadable|Overconstrained|Security|Abort/.test(e && e.name || '') ? TEXT.fail : '<b>対戦《たいせん》を始《はじ》められなかった。</b>カメラが使《つか》えないと、つなげない。ページを開《ひら》き直《なお》して、もう一度《いちど》ためそう'); });
    };
    function joined() { shut(); V.on = true; V.host = L.host; V.peer = null; seen = sent = 0; peerRoom = false; A.snd('win'); awake(true); hi(); V.room(); }
    function hi() { L.send({ t: 'hi', who: A.S.who, ver: A.VER }); }

    // ---- 部屋：親（V.host）がコースと相手の強さを決め、スタートを押す ----
    V.room = function () {
      if (!V.on) return A.menu(); room = true; rdy = [false, false]; L.send({ t: 'room', on: true }); A.lobby();
      var S = A.S, o = A.ov('<div class="rc-tt rc-out"><span>2台《だい》で</span> <span>対戦《たいせん》</span></div><div class="rc-pn">' + A.picks() + (V.host ? A.rowC() + A.rowV('ライバル') : '') + A.rowH() + '<p class="rc-lkt" data-say></p><div class="rc-c"><button data-no>対戦《たいせん》をやめる</button>' + (V.host ? '<button class="go" data-ok>スタート</button>' : '') + '</div></div>', 'pick');
      A.wire(o, function () { hi(); }); V.stop(o.querySelector('[data-no]')); var b = o.querySelector('[data-ok]'); if (b) b.onclick = function () { if (!peerRoom || !V.peer || V.old) return; var m = { t: 'go', course: S.course, level: S.level, cpu: A.cast().slice(1, 5) }; L.send(m); go(m); }; tellRoom();
    };
    function tellRoom() {
      if (!room) return; var o = A.el.querySelector('.rc-ov'), b = o && o.querySelector('[data-ok]'), ok = peerRoom && V.peer && !V.old; if (!o || !o.querySelector('[data-say]')) return; if (b) b.disabled = !ok;
      say(o, V.old ? '<b>2台《だい》のページの新《あたら》しさがちがう。</b>両方《りょうほう》のページを開《ひら》き直《なお》そう' : !ok ? '相手《あいて》がもどるのを待《ま》っているところ…' : V.host ? '<b>つながった！</b> コースを決《き》めて「スタート」。走《はし》る前《まえ》に、2人《ふたり》とも問題《もんだい》に答《こた》える' : '<b>つながった！</b> 相手《あいて》がコースを決《き》めて「スタート」を押《お》すのを待《ま》とう');
    }
    function go(m) { room = false; full = false; away = fired = false; V.far = 0; rdy = [false, false]; A.S.course = m.course; A.S.level = m.level; V.ids = [A.S.who, V.peer].concat(m.cpu); A.begin(); }

    // ---- 問題が終わった子は「先に あそぶ」（1人で1レース）か「みんなを まつ」（練習走行）を自分で選ぶ。そろったら 同じ時こくに始める ----
    // 本人 2026-12-28「お兄ちゃんお姉ちゃんが待つならそれでもいい。本人たちに選択できるように」。まだ解いている子の画面には、何も出さない。相手がもう終わっていれば、選ばずにすぐ始まる
    // V.far＝相手のスタートの場所（0〜1。rdy といっしょに届く）
    // away＝相手は「先に あそぶ」の途中（終わるまで こちらは練習走行）
    V.ready = function () {
      if (!V.on) return A.start(0); if (rdy[0]) return; rdy[0] = true; var id = my;
      var both = rdy[1] || away, o = box('準備《じゅんび》できた！', both ? 'もうすぐスタート' : 'どっちにする？', (both ? '' : '<div class="rc-2"><button data-solo><svg viewBox="0 0 48 32" aria-hidden="true"><path d="M14 3v27" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/><path d="M16 4h22v16H16z" fill="#fff" stroke="#2b2340" stroke-width="2.5"/><path d="M16 4h7.3v5.3H16zM30.6 4H38v5.3h-7.4zM23.3 9.3h7.3v5.4h-7.3zM16 14.7h7.3V20H16zM30.6 14.7H38V20h-7.4z" fill="#2b2340"/></svg><b>先《さき》にあそぶ</b><span>1レース走《はし》って、<br>次《つぎ》に対戦《たいせん》</span></button><button data-wait><svg viewBox="0 0 48 32" aria-hidden="true"><circle cx="14" cy="10" r="6.5" fill="#ff7a1a" stroke="#2b2340" stroke-width="2.5"/><path d="M5 29c0-14 19-14 19 0z" fill="#ff7a1a" stroke="#2b2340" stroke-width="2.5" stroke-linejoin="round"/><circle cx="34" cy="10" r="6.5" fill="#2f7dff" stroke="#2b2340" stroke-width="2.5"/><path d="M25 29c0-14 19-14 19 0z" fill="#2f7dff" stroke="#2b2340" stroke-width="2.5" stroke-linejoin="round"/></svg><b>みんなをまつ</b><span>練習《れんしゅう》で走《はし》って、<br>すぐ対戦《たいせん》</span></button></div>') + '<button data-no>対戦《たいせん》をやめる</button>'), made = Date.now(); V.stop(o.querySelector('[data-no]'));
      if (!both) { o.querySelector('[data-solo]').onclick = function () { if (fired || rdy[1] || Date.now() - made < 350) return; rdy[0] = full = false; L.send({ t: 'solo' }); A.pre('solo'); }; o.querySelector('[data-wait]').onclick = function () { if (!fired && !rdy[1] && Date.now() - made > 350) A.pre('wait'); }; } else if (away) A.pre('wait');
      A.loaded().then(function () { if (id !== my || !V.on || !rdy[0]) return; full = true; L.send({ t: 'rdy', p: A.share() }); sync(); }, function () { if (id === my) rdy[0] = false; });   // コースとキャラを読み終わってから「できた」と知らせる
    };
    var full = false;
    function sync() { if (!V.host || !full || !rdy[1]) return; full = false; var at = performance.now() + 1500; L.send({ t: 'st', at: at }); fire(at); }
    function fire(at) { seen = 0; fired = true; A.thanks(); var id = my; setTimeout(function () { if (id === my && !A.dead()) A.start(at); }, Math.max(0, Math.min(2500, at - performance.now()))); }
    function heard(m) {
      if (m.t === 'hi') { V.old = m.ver !== A.VER; V.peer = A.okWho(m.who) ? m.who : 'boy_fudan'; tellRoom(); }
      else if (m.t === 'room') { peerRoom = !!m.on; tellRoom(); }
      else if (m.t === 'go') { if (V.host || !room || !A.known(m)) return; go(m); }
      else if (m.t === 'rdy') { V.far = Math.max(0, Math.min(1, +m.p || 0)); rdy[1] = true; away = false; sync(); }
      else if (m.t === 'solo') { if (fired) return; rdy[1] = false; away = true; if (rdy[0]) A.pre('wait'); }
      else if (m.t === 'st') { if (!V.host) fire(m.at - L.offset); }
      else if (m.t === 'e' && A.g() && A.racing()) m.l.forEach(function (e) { A.g().hear(e); });
    }
    // レース中：位置は1秒に25回、出来事はすぐ送る
    V.tick = function (g, now) { if (!V.on || !L) return; if (g.out.length) L.send({ t: 'e', l: g.out.splice(0) }); if (now - sent > 40) { sent = now; L.fast({ n: ++seq, c: performance.now(), k: g.pack() }); } };
    V.leave = function () { peerRoom = false; };                                  // レースが始まった：相手は部屋にいない
    function lost() { var was = V.on, r = room; my++; awake(false); V.on = false; room = false; L = null; if (was) A.cut(r); }
    V.quit = function () { V.close(); A.menu(); };
    V.close = function () { my++; shut(); awake(false); V.on = false; room = false; V.peer = V.ids = null; if (L) { var l = L; L = null; l.close(); } };
    return V;
  }
  root.RaceVs = { make: make };
})(window);
