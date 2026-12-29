// 休憩や、気持ちをしずめる画面の「途中」を残す（本人の依頼 2026-12-29「再読み込みしても、心を落ち着かせる・離れた場所を見る、といったタスクは継続して画面表示させる」）
// 問題の途中は tochu.js（遊ぶ前の問題）と s.live（戦いなど）が受け持つ。ここは「終わるまで次へ進めない、やすむ画面」だけ
//   Tsuzuki.put(k, v, 進みぐあい, 分) … その場で残す。k＝'me' 目の休憩・'shizu' 気持ちをしずめる画面。v は JSON にできる物。進みぐあい＝増えていく数（見た秒など）。分＝最後に残してから、これだけたったら使わない（省くと30分）
//   Tsuzuki.back(k)  … 開き直した後に、続きを出す直前に呼ぶ。{ v, n: 何回目の開き直しか } か null（無い・日が変わった・時間が切れた・外した）
//   Tsuzuki.has(k)   … 続きがあるか（数えない）
//   Tsuzuki.del(k)   … 終わったら・大人が外したら消す
//   Tsuzuki.gave(k)  … この画面で、MAX 回のきまりで外したか
// 決まり：
// ・続きは残りの所から。はじめからにしない・長くしない（罰にしない）。自動更新（koushin.js）や、Safari が画面を捨てて読み直した時も同じ
// ・進まないまま MAX 回 開き直したら、画面が固まっているとみなして外す（1秒でも進んでいたら、数え直す）。外した事は「休んだ」にしない
// ・お子さんごと・この端末の中だけ。日が変わったら使わない
(function (root) {
  'use strict';
  var KEY = 'kids_tsuzuki', MAX = 5, LIFE = 30, mem = {}, seen = {}, given = {};
  // 開き直した時の数え方。e＝残した物 { d 日, t 最後に残した時刻, v, p 進みぐあい, q 前に開き直した時の進みぐあい, n 進まないまま開き直した回数, m 使える分 }。返す物：e（使える）か null
  function live(e, day, now) { return e && e.d === day && now >= e.t && now - e.t < (e.m || LIFE) * 60000 ? e : null; }
  function again(e) { e.n = e.p > (e.q == null ? -1 : e.q) ? 1 : (e.n || 0) + 1; e.q = e.p; return e.n <= MAX; }
  var X = { live: live, again: again, MAX: MAX, LIFE: LIFE };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Tsuzuki = X;
  function me() { try { return root.GameSave && GameSave.id && GameSave.id() || ''; } catch (e) { return ''; } }
  function day() { return new Date(Date.now() + 324e5).toISOString().slice(0, 10); }
  function all() { var v = null; try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return v && typeof v === 'object' ? v : mem; }
  function keep(a) { mem = a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function get(k) { return live(all()[me() + '|' + k], day(), Date.now()); }
  X.has = function (k) { return !!get(k); };
  X.put = function (k, v, p, m) { var a = all(), d = day(), i = me() + '|' + k, o = live(a[i], d, Date.now()); Object.keys(a).forEach(function (j) { if (!a[j] || a[j].d !== d) delete a[j]; }); a[i] = { d: d, t: Date.now(), v: JSON.parse(JSON.stringify(v)), p: +p || 0, q: o ? o.q : null, n: o ? o.n : 0, m: m || LIFE }; seen[i] = 1; keep(a); };   // この画面で残した物は、もう「開き直し」に数えない
  X.del = function (k) { var a = all(); delete a[me() + '|' + k]; keep(a); };
  X.back = function (k) {
    var a = all(), i = me() + '|' + k, e = live(a[i], day(), Date.now()); if (!e) return null; if (!seen[i]) { seen[i] = 1; if (!again(e)) { delete a[i]; keep(a); given[i] = 1; return null; } a[i] = e; keep(a); } return { v: e.v, n: e.n };
  };
  X.gave = function (k) { return !!given[me() + '|' + k]; };
})(typeof window === 'undefined' ? globalThis : window);
