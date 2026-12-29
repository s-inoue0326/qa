// 旅を1本につなぐ：駅（出会い→新幹線→栃木→帰り）と 空港（飛行機→タイ→帰り）。家の側は opt.eki・opt.ekiTick・opt.kuko・opt.tabi にわたすだけ
//  var g = TochiGo.make({ d: 記録（save の中の1つの入れ物、そのまま書きかえる）, save: function () {}, now: Date.now, day: 'YYYY-MM-DD' を返す関数, part: norimono.glb の部品, ekiAt: [x,y,z,向き], small, still, F, say, noru: 乗り物の画面を入れる要素 })
//  記録 d＝{ ok 仲間か, n:{ 行き先: 行った回数 }, t:{ 日: { 場面: 秒 } }, h:{ 方角: [正解, まちがい] }, a 前に方角を聞いた日 }。場面＝eki・densha・tochigi・hikouki・tai（遊んだ時間を 場面ごとに見て、何を楽しんだかを知るため。40日分まで）
(function (root) {
  'use strict';
  function make(o) {
    var d = o.d, now = o.now || Date.now, busy = false, deai = null, W = null, api; d.n = d.n || {}; d.t = d.t || {}; d.h = d.h || {};
    function add(k, sec) { var q = o.day(), t = d.t[q] = d.t[q] || {}, l; t[k] = Math.round((t[k] || 0) + Math.min(3600, Math.max(0, sec))); l = Object.keys(d.t).sort(); while (l.length > 40) delete d.t[l.shift()]; if (o.save) o.save(); }
    function noru(kind, to, ctx) { var a = { el: o.noru, ren: ctx.ren, canvas: ctx.ren && ctx.ren.domElement, to: to, part: o.part, still: o.still, small: o.small, F: o.F, say: o.say, snd: ctx.snd, day: !(ctx.V && ctx.V.isDay === false) }, land = kind === 'densha' ? 'tochigi' : 'tai';
      if (kind === 'densha') { a.toi = !!d.n[land] && d.a !== o.day(); return root.TochiTetsu.ride(a).then(function (r) { if (r.toi) { d.a = o.day(); var h = d.h.kita = d.h.kita || [0, 0]; h[r.miss ? 1 : 0]++; } add('densha', r.sec); }); }
      a.again = !!d.n[land]; return root.TochiTobu.fly(a).then(function (r) { add('hikouki', r.sec); }); }
    // 行って帰るまでで 1つの約束。とちゅうで失敗しても、かならず 家へもどす
    function trip(kind, land, ctx) {
      if (busy) return Promise.resolve(false); busy = true; var t0;
      return noru(kind, land, ctx).then(function () { return new Promise(function (ok) { t0 = now(); d.n[land] = (d.n[land] || 0) + 1; if (o.save) o.save(); W = land; if (root.TochiTabi) root.TochiTabi.LAND[land].no = d.n[land]; root.Tochi.now.tabi(land, { onHome: ok }); }); })
        .then(function () { add(land, (now() - t0) / 1000); t0 = null; return noru(kind, 'ie', ctx); })
        .then(function () { return true; }, function (e) { if (root.console) root.console.error(e); return false; }).then(function (r) { if (t0) add(land, (now() - t0) / 1000); var L = W; W = null; return Promise.resolve(L && root.Tochi.now && root.Tochi.now.tabi(null)).then(function () { busy = false; return r; }); });   // 家に着くまで待つ（待たないと、家の側が もう一度もどそうとする）
    }
    api = {
      ekiTick: function (ctx, dt) { if (!deai && root.TochiDeai) deai = root.TochiDeai.make({ T3: ctx.T3, scene: ctx.scene, part: o.part, x: o.ekiAt[0], y: o.ekiAt[1], z: o.ekiAt[2], ry: o.ekiAt[3], ok: !!d.ok, still: o.still, snd: ctx.snd, msg: ctx.msg, on: function () { d.ok = 1; if (o.save) o.save(); } }); if (deai) deai.tick(dt, ctx.player); },
      eki: function (ctx) { if (d.ok) return trip('densha', 'tochigi', ctx); if (deai) deai.act(); return Promise.resolve(false); },   // まだ仲間でない間は、胸にブロックを はめるだけ
      kuko: function (ctx) { if (d.ok) return trip('hikouki', 'tai', ctx); if (ctx.msg) ctx.msg('ひこうきに なれる ロボットが、駅《えき》に いるらしいよ。さがしに 行《い》ってみよう！', 5); return Promise.resolve(false); },
      close: function () { if (deai) deai.close(); deai = null; }, busy: function () { return busy; }, d: d
    };
    return api;
  }
  // norimono.glb を 部品の表 { 名前: { g, m } } に。読めなければ null（仮の箱の形で動く）
  function load(u) { return new Promise(function (ok) { new root.GM_THREE.GLTFLoader().load(u, function (g) { var r = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) r[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(r); }, null, function () { ok(null); }); }); }
  root.TochiGo = { make: make, load: load }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiGo;
})(typeof window !== 'undefined' ? window : globalThis);
