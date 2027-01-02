// 手書きの漢字を お手本の線と比べる部品。画面・音・保存には触らない。
// judge(お手本の線, 書いた線, ほかの漢字の線) → { g: 'good' きれい / 'ok' 書けた / 'miss' ちがう, d: ずれ（0＝ぴったり、100＝枠いっぱい） }
// まちがいの判定は甘め：書き順・画数のつながり・向き・大きさ・位置では ちがう にしない。形が お手本と大きく離れたときと、ほかの漢字の方にはっきり近いときだけ ちがう。
(function (root) {
  'use strict';
  var N = 12, LIM = { good: 7, miss: 20, missN: 15, top: 34, topN: 17, like: 0.8, like2: 0.68, near: 19, speck: 6, rival: 0.07, close: 0.012 };   // like2＝画数が合い、線のずれが near 以下のときの 形の近さの下限（く・二 のように線が少ない字は、少し開いただけで like が大きく下がるため）
  // 読めるかの線引き。dm＝いちばん似た ほかの字との差、me＝お手本との形の近さ、cT・cU＝お手本の線・書いた線が、相手の線から離れてよい長さ（枠＝100）、d＝線のずれ。rival・fit＝ほかの字の方が、線の位置もこの割合より近ければ外す（fit は、画数がその字と同じ時）。n の付く物は画数がちがう時、less の付く物は線が足りない時、longL＝線がこの倍より長いと なぐり書き。sure＝形がはっきりその字の時
  // 数字は、線ごとに始め・中・終わりをずらした「くずれた字」と、ほかの字・でたらめな線を比べて決めた（test/yomereba.js）
  var READ = { dm: 0.12, me: 0.6, cT: 28, cU: 24, d: 26, rival: 0.8, fit: 0.95, twin: 0.04, count: 0.6, nC: 18, nU: 18, nD: 23, sure: 0.02, sureMe: 0.84, sT: 24, sU: 26, lessC: 18, lessL: 0.92, longL: 1.45 };
  function unpack(s) { var r = []; for (var i = 0; i < s.length; i += 2) r.push([s.charCodeAt(i) - 0xA1, s.charCodeAt(i + 1) - 0xA1]); return r; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // 線を同じ間かくの n 点にする
  function even(l, n) {
    var L = [0], i, r = [], j = 1; for (i = 1; i < l.length; i++) L.push(L[i - 1] + dist(l[i], l[i - 1]));
    var all = L[L.length - 1]; if (!all) return Array.from({ length: n }, function () { return l[0].slice(); });
    for (i = 0; i < n; i++) { var t = all * i / (n - 1); while (j < l.length - 1 && L[j] < t) j++; var k = (t - L[j - 1]) / ((L[j] - L[j - 1]) || 1); r.push([l[j - 1][0] + (l[j][0] - l[j - 1][0]) * k, l[j - 1][1] + (l[j][1] - l[j - 1][1]) * k]); }
    return r;
  }
  // 大きさと位置をそろえる。たて横の比は少しだけ直す（一 や 川 のように片方が短い字を引きのばさない）
  function fit(ls) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; ls.forEach(function (l) { l.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
    var w = x1 - x0, h = y1 - y0, m = Math.max(w, h, 1), sx = 100 / Math.max(w, m * 0.75), sy = 100 / Math.max(h, m * 0.75);
    return ls.map(function (l) { return l.map(function (p) { return [(p[0] - (x0 + x1) / 2) * sx, (p[1] - (y0 + y1) / 2) * sy]; }); });
  }
  function pair(a, b) { var f = 0, r = 0; for (var i = 0; i < N; i++) { f += dist(a[i], b[i]); r += dist(a[i], b[N - 1 - i]); } return Math.min(f, r) / N; }
  // いちばん ずれの少ない線の組み合わせ（書き順は問わない）。ハンガリー法
  function match(C) {
    var n = C.length, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
    for (var i = 1; i <= n; i++) {
      p[0] = i; var j0 = 0, mn = Array(n + 1).fill(1e9), used = Array(n + 1).fill(false);
      do { used[j0] = true; var i0 = p[j0], dl = 1e9, j1 = 0; for (var j = 1; j <= n; j++) if (!used[j]) { var c = C[i0 - 1][j - 1] - u[i0] - v[j]; if (c < mn[j]) { mn[j] = c; way[j] = j0; } if (mn[j] < dl) { dl = mn[j]; j1 = j; } } for (j = 0; j <= n; j++) if (used[j]) { u[p[j]] += dl; v[j] -= dl; } else mn[j] -= dl; j0 = j1; } while (p[j0]);
      do { var j2 = way[j0]; p[j0] = p[j2]; j0 = j2; } while (j0);
    }
    var r = Array(n); for (var k = 1; k <= n; k++) r[p[k] - 1] = k - 1; return r;
  }
  // a の線それぞれが b のどこかに乗っているか（つなげ書き・分け書き用）。はなれた点を重く見る
  function cover(a, b) { return a.map(function (l) { var d = l.map(function (p) { var m = 1e9; b.forEach(function (k) { for (var i = 0; i < k.length; i++) m = Math.min(m, dist(p, k[i])); }); return m; }); var s = d.slice().sort(function (x, y) { return y - x; }); return (s[0] + s[1] + s[2] + d.reduce(function (x, y) { return x + y; }, 0) / d.length) / 4; }); }
  function mean(l) { return l.reduce(function (x, y) { return x + y; }, 0) / l.length; }
  // ずれ：d 全体の平均、top いちばん離れた線
  function gap(T, U) {
    if (T.length === U.length) {
      var C = T.map(function (t) { return U.map(function (u) { return pair(t, u); }); }), m = match(C), l = m.map(function (j, i) { return C[i][j]; });
      return { d: mean(l), top: Math.max.apply(null, l), same: true, l: l };
    }
    var a = cover(T, U), b = cover(U, T), n = Math.abs(T.length - U.length);
    return { d: Math.max(mean(a), mean(b)) * 1.3 + n * 1.2, top: Math.max.apply(null, a.concat(b)) * 1.3, same: false };
  }
  function ready(ls) { return fit(ls).map(function (l) { return even(l, N); }); }
  // 字の形の特ちょう：7×7のますごとに、どの向きの線がどれだけあるか（書き順・画数のちがいに左右されない）
  var S = 7;
  function shape(R) {
    var f = new Float32Array(S * S * 4), sum = 0, i;
    R.forEach(function (l) {
      for (var i = 1; i < l.length; i++) {
        var dx = l[i][0] - l[i - 1][0], dy = l[i][1] - l[i - 1][1], L = Math.hypot(dx, dy); if (!L) continue;
        var k = Math.max(1, Math.round(L / 4)), a = Math.atan2(dy, dx); if (a < 0) a += Math.PI; a = a / Math.PI * 4; var a0 = Math.floor(a) % 4, a1 = (a0 + 1) % 4, w = a - Math.floor(a);
        for (var j = 0; j < k; j++) {
          var t = (j + 0.5) / k, x = (l[i - 1][0] + dx * t + 50) / 100 * (S - 1), y = (l[i - 1][1] + dy * t + 50) / 100 * (S - 1);
          for (var v = 0; v < S; v++) { var wy = Math.exp(-(y - v) * (y - v) / 1.1); if (wy < 0.02) continue; for (var u = 0; u < S; u++) { var q = wy * Math.exp(-(x - u) * (x - u) / 1.1) * L / k, c = (v * S + u) * 4; f[c + a0] += q * (1 - w); f[c + a1] += q * w; } }
        }
      }
    });
    for (i = 0; i < f.length; i++) { f[i] = Math.sqrt(f[i]); sum += f[i] * f[i]; } sum = Math.sqrt(sum) || 1; for (i = 0; i < f.length; i++) f[i] /= sum;
    return f;
  }
  function like(a, b) { for (var s = 0, i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  function prep(t) { if (!t.F) { t.R = ready(t); t.F = shape(t.R); } return t; }
  // 書いた線のうち、画数より多い ごく短い線（手のひらや 指が さわっただけの点）を外す
  function clean(tpl, ink) {
    ink = ink.filter(function (l) { return l.length; }); var n = ink.length - tpl.length; if (n < 1) return ink;
    var L = ink.map(function (l, i) { for (var s = 0, k = 1; k < l.length; k++) s += dist(l[k], l[k - 1]); return [s, i]; }).filter(function (a) { return a[0] < LIM.speck; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, n).map(function (a) { return a[1]; });
    return ink.filter(function (l, i) { return L.indexOf(i) < 0; });
  }
  // 読めるかどうかで決める（?v=68〜）。形のくずれ・大きさ・かたむき・つなぎ目・書き順では外さない。外すのは、ほかの字に見える・大事な線が足りない・なぐり書き の時だけ
  // 手がさわった点が まじることがあるので、ごく短い線を外した形でも比べ、よい方をとる
  function judge(tpl, ink, others) {
    ink = clean(tpl, ink); if (!ink.length) return { g: 'miss', d: 100 };
    var a = look1(tpl, ink, others), k = ink.filter(function (l) { return size(l) >= LIM.speck; }); if (a.g !== 'miss' || a.near || !k.length || k.length === ink.length) return a;
    var b = look1(tpl, k, others); return b.g !== 'miss' ? b : a;
  }
  function size(l) { for (var s = 0, k = 1; k < l.length; k++) s += dist(l[k], l[k - 1]); return s; }
  function top(l) { return Math.max.apply(null, l); }
  function sum(R) { return R.reduce(function (v, l) { return v + size(l); }, 0); }
  function look1(tpl, ink, others) {
    var U = ready(ink), F = shape(U), T = prep(tpl).R, g = gap(T, U), me = like(F, tpl.F), best = me, near = null, nx = null, nv = me - READ.twin, dn = U.length - T.length, ab = Math.abs(dn);
    (others || []).forEach(function (o) { if (o === tpl) return; var v = like(F, prep(o).F); if (v > best) { best = v; near = o; } if (dn && v > nv && o.length === U.length) { nv = v; nx = o; } });
    if (nx && gap(nx.R, U).d < g.d * READ.count) near = nx;   // 形はほぼ同じで、画数も線の位置も ほかの字に合う（ぴ と び、日 と 目）
    // 似た漢字どうし（大と犬、石と右）は、形の近さがほぼ同じなので線の位置でも比べる
    var dm = best - me, gn = near && Math.abs(near.length - U.length) < 3 ? gap(near.R, U).d : 99, ne = near && gn < g.d * (dn && near.length === U.length ? READ.fit : READ.rival), rival = near && (dm > LIM.rival || (dm > LIM.close && Math.abs(near.length - U.length) <= ab && gn < g.d * 0.8));
    var ok = !(rival || ne && dn || me < (g.same && g.d <= LIM.near ? LIM.like2 : LIM.like) || ab > Math.max(1, T.length * 0.25) || g.d > (g.same ? LIM.miss : LIM.missN) || g.top > (g.same ? LIM.top : LIM.topN));
    if (!ok && ab < 3) {
      var cT = top(cover(T, U)), cU = top(cover(U, T)), R = READ, less = dn < 0 && (cT > R.lessC || sum(U) < sum(T) * R.lessL);   // less＝線が足りず、つなげて書いたのでもない
      ok = !less && !ne && sum(U) < sum(T) * R.longL && ((dm <= R.dm && me >= R.me && (g.same ? cT <= R.cT && cU <= R.cU && g.d <= R.d : cT <= R.nC && cU <= R.nU && g.d <= R.nD)) || (dm <= R.sure && me >= R.sureMe && cT <= R.sT && cU <= R.sU));
      if (ok) near = null;
    }
    return { g: !ok ? 'miss' : g.same && g.d <= LIM.good ? 'good' : 'ok', d: Math.round(g.d * 10) / 10, top: Math.round(g.top), like: me, near: !ok && (rival || ne) ? near : null };
  }
  // 書き順と向きが お手本どおりか（ひらがな用）。画数がちがえば false。点のような短い線は、順番だけ見て向きは見ない
  function order(tpl, ink) {
    ink = clean(tpl, ink); if (ink.length !== tpl.length) return false;
    var A = ready(tpl), B = ready(ink), n = A.length, len = function (l) { return dist(l[0], l[N - 1]); }, go = function (a, b) { var f = 0; for (var i = 0; i < N; i++) f += dist(a[i], b[i]); return f / N; };
    var m = match(A.map(function (a) { return B.map(function (b) { return pair(a, b); }); }));
    for (var i = 0; i < n; i++) {
      if (m[i] !== i && pair(A[i], B[i]) > pair(A[i], B[m[i]]) + 6) return false;
      if (len(A[i]) > 14 && go(A[i], B[i]) > go(A[i], B[i].slice().reverse()) + 2) return false;
    }
    return true;
  }
  // 書き順のちがう所を1つだけ見つける（本人 2026-12-30）。合格・不合格には使わない
  // → { ok: true } 合っている／{ ok: false, i: お手本の何画目（0〜）, t: 'order' 順番 | 'dir' 線の向き }／null 自信が無い（つなげて書いた・画数がちがう・形が大きくずれている・どちらとも言える）。null の時は、画面でも記録でも何も言わない
  // k＝字。人や教科書で順番が分かれる字（ALT）は、順番は見ず 向きだけ見る。糸へんは4画目と5画目が分かれる（KanjiVG と animCJK の642字を比べて、ちがったのは糸へんの14字だけ）
  // turn＝逆から書いた時のずれ（これより小さい点や短い線は、向きを見ない）、dirS＝そのうちどれだけ逆に近ければ「逆向き」と言うか、sure＝その順番ではないと言い切るための差
  var JUN = { top: 32, mean: 22, sure: 13, turn: 11, dirS: 0.6 }, /*ADULT*/ALT = '上点店耳取最職聞必発登感馬駅験無', ITO = '紙組絵線細終級緑練給結縄続約'/*END*/;
  function jun(tpl, ink, k) {
    ink = clean(tpl, ink); var n = tpl.length, i, j; if (!n || ink.length !== n) return null;
    var A = ready(tpl), B = ready(ink), C = A.map(function (a) { return B.map(function (b) { return pair(a, b); }); }), m = match(C), sum1 = function (m) { return m.reduce(function (v, j, i) { return v + C[i][j]; }, 0); }, all = sum1(m), l = m.map(function (j, i) { return C[i][j]; });
    if (top(l) > JUN.top || all / n > JUN.mean) return null;
    for (i = 0; i < n; i++) { var za = size(A[i]), zb = size(B[m[i]]); if (za > 14 && zb < za * 0.45 || zb > 25 && zb > za * 1.9) return null; }   // 2画がつながり、余分な点が入ると、画数だけは合ってしまう。長さが大きくちがう線があれば言わない
    var w = m.slice(), bad = -1, rev = -1; if (ITO.indexOf(k) >= 0 && w[3] === 4 && w[4] === 3) { w[3] = 3; w[4] = 4; }   // w＝お手本の i 画目を、何番目に書いたか
    for (i = 0; i < n; i++) if (w[i] !== i) { bad = i; break; }
    if (bad >= 0) {
      if (ALT.indexOf(k) >= 0) return null;
      if (w.every(function (j, i) { return j === i || size(A[i]) < 22; })) return null;   // 点どうし（゛ など）の前後は言わない
      var D = C.map(function (r, i) { return i === bad ? r.map(function (v, j) { return j === bad ? v : 1e5; }) : r; }); if (sum1(match(D)) - all < JUN.sure) return null;   // 「その線を、その順番で書いた」と見ても ほとんど変わらないなら、言わない
      if (l[bad] > 22) return null;
    }
    for (i = 0; i < n; i++) {
      var a = A[i], b = B[m[i]], L = 0, f = 0, r = 0; for (j = 0; j < N; j++) { L += dist(a[j], a[N - 1 - j]) / N; f += dist(a[j], b[j]) / N; r += dist(a[j], b[N - 1 - j]) / N; }
      if (L < JUN.turn) continue; if (f > r + L * JUN.dirS) { rev = i; break; } if (f > r + 1) return null;
    }
    return bad >= 0 && (rev < 0 || bad <= rev) ? { ok: false, i: bad, t: 'order' } : rev >= 0 ? { ok: false, i: rev, t: 'dir' } : { ok: true };
  }
  // どこが くずれたか（いちばん直すと良くなる1つだけ）。判定（judge）の点は変えない。画面に出す言葉は write.js の TIP
  // → null か { t, i: お手本の何画目か（0〜。全体のことなら -1）, d: 動かす向き 'u'|'d'|'l'|'r' }。t：small 小さい／less 線が足りない／more 線が多い／short 短い／long 長い／pos 場所／tilt 向き／form 曲がり方／order 書き順（ord を渡したときだけ）
  // 左右が反対の字（鏡の字）か（本人 2027-01-02「くを反対に書く」）。お手本を左右反対にした形の方が、線の場所も形も はっきり近い時だけ true。反対でも あまり変わらない字（す・ふ・ま・り）は いつも false
  var MIR = { self: 15, d: 0.75, like: 0.05 };
  function kagami(tpl, ink) {
    ink = clean(tpl, ink); if (ink.length !== tpl.length) return false; var T = prep(tpl), M = T.M = T.M || prep(tpl.map(function (l) { return l.map(function (p) { return [109 - p[0], p[1]]; }); })); if (gap(T.R, M.R).d < MIR.self) return false;
    var U = ready(ink), F = shape(U); return gap(M.R, U).d < gap(T.R, U).d * MIR.d && like(F, M.F) > like(F, T.F) + MIR.like;
  }
  function look(tpl, ink, ord) {
    ink = clean(tpl, ink); if (!ink.length) return null; var n = tpl.length, box = function (ls) { var x = [], y = []; ls.forEach(function (l) { l.forEach(function (p) { x.push(p[0]); y.push(p[1]); }); }); return Math.max(Math.max.apply(null, x) - Math.min.apply(null, x), Math.max.apply(null, y) - Math.min.apply(null, y)); };
    if (box(ink) < box(tpl) * 0.45) return { t: 'small', i: -1 };
    var A = ready(tpl), B = ready(ink);
    if (ink.length < n) { var c = cover(A, B), i = c.indexOf(Math.max.apply(null, c)); return { t: 'less', i: c[i] > 9 ? i : -1 }; }   // どこにも乗っていない線が無ければ、2つの線をつなげて書いた
    if (ink.length > n) return { t: 'more', i: -1 };
    var C = A.map(function (a) { return B.map(function (b) { return pair(a, b); }); }), m = match(C), best = null, len = function (l) { for (var s = 0, k = 1; k < l.length; k++) s += dist(l[k], l[k - 1]); return s; }, mid = function (l) { return [mean(l.map(function (p) { return p[0]; })), mean(l.map(function (p) { return p[1]; }))]; };
    A.forEach(function (a, i) {
      var b = B[m[i]], f = 0, r = 0; for (var k = 0; k < N; k++) { f += dist(a[k], b[k]); r += dist(a[k], b[N - 1 - k]); } if (r < f) b = b.slice().reverse();
      var la = len(a), lb = len(b), ca = mid(a), cb = mid(b), dx = ca[0] - cb[0], dy = ca[1] - cb[1], q = lb / la, ang = Math.atan2(a[N - 1][1] - a[0][1], a[N - 1][0] - a[0][0]) - Math.atan2(b[N - 1][1] - b[0][1], b[N - 1][0] - b[0][0]); ang = Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))); if (dist(a[0], a[N - 1]) < la * 0.4) ang = 0;
      var bow = a.reduce(function (s, p, k) { return s + dist([p[0] - ca[0], p[1] - ca[1]], [b[k][0] - cb[0], b[k][1] - cb[1]]); }, 0) / N;
      [['pos', Math.hypot(dx, dy), 9], [q < 1 ? 'short' : 'long', Math.abs(lb - la) / 3, q < 0.72 || q > 1.35 ? 5 : 1e9], ['tilt', Math.sin(Math.min(ang, 1.57)) * la / 3.4, ang > 0.3 ? 5 : 1e9], ['form', bow * 0.95, 6]].forEach(function (x) { if (x[1] > x[2] && (!best || x[1] > best.v)) best = { t: x[0], i: i, v: x[1], d: x[0] === 'pos' ? Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u' : undefined }; });
    });
    if (best) { delete best.v; if (!best.d) delete best.d; return best; }
    return ord && !order(tpl, ink) ? { t: 'order', i: -1 } : null;
  }
  // 書いた線を短い文字にする（1本8点まで）。この端末の記録と、本人だけの控えに入れる
  function pack(ink) { return ink.slice(0, 30).map(function (l) { return even(l, Math.min(8, Math.max(2, l.length))).map(function (p) { return String.fromCharCode(0xA1 + Math.max(0, Math.min(109, Math.round(p[0]))), 0xA1 + Math.max(0, Math.min(109, Math.round(p[1])))); }).join(''); }); }
  // ひらがな：{ words: [[単語, 絵文字]…], ch: { あ: { k, s: 線 } } }
  function kana(J) { var r = {}; Object.keys(J.list).forEach(function (k) { r[k] = { k: k, s: J.list[k].map(unpack) }; }); return { words: J.words, ch: r }; }
  // データを読みこんだ形にする：{ 山: { k, g: 学年, pre, yomi, post, s: 線 } }
  function load(J) { var r = {}; Object.keys(J.list).forEach(function (k) { var x = J.list[k], m = /^(.*)\[(.+)\](.*)$/.exec(x[1]); r[k] = { k: k, g: x[0], pre: m[1], yomi: m[2], post: m[3], s: x[2].map(unpack) }; }); return r; }
  // 2〜3文字の言葉（data/words.json）。漢字は J、送り仮名は KN（kana() の ch）にある物だけ。g＝いちばん上の学年、x＝字ごとの線（ひらがなは kn: 1、all はくらべる相手）、h＝漢字だけの並び
  function words(W, J, KN) { KN = KN || {}; var ka = Object.keys(KN).map(function (c) { return KN[c].s; }), one = function (c) { return J[c] || { k: c, s: KN[c].s, kn: 1, all: ka }; }; return W.list.filter(function (w) { return w[0].split('').every(function (c) { return J[c] || KN[c]; }); }).map(function (w) { var m = /^(.*)\[(.+)\](.*)$/.exec(w[1]), h = w[0].split('').filter(function (c) { return J[c]; }); return { w: w[0], h: h, x: w[0].split('').map(one), g: Math.max.apply(null, h.map(function (c) { return J[c].g; })), pre: m[1], yomi: m[2], post: m[3] }; }); }
  var api = { load: load, words: words, kana: kana, order: order, jun: jun, judge: judge, look: look, kagami: kagami, pack: pack, unpack: unpack, LIM: LIM, even: even, _: { gap: gap, ready: ready, clean: clean } };
  if (typeof module !== 'undefined') module.exports = api; else root.Kanji = api;
})(typeof window !== 'undefined' ? window : this);
