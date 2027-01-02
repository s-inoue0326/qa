// 3段階ヒントを見せる箱（中身は hint.js）。保存・点数には触らない。閉じたら { lv: 見た所まで, m: ③でまちがえた回数, done: ③を最後まで解いた }。③の最後の1つ（もとの問題の答え）は、箱の中では聞かず、もとの問題で答えてもらう を返す
// HintBox.open({ x: 問題, h: Hint.make の物, lv: 前に見た所（0〜3）, at: 開く所, max: 進める所（③は2回まちがえてから。無ければ 3）, m, done, lost: まちがえた直後の一言, KY: ふりがな, tap(), ok(), ng() })
(function (root) {
  'use strict';
  function rep(n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pt(cx, cy, r, deg) { var a = (deg - 90) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); }
  function pie(cx, cy, r, a, b, cls) { return '<path class="' + cls + '" d="M' + cx + ' ' + cy + 'L' + pt(cx, cy, r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + pt(cx, cy, r, b) + 'Z"/>'; }
  function cell(c) { return '<i class="' + c + '"></i>'; }
  function eimg(e, c) { return '<img class="' + c + (/_shiro$/.test(e) ? ' sir' : '') + '" src="' + root.Kakezu.src(e) + '" alt="" draggable="false">'; }   // 物の絵（kakezu.js）
  function group(n, f) { return '<span class="tf" style="--n:5">' + rep(n, f) + '</span>'; }
  var PIC = {
    frame: function (v) {                          // 10のわく。青・オレンジ・とった分（点線）・空き
      var a = v.n[0], b = v.n[1] || 0, o, ce = v.e ? function (c) { return '<i class="' + c + '">' + (c === 'e' ? '' : eimg(v.e[c === 'b' ? 1 : 0], '')) + '</i>'; } : cell;
      if (v.cut) o = group(a, function (i) { return ce(i >= a - v.cut ? 'x' : ''); }) + (b ? group(b, function () { return ce(''); }) : '');
      else if (a + b <= 10) o = group(10, function (i) { return ce(i < a ? '' : i < a + b ? 'b' : 'e'); });
      else o = group(10, function (i) { return ce(i < a ? '' : 'e'); }) + group(b, function () { return ce('b'); });
      return '<div class="dt hdt' + (v.e ? ' mof' + (v.sw ? ' sw' : '') : '') + '">' + o + '</div>';
    },
    rods: function (v) {
      if (v.b) {                                   // ひき算：とる分を点線にする。つぶが足りなければ、棒を1本 つぶ10個にしておく
        var t = Math.floor(v.n[0] / 10), u = v.n[0] % 10, bt = Math.floor(v.b / 10), bu = v.b % 10; if (u < bu) { t--; u += 10; }
        return '<div class="rds"><span class="rg2">' + rep(t, function (i) { return '<u' + (i >= t - bt ? ' class="x"' : '') + '></u>'; }) + (u ? '<span class="un">' + rep(u, function (i) { return cell(i >= u - bu ? 'x' : ''); }) + '</span>' : '') + '</span></div>';
      }
      return '<div class="rds">' + v.n.map(function (n, k) { return '<span class="rg2' + (k ? ' b' : '') + '">' + rep(Math.floor(n / 10), function () { return '<u></u>'; }) + (n % 10 ? '<span class="un">' + rep(n % 10, function () { return '<i></i>'; }) + '</span>' : '') + '</span>'; }).join('<b>＋</b>') + '</div>'; },
    rows: function (v) { var r = Math.ceil(v.n / v.w); return '<div class="rws" style="--w:' + v.w + ';--r:' + r + '">' + rep(r * v.w, function (i) { return cell(i >= v.n ? 'e' : Math.floor(i / v.w) % 2 ? 'b' : ''); }) + '</div>'; },
    // 文章題の物を、その数だけ（10こで1だん）。帯と同じ言葉の「？」を必ず付ける：k＝ nokori（うしろの x こが へった分）・awase（つなげて1つに）・chigai（1だんずつ そろえて、多い分を光らせる）
    mo: function (v, KY) {
      var L = v.l, one = function (r, f, a) { return rep(r.n, function (i) { var c = f(i); return '<span class="' + c + (((a || 0) + i) % 10 === 5 ? ' g5' : '') + '">' + eimg(r.e, '') + '</span>'; }); }, na = function (r) { return '<b>' + (v.k === 'awase' ? eimg(r.e, 'tpi') : '') + KY(r.w) + ' <i class="zu' + r.c + '">' + r.n + '</i></b>'; }, m, M;
      if (v.k === 'nokori') return '<div class="moe">' + na(L[0]) + '<div class="mor">' + one(L[0], function (i) { return i < L[0].n - L[0].x ? 'mq' : 'x'; }) + '</div><div class="mot2"><u class="q">？ のこり</u><u class="x">へった <i class="zu2">' + L[0].x + '</i></u></div></div>';
      if (v.k === 'awase') return '<div class="moe"><div class="mot2">' + L.map(na).join('') + '</div><div class="mor waku"><u class="q">ぜんぶで ？</u>' + one(L[0], function () { return 'z' + L[0].c; }) + one(L[1], function () { return 'z' + L[1].c; }, L[0].n) + '</div></div>';
      m = Math.min(L[0].n, L[1].n); M = Math.max(L[0].n, L[1].n);
      return '<div class="moe kura">' + L.map(function (r) { return na(r) + '<div class="mor">' + one(r, function (i) { return i < m ? 'z' + r.c : 'mq'; }) + rep(M - r.n, function (i) { return '<span class="ak' + ((r.n + i) % 10 === 5 ? ' g5' : '') + '"></span>'; }) + '</div>'; }).join('') + '<div class="mot2"><u class="q">？ ちがい</u></div></div>';
    },
    tape: function (v) { return '<div class="tpe"><div class="al"><span>' + (v.e && v.e.length < 2 ? eimg(v.e[0], 'tpi') : '') + (v.c1 ? esc(v.all).replace(/\d+/, '<i class="zu1">$&</i>') : esc(v.all)) + '</span></div><div class="br">' + v.p.map(function (p, i) { return '<span class="' + (p[2] ? p[2] : /[□？]/.test(p[1]) ? 'q' : i % 2 ? 'b' : '') + (String(p[1]).length > 4 ? ' wd' : '') + '" style="flex:' + p[0] + ' 1 0">' + (v.e && v.e.length > 1 ? '<em>' + eimg(v.e[i], 'tpi') + esc(p[1]) + '</em>' : esc(p[1])) + '</span>'; }).join('') + '</div></div>'; },
    // 百の板・十のぼう・一のつぶ。x＝とる分（点線）、k＝上の位から かえた分（つぶ・ぼう。黄色いわくで囲む）、b＝2つ目の数の色
    blk: function (v) {
      var step = function (n) { return n < 4 ? 10.6 : n < 6 ? 6 : 3.6; }, ita = function (o) { return o.n[2] ? 10 + (o.n[2] - 1) * step(o.n[2]) + 1 : 0; }, ato = function (o) { return o.n[1] * 1.45 + (o.n[0] ? 3.6 : 0) + (o.k ? 2.6 : 0) + (o.b ? 3 : 0); }, w = Math.max.apply(null, v.l.map(function (o) { return ita(o) + ato(o); })), w2 = v.l.length < 2 && w > 32 && ita(v.l[0]) ? Math.max(ita(v.l[0]), ato(v.l[0])) : 0;   // w2＝細い画面で、板を1だん目、ぼうと つぶを2だん目にする時の幅
     
      return '<div class="zuz' + (v.l.length > 1 ? ' zni' : w2 ? ' zdn' : '') + '" style="--w:' + (w + 1).toFixed(1) + (w2 ? ';--v:' + (w2 + 1).toFixed(1) : '') + '">' + v.l.map(function (o) {
        var X = o.x || [0, 0, 0], K = o.k || [0, 0], g = function (n, x, k, t) { var one = function (c) { return '<' + t + (c ? ' class="x"' : '') + '></' + t + '>'; }; return k ? '<span class="zka">' + rep(k, function (i) { return one(i >= k - x); }) + '</span>' + (n > k ? '<span class="zgp">' + rep(n - k, function () { return one(0); }) + '</span>' : '') : '<span class="zgp">' + rep(n, function (i) { return one(i >= n - x); }) + '</span>'; };
        return '<span class="zbn' + (o.b ? ' b' : '') + '">' + (o.b ? '<b>＋</b>' : '') + (o.n[2] ? '<span class="zit" style="--o:' + (step(o.n[2]) - 10) + '">' + rep(o.n[2], function (i) { return '<em' + (i >= o.n[2] - X[2] ? ' class="x"' : '') + ' style="z-index:' + (9 - i) + '"></em>'; }) + '</span>' : '') + (o.n[1] ? '<span class="zbo">' + g(o.n[1], X[1], K[1], 'u') + '</span>' : '') + (o.n[0] ? '<span class="ztu">' + g(o.n[0], X[0], K[0], 'i') + '</span>' : '') + '</span>';
      }).join('') + '</div>'; },
    // かけ算の四角：よこ＝かけられる数を位ごとに、たて＝かける数を位ごとに。中の答えは書かない
    shikaku: function (v) { var f = function (n) { return Math.max(2.4, Math.pow(n, 0.36) * 1.5).toFixed(2) + 'fr'; }; return '<div class="skk" style="grid-template-columns:auto ' + v.a.map(f).join(' ') + '"><i></i>' + v.a.map(function (a) { return '<i>' + a + '</i>'; }).join('') + v.b.map(function (b, j) { return '<i>' + b + '</i>' + v.a.map(function (a, i) { return '<span class="c' + j % 2 + '" style="--h:' + (b > 9 ? 3.4 : 2.3) + '">' + a + ' × ' + b + '</span>'; }).join(''); }).join('') + '</div>'; },
    // 1つずつ線でつなぐ。上の段と下の段。つながらない物を光らせる
    kumi: function (v, KY) { var m = Math.min(v.l[0][0], v.l[1][0]), M = Math.max(v.l[0][0], v.l[1][0]); return '<div class="kmi" style="--n:' + M + '">' + v.l.map(function (r, j) { return '<b>' + KY(r[1]) + '</b><span class="kmr k' + j + '">' + rep(r[0], function (i) { return '<i class="' + (i < m ? 'ok' : 'am') + '"></i>'; }) + '</span>'; }).join('') + '</div>'; },
    // 問題文を分けて見せる
    yomu: function (v, KY) { return '<div class="ymu">' + (v.m ? PIC.mono({ l: v.m }, KY) : '') + (v.w.length ? '<div><small>' + KY('わかっている こと') + '</small>' + v.w.map(function (t) { return '<p>' + KY(t) + '</p>'; }).join('') + '</div>' : '') + '<div class="k"><small>' + KY('聞《き》かれている こと') + '</small><p>' + KY(v.k) + '</p></div></div>'; },
    // 物の数だけ、そのまま ならべる（5こごとに すき間）
    sara: function (v) { return v.s ? '<div class="srs">' + rep(v.b, function () { return '<span class="sr1 srt">' + esc(v.s) + '</span>'; }) + '</div>' : '<div class="srs' + (v.n > 5 && v.b > 2 ? ' ooi' : '') + '">' + rep(v.b, function () { return '<span class="sr1" style="--n:' + Math.min(5, v.n) + '">' + rep(v.n, function () { return v.e ? eimg(v.e, '') : '<i></i>'; }) + '</span>'; }) + '</div>'; },   // 入れ物ごとに、物を その数だけ
    mono: function (v, KY) { var M = Math.max.apply(null, v.l.map(function (r) { return r[0]; })); return '<div class="kmi mno' + (M > 8 ? ' nag' : '') + '" style="--n:' + (M + Math.floor((M - 1) / 5) * .4) + '">' + v.l.map(function (r, j) { var e = v.e && (v.e.pop ? v.e[j] : v.e); return '<b>' + KY(r[1]) + '</b><span class="kmr k' + j % 2 + '">' + rep(r[0], function (i) { return '<i class="' + (i && i % 5 === 0 ? 'g5' : '') + (r[3] || r[2] && i >= r[2] ? ' hka' : '') + (v.maru ? ' ktr' : v.m ? ' ktm' : e ? ' kte' : '') + '"' + (r[3] || r[2] && i >= r[2] ? ' style="--i:' + (r[3] ? 0 : i - r[2]) + '"' : '') + '>' + (v.m || (e ? eimg(e, '') : '')) + '</i>'; }) + (r[0] ? '' : '<em class="kmz">0</em>') + '</span>'; }).join('') + '</div>'; },
    // ならんだ場所。すわっている子は 名前、あいている所は 点線。番号は、問題の「左から」「右から」の方から
    narabi: function (v, KY) { return '<div class="nrb" style="--k:' + v.n + '"><b>' + KY('左《ひだり》') + (v.d === '左' ? ' →' : '') + '</b>' + rep(v.n, function (i) { var k = i + 1, p = v.p[k]; return '<span><u>' + (p ? (p === '友だち' ? '<span class="tmd">とも<wbr>だち</span>' : KY(esc(p))) : '') + '</u><i class="' + (p ? v.u && v.u[k] ? 'ji">' + esc(p[0]) : 'iru">🙂' : 'aki">？') + '</i><em>' + (v.nk && (!p || v.u && v.u[k]) ? '&nbsp;' : v.d === '左' ? k : v.n - i) + '</em></span>'; }) + '<b>' + (v.d === '右' ? '← ' : '') + KY('右《みぎ》') + '</b></div>'; },
    // くりかえしの色を 1番目から ならべた 2つの列。聞かれている 番目は わくで囲む
    ryouho: function (v) { return '<div class="ryo">' + v.l.map(function (r) { return '<div><b>' + esc(r[0]) + '</b>' + r[1].map(function (c) { return '<i>' + esc(c) + '</i>'; }).join('') + '</div>'; }).join('') + '</div>'; },   // 2つの手がかりを 2だんに
    kurikae: function (v) { return '<div class="krk" style="--k:' + v.l[0].length + '"><b></b>' + v.l[0].map(function (_, j) { return '<em' + (j + 1 >= v.s ? ' class="hi"' : '') + '>' + (j + 1) + '</em>'; }).join('') + v.l.map(function (r, j) { return '<b>' + esc(v.n[j]) + '</b>' + r.map(function (c, k) { return '<span' + (k + 1 >= v.s ? ' class="hi"' : '') + '><i style="background:' + c + '"></i></span>'; }).join(''); }).join('') + '</div>'; },
    irobako: function (v, KY) { return '<div class="irb">' + v.l.map(function (r, j) { return '<div><span>' + r.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' + KY(v.n[j]) + '</div>'; }).join('') + '</div>'; },   // 色の名前だけの選ぶ物を、色の箱で
    // 数を棒の長さで くらべる。10ごとに しるし
    bou: function (v) { var M = Math.max.apply(null, v.l); return '<div class="bou">' + v.l.map(function (n) { return '<b>' + n + '</b><span><i' + (n === v.h ? ' class="hka"' : '') + ' style="width:' + n / M * 100 + '%;--t:' + (n > 9 ? 1000 / n : 100) + '%"></i></span>'; }).join('') + '</div>'; },
    // しるしを数える：数える物だけ色を付け、5こごとに改行
    ten: function (v) { var k = 0; return '<div class="ten">' + v.s.split('').map(function (c) { var on = c === v.c; if (on) k++; return '<i class="' + (on ? 'on' : '') + '">' + c + '</i>' + (on && k % 5 === 0 ? '<br>' : ''); }).join('') + '</div>'; },
    tape2: function (v, KY) { if (v.q && v.p[0][2]) { var L = Math.max(v.p[0][0], v.p[1][0]); return '<div class="tpe mot">' + v.p.map(function (p, i) { return '<div class="mon">' + eimg(p[2], 'tpi') + KY(p[3]) + '</div><div class="br"><span class="' + (p[0] < L ? 'b' : '') + '" style="flex:' + p[0] + ' 1 0">' + p[0] + '</span>' + (p[0] < L ? '<span class="q" style="flex:' + (L - p[0]) + ' 1 0">' + esc(v.q) + '</span>' : '') + '</div>'; }).join('') + '</div>'; } if (v.q) return '<div class="tpe">' + v.p.map(function (p, i) { return '<div class="br"><span class="' + (i ? 'b' : '') + '" style="flex:' + p[0] + ' 1 0">' + esc(p[1]) + '</span>' + (i ? '<span class="q" style="flex:' + (v.p[0][0] - p[0]) + ' 1 0">' + esc(v.q) + '</span>' : '') + '</div>'; }).join('') + '</div>'; var m = Math.max(v.p[0][0], v.p[1][0]); return '<div class="tpe">' + v.p.map(function (p, i) { return '<div class="br" style="width:' + p[0] / m * 100 + '%"><span class="' + (i ? 'b' : '') + '" style="flex:1">' + esc(p[1]) + '</span></div>'; }).join('') + '</div>'; },
    calc: function (v) { var n = Math.max(v.a.length, v.b.length), row = function (t, s) { t = ('      ' + t).slice(-n); return '<tr><th>' + s + '</th>' + t.split('').map(function (c, i) { return '<td class="' + (v.hot && i === n - 1 ? 'hot' : '') + '">' + (c === ' ' ? '' : c) + '</td>'; }).join('') + '</tr>'; }; return '<table class="hcl">' + row(v.a, '') + row(v.b, v.s) + '</table>'; },
    mark: function (v) { return '<div class="mrk">' + esc(v.pre || '') + '<b>' + esc(v.hot) + '</b>' + esc(v.post || '') + '</div>'; },
    digits: function (v) { return '<div class="dgs">' + v.d.map(function (d, i) { return '<b class="' + (v.hot[i] ? 'hot' : '') + '">' + d + '</b>'; }).join('') + '</div>'; },
    lines: function (v, KY) { return '<div class="hln">' + v.l.map(function (t) { return '<p>' + KY(t) + '</p>'; }).join('') + '</div>'; },
    clock: function (v) {
      var a = v.m * 6, b = a + v.p * 6, h = (v.h % 12) * 30 + v.m / 2;
      return '<svg class="hsv" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" class="fc0"/>' + pie(100, 100, 80, a, b, 'or') + rep(12, function (i) { var p = pt(100, 100, 80, (i + 1) * 30).split(' '); return '<text x="' + p[0] + '" y="' + p[1] + '" dy=".35em">' + (i + 1) + '</text>'; }) + '<path class="h1" d="M100 100L' + pt(100, 100, 44, h) + '"/><path class="h2" d="M100 100L' + pt(100, 100, 68, a) + '"/><circle cx="100" cy="100" r="5"/></svg>';
    },
    angle: function (v) { var s = v.all === 180 ? 270 : 0; return '<svg class="hsv' + (s ? ' hf' : '') + '" viewBox="' + (s ? '0 0 200 112' : '0 0 200 200') + '">' + pie(100, 100, 92, s, s + v.a, 'gy') + pie(100, 100, 92, s + v.a, s + v.all, 'or') + lab(s + v.a / 2, v.a + '°') + lab(s + (v.a + v.all) / 2, '？') + '</svg>'; function lab(d, t) { var p = pt(100, 100, 60, d).split(' '); return '<text x="' + p[0] + '" y="' + p[1] + '" dy=".35em" class="lb">' + t + '</text>'; } },
    rect: function (v) { var o = '', i, w = v.b * 10, h = v.a * 10; for (i = 1; i < v.b; i++) o += 'M' + i * 10 + ' 0V' + h; for (i = 1; i < v.a; i++) o += 'M0 ' + i * 10 + 'H' + w; var f = Math.max(w / 300, h / 210) * 24, L = f * 2.9, U = f * 1.6; return '<svg class="hsv rc" viewBox="' + -L + ' ' + -U + ' ' + (w + L + 4) + ' ' + (h + U + 4) + '"><rect width="' + w + '" height="' + h + '" class="ar"/><path d="' + o + '" class="gd"/><text style="font-size:' + f + 'px" x="' + w / 2 + '" y="' + -f * 0.45 + '">' + v.b + 'cm</text><text style="font-size:' + f + 'px" x="' + -L / 2 + '" y="' + h / 2 + '" dy=".35em">' + v.a + 'cm</text></svg>'; },
    frac: function (v) { var a = v.n[0], n = a + (v.n[1] || 0), u = Math.ceil(n / v.d); return '<div class="frs">' + rep(u, function (k) { return '<div class="fr">' + rep(v.d, function (i) { var j = k * v.d + i; return cell(j >= n ? (v.cut ? 'o' : 'e') : v.cut && j >= a - v.cut ? 'x' : j >= a ? 'b' : ''); }) + '</div>'; }) + '</div>'; }
  };
  // 選ぶ問いで まちがえた後（本人 2026-12-31「適当に押すと 答えに着いてしまう」）。押した物を消さないので、押し続けても答えは残らない。
  // 1回目＝少し間をあけて並びをかえる。答えは、いま押した場所には来ない（同じ所を押し続けても当たらない）。2つだけの問いは、並びをかえない（かえると、同じ所を押すだけで当たる）
  // 2回目から＝数の答えは、自分で数字を入れる（けたの数だけ箱が並ぶ）。考えて入れてまちがえた時だけ、下の位から1つずつ教えて、止まったままにしない（いちばん上の位が合っている時か、4回目から）。すぐ入れた時・同じ数字だけの時は教えない。いちばん上の位は教えない
  // box＝ボタンの入った箱、a＝正しい答え、n＝何回目のまちがいか、o＝{ KY, tap, ng(値), ok() }、b＝いま押したボタン。押した時は先に matsu(box) を見る（キーボードや ゲームパッドは、CSS だけでは止まらない）
  var KANGAE = 3000;   // これより早く入れた数は「考えて入れた」と見ない（ミリ秒）
  function kazu(a) { return /^(\d{1,4})([^\d\s＋−×÷＝《》.．・\/]{0,3})$/.exec(a); }   // 自分で入れてもらう答え（480円・12こ など。式・小数・分数・時刻は入らない）
  function matsu(e) { return !!e.closest('.mati'); }
  function yasu(e, ms) { e.classList.add('mati'); setTimeout(function () { e.classList.remove('mati'); }, ms); }
  function mashi(box, a, n, o, b) {
    var m = kazu(a), l = [].slice.call(box.children), at = function (k) { return k.findIndex(function (e) { return (e.dataset.s || e.dataset.b) === a; }); }, i = at(l), w = l.indexOf(b);
    if (n < 2 || !m) {
      if (l.length > 2) { for (var t = 0, k = l; t < 60 && (at(k) === i || at(k) === w); t++) k = Quiz.shuffle(l, Math.random); k.forEach(function (e) { box.appendChild(e); }); }
      return yasu(box, n < 2 ? 900 : 1600);
    }
    var A = m[1].split(''), oshi = 0, miss = 0, v = [], t0 = Date.now(), hako = document.createElement('div'); hako.className = 'mshi'; box.replaceWith(hako); setTimeout(function () { if (hako.isConnected && hako.scrollIntoView) hako.scrollIntoView({ block: 'nearest' }); }, 30);
    function kaku() {
      var nokori = A.length - oshi; hako.innerHTML = '<div class="mshb">' + A.map(function (c, j) { return '<b class="' + (j >= nokori ? 'osi' : j === v.length ? 'ima' : '') + '">' + (j >= nokori ? c : v[j] === undefined ? '' : v[j]) + '</b>'; }).join('') + (m[2] ? '<span>' + o.KY(m[2]) + '</span>' : '') + '</div><div class="mshp">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-d="' + d + '">' + d + '</button>'; }).join('') + '</div>';
      [].forEach.call(hako.querySelectorAll('[data-d]'), function (e) { e.onclick = function () {
        if (matsu(hako)) return; v.push(e.dataset.d); if (v.length < nokori) { o.tap(); return kaku(); } if (v.join('') === A.slice(0, nokori).join('')) return o.ok();
        o.ng(v.concat(A.slice(nokori)).join('') + m[2]); miss++; var kangaeta = Date.now() - t0 >= KANGAE && v.some(function (c) { return c !== v[0]; }) && (v[0] === A[0] || miss > 3), ms = Math.min(2500, 500 + 400 * miss);
        if (kangaeta && oshi < A.length - 1) oshi++; v = []; kaku(); yasu(hako, ms); t0 = Date.now() + ms;
      }; });
    }
    kaku();
  }
  root.HintBox = {
    mashi: mashi, matsu: matsu, kazu: kazu,
    pic: function (v, KY) { return PIC[v.t](v, KY); },
    open: function (o) {
      return new Promise(function (ok) {
        var d = document.createElement('div'), h = o.h, KY = function (t) { return o.KY(t).replace(/[\d.]+ [＋−×÷] [\d.]+(?: [＋−×÷] [\d.]+)*(?: は？)?/g, '<span class="nw">$&</span>'); },   // 式は、行の途中で切らない
          OFF = h.zu && !h.show1 && !h.max ? 1 : 0, R = { lv: o.lv || 0, m: o.m || 0, done: !!o.done }, at = o.at, max = o.max || 3, k = 0, mz = 0, said = 0, N = h.steps.length - 1, t1 = 0, lost = o.lost; d.className = 'ov mid hbx'; document.body.appendChild(d);
        function on(q, f) { Array.prototype.slice.call(d.querySelectorAll(q)).forEach(function (b) { b.addEventListener('click', function () { f(b); }); }); }
        function koe() { if (o.say && at < 3 && at !== said) o.say(at === 1 ? h.look : h.say); said = at; }
        function close() { o.tap(); d.remove(); ok(R); }
        function draw() {
          R.lv = Math.max(R.lv, at); if (at === 3 && (R.done || !N)) { k = N; R.done = true; } t1 = Date.now();
          var body = at === 1 ? (h.show1 ? '<div class="hpc h1">' + PIC[h.show1.t](h.show1, h.zu === 'yomu' ? function (t) { return Zu.color(t, h, KY); } : KY) + '</div>' : '') + '<div class="hlk">' + KY(h.look) + '</div>' : at === 2 ? '<div class="hpc">' + PIC[h.show.t](h.show, KY) + '</div><div class="hsy">' + KY(h.say) + '</div>' : steps(), last = at === 3 && k >= N;
          d.innerHTML = '<div class="panel hp"><div class="hh"><b class="grow">' + (lost ? '<small>' + KY(lost) + '</small>' : '') + 'ヒント ' + (at - OFF) + '：' + (h.zu === 'yomu' ? at === 1 ? '問題を 分けて 読もう' : '考え方' : at === 2 && h.show.t === 'lines' ? '式で見てみよう' : Hint.NAME[at - 1]) + '</b>' + (h.max === 1 ? [] : h.max ? [1, 2] : [1, 2, 3].slice(OFF)).map(function (n) { return '<i class="' + (n === at ? 'on' : n <= R.lv ? 'ok' : '') + '">' + (n - OFF) + '</i>'; }).join('') + '</div><div class="hq' + (o.x.q.length > 16 ? ' lg' : '') + '">' + (h.iro ? Zu.color(o.x.q, h, KY) : KY(o.x.q)) + '</div><div class="hb">' + body + '</div><div class="row c hf2">'
            + (at > 1 + OFF ? '<button data-p>前へ</button>' : '') + '<button data-n' + (last || at >= max ? ' class="go"' : '') + '>' + (last ? '自分で答える' : '問題へもどる') + '</button>' + (at < max ? '<button class="go" data-h>' + (at === 1 ? h.zu === 'yomu' ? '考え方を見る' : o.kurai ? KY('絵《え》で 計算《けいさん》する') : '図を見る' : 'いっしょに解く') + '</button>' : '') + '</div></div>';
          on('[data-n]', close); on('[data-p]', function () { o.tap(); lost = ''; at--; draw(); koe(); }); on('[data-h]', function () { o.tap(); lost = ''; at++; if (o.kurai && at === 2) { R.lv = 2; d.remove(); return ok(Object.assign(R, { kurai: 1 })); } draw(); koe(); });
          function erabu(b) {   // b が無い時＝自分で入れる形から始める
            if (b && (Date.now() - t1 < 300 || matsu(b))) return;   // 二度押しで、次の問いを押してしまわないように
            var q = h.steps[k], hno = d.querySelector('.hno'), ng = function () { R.m++; mz = q.mz = (q.mz || 0) + 1; o.ng(); hno.innerHTML = o.KY(mz > 1 && kazu(q.a) ? '絵《え》を 見《み》て、数字《すうじ》を 入《い》れよう。' : '絵《え》を 見《み》て、もう一度《いちど》 考《かんが》えよう。'); }, ok2 = function () {
              o.ok(); mz = 0; k++; if (k >= N) R.done = true; draw(); var g = d.querySelector('.hb .snw'), b2 = d.querySelector('.hb'), e = g.querySelector('.hpc'), f = function () { var t = g.getBoundingClientRect().top, z = b2.lastElementChild.getBoundingClientRect().bottom - t + 6 - b2.clientHeight; if (e && z > 0 && !e.style.zoom) e.style.zoom = Math.max(.7, 1 - z / e.offsetHeight); b2.scrollTop = b2.scrollHeight > b2.clientHeight ? g.getBoundingClientRect().top - b2.getBoundingClientRect().top + b2.scrollTop - 2 : 0; }; f(); setTimeout(f, 60);   // 今の問いの頭を上にそろえる（できた行が半分だけ見えないように）。入りきらない時は絵を少し小さくする。ふりがなで高さが変わった後に、もう一度
            }; if (!b) return mashi(d.querySelector('.sc'), q.a, mz, { KY: KY, tap: o.tap, ng: ng, ok: ok2 }); if (b.dataset.s === q.a) return ok2(); ng(); mashi(b.parentNode, q.a, mz, { KY: KY, tap: o.tap, ng: ng, ok: ok2 }, b);
          }
          on('[data-s]', erabu);
          if (at === 3 && k < N && h.steps[k].mz > 1 && kazu(h.steps[k].a)) { mz = h.steps[k].mz; erabu(null); }   // 「前へ」や、箱を とじて開き直しても、4つから選ぶ形には もどらない
        }
        function steps() {                         // ③：できた所を上に残し、今の1つだけを聞く
          var q = h.steps[k], o2 = h.steps.slice(0, k).map(function (s, i) { return '<div class="sdn"><span>' + KY(s.q) + '</span> <b>' + KY(s.a) + '</b>' + (s.n ? '<small>' + KY(s.n) + '</small>' : '') + '</div>'; }).join('');
          var fg = q.fig ? '<div class="hpc">' + PIC[q.fig.t](q.fig, KY) + '</div>' + (q.say ? '<div class="hsy hs2">' + KY(q.say) + '</div>' : '') : '';   // 計算が2回の問題：今 考える計算の絵（zu.js の kasane）
          if (k >= N) return o2 + '<div class="snw">' + fg + '<div class="sq">' + KY(h.steps[N].q) + '</div></div><div class="hlk sm2">あと少し！ もとの問題に答えよう。</div>';
          return o2 + '<div class="snw">' + fg + '<div class="sq">' + KY(q.q) + '</div><div class="sc">' + Quiz.shuffle(q.c, Math.random).map(function (c) { return '<button data-s="' + esc(c) + '">' + KY(c) + '</button>'; }).join('') + '</div><div class="hno"></div></div>';
        }
        draw(); koe();
      });
    }
  };
})(this);
