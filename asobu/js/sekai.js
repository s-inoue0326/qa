// 一つながりの世界（見本）。土地ごとに地図を分け、国ざかい（kind:'sakai'）を歩いて行き来する。?sekai=1 の時だけ動く。土地の形は data/tochi_{名前}.json
// 記録には s.land（今いる土地。無ければ草原）だけを足す。前からの記録は、そのまま草原にいることになる
(function (root) {
  'use strict';
  var S = { on: typeof location !== 'undefined' && /[?&]sekai=1/.test(location.search), quiet: 0, KUNI: ['kusa', 'sabaku', 'aki', 'yoru', 'sakura', 'yuki', 'kazan', 'okashi', 'umi', 'sora'], F: {} };
  S.has = function (id) { return !!S.F[id]; };
  S.of = function (s) { return S.on && s.land && S.F[s.land] ? s.land : 'kusa'; };               // 今いる土地
  S.go = function (s) { return S.KUNI[Math.min(9, s.hero.won)]; };                              // 今の章の土地
  S.away = function (s) { return S.on && S.go(s) !== 'kusa' && S.has(S.go(s)); };               // 今の章が、草原のほかの土地か（まだ作っていない土地の章は、今までどおり草原の景色だけ替わる）
  S.open = function (s, e) { return s.hero.won >= (e.won || 0) && S.has(e.to); };
  S.load = function (get) { return S.on ? Promise.all([get('data/tochi_kusa.json'), get('data/tochi_sabaku.json')]).then(function (a) { S.F.kusa = a[0]; S.F.sabaku = a[1]; S.F.machi = machi(); }) : Promise.resolve(); };
  // 家族の街だけの土地。街の道と建物は、今までどおり shu_map.js が右へ足す
  function machi() {
    var r = [], y, i; for (y = 0; y < 63; y++) { var a = Array(32).fill('T'); if (y > 32 && y < 37) for (i = 27; i < 32; i++) a[i] = y === 34 || y === 35 ? '=' : i > 27 ? '*' : 'T'; r.push(a.join('')); }
    return { id: 'machi', skin: 'kusa', tall: 1, name: '家族の街', start: [29, 34], rows: r, plots: [], objects: [], safe: [[0, 0, 31, 62]], ev: [{ id: 'sk5', kind: 'sakai', at: [27, 34], block: [[27, 35]], to: 'kusa', in: [58, 33], face: 'left', rest: 'w2', name: '草原' }] };
  }
  // 前の1枚の地図で遊んでいた記録を、新しい土地へ移す（1度だけ）。持ち物・建てた家・宝箱・進み具合には さわらない
  S.utsu = function (s, F, safe) {
    if (!S.on || s.sk === 2) return; s.sk = 2; if (s.land || !s.pos) return; if (s.pos[0] > 31) { s.land = 'machi'; return; }
    var y = s.pos[1], x = s.pos[0], id = s.clear < 3 && y > 40 ? (y > 50 ? 'w1' : 'w5') : y < 20 && s.warp && s.warp.w4 ? 'w4' : y < 30 && s.warp && s.warp.w3 ? 'w3' : 'w2', e = F.ev.filter(function (e) { return e.id === id; })[0]; s.pos = [e.at[0], e.at[1] + 1]; delete s.back;
  };
  // 国ざかいの見た目：門（arch）か柱と、行き先の名札。閉じている間は、とびらの格子（gate）
  S.look = function (e, A, ok, goal, still) {
    return { gate: { img: A.prop('bars'), pixel: true, gate: true }, draw: function (g, X, Y, B, t) {
      if (e.arch) A.put(g, A.now, e.arch, X, Y, B); var f = B * 0.3, d = e.face, s = d === 'left' ? '◀ ' + e.name : d === 'right' ? e.name + ' ▶' : '▲ ' + e.name;
      return function () {
        if (Date.now() < S.quiet) return;   // 渡っている間は、前の画面の行き先の札だけ
        g.font = '800 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; var w = g.measureText(s).width + f, h = f * 1.6, x = d === 'left' ? X - B * 0.4 : d === 'right' ? X + B * 0.4 - w : X - w / 2, y = e.arch ? Y - 2.78 * B : Y + 0.35 * B, b = still || !goal ? 0 : Math.abs(Math.sin(t * 3)) * B * 0.12;
        g.fillStyle = '#5a3216'; g.fillRect(x - 3, y - b - 3, w + 6, h + 6); g.fillStyle = goal ? '#ffe14d' : '#fff8e6'; g.fillRect(x, y - b, w, h); g.fillStyle = '#33291c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, y - b + h * 0.53);
      };
    } };
  };
  root.Sekai = S;
})(typeof window === 'undefined' ? globalThis : window);
