// 親のリモコンの「今日のたまご」（本人 2026-12-30「卵は出たらどこで確認できますか」「わかりやすいように修正してください」）
// お子さんの iPad が送っている控え（hikae）を読むだけ。記録は変えない。控えを読めるのは、勉強アプリにつないだスマホだけなので、家族のスマホには出さない
// s.tamaD＝{ d: 日, n: 出た数, h: かえった数 }（core.js の news）。それより前の記録は、敵の分 egg.dn と おさらいの分 egg.day から数え、かえった数は「－」
(function (root) {
  'use strict';
  var el = null, O = null, was = '', at = 0, busy = false, EVERY = 120000;
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function read(s, t) { var e = s.hero.egg || {}, z = s.tamaD || null, d = ymd(+new Date(t)); return { d: d, at: +new Date(t), w: e.wait || 0, id: e.id ? 1 : 0, l: e.id ? Math.max(0, (e.m || 5) - (e.n || 0)) : 0, n: z ? z.d === d ? z.n : 0 : (e.dd === d ? e.dn || 0 : 0) + (e.day === d && !e.yo ? 1 : 0), t: z && z.d === d ? z.t || 0 : 0, h: z ? z.d === d ? z.h : 0 : null, on: (s.onj || []).slice(-30), b: s.bai || 0, mai: s.mai || 0, lim: s.hero.lim || 0, mt: s.mt && s.mt.left > 0 ? Math.floor(s.mt.left / 60) : 0, kw: s.mt && s.mt.w ? Object.keys(s.mt.w).filter(Number).map(function (i) { var x = s.mt.w[i]; return [x.a || 0, x.t || '', x.p || '', Math.round(x.s / 60), +i, x.k || 0]; }).sort(function (a, b) { return a[4] - b[4]; }) : [], pj: root.Nanpe ? Nanpe.zen(s).slice(0, 8) : [], kh: s.kh ? Object.keys(s.kh).map(function (i) { var x = s.kh[i]; return [i, x.t, x.m, x.n, x.a]; }) : [] }; }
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
  // 本の登録に無くて、時間を預かっている紙（../asobu/js/kyoka.js）。控えが届くまでの間（数分）は、返事をした紙（通し番号 n まで・その日 d まで）を SENT に覚えて隠す。その後に待った紙は、すぐ出す
  // 6日より古い控えではボタンを出さない（番号は999で一回りするので、昔の控えから送った返事が、今の紙に当たらないように）
  function atarasii(t) { return !!t && Date.now() - t.at < 6 * 864e5; }   // 番号は決まってから7日は使い直さない（kyoka.js の wz）ので、1日の余りを取る
  var SENT = {};
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mati(l) {
    if (!O.ok) return ''; var r = l.map(function (k) {
      var t = Na.tama(k.key, k.who), i = k.key + ':' + k.who, Z = SENT[i] = (SENT[i] || []).filter(function (z) { return Date.now() - z.at < 600000; }), z = Z[Z.length - 1], w = (t && t.kw || []).filter(function (x) { return !Z.some(function (z) { return z.d ? !x[5] && ymd(x[0]) <= z.d : x[4] <= z.n; }); }), nn = w.length; w = w.slice(0, Kyoka.N); if (w.length && !atarasii(t)) return '<p class="onj">' + k.label + '：OKを待っている紙があります。iPadでゲームを開くと、ここで答えられます</p>'; if (z && !w.length) return '<p class="onj">' + k.label + '：' + z.t + '</p>'; if (!w.length) return '';
      return '<div class="kyo"><p><b>' + k.label + '</b>：OKを待っている紙が <b>' + nn + '</b>まい あります' + (nn > 50 ? '<small>（古い方から 50まいずつ）</small>' : '') + '</p><ul' + (w.length > 6 ? ' style="max-height:260px;overflow:auto"' : '') + '>' + w.map(function (x) { var d = new Date(x[0]); return '<li>' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm(d) + '　' + (esc(x[1]) || '本なし・プリント') + (x[2] ? '　' + esc(x[2]) + 'ページ' : '') + '　<b>' + x[3] + '分</b>' + (x[5] ? '<br><small>前と同じ紙か、確かめられませんでした</small>' : '') + '</li>'; }).join('') + '</ul><div class="r2"><button data-n="' + w[w.length - 1][4] + '" style="background:#1f5fa8;color:#fff;border-color:#163f70" data-ky="c' + Kyoka.ban(w[w.length - 1][4]) + '" data-i="' + i + '">この ' + w.length + 'まいに 時間を付ける</button><button data-n="' + w[w.length - 1][4] + '" data-ky="r' + Kyoka.ban(w[w.length - 1][4]) + '" data-i="' + i + '">時間を 付けない</button><button style="grid-column:1/-1" data-ky="z" data-i="' + i + '">今日は このあとの紙も 全部OK</button></div></div>';
    }).join(''); return r ? '<div class="rg" style="margin-bottom:16px"><b>☀️ 紙の時間の OK待ち</b>' + r + '</div>' : '';
  }
  async function osu(e) {
    var b = e.target.closest('[data-ky]'), a, c; if (!b || b.disabled) return; a = b.dataset.i.split(':'); if (!atarasii(Na.tama(a[0], a[1]))) { was = ''; return draw(); } c = b.dataset.ky; var d = ymd(Date.now()); if (c === 'z') c += Kyoka.nanichi(d); [].forEach.call(b.parentNode.children, function (x) { x.disabled = true; });
    try { await O.ok(a[0], a[1], { friend: c }); (SENT[b.dataset.i] = SENT[b.dataset.i] || []).push({ at: Date.now(), n: +b.dataset.n || 0, d: c[0] === 'z' ? d : '', t: { c: 'OKを送りました。iPadを開いている時に入ります。', r: '「付けない」を送りました。', z: '今日は全部OKにしました。' }[c[0]] }); was = ''; draw(); } catch (x) { console.error(x); was = ''; draw(); O.say && O.say('送れませんでした。もう一度押してください。'); }
  }
  // 本ごとのページ（../asobu/js/nanpe.js）：撮った・終わった・次。小さく出す。無ければ何も出さない
  function hon1(x) { var N = function (t) { return (Nanpe.miseru(t) + 'ページ').split('・').map(function (y) { return '<em>' + y + '</em>'; }).join('・<wbr>'); }; return '<li><b>' + esc(x.na) + '</b><span>' + (x.t ? '撮った ' + N(x.t) : '撮った ' + x.n + 'まい（番号が読めません）') + (x.owari ? '<br>この本は 終わり（登録）' : x.d ? '<br>終わった ' + N(x.d) : '') + (x.s ? '<br>出している ' + N(x.s) : '') + '</span>' + (x.zenbu ? '<i>最後まで 撮った</i>' : x.tsugi ? '<i>次は ' + x.tsugi + 'ページ</i>' : '') + '</li>'; }
  function honpe(l) { if (!root.Nanpe) return ''; var r = l.map(function (k) { var t = Na.tama(k.key, k.who), p = t && t.pj || []; return p.length ? '<div class="npe"><p><b>' + k.label + '</b><small>' + hm(t.at) + ' の記録</small></p><ul>' + p.map(hon1).join('') + '</ul></div>' : ''; }).join(''); return r ? '<div class="rg"><b>📖 本ごとの ページ</b>' + r + '</div>' : ''; }
  function draw() { if (!el) return; var l = O.kids(), h = l.length ? '<div class="rg"><b>🥚 今日のたまご</b><table class="tmo"><tr><td></td><th>出た</th><th>いま 持っている</th><th>かえった</th></tr>' + l.map(function (k) { return row(k, ymd(Date.now())); }).join('') + '</table></div>' + honpe(l) + onaji(l) : ''; if (h) h = mati(l) + h; if (h !== was) el.innerHTML = was = h; }
  async function load() { if (busy || document.hidden || Date.now() - at < EVERY) return draw(); busy = true; at = Date.now(); try { await O.load(); } catch (e) { console.error(e); } busy = false; draw(); }
  root.TamaOya = { hon1: hon1, read: read, start: function (e, o) { el = e; O = o; el.addEventListener('click', osu); draw(); setInterval(load, 5000); }, draw: draw };   // o＝{ kids(): [{ key: 端末, who: 記録, label }], load(): 控えを読み直す }
  if (typeof module !== 'undefined') module.exports = root.TamaOya;
})(typeof window === 'undefined' ? globalThis : window);
