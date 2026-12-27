// 問題集の取り込み：写真・PDF → 縮めた写真 → 中継（Apps Script の 取り込み.gs）→ Claude → 確かめる → Pack.add（この端末）と Pack.sync（ほかの端末）
(function () {
  'use strict';
  var MAX = 10, EDGE = 2200, PER = 2, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var $ = function (i) { return document.getElementById(i); }, H = window.Hikae, KY = QuizKyouka.ruby, imgs = [], g = 0, same = 0, busy = false, D = null, run = 0, pdf = null, info = null;
  function show(i, v) { $(i).hidden = !v; }
  function el(t, x) { var e = document.createElement(t); if (x != null) e.textContent = x; return e; }
  function say(t, btns) { $('mt').textContent = t || ''; $('mb').textContent = ''; (btns || []).forEach(function (b) { var e = el('button', b[0]); e.onclick = function () { say(''); b[1](); }; $('mb').append(e); }); show('msg', t); if (t) $('msg').scrollIntoView({ block: 'nearest' }); }
  function why(e) {
    var t = String(e && e.message || e);
    return /NOKEY/.test(t) ? H.full() ? 'まだ準備ができていません。Claudeの鍵を入れると使えます（いちばん下の「大人の方へ」）。' : 'まだ準備ができていません。大人の人に聞いてください。' : /LIMIT/.test(t) ? '今日使える分を使い切りました。明日また使えます。' : /CREDIT/.test(t) ? '今月のClaudeの利用枠がなくなりました。' : /BUSY/.test(t) ? 'Claudeが混み合っています。少し待って、もう一度試してください。'
      : /使えない操作/.test(t) ? '取り込みの準備がまだ終わっていません。' : /KEY_NG/.test(t) ? 'この端末のつなぎ直しが必要です。' : /abort|fetch|network|load failed/i.test(t) || e && e.name === 'AbortError' ? '通信できませんでした。電波のよい所で、もう一度試してください。' : t.slice(0, 80);
  }
  // Claude を呼ぶ操作は時間がかかる。受付番号 rid を付け、返事が届かず送り直しても、二重に作らない
  async function call(fn, args) {
    var c = await H.cred(), rid = 'to' + hex(8); if (!c) throw new Error('KEY_NG');
    for (var n = 0; ; n++) {
      var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 300000);
      try { var r = await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: c.key, rid: rid }), signal: ac.signal }), j = JSON.parse(await r.text()); if (j.err && /BUSY_RETRY/.test(j.err)) throw new TypeError('network'); if (j.err) throw new Error(j.err); return j.res; }
      catch (e) { if (n > 1 || !(e instanceof TypeError || e instanceof SyntaxError)) throw e; await new Promise(function (ok) { setTimeout(ok, 3000); }); } finally { clearTimeout(t); }
    }
  }
  function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

  // ---- 1 写真を入れる ----
  function shrink(src, w, h, turn) {                // 長い辺を EDGE までに縮めて JPEG にする
    var k = Math.min(1, EDGE / Math.max(w, h)), W = Math.round(w * k), Hh = Math.round(h * k), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = turn ? Hh : W; c.height = turn ? W : Hh; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (turn) { x.translate(Hh, 0); x.rotate(Math.PI / 2); } x.drawImage(src, 0, 0, W, Hh); return blob(c);
  }
  function blob(c) { return new Promise(function (ok, ng) { c.toBlob(function (b) { c.width = c.height = 0; b ? ok(b) : ng(new Error('写真を読めませんでした。')); }, 'image/jpeg', 0.82); }); }
  function pic(b) { return new Promise(function (ok, ng) { var i = new Image(), u = URL.createObjectURL(b); i.onload = function () { ok(i); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); }; i.onerror = function () { URL.revokeObjectURL(u); ng(new Error('この写真は開けませんでした。別の写真を選んでください。')); }; i.src = u; }); }
  function put(b) { imgs.push({ b: b, u: URL.createObjectURL(b) }); }
  async function files(l) {
    say(''); for (var i = 0; i < l.length; i++) {
      if (imgs.length >= MAX) { say('1回に入れられるのは10ページまでです。'); break; }
      if (/pdf$/i.test(l[i].type) || /\.pdf$/i.test(l[i].name)) { await openPdf(l[i]); continue; }
      try { var m = await pic(l[i]); put(await shrink(m, m.naturalWidth, m.naturalHeight)); } catch (e) { say(e.message); } draw();
    }
  }
  function draw() {
    $('ph').textContent = ''; imgs.forEach(function (x, i) {
      var f = el('figure'), m = el('img'), d = el('div'), t = el('button', '回す'), z = el('button', '消す'); m.src = x.u; m.alt = (i + 1) + 'ページ目'; t.setAttribute('aria-label', (i + 1) + 'ページ目を回す'); z.setAttribute('aria-label', (i + 1) + 'ページ目を消す');
      t.onclick = async function () { if (busy) return; t.disabled = true; var p = await pic(x.b); x.b = await shrink(p, p.naturalWidth, p.naturalHeight, true); URL.revokeObjectURL(x.u); x.u = URL.createObjectURL(x.b); draw(); };
      z.onclick = function () { if (busy) return; URL.revokeObjectURL(x.u); imgs.splice(imgs.indexOf(x), 1); draw(); }; d.append(t, z); f.append(m, d); $('ph').append(f);
    }); ready();
  }
  ['cam', 'pic', 'pdf'].forEach(function (k) { $(k).addEventListener('change', async function (e) { var l = Array.from(e.target.files); e.target.value = ''; if (!busy) await files(l); }); });

  // ---- PDF：1ページなら そのまま、多ければ 小さい絵から選ぶ。12ページずつ見せる ----
  async function openPdf(f) {
    try {
      say('PDFを開いています…'); var L = await import('./lib/pdf.min.js'); L.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.js', location.href.split(/[?#]/)[0]).href;
      if (pdf) pdf.doc.destroy(); pdf = null; var doc = await L.getDocument({ data: new Uint8Array(await f.arrayBuffer()), cMapUrl: new URL('lib/cmaps/', location.href.split(/[?#]/)[0]).href, cMapPacked: true, isEvalSupported: false }).promise; say('');
      if (doc.numPages === 1) { put(await page(doc, 1, EDGE)); doc.destroy(); return draw(); }
      pdf = { doc: doc, at: 0, sel: [] }; $('pgl').textContent = ''; show('pg', true); await more(); $('pg').scrollIntoView();
    } catch (e) { console.error(e); say(/password/i.test(e.name + e.message) ? 'パスワード付きのPDFは開けません。' : 'このPDFは開けませんでした。'); }
  }
  async function page(doc, n, edge) { var p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), c = document.createElement('canvas'); v = p.getViewport({ scale: edge / Math.max(v.width, v.height) }); c.width = Math.round(v.width); c.height = Math.round(v.height); await p.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise; p.cleanup(); return blob(c); }
  function pgs() { $('pgt').textContent = '全' + pdf.doc.numPages + 'ページ。使うページを押してください（' + pdf.sel.length + 'ページ選択中、あと' + Math.max(0, MAX - imgs.length - pdf.sel.length) + 'ページ選べます）。'; $('pgk').disabled = !pdf.sel.length; show('pgm', pdf.at < pdf.doc.numPages); }
  async function more() {
    var me = pdf, to = Math.min(me.doc.numPages, me.at + 12); $('pgm').disabled = true; pgs();
    for (; me.at < to;) {
      var n = ++me.at, u = URL.createObjectURL(await page(me.doc, n, 340)); if (pdf !== me) return URL.revokeObjectURL(u);
      (function (n) { var f = el('figure'), m = el('img'), d = el('div'), b = el('button', n + 'ページ'); m.src = u; m.alt = ''; b.setAttribute('aria-pressed', 'false'); b.onclick = m.onclick = function () { var i = me.sel.indexOf(n); if (i >= 0) me.sel.splice(i, 1); else if (imgs.length + me.sel.length >= MAX) return; else me.sel.push(n); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', String(i < 0)); pgs(); }; d.append(b); f.append(m, d); $('pgl').append(f); })(n);
    } $('pgm').disabled = false; pgs();
  }
  $('pgm').onclick = more; function shut() { if (pdf) { pdf.doc.destroy(); pdf = null; } $('pgl').querySelectorAll('img').forEach(function (m) { URL.revokeObjectURL(m.src); }); $('pgl').textContent = ''; show('pg', false); }
  $('pgx').onclick = shut; $('pgk').onclick = async function () { $('pgk').disabled = true; var me = pdf, l = me.sel.sort(function (a, b) { return a - b; }); try { for (var i = 0; i < l.length; i++) { put(await page(me.doc, l[i], EDGE)); draw(); } } catch (e) { say('読めないページがありました。'); } shut(); $('s2').scrollIntoView({ block: 'nearest' }); };

  // ---- 2 学年と作り方 ----
  [1, 2, 3, 4, 5, 6].forEach(function (n) { var b = el('button', n + '年'); b.onclick = function () { g = n; pick(); }; $('gr').append(b); });
  $('md').querySelectorAll('button').forEach(function (b) { b.onclick = function () { same = +b.dataset.s; pick(); }; });
  function pick() { Array.from($('gr').children).forEach(function (b, i) { b.classList.toggle('on', i + 1 === g); b.setAttribute('aria-pressed', String(i + 1 === g)); }); $('md').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s === same); b.setAttribute('aria-pressed', String(+b.dataset.s === same)); }); if (g) Pack.put('set', { g: g, same: same }).catch(function () {}); ready(); }
  function ready() { $('mk').disabled = busy || !imgs.length || !g; $('mkw').textContent = !imgs.length ? '先に、上の1で写真を入れてください。写真が入ると押せます。' : g ? '' : '先に、上の2で学年を選んでください。'; show('mkw', !busy && $('mkw').textContent); }   // 押せない間は、足りない物を言葉で出す

  // ---- 3 作る ----
  function b64(b) { return new Promise(function (ok, ng) { var r = new FileReader(); r.onload = function () { ok(r.result.split(',')[1]); }; r.onerror = ng; r.readAsDataURL(b); }); }
  function bar(p, t) { document.querySelector('#pr .bar i').style.width = p + '%'; $('prt').textContent = t; if (TB) { var n = imgs.length || 1, v = Math.min(n - 0.001, p / 100 * n), i = Math.floor(v); if (imgs[i]) TB.page(imgs[i].u); } }
  // 待つ間、モンスターが紙の写真の前で待つ。ここでは食べない（食べ終わったように見えて、届けるのを忘れるため）。食べるのは、あそぶページで問題が始まる時
  var TB = null, PET = { idle: '../../game/b_pet_phoenix_1_idle.webp', open: '../../game/b_pet_phoenix_1_attack.webp', mouth: [0.66, 0.69] };
  function pet(on) { if (TB) { TB.off(); TB = null; } if (on && imgs[0]) { TB = Taberu.put($('tb'), Object.assign({ img: imgs[0].u, still: matchMedia('(prefers-reduced-motion:reduce)').matches }, PET)); } }
  async function make() {
    var me = ++run, jobs = [], got = [], err = null, done = 0, sec = 0, lock = null; for (var i = 0; i < imgs.length; i += PER) jobs.push(imgs.slice(i, i + PER)); busy = true; ready(); say(''); show('pr', true); pet(true); $('pr').scrollIntoView({ block: 'center' }); show('s4', false); show('s5', false);
    var tk = setInterval(function () { sec++; bar(Math.min(90, 8 + done / jobs.length * 65 + Math.min(25, sec / 2.4)), '問題を作っています（' + sec + '秒）。モンスターは、おなかをすかせて待っています。'); }, 1000); bar(8, '写真を送っています…');
    try { lock = navigator.wakeLock && await navigator.wakeLock.request('screen'); } catch (e) {}
    try {
      var next = 0, work = async function () { while (next < jobs.length) { var n = next++; try { got[n] = await call('toMake', [{ img: await Promise.all(jobs[n].map(function (x) { return b64(x.b); })), g: g, same: !!same }]); } catch (e) { err = e; console.error(e); if (/NOKEY|LIMIT|CREDIT|KEY_NG|使えない/.test(e.message)) next = jobs.length; } done++; } };
      await Promise.all([work(), work()]); got = got.filter(Boolean); if (!got.length) throw err;
      var seen = {}, cut = 0, skip = 0, l = []; got.forEach(function (r) { skip += r.skip || 0; r.q.forEach(function (x) { if (Pack.why(x) || seen[x[0]] || Pack.calc(x) === false) return cut++; seen[x[0]] = 1; l.push(x); }); });
      if (!l.length) throw new Error((got[0].note || '').slice(0, 60) || '問題を作れませんでした。文字がはっきり写るように、撮り直してください。');
      bar(92, '答えを確かめています…'); var sure = true, ok = [];
      for (i = 0; i < l.length; i += 20) { var part = l.slice(i, i + 20), c = part.map(function (x) { return Pack.make({ id: 'x', q: [x] }, 0, Math.random); }); try { var a = await call('toCheck', [part.map(function (x, n) { return [x[0]].concat(c[n].c.map(function (t) { return t.replace(/《》/g, ''); })); })]); part.forEach(function (x, n) { if (Pack.calc(x) || c[n].c[a[n]] === c[n].a) ok.push(x); else cut++; }); } catch (e) { console.error(e); sure = false; ok = ok.concat(part); } }
      if (!ok.length) throw new Error('答えがはっきりする問題を作れませんでした。撮り直すか、別のページで試してください。');
      D = { g: g, t: (got[0].t || '宿題').replace(/[<>]/g, ''), q: ok, cut: cut, skip: skip, sure: sure, part: got.length < jobs.length }; await Pack.put('draft', D).catch(function () {}); view();
      if (D.part) say('一部のページは作れませんでした（' + why(err) + '）');
    } catch (e) { say(why(e), /NOKEY|LIMIT|CREDIT|KEY_NG|使えない/.test(e.message) || !imgs.length ? [] : [['もう一度', make]]); if (/NOKEY/.test(e.message)) setup(); }
    clearInterval(tk); if (lock) lock.release().catch(function () {}); busy = false; pet(false); show('pr', false); ready(); fresh(true);
  }
  $('mk').onclick = make;

  // ---- 4 確かめて届ける ----
  function view() {
    var n = D.q.length; $('ti').value = QuizKyouka.plain(D.t).slice(0, 24); $('s4t').textContent = n + '問できました。まだ、ゲームには入っていません。いらない問題は、下でしるしを外します。' + (D.cut ? '答えがはっきりしない' + D.cut + '問は外しました。' : '') + (D.skip ? '図を見る問題など' + D.skip + '問は作れませんでした。' : '') + (D.sure ? '' : '答えの点検ができなかったので、答えも見てください。');
    $('ql').textContent = ''; D.q.forEach(function (x, i) { x = Pack.hide(x);   // お子さんに見える形で見せる
      var l = el('label'), c = el('input'), d = el('div'), q = el('div'), a = el('div'); l.className = 'q'; c.type = 'checkbox'; c.checked = true; c.dataset.i = i; q.innerHTML = KY(x[0]); a.className = 'a'; a.innerHTML = '<b>' + KY(x[1]) + '</b><span>' + KY(x[2]) + '</span><span>' + KY(x[3]) + '</span>';   // KY は & と < を文字にする
      c.onchange = function () { l.classList.toggle('off', !c.checked); cnt(); }; d.append(q, a); l.append(c, d); $('ql').append(l);
    }); show('s4', true); cnt(); $('s4').scrollIntoView();
  }
  function on() { return Array.from($('ql').querySelectorAll('input:checked')).map(function (c) { return D.q[c.dataset.i]; }); }
  function cnt() { var n = on().length; $('ok').textContent = n ? n + '問をあそぶページに届ける' : 'あそぶページに届ける'; $('ok').disabled = !n; ['eat', 'eat2'].forEach(function (i) { $(i).textContent = n ? n + '問を食べさせて始める' : '問題を えらんでください'; $(i).disabled = !n; }); }
  $('re').onclick = function () { if (!busy) { show('s4', false); D = null; Pack.put('draft', null).catch(function () {}); if (imgs.length) make(); else $('s1').scrollIntoView(); } };
  // 食べさせて始める：この端末に入れて、あそぶページへ。ほかの端末へ送るのは4秒まで待つ（送れなければ、あそぶページが送り直す）
  ['eat', 'eat2'].forEach(function (i) { $(i).onclick = async function () { var p = await put1(); if (!p) return; $(i).textContent = 'ゲームを開いています…'; await Promise.race([Pack.sync().catch(function () {}), new Promise(function (ok) { setTimeout(ok, 4000); })]); location.href = '../#taberu=' + p.id; }; });
  $('ok').onclick = async function () {
    var p = await put1(), n = p && p.q.length; if (!p) return; D = null; imgs.forEach(function (x) { URL.revokeObjectURL(x.u); }); imgs = []; draw(); show('s4', false); say(''); $('s5t').textContent = n + '問（' + p.g + '年生）が、あそぶページの「宿題の問題」に入りました。'; $('s5g').href = '../#taberu=' + p.id; $('s5s').textContent = 'ほかの端末にも送っています…'; show('s5', true); $('s5').scrollIntoView();
    try { var r = await Pack.sync(); $('s5s').textContent = r ? 'つないだほかの端末では、あそぶページを開くと届きます。' : 'この端末だけに入っています。'; } catch (e) { console.error(e); $('s5s').textContent = 'ほかの端末にはまだ送れていません。次にあそぶページを開いたとき、もう一度送ります。'; }
  };
  async function put1() {                         // しるしの付いた問題を、この端末に入れる。入れた物を返す
    var q = on(), d = new Date(), z = function (n) { return ('0' + n).slice(-2); }, day = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()), p = { id: 't' + day.slice(2).replace(/-/g, '') + hex(3), d: day, g: D.g, t: $('ti').value.replace(/[<>]/g, '').trim() || '宿題', q: q }, off = function (v) { ['ok', 'eat', 'eat2'].forEach(function (i) { $(i).disabled = v; }); }; off(true);
    try { await Pack.add(p); } catch (e) { console.error(e); off(false); say('この端末に保存できませんでした。もう一度試してください。'); return null; }
    await Pack.put('draft', null).catch(function () {}); return p;
  }
  $('mo').onclick = function () { show('s5', false); $('s1').scrollIntoView(); };

  // ---- つなぐ・大人の設定 ----
  function setup() { if (!H.full()) return; show('own', true); $('od').open = true; }
  async function fresh(quiet) {          // quiet＝作った直後。知らせと「もう一度」のボタンを消さない
    var c = await H.cred(); show('link', !c); ['s1', 's2', 's3'].forEach(function (i) { show(i, c); }); show('own', !!H.full()); if (!c) return;
    try { info = await H.call('toInfo', []); $('ki').textContent = info.ready ? 'Claudeの鍵：入っています。今日はあと' + info.left + 'ページ使えます。' : 'Claudeの鍵：まだ入っていません。'; if (!info.ready && !quiet) { say(why('NOKEY')); setup(); } } catch (e) { $('ki').textContent = why(e); if (!quiet) say(why(e)); }
  }
  $('kb').onclick = async function () { var k = $('ke').value.trim(); if (!k) return; $('kb').disabled = true; $('ki').textContent = '確かめています…'; try { info = await H.call('toKey', [k]); $('ke').value = ''; $('ki').textContent = 'Claudeの鍵を入れました。使えます。'; say(''); } catch (e) { $('ki').textContent = why(e); } $('kb').disabled = false; };
  // つなぐQRコードとリンク。コピーと送るは、押した時にすぐ動かす（通信を待った後だと、スマホが断ることがある）
  function lib(f, has) { return has() ? Promise.resolve() : new Promise(function (o, x) { var c = document.createElement('script'); c.src = '../race/lib/' + f; c.onload = o; c.onerror = function () { c.remove(); x(new Error('network')); }; document.head.append(c); }); }
  function qr(cv, text) {
    var q = window.qrcode(0, 'L'), n, m = 4, u, x, i, j; q.addData(text, 'Byte'); q.make(); n = q.getModuleCount(); u = Math.ceil(900 / (n + m * 2)); cv.width = cv.height = (n + m * 2) * u;
    x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.width); x.fillStyle = '#000'; for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + m) * u, (i + m) * u, u, u);
  }
  $('sh').onclick = async function () {
    $('sh').disabled = true; show('she', false);
    try { var r = await H.call('bkInfo', []); $('sl').value = location.origin + location.pathname + '#c=' + encodeURIComponent(H.full().api) + '&k=' + r.key; show('sb', true); show('ss', !!navigator.share); $('sc').textContent = 'リンクをコピーする'; await lib('qrcode.js', function () { return window.qrcode; }); qr($('qr'), $('sl').value); $('qr').scrollIntoView({ block: 'center' }); }
    catch (e) { $('she').textContent = '出せませんでした（' + why(e) + '）'; show('she', true); } $('sh').disabled = false;
  };
  $('sc').onclick = function () { var ok = function () { $('sc').textContent = 'コピーしました'; }, ng = function () { $('sl').focus(); $('sl').select(); $('sc').textContent = '下の文字を長押しでコピー'; }; if (navigator.clipboard) navigator.clipboard.writeText($('sl').value).then(ok, ng); else ng(); };
  $('ss').onclick = function () { navigator.share({ title: '問題集の取り込み', url: $('sl').value }).catch(function () {}); };
  // QRコードの写真を読む。大きさを変えて何度か試す（画面を撮ると、しま模様が出て読めない大きさがある）
  async function readQr(f) {
    await lib('jsqr.js', function () { return window.jsQR; }); var u = URL.createObjectURL(f), im = new Image(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), z = [1000, 1500, 700, 2000, 450], i, k, d, r;
    try { im.src = u; await im.decode(); for (i = 0; i < z.length; i++) { k = Math.min(1, z[i] / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); x.drawImage(im, 0, 0, c.width, c.height); d = x.getImageData(0, 0, c.width, c.height); r = window.jsQR(d.data, c.width, c.height); if (r && r.data) return r.data; } return ''; } finally { URL.revokeObjectURL(u); c.width = c.height = 0; }
  }
  $('qp').onchange = async function () {
    var f = $('qp').files[0], t; if (!f) return; $('qp').disabled = true; $('qpt').textContent = '読んでいます…';
    try { t = await readQr(f); if (!t) say('QRコードを読めませんでした。QRコードが画面いっぱいになるくらい近づけて、もう一度撮ってください。'); else if (await H.link(t)) { say('この端末がつながりました。'); fresh(true); } else say('ちがうQRコードです。取り込みのページの「つなぐQRコードを出す」で出したものを撮ってください。'); } catch (e) { console.error(e); say('写真を読めませんでした。もう一度撮ってください。'); }
    $('qp').value = ''; $('qp').disabled = false; $('qpt').textContent = 'QRコードを撮ってつなぐ';
  };
  var sure2 = 0; $('rs').onclick = async function () {
    if (!sure2) { sure2 = setTimeout(function () { sure2 = 0; $('rs').textContent = '渡したリンクを全部取り消す'; }, 8000); $('rs').textContent = 'もう一度押すと取り消します'; return; }
    clearTimeout(sure2); sure2 = 0; $('rs').disabled = true; try { await H.call('toReset', []); $('rs').textContent = '取り消しました'; $('sl').value = ''; $('qr').width = 0; show('sb', false); } catch (e) { $('rs').textContent = '取り消せませんでした（もう一度）'; } $('rs').disabled = false;
  };
  $('lkb').onclick = async function () { if (await H.link($('lk').value)) { say(''); fresh(); } else say('リンクの形が違います。全部の文字を貼ってください。'); };
  window.addEventListener('beforeunload', function (e) { if (busy) e.preventDefault(); });
  (async function () {
    if (location.hash) { var h = location.hash; history.replaceState(null, '', location.pathname); await H.link(h); }
    try { var s = await Pack.get('set'); if (s) { g = s.g; same = s.same; } } catch (e) {} pick(); draw(); fresh();
    try { var d = await Pack.get('draft'); if (d && d.q) { D = d; view(); } } catch (e) {}
  })();
})();
