// 音符が待つ練習の、曲と「合っているか」の見分け（画面・マイクには触らない）
// 曲は、著作権の切れた物か自作だけ。教本の曲は、公開の場所なのでここに書かない
(function (g) {
  'use strict';
  // n＝[高さ（ド=60）, 長さ（拍）]、c＝小節ごとの伴奏の和音
  var KYOKU = [{ id: 'kira', name: 'きらきらぼし', bpm: 96, n: [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2]], c: [[48, 55, 64], [53, 60, 65, 48, 55, 64]] }];
  // この端末だけに届いた曲（js/fukugen.js が受け取り、localStorage の kids_kyoku に置く。公開の場所には無い）。形が少しでも違う曲は使わない
  // ts＝1小節の拍、up＝弾く鍵盤の左はし（60か72）、n＝[高さ, 長さ, 後ろの休みの拍]、part＝[名前, はじめの音, 終わりの次の音]、l＝左手の伴奏［はじめの拍, [高さ…], 長さ］
  function num(v, a, b) { return typeof v === 'number' && v >= a && v <= b; }
  function whole(v, a, b) { return num(v, a, b) && v % 1 === 0; }
  function good(k) {
    if (!k || !/^[a-z][a-z0-9]{0,9}$/.test(k.id) || typeof k.name !== 'string' || !k.name || k.name.length > 14 || /[<>&"']/.test(k.name) || !num(k.bpm, 40, 160) || k.ts !== 3 && k.ts !== 4 || k.up !== 60 && k.up !== 72 || !Array.isArray(k.n) || k.n.length < 2 || k.n.length > 120 || !Array.isArray(k.part) || !k.part.length || k.part.length > 8 || !Array.isArray(k.l) || k.l.length > 160 || !k.l.length && k.kata !== 1) return false;   // 左手が無い曲は、本が片手だと確かめた印（kata:1）がある時だけ。左手の写し忘れを通さない（本人 2027-01-01「片手になってます」）
    var at = 0, bar = k.n.every(function (n) { if (!Array.isArray(n) || !whole(n[0], k.up, k.up + 12) || [1, 3, 6, 8, 10].indexOf(n[0] % 12) >= 0 || !whole(n[1], 1, 4) || !whole(n[2] || 0, 0, 12)) return false; var y = at % k.ts + n[1] <= k.ts; at += n[1] + (n[2] || 0); return y; });   // 音が小節をまたがない・白い鍵盤だけ
    return bar && at % k.ts === 0 && k.part.every(function (q) { return Array.isArray(q) && typeof q[0] === 'string' && q[0].length < 12 && !/[<>&"']/.test(q[0]) && whole(q[1], 0, k.n.length) && whole(q[2], 0, k.n.length) && q[2] > q[1] && start(k, q[1]) % k.ts === 0 && start(k, q[2]) % k.ts === 0; }) && k.l.every(function (h) { return Array.isArray(h) && num(h[0], 0, at) && Array.isArray(h[1]) && h[1].length > 0 && h[1].length < 5 && h[1].every(function (m) { return whole(m, 36, 84); }) && num(h[2], 0.5, 8); });
  }
  // 写しの照らし合わせ。c＝写しを見ずに、紙だけを見て数えた物 { dan: 五線の数, sho: 小節の数, r: [はじめの音, おわりの音, 音の数], l: [はじめの和音, おわりの和音, 和音の数], haku: [右手の長さの合計, 左手の長さの合計] }。返す物＝ちがう所の名前（無ければ空）。ちがえば登録しない
  function awase(k, c) {
    var o = [], eq = function (n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) o.push(n + ' 写し' + JSON.stringify(a) + ' 紙' + JSON.stringify(b)); }, L = (k.l || []).slice().sort(function (a, b) { return a[0] - b[0]; }), S = function (h) { return h[1].slice().sort(function (a, b) { return a - b; }); }, sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    if (!c) return ['紙を数えた物が無い']; eq('五線の数', L.length ? 2 : 1, c.dan); eq('小節', start(k, k.n.length) / k.ts, c.sho); eq('右手', [k.n[0][0], k.n[k.n.length - 1][0], k.n.length], c.r); if (c.dan === 2) eq('左手', L.length ? [S(L[0]), S(L[L.length - 1]), L.length] : [], c.l); eq('のばす長さの合計', [sum(k.n.map(function (n) { return n[1]; })), sum(L.map(function (h) { return h[2]; }))], c.haku); return o;
  }
  function start(k, i) { return k.n.slice(0, i).reduce(function (a, n) { return a + n[1] + (n[2] || 0); }, 0); }   // i番目の音が、はじめから何拍目か
  function read(t) { try { var o = JSON.parse(t); return Array.isArray(o && o.list) ? o.list.slice(0, 12).filter(good).filter(function (k) { return !k.awase || !awase(k, k.awase).length; }) : []; } catch (e) { return []; } }
  // 曲の一部（part の i 番目。無ければ全部）を、弾く形にする
  function cut(k, i) { var q = k.part[i]; if (!q) q = ['', 0, k.n.length]; var a = start(k, q[1]), b = start(k, q[2]); return { id: k.id + '-' + (i < k.part.length ? i : 'z'), name: k.name, all: k, pn: q[0] || 'ぜんぶ', bpm: k.bpm, ts: k.ts, up: k.up, n: k.n.slice(q[1], q[2]).map(function (n) { return n.slice(); }), l: k.l.filter(function (h) { return h[0] >= a && h[0] < b; }).map(function (h) { return [h[0] - a, h[1], h[2]]; }) }; }
  var NAME = ['ド', 'ド♯', 'レ', 'レ♯', 'ミ', 'ファ', 'ファ♯', 'ソ', 'ソ♯', 'ラ', 'ラ♯', 'シ'];
  var UP = 2, AGAIN = 4, WI = 0.06, TP = 0.05, BACK = 0.7, SIDE = 5, JUMP = 1.3, NEAR = 0.1, GROW = 1.6, FLOOR = 0.0001, GAP = 0.12, STAY = 0.075, STEP = 0.04, LOW = 0.06, CUT = 0.18, FULL = 0.8;   // 何倍に強くなったら弾いたとするか、合った後に待つ秒、高さが動かないのを見る秒、見る間隔（短く切った音も落とさないよう、おどりの時より細かく）
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // もっと低い鍵盤を弾いた音か。低い鍵盤の音の中には、その2倍・3倍…の高さの音も入っているので、強さだけを見ると「下のド」でも「ド」が鳴ったように見える（本人 2027-01-01「どこの鍵盤で弾いても反応する」）
  // 低い鍵盤なら、待っている音のすぐ下と上の倍音も、いっしょに強くなる。それがあれば数えない
  function hikui(r, f, X, old, t) {
    var v = [], e = r.at(f)[0], k, j, h; for (k = 2; k <= 10 && f / k > 55; k++) for (j = k - 1; j <= k + 1; j += 2) { h = f / k * j; if (h > 100) v.push([h, r.at(h)]); }
    if (old.length && old[0][1].length !== v.length) old.length = 0; old.push([t, v.map(function (q) { return q[1][0]; })]); while (old[0][0] < t - 0.6) old.shift();
    return v.some(function (q, n) { return q[1][1] > 30 && cents(q[1][2] || 1, q[0]) < 30 && q[1][0] > e * LOW && q[1][0] > 4 * Math.min.apply(null, old.map(function (o) { return o[1][n]; })) && !X.some(function (m) { var z = q[0] / hz(m), y = Math.round(z); return y > 0 && cents(z, y) < 35; }); });
  }
  // 次に弾く音だけを待つ。その高さの音が、急に強くなったら「弾いた」とする（鳴り続けている音や、前の音の倍音は、強くならない）。同じ音が続く時は、一度弱くなってからの立ち上がり（0.06秒の中。弦のうなりは、もっとゆっくり強くなる）を見る
  // ex(i)＝いっしょに鳴っていてよい音（もう片方の手・前の音）。その倍音は「ちがう鍵盤」と数えない
  function make(notes, ex) {
    var i = 0, old = [], past = [], side8 = [], from = -9, top = 0, up = -9, was = 0, c = null;
    function cent(a, b) { return Math.abs(1200 * Math.log2(a / b)); }
    // まわりの高さ5本の、まん中の強さ＝部屋の雑音の強さ。鳴り残りに雑音のゆれが重なった時、弾き直しと数えないため。1本だけだと、家電のうなりがその高さにある時に、弾いても進まない
    function side(r, f) { return [0.75, 0.81, 1.21, 1.28, 1.36].map(function (k) { return Math.max.apply(null, r.now(f * k)); }).sort(function (a, b) { return a - b; })[2]; }
    // となりの鍵盤（半音4つまで）が鳴っているか。0.04秒ぶんの強さには、となりの音がまざるので、押さえたまま となりを弾いた時に数えないため
    // ずっと同じ強さで鳴っている物（家電のうなり）は、鍵盤ではないので数えない＝この0.6秒で4倍より強くなった物だけ
    function xs() { var X = ex ? ex(i) : []; return X.concat(notes.slice(Math.max(0, i - 2), i).map(function (n) { return n[0]; })).filter(function (m) { return m !== notes[i][0]; }); }
    function near(r, f, t) { side8.push([t, [-4, -3, -2, -1, 1, 2, 3, 4].map(function (k) { return r.at(f * Math.pow(2, k / 12))[0]; })]); while (side8[0][0] < t - 0.6) side8.shift(); }
    // 弾いている音と同じくらい強い時は、まわりとの差が小さくても（15倍）となりの鍵盤と見る。半音2つちがいは、2つの山がまざって差が小さく出るため
    function next(r, f, e) { var X = ex ? ex(i) : []; return [-4, -3, -2, -1, 1, 2, 3, 4].some(function (k, j) { if (X.indexOf(notes[i][0] + k) >= 0) return false; var g = f * Math.pow(2, k / 12), a = r.at(g); return (a[1] > 30 && a[0] > e * NEAR || a[1] > 15 && a[0] > e * 0.3) && cent(a[2] || 1, g) < 40 && a[0] > 4 * Math.min.apply(null, side8.map(function (h) { return h[1][j]; })); }); }
    return {
      get i() { return i; }, skip: function (t) { i++; past = []; side8 = []; old = []; up = -9; c = null; top = 0; from = t + GAP; },
      // r＝Kiku の返す物、t＝秒。返す物：合ったら true
      step: function (r, t) {
        if (i >= notes.length || t < from) return false;
        var f = hz(notes[i][0]), e = r.at(f), same = i && notes[i][0] === notes[i - 1][0], good = r.vol > FLOOR && e[1] > 30 && cent(e[2] || 1, f) < 50, d = r.at(f / 3), lw = hikui(r, f, xs(), old, t), n = same ? r.now(f) : [e[0]], v = n[n.length - 1], low;
        if (f / 3 > 105 && d[1] > 30 && cent(d[2] || 1, f / 3) < 25 && d[0] > e[0] * 0.15 && !xs().some(function (m) { return cent(hz(m), f / 3) < 40; })) good = false;   // 低い鍵盤の3倍の音（低いドの中のソ）は、別の鍵盤
        var hiku = lw; if (hiku) good = false;
        n.forEach(function (a, k) { past.push([t - (n.length - 1 - k) * 0.01, a]); }); while (past[0][0] < t - (same ? 0.12 : 0.3)) past.shift();
        if (hiku) { past = past.slice(-1); up = -9; c = null; }   // 低い鍵盤の音だった時は、その音が強くなった分を忘れる（0.6秒たってから「強くなった」と数えないため）
        function least(w) { return Math.min.apply(null, past.map(function (p) { return p[0] < t - w ? 1 : p[1]; })); }
        low = least(9); if (same) top = Math.max(top * Math.pow(0.8, t - was), v); was = t;   // 強い音の後に弱く弾いても分かるよう、くらべる強さは少しずつ下げる
        var tonari = false; if (same) { near(r, f, t); if (next(r, f, e[0])) { tonari = true; c = null; up = -9; } }   // となりの鍵盤が鳴った時は、それまでの「強くなった」も取り消す
        if (c) {   // 急に強くなった後、高さが動かないかを見る（話し声は動く）
          if (!good || cent(e[2], c.f) > 9) c = null; else if (same && v > c.v * GROW) { c = null; up = -9; } else { if (t - c.t > STAY) { i++; past = []; side8 = []; old = []; top = Math.max.apply(null, r.now(f)); up = -9; c = null; from = t + GAP; return true; } return false; }
        }
        // 同じ音が続く時：0.06秒の中で急に強くなったか、0.12秒の中で前と同じくらいの強さまで戻った時だけ（弦のうなりは、もっとゆっくりで、前より弱い）。部屋の雑音のゆれは、となりの高さとくらべて外す
        if (past.length > 1 && (same ? (v > least(WI) * AGAIN && v > top * TP || v > low * UP && v > top * BACK) && Math.pow(Math.sqrt(v) - Math.sqrt(low), 2) > side(r, f) * SIDE && r.jump() > JUMP && !tonari : v > low * UP)) up = t;
        if (good && t - up < (same ? 0.3 : 0.01)) c = { f: e[2], t: t, v: v };
        return false;
      }
    };
  }
  // 音と指の番号（1〜5）。k.yubi＝本の紙に印刷されている番号 [[手, 音, 指], …]。印刷が無い音は、手を動かさずに届く5つの白い鍵なら、並びから決めて sui（推測）に入れる。決められない手は出さない
  function yubi(k) {
    var R = { sui: {} }; [['r', k.n.map(function (n) { return n[0]; })], ['l', [].concat.apply([], (k.l || []).map(function (h) { return h[1]; }))]].forEach(function (a) {
      var h = a[0], M = a[1], o = {}, bad = false; if (!M.length || M.some(kuro)) return; (Array.isArray(k.yubi) ? k.yubi : []).forEach(function (y) { if (!Array.isArray(y) || y[0] !== h || M.indexOf(y[1]) < 0 || !whole(y[2], 1, 5)) return; if (o[y[1]] && o[y[1]] !== y[2]) bad = true; o[y[1]] = y[2]; });
      var W = M.map(white), lo = Math.floor(Math.min.apply(null, M) / 12) * 12, a0 = white(lo), ok = Math.max.apply(null, W) - a0 < 5; if (!ok || bad) return;   // ド〜ソの5つに収まる曲だけ（手を動かす曲は、絵の形が変わるので、まだ出さない）
      for (var m = lo; m < lo + 8; m++) if (!kuro(m)) { var f = h === 'r' ? white(m) - a0 + 1 : 5 - (white(m) - a0); if (o[m] && o[m] !== f) return; }
      for (m = lo; m < lo + 8; m++) if (!kuro(m)) { if (!o[m]) R.sui[h + m] = 1; o[m] = o[m] || (h === 'r' ? white(m) - a0 + 1 : 5 - (white(m) - a0)); } R[h] = o;
    }); return R;
  }
  // 和音と、もう片方の手の倍音に重なる音のための、ゆるい聞き分け。「新しく鳴った」時に、その高さの山があれば合ったとする。
  // 両手だと、右手のドは左手のドの倍音と同じ高さになり、マイクの音だけでは本当に弾いたか決められない所がある。その時は、弾いたのに止まる方を避けて、合ったとする
  function soft(ms, X) {
    var H = [], up = -9, oto = -9, from = -9, two = 0, old = ms.map(function () { return []; }), done = false;   // old＝音ごとの記録（和音でまぜない）
    return {
      wait: function (t) { from = t; },
      step: function (r, t) {
        if (done) return false; var P = ms.map(function (m, z) { var q = ms.some(function (x) { return x !== m && Math.abs(x - m) < 5; }) || kasa(m, X) ? 4 : 15, f = hz(m), a = r.at(f), b = r.at(2 * f); return [a[0] + (b[0] || 0), a[1] > q && cents(a[2] || 1, f) < 45 || b[1] > q * 2 && cents(b[2] || 1, 2 * f) < 35 && (f < 210 || q < 15), hikui(r, f, X, old[z], t)]; }), v = P.reduce(function (a, q) { return a + q[0]; }, 0);
        H.push([t, v]); while (H[0][0] < t - 0.3) H.shift(); if (t < from) return false;
        var j = r.jump(); if (j > 1.25) oto = t; if (r.vol > FLOOR && t - oto < 0.2 && t - up > 0.5 && (v > 1.6 * Math.min.apply(null, H.map(function (h) { return h[1]; })) || j > 1.5)) up = t;   // oto＝音ぜんたいが急に大きくなった時。部屋のざーっという音のゆれを、弾いたと数えないため
       
        if (t - up > 0.45) { two = 0; return false; } if (t - up < 0.06) return false;
        var n = P.filter(function (q) { return q[1] && !q[2]; }).length; two = n === ms.length ? two + 1 : 0; if (two > 1 || n && n >= ms.length / 2 && ms.length > 1 && t - up > 0.3) { done = true; return true; } return false;
      }
    };
  }
  function cents(a, b) { return Math.abs(1200 * Math.log2(a / b)); }
  function kasa(m, X) { return X.some(function (x) { var y = Math.max(1, Math.round(hz(m) / hz(x))); return x < m && y < 10 && Math.abs(hz(m) - y * hz(x)) < 75; }); }   // m が、X のどれかの倍音と重なるか、山がくっつくほど近いか
  function naru(r, X, m) { return X.some(function (x) { var a = r.at(hz(x)); return x < m && a[1] > 4 && cents(a[2] || 1, hz(x)) < 45 && a[0] > r.at(hz(m))[0] * 0.02; }); }   // もう片方の手（X）が、本当に鳴っているか
  // ---- 右手・左手・両手 ----
  // 弾く順の表。te＝'r' 右手だけ・'l' 左手だけ・'b' 両手。同じ拍に始まる音は1つにまとめる。ex＝その時に鳴っていてよい音（選んでいない手も、弾いてしまってかまわない）
  function ev(k, te) {
    var at = 0, R = k.n.map(function (n, j) { var o = { b: at, h: 'r', v: 'r', m: n[0], len: n[1], j: j }; at += n[1] + (n[2] || 0); return o; }), L = [], E = {};
    (k.l || []).forEach(function (h, j) { h[1].slice().sort(function (a, b) { return a - b; }).forEach(function (m, q) { L.push({ b: h[0], h: 'l', v: 'l' + q, m: m, len: h[2], j: j }); }); });
    var A = R.concat(L); A.filter(function (o) { return te === 'b' || o.h === te; }).forEach(function (o) { (E[o.b] = E[o.b] || { b: o.b, ps: [] }).ps.push(o); });
    return Object.keys(E).map(Number).sort(function (a, b) { return a - b; }).map(function (b) { E[b].ex = A.filter(function (o) { return o.b <= b && o.b + o.len > b; }).map(function (o) { return o.m; }); return E[b]; });
  }
  // 表のとおりに待つ。音ごとに make で聞き分け、その拍の音がそろったら次へ。左手の和音は、低い音がマイクに入りにくいので、1つ聞こえて0.5秒たてばよい
  // のばす音は、弾いた後もその高さが鳴っているかを見続ける（on の g＝のばせた拍）。はなすと急に弱くなる。自然に消えていくのは、ゆっくり
  function go(E, bpm) {
    var i = 0, W = null, got = [], first = 0, on = [], beat = Math.max(0.6, Math.min(1, 60 / (bpm || 80))), pt = 0, ri = []; E.forEach(function (e, n) { e.ps.forEach(function (p) { if (p.h === 'r') ri.push([n, p]); }); });
    function mae(n) { return E.slice(Math.max(0, n - 2), n + 1).reduce(function (a, q) { return a.concat(q.ex); }, []); }   // この拍と、前の2つの拍で鳴っていてよい音
    var RM = make(ri.map(function (q) { return [q[1].m, q[1].len]; }), function (n) { return mae(ri[n][0]); });
    // この拍で待つ物：左手は和音ごと、右手は1音。右手が左手の倍音に重なる時は、ゆるい方（soft）でも聞く。使うのは、左手が本当に鳴っている時だけ（右手だけの時に、ちがう鍵盤で進まないように）
    function wait(t) {
      var e = E[i], L = e.ps.filter(function (p) { return p.h === 'l'; }), q = [];
      if (L.length) q.push({ ps: L, M: soft(L.map(function (p) { return p.m; }), mae(i)) });
      e.ps.forEach(function (p) { if (p.h === 'r') { var k = kasa(p.m, e.ex); q.push({ ps: [p], M: RM, S: k && soft([p.m], mae(i)), X: e.ex.filter(function (m) { return m !== p.m; }) }); } }); q.forEach(function (o) { if (o.M.wait) o.M.wait(t); if (o.S) o.S.wait(t); }); return q;
    }
    function hold(r, t) {
      on.forEach(function (h) {
        if (h.end) return; var v = h.ps.reduce(function (z, p) { return z + [1, 2, 3, 4].reduce(function (a, n) { return a + (Math.sqrt(r.at(n * hz(p.m))[0]) || 0); }, 0); }, 0), q; h.s.push([t, v]); while (h.s[0][0] < t - 0.35) h.s.shift(); q = h.s.filter(function (o) { return o[0] < t - 0.1; }).map(function (o) { return o[1]; });
        h.w = t - h.t > 0.3 && q.length && v < CUT * Math.max.apply(null, q) ? h.w + 1 : 0; h.g = Math.min(h.p.len, (t - h.t) / beat); if (h.w > 1) { h.g = Math.max(0, h.g - 0.15 / beat); h.end = 'up'; } if (h.g >= h.p.len * FULL) { h.g = h.p.len; h.end = 'full'; }
      });
    }
    return {
      get i() { return i; }, get on() { return on; }, get got() { return got.map(function (o) { return o.m; }); }, get beat() { return beat; },
      step: function (r, t) {
        hold(r, t); if (i >= E.length) return false; if (!W) W = wait(0); var n = got.length, e = E[i];
        W.forEach(function (o) { if (o.ok) return; var a = o.M.step(r, t), b = o.S && o.S.step(r, t); if (b) o.b = t; if (!a) { if (o.b && t - o.b > 0.4) { o.b = 0; o.S = soft([o.ps[0].m], mae(i)); }   // 片方の手だけ先に弾いた・ちがう鍵盤だった。弾き直しを聞けるよう、聞き分けを新しくする
          if (!o.b || t - o.b > 0.4 || !naru(r, o.X, o.ps[0].m)) return; RM.skip(t); } o.ok = 1; o.ps.forEach(function (p) { got.push(p); }); on.forEach(function (h) { if (h.p.h === o.ps[0].h && !h.end) h.end = 'next'; }); on.push({ p: o.ps[0], ps: o.ps, t: t - 0.12, g: 0, s: [], w: 0, end: '' }); on = on.slice(-4); });
        if (!n && got.length) first = t; if (W.some(function (o) { return !o.ok; })) return got.length > n ? 'part' : false;
        if (i) { var q = (first - pt) / (e.b - E[i - 1].b); if (q > 0.35 && q < 1.5) beat = (beat + q) / 2; } pt = first; i++; got = []; W = i < E.length ? wait(t + 0.15) : null; return 'next';
      }
    };
  }
  // ---- 鍵盤の対応表 ----（画面の鍵・五線・88鍵の図・聞き取りは、全部ここから。ほかの所で数えない。点検＝test/kyoku.js）
  var SH = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], LO = 21, HI = 108;   // 88鍵＝いちばん低いラ（A0）から、いちばん高いド（C8）まで
  function white(m) { return (Math.floor(m / 12) - 5) * 7 + SH[m % 12]; }   // まんなかのドを0として、白い鍵の何番目か
  function kuro(m) { return [1, 3, 6, 8, 10].indexOf(m % 12) >= 0; }
  g.Kyoku = { awase: awase, yubi: yubi, ev: ev, go: go, white: white, kuro: kuro, LO: LO, HI: HI, NAKA: 60, list: KYOKU, read: read, cut: cut, good: good, start: start, name: function (m) { return NAME[m % 12]; }, STEP: STEP, hz: hz, make: make };
})(typeof module !== 'undefined' ? module.exports : window);
