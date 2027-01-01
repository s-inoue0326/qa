// 本の登録と、紙の時間の許可（本人 2027-01-01「この教材はまだやっていない、を今の時点で登録しておき、その中身だったら親の許可なしでも通せるように」）
// ・登録は親のリモコンの「問題集を 登録する」（toru/touroku.html）。届く道は宿題の紙と同じで、題を chi5:hon:印:数:時刻 にした1問のまとまり（pack.js の mix が、宿題の並びから外す）。中継は変えない。chi で始まる題なのは、まだ この仕組みを知らない版の iPad でも、宿題として出ないように（前からの mix が外す）
//   印　m＝まだ やっていない・p＝数のページまで 終わり・o＝終わった 本・x＝登録を消す
// ・s.kh＝{ 本の番号: { t 呼び名, m 印, n ページ, a 時刻 } }。1冊も登録していない子は、今までどおり どの紙も通す（急に時間が付かなくならないように）
// ・通さない紙も、食べた事と問題はそのまま。時間だけを s.mt.w＝{ 通し番号（1〜999。s.mt.wn）: { i 紙の番号, s 秒, a 撮った時刻, t 本, p ページ , k 前の紙と見くらべられなかった } } に、付くたびに1件ずつ預かる（同じ紙を直して ふえた分も別の件。親が見た後に ふえた分まで、前の返事で決めないため。決まるまで消さない）（親のリモコンは、iPad の控えからこれを読む）。1日に1面分は、だれの許可も無しで付ける（s.mt.kf）
// ・許可＝リモコンから { friend: 'c12' }（通し番号 12 までの紙に付ける）・'v12'（12 までは付けない）・'z2'（その年の2日目の分は全部通す。押した日。届くのが次の日でも、次の日の紙は通さない）か、この iPad で暗証番号。番号と日を付けるのは、親が見た後に子が解いた紙まで、まとめて決めないため
// ・前に撮った紙と見くらべられなかった紙（p.kn）は、登録していてもいなくても預かる（同じ紙に二重に付けないため）。5歳の面（字の無い紙で、本を選ばない）は、まだ対象にしない
(function (root) {
  'use strict';
  var RE = /^chi5:hon:([mpox]):(\d{1,3}):([0-9a-z]{6,10})$/, K = {};
  K.read = function (p) { var m = p && p.bk && RE.exec(p.t || ''); return m ? { id: p.bk.id, t: p.bk.t, m: m[1], n: +m[2], a: parseInt(m[3], 36), g: p.g } : null; };
  K.dai = function (m, n, at) { return 'chi5:hon:' + m + ':' + (n || 0) + ':' + at.toString(36); };
  function bare(t) { return String(t || '').normalize('NFKC').replace(/[\s・･:：\-－ー〜~。、!！?？「」『』()（）\[\]【】]/g, '').toLowerCase(); }
  // 届いた登録を記録へ。同じ本は新しい方だけ。返す物＝変わった数
  K.take = function (s, l, g) {
    if (!s || s.small || !g) return 0; var n = 0, H = s.kh || {}; l.forEach(function (x) { if (x.g !== g || H[x.id] && H[x.id].a >= x.a) return; H[x.id] = { t: x.t, m: x.m, n: x.n, a: x.a }; n++; }); if (n) s.kh = H; return n;
  };
  K.on = function (s) { var H = s && !s.small && s.kh; return !!H && Object.keys(H).some(function (i) { return H[i].m !== 'x'; }); };
  // その本の登録。番号が同じか、番号がちがっても（iPadで先に表紙を撮ってあった本）呼び名が同じなら同じ本
  function hi(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  K.hon = function (s, b) { var H = s.kh || {}, k; if (!b) return null; k = H[b.id] ? b.id : Object.keys(H).filter(function (i) { return H[i].m !== 'x' && bare(H[i].t) && bare(H[i].t) === bare(b.t); }).sort(function (x, y) { return H[y].a - H[x].a; })[0]; return k && H[k].m !== 'x' ? H[k] : null; };
  // 許可なしで通してよい紙か。p＝{ bk 選んだ本, raw 読んだ物, pass 大人が通した, pg }
  K.ok = function (s, p, day) {
    if (!K.on(s) || p.pass || s.mt && s.mt.ka === day) return true; var r = K.hon(s, p.bk), R = p.raw || {}, g;
    if (!r || r.m === 'o' || R.bk && R.bk !== p.bk.id) return false;   // 選んだ本と、AIが中身から見分けた本がちがう
    if (r.m === 'p') { g = parseInt(String(p.pg || R.pg || '').normalize('NFKC').replace(/^\D+/, ''), 10); return g > r.n; } return true;
  };
  // 時間を渡した後に呼ぶ。通さない紙の分は、渡した時間から引いて預かる。返す物＝本当に付いた秒
  K.azu = function (s, id, p, add, day) {
    var t = s.mt, o, l; if (!add || p.pass || t.ka === day || !p.kn && K.ok(s, p, day)) return add; if (!p.kn) { if (!t.kf || t.kf.d !== day) t.kf = { d: day, id: id }; if (t.kf.id === id) return add; }
    t.left = Math.max(0, t.left - add); t.top = Math.max(t.left, Math.min(t.top || 0, t.left)); t.w = t.w || {}; l = Object.keys(t.w).sort(function (x, y) { return t.w[y].a - t.w[x].a; });
    if (l.length >= 200) { o = t.w[t.wn] || t.w[l[0]]; o.s += add; o.m = (o.m || 1) + 1; if (p.kn) o.k = 1; return 0; }   // 200件たまったら、いちばん新しい件に足す（番号が一回りして重ならないように。リモコンに出るのは古い方の50件なので、親が見ている件は変わらない）
    do t.wn = (t.wn || 0) % 999 + 1; while (t.w[t.wn]); o = t.w[t.wn] = { i: id, s: add, a: Date.now(), t: p.bk ? String(p.bk.t).slice(0, 14) : '', p: p.pg || '' }; if (p.kn) o.k = 1; return 0;
  };
  K.mati = function (s) { return s && s.mt && s.mt.w ? Object.keys(s.mt.w).length : 0; };
  // 通し番号 n は、m までに入るか（999 の次は 1 にもどる。リモコンに出すのは古い方から50件なので、50以上離れた番号は、昔の返事として当てない）
  K.made = function (n, m) { return (m - n + 999) % 999 < 50; };
  // f＝どの紙か（無ければ全部。iPad の暗証番号の時）。取り出した秒の合計を返す
  function dasu(s, f) { var t = s.mt, n = 0; if (!K.mati(s)) return 0; Object.keys(t.w).forEach(function (i) { if (f && !f(t.w[i], +i)) return; n += t.w[i].s; delete t.w[i]; }); if (!K.mati(s)) delete t.w; return n; }
  K.tukeru = function (s, day, f) { var t = s.mt, n = K.fue = dasu(s, f); if (!n) return 0; t.left = (t.left || 0) + n; t.top = t.left; t.d = day; delete t.end; return n; };
  K.nashi = function (s, f) { return dasu(s, f); };
  // リモコンの返事 v（上の c・v・z）を入れる。day＝今日
  K.RE = /^(?:[cv]([1-9]\d{0,2})|z([1-9]\d{0,2}))$/;
  K.nanichi = function (day) { var a = day.split('-').map(Number); return Math.round((Date.UTC(a[0], a[1] - 1, a[2]) - Date.UTC(a[0], 0, 0)) / 864e5); };
  K.henji = function (s, v, day) {
    var m = K.RE.exec(v), n, y, d; K.fue = 0; if (!m) return false; if (m[1]) { n = +m[1]; if (!s.mt || !s.mt.w || !s.mt.w[n]) return true;   // その番号の紙が もう無い＝昔の返事。何もしない
      (v[0] === 'c' ? function (f) { K.tukeru(s, day, f); } : function (f) { K.nashi(s, f); })(function (o, i) { return K.made(i, n); }); return true; }
    y = +day.slice(0, 4); d = [y - 1, y, y + 1].map(function (q) { return new Date(Date.UTC(q, 0, +m[2])).toISOString().slice(0, 10); }).filter(function (x) { return K.nanichi(x) === +m[2] && Math.abs(Date.parse(x) - Date.parse(day)) <= 60 * 864e5; }).sort(function (a, b) { return Math.abs(Date.parse(a) - Date.parse(day)) - Math.abs(Date.parse(b) - Date.parse(day)); })[0]; if (!d) return false;   // いちばん近い年の、その日（366日目は、うるう年だけ）
    s.mt = s.mt || { left: 0, g: {}, v: 2 }; if (d >= day) s.mt.ka = d; K.tukeru(s, day, function (o) { return hi(o.a) <= d; }); return true;
  };
  if (typeof module !== 'undefined') module.exports = K; else root.Kyoka = K;
})(typeof window === 'undefined' ? globalThis : window);
