// そうさの部品。画面のスティックと A・B・X・Y、本物のコントローラー、キーボードを、同じ「うごき」にまとめる。
// 歩く画面では Pad.field（使う側が渡す { dir, a, b, x, y, plus }）を呼ぶ。ほかの画面では、ボタンの上のわく（カーソル）を動かして A で押す。
// A＝けってい・はなす、B＝もどる・はしる、X・Y＝歩く画面のメニュー、＋＝とめる・せってい
(function (root) {
  'use strict';
  var P = { field: null, map: null, onMap: null, onUse: null }, cur = null, used = false, polling = false;
  var BACK = /^(もどる|やめる|とじる|このまま|まだ|とばす|わかった)$/;
  function vis(b) { var r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !b.disabled && getComputedStyle(b).visibility !== 'hidden'; }
  function layer() { return Array.prototype.slice.call(document.querySelectorAll('.ov,.tcq')).pop() || document.getElementById('app'); }
  function inField() { return P.field && !document.querySelector('.ov,.tcq'); }
  function list() { return Array.prototype.slice.call(layer().querySelectorAll('button:not(.vb)')).filter(vis); }
  function mark(b) { if (cur) cur.classList.remove('cur'); cur = b || null; if (cur) { cur.classList.add('cur'); cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
  function ok() { return cur && cur.isConnected && layer().contains(cur) && vis(cur); }
  function first() { var l = list(); return l.filter(function (b) { return b.classList.contains('go'); })[0] || l.filter(function (b) { return !b.closest('.top,.hd,.arena') && !b.classList.contains('skip'); })[0] || l[0]; }
  function mid(b) { var r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function nav(d) {                              // その向きで いちばん近いボタンへ
    if (!ok()) return mark(first()); var c = mid(cur), h = d === 'left' || d === 'right', s = d === 'left' || d === 'up' ? -1 : 1, best = null, bd = 1e9;
    list().forEach(function (b) { if (b === cur) return; var m = mid(b), a = ((h ? m[0] - c[0] : m[1] - c[1])) * s, o = Math.abs(h ? m[1] - c[1] : m[0] - c[0]); if (a < 6) return; var v = a + o * 2.5; if (v < bd) { bd = v; best = b; } });
    if (best) mark(best);
  }
  function point(e) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 99 })); }
  function a() {
    var t = document.querySelector('.tim .rg'); if (t) return point(t.closest('.tim'));      // よける合図
    var o = layer(), k = o.querySelector('.talk'); if (k) return ok() && cur.classList.contains('skip') ? cur.click() : k.click();                  // 話を すすめる
    if (!ok()) { var l = list(); if (l.length !== 1) return mark(first()); mark(l[0]); }        // わくが無いときは、まず わくを出す（まちがえて押さないように）
    var b = cur; if (b.closest('.wall')) point(b); else b.click();
  }
  function plain(q) { q = q.cloneNode(true); q.querySelectorAll('rt').forEach(function (r) { r.remove(); }); return q.textContent.trim(); }   // ふりがなをのぞいた字
  function b() { var l = list(), x = l.filter(function (q) { return /^(つづける|まだ遊ぶ)$/.test(plain(q)); })[0] || l.filter(function (q) { return q.id === 'bk' || BACK.test(plain(q)); }).pop(); if (x) x.click(); }
  function plus() { var x = layer().querySelector('#ps'); if (x) x.click(); }
  // k＝うごき、on＝押した（true）・はなした（false）
  P.press = function (k, on) {
    var F = P.field, dir = k === 'up' || k === 'down' || k === 'left' || k === 'right';
    if (F && k === 'b' && (!on || inField())) return F.b(on); if (!on) return;
    if (inField()) { if (!dir && F[k]) F[k](); return; }
    if (dir) nav(k); else if (k === 'a') a(); else if (k === 'b') b(); else if (k === 'plus') plus();
  };
  P.clear = function () { mark(null); };
  function using(v) { if (used === v) return; used = v; document.documentElement.classList.toggle('gp', v); if (!v) mark(null); if (P.onUse) P.onUse(v); }
  document.addEventListener('pointerdown', function (e) { if (e.isTrusted) using(false); }, true);   // 指でさわったら、画面のボタンを また出す

  // ---- キーボード（歩く向きは walk.js が見る） ----
  var KEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'a', ' ': 'a', z: 'a', x: 'b', Escape: 'b', Shift: 'b' };
  var fresh = {};                                // 歩く画面から押したままのキーでは、次の画面の わくを動かさない
  document.addEventListener('keydown', function (e) { var k = KEY[e.key]; if (!k) return; if (!e.repeat) fresh[k] = !inField(); if (document.querySelector('.tim .rg')) return; if (e.repeat && !fresh[k] && !inField()) return e.preventDefault(); if (!inField() || k.length === 1) e.preventDefault(); if (e.repeat && k.length === 1) return; P.press(k, true); });
  document.addEventListener('keyup', function (e) { var k = KEY[e.key]; if (k) P.press(k, false); });

  // ---- 本物のコントローラー。機械によって A と B の番号が逆なので、はじめに「A を おしてね」と聞いて おぼえる（P.map） ----
  var old = {}, held = null, next = 0, ask = null, walkDir = null, lock = false;   // lock＝歩いたまま戦いに入ったとき、たおしたままのスティックで わくが動かないようにする
  function read(g) {
    var o = {}, v = function (i) { return !!(g.buttons[i] && g.buttons[i].pressed); }, x = g.axes[0] || 0, y = g.axes[1] || 0, m = P.map ? P.map[g.id] : null, w = Math.abs(x) > Math.abs(y);
    o.up = v(12) || (!w && y < -0.5); o.down = v(13) || (!w && y > 0.5); o.left = v(14) || (w && x < -0.5); o.right = v(15) || (w && x > 0.5);
    o.f0 = v(0); o.f1 = v(1); o.f2 = v(2) || v(3); if (m != null) { o.a = v(m); o.b = v(1 - m); o.x = v(m ? 3 : 2); o.y = v(m ? 2 : 3); } o.plus = v(9) || v(8); return o;
  }
  function poll(ms) {
    var l = navigator.getGamepads ? Array.prototype.filter.call(navigator.getGamepads(), function (g) { return g && g.connected; }) : [];
    if (!l.length) { polling = false; if (walkDir && P.field) P.field.dir(null); if (old.b) P.press('b', false); walkDir = null; old = {}; close(); using(false); return; }
    requestAnimationFrame(poll); var g = l.filter(function (q) { return q.buttons.some(function (z) { return z.pressed; }) || Math.max(Math.abs(q.axes[0] || 0), Math.abs(q.axes[1] || 0)) > 0.5; })[0] || l[0], n = read(g);
    if (Object.keys(n).some(function (k) { return n[k]; })) { using(true); if (window.Yoru && Yoru.touch) Yoru.touch(); }
    if (!P.map) { old = n; return; }                                                          // 記録を読み終わるまでは聞かない
    if (P.map[g.id] == null) { if (!ask && (n.f0 || n.f1 || n.f2 || n.plus)) open(); else if (ask && ((n.f0 && !old.f0) || (n.f1 && !old.f1))) { P.map[g.id] = n.f1 ? 1 : 0; close(); if (P.onMap) P.onMap(P.map); n = read(g); } old = n; if (ask) return; }
    var d = ['up', 'down', 'left', 'right'].filter(function (k) { return n[k]; })[0] || null;
    if (inField()) { if (d !== walkDir) { walkDir = d; P.field.dir(d); } held = d; next = ms + 350; }
    else { if (walkDir) { walkDir = null; lock = true; if (P.field) P.field.dir(null); } if (!d) lock = false; if (lock) { held = d; next = 1e15; } else if (d !== held) { held = d; next = ms + 350; if (d) P.press(d, true); } else if (d && ms > next) { next = ms + 150; P.press(d, true); } }
    ['a', 'b', 'x', 'y', 'plus'].forEach(function (k) { if (!!n[k] !== !!old[k]) P.press(k, !!n[k]); }); old = n;
  }
  function open() { ask = document.createElement('div'); ask.className = 'ask'; ask.innerHTML = '<div class="panel">コントローラーが つながったよ。<br><b>A の ボタン</b>を おしてね。</div>'; document.body.appendChild(ask); }
  function close() { if (ask) ask.remove(); ask = null; }
  function begin() { if (!polling) { polling = true; requestAnimationFrame(poll); } }
  window.addEventListener('gamepadconnected', begin);
  root.Pad = P;
})(this);
