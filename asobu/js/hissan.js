// 数字ボタンで答える時の筆算。どのますからでも入れられ、上の赤い点線のますは仮のメモ（採点しない）。手書きの紙を開かずに、さっと計算できる
// 本人 2026-12-29「10の位から入力するのはハードルが高すぎます。自分で選択できるように」「上に点々のマスを表示させて仮のメモができるように。その時は赤の字に」
//   Hissan.of(問題の文) → { op, a, b } か null（式がそのまま出ている2けた以上の ＋ − × だけ。文章題では、何算かを教えてしまうので出さない）
//   Hissan.on(箱, p, 前の中身, 変わった時) → { press(k), value(), used(), v }
(function (root) {
  'use strict';
  function len(n) { return String(n).length; }
  function of(t) { var p = root.Sasoi && Sasoi.lit(t); if (!p || p.op === '÷' || p.op === '−' && p.b > p.a) return null; p = Sasoi.norm(p); return Math.max(p.a, p.b) < 10 || Math.min(p.a, p.b) < 1 || p.op === '×' && p.b > 9 ? null : p; }
  function html(p) {
    var n = Math.max(len(p.a), len(p.b)) + 1, up = 0, h = '', i, r; for (i = 0; i < n; i++) up = Math.max(up, Sasoi.ups(p, i));
    function row(c, f) { for (var j = n - 1; j >= 0; j--) h += f(j) || '<i class="' + c + '"></i>'; }
    for (r = up - 1; r >= 0; r--) row('m' + (r ? ' m1' : ''), function (j) { return j === n - 1 && !r ? '<span class="m ml">メモ</span>' : Sasoi.ups(p, j) > r ? '<button class="m' + (r ? ' m1' : '') + '" data-hs="m' + r + j + '" aria-label="メモのます"></button>' : ''; });
    [p.a, p.b].forEach(function (v, k) { var t = String(v).split('').reverse(); row('o', function (j) { return k && j === n - 1 ? '<span class="o">' + p.op + '</span>' : t[j] ? '<span class="o">' + t[j] + '</span>' : ''; }); });
    h += '<hr>'; row('a', function (j) { return '<button class="a" data-hs="a' + j + '" aria-label="答えのます"></button>'; });
    return '<div class="hsn" style="--n:' + n + '">' + h + '</div>';
  }
  function on(box, p, v, change) {
    v = v || {}; var at = 'a0', was = '', re = false, n = Math.max(len(p.a), len(p.b)) + 1, B = [].slice.call(box.querySelectorAll('[data-hs]'));
    function ans() { for (var j = 0; j < n; j++) if (!v['a' + j]) return 'a' + j; return 'a0'; }
    function draw() { B.forEach(function (b) { var k = b.dataset.hs; b.textContent = v[k] || ''; b.classList.toggle('on', k === at); }); change(); }
    B.forEach(function (b) { b.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); pick(b); }); b.addEventListener('click', function () { if (at !== b.dataset.hs) pick(b); }); });
    function pick(b) { if (b.disabled || box.closest('.hold')) return; at = b.dataset.hs; was = ''; re = false; if (root.Sound) Sound.play('tap'); draw(); }
    // 入れたら、答えは左どなりの空いたますへ進む。さわれば、どこへでも動ける。メモは10も書けるように2けたまで
    function press(k) {
      if (k === '消す') { re = false; if (!v[at] && v[was]) at = was; else if (!v[at] && at[0] === 'a') for (var i = +at.slice(1) - 1; i >= 0; i--) if (v['a' + i]) { at = 'a' + i; break; } if (!v[at] && at[0] === 'a') for (i = n - 1; i >= 0; i--) if (v['a' + i]) { at = 'a' + i; break; } delete v[at]; was = ''; if (at[0] === 'a' && !Object.keys(v).some(function (q) { return q[0] === 'a' && v[q]; })) at = 'a0'; return draw(); } if (!/^\d$/.test(k)) return; was = at;
      if (re) { wipe(v); at = was = 'a0'; re = false; }   // 答えがそろった後の入れ直しは、一の位から全部
      if (at[0] === 'm') { v[at] = (v[at] && v[at].length < 2 ? v[at] : '') + k; if (v[at].length > 1) { at = ans(); re = !!v[at]; } } else { v[at] = k; var j = +at.slice(1) + 1; if (j < n && !v['a' + j]) at = 'a' + j; } draw();
    }
    // 右のますから続けて入っている時だけ、答えになる（とちゅうが空いていたら ''）
    function value() { var t = '', gap = false; for (var j = 0; j < n; j++) { var c = v['a' + j]; if (!c) gap = true; else if (gap) return ''; else t = c + t; } return t && String(+t); }
    draw(); return { press: press, value: value, v: v, // けたが合わない時・位の部屋から もどった時：頭の0を消し、次の空いた ますから。多すぎる時は答えを全部空ける
      naosu: function (ket) { for (var i = n - 1; i > 0 && (!v['a' + i] || v['a' + i] === '0'); i--) delete v['a' + i]; if (ket && value().length > ket) wipe(v); at = ans(); was = ''; re = false; draw(); }, again: function () { at = 'a0'; was = ''; re = !!v.a0; draw(); } };
  }
  function used(v) { return !!v && Object.keys(v).some(function (k) { return k[0] === 'm' && v[k]; }); }
  function wipe(v) { if (v) Object.keys(v).forEach(function (k) { if (k[0] === 'a') delete v[k]; }); }   // まちがえた後：メモは残し、答えだけ空ける
  // くり上がり・くり下がりがあるか。無ければ、上に書く物が無いので、筆算に入れただけで「書いて計算した」と見る（ui.js の noMemo）
  function kuri(p) { var a = String(p.a).split('').reverse(), b = String(p.b).split('').reverse(); for (var i = 0; i < a.length || i < b.length; i++) { var x = +a[i] || 0, y = +b[i] || 0, v = p.op === '−' ? x - y : p.op === '×' ? x * p.b : x + y; if (v < 0 || v > 9) return true; } return false; }
  root.Hissan = { kuri: kuri, of: of, html: html, on: on, used: used, wipe: wipe };
})(window);
