// 数字・かなの入力ボタンの押し方。「押したのに入らない」を防ぐ（本人 2026-12-29「14で押しても OK が出なかった」）。
// click だけだと、前の指を離す前に次を押した時・手のひらが触れている時・押したまま少しずれた時に、押した事にならない。
//   Osu.on(ボタンの並び, f(ボタン), ok)
//   ふつうのボタン … 触れた時に1回だけ f。前の指が残っていても入る
//   ok(ボタン) が true … 決定のように取り消せないボタン。離した時に f。24px までのずれは押した事にする。大きくずらして離せば、やめられる
//     さわった時に毎回たずねる。欄が2つの問題の「次」は false にして、さわった順に入るようにする。決定をさわったまま ほかのボタンをさわったら、その決定はやめる（入れ直した答えを送らない）
// 指でない押し方（パッド・キーボード・b.click()）は、今までどおり click で動く
(function (root) {
  'use strict';
  // すき間：ボタンとボタンの間にさわった時、iPad は近くのボタンへ click を寄せる（12-30「0と書いたのに6」）。どちらを押したかったか分からないので入れず、「もう1回」と出して、近くのボタンをゆらす
  var tch = null, tl = [];   // いちばん新しい指と、この3秒の指。hit＝実際にさわっていた物
  function inn(b, e) { var r = b.getBoundingClientRect(); return e.clientX >= r.left - 1 && e.clientX <= r.right + 1 && e.clientY >= r.top - 1 && e.clientY <= r.bottom + 1; }
  function near(b, e) { var r = b.getBoundingClientRect(), x = Math.max(r.left - e.clientX, 0, e.clientX - r.right), y = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom); return Math.sqrt(x * x + y * y); }
  function miss(box, e) {
    if (tch && tch.said) return; if (tch) tch.said = true; if (!box) return;
    [].filter.call(box.querySelectorAll('button'), function (b) { return !b.disabled && b.offsetParent && near(b, e) < 12; }).forEach(function (b) { if (b.animate) b.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 130, iterations: 2 }); });
    var old = document.querySelector('.osu-m'), d = document.createElement('div'); if (old) old.remove(); d.className = 'osu-m'; d.setAttribute('role', 'status'); d.textContent = 'もう1回 おしてね';
    d.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;white-space:nowrap;padding:4px 12px;border-radius:12px;background:#fff;color:#2b2440;border:3px solid #ff8a1f;font-weight:800;font-size:18px;transform:translate(-50%,-100%)'; d.style.left = Math.max(90, Math.min(innerWidth - 90, e.clientX)) + 'px'; d.style.top = Math.max(44, e.clientY - 34) + 'px';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1100);
  }
  document.addEventListener('pointerdown', function (e) { tch = e.pointerType === 'touch' ? { t: Date.now(), hit: e.target, x: e.clientX, y: e.clientY, said: false } : null; tl = tch ? tl.filter(function (o) { return tch.t - o.t < 3000; }).concat(tch) : []; }, true);
  // この click は、ボタン b にさわっていない指の物か。手のひらが後から触れても、どれか1本が b にさわっていれば本物
  function pulled(b) { return !!tch && Date.now() - tch.t < 1500 && !tl.some(function (o) { return b.contains(o.hit) && inn(b, { clientX: o.x, clientY: o.y }); }); }
  // 選ぶ札（.g4）も同じ。さわっていない札へ寄せられた click は入れない
  document.addEventListener('click', function (e) {
    if (!e.isTrusted || !tch) return; var b = e.target.closest && e.target.closest('.g4>button'); if (!b || !pulled(b)) return;
    e.preventDefault(); e.stopPropagation(); miss(b.parentNode, { clientX: tch.x, clientY: tch.y });
  }, true);
  var OUT = 24, BOUNCE = 50, GHOST = 400, last = null;   // BOUNCE＝離れてすぐ同じボタンに触れ直した物は、1回の押しと見る（ミリ秒）
  // 離した所に後から届く click が、決定で替わった次の画面のボタンに当たらないようにする
  document.addEventListener('click', function (e) {
    if (!last || !e.isTrusted) return; var g = last; if (Date.now() - g.t > GHOST) { last = null; return; }
    if (Math.abs(e.clientX - g.x) < 30 && Math.abs(e.clientY - g.y) < 30) { last = null; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('pointerdown', function (e) { if (last && Math.abs(e.clientX - last.x) < 30 && Math.abs(e.clientY - last.y) < 30) last = null; }, true);   // 同じ所を新しく押した物は、残りの click ではない（ほかの所の指では、消さない）
  function on(list, f, ok) {
    var P = []; [].forEach.call(list, function (b) { if (P.indexOf(b.parentNode) < 0) P.push(b.parentNode); });
    P.forEach(function (p) { p.addEventListener('pointerdown', function (e) { if (e.target === p && e.pointerType === 'touch') { if ([].some.call(list, function (b) { return !b.disabled && near(b, e) < 12; })) miss(p, e); } }); });
    var id = null, who = null;   // いま さわっている決定（この並びに1つだけ）
    [].slice.call(list).forEach(function (b) {
      var up = 0, seen = false; b.style.touchAction = 'none';
      b.addEventListener('pointerdown', function (e) {
        if (e.button) return; seen = true; if (b.disabled) return; if (e.pointerType === 'touch' && !inn(b, e)) return miss(b.parentNode, e);
        if (ok && ok(b)) { if (id !== null) return; id = e.pointerId; who = b; try { b.setPointerCapture(id); } catch (x) {} return; }
        if (Date.now() - up < BOUNCE) return; id = null; f(b);
      });
      b.addEventListener('pointerup', function (e) {
        up = Date.now(); if (who !== b || e.pointerId !== id) return; id = null; var r = b.getBoundingClientRect();
        if (b.disabled || e.clientX < r.left - OUT || e.clientX > r.right + OUT || e.clientY < r.top - OUT || e.clientY > r.bottom + OUT) return;
        last = { t: up, x: e.clientX, y: e.clientY }; f(b);
      });
      b.addEventListener('pointercancel', function (e) { if (e.pointerId === id) id = null; });
      b.addEventListener('click', function (e) { if (e.isTrusted && seen && (e.detail || Date.now() - up < GHOST)) return; if (e.isTrusted && e.detail && pulled(b)) return miss(b.parentNode, { clientX: tch.x, clientY: tch.y }); f(b); });   // 指の click は、触れた時・離した時に数え終わっている
    });
  }
  root.Osu = { on: on };
})(window);
