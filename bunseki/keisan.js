// 弱点分析の計算（画面に触らない）。data＝Apps Script の anaGet の返事、o＝設定、MO＝模試の問題→章（moshi.json）
(function (root) {
  'use strict';
  var DEF = { x: 1, t: 0, mx: 1, mt: 0, to: 1, look: 'now', days: 0, sort: 'gain' };
  var SUBJ = ['計画', '環境設備', '法規', '構造', '構造計算', '施工'], FEW = 5, MW = 4, PRI = 5;   // MW：模試は4択1問＝一問一答4問分／PRI：解いた数が少ない章は、全体の割合へ寄せる強さ
  function day(t) { return t.slice(0, 10); }
  function num(d) { var p = d.split('/'); return Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5; }
  function monday(d) { var n = num(d), x = new Date(n * 864e5), m = new Date((n - (x.getUTCDay() + 6) % 7) * 864e5); return m.getUTCFullYear() + '/' + ('0' + (m.getUTCMonth() + 1)).slice(-2) + '/' + ('0' + m.getUTCDate()).slice(-2); }
  function chOf(MO, m, k) { var p = k.split('-'), a = (MO[m.pack] || {})[p[0]], c = a && a[p[1]]; return !c ? null : String(c).indexOf('|') > 0 ? c : p[0] + '|' + c; }

  function make(data, o, MO) {
    o = Object.assign({}, DEF, o); MO = MO || {}; var today = num(data.today), from = o.days ? today - o.days + 1 : 0, Q = {}, C = {}, S = {}, W = {}, all = { n: 0, w: 0, o: 0, t: 0, x: 0, never: 0 };
    var bad = function (j) { return j.charAt(0) === '×' ? !!o.x : j === '△' ? !!o.t : false; };
    data.log.forEach(function (r) {
      var q = data.q[r[0]]; if (!q || num(day(r[2])) < from || (r[6] && r[1] !== '○' && !o.to)) return;
      var a = Q[r[0]] = Q[r[0]] || { id: r[0], s: q[0], c: q[1], kw: q[2], q: q[3], n: 0, o: 0, t: 0, x: 0, bad: 0, hist: [] }, j = r[1].charAt(0);
      a.n++; a[j === '○' ? 'o' : j === '△' ? 't' : 'x']++; if (bad(r[1])) a.bad++; a.last = r[1]; a.at = r[2]; a.hist.push(j);
    });
    var ch = function (k) { var c = C[k]; if (!c) { var p = k.split('|'), z = data.cnt[k] || { n: 0, ex: 0 }; c = C[k] = { k: k, s: p[0], c: p[1], all: z.n, ex: z.ex, n: 0, w: 0, o: 0, t: 0, x: 0, ids: [], mn: 0, mw: 0 }; } return c; };
    Object.keys(data.cnt).forEach(ch);
    Object.keys(Q).forEach(function (id) {
      var a = Q[id], c = ch(a.s + '|' + a.c), j = a.last.charAt(0), f = j === '○' ? 'o' : j === '△' ? 't' : 'x'; a.weak = o.look === 'ever' ? a.bad > 0 : bad(a.last);
      [c, all].forEach(function (y) { y.n++; y[f]++; if (a.weak) y.w++; }); if (!a.o) all.never++; if (a.weak) c.ids.push(id);
      String(a.kw || '').split(/[、,，・\s／/]+/).filter(function (w, i, l) { return w.length > 1 && l.indexOf(w) === i; }).forEach(function (w) { var y = W[w] = W[w] || { w: w, n: 0, bad: 0, ids: [], ch: {} }; y.n++; if (a.weak) { y.bad++; y.ids.push(id); y.ch[a.s + '|' + a.c] = 1; } });
    });
    // 模試：対応する章があれば章へ、なければ科目の数だけ
    var newest = {}; data.moshi.forEach(function (m) { if (!newest[m.pack] || newest[m.pack].at < m.at) newest[m.pack] = m; });   // 同じ模試を2回受けたら、章に足すのは新しい方だけ
    var mo = data.moshi.filter(function (m) { return !m.at || !o.days || Math.floor((m.at + 324e5) / 864e5) >= from; }).map(function (m) {
      var r = { t: m.t, no: m.no, score: m.score, at: m.at, n: 0, w: 0, sub: {}, bad: [] };
      Object.keys(m.Q).forEach(function (k) {
        var v = m.Q[k], s = k.split('-')[0], w = !!(!v[0] && o.mx || v[1] && o.mt), y = r.sub[s] = r.sub[s] || { n: 0, ok: 0, t: 0 }, c = chOf(MO, m, k); r.n++; y.n++; if (v[0]) y.ok++; if (v[1]) y.t++; if (!v[0] || v[1]) r.bad.push({ k: k, ok: v[0], t: v[1], ch: c });
        if (c && newest[m.pack] === m && (o.mx || o.mt)) { var z = ch(c); z.mn++; if (w) z.mw++; } if (w) r.w++;
      }); return r;
    }).sort(function (a, b) { return b.at - a.at; });
    var top = {}, p0 = all.n ? all.w / all.n : 0, L = Object.keys(C).map(function (k) {
      var c = C[k], n = c.n + c.mn * MW, w = c.w + c.mw * MW; c.rate = c.n ? c.w / c.n : null; c.few = c.n + c.mn < FEW; c.est = (w + PRI * p0) / (n + PRI); c.per = c.ex / 7; c.gain = c.few ? 0 : c.per * c.est; return c;
    });
    var by = { gain: function (a, b) { return b.gain - a.gain || b.est - a.est; }, rate: function (a, b) { return a.few - b.few || b.est - a.est; }, n: function (a, b) { return b.w - a.w || b.est - a.est; } }; by = by[o.sort] || by.gain;
    SUBJ.concat(L.map(function (c) { return c.s; })).forEach(function (s) { if (S[s]) return; var l = L.filter(function (c) { return c.s === s; }); if (!l.length) return; S[s] = { s: s, ch: l.sort(function (a, b) { return a.c - b.c; }) }; ['all', 'n', 'w', 'o', 't', 'x'].forEach(function (f) { S[s][f] = l.reduce(function (a, c) { return a + c[f]; }, 0); }); });
    // 復習の週ごと（同じ問題をもう一度解いた時の○の割合。設定の期間には左右されない）
    var K = {}; data.log.forEach(function (r) { if (!/復習|控えめ/.test(r[3])) return; var w = monday(day(r[2])), y = K[w] = K[w] || { w: w, n: 0, o: 0, t: 0, x: 0 }; y.n++; y[r[1] === '○' ? 'o' : r[1] === '△' ? 't' : 'x']++; });
    // △の付け方が変わったか：初回の「○でない」のうち△の割合を、最近14日とその前でくらべる
    var F = data.log.filter(function (r) { return r[3] === '初回' && r[1] !== '○'; }), sh = function (l) { return l.length ? l.filter(function (r) { return r[1] === '△'; }).length / l.length : 0; }, end = F.length ? num(day(F[F.length - 1][2])) : 0, late = F.filter(function (r) { return num(day(r[2])) > end - 14; }), ear = F.filter(function (r) { return num(day(r[2])) <= end - 14; });
    return {
      o: o, all: all, subs: Object.keys(S).map(function (s) { return S[s]; }), rank: L.filter(function (c) { return !c.few && c.n && c.w + c.mw > 0; }).sort(by), Q: Q, moshi: mo, weeks: Object.keys(K).sort().map(function (k) { return K[k]; }),
      again: Object.keys(Q).map(function (k) { return Q[k]; }).filter(function (a) { return a.weak && a.bad >= 2; }).sort(function (a, b) { return b.bad - a.bad || a.o - b.o || (a.at < b.at ? 1 : -1); }),
      words: Object.keys(W).map(function (k) { return W[k]; }).filter(function (w) { return w.bad >= 3 && w.bad / w.n > p0; }).sort(function (a, b) { return (b.bad / b.n - p0) * Math.sqrt(b.n) - (a.bad / a.n - p0) * Math.sqrt(a.n); }).filter(function (w) { var n = {}, t; w.ids.forEach(function (i) { var k = Q[i].s + '|' + Q[i].c; n[k] = (n[k] || 0) + 1; if (!t || n[k] > n[t]) t = k; }); return (top[t] = (top[t] || 0) + 1) <= 3; }),   // 1つの章の言葉ばかり並ばないように、章ごとに3つまで
      shift: late.length >= 20 && ear.length >= 20 && sh(late) - sh(ear) >= 0.25 ? { was: sh(ear), now: sh(late) } : null
    };
  }
  var X = { make: make, DEF: DEF, FEW: FEW, MW: MW };
  if (typeof module !== 'undefined') module.exports = X; else root.Keisan = X;
})(this);
