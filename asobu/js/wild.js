// どの子が、いつ、どのくらいの強さで出るか。数字は rules.json の wild。W.make(R, G) を core.js から使う
(function (root) {
  function make(R, G) {
    var W = {}, D = R.wild, mon = function (id) { return G.find(R.monsters, id); };
    var kid = function (id) { return !!G.find(R.egg.list, id); };
    // 絵がある子だけ出す。たまごの子（art:'egg'）は 一覧に入った時点で 6ポーズがそろっている
    W.ready = function (id) { var m = mon(id); return !!m && (m.art === 'done' || (m.art === 'egg' && kid(id))); };
    // 記録。無い前の記録は 0 から。n＝レアに会わずに出会った数、re＝伝説のための おさらい、bad＝まちがえた問題と日、got＝条件がそろった特別な子
    W.st = function (s) { return s.wild || (s.wild = { n: 0, re: 0, last: [], bad: {}, fix: 0, kan: 0, dday: '', days: 0, got: [] }); };
    var rareOf = function (c) { return D.rare.list[c]; }, sp = function (id) { return D.special.list.filter(function (x) { return x.id === id; })[0]; }, lg = function (id) { return D.legend.list.filter(function (x) { return x.id === id; })[0]; };
    W.kind = function (id) { return lg(id) ? 'legend' : D.rare.list.indexOf(id) >= 0 ? 'rare' : sp(id) ? 'special' : ''; };
    W.homeOf = function (id) { var c; for (c = 1; c <= 10; c++) if ((D.home[c] || []).indexOf(id) >= 0 || (D.build[c] || []).indexOf(id) >= 0) return c - 1; c = D.rare.list.indexOf(id); return c >= 0 ? c : lg(id) ? Math.min(9, lg(id).won) : -1; };   // 住んでいる章 0〜9。-1＝決まった章が無い
    W.stage = function (c, id) { return kid(id) ? D.stage[c] : 0; };                             // 敵として出るときの姿 1〜3。0＝姿が1つの子
    // 章 c・章の中の進み i（0〜3）で出る ふつうの子。弱い順の前から from の割合まで（少なくとも min 体）
    W.locals = function (c, i) {
      var l = (D.home[c + 1] || []).filter(W.ready), k; for (k = c - 1; k >= 0 && l.length < D.min; k--) l = (D.home[k + 1] || []).filter(W.ready).slice(l.length - D.min).concat(l);   // 絵が まだ少ない章は、前の章の強い子で うめる
      return l.slice(0, Math.max(D.min, Math.ceil(l.length * D.from[i])));
    };
    W.backs = function (c) { return c >= D.back.n ? (D.home[c + 1 - D.back.n] || []).filter(W.ready) : []; };
    // その子の倍率。住む章の中の順番で決まる（絵が ふえても 変わらない）。もどってきた子は 1
    W.rate = function (c, id) {
      var k = W.kind(id), l = D.home[c + 1] || [], i = l.indexOf(id), g = D.grow; if (k) { var M = R.tiers.m, t = R.tiers[mon(id).tier]; return { hp: D[k].hp * D.fit[c] * M.hp / t.hp, atk: D[k].atk * D.fit[c] * M.atk / t.atk, coin: D[k].coin }; }   // 中くらいの子を 1 とした強さにそろえる（体の大きさで難しくなりすぎない）
      var x = i < 0 || l.length < 2 ? 1 : g[0] + (g[1] - g[0]) * i / (l.length - 1); x *= D.fit[c] * (i >= 0 && mon(id).tier === 'l' ? D.big : 1); return { hp: x, atk: x, coin: 1 };
    };
    // ずかんに出す「つよさ」。住む章で はじめて会うころの 能力の合計（レベルで上がるので、あとの章の子ほど大きい）
    W.power = function (id, c0) {                                      // c0＝決まった章が無い子を どの章で見るか
      var m = mon(id), c = W.homeOf(id); if (c < 0) c = c0 || 0; if (!m) return 0; var l = D.home[c + 1] || [], i = l.indexOf(id), p = i < 0 ? 1 : i / l.length, j = 0, r = W.rate(c, id); while (j < 3 && p >= D.from[j]) j++;
      if (W.kind(id)) j = 3; var t = G.stats(R, 'enemy', c * 10 + R.foe.lvIn[j], { tier: m.tier, role: m.role, st: m.st }); return Math.round(t.hp * r.hp + (t.atk + t.mag) * r.atk + t.def + t.spd);
    };
    // 会ったことがあるか（戦いが始まると s.met、勝つと s.beaten に入る）
    function seen(s, id) { return !!((s.met && s.met[id]) || (s.beaten && s.beaten[id])); }
    // さいごに会った D.last 体を のぞく。だれも残らなければ、のぞく数を1つずつへらす（前に会った子ほど 先にもどる）
    function far(l, last) { for (var n = Math.min(D.last, last.length), f; n > 0; n--) { f = l.filter(function (k) { return last.slice(-n).indexOf(k) < 0; }); if (f.length) return f; } return l; }
    // 出会う子を1体きめる。o = { c:章 0〜9, i:章の中の進み 0〜3, tile:マスの文字か場所の名前 }、r＝0〜1 の数を返す関数
    W.pick = function (s, o, r) {
      var w = W.st(s), id = '', i, x = r(), y = r(), z = r();
      for (i = 0; i < w.got.length && !id; i++) if (W.ready(w.got[i])) { id = w.got[i]; w.got.splice(i, 1); }
      if (!id) D.special.list.forEach(function (t) { if (!id && t.by === 'place' && t.v === o.tile && W.ready(t.id) && x < D.special.rate && w.last.indexOf(t.id) < 0) id = t.id; });
      if (!id && o.i > 0 && W.ready(rareOf(o.c)) && (++w.n >= D.rare.cap || y < D.rare.rate && w.last.indexOf(rareOf(o.c)) < 0)) { id = rareOf(o.c); w.n = 0; }
      if (!id) {
        var b = (D.build[o.c + 1] || []).filter(function (k) { return W.ready(k) && (mon(k).tier !== 'l' || o.i > 2); }), l = [], a, q, n, nw;
        if (z < D.share) l = b.filter(function (k) { return w.last.indexOf(k) < 0; });
        if (!l.length) { a = W.locals(o.c, o.i); q = W.backs(o.c); n = q.length * D.back.w; l = r() * (a.length + n) < n ? q : a; }   // この章の子か、前の章の子か
        l = far(l.length ? l : b, w.last); nw = l.filter(function (k) { return !seen(s, k); }); if (nw.length && r() < D.fresh) l = nw;   // まだ会っていない子が先
        id = l[Math.floor(r() * l.length)];
      }
      w.last.push(id); while (w.last.length > D.last) w.last.shift(); return id;
    };
    function give(w, by) { D.special.list.forEach(function (t) { if (t.by === by && w.got.indexOf(t.id) < 0) w.got.push(t.id); }); }
    var need = function (by) { return (D.special.list.filter(function (t) { return t.by === by; })[0] || {}).v || Infinity; };
    // 算数1問ごと。a={k,right,eased,hint,quit,day}、review＝おさらいの問題か（grow.js の eggStep が返す rev）
    W.quiz = function (s, a, review) {
      var w = W.st(s), ok = a.right && !a.eased && !a.hint && !a.quit, k;
      if (w.dday !== a.day) { w.dday = a.day; if (++w.days >= need('days')) { w.days = 0; give(w, 'days'); } }
      if (!ok) { w.bad[a.k] = a.day; k = Object.keys(w.bad); if (k.length > 60) delete w.bad[k[0]]; }
      else if (w.bad[a.k] && w.bad[a.k] !== a.day) { delete w.bad[a.k]; if (++w.fix >= need('fix')) { w.fix = 0; give(w, 'fix'); } }
      var L = W.legend(s); if (ok && review && L && L.unlocked) w.re = Math.min(D.legend.need, w.re + 1);
    };
    // 漢字1字ごと。書けた（a・b）だけ数える
    W.kanji = function (s, g) { var w = W.st(s); if ((g === 'a' || g === 'b') && ++w.kan >= need('kanji')) { w.kan = 0; give(w, 'kanji'); } };
    // いまの伝説の子。null＝もう居ない（または絵がまだ）。unlocked＝ボスの数が足りた、open＝いどめる
    W.legend = function (s) {
      var x = D.legend.list.filter(function (t) { return !s.beaten[t.id] && W.ready(t.id); })[0]; if (!x) return null;
      var w = W.st(s), u = (s.hero.won || 0) >= x.won; return { id: x.id, won: x.won, have: w.re, need: D.legend.need, unlocked: u, open: u && w.re >= D.legend.need };
    };
    W.legendWon = function (s) { W.st(s).re = 0; };
    return W;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.Wild = { make: make };
})(this);
