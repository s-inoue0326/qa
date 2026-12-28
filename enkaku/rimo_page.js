// 親のリモコンの、通信と家族の鍵（2026-12-28）。画面は rimo.js、受け口は中継の リモコン.gs（enLook・enSend・enRmKey）
// ・鍵は2種類：勉強アプリの鍵（Hikae.full）か、リモコンだけの鍵（rm…。家族のスマホ用。くわしい設定と勉強の記録には使えない）。リモコンだけの鍵は、QRコードの # の後ろで受け取り、この端末の中だけに置く
(function () {
  'use strict';
  var H = Hikae, $ = function (i) { return document.getElementById(i); }, KEY = 'qa_rimo_k', KIDS = [], Q = {}, busy = false, note = '', bell = '', gap = 0, GAS = 'https://script.google.com/macros/s/';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ok(c) { return !!c && /^rm[0-9a-f]{64}$/.test(c.key) && (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.api) || /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(c.api) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); }
  function mine() { try { var c = JSON.parse(localStorage.getItem(KEY)); return ok(c) ? c : null; } catch (e) { return null; } }
  // 家族用のリンク：#r=<送り先>&k=rm…（読んだら、アドレス欄から消す）
  (function () { var m = /#r=([^&\s]+)&k=(rm[0-9a-f]{64})$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname); var a = decodeURIComponent(m[1]), c = { api: /^[\w-]+$/.test(a) ? GAS + a + '/exec' : a, key: m[2] }; if (ok(c)) try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } })();
  var full = !!H.full();
  async function call(fn, args) {
    if (full) return H.call(fn, args); var c = mine(), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 20000);
    try { var j = JSON.parse(await (await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: c.key }), signal: ac.signal })).text()); if (j.err) throw new Error(j.err); return j.res; } finally { clearTimeout(t); }
  }
  function why(e) { var t = String(e && e.message || e); return /使えない操作|NG_FN/.test(t) ? 'リモコンの受け取り側が、まだ新しくなっていません。' : /KEY_NG/.test(t) ? 'つなぎ直しが必要です。' : /BUSY/.test(t) ? '混み合っています。もう一度押してください。' : 'いま送れません。スマホの電波を確かめてください。'; }
  function tell(t) { note = t; $('rn').innerHTML = t ? '<div class="box ng">' + esc(t) + '</div>' : ''; }
  function names() { try { return JSON.parse(localStorage.getItem('qa_mm_na')) || {}; } catch (e) { return {}; } }
  var PL = { t: 'はじめの画面', f: '地図', b: '戦い', q: '問題', r: 'レース', m: 'ゲームセンター', h: '自分の家', d: 'ダンジョン', k: 'みんなでバトル', yoru: '夜の画面' };
  function kids() {
    var na = names(), t = Date.now(); return KIDS.map(function (x) {
      var q = Q[x.dev], g = q ? Object.assign({}, x.g, q.sig) : x.g, base = na[x.dev + '|' + x.who] || (x.small ? x.small + 'さい' : x.sch ? x.sch + '年生' : (x.kind === 'girl' ? '女の子' : '男の子') + 'Lv' + x.lv);
      return { key: x.dev, label: base, on: t - x.seen < 75000, place: PL[x.st] || '', st: x.st, sig: g, seq: q ? q.n || x.g.n + 1 : x.g.n, ack: q && !q.n ? x.n - 1 : x.n, at: q ? q.at : x.g.at || 0 };
    });
  }
  async function look() {
    if (busy || document.hidden || $('top').hidden) return; busy = true; try { var r = await call('enLook', []), dt = Date.now() - r.t; bell = r.b; KIDS = r.l.map(function (x) { x.seen += dt; return x; }).sort(function (a, b) { return (a.small ? 0 : a.sch || 9) < (b.small ? 0 : b.sch || 9) ? 1 : -1; }); Object.keys(Q).forEach(function (d) { var x = KIDS.filter(function (y) { return y.dev === d; })[0]; if (Q[d].n && x && x.g.n >= Q[d].n) delete Q[d]; }); if (note && !gap) tell(''); if (!KIDS.length) tell('まだ、つながったiPadがありません。'); else start(); Rimo.draw(); } catch (e) { tell(why(e)); } busy = false;
  }
  var chain = Promise.resolve();
  function send(l) {                               // 押した順に送る。先に画面へ出し、失敗したら戻す
    var t = Date.now(), id = 'r' + t.toString(36) + Math.random().toString(36).slice(2, 7); l.forEach(function (x) { Q[x.key] = { sig: Object.assign({}, (Q[x.key] || {}).sig, x.sig), at: t, id: id }; });
    chain = chain.then(async function () {
      gap++; try { var a = [{ id: id, l: l.map(function (x) { return { dev: x.key, sig: x.sig }; }) }], r; try { r = await call('enSend', a); } catch (e) { if (/KEY_NG|使えない|違います/.test(e.message)) throw e; r = await call('enSend', a); }   // 電波のせいなら、1回だけ送り直す（同じ番号なので2回は入らない）
        if (/^[0-9a-z]{24,64}$/.test(bell)) fetch('https://ntfy.sh/mb' + bell, { method: 'POST', body: '1' }).catch(function () { });   // 呼び鈴。中身は「1」だけ
        Object.keys(r).forEach(function (d) { if (Q[d] && Q[d].id === id) Q[d].n = r[d]; }); tell(''); } catch (e) { l.forEach(function (x) { if (Q[x.key] && Q[x.key].id === id) delete Q[x.key]; }); tell(why(e)); } gap--; Rimo.draw(); fast = Date.now() + 20000; look();
    });
  }
  var on = false, fast = 0; function start() { if (on) return; on = true; $('rm').innerHTML = ''; Rimo.start($('rm'), { kids: kids, send: send, say: tell }); }
  function show(k) { $('top').hidden = k; $('old').hidden = !k; scrollTo(0, 0); if (k) Kuwashii.load(true); else look(); }
  $('more').addEventListener('click', function () { show(true); }); $('less').addEventListener('click', function () { show(false); });
  $('fam').addEventListener('click', async function () {
    var b = $('fm'); if (b.innerHTML) { b.innerHTML = ''; return; } b.innerHTML = '<div class="box">作っています…</div>';
    try { var k = (await call('enRmKey', [{}])).key, a = H.full().api, m = /\/s\/([\w-]+)\/exec$/.exec(a), u = location.origin + location.pathname + '#r=' + (m ? m[1] : encodeURIComponent(a)) + '&k=' + k, q = qrcode(0, 'M'); q.addData(u); q.make(); b.innerHTML = '<div class="box qr"><b>家族のスマホのカメラで、これを映してください</b><div>' + q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }) + '</div><p class="sub">このQRコードで開けるのは、リモコンだけです。くわしい設定と、勉強の記録は見られません。QRコードは、家族のほかには見せないでください。</p><button data-new>新しい鍵に替える（前に渡したスマホは使えなくなります）</button></div>'; b.querySelector('[data-new]').addEventListener('click', async function () { try { await call('enRmKey', [{ fresh: 1 }]); b.innerHTML = ''; $('fam').click(); } catch (e) { b.innerHTML = '<div class="box ng">' + esc(why(e)) + '</div>'; } }); } catch (e) { b.innerHTML = '<div class="box ng">' + esc(why(e)) + '</div>'; }
  });
  if (!full && !mine()) { $('rm').innerHTML = '<div class="box"><b>このスマホは、まだリモコンにつながっていません。</b><br>勉強アプリを使っているスマホでこのページを開き、「くわしい設定」→「家族のスマホでも使う」のQRコードを、このスマホのカメラで映してください。</div>'; $('more').hidden = true; return; }
  $('more').hidden = !full; look(); var n = 0; setInterval(function () { if (Date.now() < fast || ++n % 3 === 0) look(); }, 1500); document.addEventListener('visibilitychange', function () { if (!document.hidden) look(); });
})();
