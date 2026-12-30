// 「教えた」の印（2026-12-30、本人依頼）。大人が教えて解いた1問を、「1人でできた」に数えないための部品。計算だけで、画面・音・保存には触らない
// ・印の付いた問題：段の上げ下げ・続けて合った数・「3回できたらマスター」・紙の「1回目で合った日」・できるようになった物 を、その問題の前へ戻す。まちがいにも数えない。次の日に、同じ問題（同じ種類）をもう一度出す
// ・減らさない物：経験値・コイン・たまご・攻撃・ボスの扉・今日の分（ヤギ）。付けても外しても、画面に責める言葉や赤い印は出さない
// ・後からでも付け外しできる（新しい方から SHOW 問）。ほかの問題の記録は、巻き戻さない
// しくみ：core.js の「1問の結果を入れる所」を包み、その1問が変えた欄だけ、前と後を s.osh（新しい KEEP 問）に書きとめる。s.osn＝いま出ている問題 { k, on: 印 }
//   印を付けた時：①その後だれも変えていない欄は、その問題の前の値へ ②後の問題が変えた欄は、足した分（SUM の数）だけ引く ③5さいの段と「3回できたらマスター」は、続きで決まるので、その種類の控えだけを 計算し直す（CHAIN）
//   どの欄も、控えと今の値が合わない時（間に毎朝の計画が入ったなど）は触らない。過去へ全部を巻き戻す形は、記録が乱れるのでやめた（Astra3 の指摘、2026-12-30）
//   控え { k 問題, t 時こく, d 日, n 一覧に出す言葉, s 秒, r 1回目に合ったか, q: 1＝途中でやめた, os: 1＝印, ids: くわしい記録の鍵, ch: { 欄: [前, 後] }, un: 印を付けた時にした事, cs: 続きで決まる物, dd: 日ごとの数に足した分 }
(function (root) {
  'use strict';
  var KEEP = 8, SHOW = 5, SEP = '\t';
  // 1つずつ見る欄。[道, その下を何段 分けるか]。ボスの扉（small.last）・今日の分（ow）・復習の並び（nao.q）は、わざと見ない
  var MAP = [[['hero', 'st'], 1], [['hero', 'kan'], 1], [['hero', 'kana'], 1], [['hero', 'miss'], 0], [['sub'], 1], [['subSt'], 1], [['nao', 'l'], 1], [['got'], 1], [['best'], 1], [['ans', 'c'], 1]];
  var LV = ['now', 'up', 'bad', 'run', 'adv', 'fd', 'hot'];   // 算数の段は、7つで1組（1つだけ戻すと合わなくなる）
  var SUM = { pack: ['r', 'w'], 'hero kan': ['b', 'o', 'co'], 'hero kana': ['b', 'o', 'co'] };
  var CNT = ['n', 'sn', 'ok', 'sok', 're', 'reOk', 'ko', 'kt', 'kok'], BACK = ['ok', 'sok', 're', 'reOk', 'ko', 'kt', 'kok'];
  // 包む所：名前 → r（1問の結果）が何番目の引数か。END＝ここで1問が終わる
  var END = { packDone: 0, subDone: 0, subFight: 1, quizDone: 2, smallFight: 1, smallDone: 1, sanDone: 0, kanjiDone: 0, kanjiWordDone: 0, kanaDone: 0 }, MID = ['askLog', 'pend'];

  function cp(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function str(v) { return v === undefined ? null : JSON.stringify(v); }
  function no(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
  function lvl(h) { var o = {}; LV.forEach(function (k) { if (h[k] !== undefined) o[k] = h[k]; }); return o; }
  function units(s, k) {
    var o = {}, a = String(k).split(':'), z = s.pack && s.pack.st && s.pack.st[a[0]]; function put(p, v) { if (v !== undefined) o[p.join(SEP)] = str(v); }
    MAP.forEach(function (m) { var v = m[0].reduce(function (a, k) { return a == null ? a : a[k]; }, s); if (v == null) return; if (!m[1]) return put(m[0], v); Object.keys(v).forEach(function (k) { put(m[0].concat(k), v[k]); }); });
    if (z && z[a[1]]) put(['pack', 'st', a[0], a[1]], z[a[1]]); if (s.hero) o['hero' + SEP + '*'] = str(lvl(s.hero)); return o;   // 紙は、その1問だけを見る（何千問あっても重くならない）
  }
  function get(s, u) { var p = u.split(SEP); if (p[1] === '*') return str(lvl(s.hero)); return str(p.reduce(function (a, k) { return a == null ? undefined : a[k]; }, s)); }
  function set(s, u, t) {
    var p = u.split(SEP), v = t === null ? undefined : JSON.parse(t), a = s, i; if (p[1] === '*') { LV.forEach(function (k) { if (v && k in v) s.hero[k] = v[k]; else delete s.hero[k]; }); return; }
    for (i = 0; i < p.length - 1; i++) { if (a[p[i]] == null) { if (v === undefined) return; a[p[i]] = {}; } a = a[p[i]]; } if (v === undefined) delete a[p[i]]; else a[p[i]] = v;
  }
  function diff(a, b) { var o = {}; Object.keys(Object.assign({}, a, b)).forEach(function (u) { var x = u in a ? a[u] : null, y = u in b ? b[u] : null; if (x !== y) o[u] = [x, y]; }); return o; }
  function cnt(s, d) { var D = s.quiz && s.quiz.days && s.quiz.days[d] || {}, o = { all: s.quiz && s.quiz.ok || 0 }; CNT.forEach(function (k) { o[k] = D[k] || 0; }); return o; }
  function keyOf(r) { return String(r.k != null ? r.k : (r.list || []).map(function (a) { return a.k; }).join('')); }

  function make(C) {
    var O = { on: null }, cur = null, deep = 0, note = null, chain = [];
    function open(s, k) { if (!cur || cur.s !== s || cur.k !== k) { cur = { s: s, k: k, u: units(s, k) }; chain = []; } }
    function wrap(f) {
      var f0 = C[f], at = END[f]; if (!f0) return; C[f] = function (s) {
        var a = [].slice.call(arguments, 1), day, r, z, k, c0; if (deep) return f0.apply(C, arguments); r = at == null ? f === 'pend' ? a[0] : null : a[at]; if (at != null && !r) return f0.apply(C, arguments); deep++;
        try { k = r ? keyOf(r) : s.osn ? s.osn.k : ''; day = at == null ? '' : a[a.length - 1]; try { open(s, k); if (at != null) c0 = cnt(s, day); } catch (e) { console.error(e); cur = null; }
          z = f0.apply(C, arguments); if (at != null && cur) try { close(s, r, day, k, c0); } catch (e) { console.error(e); } if (at != null) { cur = null; note = null; chain = []; } return z; } finally { deep--; }
      };
    }
    // 続きで決まる物（CHAIN）：1問ごとに { u 欄, a 前, z 後, x 計算の入れ物 } を書きとめる
    var CH = {
      small: { get: function (s, i) { return JSON.stringify([s.small.lv[i], (s.small.fl || {})[i] || {}]); }, put: function (s, i, t) { var v = JSON.parse(t); if (v[0] == null) delete s.small.lv[i]; else s.small.lv[i] = v[0]; (s.small.fl = s.small.fl || {})[i] = v[1]; }, go: function (z, i, x) { var l = (z.small || {}).last; sd(z, i, x[0], x[1]); if (z.small) z.small.last = l; } },
      ms: { get: function (s, i) { return JSON.stringify((s.ms || {})[i] || null); }, put: function (s, i, t) { var v = JSON.parse(t); s.ms = s.ms || {}; if (v) s.ms[i] = v; else delete s.ms[i]; }, go: function (z, i, x) { fm(z, x[0], x[1], x[2]); }, tau: function (t, e) { var n = no(e.d), v = JSON.parse(t) || { b: 0, due: n + 1, l: [], f: e.d }; v.no = n; if (v.due <= n) v.due = n + 1; return JSON.stringify(v); } }   // tau＝印の問題：次の日に、もう一度
    }, sd = C.smallDone, FU = C.fk, fm = FU && FU.math;
    function link(c, s, i, x, run) { if (deep !== 1) return run(); var a = CH[c].get(s, i), z = run(); chain.push({ c: c, i: i, a: a, z: CH[c].get(s, i), x: cp(x) }); return z; }
    C.smallDone = function (s, kind, r, day) { var t = this, g = arguments; return link('small', s, kind, [r, day], function () { return sd.apply(t, g); }); };
    if (fm) FU.math = function (s, q, good, day) { var t = this, g = arguments, i = FU.kata(q); return i ? link('ms', s, i, [q, good, day], function () { return fm.apply(t, g); }) : fm.apply(t, g); };
    Object.keys(END).concat(MID).forEach(wrap);
    // その種類の控えを、古い順に計算し直す。つながっている所（前の後＝次の前、最後＝今の値）だけ。つながらなければ、何もしない
    function replay(s, e, w) {
      var H = CH[w.c], L = []; (s.osh || []).forEach(function (x) { (x.cs || []).forEach(function (y) { if (y.c === w.c && y.i === w.i) L.push({ e: x, y: y }); }); }); if (!L.length || L[L.length - 1].y.z !== H.get(s, w.i)) return; for (var i = L.length - 1; i > 0 && L[i - 1].y.z === L[i].y.a; i--); L = L.slice(i); if (!L.some(function (x) { return x.e === e; })) return;
      var t = L[0].y.a, z = { small: { lv: {}, fl: {}, last: [], age: s.small && s.small.age, adv: 1 }, ms: {}, hero: {} }; if (s.small) z.small = Object.assign(cp(s.small), { last: [] }); deep += 2;
      try { L.forEach(function (x) { x.y.a = t; if (x.e.os) t = H.tau ? H.tau(t, x.e) : t; else { H.put(z, w.i, t); H.go(z, w.i, cp(x.y.x)); t = H.get(z, w.i); } x.y.z = t; }); } finally { deep -= 2; } H.put(s, w.i, t);
    }
    function close(s, r, day, k, c0) {
      var n = s.osn, hit = !!(n && n.on && n.k === k), c = cnt(s, day), my = note && note.k.indexOf(k) >= 0 ? note : null, L = (s.osh || []).filter(function (x) { return x.d === day; }), t = Date.now(), e;
      if (L.length && t <= L[L.length - 1].t) t = L[L.length - 1].t + 1;
      e = { k: k, t: t, d: day, n: my && my.n || '', s: Math.round(my && my.s || r.sec || 0), r: (r.right != null ? r.right : r.ok != null ? r.ok : r.g !== 'miss') ? 1 : 0, ids: (my && my.ids || []).filter(function (i) { return !L.some(function (x) { return x.ids.indexOf(i) >= 0; }); }), ch: diff(cur.u, units(s, k)), dd: {} };
      if (!r.small && !r.probe && !r.same && r.sub !== 'pk' && r.sub !== 'q3' && r.step != null) { var nu = ['nao', 'l', (r.sub || 'ma') + '|' + r.step + '|' + r.k].join(SEP), nv = get(s, nu); if (!e.ch[nu]) e.ch[nu] = [nv, nv]; }   // 印を付けた時、次の日の出し直しに入れるため
      if (chain.length) e.cs = chain; if (r.quit) e.q = 1; Object.keys(c).forEach(function (x) { if (c[x] > c0[x]) e.dd[x] = c[x] - c0[x]; }); s.osh = L.concat(e).slice(-KEEP); if (n && n.k === k) delete s.osn; if (hit) mark(s, e, true);
    }
    // 印の付いた1問の、あるべき値。前の値のまま。ただし「出た」ことだけは残し、次の日にもう一度出す
    function taught(s, e) {
      var t = no(e.d), out = {}; Object.keys(e.ch).forEach(function (u) {
        var p = u.split(SEP), v = JSON.parse(e.ch[u][0]), x = JSON.parse(e.ch[u][1]); out[u] = e.ch[u][0];
        if (p[0] === 'pack') { v = v || { r: 0, d: '', n: 0, w: 0 }; v.n = x.n; v.d = v.v = e.d; v.q = 0; if (x.c) v.c = x.c; out[u] = str(v); }
        else if (p[0] === 'hero' && (p[1] === 'kan' || p[1] === 'kana') && x) { v = v || { b: 0, due: t + 1, n: 0 }; v.no = t; v.day = x.day; v.k = x.k; if (v.due <= t) v.due = t + 1; out[u] = str(v); }
        else if (p[0] === 'nao') { v = v || { i: 0, w: 0 }; v.d = t + 1; out[u] = str(v); }
      }); return out;
    }
    function mark(s, e, on) {
      if (!e || !!e.os === !!on) return false; var g = on ? -1 : 1, T, D;
      if (on) { e.os = 1; e.un = {}; T = taught(s, e); Object.keys(T).forEach(function (u) { if (get(s, u) === e.ch[u][1]) { set(s, u, T[u]); e.un[u] = T[u]; } else add(s, u, e, T[u], -1); }); }
      else { delete e.os; Object.keys(e.ch).forEach(function (u) { if (!(u in e.un)) return; var x = e.un[u]; if (typeof x === 'object' && x) return move(s, u, x, -1); if (get(s, u) === x) set(s, u, e.ch[u][1]); else add(s, u, e, x, 1); }); delete e.un; }
      (e.cs || []).forEach(function (w) { replay(s, e, w); });
      D = s.quiz && s.quiz.days && s.quiz.days[e.d]; if (s.quiz) { if (e.dd.all) s.quiz.ok = Math.max(0, s.quiz.ok + g * e.dd.all); if (e.dd.n) s.quiz.os = Math.max(0, (s.quiz.os || 0) - g); }
      if (D) { BACK.forEach(function (k) { if (e.dd[k] && D[k] != null) D[k] = Math.max(0, D[k] + g * e.dd[k]); }); if (e.dd.n || e.dd.sn) up(D, 'os', -g); if (e.dd.n) up(D, 'osn', -g); if (e.dd.kn) up(D, 'osk', -g); }
      if (O.on) O.on(e, !!on); return true;
    }
    function up(D, k, n) { D[k] = Math.max(0, (D[k] || 0) + n); if (!D[k]) delete D[k]; }
    // 後の問題がもう変えた欄：この1問が足した分だけ動かす。t＝印の時の値。n＝-1 引く、1 もどす
    function add(s, u, e, t, n) {
      var p = u.split(SEP), l = SUM[p[0] === 'pack' ? 'pack' : p[0] + ' ' + p[1]], a = JSON.parse(e.ch[u][1]), b = JSON.parse(t), m = {}; if (!l || !a || get(s, u) === null) return; l.forEach(function (k) { var x = (a[k] || 0) - (b && b[k] || 0); if (x > 0) m[k] = x * n; });
      m = move(s, u, m, 1); if (n < 0) e.un[u] = m;
    }
    function move(s, u, m, g) { var v = JSON.parse(get(s, u)), o = {}; if (!v) return o; Object.keys(m).forEach(function (k) { var x = Math.max(0, (v[k] || 0) + g * m[k]); o[k] = x - (v[k] || 0); v[k] = x; }); set(s, u, str(v)); return o; }
    // ---- 画面から使う物 ----
    // 問題を出した時。同じ問題にもどった時だけ、印を残す
    O.ask = function (s, k) { k = String(k); if (!s.osn || s.osn.k !== k) s.osn = { k: k }; note = null; };
    O.now = function (s) { return !!(s.osn && s.osn.on); };
    O.tap = function (s) { if (!s.osn) return false; if (s.osn.on) delete s.osn.on; else s.osn.on = 1; return O.now(s); };
    O.done = function (s) { delete s.osn; note = null; };
    // くわしい記録（kiroku.js）の鍵と、一覧に出す言葉。ks＝どの問題か（ちがう問題の結果には、使わない）
    O.note = function (e, ks, n, sec) { if (!e || !e.id) return; ks = [].concat(ks).map(String); if (!note || !ks.some(function (k) { return note.k.indexOf(k) >= 0; })) note = { k: ks, ids: [] }; if (note.ids.indexOf(e.id) < 0) note.ids.push(e.id); if (n) note.n = n; if (sec) note.s = sec; };
    O.list = function (s, day) { return (s.osh || []).map(function (e, i) { return { i: i, t: e.t, k: e.k, n: e.n || e.k, s: e.s, r: e.r, on: !!e.os, d: e.d, q: e.q }; }).filter(function (e) { return e.d === day && !e.q; }).slice(-SHOW).reverse(); };
    // t＝控えの時こく（番号は、新しい問題が入ると ずれるため）
    O.mark = function (s, t, on) { return mark(s, (s.osh || []).filter(function (e) { return e.t === t; })[0], on); };
    return O;
  }
  var X = { make: make, units: units, key: function (r, k) { return k && !(r && (r.k != null || r.list)) ? String(k) : keyOf(r); }, SHOW: SHOW, KEEP: KEEP }; if (typeof module !== 'undefined') module.exports = X; else root.Oshi = X;
})(typeof window === 'undefined' ? globalThis : window);
