// 冒険の地図に、自分の家を建てられる所の決まり（画面には触らない）。12-30 お子さんの声「外でも、家を建てたいです」、本人「作りたいところで作ればいい」
// 家は 横3マス・奥2マス。at＝[まん中の x, 手前の y]。主人公は その手前（y＋1）に立つ。だめな所：草でない所・出来事の近く（となりまで）・町の中・ふさぐと どこかへ行けなくなる所・屋根で出来事がかくれる所
(function (root) {
  'use strict';
  var MAX = 3, STAND = '.,*:', LAND = '.,*T',                          // LAND＝家を置ける所。木（T）は、どけて建てる（もともと通れない所なので、道が増えたり ふさがったりしない）
      DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function foot(at) { var l = []; for (var i = -1; i < 2; i++) for (var j = -1; j < 1; j++) l.push([at[0] + i, at[1] + j]); return l; }
  function front(at) { return [[at[0], at[1] + 1], [at[0] - 1, at[1] + 1], [at[0] + 1, at[1] + 1]]; }
  // M＝field.js の表、homes＝もう建てた家の at。1回作れば、家が変わるまで使える
  function make(M, homes, more) {
    var F = M.F, hard = {}, keep = {}, spot = [], memo = {}, base = null, W = (M.F.w0 || M.w) - 1, k = function (x, y) { return x + ',' + y; };
    (more || []).forEach(function (p) { spot.push(p); });   // more＝今は無いが、後で物が出る所（探し物の箱）
    F.ev.forEach(function (e) { if (e.kind !== 'aki' && e.kind !== 'found') [e.at, e.after, e.out].concat(e.block || [], e.over || []).forEach(function (p) { if (p) spot.push(p); }); }); spot.push(F.start);
    // 通れない所は2通り：もう終わった出来事がよけた後（道は全部開く）と、まだ何も終わっていない時（岩や門がふさいでいる）。どちらでも、行ける所をへらさない
    var S = [true, false].map(function (d) { return M.solids({ done: function () { return d; } }); }); Object.assign(hard, S[0], S[1]); F.ev.forEach(function (e) { if (e.kind === 'found') [hard].concat(S).forEach(function (o) { delete o[k(e.at[0], e.at[1])]; }); if (e.kind === 'aki') foot(e.at).forEach(function (p) { [hard].concat(S).forEach(function (o) { delete o[k(p[0], p[1])]; }); }); });
    (homes || []).forEach(function (a) { foot(a).forEach(function (p) { hard[k(p[0], p[1])] = S[0][k(p[0], p[1])] = S[1][k(p[0], p[1])] = 1; }); front(a).forEach(function (p) { keep[k(p[0], p[1])] = 1; }); });   // keep＝建てた家の前。ふさがない
    function flood(sol, add) { var q = [[M.F.start[0], M.F.start[1]]], seen = {}, c, i, x, y; seen[k(q[0][0], q[0][1])] = 1; while ((c = q.pop())) for (i = 0; i < 4; i++) { x = c[0] + DIR[i][0]; y = c[1] + DIR[i][1]; if (seen[k(x, y)] || (add && add[k(x, y)]) || !M.free(x, y, sol)) continue; seen[k(x, y)] = 1; q.push([x, y]); } return seen; }
    function test(at) {
      var f = foot(at), add = {}, i; if (f.some(function (p) { return p[0] >= W || LAND.indexOf(M.tile(p[0], p[1])) < 0 || p[1] < 1 || hard[k(p[0], p[1])] || keep[k(p[0], p[1])] || M.safe(p[0], p[1]); })) return 'tile';
      if (front(at).some(function (p) { return !M.free(p[0], p[1], hard); })) return 'mae';
      if (spot.some(function (p) { var dx = Math.abs(p[0] - at[0]), dy = p[1] - at[1]; return dx <= 2 && dy >= -2 && dy <= 1 || dx <= 1 && dy < 0 && dy >= -4; })) return 'ev';
      base = base || S.map(function (o) { return flood(o); }); f.forEach(function (p) { add[k(p[0], p[1])] = 1; }); for (var n = 0; n < 2; n++) { var s = flood(S[n], add); for (i in base[n]) if (!s[i] && !add[i]) return 'michi'; } return base[0][k(at[0], at[1] + 1)] ? '' : 'mae';
    }
    var A = { why: function (at) { var i = k(at[0], at[1]); return i in memo ? memo[i] : (memo[i] = test(at)); }, ok: function (at) { return !A.why(at); } };
    // 主人公が立っている所（草か 砂の道の上）から、すぐ上に建てられるか。まん中・左・右の順に見る
    A.here = function (p) { if ((homes || []).length >= MAX || STAND.indexOf(M.tile(p[0], p[1])) < 0) return null; for (var i = 0; i < 3; i++) { var a = [p[0] + [0, 1, -1][i], p[1] - 1]; if (A.ok(a)) return a; } return null; };
    // 地図を直して、前の場所に置けなくなった家は、いちばん近い置ける所へ（家は消さない）
    A.near = function (at) { var b = null, d = 1e9, x, y, e; for (y = 1; y < M.h; y++) for (x = 1; x < W; x++) { e = Math.abs(x - at[0]) + Math.abs(y - at[1]); if (e < d && A.ok([x, y])) { b = [x, y]; d = e; } } return b; };
    return A;
  }
  // 建てた家 H（{ 番号: { at, … } }）を地図 M に立てる。前の場所に置けなくなった家は、近くへ動かす。返り＝動かしたか
  function put(M, H, more) {
    var F = M.F, mv = false, done = []; for (var i = F.ev.length; i--;) if (F.ev[i].kind === 'aki') F.ev.splice(i, 1);
    Object.keys(H || {}).forEach(function (id) { var h = H[id], A = make(M, done, more), y = h.at ? A.why(h.at) : 'tile', at = !y || y === 'ev' ? h.at : A.near(h.at || F.start); if (!at) return; if (!h.at || at[0] !== h.at[0] || at[1] !== h.at[1]) { h.at = at.slice(); mv = true; } done.push(at); });
    Object.keys(H || {}).forEach(function (id) { if (H[id].at) F.ev.push({ id: id, kind: 'aki', at: H[id].at, over: front(H[id].at) }); }); return mv;
  }
  // 建てた家の絵の置き場所（この端末だけ）。u＝入れる絵、null＝消す、渡さない＝読む
  function pic(k, u) { try { k = 'kids_ie_' + k; if (u === undefined) return localStorage.getItem(k); if (u) localStorage.setItem(k, u); else localStorage.removeItem(k); } catch (e) { console.error(e); } return null; }
  var X = { pic: pic, put: put, MAX: MAX, foot: foot, front: front, make: make }; if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.Aki = X;
})(typeof window !== 'undefined' ? window : globalThis);
