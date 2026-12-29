// 2台の端末を直接つなぐ部品（対戦用）。画面の QR コードを、互いのカメラで読むだけでつながる。外のサーバーは使わず、カメラの映像は外へ出さない
// 使い方： var L = RaceLink.make({ code: function (QRに出す文字) {}, state: function ('wait'|'read'|'join'|'retry'|'open'|'lost') {}, msg: function (届いた物) {}, pos: function (届いた位置) {} });
//          L.begin() → QR を出す準備。L.read(読んだ文字) → 相手の QR。つながったら L.send(物)＝必ず届く、L.fast(物)＝速いが、たまに落ちる。L.close()
// しくみ：WebRTC のデータ通信。つなぐのに要る物（合い言葉・鍵の指紋・この端末の Wi-Fi の中の住所）を QR に入れる。
//   どちらも「呼ぶ側」として始め、相手の QR から「返事」を自分で組み立てるので、2台の役は同じで、読む順番も決まっていない。親（host）は合い言葉の順で決まる
(function (root) {
  'use strict';
  var MARK = 'BK1', SILENT = 6000;
  function b64(hex) { return btoa(hex.split(':').map(function (h) { return String.fromCharCode(parseInt(h, 16)); }).join('')).replace(/=+$/, ''); }
  function hex(b) { return atob(b).split('').map(function (c) { return ('0' + c.charCodeAt(0).toString(16)).slice(-2).toUpperCase(); }).join(':'); }
  function line(sdp, k) { var m = new RegExp('^a=' + k + ':(.*)$', 'm').exec(sdp); return m ? m[1].trim() : ''; }
  // 端末の中の住所だけを、いちばんよい種類（v4 → 名前だけの住所 → IPv6）から 多くて2つ。QR を粗くして、カメラで読みやすくするため
  function spots(sdp) {
    var l = []; sdp.replace(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim, function (_, a, p) { if (/^(127\.|::1$|169\.254\.|fe80)/i.test(a)) return; l.push([/^[\d.]+$/.test(a) ? 0 : /\.local$/.test(a) ? 1 : 2, a.replace(/\.local$/, '').replace(/-/g, '') + (/\.local$/.test(a) ? '.l' : ''), p]); });
    l.sort(function (a, b) { return a[0] - b[0]; }); return l.filter(function (x) { return x[0] === l[0][0]; }).slice(0, 2).map(function (x) { return x[1] + ' ' + x[2]; });
  }
  // つなぎに行ってよい住所か：家の中の住所と、この端末と同じ網の住所だけ（知らない QR を読んでも、外へは つなぎに行かない）
  function near(c, mine) {
    var a = c.split(' ')[0]; if (/^[0-9a-f]{32}\.l$/i.test(a) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d+\.\d+(\.\d+)?$/.test(a) || /^f[cd][0-9a-f]{2}:/i.test(a)) return true;
    var v4 = /^\d+\.\d+\.\d+\.\d+$/.test(a), head = function (x) { return x.split(' ')[0].split(v4 ? '.' : ':').slice(0, v4 ? 3 : 4).join(v4 ? '.' : ':'); }; return mine.some(function (m) { return head(m) === head(c); });
  }
  function pack(sdp, ack) { return [MARK, line(sdp, 'ice-ufrag'), line(sdp, 'ice-pwd'), b64(line(sdp, 'fingerprint').split(' ')[1]), spots(sdp).join(','), ack || ''].join('|'); }
  function unpack(t) { var a = String(t).split('|'); if (a.length !== 6 || a[0] !== MARK || !/^[\w+/]{4,}$/.test(a[1]) || !/^[\w+/]{22,}$/.test(a[2]) || !/^[\w+/]{43}$/.test(a[3]) || !/^([\w.:]+ \d+)(,[\w.:]+ \d+)*$/.test(a[4])) return null; return { u: a[1], p: a[2], f: a[3], c: a[4].split(','), ack: a[5] }; }
  // 相手の QR から、「返事」の文章を組み立てる
  function answer(q, active) {
    return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + q.u, 'a=ice-pwd:' + q.p, 'a=fingerprint:sha-256 ' + hex(q.f), 'a=setup:' + (active ? 'active' : 'passive'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:65536']
      .concat(q.c.map(function (c, i) { var x = c.split(' '), a = x[0]; if (/\.l$/.test(a)) a = a.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})\.l$/, '$1-$2-$3-$4-$5.local'); return 'a=candidate:' + (i + 1) + ' 1 udp ' + (2122260223 - i) + ' ' + a + ' ' + x[1] + ' typ host'; })).join('\r\n') + '\r\n';
  }

  function make(on) {
    var L = { open: false, host: false, offset: 0, rtt: 1e9 }, pc = null, sure = null, quick = null, sdp = '', me = '', got = null, used = null, gen = 0, dead = false, beat = 0, last = 0, tick0 = 0, wait = 0, was = '';
    function state(s) { if (was !== s) { was = s; if (on.state) on.state(s); } }
    function show() { if (sdp && on.code) on.code(pack(sdp, got ? got.u : '')); }
    function wipe() { clearTimeout(wait); if (pc) { pc.onconnectionstatechange = null; try { pc.close(); } catch (e) {} } pc = sure = quick = null; }
    // 新しく始める。前に読んだ相手は忘れる
    L.begin = function () {
      if (dead) return Promise.resolve(); var my = ++gen; wipe(); sdp = ''; got = used = null; pc = new RTCPeerConnection({ iceServers: [] }); sure = pc.createDataChannel('s', { negotiated: true, id: 0 }); quick = pc.createDataChannel('q', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
      sure.onopen = quick.onopen = function () { if (my === gen && sure && quick && sure.readyState === 'open' && quick.readyState === 'open') opened(); }; sure.onclose = function () { if (my === gen && L.open) lost(); };
      sure.onmessage = function (e) { heard(e, on.msg); }; quick.onmessage = function (e) { heard(e, on.pos); };
      pc.onconnectionstatechange = function () { if (my !== gen || !pc) return; if (pc.connectionState === 'failed') { if (L.open) lost(); else again(); } };
      return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () { return new Promise(function (ok) { var p = pc, end = setTimeout(ok, 2500); function see() { if (p.iceGatheringState === 'complete') { clearTimeout(end); ok(); } } p.addEventListener('icegatheringstatechange', see); see(); }); })
        .then(function () { if (my !== gen || dead) return; var s = pc.localDescription.sdp; if (!spots(s).length) throw new Error('Wi-Fi の住所が分からない'); sdp = s; me = line(s, 'ice-ufrag'); state('wait'); show(); });
    };
    function again() { state('retry'); L.begin().catch(function (e) { if (root.console) console.error(e); state('fail'); }); }
    // 相手の QR を読んだ。相手がこちらを読むのを待たずに つなぎ始めてよい。相手が作り直していたら、こちらも作り直す
    L.read = function (t) {
      var q = unpack(t); if (!q || !sdp || L.open || q.u === me) return false; q.c = q.c.filter(function (c) { return near(c, spots(sdp)); }); if (!q.c.length) return false; if (used) { if (used.u !== q.u) again(); return true; }
      if (!got || got.u !== q.u) { got = q; show(); state('read'); }
      if (q.ack !== me) return true;                                             // 相手が まだこちらを読んでいない。こちらの QR を見せ続ける
      used = q; state('join'); var my = gen; pc.setRemoteDescription({ type: 'answer', sdp: answer(q, me > q.u) }).catch(function (e) { if (root.console) console.error(e); if (my === gen) again(); });
      wait = setTimeout(function () { if (my === gen && !L.open) again(); }, 15000); return true;
    };
    function opened() { if (L.open) return; clearTimeout(wait); L.open = true; L.host = me < used.u; last = tick0 = Date.now(); beat = setInterval(pulse, 500); pulse(); state('open'); }
    // 相手が生きているかを見る。自分が止まっていた間（画面を閉じていた間）は数えない
    function pulse() { var n = Date.now(); if (n - tick0 > 2000) last = n; tick0 = n; if (n - last > SILENT) return lost(); L.send({ t: '_p', a: performance.now() }); }
    function heard(e, f) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; } last = Date.now(); if (!m) return;
      if (m.t === '_p') return L.send({ t: '_q', a: m.a, b: performance.now() });
      if (m.t === '_q') { var n = performance.now(), r = n - m.a; L.rtt = L.rtt * 1.02 + 0.1; if (r < L.rtt) { L.rtt = r; L.offset = m.b - (m.a + n) / 2; } return; }   // offset＝相手の時計 − 自分の時計（往復が いちばん短かった時の値）
      if (m.t === '_bye') return lost(); if (f) f(m);
    }
    function put(c, o) { if (c && c.readyState === 'open') try { c.send(JSON.stringify(o)); } catch (e) {} }
    L.send = function (o) { put(sure, o); }; L.fast = function (o) { if (quick && quick.bufferedAmount < 8000) put(quick, o); };
    function lost() { if (dead) return; L.close(); if (on.state) on.state('lost'); }
    L.close = function () { if (dead) return; dead = true; if (L.open) L.send({ t: '_bye' }); L.open = false; clearInterval(beat); var p = pc; gen++; clearTimeout(wait); setTimeout(function () { if (p) p.close(); }, 200); };
    return L;
  }

  // ---- カメラで QR を読む ----
  // eye(video, 読めたとき)：前のカメラから始める。turn() で前と後ろを替える
  function eye(video, hit) {
    var st = null, face = 'user', id = 0, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), n = 0, off = false, bad = 0, re = 0, calm = 100, gen = 0, busy = 0, no = false;   // busy＝つないでいる途中（許可を待つ間も）、no＝断られた（押すまで聞き直さない）
    function open() { var g = ++gen; busy++; no = false; return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(function (s) { if (off || g !== gen) return s.getTracks().forEach(function (t) { t.stop(); }); stop(); st = s; video.srcObject = s; video.style.transform = face === 'user' ? 'scaleX(-1)' : ''; var p = video.play(); if (p && p.catch) p.catch(function () {}); clearTimeout(id); look(); }).then(function () { busy--; }, function (e) { busy--; if (g === gen && e.name === 'NotAllowedError') no = true; throw e; }); }
    function stop() { if (st) st.getTracks().forEach(function (t) { t.stop(); }); st = null; }
    // 全体と、まん中の拡大を 代わるがわる見る（遠くても近くても読めるように）
    function look() {
      if (off) return; if (busy && !st || no) { bad = 0; id = setTimeout(look, 300); return; } var tr = st && st.getVideoTracks()[0], t0 = performance.now();
      if (document.hidden || tr && tr.readyState === 'live' && !tr.muted) { bad = 0; if (!document.hidden && !--calm) re = 0; } else { calm = 100; bad = bad || t0; if (t0 - bad > (re < 3 ? 900 : 5000)) { re++; bad = 0; stop(); var g = gen + 1; return open().catch(function (e) { console.error(e); if (!off && g === gen && e.name !== 'NotAllowedError') id = setTimeout(look, 1500); }); } }   // iPad の Safari がカメラを止めた時：切って、開き直す（くわしくは asobu/js/cam.js）。3回までは すぐ、その後は5秒おき。gen＝前後を切りかえた時に、古い方の結果を捨てる
      var w = video.videoWidth, h = video.videoHeight; if (w && video.readyState > 1) { var z = n++ % 2 ? 1 : 0.6, sw = w * z, sh = h * z, k = Math.min(1, (z === 1 ? 960 : 800) / Math.max(sw, sh)); c.width = Math.round(sw * k); c.height = Math.round(sh * k); x.drawImage(video, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height); var r = null; try { r = root.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); } catch (e) {} if (r && r.data) hit(r.data); }
      id = setTimeout(look, Math.max(60, performance.now() - t0));               // 読むのに かかった時間と同じだけ休む
    }
    return { open: open, turn: function () { face = face === 'user' ? 'environment' : 'user'; stop(); return open(); }, close: function () { off = true; clearTimeout(id); stop(); video.srcObject = null; } };
  }
  // QR を canvas に描く
  function draw(cv, text) { var q = root.qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); var n = q.getModuleCount(), m = 4, u = Math.max(4, Math.floor(1000 / (n + m * 2))), s = (n + m * 2) * u, x; if (cv.width !== s) cv.width = cv.height = s; x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); x.fillStyle = '#000'; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + m) * u, (i + m) * u, u, u); }
  root.RaceLink = { make: make, eye: eye, draw: draw, unpack: unpack, can: function () { return !!(root.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); } };
})(window);
