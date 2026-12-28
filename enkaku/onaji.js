// 親のリモコンの設定を、家族のスマホどうしで自動でそろえる（2026-12-28、本人依頼「自動で映るようにしてください。毎回手間です」）
// ・そろえる物：お子さんごとの m＝分数、w＝言葉、p＝ピアノ、na＝名札、k＝宿題の紙を印刷した時刻。しまう所は中継（リモコン.gs の enCfg。鍵が要る。iPad には送らない）
// ・決めた時にすぐ送り、見に行くたび（enLook の c）に受け取る。後から決めた方が残る。送れなかった分は、この端末に残して送り直す（qa_rimo_pd）
// ・中継にまだ無い物は、親が自分で決めた物だけを初めに1回送る。何も決めていない端末の初めの値で、ほかのスマホの設定を消さないため
(function (root) {
  'use strict';
  var KEY = 'qa_rimo_pd', O = null, V = {}, busy = false, X = {};
  function read() { try { var o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // 待っている分 p に c を足す。k（印刷した紙）だけは、紙ごとに足す
  function add(p, c) { Object.keys(c).forEach(function (f) { p[f] = f === 'k' ? Object.assign({}, p.k, c.k) : c[f]; }); return p; }
  // 中継の c のうち、この端末へ入れてよい物。待っている分 p は、まだ送れていないので入れない
  function take(c, p) { var o = {}; Object.keys(c).forEach(function (f) { if (f === 'v') return; if (f === 'k') o.k = Object.assign({}, c.k, p && p.k); else if (!p || !(f in p)) o[f] = c[f]; }); return o; }
  // 中継に無くて、この端末で決めてある物
  function lack(mine, c) { var o = {}; Object.keys(mine).forEach(function (f) { if (f === 'k') { var k = {}; Object.keys(mine.k).forEach(function (i) { if (!c.k || !(i in c.k)) k[i] = mine.k[i]; }); if (Object.keys(k).length) o.k = k; } else if (!(f in c)) o[f] = mine[f]; }); return o; }
  // 送り終わった分を、待っている分から外す（送っている間に変えた物は残す）
  function done(p, sent) { Object.keys(sent).forEach(function (f) { if (f === 'k') { Object.keys(sent.k).forEach(function (i) { if (p.k && p.k[i] === sent.k[i]) delete p.k[i]; }); if (p.k && !Object.keys(p.k).length) delete p.k; } else if (same(p[f], sent[f])) delete p[f]; }); return p; }
  async function push() {
    if (busy) return; var p = read(), l = Object.keys(p).filter(function (d) { return Object.keys(p[d]).length; }).map(function (d) { return { dev: d, c: p[d] }; }); if (!l.length) return; busy = true; var ok = false;
    try { var r = await O.call('enCfg', [{ l: l }]); p = read(); l.forEach(function (x) { V[x.dev] = r[x.dev] || V[x.dev]; if (p[x.dev]) { done(p[x.dev], x.c); if (!Object.keys(p[x.dev]).length) delete p[x.dev]; } }); write(p); ok = true; } catch (e) { console.error(e); } busy = false; if (ok && Object.keys(read()).length) push();
  }
  // この端末で決めた時に呼ぶ。c＝変えた物だけ
  X.put = function (devs, c) { var p = read(); devs.forEach(function (d) { p[d] = add(p[d] || {}, c); }); write(p); push(); };
  // 中継から届いた一覧。l＝[{ dev, c }]。c が無い時は、中継がまだ新しくなっていないので、何もしない
  X.look = function (l) {
    var p = read(), n = false; l.forEach(function (x) {
      if (!x.c || (x.c.v || 0) < (V[x.dev] || 0)) return; V[x.dev] = x.c.v || 0; var q = lack(O.mine(x.dev), x.c); if (p[x.dev]) q = lack(q, p[x.dev]); if (Object.keys(q).length) { p[x.dev] = add(p[x.dev] || {}, q); n = true; } O.set(x.dev, take(x.c, p[x.dev]));
    }); if (n) write(p); if (l.some(function (x) { return x.c; })) push();
  };
  X.start = function (o) { O = o; };               // o＝{ call(関数, 引数), mine(端末): この端末で決めてある物, set(端末, 物): この端末へ入れる }
  X.t = { take: take, lack: lack, done: done, add: add };
  if (typeof module !== 'undefined') module.exports = X; else root.Onaji = X;
})(typeof window === 'undefined' ? globalThis : window);
