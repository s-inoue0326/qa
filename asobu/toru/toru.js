// 宿題の取り込み：遊ぶ子（あそぶページで選ぶ）→ 写真・PDF → 縮めた写真 → 中継（Apps Script の 取り込み.gs）→ Claude が作る → 紙の判定（hantei.js）→ 別の回の Claude が解いて確かめる → Pack.add → あそぶページで食べて始まる
// 人が確かめる画面は無い。止まるのは、紙の判定・全部だめだったとき・通信の失敗だけ
(function () {
  'use strict';
  var WHO = (/^#w=(main|p\d)$/.exec(location.hash) || [])[1] || (Namae.now() || {}).id || '', KID = null;   // だれの宿題か（あそぶページで選んだ記録の番号。名前はアドレスに入れない）
  var MAX = 10, EDGE = 2200, PER = 1, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var $ = function (i) { return document.getElementById(i); }, H = window.Hikae, imgs = [], same = 0, busy = false, RAW = null, pdf = null, info = null;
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

  // 止まった時の画面。次に押すボタンは1つだけ：cam＝撮り直す、pdf＝PDFを選ぶ、それ以外（関数）＝もう一度。無ければボタンも無い（右上の「もどる」だけ）
  function fail(t, go, cam) { ['s1', 'ok', 'ps', 'pr'].forEach(function (i) { show(i, false); }); $('nt').textContent = t; show('nc', go === 'cam'); $('nct').textContent = cam || 'もう一度撮る'; show('nf', go === 'pdf'); show('na2', typeof go === 'function'); $('na2').onclick = function () { show('no', false); go(); }; show('nv', Yomi.ok()); show('no', true); scrollTo(0, 0); Yomi.say(t); }
  // ---- 1 写真を入れる ----
  function shrink(src, w, h) {                      // 長い辺を EDGE までに縮めて JPEG にする
    var k = Math.min(1, EDGE / Math.max(w, h)), W = Math.round(w * k), Hh = Math.round(h * k), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = Hh; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(src, 0, 0, W, Hh); return blob(c);
  }
  function blob(c) { return new Promise(function (ok, ng) { c.toBlob(function (b) { c.width = c.height = 0; b ? ok(b) : ng(new Error('写真を読めませんでした。')); }, 'image/jpeg', 0.82); }); }
  function pic(b) { return new Promise(function (ok, ng) { var i = new Image(), u = URL.createObjectURL(b); i.onload = function () { ok(i); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); }; i.onerror = function () { URL.revokeObjectURL(u); ng(new Error('この写真は開けませんでした。別の写真を選んでください。')); }; i.src = u; }); }
  function put(b) { imgs.push({ b: b, u: URL.createObjectURL(b) }); }
  async function files(l) {                         // 入れたら、そのまま作り始める（PDFが2ページ以上のときだけ、使うページを選ぶ）
    say(''); show('no', false); show('ok', false); shut(); drop(); var wait = false; for (var i = 0; i < l.length; i++) {
      if (imgs.length >= MAX) break;
      if (/pdf$/i.test(l[i].type) || /\.pdf$/i.test(l[i].name)) { if (!await openPdf(l[i])) wait = true; continue; }
      try { var m = await pic(l[i]); put(await shrink(m, m.naturalWidth, m.naturalHeight)); } catch (e) { return fail(e.message, 'cam'); }
    } if (imgs.length && !wait) make();
  }
  function drop() { imgs.forEach(function (x) { URL.revokeObjectURL(x.u); }); imgs = []; RAW = null; }
  ['cam', 'cam2', 'pic', 'pdf', 'pdf2'].forEach(function (k) { $(k).addEventListener('change', async function (e) { var l = Array.from(e.target.files); e.target.value = ''; if (!busy && l.length) await files(l); }); });

  // ---- PDF：1ページなら そのまま、多ければ 小さい絵から選ぶ。12ページずつ見せる ----
  async function openPdf(f) {
    try {
      say('PDFを開いています…'); var L = await import('./lib/pdf.min.js'); L.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.js', location.href.split(/[?#]/)[0]).href;
      if (pdf) pdf.doc.destroy(); pdf = null; var doc = await L.getDocument({ data: new Uint8Array(await f.arrayBuffer()), cMapUrl: new URL('lib/cmaps/', location.href.split(/[?#]/)[0]).href, cMapPacked: true, isEvalSupported: false }).promise; say('');
      if (doc.numPages === 1) { put(await page(doc, 1, EDGE)); doc.destroy(); return true; }
      pdf = { doc: doc, at: 0, sel: [] }; show('s1', false); $('pgl').textContent = ''; show('pg', true); await more(); $('pg').scrollIntoView();
    } catch (e) { console.error(e); say(''); fail(/password/i.test(e.name + e.message) ? 'パスワード付きのPDFは開けません。' : 'このPDFは開けませんでした。', 'pdf'); return true; }
  }
  // PDFのURL：この画面からは ほかの所のPDFを直接読めないので、中継に取ってきてもらう
  $('ub').onclick = function () { show('up', true); $('uu').focus(); };
  $('uk').onclick = async function () {
    var u = $('uu').value.trim(), e = '', r; if (!u || busy) return; busy = true; $('uk').disabled = true; say('PDFを取りに行っています…');
    try { r = await call('toUrl', [u]); } catch (x) { console.error(x); e = String(x.message || x); } busy = false; $('uk').disabled = false; say('');
    if (gone) return; if (e) return fail(/URL_BIG/.test(e) ? 'このPDFは大きすぎます。PDFを端末に入れてから、選んでください。' : /URL_|使えない操作/.test(e) ? 'このURLからは、PDFを取れませんでした。PDFを端末に入れてから、選んでください。' : why(x0(e)), /URL_|使えない操作/.test(e) ? 'pdf' : $('uk').onclick);
    $('uu').value = ''; await files([new File([Uint8Array.from(atob(r.b), function (c) { return c.charCodeAt(0); })], 'a.pdf', { type: 'application/pdf' })]);
  };
  function x0(t) { return new Error(t); }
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
  $('pgx').onclick = function () { shut(); fresh(true); }; $('pgk').onclick = async function () { $('pgk').disabled = true; var me = pdf, l = me.sel.sort(function (a, b) { return a - b; }); try { for (var i = 0; i < l.length; i++) put(await page(me.doc, l[i], EDGE)); } catch (e) { console.error(e); } shut(); if (imgs.length) make(); else fail('ページを読めませんでした。', 'pdf'); };

  // ---- 作る ----
  function b64(b) { return new Promise(function (ok, ng) { var r = new FileReader(); r.onload = function () { ok(r.result.split(',')[1]); }; r.onerror = ng; r.readAsDataURL(b); }); }
  function bar(p, t) { document.querySelector('#pr .bar i').style.width = p + '%'; $('prt').textContent = t; if (TB) { var n = imgs.length || 1, i = Math.floor(Math.min(n - 0.001, p / 100 * n)); if (imgs[i]) TB.page(imgs[i].u); } }
  // 待つ間、モンスターが紙の写真の前で待つ。ここでは食べない（食べるのは、あそぶページで問題が始まる時。ここで食べると、終わったように見える）
  var TB = null, PET = { idle: '../../game/b_pet_phoenix_1_idle.webp', open: '../../game/b_pet_phoenix_1_attack.webp', mouth: [0.66, 0.69] };
  function pet(on) { if (TB) { TB.off(); TB = null; } if (on && imgs[0]) { TB = Taberu.put($('tb'), Object.assign({ img: imgs[0].u, still: matchMedia('(prefers-reduced-motion:reduce)').matches }, PET)); } }
  var NET = /混み合って|通信できません/, DEAD = /NOKEY|LIMIT|CREDIT|KEY_NG|使えない/;
  async function make(pass) {                       // pass＝保護者が「今回は通す」を選んだ
    pass = pass === true; if (busy) return; var sec = 0, lock = null, go = ''; busy = true; say(''); ['s1', 'no', 'lg', 'ok'].forEach(function (i) { show(i, false); }); show('pr', true); pet(true); scrollTo(0, 0);
    var at = RAW ? 60 : 8, tk = setInterval(function () { sec++; bar(Math.min(at < 60 ? 60 : 95, at + sec * 2.2), at < 60 ? '紙を読んでいるよ。ちょっと待ってね（' + sec + '秒）' : '答えを確かめているよ。もうすぐ始まるよ（' + sec + '秒）'); }, 1000); bar(at, '紙を読んでいるよ。ちょっと待ってね');
    try { lock = navigator.wakeLock && await navigator.wakeLock.request('screen'); } catch (e) {}
    try {
      if (!RAW) RAW = await ask(); var play = RAW.kind && !RAW.q.length; if (play && ALL) throw new Error('点つなぎ・めいろの紙は、iPadの「宿題を食べさせる」で撮ると遊べます。'); var no = pass ? null : await judge(play); if (no && no.go) go = 'taberu=' + no.go; else if (no) stop(no.why); else if (play) go = 'asobi=' + RAW.kind + '&lv=' + RAW.lv; else { at = 60; sec = 0; go = 'taberu=' + await finish(pass); }
    } catch (e) { console.error(e); if (!gone) fail(why(e), DEAD.test(e.message) ? null : NET.test(why(e)) ? function () { make(pass); } : 'cam'); if (/NOKEY/.test(e.message)) setup(); }
    clearInterval(tk); if (lock) lock.release().catch(function () {}); busy = false; if (gone) return; if (go && ALL) { pet(false); show('pr', false); show('lg', true); return sent(); } if (go) { say(''); bar(100, 'できた！'); location.href = '../#' + go + '&w=' + WHO; return; }
    pet(false); show('pr', false); show('lg', true); if (RAW && !RAW.q.length) RAW = null; fresh(true);
  }
  // 学年で入れた宿題を、家族のiPadへ届ける。届かなければ、その場で送り直せる
  async function sent() {
    show('ok', false); say('iPadへ届けています…'); var ok = await Pack.sync().then(function (r) { return !!r; }, function (e) { console.error(e); return false; }); say(''); fresh(true); if (!ok) return fail('問題はできました。まだiPadへ届いていません。', sent);
    $('okt').textContent = KID.g + '年生の宿題を、iPadへ届けました。'; $('oks').textContent = '問題は' + MADE + '問です。iPadで「モンブロ」を開くと出てきます。'; show('s1', false); show('ok', true); scrollTo(0, 0);
  }
  var MADE = 0; $('okb').onclick = function () { show('ok', false); show('s1', true); };
  function plain(e) { var c = e.cloneNode(true); c.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return c.textContent; }
  // 写真を2枚ずつ送る。届かなかった分は、もう1回だけ自動で送る
  async function ask() {
    var jobs = [], got = [], err = null, next = 0; for (var i = 0; i < imgs.length; i += PER) jobs.push(imgs.slice(i, i + PER));
    async function one(n) { for (var k = 0; k < 2 && !got[n]; k++) try { got[n] = await call('toMake', [{ img: await Promise.all(jobs[n].map(function (x) { return b64(x.b); })), g: KID.g || 1, same: !!same }]); } catch (e) { err = e; console.error(e); if (DEAD.test(e.message)) next = k = jobs.length + 2; } }
    async function work() { while (next < jobs.length) await one(next++); } await Promise.all([work(), work(), work()]); var miss = jobs.length - got.filter(Boolean).length; got = got.filter(Boolean); if (!got.length) throw err;
    var o = { q: [], extra: [], n: 0, src: [], gr: 0, skip: 0, miss: miss, t: (got[0].t || '宿題').replace(/[<>]/g, ''), note: got[0].note || '' }; got.forEach(function (r) { o.q = o.q.concat(r.q || []); o.extra = o.extra.concat(r.extra || []); o.n += r.n || (r.q || []).length; o.src = o.src.concat(r.src || []); o.gr = Math.max(o.gr, r.grade || 0); o.skip += r.skip || 0; if (/^(ten|musubi|meiro)$/.test(r.kind)) { o.kind = o.kind || r.kind; o.lv = Math.max(o.lv || 0, Math.min(5, r.lv || 0)); } }); return o;
  }
  // 前に食べた紙・かんたんすぎる紙なら止める。途中でやめた紙なら、続きから
  // play＝点つなぎ・線結び・迷路の紙（問題は作らず、同じ種類の遊びをゲームがその場で作る）。毎回ちがう物が出るので、同じ紙でも止めない
  async function judge(play) {
    if (play) return Hantei.easy(KID.g, RAW.gr || 1) ? { why: 'easy' } : null;
    if (ALL) return Hantei.find(Hantei.fp(RAW.src), Pack.all().map(function (x) { return x.id; }), await Pack.get('fp') || {}) ? { why: 'had' } : Hantei.easy(KID.g, RAW.gr) ? { why: 'low' } : null;
    var P = KID.s.pack || {}, own = P.own || {}, id = Hantei.find(Hantei.fp(RAW.src), Object.keys(own).sort(function (a, b) { return own[a] - own[b]; }), await Pack.get('fp') || {}), p, st;
    if (id) { await Pack.own(); p = Pack.all().filter(function (x) { return x.id === id; })[0]; st = (P.st || {})[id] || {}; return p && p.q.some(function (x, i) { return x && !st[i]; }) ? { go: id } : { why: 'same' }; }
    return Hantei.easy(KID.g, RAW.gr) ? { why: 'easy' } : null;
  }
  // 答えを見せずに、別の回の Claude に解かせる。計算はここでも計算する。合わない問題は外し、外した物は記録に残す
  async function finish(pass) {
    var seen = {}, cut = [], l = [], ok = [], off = function (x, w) { cut.push({ q: x.slice(0, 4).map(function (t) { return QuizKyouka.plain(String(t)).slice(0, 80); }), w: w }); };
    // 紙の問題数（RAW.n）にそろえる。計算はここで確かめ、ほかは別の回の Claude に解かせる。外れた分は、予備（extra）で埋める
    var N = RAW.n || RAW.q.length, a = [], jobs = [], bad = null, res; RAW.q.concat(RAW.extra).forEach(function (x, n) { if (!Array.isArray(x)) return; if (Pack.why(x)) return off(x, '形が合わない'); if (seen[x[0]]) return off(x, '同じ問題がある'); if (Pack.calc(x) === false) return off(x, '計算が合わない'); seen[x[0]] = 1; l.push(x); });
    if (!l.length) throw new Error(RAW.q.length ? '答えがはっきりする問題を作れませんでした。別の紙を撮ってください。' : (RAW.note || '').slice(0, 60) || '紙の文字を読めませんでした。明るい所で、紙をまっすぐ撮ってください。');
    a = l.filter(function (x) { return !Pack.calc(x); }); for (var i = 0; i < a.length; i += 20) jobs.push(a.slice(i, i + 20));
    res = await Promise.all(jobs.map(async function (part) {
      var c = part.map(function (x) { return Pack.make({ id: 'x', q: [x] }, 0, Math.random); }), r = null; for (var k = 0; k < 2 && !r; k++) try { r = await call('toCheck', [part.map(function (x, n) { return [x[0]].concat(c[n].c.map(function (t) { return t.replace(/《》/g, ''); })); })]); } catch (e) { bad = e; console.error(e); if (DEAD.test(e.message)) break; }
      return part.filter(function (x, n) { if (r && c[n].c[r[n]] === c[n].a) return true; off(x, r ? '2回目に解いた答えと合わない' : '答えを確かめられなかった'); });
    })); a = [].concat.apply([], res); ok = l.filter(function (x) { return Pack.calc(x) || a.indexOf(x) >= 0; }).slice(0, N); if (!ok.length && bad) throw bad;
    if (!ok.length) { RAW.q = []; throw new Error('答えがはっきりする問題を作れませんでした。別の紙を撮ってください。'); } MADE = ok.length;
    var d = new Date(), z = function (n) { return ('0' + n).slice(-2); }, day = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()), p = { id: 't' + day.slice(2).replace(/-/g, '') + hex(3), d: day, g: KID.g || Math.max(1, RAW.gr), t: QuizKyouka.plain(RAW.t).slice(0, 24).trim() || '宿題', n: N, q: ok }; if (!ALL) p.w = 1;
    await Pack.add(p); var f = await Pack.get('fp') || {}, I = Object.keys(f); if (I.length > 500) delete f[I[0]]; f[p.id] = Hantei.fp(RAW.src); await Pack.put('fp', f);
    var L = await Pack.get('log') || []; L.unshift({ d: day + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()), w: WHO, t: p.t, n: ok.length, of: N, cut: cut, skip: RAW.skip, miss: RAW.miss, gr: RAW.gr, pass: pass }); await Pack.put('log', L.slice(0, 20)); return p.id;
  }
  // ---- 紙の判定で止まった画面 ----
  var NO = { had: 'この紙は、もう入れてあります。', low: 'この紙は、選んだ学年より かなりやさしい紙です。', same: 'この紙は、もう食べたよ。別の紙を撮ってね！', easy: 'この紙は、もうらくらくだね。いまの学年の紙を撮ってね！' };
  function stop(w) { fail(NO[w], 'cam', '別の紙を撮る'); show('ng', false); show('ps', true); $('ld').open = false; }
  $('nv').onclick = function () { setTimeout(function () { Yomi.say(plain($('nt'))); }, 0); };
  $('np').onclick = function () {                  // 保護者の確認（かけ算）。まちがえたら、別の数で出し直す
    var a = 12 + Math.floor(Math.random() * 7), b = 13 + Math.floor(Math.random() * 6); $('nq').textContent = '大人の方の確認です。' + a + ' × ' + b + ' は？'; $('na').textContent = '';
    [a * b, a * b + 10, a * b - 10, a * b + 20].sort(function (x, y) { return x - y; }).forEach(function (v) { var e = el('button', v); e.onclick = function () { if (v === a * b) make(true); else { show('ng', false); $('np').disabled = true; setTimeout(function () { $('np').disabled = false; }, 5000); } }; $('na').append(e); }); show('ng', true); $('ng').scrollIntoView({ block: 'nearest' });
  };

  // ---- 保護者の方へ：作り方と、これまでの記録 ----
  function mode() { $('md').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s === same); b.setAttribute('aria-pressed', String(+b.dataset.s === same)); }); }
  $('md').querySelectorAll('button').forEach(function (b) { b.onclick = function () { same = +b.dataset.s; mode(); Pack.put('set', { same: same }).catch(function () {}); }; });
  async function logs() {
    var L = await Pack.get('log').catch(function () {}) || []; $('ll').textContent = ''; if (!L.length) return $('ll').append(el('p', 'まだ記録はありません。'));
    L.forEach(function (x) {
      var d = el('div'), u = el('ul'); d.className = 'ln noruby'; d.append(el('b', x.d + '　' + x.t + '　' + x.n + '問' + (x.of && x.of !== x.n ? '（紙は' + x.of + '問）' : '')), el('p', [KID && x.w === WHO ? KID.n : '', x.gr ? '紙の学年：' + x.gr + '年' : '', x.pass ? '大人が通した' : '', x.skip ? '図を見る問題など、文だけの問題に置きかえた物：' + x.skip + '問' : '', x.miss ? '読めなかった写真の組：' + x.miss : '', '外した問題：' + x.cut.length + '問'].filter(Boolean).join('／'))); d.lastChild.className = 's';
      x.cut.forEach(function (c) { u.append(el('li', c.q[0] + '（答え ' + c.q[1] + '）… ' + c.w)); }); if (x.cut.length) d.append(u); $('ll').append(d);
    });
  }

  // ---- つなぐ・大人の設定 ----
  function setup() { if (!H.full()) return; show('own', true); $('od').open = true; }
  async function fresh(quiet) {          // quiet＝作った直後。知らせと「もう一度」のボタンを消さない
    var c = await H.cred(); show('link', !c); show('s0', c && !KID); show('s1', c && KID && !busy && $('no').hidden && $('ok').hidden); show('lg', c && !busy); show('own', !!H.full()); if (!c) return; logs();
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
  // もどる：ページを選んでいる時は1つ前へ。読み取り中は、1回だけ聞く
  var gone = false; $('bk').onclick = function (e) {
    if (pdf) { e.preventDefault(); shut(); fresh(true); scrollTo(0, 0); } else if (ALL && !busy) { e.preventDefault(); ALL = false; KID = null; ['no', 'ok', 's1'].forEach(function (i) { show(i, false); }); show('wk', true); $('wg').textContent = ''; document.body.classList.remove('adl'); fresh(true); } else if (busy) { e.preventDefault(); say('やめて、もどる？', [['つづける', function () {}], ['もどる', function () { gone = true; location.href = '../'; }]]); scrollTo(0, 0); }
  };
  window.addEventListener('beforeunload', function (e) { if (busy && !gone) e.preventDefault(); });
  // 学年を選んで入れる（大人のスマホ）。名前は使わない。できた問題は、学校の学年が同じ子のiPadに出る
  var ALL = false; [1, 2, 3, 4, 5, 6].forEach(function (g) { var b = el('button', g + '年生'); b.onclick = function () { ALL = true; KID = { s: {}, n: '', g: g }; show('wk', false); $('wg').textContent = g + '年生の宿題を、iPadへ届けます'; document.body.classList.add('adl'); $('mo').open = true; show('ch', false); fresh(true); scrollTo(0, 0); }; $('gr').append(b); });
  $('gb').onclick = function () { show('s0k', false); show('s0g', true); };
  (async function () {
    var kids = await GameSave.all().then(function (l) { return l.some(function (x) { return x.v.friend; }); }, function () { return true; }); show('s0k', kids); show('s0g', !kids);
    if (location.hash && !WHO) { var h = location.hash; history.replaceState(null, '', location.pathname); await H.link(h); }
    if (WHO) try {
      GameSave.use(WHO); var s = await GameSave.load(), nm = (await Namae.load(['g1', 'g2', 'g3', 'g4', 'y5', 'y3']).catch(function () { return []; })).filter(function (x) { return x.id === WHO; })[0], G = nm && +(/^g(\d)$/.exec(nm.k) || [])[1] || 0;
      if (s && s.friend) { KID = { s: s, n: nm ? nm.n : s.hero.name, g: s.small ? 0 : s.pack && s.pack.g || G }; $('wn').textContent = KID.n; }
    } catch (e) { console.error(e); say('遊ぶ人の記録を読めませんでした。もう一度開いてください。'); }
    try { var o = await Pack.get('set'); if (o) same = +o.same || 0; } catch (e) {} mode(); fresh();
  })();
})();
