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
  // ---- 重い問題の次は、軽い1問（2026-12-30 本人OK） ---- 1問に K.sec 秒以上かかったら、次の1問だけ、今日の残りの中でいちばん軽い物を先に出す。順番を入れかえるだけで、問題の数も中身も変えない。軽い物が残っていなければ、いつもの順
  // 紙の問題の重さ（目安）。かけ算（×1けた）はくり上がり、たし算・ひき算はけた数とくり上がり・くり下がりで数える。読み・漢字・言葉は1。決められない物（文章題など）は null
  function omosa(q, a) {
    var t = String(q).replace(/《[^》]*》/g, ''), m = t.match(/^(?:筆算で?|計算)?\s*(\d+)\s*([＋−×÷])\s*(\d+)\s*(?:は？|＝\s*[□？]|を\s*(?:ひっ算|筆算))/), A, B, w = 0, c = 0, g, h, v, z;
    if (!m) return /\d/.test(String(a).replace(/《[^》]*》/g, '').normalize('NFKC')) || /[＋−×÷]/.test(t) ? null : 1; A = +m[1]; B = +m[3];
    if (m[2] === '×') { if (A < 10) { z = A; A = B; B = z; } if (B > 9) return null; for (; A; A = Math.floor(A / 10)) { g = A % 10; v = g * B + c; w += g ? 1 : 0.5; if (g > 5 && B > 5) w += 0.5; if (c) w += 0.5; if (c && (g * B) % 10 + c > 9) w += 1; c = Math.floor(v / 10); if (c) w += 1; } return w; }
    if (m[2] === '÷') return A < 100 && B < 10 ? 2 : null;
    for (; A || B || c; A = Math.floor(A / 10), B = Math.floor(B / 10)) { g = A % 10; h = B % 10; w += g && h ? 1 : 0.5; if (c) w += 0.5; if (!A && !B) break; c = m[2] === '＋' ? (g + h + c > 9 ? 1 : 0) : (g - h - c < 0 ? 1 : 0); w += c; } return w;
  }
  // 1問終わるごと。x＝[問い, 答え]。s.omo＝{ d 日, k 重かった問題, w その重さ }（次の1問が終わると消える）。途中でやめた物では変えない
  function omoi(s, r, x, day, K, g) { if (!K || r.quit) return; delete s.omo; if (x && K.g.indexOf(g) >= 0 && r.sec >= K.sec) s.omo = { d: day, k: r.k, w: omosa(x[0], x[1]) }; }
  // l の中でいちばん軽い1つを先頭にした並び。of(z)＝{ k, x:[問い, 答え] }、not＝動かさない問題（後回しにした物）
  function karui(s, l, day, K, of, not) {
    var o = s.omo, b = -1, top = 1e9; if (!K || !o || o.d !== day || l.length < 2) return l;
    l.forEach(function (z, i) { var y = of(z), w; if (!y || !y.x || y.k === o.k || y.k === not) return; w = omosa(y.x[0], y.x[1]); if (w == null || w > K.max || o.w != null && w > o.w - 1) return; if (w < top) { top = w; b = i; } });
    return b < 1 ? l : [l[b]].concat(l.slice(0, b), l.slice(b + 1));
  }
  var api = { log: log, on: on, rei: rei, tired: tired, omosa: omosa, omoi: omoi, karui: karui };
  // れいの画面。cmd＝問題の箱、z＝rei の返り値、KY＝ふりがなを付ける
  api.show = function (cmd, z, KY, bk) {   // bk＝「もどる」のボタン（HTML）。押すと false
    var ya = root.Yajirushi && Yajirushi.kaki ? Yajirushi.kaki(z) : '';   // 2けた×2けたは、書きこまれた筆算で見せる
    return new Promise(function (ok) {
      cmd.innerHTML = '<div class="hd"><span class="grow">れいを 見てみよう</span>' + (bk || '') + '</div><div class="qz' + (z.q.length > 16 ? ' lg' : '') + '">' + KY(z.q) + '</div>' + (ya || '<div class="qz" style="color:#ffd84d">' + KY(z.a) + '</div>') + (z.how && !ya ? '<div class="sub" style="color:#d9cff2">' + KY(z.how) + '</div>' : '') + '<button class="big" data-krn>つぎは 自分で</button>';
      cmd.querySelector('[data-krn]').addEventListener('click', function () { ok(); }); if (bk) cmd.querySelector('[data-z]').addEventListener('click', function () { ok(false); });
    });
  };
  if (typeof module !== 'undefined') module.exports = api; else root.Karuku = api;
})(typeof window === 'undefined' ? globalThis : window);
