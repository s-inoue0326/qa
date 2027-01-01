// 親のリモコンの「今日のたまご」（本人 2026-12-30「卵は出たらどこで確認できますか」「わかりやすいように修正してください」）
// お子さんの iPad が送っている控え（hikae）を読むだけ。記録は変えない。控えを読めるのは、勉強アプリにつないだスマホだけなので、家族のスマホには出さない
// s.tamaD＝{ d: 日, n: 出た数, h: かえった数 }（core.js の news）。それより前の記録は、敵の分 egg.dn と おさらいの分 egg.day から数え、かえった数は「－」
(function (root) {
  'use strict';
  var el = null, O = null, was = '', at = 0, busy = false, EVERY = 120000;
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function read(s, t) { var e = s.hero.egg || {}, z = s.tamaD || null, d = ymd(+new Date(t)); return { d: d, at: +new Date(t), w: e.wait || 0, id: e.id ? 1 : 0, l: e.id ? Math.max(0, (e.m || 5) - (e.n || 0)) : 0, n: z ? z.d === d ? z.n : 0 : (e.dd === d ? e.dn || 0 : 0) + (e.day === d && !e.yo ? 1 : 0), t: z && z.d === d ? z.t || 0 : 0, h: z ? z.d === d ? z.h : 0 : null, on: (s.onj || []).slice(-30), b: s.bai || 0, lim: s.hero.lim || 0 }; }
  function egg(n) { for (var i = 0, o = ''; i < Math.min(n, 10); i++) o += '<img src="../asobu/img/egg/hi_0.webp" alt="">'; return o; }
  function row(k, day) {
    var t = Na.tama(k.key, k.who), old = !t || t.d !== day; if (!t) return '<tr><th>' + k.label + '</th><td colspan="3" class="sub">まだ読めていません</td></tr>'; if (old) t = Object.assign({}, t, { n: 0, t: 0, h: 0 });
    return '<tr><th>' + k.label + '<small>' + (old ? '今日はまだ' : hm(t.at) + ' の記録') + '</small></th><td><b>' + t.n + '</b>こ<i>' + egg(t.n) + '</i>' + (t.t ? '<small>＋おたのしみ ' + t.t + 'こ</small>' : '') + '</td><td><b>' + (t.w + t.id) + '</b>こ<small>' + (t.id ? 'あと' + t.l + '問で1ぴき' : t.w ? 'まだ あたためていない' : '') + '</small></td><td><b>' + (t.h == null ? '－' : t.h) + '</b>' + (t.h == null ? '' : 'ひき') + '</td></tr>';
  }
  // 同じページをもう一度撮った回数（この7日。s.onj。asobu/js/ui.js の onaji）。無ければ何も出さない
  function onaji(l) {
    var r = l.map(function (k) { var t = Na.tama(k.key, k.who), a = (t && t.on || []).filter(function (x) { return Date.now() - x.t < 7 * 864e5; }), z = a[a.length - 1], d = z && new Date(z.t); return z ? '<p class="onj">' + k.label + '：この7日で <b>' + a.length + '</b>回<small>（最後 ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm(z.t) + (z.p ? '、' + String(z.p).replace(/[^\d]/g, '') + 'ページ' : '') + '）</small></p>' : ''; }).join('');
    return r ? '<div class="rg"><b>📄 同じページを また撮った</b>' + r + '</div>' : '';
  }
  function draw() { if (!el) return; var l = O.kids(), h = l.length ? '<div class="rg"><b>🥚 今日のたまご</b><table class="tmo"><tr><td></td><th>出た</th><th>いま 持っている</th><th>かえった</th></tr>' + l.map(function (k) { return row(k, ymd(Date.now())); }).join('') + '</table></div>' + onaji(l) : ''; if (h !== was) el.innerHTML = was = h; }
  async function load() { if (busy || document.hidden || Date.now() - at < EVERY) return draw(); busy = true; at = Date.now(); try { await O.load(); } catch (e) { console.error(e); } busy = false; draw(); }
  root.TamaOya = { read: read, start: function (e, o) { el = e; O = o; draw(); setInterval(load, 5000); }, draw: draw };   // o＝{ kids(): [{ key: 端末, who: 記録, label }], load(): 控えを読み直す }
  if (typeof module !== 'undefined') module.exports = root.TamaOya;
})(typeof window === 'undefined' ? globalThis : window);
