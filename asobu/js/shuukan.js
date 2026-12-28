// しゅうかんの街・お子さんの画面（2026-12-28、本人依頼）。親が ../enkaku/ のリモコンで「できた」を押すと、ブロックが飛んできて、家族で1つの街が育つ
// ・字を読まなくても分かるように：左下の7つのマス＝あと何日で建つか。矢印と相棒＝自分の現場。3つの絵＝次に建てる物
// ・できなかった日は、何も出さない。街は減らない・こわれない。きょうだいの日数や習慣は、中継が返さない（この画面でも比べない）
// ・ブロックは街だけの物。コイン・強さ・経験値・家のブロックには変えない（README「問題を解かずに増える物を作らない」）
// ・街の記録は中継（習慣.gs）にある。端末に残すのは、最後に見た街と、何日目まで見たか（localStorage の kids_shu）だけ。電波が無い時は、最後に見た街を出す
// ・入口は、親が始めた後にだけ出る（中継がまだ新しくない・つながっていない時も出ない）
(function (root) {
  'use strict';
  var KEY = 'kids_shu', BL = ['#ff5a4e', '#ff9a2e', '#ffd034', '#55bf5b', '#35b5d8', '#4a78e8', '#a763dc'], W = 7;
  // できた日数が i 日の時の、自分の建物。mine＝自分の分だけ（建てた順）
  function rows(mine, i) { var full = Math.floor(i / W), o = []; mine.forEach(function (e, k) { if (k < full) o.push([e[0], e[1] || 'ie', W, e[3], e[4], 'me']); else if (k === full) o.push([e[0], e[1], i % W, e[3], '', 'me']); }); return o; }
  // まだ見ていない日を、順に。3日より多くたまっていたら、終わりの3日だけ動かす
  function due(seen, n) { var o = [], i = Math.max(seen, n - 3) + 1; for (; i <= n; i++) o.push(i); return o; }
  // 中継の返事と、端末に残した街を、使う前に整える。足りない所は空で埋め、形がちがう返事は null（捨てて、前の街のまま）。壊れた値を残すと、はじめの画面が開くたびに止まるため
  function safe(v) {
    if (!v || typeof v !== 'object' || !Array.isArray(v.l)) return null; var m = v.me, A = function (a) { return Array.isArray(a) ? a : []; }, two = function (c) { return Array.isArray(c) && c.length > 1; }, SP = root.ShuMachi && root.ShuMachi.SP;   // 知らない種類の建物は、家の絵にする
    if (m && !(typeof m === 'object' && m.n >= 0)) return null;
    var d = v.dad; return Object.assign({}, v, { l: v.l.filter(function (e) { return Array.isArray(e) && e[0] >= 0 && e[2] >= 0; }).map(function (e) { return e[1] && SP && !SP[e[1]] ? [e[0], 'ie'].concat(e.slice(2)) : e; }), me: m ? Object.assign({}, m, { n: +m.n, c: A(m.c).filter(two), h: two(m.h) ? m.h : null, k: m.k || '', of: A(m.of) }) : null, dad: d && typeof d === 'object' ? Object.assign({}, d, { d: A(d.d) }) : null });
  }
  var X = { rows: rows, due: due, safe: safe };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Shu = X;

  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstChild; }
  document.head.appendChild(el('<style>.shw{position:relative;flex:1;min-height:0;overflow:hidden;background:#7cc6ea}.shw canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation}'
    + '.shp{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:12px;justify-content:center;width:max-content;max-width:calc(100% - 20px);background:rgba(255,248,230,.96);border:4px solid var(--line);border-radius:18px;padding:12px}.shp[hidden]{display:none}.shp button{flex:0 1 190px;min-width:0;min-height:120px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:18px;line-height:1.25;padding:8px}.shp button i{font-style:normal;font-size:min(72px,16vw);line-height:1.1}.shp button img{width:min(150px,24vw);height:min(150px,24vw);object-fit:contain}.shp.h{display:grid;grid-template-columns:repeat(var(--n),minmax(0,190px))}.shp.h[hidden]{display:none}'
    + '.shc{position:absolute;right:14px;bottom:14px;width:96px;height:96px;min-height:0;border-radius:50%;padding:0;font-size:52px;line-height:1;background:#fff;border:5px solid #ffc21a}.shc[hidden]{display:none}.shc.ok{animation:shc .5s ease-in-out 3}@keyframes shc{50%{transform:scale(1.25) rotate(-8deg)}}.still .shc.ok{animation:none}'
    + '.shm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(255,248,230,.96);border:4px solid var(--line);border-radius:14px;padding:12px 20px;font-size:20px;text-align:center}.shm[hidden]{display:none}'
    + '.ttl .gos #shu{position:relative;background:#c9f0d2;color:#14285e;font-size:18px;min-height:52px;padding:4px 12px;white-space:nowrap}.ttl #shu b{display:inline-block;min-width:1.5em;margin-left:6px;border-radius:999px;background:#e0342f;color:#fff;text-align:center}@media(max-width:420px) and (orientation:portrait){.ttl .gos #shu{font-size:15px;min-height:46px;padding:2px 8px}}@media(max-height:480px) and (orientation:landscape){.hnr:has(#shu){gap:4px;justify-content:flex-start}.ttl .gos .hnr:has(#shu) button{min-height:40px;font-size:12px;padding:2px 5px;margin:0}.ttl #shu b{margin-left:3px}.shp button{min-height:80px}.shp button img{width:20vh;height:20vh}}</style>'));
  // E＝{ s(), $, on, show, BK, at(): 今の画面の番号, home(), pic(番号), name(番号), sound(名前), v: '?v=…', day(): 日の番号, art(): お父さんの現場をさわった時（無ければ何もしない） }
  X.make = function (E) {
    var D = read(), H = null, me = null, got = 0, busy = false, M = null, S = null, no = 0;   // no＝中継へ頼んだ順番。後から頼んだ物の返事を先に受けたら、前の返事は捨てる（選んだ絵が、古い返事でもどらないように）
    function read() { try { var o = JSON.parse(localStorage.getItem(KEY)); if (!o || typeof o !== 'object' || Array.isArray(o)) return {}; o.v = safe(o.v); if ('n' in o && !(o.n >= 0)) delete o.n; return o; } catch (e) { return {}; } }
    function write() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }
    function ask(fn, x) { var me = ++no; return call(fn, x).then(function (v) { if (me === no) take(v); return me === no; }); }
    async function call(fn, x) { H = H || root.Hikae; if (!H || !await H.cred()) throw new Error('link'); me = me || await H.me(); return H.call(fn, [Object.assign({ dev: me.id }, x)]); }
    function take(v) { v = safe(v); if (!v) return; D.v = v; var n = v.me ? v.me.n : 0; if (!(D.n <= n)) D.n = 'n' in D ? n : 0; write(); }   // 親が取り消した時は、だまって前の日にもどす
    function has() { var v = D.v; return !!v && (v.l.length > 0 || !!v.me && v.me.c.length > 0); }
    function news() { var v = D.v, m = v && v.me; return !m ? 0 : m.h ? (m.n > (D.n || 0) ? 1 : 0) || (m.k ? 0 : 1) : m.c.length > 1 ? 1 : 0; }
    // はじめの画面のボタン。中身が変わったら、置き直す
    function btn() { return has() ? '<button id="shu" data-ic="🏙️">' + (E.s().small ? 'しゅうかんの まち' : 'しゅうかんの街') + (news() ? '<b>！</b>' : '') + '</button>' : ''; }
    function look(then) { if (busy || Date.now() - got < 20000) return; busy = true; got = Date.now(); ask('shLook', {}).then(function (k) { if (k && then) then(); }, function (e) { if (/KEY_NG|使えない|NG_FN/.test(e && e.message)) got = Date.now() + 600000; }).then(function () { busy = false; }); }

    function open() {
      var id = E.show('<div class="top"><div class="me" style="font-size:22px">' + (E.s().small ? 'しゅうかんの まち' : 'しゅうかんの街') + '</div>' + E.BK + '</div><div class="shw"><canvas role="img" aria-label="家族の街"></canvas><div class="shp" hidden></div><div class="shm" hidden></div><button class="shc noic" hidden aria-label="お父さんに拍手">👏</button></div>');
      M = M || ShuMachi.make({ dir: 'img/shu/', v: E.v, pic: E.pic }); S = { id: id, cv: E.$('.shw canvas'), p: E.$('.shp'), m: E.$('.shm'), c: E.$('.shc'), q: [], an: null, joy: 0, t: 0, was: '', dirty: 1, poll: 0 }; M.onload = function () { if (S) S.dirty = 1; };
      E.on('#bk', function () { S = null; E.home(); }); S.cv.addEventListener('click', touch); S.c.addEventListener('click', clap); root.addEventListener('resize', wake); got = 0; ref(); draw(S);
    }
    function wake() { if (S) S.dirty = 1; }
    function live(z) { return S === z && E.at() === z.id; }
    // 中継へ見に行く。開いている間は8秒おき（返事が8秒より遅い時は、返事を待ってから次へ。重ねると、返事をずっと捨て続ける）
    function ref() { var z = S; if (!z || z.busy || document.hidden || Date.now() - (z.f || 0) < 40000) return; var end = function () { z.f = 0; }; z.f = Date.now(); var q = ask('shLook', {}); q.then(end, end); q.then(function (k) { if (k && live(z)) { z.err = 0; play(); } }, function () { if (live(z)) { z.err = 1; ui(); } }); }
    function mine() { return D.v ? D.v.l.filter(function (e) { return e[5] === 'me'; }) : []; }
    function play() { var m = D.v && D.v.me; if (!S) return; if (m && !S.an && !S.q.length) S.q = due(D.n || 0, m.n); if (S.q.length && !S.an) next(); S.dirty = 1; ui(); }
    function next() {
      var i = S.q.shift(), l = rows(mine(), i - 1), e = l[l.length - 1], m = ShuMachi.blocks(i), c = Math.sqrt(m), full = i % W === 0; D.n = i - 1; if (!e) { D.n = i; write(); return; }
      if (E.still()) { D.n = i; write(); if (S.q.length) return next(); return; }
      S.an = { i: i, c: c, cur: e[0], f0: ShuMachi.part(e[2], e[3]), f1: ShuMachi.part(e[2] + 1, e[3]), full: full, t: null, end: 2300 + m * 18 + (full ? 2600 : 500) }; E.sound('get');
    }
    function ui() {
      if (!S) return; var v = D.v, m = v && v.me, h = '', k = !S.an && !S.q.length; S.m.hidden = !!v; if (!v) S.m.textContent = S.err ? 'いま つながらないよ。あとで また見てね。' : '読みこんでいるよ…';
      if (k && m && !m.h && m.c.length > 1) h = m.c.map(function (c, i) { return '<button class="noic" data-h="' + i + '"><i>' + esc(c[1]) + '</i>' + esc(c[0]) + '</button>'; }).join(''); else if (k && m && m.h && !m.k) h = m.of.map(function (x) { return '<button class="noic" data-k="' + x + '" aria-label="この建物を建てる"><img src="' + M.url(x) + '" alt=""></button>'; }).join('');
      if (h !== S.was) { S.was = h; S.p.innerHTML = h; S.p.className = 'shp' + (/data-h/.test(h) ? ' h' : ''); S.p.style.setProperty('--n', m && m.c.length === 4 ? 2 : Math.min(3, m ? m.c.length : 1)); [].forEach.call(S.p.children, function (b) { b.addEventListener('click', function () { pick(b); }); }); } S.p.hidden = !h; S.c.hidden = !v || !v.dad || v.dad.y !== 'ok' || !!h || !!v.cl && !S.cl;
    }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function send(x) { var z = S; if (z.busy) return; z.busy = 1; ask('shPut', x).then(function () { z.busy = 0; if (live(z)) play(); }, function () { z.busy = 0; if (live(z)) { S.was = ''; S.m.hidden = false; S.m.textContent = 'いま つながらないよ。もう一度 おしてね。'; setTimeout(function () { if (live(z)) ui(); }, 2500); } }); }
    function pick(b) { E.sound('tap'); b.style.background = '#ffe36b'; send('h' in b.dataset ? { h: +b.dataset.h } : { k: b.dataset.k }); }
    function clap() { var z = S; if (z.cl) return; z.cl = 1; E.sound('get'); z.c.classList.add('ok'); send({ clap: 1 }); setTimeout(function () { if (live(z)) { z.c.classList.remove('ok'); z.cl = 0; ui(); } }, 1700); }
    function touch(ev) {
      if (!S || S.an || !M) return; var r = S.cv.getBoundingClientRect(), e = M.find(ev.clientX - r.left, ev.clientY - r.top); if (!e) return; if (e[5] === 'dad' && E.dad && D.v.dad && D.v.dad.d) return E.dad(D.v.dad, e[1] ? '<img src="' + M.url(e[1]) + '" alt="" style="display:block;height:min(170px,26vh);margin:0 auto;pointer-events:none">' : ''); if (e[2] < W || !e[4]) return; E.sound('tap'); S.hop = { q: e[0], t: S.t }; S.dirty = 1;
    }
    function draw(z) {
      if (!live(z)) { if (S === z) S = null; root.removeEventListener('resize', wake); return; } requestAnimationFrame(function () { draw(z); });
      var now = performance.now(), a = z.an, still = E.still(); if (!document.hidden && now - z.poll > 8000) { if (z.poll) ref(); z.poll = now; } if (document.hidden || now - z.t < (a || z.hop ? 24 : 80) || still && !z.dirty && !z.hop) return; z.t = now; z.dirty = 0; if (z.hop && now - z.hop.t > 2600) { z.hop = null; z.dirty = 1; }
      var v = D.v; if (a && a.t == null) a.t = now; var T = a ? now - a.t : 0, m = v && v.me, n = a ? a.i - 1 : m ? Math.min(D.n || 0, m.n) : 0, l = v ? v.l.filter(function (e) { return e[5] !== 'me'; }).concat(rows(mine(), n)) : [], f = null, sq = a ? a.c * a.c : 0; if (m && !m.h && !mine().length) l = l.filter(function (e) { return e[5] !== 'me'; });
      if (a) f = a.f0 + (a.f1 - a.f0) * Math.max(0, Math.min(1, (T - 2000) / (sq * 18 + 200)));
      var fa = E.pic(E.s().friend), o = M.draw(z.cv, l, { t: now, day: E.day(), f: f, cur: a ? a.cur : null, fly: !!a, joy: !!a || now < z.joy, mate: m && m.h ? fa : null, still: still, hop: z.hop, dad: v && v.dad }); if (!o) return; var g = o.g, w = o.w, h = o.h, at = o.at || [w / 2, h / 2], u = Math.min(w * 1.2, h * 1.35);
      if (m && m.h && z.p.hidden) strip(g, w, h, u, a, a ? a.i : n, m, now < z.joy);
      if (a) {
        var s = u * 0.034, cx = u * 0.17, cy = u * 0.18; if (T < 1000) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(cx, cy, u * 0.13, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = u * 0.14 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.h ? m.h[1] : '⭐', cx, cy + u * 0.008); }
        else for (var i = 0; i < sq; i++) { var x = cx - a.c * s / 2 + i % a.c * s, y = cy - a.c * s / 2 + (i / a.c | 0) * s, p = Math.max(0, Math.min(1, (T - 1500 - i * 18) / 500)); if (p >= 1) continue; p = p * p * (3 - 2 * p); ShuMachi.block(g, x + (at[0] - x) * p, y + (at[1] - y) * p - Math.sin(p * 3.14) * u * 0.09, s * (1 - p * 0.65), BL[(a.i - 1) % W]); }
        if (T > 1500 && !a.s1) { a.s1 = 1; E.sound('put'); } if (a.full && T > a.end - 2300) { if (!a.s2) { a.s2 = 1; E.sound('win'); } for (i = 0; i < 46; i++) { var k = (T - a.end + 2300) / 2300, an = i * 2.4, R = u * 0.3 * Math.sqrt(k) * (0.4 + i * 37 % 60 / 100); g.fillStyle = BL[i % 7]; g.globalAlpha = Math.max(0, 1.3 - k * 1.3); g.fillRect(at[0] + Math.cos(an) * R, at[1] - u * 0.08 + Math.sin(an) * R * 0.8 + k * k * u * 0.13, u * 0.014, u * 0.014); g.globalAlpha = 1; } }
        if (T > a.end) { var e = mine()[Math.floor((a.i - 1) / W)]; z.an = null; D.n = a.i; write(); z.joy = now + 2500; if (a.full && e && e[4]) z.hop = { q: e[0], t: now }; if (z.q.length) next(); else play(); }   // 建ったら、引っ越してきた子が出てくる
      }
    }
    // 左下：今の建物の7日分。できた所は色、次の1つは白い枠
    function strip(g, w, h, u, a, n, m, joy) {
      var full = n && n % W === 0 && (a || joy), got = full ? W : n % W, first = n < W || n === W && full, sl = u * (first ? 0.068 : 0.05), gap = u * 0.011, x = u * 0.022, by = h - u * 0.022; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillRect(x - gap, by - sl - gap, W * (sl + gap) + gap, sl + gap * 2);
      for (var i = 1; i <= W; i++) { var c = first ? i : W, z = first ? sl * (0.31 + 0.115 * (i - 1)) : sl, s = z / c, on = i <= got, nx = !a && !joy && i === got + 1, X0 = x + (sl - z) / 2; if (nx) { g.fillStyle = '#17233d'; g.fillRect(X0 - 4, by - z - 4, z + 8, z + 8); g.fillStyle = '#fff'; g.fillRect(X0 - 2, by - z - 2, z + 4, z + 4); }
        for (var p = 0; p < c; p++) for (var q = 0; q < c; q++) { var X1 = X0 + p * s, Y1 = by - (q + 1) * s; if (on) ShuMachi.block(g, X1, Y1, s, BL[i - 1]); else { g.fillStyle = nx ? '#ffe9a8' : '#c9d6e6'; g.fillRect(X1, Y1, s - 0.8, s - 0.8); } } x += sl + gap; }
    }
    return { open: open, btn: btn, look: look, has: has, take: take };
  };
})(typeof window === 'undefined' ? globalThis : window);
