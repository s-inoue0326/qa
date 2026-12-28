// まとめて建てる：かべ・床・部屋の大きさを自分で決めると、持っているブロックで いっぺんに建つ。建てる時に問題は出さない（本人 12-28）。足りない時は、問題を解いて集める（tochi.js の gather）か、ある分だけ建てる
// 計算（形・数）は画面を知らない。画面は ui(o)。大きさの上限は学年（lv 0＝5・6さい、1〜4＝学年）で変わる
(function (root) {
  'use strict';
  var LIM = [{ a: 5, b: 2, k: ['kabe'] }, { a: 5, b: 4, k: ['kabe', 'yuka'] }, { lo: 2, a: 9, b: 9, k: ['kabe', 'yuka'] }, { lo: 2, a: 14, b: 9, k: ['kabe', 'yuka', 'heya'] }, { lo: 2, a: 16, b: 12, k: ['kabe', 'yuka', 'heya'] }], WALL = 4;   // WALL＝部屋のかべの高さの上限、lo＝よこ・たての下限（2年からは、画面の数字そのままが答えになる 1れつを 作らせない）
  function lim(lv) { return LIM[Math.max(0, Math.min(4, lv | 0))]; }
  function ring(a, b) { return a < 2 || b < 2 ? a * b : (a + b) * 2 - 4; }
  // s＝{ k, a: よこ, b: たて（かべは高さ・床と部屋は奥ゆき）, h: 部屋の高さ }
  function total(s) { return s.k === 'heya' ? ring(s.a, s.b) * s.h : s.a * s.b; }
  // o＝まん中の手前のマス、r＝右の向き [x,z]、f＝奥の向き [x,z]
  function cells(s, o, r, f) {
    var l = [], i, j, y, m = Math.floor((s.a - 1) / 2), at = function (i, y, j) { l.push([o[0] + r[0] * (i - m) + f[0] * j, o[1] + y, o[2] + r[1] * (i - m) + f[1] * j]); };
    for (i = 0; i < s.a; i++) for (j = 0; j < s.b; j++) if (s.k === 'kabe') at(i, j, 0); else if (s.k === 'yuka') at(i, 0, j); else if (!i || !j || i === s.a - 1 || j === s.b - 1) for (y = 0; y < s.h; y++) at(i, y, j);
    return l;
  }
  var X = { LIM: LIM, WALL: WALL, lim: lim, ring: ring, total: total, cells: cells };

  // ---- 画面。o＝{ el, F, I, lv, ask, snd, msg, say, axes() → [r, f], start(形, 今の所) → 入るマス, fits(cells), rest() → 残りの数, show(cells, ok), build(cells), gather() → 材料を集める（終わるまで待つ）, off() } ----
  X.ui = function (o) {
    var L = lim(o.lv), s = X.last && L.k.indexOf(X.last.k) >= 0 && X.last.a <= L.a && X.last.b <= L.b ? X.last : { k: 'kabe', a: o.lv ? 4 : 3, b: o.lv ? 3 : 1, h: 3 }, at = null, d = document.createElement('div'), F = o.F, ok = false, busy = false, T = { kabe: ['かべ', '高《たか》さ'], yuka: ['床《ゆか》', 'たて'], heya: ['部屋《へや》のかべ', 'たて'] }, now = []; X.last = s; at = o.start(s, null);
    var PIC = { kabe: '<path d="M3 6h18v12H3zM3 12h18M9 6v6M15 6v6M6 12v6M12 12v6M18 12v6" fill="none"/>', yuka: '<path d="M8 7h13l-5 10H3zM5.600 12h12.900M12.400 7l-5 10M16.700 7l-5 10" fill="none"/>', heya: '<path d="M7 5h14l-4 7H3zM3 12v7h14v-7M17 19l4-7V5" fill="none"/>' };
    d.className = 'tc-mt'; o.el.appendChild(d);
    function svg(k) { return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' + PIC[k] + '</svg>'; }
    var YA = { a: 'M3 12h18M7 7l-4 5 4 5M17 7l4 5-4 5', b: 'M12 3v18M7 7l5-4 5 4M7 17l5 4 5-4' }; YA.h = YA.b;   // 字が読めなくても分かる、向きの絵
    function step(k, n, v) { return '<div class="st"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="' + YA[k] + '"/></svg>' + F(n) + '</span><button data-s="' + k + '-" aria-label="へらす">−</button><b>' + v + '</b><button data-s="' + k + '+" aria-label="ふやす">＋</button></div>'; }
    function draw() {
      if (s.k === 'heya') { s.a = Math.max(3, s.a); s.b = Math.max(3, s.b); }
      d.innerHTML = (L.k.length > 1 ? '<div class="kd">' + L.k.map(function (k) { return '<button data-k="' + k + '" class="' + (k === s.k ? 'on' : '') + '">' + svg(k) + '<span>' + F(k === 'heya' ? '部屋《へや》' : T[k][0]) + '</span></button>'; }).join('') + '</div>' : '') + step('a', 'よこ', s.a) + step('b', T[s.k][1], s.b) + (s.k === 'heya' ? step('h', '高《たか》さ', s.h) : '') + '<div class="gx"><button data-x="no" aria-label="やめる">✕</button><button class="go" data-x="ok">' + o.I.many + F('建《た》てる') + '</button></div>';
      [].forEach.call(d.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { hit(b.dataset); }); }); put(true);
    }
    function put(find) {                                                         // find＝入らない時は、近くの空いている所へ動かす
      var q = o.axes(); now = cells(s, at, q[0], q[1]); ok = o.fits(now); if (!ok && find) { at = o.start(s, at); now = cells(s, at, q[0], q[1]); ok = o.fits(now); } o.show(now, ok); var g = d.querySelector('.go'); if (g) g.classList.toggle('ng', !ok); }
    function hit(v) {
      if (busy) return; o.snd('tap'); if (v.k) { s.k = v.k; o.say(T[v.k][0]); return draw(); } if (v.x === 'no') return S.close(); if (v.x === 'ok') return ok ? build() : o.msg('ここには 入《はい》らないよ。<br>空《あ》いている所《ところ》を さわって 動《うご》かそう。', 3000);
      var k = v.s[0], n = s[k] + (v.s[1] === '+' ? 1 : -1), hi = k === 'h' ? WALL : L[k], lo = k === 'h' ? 1 : s.k === 'heya' ? 3 : L.lo || 1; if (n < lo || n > hi) return; s[k] = n; draw();
    }
    async function build() {
      var n = now.length, r = o.rest(), l = now, a; busy = true;
      if (r < n) {                                                               // 足りない：行き止まりにしない。集めるか、ある分だけ 下の段から建てる
        a = await o.ask((r ? 'ブロックが あと ' + (n - r) + 'こ いるよ。' : 'ブロックが 無《な》くなったよ。') + '<br>問題《もんだい》を 1つ 解《と》くと、ふえるよ。', [['atsu', '集《あつ》める']].concat(r ? [['many', r + 'こだけ 建《た》てる']] : [], [['l', 'もどる']])); if (S.dead) return;
        if (!a) { try { await o.gather(); } finally { busy = false; } return; } if (a !== 1 || !r) { busy = false; return; } l = now.slice().sort(function (x, y) { return x[1] - y[1]; }).slice(0, r);
      }
      o.build(l); busy = false; S.close(); o.msg('ブロックを ' + l.length + 'こ 使《つか》って、' + (l === now ? 'いっぺんに 建《た》ったよ！' : '建《た》てたよ。<br>続《つづ》きは、ブロックが ふえたら 置《お》こう。'), 4500);
    }
    var S = { dead: false, tap: function (c) { if (busy) return; at = c; put(); o.snd('tap'); }, turn: function () { if (!busy) put(); }, close: function () { if (S.dead) return; S.dead = true; d.remove(); o.show(null); o.off(); }, get cells() { return now; }, get ok() { return ok; }, get s() { return s; } }; draw(); return S;
  };
  root.TochiMatome = X; if (typeof module !== 'undefined' && module.exports) module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
