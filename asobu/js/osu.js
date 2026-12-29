// 数字・かなの入力ボタンの押し方。「押したのに入らない」を防ぐ（本人 2026-12-29「14で押しても OK が出なかった」）。
// click だけだと、前の指を離す前に次を押した時・手のひらが触れている時・押したまま少しずれた時に、押した事にならない。
//   Osu.on(ボタンの並び, f(ボタン), ok)
//   ふつうのボタン … 触れた時に1回だけ f。前の指が残っていても入る
//   ok(ボタン) が true … 決定のように取り消せないボタン。離した時に f。24px までのずれは押した事にする。大きくずらして離せば、やめられる
//     さわった時に毎回たずねる。欄が2つの問題の「次」は false にして、さわった順に入るようにする。決定をさわったまま ほかのボタンをさわったら、その決定はやめる（入れ直した答えを送らない）
// 指でない押し方（パッド・キーボード・b.click()）は、今までどおり click で動く
(function (root) {
  'use strict';
  var OUT = 24, BOUNCE = 50, GHOST = 400, last = null;   // BOUNCE＝離れてすぐ同じボタンに触れ直した物は、1回の押しと見る（ミリ秒）
  // 離した所に後から届く click が、決定で替わった次の画面のボタンに当たらないようにする
  document.addEventListener('click', function (e) {
    if (!last || !e.isTrusted) return; var g = last; if (Date.now() - g.t > GHOST) { last = null; return; }
    if (Math.abs(e.clientX - g.x) < 30 && Math.abs(e.clientY - g.y) < 30) { last = null; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('pointerdown', function (e) { if (last && Math.abs(e.clientX - last.x) < 30 && Math.abs(e.clientY - last.y) < 30) last = null; }, true);   // 同じ所を新しく押した物は、残りの click ではない（ほかの所の指では、消さない）
  function on(list, f, ok) {
    var id = null, who = null;   // いま さわっている決定（この並びに1つだけ）
    [].slice.call(list).forEach(function (b) {
      var up = 0, seen = false; b.style.touchAction = 'none';
      b.addEventListener('pointerdown', function (e) {
        if (e.button) return; seen = true; if (b.disabled) return;
        if (ok && ok(b)) { if (id !== null) return; id = e.pointerId; who = b; try { b.setPointerCapture(id); } catch (x) {} return; }
        if (Date.now() - up < BOUNCE) return; id = null; f(b);
      });
      b.addEventListener('pointerup', function (e) {
        up = Date.now(); if (who !== b || e.pointerId !== id) return; id = null; var r = b.getBoundingClientRect();
        if (b.disabled || e.clientX < r.left - OUT || e.clientX > r.right + OUT || e.clientY < r.top - OUT || e.clientY > r.bottom + OUT) return;
        last = { t: up, x: e.clientX, y: e.clientY }; f(b);
      });
      b.addEventListener('pointercancel', function (e) { if (e.pointerId === id) id = null; });
      b.addEventListener('click', function (e) { if (e.isTrusted && seen && (e.detail || Date.now() - up < GHOST)) return; f(b); });   // 指の click は、触れた時・離した時に数え終わっている
    });
  }
  root.Osu = { on: on };
})(window);
