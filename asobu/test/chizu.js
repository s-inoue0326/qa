// 点検用：前の1枚の地図の場所で書いてある記録を、一つながりの世界（data/tochi_kusa.json）に合わせる。使い方：p = await require('./chizu.js')(await cx.newPage())。play.js を使う点検では、play.js が呼ぶ
module.exports = async function (p) {
  if (p.__chizu) return p; p.__chizu = 1;
  // 新しい土地に始めて来た時の全体図も、点検では出さない（HAJ=1 で出す。sekai.js の PART=d が見る）
  if (!process.env.HAJ) await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.Sekai) Sekai.haj = false; }); });
  // 点検の記録の pos は、前の1枚の地図（data/field.json）の場所で書いてある。新しい地図では、いちばん近い物（人・店・相手）から同じだけ離れた所へ置きかえる（MAMA=1 で、本番の引きつぎのまま。sekai.js が見る）
  if (!process.env.MAMA) await p.addInitScript(function (Z) { var ev = Z[0], nw = Z[1]; document.addEventListener('DOMContentLoaded', function () {
    if (!window.Sekai || !Sekai.on) return; var U = Sekai.utsu; Sekai.utsu = function (s, F) {
      if (s.sk === 2 || s.land || !s.pos || s.pos[0] > 31 || !window.GameField) return U(s, F); var M = GameField.make(F), sol = M.solids({ done: function () { return false; } }), P = s.pos, N = {}, l; F.ev.forEach(function (e) { N[e.id] = e.at; });
      if (nw && F.ev.some(function (e) { return Math.abs(e.at[0] - P[0]) + Math.abs(e.at[1] - P[1]) < 5; })) { s.sk = 2; return; }   // 場所を tochi_kusa.json から取った点検
      l = ev.filter(function (e) { return N[e[0]]; }).map(function (e) { return { d: Math.abs(e[1] - P[0]) + Math.abs(e[2] - P[1]), p: [N[e[0]][0] + P[0] - e[1], N[e[0]][1] + P[1] - e[2]], n: N[e[0]] }; }).sort(function (a, b) { return a.d - b.d; });
      for (var i = 0; i < 6; i++) if (l[i] && l[i].d < 12 && M.free(l[i].p[0], l[i].p[1], sol)) { s.pos = l[i].p; s.sk = 2; return; } U(s, F);
    };
  }); }, [require('../data/field.json').ev.map(function (e) { return [e.id, e.at[0], e.at[1]]; }), /tochi_kusa\.json/.test(require('fs').readFileSync(process.argv[1], 'utf8'))]);
  return p;
};
