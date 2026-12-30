// 計算メモの「2本指」：紙は指2本で下へ動かせて、大きく・小さくもできる事を、動く絵と声で見せ、その場で1回やってもらう（本人依頼 2026-12-28「子供がわかっていないので、アナウンスしてあげてください」）
// いつ：①メモを開いた時、まだできた事が無ければ（下へ → 大きく・小さく）②書く所が下の端に来た時（下へ、だけ）
// 邪魔をしない：1本指で書き始めたら すぐ消える。さそいの手本（memo_sasoi.js）が出た問題では出さない。できたら、もう出さない。やらなくても減る物は無い
// 右の端の丸いボタン（下へ・大きく・小さく）で動かしても「できた」。数は rules.json の memo（yubi＝開いた時に何問まで見せるか、low＝下の端で何回まで見せるか）
// 記録は s.mg = { d: 1＝下へ ができた, z: 1＝大きさを変えられた, n: 開いた時に見せた数, e: 下の端で見せた数 }
// 画面とのつなぎ：memo.js が look（置き直すたび）・wrote（1本書いた）・moved（紙が動いた）・miss（2本いっしょに置けなかった）で知らせる
(function (root) {
  'use strict';
  // 開いた時に見せる物の順番。もう全部できたか、何問も見せた子には、出さない
  function plan(g, R) { return g.n >= R.yubi ? [] : ['d', 'z'].filter(function (k) { return !g[k]; }); }
  // 紙が動いた事から、できた物を見分ける。a・b＝前と後の見え方 { x, y, z }
  function did(a, b) { var r = b.z / a.z; return r > 1.15 || r < 0.87 ? 'z' : b.y - a.y > 30 / b.z ? 'd' : ''; }
  if (typeof module !== 'undefined') { module.exports = { plan: plan, did: did }; return; }

  var SAY = { d: '下《した》にも_かけるよ。 ゆび_2本《ほん》で、 上《うえ》へ_すーっと。', z: 'ゆび_2本《ほん》を ひろげると 大《おお》きく、 とじると 小《ちい》さく。', miss: '2本《ほん》 いっしょに おいてね。', ok: 'できた！' };
  // 手：同じ形を、太い線 → 色 の順に2回かいて、つなぎ目の線を消す
  function hand(f, palm) { var l = f + palm; return '<g fill="#2b2440" stroke="#2b2440" stroke-width="6" stroke-linejoin="round">' + l + '</g><g fill="#ffd9b5">' + l + '</g>'; }
  var PAPER = '<rect x="6" y="6" width="188" height="138" rx="10" fill="#fffdf4" stroke="#2b2440" stroke-width="4"/><clipPath id="mybc"><rect x="8" y="8" width="184" height="134" rx="8"/></clipPath>', NUM = 'font-size="34" font-weight="800" text-anchor="middle" fill="#1c2f7a"';
  var PIC = {
    d: PAPER + '<g clip-path="url(#mybc)"><g class="pg"><path d="M8 40H192M8 80H192M8 120H192M8 160H192M8 200H192M50 0V260M100 0V260M150 0V260" stroke="#dbe7f5" stroke-width="2"/><text x="48" y="44" ' + NUM + '>23</text><text x="48" y="80" ' + NUM + '>×4</text><path d="M18 90H78" stroke="#1c2f7a" stroke-width="4"/><rect x="18" y="160" width="60" height="40" rx="8" fill="#fff0b8" stroke="#ff8a1f" stroke-width="4"/></g></g>'
      + '<path class="ar" d="M172 116V44M160 58l12-15 12 15" fill="none" stroke="#d9480f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g class="hd"><g class="dt"><circle cx="112" cy="66" r="15"/><circle cx="136" cy="66" r="15"/></g>' + hand('<rect x="103" y="60" width="18" height="66" rx="9"/><rect x="127" y="60" width="18" height="66" rx="9"/>', '<rect x="96" y="104" width="62" height="56" rx="20"/><rect x="82" y="112" width="34" height="18" rx="9" transform="rotate(28 99 121)"/>') + '</g>',
    z: PAPER + '<g clip-path="url(#mybc)"><g class="bg"><text x="56" y="88" ' + NUM + '>23</text></g></g><g class="hz">' + ['<g class="f1"><g class="dt"><circle cx="138" cy="50" r="15"/></g>', '<g class="f2"><g class="dt"><circle cx="138" cy="50" r="15"/></g>'].map(function (o) { return o + hand('<rect x="129" y="44" width="18" height="84" rx="9"/>', '') + '</g>'; }).join('') + hand('', '<rect x="112" y="104" width="52" height="56" rx="20"/>') + '</g>'
  };
  var CSS = '.mm .myb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;display:none;box-sizing:border-box;width:min(300px,calc(100% - 132px));padding:10px 12px;border:4px solid #f59f00;border-radius:18px;background:rgba(255,248,230,.95);color:#2b2440;font-weight:800;font-size:20px;line-height:1.5;text-align:center;pointer-events:none}.mm.op .myb.on{display:block}.mm.see .myb{display:none!important}.mm .myb svg{display:block;width:min(200px,100%);height:auto;margin:0 auto 4px;overflow:hidden}.mm .myb .t span{display:inline-block;white-space:nowrap}.mm .myb.lo{opacity:.12}.mm .myb rt{font-size:10px}'
    + '.mm .myb path{stroke:inherit;stroke-width:inherit}.mm .myb .pg path{stroke:#dbe7f5;stroke-width:2}.mm .myb .pg path+*+*+path{stroke:#1c2f7a;stroke-width:4}.mm .myb .ar{stroke:#d9480f;stroke-width:7}.mm .myb .dt circle{fill:rgba(255,138,31,.45);stroke:#ff8a1f;stroke-width:3}'
    + '@media(max-width:500px){.mm .myb svg{width:124px}.mm .myb{padding:6px 8px;font-size:18px}}'
    + '.mm.zl .myb.on{display:flex;align-items:center;gap:8px;width:min(400px,calc(100% - 20px));padding:6px 8px;font-size:16px;line-height:1.35}.mm.zl .myb svg{width:112px;flex:none;margin:0}.mm .myb.ok svg{opacity:.35}.mm .myb.ok .t{color:#c2410c;font-size:28px}'
    // 低い紙（横向きのスマホ）：小さくして、鉛筆の列と反対のすみに寄せる。書く所を おおわない
    + '.mm .myb.sm.on{display:flex;align-items:center;gap:8px;left:8px;top:8px;transform:none;width:auto;max-width:min(250px,calc(100% - 76px));padding:5px 8px;border-width:3px;border-radius:12px;font-size:14px;line-height:1.35;text-align:left}.mm.tl .myb.sm.on{top:auto;bottom:8px}.mm.zl:not(.tl) .myb.sm.on{top:auto;bottom:70px}.mm .myb.sm svg{width:72px;flex:none;margin:0}.mm .myb.sm rt{font-size:8px}.mm .myb.sm.ok .t{font-size:18px}'
    + '.mm .myb .hd{animation:mybh 2.6s ease-in-out infinite}.mm .myb .pg{animation:mybp 2.6s ease-in-out infinite}@keyframes mybh{0%{transform:translateY(34px);opacity:0}14%,24%{transform:translateY(34px);opacity:1}66%,84%{transform:translateY(-36px);opacity:1}100%{transform:translateY(-36px);opacity:0}}@keyframes mybp{0%,24%{transform:none}66%,100%{transform:translateY(-70px)}}'
    + '.mm .myb .f1,.mm .myb .f2{transform-origin:138px 128px;animation:mybl 1.7s ease-in-out infinite alternate}.mm .myb .f2{animation-name:mybr}.mm .myb .bg{transform-origin:56px 76px;animation:mybz 1.7s ease-in-out infinite alternate}@keyframes mybl{0%,15%{transform:rotate(-9deg)}85%,100%{transform:rotate(-38deg)}}@keyframes mybr{0%,15%{transform:rotate(9deg)}85%,100%{transform:rotate(38deg)}}@keyframes mybz{0%,15%{transform:scale(.7)}85%,100%{transform:scale(1.7)}}'
    + '.mm.yd .kt .pt,.mm.yz .kt .pt{visibility:hidden}.mm.yd .mmz [data-m=d],.mm.yz .mmz [data-m=b],.mm.yz .mmz [data-m=s]{background:#ffd84d;animation:mybg .8s ease-in-out infinite alternate}@keyframes mybg{from{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 0 rgba(245,159,0,.9)}to{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 9px rgba(245,159,0,.35)}}'
    + '.mm .myb.st *{animation:none!important}.mm .myb.st .f1{transform:rotate(-26deg)}.mm .myb.st .f2{transform:rotate(26deg)}.mm.yst .mmz button{animation:none!important}';
  // H＝ui.js とのつなぎ（さそいと同じ物）、cur＝いまの問題のメモ、on＝いま見せている物（'d'・'z'）、low＝下の端のお知らせか、run＝番号（変わったら前の待ちは止まる）
  var H = null, el = null, box = null, cur = null, on = '', low = false, sm = false, left = [], run = 0, tm = 0;
  function rec() { var s = H.s(); return s.mg = s.mg || { n: 0, e: 0 }; }
  // 紙がとても低い時（横向きのスマホなど）は、見本が入らないので出さない
  function ready(M) { var c = root.Sasoi && Sasoi.now; return cur === M && M.o && box.parentNode.clientHeight > 200 && !el.classList.contains('see') && !(c && (c.demo || c.ask)); }
  function dress(e) { if (el === e) return; el = e; var c = document.createElement('style'); c.textContent = CSS; document.head.appendChild(c); box = document.createElement('div'); box.className = 'myb'; box.setAttribute('role', 'status'); el.querySelector('.mp').appendChild(box); }
  // 言葉の途中で行を分けない（空白で区切ったまとまりごと。_ は、分けない空白）
  function kana(t) { return t.split(' ').map(function (w) { return '<span>' + w.replace(/_/g, '&nbsp;') + '</span>'; }).join(' ').replace(/。<\/span> /g, '。</span><br>').replace(/([一-龥]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  function talk(t) { t = t.replace(/_/g, ' '); if (root.Yomi && Yomi.ok() && H.sound()) Yomi.say(t); }
  function glow(k) { el.classList.toggle('yd', k === 'd'); el.classList.toggle('yz', k === 'z'); el.classList.toggle('yst', !!H.still()); }
  function put(k) { on = k; sm = box.parentNode.clientHeight < 400; box.className = 'myb on' + (sm ? ' sm' : '') + (H.still() ? ' st' : ''); box.innerHTML = '<svg viewBox="0 0 200 150" aria-hidden="true">' + PIC[k] + '</svg><div class="t">' + kana(SAY[k]) + '</div>'; glow(k); talk(SAY[k]); rest(sm ? 6000 : low ? 8000 : 15000); }
  function rest(ms) { clearTimeout(tm); tm = setTimeout(end, ms); }   // さわらない子には、しばらく見せて消える
  function end() { clearTimeout(tm); run++; if (!on) return; on = ''; low = false; left = []; box.className = 'myb'; box.innerHTML = ''; glow(''); }
  function start(M) {                            // 問題の読み上げが終わるのを待ってから
    var me = ++run, n = 0; function go() { var c = root.Sasoi && Sasoi.now; if (me === run && cur === M && c && c.ask && !c.demo && !M.l.length && n++ < 60) return setTimeout(go, 250); if (me !== run || !ready(M) || M.l.length) return; if (Memo.busy() && n++ < 60) return setTimeout(go, 250); var g = rec(); left = plan(g, H.R()); if (!left.length) return; g.n++; H.save(); low = false; put(left.shift()); } go();
  }
  // 置き直すたびに呼ばれる。M が無ければ、問題が消えた
  function look(e, M) {
    if (!H || !H.s() || H.s().small) return; if (!M) { if (el) end(); cur = null; return; } dress(e);
    if (cur !== M) { end(); cur = M; M.yb = 0; } if (!M.o) { if (on) end(); return; } if (on && el.classList.contains('see')) return end();
    if (M.yb) return; M.yb = 1; var c = root.Sasoi && Sasoi.now; if (c && (c.demo || c.e || c.G && c.G.two) || M.l.length || !plan(rec(), H.R()).length) return;   // 手本や「丸や絵をかいて」のさそいが出た問題では、つづけて出さない（次に開いた時に）。2けた×2けたの4段のますは1画面に全部入るので、ますをかくして「下へ」とは言わない
    var me = ++run; setTimeout(function () { if (me === run) start(M); }, 700);
  }
  // 1本書き終えた：見せている物は消す。下の端まで書いたら、手が止まってから「下にも」
  function wrote() {
    if (!H || !cur) return; end(); var M = cur, me = run, g, k = el.querySelector('.kt'); if (M.yl || !el.classList.contains('ze') || k && k.querySelector('rect')) return;   // 筆算のマスが出ている時は、答えのマスが下の端なので、知らせない
    setTimeout(function () { if (me !== run || !ready(M) || !el.classList.contains('ze')) return; g = rec(); if (g.e >= H.R().low) return; g.e++; M.yl = 1; H.save(); low = true; put('d'); }, 1600);
  }
  function down() { if (low) end(); else if (!on) run++; else rest(15000); }   // 紙にさわった。下の端のお知らせは、すぐどく
  function fade(v) { if (on && !box.classList.contains('ok')) box.classList.toggle('lo', v); }   // 1本指で書いている間は、下の線が見えるように、ほぼ透明にする（書き終わると消える）
  function moved(a, b) {
    fade(false);
    if (!H || !cur || !H.s()) return; var k = did(a, b), g = rec(), M = cur; if (!k) return;
    if (!g[k]) { g[k] = 1; H.save(); } left = left.filter(function (x) { return x !== k; }); if (on !== k || low) { if (low) end(); return; }
    if (box.classList.contains('ok')) return; box.classList.add('ok'); box.querySelector('.t').textContent = '⭐ ' + SAY.ok; if (root.Sound) Sound.play('get'); talk(SAY.ok); clearTimeout(tm); var me = ++run;
    setTimeout(function () { if (me !== run) return; if (left.length && ready(M)) return put(left.shift()); end(); if (!M.l.length && Memo.now === M) Memo.home(); }, 1300);   // 終わったら、はじめの見え方にもどす
  }
  function miss() { fade(false); if (!on || low || box.classList.contains('ok')) return; box.querySelector('.t').innerHTML = kana(SAY.miss); talk(SAY.miss); rest(15000); }
  root.MemoYubi = { start: function (h) { H = h; }, look: look, wrote: wrote, down: down, fade: fade, moved: moved, miss: miss, get on() { return on; } };
})(typeof window === 'undefined' ? globalThis : window);
