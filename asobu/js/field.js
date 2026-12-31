// 歩くマップの決まりだけの部品（画面・音・保存・話には触らない）。マップの形と出来事は data/field.json のような表で渡す。
// st は使う側が用意する今の状態：st.hide(出来事) … 見えない相手（その場所へ入ると急に起きる）、st.done(出来事) … もう終わったか、st.wait(出来事) … 逃げた後で、その場に立って待っている敵（次の目的でも、話しかけるまで始まらない）、st.extra … ほかに通れないマス [[x,y],…]
(function (root) {
  'use strict';
  var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, WALK = '.:=,*-';
  function make(F) {
    var M = { F: F, w: F.rows[0].length, h: F.rows.length, DIR: DIR }, hard = {};
    function key(x, y) { return x + ',' + y; }
    M.key = key;
    (F.objects || []).forEach(function (o) { for (var i = 0; i < o.w; i++) for (var j = 0; j < o.h; j++) hard[key(o.x + i, o.y + j)] = 1; });
    M.tile = function (x, y) { return y < 0 || y >= M.h || x < 0 || x >= M.w ? '#' : F.rows[y][x]; };
    M.where = function (e, st) { return e.after && st.done(e) ? e.after : e.at; };                       // 終わった出来事は after の場所へよける
    M.blocksOf = function (e, st) { return [M.where(e, st)].concat(!st.done(e) && e.block ? e.block : []); };
    // quiet＝当たっただけでは始まらず、A か直接さわった時だけ始まる物。soft＝その中で、すり抜けて通れる人や仲間（道をふさがないように）
    var CALM = { chu: 1, tsuna: 1, talk: 1, person: 1, guest: 1, shop: 1, mini: 1, shu: 1, race: 1, rest: 1, tochi: 1, michi: 1, hondana: 1, yasumi: 1, warp: 1, cave: 1, join: 1 };
    M.quiet = function (e, st) { return !!(CALM[e.kind] || e.node != null && st.done(e)); };
    M.soft = function (e, st) { return e.kind === 'person' || e.kind === 'guest' || e.kind === 'talk' && e.art !== 'sign' || e.kind === 'battle' && st.done(e); };
    M.solids = function (st) { var o = Object.assign({}, hard); (st.extra || []).forEach(function (p) { o[key(p[0], p[1])] = 1; }); F.ev.forEach(function (e) { if (!(st.hide && st.hide(e)) && !M.soft(e, st)) M.blocksOf(e, st).forEach(function (p) { o[key(p[0], p[1])] = 1; }); }); return o; };
    M.free = function (x, y, sol) { return WALK.indexOf(M.tile(x, y)) >= 0 && !sol[key(x, y)]; };
    M.eventAt = function (x, y, st) { return F.ev.filter(function (e) { return M.blocksOf(e, st).some(function (p) { return p[0] === x && p[1] === y; }); })[0] || null; };
    // over＝となりではないが、店の正面なので話せるマス（植えこみごしに買える店）
    M.overAt = function (x, y) { return F.ev.filter(function (e) { return (e.over || []).some(function (p) { return p[0] === x && p[1] === y; }); }); };
    M.touch = function (e, x, y, st) { return M.blocksOf(e, st).some(function (p) { return Math.abs(p[0] - x) + Math.abs(p[1] - y) <= 1; }) || (e.over || []).some(function (p) { return p[0] === x && p[1] === y; }); };   // ここから話せるか
    // from から to へのいちばん近い道。to に入れないときは、そのとなり（まで行けないときは、いちばん近い所）まで
    M.path = function (from, to, sol) {
      var B = [[from]], cost = {}, prev = {}, seen = {}, best = from, bd = 1e9, i, c, d, goalFree = M.free(to[0], to[1], sol); prev[key(from[0], from[1])] = null; cost[key(from[0], from[1])] = 0;   // 砂の道は1、草の上は2の遠さとして、道なりに歩く
      for (i = 0; i < B.length; i++) while (B[i] && B[i].length) {
        c = B[i].shift(); if (seen[key(c[0], c[1])]) continue; seen[key(c[0], c[1])] = 1; d = Math.abs(c[0] - to[0]) + Math.abs(c[1] - to[1]); if (d < bd) { bd = d; best = c; } if (d === (goalFree ? 0 : 1)) { i = 1e9; break; }
        ['up', 'down', 'left', 'right'].forEach(function (k) { var n = [c[0] + DIR[k][0], c[1] + DIR[k][1]], s = key(n[0], n[1]); if (seen[s] || !M.free(n[0], n[1], sol)) return; var v = i + (':=-'.indexOf(M.tile(n[0], n[1])) >= 0 ? 1 : 2); if (cost[s] <= v) return; cost[s] = v; prev[s] = c; (B[v] = B[v] || []).push(n); });
      }
      var o = [], p = best; while (p) { o.unshift(p); p = prev[key(p[0], p[1])]; } o.shift(); return o;
    };
    M.safe = function (x, y) { return (F.safe || []).some(function (r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }); };   // モンスターの出ない所
    M.zone = function (y, x) { return (F.zones || []).filter(function (z) { return y >= z.y[0] && y <= z.y[1] && (!z.x || x == null || x >= z.x[0] && x <= z.x[1]); })[0] || null; };   // z.x がある地図は、横の場所でも分ける
    M.goal = function (st) { var g = st.aim && st.aim(); if (g !== undefined && st.aim) return g; return F.ev.filter(function (e) { return e.node != null && !st.done(e); }).sort(function (a, b) { return a.node - b.node || (a.i || 0) - (b.i || 0); })[0] || null; };
    return M;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameField = { make: make };
})(this);
