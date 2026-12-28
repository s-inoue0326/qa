// 3Dの島の敵（ぼうけんアイランド・ゆきの島）。動きは ../js/teki3d.js、立体は ../teki/teki.glb。戦いの画面へは切りかえず、その場で ふんで たおす。負け・へる物は無い
//  学びは動きの中：とげ・火は 出る順番に きまりがある（見て つぎを読む）／突進は よけると 岩やふちで目を回す（なぜ・いつ をためす）／ならんだ子は 小さい順に ふむ（5・6さいは大きさ、上の学年は数や小数）
//  島の側は I.foes＝[{ id, k 種類, x, z, r, big 5・6さいにも出すか }, …]、I.row＝{ k, x, z, r, rev 大きい順 } を返す。たおした物は W.q.foe に入り、つづきからでも出ない
(function (root) {
  'use strict';
  var K = {
    banene: { n: 'バネネ', move: 'hane', sp: 1.3, tip: 'バネネだ！ 上《うえ》から ふむか、青《あお》い ボタンで こうげき' }, yukiki: { n: 'ユキキ', move: 'hane', sp: 1.2, tip: 'ユキキだ！ ふむか、青《あお》い ボタンで こうげき' },
    togege: { n: 'トゲゲ', move: 'toge', sp: 1, hy: 1.06, tip: 'トゲゲの とげ、出《で》たり 入《はい》ったり。よく見《み》て、とびのろう' }, netutu: { n: 'ネツツ', move: 'toge', sp: 1, hy: 1.42, tip: 'ネツツの 火《ひ》、出《で》たり 消《き》えたり。よく見《み》て、とびのろう' },
    isisi: { n: 'イシシ', move: 'tosshin', sp: 1.4, tip: 'イシシが 走《はし》ってくる！ よこへ よけてみよう' }, subebe: { n: 'スベベ', move: 'tosshin', sp: 1.5, tip: 'スベベが すべってくる！ よこへ よけてみよう' },
    ameme: { n: 'アメメ' }, motiti: { n: 'モチチ' }
  };
  // 段ごとの強さ：sp 速さ、beat と pat＝とげの きまり、stun＝目を回している秒、look＝走り出す前の秒
  var LV = { k: { sp: 0.6, beat: 0.9, pat: [1, 1, 0, 0, 0], stun: 5, look: 1.5 }, a: { sp: 0.8, beat: 0.8, pat: [1, 1, 0, 0], stun: 4, look: 1.2 }, b: { sp: 0.95, beat: 0.75, pat: [1, 0, 1, 0, 0], stun: 3.6, look: 1.05 }, c: { sp: 1.05, beat: 0.72, pat: [1, 1, 0, 1, 0, 0], stun: 3.2, look: 0.95 }, d: { sp: 1.15, beat: 0.7, pat: [1, 0, 1, 1, 0, 1, 0, 0], stun: 3, look: 0.85 } };
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  // ならんだ子の札（小さい順の答えは 並べかえ）。k＝大きさだけ、a＝2けたまで、b＝3けた（同じ数字の入れかえ）、c＝小数、d＝小数2けたと 整数
  function nums(lv) {
    for (;;) {
      var l; if (lv === 'k') l = [1, 2, 3]; else if (lv === 'a') { var t = r(1, 8), o = r(0, 9); l = [t * 10 + o, (t + 1) * 10 + r(0, 9), o * 10 + t]; }
      else if (lv === 'b') { var h = r(1, 8), u = r(1, 9); l = [h * 100 + u, h * 100 + u * 10, u * 100 + h, (h + 1) * 100]; } else if (lv === 'c') { var w = r(0, 3), v = r(1, 9); l = [w + v / 10, w + 1, v + w / 10, w + 1 + r(1, 9) / 10]; }
      else { var a = r(0, 2), e = r(1, 9), g = r(1, 9); l = [a + e / 10, a + g / 100, a + e / 10 + g / 100, a + (e * 10 + 5) / 100, a + 1]; }
      l = l.map(function (x) { return Math.round(x * 100) / 100; }); if (l.some(function (x, i) { return x <= 0 || l.indexOf(x) !== i; })) continue; var s = l.slice().sort(function (x, y) { return x - y; });
      for (var i = l.length - 1; i > 0; i--) { var j = r(0, i), z = l[i]; l[i] = l[j]; l[j] = z; } if (l + '' !== s + '') return l;
    }
  }
  function make(A, I, G) {   // A＝島の道具、G＝teki.glb の部品
    var RM = I.room, X = A.X, T3 = X.T3, lv = A.S.lv, Q = LV[lv] || LV.b, SZ = lv === 'k' || A.paper, W = A.W, p = A.p, T, row = null, said = {}, all = 0, blink = 0, poke = 0, own = [], q = W.q; q.foe = q.foe || {}; if (I.row && SZ && q.row && Math.max.apply(null, q.row) > 3) q.row = null; if (I.row && !q.row) q.row = nums(SZ ? 'k' : lv); if (q.row && !SZ && q.row.length < 4 && Math.max.apply(null, q.row) < 4) q.row = nums(lv);   // SZ＝数でなく 大きさの順（5・6さいと、紙の問題で遊ぶ時）
    // 行ける所：海・つくった板・石・見えない柱（木や家）には入らない
    function top(x, z) { var a = Math.floor(x), b = Math.floor(z), h = A.top(a, b); if (!h || A.get(a, h, b)) return null; for (var i = 0; i < W.box.length; i++) { var c = W.box[i]; if (x > c.x0 - 0.1 && x < c.x1 + 0.1 && z > c.z0 - 0.1 && z < c.z1 + 0.1 && c.y1 > h + 0.05) return null; } return h; }
    function body(k, size) {
      var g = new T3.Group(), m = X.mesh(G[k]), o = { g: g }; g.add(m); if (G['hari_' + k]) { o.hari = X.mesh(G['hari_' + k]); o.hari.position.y = K[k].hy; g.add(o.hari); } o.batu = X.mesh(G.batu); o.batu.position.y = k === 'netutu' ? 0.76 : 0.63; g.add(o.batu); if (G['kuti_' + k]) { o.kuti = X.mesh(G['kuti_' + k]); g.add(o.kuti); } batu(o, false);
      o.hosi = new T3.Group(); for (var i = 0; i < 3; i++) { var s = X.mesh(G.hosi); s.position.set(Math.cos(i * 2.09) * 0.62, 1.5, Math.sin(i * 2.09) * 0.62); o.hosi.add(s); } o.hosi.visible = false; g.add(o.hosi);
      o.sh = X.shadow(1.7 * (size || 1), 1.7 * (size || 1)); own.push(o.sh.geometry, o.sh.material); W.g.add(g, o.sh); return o;
    }
    function batu(v, on) { v.batu.visible = on; if (v.kuti) v.kuti.visible = on; }   // やられた顔：目がバッテン、口は わらわない
    function name(k) { return K[k].n; }
    function sayOnce(k) { if (said[k] || A.mode !== 'play' || A.tipOn) return; said[k] = 1; A.tip(K[k].tip, 5); }
    function drop(e) { W.g.remove(e.v.g, e.v.sh); if (e.tag) A.gone(e.tag); }
    function burst(e, n) { X.burst(e.x, e.y + 0.9, e.z, n || 16, 4.5, ['#ffe14d', '#ffffff', '#ff8cc0']); }
    function down(e) { batu(e.v, true); e.v.hosi.visible = false; if (e.v.hari) e.v.hari.visible = false; T.ko(e, function () { burst(e, 14); drop(e); }); }
    function count() { return Object.keys(q.foe).filter(function (k) { return k.indexOf(':') < 0 !== !!RM; }).filter(function (k) { return !RM || k.indexOf(W.room + ':') === 0; }).length; }   // 名前に : が入るのは 家や洞窟の中の敵
    
    // 1回ぶん きく。体力（hp）が残っていれば ふらふらして、少し 速くなる
    function hurt(e, pw) { e.hp = (e.hp || 1) - pw; if (e.hp > 0) { heart(e); T.dizzy(e, 0.9); e.cool = 0.5; e.sp *= 1.12; burst(e, 14); X.tone(330, 0.2, 0.15, 'square', 160); return; } if (e.tag) { A.gone(e.tag); e.tag = null; } beat(e); }
    function heart(e) { if (e.tag) A.gone(e.tag); var s = ''; for (var i = 0; i < e.mx; i++) s += i < e.hp ? '♥' : '・'; e.tag = A.tag(s, 0.6, '#ff5a7a', '#2b2340', '#ffffff'); W.g.add(e.tag); }
    // ボタンの攻撃（r＝届く長さ）。とげや火が 出ている時・走っている時は 効かない。ならんだ子は いちばん近い1ぴき
    function works(e) { return !(e.move === 'toge' && e.out > 0.5) && !(e.boss && e.st === 'run'); }
    function strike(p, r, pw) {
      var l = T.list.filter(function (e) { return e.st !== 'ko' && !e.done && Math.hypot(e.x - p.x, e.z - p.z) < r + e.w * (e.size || 1) - 0.1 && Math.abs(e.y - p.y) < 1.9; }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z); }), rw = false;
      l.forEach(function (e) { if (e.row) { if (!rw) step(e); rw = true; return; } if (e.cool > 0.6 && e.boss && e.st === 'dizzy') return; if (!works(e)) { X.tone(1500, 0.12, 0.1, 'square', 1300); X.burst(e.x, e.y + 1, e.z, 6, 3, ['#ffffff', '#c9cce0']); if (!said['no' + e.k]) { said['no' + e.k] = 1; A.tip(e.k === 'netutu' ? 'カキン！ 火《ひ》が 消《き》えて いる時《とき》に こうげきしよう' : e.move === 'toge' ? 'カキン！ とげが ひっこんで いる時《とき》に こうげきしよう' : 'カキン！ かべに ぶつかって 目《め》を 回《まわ》した時《とき》が チャンス', 6); } return; } hurt(e, pw); }); return l.length;
    }
    function beat(e) {   // たおした
      q.foe[e.id] = 1; W.idle = 0; down(e); burst(e, 12); [523, 784, 1047].forEach(function (f, i) { X.later(function () { X.tone(f, 0.16, 0.12, 'triangle'); }, i * 60); }); var n = count(); X.msg(n >= all ? 'モンスター ぜんぶ たおした！' : (e.boss ? 'おおきな ' : '') + name(e.k) + 'を たおした！', 'ok dg', n >= all ? 2 : 1); if (I.onAll && (n >= all || e.boss)) X.later(function () { if (A.W === W) I.onAll(!!e.boss); }, 700); if (n >= all) { X.snd('friend'); for (var i = 0; i < 4; i++) X.later(function () { if (A.W === W) X.burst(p.x + (Math.random() - 0.5) * 5, p.y + 3, p.z + (Math.random() - 0.5) * 5, 14, 5); }, i * 220); } A.save();
    }
    T = root.Teki3D.make({
      top: top, still: X.still, far: 26,
      onStomp: function (e, p) {
        if (A.mode !== 'play') return; var hi = e.k === 'banene'; p.hop(hi ? RM ? 10 : 17 : 9.5); X.noise(0.06, 0.16, 500); if (e.row) return step(e); if (hi) X.tone(260, 0.4, 0.15, 'triangle', 900); hurt(e, 1);
      },
      onPoke: function (e, p) { if (A.mode !== 'play') return; T.push(e, p, 5); X.tone(220, 0.16, 0.12, 'triangle', 150); X.burst(e.x, e.y + 1.4, e.z, 8, 3, e.k === 'netutu' ? ['#ff8a2e', '#ffd54d'] : ['#fff6d8', '#ffffff']); blink = 0.55; poke++; if (poke === 2) { A.tip(e.k === 'netutu' ? '火《ひ》が 消《き》えて いる時《とき》に とびのろう' : 'とげが ひっこんで いる時《とき》に とびのろう', 6); if (X.small) X.read(); } },
      onTouch: function (e, p) { if (A.mode !== 'play') return; T.push(e, p, e.st === 'run' ? 8 : 6); blink = 0.55; X.tone(300, 0.14, 0.12, 'triangle', 190); X.burst(p.x, p.y + 1, p.z, 6, 3, ['#ffffff', '#ffe14d']); if (e.st === 'run') T.dizzy(e, Q.stun * 0.75); },
      onDash: function (e) { sayOnce(e.k); X.tone(160, 0.25, 0.1, 'triangle', 240); },
      onHit: function (e) { X.noise(0.12, 0.2, 300); X.burst(e.x + e.dx * 0.6, e.y + 0.8, e.z + e.dz * 0.6, 10, 3, ['#ffffff', '#ffe14d']); }
    });
    (I.foes || []).forEach(function (f) {
      if (X.small && !f.big) return; all++; if (q.foe[f.id]) return; var c = K[f.k], bs = f.boss, v = body(f.k, bs ? 1.8 : 1), e = T.add({ boss: bs, size: bs ? 1.8 : 1, hp: bs ? (lv === 'k' ? 2 : 3) : 1, mx: lv === 'k' ? 2 : 3, see: bs ? 8 : 6.5, id: f.id, k: f.k, v: v, m: v.g, x: f.x, z: f.z, r: f.r || 2.2, move: c.move, sp: c.sp * Q.sp, beat: Q.beat, pat: Q.pat, stun: Q.stun, wait: Q.look, h: 1.15, spike: v.hari ? function (e, u) { v.hari.scale.y = Math.max(0.02, u * 1.0 + (e.warn && !X.still ? 0.12 + Math.sin(A.t * 45) * 0.05 : 0)); v.hari.visible = u > 0.03 || e.warn; } : null }); if (bs) heart(e);
    });
    // ---- ならんだ子：小さい順に ふむ。近づくと 止まって待つ ----
    var R = I.row, big = R && R.rev ? '大《おお》きい' : '小《ちい》さい'; if (R) all++; if (R && !q.foe.row) {
      row = { l: [], u: 0, i: 0, s: q.row.slice().sort(function (a, b) { return R.rev ? b - a : a - b; }), miss: 0 }; q.row.forEach(function (n, i) { var size = SZ ? [0, 0.62, 1.0, 1.45][n] : 0.9, v = body(R.k, size), e = T.add({ id: 'row' + i, k: R.k, v: v, m: v.g, x: R.x + Math.cos(i / q.row.length * 6.283) * R.r, z: R.z + Math.sin(i / q.row.length * 6.283) * R.r, move: 'jitto', h: 1.1, size: size, row: true, n: n, a: i / q.row.length * 6.283 }); if (!SZ) { e.tag = A.tag(A.fmt(n), 0.85, '#2b2340', '#ffe27a'); W.g.add(e.tag); } row.l.push(e); });
    }
    function step(e) {
      if (e.done || row.end) return; W.idle = 0;
      if (e.n === row.s[row.i]) { e.done = true; e.off = true; row.i++; batu(e.v, true); if (e.tag) { A.gone(e.tag); e.tag = null; } burst(e, 10); X.tone([523, 659, 784, 988, 1175][row.i - 1], 0.3, 0.14, 'triangle'); if (row.i < row.s.length) return; row.end = true; q.foe.row = 1; row.l.forEach(function (o, i) { X.later(function () { if (A.W === W) down(o); }, i * 120); }); X.msg('じゅんばん ばっちり！', 'ok dg', 1.8); X.snd('friend'); X.burst(R.x, 4.5, R.z, 40, 6); A.save(); return; }
      row.miss++; X.tone(240, 0.2, 0.12, 'triangle', 170); if (row.miss % 2 === 0) { A.tip(SZ ? 'いちばん ' + big + '子《こ》から ふんでね' : big + ' 数《かず》から 順番《じゅんばん》に ふんでね', 6); if (X.small) X.read(); }
    }
    function tickRow(dt) {
      if (!row || row.end) return; var d = Math.hypot(p.x - R.x, p.z - R.z), go = d > R.r + 3.4; if (d < R.r + 5 && !W.zone && !said.row && A.mode === 'play' && !A.tipOn) { said.row = 1; A.tip(SZ ? name(R.k) + 'が ならんでる。' + big + '順《じゅん》に ふもう' : name(R.k) + 'の 数《かず》。' + big + '順《じゅん》に ふもう', 7); if (X.small) X.later(function () { if (A.W === W) X.read(); }, 250); }
      if (go) row.u += dt * 0.28 * Q.sp; row.l.forEach(function (e) { var a = e.a + row.u; e.x = R.x + Math.cos(a) * R.r; e.z = R.z + Math.sin(a) * R.r; var w = go && !e.done ? Math.atan2(Math.sin(a), -Math.cos(a)) : Math.atan2(e.x - p.x, e.z - p.z); e.yaw += Math.atan2(Math.sin(w - e.yaw), Math.cos(w - e.yaw)) * (1 - Math.exp(-dt * 6)); e.st = go && !e.done ? 'walk' : 'wait'; if (e.tag) { e.tag.position.set(e.x, e.y + e.h * e.size + 0.95, e.z); e.tag.visible = d < 20; } });
      if (row.miss > 2 && !go && (row.b = (row.b || 0) - dt) < 0) { row.b = 0.8; row.l.forEach(function (e) { if (e.n === row.s[row.i]) for (var i = 0; i < 5; i++) X.dot(e.x, e.y + 1.8 + i * 0.25, e.z, 0, 0.8, 0, 0.17, '#ffe14d', 0.8, 0); }); }   // 3回まちがえたら、つぎの子の上に 光
    }
    // 攻撃が 効くか：近くの敵の足もとに 輪が出る。黄色＝いま効く、灰色＝いまは効かない
    var RG = new T3.RingGeometry(0.8, 1, 28), RMt = new T3.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), ring = new T3.Mesh(RG, RMt), nr = null; ring.rotation.x = -Math.PI / 2; ring.visible = false; W.g.add(ring); own.push(RG, RMt);
    function aim() { nr = null; var b = 3.6; T.list.forEach(function (e) { if (e.st === 'ko' || e.done || e.near == null || e.near > b || Math.abs(e.y - p.y) > 1.9) return; b = e.near; nr = e; }); ring.visible = !!nr && A.mode === 'play'; if (!nr) return; var y = works(nr), s = nr.w * (nr.size || 1) * 1.75; ring.position.set(nr.x, nr.gy + 0.06, nr.z); RMt.color.set(y ? '#ffe14d' : '#8d8a9c'); ring.scale.setScalar(s * (y && !X.still ? 1 + Math.sin(A.t * 7) * 0.07 : 1)); }
    return {
      strike: strike, near: function () { return !!nr && nr.near < 3; },
      T: T, row: row, count: count, get all() { return all; },
      tick: function (dt, dead) {
        blink = Math.max(0, blink - dt); tickRow(dt); aim(dt); if (!dead) T.tick(dt, p, !!W.zone || !!W.sb);
        T.list.forEach(function (e) { var v = e.v; v.sh.visible = v.g.visible && !A.low; if (e.boss && e.tag) { e.tag.visible = v.g.visible && e.st !== 'ko'; e.tag.position.set(e.x, e.y + 3.1, e.z); } if (!v.g.visible) return; v.sh.position.set(e.x, e.gy + 0.04, e.z); if (!e.row && e.st !== 'ko') { var dz = e.st === 'dizzy'; v.hosi.visible = dz; batu(v, dz); if (dz) v.hosi.rotation.y += dt * 4; if (e.near < (e.boss ? 4 : 6.5) && !W.zone && !A.busy) { if (e.boss) { if (!said.boss && A.mode === 'play') { said.boss = 1; A.tip('おおきな ' + name(e.k) + 'だ！ ' + (I.boss ? I.boss + 'の てしたみたい。' : '') + e.mx + '回《かい》 こうげきしよう', 7); } } else sayOnce(e.k); } } });
      },
      hurt: function () { return blink; },
      close: function () { own.forEach(function (g) { g.dispose(); }); T.list.length = 0; }
    };
  }
  root.ShimaTeki = { make: make, nums: nums, LV: LV, K: K };
})(typeof window === 'undefined' ? globalThis : window);
