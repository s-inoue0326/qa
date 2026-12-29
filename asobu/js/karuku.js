// 手前で軽くする（2026-12-28）。紙の問題で続けて外れた時は、次の問題の前に「れい」を1つ見せる。仲間が2回かばった戦いでは、敵が少し弱る
// ・ボタンも知らせも出さず、自動で動く。読まずに押したまちがい（hasty）は数えない（わざと外して楽をする道を作らない）
// ・ゲームが用意した算数は、core.js の nextForm（途中を空欄にした考え方）がもう受け持っているので、ここでは紙の問題だけ
// ・れいは、いまの問題と別の数か、もう自分で解けた問題だけ。今の問題の答えは見せない。数は rules.json の karuku。記録は s.karu
(function (root) {
  'use strict';
  function of(s, day) { return s.karu && s.karu.d === day ? s.karu : (s.karu = { d: day, m: 0, g: 0, n: 0, on: 0 }); }
  // 紙の問題が1つ終わるごと。r = { right, hasty, quit }
  function log(s, r, day, K) {
    if (!K || r.quit) return; var o = of(s, day);
    if (r.right) { o.m = 0; if (o.on && ++o.g >= K.back) o.on = 0; return; }
    if (r.hasty) return; o.g = 0; if (o.on) return; if (++o.m >= K.miss) { o.m = 0; if (o.n < K.day) { o.n++; o.on = 1; } }
  }
  function on(s, day) { return !!(s.karu && s.karu.d === day && s.karu.on); }
  // れい。packs＝紙の一覧、x＝いまの問題、due(p, i)＝今日まだ解く問題か → { q, a, how } か null
  function rei(s, packs, x, P, rand, due) {
    var a = String(x.k).split(':'), p = packs.filter(function (z) { return z.id === a[0]; })[0], S = s.pack && s.pack.st[a[0]] || {}, i, l = [], y, hint; if (!p) return null;
    hint = (p.q[+a[1]] || [])[4] || ''; if (/[0-9０-９]/.test(hint) || hint.indexOf(x.a) >= 0) hint = '';   // 元の問題の考え方は、数字が入っていない時だけ添える（今の答えを見せない）
    for (i = 0; i < 8; i++) { y = P.like(p, +a[1], rand); if (!y) break; if (y.q !== x.q && y.a !== x.a) return { q: y.q, a: y.a, how: hint }; }
    p.q.forEach(function (z, j) { if (z && j !== +a[1] && S[j] && S[j].r > 0 && !due(p, j)) l.push(j); }); if (!l.length) return null;
    l.sort(function (b, c) { return Math.abs(b - a[1]) - Math.abs(c - a[1]); }); y = P.make(p, l[0], rand); return y && y.q !== x.q && y.a !== x.a ? { q: y.q, a: y.a, how: y.see.lines[0] || '' } : null;   // いちばん近い番号＝似た問題
  }
  // 敵が弱るか（かばった回数 saved）。弱る時は true で、1日の回数に数える
  function tired(s, B, day, K) { if (!K || B.tired || B.lamp || B.over || (B.saved || 0) < K.saved) return false; var o = of(s, day); if (o.n >= K.day) return false; o.n++; B.tired = 1; B.enemy.hp = Math.max(1, Math.ceil(B.enemy.hp * K.foe)); return true; }
  var api = { log: log, on: on, rei: rei, tired: tired };
  // れいの画面。cmd＝問題の箱、z＝rei の返り値、KY＝ふりがなを付ける
  api.show = function (cmd, z, KY, bk) {   // bk＝「もどる」のボタン（HTML）。押すと false
    return new Promise(function (ok) {
      cmd.innerHTML = '<div class="hd"><span class="grow">れいを 見てみよう</span>' + (bk || '') + '</div><div class="qz' + (z.q.length > 16 ? ' lg' : '') + '">' + KY(z.q) + '</div><div class="qz" style="color:#ffd84d">' + KY(z.a) + '</div>' + (z.how ? '<div class="sub" style="color:#d9cff2">' + KY(z.how) + '</div>' : '') + '<button class="big" data-krn>つぎは 自分で</button>';
      cmd.querySelector('[data-krn]').addEventListener('click', function () { ok(); }); if (bk) cmd.querySelector('[data-z]').addEventListener('click', function () { ok(false); });
    });
  };
  if (typeof module !== 'undefined') module.exports = api; else root.Karuku = api;
})(typeof window === 'undefined' ? globalThis : window);
