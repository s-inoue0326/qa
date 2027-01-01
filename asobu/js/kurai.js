// 2けた・3けたの たし算・ひき算を、位の部屋（100の板・10の棒・1の玉）で、1手ずつ進める全画面の絵。絵と短い文だけで分かるように作る（声は無くてよい）
// Kurai.plan(a, '+' か '-', b) → 手の列。位ごとに ①ask＝引ける？／10こ できる？ ②kari＝となりから1つ借りる（足りない時だけ）／age＝10こを となりへ ③toru＝とる ④kazu＝のこりを数える
// ③と④の間の noko：となりから借りた時は「10 − 8 ＝ のこり2」を先に数え、次に「もとの4 ＋ のこり2」を合わせる（言葉と順は授業 hiku3.js の筆算と同じ）。十の位・百の位も同じ（本人 2027-01-01「10-8 残り2 4+2 これがわかるように」）。もとの数が 0 の時は、合わせる物が無いので前のまま
// Kurai.open({ a, o, b, only: 1つの位だけ（0＝一の位）, KY, tap, ok, ng, kura: くらべる問題（「のこり」と言わない）, mae: 前の絵へもどるボタンを出す, owari: 終わりのボタンの字、at: 前に とじた手の番号（授業 hiku3.js） }) → { done, at, mae, m: まちがえた回数, ans: 位ごとの 数え終わった数（まだは ''。0＝一の位） }
// ひき算は、引く数も 同じ絵・同じ大きさで 下の「−」のわくに出す（本人 2026-12-30「ここにも入れてあげて」）。とる前＝うすい点線（とる分）、とった後＝上から うつった物。両方を濃く出すと たし算に見えるため
// 当てずっぽうで進めない（本人 12-31）：まちがえても選ぶボタンは減らさず、ならびを替える。「引ける？」は まちがえたら絵に数を付けて くらべてから、「いくつ？」は同じ問いで2回まちがえたら、絵を1つずつ さわって数え（1・2・3…が付く）、0〜9から自分で入れる。「ハズレ」と書かない
// 終わりは、部屋の数（6と2）が下の1つの答えの箱へ すべって ならぶ（本人 12-31「62なのに、まん中の6と言った」）
// 答えの数は、こちらからは書かない。子どもが数えて選んだ数だけを、その位の下に書く。大きさは 棒の太さ --u の1つで決まり、板1まい＝棒10本になる。1の玉だけは 数えやすいように 大きめ（棒の太さの2.4倍。本人 12-30「一番が小さい」）
// 借りた10この まとまりは、来た位の色の点線の枠で囲む（棒1本から来た10この玉＝緑、板1まいから来た10本の棒＝青。本人 12-30。太い線は見づらいので点線に、本人 12-31。とる分の赤い点線とは色で見分ける）
(function (root) {
  'use strict';
  var NA = ['1', '10', '100'];
  function keta(n, l) { var o = []; for (var i = 0; i < l; i++) { o.push(n % 10); n = Math.floor(n / 10); } return o; }
  function can(a, o, b) { return (o === '+' || o === '-') && a > 0 && b > 0 && a < 1000 && b < 1000 && Math.max(a, b) > 10 && (o === '+' ? a + b < 1000 : a >= b && !(a < 20 && a % 10 < b && b < 10)); }
  // 13 − 5 のような「10から引く」は、10のわくの絵（hint.js の frame）の方で見せるので、ここでは作らない
  function near(a) { var f = a - Math.min(a, Math.floor(Math.random() * 4)); return [f, f + 1, f + 2, f + 3]; }   // 答えの場所が いつも同じにならないように
  function nagasa(a, o, b) { return String(o === '+' ? a + b : a).length; }   // 部屋の数。たし算は、くり上がって けたが増える分も（99 ＋ 1 → 100の部屋も作る）
  function plan(a, o, b) {
    if (!can(a, o, b)) return null; var L = nagasa(a, o, b), A = keta(a, L), B = keta(b, L), C = keta(0, L), S = [], i, j;   // C＝たし算で、下の位から来た1つ
    for (i = 0; i < L; i++) {
      if (o === '-') {
        if (!B[i] && !A.slice(i).concat(B.slice(i)).some(Boolean)) break;
        if (!(i === 0 && !A[0] && !B[0]) && B[i]) {
          S.push({ i: i, t: 'ask', u: A[i], v: B[i], a: A[i] >= B[i] });
          if (A[i] < B[i]) { for (j = i + 1; !A[j]; j++); for (; j > i; j--) { S.push({ i: i, t: 'kari', from: j, to: j - 1 }); A[j]--; A[j - 1] += 10; } }
          S.push({ i: i, t: 'toru', v: B[i] }); if (A[i] > 10) S.push({ i: i, t: 'noko', v: B[i], n: A[i] - 10, a: 10 - B[i] });
        }
        A[i] -= B[i]; if (i === L - 1 && !A[i] && L > 1 && !B[i]) break; S.push({ i: i, t: 'kazu', a: A[i] });
      } else {
        var n = A[i] + B[i] + C[i]; if (B[i] && A[i] && i < L - 1 || n > 9 && i < L - 1) { S.push({ i: i, t: 'ask', u: A[i] + C[i], v: B[i], a: n > 9 }); if (n > 9) { S.push({ i: i, t: 'age' }); C[i + 1] = 1; n -= 10; } }
        S.push({ i: i, t: 'kazu', a: n });
      }
    }
    return S;
  }
  // 手を1つ進めた後の、部屋の中身。r[i] = { n: 1つ目の数の分, k: 借りた10こ（まだ残っている数）, b: 2つ目の数の分, c: 下から来た1つ, x: とった数 }
  function init(a, o, b) { var L = nagasa(a, o, b), A = keta(a, L), B = keta(b, L); return A.map(function (n, i) { return { n: n, k: 0, b: o === '+' ? B[i] : 0, c: 0, x: 0, nai: i >= String(a).length, d: n, d0: n, ans: '' }; }); }
  function go(R, p) {
    var r = R[p.i], q; if (p.t === 'kari') { q = R[p.from]; if (q.k) q.k--; else q.n--; q.d--; R[p.to].k += 10; R[p.to].d += 10; }
    else if (p.t === 'age') { r.x = 0; var z = r.n + r.b + r.c - 10; r.n = z; r.b = r.c = 0; r.up = 1; R[p.i + 1].c = 1; }
    else if (p.t === 'toru') r.x = p.v; else if (p.t === 'noko') r.noko = p.a; return R;
  }
  // 100の板を ずらす幅。何まいか数えられるように、少ない時ほど広く
  function zura(n) { return n < 3 ? 5.4 : n < 4 ? 3.4 : n < 6 ? 2 : 1.1; }
  function haba(R) { return R.map(function (r, i) { var n = r.n + r.b + r.c; return i === 2 ? n + r.k ? 10 + (n - 1) * zura(n) : 0 : i === 1 ? (r.k ? 12.6 : 0) + n * 1.3 + (r.b ? 1 : 0) : 13.8; }); }
  function taka1(r) { return (r.k ? 6 : 0) + (Math.ceil(r.n / 5) + Math.ceil((r.b + r.c) / 5)) * 2.7 + (r.b ? .5 : 0); }   // 1の玉の高さ
  function takasa(R) { return Math.max(R.length > 1 ? 10 : 0, taka1(R[0])); }
  // ひき算の「とる分」のわくの高さ（引く数の中で いちばん高い絵）
  function waku(B) { return Math.max(B.slice(1).some(Boolean) ? 10 : 0, Math.ceil((B[0] || 0) / 5) * 2.7); }
  function rep(n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; }

  // 部屋の絵。x は、借りた10この方の はじめから とる（のこりが、もとからあった分の となりに そろう）
  function mono(r, i, hot) {
    var T = ['i', 'u', 'em'][i], x = r.x, kx = Math.min(x, r.k), nx = x - kx, one = function (c, s) { return '<' + T + ' class="' + c + '"' + (s || '') + '></' + T + '>'; }, g = function (n, f, c) { return n ? '<span class="kg ' + (c || '') + '">' + rep(n, f) + '</span>' : ''; };
    if (i === 2) { var n = r.n + r.b + r.c, d = zura(n); return n ? '<span class="kg ita" style="width:calc(var(--u)*' + (10 + (n - 1) * d) + ')">' + rep(n, function (j) { return one(j >= n - x ? 'x' : j >= r.n ? 'b' : '', ' style="left:calc(var(--u)*' + j * d + ');z-index:' + (20 - j) + '"'); }) + '</span>' : ''; }
    return g(r.k, function (j) { return one(j < kx ? 'x' : ''); }, 'k') + g(r.n, function (j) { return one(j >= r.n - nx ? 'x' : ''); }) + g(r.b + r.c, function (j) { return one(j >= r.b ? 'c' : 'b'); });
  }
  // わくの中。とった分は同じ絵、まだの分は うすい点線
  function toru(n, x, i) { var T = ['i', 'u', 'em'][i], d = zura(n); return '<span class="kg' + (i === 2 ? ' ita" style="width:calc(var(--u)*' + (10 + (n - 1) * d) + ')' : '') + '">' + rep(n, function (j) { return '<' + T + ' class="' + (j < x ? 'to' : 'x m') + '"' + (i === 2 ? ' style="left:calc(var(--u)*' + j * d + ');z-index:' + (20 - j) + '"' : '') + '></' + T + '>'; }) + '</span>'; }
  function open(o) {
    return new Promise(function (fin) {
      var S = plan(o.a, o.o, o.b).map(function (p) { if (p.t === 'kazu' || p.t === 'noko') p.c = near(p.a); return p; }), R = init(o.a, o.o, o.b), KY = o.KY, m = 0, at = 0, busy = false, kz = null, hiku = o.o === '-', d = document.createElement('div'), one = o.only !== undefined && o.only !== null, L = R.length, B = keta(o.b, L), dead = false, maxW = R.map(function () { return 0; }), maxH = 0;
      var max1 = 0, Q = init(o.a, o.o, o.b), look = function () { haba(Q).forEach(function (w, i) { maxW[i] = Math.max(maxW[i], w); }); maxH = Math.max(maxH, takasa(Q)); max1 = Math.max(max1, taka1(Q[0])); }; look(); S.forEach(function (p) { go(Q, p); look(); }); var moto = maxW.slice(), tw = B.map(function (n, i) { return !hiku || !n ? 0 : i === 2 ? 10 + (n - 1) * zura(n) : i ? n * 1.3 : 13.8; }); maxW = maxW.map(function (w, i) { return Math.max(w, tw[i]); });   // 大きさは、はじめから終わりまでで いちばん場所を取る時に合わせる（途中で大きさが変わらない）
      if (one) while (at < S.length && S[at].i < o.only) { go(R, S[at]); R[S[at].i].hid = 1; at++; }
      while (!one && at < (o.at || 0) && at < S.length) { go(R, S[at]); if (S[at].t === 'kazu') R[S[at].i].ans = S[at].a; at++; }   // 前に とじた所から（授業）
      d.className = 'ov kri' + (hiku ? ' hiku' : ''); d.setAttribute('role', 'dialog'); document.body.appendChild(d);
      function $(q) { return d.querySelector(q); }
      function end(v) { if (dead) return; dead = true; removeEventListener('resize', size); d.remove(); fin(Object.assign({ done: false, m: m, at: at, ans: R.map(function (r) { return r.ans; }) }, v)); }
      function yasumi(ms) { return new Promise(function (ok) { setTimeout(ok, document.documentElement.classList.contains('still') ? Math.min(ms, 200) : ms); }); }
      function size() {
        if (!d.isConnected) return removeEventListener('resize', size);   // 場面が替わって、外から消された時
        // 「とる分」のわくは、ふつうは下。横長の画面で、下に置くと絵が小さくなる時は、右よこに置く（1の玉は低いので、いつも下。yoko。大きく見える方を選ぶ）
        var a = $('.krm'), kh = Math.min.apply(null, [].map.call(d.querySelectorAll('.kwe'), function (e) { return e.clientHeight; })), t = hiku ? waku(B) : 0, w = a.clientWidth - parseFloat(getComputedStyle(a).paddingLeft) - L * (innerWidth < 481 ? 13 : 26), sum = function (l) { return l.reduce(function (s, v) { return s + Math.max(v, 5); }, 0); };
        var us = Math.min((kh - 8 - (t ? 40 : 0)) / (maxH + .3 + t), w / sum(maxW), 34), yw = moto.map(function (v, i) { return Math.max(v, 5) + (tw[i] && i ? tw[i] + 1 : 0); }), ni = tw.slice(1).some(Boolean), uy = ni ? Math.min((kh - 44) / 10.3, (kh - 66) / (max1 + (B[0] ? Math.ceil(B[0] / 5) * 2.7 : 0) + .6), (w - tw.slice(1).filter(Boolean).length * 46 - (innerHeight < 481 ? 60 : 0)) / sum(yw), 34) : 0, y = uy > us * 1.15;
        d.classList.toggle('yoko', y); var u1 = Math.max(5, y ? uy : us); d.style.setProperty('--u', u1.toFixed(2) + 'px'); d.style.setProperty('--v', (y || innerWidth > 480 ? u1 : Math.max(u1, Math.min(u1 * 1.7, (kh - 48) / (maxH + .3 + t)))).toFixed(2) + 'px');   // --v＝棒と板の たての1目もり。細長いスマホでは、横はば いっぱいのまま たてだけ のばす
        d.style.setProperty('--t', t); d.style.setProperty('--h', maxH);
        d.querySelectorAll('.krr').forEach(function (e) { var i = +e.dataset.i; e.style.flex = y ? yw[i] + ' 1 ' + (tw[i] && i ? 46 : innerHeight < 481 ? 60 : 0) + 'px' : Math.max(maxW[i], 5) + ' 1 0'; });
      }
      function draw() {
        var p = S[at], hot = p ? p.i : -1;
        d.innerHTML = '<div class="krh"><button data-x>' + KY(one ? 'とばす' : '問題《もんだい》へ') + '</button>' + (o.mae ? '<button data-m>' + KY('お話《はなし》の 絵《え》') + '</button>' : '') + '<b>' + iro(o.a, hot) + ' ' + (hiku ? '−' : '＋') + ' ' + iro(o.b, hot) + '</b></div><div class="krm">' + R.map(function (r, i) {
          var b = String(o.b).length > i; return '<div class="krr k' + i + (i === hot ? ' hot' + (p.t === 'noko' ? ' krno' : r.noko ? ' krawa' : '') : '') + (r.ans !== '' || r.hid ? ' krz' : '') + '" data-i="' + i + '" style="flex:' + Math.max(maxW[i], 5) + ' 1 0"><div class="krn"><span class="krl">' + NA[i] + '</span><span class="kd">' + (r.d !== r.d0 ? '<s>' + r.d0 + '</s>' : '') + (r.noko ? '<b class="krwa">' + (r.d - 10) + '＋<span>' + r.noko + '</span></b>' : '<b>' + (r.nai && !r.d ? '&nbsp;' : r.d) + '</b>') + (r.c ? '<small>＋1</small>' : '') + '</span><span class="ke' + (r.noko ? ' krsu' : '') + '">' + (b ? (hiku ? '−' : '＋') + B[i] : '&nbsp;') + '</span></div><div class="kwe"><div class="krb">' + mono(r, i) + '</div>' + (hiku ? '<div class="krt' + (B[i] ? ' krar' : '') + '" data-t="− ' + (r.x ? 'とった' : 'とる') + '">' + (B[i] ? toru(B[i], r.x, i) : '') + '</div><div class="kws"></div>' : '') + '</div><div class="kukt">' + (r.ans !== '' ? r.ans : p && !(one && i !== hot) && S.some(function (q) { return q.i === i; }) ? '□' : '') + '</div></div>';
        }).reverse().join('') + '</div><div class="krf">' + shita(p) + '</div>'; size();
        d.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { o.tap(); end({}); }; }); if ($('[data-m]')) $('[data-m]').onclick = function () { o.tap(); end({ mae: 1 }); };
        osuru(p); if ($('[data-e]')) $('[data-e]').onclick = function () { o.tap(); end({ done: true }); };
        if (p && p.t === 'kari') { var v = tama(p.from); if (v) { v.classList.add('hik'); v.onclick = function () { osu(p, '', v); }; } }
        // 絵の方をさわった時：する事が1つだけの番（借りる・送る・とる）は、いま光っている部屋か 借りる先の部屋なら、下のボタンと同じに進む。選ぶ番や、ほかの部屋では進めず、下のボタンを はずませて「押すのは こっち」と知らせる（2026-12-31）
        if (!p && !one) narabu();
        $('.krm').onclick = function (e) {
          if (kz) { var w = e.target.closest('.krr.hot'); if (w) kz(e.target); return; }
          var g = $('.krc .go[data-v]'), k = e.target.closest('.krr'); if (!p || busy || e.target.closest('.hik')) return;
          if (g && k && (+k.dataset.i === p.i || p.t === 'kari' && +k.dataset.i > p.i && +k.dataset.i <= p.from)) return osu(p, '', g);
          var c = $('.krc'); c.classList.remove('yobu'); void c.offsetWidth; c.classList.add('yobu');
        };
      }
      function tama(i) { var l = d.querySelectorAll('.k' + i + ' .krb .kg > :not(.x)'); return l[l.length - 1]; }
      function bt(v, t, c) { return '<button data-v="' + v + '" class="' + (c || '') + '">' + t + '</button>'; }
      function FT(t) { return KY(t).replace(/\[(\d+)\]/g, '<b>$1</b>'); }
      function iro(n, hot) { var s = String(n); return s.split('').map(function (c, j) { var i = s.length - 1 - j; return '<i class="k' + i + (i === hot ? ' on' : '') + '">' + c + '</i>'; }).join(''); }
      // 終わりの1行：126 − 64 ＝ 6 2。部屋の下の数が、1つずつ すべって入る。はじめの0は うすく（書かない）
      function kotae() { var l = R.map(function (r, i) { return i; }).filter(function (i) { return R[i].ans !== ''; }).reverse(), z = true; return '<span class="kshi">' + iro(o.a) + ' ' + (hiku ? '−' : '＋') + ' ' + iro(o.b) + ' ＝</span> <span class="kans">' + l.map(function (i) { if (R[i].ans || !i) z = false; return '<span class="k' + i + (z ? ' zz' : '') + '" data-r="' + i + '"><b>' + R[i].ans + '</b><small>' + (z ? '0は かかない' : NA[i] + 'が ' + R[i].ans + 'こ') + '</small></span>'; }).join('') + '</span>'; }
      async function narabu() { var l = [].slice.call(d.querySelectorAll('.kans>[data-r]')), g = $('[data-e]'); l.forEach(function (e) { e.style.opacity = 0; }); g.disabled = true; await yasumi(300); for (var e of l) { if (dead) return; await fly($('.k' + e.dataset.r + ' .kukt'), e.firstChild, 650, 'kukf'); e.style.opacity = ''; d.querySelectorAll('.tobu').forEach(function (g) { g.remove(); }); var u = $('.krm .k' + e.dataset.r + ' .kukt'); if (u) u.style.visibility = ''; o.tap(); } g.disabled = false; }
      function bango(e, n, c) { if (!e) return; e.dataset.n = n; if (c) e.classList.add(c); }
      // 「引ける？」「10こ できる？」を まちがえた時：1つずつ番号を付けて、足りない分を赤く見せる。決めるのは もう一度 子ども
      async function kurabe(p) {
        busy = true; var h = [].slice.call(d.querySelectorAll('.hot .krb .kg>:not(.x)')), t = hiku ? [].slice.call(d.querySelectorAll('.hot .krt .kg>*')) : [], n = Math.max(h.length, t.length); $('.kwq').innerHTML = KY(hiku ? 'いっしょに くらべよう' : 'いっしょに 数《かぞ》えよう');
        for (var j = 0; j < n; j++) { if (dead) return; bango(h[j], j + 1, !hiku && j > 8 ? 'ju' : ''); bango(t[j], j + 1, h[j] ? '' : 'tari'); await yasumi(Math.min(190, 1600 / n)); }
        if (dead) return; busy = false; shitaE(shita(p)); osuru(p);
      }
      // 「いくつ？」を2回まちがえた時：絵（部屋のどこでもよい）か 下のボタンを さわるたびに、1・2・3…が付く。数え終わったら 0〜9から入れる
      function kazoe(p) {
        var l = [].slice.call(d.querySelectorAll(p.t === 'noko' ? '.hot .krb .kg.k>:not(.x)' : '.hot .krb .kg>:not(.x)')), n = 0, pad = function () { kz = null; shitaE('<div class="kwq" role="status">' + FT(l.length ? 'ぜんぶで いくつ だった？' : 'なにも のこって いないね。いくつ？') + '</div><div class="krc krpd">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (v) { return bt(v, v, 'nu'); }).join('') + '</div>'); osuru(p); };
        p.pad = l; if (!l.length) return pad(); shitaE('<div class="kwq" role="status">' + KY('1つずつ さわって、いっしょに 数《かぞ》えよう') + '</div><div class="krc"><button class="go" data-1>☝ ' + KY('数《かぞ》える') + '</button></div>'); d.classList.remove('hika'); d.classList.add('krkz'); l[0].classList.add('tugi');
        kz = function (e) { var i = l.indexOf(e); if (i < 0 || e.dataset.n) i = l.findIndex(function (v) { return !v.dataset.n; }); if (i < 0) return; l.forEach(function (v) { v.classList.remove('tugi'); }); bango(l[i], ++n); o.tap(); var nx = l.filter(function (v) { return !v.dataset.n; })[0]; if (nx) nx.classList.add('tugi'); else { kz = null; d.classList.remove('krkz'); busy = true; yasumi(450).then(function () { busy = false; if (!dead) pad(); }); } }; $('[data-1]').onclick = function () { if (kz) kz(); };
      }
      function shitaE(h) { $('.krf').innerHTML = h; size(); }   // 下の段の高さが変わったら、絵の大きさも合わせ直す
      function osuru(p) { d.querySelectorAll('.krc [data-v]').forEach(function (b) { b.onclick = function () { osu(p, b.dataset.v, b); }; }); }
      function maze(a, b) { return Math.random() < .5 ? a + b : b + a; }   // 2つの選ぶ物の左右を毎回かえる（場所だけで押さないように）
      function shita(p) {
        var q = function (t, b) { return '<div class="kwq" role="status">' + FT(t) + '</div><div class="krc">' + b + '</div>'; }; if (!p) return '<div class="kwq kfin" role="status">' + kotae() + '</div>' + q('', '<button data-e class="go">' + KY(o.owari || '答《こた》えを 入《い》れる') + '</button>');
        if (p.t === 'ask') return hiku ? q('[' + p.u + '] から [' + p.v + ']、引《ひ》ける？', maze(bt(1, KY('引《ひ》ける'), 'y'), bt(0, KY('引《ひ》けない'), 'n'))) : q(p.v ? '[' + p.u + '] と [' + p.v + ']。10こ できる？' : '合《あ》わせて [' + p.u + ']。10こ ある？', maze(bt(1, p.v ? 'できる' : 'ある', 'y'), bt(0, p.v ? 'できない' : 'ない', 'n')));
        if (p.t === 'kari') return q(p.from - p.i > 1 ? 'となりは 0。その また となりから 借《か》りよう' : 'たりない！ となりから 1つ 借《か》りよう', bt('', NA[p.from] + 'を ' + KY('1つ 借《か》りる') + ' <i class="ya">➜</i>', 'go'));
        if (p.t === 'age') return q('10こ できた！ となりへ おくろう', bt('', '<i class="ya r">➜</i> ' + KY('10こを となりへ'), 'go'));
        if (p.t === 'toru') return q('引《ひ》けるね。[' + p.v + '] とろう', bt('', '<b>' + p.v + '</b> とる', 'go'));
        if (p.t === 'noko') return '<div class="kwq ksiki k' + p.i + '" role="status"><small>' + KY('まず、10から ひこう') + '</small><b>10</b> − <b>' + p.v + '</b> ＝ <u>？</u></div><div class="krc">' + p.c.map(function (n) { return bt(n, n, 'nu'); }).join('') + '</div>';
        if (R[p.i].noko) return '<div class="kwq ksiki k' + p.i + '" role="status"><small>' + KY('赤《あか》い わくの 2つを、たそう') + '</small><b>' + (R[p.i].d - 10) + '</b> ＋ <b class="krnk">' + R[p.i].noko + '</b> ＝ <u>？</u></div><div class="krc">' + p.c.map(function (n) { return bt(n, n, 'nu'); }).join('') + '</div>';
        if (hiku && B[p.i]) return '<div class="kwq ksiki k' + p.i + '" role="status"><b>' + R[p.i].d + '</b> − <b>' + B[p.i] + '</b> ＝ <u>？</u></div><div class="krc">' + p.c.map(function (n) { return bt(n, n, 'nu'); }).join('') + '</div>';
        return q(hiku && !o.kura ? 'のこりは いくつ？' : NA[p.i] + 'の へやに いくつ ある？', p.c.map(function (n) { return bt(n, n, 'nu'); }).join(''));
      }
      function fly(a, c, ms, cls) { if (!a || !c || !a.animate) return yasumi(200); var p = a.getBoundingClientRect(), q = c.getBoundingClientRect(), g = a.cloneNode(true); g.className = 'tobu ' + (cls || a.tagName); g.style.cssText = (cls ? 'color:' + getComputedStyle(a).color + ';' : '') + 'left:' + p.left + 'px;top:' + p.top + 'px;width:' + p.width + 'px;height:' + p.height + 'px'; d.appendChild(g); a.style.visibility = 'hidden'; g.animate([{ transform: 'none' }, { transform: 'translate(0,-14px) scale(1.12)', offset: .25 }, { transform: 'translate(' + (q.left + q.width / 2 - p.left - p.width / 2) + 'px,' + (q.top + q.height / 2 - p.top - p.height / 2) + 'px)' }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }); return yasumi(ms); }   // 着いた絵は、次に描き直す時（draw）まで置いておく（先に着いた物が消えて見えないように）
      async function osu(p, v, b) {
        if (busy) return;
        if (p.t === 'ask' && (v === '1') !== p.a || (p.t === 'kazu' || p.t === 'noko') && +v !== p.a) {
          m++; o.ng(); if (p.t === 'ask') return kurabe(p); d.classList.remove('hika'); void d.offsetWidth; d.classList.add('hika');
          if (p.pad) { var w = p.pad.filter(function (e) { return +e.dataset.n === p.pad.length; })[0]; if (w) { w.classList.remove('sai'); void w.offsetWidth; w.classList.add('sai'); } $('.kwq').innerHTML = KY(p.pad.length ? 'いちばん さいごの 番号《ばんごう》は いくつ？' : '1つも ない 時《とき》の 数《かず》は？'); return; }
          p.x = (p.x || 0) + 1; if (p.x > 1) return kazoe(p); for (var j0 = p.c.indexOf(p.a), jn = 0; jn < 30 && p.c.indexOf(p.a) === j0; jn++) p.c = near(p.a); shitaE(shita(p)); osuru(p); $('.kwq').insertAdjacentHTML('beforeend', ' <small>' + KY('絵《え》を 数《かぞ》えよう') + '</small>'); size(); return;
        }
        busy = true; d.classList.remove('hika'); if (p.t === 'ask' || p.t === 'kazu' || p.t === 'noko') o.ok(); else o.tap();
        if (p.t === 'kari') await fly(tama(p.from), $('.k' + p.to + ' .krb'), 700);
        if (p.t === 'age') { var l = [].slice.call(d.querySelectorAll('.k' + p.i + ' .kg > *')).slice(0, 10); await Promise.all(l.map(function (e) { return fly(e, $('.k' + (p.i + 1) + ' .krb'), 700); })); }
        if (p.t === 'toru') { var c = d.querySelectorAll('.k' + p.i + ' .krt .kg > *'), M = [].slice.call(d.querySelectorAll('.k' + p.i + ' .krb .kg.k > *')), N2 = [].slice.call(d.querySelectorAll('.k' + p.i + ' .krb .kg:not(.k) > *')), kx = Math.min(p.v, M.length), F = M.slice(0, kx).concat(p.v > kx ? N2.slice(N2.length - (p.v - kx)) : []); await Promise.all(F.map(function (e, j) { return yasumi(j * Math.min(90, 400 / F.length)).then(function () { return fly(e, c[j], 500); }); })); }
        if (dead) return; go(R, p); if (p.t === 'kazu') R[p.i].ans = p.a; at++; var last = at >= S.length || one && S[at].i !== o.only;
        if (one && last) { at = S.length; draw(); $('.krf').innerHTML = '<div class="kwq">' + KY('この へやは できた！ つぎは、ぜんぶの 数《かず》を 入《い》れよう。') + '</div>'; await yasumi(1700); return end({ done: true }); }
        draw(); if (p.t === 'kazu' && !last) { $('.krf').innerHTML = '<div class="kwq" role="status">' + KY('つぎは ' + NA[S[at].i] + 'の へや') + ' <i class="ya r tugiya">➜</i></div>'; size(); await yasumi(1100); if (dead) return; shitaE(shita(S[at])); osuru(S[at]); }
        if (p.t === 'kari') $('.krm .k' + p.to).classList.add('kita'); if (p.t === 'age') $('.krm .k' + (p.i + 1)).classList.add('kita'); await yasumi(p.t === 'kari' || p.t === 'age' ? 900 : p.t === 'kazu' && !last ? 0 : 300); busy = false;
      }
      addEventListener('resize', size); draw();
    });
  }
  // 小さい問いで、どの位を見せるか：入れた数と答えを下の位からくらべて、はじめに ちがう位
  function doko(a, o, b, v) { var z = o === '+' ? a + b : a - b, S = plan(a, o, b), l, n = parseInt(String(v).replace(/[^\d]/g, ''), 10); if (!S) return null; l = S.filter(function (p) { return p.t === 'kazu'; }).map(function (p) { return p.i; }); for (var i = 0; i < l.length; i++) if (isNaN(n) || Math.floor(n / Math.pow(10, l[i])) % 10 !== Math.floor(z / Math.pow(10, l[i])) % 10) return l[i]; return l[l.length - 1]; }
  // 「132-58」の形から
  function of(k) { var m = /^(\d+)([-+])(\d+)$/.exec(k || ''); return m && can(+m[1], m[2], +m[3]) ? { a: +m[1], o: m[2], b: +m[3] } : null; }
  var X = { plan: plan, open: open, of: of, doko: doko, init: init, go: go };
  if (typeof module !== 'undefined') module.exports = X; else root.Kurai = X;
})(typeof window === 'undefined' ? globalThis : window);
