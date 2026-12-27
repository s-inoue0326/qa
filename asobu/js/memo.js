// 計算用の手書きメモ。数の出てくる問題が画面にある間だけ、鉛筆のボタンを出す。採点はしない
// 問題の出し方には手を入れず、画面を見張って問題の文を見つける。戦い・宿題・特訓・3問だけ・ダンジョン・ゲームセンター・レースで同じボタンになる
// 新しい場所を足すときは Q に「問題の文」と「問題の箱」を1行足す
// 記録との受け渡し：Memo.keep = function (メモ または null) {}（書くたびに呼ぶ）、Memo.back(メモ)（読み直した後に戻す）。メモ＝{ k: 問題の文, w, h, l: 線, o: 開いているか }
(function (root) {
  'use strict';
  var Q = [['.cmd .qz', '.cmd'], ['.qd .qz', '.panel'], ['.mi-ask .mi-q', '.mi-pn'], ['.rc-ask .rc-big', '.rc-pn']], NS = 'http://www.w3.org/2000/svg', MAX = 400;
  var CSS = '.mm{position:fixed;z-index:65;display:none;pointer-events:none}.mm.s{display:block}.mm .mp{position:absolute;inset:0;display:none;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;background:#fffdf4;background-image:linear-gradient(#dbe7f5 1px,transparent 1px),linear-gradient(90deg,#dbe7f5 1px,transparent 1px);background-size:32px 32px;border:3px solid #2b2440;border-radius:12px;overflow:hidden;cursor:crosshair}'
    + '.mm.op .mp{display:block}.mm.see .mp{background-color:rgba(255,253,244,.25);background-image:none}.mm .mp svg{width:100%;height:100%;display:block}.mm path{fill:none;stroke:#1c2f7a;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}'
    + '.mm .mb{position:absolute;right:8px;bottom:8px;display:flex;gap:10px}.mm button{pointer-events:auto;width:54px;height:54px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;background:#fff;color:#2b2440;border:3px solid #2b2440;border-radius:14px;box-shadow:0 3px 0 rgba(0,0,0,.4);touch-action:manipulation}.mm button svg{width:34px;height:34px;display:block}.mm button:disabled{opacity:.35}.mm [data-m=u],.mm [data-m=c],.mm [data-m=e]{display:none}.mm.op [data-m]{display:grid}.mm.op:not(.er) [data-m=p],.mm.op.er [data-m=e]{background:#ffd84d}.mm.op.er .mp{cursor:cell}.mm circle{fill:rgba(255,140,150,.28);stroke:#c8372d;stroke-width:2}.mm.nr .mb{gap:5px;right:5px}.mm.nr.tl .mb{left:5px}'
    // 開いている間は、問題の箱を下へ寄せて 書く所を広くする
    + '.mm-on .rc-ov.mid.ask{align-items:flex-end;padding-bottom:calc(8px + var(--b))}.mm-on .rc-ask .rc-lamps,.mm-on .rc-ask .rc-no,.mm-on .rc-ask .rc-say:not(.ok):not(.ng){display:none}.mm-on .ov.qd{align-items:flex-end;padding-bottom:8px}.mm.tl .mb{right:auto;bottom:auto;left:8px;top:8px;flex-direction:row-reverse}'
    // 横向きのスマホ：上は狭いので、問題の箱を右の半分へ寄せて 左に書く
    + '@media(max-height:480px) and (orientation:landscape){.mm-on .ov.qd,.mm-on .rc-ov.mid.ask{justify-content:flex-end}.mm-on .mi-ov:has(.mi-ask){justify-items:end}.mm-on .qd .panel,.mm-on .rc-pn.rc-ask,.mm-on .mi-pn.mi-ask{width:54%;min-width:0;max-width:54%}}';
  var IC = { p: '<path d="M6 34l3-10L27 6l7 7-18 18z" fill="#ffb52e" stroke="#2b2440" stroke-width="2.4" stroke-linejoin="round"/><path d="M23 10l7 7" stroke="#2b2440" stroke-width="2.4"/><path d="M6 34l1.6-5 3.6 3.4z" fill="#2b2440"/>', u: '<path d="M14 8L6 16l8 8M7 16h16a9 9 0 0 1 0 18h-7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', c: '<path d="M7 11h26M16 11V6h8v5M10 11l2 23h16l2-23M17 17v11M23 17v11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' };
  IC.e = '<path d="M5 26L20 9a3 3 0 0 1 4.4-.2l9 8.4a3 3 0 0 1 .2 4.2L22 34H12z" fill="#fff" stroke="#2b2440" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 9a3 3 0 0 1 4.4-.2l9 8.4a3 3 0 0 1 .2 4.2l-6.8 7.4L13 16.8z" style="fill:#ff8f9c" stroke="#2b2440" stroke-width="2.6" stroke-linejoin="round"/><path d="M4 35.5h32" stroke="#2b2440" stroke-width="2.6" stroke-linecap="round"/>';
  var ER = 15;                                  // 消しゴムの大きさ（中心からの長さ）
  var rub = false, H = [];                      // rub＝消しゴムを持っている、H＝「1つ戻す」で戻る、前の紙（線の並び）
  var el, pad, svg, ink, now = null, box = null, M = null, held = null, cur = {}, pen = 0, tm = 0, wait = false, ro = null;
  function btn(k, t) { return '<button data-m="' + k + '" aria-label="' + t + '"><svg viewBox="0 0 40 40" aria-hidden="true">' + IC[k] + '</svg></button>'; }
  function build() {
    var c = document.createElement('style'); c.id = 'mmcss'; c.textContent = CSS; document.head.appendChild(c); el = document.createElement('div'); el.className = 'mm noruby novb';
    el.innerHTML = '<div class="mp"><svg preserveAspectRatio="xMinYMin meet"><g></g></svg></div><div class="mb">' + btn('u', '1つ戻す') + btn('c', '全部消す') + btn('e', '消しゴム') + btn('p', '書いて計算する') + '</div>'; document.body.appendChild(el); pad = el.querySelector('.mp'); svg = pad.firstChild; ink = svg.firstChild;
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (!b || !M) return; if (root.Sound) { Sound.unlock(); Sound.play('tap'); } var k = b.dataset.m; if (k === 'u' || k === 'c') lift(); if (k === 'p' && M.o && rub) tool(false); else if (k === 'p') { M.o = !M.o; tool(false); open(); } else if (k === 'e') tool(!rub); else if (k === 'u') { if (H.length) { var o = H.pop(); M.l = o.l; M.w = o.w; M.h = o.h; view(); } else M.l.pop(); draw(); } else { past(); M.l = []; size(); draw(); } save(); });
    ['touchstart', 'touchmove', 'gesturestart'].forEach(function (k) { pad.addEventListener(k, function (e) { e.preventDefault(); }, { passive: false }); });   // 書いている間に、画面が動いたり 大きくなったりしない
    // 指の1本ごとに線を持つ（cur[指の番号]）。手のひらや ほかの指が先に触れていても、書いている指の線はいつでも引ける。
    // 前は1本だけを見ていたので、その1本の「はなした」が届かないと、ずっと書けなくなった（本人の指摘 2026-12-27）
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (e.pointerType === 'pen') { if (!pen) lift(); pen = Date.now(); } else if (e.pointerType === 'touch' && penOn()) return;   // ペンで書いている間は、画面についた手を無視する
      if (e.isPrimary) stop(null, e.pointerType);   // 1本目の指が来た＝前の指は、もう全部はなれている。「はなした」が届かなかった線を しまう
      stop(e.pointerId); if (!rub && M.l.length >= MAX) return; try { pad.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e), c = cur[e.pointerId] = { l: [p], p: rub ? ring(p) : line([p]), t: Date.now(), k: e.pointerType, m: M, e: rub, n: 0 }; if (e.pointerType === 'touch' && Object.keys(cur).length > 1 && Math.max(e.width, e.height) > 90) { c.wide = 1; palm(c); }   // ほかの指が触れている時の、広い当たり
    });
    pad.addEventListener('pointermove', function (e) {
      var u = cur[e.pointerId]; if (!u) return; e.preventDefault(); if (u.k === 'pen') pen = Date.now(); var c = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (c.length ? c : [e]).forEach(function (v) { var p = at(v), z = u.l[u.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 2) u.l.push(p); }); if (u.e) { move(u); if (!u.palm && span(u) > 6) wipe(u); } else u.p.setAttribute('d', path(u.l));
      if (span(u) <= 16) return; if (u.palm && !u.wide) { u.palm = 0; u.p.style.display = ''; } if (!u.palm) Object.keys(cur).forEach(function (k) { if (cur[k] !== u && span(cur[k]) < 12) palm(cur[k]); });   // 1本が動いている間、じっとしている物は手のひら。動き出したら、書いている指にもどす
    });
    // 「はなした」は、紙の外や システムの操作で届かないことがあるので、画面全体と いくつもの合図で聞く
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { root.addEventListener(k, function (e) { stop(e.pointerId, null, k !== 'pointerup'); }, true); });
    ['touchend', 'touchcancel'].forEach(function (k) { root.addEventListener(k, function (e) { if (!e.touches.length) setTimeout(function () { stop(null, 'touch'); }, 0); }, true); });
    root.addEventListener('blur', function () { stop(); });
  }
  function penOn() { return pen && Date.now() - pen < 5000; }   // ペンを使った後5秒は、指を手のひらと見る。その後は指でも書ける
  function span(c) { var a = [0, 1].map(function (i) { var v = c.l.map(function (p) { return p[i]; }); return Math.max.apply(null, v) - Math.min.apply(null, v); }); return Math.max(a[0], a[1]); }
  function palm(c) { c.palm = 1; c.p.style.display = 'none'; }
  function lift() { Object.keys(cur).forEach(function (k) { cur[k].p.remove(); }); cur = {}; }
  // 線を書き終える。id が無ければ、触れている物を全部（kind＝指かペンか だけ）。手のひら、長く置いただけの点、途中で切れた点は残さない
  function stop(id, kind, cut) {
    var n = 0; (id == null ? Object.keys(cur) : [id]).forEach(function (k) {
      var c = cur[k]; if (!c || kind && c.k !== kind) return; delete cur[k]; if (c.k === 'pen') pen = Date.now();
      if (c.palm || c.m !== M || span(c) < 5 && (cut || Date.now() - c.t > 500)) c.p.remove(); else if (c.e) { c.p.remove(); wipe(c); n++; } else { past(); M.l.push(c.l); n++; }
    }); if (n) { state(); save(); }
  }
  function tool(v) { rub = v; el.classList.toggle('er', v); }
  function past() { H.push({ l: M.l.slice(), w: M.w, h: M.h }); if (H.length > 60) H.shift(); }
  function ring(p) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', ER); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); ink.appendChild(c); return c; }
  function move(c) { var p = c.l[c.l.length - 1]; c.p.setAttribute('cx', p[0]); c.p.setAttribute('cy', p[1]); }
  // 消しゴム：なぞった所に かかった線だけを切り取る。線の残りは、2本に分かれて残る。1回なぞった分が「1つ戻す」の1回分
  function wipe(c) {
    var a = c.l.slice(Math.max(0, c.n - 1)), hit = false, out = []; c.n = c.l.length;
    function on(p) { for (var i = 0; i < a.length; i++) if (off(p, a[i], a[i + 1] || a[i]) < ER) return true; return false; }
    M.l.forEach(function (l) {
      var x = l.map(function (p) { return p[0]; }), y = l.map(function (p) { return p[1]; }), near = a.some(function (p, i) { var q = a[i + 1] || p; return Math.min(p[0], q[0]) - ER < Math.max.apply(null, x) && Math.max(p[0], q[0]) + ER > Math.min.apply(null, x) && Math.min(p[1], q[1]) - ER < Math.max.apply(null, y) && Math.max(p[1], q[1]) + ER > Math.min.apply(null, y); }) || l.length === 1;
      if (!near) return out.push(l); var d = fine(l), part = [], cut = false, got = []; d.forEach(function (p) { if (on(p)) { cut = true; if (part.length > 1) got.push(part); part = []; } else part.push(p); }); if (!cut) return out.push(l); if (part.length > 1) got.push(part); hit = true; out = out.concat(got);
    });
    if (!hit) return; if (!c.h) { c.h = 1; past(); } M.l = out; draw(); save();
  }
  function off(p, a, b) { var x = b[0] - a[0], y = b[1] - a[1], n = x * x + y * y, k = n ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / n)) : 0; return Math.hypot(p[0] - a[0] - x * k, p[1] - a[1] - y * k); }
  function fine(l) { var o = [l[0]]; for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (var k = 1; k <= n; k++) o.push([Math.round((a[0] + (b[0] - a[0]) * k / n) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * k / n) * 10) / 10]); } return o; }
  function at(e) { var r = svg.getBoundingClientRect(), k = Math.max(M.w / r.width, M.h / r.height); return [Math.round((e.clientX - r.left) * k), Math.round((e.clientY - r.top) * k)]; }
  function path(l) { if (l.length < 3) return 'M' + l.map(function (p) { return p.join(' '); }).join('L') + (l.length === 1 ? 'l.1 0' : ''); var d = 'M' + l[0].join(' '); for (var i = 1; i < l.length - 1; i++) d += 'Q' + l[i].join(' ') + ' ' + (l[i][0] + l[i + 1][0]) / 2 + ' ' + (l[i][1] + l[i + 1][1]) / 2; return d + 'L' + l[l.length - 1].join(' '); }
  function line(l) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', path(l)); ink.appendChild(p); return p; }
  function state() { el.querySelector('[data-m=c]').disabled = !M.l.length; el.querySelector('[data-m=u]').disabled = !M.l.length && !H.length; }
  function draw() { ink.innerHTML = ''; M.l.forEach(line); Object.keys(cur).forEach(function (k) { if (cur[k].m === M) ink.appendChild(cur[k].p); }); state(); }
  function size() { if (!M.l.length || !M.w) { var r = svg.getBoundingClientRect(); if (r.width) { M.w = Math.round(r.width); M.h = Math.round(r.height); } } view(); }   // 書き始めの大きさを覚えておき、画面の向きが変わっても 全体が見えるようにする
  // 紙の目もり（viewBox）は、必ず M.w・M.h とそろえる。前は「全部消す」で M.w だけが変わり、指から2〜3cm以上はなれた所に線が出た（本人の指摘 2026-12-28、点検 test/zure.js）
  function view() { svg.setAttribute('viewBox', '0 0 ' + (M.w || 1) + ' ' + (M.h || 1)); }
  function open() { el.classList.toggle('op', M.o); document.documentElement.classList.toggle('mm-on', M.o); if (!M.o) stop(); place(); }
  function save() { clearTimeout(tm); var v = M && (M.l.length || M.o) ? M : null; tm = setTimeout(function () { if (API.keep) API.keep(v && JSON.parse(JSON.stringify(v))); }, 250); }
  // 問題の箱のまわりで、いちばん広く空いている所へ置く
  function place() {
    if (!now) return; var B = document.documentElement.classList.contains('kkd') ? document.body.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, sc = B.width ? B.width / document.body.offsetWidth : 1, b = box.getBoundingClientRect(), W = B.right, H = B.bottom, bar = [].reduce.call(document.querySelectorAll('.top,#end'), function (m, e) { var r = e.getBoundingClientRect(); return r.height && r.top - B.top < 40 ? Math.max(m, r.bottom) : m; }, B.top) + 6, g = 6, x0 = B.left + g;   // B＝見えている画面。kakudai.js が体ごと ずらしたり縮めたりしている時（kkd）は、その分をもどして置く
    var L = [[x0, bar, W - g, b.top - g], [x0, bar, b.left - g, H - g], [b.right + g, bar, W - g, H - g], [x0, Math.max(bar, b.bottom + g), W - g, box.closest('.qd') && b.top - bar > 60 ? 0 : H - g]].map(function (r) { return { r: r, v: Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]) * (r[2] - r[0] < 180 || r[3] - r[1] < 90 ? 0.01 : 1) }; }).sort(function (x, y) { return y.v - x.v; })[0].r;
    el.style.left = (L[0] - B.left) / sc + 'px'; el.style.top = (L[1] - B.top) / sc + 'px'; el.style.width = (L[2] - L[0]) / sc + 'px'; el.style.height = Math.max(62, (L[3] - L[1]) / sc) + 'px'; el.classList.toggle('tl', !!document.querySelector('.arena') && !document.querySelector('.mi,.rc')); el.classList.toggle('nr', L[2] - L[0] < 290); el.classList.toggle('see', !!document.querySelector('.snf:not(.no)')); size();
  }
  function text(e) { var c = e.cloneNode(true); [].forEach.call(c.querySelectorAll('rt,rp'), function (r) { r.remove(); }); return c.textContent.trim(); }
  function find() {
    var i, l, e, o, t, ov = [].slice.call(document.querySelectorAll('.ov')).pop();
    for (i = Q.length - 1; i >= 0; i--) { l = document.querySelectorAll(Q[i][0]); if (!(e = l[l.length - 1])) continue; if (ov && !ov.contains(e)) return null; o = [].slice.call(document.querySelectorAll('.mi-ov,.rc-ov')).pop(); if (o && !o.contains(e)) return null; t = text(e); if (!/[0-9０-９]/.test(t)) return null; return { e: e, t: t, b: e.closest(Q[i][1]), done: !!e.querySelector('.xp') || /^(正解|できた)！/.test(t) }; }
    return null;
  }
  function look() {
    wait = false; var f = find(); if (f && f.done) { if (M && M.k) { M = null; save(); } f = null; }
    if (!f) { if (now) { stop(); now = null; el.classList.remove('s'); document.documentElement.classList.remove('mm-on'); if (ro) ro.disconnect(); } return; }
    if (!el) build();
    if (!M || M.k !== f.t) { var was = M && M.o; M = held && held.k === f.t ? held : { k: f.t, w: 0, h: 0, l: [], o: !!was }; held = null; ink.innerHTML = ''; H = []; tool(false); save(); }   // 次の問題では白い紙に。開いたままなら、開いておく
    if (now !== f.e || box !== f.b) { now = f.e; box = f.b; if (root.ResizeObserver) { if (ro) ro.disconnect(); ro = new ResizeObserver(function () { place(); }); ro.observe(box); } }
    el.classList.add('s'); open(); draw();
  }
  function soon() { if (!wait) { wait = true; requestAnimationFrame(look); } }
  var API = root.Memo = { keep: null, back: function (m) { held = m && m.k && m.l ? m : null; M = null; if (held) soon(); }, clear: function () { held = M = null; }, get now() { return M; } };
  document.addEventListener('DOMContentLoaded', function () { new MutationObserver(function (l) { if (!el || l.some(function (r) { return !el.contains(r.target); })) soon(); }).observe(document.body, { childList: true, subtree: true }); addEventListener('resize', function () { if (now) place(); }); new MutationObserver(function () { if (now) place(); }).observe(document.body, { attributes: true, attributeFilter: ['style'] }); });   // 体のずれ（kakudai.js）が変わった時も、置き直す
})(window);
