// まとめて建てる：かべ・床・部屋の大きさを自分で決め、「何こ いる？」を先に考える。1回で当たると、ほかの問題と同じ数のブロックがもらえる。小学生（o.kami がある時）は、その代わりに 紙（宿題）の問題を1問解く。建てる時は、持っているブロックを使う
// 計算（形・数・選ぶ答え）は画面を知らない。画面は ui(o)。大きさの上限は学年（lv 0＝5・6さい、1〜4＝学年）で変わる
(function (root) {
  'use strict';
  var LIM = [{ a: 5, b: 2, k: ['kabe'] }, { a: 5, b: 4, k: ['kabe', 'yuka'] }, { lo: 2, a: 9, b: 9, k: ['kabe', 'yuka'] }, { lo: 2, a: 14, b: 9, k: ['kabe', 'yuka', 'heya'] }, { lo: 2, a: 16, b: 12, k: ['kabe', 'yuka', 'heya'] }], WALL = 4;   // WALL＝部屋のかべの高さの上限、lo＝よこ・たての下限（2年からは、画面の数字そのままが答えになる 1れつを 作らせない）
  function lim(lv) { return LIM[Math.max(0, Math.min(4, lv | 0))]; }
  function ring(a, b) { return a < 2 || b < 2 ? a * b : (a + b) * 2 - 4; }
  // s＝{ k, a: よこ, b: たて（かべは高さ・床と部屋は奥ゆき）, h: 部屋の高さ }
  function total(s) { return s.k === 'heya' ? ring(s.a, s.b) * s.h : s.a * s.b; }
  function name(s) { return s.k + Math.max(s.a, s.b) + 'x' + Math.min(s.a, s.b) + (s.k === 'heya' ? 'x' + s.h : ''); }
  // o＝まん中の手前のマス、r＝右の向き [x,z]、f＝奥の向き [x,z]
  function cells(s, o, r, f) {
    var l = [], i, j, y, m = Math.floor((s.a - 1) / 2), at = function (i, y, j) { l.push([o[0] + r[0] * (i - m) + f[0] * j, o[1] + y, o[2] + r[1] * (i - m) + f[1] * j]); };
    for (i = 0; i < s.a; i++) for (j = 0; j < s.b; j++) if (s.k === 'kabe') at(i, j, 0); else if (s.k === 'yuka') at(i, 0, j); else if (!i || !j || i === s.a - 1 || j === s.b - 1) for (y = 0; y < s.h; y++) at(i, y, j);
    return l;
  }
  // 選ぶ答え（1年まで）：正解と、ありそうな まちがい。小さい順
  function picks(s, rnd) {
    var n = total(s), l = [n], c = [s.a + s.b, n + 1, n - 1, n + s.a, n - s.a, n + 2, n - 2, n + 3, n - 3, n + 4].filter(function (x, i, a) { return x > 0 && x !== n && a.indexOf(x) === i; }), lo = c.filter(function (x) { return x < n; }), hi = c.filter(function (x) { return x > n; }), k = Math.min(lo.length, Math.floor(rnd() * 4));   // k＝正解より小さい答えの数（正解の場所を かたよらせない）
    while (l.length < 4) { var q = l.length <= k ? lo : hi; l.push(q.splice(Math.floor(rnd() * q.length), 1)[0]); } return l.sort(function (x, y) { return x - y; });
  }
  var X = { LIM: LIM, WALL: WALL, lim: lim, ring: ring, total: total, name: name, cells: cells, picks: picks };

  // ---- 画面。o＝{ el, F, I, lv, seen: 今日 もう当てた大きさの一覧, ask, snd, msg, say, axes() → [r, f], start(形, 今の所) → 入るマス, fits(cells), rest() → 残りの数, show(cells, ok), build(cells), miss(key), done(key, 1回目で正解か) → もらった数, kami() → 紙の問題を1問出して { ok, n: ふえた数 }・紙が無ければ null（小さい子は kami なし）, off() } ----
  X.ui = function (o) {
    var L = lim(o.lv), s = X.last && L.k.indexOf(X.last.k) >= 0 && X.last.a <= L.a && X.last.b <= L.b ? X.last : { k: 'kabe', a: o.lv ? 4 : 3, b: o.lv ? 3 : 1, h: 3 }, at = null, d = document.createElement('div'), F = o.F, ok = false, busy = false, T = { kabe: ['かべ', '高《たか》さ'], yuka: ['床《ゆか》', 'たて'], heya: ['部屋《へや》のかべ', 'たて'] }, now = []; X.last = s; at = o.start(s, null);
    var PIC = { kabe: '<path d="M3 6h18v12H3zM3 12h18M9 6v6M15 6v6M6 12v6M12 12v6M18 12v6" fill="none"/>', yuka: '<path d="M8 7h13l-5 10H3zM5.600 12h12.900M12.400 7l-5 10M16.700 7l-5 10" fill="none"/>', heya: '<path d="M7 5h14l-4 7H3zM3 12v7h14v-7M17 19l4-7V5" fill="none"/>' };
    d.className = 'tc-mt'; o.el.appendChild(d);
    function svg(k) { return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' + PIC[k] + '</svg>'; }
    var YA = { a: 'M3 12h18M7 7l-4 5 4 5M17 7l4 5-4 5', b: 'M12 3v18M7 7l5-4 5 4M7 17l5 4 5-4' }; YA.h = YA.b;   // 字が読めなくても分かる、向きの絵
    function step(k, n, v) { return '<div class="st"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="' + YA[k] + '"/></svg>' + F(n) + '</span><button data-s="' + k + '-" aria-label="へらす">−</button><b>' + v + '</b><button data-s="' + k + '+" aria-label="ふやす">＋</button></div>'; }
    function draw() {
      if (s.k === 'heya') { s.a = Math.max(3, s.a); s.b = Math.max(3, s.b); }
      d.innerHTML = (L.k.length > 1 ? '<div class="kd">' + L.k.map(function (k) { return '<button data-k="' + k + '" class="' + (k === s.k ? 'on' : '') + '">' + svg(k) + '<span>' + F(k === 'heya' ? '部屋《へや》' : T[k][0]) + '</span></button>'; }).join('') + '</div>' : '') + step('a', 'よこ', s.a) + step('b', T[s.k][1], s.b) + (s.k === 'heya' ? step('h', '高《たか》さ', s.h) : '') + '<div class="gx"><button data-x="no" aria-label="やめる">✕</button><button class="go" data-x="ok">' + F(o.kami ? '建《た》てる' : '何《なん》こ いる？') + '</button></div>';
      [].forEach.call(d.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { hit(b.dataset); }); }); put(true);
    }
    function put(find) {                                                         // find＝入らない時は、近くの空いている所へ動かす
      var q = o.axes(); now = cells(s, at, q[0], q[1]); ok = o.fits(now); if (!ok && find) { at = o.start(s, at); now = cells(s, at, q[0], q[1]); ok = o.fits(now); } o.show(now, ok); var g = d.querySelector('.go'); if (g) g.classList.toggle('ng', !ok); }
    function hit(v) {
      if (busy) return; o.snd('tap'); if (v.k) { s.k = v.k; o.say(T[v.k][0]); return draw(); } if (v.x === 'no') return S.close(); if (v.x === 'ok') return ok ? quiz() : o.msg('ここには 入《はい》らないよ。<br>空《あ》いている所《ところ》を さわって 動《うご》かそう。', 3000);
      var k = v.s[0], n = s[k] + (v.s[1] === '+' ? 1 : -1), hi = k === 'h' ? WALL : L[k], lo = k === 'h' ? 1 : s.k === 'heya' ? 3 : L.lo || 1; if (n < lo || n > hi) return; s[k] = n; draw();
    }
    async function quiz() {
      busy = true; var n = total(s), key = name(s), used = o.seen.indexOf(key) >= 0, first = true, t = 'よこ ' + s.a + '、' + T[s.k][1] + ' ' + s.b + (s.k === 'heya' ? '、高《たか》さ ' + s.h : '') + 'の ' + T[s.k][0] + '。<br>', a, z;
      if (o.kami) { z = await o.kami(); if (S.dead) return; if (z) return build(n, z.ok, z.n); }   // 紙の問題は 1問で1つ建つ。合っていなくても 建てられる（ふえないだけ）
      for (;;) {
        a = o.lv < 2 ? await o.pick((first ? '' : 'おしい！ もう一度《いちど》、ゆっくり 数《かぞ》えよう。<br>') + (o.lv ? t : '') + 'ブロックは、何《なん》こ いるかな？', picks(s, Math.random), figure(first && o.lv > 0)) : await o.type((first ? '' : '図《ず》を 見《み》て、もう一度《いちど》。<br>') + t + 'ブロックは、全部《ぜんぶ》で 何《なん》こ いる？', figure(first)); if (S.dead) return; if (a == null) { busy = false; return; }
        if (a === n) break; if (first && !used) { o.seen.push(key); o.miss(key); } first = false;   // まちがえた大きさは、今日は もらえない（図を見てから やめて、はじめから答えても同じ）
        o.snd('guard');
      }
      a = o.done(key, first) || 0; if (!used && first) o.seen.push(key); return build(n, 1, a);
    }
    // 問いの後。ok＝合っていた、gain＝もらった数
    async function build(n, ok, gain) {
      var r = o.rest(), top = ok ? '正解《せいかい》！' + (gain ? ' ごほうびに ブロック ' + gain + 'こ！' : '') + '<br>' : '', l = now, a;
      if (r < n) {                                                               // 足りない：行き止まりにしない。ある分だけ、下の段から建てられる
        o.snd('get'); if (!r) { busy = false; return o.msg(top + (top ? 'でも、' : '') + 'ブロックが あと ' + n + 'こ いるよ。<br>問題《もんだい》を 解《と》くと ふえるよ。', 5000); }
        a = await o.ask(top + '全部《ぜんぶ》 建《た》てるには、あと ' + (n - r) + 'こ いるよ。', [['many', r + 'こだけ 建《た》てる'], ['l', '大《おお》きさを 変《か》える']]); if (S.dead) return; if (a) { busy = false; return; } l = now.slice().sort(function (x, y) { return x[1] - y[1]; }).slice(0, r);
      }
      o.build(l); busy = false; S.close(); o.msg((l === now ? top : '') + 'ブロックを ' + l.length + 'こ 使《つか》って、' + (l === now ? 'いっぺんに 建《た》ったよ！' : '建《た》てたよ。<br>続《つづ》きは、ブロックが ふえたら 置《お》こう。'), 4500);
    }
    // 考える時の図。only＝外の形と長さだけ（数えて答えを出せないように）
    function figure(only) {
      var f = document.createElement('div'), r = s.k === 'heya', i, h = ''; f.className = 'tc-mf'; if (only) { f.innerHTML = '<div class="bx' + (r ? ' r' : '') + '" style="width:' + Math.round(40 + s.a * 9) + 'px;height:' + Math.round(26 + s.b * 9) + 'px"></div><b class="b">' + s.b + '</b><b class="a">' + s.a + '</b>' + (r ? '<em>' + F('高《たか》さ ' + s.h + ' だん') + '</em>' : ''); return f; }
      for (i = 0; i < s.a * s.b; i++) { var x = i % s.a, y = Math.floor(i / s.a), o1 = r && x && y && x < s.a - 1 && y < s.b - 1; h += '<i class="' + (o1 ? 'no' : (o.lv < 2 ? '' : y % 2 ? 'v' : '')) + '"></i>'; } f.innerHTML = '<div class="gr" style="grid-template-columns:repeat(' + s.a + ',1fr);--w:' + (o.lv < 2 ? 40 : Math.min(26, Math.floor(230 / s.a), Math.floor(150 / s.b))) + 'px">' + h + '</div>' + (o.lv > 1 ? '<em>' + F(r ? '1だんは ' + ring(s.a, s.b) + 'こ。それが ' + s.h + 'だん' : s.a + 'こずつが ' + s.b + 'れつ') + '</em>' : ''); return f;
    }
    var S = { dead: false, tap: function (c) { if (busy) return; at = c; put(); o.snd('tap'); }, turn: function () { if (!busy) put(); }, close: function () { if (S.dead) return; S.dead = true; d.remove(); o.show(null); o.off(); }, get cells() { return now; }, get ok() { return ok; }, get s() { return s; } }; draw(); return S;
  };
  root.TochiMatome = X; if (typeof module !== 'undefined' && module.exports) module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
