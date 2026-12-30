// 遊び部屋：同じ家の iPad どうしを、中継（Apps Script の 遊び部屋.gs）で引き合わせ、できれば直接つなぐ（WebRTC）。直接つながらない時は 中継の伝言だけで続ける（1〜3秒おくれる）
//   var H = Heya.make({ me: {…名前でない物…}, list: function (いる人の並び) {}, msg: function (だれの番号, 物) {}, lost: function (番号) {} })
//   lock([番号…], 遊びの番号) のあと、待ち合わせに残っている仲間が見えたら lobby(番号)、もどって来たら back(番号)、ひと休み中は rest(番号, はい/いいえ)。zz() はいま止めているか
//   room＝遊びの名前（みんなでバトルは 'kyo'。無ければピクニック）。同じ名前の部屋の人だけが見える
//   pace()＝遊んでいる間に、全員と直接つながっていても 中継を見に行く間隔（ms）。途中から来る子を待つ時だけ短くする（無ければ9秒）
//   list の3つ目＝いま遊んでいる人の番号（me.e を立てた人＝終わりの画面にいる人は入れない）
//   busy([番号…], [その人の me…])＝自分が遊んでいる間に見えた、ほかの組で遊んでいる人（別々に始まった時に、合わせるため）
//   hiroba()＝「はじめる」の無い部屋（地図の姿＝js/issho.js）。中継を見に行く間（ms）を返す。H.cast(物) 直接つながっている全員へ、いちばん新しい物だけ
//   部屋に入れるのは1度に1つ（端末の置き場所が1つなので）。次の部屋を作ると、前の部屋は閉じて H.closed になる
//   H.id・H.ready（中継に届いたか）・H.send(物, 相手 or null) 必ず届く・H.fast(物) いちばん新しい物だけ・H.lock([番号…]) 遊ぶ相手を決める・H.close()
(function (root) {
  'use strict';
  var NOW = null, GONE = 15000, SEEN = {}, MYNO = 0;   // SEEN＝読み終わった伝言（部屋を出入りしても、前の「はじめる」で始まらないように）
  function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function cred() { var H = root.Hikae; return H && H.cred ? Promise.resolve(H.cred()).catch(function () { return null; }) : Promise.resolve(null); }
  // 端末の番号は、同じ画面を開いている間は変えない（色と順番が変わらず、読みこみ直しても同じ遊びにもどれる）
  function myId() { var k = 'hy_id', v = null; try { v = sessionStorage.getItem(k); } catch (e) {} if (!/^[0-9a-f]{12}$/.test(v || '')) { v = root.HY_ID || (root.HY_ID = hex(6)); try { sessionStorage.setItem(k, v); } catch (e) {} } return v; }
  async function post(c, x, ms) { var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, ms || 12000); try { var r = await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: 'hyGo', args: [x], key: c.key }), signal: ac.signal }), j = JSON.parse(await r.text()); if (j.err) throw new Error(j.err); return j.res; } finally { clearTimeout(t); } }
  function make(on) {
    if (NOW) NOW.close(); var H = NOW = { id: myId(), boot: hex(3), g: '', get me() { return ME === undefined ? on.me : ME; }, set me(v) { ME = v; }, ready: false, err: '', state: 'lobby' }, dead = false, team = null, out = [], seen = SEEN, peers = {}, latest = null, timer = 0, busy = false, C = null, list = [], soon = false, t1 = 0, w0 = Date.now(), ok0 = Date.now(), fly = null, ME;
    function P(id) { return peers[id] || (peers[id] = { id: id, pc: null, ch: null, open: false, last: Date.now(), gone: false }); }
    // ---- 中継：自分の置き場所に「今の自分＋まだ届いていないかもしれない伝言」を書き、ほかの人の物を読む ----
    async function beat() {
      if (dead || busy) return; busy = true; var t0 = Date.now();
      try {
        C = C || await cred(); if (!C) throw new Error('NOLINK'); out = out.filter(function (m) { return Date.now() - m.at < 45000; }).slice(-24);
        var r = await (fly = post(C, { id: H.id, d: { me: H.me, r: on.room || undefined, st: H.state, g: H.g, b: H.boot, z: zz(), out: out.map(function (m) { return [m.n, m.to, m.m]; }), now: latest } })); if (dead) return; H.ready = true; H.err = ''; if (Date.now() - ok0 > 15000) wake(); ok0 = Date.now();
        var by = {}; (r.all || []).forEach(function (o) { if (o && /^[0-9a-f]{12}$/.test(o.id) && o.id !== H.id && o.d && (o.d.r || '') === (on.room || '') && (!by[o.id] || by[o.id].at < o.at)) by[o.id] = o; }); list = Object.keys(by).map(function (k) { return by[k]; }); list.forEach(function (o) {
          var p = P(o.id), s = seen[o.id] || 0, nu = o.at !== p.at; if (p.b && p.b !== o.d.b) { wipe(p); p.tries = 0; p.called = 0; } p.b = o.d.b; if (o.at !== p.at) { p.at = o.at; if (!team || o.d.g === H.g) { alive(p); rest(p, o.d.z); } } p.me = o.d.me; p.st = o.d.st; if (team && p.st === 'lobby' && team.indexOf(o.id) >= 0 && Date.now() - (p.asked || t1) > 5000) { p.asked = Date.now(); if (on.lobby) on.lobby(o.id); } (o.d.out || []).forEach(function (m) { if (m[0] <= s) return; seen[o.id] = Math.max(seen[o.id] || 0, m[0]); if (!m[1] || m[1] === H.id) heard(o.id, m[2]); }); if (o.d.now && nu && !p.open && team && o.d.g === H.g) heard(o.id, o.d.now); if (p.st === 'lobby' && H.state === 'lobby') call(p);
        });
        if (H.state === 'lobby' && on.list) on.list(list.filter(function (o) { return o.d.st === 'lobby'; }).map(function (o) { return { id: o.id, me: o.d.me }; }), list.some(function (o) { return o.d.st === 'play'; }), list.filter(function (o) { return o.d.st === 'play' && !(o.d.me && o.d.me.e); }).map(function (o) { return o.id; }));
      } catch (e) { H.err = String(e && e.message || e); if (on.list && H.state === 'lobby') on.list([]); }
      if (!dead && !H.err && team && on.busy) { var bz = list.filter(function (o) { return o.d.st === 'play' && !(o.d.me && o.d.me.e) && team.indexOf(o.id) < 0; }); on.busy(bz.map(function (o) { return o.id; }), bz.map(function (o) { return o.d.me || {}; })); }
      busy = false; if (dead) return; if (soon) { soon = false; timer = setTimeout(beat, 60); return; } var far = !team || team.some(function (id) { return id !== H.id && !P(id).open; }); timer = setTimeout(beat, Math.max(250, (H.err ? 3000 : !team ? on.hiroba ? on.hiroba() : 1300 : far ? 1300 : on.pace && on.pace() || 9000) - (Date.now() - t0)));
    }
    function wake() { Object.keys(peers).forEach(function (id) { peers[id].last = Date.now(); }); }
    function zz() { return !!(on.zz && team && on.zz()) || undefined; }
    function rest(p, z) { z = !!z; if (!!p.z !== z) { p.z = z; if (on.rest) on.rest(p.id, z); } }
    function alive(p) { p.last = Date.now(); if (p.gone) { p.gone = false; if (on.back) on.back(p.id); } }
    // ---- 直接つなぐ：番号の小さい方が呼ぶ。住所を集め終わってから1回で送る ----
    function pc(p) {
      wipe(p); var c = p.pc = new RTCPeerConnection({ iceServers: [] }), ch = p.ch = c.createDataChannel('g', { negotiated: true, id: 0 }); ch.onopen = function () { p.open = true; alive(p); }; ch.onclose = function () { if (p.ch === ch) p.open = false; };
      ch.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m) return; if (m._) { if (!team || m.g === H.g) { alive(p); rest(p, m.z); } return; } alive(p); heard(p.id, m); }; c.onconnectionstatechange = function () { if (p.pc === c && /failed|closed/.test(c.connectionState)) { p.open = false; } }; return c;
    }
    function wipe(p) { if (p.pc) { p.pc.onconnectionstatechange = null; try { p.pc.close(); } catch (e) {} } p.pc = p.ch = null; p.open = false; }
    function full(c) { return new Promise(function (ok) { var t = setTimeout(done, 2000); function done() { clearTimeout(t); ok(c.localDescription.sdp); } if (c.iceGatheringState === 'complete') return done(); c.addEventListener('icegatheringstatechange', function () { if (c.iceGatheringState === 'complete') done(); }); }); }
    function call(p) { if (!root.RTCPeerConnection || p.open || H.id > p.id || p.tries > 2 || p.called && Date.now() - p.called < 14000) return; p.called = Date.now(); p.tries = (p.tries || 0) + 1; var c = pc(p); c.createOffer().then(function (o) { return c.setLocalDescription(o); }).then(function () { return full(c); }).then(function (s) { if (p.pc === c) H.send({ _o: s }, p.id, true); }).catch(function () { wipe(p); }); }
    function heard(id, m) {
      if (!m || dead) return; var p = P(id);
      if (m._o) { if (!root.RTCPeerConnection) return; var c = pc(p); c.setRemoteDescription({ type: 'offer', sdp: m._o }).then(function () { return c.createAnswer(); }).then(function (a) { return c.setLocalDescription(a); }).then(function () { return full(c); }).then(function (s) { if (p.pc === c) H.send({ _a: s }, id, true); }).catch(function () { wipe(p); }); return; }
      if (m._a) { if (p.pc && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp: m._a }).catch(function () { wipe(p); }); return; }
      if (on.msg) on.msg(id, m);
    }
    // 必ず届けたい物：直接つながっている人には すぐ、そうでない人には 中継の伝言で
    H.send = function (m, to, relay) { (to ? [to] : team ? team.filter(function (x) { return x !== H.id; }) : list.map(function (o) { return o.id; })).forEach(function (id) { var p = P(id); if (!relay && p.open && p.ch.readyState === 'open') { try { p.ch.send(JSON.stringify(m)); return; } catch (e) {} } MYNO = Math.max(MYNO + 1, Date.now()); out.push({ n: MYNO, to: id, m: m, at: Date.now() }); }); if (!busy) { clearTimeout(timer); timer = setTimeout(beat, 60); } };
    H.fast = function (m) { latest = m; var s = JSON.stringify(m); (team || []).forEach(function (id) { var p = peers[id]; if (p && p.open && p.ch.readyState === 'open' && p.ch.bufferedAmount < 20000) try { p.ch.send(s); } catch (e) {} }); };
    H.cast = function (m) { var s = JSON.stringify(m); Object.keys(peers).forEach(function (id) { var p = peers[id]; if (p.open && p.ch.readyState === 'open' && p.ch.bufferedAmount < 20000) try { p.ch.send(s); } catch (e) {} }); };
    H.lock = function (ids, g) { team = ids.slice(); H.g = g; H.state = 'play'; latest = null; t1 = Date.now(); ids.forEach(function (id) { if (id !== H.id) { var p = P(id); p.last = t1; p.gone = p.z = false; p.asked = 0; } }); };
    H.poke = function () { if (busy) { soon = true; return; } clearTimeout(timer); timer = setTimeout(beat, 60); };   // 自分の様子（me）が変わった時、次の回を待たずに中継へ書く
    H.direct = function (id) { return !!(peers[id] && peers[id].open); };
    var watch = setInterval(function () { if (dead) return; var nw = Date.now(), slept = nw - w0 > 5000; w0 = nw; if (slept || nw - ok0 > 11000 && nw - ok0 < 60000) wake();   // 伏せていた後・自分のネットが切れている間（1分まで）は、みんなを だまったと数えない
      Object.keys(peers).forEach(function (id) { var p = peers[id]; if (p.open && p.ch.readyState === 'open') try { p.ch.send(JSON.stringify({ _: 1, g: H.g, z: zz() })); } catch (e) {} if (team && team.indexOf(id) >= 0 && !p.gone && Date.now() - p.last > GONE) { p.gone = true; if (on.lost) on.lost(id); } }); }, 1500);
    H.close = function () { if (dead) return; dead = H.closed = true; if (NOW === H) NOW = null; clearTimeout(timer); clearInterval(watch); Object.keys(peers).forEach(function (id) { wipe(peers[id]); }); function bye() { if (C) try { fetch(C.api, { method: 'POST', body: JSON.stringify({ fn: 'hyGo', args: [{ id: H.id, b: H.boot, bye: 1 }], key: C.key }), keepalive: true }).catch(function () {}); } catch (e) {} } bye(); if (busy && fly) fly.then(bye, bye); };
    beat(); return H;
  }
  // 中継に受け口（hyGo）があって、つながっているか。何も書かれない聞き方（bye）で1回だけ聞く
  var okay = null; root.Heya = { make: make, can: function () { return okay || (okay = cred().then(function (c) { return !!c && post(c, { id: hex(6), bye: 1 }).then(function (r) { return !!r && !!r.all; }); }).catch(function () { return false; }).then(function (v) { if (!v) okay = null; return v; })); } };
})(window);
