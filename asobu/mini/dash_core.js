// ドッカン ダッシュの決まり（ならびの作り方・とびらの3つ・きまりの問い）。画面を知らない。数字と文は ここだけで変える
(function (root) {
  'use strict';
  //  物（item）＝{ c: 色の番号, s: 形の番号 } か { n: 数の文字 }。
  //  区間（zone）＝{ items ならび全部, hide 自分で入れる場所（3つ）, doors [[とびら3つ]×3], ans, say, model うつす元, grp かたまりの長さ, dif 間に出す文字, hint, rule きまりの文, ask, opts 問いの4つ（文か かたまり）, good 正しい番号 }
  var KIND = { k: ['rep', 'rep', 'trans'], a: ['rep', 'num', 'trans'], b: ['rep', 'num', 'trans'], c: ['two', 'num', 'hole'], d: ['grow', 'num', 'mix'] }, WALLS = 3, ZONES = 6, SHAPES = 6, COLORS = 6;
  var UNIT = { k: ['AB', 'AAB', 'ABB'], a: ['AB', 'AAB', 'ABB', 'ABC'], b: ['AABB', 'ABAC', 'ABBC', 'AABC', 'ABCB'] };
  var STEP = { a: [[1, 1, 12], [2, 1, 8], [-1, 12, 20], [10, 10, 30], [5, 5, 15]], b: [[2, 11, 60], [5, 10, 60], [10, 34, 120], [3, 1, 12], [-2, 20, 60], [-10, 90, 180], [100, 200, 500]], c: [[3, 12, 40], [4, 4, 30], [25, 25, 100], [50, 150, 400], [-3, 30, 70], [-5, 60, 120], [6, 6, 20], [200, 400, 2000]], d: [[0.2, 1, 9], [0.5, 1, 6], [0.3, 1, 9], [-6, 60, 120], [15, 15, 60], [8, 8, 40], [1500, 1500, 6000], [-0.2, 30, 60]] };
  function make(lv, z, rnd, old) {
    rnd = rnd || Math.random; function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); } function pick(l) { return l[Math.floor(rnd() * l.length)]; }
    function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = int(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
    function key(o) { return o.n != null ? o.n : o.c + ':' + o.s; }
    function set() { var c = mix([0, 1, 2, 3, 4, 5]), s = mix([0, 1, 2, 3, 4, 5]); return [0, 1, 2, 3].map(function (i) { return { c: c[i], s: s[i] }; }); }
    function lay(u, m, n) { var l = []; for (var i = 0; i < n; i++) l.push(m['ABCD'.indexOf(u[i % u.length])]); return l; }
    function last3(n) { return [n - 3, n - 2, n - 1]; }
    function three(a, l) { var o = [a], seen = {}; seen[key(a)] = 1; l.forEach(function (x) { if (o.length < 3 && x && !seen[key(x)]) { seen[key(x)] = 1; o.push(x); } }); return mix(o); }
    function top(s) { return s.split('').sort().pop(); }
    function other(u) { var l = mix(UNIT.a.concat(UNIT.b).filter(function (v) { return v !== u && v.length <= u.length + 1 && !turn(u, v); })); return l.filter(function (v) { return top(v) === top(u); }).concat(l.filter(function (v) { return top(v) < top(u); }), l).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 3); }   // ずらすと同じになる物は 出さない
    function turn(a, b) { function norm(s) { var m = {}, k = 0; return s.split('').map(function (c) { if (!(c in m)) m[c] = k++; return m[c]; }).join(''); } for (var i = 0; i < b.length; i++) if (norm(b.slice(i) + b.slice(0, i)) === norm(a)) return true; return false; }
    function choose(q, ok, ng) { var l = mix([ok].concat(ng)); q.opts = l; q.good = l.indexOf(ok); return q; }
    function r1(v) { return Math.round(v * 10) / 10; }
    function word(d) { return Math.abs(d) + 'ずつ ' + (d > 0 ? 'ふえる' : 'へる'); }

    var DO = {
      rep: function () {
        var u = pick(UNIT[lv]), m = set(), n = u.length * 2 + int(0, 1) + (u.length < 3 ? 1 : 0) + 3, it = lay(u, m, n), q = { items: it, hide: last3(n), say: 'つぎの とびらは どれ？', grp: u.length, unit: u, hint: '同《おな》じ かたまりが くり返《かえ》しているよ', rule: 'この かたまりの くり返《かえ》し', ask: 'どの かたまりの くり返《かえ》し？' };
        q.doors = q.hide.map(function (i) { return three(it[i], doorsOf(u, m, it[i])); }); return choose(q, lay(u, m, u.length), other(u).map(function (v) { return lay(v, m, v.length); }));
      },
      // 上の ならびと 同じきまりで、ちがう物を ならべる
      trans: function () {
        var u = pick(UNIT[lv]), a = set(), b, c; do { b = set(); } while (b.some(function (x) { return a.some(function (y) { return key(x) === key(y); }); })); c = set(); var n = u.length + 3, it = lay(u, b, n), q = { items: it, model: lay(u, a, Math.ceil(n / u.length) * u.length), hide: last3(n), say: '上《うえ》と 同《おな》じ きまりで ならべよう', grp: u.length, unit: u, hint: '上《うえ》の かたまりと くらべてみよう', rule: '上《うえ》と 同《おな》じ かたまりの くり返《かえ》し', ask: '同《おな》じ きまりは どれ？' };
        q.doors = q.hide.map(function (i) { return three(it[i], doorsOf(u, b, it[i])); }); return choose(q, lay(u, c, u.length), other(u).map(function (v) { return lay(v, c, v.length); }));
      },
      // 色のきまりと 形のきまりが べつべつ
      two: function () {
        var cs = mix([0, 1, 2, 3, 4, 5]), ss = mix([0, 1, 2, 3, 4, 5]), uc = 'AB', us = pick(['ABC', 'AAB', 'ABB']), sw = rnd() < 0.5, n = 11, it = []; if (sw) { var x = uc; uc = us; us = x; }
        for (var i = 0; i < n; i++) it.push({ c: cs['ABC'.indexOf(uc[i % uc.length])], s: ss['ABC'.indexOf(us[i % us.length])] });
        var q = { items: it, hide: last3(n), say: 'つぎの とびらは どれ？', unit: uc + '/' + us, hint: '色《いろ》だけ、形《かたち》だけで 見《み》てみよう', rule: '色《いろ》の きまりと 形《かたち》の きまりは べつべつ', ask: '色《いろ》だけ 見《み》ると、どの くり返《かえ》し？' };
        q.doors = q.hide.map(function (i) { var o = it[i], c2 = cs.slice(0, uc.indexOf('C') < 0 ? 2 : 3).filter(function (c) { return c !== o.c; }), s2 = ss.slice(0, us.indexOf('C') < 0 ? 2 : 3).filter(function (s) { return s !== o.s; }); return three(o, mix([{ c: pick(c2), s: o.s }, { c: o.c, s: pick(s2) }, { c: pick(c2), s: pick(s2) }])); });
        function dots(u) { return u.split('').map(function (k) { return { c: cs['ABC'.indexOf(k)], s: 0 }; }); } return choose(q, dots(uc), mix(['AB', 'AAB', 'ABB', 'ABC'].filter(function (v) { return v !== uc && !turn(uc, v); })).concat('AABB').slice(0, 3).map(dots));
      },
      num: function () { var k = pick(STEP[lv]), dbl = lv === 'd' && rnd() < 0.2, d = k[0], a = k[1] + int(0, Math.floor((k[2] - k[1]) / g(d))) * g(d), l = []; if (dbl) a = int(1, 5); for (var i = 0; i < 7; i++) l.push(dbl ? a * Math.pow(2, i) : r1(a + d * i)); var o = seq(l, last3(7), dbl ? '前《まえ》の数《かず》の 2ばいに なる' : word(d), dbl ? ['2ずつ ふえる', '4ずつ ふえる', '前《まえ》の数《かず》の 3ばいに なる'] : steps(d), dbl ? '×2' : null); if (dbl) o.hint = '前《まえ》の数《かず》の 何《なん》ばいかな'; return o; },
      hole: function () { var k = pick(STEP.c), d = k[0], a = k[1] + int(0, Math.floor((k[2] - k[1]) / g(d))) * g(d), l = [], h; for (var i = 0; i < 8; i++) l.push(a + d * i); h = pick([[2, 4, 7], [3, 5, 6], [2, 5, 7], [0, 3, 6], [3, 4, 7], [1, 4, 5]]); var q = seq(l, h, word(d), steps(d)); q.say = '「？」に 入《はい》る とびらは どれ？'; q.hint = '前《まえ》の数《かず》と 後《うし》ろの数《かず》を くらべてみよう'; return q; },
      grow: function () { var t = int(0, 3), l = [], i, a, d; if (t < 3) { a = int(1, 6); d = t === 2 ? 2 : int(1, 2); var up = t === 2 ? 2 : 1; for (i = 0; i < 8; i++) { l.push(a); a += d; d += up; } var o = seq(l, last3(8), 'ふえる数《かず》が ' + up + 'ずつ 大《おお》きくなる', ['いつも ' + (l[1] - l[0]) + 'ずつ ふえる', '前《まえ》の数《かず》の 2ばいに なる', 'ふえる数《かず》が ' + (up + 1) + 'ずつ 大《おお》きくなる']); o.hint = 'ふえる数《かず》は どう かわっているかな'; return o; } l = [int(1, 3), int(2, 4)]; for (i = 2; i < 8; i++) l.push(l[i - 1] + l[i - 2]); var q = seq(l, last3(8), '前《まえ》の 2つの数《かず》を たす', ['前《まえ》の数《かず》の 2ばいに なる', 'ふえる数《かず》が 1ずつ 大《おお》きくなる', 'いつも ' + (l[1] || 1) + 'ずつ ふえる']); q.dif = null; q.hint = 'となりの 2つを たしてみよう'; return q; },
      mix: function () { var l = [], i, q, a, b, p, r; if (rnd() < 0.5) { p = int(1, 3); r = -int(1, 3); a = int(1, 9); b = int(30, 50); for (i = 0; i < 9; i++) l.push(i % 2 ? b + r * (i - 1) / 2 : a + p * i / 2); q = seq(l, last3(9), '1つおきに 見《み》ると、' + word(p) + ' 数《かず》と ' + word(r) + ' 数《かず》', ['いつも ' + word(p), 'ふえる数《かず》が 1ずつ 大《おお》きくなる', 'いつも ' + word(r)]); q.dif = null; q.hint = '1つおきに 見《み》てみよう'; return q; }
        p = int(2, 6); do { r = pick([-1, -2, 1, 3, 10]); } while (r === p || p + r <= 0); a = int(1, 20); for (i = 0; i < 9; i++) { l.push(a); a += i % 2 ? r : p; } function sg(v) { return v > 0 ? '＋' + v : '−' + -v; } return seq(l, last3(9), '「' + sg(p) + '」「' + sg(r) + '」の くり返《かえ》し', ['いつも ' + word(p), '「' + sg(p) + '」「' + sg(p) + '」「' + sg(r) + '」の くり返《かえ》し', '「' + sg(p) + '」「' + sg(r) + '」「' + sg(r) + '」の くり返《かえ》し']); }
    };
    function g(d) { var a = Math.abs(d); return a < 1 || a === 3 || a === 4 || a === 6 || a === 8 || a === 2 || a === 1 ? 1 : a === 10 ? 1 : a; }
    function steps(d) { var a = Math.abs(d), s = d > 0 ? 1 : -1, l = a < 1 ? [r1(a + 0.1), r1(a - 0.1), r1(a * 10)] : a === 1 ? [2, 3, 10] : a % 10 === 0 ? [a / 10, a / 2, a * 2] : a % 5 === 0 ? [a * 2, a - 1, a + 1] : [a + 1, a - 1, a + 2]; l = l.filter(function (v) { return v > 0 && v !== a; }); var o = mix(l.slice(0, 3)).map(function (v) { return word(v * s); }); if (rnd() < 0.5) o[0] = word(-d); return o; }
    // 数の ならび。まちがいの とびらは、1つちがい・きざみの読みちがい・行きすぎ
    function seq(l, h, rule, ng, tag) {
      var it = l.map(function (v) { return { n: String(v) }; }), q = { items: it, hide: h, say: 'つぎの とびらは どれ？', num: true, hint: 'となりの 数《かず》と いくつ ちがうかな', rule: rule, ask: 'どんな きまり？' }; q.dif = l.slice(1).map(function (v, i) { var d = r1(v - l[i]); return tag || (d < 0 ? '−' + -d : '＋' + d); });
      q.doors = h.map(function (i) { var v = l[i], d = i ? r1(v - l[i - 1]) : r1(l[1] - v), e = Math.abs(d) < 1 ? 0.1 : Math.abs(d) >= 100 ? Math.abs(d) / 10 : Math.abs(d) % 10 === 0 ? 1 : 1, c = [v + d, v - 2 * d, v + e, v - e, v + 2 * e, v - 2 * e].map(r1).filter(function (x) { return x > 0 && x !== v; }), lo = mix(c.filter(function (x) { return x < v; })), hi = mix(c.filter(function (x) { return x > v; })), t = int(0, 2), p = t === 0 ? lo.slice(0, 2) : t === 1 ? hi.slice(0, 2) : [lo[0], hi[0]]; return three(it[i], p.concat(lo, hi).filter(function (x) { return x != null; }).map(function (x) { return { n: String(x) }; })); }); return choose(q, rule, ng);
    }
    // もよう：ほかの物と、色と形を入れかえた物
    function doorsOf(u, m, a) { var l = m.slice(0, 'ABCD'.indexOf(u.split('').sort().pop()) + 1).filter(function (x) { return key(x) !== key(a); }); var o = mix(l); return o.concat([{ c: a.c, s: o[0].s }, { c: o[0].c, s: a.s }]); }
    var q, k = 0; do { q = DO[KIND[lv][Math.floor(z / 2) % 3]](); q.id = q.unit || q.rule; } while (old && old[q.id] && k++ < 30); if (old) old[q.id] = true;
    q.lv = lv; q.kind = KIND[lv][Math.floor(z / 2) % 3]; q.ans = q.hide.map(function (i, w) { return q.doors[w].map(key).indexOf(key(q.items[i])); }); return q;
  }
  // ---- 「じゅうにしの とびら」：ならびは 十二支の順番。物＝{ e: 0〜11（ね〜い）, d: 方角の文字 }。学ぶのは ね→うし→…→い→ね の つながり ----
  //  はじめは 4ひき（小学生は 前半と後半の6ひき）ずつ 手本つき → 手本なし → とちゅうから・い から ね へ。c・d は 逆まわりと 方角（北＝ね、東＝う、南＝うま、西＝とり）も
  //  区間の形は make と同じ。ちがい：hint と rule が とびらごとの3つ、eto: true（門で ならびを 先に見せない）、back 逆まわり、way 方角
  var ETO = [['ね', 'ねずみ'], ['うし', 'うし'], ['とら', 'とら'], ['う', 'うさぎ'], ['たつ', 'りゅう'], ['み', 'へび'], ['うま', 'うま'], ['ひつじ', 'ひつじ'], ['さる', 'さる'], ['とり', 'にわとり'], ['いぬ', 'いぬ'], ['い', 'いのしし']], WAY = ['北《きた》', '東《ひがし》', '南《みなみ》', '西《にし》'], WS = ['きた', 'ひがし', 'みなみ', 'にし'];
  function m12(v) { return (v % 12 + 12) % 12; }
  function eto(lv, z, rnd) {
    rnd = rnd || Math.random; function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); } function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = int(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; } function N(e) { return ETO[m12(e)][1]; }
    var old = lv === 'c' || lv === 'd', model = null, l, hide, back = false, way = false, i, a, n;
    if (old && z < 2) { model = [0, 1, 2, 3, 4, 5].map(function (v) { return v + z * 6; }); l = model; }
    else if (!old && z < 3) { model = [0, 1, 2, 3].map(function (v) { return v + z * 4; }); l = model; }
    else if (old && z === 5) { l = [0, 3, 6, 9]; way = true; }
    else {   // 手本なし：1回 遊べば 12の つながりを 全部1度は通るように、始まりを ずらす（つなぎ目の う→たつ、ひつじ→さる、い→ね も）
      a = lv === 'k' ? [1, 5, 9][z - 3] : !old ? [int(0, 1), int(3, 5), int(7, 9)][z - 3] : [0, 0, 3, 9, int(3, 11)][z]; n = lv === 'k' ? 5 : 6; back = old && z === 4;
      l = []; for (i = 0; i < n; i++) l.push(m12(back ? a - i : a + i));
    }
    hide = [l.length - 3, l.length - 2, l.length - 1];
    var it = l.map(function (e, i) { return way ? { e: e, d: WS[i] } : { e: e }; }), st = back ? -1 : 1, q = { eto: true, kind: 'eto', lv: lv, items: it, hide: hide, back: back, way: way, grp: 0, all: way, id: 'eto' + z };
    if (model) q.model = model.map(function (e) { return { e: e }; });
    q.say = way ? '方角《ほうがく》の どうぶつは だれ？' : back ? 'ぎゃくまわり！ 1つ 前《まえ》は だれ？' : 'つぎの どうぶつは だれ？';
    q.doors = hide.map(function (h) { var e = l[h], o = mix([1, 2, -1, -2, 3].map(function (v) { return m12(e + v * st); }).filter(function (v) { return v !== m12(l[h - 1]); })); return mix([e, o[0], o[1]]).map(function (v) { return { e: v }; }); });
    q.hints = hide.map(function (h) {
      if (way) return 'ねずみの 北《きた》から、3つずつ 進《すす》んでみよう'; if (back) return N(l[h]) === N(0) ? 'いのししの つぎは だれかな。その どうぶつだよ' : '「' + N(l[h] - 1) + '」の つぎに 来《く》る どうぶつだよ';
      return l.slice(Math.max(0, h - 3), h).map(N).join('、') + '。その つぎは だれかな';
    });
    q.rules = hide.map(function (h) { return way ? WAY[h] + 'は ' + N(l[h]) : back ? N(l[h - 1]) + 'の 前《まえ》は ' + N(l[h]) : N(l[h - 1]) + 'の つぎは ' + N(l[h]); });
    // 門：いま通った つながりを1つ、手がかりなしで 思い出す
    var g = int(0, 2), h = hide[g], e = l[h], ng = mix([1, 2, 3, -1, -2, -3, 5, 6].map(function (v) { return m12(e + v); }).filter(function (v) { return v !== m12(l[h - 1]); })).slice(0, 3); if (way) ng = l.filter(function (v) { return v !== e; }); q.gi = g;
    q.ask = way ? WAY[h] + 'の どうぶつは だれ？' : back ? N(l[h - 1]) + 'の 1つ 前《まえ》は だれ？' : N(l[h - 1]) + 'の つぎは だれ？';
    q.opts = mix([e].concat(ng)).map(function (v) { return { e: v }; }); q.good = q.opts.map(function (o) { return o.e; }).indexOf(e); q.ans = hide.map(function (i, w) { return q.doors[w].map(function (o) { return o.e; }).indexOf(l[i]); }); return q;
  }
  // おぼえたかを見る 3つの問い（合っていたかは 見せない）。前半・まん中・後半から1つずつ。{ a: もとの どうぶつ, opts: [4つ], good }
  function etoTest(rnd) {
    rnd = rnd || Math.random; function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); } return [int(0, 3), int(4, 7), int(8, 11)].map(function (a) { var ok = m12(a + 1), l = [ok]; while (l.length < 4) { var v = int(0, 11); if (v !== a && l.indexOf(v) < 0) l.push(v); } l.sort(function (x, y) { return x - y; }); return { a: a, opts: l, good: l.indexOf(ok) }; });
  }
  // いつ聞くか：はじめて・次の日より後・はじめから7日より後の 3回だけ。t＝今までの [{ d: 'YYYY-MM-DD', r: [1, 0, 1] }]
  function etoWhen(t, day) { var n = t.length, k = n && Math.round((Date.parse(day) - Date.parse(t[0].d)) / 864e5); return !n || n === 1 && k >= 1 || n === 2 && k >= 7; }
  root.DashCore = { ETO: ETO, eto: eto, etoTest: etoTest, etoWhen: etoWhen, make: make, WALLS: WALLS, ZONES: ZONES, KIND: KIND };
})(typeof window === 'undefined' ? globalThis : window);
