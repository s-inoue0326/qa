// 開いたままの画面を、新しい版に自動で替える。公開中の index.html の版の番号（ui.js?v=N）を、数分おきと画面に戻った時に見る
// 新しければ、区切りのよい所（go が真を返す時）まで待ってから、?u=N を付けて開き直す。画面のことは ui.js の側（Fresh.start に渡す3つの関数）で決める
// 歯止め：① 番号が読めない・電波が無い時は何もしない ② 開き直す直前に、新しいページが本当に届くかをもう一度確かめる ③ 同じ番号で開き直すのは2回まで（?u=N と n で数える）
(function (root) {
  'use strict';
  var EVERY = 180000, GAP = 30000, TICK = 500, STEADY = 4, HURRY = 120000;   // 見に行く間かく・最短の間かく・待つ間の見はり（0.5秒おきに4回続けて落ち着いていたら替える）・これより長く待っていたら、止まった時すぐ替える
  function num(t) { var m = /js\/ui\.js\?v=(\d+)/.exec(t || ''); return m ? +m[1] : 0; }
  function args(q) { var o = {}; String(q || '').replace(/^\?/, '').split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) o[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); }); return o; }
  // 開き直してよい番号か。u・n＝今の番地に付いている番号と回数
  function may(now, found, a) { return found > now && !(+a.u === found && +a.n >= 2); }
  function next(found, a, back) { var n = +a.u === found ? (+a.n || 1) + 1 : 1; return '?u=' + found + '&n=' + n + (back ? '&c=' + back.c + (back.k ? '&k=' + encodeURIComponent(back.k) : '') : ''); }
  // o＝{ now: 今の番号, ready(急ぎか): 替えてよい所か（2 なら続けて見ずにすぐ）, back(): 開き直した後に戻る所 { c, k } か null, leave(): 保存。できなければ false（Promise） }
  function start(o) {
    var a = args(root.location.search), found = 0, since = 0, last = Date.now(), busy = false, calm = 0;
    function read(q, how) {
      var c = root.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 10000);
      return fetch(root.location.pathname + q, { cache: how, signal: c ? c.signal : undefined }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (x) { clearTimeout(t); return num(x); }, function () { clearTimeout(t); return 0; });
    }
    function look() {
      if (document.hidden || busy || found || Date.now() - last < GAP) return; last = Date.now(); busy = true;
      read('?t=' + last, 'no-store').then(function (n) { busy = false; if (may(o.now, n, a)) { found = n; since = Date.now(); } });
    }
    async function swap() {
      busy = true; var q = next(found, a), n = await read(q, 'reload'); busy = false; calm = 0;
      if (n < found) { found = 0; return; }          // 届かない・まだ古い。次に見に行く時まで待つ
      if (!o.ready(Date.now() - since > HURRY)) return; busy = true;            // 確かめている間に、遊び始めていたら待つ
      var b = o.back(); if (await o.leave() === false) { busy = false; return; } root.location.replace(root.location.pathname + next(found, a, b));
    }
    setInterval(look, EVERY); ['visibilitychange', 'pageshow', 'online'].forEach(function (k) { (k === 'visibilitychange' ? document : root).addEventListener(k, look); });
    setInterval(function () { if (!found || busy || document.hidden) return; var h = Date.now() - since > HURRY; var g = o.ready(h); calm = g ? calm + 1 : 0; if (calm >= (h || g === 2 ? 1 : STEADY)) swap(); }, TICK);
    Fresh.look = function () { last = 0; look(); };
  }
  // 開き直した直後に1回だけ呼ぶ。戻る所を返し、番地からは消す（u と n は、同じ番号をくり返さないために残す）
  function came() {
    var a = args(root.location.search); if (!a.c) return null;
    root.history.replaceState(null, '', root.location.pathname + '?u=' + (+a.u || 0) + '&n=' + (+a.n || 1) + root.location.hash); return { c: a.c, k: a.k };
  }
  var Fresh = { start: start, came: came, num: num, may: may, next: next, args: args };
  if (typeof module !== 'undefined') module.exports = Fresh; else root.Fresh = Fresh;
})(this);
