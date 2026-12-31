// 世界のつながり（見本。本人の依頼 2026-12-29「ミニゲーム同士、各世界同士のつながり…パラレルワールド的に」）。?tsuna=1 を付けて開いた時だけ動く。付けない時は 何も出ず、記録にも さわらない
//  1) できごとが伝わる：家の灯台の明かり→町の水べと 島の海、島の種8つ→町と 家の道に 若い世界樹、大ボスに勝った数→島と 家の道に にじの門（7色まで）
//  2) 同じ人：旅人。町は緑、島は青、家は赤の ずきん　3) 思い出の絵：1回目で合った問題 PER 問で 1まい、25まいで1枚
//  決まり：景色と言葉だけ。コイン・強さ・値段・進み方には さわらない。ほかの遊びへ 行くように 言わない。出た物は 消えない。記録は s.tsuna だけ（e＝起きた事、n＝知らせた事、t＝数え始めた時の正解の数、k＝見た まい数、f＝家族の数）
(function (root) {
  'use strict';
  var PER = 10, ALL = 25, IMG = 'img/tsuna/', ORDER = [12, 3, 21, 9, 15, 0, 18, 6, 24, 11, 1, 20, 8, 17, 4, 22, 13, 5, 19, 10, 23, 16, 14, 2, 7], NIJI = ['#ff5f5f', '#ff9f3d', '#ffe04a', '#5fd07a', '#4fb8ff', '#4f6dff', '#a86bff'];
  var T = { on: /[?&]tsuna=1\b/.test(root.location ? root.location.search : ''), PER: PER, s: null, save: function () {} };
  T.link = function (s, save, who) { if (!T.on) return; if (T.s !== s) at = 0; T.s = s; T.save = save; T.who = who || 'main'; var d = T.d(); if (d.t == null) { d.t = s.tane || 0; save(); } T.kazoku(); };
  // 家族で1枚（本人の決定 2026-12-29）：この記録の数を中継（つながり.gs の tsKake）へ送り、ほかの記録を足した数だけをもらう。だれが何問かは 届かない。f＝{ o ほかの合計, m この記録の いちばん多い数 }。つながらない時は、前にもらった数のまま
  var at = 0, wait = 0, now = null, me = null;
  T.mine = function () { return T.s ? Math.max(0, (T.s.tane || 0) - (T.d().t || 0)) : 0; };
  T.kazoku = function () {
    var H = root.Hikae, s = T.s; if (!T.on || !s || !H || now || Date.now() < wait || at && Date.now() - at < 60000) return now || Promise.resolve(); at = Date.now();
    now = (async function () { try { if (!await H.cred()) return; me = me || await H.me(); var r = await H.call('tsKake', [{ dev: me.id, who: T.who, n: T.mine() }]); if (T.s !== s || !r || !(r.o >= 0) || !(r.m >= 0)) return; var d = T.d(), f = d.f || {}; if (f.o !== r.o || f.m !== r.m) { d.f = { o: r.o, m: r.m }; T.save(); } } catch (e) { wait = Date.now() + (/KEY_NG|NG_FN|使えない|不明|unknown/i.test(e && e.message) ? 600000 : 45000); } finally { now = null; } })(); return now;
  };
  T.d = function () { var s = T.s; if (!s) return { e: {}, n: {} }; s.tsuna = s.tsuna || {}; s.tsuna.e = s.tsuna.e || {}; s.tsuna.n = s.tsuna.n || {}; return s.tsuna; };
  T.has = function (k) { return T.on && !!T.d().e[k]; };
  T.did = function (k) { if (!T.on || !T.s || T.d().e[k]) return false; T.d().e[k] = 1; T.save(); return true; };
  T.niji = function () { return T.on && T.s ? Math.min(7, T.s.hero.won || 0) : 0; };
  T.kakera = function () { var f = T.s && T.d().f || {}, n = Math.max(T.mine(), f.m || 0) + (f.o || 0); return { n: Math.min(ALL, Math.floor(n / PER)), left: PER - n % PER }; };

  // ---- 旅人の言葉 ---- 見えている物の話だけをする（「あっちへ行って」とは言わない）。最後の1つは いつも同じ＝どの世界で会っても 同じ事を言う
  T.says = function (at) {
    var l = [], t = T.has('todai'), k = T.has('ki'), n = T.niji();
    if (at === 'machi') { if (t) l.push([['水べの灯台を見たかい？', '急に明かりがついたんだ。'], ['だれかが、どこかで', '火をともしたんだね。']]); if (k) l.push([['町に、世界樹が生えたよ。', '遠い島の種が'], ['ここまで', '届いたみたいだ。']]); }
    if (at === 'shima') { if (t) l.push('遠《とお》くの 海《うみ》に、灯台《とうだい》の 明《あ》かりが 見《み》えるね。だれが つけたのかな'); if (n) l.push('にじの 門《もん》は、伝説《でんせつ》が もどった しるしだよ。いま ' + n + '色《しょく》だね'); l.push('はじめて 会《あ》った 気《き》が しないな。どこかで 会《あ》ったかい？'); }
    if (at === 'ie') { if (k) l.push('この木《き》は 世界樹《せかいじゅ》。<br>島《しま》で 見《み》つけた 種《たね》が、<br>ここまで 飛《と》んできたんだね。'); if (n) l.push('にじの 門《もん》は、伝説《でんせつ》が もどった しるし。<br>いま ' + n + '色《しょく》だね。'); l.push('はじめて 会《あ》った 気《き》が しないな。<br>どこかで 会《あ》ったかい？'); }
    if (at === 'machi') l.push([['はじめて会った気がしないな。', 'どこかで会ったかい？']]);
    if (at === 'machi') l = l.map(function (x) { return x.concat([['問題を解くと、なくした', '思い出がもどってくるんだ。']]); });
    var d = T.d(), i = (d.i = d.i || {})[at] || 0; d.i[at] = i + 1; T.save(); return l[i % l.length];
  };

  // ---- 地図 ---- 水べの灯台と、町の道の わきの 若い世界樹。どちらも 通り道ではない所（水・木のマス）に立つ
  T.map = function (F) {
    F.ev = F.ev.filter(function (e) { return e.kind !== 'tsuna'; }); if (!T.on) return;
    if (T.has('todai')) F.ev.push({ id: 'ts_todai', kind: 'tsuna', k: 'todai', at: F.tsuna ? F.tsuna[0] : [11, 37] }); if (T.has('ki')) F.ev.push({ id: 'ts_ki', kind: 'tsuna', k: 'ki', at: F.tsuna ? F.tsuna[1] : [15, 41] });
  };
  T.pics = function () { return T.on ? [IMG + 'todai.webp', IMG + 'ki.webp'] : []; };
  T.look = function (e) { return { src: IMG + e.k + '.webp', size: e.k === 'todai' ? 1.7 : 2.7 }; };
  T.text = { todai: [['灯台に、明かりがついている。', '自分の家の海の灯台と'], ['そっくりだ。']], ki: [['世界樹の小さな木だ。', '葉っぱの間で'], ['光がゆれている。', '島の種と同じ光だ。']] };
  T.fresh = function () {   // まだ知らせていない事を1つ
    if (!T.on) return null; var d = T.d(), k = ['todai', 'ki'].filter(function (k) { return d.e[k] && !d.n[k]; })[0]; if (!k) return null; d.n[k] = 1; T.save();
    return { k: k, h: '<div class="tsn"><img src="' + IMG + k + '.webp" alt=""></div>' + (k === 'todai' ? '町の水べに、<br><b>灯台</b>があらわれた！' : '町に、<br><b>世界樹</b>が生えた！') };
  };

  // ---- 思い出の絵 ---- 割れる前の1つの世界（始まりの物語の1枚目）。新しい まいは 光って出る
  T.picture = async function (o) {
    at = 0; await Promise.race([T.kazoku(), new Promise(function (ok) { setTimeout(ok, 1500); })]);   // 家族の新しい数を待つのは 1.5秒まで
    return new Promise(function (ok) {
      css(); var d = T.d(), q = T.kakera(), was = d.k || 0, w = document.createElement('div'), h = '', i; w.className = 'ov mid ts-ov';
      for (i = 0; i < ALL; i++) { var at = ORDER.indexOf(i), on = at < q.n; h += '<i class="' + (on ? at >= was ? 'on nw' : 'on' : '') + '" style="background-position:' + i % 5 * 25 + '% ' + Math.floor(i / 5) * 25 + '%"></i>'; }
      var say = q.n >= ALL ? '思《おも》い出《で》の絵《え》が、そろった！' : q.n > was ? '思《おも》い出《で》が、もどってきた！' : '思《おも》い出《で》の絵《え》';
      w.innerHTML = '<div class="panel ts-p"><b>' + F(say) + '</b><div class="ts-g' + (o && o.still ? ' st' : '') + '">' + h + '</div>' + (q.n >= ALL ? '' : '<p>' + F('あと<b>' + q.left + '問《もん》</b>で、もう1まい') + '</p>') + '<button class="go">' + F('わかった') + '</button></div>';
      d.k = q.n; T.save(); (o && o.el || document.body).appendChild(w); w.querySelector('button').addEventListener('click', function () { if (root.Yomi) Yomi.stop(); w.remove(); ok(); }); if (root.Yomi && o && o.say) try { Yomi.say(say.replace(/[^《》]*《([^》]*)》/g, function (m, r) { return m.replace(/[一-龥々]+《[^》]*》/, r); }) + (q.n >= ALL ? '' : '。あと' + q.left + 'もんで、もう1まい')); } catch (e) {}
    });
  };
  function F(s) { return String(s).replace(/([一-龥々]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  function css() { if (document.getElementById('ts-css')) return; var c = document.createElement('style'); c.id = 'ts-css'; c.textContent = '.ts-ov{z-index:60}.ts-p{text-align:center;max-width:min(92vw,560px);padding:14px 16px}.ts-p>b{font-size:20px}.ts-p p{margin:8px 0}.ts-g{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;aspect-ratio:5/4;width:min(100%,62vh);margin:10px auto 0;background:#1a1230;border:4px solid #7a5230}.ts-g i{background-size:0;background-color:#3a2d5c}.ts-g i.on{background-image:url(' + new URL('img/story/s1.webp', document.baseURI).href + ');background-size:500% 500%}.ts-g:not(.st) i.nw{animation:tsn 1.6s ease-out both}@keyframes tsn{0%{filter:brightness(4);transform:scale(.4)}60%{filter:brightness(2);transform:scale(1.08)}}.ts-ov .ts-p button{background:#ff8a1f;color:#fff;border:3px solid #5a3216;border-radius:12px;font-weight:800;font-size:20px;padding:10px 26px;min-height:52px}.tsn img{height:150px;display:block;margin:0 auto 6px}'; document.head.appendChild(c); }
  T.css = css;

  // ---- 立体 ---- どれも 軽い形（箱と うすい板だけ）
  function box(T3, g, w, h, d, x, y, z, c, glow) { var m = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3[glow ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ color: c, fog: !glow })); m.position.set(x, y, z); m.userData.g = 1; g.add(m); return m; }
  // にじの門：n＝色の数。道に立って、下を通れる（当たりは無い）。カメラは いつも少し下を向き、空は ほとんど見えないので、地面に立てる
  T.rainbow = function (T3, n, r) {
    var g = new T3.Group(), w = r * 0.055; for (var i = 0; i < n; i++) { var m = new T3.Mesh(new T3.RingGeometry(r - (i + 1) * w, r - i * w, 48, 1, 0, Math.PI), new T3.MeshBasicMaterial({ color: NIJI[i], transparent: true, opacity: 0.78, depthWrite: false, side: T3.DoubleSide })); m.userData.g = 1; g.add(m); } return g;
  };
  // 遠くの海の灯台。turn(dt) で 光が回る
  T.tower = function (T3) {
    var g = new T3.Group(), i, y = 0.6; box(T3, g, 9, 1.6, 8, 0, 0, 0, '#8f86a3'); box(T3, g, 6, 1, 5.4, 0, 1.2, 0, '#93dd79'); for (i = 0; i < 6; i++) box(T3, g, 3.6 - i * 0.22, 1.9, 3.6 - i * 0.22, 0, 2.6 + i * 1.9, 0, i % 2 ? '#fdf8ee' : '#ee4a3c'); y = 13.6; box(T3, g, 4, 0.5, 4, 0, y, 0, '#5a5470'); box(T3, g, 1.9, 1.9, 1.9, 0, y + 1.2, 0, '#fff0a0', 1); box(T3, g, 3.2, 0.7, 3.2, 0, y + 2.5, 0, '#ee4a3c'); box(T3, g, 1.8, 0.8, 1.8, 0, y + 3.2, 0, '#ee4a3c');
    var c = new T3.CylinderGeometry(3.4, 0.4, 40, 10, 1, true), m = new T3.MeshBasicMaterial({ color: '#fff4b0', transparent: true, opacity: 0.42, depthWrite: false, fog: false, side: T3.DoubleSide }), b = new T3.Group(); c.rotateZ(-Math.PI / 2); c.translate(20.4, 0, 0); [0, 1].forEach(function (k) { var a = new T3.Mesh(c, m); a.rotation.y = k * Math.PI; a.userData.g = 1; b.add(a); }); b.position.y = y + 1.2; b.rotation.y = 0.5; g.add(b);
    g.turn = function (dt) { b.rotation.y += dt * 0.5; }; return g;
  };
  // 旅人の絵の板（いつも こちらを向く）
  T.hito = function (T3, k, hi) { var t = new T3.TextureLoader().load(new URL(IMG + 'tabi_' + k + '.webp', document.baseURI).href), s; t.colorSpace = T3.SRGBColorSpace; s = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.3 })); s.center.set(0.5, 0.07); s.scale.set(hi, hi, 1); return s; };
  // 家の道の 世界樹（土地と同じブロック）。p(x, y, z, 名前)
  T.tree = function (p) {
    var x, y, z; for (y = 0; y < 3; y++) p(0, y, 0, 'maruta'); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { p(q[0], 0, q[1], 'maruta'); });
    for (y = 2; y < 7; y++) for (x = -3; x < 4; x++) for (z = -3; z < 4; z++) { var d = Math.hypot(x, z, (y - 4) * 1.25); if (d < 3.4 && (x || z || y > 2)) { var o = d > 2.6; p(x, y, z, o && (x * 7 + z * 3 + y * 5 + 40) % 9 === 0 ? 'hikaru' : (x + y + z) % 3 ? 'ha' : 'c_midori'); } }
  };
  root.Tsuna = T; if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
