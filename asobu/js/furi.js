// 解かずに撮った紙を解き終えた後の、少しの復習 → 「次の 紙を 撮ろう」で区切る（小学生だけ。本人 2027-01-02「少し復習して区切る」）
//   出す物：今日まちがえた問題を1回と、その類題（数字を変えた問題）を1回。まちがいが無ければ、類題を少しだけ。数は rules.json の pack.furi
//   決まり：同じ問題（数も同じ）は1日 pack.cap 回まで。もう届いた物は類題だけ、類題も作れない物（漢字など）は出さない（次の日の確かめで出る）。1つも無ければ、そのまま区切りの画面へ
//   出さない紙：先に紙で解いてから撮った紙（s.pack.mk。丸つけと なおすが、もう復習になっている）・学校の宿題（gakkou.js の にた問題がある）・小さい子
//   記録 s.furi＝{ d 日, w どの1まとまりの後か, l: [{ k:'まとまり:番号', y: 1 類題 }], n 何問目か, ok: 1 区切りの画面まで出した, z: { 今日 もう復習した問題: 1 } }。1問ごとに残すので、閉じても続きから
//   流れは ui.js の furiGo（復習）と owEnd（区切りの画面）
(function (root) {
  'use strict';
  var F = {};
  // 食べた紙の中に、画面で解いた紙があるか（全部が丸つけ済みの紙なら、復習も区切りも 今までどおり）
  F.kami = function (s) { var o = s.ow, m = s.pack && s.pack.mk || {}; return !o || o.k !== 'pk' || !o.p ? [] : [o.p].concat(o.b || []).filter(function (id) { return !m[id]; }); };
  F.maru = function (s, id, day) { var m = s.pack.mk = s.pack.mk || {}, k; m[id] = day; k = Object.keys(m); if (k.length > 200) delete m[k[0]]; };   // 丸つけで見た紙
  F.key = function (s) { var o = s.ow; return [o.p, o.rd || 0, (o.b || []).length].join('/'); };
  // l＝この子の紙（C.packOf）、R＝rules.pack、nita(p, i)＝類題が作れるか、rand
  F.plan = function (s, day, l, R, nita, rand) {
    var K = R.furi || {}, q = s.kq && s.kq.d === day ? s.kq : {}, c = q.c || {}, z = s.furi && s.furi.d === day && s.furi.z || {}, m = s.pack.mk || {}, eat = F.kami(s), a = [], b = [], moto = [], y = [];
    l.forEach(function (p) { var S = s.pack.st[p.id] || {}; if (!m[p.id]) p.q.forEach(function (x, i) { var t = S[i], k = p.id + ':' + i; if (!x || !t || z[k]) return; if (t.m === day && !t.q) a.push({ k: k, p: p, i: i, w: t.w, v: rand() }); else if (t.d === day && eat.indexOf(p.id) >= 0) b.push({ k: k, p: p, i: i, w: 0, v: rand() }); }); });
    var by = function (u, v) { return v.w - u.w || u.v - v.v; }, oku = function (u) { var n = nita(u.p, u.i), t = (c[u.k] || 0) < (R.cap || 2); if (t) moto.push({ k: u.k }); if (n) y.push({ k: u.k, y: 1 }); return n || t; };
    a.sort(by).forEach(function (u) { if (K.miss > 0 && Object.keys(moto.concat(y).reduce(function (o, v) { o[v.k] = 1; return o; }, {})).length < K.miss) oku(u); });
    if (!moto.length && !y.length) { b.sort(by); b.filter(function (u) { return nita(u.p, u.i); }).slice(0, K.none).forEach(function (u) { y.push({ k: u.k, y: 1 }); }); if (!y.length) b.filter(function (u) { return (c[u.k] || 0) < (R.cap || 2) && u.k !== q.last; }).slice(0, K.none).forEach(function (u) { moto.push({ k: u.k }); }); }
    if (moto.length > 1 && moto[0].k === q.last) moto.push(moto.shift()); if (moto.length === 1 && moto[0].k === q.last && y.length) return y.concat(moto);   // 直前に解いた問題から始めない
    return moto.concat(y);
  };
  // 復習を始める（もう始めていれば、その続き）。null＝この紙には付けない
  F.start = function (s, day, l, R, nita, rand) {
    if (!F.kami(s).length || !s.pack) return null; var f = s.furi, w = F.key(s); if (f && f.d === day && f.w === w) return f;
    l = F.plan(s, day, l, R, nita, rand); return s.furi = { d: day, w: w, l: l, n: 0, z: f && f.d === day && f.z || {} };
  };
  F.now = function (s, day) { var f = s.furi; return f && f.d === day && s.ow && s.ow.d === day && f.w === F.key(s) ? f : null; };
  F.toita = function (s) { var f = s.furi, q = f.l[f.n]; if (q) { f.z[q.k] = 1; f.n++; } };   // 1問 終わった（出せなかった問題も、とばして進む）
  // ---- 画面の部品（絵の台は matomete.js の mt-） ----
  F.css = function () {
    if (document.getElementById('furi-css')) return; var c = document.createElement('style'); c.id = 'furi-css'; document.head.appendChild(c);
    c.textContent = '.furi-m{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.4vw,10px);width:min(72vw,430px);margin:0 auto}.furi-m>i{flex:0 1 46px;min-width:0;aspect-ratio:1;border:4px solid #4a3a28;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font:900 22px/1 sans-serif;color:#fff;box-sizing:border-box}.furi-m>i.on{background:#3fa650}.furi-m>i.im{background:#ffd84d;box-shadow:0 0 0 4px #fff6c8}.furi-m>svg{flex:0 1 64px;min-width:0;height:auto}'
      + '.furi-e .mt-e5{height:min(15vh,96px)}.furi-g{display:block;width:100%;box-sizing:border-box;padding:8px}.furi-g b{display:block;font-size:clamp(20px,5.4vw,28px)}@media(max-height:480px){.furi-e .mt-e5{height:13vh}}@media(max-height:480px) and (orientation:landscape){.mt-c.one:has(.furi-m) .mt-b{width:min(100%,400px);margin:0 auto}}';   // 横向きの小さい画面：左下に出る「押すと音が出る」（#otob）と重ねない
  };
  // すすみ：丸が問題の数（緑＝できた、黄＝今）、その先に 紙とカメラ＝終わったら、次の紙
  F.michi = function (f, now) { var h = ''; for (var i = 0; i < f.l.length; i++) h += '<i class="' + (i < f.n ? 'on' : now && i === f.n ? 'im' : '') + '">' + (i < f.n ? '✓' : '') + '</i>'; return '<div class="furi-m" role="img" aria-label="復習 ' + f.n + '／' + f.l.length + '">' + h + Matomete.cam() + '</div>'; };
  if (typeof module !== 'undefined' && module.exports) module.exports = F; else root.Furi = F;
})(typeof window === 'undefined' ? this : window);
