// 点検用：設計図の おうちを、正しい場所を さわって作る（shots.js・resume.js から使う）
module.exports = async function (p) {
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { var m = window.Plan.make; window.Plan.make = function (a, b, c) { return (window.PLAN = m(a, b, c)); }; var h = window.Pixel.home; window.Pixel.home = function (a, b, c, d, v) { if (v && v.fix) window.VIEW = v; return h.apply(this, arguments); }; }); });
  var plan = async function () {
    var q = await p.evaluate(function () { var P = window.PLAN, l = P.cells; if (P.fix.length) for (var r = 1; r < 4; r++) { var x = Plan.rot(l, r); if (P.fix.every(function (f) { return x.some(function (c) { return c.join() === f.join(); }); })) { l = x; break; } } return l.filter(function (c) { return !P.fix.some(function (f) { return f.join() === c.join(); }); }).sort(function (a, b) { return a[2] - b[2]; }); });
    var top = 0; for (var i = 0; i < q.length; i++) { var at = await p.evaluate(function (a) { var c = document.querySelector('.plot'), v = window.VIEW, L = window.PLAN.fix.concat(a[0].slice(0, a[1])), r = c.getBoundingClientRect(), t = a[0][a[1]], b = [0, 0, 0]; for (var y = 8; y < c.clientHeight; y += 5) for (var x = 8; x < c.clientWidth; x += 5) { var k = Pixel.pickCol(c, L, x, y, v); if (k && k[0] === t[0] && k[1] === t[1] && document.elementFromPoint(r.left + 4 + x, r.top + 4 + y) === c) { b[0] += x; b[1] += y; b[2]++; b[3] = b[3] || [x, y]; } } var X = b[0] / b[2], Y = b[1] / b[2], k = Pixel.pickCol(c, L, X, Y, v), g = k && k[0] === t[0] && k[1] === t[1] && document.elementFromPoint(r.left + 4 + X, r.top + 4 + Y) === c ? [X, Y] : b[3]; return g ? [r.left + 4 + g[0], r.top + 4 + g[1]] : null; }, [q, i]); if (!at) { if (top) throw new Error('さわれない'); await p.click('#tp'); await p.waitForTimeout(900); top = 1; i--; continue; } await p.mouse.click(at[0], at[1]); await p.waitForTimeout(30); }
    if (top) { await p.click('#tp'); await p.waitForTimeout(900); }
  };
  return plan;
};
