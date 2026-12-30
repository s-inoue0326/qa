// やめた時の記録（2026-12-30、本人依頼「どの状況で、どのタイミングでやめたかを、いつも分析して、その子に合わせる」）
// ・画面には何も出さない。遊び方も変えない。残すのは、いつ・どこで・最後の答えから何秒で・何がきっかけで 閉じたか だけ
// ・閉じる瞬間は IndexedDB への保存が間に合わない事があるので、まず localStorage の kids_yame に置き、次に開いた時に記録へ移す
// ・s.yame（新しい150回）：{ t 閉じた時刻, b 次に開くまでの秒, p していた所（ui.js の dokoAsobi と同じ）, q 最後の答えからの遊んだ秒, m 開いてからの分, w きっかけ }
//   w：oya＝親のリモコン（止める・終わる時間）、yoru＝夜の終わり、''＝それ以外（自分でやめた・呼ばれた・電源・ほかのアプリ。区別はできない）
// ・s.yaba（新しい150回）：{ t 出た時刻, p ミニゲーム（mi:名前）か 自分の家（ie）, x いた秒 }。レースと洞窟は s.log にある
// ・理由を決めつけない。「自分でやめた」かは、きょうだいが同じころに終わったかも合わせて、記録を読む側で見る
(function (root) {
  'use strict';
  var KEY = 'kids_yame', KEEP = 150, WAIT = 20, AWAY = 60000, MIN = 60000;
  // きっかけ。g＝親のリモコンの合図（localStorage の kids_rimo）、yoru＝夜の画面が出ているか
  function why(g, yoru, t) {
    if (yoru) return 'yoru'; g = g || {}; var e = g.end ? g.at || 0 : g.until || 0;
    if (g.stop > t && g.skip !== g.stop) return 'oya';
    return e && t >= e - 3 * MIN && t - e < 12 * 60 * MIN ? 'oya' : '';   // 終わる時刻の3分前から（呼びに来た後）
  }
  function list(v) { return Array.isArray(v) ? v : []; }
  function push(s, k, e) { var l = s[k] = list(s[k]); l.push(e); while (l.length > KEEP) l.shift(); }
  // 置いてある物 l から、id の子の分を取り出して s へ移す。返す物：{ rest: 残す物, n: 移した数 }。すぐ戻った時（1分より短い）は数えない
  function move(s, l, id, now) {
    var n = 0, mine = list(l).filter(function (e) { return e && e.i === id && isFinite(e.t); }), rest = list(l).filter(function (e) { return e && e.i !== id && isFinite(e.t); });
    mine.forEach(function (e) { var b = now - e.t; if (b < AWAY || list(s.yame).some(function (y) { return y.t === e.t; })) return; push(s, 'yame', { t: e.t, b: Math.round(b / 1000), p: e.p, q: e.q, m: e.m, w: e.w }); n++; });
    return { rest: rest, n: n };
  }
  // 居た所が変わったか。z に続きを覚える。ミニゲームと自分の家から出た時だけ返す（上に出た画面や問題の間は、まだ居る事にする）
  function stay(z, p, d) {
    var in1 = /^(mi:(?!erabu)|ie$)/.test(p), over = /^(ov:|toi$|jugyou$)/.test(p), r = null; if (over && z.p) return null;
    if (z.p && z.p !== p) { if (z.x >= 10) r = { p: z.p, x: Math.round(z.x) }; z.p = ''; z.x = 0; }
    if (in1) { z.p = p; z.x = (z.x || 0) + d; } return r;
  }
  var X = { why: why, move: move, stay: stay, push: push };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Yame = X;

  // ---- ここから画面のある所 ----
  var O = null, Z = {}, busy = false;
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(l) { try { if (l.length) localStorage.setItem(KEY, JSON.stringify(l.slice(-WAIT))); else localStorage.removeItem(KEY); } catch (e) {} }
  function bye() {   // visibilitychange と pagehide の両方で来る事がある。先に置いた方を使う
    try {
      var s = O && O.save(), now = Date.now(), l = list(read(KEY)), id = O && O.id(), z = l[l.length - 1]; if (!s || !s.friend || s.oya || z && z.i === id && now - z.t < 3000) return;
      l.push({ i: id, t: now, p: O.place(), q: O.since(), m: O.mins(), w: why(read('kids_rimo'), !!(root.Yoru && root.Yoru.on()), now) }); write(l);
    } catch (e) { console.error(e); }
  }
  function back() {
    try {
      var s = O && O.save(), id = O && O.id(), l = list(read(KEY)), m; if (busy || document.hidden || !s || !s.friend || !l.some(function (e) { return e && e.i === id; })) return;
      m = move(s, l, id, Date.now()); if (!m.n) return write(m.rest); busy = true;
      Promise.resolve(O.put()).then(function (ok) { busy = false; if (ok !== false) write(list(read(KEY)).filter(function (e) { return e && !(e.i === id && l.some(function (y) { return y && y.i === id && y.t === e.t; })); })); }, function () { busy = false; });
    } catch (e) { busy = false; console.error(e); }
  }
  // o＝{ save(): 今の記録, id(): だれの記録, put(): 保存（だめなら false）, place(): していた所, since(): 最後の答えからの遊んだ秒, mins(): 開いてからの分 }
  X.start = function (o) {
    O = o; document.addEventListener('visibilitychange', function () { if (document.hidden) bye(); else setTimeout(back, 1500); }); root.addEventListener('pagehide', bye); setTimeout(back, 1500);
  };
  // 1秒ごとに ui.js の dokoTick から。d＝遊んだ秒。だれが遊ぶかを後から選んだ時のために、置いてある物もここで見る
  X.tick = function (p, d) { var s = O && O.save(), r; if (!s) return; r = stay(Z, p, d); if (r) push(s, 'yaba', { t: Date.now(), p: r.p, x: r.x }); X.n = (X.n || 0) + 1; if (X.n % 15 === 0) back(); };
})(typeof window !== 'undefined' ? window : this);
