// 親のリモコンの、通信と家族の鍵（2026-12-28）。画面は rimo.js、受け口は中継の リモコン.gs（enLook・enSend・enRmKey）
// ・鍵は2種類：勉強アプリの鍵（Hikae.full）か、リモコンだけの鍵（rm…。家族のスマホ用。くわしい設定と勉強の記録には使えない）。リモコンだけの鍵は、QRコードの # の後ろで受け取り、この端末の中だけに置く
(function () {
  'use strict';
  var H = Hikae, $ = function (i) { return document.getElementById(i); }, KEY = 'qa_rimo_k', KIDS = [], Q = {}, busy = false, note = '', bell = '', gap = 0, GAS = 'https://script.google.com/macros/s/';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ok(c) { return !!c && /^rm[0-9a-f]{64}$/.test(c.key) && (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.api) || /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(c.api) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); }
  function mine() { try { var c = JSON.parse(localStorage.getItem(KEY)); return ok(c) ? c : null; } catch (e) { return null; } }
  // 家族用のリンク：#r=<送り先>&k=rm…（読んだら、アドレス欄から消す）
  (function () { var m = /#r=([^&\s]+)&k=(rm[0-9a-f]{64})(?:&n=([\w-]+))?$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname); var a = decodeURIComponent(m[1]), c = { api: /^[\w-]+$/.test(a) ? GAS + a + '/exec' : a, key: m[2] }; if (ok(c)) try { localStorage.setItem(KEY, JSON.stringify(c)); if (m[3] && Na.open(m[3])) { Na.take(Na.open(m[3])); Rimo.take(Na.cfg(m[3])); } } catch (e) { } })();
  var full = !!H.full(); if ($('asb')) $('asb').hidden = !full; if ($('gkf')) $('gkf').hidden = !full; if ($('srb')) { $('srb').hidden = !full; $('srb').onclick = function () { var n = 0; (function go() { var b = document.querySelector('#rm [data-o="km"]'); if (!b) { if (n++ < 40) setTimeout(go, 250); return; } if (b.getAttribute('aria-expanded') !== 'true') b.click(); setTimeout(function () { $('kmw').scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); })(); }; }
  // 「ピアノを ためす」：お子さんの iPad だけに届いた教本の曲を、いちばん新しい控えから写して、お試し（piano/tameshi.js の控え）に入れてから開く。曲だけで、記録は写さない。読めない時は、曲なしで開く
  if (full && $('pia')) $('pia').addEventListener('click', function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); var a = this, s = a.querySelector('small'), t = s.textContent; if (a.dataset.on) return; a.dataset.on = 1; s.textContent = 'お子さんの曲を写しています…';
    var m = {}; try { m = JSON.parse(sessionStorage.getItem('oya_piano')) || {}; } catch (x) { } delete m.kids_kyoku; sessionStorage.setItem('oya_piano', JSON.stringify(m));   // 前に写した曲を、今の曲として出さない
    function go() { if (!a.dataset.on) return; delete a.dataset.on; s.textContent = t; location.href = a.href; }
    var w = setTimeout(go, 15000); (async function () {
      var did = {}, l = (await H.call('bkList', [])).filter(function (b) { if (did[b.dev] || !Na.child(b.dev)) return false; return did[b.dev] = 1; }), at = localStorage.getItem('qa_rimo_ky'); l.sort(function (x, y) { return (y.dev === at) - (x.dev === at); });
      for (var i = 0; i < Math.min(l.length, 5); i++) { var k = ''; try { k = (await H.unpack(await H.call('bkGet', [l[i].id]))).ls.kids_kyoku; } catch (x) { console.error(x); } if (!k) continue; if (!a.dataset.on) return; m.kids_kyoku = k; sessionStorage.setItem('oya_piano', JSON.stringify(m)); localStorage.setItem('qa_rimo_ky', l[i].dev); return 1; }
    })().catch(function (x) { console.error(x); }).then(function (ok) { clearTimeout(w); if (ok) return go(); s.textContent = 'お子さんの曲は、まだ写せません。曲なしで開きます'; setTimeout(go, 2500); });
  });   // お子さんの続きで試す（asobu/tameshi.html）。控えを読める鍵のスマホだけ
  // タブを閉じて終わったお試しの写し（oyatm_ の入れ物）が残っていたら、片付ける。お試し中（鍵を持つタブがある時）は触らない
  if (navigator.locks && indexedDB.databases) navigator.locks.request('oyatm', { ifAvailable: true }, function (l) { return l && indexedDB.databases().then(function (a) { a.forEach(function (d) { if (/^oyatm_/.test(d.name)) indexedDB.deleteDatabase(d.name); }); }); }).catch(function () { });
  async function call(fn, args) {
    if (full) return H.call(fn, args); var c = mine(), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 20000);
    try { var j = JSON.parse(await (await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: c.key }), signal: ac.signal })).text()); if (j.err) throw new Error(j.err); return j.res; } finally { clearTimeout(t); }
  }
  function why(e) { var t = String(e && e.message || e); return /使えない操作|NG_FN/.test(t) ? 'リモコンの受け取り側が、まだ新しくなっていません。' : /KEY_NG/.test(t) ? 'つなぎ直しが必要です。' : /BUSY/.test(t) ? '混み合っています。もう一度押してください。' : 'いま送れません。スマホの電波を確かめてください。'; }
  function tell(t) { note = t; $('rn').innerHTML = t ? '<div class="box ng">' + esc(t) + '</div>' : ''; }
  // お子さんの iPad だけ（大人の端末は出さない）。家族のスマホでは、QRコードで渡された一覧だけ
  function mineOf(l) { var o = full ? null : Na.only(); return l.filter(function (x) { return o ? x.dev in o || !!(x.c && x.c.na) : Na.child(x.dev); }); }
  function grade(x) { return x.small ? x.small + 'さい' : x.sch ? x.sch + '年生' : (x.kind === 'girl' ? '女の子' : '男の子') + 'Lv' + x.lv; }
  // 名前を入れる欄。まだ入れていない間は開いておき、入れた後は「名前を直す」で開く
  var fixing = false; function form() {
    var b = $('na'); if (!full || !KIDS.length || !Na.ready) { b.innerHTML = ''; return; } if (b.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    if (!fixing && KIDS.every(function (x) { return Na.has(x.dev); })) { b.innerHTML = '<p class="nx"><button data-fix>名前を直す</button></p>'; return; }
    b.innerHTML = '<form class="box nn"><b>お子さんの名前を入れてください</b>' + KIDS.map(function (x) { var p = Na.player(x.dev, x.who); return '<label><span>' + (p ? 'ゲームの中の名前「' + esc(p) + '」' : '') + '（' + esc(grade(x)) + '）</span><input data-d="' + esc(x.dev) + '" data-w="' + esc(x.who) + '" maxlength="12" autocomplete="off" value="' + esc(Na.has(x.dev) ? Na.dev(x.dev, x.who) : '') + '"></label>'; }).join('') + '<button>この名前にする</button><p class="sub">名前は、つないだ家族のスマホにも自動で出ます。公開のページには出ません。</p></form>';
  }
  $('na').addEventListener('click', function (e) { if (e.target.closest('[data-fix]')) { fixing = true; form(); } });
  $('na').addEventListener('submit', function (e) { e.preventDefault(); [].forEach.call($('na').querySelectorAll('input'), function (i) { i.blur(); Na.set(i.dataset.d, i.dataset.w, i.value, true); Onaji.put([i.dataset.d], { na: Na.clean(i.value) }); }); fixing = false; form(); $('fm').innerHTML = ''; Rimo.draw(); });
  var PL = { t: 'はじめの画面', f: '地図', b: '戦い', q: '問題', r: 'レース', m: '世界のとびら', h: '自分の家', d: 'ダンジョン', k: 'みんなでバトル', yoru: '夜の画面', waku: '遊べる時間の外', piano: 'ピアノ', tasuke: '見に行ってあげてください' };
  function sigs(a, b) { var o = Object.assign({}, a, b); if (a && a.os && b && b.os) { o.os = Object.assign({}, a.os); Object.keys(b.os).forEach(function (k) { if (!(Math.abs(o.os[k]) > Math.abs(b.os[k]))) o.os[k] = b.os[k]; }); } return o; }   // 「教えた」の印（os）は、問題ごとに新しい方を残す
  function osOnly(s) { return Object.keys(s).every(function (k) { return k === 'os'; }); }
  function kids() {
    var t = Date.now(); return KIDS.map(function (x) {
      var q = Q[x.dev], g = q ? sigs(x.g, q.sig) : x.g, base = Na.dev(x.dev, x.who) || grade(x);
      return { key: x.dev, label: base, on: t - x.seen < 75000, place: PL[x.st] || '', st: x.st, os: x.os && x.os.w === x.who && Array.isArray(x.os.l) ? x.os.l.map(function (e) { return [x.who + ':' + e[0]].concat(e); }) : [], sig: g, seq: q ? q.n || x.g.n + 1 : x.g.n, ack: q && !q.n ? x.n - 1 : x.n, at: q && !osOnly(q.sig) ? q.at : x.g.at || 0, sent: q ? q.at : Object.keys(x.g.os || {}).reduce(function (a, k) { return Math.max(a, Math.abs(x.g.os[k])); }, x.g.at || 0) };
    });
  }
  async function look() {
    if (busy || document.hidden || $('top').hidden) return; busy = true; try { var r = await call('enLook', []), dt = Date.now() - r.t; bell = r.b; Onaji.look(mineOf(r.l)); KIDS = mineOf(r.l).map(function (x) { x.seen += dt; return x; }).sort(function (a, b) { return (a.small ? 0 : a.sch || 9) < (b.small ? 0 : b.sch || 9) ? 1 : -1; }); Object.keys(Q).forEach(function (d) { var x = KIDS.filter(function (y) { return y.dev === d; })[0]; if (Q[d].n && x && x.g.n >= Q[d].n) delete Q[d]; }); if (note && !gap) tell(''); if (!KIDS.length) tell('まだ、つながったiPadがありません。'); else start(); Rimo.draw(); form(); if (full && !Na.ready) Na.load(H).catch(function (e) { console.error(e); }).then(function () { Na.ready = true; KIDS = mineOf(KIDS); Rimo.draw(); form(); }); } catch (e) { tell(why(e)); } busy = false;
  }
  var chain = Promise.resolve();
  function send(l) {                               // 押した順に送る。先に画面へ出し、失敗したら戻す
    var t = Date.now(), id = 'r' + t.toString(36) + Math.random().toString(36).slice(2, 7); l.forEach(function (x) { Q[x.key] = { sig: sigs((Q[x.key] || {}).sig, x.sig), at: t, id: id }; });
    chain = chain.then(async function () {
      gap++; try { var a = [{ id: id, l: l.map(function (x) { return { dev: x.key, sig: x.sig }; }) }], r; try { r = await call('enSend', a); } catch (e) { if (/KEY_NG|使えない|違います/.test(e.message)) throw e; r = await call('enSend', a); }   // 電波のせいなら、1回だけ送り直す（同じ番号なので2回は入らない）
        if (/^[0-9a-z]{24,60}$/.test(bell)) fetch('https://ntfy.sh/mb' + bell, { method: 'POST', body: '1' }).catch(function () { });   // 呼び鈴。中身は「1」だけ
        Object.keys(r).forEach(function (d) { if (Q[d] && Q[d].id === id) Q[d].n = r[d]; }); tell(''); } catch (e) { l.forEach(function (x) { if (Q[x.key] && Q[x.key].id === id) delete Q[x.key]; }); tell(why(e)); } gap--; Rimo.draw(); fast = Date.now() + 20000; look();
    });
  }
  // 初めの1回を送るのは、勉強アプリの鍵があるスマホだけ（家族のスマホの分は、QRで受け取った写しなので）
  Onaji.start({ call: call, mine: function (d) { var o = full ? Rimo.mine(d) : {}, n = full && Na.has(d) ? Na.dev(d) : '', k = Kami.mine(d); if (n) o.na = n; if (Object.keys(k).length) o.k = k; return o; }, set: function (d, o) {
    Rimo.put(d, o); if (o.k) Kami.put(d, o.k); if ('na' in o && o.na !== (Na.has(d) ? Na.dev(d) : '')) Na.tag(d, o.na);
  } });
  var on = false, fast = 0, neka = false;   // neka＝しせいの画面（neka.js）が公開されているか。無い間は、押しても何も出ないので、ボタンを出さない
  function start() { if (on) return; on = true; $('rm').innerHTML = ''; fetch('../asobu/js/neka.js', { method: 'HEAD' }).then(function (r) { neka = r.ok; Rimo.draw(); }, function () { }); Rimo.start($('rm'), { kids: kids, send: send, say: tell, shi: function () { return neka; }, keep: Onaji.put, habit: ShuOya.tiles, press: function (k) { ShuOya.press(k); Rimo.draw(); }, town: ShuOya.ok, hday: ShuOya.day, who: ShuOya.pick, menu: menu, fix: function (go) { var b = document.querySelector('[data-fix]'); if (go && b) { b.click(); $('na').scrollIntoView({ block: 'nearest' }); } return !!b; } }); Kami.start($('km'), { say: tell, mark: function (d, k) { Onaji.put([d], { k: k }); }, kids: function () { return KIDS.map(function (x) { return { key: x.dev, label: Na.dev(x.dev, x.who) || grade(x), g: x.small ? 0 : x.sch }; }); } }); PdfOya.start($('kd'), { say: tell, kids: function () { return KIDS.filter(function (x) { return x.small ? x.small >= 5 : x.sch >= 1 && x.sch <= 6; }).map(function (x) { return { key: x.dev, label: Na.dev(x.dev, x.who) || grade(x), g: x.sch, y: x.small || 0, pj: (Na.tama(x.dev, x.who) || {}).pj }; }); } }); ShuOya.start($('sh'), { call: call, say: tell, kids: kids }); Osu.start($('osb'), $('osx'), { call: call, kids: kids, api: function () { return (full ? H.full() : mine()).api; } }); setInterval(function () { Kami.draw(); PdfOya.draw(); }, 3000); if (full) TamaOya.start($('tmo'), { say: tell, ok: full ? function (d, w, c) { return call('enPut', [{ dev: d, who: w, c: c }]); } : null, load: function () { return Na.load(H); }, kids: function () { return KIDS.map(function (x) { return { key: x.dev, who: x.who, label: String(Na.dev(x.dev, x.who) || grade(x)).replace(/[<>&"]/g, '') }; }); } }); }
  // 下の列の「宿題」「習慣」。押した時だけ出す
  function menu(m) { var a = { km: 'kmw', sh: 'shw' }, r = null; Object.keys(a).forEach(function (k) { var b = $(a[k]), v = k !== m; if (b.classList.contains('shut') !== v) { b.classList.toggle('shut', v); if (!v && k === 'sh') ShuOya.draw(); } if (!v) r = b; }); return r; }
  $('hp').addEventListener('click', function () { var d = $('hd'), I = RimoE.I; d.innerHTML = '<ul>' + RimoE.HELP.map(function (h) { return '<li><i class="k_' + h[0] + '">' + (h[0] === '5' ? RimoE.pie(5) : h[0] === 'star' ? '<span class="em">🪥</span>' : I[h[0]]) + '</i><span><b>' + h[1] + '</b>' + h[2] + '</span></li>'; }).join('') + '</ul><button autofocus>とじる</button>'; d.showModal(); d.scrollTop = 0; });
  $('hd').addEventListener('click', function (e) { if (e.target === this || e.target.closest('button')) this.close(); });
  function show(k) { $('top').hidden = k; $('old').hidden = !k; scrollTo(0, 0); if (k) Kuwashii.load(true); else look(); }
  $('more').addEventListener('click', function () { show(true); }); $('less').addEventListener('click', function () { show(false); });
  $('fam').addEventListener('click', async function () {
    var b = $('fm'); if (b.innerHTML) { b.innerHTML = ''; return; } b.innerHTML = '<div class="box">作っています…</div>';
    try { var k = (await call('enRmKey', [{}])).key, a = H.full().api, m = /\/s\/([\w-]+)\/exec$/.exec(a), u = location.origin + location.pathname + '#r=' + (m ? m[1] : encodeURIComponent(a)) + '&k=' + k + '&n=' + Na.pack(kids().map(function (x) { return [x.key, x.label, Rimo.out(x.key)]; })), q = qrcode(0, 'M'); q.addData(u); q.make(); b.innerHTML = '<div class="box qr"><b>家族のスマホのカメラで、これを映してください</b><div>' + q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }) + '</div><p class="sub">このQRコードで開けるのは、リモコンだけです。くわしい設定と、勉強の記録は見られません。お子さんの名前も入っているので、家族のほかには見せないでください。映すのは初めの1回だけです。名前・分数・言葉は、後で直しても自動でそろいます。</p><button data-new>新しい鍵に替える（前に渡したスマホは使えなくなります）</button></div>'; b.querySelector('[data-new]').addEventListener('click', async function () { try { await call('enRmKey', [{ fresh: 1 }]); b.innerHTML = ''; $('fam').click(); } catch (e) { b.innerHTML = '<div class="box ng">' + esc(why(e)) + '</div>'; } }); } catch (e) { b.innerHTML = '<div class="box ng">' + esc(why(e)) + '</div>'; }
  });
  if (!full && !mine()) { $('rm').innerHTML = '<div class="box"><b>このスマホは、まだリモコンにつながっていません。</b><br>勉強アプリを使っているスマホでこのページを開き、「くわしい設定」→「家族のスマホでも使う」のQRコードを、このスマホのカメラで映してください。</div>'; $('more').hidden = true; return; }
  $('more').hidden = !full; look(); var n = 0; setInterval(function () { if (Date.now() < fast || ++n % 3 === 0) look(); }, 1500); document.addEventListener('visibilitychange', function () { if (!document.hidden) look(); });
})();
