// 島で問題を解く仕組み（本人の依頼 2026-12-28「アイランド系でも、学びにつながる問題を解くシステムを」）。使う島は mini.js の libs に ['omoi.js', 'Omoi'] を足し、下の SRC に問いを足す
//  1) 宝箱（小学生だけ）：たねが 3つ・6つに なったら、近くの平らな所に出る。オレンジの台に とびのると 紙（宿題）の問題を1問（A.desk）。解くと箱が開き、終わりのクイズに出ることを 1つ教える。開けなくても 先へ進める
//  2) おもいだし クイズ：8つ そろった後、その回に 見た物だけから 3問（5・6さいは 2問）。4つから選ぶ（本人 2026-12-28「選択式は4択に」）。計算は出さない。まちがえたら 答えと わけを見せて、最後に もう一度だけ聞く。時間は計らない
(function (root) {
  'use strict';
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  function pics(l, all, f, n) { return l.map(function (k) { return { a: f(k), w: mix(all.filter(function (x) { return x !== k; })).slice(0, 3).map(f), k: k, n: n(k) }; }); }
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function kana(s) { return s.replace(/[一-龥々]+《([^》]+)》/g, '$1'); }
  function bare(s) { return s.replace(/《[^》]*》/g, ''); }
  // 正解 a と、ちがう答え w から 4つの選択肢
  function four(a, w) { return mix([a].concat(mix(w.filter(function (x, i) { return x !== a && w.indexOf(x) === i; })).slice(0, 3))); }

  // 地図の島：l＝見つけた所の番号（見つけた順）、C＝中身（NihonCore か SekaiCore）、o＝{ at(k) 場所, small, hard, flags, flat 方角の前の言葉 }
  function chizu(l, C, o) {
    var out = [], all = C.P.map(function (_, i) { return i + 1; }), was = l.map(C.name);
    function near(k) { var r = C.region(k); return o.hard ? all.filter(function (j) { return j !== k && r.p.indexOf(j) >= 0; }).map(C.name).concat(was) : was; }
    l.forEach(function (k, i) {
      var p = C.P[k - 1], n = p[0], r = C.region(k), stem = bare(n).replace(/[都府県]$/, ''), tell = bare(n) + '|' + p[2];
      if (bare(p[1]).indexOf(stem) < 0) out.push({ k: 'mono' + k, g: 'mono', q: '台《だい》の 上《うえ》に「' + p[1] + '」が あったのは どこ？', a: n, w: near(k), full: '「' + p[1] + '」は ' + n });
      if (o.flags && k <= C.FLAGS) out.push({ k: 'hata' + k, g: 'hata', flag: k, q: 'この 国旗《こっき》は どこの 国《くに》？', a: n, w: near(k).filter(function (x) { return all.some(function (j) { return j <= C.FLAGS && C.name(j) === x; }); }), full: 'この 国旗《こっき》は ' + n });
      if (!o.small && r.p.length > 1 && r.id !== 'ocean' && bare(r.n).indexOf(stem) < 0 && stem.indexOf(bare(r.n)) < 0 && !(o.flags && (k === 11 || k === 12))) out.push({ k: 'chiho' + k, g: 'chiho', q: n + 'は、' + (o.flags ? '世界《せかい》の どの 地域《ちいき》' : 'どの 地方《ちほう》') + '？', a: r.n, w: C.R.filter(function (x) { return x.id !== 'ocean' && x.id !== 'antarc'; }).map(function (x) { return x.n; }), full: n + 'は ' + r.n });
      // （トルコとロシアは アジアと ヨーロッパに またがるので、地域は聞かない）
      // 方角：まっすぐ東西南北に近い組だけ（ななめは 答えが まぎらわしい。海は 広いので 聞かない。世界地図で 半分より遠い組は、本物の 近い向きと 逆に なるので 聞かない）
      if (!o.small && i && r.id !== 'ocean') for (var j = i - 1; j >= Math.max(0, i - 3); j--) { if (C.region(l[j]).id === 'ocean') continue; var a = o.at(l[j]), b = o.at(k), g = o.flags && Math.abs(b[0] - a[0]) > o.wide / 2 ? 45 : ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) / Math.PI * 180) + 360) % 360, d = Math.round(g / 90) % 4; if (Math.abs(((g - d * 90 + 540) % 360) - 180) > 18) continue; var D4 = ['北《きた》', '東《ひがし》', '南《みなみ》', '西《にし》'], m = C.name(l[j]); out.push({ k: 'muki' + l[j] + '_' + k, g: 'muki', q: (o.flat || '') + m + 'から 見《み》て、' + n + 'は どの 方角《ほうがく》？', a: D4[d], w: D4, full: m + 'から 見《み》て、' + n + 'は ' + D4[d] }); break; }
    });
    return out;
  }
  function kusa(l, C) {
    var P = C.P, G = { ari: ['atama', 'mune', 'hara'], mushi: ['ten', 'kumo', 'dango'], kusa: ['ne', 'kuki', 'ha', 'hana', 'mi', 'tubomi'] }, MORE = { ari: 'アリの 足《あし》', mushi: 'ムカデ' }, SP = { hana: '花《はな》びらが さいた 後《あと》に、実《み》が できるのは どれ？', ten: 'この 中《なか》で、昆虫《こんちゅう》は どれ？', ryoku: '葉《は》の 中《なか》に ある、緑《みどり》の 小《ちい》さな つぶの 名前《なまえ》は？', siyo: 'たねから はじめに 出《で》て くる 葉《は》の 名前《なまえ》は？' };
    return l.filter(function (k) { return P[k] && (SP[k] || Object.keys(G).some(function (x) { return G[x].indexOf(k) >= 0; })); }).map(function (k) { var g = Object.keys(G).filter(function (x) { return G[x].indexOf(k) >= 0; })[0]; return { k: k, g: g || k, q: SP[k] || P[k][1].replace(/ ところ$/, ' のは') + ' どこ？', a: P[k][0], w: k === 'ryoku' ? ['花粉《かふん》', 'たね', 'つぼみ'] : k === 'siyo' ? ['花《はな》びら', 'つぼみ', '根《ね》'] : G[g].filter(function (x) { return k !== 'hana' || x !== 'tubomi' && x !== 'mi'; }).map(function (x) { return P[x][0]; }).concat(MORE[g] || []), full: P[k][2] }; });
  }
  var SIRI = 'シリウス', KYOKU = '北極星《ほっきょくせい》', HOSI = {
    antares: ['さそり座《ざ》の、赤《あか》い 1等星《とうせい》の 名前《なまえ》は？', 'アンタレス', ['ベガ', SIRI, 'デネブ']], tri: ['夏《なつ》の 大三角《だいさんかく》は、ベガと デネブと、あと 1つは？', 'アルタイル', [SIRI, 'アンタレス', 'リゲル']],
    vega: ['七夕《たなばた》の「おりひめ星《ぼし》」は どの 星《ほし》？', 'ベガ', ['デネブ', SIRI, 'アンタレス']], deneb: ['はくちょう座《ざ》の 1等星《とうせい》は どれ？', 'デネブ', ['アンタレス', 'リゲル', SIRI]], altair: ['七夕《たなばた》の「ひこ星《ぼし》」は どの 星《ほし》？', 'アルタイル', ['デネブ', SIRI, 'アンタレス']],
    hokuto: ['北斗七星《ほくとしちせい》は、何《なに》の 形《かたち》に ならんで いた？', 'ひしゃく', ['W', '三角《さんかく》', '十字《じゅうじ》']], polaris: ['いつも ほぼ 真北《まきた》に 見《み》える 星《ほし》は？', KYOKU, ['アンタレス', 'ベガ', SIRI]], kasio: ['カシオペヤ座《ざ》は、どんな 形《かたち》？', 'Wの 形《かたち》', ['ひしゃくの 形《かたち》', '三角《さんかく》の 形《かたち》', '十字《じゅうじ》の 形《かたち》']],
    betel: ['オリオン座《ざ》の、赤《あか》い 1等星《とうせい》は どれ？', 'ベテルギウス', ['リゲル', SIRI, 'アンタレス']], rigel: ['オリオン座《ざ》の、青白《あおじろ》い 1等星《とうせい》は どれ？', 'リゲル', ['ベテルギウス', 'アンタレス', SIRI]], sirius: ['夜空《よぞら》の 星座《せいざ》の 星《ほし》で、いちばん 明《あか》るいのは？', SIRI, ['ベガ', KYOKU, 'リゲル']],
    toki: ['夜《よる》の オリオン座《ざ》は、時間《じかん》が たつと どう なる？', '東《ひがし》から 西《にし》へ 動《うご》く', ['動《うご》かない', '西《にし》から 東《ひがし》へ 動《うご》く', '上《うえ》へ まっすぐ のぼる'], '東《ひがし》から 南《みなみ》の 空《そら》を 通《とお》って、西《にし》へ 動《うご》くよ。星《ほし》の ならび方《かた》は 変《か》わらない'] };
  function hosi(l, C, o) { return l.filter(function (k) { return HOSI[k] && !(o && o.small && k === 'toki'); }).map(function (k) { var h = HOSI[k]; return { k: k, g: k, q: h[0], a: h[1], w: h[2], full: h[3] || C.Q[k].f || C.N[C.Q[k].k][1] }; }); }

  // 地図記号：記号を見て名前、由来から名前。ちがう答えは 似た記号を先に
  function machi(l, C, o) {
    var P = C.P, NM = function (k) { return o && o.small ? P[k][3] : P[k][0]; }, out = [];
    l.forEach(function (k) {
      var g = C.R.filter(function (r) { return r[1].indexOf(k) >= 0; })[0][1], w = P[k][5].concat(mix(g.filter(function (x) { return x !== k && P[k][5].indexOf(x) < 0; })), mix(Object.keys(P).filter(function (x) { return x !== k && g.indexOf(x) < 0 && P[k][5].indexOf(x) < 0; }))).slice(0, 3).map(NM), a = NM(k);
      out.push({ k: 'kigou' + k, g: 'kigou', pic: C.svg(k), q: 'この 記号《きごう》は 何《なに》？', a: a, w: w, full: 'この 記号《きごう》は ' + a }); if (!(o && o.small)) out.push({ k: 'moto' + k, g: 'moto', q: '『' + P[k][1] + '』の 記号《きごう》は どれ？', a: a, w: w, full: P[k][0] + 'は、' + C.moto(k) });
    }); return out;
  }

  // すべての問い（たね）から n 問。同じ種類が続かないように。had＝宝箱で もう教えた問い（先に出す）
  function choose(l, n, had) {
    var out = (had || []).slice(0, n), gs = {}; out.forEach(function (o) { gs[o.g] = (gs[o.g] || 0) + 1; }); l = mix(l).filter(function (o) { return !out.some(function (x) { return x.k === o.k; }); });
    while (out.length < n && l.length) { var b = l.reduce(function (a, o) { return (gs[o.g] || 0) < (gs[a.g] || 0) ? o : a; }); l.splice(l.indexOf(b), 1); if (out.some(function (x) { return x.a === b.a && x.g !== 'muki' && b.g !== 'muki'; }) && l.length >= n - out.length) continue; gs[b.g] = (gs[b.g] || 0) + 1; out.push(b); }
    return out;
  }
  var SRC = {
    nihon: function (l, o) { return chizu(l, root.NihonCore, o); }, sekai: function (l, o) { o.flags = true; o.flat = '地図《ちず》の 上《うえ》で、'; return chizu(l, root.SekaiCore, o); },
    kusa: function (l) { return kusa(l, root.KusaCore); }, hosi: function (l, o) { return hosi(l, root.HosiCore, o); }, machi: function (l, o) { return machi(l, root.MachiCore, o); }, kazan: function (l, o) { return root.KazanCore.quiz(l, o.small, o.q); }
  };

  // 島の土台（shima_base.js）から：make(A, I, 島の id) → { world() 島を作った後, got(数) たねを取った時, tick(dt), quiz() → Promise({ ok, n }) }
  function make(A, I, id) {
    var X = A.X, T3 = X.T3, AT = [3, 6], chest = null, wait = 0, MT = {}, RAY = null; if (!SRC[id]) return null;
    function all() { var w = A.W, l = w.q.l.filter(function (o) { return w.found[o.r]; }).map(function (o) { return o.k; }), h = A.S.lv === 'c' || A.S.lv === 'd'; return SRC[id](l, { at: I.at, wide: I.wide, small: X.small, hard: h, q: w.q }); }
    function mt(c) { return MT[c] || (MT[c] = A.keep(new T3.MeshLambertMaterial({ color: c }))); }
    function bx(g, c, w, h, d, x, y, z) { var m = new T3.Mesh(new T3.BoxGeometry(w, h, d), mt(c)); m.position.set(x, y, z); m.userData.g = 1; g.add(m); }
    // 物の無い所を、主人公の前のほうから さがす。山の多い地図でも出せるように、1段までの でこぼこは 下に木の台をしいて平らにする
    function high(x, z) { var a = 99, b = 0; for (var u = -1; u <= 1; u++) for (var v = -3; v <= 1; v++) { var t = A.top(Math.floor(x) + u, Math.floor(z) + v); a = Math.min(a, t); b = Math.max(b, t); } return [a, b]; }
    function spot() {
      var p = A.p, y = Math.round(p.y), f = p.yaw, B = A.W.box; if (Math.abs(p.y - y) > 0.12) return null;
      for (var r = 4; r <= 15; r++) for (var i = 0; i < 12; i++) {
        var a = f + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, x = Math.floor(p.x - Math.sin(a) * r) + 0.5, z = Math.floor(p.z - Math.cos(a) * r) + 0.5, ok = true;
        var hi = high(x, z); if (hi[0] < 2 || hi[1] - hi[0] > 1 || hi[1] > y + 1 || hi[1] < y - 3) continue;
        if (ok && B.some(function (b) { return b.x1 > x - 1.8 && b.x0 < x + 1.8 && b.z1 > z - 3.5 && b.z0 < z + 1.8 && b.y1 > hi[0] - 0.5 && b.y0 < hi[1] + 4; })) ok = false;
        if (ok && I.off && I.off(x, z)) ok = false;
        if (ok && A.W.yuk.some(function (m) { return m.parent && Math.hypot(m.position.x - x, m.position.z - z) < 3.6; })) ok = false;
        if (ok && Object.keys(A.W.seeds).some(function (k) { var s = A.W.seeds[k]; return Math.hypot(s.x - x, s.z - z) < 3; })) ok = false;
        if (ok) return [x, z];
      }
      return null;
    }
    function put(k, at, nw) {
      var w = A.W, x = at[0], z = at[1], hi = high(x, z), y = hi[1] + 0.22, g = new T3.Group(), lid = new T3.Group(); bx(g, '#a8672f', 2, 1, 1.3, 0, 0.5, 0); bx(g, '#ffd23d', 2.08, 0.2, 1.38, 0, 0.92, 0); bx(g, '#ffd23d', 0.24, 1.02, 1.38, -0.7, 0.51, 0); bx(g, '#ffd23d', 0.24, 1.02, 1.38, 0.7, 0.51, 0);
      bx(lid, '#c07c3c', 2, 0.55, 1.3, 0, 0.28, 0.65); bx(lid, '#ffd23d', 0.24, 0.6, 1.38, -0.7, 0.29, 0.65); bx(lid, '#ffd23d', 0.24, 0.6, 1.38, 0.7, 0.29, 0.65); bx(lid, '#fff6dc', 0.46, 0.46, 0.14, 0, 0.1, 1.33); lid.position.set(0, 1.02, -0.65); g.add(lid); var ray = new T3.Mesh(new T3.BoxGeometry(0.9, 16, 0.9), RAY || (RAY = A.keep(new T3.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.55, depthWrite: false, fog: false })))); ray.position.y = 9.4; ray.userData.g = 1; g.add(ray); g.position.set(x, y, z - 1.7); w.g.add(g);
      bx(g, '#d9a45f', 3.2, y - hi[0] + 0.1, 4.8, 0, (hi[0] - y - 0.1) / 2, 0.8); bx(g, '#fff6dc', 3.3, 0.1, 4.9, 0, -0.06, 0.8); var fl = { x0: x - 1.6, x1: x + 1.6, y0: hi[0] - 0.1, y1: y, z0: z - 3.3, z1: z + 1.5, dx: 0, dy: 0, dz: 0, still: true }; w.box.push(fl);
      var b = { x0: x - 1, x1: x + 1, y0: y, y1: y + 1.5, z0: z - 2.35, z1: z - 1.05, dx: 0, dy: 0, dz: 0 }; w.box.push(b); chest = { k: k, w: w, g: g, bs: [b, fl], x: x, y: y, z: z };
      var o = A.desk(k, x, z, 1, function () { open(lid); }, function () { w.q.tk.free = 1; }), d = y - A.top(Math.floor(x), Math.floor(z)); o.b.m.position.y += d; o.b.y0 += d; o.b.y1 += d; if (A.wa) A.wa.on(o.b).any = 1;   // 輪のある世界では、止まっても 開く。 紙の台を 木の台の上へ
      if (nw) { X.burst(x, y + 1.4, z - 1.7, 34, 6, ['#ffe14d', '#ffffff', '#ffb03d']); X.snd('get'); A.cube && X.later(function () { if (A.W === w && A.mode === 'play') A.tip('宝箱《たからばこ》が 出《で》た！ 黄色《きいろ》い 光《ひかり》の 所《ところ》の <b>オレンジの 台《だい》</b>' + (w.q.tk.free ? (A.wa ? 'の 上《うえ》で 止《と》まると' : 'に とびのると') + ' 開《ひら》くよ' : (A.wa ? 'の 上《うえ》で 止《と》まって' : 'に とびのって') + '、紙《かみ》の 問題《もんだい》を とくと 開《ひら》くよ'), 9); }, 1800); }
    }
    function clear() { var c = chest; if (!c) return; chest = null; if (c.w !== A.W) return; c.bs.forEach(function (b) { var i = c.w.box.indexOf(b); if (i >= 0) c.w.box.splice(i, 1); }); X.burst(c.x, c.y + 1, c.z - 1.7, 16, 4, ['#ffe14d', '#ffffff']); c.w.g.remove(c.g); c.g.traverse(function (m) { if (m.userData.g) m.geometry.dispose(); }); }
    function open(lid) {
      var w = A.W, q = w.q, c = chest, t = choose(all(), 1 + (q.om || []).length, q.om).slice(-1)[0]; q.tk.at = null; q.tk.n++; if (t && !(q.om || []).some(function (o) { return o.k === t.k; })) (q.om = q.om || []).push(t); else t = null;
      A.anim(0.7, function (u) { lid.rotation.x = -1.9 * u * (2 - u); }, null); X.burst(c.x, c.y + 1.6, c.z - 1.7, 44, 7, ['#ffe14d', '#ff8cc0', '#7fe0ff', '#ffffff']); [523, 659, 784, 1047].forEach(function (f, i) { X.later(function () { X.tone(f, 0.28, 0.13, 'triangle'); }, i * 110); });
      X.later(function () { if (A.W !== w || A.mode !== 'play') return; if (t) { var o = X.ov('<div class="mi-pn mi-ask om"><h2>宝箱《たからばこ》が 開《ひら》いた！</h2><p class="mi-lead">終《お》わりの クイズの ヒント</p>' + (t.pic ? pic(t.pic) : t.flag ? flag(t.flag) : '') + '<b class="mi-q">' + t.full + '</b><div class="mi-c"><button class="go">おぼえた</button></div></div>'); o.querySelector('.go').onclick = function () { X.off(); clear(); }; } else clear(); }, 1300);
    }
    function pic(s) { return '<i class="om-kg">' + s + '</i>'; }
    function flag(k) { var i = k - 1; return '<i class="om-fl" role="img" aria-label="国旗" style="background-position:' + i % 6 * 20 + '% ' + Math.floor(i / 6) * 20 + '%"></i>'; }
    function hima() { return !X.small && !!(X.opt.hima && X.opt.hima()); }   // 紙の時間：島の中では、宝箱も クイズも 出さない
    function world() { chest = null; wait = 0; var t = A.W.q.tk; if (t && t.at && A.paper && !hima()) put('takara' + t.n, t.at, false); }
    function got(n) { if (!A.paper || hima() || AT.indexOf(n) < 0) return; var q = A.W.q; q.tk = q.tk || { n: 0, at: null }; if (!q.tk.at) { q.tk.go = 1; wait = 3; } }
    function tick(dt) { var t = A.W && A.W.q.tk; if (!t || !t.go || A.mode !== 'play') return; if ((wait -= dt) > 0) return; wait = 0.6; if (!A.paper || hima()) { t.go = 0; return; } if (I.view || I.hito && I.hito.on || A.tipOn && !I.spot || !A.p.on || A.p.ride || X.el.querySelector('.mi-ov')) return; var s = I.spot ? I.spot() : spot(); if (!s) return; t.go = 0; t.at = s; put('takara' + t.n, s, true); A.save(); }
    // ---- 終わりのクイズ ----
    function ask(o, i, n, re) {
      return new Promise(function (ok) {
        var f = X.small ? kana : function (s) { return s; }, c = four(o.a, o.w), h = X.ov('<div class="mi-pn mi-ask om"><p class="mi-lead">' + (re ? 'もう一度《いちど》 おもいだそう' : 'おもいだし クイズ ' + i + ' / ' + n) + '</p>' + (o.pic ? pic(o.pic) : o.flag ? flag(o.flag) : '') + '<b class="mi-q">' + f(o.q) + '</b><div class="mi-ans">' + c.map(function (x, j) { return '<button data-i="' + j + '">' + f(x) + '</button>'; }).join('') + '</div><p class="mi-say" role="status">' + f('ゆっくり 考《かんが》えて いいよ') + '</p><div class="mi-c"></div></div>'), b = [].slice.call(h.querySelectorAll('[data-i]')), over = false, say = h.querySelector('.mi-say');
        b.forEach(function (e, j) { e.onclick = function () {
          if (over) return; over = true; var good = c[j] === o.a; b.forEach(function (y, k) { y.disabled = true; y.classList.toggle('ok', c[k] === o.a); y.classList.toggle('ng', k === j && !good); }); X.snd(good ? 'friend' : 'put');
          say.className = 'mi-say ' + (good ? 'ok' : 'ng'); say.innerHTML = X.F((good ? f('正解《せいかい》！ ') : '') + f(o.full)); h.made = Date.now(); h.querySelector('.mi-c').innerHTML = X.F('<button class="go">次《つぎ》へ</button>'); h.querySelector('.go').onclick = function () { X.off(); ok(good); }; if (X.small) X.tell(say.textContent && f(o.full));
        }; });
      });
    }
    // 小さい子は、字を読んで選ばない。記号と国旗は「○○の きごうは どれ？」と声で聞いて、絵で選ぶ。ほかの島と、声が出ない端末は、絵と声の1問（X.toi）
    function kid(n) {
      var l = A.W.q.l.filter(function (o) { return A.W.found[o.r]; }).map(function (o) { return o.k; }), P;
      if (id === 'machi') { P = root.MachiCore.P; return mix(pics(l, Object.keys(P), function (k) { return pic(root.MachiCore.svg(k)); }, function (k) { return kana(P[k][3]); })).slice(0, n).map(function (o) { return { k: 'e' + o.k, q: '「' + o.n + '」の きごうは どれ？', a: o.a, w: o.w, full: '「' + o.n + '」の きごうは これ' }; }); }
      if (id === 'sekai') { P = root.SekaiCore; var fl = P.P.map(function (_, i) { return i + 1; }).slice(0, P.FLAGS); return mix(pics(l.filter(function (k) { return k <= P.FLAGS; }), fl, flag, function (k) { return kana(P.name(k)); })).slice(0, n).map(function (o) { return { k: 'e' + o.k, q: '「' + o.n + '」の はたは どれ？', a: o.a, w: o.w, full: '「' + o.n + '」の はたは これ' }; }); }
      return [];
    }
    async function quizKid() {
      var l = root.Yomi && root.Yomi.sure() ? kid(2) : [], n = 0, ok = 0, i, r; for (i = 0; i < l.length; i++) { n++; if (await ask(l[i], i + 1, l.length)) ok++; } if (n) return { ok: ok, n: n };
      for (i = 0; i < 2; i++) { r = await X.toi(); if (!r || r.quit) break; n++; if (r.ok) ok++; } return { ok: ok, n: n };
    }
    async function quiz() {
      if (X.small) return quizKid(); if (hima()) return { ok: 0, n: 0 };
      var n = X.small ? 2 : 3, l = choose(all(), n, A.W.q.om), ng = [], ok = 0; if (!l.length) return { ok: 0, n: 0 };
      for (var i = 0; i < l.length; i++) if (await ask(l[i], i + 1, l.length)) ok++; else ng.push(l[i]);
      if (ng.length === 1 && l.length > 1 && ng[0] === l[l.length - 1]) ng.unshift(l[0]);   // 答えを見た すぐ後に同じ問いだと 思い出す練習に ならないので、合った問いを 1つ はさむ
      for (i = 0; i < ng.length; i++) await ask(ng[i], 0, 0, true);
      return { ok: ok, n: l.length };
    }
    return { world: world, got: got, tick: tick, quiz: quiz, kid: kid, all: all, A: A, spot: spot, get chest() { return chest; } };
  }
  root.Omoi = { make: make, chizu: chizu, kusa: kusa, hosi: hosi, machi: machi, choose: choose, four: four, kana: kana, HOSI: HOSI }; if (typeof module !== 'undefined') module.exports = root.Omoi;
})(typeof window === 'undefined' ? globalThis : window);
