// 点検用：見本どおりの おうちを、正しい場所を さわって作る（shots.js・resume.js・build_look.js から使う）。途中まで置いてある家は、続きから
module.exports = async function (p) {
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { ['make', 'fit'].forEach(function (k) { var m = window.Plan[k]; window.Plan[k] = function () { return (window.PLAN = m.apply(this, arguments)); }; }); var h = window.Pixel.home; window.Pixel.home = function (a, b, c, d, v) { if (a.classList.contains('plot')) { window.VIEW = v; window.CELLS = b; } else if (a.parentNode && a.parentNode.className === 'smp') window.SMP = v; return h.apply(this, arguments); }; }); });
  return async function (max) {
    var top = 0; for (var i = 0; i < (max || 99); i++) {
      var at = await p.evaluate(function () { var c = document.querySelector('.plot'), v = window.VIEW, L = window.CELLS, r = c.getBoundingClientRect(), t = Plan.next(window.PLAN, L), b = [0, 0, 0]; if (!t) return 'end'; for (var y = 8; y < c.clientHeight; y += 5) for (var x = 8; x < c.clientWidth; x += 5) { var k = Pixel.pickCol(c, L, x, y, v); if (k && k[0] === t[0] && k[1] === t[1] && document.elementFromPoint(r.left + 4 + x, r.top + 4 + y) === c) { b[0] += x; b[1] += y; b[2]++; b[3] = b[3] || [x, y]; } } var X = b[0] / b[2], Y = b[1] / b[2], k = Pixel.pickCol(c, L, X, Y, v), g = k && k[0] === t[0] && k[1] === t[1] && document.elementFromPoint(r.left + 4 + X, r.top + 4 + Y) === c ? [X, Y] : b[3]; return g ? [r.left + 4 + g[0], r.top + 4 + g[1]] : null; });
      if (at === 'end') break; if (!at) { if (top) throw new Error('さわれない'); await p.click('#tp'); await p.waitForTimeout(900); top = 1; i--; continue; } await p.mouse.click(at[0], at[1]); await p.waitForTimeout(30);
    }
    if (top) { await p.click('#tp'); await p.waitForTimeout(900); }
  };
};
