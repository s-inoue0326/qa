// 一つながりの世界。土地ごとに地図を分け、国ざかい（kind:'sakai'）を歩いて行き来する。前の1枚の地図に戻す時は ON を false に（?sekai=0 でも試せる）。?sekai=1 は、記録を分けた見本。土地の形は data/tochi_{名前}.json
// 記録には s.land（今いる土地。無ければ草原）だけを足す。前からの記録は、そのまま草原にいることになる
(function (root) {
  'use strict';
  var ON = true, S = { on: typeof location !== 'undefined' && (/[?&]sekai=1/.test(location.search) || ON && !/[?&]sekai=0/.test(location.search)), quiet: 0, KUNI: ['kusa', 'sabaku', 'aki', 'yoru', 'sakura', 'yuki', 'kazan', 'okashi', 'umi', 'sora'], F: {} };
  S.has = function (id) { return !!S.F[id]; };
  S.of = function (s) { return S.on && s.land && S.F[s.land] ? s.land : 'kusa'; };               // 今いる土地
  S.go = function (s) { return S.KUNI[Math.min(9, s.hero.won)]; };                              // 今の章の土地
  S.now = function (s) { return S.has(S.go(s)) ? S.go(s) : 'kusa'; };                           // 今の章の話と相手がいる土地（まだ作っていない土地の章は草原）
  S.away = function (s) { return S.on && S.go(s) !== 'kusa' && S.has(S.go(s)); };               // 今の章が、草原のほかの土地か（まだ作っていない土地の章は、今までどおり草原の景色だけ替わる）
  S.open = function (s, e) { return s.hero.won >= (e.won || 0) && S.has(e.to); };
  S.load = function (get) { return S.on ? Promise.all([get('data/tochi_kusa.json'), get('data/tochi_sabaku.json')]).then(function (a) { S.F.kusa = a[0]; S.F.sabaku = a[1]; S.F.machi = machi(); }) : Promise.resolve(); };
  // 家族の街だけの土地。街の道と建物は、今までどおり shu_map.js が右へ足す
  function machi() {
    var r = [], y, i; for (y = 0; y < 63; y++) { var a = Array(32).fill('T'); if (y > 32 && y < 37) for (i = 27; i < 32; i++) a[i] = y === 34 || y === 35 ? '=' : i > 27 ? '*' : 'T'; r.push(a.join('')); }
    return { id: 'machi', skin: 'kusa', tall: 1, name: '家族の街', start: [29, 34], rows: r, plots: [], objects: [], safe: [[0, 0, 31, 62]], ev: [{ id: 'sk5', kind: 'sakai', at: [27, 34], block: [[27, 35]], to: 'kusa', in: [58, 33], face: 'left', rest: 'w2', name: '草原' }] };
  }
  // 見本を試す入口（sekai.html の3つのボタン）。to＝hama（はじめの浜から）・mon（東の門の前から）・mae（ふだんの記録の写しで）。見本の入れ物を空にしてから始める
  function idb(n, mode, f) { return new Promise(function (ok, ng) { var q = indexedDB.open(n, 1); q.onupgradeneeded = function () { q.result.createObjectStore('save'); }; q.onerror = function () { ng(q.error); }; q.onsuccess = function () { var d = q.result, t = d.transaction('save', mode), r = f(t.objectStore('save')); t.oncomplete = function () { d.close(); ok(r); }; t.onerror = function () { d.close(); ng(t.error); }; }; }); }
  S.tame = async function () {
    var m = S.on && /[?&]to=(hama|mon|mae)/.exec(location.search), l = []; if (!m) return; S.want = m[1];
    if (S.want === 'mae') await idb('honmono_kids_save', 'readonly', function (o) { o.openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { if (!/^old_/.test(c.key)) l.push([c.key, c.value]); c.continue(); } }; });
    await idb('kids_save', 'readwrite', function (o) { o.clear(); l.forEach(function (x) { delete x[1].sk; delete x[1].land; o.put(x[1], x[0]); }); }); await idb('kids_save_en', 'readwrite', function (o) { o.clear(); });
    history.replaceState(null, '', location.pathname + '?sekai=1');
  };
  S.oku = function (s, C, A) {
    if (!A.sekai) { A.sekai = 1; (function f(o) { for (var k in o) { if (o[k] === '南の広場だよ。') o[k] = '市場の南だよ。'; else if (o[k] && typeof o[k] === 'object') f(o[k]); } })(A); }   // 店の場所が変わった所だけ、話を直す
    if (S.want !== 'hama' && S.want !== 'mon') return; var w = S.want === 'mon' ? 1 : 0, i; S.want = ''; s.hero.name = 'おためし'; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 3, 1); C.setKanji(s, 3, 0); C.initSub(s, 3); Object.keys(A.story).forEach(function (k) { s.seen[k] = 1; }); for (i = 0; i < 9; i++) s.seen['n' + i] = 1; s.seen.intro = 1; s.sk = 2;
    s.pos = [5, 43]; if (w) { s.clear = 8; s.hero.lv = 12; s.hero.won = s.told = s.gate = 1; s.pos = [55, 14]; s.warp = { w1: 1, w2: 1, w3: 1, w4: 1, w5: 1, w6: 1 }; s.rest = 'w2'; }
  };
  // 前の1枚の地図で遊んでいた記録を、新しい土地へ移す（1度だけ）。持ち物・建てた家・宝箱・進み具合には さわらない
  S.utsu = function (s, F, safe) {
    if (!S.on) return S.modosu(s); if (s.sk === 2) return; s.sk = 2; if (s.land || !s.pos) return; s.sk0 = { p: s.pos.slice(), r: s.rest || null }; if (s.friend) s.seen.lk_new = 1; if (s.pos[0] > 31) { s.land = 'machi'; return; }
    var y = s.pos[1], x = s.pos[0], id = s.clear < 3 && y > 40 ? (y > 50 ? 'w1' : 'w5') : y < 20 && s.warp && s.warp.w4 ? 'w4' : y < 30 && s.warp && s.warp.w3 ? 'w3' : 'w2', e = F.ev.filter(function (e) { return e.id === id; })[0]; s.pos = [e.at[0], e.at[1] + 1]; delete s.back;
  };
  // 前の1枚の地図へ戻す（ON を false にした版で開いた時）。変えていたのは いる所と休む所だけなので、引きつぐ前の所へ戻すだけでよい
  S.modosu = function (s) {
    if (s.sk !== 2) return; if (s.sk0) { s.pos = s.sk0.p; s.rest = s.sk0.r; } else { delete s.pos; s.rest = s.warp && s.warp.w2 ? 'w2' : null; } if (!s.rest) delete s.rest;
    ['sk', 'sk0', 'land', 'back'].forEach(function (k) { delete s[k]; }); Object.keys(s.seen).forEach(function (k) { if (/^lk_/.test(k)) delete s.seen[k]; });
  };
  // 国ざかいの見た目：門（arch）か柱と、行き先の名札。閉じている間は、とびらの格子（gate）
  S.look = function (e, A, ok, goal, still) {
    return { gate: { img: A.prop('bars'), pixel: true, gate: true }, draw: function (g, X, Y, B, t) {
      if (e.arch) A.put(g, A.now, e.arch, X, Y, B); var f = B * 0.3, d = e.face, s = d === 'left' ? '◀ ' + e.name : d === 'right' ? e.name + ' ▶' : '▲ ' + e.name;
      return function () {
        if (Date.now() < S.quiet) return;   // 渡っている間は、前の画面の行き先の札だけ
        g.font = '800 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; var w = g.measureText(s).width + f, h = f * 1.6, x = d === 'left' ? X - B * 0.4 : d === 'right' ? X + B * 0.4 - w : X - w / 2, y = e.arch ? Y - 2.78 * B : Y + 0.35 * B, /* 画面の右や左の外へは出さない */ W0 = g.canvas.width, b = still || !goal ? 0 : Math.abs(Math.sin(t * 3)) * B * 0.12;
        if (X > -2 * B && X < W0 + 2 * B) x = Math.max(6, Math.min(W0 - w - 6, x));
        g.fillStyle = '#5a3216'; g.fillRect(x - 3, y - b - 3, w + 6, h + 6); g.fillStyle = goal ? '#ffe14d' : '#fff8e6'; g.fillRect(x, y - b, w, h); g.fillStyle = '#33291c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, y - b + h * 0.53);
      };
    } };
  };
  root.Sekai = S;
})(typeof window === 'undefined' ? globalThis : window);
