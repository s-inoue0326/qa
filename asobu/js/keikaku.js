// 5さいの子の「毎日の問題」の計画（2026-12-27、本人依頼「毎日の進捗を見て、AIで調整していって」）。計算だけで、画面・保存には触らない。
// Claude が毎朝、前の日の記録を読み、遠隔（enkaku.js の plan）で短い字を1つ送る。届かない日は、前の計画か BASE のまま遊べる。
// 字の形：'ten3:4,meiro3:4,musubi1:2,kazu1,onaji1,kotoba1/10' ＝ 種類＋出す割合（0〜5）＋「:段」（書いた時だけ段を動かす）、「/」の後は1日の問題数
// その場の上げ下げ（naoshi.js。2問続けて外れたら下、5問続けて合ったら上）は、今までどおり働く。計画の段は、始める所を決めるだけ
(function (root) {
  'use strict';
  var LINE = ['ten', 'meiro', 'musubi'], PICK = ['kazu', 'onaji', 'kotoba'], ALL = LINE.concat(PICK), MIN = 6, MAX = 20, JUMP = 2;
  var BASE = { ten: 3, meiro: 3, musubi: 1, kazu: 1, onaji: 1, kotoba: 1 };   // 点描写と迷路を多めに（本人 12-27）
  var BASE3 = { ten: 1, meiro: 1, musubi: 1, kazu: 1, onaji: 1, kotoba: 1 };   // 3・4さい は、どれも同じだけ
  function can(S) { return !!(S && S.adv && S.age >= 5); }   // 計画を入れてよい子か。adv は 3・4さい にも付くので、年も見る
  // 字 → { w: 割合, lv: 段, n: 問題数 }。形が違えば null（半分だけ入れることはしない）
  function parse(t) {
    var m = /^([a-z0-9:,]{4,80})\/(\d{1,2})$/.exec(typeof t === 'string' ? t : ''), o = { w: {}, lv: {}, n: m ? +m[2] : 0 }; if (!m || o.n < MIN || o.n > MAX) return null;
    var ok = m[1].split(',').every(function (p) { var q = /^([a-z]+)([0-5])(?::(\d))?$/.exec(p); if (!q || ALL.indexOf(q[1]) < 0 || q[1] in o.w) return false; o.w[q[1]] = +q[2]; if (q[3] != null) o.lv[q[1]] = +q[3]; return true; });
    return ok && PICK.some(function (k) { return o.w[k] > 0; }) ? o : null;   // 線の問題を飛ばした時や、戦いの外では4択が出るので、4択を全部0にはできない
  }
  // 記録に入れる。段は今の段から JUMP までしか動かさない（急にむずかしくしない）。at(種類)＝今の段、max(種類)＝いちばん上
  function set(S, t, at, max) {
    var o = parse(t); if (!o) return false; S.plan = { t: t, w: o.w, n: o.n }; S.pc = {};
    Object.keys(o.lv).forEach(function (k) { var a = at(k), v = Math.max(0, a - JUMP, Math.min(max(k), a + JUMP, o.lv[k])); if (v === a) return; S.lv[k] = v; var z = S.fl && S.fl[k]; if (z) { z.run = z.bad = 0; delete z.up; } });
    return true;
  }
  // 次に出す種類。割合どおりに、なるべく続かないように混ぜる。only＝この中から選ぶ
  function next(S, only) {
    var w = S.plan ? S.plan.w : S.age < 5 ? BASE3 : BASE, c = S.pc = S.pc || {}, l = (only || ALL).filter(function (k) { return w[k] > 0; }), sum = 0; if (!l.length) l = PICK;
    l.forEach(function (k) { var v = w[k] || 1; sum += v; c[k] = (c[k] || 0) + v; }); var k = l.reduce(function (a, b) { return c[b] > c[a] ? b : a; }); c[k] -= sum; return k;
  }
  var X = { LINE: LINE, PICK: PICK, BASE: BASE, can: can, parse: parse, set: set, next: next, n: function (S) { return can(S) && S.plan ? S.plan.n : 0; } };
  if (typeof module !== 'undefined') module.exports = X; else root.Keikaku = X;
})(typeof window === 'undefined' ? globalThis : window);
