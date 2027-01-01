// 旅を1本につなぐ：駅（出会い→新幹線→栃木→帰り）と 空港（飛行機→タイ→帰り）。家の側は opt.eki・opt.ekiTick・opt.kuko・opt.tabi にわたすだけ
//  var g = TochiGo.make({ d: 記録（save の中の1つの入れ物、そのまま書きかえる）, save: function () {}, now: Date.now, day: 'YYYY-MM-DD' を返す関数, part: norimono.glb の部品, ekiAt・kukoAt: 駅と空港で ロボットが立つ所 [x,y,z,向き], small, still, F, say, noru: 乗り物の画面を入れる要素 })
//  記録 d＝{ ok 仲間か, n:{ 行き先: 行った回数 }, t:{ 日: { 場面: 秒 } }, h:{ 方角・tai（タイは どこ？）: [正解, まちがい] }, a:{ 方角・tai: 前に聞いた日 } }。場面＝densha・tochigi・hikouki・tai（遊んだ時間を 場面ごとに見て、何を楽しんだかを知るため。40日分まで）
(function (root) {
  'use strict';
  function make(o) {
    var d = o.d, now = o.now || Date.now, busy = false, stop = false, leave = null, deai = null, kuko = null, W = null, api; d.n = d.n || {}; d.t = d.t || {}; d.h = d.h || {}; if (!d.a || typeof d.a !== 'object') d.a = {};
    function add(k, sec) { var q = o.day(), t = d.t[q] = d.t[q] || {}, l; t[k] = Math.round((t[k] || 0) + Math.min(3600, Math.max(0, sec))); l = Object.keys(d.t).sort(); while (l.length > 40) delete d.t[l.shift()]; if (o.save && !stop) o.save(); }
    function koe(s) { var Y = root.Yomi; if (Y && Y.ok && Y.ok()) Y.say(s.replace(/<[^>]*>/g, ' ').replace(/[一-龥々]+《([^》]+)》/g, '$1')); }   // 乗り物の中の案内は、どの子にも 声で（手がふさがっていて 字を読めない）
    // とちゅうで 家をとじた時（stop）は、問題を 答えていないかもしれないので、正解・まちがい・時間を 数えない
    function noru(kind, to, ctx) { var a = { el: o.noru, ren: ctx.ren, canvas: ctx.ren && ctx.ren.domElement, to: to, part: o.part, still: o.still, small: o.small, F: o.F, say: koe, snd: ctx.snd, day: !(ctx.V && ctx.V.isDay === false) }, land = kind === 'densha' ? 'tochigi' : 'tai';
      if (kind === 'densha') { var hk = to === 'ie' ? 'minami' : 'kita'; a.toi = d.n[land] > (to === 'ie' ? 1 : 0) && d.a[hk] !== o.day(); a.hajime = !d.n[land]; return root.TochiTetsu.ride(a).then(function (r) { if (stop) return; if (r.toi) { d.a[hk] = o.day(); var h = d.h[hk] = d.h[hk] || [0, 0]; h[r.miss ? 1 : 0]++; } add('densha', r.sec); }); }
      a.again = !!d.n[land]; a.toi = to !== 'ie' && !!d.n.tai && d.a.tai !== o.day() && !(d.t[o.day()] || {}).tai; return root.TochiTobu.fly(a).then(function (r) { if (stop) return; if (r.toi) { d.a.tai = o.day(); var h = d.h.tai = d.h.tai || [0, 0]; h[r.miss ? 1 : 0]++; } add('hikouki', r.sec); return r; }); }
    // 家の側（tabi・walk・deep）。家をとじた後に 新しい家が開いていても、その家を動かさないように、作った時の家だけを使う（Fable 12-29：飛行機の間に ホームを押すと、次に開いた家から 急にタイへ飛んだ）
    function ie() { return stop ? null : o.home || root.Tochi && root.Tochi.now || null; }
    // 行って帰るまでで 1つの約束。とちゅうで失敗しても、かならず 家へもどす
    function trip(kind, land, ctx) {
      if (busy) return Promise.resolve(false); busy = true; var t0, yame = false;   // 閉じた（stop）後は、どこで待っていても 次へ進まず、記録もおみやげも動かさずに 1回で終わる
      return Promise.resolve().then(function () { return stop ? null : noru(kind, land, ctx); }).then(function (r) { yame = !!(r && r.yame); return new Promise(function (ok) { if (stop || yame) return ok();   /* 行きの とちゅうで 帰った */ leave = ok; t0 = now(); d.n[land] = (d.n[land] || 0) + 1; if (o.save) o.save(); W = land; if (root.TochiTabi) root.TochiTabi.LAND[land].no = d.n[land]; var L = root.TochiTabi && root.TochiTabi.LAND[land]; if (L) L.part = o.part; var I = ie(); I.tabi(land, { onHome: ok }).then(function (r) { if (r === false || I.deep === 0) ok(); }); }); })   // 着けなかった時も、止まらず 帰りへ
        .then(function () { leave = null; if (stop || yame) return; add(land, (now() - t0) / 1000); t0 = null; return noru(kind, 'ie', ctx); })
        .then(function () { return !stop; }, function (e) { if (root.console) root.console.error(e); return false; }).then(function (r) { if (t0 && !stop) add(land, (now() - t0) / 1000); var L = W, I = ie(); W = null; return Promise.resolve(L && I && I.tabi(null)).then(function () { busy = false; if (r && !yame) setTimeout(function () { okaeri(land, ctx); }, 4200); return r; }); });   // 家に着くまで待つ（待たないと、家の側が もう一度もどそうとする）
    }
    // 帰ってきたら：とってきた物の 使い道と、次に行ける所を 1回だけ言う
    function okaeri(land, ctx) { if (busy || stop || !ctx.msg) return; var s = land === 'tochigi' ? 'おかえり！ とってきた 石《いし》は、家《いえ》に つかえるよ。' + (d.n.tai ? '' : '<br>つぎは 空港《くうこう》で、ひこうきに なるよ。空港は 東《ひがし》！') : 'おかえり！ とってきた ゴムは、<br>ふむと はねる ゆかに なるよ。家《いえ》で ためしてみよう！'; ctx.msg(s, 7); if (o.small && o.say) o.say(s.replace(/<br>/g, '')); }
    api = {
      ekiTick: function (ctx, dt) { if (!deai && root.TochiDeai) deai = root.TochiDeai.make({ T3: ctx.T3, scene: ctx.scene, part: o.part, x: o.ekiAt[0], y: o.ekiAt[1], z: o.ekiAt[2], ry: o.ekiAt[3], ok: !!d.ok, still: o.still, snd: ctx.snd, msg: ctx.msg, mite: function () { var I = ie(), A = I && I.walk(); if (A && A.cam) A.cam.snap(0.95); }, on: function () { d.ok = 1; if (o.save) o.save(); } }); if (deai) deai.tick(dt, ctx.player); if (d.ok && !kuko && deai && o.kukoAt) kuko = root.TochiDeai.make({ T3: ctx.T3, scene: ctx.scene, part: o.part, x: o.kukoAt[0], y: o.kukoAt[1], z: o.kukoAt[2], ry: o.kukoAt[3], ok: true, still: o.still }); if (kuko) { kuko.tick(dt, ctx.player); var q = ctx.player, e = Math.hypot(q.x - o.ekiAt[0], q.z - o.ekiAt[2]) < Math.hypot(q.x - o.kukoAt[0], q.z - o.kukoAt[2]); deai.show(e); kuko.show(!e); } },   // レールルは1人だけ。主人公に近い方の のりばに いる
      ima: function () { return !!deai && deai.ima; },                          // いま 立ち上がっている所か（ボタンを かくす）
      eki: function (ctx) { if (d.ok) return trip('densha', 'tochigi', ctx); if (deai) deai.act(); return Promise.resolve(false); },   // まだ仲間でない間は、胸にブロックを はめるだけ
      kuko: function (ctx) { if (d.ok) return trip('hikouki', 'tai', ctx); if (ctx.msg) ctx.msg('ひこうきに なれる ロボットが、駅《えき》に いるらしいよ。さがしに 行《い》ってみよう！', 5); return Promise.resolve(false); },
      close: function () { stop = true; if (leave) leave(); leave = null; [root.TochiTetsu && root.TochiTetsu.ride, root.TochiTobu && root.TochiTobu.fly].forEach(function (f) { if (busy && f && f.now) f.now.close(); }); if (deai) deai.close(); if (kuko) kuko.close(); deai = kuko = null; }, busy: function () { return busy; }, d: d
    };
    return api;
  }
  // norimono.glb を 部品の表 { 名前: { g, m } } に。読めなければ null（仮の箱の形で動く）
  function load(u) { return new Promise(function (ok) { new root.GM_THREE.GLTFLoader().load(u, function (g) { var r = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) r[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(r); }, null, function () { ok(null); }); }); }
  root.TochiGo = { make: make, load: load }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiGo;
})(typeof window !== 'undefined' ? window : globalThis);
