// 「教えた」の印（2026-12-30、本人依頼）。大人が教えて解いた1問を、「1人でできた」に数えないための部品。計算だけで、画面・音・保存には触らない
// ・印の付いた問題：段の上げ下げ・続けて合った数・「3回できたらマスター」・紙の「1回目で合った日」・できるようになった物 を、その問題の前へ戻す。まちがいにも数えない。次の日に、同じ問題（同じ種類）をもう一度出す
// ・減らさない物：経験値・コイン・たまご・攻撃・ボスの扉・今日の分（ヤギ）。付けても外しても、画面に責める言葉や赤い印は出さない
// ・後からでも付け外しできる（新しい方から SHOW 問）。間に解いた問題は、前の値から計算し直す
// しくみ：core.js の「1問の結果を入れる所」を hook で包み、学びの記録（下の units）だけ、1問ごとに前と後を書きとめる。s.osh＝その控え（新しい KEEP 問）、s.osn＝いま出ている問題 { k, on: 印 }
//   控え { k 問題, t 時こく, d 日, n 一覧に出す言葉, s 秒, r 1回目に合ったか, q: 1＝途中でやめた, os: 1＝印, ids: くわしい記録の鍵, call: 呼んだ計算, ch: { 欄: [前, 後] }, or: はじめの ch, dd: 正解の数に足した分, rt: 今日の出し直しに入れた問題 }
(function (root) {
  'use strict';
  var KEEP = 8, SHOW = 5, SEP = '\t';
  // 1つずつ見る欄。[道, その下を何段 分けるか]
  var MAP = [[['hero', 'st'], 1], [['hero', 'kan'], 1], [['hero', 'kana'], 1], [['hero', 'miss'], 0], [['small', 'lv'], 1], [['small', 'fl'], 1], [['small', 'last'], 0], [['sub'], 1], [['subSt'], 1], [['nao', 'l'], 1], [['nao', 'q'], 0], [['ms'], 1], [['got'], 1], [['best'], 1], [['pack', 'st'], 2], [['kanR'], 0], [['ans'], 0], [['rd'], 0], [['wm'], 0]];
  var LV = ['now', 'up', 'bad', 'run', 'adv', 'fd', 'hot'];   // 算数の段は、7つで1組（1つだけ戻すと合わなくなる）
  // 包む所：名前 → r（1問の結果）が何番目の引数か。END＝ここで1問が終わる
  var END = { packDone: 0, subDone: 0, subFight: 1, quizDone: 2, smallFight: 1, smallDone: 1, sanDone: 0, kanjiDone: 0, kanjiWordDone: 0, kanaDone: 0 }, MID = ['askLog', 'readLog', 'kanjiPaper', 'wrote', 'pend'];

  function cp(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function str(v) { return v === undefined ? null : JSON.stringify(v); }
  function no(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
  function units(s) {
    var o = {}; function put(p, v) { if (v !== undefined) o[p.join(SEP)] = str(v); }
    MAP.forEach(function (m) { var v = m[0].reduce(function (a, k) { return a == null ? a : a[k]; }, s); if (v == null) return; (function go(p, x, n) { if (!n) return put(p, x); if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { go(p.concat(k), x[k], n - 1); }); })(m[0], v, m[1]); });
    if (s.hero) o['hero' + SEP + '*'] = str(lvl(s.hero)); return o;
  }
  function lvl(h) { var o = {}; LV.forEach(function (k) { if (h[k] !== undefined) o[k] = h[k]; }); return o; }
  function get(s, u) { var p = u.split(SEP); if (p[1] === '*') return str(lvl(s.hero)); return str(p.reduce(function (a, k) { return a == null ? undefined : a[k]; }, s)); }
  function set(s, u, t) {
    var p = u.split(SEP), v = t === null ? undefined : JSON.parse(t), a = s, i; if (p[1] === '*') { LV.forEach(function (k) { if (v && k in v) s.hero[k] = v[k]; else delete s.hero[k]; }); return; }
    for (i = 0; i < p.length - 1; i++) { if (a[p[i]] == null) { if (v === undefined) return; a[p[i]] = {}; } a = a[p[i]]; } if (v === undefined) delete a[p[i]]; else a[p[i]] = v;
  }
  function diff(a, b) { var o = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (u) { var x = u in a ? a[u] : null, y = u in b ? b[u] : null; if (x !== y) o[u] = [x, y]; }); return o; }
  function days(s, d) { return s.quiz && s.quiz.days && s.quiz.days[d] || {}; }
  var CNT = ['ok', 'sok', 'reOk', 'ko'];
  function cnt(s, d) { var D = days(s, d), o = { all: s.quiz && s.quiz.ok || 0 }; CNT.forEach(function (k) { o[k] = D[k] || 0; }); return o; }

  function make(C) {
    var O = { on: null }, cur = null, deep = 0, note = null;
    // cur＝いま数えている1問 { s, u: 前の値, c, rt, call }。はじめの計算が来た時に、前の値を取る
    function open(s, day) { if (!cur || cur.s !== s) cur = { s: s, u: units(s), call: [], c: null, rt: null }; if (day && !cur.c) { cur.c = cnt(s, day); cur.rt = s.ow && s.ow.d === day ? s.ow.rt.slice() : []; } return cur; }
    function wrap(f) {
      var f0 = C[f], at = END[f]; C[f] = function (s) {
        var a = [].slice.call(arguments, 1), day, r, z; if (deep) return f0.apply(C, arguments); deep++;
        try { r = at == null ? null : a[at]; day = at == null ? '' : a[a.length - 1]; try { open(s, day).call.push([f].concat(cp(f === 'quizDone' || f === 'subFight' || f === 'smallFight' ? [null].concat(a.slice(1)) : a))); } catch (e) { console.error(e); cur = null; }
          z = f0.apply(C, arguments); if (r && cur) try { close(s, r, day); } catch (e) { console.error(e); } if (at != null) { cur = null; note = null; } return z; } finally { deep--; }
      };
    }
    Object.keys(END).concat(MID).forEach(function (f) { if (C[f]) wrap(f); });
    function close(s, r, day) {
      var n = s.osn, k = String(r.k != null ? r.k : (r.list || []).map(function (a) { return a.k; }).join('')), hit = !!(n && n.on && n.k === k), c = cnt(s, day), e = { k: k, t: Date.now(), d: day, n: note && note.n || '', s: Math.round(note && note.s || r.sec || 0), r: (r.right != null ? r.right : r.ok != null ? r.ok : r.g !== 'miss') ? 1 : 0, ids: note && note.ids || [], call: cur.call, ch: diff(cur.u, units(s)), dd: {} };
      if (r.quit) e.q = 1; Object.keys(c).forEach(function (x) { if (c[x] > cur.c[x]) e.dd[x] = c[x] - cur.c[x]; }); var rt = s.ow && s.ow.d === day ? s.ow.rt.filter(function (x) { return cur.rt.indexOf(x) < 0; }) : []; if (rt.length) e.rt = rt;
      var L = s.osh = (s.osh || []).filter(function (x) { return x.d === day; }).concat(e).slice(-KEEP); if (n && n.k === k) delete s.osn; if (hit) mark(s, L.length - 1, true);
    }
    // 前の値 pre から、この1問の後の値を出す。side＝この1問が変えなかった欄の、その時の値（計算の途中で使う）
    function after(s, e, pre, side) {
      var or = e.or, same = Object.keys(or).every(function (u) { return pre[u] === or[u][0]; }), out = {}; if (e.os) return taught(s, e, pre);
      if (same) { Object.keys(pre).forEach(function (u) { out[u] = u in or ? or[u][1] : pre[u]; }); return out; }
      var z = cp(Object.assign({}, s, { osh: undefined, osn: undefined })), a, b; Object.keys(side).forEach(function (u) { set(z, u, side[u]); }); Object.keys(pre).forEach(function (u) { set(z, u, pre[u]); }); a = units(z); deep++;
      try { e.call.forEach(function (c) { var g = cp(c.slice(1)); if (c[0] === 'subFight') C.subDone(z, g[1], g[2]); else C[c[0]].apply(C, [z].concat(g)); }); } finally { deep--; }
      b = units(z); Object.keys(pre).forEach(function (u) { out[u] = u in b ? b[u] : null; }); var d = diff(a, b); Object.keys(d).forEach(function (u) { if (!(u in out)) out[u] = d[u][1]; });
      Object.keys(or).forEach(function (u) { if (u.indexOf('ms' + SEP) || out[u] !== pre[u] || or[u][1] === null) return; var x = JSON.parse(or[u][1]); if ('b' in x) return; var y = JSON.parse(or[u][0]) || {}, w = JSON.parse(pre[u]) || {}; Object.keys(x).forEach(function (k) { if (typeof x[k] === 'number') w[k] = Math.max(0, (w[k] || 0) + x[k] - (y[k] || 0)); }); out[u] = str(w); });   // メモのさそいの数は、足した分だけ動かす
      return out;
    }
    // 印の付いた1問：前の値のまま。ただし「出た」ことだけは残し、次の日にもう一度出す
    function taught(s, e, pre) {
      var t = no(e.d), out = Object.assign({}, pre), J = function (u) { return pre[u] === null ? null : JSON.parse(pre[u]); };
      Object.keys(e.or).forEach(function (u) {
        var p = u.split(SEP), v = J(u), x = e.or[u][1] === null ? null : JSON.parse(e.or[u][1]);
        if (p[0] === 'pack') { v = v || { r: 0, d: '', n: 0, w: 0 }; v.n++; v.d = v.v = e.d; v.q = 0; out[u] = str(v); }
        else if (p[0] === 'ms' && x && 'b' in x) { v = v || { b: 0, due: t + 1, l: [], f: e.d }; v.no = t; if (v.due <= t) v.due = t + 1; out[u] = str(v); }
        else if (p[0] === 'hero' && (p[1] === 'kan' || p[1] === 'kana') && x) { v = v || { b: 0, due: t + 1, n: 0 }; v.no = t; v.day = x.day; v.k = x.k; if (v.due <= t) v.due = t + 1; out[u] = str(v); }
      });
      var c = e.call[e.call.length - 1], r = c[0] === 'quizDone' ? c[3] : c[0] === 'subDone' ? c[1] : c[0] === 'subFight' ? c[2] : null; if (r && !r.small && !r.probe && !r.same && r.sub !== 'pk' && r.sub !== 'q3' && r.step != null) {
        var u = 'nao' + SEP + 'l' + SEP + (r.sub || 'ma') + '|' + r.step + '|' + r.k, v = JSON.parse(u in pre ? pre[u] : get(s, u)) || { i: 0, w: 0 }; v.d = t + 1; out[u] = str(v);
      }
      return out;
    }
    // i 番目の印を付け外しして、そこから後を計算し直す。ほかの物（毎朝の計画など）が間に変えた欄は、触らない
    function mark(s, i, on) {
      var L = s.osh || [], e = L[i], was = {}, now = {}; if (!e || !!e.os === !!on) return false; if (on) e.os = 1; else delete e.os;
      for (var j = i; j < L.length; j++) (function (x) {
        var pre = {}, side = {}, ch = {}, o; x.or = x.or || x.ch; Object.keys(x.ch).forEach(function (u) { pre[u] = u in now && was[u] === x.ch[u][0] ? now[u] : x.ch[u][0]; });
        Object.keys(x.or).forEach(function (u) { if (!(u in pre)) pre[u] = u in now ? now[u] : x.or[u][0]; }); L.slice(j + 1).forEach(function (y) { Object.keys(y.ch).forEach(function (u) { if (!(u in side)) side[u] = y.ch[u][0]; }); }); Object.keys(now).forEach(function (u) { side[u] = now[u]; }); o = after(s, x, pre, side);
        Object.keys(o).forEach(function (u) { var had = u in x.ch, p0 = u in pre ? pre[u] : u in now ? now[u] : get(s, u); if (!(u in was) || had) was[u] = had ? x.ch[u][1] : p0; now[u] = o[u]; ch[u] = [p0, o[u]]; }); x.ch = ch;
      })(L[j]);
      Object.keys(now).forEach(function (u) { if (get(s, u) === was[u]) set(s, u, now[u]); });
      var D = days(s, e.d), g = on ? -1 : 1; Object.keys(e.dd).forEach(function (k) { if (k === 'all') s.quiz.ok = Math.max(0, s.quiz.ok + g * e.dd[k]); else if (D[k] != null) D[k] = Math.max(0, D[k] + g * e.dd[k]); }); if (D.n != null) { D.os = Math.max(0, (D.os || 0) - g); if (!D.os) delete D.os; }
      if (e.rt && s.ow && s.ow.d === e.d) { s.ow.rt = s.ow.rt.filter(function (k) { return e.rt.indexOf(k) < 0; }); if (!on) s.ow.rt = s.ow.rt.concat(e.rt); C.owDay(s, e.d); }
      if (O.on) O.on(e, !!on); return true;
    }
    // ---- 画面から使う物 ----
    // 問題を出した時。同じ問題にもどった時だけ、印を残す
    O.ask = function (s, k) { k = String(k); if (!s.osn || s.osn.k !== k) s.osn = { k: k }; note = null; };
    O.now = function (s) { return !!(s.osn && s.osn.on); };
    O.tap = function (s) { if (!s.osn) return false; if (s.osn.on) delete s.osn.on; else s.osn.on = 1; return O.now(s); };
    O.done = function (s) { delete s.osn; };
    // くわしい記録（kiroku.js）の鍵と、一覧に出す言葉
    O.note = function (e, n, sec) { if (!e || !e.id) return; note = note || { ids: [] }; if (note.ids.indexOf(e.id) < 0) note.ids.push(e.id); if (n && note.ids.length < 2) note.n = n; if (sec) note.s = sec; };
    O.list = function (s, day) { return (s.osh || []).map(function (e, i) { return { i: i, t: e.t, k: e.k, n: e.n || e.k, s: e.s, r: e.r, on: !!e.os, d: e.d, q: e.q }; }).filter(function (e) { return e.d === day && !e.q; }).slice(-SHOW).reverse(); };
    // t＝控えの時こく（番号は、新しい問題が入ると ずれるため）
    O.mark = function (s, t, on) { var i = (s.osh || []).findIndex(function (e) { return e.t === t; }); return i >= 0 && mark(s, i, on); };
    return O;
  }
  var X = { make: make, units: units, SHOW: SHOW, KEEP: KEEP }; if (typeof module !== 'undefined') module.exports = X; else root.Oshi = X;
})(typeof window === 'undefined' ? globalThis : window);
