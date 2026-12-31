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
  S.load = function (get) { return S.on ? get('data/tochi_sabaku.json').then(function (f) { S.F.sabaku = f; }) : Promise.resolve(); };
  // 草原（field.json）に、城の東の国ざかいを足す
  S.kusa = function (F) {
    var r = F.rows.slice(); function put(x, y, t) { r[y] = r[y].slice(0, x) + t + r[y].slice(x + t.length); }
    put(27, 6, '.....'); put(27, 7, ':::::'); put(27, 8, '::...');
    S.F.kusa = Object.assign({}, F, { id: 'kusa', skin: 'kusa', name: '草原', rows: r,
      objects: F.objects.concat([['kp0', 31, 6], ['kp1', 31, 8]].map(function (o) { return { kind: o[0], x: o[1], y: o[2], w: 1, h: 1 }; })),
      ev: F.ev.concat([{ id: 'sk1', kind: 'sakai', at: [31, 7], to: 'sabaku', in: [4, 16], face: 'right', won: 1, block: [[30, 7]], rest: 's1', name: 'さばく' }]) });
    return S.F.kusa;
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
