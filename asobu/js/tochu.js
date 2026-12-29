// 遊ぶ前の問題の「途中」を残す（本人の依頼 2026-12-28「問題を解いている最中に間違えて戻るを押しちゃうと、またゼロからになっちゃう」）。どの遊びの前の問題も、ここを使う
//   Tochu.get(k)     … 今日の途中 { n: 解けた数, q: 今の問題, w: 1＝その問題を一度まちがえた後 }。無い・日が変わった なら null
//   Tochu.put(k, v)  … その場で残す（問題を出した時・解けた時・まちがえた時）。v は JSON にできる物だけ。k＝'mini' ミニゲームの前・'race' レースの前・'zai' 家の材料集め・'memo' 計算メモ
//   Tochu.del(k)     … そろって始まったら消す
//   Tochu.kiku(still)… 「もどる？ つづきは のこるよ」と聞く。もどるなら true（Promise）。押しまちがいの多くは ここで止まる
// 決まり：お子さんごと・この端末の中だけ（localStorage。すぐ書くので、画面が落ちても残る）。日が変わったら使わない。w の問題は、つづきで合っても「1回目で正解」に数えない（もどって やり直す抜け道をふさぐ）
(function (root) {
  'use strict';
  var KEY = 'tochu', mem = {}, open = null;
  function me() { try { return root.GameSave && GameSave.id && GameSave.id() || ''; } catch (e) { return ''; } }
  function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function all() { var v = null; try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return v && typeof v === 'object' ? v : mem; }
  function keep(a) { mem = a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function get(k) { var x = all()[me() + '|' + k]; return x && x.d === day() ? x.v : null; }
  function put(k, v) { var a = all(), t = day(); Object.keys(a).forEach(function (i) { if (!a[i] || a[i].d !== t) delete a[i]; }); a[me() + '|' + k] = { d: t, v: JSON.parse(JSON.stringify(v)) }; keep(a); }
  function del(k) { var a = all(); delete a[me() + '|' + k]; keep(a); }
  var CSS = '.tcq{position:fixed;inset:0;z-index:96;display:grid;place-items:center;padding:16px;background:rgba(20,14,40,.6);color:#2b2340;font:700 20px/1.6 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;touch-action:manipulation}.tcq>div{width:100%;max-width:440px;box-sizing:border-box;padding:20px 18px;text-align:center;background:#fff8e6;border:4px solid #4a3a2a;border-radius:18px;box-shadow:0 8px 0 rgba(43,28,12,.35)}.tcq b{display:block;font-size:28px;line-height:1.3}.tcq p{margin:6px 0 16px}'
    + '.tcq span{display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap}.tcq button{font:inherit;color:#12406b;background:#d7ecff;border:3px solid #12406b;border-radius:12px;min-height:52px;padding:4px 18px;box-shadow:0 4px 0 rgba(43,28,12,.5)}.tcq button.go{flex:1;min-width:170px;min-height:66px;font-size:26px;color:#fff;background:#ff8a1f;border-color:#7a3600;text-shadow:0 2px 0 #b85400}';
  function kiku() {
    if (open) return open; if (!document.getElementById('tcq-css')) { var s = document.createElement('style'); s.id = 'tcq-css'; s.textContent = CSS; document.head.appendChild(s); }
    var o = document.createElement('div'); o.className = 'tcq noruby novb'; o.setAttribute('role', 'dialog'); o.innerHTML = '<div><b>もどる？</b><p>つづきは のこるよ。</p><span><button data-tb>もどる</button><button class="go" data-tg>つづける</button></span></div>'; document.body.appendChild(o);
    if (root.Yomi && Yomi.ok() && Yomi.auto) Yomi.say('もどる？ つづきは のこるよ。');
    return open = new Promise(function (ok) {
      function end(v) { root.removeEventListener('keydown', key, true); open = null; o.remove(); ok(v); }
      function key(e) { if (e.key !== 'Enter' && e.key !== 'Escape' && !/^[0-9.]$|^Backspace$/.test(e.key)) return; e.stopPropagation(); e.preventDefault(); if (e.key === 'Enter' || e.key === 'Escape') end(false); }   // うしろの問題へ 字が入らないように
      root.addEventListener('keydown', key, true); o.querySelector('[data-tb]').onclick = function () { end(true); }; o.querySelector('[data-tg]').onclick = function () { end(false); };
    });
  }
  // 問題の箱 o の中の、もどるボタン（sel）を押した時に、先に聞く
  function mamoru(o, sel) { var pass = false; o.addEventListener('click', function (e) { var b = e.target.closest(sel); if (!b || pass) return; e.stopPropagation(); e.preventDefault(); kiku().then(function (y) { if (!y || !b.isConnected) return; pass = true; b.click(); pass = false; }); }, true); }
  root.Tochu = { get: get, put: put, del: del, kiku: kiku, mamoru: mamoru };
})(window);
