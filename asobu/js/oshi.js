// 「教えた」の印（2026-12-30、本人依頼）。大人が教えて解いた1問を、「1人でできた」に数えないための部品。計算だけで、画面・音・保存には触らない
// ・印の付いた問題：段の上げ下げ・続けて合った数・「3回できたらマスター」・紙の「1回目で合った日」・できるようになった物 を、その問題の前へ戻す。まちがいにも数えない。次の日に、同じ問題（同じ種類）をもう一度出す
// ・減らさない物：経験値・コイン・たまご・攻撃・ボスの扉・今日の分（太陽神）。付けても外しても、画面に責める言葉や赤い印は出さない
// ・後からでも付け外しできる（新しい方から SHOW 問）。ほかの問題の記録は、巻き戻さない
// しくみ：core.js の「1問の結果を入れる所」を包み、その1問が変えた欄だけ、前と後を s.osh（新しい KEEP 問）に書きとめる。s.osn＝いま出ている問題 { k, on: 印 }
// ・「教わりながら」の単元（s.osu。2026-12-30、本人「リモコンで入れるのは めんどう」）：決めた単元の問題は、終わった時に自動で印が付く（控えと くわしい記録に au: 1）。子どもの画面のボタンは光らない。設定は fukugen.js で届き、ui.js が O.us で渡す
//   印を付ける・外すたびに、欄ごとに「はじめの控えの前の値」から、控えの問題を古い順にたどり直す（replay）。印の問題＝前の値のまま（taught）、ほかの問題＝その問題の結果。どの順番で付け外ししても、付いている印だけで答えが決まる
//   たどり直すのは、印の問題が変えた欄だけ。控えと今の値が合わない時（間に毎朝の計画が入ったなど）は、何もしない。前は 全部の欄を巻き戻したり、足し引きしたりして、記録が乱れた（Astra3 の指摘、2026-12-30）
//   控え { k 問題, t 時こく, d 日, n 一覧に出す言葉, s 秒, r 1回目に合ったか, q: 1＝途中でやめた, os: 1＝印, ids: くわしい記録の鍵, ch: { 欄: [前, 後, 解いた時の前, 解いた時の後] }（あとの2つは、ちがう時だけ）, x: { 欄: 数え直しに使う物 }, nk: 復習の名前, dd: 日ごとの数に足した分 }
(function (root) {
  'use strict';
  // KEEP＝控えの数、SHOW＝一覧に出す数。印を付けた事のある問題（mk）は、その日の間ずっと控えと一覧に残す（いつでも外せるように）。計算し直すのに間の問題も要るので、そこから後ろは全部残す。多くても MAX 問
  var KEEP = 12, SHOW = 5, NAO = 5e12, MAX = 40, SEP = '\t';
  // 1つずつ見る欄。[道, その下を何段 分けるか]。ボスの扉（small.last）・今日の分（ow）・復習の並び（nao.q）は、わざと見ない
  var MAP = [[['hero', 'st'], 1], [['hero', 'kan'], 1], [['hero', 'kana'], 1], [['hero', 'miss'], 0], [['sub'], 1], [['subSt'], 1], [['nao', 'l'], 1], [['got'], 1], [['best'], 1]];
  var LV = ['now', 'up', 'bad', 'run', 'adv', 'fd', 'hot'];   // 算数の段は、7つで1組（1つだけ戻すと合わなくなる）
  var CNT = ['n', 'sn', 'ok', 'sok', 're', 'reOk', 'ko', 'kt', 'kok'], BACK = ['ok', 'sok', 're', 'reOk', 'ko', 'kt', 'kok'];
  // 包む所：名前 → r（1問の結果）が何番目の引数か。END＝ここで1問が終わる
  var END = { packDone: 0, subDone: 0, subFight: 1, quizDone: 2, smallFight: 1, smallDone: 1, sanDone: 0, kanjiDone: 0, kanjiWordDone: 0, kanaDone: 0, nigDone: 1 }, MID = ['askLog', 'pend', 'kanjiPaper', 'nigMiss'];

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
  // 元の計算の一部だけの小さい問題（bu）は、kiroku.js の kof と同じ番号（元の問題の印と まざらない）
  function keyOf(r) { return String(r.bu ? r.k + ':b:' + r.like : r.k != null ? r.k : (r.list || []).map(function (a) { return a.k; }).join('')); }

  function make(C) {
    var O = { on: null }, cur = null, nm = null, deep = 0, note = null, chain = {};
    function open(s, k) { if (!cur || cur.s !== s || cur.k !== k) { cur = { s: s, k: k, u: units(s, k) }; chain = {}; } }
    function wrap(f) {
      var f0 = C[f], at = END[f]; if (!f0) return; C[f] = function (s) {
        var a = [].slice.call(arguments, 1), day, r, z, k, c0; if (deep) return f0.apply(C, arguments); r = at == null ? f === 'pend' ? a[0] : null : a[at]; if (at != null && !r) return f0.apply(C, arguments); deep++;
        try { k = r ? keyOf(r) : s.osn ? s.osn.k : ''; day = at == null ? '' : a[a.length - 1]; try { open(s, k); if (at != null) c0 = cnt(s, day); } catch (e) { console.error(e); cur = null; }
          z = f0.apply(C, arguments); if (at != null && cur) try { close(s, r, day, k, c0); } catch (e) { console.error(e); } if (at != null) { cur = null; note = null; chain = {}; } return z; } finally { deep--; }
      };
    }
    // 欄ごとの、値の見かた。small・ms は、中の関数で計算し直せる。ほかは units の欄
    var CH = {
      small: { get: function (s, i) { return s.small ? JSON.stringify([s.small.lv[i], (s.small.fl || {})[i] || {}]) : null; }, put: function (s, i, t) { var v = JSON.parse(t); if (v[0] == null) delete s.small.lv[i]; else s.small.lv[i] = v[0]; (s.small.fl = s.small.fl || {})[i] = v[1]; }, go: function (z, i, x) { sd(z, i, x[0], x[1]); } },
      ms: { get: function (s, i) { return JSON.stringify((s.ms || {})[i] || null); }, put: function (s, i, t) { var v = JSON.parse(t); s.ms = s.ms || {}; if (v) s.ms[i] = v; else delete s.ms[i]; }, go: function (z, i, x) { fm(z, x[0], x[1], x[2]); } }
      , ans: { get: function (s, i) { return str(((s.ans || {}).c || {})[i]); }, put: function (s, i, t) { var a = s.ans = s.ans || {}, c = a.c = a.c || {}; if (t === null) delete c[i]; else c[i] = JSON.parse(t); }, go: function (z, i, x) { al(z, i, x[0], x[1]); } }
      // ことば・九九の復習（fuku.js の にがて）：まちがえた・終わった を、順にやり直す
      , nig: { get: function (s, i) { return str((s.nig || {})[i]); }, put: function (s, i, t) { var v = s.nig = s.nig || {}; if (t === null) delete v[i]; else v[i] = JSON.parse(t); }, go: function (z, i, x) { (x[0] ? nd : ng).apply(FU, [z, i].concat(x[1])); } }
      , mzl: { get: function (s) { return str(s.mzl); }, put: function (s, i, t) { if (t === null) delete s.mzl; else s.mzl = JSON.parse(t); }, go: function (z, i, x) { ml(z, x[0], x[1]); } }   // 直近の正解（混ぜ方）
    }, ml = C.mzLog, al = C.askLog, sd = C.smallDone, FU = C.fk, fm = FU && FU.math, ng = FU && FU.nigMiss, nd = FU && FU.nigDone;
    function val(s, u) { var p = u.split(SEP); return CH[p[0]] ? CH[p[0]].get(s, p[1]) : get(s, u); }
    function put(s, u, t) { var p = u.split(SEP); if (CH[p[0]]) CH[p[0]].put(s, p[1], t); else set(s, u, t); }
    function link(c, s, i, x, run) { if (deep !== 1) return run(); var u = c + SEP + i, a = CH[c].get(s, i), z = run(), o = chain[u]; chain[u] = { a: o ? o.a : a, z: CH[c].get(s, i), x: (o ? o.x : []).concat([cp(x)]) }; return z; }
    if (al) C.askLog = function (s, key, typed, right) { var t = this, g = arguments; return link('ans', s, key, [typed, right], function () { return al.apply(t, g); }); };
    if (ml) C.mzLog = function (s, ok, day) { return link('mzl', s, 'l', [ok, day], function () { return ml(s, ok, day); }); };
    C.smallDone = function (s, kind, r, day) { var t = this, g = arguments; return link('small', s, kind, [r, day], function () { return sd.apply(t, g); }); };
    if (fm) FU.math = function (s, q, good, day) { var t = this, g = arguments, i = FU.kata(q); return i ? link('ms', s, i, [q, good, day], function () { return fm.apply(t, g); }) : fm.apply(t, g); };
    if (ng) [['nigMiss', ng], ['nigDone', nd]].forEach(function (v, j) { FU[v[0]] = function (s, k) { var t = this, g = arguments; return FU.nigOn(s) ? link('nig', s, k, [j, [].slice.call(g, 2)], function () { return v[1].apply(t, g); }) : undefined; }; });
    Object.keys(END).concat(MID).forEach(wrap);
    // 欄 u を、控えの古い順にたどり直す。つながっている所（前の後＝次の前、最後＝今の値）だけ
    function replay(s, e, u) {
      var L = (s.osh || []).filter(function (x) { return u in x.ch; }), i, t, was; if (!L.length || L[L.length - 1].ch[u][1] !== val(s, u)) return; for (i = L.length - 1; i > 0 && L[i - 1].ch[u][1] === L[i].ch[u][0]; i--); L = L.slice(i); if (L.indexOf(e) < 0) return;
      t = L[0].ch[u][0]; was = val(s, u); L.forEach(function (x) { var c = x.ch[u], a0 = c.length > 2 ? c[2] : c[0], z0 = c.length > 2 ? c[3] : c[1], z = x.os ? taught(x, u, t, z0) : t === a0 ? z0 : step(s, x, u, t, a0, z0); x.ch[u] = t === a0 && z === z0 ? [t, z] : [t, z, a0, z0]; t = z; });
      if (was === null && t !== null && u === e.nk && Object.keys(s.nao && s.nao.l || {}).length >= 40) return;   // 復習は40件まで（naoshi.js の max）
      if (t !== was) put(s, u, t); if (cur && cur.s === s && (cur.u[u] === was || cur.u[u] == null && was === null)) { if (t === null) delete cur.u[u]; else cur.u[u] = t; }   // いま解いている問題の「前の値」も、そろえる
    }
    // 前の値が、解いた時とちがう時の、その問題の結果。t＝いまの前の値、a0・z0＝解いた時の前と後
    function step(s, e, u, t, a0, z0) {
      var p = u.split(SEP), H = CH[p[0]], v, a, z; if (H && e.x && e.x[u]) { z = { pack: s.pack && { g: s.pack.g }, opt: s.opt, ans: s.ans && { m: s.ans.m }, small: s.small ? Object.assign(cp(s.small), { last: [] }) : undefined, ms: {}, hero: {} }; H.put(z, p[1], t); deep += 2; try { e.x[u].forEach(function (x) { H.go(z, p[1], cp(x)); }); } finally { deep -= 2; } return H.get(z, p[1]); }
      v = JSON.parse(t); a = JSON.parse(a0); z = JSON.parse(z0); if (!z || p[0] !== 'pack' && !(p[0] === 'hero' && (p[1] === 'kan' || p[1] === 'kana'))) return z0;
      if (p[0] === 'pack') {   // core.js の packDone と同じ決まり
        var w = v || { r: 0, d: '', n: 0, w: 0 }, was = w.d, D = e.d; w.d = D; if (e.cnt) { w.q = 0; w.c = D; return str(w); }
        w.n++; if (e.r) { if (!e.mi && w.m !== D && (!w.r || was !== D)) w.r++; } else { w.w++; w.r = 0; w.m = D; if (e.q) delete w.c; else w.c = D; } w.q = e.q ? 1 : 0; if (e.mi) w.v = D; return str(w);
      }
      // 漢字・かな：出た回数と、書けた回数は、いっしょに動かす
      var b = a ? a.b : 0, o = Object.assign({}, z), x = v ? v.b : 0; o.b = z.b > b ? Math.min(z.b, x + z.b - b) : Math.min(z.b, x); ['n', 't', 'o', 'ct', 'co'].forEach(function (k) { if (z[k] != null || v && v[k] != null) o[k] = Math.max(0, (v && v[k] || 0) + (z[k] || 0) - (a && a[k] || 0)); }); if (o.o) o.o = Math.min(o.o, o.t || 0); if (o.co) o.co = Math.min(o.co, o.ct || 0); if (o.b < z.b) o.due = Math.min(z.due, no(e.d) + 1); return str(o);
    }
    // 「教わりながら」の単元か。途中でやめた問題（r.quit）には付けない（続きを解き終わった時に付く）。u＝{ 単元: 1 }。単元は、計算の種類（dasu.js の tani。m22・m32 など）か、教科:段（ma:12）
    function auto(s, r, k, my) {
      var u = s.osu, a, p, q, t; if (!u || r.quit || r.small || r.probe) return false; if (r.sub !== 'pk' && r.step != null && u[(r.sub || 'ma') + ':' + r.step]) return true; if (!FU || r.list) return false;
      a = String(k).split(':'); p = r.sub === 'pk' && !r.like && !(my && my.n) ? (C.packs ? C.packs() : []).filter(function (x) { return x.id === a[0]; })[0] : null; q = p && p.q[a[1]]; t = FU.tani(typeof r.like === 'string' && r.like || my && my.n || q && q[0] || ''); return !!(t && u[t]);
    }
    function close(s, r, day, k, c0) {
      var n = s.osn, hit = !!(n && n.on && n.k === k), c = cnt(s, day), my = note && note.k.indexOf(k) >= 0 ? note : null, L = (s.osh || []).filter(function (x) { return x.d === day; }), t = n && n.k === k && n.t || Date.now(), e;
      while (L.some(function (x) { return x.t === t; })) t++;
      e = { k: k, t: t, d: day, n: my && my.n || '', s: Math.round(my && my.s || r.sec || 0), r: (r.right != null ? r.right : r.ok != null ? r.ok : r.g !== 'miss') ? 1 : 0, ids: (my && my.ids || []).filter(function (i) { return !L.some(function (x) { return x.ids.indexOf(i) >= 0; }); }), ch: diff(cur.u, units(s, k)), dd: {} };
      if (r.cnt) e.cnt = 1; if (r.mita) e.mi = 1; Object.keys(chain).forEach(function (u) { e.ch[u] = [chain[u].a, chain[u].z]; (e.x = e.x || {})[u] = chain[u].x; });
      if (!r.small && !r.probe && !r.same && !r.fk && r.sub !== 'pk' && r.sub !== 'q3' && r.step != null) { var nu = ['nao', 'l', (r.sub || 'ma') + '|' + r.step + '|' + r.k].join(SEP), nv = get(s, nu), nl = s.nao && s.nao.l || {}, full = Object.keys(e.ch).some(function (u) { return u !== nu && !u.indexOf('nao' + SEP) && e.ch[u][1] === null; }); if (!e.ch[nu]) e.ch[nu] = [nv, nv]; if (e.ch[nu][0] !== null || !full && Object.keys(nl).length < 40) e.nk = nu; }   // 印を付けた時、次の日の出し直しに入れるため（いっぱいなら入れない）
      if (r.quit) e.q = 1; Object.keys(c).forEach(function (x) { if (c[x] > c0[x]) e.dd[x] = c[x] - c0[x]; }); s.osh = trim(L.concat(e)); if (n && n.k === k) delete s.osn; if (hit) mark(s, e, true); else { try { hit = auto(s, r, k, my); } catch (x) { console.error(x); hit = false; } if (hit) mark(s, e, true, true); }
    }
    function trim(L) { var i = L.map(function (x) { return x.mk || x.os; }).indexOf(1), n = Math.max(0, L.length - KEEP); return L.slice(Math.max(L.length - MAX, i < 0 ? n : Math.min(i, n))); }
    // 印の付いた1問の後の値：前の値 t のまま。ただし「出た」ことだけは残し、次の日にもう一度出す
    function taught(e, u, t, z0) {
      var n = no(e.d), p = u.split(SEP), v = JSON.parse(t), x = JSON.parse(z0);
      if (p[0] === 'pack') { v = v || { r: 0, d: '', n: 0, w: 0 }; if (!e.cnt) v.n++; v.d = v.v = e.d; v.q = 0; if (x && x.c) v.c = x.c; return str(v); }
      if (p[0] === 'ms') { v = v || { b: 0, due: n + 1, l: [], f: e.d }; v.no = n; if (v.due <= n) v.due = n + 1; return str(v); }
      if (p[0] === 'nig' && x) { v = v || { t: x.t, b: 0, due: n + 1, n: 0, m: 0 }; if (v.due <= n) v.due = n + 1; return str(v); }   // ことば・九九の復習（fuku.js の にがて）
      if (p[0] === 'hero' && (p[1] === 'kan' || p[1] === 'kana') && x) { v = v || { b: 0, due: n + 1, n: 0 }; v.no = n; v.day = x.day; v.k = x.k; if (v.due <= n) v.due = n + 1; return str(v); }
      if (u === e.nk) { v = v || { i: 0, w: 0 }; v.d = n + 1; return str(v); } return t;
    }
    // au＝自動の印。自動の印の後に、人が付けた時（リモコン・後から届いた分）は、人の印に変える
    function mark(s, e, on, au) {
      if (e && on && !au && e.os && e.au) { delete e.au; if (O.on) O.on(e, true); return true; }
      if (!e || !!e.os === !!on) return false; var g = on ? -1 : 1, D; if (on) { e.os = e.mk = 1; if (au) e.au = 1; } else { delete e.os; delete e.au; } Object.keys(e.ch).forEach(function (u) { replay(s, e, u); });
      D = s.quiz && s.quiz.days && s.quiz.days[e.d]; if (s.quiz) { if (e.dd.all) s.quiz.ok = Math.max(0, s.quiz.ok + g * e.dd.all); if (e.dd.n) s.quiz.os = Math.max(0, (s.quiz.os || 0) - g); }
      if (D) { BACK.forEach(function (k) { if (e.dd[k] && D[k] != null) D[k] = Math.max(0, D[k] + g * e.dd[k]); }); if (e.dd.n || e.dd.sn) up(D, 'os', -g); if (e.dd.n) up(D, 'osn', -g); if (e.dd.kn) up(D, 'osk', -g); }
      if (O.on) O.on(e, !!on); return true;
    }
    function up(D, k, n) { D[k] = Math.max(0, (D[k] || 0) + n); if (!D[k]) delete D[k]; }
    // ---- 画面から使う物 ----
    // 問題を出した時。同じ問題にもどった時だけ、印を残す
    // t＝番号（出した時こく。答えた後も、控えの t にそのまま使う）、n＝親のリモコンに出す言葉
    O.ask = function (s, k, n) { k = String(k); O.sync(s); if (!s.osn || s.osn.k !== k) s.osn = { k: k }; if (!s.osn.t) { s.osn.t = Date.now(); while ((s.osh || []).some(function (x) { return x.t === s.osn.t; })) s.osn.t++; } nm = n ? { t: s.osn.t, n: cut(n) } : nm; note = null; };
    // 端末に届いた設定（O.us(s)＝{ u: { 単元: 1 }, l: [{ id, keys: [くわしい記録の鍵], on }]（届いた順。新しい5つ） } か null）を、記録に写す。s.osx＝最後に写した id。変わったら true
    // 後から付けた印の数は、くわしい記録の os を数える（seicho.js）ので、ここでは足さない。控え（s.osh）に残っている問題だけ、押した時と同じに合わせる（後で親が押しても、2回にならないように）
    O.us = null;
    O.sync = function (s) {
      var c = null, L, i; try { c = O.us && O.us(s); } catch (e) { console.error(e); } L = c && c.l || []; if (!L.length || s.osx === L[L.length - 1].id) return false;
      i = L.map(function (x) { return x.id; }).indexOf(s.osx); if (c.u && Object.keys(c.u).length) s.osu = cp(c.u); else delete s.osu;
      L.slice(i + 1).forEach(function (x) { (s.osh || []).forEach(function (e) { if ((x.keys || []).some(function (k) { return e.ids.indexOf(k) >= 0; })) mark(s, e, !!x.on); }); }); s.osx = L[L.length - 1].id; return true;
    };
    // 大人の「たすけ」（筆算の矢印など）を出した問題。くわしい記録に tk: 1 が付き、「1人でできたかも」に数えない
    O.help = function (s) { if (s.osn) s.osn.tk = 1; };
    O.now = function (s) { return !!(s.osn && s.osn.on); };
    O.tap = function (s) { if (!s.osn) return false; if (s.osn.on) delete s.osn.on; else s.osn.on = 1; return O.now(s); };
    O.done = function (s) { delete s.osn; note = null; };
    // くわしい記録（kiroku.js）の鍵と、一覧に出す言葉。ks＝どの問題か（ちがう問題の結果には、使わない）
    O.note = function (e, ks, n, sec) { if (!e || !e.id) return; ks = [].concat(ks).map(String); if (!note || !ks.some(function (k) { return note.k.indexOf(k) >= 0; })) note = { k: ks, ids: [] }; if (note.ids.indexOf(e.id) < 0) note.ids.push(e.id); if (n) note.n = n; if (sec) note.s = sec; };
    O.list = function (s, day) { return (s.osh || []).map(function (e, i) { return { i: i, t: e.t, k: e.k, n: e.n || e.k, s: e.s, r: e.r, on: !!e.os, d: e.d, q: e.q, mk: e.mk || e.os }; }).filter(function (e) { return e.d === day && !e.q; }).reverse().filter(function (e, i) { e.b = i + 1; return i < SHOW || e.mk; }); };   // b＝何問前か。mk＝印を付けた事がある物（外せるように、出しておく）
    // t＝控えの時こく（番号は、新しい問題が入ると ずれるため）
    O.mark = function (s, t, on) { return mark(s, (s.osh || []).filter(function (e) { return e.t === t; })[0], on); };
    // ---- 親のリモコン（rimocon.js）----
    // 見せる物：いまの問題と、直前の SHOW 問。[番号, 言葉, 秒, 1＝印 ＋ 2＝1回目で正解 ＋ 4＝いまの問題, 当て終わった合図（far の v。無ければ0）。リモコンは、これと送った物が違う間だけ「まだ」と見る, 何問前か]
    O.board = function (s, day) { var R = s.osr || {}, l = O.list(s, day).map(function (e) { return [e.t, cut(e.n), Math.min(9999, e.s || 0), (e.on ? 1 : 0) + (e.r ? 2 : 0), R[e.t] || 0, e.b]; }), n = s.osn; if (n && n.t) l.unshift([n.t, nm && nm.t === n.t ? nm.n : '', 0, 4 + (n.on ? 1 : 0), R[n.t] || 0, 0]); return l; };
    // 届いた印を当てる。m＝{ 番号: 押した時こく（外す時は、マイナス） }。同じ物が何度届いても1回だけ（s.osr に残す）。後から iPad で直した分は、そのまま残る。当てた数を返す
    O.far = function (s, m) {
      var was = s.osr || {}, now = {}, c = 0; Object.keys(m || {}).forEach(function (k) {
        var v = m[k], t = +k, e; if (was[k] === v) { now[k] = v; return; } e = (s.osh || []).filter(function (x) { return x.t === t; })[0];
        if (e) { mark(s, e, v > 0); } else if (s.osn && s.osn.t === t) { if (v > 0) s.osn.on = 1; else delete s.osn.on; } else return; now[k] = v; c++;
      }); if (c) s.osr = now; return c;
    };
    // ---- 「合っていた」（親が /qa/seicho/ の「まちがいになった問題」で直す）---- 同じ合図の道（os）で、番号に NAO を足して送る（印の番号＝時こくとは、けたの頭がちがうので混ざらない）
    // 届いた分のうち、まだ当てていない物を [{ t: 記録の時こく, on, k, v }] で返す。当て終わったら O.naoDone で覚える（s.nar）
    O.naoDue = function (s, m) { var was = s.nar || {}; return Object.keys(m || {}).filter(function (k) { return +k >= NAO && was[k] !== m[k]; }).map(function (k) { return { t: +k - NAO, on: m[k] > 0, k: k, v: m[k] }; }); };
    // e＝直した くわしい記録（無ければ null＝この端末に無い）。紙の問題は、「まちがえた問題」の印も戻す：その日のまちがいのままなら、1回できた事にする（別の日にもう一度だけ出る）
    // 経験値・コイン・種類ごとの「できた」・今日の分は変えない。元に戻す時は、その後に解いていなければ、前の印へ戻す
    O.naoDone = function (s, m, d, e) {
      var n = {}, was = s.nar || {}, B = s.nab = s.nab || {}, a, z, day, b; if (was[d.k] === d.v) return; Object.keys(was).forEach(function (k) { if (k in m) n[k] = was[k]; }); n[d.k] = d.v; s.nar = n; Object.keys(B).forEach(function (k) { if (!(k in m)) delete B[k]; });
      if (e && e.b === 'pk' && !e.os && !e.bu) {
        a = String(e.k).split(':'); day = String(e.id).split('|')[1]; z = s.pack && s.pack.st && (s.pack.st[a[0]] || {})[a[1]];
        if (d.on && z && z.m === day && z.w > 0 && !B[d.k]) { b = JSON.stringify(z); z.w--; z.r = Math.max(z.r || 0, 1); z.q = 0; delete z.m; B[d.k] = [b, JSON.stringify(z)]; }
        else if (!d.on && z && B[d.k]) { if (JSON.stringify(z) === B[d.k][1]) s.pack.st[a[0]][a[1]] = JSON.parse(B[d.k][0]); delete B[d.k]; }
      }
      if (!Object.keys(B).length) delete s.nab;
    };
    return O;
  }
  function cut(n) { n = Array.from(String(n).replace(/[<>&"'\n]/g, ' ').trim()); while (n.join('').length > 24) n = n.slice(0, n[n.length - 1] === '…' ? -2 : -1).concat('…'); return n.join(''); }   // 絵文字の途中で切らない
  var X = { make: make, units: units, key: function (r, k) { return k && !(r && (r.k != null || r.list)) ? String(k) : keyOf(r); }, SHOW: SHOW, KEEP: KEEP, MAX: MAX, NAO: NAO }; if (typeof module !== 'undefined') module.exports = X; else root.Oshi = X;
})(typeof window === 'undefined' ? globalThis : window);
