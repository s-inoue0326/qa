// 2台の対戦の画面：つなぐ → 部屋（コースを決める）→ 問題 → 相手を待つ → 同時にスタート。レースの計算は core.js、通信は link.js
// race.js から RaceVs.make(A) で作る。A は race.js の道具（ov・row・S など）
(function (root) {
  'use strict';
  function make(A) {
    var F = A.F, V = { on: false, host: false, peer: null, ids: null, cut: false }, L = null, eye = null, room = false, peerRoom = false, rdy = [false, false], sent = 0, seq = 0, seen = 0, my = 0;
    function say(o, t) { var p = o.querySelector('[data-say]'); if (p) p.innerHTML = F(t); }
    function box(h, p, b) { return A.ov('<div class="rc-pn rc-ask"><h2>' + h + '</h2><p class="rc-hint">' + p + '</p><div class="rc-c">' + b + '</div></div>', 'mid'); }
    function shut() { if (eye) eye.close(); eye = null; }
    // ---- つなぐ ----
    V.open = function () {
      V.close(); my++; var id = my; V.cut = false; A.mode('link');
      var o = A.ov('<div class="rc-pn rc-link"><h2>2台《だい》で対戦《たいせん》</h2><div class="rc-lk"><canvas class="rc-qr" width="10" height="10" aria-label="つなぐためのQRコード"></canvas><div class="rc-eye"><video playsinline muted autoplay></video></div></div><p class="rc-lkt" data-say></p><div class="rc-c"><button data-no>やめる</button><button data-turn>カメラを切《き》りかえる</button></div></div>', 'mid'), cv = o.querySelector('canvas'), ok = function () { return id === my && !A.dead(); };
      o.querySelector('[data-no]').onclick = function () { V.close(); A.menu(); };
      o.querySelector('[data-turn]').onclick = function () { if (eye) eye.turn().catch(function () { say(o, 'このカメラは使《つか》えなかった。もう一度《いちど》押《お》すともどる'); }); };
      var TEXT = { wait: 'もう1台《だい》でも「2台《だい》で対戦《たいせん》」を開《ひら》き、<b>画面《がめん》どうしを向《む》かい合《あ》わせ</b>にする。30cmくらいはなして、相手《あいて》のQRコードを小《ちい》さい画面《がめん》に入《い》れよう', read: '<b>読《よ》めた！</b> そのまま動《うご》かさずに、相手《あいて》が読《よ》むのを待《ま》とう', join: '<b>つないでいるところ…</b>', retry: '<b>つながらなかった。</b>もう一度《いちど》やってみよう。2台《だい》とも同《おな》じWi-Fiかも確《たし》かめよう' }, hold = 0;
      var P = L = root.RaceLink.make({
        code: function (t) { if (ok()) root.RaceLink.draw(cv, t); },
        state: function (s) { if (!ok()) return; if (s === 'open') return joined(); if (s === 'lost') return lost(); if (s === 'retry') hold = Date.now(); if (s === 'wait' && Date.now() - hold < 9000) return; cv.classList.toggle('ok', s === 'read' || s === 'join'); if (s === 'read') A.snd('get'); say(o, TEXT[s]); },
        msg: function (m) { if (ok()) heard(m); }, pos: function (m) { if (ok() && A.g() && A.racing() && m.n > seen) { seen = m.n; A.g().take(m.k, Math.max(0, performance.now() - (m.c - L.offset)) / 1000); } }
      });
      say(o, 'カメラを使《つか》ってよいか聞《き》かれたら「許可《きょか》」を押《お》す。QRコードを読《よ》むためだけに使《つか》い、映像《えいぞう》はどこにも送《おく》らない');
      eye = root.RaceLink.eye(o.querySelector('video'), function (t) { if (ok() && L === P) P.read(t); });
      eye.open().then(function () { if (ok()) return P.begin(); }).catch(function (e) { if (root.console) console.error(e); if (!ok()) return; shut(); say(o, '<b>対戦《たいせん》を始《はじ》められなかった。</b>カメラが使《つか》えないと、つなげない。ページを開《ひら》き直《なお》して、もう一度《いちど》ためそう'); });
    };
    function joined() { shut(); V.on = true; V.host = L.host; V.peer = null; seen = sent = 0; peerRoom = false; A.snd('win'); hi(); V.room(); }
    function hi() { L.send({ t: 'hi', who: A.S.who, ver: A.VER }); }

    // ---- 部屋：親（V.host）がコースと相手の強さを決め、スタートを押す ----
    V.room = function () {
      if (!V.on) return A.menu(); room = true; rdy = [false, false]; L.send({ t: 'room', on: true }); A.lobby();
      var S = A.S, o = A.ov('<div class="rc-tt rc-out"><span>2台《だい》で</span> <span>対戦《たいせん》</span></div><div class="rc-pn">' + A.picks() + (V.host ? A.rowC() + A.rowV('ほかの車《くるま》') : '') + A.rowH() + '<p class="rc-lkt" data-say></p><div class="rc-c"><button data-no>対戦《たいせん》をやめる</button>' + (V.host ? '<button class="go" data-ok>スタート</button>' : '') + '</div></div>', 'pick');
      A.wire(o, function () { hi(); }); o.querySelector('[data-no]').onclick = V.quit; var b = o.querySelector('[data-ok]'); if (b) b.onclick = function () { if (!peerRoom || !V.peer || V.old) return; var m = { t: 'go', course: S.course, level: S.level, cpu: A.cast().slice(1, 5) }; L.send(m); go(m); }; tellRoom();
    };
    function tellRoom() {
      if (!room) return; var o = A.el.querySelector('.rc-ov'), b = o && o.querySelector('[data-ok]'), ok = peerRoom && V.peer && !V.old; if (!o) return; if (b) b.disabled = !ok;
      say(o, V.old ? '<b>2台《だい》のページの新《あたら》しさがちがう。</b>両方《りょうほう》のページを開《ひら》き直《なお》そう' : !ok ? '相手《あいて》がもどるのを待《ま》っているところ…' : V.host ? '<b>つながった！</b> コースを決《き》めて「スタート」。走《はし》る前《まえ》に、2人《ふたり》とも問題《もんだい》に答《こた》える' : '<b>つながった！</b> 相手《あいて》がコースを決《き》めて「スタート」を押《お》すのを待《ま》とう');
    }
    function go(m) { room = false; rdy = [false, false]; A.S.course = m.course; A.S.level = m.level; V.ids = [A.S.who, V.peer].concat(m.cpu); A.begin(); }

    // ---- 問題が終わったら相手を待ち、そろったら 同じ時こくに始める ----
    V.ready = function () {
      if (!V.on) return A.start(); rdy[0] = true; L.send({ t: 'rdy' });
      if (!rdy[1]) { var o = box('準備《じゅんび》できた！', '相手《あいて》が問題《もんだい》に答《こた》えるのを待《ま》っているところ…', '<button data-no>対戦《たいせん》をやめる</button>'); o.querySelector('[data-no]').onclick = V.quit; } sync();
    };
    function sync() { if (!V.host || !rdy[0] || !rdy[1]) return; var at = performance.now() + 500; L.send({ t: 'st', at: at }); fire(at); }
    function fire(at) { seen = 0; var id = my; setTimeout(function () { if (id === my && !A.dead()) A.start(); }, Math.max(0, Math.min(1500, at - performance.now()))); }
    function heard(m) {
      if (m.t === 'hi') { V.old = m.ver !== A.VER; V.peer = /^(boy|girl)(_[a-z0-9]+){1,2}$/i.test(m.who) ? m.who : 'boy_fudan'; tellRoom(); }
      else if (m.t === 'room') { peerRoom = !!m.on; tellRoom(); }
      else if (m.t === 'go') { if (V.host || !room || !A.known(m)) return; go(m); }
      else if (m.t === 'rdy') { rdy[1] = true; sync(); }
      else if (m.t === 'st') { if (!V.host) fire(m.at - L.offset); }
      else if (m.t === 'e' && A.g() && A.racing()) m.l.forEach(function (e) { A.g().hear(e); });
    }
    // レース中：位置は1秒に25回、出来事はすぐ送る
    V.tick = function (g, now) { if (!V.on || !L) return; if (g.out.length) L.send({ t: 'e', l: g.out.splice(0) }); if (now - sent > 40) { sent = now; L.fast({ n: ++seq, c: performance.now(), k: g.pack() }); } };
    V.leave = function () { peerRoom = false; };                                  // レースが始まった：相手は部屋にいない
    function lost() { var was = V.on, r = room; V.on = false; V.cut = true; room = false; L = null; if (was) A.cut(r); }
    V.quit = function () { V.close(); A.menu(); };
    V.close = function () { my++; shut(); V.on = false; room = false; V.peer = V.ids = null; if (L) { var l = L; L = null; l.close(); } };
    return V;
  }
  root.RaceVs = { make: make };
})(window);
