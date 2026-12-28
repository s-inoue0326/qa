// 本の写真（本だな hon.js が使う）：カメラに四角を重ねて撮る・表紙を切り抜く・角を指で直す・1枚に写った何冊かを分ける
// 記録と通信には触らない。四角を探すのは scan.js の Scan.cover。カメラが使えない端末では、いつもの写真選び（input）だけになる
//   HonSha.live()                … この端末で、四角を重ねるカメラを出すか
//   HonSha.camera({ t, ic })     … カメラの画面。撮った canvas か、やめた時は null。'ng' はカメラを開けなかった時
//   HonSha.load(file)            … 写真 → canvas（長い辺 1600 まで）。だめなら 'photo'・'blank' の Error
//   HonSha.adjust(canvas, o)     … 四角の角を直す画面 → { q } | 're' 撮り直す | null やめる
//   HonSha.cut(canvas, q)        … 四角の中だけを、まっすぐな表紙にする（長い辺 480。本だなの写真の大きさ）
//   HonSha.jpg(canvas, edge)     … 送るための JPEG（base64）
(function (root) {
  'use strict';
  var EDGE = 1600, OUT = 480, no = false, H = {};
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  H.live = function () { return !no && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && matchMedia('(pointer:coarse)').matches; };
  function fit(src, w, h, edge) { var k = Math.min(1, edge / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; }
  H.fit = fit;
  // 大きい写真を2度広げないよう、読み終わったらすぐ片づける（古い iPad のため）
  H.load = function (file) {
    return new Promise(function (ok, ng) {
      var u = URL.createObjectURL(file), i = new Image(); i.onerror = function () { URL.revokeObjectURL(u); ng(new Error('photo')); };
      i.onload = function () { try { var c = fit(i, i.naturalWidth, i.naturalHeight, EDGE); URL.revokeObjectURL(u); i.onload = i.onerror = null; i.src = ''; if (H.blank(c)) { c.width = 0; return ng(new Error('blank')); } ok(c); } catch (e) { URL.revokeObjectURL(u); ng(e); } }; i.src = u;
    });
  };
  function data(c) { var s = fit(c, c.width, c.height, 160), d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; s.width = 0; return d; }
  H.blank = function (c) { return root.Hon.look(data(c)).blank; };
  H.jpg = function (c, edge) { var s = fit(c, c.width, c.height, edge), u = s.toDataURL('image/jpeg', 0.82).split(',')[1]; s.width = 0; return u; };
  // 表紙にして、中身（JPEG）と背の色を返す
  H.cut = function (c, q) {
    var o = q ? root.Scan.warp(c, c.width, c.height, q, OUT) : fit(c, c.width, c.height, OUT), L = root.Hon.look(data(o));
    return new Promise(function (ok, ng) { o.toBlob(function (b) { o.width = 0; if (!b) return ng(new Error('photo')); b.arrayBuffer().then(function (a) { ok({ img: a, color: L.color }); }, ng); }, 'image/jpeg', 0.84); });
  };
  // 1枚に並べた表紙：中継が返したおよその場所のまわりだけを見て、四角を探す。見つからなければ、その場所のまま切る
  H.part = function (c, box) {
    var x = box[0] / 1000 * c.width, y = box[1] / 1000 * c.height, w = Math.max(20, (box[2] - box[0]) / 1000 * c.width), h = Math.max(20, (box[3] - box[1]) / 1000 * c.height), m = 0.07, X = Math.max(0, x - w * m), Y = Math.max(0, y - h * m), W = Math.min(c.width, x + w * (1 + m)) - X, T = Math.min(c.height, y + h * (1 + m)) - Y, s = document.createElement('canvas'), f;
    s.width = Math.max(1, Math.round(W)); s.height = Math.max(1, Math.round(T)); s.getContext('2d').drawImage(c, X, Y, W, T, 0, 0, s.width, s.height); f = root.Scan.cover(s, s.width, s.height);
    return { c: s, q: f && f.ar > 0.6 ? f.q : [[(x - X) / W, (y - Y) / T], [(x - X + w) / W, (y - Y) / T], [(x - X + w) / W, (y - Y + h) / T], [(x - X) / W, (y - Y + h) / T]].map(function (p) { return p.map(function (v) { return Math.max(0, Math.min(1, v)); }); }) };
  };

  // ---- カメラ ---- 四角は目安。見つからなくても、丸いボタンでいつでも撮れる（自動では撮らない：何冊かを並べる時があるため）
  H.camera = function (o) {
    var b = el('<div class="hs-c"><video playsinline muted></video><svg aria-hidden="true"><polygon points="" fill="rgba(255,225,77,.18)" stroke="#ffe14d" stroke-linejoin="round"/></svg><p class="hs-t"></p><button class="noic hs-x" aria-label="やめる">✕</button><button class="noic hs-s" aria-label="撮る"></button></div>'), v = b.querySelector('video'), sv = b.querySelector('svg'), pg = b.querySelector('polygon'), tx = b.querySelector('.hs-t'), st = null, tm = 0, end = false, q = null, at = 0;
    document.body.appendChild(b); tx.textContent = 'カメラを開いているよ';
    return new Promise(function (ok) {
      function hide() { if (document.hidden) fin(null); }
      function fin(r) { if (end) return; end = true; clearInterval(tm); document.removeEventListener('visibilitychange', hide); if (st) st.getTracks().forEach(function (t) { t.stop(); }); v.srcObject = null; b.remove(); ok(r); }
      b.querySelector('.hs-x').addEventListener('click', function () { fin(null); });
      b.querySelector('.hs-s').addEventListener('click', function () { if (end || !v.videoWidth) return; var c = fit(v, v.videoWidth, v.videoHeight, EDGE); if (H.blank(c)) { c.width = 0; tx.textContent = '暗くて見えないよ。明るい所で撮ってね'; at = Date.now() + 1500; return; } if (root.Sound) root.Sound.play('tap'); fin(c); });
      document.addEventListener('visibilitychange', hide);
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(function (s) { if (end) return s.getTracks().forEach(function (t) { t.stop(); }); st = s; v.srcObject = s; return v.play().then(function () { if (end) return; tx.textContent = o.t; tm = setInterval(watch, 260); }); }).catch(function (e) { if (end) return; console.error(e); no = true; fin('ng'); });
      function watch() {
        var w = v.videoWidth, h = v.videoHeight, f, now = Date.now(); if (end || !w || v.readyState < 2) return; try { f = root.Scan.cover(v, w, h, 200); } catch (e) { return console.error(e); }
        if (f) { q = q && root.Scan.move(f.q, q) < 0.04 ? q.map(function (p, i) { return [(p[0] + f.q[i][0]) / 2, (p[1] + f.q[i][1]) / 2]; }) : f.q; at = Math.max(at, now); } else if (now - at > 800) q = null;
        sv.setAttribute('viewBox', '0 0 ' + w + ' ' + h); pg.setAttribute('stroke-width', Math.max(w, h) / 150); pg.setAttribute('points', q ? q.map(function (p) { return Math.round(p[0] * w) + ',' + Math.round(p[1] * h); }).join(' ') : ''); if (now >= at) tx.textContent = q ? 'いいね！ 丸いボタンを押してね' : o.t;
      }
    });
  };

  // ---- 角を直す ---- 指で押した所にいちばん近い角が動く。何もしなければ、見つけた四角のまま
  H.adjust = function (c, o) {
    var f = o.q ? { q: o.q } : root.Scan.cover(c, c.width, c.height), q = f ? f.q.map(function (p) { return p.slice(); }) : [[0.1, 0.08], [0.9, 0.08], [0.9, 0.92], [0.1, 0.92]];
    var b = el('<div class="ov mid"><div class="panel hon-p hs-a"><h2>' + (f ? '表紙に合っているかな？' : '丸を、本のかどに合わせてね') + '</h2><div class="hs-w"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path fill="rgba(10,16,40,.55)" fill-rule="evenodd"/><polygon fill="none" stroke="#ffe14d" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><i></i><i></i><i></i><i></i></div><p class="sub">' + (f ? 'ずれていたら、丸を指で動かせるよ。' : '指で動かせるよ。') + '</p><div class="row c"><button class="go" data-ok data-ic="⭕">これでいい</button><button data-re data-ic="📷">撮り直す</button><button data-no data-ic="✋">やめる</button></div></div></div>');
    var w = b.querySelector('.hs-w'), dots = w.querySelectorAll('i'), pa = w.querySelector('path'), pl = w.querySelector('polygon'), now = -1; w.insertBefore(c, w.firstChild); w.style.setProperty('--r', c.width / c.height); document.body.appendChild(b);
    function put() { var s = q.map(function (p) { return Math.round(p[0] * 1000) + ' ' + Math.round(p[1] * 1000); }); pa.setAttribute('d', 'M0 0H1000V1000H0ZM' + s.join('L') + 'Z'); pl.setAttribute('points', s.join(' ')); q.forEach(function (p, i) { dots[i].style.left = p[0] * 100 + '%'; dots[i].style.top = p[1] * 100 + '%'; }); } put();
    function at(e) { var r = w.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)), r]; }
    w.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    w.addEventListener('pointerdown', function (e) { if (now >= 0) return; var p = at(e), k = 0, m = 1e9; q.forEach(function (z, i) { var d = Math.hypot((z[0] - p[0]) * p[2].width, (z[1] - p[1]) * p[2].height); if (d < m) { m = d; k = i; } }); now = k; w.pid = e.pointerId; try { w.setPointerCapture(e.pointerId); } catch (x) {} dots[k].classList.add('on'); q[k] = p.slice(0, 2); put(); });
    w.addEventListener('pointermove', function (e) { if (now < 0 || e.pointerId !== w.pid) return; q[now] = at(e).slice(0, 2); put(); });
    ['pointerup', 'pointercancel'].forEach(function (t) { w.addEventListener(t, function (e) { if (e.pointerId !== w.pid || now < 0) return; dots[now].classList.remove('on'); now = -1; }); });
    return new Promise(function (ok) {
      function fin(r) { if (!b) return; b.remove(); b = null; ok(r); } H.close = function () { fin('off'); };   // close＝何冊か写っていると後で分かった時に、一覧へ替えるため
      [['ok', function () { return { q: q }; }], ['re', function () { return 're'; }], ['no', function () { return null; }]].forEach(function (x) { b.querySelector('[data-' + x[0] + ']').addEventListener('click', function () { if (root.Sound) root.Sound.play('tap'); fin(x[1]()); }); });
    });
  };
  root.HonSha = H;
})(this);
