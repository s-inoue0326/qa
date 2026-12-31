// お子さんが、困った事を声で知らせるボタン（2026-12-29、本人依頼。試し）
// 小さいボタンを押す → その時の画面を写す → 丸いボタンを押して話す → 送る → 「とどいたよ」で、していた所の続きへ
// ・写真でなく、画面の部品（HTML と、描いた絵）を送る。写真への変換は、読む側（Claude）がする。古い iPad では、写真を作ると約10秒かかるため
// ・声と画面は、つないだ端末から、本人のドライブだけへ送る（中継の hkPut）。つないでいない端末では、ボタンを出さない
// ・名札の本当の名前は「○○」に替えてから送る。カメラの写真（blob:）は送らない
// ・送れない時は、この端末に5つまで取っておき、つながった時に送る
// ・ごほうび・「直すよ」の約束は出さない（遊び半分の報告や、がっかりを増やさないため）
(function (root) {
  'use strict';
  var SEC = 30, REST = 60000, DAY = 10, IDLE = 45000, KEEP = 5, W = 900;   // 話せる長さ、送った後に休む間、1日の数、何もしない時に閉じるまで、取っておく数、絵の幅
  // 次に送ってよいか。l＝きょう送った時刻の並び → ''／'rest' さっき送ったばかり／'day' きょうの分は終わり
  function may(l, now) { var d = day(now), t = (l || []).filter(function (x) { return day(x) === d; }); return t.length >= DAY ? 'day' : t.length && now - t[t.length - 1] < REST ? 'rest' : ''; }
  function day(t) { var d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate(); }
  // 名前を伏せる。長い名前から先に
  function veil(t, names) { var N = (names || []).filter(Boolean).sort(function (a, b) { return b.length - a.length; }); return t.split(/(data:image\/[a-z]+;base64,[A-Za-z0-9+\/=]+)/).map(function (p, i) { if (i % 2) return p; N.forEach(function (n) { p = p.split(n).join('○○'); }); return p; }).join(''); }   // 絵のデータの中は触らない（こわれるため）
  function count(t, n) { return t.split(n).length - 1; }
  // ボタンの場所を選ぶ。C＝[左, 上] の候補、B＝よける四角 [左, 上, 右, 下]、z＝ボタンの大きさ。ぶつからない初めの候補。無ければ null（出さない）
  function spot(C, B, z) { return spot.all(C, B, z)[0] || null; }
  spot.all = function (C, B, z) { return C.filter(function (c) { return !B.some(function (b) { return c[0] < b[2] + 3 && c[0] + z > b[0] - 3 && c[1] < b[3] + 3 && c[1] + z > b[1] - 3; }); }); };
  var X = { may: may, veil: veil, spot: spot, SEC: SEC, REST: REST, DAY: DAY };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Houkoku = X;

  var D = document, O = null, btn = null, box = null, shut = null, H = null, taps = [], errs = [], NM = [], LS = 'kids_hk';
  // ---- 直前の操作とエラーを、いつも少しだけ覚えておく（送る時だけ使う）----
  function err(t) { errs.push([Date.now(), String(t).slice(0, 300)]); if (errs.length > 10) errs.shift(); }
  root.addEventListener('error', function (e) { if (e.message) err(e.message + ' ' + String(e.filename || '').split('/').pop() + ':' + e.lineno); });
  root.addEventListener('unhandledrejection', function (e) { err('Promise ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)); });
  var ce = console.error; console.error = function () { try { err([].map.call(arguments, function (a) { return a && a.message || a; }).join(' ')); } catch (e) {} return ce.apply(console, arguments); };
  D.addEventListener('pointerdown', function (e) {
    var t = e.target, b = t && t.closest && t.closest('button,[role=button],canvas') || t; if (!t || t.closest && t.closest('.hkn,.hko')) return;
    var q = inn(e.clientX, e.clientY); taps.push([Date.now(), Math.round(q[0]), Math.round(q[1]), b.tagName === 'CANVAS' ? 'canvas' : (b.id ? '#' + b.id + ' ' : '') + String(b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 14)]); if (taps.length > 15) taps.shift();
  }, true);

  function names() { var s = O.save(), h = s && s.hero && s.hero.name || ''; return (NM || []).concat(h.length > 1 ? [h] : []); }   // 名札の名前と、主人公に付けた名前（本当の名前のことがある）

  // ---- 画面を写す ----
  function clear(c) { var s = D.createElement('canvas'), x = s.getContext('2d'), d, i, n = 0, a = 0; s.width = s.height = 16; x.drawImage(c, 0, 0, 16, 16); d = x.getImageData(0, 0, 16, 16).data; for (i = 3; i < d.length; i += 4) { if (d[i] < 250) n++; if (d[i] > 4) a++; } return [n > 0, a === 0]; }   // [すけている所があるか, 何も無いか]
  function pic(c) {
    var k = Math.min(1, W / c.width), s = D.createElement('canvas'), z; s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    z = clear(s); return { u: z[0] ? s.toDataURL('image/png') : s.toDataURL('image/jpeg', 0.72), no: z[1] };
  }
  // 立体（WebGL）の絵は、描いた直後の同じコマの中でしか読めない。requestAnimationFrame は頼んだ順に動くので、ゲームが描いた後に、ここが動く
  function frame() { return new Promise(function (ok) { var t = setTimeout(done, 400); function done() { clearTimeout(t); ok(); } requestAnimationFrame(function () { try { done.v = snap(); } catch (e) { done.e = e; } ok(done); clearTimeout(t); }); }); }
  function snap() {
    var t0 = performance.now(), VW = size()[0], VH = size()[1], a = [D.body], n = 0, blank = 0, b = D.body.cloneNode(true), c = [b], mv = new Map(), i, j, e, f, r, p, css;
    (D.getAnimations ? D.getAnimations() : []).slice(0, 80).forEach(function (m) { var t = m.effect && m.effect.target; if (t && !m.effect.pseudoElement && !mv.has(t)) { css = getComputedStyle(t); mv.set(t, 'transform:' + css.transform + ';opacity:' + css.opacity + ';animation:none;transition:none'); } });
    for (i = 0; i < a.length; i++) for (j = 0; j < a[i].children.length; j++) { a.push(a[i].children[j]); c.push(c[i].children[j]); }
    try { if (root.Race && Race.now && Race.now.egaku) Race.now.egaku(); } catch (x) {}   // レースは描くのを休むコマがある（選ぶ画面・問題の間）。写す前に描いてもらう
    var off = [];
    for (i = 1; i < a.length; i++) {
      e = a[i]; f = c[i]; if (/^(SCRIPT|VIDEO|AUDIO|IFRAME)$/.test(e.tagName) || e.matches('.hkn,.hko')) { off.push(f); continue; }
      if (mv.has(e)) f.setAttribute('style', (e.getAttribute('style') || '') + ';' + mv.get(e)); if (e.scrollTop || e.scrollLeft) f.setAttribute('data-hk-s', e.scrollLeft + ',' + e.scrollTop);
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) f.setAttribute('value', e.type === 'password' ? '' : e.value);
      if (e.tagName === 'IMG' && /^blob:/.test(e.src)) { f.removeAttribute('src'); f.setAttribute('data-hk', 'photo'); }
      if (e.tagName === 'CANVAS') {
        r = e.getBoundingClientRect(); if (!e.width || !e.height || r.width < 2 || r.bottom < 0 || r.right < 0 || r.top > VH || r.left > VW || n >= 24) continue; n++; css = getComputedStyle(e);
        try { p = pic(e); } catch (x) { f.setAttribute('data-hk', 'ng'); continue; } if (p.no) blank++; var g = D.createElement('img'); [].forEach.call(e.attributes, function (q) { if (!/^(width|height)$/.test(q.name)) g.setAttribute(q.name, q.value); }); g.src = p.u; g.setAttribute('data-hk', p.no ? 'blank' : 'canvas'); g.style.width = css.width; g.style.height = css.height; g.style.position = css.position; f.replaceWith(g);
      }
    }
    off.forEach(function (x) { x.remove(); }); var tw = D.createTreeWalker(b, 4), x, one = [], all = '', nm = names(); while ((x = tw.nextNode())) { if (x.parentNode.closest('rt,rp')) continue; one.push(x.nodeValue); all += x.nodeValue; }
    if (nm.some(function (k) { return one.reduce(function (s, v) { return s + count(v, k); }, 0) !== count(all, k); })) throw new Error('name');   // 名前が、ふりがな等で細かく切れていて伏せられない時は、画面を送らない
    var st = [].map.call(D.querySelectorAll('style,link[rel=stylesheet]'), function (x) { return x.href ? { l: x.href } : x.textContent; });   // 並び順のまま（順が変わると、見た目も変わる）
    return { w: VW, h: VH, dpr: root.devicePixelRatio || 1, cls: D.documentElement.className, css: st, root: new URL('..', location.href).href, body: b.outerHTML, n: n, blank: blank, ms: Math.round(performance.now() - t0) };
  }

  // ---- 送る ----
  function db(f) { return new Promise(function (ok, ng) { var q = indexedDB.open('kids_hk', 1); q.onupgradeneeded = function () { q.result.createObjectStore('q'); }; q.onerror = function () { ng(q.error); }; q.onsuccess = function () { var d = q.result, t = d.transaction('q', 'readwrite'), r = f(t.objectStore('q')); t.oncomplete = function () { d.close(); ok(r && r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; }; }); }
  var going = false;
  // たまっている分を、古い物から送る。1つでも送れたら true
  async function flush() {
    if (going || !H || root.navigator.onLine === false) return false; going = true; var ok = false;
    try { var K = await db(function (s) { return s.getAllKeys(); }); for (var i = 0; i < K.length; i++) { var x = await db(function (s) { return s.get(K[i]); }), r = await H.call('hkPut', [x]); if (!r || !r.ok) break; await db(function (s) { return s.delete(K[i]); }); ok = K[i]; } } catch (e) { ce.call(console, e); } finally { going = false; } return ok;
  }
  function b64(bl) { return new Promise(function (ok, ng) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = function () { ng(r.error); }; r.readAsDataURL(bl); }); }
  function sent() { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } }
  async function post(S, voice, sec, why) {      // 'sent' 届いた／'kept' 取っておいた
    var now = Date.now(), me = await H.me(), m = { v: 1, at: S.at, dev: me.id, who: O.id(), place: S.place, ver: O.ver, lv: S.lv, small: S.small, ua: root.navigator.userAgent, w: S.pic ? S.pic.w : root.innerWidth, h: S.pic ? S.pic.h : root.innerHeight, taps: S.taps, errs: S.errs, more: S.more, sec: sec, mic: why || '', type: voice ? voice.type : '' };
    var t = veil(JSON.stringify({ m: m, pic: S.pic }), S.nm), z = await H.pack(t), id = 'hk' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var x = { id: id, dev: me.id, enc: z.enc, z: z.z, voice: voice ? await b64(voice) : '', type: m.type.split(';')[0] };
    await db(function (s) { return s.put(x, id); }); db(function (s) { var q = s.getAllKeys(); q.onsuccess = function () { q.result.slice(0, Math.max(0, q.result.length - KEEP)).forEach(function (k) { s.delete(k); }); }; return q; }).catch(function () {});
    try { localStorage.setItem(LS, JSON.stringify(sent().concat(now).slice(-DAY))); } catch (e) {}
    var r = await Promise.race([flush(), new Promise(function (ok) { setTimeout(function () { ok(false); }, 20000); })]); return r ? 'sent' : 'kept';
  }

  // ---- 声 ---- 音の種類が「再生」のままだと、iPad ではマイクが使えない。録る間だけ clock.js に知らせて替える
  function pickType() { return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].filter(function (t) { return root.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0] || ''; }
  async function voice() {                       // { stop() → Promise<Blob か null> }。使えなければ投げる
    if (!root.MediaRecorder || !root.navigator.mediaDevices) throw new Error('nashi'); if (root.Sound && Sound.mic) Sound.mic(true); var st = null;
    try {
      st = await root.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
      var t = pickType(), r = new MediaRecorder(st, t ? { mimeType: t, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }), l = [], end = new Promise(function (ok) { r.onstop = function () { ok(); }; }); r.ondataavailable = function (e) { if (e.data && e.data.size) l.push(e.data); }; r.start(1000);
    } catch (e) { off(); throw e; }
    function off() { if (st) st.getTracks().forEach(function (x) { x.stop(); }); if (root.Sound && Sound.mic) Sound.mic(false); }
    return { stop: async function () { try { if (r.state !== 'inactive') r.stop(); await Promise.race([end, new Promise(function (ok) { setTimeout(ok, 2000); })]); } catch (e) { ce.call(console, e); } off(); return l.length ? new Blob(l, { type: (r.mimeType || t || 'audio/mp4') }) : null; } };
  }

  // ---- 画面 ----
  var FACE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 6h32a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H25l-10 9v-9H8a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5z" fill="#fff8e6" stroke="#4a3a2a" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v11" stroke="#d6402b" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="29.500" r="2.900" fill="#d6402b"/></svg>';
  var MIC = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="23" y="7" width="18" height="32" rx="9" fill="#fff"/><path d="M14 30a18 18 0 0 0 36 0M32 48v9M22 57h20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>', STOP = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="17" y="17" width="30" height="30" rx="5" fill="#fff"/></svg>', OK = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 34l13 13 24-29" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>', SEND = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30 56 9 43 55 30 39z" fill="#fff"/></svg>';
  var CSS = '.hkn{position:fixed;z-index:69;width:48px;height:48px;min-height:0;padding:5px;border:0;background:none;box-shadow:none;opacity:.95;touch-action:manipulation}.hkn:active{transform:none;box-shadow:none;opacity:1}.hkn svg{width:38px;height:38px;display:block}@media print{.hkn,.hko{display:none!important}}'
    + '.hko.ov{position:fixed;inset:0;z-index:94;background:rgba(20,16,40,.86);display:flex;align-items:center;justify-content:center;padding:14px}.hkp{position:relative;width:min(440px,100%);max-height:100%;background:#fff8e6;border:4px solid #4a3a2a;border-radius:22px;padding:22px 18px 20px;text-align:center;color:#2b2340}.hkp p{margin:0;padding:0 44px;font-size:23px;line-height:1.5;font-weight:800}.hkp small{display:block;font-size:17px;line-height:1.5;margin-top:10px;min-height:1.5em}'
    + '.hkc{position:relative;width:164px;height:164px;margin:16px auto 0}.hkc>svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);pointer-events:none}.hkc button,.hkc .hkm{position:absolute;inset:14px;width:auto;min-height:0;padding:0;border-radius:50%;border:4px solid #4a3a2a;background:#ff8a1f;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 0 rgba(43,28,12,.55)}.hkc button svg,.hkc .hkm svg{width:74px;height:74px}.hkc.rec button{background:#d6402b}.hkc .hkm{background:#2f9e57;box-shadow:none}.hkc .hkm.w{background:#7c8aa0}.hkx{position:absolute;right:10px;top:10px;width:52px;height:52px;min-height:0;padding:0;border-radius:50%;font-size:24px;line-height:1}'
    + '.hkc.rec:before{content:"";position:absolute;inset:14px;border-radius:50%;background:#d6402b;opacity:.35;animation:hkr 1.3s ease-out infinite}@keyframes hkr{to{transform:scale(1.32);opacity:0}}.still .hkc.rec:before{animation:none}@media(prefers-reduced-motion:reduce){.hkc.rec:before{animation:none}}@media(max-height:480px){.hkp{padding:12px 18px;display:grid;grid-template-columns:auto 1fr;column-gap:20px;align-items:center;width:min(600px,100%)}.hkp .hkc{grid-row:1/3;margin:0}.hkp p{align-self:end;padding:0 54px 0 0}.hkp small{align-self:start}}';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function off() { return ['Rimocon', 'Yoru', 'Ochi'].some(function (k) { return root[k] && root[k].on && root[k].on(); }) || D.hidden; }   // 遊びを止める画面が出た・画面を離れた
  function say(t) { if (O.hear() && root.Yomi && Yomi.ok()) { try { Yomi.say(t, true); } catch (e) {} } }
  async function open() {
    if (box || !O) return; var s = O.save(), w = may(sent(), Date.now()), o = box = el('<div class="ov hko novb noruby noic" role="dialog"><div class="hkp novb"><p></p><div class="hkc"></div><small></small><button type="button" class="hkx noic" aria-label="やめる">✕</button></div></div>');
    var S = { at: Date.now(), place: O.place(), lv: s && s.hero && s.hero.lv || 0, small: s && s.small ? s.small.age : 0, taps: taps.slice(), errs: errs.slice(), pic: null, more: {}, nm: names() }; try { S.more = O.more() || {}; } catch (e) {}
    if (!w) { var f = await frame(); if (f && f.v) S.pic = f.v; else S.errs.push([Date.now(), 'snap ' + (f && f.e && f.e.message || 'おそい')]); }   // 止める前に写す（止めると、別の絵がかぶさる遊びがあるため）
    if (box !== o) return; var back = O.stop(), R = null, at = Date.now(), t0 = 0, busy = false, P = o.querySelector('p'), C = o.querySelector('.hkc'), Q = o.querySelector('small'), XB = o.querySelector('.hkx'); place();
    function fin() { if (box !== o) return; box = shut = null; clearInterval(tm); if (R) { R.stop(); R = null; } if (root.Yomi) Yomi.stop(); o.remove(); try { back(); } catch (e) { ce.call(console, e); } }
    shut = fin; XB.addEventListener('click', function (e) { e.stopPropagation(); fin(); }); o.addEventListener('click', function (e) { e.stopPropagation(); }); D.body.appendChild(o);
    var tm = setInterval(function () { if (!o.isConnected || off()) return fin(); if (R && t0) { var k = (Date.now() - t0) / 1000 / SEC, c = C.querySelector('circle'); if (c) c.setAttribute('stroke-dashoffset', 472 * Math.min(1, k)); if (k >= 1) stop(); } else if (!busy && Date.now() - at > IDLE) fin(); }, 250);
    function put(p, h, q, cls, x) { P.textContent = p; C.className = 'hkc ' + (cls || ''); C.innerHTML = h; Q.textContent = q || ''; XB.hidden = !x; at = Date.now(); var b = C.querySelector('button'); return b; }
    function end(p, q) { put(p, '<div class="hkm">' + OK + '</div>', q); say(p + q); setTimeout(fin, 3200); }
    function ask() { var p = 'こまった ことを おしえてね', q = 'まるい ボタンを おして、おはなししてね。'; put(p, '<button type="button" class="noic" aria-label="はなす">' + MIC + '</button>', q, '', 1).addEventListener('click', start); say(p + '。' + q); }
    async function start() {
      if (busy || R) return; busy = true; if (root.Yomi) Yomi.stop(); put('ちょっと まってね', '<div class="hkm w">' + MIC + '</div>', '');
      try { var r = await voice(); if (box !== o) return r.stop(); R = r; t0 = Date.now(); busy = false; put('きいているよ', '<svg viewBox="0 0 164 164"><circle cx="82" cy="82" r="75" fill="none" stroke="#d6402b" stroke-width="7" stroke-dasharray="472" stroke-dashoffset="0"/></svg><button type="button" class="noic" aria-label="おわり">' + STOP + '</button>', 'おわったら、あかい ボタンを おしてね。', 'rec', 1).addEventListener('click', stop); }
      catch (e) { if (box !== o) return; busy = false; ce.call(console, e); var n = String(e && e.name || e), p = 'こえは とれなかったよ', q = 'ボタンを おすと、がめんだけ おくるよ。'; put(p, '<button type="button" class="noic" aria-label="おくる">' + SEND + '</button>', q, '', 1).addEventListener('click', function () { send(null, 0, n); }); say(p + '。' + q); }
    }
    async function stop() { if (!R || busy) return; busy = true; var r = R, n = Math.round((Date.now() - t0) / 1000); R = null; put('おくっているよ', '<div class="hkm w">' + SEND + '</div>', ''); send(await r.stop(), n, ''); }
    async function send(v, n, why) {
      busy = true; put('おくっているよ', '<div class="hkm w">' + SEND + '</div>', ''); var r = ''; try { r = await post(S, v, n, why); } catch (e) { ce.call(console, e); } if (box !== o) return;
      if (r === 'sent') end('とどいたよ', 'おしえてくれて、ありがとう。'); else if (r === 'kept') end('あずかったよ', 'つながったら、おくっておくね。'); else { busy = false; put('おくれなかったよ', '<button type="button" class="noic" aria-label="もういちど">' + SEND + '</button>', 'もういちど おしてね。', '', 1).addEventListener('click', function () { send(v, n, why); }); say('おくれなかったよ。もういちど おしてね。'); }
    }
    if (w === 'day') end('きょうは たくさん', 'おしえてくれて、ありがとう。'); else if (w) end('さっきの おはなし', 'ちゃんと あずかっているよ。'); else ask();
  }
  // ---- 小さいボタン ---- 右の真ん中。ほかのボタンや、字を書く所に当たる時だけ、よける。どこにも置けない時は出さない
  var HIT = 'button,a,input,select,textarea,.pad,.ygi,#bg,#hpx,.obi,.kan.on,.toast,.wr canvas,.wb,.wb canvas,.wp canvas,.mmx,.mmp,.yov,.kyp,.tim,.plate,.qz,.qs,.talk,.say,.koe-w,.koe-t,.koe-x,.koe-hi';
  // 画面の幅と高さ。innerWidth・innerHeight は使わない：iPad の Safari では、指で広げている間は見えている分だけの小さい数になり、右の端のつもりが画面の真ん中になる（本人 2026-12-30「画面の真ん中にあります」）
  // 画面が広がった時は、kakudai.js が body を縮めて元の見え方にもどす（html に kkd が付く）。その間は、body の中の数え方で場所を決め、getBoundingClientRect や指の場所は inn() で body の中の数へ直す
  function body() { var b = D.body, k = D.documentElement.classList.contains('kkd') && b.offsetWidth && b.offsetHeight ? b.getBoundingClientRect() : null; return k ? { x: k.left, y: k.top, k: k.width / b.offsetWidth || 1, w: b.offsetWidth, h: b.offsetHeight } : null; }
  function inn(x, y) { var b = body(); return b ? [(x - b.x) / b.k, (y - b.y) / b.k] : [x, y]; }
  function size() { var h = D.documentElement, b = body(); return b ? [b.w, b.h] : [h.clientWidth || root.innerWidth, h.clientHeight || root.innerHeight]; }
  // 端から空いた所をさがす時の、端の幅。真ん中（絵や答えの上）には出さない。スマホの幅では、端だけだと置けない事があるので、全部から
  function hashi(c, W0, H0) { return W0 < 600 || H0 < 480 || c[0] < 110 || c[0] > W0 - 158; }
  function boxes() { var z = size(), W0 = z[0], H0 = z[1], K = body() || { x: 0, y: 0, k: 1 }, l = []; D.querySelectorAll(HIT).forEach(function (e) { if (e === btn || e.closest('.hko')) return; var r = e.getBoundingClientRect(); r = { width: r.width / K.k, height: r.height / K.k, left: (r.left - K.x) / K.k, top: (r.top - K.y) / K.k, right: (r.right - K.x) / K.k, bottom: (r.bottom - K.y) / K.k }; if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > W0 || r.top > H0) return; var c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none') return; l.push([r.left, r.top, r.right, r.bottom]); }); return l; }
  // その場所の下に、字が無いか（いちばん上に見えている物だけを見る）
  function clean(c) {
    var K = body() || { x: 0, y: 0, k: 1 }, z = 48 * K.k; c = [c[0] * K.k + K.x, c[1] * K.k + K.y];
    for (var i = 0; i < 9; i++) { var x = c[0] + (6 + (i % 3) * 18) * K.k, y = c[1] + (6 + Math.floor(i / 3) * 18) * K.k, l = D.elementsFromPoint(x, y).filter(function (e) { return e !== btn && !e.closest('.hkn'); }), e = l[0]; if (!e || e.tagName === 'CANVAS') continue;
      for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) { var g = D.createRange(); g.selectNodeContents(n); if ([].some.call(g.getClientRects(), function (q) { return q.left < c[0] + z && q.right > c[0] && q.top < c[1] + z && q.bottom > c[1]; })) return false; } } return true;
  }
  var was = '';
  function place() {
    if (!btn) return; var z = size(), W0 = z[0], H0 = z[1], hide = !!box || off(), B = hide ? [] : boxes(), C = []; [0.5, 0.42, 0.58, 0.35, 0.66, 0.28, 0.74, 0.2, 0.82, 0.12, 0.9].forEach(function (k) { C.push([W0 - 50, Math.round(H0 * k - 24)]); }); [0.5, 0.42, 0.58, 0.35, 0.66, 0.28, 0.74, 0.2, 0.82].forEach(function (k) { C.push([2, Math.round(H0 * k - 24)]); });
    if (!hide && was) { var o = was.split(',').map(Number); if (o[0] < W0 && C.some(function (c) { return c[0] === o[0] && c[1] === o[1]; }) && C[0].join() !== was && Date.now() - moved < 4000) C.unshift(o); }   // 行ったり来たりしないように、動いた後の4秒は、置ける限り同じ所
    // まず字の上もよける。だめなら、ボタンなどだけをよける。それでもだめなら、端の近くから空いた所をさがす（右から・下から）。それも無い時は、空くまで出さない
    var F = spot.all(C, B, 48), p = hide ? null : F.filter(clean)[0] || F[0] || null; if (!hide && !p) { C = []; for (var gx = W0 - 50; gx > 0; gx -= 26) for (var gy = H0 - 52; gy > 0; gy -= 26) if (hashi([gx, gy], W0, H0)) C.push([gx, gy]); F = spot.all(C, B, 48); p = F.filter(clean)[0] || F[0] || null; } btn.hidden = !p; if (p && p.join() !== was) { was = p.join(); moved = Date.now(); btn.style.left = p[0] + 'px'; btn.style.top = p[1] + 'px'; }
  }
  var moved = 0;
  X.open = open; X.close = function () { if (shut) shut(); }; X.on = function () { return !!box; }; X.flush = flush; X.snap = frame; X.place = place;
  // o＝{ save(): 今の記録, id(): その番号, ver, stop(): 止めて、元へ戻す関数を返す, place(): していた所, hear(): 声を出してよいか, names(): 伏せる名前 → Promise, more(): 調べるための小さい様子 }
  X.start = function (o) {
    O = o; (async function look(n) {
      H = root.Hikae || null; var c = null; try { c = H && await H.cred(); } catch (e) {} if (!c) { if (n) setTimeout(function () { look(n - 1); }, 2000); return; }   // つないだ端末だけ
      try { NM = await o.names(); if (!Array.isArray(NM)) NM = null; } catch (e) { NM = null; } if (!NM) return;   // 名前を伏せられない時は、送らない
      D.head.appendChild(el('<style>' + CSS + '</style>')); btn = el('<button type="button" class="hkn noic novb" aria-label="こまった ことを しらせる" hidden>' + FACE + '</button>'); D.body.appendChild(btn);
      // うっかり防止：小さいボタンの上で押して、ほとんど動かさずに離した時だけ。直前に書いていた・別の指がのっている時は開かない
      var d = null, last = 0, on = {}; D.addEventListener('pointerdown', function (e) { on[e.pointerId] = 1; if (e.target.closest && e.target.closest('.hkn')) d = { x: e.clientX, y: e.clientY, ok: Object.keys(on).length === 1 && Date.now() - last > 350 }; else d = null; }, true);
      ['pointerup', 'pointercancel'].forEach(function (k) { D.addEventListener(k, function (e) { delete on[e.pointerId]; if (!(e.target.closest && e.target.closest('.hkn'))) last = Date.now(); }, true); });
      btn.addEventListener('click', function (e) { e.stopPropagation(); var z = d; d = null; if (z && z.ok && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 14) open(); });
      place(); setInterval(place, 500); root.addEventListener('resize', place); setTimeout(flush, 5000); setInterval(flush, 60000); root.addEventListener('online', flush);
    })(30);
  };
})(typeof window === 'undefined' ? globalThis : window);
