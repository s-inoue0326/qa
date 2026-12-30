// 問題の箱のボタンが、本当に さわれるか。上に ほかの物が（透明でも）重なっていないか。箱の中の全部のボタンの真ん中と四すみ寄りを調べる（12-30「おしい！」の帯が、ヒントのボタンを さわれなくしていた）
module.exports = function (p, box) {
  return p.evaluate(function (box) {
    var c = document.querySelector(box), B = [], hd = c.querySelectorAll('.hd button'), q = c.querySelector('.qn');
    if (document.querySelector('.hbx,.kzo')) return B;
    [].forEach.call(c.querySelectorAll('button'), function (b) {
      var r = b.getBoundingClientRect(); if (!r.width || b.disabled || getComputedStyle(b).visibility === 'hidden') return;
      [[.5, .5], [.15, .5], [.85, .5], [.5, .2], [.5, .8]].forEach(function (k) { var e = document.elementFromPoint(r.left + r.width * k[0], r.top + r.height * k[1]); if (!e || !b.contains(e)) B.push('さわれない ' + b.textContent.slice(0, 8) + ' ← ' + (e ? e.className || e.tagName : 'なし')); });
    });
    if (q && getComputedStyle(q).display !== 'none') { var g = document.createRange(); g.selectNodeContents(q); [].forEach.call(g.getClientRects(), function (s) { [].forEach.call(hd, function (b) { var r = b.getBoundingClientRect(); if (r.width && Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2) B.push('一言が ボタンに重なる ' + b.textContent.slice(0, 8)); }); }); }
    return B.filter(function (x, i) { return B.indexOf(x) === i; });
  }, box);
};
