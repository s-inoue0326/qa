// 本の登録と、紙の時間の許可（本人 2027-01-01「この教材はまだやっていない、を今の時点で登録しておき、その中身だったら親の許可なしでも通せるように」）
// ・登録は親のリモコンの「問題集を 登録する」（toru/touroku.html）。届く道は宿題の紙と同じで、題を hon5:印:数:時刻 にした1問のまとまり（pack.js の mix が、宿題の並びから外す）。中継は変えない
//   印　m＝まだ やっていない・p＝数のページまで 終わり・o＝終わった 本・x＝登録を消す
// ・s.kh＝{ 本の番号: { t 呼び名, m 印, n ページ, a 時刻 } }。1冊も登録していない子は、今までどおり どの紙も通す（急に時間が付かなくならないように）
// ・通さない紙も、食べた事と問題はそのまま。時間だけを s.mt.w＝{ 紙の番号: { s 秒, a 撮った時刻, t 本, p ページ } } に預かる（親のリモコンは、iPad の控えからこれを読む）。1日に1面分は、だれの許可も無しで付ける（s.mt.kf）
// ・許可＝リモコンから { friend: 'j0' }（預かった分を付ける）・'j99'（付けない）・'j50'（今日は全部通す）か、この iPad で暗証番号。5歳の面（字の無い紙で、本を選ばない）は、まだ対象にしない
(function (root) {
  'use strict';
  var RE = /^hon5:([mpox]):(\d{1,3}):([0-9a-z]{6,10})$/, K = {};
  K.read = function (p) { var m = p && p.bk && RE.exec(p.t || ''); return m ? { id: p.bk.id, t: p.bk.t, m: m[1], n: +m[2], a: parseInt(m[3], 36), g: p.g } : null; };
  K.dai = function (m, n, at) { return 'hon5:' + m + ':' + (n || 0) + ':' + at.toString(36); };
  function bare(t) { return String(t || '').normalize('NFKC').replace(/[\s・･:：\-－ー〜~。、!！?？「」『』()（）\[\]【】]/g, '').toLowerCase(); }
  // 届いた登録を記録へ。同じ本は新しい方だけ。返す物＝変わった数
  K.take = function (s, l, g) {
    if (!s || s.small || !g) return 0; var n = 0, H = s.kh || {}; l.forEach(function (x) { if (x.g !== g || H[x.id] && H[x.id].a >= x.a) return; H[x.id] = { t: x.t, m: x.m, n: x.n, a: x.a }; n++; }); if (n) s.kh = H; return n;
  };
  K.on = function (s) { var H = s && !s.small && s.kh; return !!H && Object.keys(H).some(function (i) { return H[i].m !== 'x'; }); };
  // その本の登録。番号が同じか、番号がちがっても（iPadで先に表紙を撮ってあった本）呼び名が同じなら同じ本
  K.hon = function (s, b) { var H = s.kh || {}, k; if (!b) return null; k = H[b.id] ? b.id : Object.keys(H).filter(function (i) { return H[i].m !== 'x' && bare(H[i].t) && bare(H[i].t) === bare(b.t); })[0]; return k && H[k].m !== 'x' ? H[k] : null; };
  // 許可なしで通してよい紙か。p＝{ bk 選んだ本, raw 読んだ物, pass 大人が通した, pg }
  K.ok = function (s, p, day) {
    if (!K.on(s) || p.pass || s.mt && s.mt.ka === day) return true; var r = K.hon(s, p.bk), R = p.raw || {}, g;
    if (!r || r.m === 'o' || R.bk && R.bk !== p.bk.id) return false;   // 選んだ本と、AIが中身から見分けた本がちがう
    if (r.m === 'p') { g = parseInt(String(p.pg || R.pg || '').normalize('NFKC').replace(/^\D+/, ''), 10); return g > r.n; } return true;
  };
  // 時間を渡した後に呼ぶ。通さない紙の分は、渡した時間から引いて預かる。返す物＝本当に付いた秒
  K.azu = function (s, id, p, add, day) {
    var t = s.mt, o; if (!add || K.ok(s, p, day)) return add; if (!t.kf || t.kf.d !== day) t.kf = { d: day, id: id }; if (t.kf.id === id) return add;
    t.left = Math.max(0, t.left - add); t.top = Math.max(t.left, Math.min(t.top || 0, t.left)); t.w = t.w || {}; o = t.w[id] = t.w[id] || { s: 0, a: Date.now(), t: p.bk ? String(p.bk.t).slice(0, 14) : '', p: p.pg || '' }; o.s += add; return 0;
  };
  K.mati = function (s) { return s && s.mt && s.mt.w ? Object.keys(s.mt.w).length : 0; };
  K.tukeru = function (s, day) { var t = s.mt, n = 0; if (!K.mati(s)) return 0; Object.keys(t.w).forEach(function (i) { n += t.w[i].s; }); delete t.w; t.left = (t.left || 0) + n; t.top = t.left; t.d = day; delete t.end; return n; };
  K.nashi = function (s) { var n = K.mati(s); if (n) delete s.mt.w; return n; };
  if (typeof module !== 'undefined') module.exports = K; else root.Kyoka = K;
})(typeof window === 'undefined' ? globalThis : window);
