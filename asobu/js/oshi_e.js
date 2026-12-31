// 「おうちの人と いっしょに」の印（「教えた」の印）の画面。計算は oshi.js。
// ・問題の見出しの 🔊・メモの左に、大人と子の絵のボタンを自動で付ける。押すと、いまの問題に印（もう一度で外す）。問題はそのまま続けられる
// ・押した後の数秒だけ、上に「まえの もんだい」が出る。押すと、直前の5問に後から付け外しできる一覧。「おうちの方へ」からも開ける
// ・赤い印・×・点数の話は出さない。経験値・コイン・攻撃は変わらない
(function (root) {
  'use strict';
  var D = document, H = null, tip = null, tm = 0;
  var PIC = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 39c0-12 4-19 13-19s13 7 13 19z" fill="#2f78c4"/><circle cx="16" cy="11" r="9" fill="#ffd9b0"/><path d="M6.500 11C6 4 10 1 16 1s10 3 9.500 10c-3-1-5-3-6-5-3 3-8 5-13 5z" fill="#5a3b22"/><path d="M27 39c0-9 3-13 9.500-13S46 30 46 39z" fill="#f08a24"/><circle cx="36.500" cy="20" r="7.500" fill="#ffd9b0"/><path d="M28.700 20c-.6-6 3-8.500 7.800-8.500s8.400 2.500 7.800 8.500c-2.500-.6-4-2-5-3.600-2.500 2.400-6.600 3.600-10.600 3.600z" fill="#3a2a18"/><path d="M22 31c4 3 7 3 10 1" fill="none" stroke="#ffd9b0" stroke-width="4.500" stroke-linecap="round"/></svg>';
  // せまい画面では「もどる」を絵（svg）だけにする。「あとで」の絵は ::before（eoto.js、大きさが字の em）なので、字を0にすると絵も消える。字は小さくして残し、374px までは絵だけを px で出す
  var CSS = '.osb.osb.osb{order:6;flex:none;box-sizing:border-box;width:50px;min-width:50px;min-height:46px;padding:2px;margin:0;display:inline-grid;place-items:center;background:#fff6df;position:relative}.chx .osb.osb.osb{margin:0 10px 0 4px}.osb svg{width:36px;height:30px;display:block}.osb.on.on{background:#ffe27a;outline:3px solid #ffb300}.osb.on::after,.osl .on i::after{content:"✓";position:absolute;right:-5px;top:-7px;width:20px;height:20px;border-radius:50%;background:#1f8a4c;color:#fff;font:900 14px/20px system-ui,sans-serif;text-align:center}'
    + '@media(max-width:480px){.osb.osb.osb{width:44px;min-width:44px;min-height:44px}.osb svg{width:32px;height:27px}.cmd .hd:has(.osb) .zbk{font-size:0;gap:0;padding:4px 12px}.cmd .hd:has(.osb) .zbk:not(:has(svg)){font-size:15px;padding:4px 7px}}@media(max-width:374px){.cmd .hd:has(.osb) .zbk:not(:has(svg)){font-size:0;padding:4px 9px}.cmd .hd:has(.osb) .zbk.zbk[data-ic]::before{font-size:22px;margin:0}}@media(max-width:340px){.cmd.cmd .hd:has(.osb):has(.zbk) .kzbt{padding:4px 6px;font-size:14px}.cmd .hd:has(.osb):has(.zbk) .kzbt img{display:none}}.chx:has(.zbk):has(.osb)+.chc .chq{max-width:calc(100% - 350px)}@media(max-width:620px){.chx:has(.zbk):has(.osb)+.chc .chq{max-width:none}}'
    // 「絵で ヒント」（kakezu）のある問題では、上の札の右を、このボタンの分だけ広くあける（index.html の .kzno の right に＋66）
    + '@media(orientation:landscape){.cmd.cmd:has(.osb):has(.kzbt) .kzno.kzno:not(.sim){right:336px}.cmd.cmd:has(.osb):has(.kzin) .kzno.kzno:not(.sim){right:216px}}@media(max-height:480px) and (orientation:landscape){.cmd.cmd:has(.osb):has(.kzin) .kzno.kzno:not(.sim){right:336px}}'
    + '.yov>.osb.osb.osb{position:absolute;right:12px;top:calc(env(safe-area-inset-top) + 10px);z-index:3}'
    + '.ost{position:fixed;z-index:60;min-height:44px;padding:4px 14px;border-radius:14px;border:3px solid #ffb300;background:#fffaf0;color:#2b2340;font:800 16px/1.2 inherit;font-family:inherit;box-shadow:0 4px 10px rgba(0,0,0,.35);white-space:nowrap}'
    + '.osl .osr{display:flex;flex-direction:column;gap:8px;margin:12px 0}.osl .osr button{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;color:#2b2340;min-height:56px;padding:4px 12px;font-size:18px;line-height:1.3}.osl .osr i{flex:none;position:relative;width:46px;height:40px;display:grid;place-items:center;border-radius:10px;background:#efe9dc;opacity:.8}.osl .osr .on i{background:#ffe27a;opacity:1}.osl .osr i svg{width:36px;height:30px}.osl .osr b{flex:1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-weight:800}.osl .osr small{flex:none;text-align:right;line-height:1.25;font-size:14px;color:#6b5d4a}.ov:has(>.osl){background:rgba(20,16,34,.86)}.osl h2{font-size:21px}.osl p{font-size:15px;line-height:1.6;margin:6px 0}'
    + '@media(max-height:480px) and (orientation:landscape){.osb.on.on{outline-width:2px}.chx:has(.osb) button.osb,.chx:has(.osb) button{min-height:44px;height:44px}.chb .chx:has(.osb)+.chc .chq{min-height:46px}.osl .osr{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}.osl .osr button{min-height:46px;font-size:15px}}';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(h) { var d = D.createElement('div'); d.innerHTML = h; return d.firstChild; }
  function live() { var s = H && H.s(); return s && s.osn ? s : null; }
  function face(b, on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function draw() { var s = live(); D.querySelectorAll('.osb').forEach(function (b) { if (!s) b.remove(); else face(b, H.O.now(s)); }); }
  // 問題が出ている箱の見出しに付ける（描き直しても、また付く）
  function put() {
    if (!live()) { if (D.querySelector('.osb')) draw(); return; } D.querySelectorAll('.cmd:has(.qz,.qs,.q0)>.hd,.chx,.yov').forEach(function (e) {
      if ([].some.call(e.children, function (c) { return c.classList.contains('osb'); })) return; var b = el('<button type="button" class="osb noic" aria-label="おうちの人と いっしょに">' + PIC + '</button>'); face(b, H.O.now(H.s()));
      if (e.classList.contains('hd')) e.appendChild(b); else e.insertBefore(b, e.querySelector('[data-s]'));
    });
  }
  function hide() { clearTimeout(tm); if (tip) tip.remove(); tip = null; }
  function show(b) {
    hide(); if (!H.O.list(H.s(), H.day()).length) return; tip = el('<button type="button" class="ost noic">まえの もんだい</button>'); D.body.appendChild(tip); var r = b.getBoundingClientRect(), w = tip.offsetWidth, up = r.top > 62, pl = (b.closest('.cmd') || D.body).getBoundingClientRect().left; tip.style.left = Math.max(8, Math.min(root.innerWidth - w - 8, up ? Math.max(r.right - w, pl + 10) : r.left - w - 8)) + 'px'; tip.style.top = Math.max(4, up ? r.top - tip.offsetHeight - 12 : r.top + (r.height - tip.offsetHeight) / 2) + 'px';   // 上のすき間に出す。すき間が無ければ、見出しの行の左（下は問題の文と答えがあるため、出さない）
    tip.addEventListener('click', function (e) { e.stopPropagation(); hide(); list(); }); tm = setTimeout(hide, 5000);
  }
  // 直前の問題の一覧。押すとすぐ付く・外れる
  function list() {
    var s = H.s(), o = el('<div class="ov mid"><div class="panel osl noruby novb" role="dialog" aria-label="いっしょに といた もんだい"><h2>いっしょに といた もんだい</h2><p>おうちの人が 教えた問題を 押すと、しるしが つきます。次の日に、もう一度 出ます。</p><div class="osr"></div><div class="row c"><button class="go" data-x>とじる</button></div></div></div>'), box = o.querySelector('.osr');
    function rows() {
      var l = H.O.list(s, H.day()).map(function (e) { return { t: e.t, n: e.n, on: e.on, m: e.b + 'つ 前' + (e.s ? '<br>' + e.s + '秒で 答え' : '') }; }); if (s.osn) l.unshift({ t: 0, n: 'いまの もんだい', on: H.O.now(s), m: '' });
      box.innerHTML = l.length ? l.map(function (e) { return '<button class="noic' + (e.on ? ' on' : '') + '" data-t="' + e.t + '" aria-pressed="' + e.on + '"><i>' + PIC + '</i><b>' + esc(e.n) + '</b><small>' + e.m + '</small></button>'; }).join('') : '<p>今日は、まだ 問題を といていません。</p>';
    }
    rows(); o.addEventListener('click', function (e) {
      e.stopPropagation(); if (e.target.closest('[data-x]')) { H.play('tap'); o.remove(); draw(); return; } var b = e.target.closest('[data-t]'); if (!b) return; var t = +b.dataset.t; if (t) H.O.mark(s, t, !b.classList.contains('on')); else H.O.tap(s); H.play('tap'); H.save(); rows();
    }); D.body.appendChild(o);
  }
  root.OshiE = {
    // h＝{ O: Oshi.make の物, s(): 今の記録, day(): 今日, save(), play(音), say(声) }
    start: function (h) {
      H = h; var c = D.createElement('style'); c.textContent = CSS; D.head.appendChild(c); new MutationObserver(put).observe(D.body, { childList: true, subtree: true });
      D.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.osb'); if (!b) { if (tip && !tip.contains(e.target)) hide(); return; } e.stopPropagation(); e.preventDefault(); var s = live(); if (!s) return draw();
        var on = H.O.tap(s); H.play('tap'); if (on) H.say('いっしょに'); H.save(); draw(); show(b);
      }, true);
    }, list: list, put: put, draw: draw, PIC: PIC
  };
})(window);
