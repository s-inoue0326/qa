// 撮った写真の四隅を合わせる画面（本人 2026-12-28「撮影の後に自分で四隅の選択」）。宿題・教材の表紙・本だなの表紙で同じ物を使う。scan.js が先に要る。記録・通信には触らない
//   Yosumi.ask(絵（canvas か img）, 幅, 高さ, { q: 初めの四隅（省くと自分で探す）, hint: カメラの枠の四隅, t: 上の言葉, bad: 'shiro'|'kuro'|'boke'|''（省くと見る）, back: 1（切り直す時。左のボタンが「もどる」になる）, cover: 1（本の表紙。字の赤い知らせ・明るくする・でき具合を見ない。「ぜんぶ つかう」の代わりに「やめる」が出て、{ no: 1 } を返す）, say(文) }) → { q: 四隅, all: 切らない } か null（撮り直す）
//   Yosumi.close(v) → 画面が変わる時に、外から閉じる（ask は v を返す）
//   Yosumi.cut(絵, 幅, 高さ, q, 長い辺) → まっすぐにした canvas（q が null か写真いっぱいなら、切らずに小さくするだけ）
// 四隅は [左上, 右上, 右下, 左下]（0〜1の割合）。写真のどこを押しても、いちばん近い丸が動く（指で丸がかくれないように、指とのずれを保つ）。押すボタンは、合っていれば1回だけ
(function (root) {
  'use strict';
  var OUT = '四角の 外にも 字が あるよ（赤い所）。いる字なら、丸を うごかして 中に 入れてね'; var FULL = [[0, 0], [1, 0], [1, 1], [0, 1]], BAD = { shiro: '字が 見えないよ。もう一度 撮ってね', kuro: '暗くて 見えないよ。明るい所で もう一度 撮ってね', boke: 'ぼけているかも。字が 読めるかな？', kie: '絵が きえちゃった。もう一度 撮ってね' }, d = null, now = null;
  var CSS = '#rv{position:fixed;inset:0;z-index:60;background:#14283c;color:#fff;display:flex;flex-direction:column;gap:8px;padding:10px 12px max(14px,env(safe-area-inset-bottom));font-weight:700;user-select:none;-webkit-user-select:none}#rv[hidden]{display:none}#rvt{font-size:22px;line-height:1.4;text-align:center;margin:0;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}'
    + '#rvm{flex:1;min-height:0;display:flex;gap:12px}#rvs{flex:3;min-width:0;min-height:0;position:relative;touch-action:none;background:#0b1826;border-radius:10px;overflow:hidden;cursor:grab}#rvs canvas,#rvs img,#rvs svg{position:absolute;display:block;touch-action:none}#rvs svg{inset:0;width:100%;height:100%}'
    + '#rvo{flex:2;min-width:0;min-height:0;display:flex;flex-direction:column;gap:4px;align-items:center}#rvo b{font-size:17px;line-height:1.3}#rvo div{flex:1;min-height:0;width:100%;position:relative}#rvi{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}'
    + '.rvh{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;padding:0;min-height:0;border-radius:50%;border:5px solid #fff;background:rgba(255,138,31,.55);box-shadow:0 0 0 3px #7a3600,0 2px 8px #000;touch-action:none;cursor:grab}.rvh::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px #7a3600}.rvh.on{background:rgba(255,216,77,.35)}'
    + '#rvz{position:fixed;z-index:1;width:150px;height:150px;border-radius:50%;border:5px solid #ffd84d;box-shadow:0 2px 12px #000;pointer-events:none;background:#0b1826}#rvz[hidden]{display:none}'
    + '#rvw{flex:none;width:auto;min-height:48px;margin:0;padding:4px 12px;font:inherit;font-size:16px;line-height:1.25;color:#12406b;background:#fff8d6;border:3px solid #ffd84d;border-radius:12px;word-break:keep-all}#rvw i{font-style:normal;display:inline-block;padding:3px 12px;margin-left:6px;border-radius:9px;opacity:.55}#rvw i.on{opacity:1;color:#fff;background:#12406b}#rvo #rv2{flex:none;display:flex;justify-content:center;gap:8px;width:auto}#rvo #rv2[hidden]{display:none}#rv2 button{width:auto;min-height:56px;margin:0;padding:4px 14px;font:inherit;font-size:18px;color:#33291c;background:#fff;border:3px solid #4a3a28;border-radius:12px}#rv2 button.on{background:#ffd84d}#rv2 svg{width:44px;height:30px;vertical-align:middle;margin-right:6px}#rvg{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;padding:0;min-height:0;border-radius:50%;border:5px solid #fff;background:#1f7ad1;color:#fff;font:bold 26px/1 sans-serif;box-shadow:0 0 0 3px #0c3a6b,0 2px 8px #000;touch-action:none;cursor:ew-resize}#rvg[hidden]{display:none}'
    + '#rvb{display:flex;gap:10px}#rvb button{flex:1;width:auto;min-height:64px;font:inherit;font-size:20px;line-height:1.25;color:#33291c;background:#fff;border:3px solid #4a3a28;border-radius:14px;padding:6px 8px;margin:0;word-break:keep-all;overflow-wrap:anywhere}#rvb #rvy{flex:1.5}#rvb button.go{color:#fff;background:#ff8a1f;text-shadow:0 1px 2px #7a3a00}#rvb button[hidden]{display:none}#rvb button:disabled{opacity:.5}'
    + '@media(orientation:portrait){#rvm{flex-direction:column}#rvo{flex:1.5}}@media(max-width:480px){#rvb{gap:6px}#rvb button{font-size:16px;padding:4px}#rvt{font-size:19px}#rvz{width:120px;height:120px}.rvh{width:56px;height:56px;margin:-28px 0 0 -28px}}@media(max-height:480px){#rvt{font-size:17px}#rvb button{min-height:50px;font-size:17px}#rv{gap:5px;padding-top:6px}#rvz{width:120px;height:120px}}'
    + '@media(max-height:600px){#rvo #rv2~#rvw{min-height:40px}#rvo #rv2:not([hidden])~#rvw{display:none}#rv2 button{min-height:48px;padding:2px 10px;font-size:16px}#rv2 svg{width:32px;height:22px}}';
  function $(i) { return document.getElementById(i); }
  function copy(q) { return q.map(function (p) { return [p[0], p[1]]; }); }
  function full(q) { return !q || q.every(function (p, i) { return Math.abs(p[0] - FULL[i][0]) < 0.004 && Math.abs(p[1] - FULL[i][1]) < 0.004; }); }
  // へこみ・ねじれ・細すぎる形にならないこと。x・y の比は写真の形に合わせる
  function good(q, a) { for (var i = 0; i < 4; i++) { var p = q[(i + 3) % 4], c = q[i], n = q[(i + 1) % 4], ux = (c[0] - p[0]) * a, uy = c[1] - p[1], vx = (n[0] - c[0]) * a, vy = n[1] - c[1], l = Math.hypot(ux, uy), m = Math.hypot(vx, vy); if (l < 0.12 * Math.min(a, 1) || m < 0.12 * Math.min(a, 1) || (ux * vy - uy * vx) / (l * m) < 0.2) return false; } return true; }
  function shrink(src, w, h, edge) { var k = Math.min(1, edge / Math.max(w, h)), c = document.createElement('canvas'), x; c.width = Math.round(w * k); c.height = Math.round(h * k); x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return c; }
  function cut(src, w, h, q, edge, raw) { var L = raw ? function (c) { return c; } : Scan.light; if (full(q)) return L(shrink(src, w, h, edge)); var k = Math.min(1, 2600 / Math.max(w, h)); return L(Scan.warp(src, Math.round(w * k), Math.round(h * k), q, edge, 1)); }
  // 写真のでき具合。暗い写真は、切り取る時と同じように明るくしてから見る（明るくすれば読めるのに「暗い」と断らない）
  function state(src, w, h) { var s = Scan.check(src, w, h).st, c; if (s !== 'kuro') return s; c = Scan.light(shrink(src, w, h, 1500)); s = Scan.check(c, c.width, c.height).st; c.width = 0; return s; }
  // 初めの四隅：ていねいに見つけた形 → カメラに出ていた枠 → ざっと見つけた形 → 無ければ null（写真のはし）。人が見て直せるので、字が外に残りそうな形でも出す
  function guess(src, w, h, hint) {
    var f = Scan.best(src, w, h), q = f ? f.q : hint; if (!q) { f = Scan.live(Scan.gray(src, w, h, 320)); q = f && f.q; } if (!q) return null; q = Scan.wide(q, f ? 1.02 : 1.01); return good(q, w / h) ? q : null;
  }
  // 何十ページも続けて入れる時：1枚ずつ聞かずに切る四隅を返す。chk＝1 は、紙のはしが見つからない・四角の外に字がたくさん残る（人に合わせてもらう）
  function auto(src, w, h, hint) { var q = guess(src, w, h, hint), c, k, o, n = 0; if (!q) return { q: null, chk: 1 }; c = shrink(src, w, h, 1500); k = Scan.ink(c, c.width, c.height); c.width = 0; o = Scan.rest(k, q).length; k.n.forEach(function (v) { if (v >= 12) n++; }); return o > 12 ? { q: o > n / 2 ? null : q, chk: 1 } : { q: q, chk: 0 }; }
  // 古い iPad は、メモリが足りないと、画面に出している canvas の中身を真っ黒にしてしまう（本人の写真 2026-12-30 8:04。角の丸も消えた）。だから、見せる絵は JPEG の <img>（消えても、端末が作り直せる）にし、計算に使う now.c が消えていたら、そこから描き直す
  function jpg(c) { return c.toDataURL('image/jpeg', 0.88); }
  function black(c) { var s = black.c = black.c || document.createElement('canvas'), x, a, i, m = 0; s.width = s.height = 16; x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 16, 16); a = x.getImageData(0, 0, 16, 16).data; for (i = 0; i < a.length; i += 4) m = Math.max(m, a[i], a[i + 1], a[i + 2]); return m < 6; }
  function heal() {
    if (!now || now.no || now.dark || !black(now.c)) return false; var m = $('rvc'), c; if (!m.complete || !m.naturalWidth) return false; c = document.createElement('canvas'); c.width = m.naturalWidth; c.height = m.naturalHeight; c.getContext('2d').drawImage(m, 0, 0); if (black(c)) return false;
    now.c.width = 0; now.c = c; kieta(); return true;
  }
  function kieta() { try { localStorage.setItem('toru_small', '1'); var l = JSON.parse(localStorage.getItem('cam_log') || '[]'); l.push({ t: new Date().toISOString(), w: 'kieta', s: now ? now.c.width + 'x' + now.c.height : '' }); localStorage.setItem('cam_log', JSON.stringify(l.slice(-10))); } catch (e) {} }   // 次からは、小さめの映像で頼む（toru.js）
  function redo() { if (!now || now.g) return; d.hidden = true; void d.offsetHeight; d.hidden = false; lay(); draw(); if (!now.no) after(); }   // 画面の部品ごと描き直す
  // 計算用の絵は無事で、画面に出ている絵や丸だけが消える事もある。それは JS からは見えないので、2秒ごとに黙って出し直す（指がふれている間はしない。出し直しは一瞬の中で終わり、ちらつかない）
  function again() { var f = document.activeElement, l = [$('rvm'), $('rvb')]; l.forEach(function (e) { e.style.display = 'none'; }); void d.offsetHeight; l.forEach(function (e) { e.style.display = ''; }); void d.offsetHeight; if (f && f !== document.activeElement && d.contains(f)) f.focus({ preventScroll: true }); now.rp = (now.rp || 0) + 1; }
  function make() {
    if (d) return; var hot = 0; ['pointerdown', 'pointerup', 'pointercancel', 'click'].forEach(function (k) { document.addEventListener(k, function () { hot = Date.now() + (k === 'pointerdown' ? 8000 : 500); }, true); });
    setInterval(function () { if (!now || now.g || document.hidden || Date.now() < hot) return; if (heal()) redo(); else again(); }, 2000); document.addEventListener('visibilitychange', function () { if (!document.hidden && now) { heal(); redo(); } }); var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); d = document.createElement('div'); d.id = 'rv'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-labelledby', 'rvt');
    d.innerHTML = '<p id="rvt"></p><div id="rvm"><div id="rvs"><img id="rvc" alt="" draggable="false"><svg aria-hidden="true"><path id="rvd" fill="rgba(5,12,22,.62)" fill-rule="evenodd"/><path id="rvk" fill="rgba(255,70,50,.6)"/><polygon id="rvp" fill="none" stroke="#ffd84d" stroke-width="4" stroke-linejoin="round"/><path id="rvf" stroke="#4db4ff" stroke-width="6" stroke-dasharray="14 9" fill="none"/></svg>' + ['左上', '右上', '右下', '左下'].map(function (t, i) { return '<button class="rvh" data-c="' + i + '" aria-label="' + t + 'の角"></button>'; }).join('') + '<button id="rvg" aria-label="ページの わけめ" hidden>⇔</button></div><div id="rvo"><b id="rvl"></b><div><img id="rvi" alt="" draggable="false"></div><div id="rv2" hidden><button data-n="1"><svg viewBox="0 0 44 30"><rect x="12" y="2" width="20" height="26" rx="2" fill="#fff" stroke="#33291c" stroke-width="3"/></svg>1ページ</button><button data-n="2"><svg viewBox="0 0 44 30"><rect x="2" y="2" width="20" height="26" rx="2" fill="#fff" stroke="#33291c" stroke-width="3"/><rect x="22" y="2" width="20" height="26" rx="2" fill="#fff" stroke="#33291c" stroke-width="3"/></svg>2ページ</button></div><button id="rvw"></button></div></div><div id="rvb"><button id="rvn">📷 撮り直す</button><button id="rva"></button><button id="rvy">⭕ これで OK</button></div><canvas id="rvz" width="300" height="300" hidden></canvas>';
    document.body.appendChild(d); var S = $('rvs'); if (root.ResizeObserver) new ResizeObserver(function () { var r = now && now.r; if (r && !now.g && S.clientHeight && (r.H !== S.clientHeight || r.W !== S.clientWidth)) { lay(); draw(); } }).observe(S);   // 下の絵や字が後から出て、置き場所が縮んだ時に、丸が欠けないように置き直す
    S.addEventListener('pointerdown', down); S.addEventListener('pointermove', move); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { S.addEventListener(k, up); });
    S.addEventListener('keydown', function (e) { var i = e.target.dataset && e.target.dataset.c, v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (i == null || !v || !now) return; e.preventDefault(); put(+i, now.q[i][0] + v[0] * 0.01, now.q[i][1] + v[1] * 0.01); after(); });
    root.addEventListener('resize', function () { if (now) { drop(); $('rvz').hidden = true; lay(); draw(); } }); root.addEventListener('blur', drop); document.addEventListener('visibilitychange', function () { if (document.hidden) drop(); }); $('rvw').onclick = function () { if (!now || now.g) return; HIDARI = !HIDARI; try { localStorage.setItem('toru_te', HIDARI ? 'hidari' : 'migi'); } catch (e) {} teji(); mihon(); }; teji(); $('rv2').onclick = function (e) { var b = e.target.closest('button'); if (!b || !now || now.g) return; now.tw = +b.dataset.n; now.tm = 1; draw(); after(); }; $('rvn').onclick = function () { end(null); }; $('rvy').onclick = function () { if (now) end({ q: full(now.q) ? null : copy(now.q), all: full(now.q), two: futa() ? wari(now.q, now.sp) : null }); };
    $('rva').onclick = function () { if (!now) return; if (now.cv) return end({ no: 1 }); now.q = copy(full(now.q) && now.q0 ? now.q0 : FULL); draw(); after(); };
  }
  // 丸が画面のはしで欠けないように、写真のまわりを空けて置く
  function lay() { var S = $('rvs'), W = S.clientWidth, H = S.clientHeight, m = W < 480 ? 30 : 36, k = Math.min((W - m * 2) / now.c.width, (H - m * 2) / now.c.height), w = now.c.width * k, h = now.c.height * k; now.r = { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h, W: W, H: H }; var c = $('rvc').style; c.left = now.r.x + 'px'; c.top = now.r.y + 'px'; c.width = w + 'px'; c.height = h + 'px'; }
  function at(i) { var r = now.r, p = now.q[i]; return [r.x + p[0] * r.w, r.y + p[1] * r.h]; }
  function draw() {
    var r = now.r, l = [0, 1, 2, 3].map(at), s = l.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }); $('rvp').setAttribute('points', s.join(' ')); $('rvd').setAttribute('d', 'M' + r.x + ',' + r.y + 'h' + r.w + 'v' + r.h + 'h' + -r.w + 'zM' + s.join('L') + 'z');
    // 四角の外に残る字を、赤く見せる（となりのページの字のこともあるので、止めずに知らせる）
    now.out = now.no || now.cv ? [] : Scan.rest(now.k, now.q); if (now.out.length < 2) now.out = []; var kw = now.k ? now.k.C / now.k.W * r.w : 0, kh = now.k ? now.k.C / now.k.H * r.h : 0; $('rvk').setAttribute('d', now.out.map(function (p) { return 'M' + (r.x + p[0] * r.w - kw / 2).toFixed(1) + ',' + (r.y + p[1] * r.h - kh / 2).toFixed(1) + 'h' + kw.toFixed(1) + 'v' + kh.toFixed(1) + 'h' + (-kw).toFixed(1) + 'z'; }).join(''));
    var W2 = futa(), g = $('rvg'), P = W2 ? wari(now.q, now.sp)[0].map(function (p) { return [r.x + p[0] * r.w, r.y + p[1] * r.h]; }) : null; $('rvf').setAttribute('d', P ? 'M' + P[1].join() + 'L' + P[2].join() : ''); g.hidden = !P; if (P) { g.style.left = P[2][0] + 'px'; g.style.top = P[2][1] + 'px'; }
    d.querySelectorAll('.rvh').forEach(function (b, i) { b.style.left = l[i][0] + 'px'; b.style.top = l[i][1] + 'px'; b.classList.toggle('on', !!now.g && now.g.i === i); });
  }
  // 見開き（左右の2ページ）：四角が横長の時だけ「1ページ・2ページ」を出す。はじめは いつも1ページ（横長のプリントを2まいに数えると、紙の時間が2倍になるため）。「2ページ」を押すと分かれ、分け目は、折り目の影か、まん中の字の無いすき間に合わせておく。分け目（sp＝左からの割合）は指で動かせる（tm＝人が決めた。決めるまでは、角を動かすたびに見直す）。紙をまっすぐにした後の割合なので、斜めの写真でも合う
  function hiroi() { return !!now && !now.no && !!now.two && yoko(now.q, now.c.width / now.c.height); }
  function futa() { return hiroi() && now.tw === 2; }
  function yoko(q, a) { var L = function (i, j) { return Math.hypot((q[i][0] - q[j][0]) * a, q[i][1] - q[j][1]); }, r = (L(0, 1) + L(3, 2)) / (L(0, 3) + L(1, 2)); return r > 1.15 && r < 2; }
  function ten(M, u, v) { var z = M[6] * u + M[7] * v + 1; return [(M[0] * u + M[1] * v + M[2]) / z, (M[3] * u + M[4] * v + M[5]) / z]; }
  function wari(q, s) { var M = Scan.homo(q, 1, 1), t = ten(M, s, 0), b = ten(M, s, 1); return [[q[0], t, b, q[3]], [t, q[1], q[2], b]].map(copy); }
  // まん中あたり（35〜65%）の分け目（左からの割合）。見つからなければ、まん中
  function orime(c) {
    var k = Scan.ink(c, c.width, c.height), n = [], x, y, l = 0, r = 0, best = null, a = 0; for (x = 0; x < k.w; x++) { n[x] = 0; for (y = 0; y < k.h; y++) if (k.n[y * k.w + x] >= 12) n[x]++; n[x] /= k.h; if (x < k.w * 0.4) l += n[x]; if (x > k.w * 0.6) r += n[x]; }
    var A = Math.floor(k.w * 0.35), B = Math.ceil(k.w * 0.65), mid = function (v) { return Math.abs(v - k.w / 2); }; if (l < 0.3 || r < 0.3) return 0.5;
    for (x = A; x <= B; x++) if (n[x] >= 0.6 && (n[x - 2] || 0) < 0.3 && (n[x + 2] || 0) < 0.3 && (!best || mid(x + 0.5) < mid(best))) best = x + 0.5; if (best) return Math.min(1, best * k.C / k.W);
    for (x = A; x <= B + 1; x++) { if (x <= B && n[x] < 0.06) { a++; continue; } if (a >= 2 && (!best || mid(x - a / 2) < mid(best))) best = x - a / 2; a = 0; } return best ? Math.min(1, best * k.C / k.W) : 0.5;
  }
  function put(i, x, y) { var q = copy(now.q); q[i] = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; if (good(q, now.c.width / now.c.height)) now.q = q; draw(); }
  function down(e) {
    if (!now || now.g || now.no) return; e.preventDefault(); heal(); var b = $('rvs').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, i = 0, m = 1e9; if (e.target === $('rvg')) { now.g = { id: e.pointerId, i: 4, dx: parseFloat($('rvg').style.left) - x, dy: 0 }; try { $('rvs').setPointerCapture(e.pointerId); } catch (z) {} return; } [0, 1, 2, 3].forEach(function (k) { var p = at(k), z = Math.hypot(p[0] - x, p[1] - y); if (z < m) { m = z; i = k; } });
    var p = at(i); now.g = { id: e.pointerId, i: i, dx: p[0] - x, dy: p[1] - y }; try { $('rvs').setPointerCapture(e.pointerId); } catch (z) {} draw(); zoom(x, y);
  }
  function move(e) { var g = now && now.g; if (!g || g.id !== e.pointerId) return; e.preventDefault(); var b = $('rvs').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (g.i === 4) { sukima((x + g.dx - now.r.x) / now.r.w); return; } put(g.i, (x + g.dx - now.r.x) / now.r.w, (y + g.dy - now.r.y) / now.r.h); zoom(x, y); }
  // 分け目を、写真の中の横の場所 X に合わせる（青い丸は、問題の字をかくさないように、線の下のはしに出す）
  function sukima(X) { var M = Scan.homo(now.q, 1, 1), a = 0.2, b = 0.8, i, m; for (i = 0; i < 24; i++) { m = (a + b) / 2; if (ten(M, m, 1)[0] < X) a = m; else b = m; } now.sp = (a + b) / 2; now.tm = 1; draw(); }
  function up(e) { if (now && now.g && now.g.id === e.pointerId) drop(); }
  // 動かすのを終える。指を置いたまま 画面を回した・ホームへ出た時も（次に触れなくなるのを防ぐ）
  function drop() { if (!now || !now.g) return; now.g = null; $('rvz').hidden = true; draw(); after(); }
  // 大きく見える丸の置き場所（左上の x, y）。手は、右利きなら指の右下にあるので、左上に出す。左利きは右上（本人 2027-01-01「右利きだと被って分かりにくい」）
  //   場所が無い時：指の真上（上の文の所まで使う）→ それも無い時は、いちばん上で、手の無い側から指をよけた所。どこでも、指の丸（半径40）には重ねない
  //   x・y・答えは写真の枠の中の場所。up＝枠の上に使える高さ
  var HIDARI = false; try { HIDARI = localStorage.getItem('toru_te') === 'hidari'; } catch (e) {}
  function maruOki(x, y, n, W, H, left, up) {
    var f = left ? W - x : x, a = f - n - 44, b = y - n * 0.75, m = 4 - (up || 0), k = n / 2, l, t;   // f＝手の無い側の はしからの距離、m＝いちばん上
    if (a >= 4) { l = a; t = b; } else if (y - n - 48 >= m) { l = Math.max(4, f - n * 0.8); t = y - n - 48; } else { t = m; l = f - k + Math.sqrt(Math.max(0, Math.pow(k + 46, 2) - Math.pow(y - t - k, 2))); }
    l = Math.max(4, Math.min(W - n - 4, l)); t = Math.max(m, Math.min(H - n - 4, t)); var dx = l + k - f, r = k + 44; if (Math.hypot(dx, t + k - y) < r) { b = Math.sqrt(Math.max(0, r * r - dx * dx)); t = y - b - k >= m ? y - b - k : Math.min(H - n - 4, y + b - k); }   // せまい画面で、はしに収めたら指に近くなった時は、たてに離す
    // それでも近い時（小さい横向きの画面）は、枠の四すみのうち、指からいちばん遠い所へ
    var ki = function (o) { return Math.hypot(o[0] + k - f, o[1] + k - y); }, c = [l, t];
    if (ki(c) < k + 40) [[4, m], [W - n - 4, m], [4, H - n - 4], [W - n - 4, H - n - 4]].forEach(function (o) { if (ki(o) > ki(c)) c = o; });
    return [left ? W - c[0] - n : c[0], c[1]];
  }
  function teji() { var w = $('rvw'); w.innerHTML = '🔍 <i>右手</i><i>左手</i>'; w.children[HIDARI ? 1 : 0].className = 'on'; w.setAttribute('aria-label', '大きく 見える 丸を ' + (HIDARI ? '左手' : '右手') + 'に 合わせています。押すと かわります'); }
  // 動かしている角のまわりを大きく見せる
  function zoom(x, y) {
    var z = $('rvz'), g = z.getContext('2d'), p = now.q[now.g.i], c = now.c, R = now.r, s = 2.6 * R.w / c.width, k = z.width / 2, n; z.hidden = false; n = z.offsetWidth; s = s * z.width / n;
    var S = $('rvs').getBoundingClientRect(), o = maruOki(x, y, n, R.W, R.H, HIDARI, S.top); z.style.left = S.left + o[0] + 'px'; z.style.top = S.top + o[1] + 'px';
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b1826'; g.fillRect(0, 0, z.width, z.height); g.setTransform(s, 0, 0, s, k - p[0] * c.width * s, k - p[1] * c.height * s); g.drawImage(c, 0, 0); g.lineWidth = 5 / s; g.strokeStyle = '#ffd84d'; g.beginPath(); now.q.forEach(function (v, i) { g[i ? 'lineTo' : 'moveTo'](v[0] * c.width, v[1] * c.height); }); g.closePath(); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ff5a1f'; g.beginPath(); g.arc(k, k, 7, 0, 7); g.fill();
  }
  // 替えた時に、どこに出るかを1秒だけ見せる
  function mihon() { var p = at(2), me = now; now.g = { id: -1, i: 2, dx: 0, dy: 0 }; zoom(p[0], p[1]); now.g = null; setTimeout(function () { if (now === me && !now.g) $('rvz').hidden = true; }, 1200); }
  // 切り取った後の絵を横に出し、ボタンの字を合わせる
  function after() { heal(); if (now.bad === 'boke') $('rvt').textContent = now.t + (now.out.length ? '　' + OUT : ''); else if (!now.bad) { $('rvt').textContent = now.out.length ? OUT : now.t; $('rvy').classList.toggle('go', !now.out.length); } var c = cut(now.c, now.c.width, now.c.height, now.q, 640, now.cv), i = $('rvi'), hi = hiroi(); if (hi && !now.tm) { var or = orime(c); now.sp = or; draw(); } $('rv2').hidden = !hi; if (hi) [].forEach.call($('rv2').children, function (b) { b.classList.toggle('on', +b.dataset.n === now.tw); b.setAttribute('aria-pressed', +b.dataset.n === now.tw); }); if (futa()) { var gx = c.getContext('2d'), sx = Math.round(c.width * now.sp); gx.fillStyle = '#14283c'; gx.fillRect(sx - 9, 0, 18, c.height); } i.src = jpg(c); c.width = 0; $('rvl').textContent = full(now.q) ? '写真を ぜんぶ つかうよ' : '切り取ると こうなるよ'; if (futa()) $('rvl').textContent = '左と 右で 2ページに なるよ'; if (now.cv) { $('rva').textContent = '✋ やめる'; $('rva').disabled = false; return; } $('rva').textContent = full(now.q) && now.q0 ? '🔲 四角に もどす' : '🖼️ ぜんぶ つかう'; $('rva').disabled = full(now.q) && !now.q0; }
  function end(v) { var o = now; if (!o) return; now = null; d.hidden = true; $('rvz').hidden = true; o.c.width = 0; $('rvc').removeAttribute('src'); $('rvi').removeAttribute('src'); o.ok(v); }
  function ask(src, w, h, o) {
    o = o || {}; make(); if (now) end(null);
    return new Promise(function (ok) {
      var c = shrink(src, w, h, 1500), bad = o.cover ? '' : o.bad != null ? o.bad : state(src, w, h), dark = black(c), k = null; if (dark && !/shiro|kuro/.test(bad)) { c.width = 0; c = shrink(src, w, h, 900); dark = black(c); if (dark) bad = 'kie'; }   // 写したはずの絵が消えていたら、小さく作り直す。それでも真っ黒なら、撮り直してもらう
      if (!o.cover) k = Scan.ink(c, c.width, c.height); var no = /shiro|kuro|kie/.test(bad), q0 = no ? null : o.q !== undefined ? o.q : guess(src, w, h, o.hint), t = BAD[bad] || o.t || (q0 ? '四角は 紙に 合っているかな？ ずれていたら 丸を うごかしてね' : '丸を うごかして、紙の かどに 合わせてね'), v = $('rvc');
      if (q0 && !o.cover && !o.back) { var ot = Scan.rest(k, q0).length, al = 0; k.n.forEach(function (n) { if (n >= 12) al++; }); if (ot > 12 && ot > al / 2) { var qz = q0; q0 = null; if (!BAD[bad] && !o.t) t = '写真を ぜんぶ つかうよ。切りたい時は、丸を うごかしてね'; } }   // 四角の外の字の方が多い：見つけた四角は まちがい。切らずに始める（「四角に もどす」で出せる）
      var bk = qz ? qz : q0 || no || !o.back ? q0 : guess(src, w, h);   // back＝切らずに使った写真を切り直す時も、「四角に もどす」で見つけた形を出せる
      now = { c: c, dark: dark, q0: bk && !full(bk) ? copy(bk) : null, q: copy(q0 || FULL), ok: ok, g: null, no: no, bad: bad, t: t, out: [], cv: !!o.cover, k: k, two: !!o.two && !o.cover, tw: 1, tm: 0, sp: 0.5 }; $('rv2').hidden = $('rvg').hidden = true; v.src = jpg(c); if (bad === 'kie') kieta(); $('rvt').textContent = t; $('rvy').hidden = $('rva').hidden = no; $('rvo').hidden = no; $('rvo').style.display = no ? 'none' : ''; d.querySelectorAll('.rvh').forEach(function (b) { b.hidden = no; b.style.display = no ? 'none' : ''; }); $('rvs').querySelector('svg').style.display = no ? 'none' : ''; $('rvy').classList.toggle('go', !bad); $('rvn').classList.toggle('go', !!bad && !o.back); $('rvn').textContent = o.back ? '↩️ もどる' : '📷 撮り直す';
      document.body.appendChild(d); d.hidden = false; lay();   // 後に出る確認の画面（おわる など）が、上に来るように
      draw(); if (!no) after(); if (o.say) o.say($('rvt').textContent);
    });
  }
  root.Yosumi = { ask: ask, wari: wari, orime: orime, oki: maruOki, cut: cut, guess: guess, auto: auto, state: state, full: full, good: good, close: function (v) { end(v === undefined ? null : v); }, open: function () { return !!now; } };
})(this);
