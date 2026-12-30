// 減ったら、数で補給（本人 2026-12-30「燃料補給と問題紐付け」「海中、息切れ、問題、酸素補給」「問題見てません」）
// 問題の画面は開かない。目盛りの空きを見て、数の付いた補給（グライダーは 缶、海は あわ）3つから 合う物を取る ＝ 答え。読む文は無し。グライダー・海で共通（遊びごとに作らない）
//   この部品がする事：目盛りの表示・減る計算・3つの数の選び方・取った時の計算・記録・加速の残り秒。遊びの側：3つを どこに置くか・取った判定・見た目・音
//   形（gaku＝学年）：0＝5・6さい（目盛り5つ、1〜4）、1・2＝10のまとまり（10こ、空きは いくつ）、3〜＝九九（タンク9こ、1つに 6 なら 空き3つで 18）
//   決まり：空でも 負け・落ちる・おぼれる は無い。ちがう数でも へらない。足りない数は その分だけ入る。多すぎる数は 1つだけ入る。残った空きで、また3つ出る。取らなくてもよい（加速が無いだけ）
//   使い方：var HO = Hokyu.make({ el, gaku, cell: 1つ分の絵, name, cls, still, byou: 1つ減る秒（省略可）, oto(k), kiroku(r) })
//     毎コマ HO.tick(dt, 減らしてよいか)   HO.hoshii が true になったら、区切りのよい所で q = HO.dasu() → { nums: [3つ], kara: 空きの数, oshie: 数え方を見せている（3回合うまでと、まちがえた後）。この間は 少しゆっくり動かすと、選ぶ間ができる }（出している間と、まちがえて 次の3つを待つ間は 減らない）
//     取ったら r = HO.toru(数, [画面の x, y]) → 入る分だけ そこから目盛りへ 飛んで入る（場所は省ける）。返す物＝ { r: 'man' 満タン | 'tari' 足りない | 'amari' 多すぎ, haitta: 入った目盛りの数, n: 何回目 }。'man' でなければ、もう一度 HO.dasu()
//     取らずに通りすぎた・場面が変わった時は HO.yame()（しばらくしてから また hoshii になる）。子どもが通りすぎたのでは無い時（ボスが起きた・終わった）は yame(true)＝記録しない
//     HO.hayai＝加速の残り秒（0＝ふつう。1回で合うと 7秒、まちがえた後は 3秒）   HO.show(出すか)   HO.reset()   HO.jotai()・HO.modosu(v)＝途中の保存   HO.close()
//     Hokyu.kao(数, 点も描くか)＝数の絵（canvas）。どの遊びも同じ字に見えるように
//     色は css の --iro（入っている目盛りの地の色）、場所は cls で。oto の k：kazoe 空きを数えている・heru 減った・hairu 1つ入った・man 満タン・tari・amari   kiroku の r：{ k: 形, kara, one: 1つ分, ans, pick, ok, ms, n: 何回目 }。取らずに yame() した時は pick が null
(function (root) {
  'use strict';
  var KATA = [{ k: 'c5', n: 5, lo: 1, hi: 4, byou: 11 }, { k: 'ten', n: 10, lo: 2, hi: 8, byou: 7 }, { k: 'kuku', n: 9, lo: 2, hi: 8, byou: 7 }], MATA = 15;
  function kata(g) { return KATA[!g ? 0 : g < 3 ? 1 : 2]; }
  function ri(a, b, rnd) { return a + Math.floor(rnd() * (b - a + 1)); }
  // 合う数と、まぎらわしい2つ（1つちがい・いま入っている数・九九の となりの段）
  function kazu(K, kara, one, rnd) {
    var a = kara * one, top = K.k === 'kuku' ? 81 : K.n, l = K.k === 'kuku' ? [(kara + 1) * one, (kara - 1) * one, (K.n - kara) * one, kara + one] : [K.n - kara, kara + 1, kara - 1, kara + 2, kara - 2], out = [a], i;
    l = l.filter(function (x, i) { return x > 0 && x <= top && x !== a && l.indexOf(x) === i; }); if (K.k !== 'kuku' && rnd() < 0.5) l.push(l.shift());
    while (out.length < 3) { i = l.length ? l.splice(Math.min(l.length - 1, Math.floor(rnd() * 2)), 1)[0] : a + out.length; if (out.indexOf(i) < 0) out.push(i); }
    for (i = 2; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; } return out;
  }
  var CSS = '.hy{--c:34px;position:absolute;z-index:1;left:50%;top:calc(10px + var(--t,0px));transform:translateX(-50%);transform-origin:50% 0;transition:transform .3s;display:grid;grid-template-columns:repeat(5,var(--c));gap:3px;padding:6px 10px;border-radius:18px;background:rgba(43,35,64,.66);pointer-events:none}.hy[hidden]{display:none}.hy i{position:relative;display:block;width:var(--c);height:var(--c);font-style:normal}.hy i::before{content:"";position:absolute;inset:2px;border-radius:50%;border:3px solid rgba(255,255,255,.5);box-sizing:border-box}.hy i:not(.no)::before{background:var(--iro,#39c2ff);border-color:#d9f6ff}.hy i img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transition:transform .25s,opacity .25s}.hy i.no img{transform:scale(.2);opacity:0}.hy i.in img{animation:hyi .4s cubic-bezier(.2,1.6,.4,1)}.hy i b{position:absolute;inset:0;display:grid;place-items:center;font:900 calc(var(--c)*.56)/1 system-ui,sans-serif;color:#fff;-webkit-text-stroke:4px #2b2340;paint-order:stroke}'
    + '.hy.dasu,.hy.hai{transform:translateX(-50%) scale(1.35)}.hy.dasu{box-shadow:0 0 0 4px #ffd84d}.hy.dasu i.no::before{border-color:#ffd84d;background:rgba(255,216,77,.28);animation:hyp .9s ease-in-out infinite}.hy.haya{box-shadow:0 0 0 4px #fff,0 0 20px 7px #39c2ff}.hy i.kz.sai{z-index:2;transform:scale(1.35);transition:transform .25s}.hy i.kz.sai::before{border-color:#fff}.hy i.kz::before{background:#ffd84d!important}.hy i.kz b{animation:hyi .3s cubic-bezier(.2,1.6,.4,1)}.hy.still *{animation:none!important;transition:none!important}@keyframes hyi{0%{transform:scale(0)}100%{transform:none}}@keyframes hyp{50%{transform:scale(1.14)}}@media(max-width:620px),(max-height:480px){.hy{--c:24px;gap:2px;padding:5px 7px}}@media(max-width:860px) and (orientation:portrait){.hy{top:calc(70px + var(--t,0px))}}@media(max-width:620px) and (orientation:portrait){.hy{top:calc(108px + var(--t,0px))}}';
  function kao(n, ten) {
    var c = document.createElement('canvas'), k = c.getContext('2d'), s = String(n), i; c.width = c.height = 256; k.font = '900 ' + (s.length > 1 ? 138 : 168) + 'px "Hiragino Maru Gothic ProN","BIZ UDPGothic",system-ui,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = 26; k.strokeStyle = '#2b2340'; k.fillStyle = '#fff'; var y = ten ? 92 : 134; k.strokeText(s, 128, y); k.fillText(s, 128, y);
    if (ten) for (i = 0; i < n; i++) { k.beginPath(); k.arc(n > 5 ? 52 + i % 5 * 38 : 128 + (i - (n - 1) / 2) * 38, (n > 5 ? 184 : 200) + (i > 4 ? 38 : 0), 14, 0, 7); k.lineWidth = 8; k.stroke(); k.fillStyle = '#ffd84d'; k.fill(); } return c;
  }
  function make(o) {
    var K = kata(o.gaku), rnd = o.rnd || Math.random, byou = o.byou || K.byou, one = 1, ari = K.n, to = 0, t = 0, mata = 0, q = null, kai = 0, mise = 1, atari = 0, hazu = 0, t0 = 0, clock = 0, nigate = [], tm = [], H = null, A, oto = o.oto || function () {};
    if (o.el) { if (!document.getElementById('hy-css')) { var s = document.createElement('style'); s.id = 'hy-css'; s.textContent = CSS; document.head.appendChild(s); } H = document.createElement('div'); H.className = 'hy noruby k' + K.n + ' ' + (o.cls || '') + (o.still ? ' still' : ''); H.setAttribute('role', 'img'); for (var i = 0; i < K.n; i++) { var e = document.createElement('i'), g = document.createElement('img'); g.alt = ''; g.src = o.cell; e.appendChild(g); e.appendChild(document.createElement('b')); H.appendChild(e); } o.el.appendChild(H); }
    function put(m) { if (!H) return; [].forEach.call(H.children, function (e, i) { e.classList.toggle('no', i >= m); var b = e.querySelector('b'); if (b) b.textContent = K.k === 'kuku' ? mise : ''; e.classList.remove('kz', 'sai'); }); H.classList.toggle('dasu', !!q); H.setAttribute('aria-label', (o.name || '') + ' ' + K.n + 'の うち ' + m); }
    // 1回目で3回合うまでと、まちがえた後（5・6さいは いつも）：空きを 1・2・3…と 順に数えて見せる。さいごの数＝取る あわの数（九九は 2・4・6…と 足していく）
    function kazoeru() { var n = K.n - ari; for (var i = 0; i < n; i++) (function (i) { tm.push(setTimeout(function () { if (!H || !q) return; var e = H.children[ari + i]; e.querySelector('b').textContent = (i + 1) * one; e.classList.add('kz'); if (i === n - 1) e.classList.add('sai'); oto('kazoe', i + 1); }, o.still ? 0 : 300 + i * 260)); })(i); }
    function stop() { tm.forEach(clearTimeout); tm = []; if (H) H.classList.remove('hai'); }
    // 次は 空きが いくつの時に出すか。まちがえた空きは、少し後に もう一度
    function tsugi() { var l = to, x = nigate.length && rnd() < 0.6 ? nigate.shift() : null; if (x) { to = x[0]; one = x[1]; } else { do to = ri(K.lo, K.hi, rnd); while (to === l); one = K.k === 'kuku' ? ri(2, 9, rnd) : 1; } t = 0; kai = 0; }
    // 取った所から、入る分だけ 1つずつ 空きへ飛ぶ（何こ入って、何こ足りないかが 目で数えられる）
    function tobu(e, from, i) { var a = e.getBoundingClientRect(), g = document.createElement('img'), w = a.width; if (!g.animate) return; g.src = o.cell; g.alt = ''; g.style.cssText = 'position:fixed;z-index:70;pointer-events:none;left:0;top:0;width:' + w + 'px;height:' + w + 'px'; document.body.appendChild(g); function at(x, y, s) { return 'translate(' + (x - w / 2) + 'px,' + (y - w / 2) + 'px) scale(' + s + ')'; } var x = a.left + w / 2, y = a.top + w / 2, k = (i % 2 ? 1 : -1) * 50, n = g.animate([{ transform: at(from[0], from[1], 1.5) }, { transform: at((from[0] + x) / 2 + k, (from[1] + y) / 2, 1.5) }, { transform: at(x, y, 1) }], { duration: 420, easing: 'ease-in-out' }); n.onfinish = n.oncancel = function () { g.remove(); }; }
    function fill(n, from) { stop(); var a = ari; ari += n; if (o.still || !H) return put(ari); H.classList.add('hai'); tm.push(setTimeout(function () { if (H) H.classList.remove('hai'); }, n * 210 + 1500)); for (var i = 1; i <= n; i++) (function (i) { if (from) tm.push(setTimeout(function () { if (H) tobu(H.children[a + i - 1], from, i); }, i * 210)); tm.push(setTimeout(function () { if (!H) return; put(a + i); var e = H.children[a + i - 1]; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); oto('hairu', i); }, i * 210 + (from ? 420 : 0))); })(i); }
    A = { hayai: 0, kata: K.k, n: K.n,
      get ari() { return ari; }, get kara() { return K.n - ari; }, get one() { return one; }, get deteru() { return !!q; }, get hoshii() { return !q && !A.hayai && mata <= 0 && (kai > 0 || K.n - ari >= to); },
      tick: function (dt, run) { clock += dt; A.hayai = Math.max(0, A.hayai - dt); if (H) H.classList.toggle('haya', A.hayai > 0); if (q || kai || A.hayai || !run) return; mata = Math.max(0, mata - dt); if (ari > 0 && (t += dt) >= byou) { t = 0; ari--; stop(); put(ari); oto('heru'); } },
      dasu: function () { if (q) return q; if (!ari) ari = ri(1, K.n - K.lo, rnd);   /* ずっと取らずに 空になった時：少し入れてから出す */ q = { kara: K.n - ari, one: one, nums: kazu(K, K.n - ari, one, rnd) }; t0 = clock; stop(); mise = one; put(ari); q.oshie = kai > 0 || !o.jibun && (atari < 3 || K.k === 'c5'); if (q.oshie) kazoeru(); return q; },
      toru: function (n, from) {
        if (!q) return null; var kara = q.kara, a = kara * one, r = n === a ? 'man' : n < a ? 'tari' : 'amari', h = r === 'man' ? kara : Math.min(kara - 1, r === 'tari' ? Math.max(1, Math.floor(n / one)) : 1); var kaiz = ++kai + hazu; q = null;
        if (o.kiroku) o.kiroku({ k: K.k, kara: kara, one: one, ans: a, pick: n, ok: r === 'man', ms: Math.round((clock - t0) * 1000), n: kai });
        if (r !== 'man' && kaiz === 1) nigate.push([kara, one]); if (r === 'man') { A.hayai = kaiz === 1 ? 7 : 3; if (kaiz === 1) atari++; hazu = 0; } put(ari); fill(h, from); oto(r); if (r === 'man') { var c = one; tsugi(); if (H && c !== one) tm.push(setTimeout(function () { mise = one; put(ari); }, kara * 210 + 1600)); } var k = kaiz; return { r: r, haitta: h, kara: K.n - ari, n: k };
      },
      kazoe: function () { if (q && !q.oshie) { q.oshie = true; kazoeru(); } },   // o.jibun（はじめは 自分で数える）の時に、考えこんだら いっしょに数えて見せる
      yame: function (hoka) { if (!q) return; if (o.kiroku && !hoka) o.kiroku({ k: K.k, kara: q.kara, one: one, ans: q.kara * one, pick: null, ok: false, ms: Math.round((clock - t0) * 1000), n: kai + 1 }); q = null; hazu += kai; kai = 0; mata = MATA; put(ari); },
      show: function (v) { if (H && H.hidden === !!v) H.hidden = !v; }, reset: function () { stop(); q = null; ari = K.n; A.hayai = mata = 0; tsugi(); mise = one; put(ari); },
      jotai: function () { return [ari, to, one, kai]; }, modosu: function (v) { if (!v || !(v[0] >= 0 && v[0] <= K.n) || !v[1] || !v[2]) return; stop(); q = null; ari = v[0]; to = Math.min(v[1], K.hi); one = K.k === 'kuku' ? v[2] : 1; mise = one; kai = v[3] || 0; hazu = 0; put(ari); },
      close: function () { stop(); if (H) H.remove(); H = null; } };
    tsugi(); mise = one; put(ari); return A;
  }
  root.Hokyu = { make: make, kao: kao, kazu: kazu, kata: kata }; if (typeof module !== 'undefined') module.exports = root.Hokyu;
})(typeof window === 'undefined' ? globalThis : window);
