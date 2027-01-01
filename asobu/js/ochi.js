// しずかに止める（2026-12-28）。iPad を何度も激しく振った・落ちた（投げた）時に、音と動きを止めて、画面を静かに暗くするだけ
// ・本人の決定（2026-12-28）：怒っている子が、自分でボタンを押して休むとは思えない → 雲のボタン・息の丸・気持ちの顔はやめた（前の形は git の b011bbd6）
// ・主人公と ねている仲間の「ひとやすみ」（shizu.js の X.rest）。3秒で「つづきから」のボタンが出て、押すと、していた所の続きから。続けてたたいている間はボタンが出ない（10秒たてば必ず出る。出た後は、いつ押しても開く）
// ・前は黒い画面に月だけで、こわれたように見えた（本人 2026-12-30「バグなのか分からない」）。shizu.js が読めない時だけ、前の月
// ・すぐ戻したら（楽しくて振った時など）、しばらく出さない。動きの値は残さない
// ・記録は s.kimo：{ t 時刻, p していた所, m 開いてからの分, w きっかけ, d 止まっていた秒, a くわしい場所（ui.js の dokoAsobi）, q 最後の答えからの遊んだ秒, o 1＝同じ「しずめる」の開き直し, u＝玉の画面で [左の指を端末に取り上げられた回数, 右の回数, 片手だけで進めた, 止まって出し直した, 左をさわった, 右をさわった, 画面が切りかわって指を忘れた回数], g 親が「おちつけた」を押すまでの秒 }。w の oya＝親がリモコンで「しずめる」を押した（途中でやめた時の分析にも使う。本人 2026-12-30）。新しい120回だけ（おうちの方へ）。前の形の物（n 息・k 気持ち）も混ざる
(function (root) {
  'use strict';
  var KEEP = 120, WAIT = 3000, GAP = 1000, LONG = 10000, QUICK = 8000;   // 記録の数、月が出るまで、前にさわってから空ける間、たたき続けていてもボタンを出すまで、「すぐ戻した」とみなす長さ
  var PLACE = { f: '地図', b: '戦い', q: '問題', r: 'レース', m: '世界のとびら', h: '自分の家', d: 'ダンジョン', k: 'みんなでバトル', o: 'そのほか' };
  // ---- 動き ---- a＝重力を除いた強さ、g＝重力を含む強さ（m/s²）、t＝時刻。z に続きを覚える。返す物：throw 落ちて（投げて）ぶつかった／swing 何度も激しく振った・たたきつけた／''
  // 目安：ふつうに持ちかえる・歩く時は 8 くらいまで。数は、本物の iPad で確かめて直す
  var HIT = 16, FALL = 3, FALLMS = 180, LAND = 22;
  function motion(z, a, g, t) {
    var r = ''; z.p = z.p || []; if (z.t && t - z.t > 500) { z.p = []; z.f = z.fe = 0; } z.t = t;
    if (g < FALL) { z.f = z.f || t; if (t - z.f >= FALLMS) z.fe = t; } else z.f = 0;
    if (z.fe && t - z.fe < 700 && a >= LAND) { z.p = []; z.f = z.fe = 0; return 'throw'; }
    if (a >= HIT && !z.up) { z.up = 1; z.p.push(t); while (z.p.length && t - z.p[0] > 2000) z.p.shift(); if (z.p.length >= 5) { r = 'swing'; z.p = []; } } else if (a < HIT * 0.6) z.up = 0;
    return r;
  }
  // 次に出してよくなるまで。すぐ戻された（ちがった）時は、10分・20分・40分…と長くする
  function calm(z, now, quick) { z.no = quick ? (z.no || 0) + 1 : 0; z.til = now + (quick ? 10 * Math.pow(2, Math.min(z.no, 5) - 1) : 3) * 60000; }
  // さわった時に開いてよいか。at＝暗くなった（または最後に振った）時刻、last＝前にさわった時刻
  function may(at, last, now) { return now - at >= WAIT && now - last >= GAP; }
  // 「つづきから」を出してよいか
  function show(at, last, now) { return may(at, last, now) || now - at >= LONG; }
  function add(s, e) { var l = s.kimo = Array.isArray(s.kimo) ? s.kimo : []; l.push(e); while (l.length > KEEP) l.shift(); }
  // 親が「おちつけた」を押した（t＝押した時刻）。直前の「しずめる」（40分のうち）に、押してから何秒だったかを残す。変えたら true
  function good(s, t) { var l = Array.isArray(s && s.kimo) ? s.kimo : [], i; for (i = l.length - 1; i >= 0; i--) if (l[i] && l[i].w === 'oya' && !l[i].o) { if (l[i].g != null || t < l[i].t || t - l[i].t > 40 * 60000) return false; l[i].g = Math.round((t - l[i].t) / 1000); return true; } return false; }
  var X = { good: good, motion: motion, calm: calm, may: may, show: show, add: add, PLACE: PLACE, WAIT: WAIT };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Ochi = X;

  // ---- ここから画面 ----
  var D = document, O = null, box = null, MZ = {}, hear = false, at = 0, hold = 0, shut = null;
  var MOON = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M62 12a40 40 0 1 0 26 56 33 33 0 0 1-26-56z" fill="#cdbf86"/></svg>';
  var css = '.oc{position:fixed;inset:0;z-index:96;background:#05080f;display:flex;align-items:center;justify-content:center;touch-action:none;animation:oci 1.6s ease-out}@keyframes oci{from{opacity:.35}to{opacity:1}}.oc>svg{width:min(26vmin,190px);opacity:0;transition:opacity 2s}.oc.ok>svg{opacity:.75}.oc.ki>svg{position:absolute;top:7%;right:9%;width:min(17vmin,130px)}'
    + '.oc.oy{animation:ocj 2.6s}@keyframes ocj{from{background:transparent}}@media print{.oc{display:none!important}}';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function open(why, till, old) {   // till＝親のリモコン（rimocon.js）から止めた時、この時刻までは月を出さない（さわっても開かない）。old＝開き直した後か
    if (till) hold = till; if (box || !O || !till && !O.save()) return; var off = null, t0 = Date.now(), last = 0, p = O.place(), m = O.mins(), back = O.stop(), rs = null, sh = false, ev = { t: t0, p: p, m: m, w: why, d: 0 }, mo = O.more && O.more(), o = box = el('<div class="ov oc novb noruby" role="button" aria-label="つづける">' + MOON + '</div>'); at = t0; function tree() { if (!root.Ki) return; o.classList.add('ki'); root.Ki.lay(o, function () { return (Date.now() - t0) / Math.max(60000, till - t0); }); } if (till && !root.Shizu) tree(); var tt = t0, up = 0; if (mo) { ev.a = mo.a; ev.q = mo.q; } if (old) ev.o = 1; if (O.save()) { add(O.save(), ev); O.put(); }
    var look = setInterval(function () { if (!o.isConnected) return fin(); if (till && Date.now() - tt > 60000 && root.Yoru && root.Yoru.touch) { tt = Date.now(); root.Yoru.touch(); } var n1 = Date.now(); if (rs) { sh = n1 - at >= WAIT && (sh || show(at, last, n1)); rs.on(sh); } o.classList.toggle('ok', rs ? sh : n1 - at >= WAIT && n1 >= hold); }, 250);   // ほかの画面に消された時も、後始末をする
    function fin() { if (box !== o) return; box = shut = null; hold = 0; clearInterval(look); if (off) off(); if (rs) rs.end(); var n = Date.now(); ev.d = Math.round((n - t0) / 1000); if (!till) calm(MZ, n, n - t0 < QUICK); o.remove(); if (O.save()) O.put(); back(); } shut = fin;
    // 指を付けた時に決めて、離した時（click）に開く。下のボタンに当たらないように
    var ok = false; o.addEventListener('pointerdown', function () { var n = Date.now(); ok = !rs && n >= hold && may(at, last, n); last = n; }, true); o.addEventListener('click', function (e) { e.stopPropagation(); if (ok) fin(); });
    o.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); D.body.appendChild(o); if (!till && root.Shizu && root.Shizu.rest) { o.classList.add('oy'); o.removeAttribute('role'); o.setAttribute('aria-label', 'ひとやすみ'); rs = root.Shizu.rest(o, fin, { w: why }); }
    // 親のリモコンから：先に「気持ちをしずめる画面」（shizu.js）。開き直した時は、その続きから（たまったパワーも残る。休みの木の画面も shizu.js が出す）
    if (till && root.Shizu) { if (!old) o.classList.add('oy'); off = root.Shizu.lay(o, { id: till, old: old, blue: function () { ev.z = 1; }, note: function (u, z) { ev.u = [u.l, u.r, u.e, u.s, u.dl, u.dr, u.lo]; if (O.save() && (z || Date.now() - up > 10000)) { up = Date.now(); O.put(); } }, go: function () { if (root.Rimocon && root.Rimocon.go) root.Rimocon.go(); fin(); } }); }
  }
  X.open = open; X.close = function () { if (shut) shut(); }; X.on = function () { return !!box; };
  // 大人向け：この14日の一覧
  X.html = function (s) {
    var l = (Array.isArray(s.kimo) ? s.kimo : []).filter(function (e) { return e && isFinite(e.t) && Date.now() - e.t < 14 * 864e5; }).slice(-20).reverse(), z = function (v) { return ('0' + v).slice(-2); };
    return '<p>iPadを何度も強くふる・落とす・投げると、音と動きが止まり、「ひとやすみ」の画面になります。「つづきから」を押すと、続きから遊べます。強くおこっている間は、画面で落ち着かせようとせず、iPadを置いて、大人がそばにいる方が先です。</p>'
      + (l.length ? '<table class="ad"><tr><th>日時</th><th>始めてから</th><th>していた事</th><th>きっかけ</th></tr>' + l.map(function (e) { var d = new Date(e.t); return '<tr><td>' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + z(d.getMinutes()) + '</td><td>' + (isFinite(e.m) ? +e.m + '分' : '−') + '</td><td>' + (PLACE[e.p] || PLACE.o) + '</td><td>' + ({ swing: 'ふった', throw: '落ちた・投げた', oya: '大人が止めた' + (e.z ? '（玉が ひらいた）' : '') }[e.w] || '前のボタン') + '</td></tr>'; }).join('') + '</table>' : '<p>この14日は、まだありません。</p>')
      + '<p class="sub">「どんな時に起きやすいか」を見るための記録です。楽しくてふった時も入ります。本人に見せて問いただすのには使わないでください。</p>';
  };
  // o＝{ save(): 今の記録, put(): 保存, move(): 動きを読んでよいか, busy(): 夜やほかのお知らせの間か, mins(): 開いてからの分, stop(): 止めて、元へ戻す関数を返す, place(): していた所 }
  function moved(e) {
    var g = e.accelerationIncludingGravity, a = e.acceleration, L = function (v) { return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z); }; if (!g || g.x == null) return;
    var G = L(g), n = Date.now(), k = motion(MZ, a && a.x != null ? L(a) : Math.abs(G - 9.8), G, n), s = k && O.save(); if (!k) return; if (box) { at = n; return; }   // 暗い間も振っていたら、月が出るのを待つ
    if (!s || s.opt.nofuri || O.busy() || n < (MZ.til || 0) || !D.documentElement.classList.contains('eb') || D.querySelector('.endp,.adx')) return; open(k);   // はじめの画面・終わりの画面・おうちの方へでは出さない
  }
  X.start = function (o) {
    O = o; D.head.appendChild(el('<style>' + css + '</style>'));
    // 動き：姿勢の見守り（shisei.js）がもらった許可を使う（WebKit では、傾きと動きは同じ1つの許可）。ここからは聞かない
    setInterval(function () { var v = o.move() && !(o.save() && o.save().opt.nofuri); if (v !== hear) { hear = v; root[v ? 'addEventListener' : 'removeEventListener']('devicemotion', moved); MZ.p = []; } }, 2000);
  };
})(typeof window === 'undefined' ? globalThis : window);
