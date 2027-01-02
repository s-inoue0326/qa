// 紙でまとめて解いてから遊ぶ（本人 2026-12-30「見本の形で作る」）：先に紙をぜんぶ解く → 撮る → 丸つけ → まちがいを直す → できた数だけ遊べる
//   読む所＝中継の toMake（mk:1）。返事の mk は q と同じ並びで [書いた答え k, 正しい答え c, はっきり読めたか 1/0, 次に近い読み方 alt, 場所 b=[左,上,幅,高さ]（0〜1）か null]
//   くらべるのは この端末（list）。撮った写真は端末の中だけで使い、上に丸を重ねて見せる。流れは ui.js の matomeru()
//   一覧 p.mt の1つ＝{ q 問い, i まとまりの中の番号, k, c, alt, b, st, f }　st：1 合っている・0 もう1かい・-1 書いていない・2 字がはっきり読めない（本人に聞く。×にしない）　f＝直した（1 ひとりで・0.5 ヒントで）
//   時間 s.mt＝{ left 残りの秒, g: {まとまりの番号: 渡した秒}, v }。1面（撮った1枚。表と裏は別）で MEN 秒（本人 2026-12-31「1面につき10分」）。全部できたら MEN、途中は できた問題の割合。同じ紙を撮り直しても、ふえた分だけ渡す
(function (root) {
  'use strict';
  var M = { MEN: 600 };
  function n(t) { return String(t == null ? '' : t).normalize('NFKC').replace(/《[^》]*》/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/\s/g, ''); }
  function amari(t) { return n(t).replace(/(?:あまり|余り|…+|\.{3,})/g, '|').replace(/^\|+|\|+$/g, function (m, at) { return at ? m : ''; }); }
  M.key = function (q) { return n(q).replace(/[−–‐ー]/g, '-').replace(/[はを]?[?。、]|=[□?]*$/g, '').replace(/は$/, ''); };
  // 書いた答えと正しい答えが同じか。言いかえを認めるのは「数（と、数のすぐ後ろの単位）」だけの答え。字・漢字・記号の入る答えは、書いた形がそのまま同じ時だけ
  //   同じにする物：3時05分 と 3時5分・3:05・3じ5ふん／1.50 と 1.5／12個 と 12こ／2/4 と 1/2（日付を聞く問いでは しない）。数が1つだけの答えは、単位が書いてなくてもよい（12こ と 12）
  //   しない物：ほん と 本（漢字を書く問題）、3倍 と 3杯、2-3 と 23、1m2cm と 12
  // 単位の表：1行＝同じ物の書き方。この表にある単位だけ、書き方のちがいを認め、書いてなくてもよい（12 と 12こ）。表に無い物（3時半・3千 など）は、同じ字の時だけ
  var TANI = /個 箇 コ ケ ヶ こ;つ;枚 まい;匹 ひき びき ぴき;本 ほん ぼん ぽん;台 だい;円 えん;人 にん;回 かい;冊 さつ;羽 わ ば ぱ;頭 とう;杯 はい ばい ぱい;倍 ばい;番 ばん;年 ねん;組 くみ;問 もん;点 てん;才 歳 さい;皿 さら;箱 はこ;袋 ふくろ;列 れつ;段 だん;ページ;時 じ;分 ふん ぷん;秒 びょう;時間 じかん;分間 ふんかん ぷんかん;月 がつ;日 にち;度 ど;mm ミリメートル;cm センチメートル センチ;m メートル;km キロメートル;g グラム;kg キログラム;mL ml ミリリットル;dL dl デシリットル;L l リットル/.source.split(';').map(function (r) { return r.split(' '); });
  function tani(u, v) { return u === v || TANI.some(function (r) { return r.indexOf(u) >= 0 && r.indexOf(v) >= 0; }); }
  function nashi(u, v) { var w = u || v; return !(u && v) && TANI.some(function (r) { return r.indexOf(w) >= 0; }); }   // 片方に単位が無い
  function kata(t) { return amari(String(t == null ? '' : t).normalize('NFKC').replace(/[−–‐]/g, '-').replace(/^\s*(?:答え|こたえ|=)\s*[:：]?/, '')).replace(/(\d)[、,](?=\d)/g, '$1|').replace(/^(\d+):(\d\d)$/, '$1時$2分'); }
  function kazu(v) { return v.split('/').map(Number); }
  // 1つの答えを [数, 単位, 数, 単位 …] に分ける。数で始まらない物・単位の所に記号がある物は null
  function wake(t) { var F = /(\d+(?:\.\d+)?(?:\/\d+)?)([^\d.|+\-×÷=:\/~<>*]*)/g, l = [], m, at = 0; while ((m = F.exec(t))) { if (m.index !== at) return null; at = F.lastIndex; l.push([kazu(m[1]), m[2]]); } return l.length && at === t.length ? l : null; }
  // 式と答えを書く問題（正しい答えが「5×3=15」「5×3=15こ」の形）：式の数・記号の順番と答えが全部同じなら、書き方のちがいは同じにする
  //   書いた物を | で区切り、下の決まった並びのどれかと、ぴったり同じ時だけ正解（余分な数が1つでもあれば ちがう）。E＝5×3、R＝15（単位つきでもよい）、a＝5、b＝3
  //     E=R／E R／a b R（□が3つの紙。記号は印刷）／それぞれの後に、答えの R をもう1度書いてもよい／前に「1つ分・いくつ分」の a b が付いてもよい
  //   しない物：3×5=15（順番がちがう）・5×3 だけ（答えが無い）・15 だけ（式が無い）・5+3=15・5×3=15本（正しい答えが 15こ の時）
  function kigo(t) { return n(t).replace(/[−–‐]/g, '-').replace(/(\d)ー(?=\d)/g, '$1-').replace(/[xX✕✖*]/g, '×').replace(/[\/]/g, '÷'); }
  function siki(t) { var m = kigo(t).match(/^(\d+)([^\d|=×+\-÷]*)([×+\-÷])(\d+)([^\d|=×+\-÷]*)=(\d+)([^\d|=×+\-÷]*)$/); return m ? { a: m[1], ua: m[2], o: m[3], b: m[4], ub: m[5], r: m[6], u: m[7] } : null; }
  //   ＝ は、1つの所に1つまで・後ろは答えの数だけ（5=3=15 は ちがう）
  function onaji(k, c, mae, q, yuru) {   // yuru＝単位が決められない物も通す（M.mayou）。mae＝前に付く a・b の並び（書く所がいくつもある紙。分かっている時は、その順だけ）。無ければ a b の順。q＝問い（単位を確かめる）
    var f = siki(c), l, G = '[^\\d|=×+\\-÷]*', T0; if (!f) return false; T0 = kigo(k).replace(/しき|式|こたえ|答え|[:：]/g, '|').split(/[、,|]+/).filter(Boolean);
    var num = function (t, v, u) { var m = new RegExp('^(\\d+)(' + G + ')$').exec(t || ''); return !!m && m[1] === v && tan(m[2], u); }, R = function (t) { return num(t, f.r, f.u) && (!!f.u || (yuru ? toiTan(q, t.replace(/^\d+/, '')) > 0 : toiTan(q, t.replace(/^\d+/, '')) === 1)); }, A = function (t) { return num(t, f.a, f.ua); }, B = function (t) { return num(t, f.b, f.ub); };
    if (T0.some(function (t) { var y = t.split('='); return y.length > 2 || y.length === 2 && !!y[1] && !R(y[1]); })) return false; l = T0.join('|').replace(/=/g, '|').replace(/\|+/g, '|').replace(/^\||\|$/g, '').split('|');
    var E = function (t) { var i = (t || '').search(/[×+\-÷]/); return i > 0 && t.charAt(i) === f.o && A(t.slice(0, i)) && B(t.slice(i + 1)); }, moto = function (v) { var w = E(v[0]) ? v.slice(1) : A(v[0]) && B(v[1]) ? v.slice(2) : null; return !!w && (w.length === 1 || w.length === 2) && w.every(R); };
    return moto(l) || l.length > 3 && (mae ? num(l[0], mae[0], '') && num(l[1], mae[1], '') : A(l[0]) && B(l[1])) && moto(l.slice(2));
  }
  // 正しい答えに単位が無い時：書いてある単位を、最後の文（問いの文）の「なん○・何○・いくら」だけで決める。返事 1 合う・0 ちがう・2 決められない（本人に聞く）
  //   前の文と、問いに出てくる数の単位（5こずつ の こ）は見ない＝別の物の単位を丸にしてしまうため（Astra3 r8〜r10）
  //   決められない物：聞く単位が無い・2種類ある・「いくつ」（本・ひき・さい の事もある）・「何こか 買い」「何回も」（聞いていない形）・「なんばい」（倍 か 杯）
  function toiTan(q, u) {
    if (!u) return 1; var b = n(q).split(/[。.?!！]+/).filter(function (t) { return t.replace(/式|しき|答え|こたえ|[()（）\[\]「」□_:：=・、,]/g, ''); }).pop() || '', l = [], F = /(?:何|なん)([^\d]{1,8})|(いくつ(?!分|ぶん|め|目))|(いくら)/g, m, g, z;
    while ((m = F.exec(b))) {
      F.lastIndex = m.index + 2; if (m[2]) return 2; if (m[3]) g = '円'; else { g = ''; TANI.forEach(function (r) { r.forEach(function (w) { if (w.length > g.length && m[1].indexOf(w) === 0) g = w; }); }); if (!g) continue; z = b.slice(m.index).replace(/^(?:何|なん)/, '').slice(g.length); if (/^も(?!ら|っ|ち|とめ)/.test(z) || /^か/.test(z) && !/^か(?:$|な|を|答|こた|求|もと|かり|かる)/.test(z)) return 2; }
      if (!l.some(function (w) { return tani(w, g); })) l.push(g);
    }
    if (l.length !== 1) return 2; g = l[0]; return g === 'ばい' && u !== g ? 2 : tani(g, u) || /^[つこ個コケヶ箇]$/.test(g) && /^[つこ個コケヶ箇]$/.test(u) ? 1 : 0;
  }
  function tan(u, v) { return u === v || !!u && (v ? tani(u, v) : TANI.some(function (r) { return r.indexOf(u) >= 0; })) || !u; }   // 単位は、書いてなくてもよい。書いてあれば、正しい答えと同じ物（正しい答えに無ければ、表にある物）
  function kz1(t) { var m = /^(\d+)([^\d|=×+\-÷]*)$/.exec(t); return m && tan(m[2], '') ? m[1] : ''; }   // 「3皿」の 3
  // 書く所がいくつもある紙で、読んだAIの答えが「いくつ分・1つ分・式・答え」の順など、a b の順でない前置きを持つ時の、その前置き。式の順番がちがう物は使わない
  function maeOf(m1, c) { var f = siki(c), l; if (!f) return null; l = kigo(m1).split(/[、,|=]+/).filter(Boolean); return l.length > 3 && kz1(l[0]) === f.b && kz1(l[1]) === f.a && onaji(l.slice(2).join('|'), tasu(c, m1), null, '', true) ? [f.b, f.a] : null; }
  // w＝前置きの順（maeOf）。初めの丸つけも、本人に聞いた後も、必ずこの1つで決める。式と答えの問題は onaji だけで決める
  // 式だけの正しい答え（5×3=15）に、読んだAIの答えの欄の単位（15こ）を付ける。数がちがう・表に無い単位は付けない
  function tasu(c, m1) { var f = siki(c), m; if (!f || f.u || !m1) return c; m = kigo(m1).split(/[、,|=]+/).filter(Boolean).pop().match(/^(\d+)([^\d|=×+\-÷]+)$/); return m && m[1] === f.r && TANI.some(function (r) { return r.indexOf(m[2]) >= 0; }) ? c + m[2] : c; }
  // 数も式も合っていて、書いてある単位だけが決められない。自動で丸にせず、本人に「なんて 書いた？」と聞く。同じ字だと答えたら、数で丸にする
  M.mayou = function (a, b, q, w) { return !M.same(a, b, q, w) && !!siki(b) && onaji(a, b, w, q, true); };
  M.same = function (a, b, q, w) {
    var a0 = a, b0 = b; a = kata(a); b = kata(b); if (!a || !b) return false; if (siki(b0)) return onaji(a0, b0, w, q); if (a === b) return true; var x = a.split('|'), y = b.split('|'), hi = !!(q && root.Quiz && Quiz.hizuke && Quiz.hizuke(q));
    return x.length === y.length && x.every(function (t, i) {
      if (t === y[i]) return true; var p = wake(t), r = wake(y[i]); if (!p || !r || p.length !== r.length) return false;
      return p.every(function (u, k) {
        var v = r[k], m = u[0], n = v[0]; if (!tani(u[1], v[1]) && !(p.length === 1 && nashi(u[1], v[1]))) return false; if (m.length !== n.length) return false;
        return m.length === 1 ? m[0] === n[0] : m[0] === n[0] && m[1] === n[1] || !hi && m[1] > 0 && n[1] > 0 && m[0] * n[1] === n[0] * m[1];
      });
    });
  };
  function kara(k) { return !amari(k).replace(/\|/g, ''); }
  // raw＝中継の返事、P＝できたまとまり { q: [[問い, 答え, …]] }、org＝まとまりに入れた時の問い（替える前。無ければ P.q の問い）。書いた答えが1つも無ければ null（まだ解いていない紙＝今までの流れ）
  M.list = function (raw, P, org, calc) {
    var mk = raw && raw.mk, Q = raw && raw.q || [], at = {}, l = []; if (!Array.isArray(mk) || !P) return null;
    P.q.forEach(function (x, i) { var q = org ? org[i] : x && x[0]; if (x && q != null && at[M.key(q)] == null) at[M.key(q)] = i; });
    Q.forEach(function (x, j) {
      var m = mk[j], i = Array.isArray(x) ? at[M.key(x[0])] : null, y, c, w; if (!Array.isArray(m) || i == null) return; y = P.q[i];   // 答えを確かめられなかった問題（まとまりに無い物）は、丸も青い丸も付けない
      c = calc && calc(y) === true || !m[1] || amari(m[1]).split('|').length < 2 || siki(y[1]) ? tasu(y[1], m[1]) : m[1], w = m[1] ? maeOf(m[1], y[1]) : null;   // 正しい答え：2回目に解いて確かめた物。答える所がいくつもある問題だけ、読んだAIの答え
      var o = { q: x[0], i: i, k: String(m[0] || ''), c: String(c), b: M.box(m[4]) }; if (m[3] && !kara(m[3])) o.alt = String(m[3]);
      o.st = kara(o.k) ? (o.alt ? 2 : -1) : !m[2] ? 2 : M.same(o.k, o.c, o.q, w) ? 1 : M.mayou(o.k, o.c, o.q, w) ? 2 : 0; if (w) o.w = w; l.push(o);   // はっきり読めない字は、1番目の読み方が正しい答えでも、本人に聞く（2）
    });
    return l.length && l.some(function (o) { return o.st !== -1; }) ? l : null;
  };
  // 5歳くらいの子の面（中継の toMaru5）：k・c は無く、合っているかだけ。はっきりしない物（2）は、字で聞けない子なので丸にする
  M.list5 = function (raw) { var l = (raw && raw.r || []).map(function (x, i) { return { i: i, st: x[0] === 2 ? 1 : x[0], b: M.box(x[1]) }; }).filter(function (o) { return o.st === 1 || o.st === 0 || o.st === -1; }); return l.some(function (o) { return o.st !== -1; }) ? l : null; };
  M.box = function (b) { return Array.isArray(b) && b.length === 4 && b.every(function (v) { return typeof v === 'number' && v >= 0 && v <= 1; }) && b[2] > 0.004 && b[3] > 0.004 && b[0] + b[2] < 1.001 && b[1] + b[3] < 1.001 ? b.slice() : null; };
  // 読めない字に、本人が答えた。v＝選んだ読み方（どれもちがう時は null）
  M.kiita = function (o, v) { if (v == null) { o.st = 0; delete o.k; } else { o.k = v; o.st = M.same(v, o.c, o.q, o.w) || M.mayou(v, o.c, o.q, o.w) ? 1 : 0; } delete o.alt; };
  M.ok = function (l) { return l.filter(function (o) { return o.st === 1; }).length; };
  // 時間は、一覧から毎回 数え直す：同じ問い（i）が紙に2つあっても1問分。丸か、直した印が1つでもあれば、その問いは できた
  function toi(l, f) { var t = {}; l.forEach(function (o) { if (f(o)) t[o.i] = 1; }); return Object.keys(t).length; }
  M.done = function (l) { return toi(l, function (o) { return o.st === 1 || o.f; }); };
  M.ato = function (l) { return l.filter(function (o) { return o.st !== 1 && !o.f; }); };   // まだ直していない物
  // 点：100点を問題の数で割る。直すと上がる（ひとりで直すと1問分、ヒントを見て直すと半分）。へる事はない
  M.ten = function (l) { return Math.round(100 * l.reduce(function (a, o) { return a + (o.st === 1 ? 1 : o.f || 0); }, 0) / l.length); };
  M.full = function (l) { return l.length ? M.MEN : 0; };
  M.sec = function (l) { return wari(M.done(l), toi(l, function () { return true; })); };
  function wari(a, b) { return !a ? 0 : a >= b ? M.MEN : Math.max(30, Math.min(M.MEN - 30, Math.round(M.MEN * a / b / 30) * 30)); }   // 30秒きざみ。全部できる前に、全部の時間にはしない
  // 答えた問い i（まとまりの中の番号）に、直した印を付ける。f＝1 ひとりで・0.5 ヒントで。その問いが紙に無ければ何もしない
  M.nao = function (l, i, f) { var n = 0; l.forEach(function (o) { if (o.i !== i || o.st === 1 || o.f) return; o.f = f; n++; }); return n; };
  // 残りを全部直すと、あと何秒ふえるか。had＝この紙で もう渡した秒（撮り直した紙は、その分を引く）
  M.fue = function (l, had) { return Math.max(0, M.full(l) - Math.max(M.sec(l), had || 0)); };
  // 1問90秒で渡していた時（v の無い記録）からの切りかえ。1回だけ。day＝今日（261231 の形）、of(番号)＝その紙の丸つけの一覧（もう端末に無ければ、直し終えた紙）。今日の紙だけ、足りない分を足す。返す物＝足した秒
  M.kae = function (s, day, of) {
    var t = s && s.mt, add = 0; if (!t || t.v) return 0; t.v = 2; Object.keys(t.g).forEach(function (id) { var l = of(id), v = l ? M.sec(l) : M.MEN; if (id.slice(0, 7) === 't' + day) add += Math.max(0, v - t.g[id]); t.g[id] = Math.max(v, t.g[id]); }); t.left += add; if (add) { delete t.end; t.top = t.left; } return add;
  };
  // 問いの印：問いと正しい答え（字の紙は問いがどれも同じなので、答えも入れる）。数が2つ以上の問いは数の並びだけを見るので、「みかん5こ／みかんが5こ」のような読み取りのちがいに強い
  function shi(l, f) { var o = []; l.forEach(function (x) { if (!f(x)) return; var c = n(x.c), t = (typeof Hantei !== 'undefined' ? Hantei.key(x.q) : M.key(x.q)).replace(/[+\-−×÷]/g, '') + (n(x.q).match(/[+−\-–×x*÷\/](?=[\d□(])/g) || []).join('').replace(/[−–]/g, '-').replace(/[x*]/g, '×').replace(/\//g, '÷') + '=' + ((c.match(/\d+(?:\.\d+)?/g) || []).join(',') || c), h = 5381, i; for (i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; h = h.toString(36); if (o.indexOf(h) < 0) o.push(h); }); return o; }
  function nara(a, b) { var p = b.map(function () { return 0; }).concat(0); a.forEach(function (x) { var d = 0; b.forEach(function (y, i) { var u = p[i + 1]; p[i + 1] = x === y ? d + 1 : Math.max(u, p[i]); d = u; }); }); return p[b.length]; }   // 順番も同じ物の数
  // もう時間を渡した面（t.f[番号]＝{ k 全部の問いの印, o できた問い, p ページ番号 }）の中に、今回の紙と同じ面があるか。紙の一部だけを撮った時も分かるように、少ない方の6割以上が同じ順に並ぶか、8割以上が同じ問い（2列の紙は、縦に読むか横に読むかで並びが変わる）なら同じ面。ページ番号がちがえば別の面。1〜2問だけの古い面は、大きい紙に たまたま入っている事があるので、半分以上も条件にする
  function onajiMen(t, k, pg) { var m = '', b = 0; Object.keys(t.f || {}).forEach(function (i) { var y = t.f[i], r, v, d; if (t.g[i] == null || y.p && pg && y.p !== pg) return; r = nara(k, y.k); d = k.filter(function (h) { return y.k.indexOf(h) >= 0; }).length; if (d >= 0.8 * Math.min(k.length, y.k.length)) r = d; v = r / k.length >= 0.6 || r / y.k.length >= 0.6 && (y.k.length > 2 || r / k.length >= 0.5); if (v && r >= b) { m = i; b = r; } }); return m; }
  // どの面の分に入れるか。men＝面の中身の印（hantei.js の men）、l＝一覧、x＝{ p ページ番号 }（無ければ問いでは くらべない：5歳の面・大人が「今回は通す」にした紙）
  // t.m[番号]＝その面の印。1つの面に何個でも持つ（1つなら文字、2つからは並び）。説明の読み取りがゆれて別の印で まとまっても、前の印は消さない（消すと、後で最初の説明で読めた時に、新しい面として また時間が付く）
  function aru(v, men) { return [].concat(v || []).indexOf(men) >= 0; }
  M.moto = function (s, id, men, l, x) { var t = s && s.mt, k; if (!t) return id; if (t.al && t.g[id] == null && t.g[t.al[id]] != null) id = t.al[id]; if (men && t.m) { k = Object.keys(t.m).filter(function (i) { return i !== id && aru(t.m[i], men) && t.g[i] != null; })[0]; if (k) return k; } if (!x || !l || t.g[id] != null) return id; k = shi(l, function () { return true; }); return k.length && k.length * 2 >= toi(l, function () { return true; }) && onajiMen(t, k, x.p) || id; };
  // 前の面にまとめた紙の番号 i0 を、まとめた先 id と結んで覚える（t.al）。次に撮った紙が i0 と同じと言われても、時間を渡した面へ たどり着くように。新しい400こまで。時間の記録を持つ番号は結ばない（A→B→A の輪にしない）
  M.musubu = function (s, i0, id) { var t = s.mt, k; if (i0 === id || t.g[i0] != null) return; t.al = t.al || {}; t.al[i0] = id; k = Object.keys(t.al); if (k.length > 400) delete t.al[k[0]]; };
  // もう数えた面を、別の番号の紙として取り込んだ時：前に できた問いの番号（一覧 l の何番目か）。小学生の紙の1問ずつの育ち・扉を、二重に数えないため
  M.sumi = function (s, id, l, men, x) { var k = M.moto(s, id, men, l, x), y = k !== id && s.mt.f && s.mt.f[k]; if (k !== id && !y && s.mt.g[k] >= M.MEN) return l.map(function (z, i) { return i; });   // 問いの印は60面まで。もう無い面でも、全部できていた面なら全部
    return y ? l.map(function (z, i) { return y.o.indexOf(shi([z], function () { return true; })[0]) >= 0 ? i : -1; }).filter(function (i) { return i >= 0; }) : []; };
  // その問い z が、同じ面と分かった元の紙で どこまで進んでいるか（s.pack.st の r）。of(番号)＝紙。見つからなければ 0
  M.motoR = function (s, id, l, men, x, z, of) { var k = M.moto(s, id, men, l, x), p = k !== id && of(k), h = shi([z], function () { return true; })[0], S = s.pack && s.pack.st[k] || {}, r = 0; if (p) p.q.forEach(function (y, i) { if (y && S[i] && shi([{ q: y[0], c: y[1] }], function () { return true; })[0] === h) r = Math.max(r, S[i].r || 0); }); return r; };
  M.had = function (s, id, men, l, x) { id = M.moto(s, id, men, l, x); return s && s.mt && s.mt.g && s.mt.g[id] || 0; };
  // できた数だけ時間を渡す。返す物＝今回ふえた秒。番号がちがっても、同じ面に もう渡していれば、その面の分に入れる＝何枚撮っても、1つの面の時間は いちばん良い結果の分だけ
  // 面の一部だけを撮った時は、撮った分だけの満点にせず、前に見た面の全部の問いのうち、これまでに できた数で決める
  // kimeta＝id は もう moto で決めた番号（ui.js の mtGive。預かりの番号と、くいちがわせない）
  M.give = function (s, id, l, men, x, kimeta) {
    var t = s.mt = s.mt || { left: 0, g: {}, v: 2 }, v = M.sec(l), add, k, y, a, o; if (!kimeta) id = M.moto(s, id, men, l, x); if (men) { t.m = t.m || {}; if (!t.m[id]) t.m[id] = men; else if (!aru(t.m[id], men)) t.m[id] = [].concat(t.m[id], men).slice(-20); }
    if (x) {
      t.f = t.f || {}; y = t.f[id]; a = shi(l, function () { return true; }); o = shi(l, function (z) { return z.st === 1 || z.f; });
      if (y) { o = y.o.concat(o.filter(function (h) { return y.o.indexOf(h) < 0; })); if (a.length < y.k.length) { v = wari(y.k.filter(function (h) { return o.indexOf(h) >= 0; }).length, y.k.length); a = y.k; } delete t.f[id]; }
      if (a.length * 2 >= toi(l, function () { return true; })) t.f[id] = { k: a, o: o.filter(function (h) { return a.indexOf(h) >= 0; }), p: x.p || y && y.p || '' }; k = Object.keys(t.f); if (k.length > 60) delete t.f[k[0]];
    }
    add = Math.max(0, v - (t.g[id] || 0)); t.g[id] = Math.max(v, t.g[id] || 0); t.left += add; if (add) t.top = t.left; k = Object.keys(t.g); if (k.length > 400) { delete t.g[k[0]]; if (t.m) delete t.m[k[0]]; if (t.f) delete t.f[k[0]]; } return add;
  };
  M.left = function (s) { return s && s.mt && s.mt.left > 0 ? s.mt.left : 0; };
  M.use = function (s, sec) { if (!M.left(s)) return false; s.mt.left = Math.max(0, s.mt.left - sec); return s.mt.left === 0; };   // true＝今、終わった
  // 太陽神の火の数 1〜9（残りの割合。top＝前に時間をもらった時の残り。無い記録では1面分）。時間がある間は、1つは残る
  M.hi = function (s) { var l = M.left(s); return l ? Math.max(1, Math.min(9, Math.ceil(9 * l / Math.max(s.mt.top || M.MEN, l)))) : 0; };
  M.fun = function (sec) { var m = Math.floor(sec / 60), r = Math.round(sec % 60); return (m ? m + 'ぷん' : '').replace(/([2579]|[^1]0?0)ぷん/, function (a, d) { return /[2579]$/.test(d) ? d + 'ふん' : a; }) + (r || !m ? r + 'びょう' : ''); };
  M.ato1 = function (sec) { return sec < 60 ? 'すこし' : M.fun(Math.floor(sec / 60) * 60); };   // 残りは「あと 7ふん」（分だけ。丸つけで見せた時間より ふえて見えないように、切り捨て）

  //   han＝切る所 [左,上,右,下]。横に並んだ答えがあれば その間まで、上は前の答えの下まで（いちばん上の問題は、紙の上から）
  M.han = function (o, l) {
    var b = o.b, x0 = b[0], x1 = b[0] + b[2], y0 = b[1], y1 = b[1] + b[3], L = 0, R = 1, T = 0, B = 1, cy = (y0 + y1) / 2; l = (l || []).filter(function (p) { return p !== o && p.b; }).map(function (p) { return [p.b[0], p.b[1], p.b[0] + p.b[2], p.b[1] + p.b[3]]; });
    l.forEach(function (p) { if (Math.min(p[3], y1) - Math.max(p[1], y0) < 0.4 * Math.min(p[3] - p[1], y1 - y0)) return; if (p[2] <= x0 + 0.01) L = Math.max(L, p[2]); if (p[0] >= x1 - 0.01) R = Math.min(R, x1 + (p[0] - x1) * 0.35); });
    l.forEach(function (p) { if (p[2] < L || p[0] > R) return; if (p[3] <= cy && p[3] > T) T = p[3]; if (p[1] >= cy && p[1] < B) B = p[1]; });
    T = Math.max(T, y0 - 0.34); B = Math.min(1, y1 + Math.min(0.03, Math.max(0.008, (B - y1) * 0.4))); if (y0 - T < 0.02) T = Math.max(0, y0 - 0.02); L = Math.max(0, L - 0.005); if (R - L < 0.3) { L = Math.max(0, x1 - 0.3); R = Math.min(1, L + 0.34); } var X = Math.max(0.012, b[2] * 0.12), Y = Math.max(0.006, b[3] * 0.2); return [Math.max(0, Math.min(L, x0 - X)), Math.max(0, Math.min(T, y0 - Y)), Math.min(1, Math.max(R, x1 + X)), Math.min(1, Math.max(B, y1 + Y))];   // となりの枠と重なっていても、聞く字は切らない
  };

  // ---- 画面の部品 ----
  if (typeof document !== 'undefined') {
    var MARU = '<svg viewBox="0 0 104 46" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M54 4C20 3 5 14 6 25s25 18 52 17 41-10 40-21S76 4 46 6"/></svg>';
    var CLK = '<svg class="mt-clk" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="19" fill="#fff" stroke="#4a3a28" stroke-width="4"/><path d="M24 26V14M24 26l9 5" stroke="#e2322b" stroke-width="4" stroke-linecap="round"/><path d="M19 3h10" stroke="#4a3a28" stroke-width="5" stroke-linecap="round"/></svg>';
    var CSS = 'html:has(.mt-h.no) #otob{top:calc(8px + env(safe-area-inset-top));left:calc(84px + env(safe-area-inset-left));bottom:auto;max-width:none;min-height:46px;padding:2px 12px;font-size:16px}html:has(.mt-h.no) .hkn{display:none}.mt-t5{height:92%;width:auto;max-width:70px;border:4px solid #4a3a28;border-radius:6px;background:#fff}.mt-s .mt-h.no{visibility:hidden;min-height:44px;padding:0}.mt-s .mt-b.b5{min-height:84px;padding:8px}.mt-s .mt-b.b5.s{min-height:70px}.mt-e5{font-style:normal;display:flex;align-items:center;justify-content:center;gap:14px;height:min(13vh,84px)}.mt-e5 svg{height:100%;width:auto}.mt-e5 .mt-y5{height:56%}.mt-e5 .mt-p5{height:80%}.b5.s .mt-e5{height:min(8vh,52px)}.b5.s{color:#d96a00!important}.mt-m5{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;justify-items:center;max-width:400px;margin:0 auto;width:100%}.mt-m5 svg{width:100%;max-width:58px;height:auto}.mt-m5 .mada{opacity:.75}@media(min-width:761px) and (orientation:landscape){.mt-m5{grid-template-columns:repeat(3,1fr);max-width:240px}}@media(max-height:480px){.mt-m5{grid-template-columns:repeat(6,1fr);max-width:260px;gap:4px}.mt-s .mt-b.b5,.mt-s .mt-b.b5.s{min-height:56px}}'
      + '.mt-s{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;background-size:cover;background-position:center;color:#2b2340;font-weight:800;word-break:keep-all}'
      + '.mt-h{flex:none;min-height:56px;margin-left:calc(74px + env(safe-area-inset-left));display:flex;align-items:center;gap:10px;background:#fff8e6;border:4px solid #4a3a28;border-radius:18px;padding:4px 14px;font-size:26px;line-height:1.35}.mt-h>b{flex:1;min-width:0}'
      + '.mt-m{flex:1;min-height:0;display:flex;gap:12px;align-items:stretch}.mt-p{flex:1 1 58%;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;container-type:size}.mt-i{position:relative;background:#fff;box-shadow:0 6px 0 rgba(40,30,20,.35);border:2px solid #b9a88c}.mt-i>img{display:block;width:100%;height:100%;max-width:none}'
      + '.mt-i>span{position:absolute;pointer-events:none}.mt-i em{position:absolute;left:100%;top:50%;transform:translateY(-50%);font:900 24px/1 sans-serif;color:#8a5a00}.mt-i .nao em{color:#c2321f;background:#fff;border:3px solid #e2322b;border-radius:999px;padding:3px 8px;font-size:20px;white-space:nowrap}.mt-i .nao em.c{left:50%;transform:translate(-50%,-50%)}.mt-i .nao em.u{left:auto;right:0;top:0;transform:translateY(-80%)}.mt-i svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.mt-i path{fill:none;stroke:#e2322b;stroke-width:4;stroke-linecap:round;stroke-dasharray:400;animation:mtmaru .4s linear both}.mt-i .no path{stroke:#0b57b0;stroke-dasharray:9 8;animation:none}.mt-i .ka path{stroke:#c98a00;fill:rgba(255,216,77,.35);stroke-dasharray:9 8;animation:none}@keyframes mtmaru{from{stroke-dashoffset:400}to{stroke-dashoffset:0}}'
      + '.mt-c{flex:1 1 42%;min-width:0;max-width:440px;display:flex;flex-direction:column;justify-content:safe center;gap:12px;background:#fff8e6;border:4px solid #4a3a28;border-radius:22px;padding:14px;text-align:center;font-size:21px;line-height:1.5;overflow-y:auto}.mt-c>*{flex:none}.mt-c p{margin:0}'
      + '.mt-tk{height:52px;max-width:38vw;object-fit:contain;border:3px solid #ff8a1f;border-radius:10px;background:#fff;flex:none;margin:-4px 0}.mtf{flex:1 1 0;min-height:0;container-type:size;overflow:hidden}@container (max-height:200px){.mtf .mt-f:not(:has(.mt-plus))>div:first-child~div,.mtf .mt-f:has(.mt-plus)>div:first-child:not(:last-child){display:none}}@container (max-height:110px){.mtf .mt-f{padding:2px 10px}.mtf .mt-f>div{padding:2px 10px;font-size:15px}.mtf .mt-hw,.mtf .mt-hm{max-height:min(70px,80cqh)}}.mtf+.cmd:has(.kyp){flex:none;height:auto;max-height:none}.mt-t{white-space:nowrap;font-size:64px;line-height:1.05;color:#c2321f}.mt-t small{font-size:26px}.mt-g{display:flex;align-items:center;gap:8px}.mt-clk{width:42px;height:42px;flex:none}.mt-g u{flex:1;min-width:40px;height:28px;border:3px solid #4a3a28;border-radius:16px;background:#fff;overflow:hidden}.mt-g u i{display:block;height:100%;background:#3fa650;transition:width .6s}.mt-g strong{font-size:21px;white-space:nowrap}'
      + '.mt-s .mt-b{display:block;width:100%;min-height:64px;font:inherit;font-size:26px;border:4px solid #4a3a28;border-radius:18px;background:#d96a00;color:#fff;box-shadow:0 5px 0 rgba(40,30,20,.5);padding:6px 12px;text-shadow:none}.mt-s .mt-b.s{background:#fff;color:#2b2340;font-size:19px;min-height:52px}.mt-s button:active{transform:translateY(3px)}'
      + '.mt-l{display:flex;gap:6px 14px;flex-wrap:wrap;justify-content:center;font-size:18px}.mt-l span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.mt-l i{width:26px;height:20px;border:4px solid #e2322b;border-radius:50%;box-sizing:border-box}.mt-l .no i{border:3px dashed #0b57b0}.mt-l .ka i{border:3px dashed #c98a00;background:rgba(255,216,77,.35)}'
      + '.mt-k{display:block;max-width:100%;max-height:34vh;margin:0 auto;border:3px solid #ff8a1f;border-radius:12px;background:#fff}.mt-o{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}.mt-s .mt-o .mt-b{font-size:38px;min-height:84px;background:#fff;color:#2b2340}.mt-s .mt-o .mt-b.s{font-size:20px}'
      + '.mt-ko{position:relative;height:min(19vh,130px);aspect-ratio:1;margin:0 auto}.mt-ko svg{position:absolute;inset:0;width:100%;height:100%!important;max-width:none!important;margin:0!important}.mt-ko>i{position:absolute;inset:0;opacity:.22}.mt-2 i{font-style:normal}.mt-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.mt-s .mt-2 .mt-b{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;background:#fff;color:#2b2340;font-size:23px;line-height:1.3;padding:10px 8px}.mt-2 .mt-b i{display:flex;justify-content:center;height:min(17vh,120px);width:100%}.mt-2 .mt-b i svg{height:100%!important;width:auto;margin:0!important}.mt-hi{display:flex;align-items:center;justify-content:center;gap:10px;min-height:0}.mt-hw{display:block;min-width:0;flex:0 1 auto;max-width:calc(100% - 100px);max-height:36vh;object-fit:contain;border:3px solid #4a3a28;border-radius:10px;background:#fff}.mt-hm{display:block;flex:none;max-width:88px;max-height:130px;border:2px solid #b9a88c;border-radius:6px;background:#fff}.mt-s .mt-c.kiku{max-width:780px}.mt-c.kiku>p:first-child{color:#6d6480}.mt-c.kiku>p>small{font-size:16px;background:#e9e2d0;border-radius:8px;padding:2px 8px;margin-right:10px;vertical-align:2px}.mt-nq{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 14px}.mt-na{display:block;height:min(9vh,76px);min-height:44px;width:auto;max-width:100%;object-fit:contain;border:4px solid #ff6a00;border-radius:8px;background:#fff}.mt-s .mt-o.lg .mt-b:not(.s){white-space:nowrap;font-size:clamp(20px,4.6vw,32px);padding:6px 4px}.mt-c.kiku>p:first-child{font-size:24px}.mt-f .mt-hw{max-height:18vh;max-width:min(44vw,460px)}.mt-f .mt-hm{max-height:15vh;max-width:64px}.mt-c.one{flex:0 1 auto;max-width:640px;margin:auto;width:100%;box-sizing:border-box}.mt-y{display:block;width:min(46vw,34vh,260px);margin:0 auto;object-fit:contain}'
      + '.mt-f{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:16px;padding:8px 14px}.mt-f>div{background:#fff8e6;border:4px solid #4a3a28;border-radius:18px;padding:8px 14px;color:#2b2340;font-weight:800;font-size:18px;text-align:center;min-width:0}.mt-f .mt-k{max-height:16vh;max-width:36vw}.mt-f .mt-g{min-width:min(46vw,300px)}.mt-f .mt-t{font-size:38px}.mt-f .mt-t small{font-size:18px}'
      + '@media(orientation:portrait){.one .mt-r{flex-wrap:wrap;justify-content:center}.one .mt-r .mt-g{flex:1 1 100%!important}.mt-m{flex-direction:column}.mt-c{flex:none;max-width:none;max-height:52%;gap:8px;padding:10px 12px}.mt-c.one{max-height:none}.mt-r{display:flex;align-items:center;gap:14px}.mt-r .mt-g{flex:1}.mt-f{flex-direction:column;gap:8px}.mt-f>div{display:flex;align-items:center;gap:12px}.mt-f .mt-k{max-width:44vw;max-height:12vh}.mt-f>div:last-child{flex-wrap:wrap;justify-content:center;gap:4px 12px}.mt-f>div:last-child .mt-g{flex:1 1 190px}}'
      + '@media(max-width:560px){.mt-i path{stroke-width:2.5}.mt-i .nao em{font-size:14px;padding:2px 6px;border-width:2px}.one .mt-r{flex-wrap:wrap;justify-content:center;gap:2px 14px}.one .mt-r .mt-g{flex:1 1 100%}.mt-h{font-size:20px;min-height:48px;margin-left:calc(66px + env(safe-area-inset-left));padding:2px 10px}.mt-c{font-size:17px}.mt-t{font-size:46px}.mt-t small{font-size:20px}.mt-g strong{font-size:17px}.mt-clk{width:32px;height:32px}.mt-s .mt-b{font-size:22px;min-height:54px}.mt-s .mt-b.s{font-size:17px;min-height:46px}.mt-l{font-size:15px}}'
      + '@media(max-height:480px) and (orientation:landscape){.mt-i path{stroke-width:2}.mt-i .nao em{font-size:11px;padding:1px 5px;border-width:2px}.mt-tk{height:36px}html:has(.mt-s) #otob{top:auto;bottom:6px;left:6px;max-width:92px;padding:3px 6px;font-size:13px}.mt-s{gap:6px;padding-top:6px;padding-bottom:8px}.mt-h{min-height:40px;font-size:18px;padding:0 12px}.mt-c{font-size:15px;gap:5px;padding:6px 10px}.mt-t{font-size:34px}.mt-t small{font-size:16px}.mt-g{gap:5px}.mt-g strong{font-size:14px}.mt-clk{width:22px;height:22px}.mt-g u{height:18px;min-width:14px}.mt-s .mt-b{font-size:19px;min-height:46px;padding:2px 10px}.mt-s .mt-b.s{font-size:15px;min-height:44px}.mt-l{font-size:13px;gap:2px 8px}.mt-y{width:min(26vh,120px)}.mt-r{display:flex;align-items:center;gap:8px}.mt-r .mt-g{flex:1;min-width:0}.mt-s .mt-o .mt-b{font-size:26px;min-height:52px}.mt-f{padding:4px 8px}.mt-f>div{padding:3px 8px;font-size:14px}.mt-f .mt-t{font-size:24px}}'
      + '@media(max-height:480px) and (orientation:landscape){.mt-hw{max-height:32vh}.mt-hm{max-height:30vh;max-width:70px}.mt-c.kiku>p:first-child{font-size:17px}.mt-f .mt-hw{max-height:20vh}}@media(max-width:560px){.mt-hw{max-width:calc(100% - 70px)}.mt-hm{max-width:58px;max-height:90px}.mt-c.kiku>p:first-child{font-size:20px}}'
      + '@media(max-width:600px) and (orientation:landscape){.mt-r .mt-g u{display:none}}'
      + '.ov.mt-3{padding:0;background:none}.mt-3e{display:flex;align-items:center;justify-content:center;gap:14px}.mt-3e i{height:min(20vh,140px);display:flex}.mt-3e i svg{height:100%!important;width:auto;margin:0!important}.mt-3e b{font-size:34px;color:#d96a00}.mt-3e img{height:min(22vh,150px);max-width:46%;object-fit:contain;border-radius:14px}.mt-2 .mt-b i img{height:100%;width:auto;max-width:100%;object-fit:contain}.mt-cam{font-size:min(13vh,92px);line-height:1.2}.mt-na{position:fixed;z-index:60;height:auto;min-height:0;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:min(86vw,560px);width:max-content;background:#fff8e6;border:4px solid #4a3a28;border-radius:18px;padding:6px 16px;color:#2b2340;font-weight:800;font-size:20px;line-height:1.4;pointer-events:none;box-sizing:border-box;word-break:keep-all}.mt-na.s{top:auto;bottom:calc(10px + env(safe-area-inset-bottom))}.mt-na svg{height:46px!important;width:54px!important;max-width:none!important;flex:none;margin:0!important}'
      + '.still .mt-i path{animation:none}';
    M.css = function () { if (document.getElementById('mtcss')) return; var c = document.createElement('style'); c.id = 'mtcss'; c.textContent = CSS; document.head.appendChild(c); };
    M.gauge = function (sec, full) { return '<div class="mt-g">' + CLK + '<u><i style="width:' + Math.min(100, 100 * sec / Math.max(1, full)) + '%"></i></u></div>'; };
    M.tenHtml = function (l) { return '<div class="mt-t">' + M.ten(l) + '<small>てん</small></div>'; };
    // 写真を、入れ物いっぱいに（はみ出さず）置く。丸は写真の中の割合で重ねる
    M.fit = function (box, im) { var f = function () { var w = box.clientWidth, h = box.clientHeight, k = Math.min((w - 6) / im.naturalWidth, (h - 10) / im.naturalHeight), i = im.parentNode; if (!(k > 0)) return; i.style.width = Math.floor(im.naturalWidth * k) + 'px'; i.style.height = Math.floor(im.naturalHeight * k) + 'px'; }; f(); if (root.ResizeObserver) new ResizeObserver(f).observe(box); };
    M.mark = function (o, now) {
      if (!o.b) return null; var b = o.b, px = Math.max(0.012, b[2] * 0.12), py = Math.max(0.006, b[3] * 0.22), e = document.createElement('span'), t = o.st === 1 || o.f; e.className = t ? '' : o.st === 2 || o.st === -1 ? 'ka' : 'no';
      e.style.cssText = 'left:' + (b[0] - px) * 100 + '%;top:' + (b[1] - py) * 100 + '%;width:' + (b[2] + px * 2) * 100 + '%;height:' + (b[3] + py * 2) * 100 + '%'; e.innerHTML = MARU + (o.st === 2 ? '<em>？</em>' : '');
      // 直した問題：書いたまちがいには丸を付けず（まちがいが正しく見えるため）、直した答えを横に赤く出す
      if (o.f) { e.className = 'nao'; e.innerHTML = '<em' + (o.st === -1 ? ' class="c"' : b[0] + b[2] > 0.8 ? ' class="u"' : '') + '></em>'; e.firstChild.textContent = String(o.c).replace(/\|/g, '、'); return e; }
      if (!now && t) return e; e.querySelector('path').style.animation = 'none'; if (t) e.querySelector('path').style.strokeDasharray = 'none'; return e;
    };
    // 答えの所だけを大きく切り抜く（左の問いの式も入るように、左へ広めに取る）
    M.crop = function (im, b, wide) {
      if (!im || !b) return ''; var W = im.naturalWidth, H = im.naturalHeight, l = Math.max(0, b[0] - (wide ? Math.max(0.2, b[2]) : b[2] * 0.22)), t = Math.max(0, b[1] - b[3] * 0.7), r = Math.min(1, b[0] + b[2] * 1.4 + 0.01), d = Math.min(1, b[1] + b[3] * 1.7), c = document.createElement('canvas'), w = (r - l) * W, h = (d - t) * H, k = Math.min(3, 640 / w, 300 / h);
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, l * W, t * H, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
    };
    // 左右の白い所を落とす（紙の横いっぱいのままだと、スマホの縦で字が小さくて読めない）。字のある所は残し、答えのまわりは必ず入れる。影などで分からない時は そのまま
    M.shiro = function (im, h, b) {
      try {
        var W = im.naturalWidth, H = im.naturalHeight, w = 240, y = Math.max(12, Math.min(200, Math.round(w * (h[3] - h[1]) * H / ((h[2] - h[0]) * W)))), c = document.createElement('canvas'), x, d, i, j, a, m, q, L = w, R = -1; c.width = w; c.height = y; x = c.getContext('2d'); x.drawImage(im, h[0] * W, h[1] * H, (h[2] - h[0]) * W, (h[3] - h[1]) * H, 0, 0, w, y); d = x.getImageData(0, 0, w, y).data;
        for (i = 0; i < w; i++) { a = 0; m = 255; for (j = 0; j < y; j++) { q = d[(j * w + i) * 4 + 1]; a = Math.max(a, q); m = Math.min(m, q); } if (a - m > 28) { L = Math.min(L, i); R = i; } }
        if (R < 0) return h; q = h[2] - h[0]; var l = Math.min(h[0] + q * L / w, b[0]) - 0.025, r = Math.max(h[0] + q * (R + 1) / w, b[0] + b[2]) + 0.025; return [Math.max(h[0], l), h[1], Math.min(h[2], r), h[3]];
      } catch (e) { return h; }
    };
    // 聞いている字だけを大きく（広い写真の枠と同じ所）
    M.naka = function (im, b) {
      if (!im || !b) return ''; var W = im.naturalWidth, H = im.naturalHeight, px = Math.max(0.006, Math.min(0.012, b[2] * 0.1)), py = Math.max(0.006, b[3] * 0.18), l = Math.max(0, b[0] - px), t = Math.max(0, b[1] - py), w = (Math.min(1, b[0] + b[2] + px) - l) * W, h = (Math.min(1, b[1] + b[3] + py) - t) * H, k = Math.min(3, 700 / w, 240 / h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, l * W, t * H, w, h, 0, 0, c.width, c.height); return '<img class="mt-na" src="' + c.toDataURL('image/jpeg', 0.88) + '" alt="書いた 字">';
    };
    // 聞く時に見せる写真：その問題のまわりを広く（問いの文から答えまで。となりの問題の答えの手前まで）切り、聞いている字を枠で囲む。横に、紙ぜんぶの中の どこかも出す（本人 2026-12-31「何の問題で何と書いたかが分からない。画面だけで完結するといい」）
    M.hiro = function (im, o, l) {
      if (!im || !o.b) return ''; var W = im.naturalWidth, H = im.naturalHeight, h = M.shiro(im, M.han(o, l), o.b), b = o.b, w = (h[2] - h[0]) * W, t = (h[3] - h[1]) * H, k = Math.min(2.5, 1100 / w, 700 / t), c = document.createElement('canvas'), x = c.getContext('2d'), px = Math.max(0.006, Math.min(0.012, b[2] * 0.1)), py = Math.max(0.006, b[3] * 0.18), waku = function (l, t, w, h, s) { [['#fff', s * 2], ['#ff6a00', s]].forEach(function (v) { x.strokeStyle = v[0]; x.lineWidth = v[1]; x.lineJoin = 'round'; x.strokeRect(l, t, w, h); }); }, a, d;
      c.width = Math.round(w * k); c.height = Math.round(t * k); x.drawImage(im, h[0] * W, h[1] * H, w, t, 0, 0, c.width, c.height); waku((b[0] - px - h[0]) * W * k, (b[1] - py - h[1]) * H * k, (b[2] + px * 2) * W * k, (b[3] + py * 2) * H * k, Math.max(4, c.width / 130)); a = c.toDataURL('image/jpeg', 0.86); d = c.width / c.height;
      k = 260 / Math.max(W, H); c.width = Math.round(W * k); c.height = Math.round(H * k); x.drawImage(im, 0, 0, c.width, c.height); x.fillStyle = 'rgba(30,25,50,.42)'; x.beginPath(); x.rect(0, 0, c.width, c.height); x.rect(h[0] * c.width, h[1] * c.height, (h[2] - h[0]) * c.width, (h[3] - h[1]) * c.height); x.fill('evenodd'); waku(h[0] * c.width + 3, h[1] * c.height + 3, (h[2] - h[0]) * c.width - 6, (h[3] - h[1]) * c.height - 6, 5);
      return '<div class="mt-hi"><img class="mt-hw" style="aspect-ratio:' + d.toFixed(3) + '" src="' + a + '" alt="書いた 答え"><img class="mt-hm" src="' + c.toDataURL('image/jpeg', 0.8) + '" alt="紙の この場所"></div>';
    };
    M.legend = function (l) { var has = function (f) { return l.some(f); }; return '<div class="mt-l">' + (has(function (o) { return o.st === 1 || o.f; }) ? '<span><i></i>できた</span>' : '') + (has(function (o) { return o.st === 0 && !o.f; }) ? '<span class="no"><i></i>もう1かい</span>' : '') + (has(function (o) { return o.st === -1 && !o.f; }) ? '<span class="ka"><i></i>まだの ところ</span>' : '') + '</div>'; };
    // ---- 5歳くらいの子の画面（絵と声だけ） ---- on＝1 赤い丸・0 青い点線・null まだの紙
    var K5 = function (on) { return '<svg class="mt-k5' + (on == null ? ' mada' : '') + '" viewBox="0 0 80 92" aria-hidden="true"><rect x="4" y="4" width="72" height="84" rx="8" fill="' + (on == null ? '#efe2c8' : '#fff') + '" stroke="#4a3a28" stroke-width="6"/>' + (on == null ? '' : '<circle cx="40" cy="46" r="22" fill="none" stroke="' + (on ? '#e2322b' : '#0b57b0') + '" stroke-width="7"' + (on ? '' : ' stroke-dasharray="11 7"') + '/>') + '</svg>'; };
    var YA5 = '<svg class="mt-y5" viewBox="0 0 60 60" aria-hidden="true"><path d="M6 30h40M32 14l16 16-16 16" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>', CA5 = '<svg class="mt-ca" viewBox="0 0 110 88" aria-hidden="true"><path d="M8 24h24l9-16h28l9 16h24v56H8z" fill="#fff" stroke="#4a3a28" stroke-width="7" stroke-linejoin="round"/><circle cx="55" cy="50" r="17" fill="#aadcff" stroke="#4a3a28" stroke-width="7"/></svg>';
    M.toru5 = function (on) { return '<i class="mt-e5">' + K5(on) + YA5 + CA5 + '</i>'; };
    M.cam = function () { return CA5; };   // カメラの絵だけ（furi.js）
    M.play5 = function () { return '<i class="mt-e5"><svg class="mt-p5" viewBox="0 0 60 60" aria-hidden="true"><path d="M14 6l40 24-40 24z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg></i>'; };
    M.tugi5 = function (u) { return '<i class="mt-e5">' + YA5 + (u ? '<img class="mt-t5" src="' + u + '" alt="">' : K5(null)) + '</i>'; };   // u＝次の紙の写真（小さく見せる）
    // l＝今日の面ごとの できた印（1・0）。1日の目安の6面分の台を先に見せる
    M.men5 = function (l) { l = l.slice(0, 12); while (l.length < 6) l = l.concat(null); return '<div class="mt-m5">' + l.map(K5).join('') + '</div>'; };
    M.obi5 = function (sec) { return '<div class="mt-g">' + CLK + '<u><i style="width:' + Math.min(100, sec / 36) + '%"></i></u></div>'; };   // いっぱい＝60分。分の字は出さない
    // 撮る前の入口：紙をぜんぶ解いたか。go(1 できた＝丸つけ／0 まだ＝ゲームで解く)。台は gakkou.js の page
    var KAMI = function (on) { return '<svg viewBox="0 0 200 170" style="height:88%;max-width:96%;margin-bottom:6px" aria-hidden="true"><rect x="22" y="8" width="156" height="154" rx="6" fill="#fff" stroke="#4a3a28" stroke-width="5"/><g font-size="25" font-weight="700" fill="#333"><text x="38" y="50">2＋3＝</text><text x="38" y="98">4＋1＝</text><text x="38" y="146">6＋2＝</text></g>' + (on ? '<g fill="none" stroke="#27406b" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><path d="M150 30h-13l-1 9c10-5 17 9 0 12"/><path d="M150 78h-13l-1 9c10-5 17 9 0 12"/><path d="M149 128c-3-7-13-4-10 3 3 5 12 6 10 13-3 6-13 4-11-3 2-6 11-7 11-13z"/></g><g fill="none" stroke="#e2322b" stroke-width="5"><ellipse cx="143" cy="41" rx="21" ry="18"/><ellipse cx="143" cy="89" rx="21" ry="18"/><ellipse cx="143" cy="137" rx="21" ry="18"/></g>' : '') + '</svg>'; };
    M.kami = function (on) { return KAMI(on); };
    M.toi = function () { return '<svg viewBox="0 0 200 170" aria-hidden="true"><rect x="14" y="16" width="172" height="78" rx="14" fill="#23307a" stroke="#4a3a28" stroke-width="5"/><text x="100" y="68" text-anchor="middle" font-size="36" font-weight="900" fill="#fff">3＋4＝？</text>' + [0, 1, 2].map(function (i) { return '<rect x="' + (14 + i * 60) + '" y="108" width="52" height="48" rx="10" fill="#fff" stroke="#4a3a28" stroke-width="5"/><text x="' + (40 + i * 60) + '" y="144" text-anchor="middle" font-size="32" font-weight="900" fill="#2b2340">' + (6 + i) + '</text>'; }).join('') + '</svg>'; };
    M.iri = function (o) {
      var R = Gakkou.ruby, e = Gakkou.page(Object.assign({ say: '紙《かみ》の 問題《もんだい》、ぜんぶ 解《と》けた？', voice: 'かみの もんだい、ぜんぶ とけた？ とけたら、しゃしんを とってね。まるつけを するよ。', face: 'joy', html: '<div class="gkc"><button class="gkw novb" data-k="1"><i>' + KAMI(1) + '</i><b>できた！</b><span>' + R('丸《まる》つけを して') + '<br>' + R('遊《あそ》ぶ 時間《じかん》を もらう') + '</span></button><button class="gkw novb" data-k="0"><i>' + KAMI(0) + '</i><b>まだ</b><span>' + R(Taiyo.r + 'に 食《た》べさせて') + '<br>' + R('ゲームで 解《と》く') + '</span></button></div>' }, o));
      e.querySelectorAll('.gkw').forEach(function (b) { b.onclick = function () { o.go(+b.dataset.k); }; }); return e;
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.Matomete = M;
})(this);
