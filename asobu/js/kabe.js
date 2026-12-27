// 宿題のまとめ（壁に貼る紙）。食べさせた紙の問題・正しい答え・次にねらうことを、1人1日 A4 1枚に収める。
// 読むのは kiroku.js のその日の記録（b:'pk'）だけ。まちがえた問題は大きく、できた問題は小さく並べ、多い日は字を小さくして必ず1枚にする。
// きょうだいも見る場所に貼るので、点数・正解の数・まちがいの数・まちがえて選んだ答えは書かない。言うのは、記録から分かることだけ。
(function (root) {
  'use strict';
  var A4 = root.A4, K4 = A4 && A4.kit, L = K4 && K4.L, IW = K4 && K4.IW, SUB = '#5a4e40', LINE = K4 && K4.LINE, OK = '#17713a', GO = '#a84c00', TOP = 88, BOT = 2270;
  var CALC = /^\s*(\d+(?:\.\d+)?)\s*([＋−×÷])\s*(\d+(?:\.\d+)?)\s*(?:(?:の\s*答え)?は[？?]?|＝\s*[□？?]?)?\s*$/;
  // 式なら [, 左, 記号, 右]。半角の記号は全角にそろえてから見る
  function calc(t) { return CALC.exec(bare(t).replace(/[+]/g, '＋').replace(/[-–ー]/g, '−').replace(/[x*]/g, '×').replace(/[\/]/g, '÷').replace(/=/g, '＝')); }
  function bare(t) { return String(t).replace(/《[^》]*》/g, ''); }

  // ---- 記録 → 問題 ---- 同じ問題は1つに。miss＝今日1回でもまちがえた・ヒントを見た。sim＝紙に無い類題は入れない
  function items(list) {
    var at = {}, l = []; (list || []).filter(function (e) { return e.b === 'pk' && !e.sim && !e.ts && e.q; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (e) {
      var p = at[e.k], w = (e.w || []).slice(); if (p && p.ok || !p && !e.ok && !w.length) return;   // 正解した後にもう一度出た分と、見ただけで答えていない物は入れない
      if (!p) { p = at[e.k] = { k: e.k, st: e.st, i: +String(e.k).split(':')[1] || 0, q: e.q, a: e.a, c: e.c, how: e.see && e.see.lines && e.see.lines[0] || '', w: [], pt: e.pt || '', m: e.m || '' }; l.push(p); }
      if (w.length || e.h) p.miss = 1;   // ヒントだけの時は w が空
      p.w = p.w.concat(w); p.ok = e.ok;
    });
    var od = {}; l.forEach(function (p) { if (!(p.st in od)) od[p.st] = Object.keys(od).length; }); return l.sort(function (a, b) { return od[a.st] - od[b.st] || a.i - b.i; });
  }

  // ---- 課題の分け方 ---- 式は形で分ける。ほかは、紙を読んだ時の「ねらい」（m）→ 問いの形 → 紙の題名
  function digs(a, b, f) { for (; a || b; a = Math.floor(a / 10), b = Math.floor(b / 10)) if (f(a % 10, b % 10)) return true; return false; }
  function kind(p) {
    var x = calc(p.q), a, b, big; if (x) {
      if (/\./.test(x[1] + x[3])) return { n: '小数の計算', t: /[＋−]/.test(x[2]) ? '小数点の場所を、そろえて書こう。' : '小数点の場所を、さいごに もう一度 見よう。' }; a = +x[1]; b = +x[3]; big = Math.max(a, b) > 99 ? '大きな数の ' : a > 9 && b > 9 ? '2けたの ' : '';
      if (x[2] === '＋') { if (digs(a, b, function (i, j) { return i + j > 9; })) return { n: 'くり上がりのある ' + big + 'たし算', t: a > 9 || b > 9 ? 'くり上がりの1を、小さく書いてから たそう。' : '10のまとまりを作ってから、のこりを たそう。' }; return { n: (big ? 'くり上がりのない ' : '') + big + 'たし算', t: '声に出して、もう一度 たしてみよう。' }; }
      if (x[2] === '−') {
        if (!digs(a, b, function (i, j) { return i < j; })) return { n: (big ? 'くり下がりのない ' : '') + big + 'ひき算', t: '答えに ひいた数をたして、もとの数に もどるか見よう。' };
        return { n: 'くり下がりのある ' + big + 'ひき算', t: a % 10 >= b % 10 ? 'ひけない時は、1つ上の位から もらおう。' : Math.floor(a / 10) % 10 || a < 100 ? '一の位が ひけない時は、十の位から 10 もらおう。' : '十の位が 0の時は、百の位から じゅんに もらおう。' };
      }
      if (x[2] === '×') return !a || !b ? { n: '0の かけ算', t: '0に 何をかけても、答えは 0。' } : a < 10 && b < 10 ? { n: a + 'のだんの 九九', t: a + 'のだんを、声に出して 3回 言ってみよう。' } : a % 10 === 0 && b < 10 || b % 10 === 0 && a < 10 ? { n: '10や 100の かけ算', t: '10が 何こ分かを 考えよう。' } : { n: '大きな数の かけ算', t: '位ごとに分けて かけてから、合わせよう。' };
      return /あまり/.test(p.a) ? { n: 'あまりのある わり算', t: 'あまりが、わる数より 小さいか 見よう。' } : { n: 'わり算', t: b < 10 && a / b < 10 ? b + 'のだんの九九で、答えを たしかめよう。' : '答えに わる数をかけて、たしかめよう。' };
    }
    var q = bare(p.q), an = bare(p.a), yomi = /^[ぁ-んァ-ヶー・\s]+$/.test(an) && /(読み|よみ)(方|かた|がな)?[\s、」]*[はをがでの？]|読み(する|する)?と|(何|なん|どう)と?[\s、]*(読|よ)(む|み)/.test(q), kaku = /何画|なん画|画数/.test(q), kj = !yomi && !kaku && /漢字|かん字/.test(q) && !/[0-9０-９]/.test(an), bun = /文章題/.test(p.m) || !p.m && !kaku && /[0-9０-９].*[0-9０-９]/.test(q) && /[0-9０-９]/.test(an) && q.length > 18;
    return { n: p.m || (yomi ? '漢字の 読み' : kaku ? '漢字の かく数' : kj ? '漢字' : p.pt || '宿題の問題'), t: bun ? '何を聞いているかに、線を引いてから 考えよう。' : kaku ? '指で なぞって、声に出して 数えよう。' : yomi || kj ? '1回書いて、声に出して 読もう。' : '答えを かくして、もう一度 解いてみよう。' };
  }
  // before＝今日より前の記録（日ごと）。前にまちがえて、今日は1回目でできた問題を見つける
  function think(l, before) {
    var U = {}, us = [], old = {}, good = [], aim = [], said = {}; Object.keys(before || {}).forEach(function (d) { items(before[d]).forEach(function (p) { if (p.w.length) old[p.k] = 1; }); });
    l.forEach(function (p) { var k = kind(p), u = U[k.n]; if (!u) us.push(u = U[k.n] = { n: k.n, t: k.t, l: [], bad: [] }); u.l.push(p); if (p.miss) { if (!u.bad.length) u.t = k.t; u.bad.push(p); } });
    var bad = l.filter(function (p) { return p.miss; }), hint = bad.every(function (p) { return !p.w.length; });
    if (!bad.length) good.push('今日 といた問題は、全部 1回目で できた！');
    if (l.some(function (p) { return !p.miss && old[p.k]; })) good.push('前に まちがえた問題が、今日は 一人で できた！');
    us.filter(function (u) { return bad.length && !u.bad.length && u.l.length > 2; }).sort(function (a, b) { return b.l.length - a.l.length; }).slice(0, 2 - good.length).forEach(function (u) { good.push('今日の「' + u.n + '」は、全部 できた！'); });
    if (bad.length && good.length < 2 && bad.every(function (p) { return p.ok; })) good.push(hint ? 'ヒントを使って、さいごまで できた！' : 'まちがえた問題も、直して できた！');
    if (!good.length) good.push('宿題に、しっかり 取り組んだ！');
    us.filter(function (u) { return u.bad.length; }).sort(function (a, b) { return b.bad.length - a.bad.length || b.bad.length / b.l.length - a.bad.length / a.l.length; }).slice(0, 2).forEach(function (u) { aim.push({ n: u.n, t: said[u.t] ? '' : u.t }); said[u.t] = 1; });
    if (!aim.length) aim.push({ n: '次の ちょうせん', t: 'もう少し むずかしい紙にも ちょうせんしよう。' });
    return { good: good, aim: aim };
  }

  // ---- 紙 ----
  // 「どれ？」の問いは、選ぶ物が無いと意味が通らないので、後ろに付ける
  function face(p) { var c = calc(p.q); return { q: c ? c[1] + ' ' + c[2] + ' ' + c[3] + ' ＝' : p.q + (/どれ|どちら|どっち|えら[びぶんべ]|選[びぶんべ]/.test(p.q) && p.c && p.c.length > 1 ? '（' + p.c.slice().sort().join('・') + '）' : ''), a: p.a, c: !!c }; }
  // 1問を置く。答えは、入れば問いのすぐ右、入らなければ下の行。返すのは高さ
  function one(P, p, x, y, w, z, how, dry) {
    var f = face(p), k = { b: how != null, sp: 1, noruby: P.plain && how == null }, ak = { b: 1, sp: 1, c: OK }, lz = Math.max(22, z * 0.6), lw = 0, hq, wq, line = P.high('あ', 9999, z), ha, wa, h;
    if (!f.c) { P.high('こたえ', 9999, lz, { b: 1, noruby: true }); lw = P.wide + z * 0.35; } hq = P.high(f.q, w, z, k); wq = P.wide; ha = P.high(f.a, w - lw, z, ak); wa = P.wide;
    var tag = function (ax, by) { if (lw) { P.box(ax, by - lz * 1.28, lw - z * 0.12, lz * 1.5, { s: OK, lw: 3, r: 8 }); P.text('こたえ', ax, by - lz * 1.2, lw - z * 0.12, lz, { b: 1, c: OK, al: 'c', noruby: true }); } };
    if (hq < line * 2 && P.high(f.q, 9999, z, k) === hq && wq + z * 0.7 + lw + wa <= w - z * 0.5) { h = Math.max(hq, ha); if (!dry) { var ax = x + wq + z * (f.c ? 0.35 : 0.7); P.text(f.q, x, y + h - hq, w, z, k); tag(ax, y + h - z * 0.3); P.text(f.a, ax + lw, y + h - ha, w, z, ak); } }
    else { h = hq + ha; if (!dry) { P.text(f.q, x, y, w, z, k); tag(x, y + h - z * 0.3); P.text(f.a, x + lw, y + hq, w - lw, z, ak); } }
    if (how) { var hz = Math.max(26, z * 0.6); if (!dry) P.text(how, x, y + h + 4, w, hz, { c: SUB, sp: 1 }); h += P.high(how, w, hz, { sp: 1 }) + 4; }
    return h;
  }
  // n列に並べた時の高さ（行ごとに、いちばん高い物に合わせる）
  function grid(P, l, n, z, how, gap, y, dry) {
    var gx = 28, pad = how != null ? 22 : 0, w = (IW - gx * (n - 1)) / n, t = 0; for (var i = 0; i < l.length; i += n) {
      var r = l.slice(i, i + n), hs = r.map(function (p) { return one(P, p, 0, 0, w - pad * 2, z, how ? p.how : how, true); }), h = Math.max.apply(null, hs) + (pad ? 26 : 0);
      if (!dry) r.forEach(function (p, j) { var x = L + j * (w + gx); if (pad) P.box(x, y + t, w, h, { s: GO, lw: 4 }); one(P, p, x + pad, y + t + (pad ? 10 : 0), w - pad * 2, z, how ? p.how : how); if (!pad) P.line(x, y + t + h + gap / 2, x + w, y + t + h + gap / 2, '#d8cdb8'); });
      t += h + gap;
    } return t;
  }
  // 式は細い列に、文の問題は広い列に分けて、それぞれ いちばん低くなる列の数を選ぶ
  function best(P, l, z, how, gap, most) { var a = l.filter(function (p) { return face(p).c; }), b = l.filter(function (p) { return !face(p).c; }), h = 0, ps = [a, b].filter(function (x) { return x.length; }).map(function (x) { var c = cols(P, x, z, x === a ? how && x.some(function (p) { return p.how; }) && how : how, gap, x === a ? 6 : most); h += c.h; return { l: x, n: c.n, h: c.h }; }); return { h: h, ps: ps }; }
  function put(P, g, z, how, gap, y) { g.ps.forEach(function (q) { grid(P, q.l, q.n, z, how, gap, y); y += q.h; }); }
  function cols(P, l, z, how, gap, most) { var b = null; for (var n = 1; n <= most; n++) { var w = (IW - 28 * (n - 1)) / n - (how != null ? 44 : 0); if (l.some(function (p) { var f = face(p); if (!f.c) return w < z * 7.5; P.high(f.q + 'あ' + f.a, 9999, z, { b: 1 }); return P.wide > w; })) break; var h = grid(P, l, n, z, how, gap, 0, true); if (!b || h < b.h) b = { n: n, h: h }; } return b || { n: 1, h: grid(P, l, 1, z, how, gap, 0, true) }; }
  // 「次に ねらうこと」は、見出しをぬりつぶす（白黒で印刷しても、2つの箱を見分けられるように）
  function boxes(P, T, y, z, dry) {
    var w = (IW - 28) / 2, iw = w - 44, th = 82, put = function (x, l, d) {
      var h = th + 6; l.forEach(function (e) { [[e.n, z, { b: 1, sp: 1 }], [e.t, e.n ? z * 0.86 : z, { b: !e.n, sp: 1 }]].forEach(function (a) { if (!a[0]) return; if (!d) P.text(a[0], x + 22, y + h, iw, a[1], a[2]); h += P.high(a[0], iw, a[1], a[2]); }); h += 10; }); return h + 8;
    }, g = T.good.map(function (t) { return { t: t }; }), h = Math.max(put(0, g, true), put(0, T.aim, true)), X = L + w + 28; if (dry) return h;
    P.box(L, y, w, h, { s: OK, lw: 5 }); P.text('◎ できたこと', L + 22, y + 10, iw, 48, { b: 1, c: OK, noruby: true }); P.box(X, y, w, th, { f: GO }); P.box(X, y + th / 2, w, th / 2, { f: GO, r: 0 }); P.box(X, y, w, h, { s: GO, lw: 5 }); P.text('▶ つぎに ねらうこと', X + 22, y + 10, iw, 48, { b: 1, c: '#fff', noruby: true });
    put(L, g); put(X, T.aim); return h;
  }
  function head(P, t, y, z) { P.box(L, y + 22, 12, z + 6, { f: '#ff8a1f', r: 5 }); return P.text(t, L + 28, y, IW - 28, z, { b: 1 }); }

  // 大きい字から順に試し、1枚に入った所で決める。できた問題の字を先に小さくする
  function plan(P, D) {
    var bad = D.l.filter(function (p) { return p.miss; }), ok = D.l.filter(function (p) { return !p.miss; }), k, how, cut = 0, plain = 0, S, ab = 0, ao = 0, at = 0, tight = 0, lo = function () { return Math.max(tight ? 24 : 28, 72 - k * 4); };
    var fit = function () {
      var zb = Math.max(34, Math.min(80, 80 - (k - 4) * 5)) + ab, zo = lo() + ao, zt = (tight ? 40 : Math.max(48, 58 - k)) + at, y = TOP + 130, r = { zb: zb, zo: zo, zt: zt, bad: bad, ok: ok.slice(0, ok.length - cut), cut: cut, how: how, plain: plain }; P.plain = plain;
      r.yt = y; y += boxes(P, D.T, y, zt, true) + 26; if (bad.length) { r.yb = y; y += P.high('問題', IW, 40, { b: 1 }) + 10; r.gb = best(P, bad, zb, how, 16, 3); y += r.gb.h + 10; } if (r.ok.length) { r.yo = y; y += P.high('問題', IW, 40, { b: 1 }) + 6; r.go = best(P, r.ok, zo, null, 12, 5); y += r.go.h; } if (cut) { r.yc = y; y += 50; } r.end = y; return y <= BOT ? r : null;
    };
    // 入った後に、すき間の分だけ字を大きくする（できた問題が小さすぎる時は、そちらから）
    var grow = function (s) { var t; if (s.go) while (s.zo + 1 <= Math.min(72, s.zb * 0.9) && (ao += 1, t = fit())) s = t; ao = s.go ? s.zo - lo() : 0; if (s.gb) while (s.zb < 80 && (ab += 1, t = fit())) s = t; ab = s.zb - Math.max(34, Math.min(80, 80 - (k - 4) * 5)); while (s.zt < 68 && (at += 1, t = fit())) s = t; return s; };
    for (how = 1; how >= 0; how--) for (k = 0; k <= 13; k++) if ((S = fit())) return grow(S);
    // 問題が多い日：先に箱の字とできた問題の字を小さくし、それでも入らなければ できた問題のふりがなを外す。最後の手段だけ、数で書く
    how = 0; tight = 1; for (plain = 0; plain < 2; plain++) for (k = 9; k <= 13; k++) if ((S = fit())) return grow(S);
    k = 13; plain = 1;
    for (cut = 1; cut <= ok.length; cut++) if ((S = fit())) return S;
    while (bad.length > 1) { bad = bad.slice(0, -1); D.over = (D.over || 0) + 1; cut = ok.length; if ((S = fit())) return S; } return fit();
  }
  async function draw(P, D) {
    var d = D.day.split('-').map(Number), S = plan(P, D); D.S = S; P.text('宿題の まとめ', L, TOP - 20, IW * 0.6, 68, { b: 1 }); P.text(d[1] + '月' + d[2] + '日', L + IW * 0.5, TOP - 18, IW * 0.5, 54, { al: 'r', b: 1, noruby: true }); P.text(D.name + 'さん', L + IW * 0.5, TOP + 58, IW * 0.5, 40, { al: 'r', b: 1, noruby: true });
    boxes(P, D.T, S.yt, S.zt);
    if (S.gb) { var h = head(P, 'もう一度 見る問題', S.yb, 40); put(P, S.gb, S.zb, S.how, 16, S.yb + h + 10); }
    if (S.go) { h = head(P, S.gb ? '一人で できた問題' : '今日の 問題', S.yo, 40); P.plain = S.plain; put(P, S.go, S.zo, null, 12, S.yo + h + 6); P.plain = 0; }
    if (S.cut || D.over) P.text('ほかに ' + (S.cut + (D.over || 0)) + '問 とりくみました。', L, S.yc || S.end, IW, 28, { c: SUB, al: 'r' });
  }
  // o＝{ day, name, before }。その日に紙の問題を解いていなければ null
  async function sheet(list, o) {
    var l = items(list); if (!l.length) return null; var D = { l: l, T: think(l, o.before), day: o.day, name: o.name }, P = K4.Paper({ ruby: true, foot: '', by: '', bare: 1 }), pages = await P.run(function (p) { D.over = 0; return draw(p, D); });
    return { pages: pages, blob: await K4.pdf(pages), n: l.length, S: D.S, T: D.T };
  }
  var Kabe = { items: items, kind: kind, think: think, sheet: sheet, has: function (list) { return items(list).length > 0; } };
  if (typeof module !== 'undefined') module.exports = Kabe; else root.Kabe = Kabe;
})(typeof window !== 'undefined' ? window : this);
