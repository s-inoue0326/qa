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
    if (!k || !/^[a-z][a-z0-9]{0,9}$/.test(k.id) || typeof k.name !== 'string' || !k.name || k.name.length > 14 || /[<>&"']/.test(k.name) || !num(k.bpm, 40, 160) || k.ts !== 3 && k.ts !== 4 || k.up !== 60 && k.up !== 72 || !Array.isArray(k.n) || k.n.length < 2 || k.n.length > 120 || !Array.isArray(k.part) || !k.part.length || k.part.length > 8 || !Array.isArray(k.l) || k.l.length > 160) return false;
    var at = 0, bar = k.n.every(function (n) { if (!Array.isArray(n) || !whole(n[0], k.up, k.up + 12) || [1, 3, 6, 8, 10].indexOf(n[0] % 12) >= 0 || !whole(n[1], 1, 4) || !whole(n[2] || 0, 0, 12)) return false; var y = at % k.ts + n[1] <= k.ts; at += n[1] + (n[2] || 0); return y; });   // 音が小節をまたがない・白い鍵盤だけ
    return bar && at % k.ts === 0 && k.part.every(function (q) { return Array.isArray(q) && typeof q[0] === 'string' && q[0].length < 12 && !/[<>&"']/.test(q[0]) && whole(q[1], 0, k.n.length) && whole(q[2], 0, k.n.length) && q[2] > q[1] && start(k, q[1]) % k.ts === 0 && start(k, q[2]) % k.ts === 0; }) && k.l.every(function (h) { return Array.isArray(h) && num(h[0], 0, at) && Array.isArray(h[1]) && h[1].length > 0 && h[1].length < 5 && h[1].every(function (m) { return whole(m, 36, 84); }) && num(h[2], 0.5, 8); });
  }
  function start(k, i) { return k.n.slice(0, i).reduce(function (a, n) { return a + n[1] + (n[2] || 0); }, 0); }   // i番目の音が、はじめから何拍目か
  function read(t) { try { var o = JSON.parse(t); return Array.isArray(o && o.list) ? o.list.slice(0, 12).filter(good) : []; } catch (e) { return []; } }
  // 曲の一部（part の i 番目。無ければ全部）を、弾く形にする
  function cut(k, i) { var q = k.part[i]; if (!q) q = ['', 0, k.n.length]; var a = start(k, q[1]), b = start(k, q[2]); return { id: k.id + '-' + (i < k.part.length ? i : 'z'), name: k.name, pn: q[0] || 'ぜんぶ', bpm: k.bpm, ts: k.ts, up: k.up, n: k.n.slice(q[1], q[2]).map(function (n) { return n.slice(); }), l: k.l.filter(function (h) { return h[0] >= a && h[0] < b; }).map(function (h) { return [h[0] - a, h[1], h[2]]; }) }; }
  var NAME = ['ド', 'ド♯', 'レ', 'レ♯', 'ミ', 'ファ', 'ファ♯', 'ソ', 'ソ♯', 'ラ', 'ラ♯', 'シ'];
  var UP = 2, AGAIN = 4, WI = 0.06, TP = 0.05, BACK = 0.7, SIDE = 5, JUMP = 1.3, NEAR = 0.1, GROW = 1.6, FLOOR = 0.0001, GAP = 0.12, STAY = 0.075, STEP = 0.04;   // 何倍に強くなったら弾いたとするか、合った後に待つ秒、高さが動かないのを見る秒、見る間隔（短く切った音も落とさないよう、おどりの時より細かく）
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // 次に弾く音だけを待つ。その高さの音が、急に強くなったら「弾いた」とする（鳴り続けている音や、前の音の倍音は、強くならない）。同じ音が続く時は、一度弱くなってからの立ち上がり（0.06秒の中。弦のうなりは、もっとゆっくり強くなる）を見る
  function make(notes) {
    var i = 0, past = [], side8 = [], from = -9, top = 0, up = -9, was = 0, c = null;
    function cent(a, b) { return Math.abs(1200 * Math.log2(a / b)); }
    // まわりの高さ5本の、まん中の強さ＝部屋の雑音の強さ。鳴り残りに雑音のゆれが重なった時、弾き直しと数えないため。1本だけだと、家電のうなりがその高さにある時に、弾いても進まない
    function side(r, f) { return [0.75, 0.81, 1.21, 1.28, 1.36].map(function (k) { return Math.max.apply(null, r.now(f * k)); }).sort(function (a, b) { return a - b; })[2]; }
    // となりの鍵盤（半音4つまで）が鳴っているか。0.04秒ぶんの強さには、となりの音がまざるので、押さえたまま となりを弾いた時に数えないため
    // ずっと同じ強さで鳴っている物（家電のうなり）は、鍵盤ではないので数えない＝この0.6秒で4倍より強くなった物だけ
    function near(r, f, t) { side8.push([t, [-4, -3, -2, -1, 1, 2, 3, 4].map(function (k) { return r.at(f * Math.pow(2, k / 12))[0]; })]); while (side8[0][0] < t - 0.6) side8.shift(); }
    // 弾いている音と同じくらい強い時は、まわりとの差が小さくても（15倍）となりの鍵盤と見る。半音2つちがいは、2つの山がまざって差が小さく出るため
    function next(r, f, e) { return [-4, -3, -2, -1, 1, 2, 3, 4].some(function (k, j) { var g = f * Math.pow(2, k / 12), a = r.at(g); return (a[1] > 30 && a[0] > e * NEAR || a[1] > 15 && a[0] > e * 0.3) && cent(a[2] || 1, g) < 40 && a[0] > 4 * Math.min.apply(null, side8.map(function (h) { return h[1][j]; })); }); }
    return {
      get i() { return i; },
      // r＝Kiku の返す物、t＝秒。返す物：合ったら true
      step: function (r, t) {
        if (i >= notes.length || t < from) return false;
        var f = hz(notes[i][0]), e = r.at(f), same = i && notes[i][0] === notes[i - 1][0], good = r.vol > FLOOR && e[1] > 30 && cent(e[2] || 1, f) < 50, d = r.at(f / 3), n = same ? r.now(f) : [e[0]], v = n[n.length - 1], low;
        if (f / 3 > 105 && d[1] > 30 && cent(d[2] || 1, f / 3) < 25 && d[0] > e[0] * 0.15) good = false;   // 低い鍵盤の3倍の音（低いドの中のソ）は、別の鍵盤
        n.forEach(function (a, k) { past.push([t - (n.length - 1 - k) * 0.01, a]); }); while (past[0][0] < t - (same ? 0.12 : 0.6)) past.shift();
        function least(w) { return Math.min.apply(null, past.map(function (p) { return p[0] < t - w ? 1 : p[1]; })); }
        low = least(9); if (same) top = Math.max(top * Math.pow(0.8, t - was), v); was = t;   // 強い音の後に弱く弾いても分かるよう、くらべる強さは少しずつ下げる
        var tonari = false; if (same) { near(r, f, t); if (next(r, f, e[0])) { tonari = true; c = null; up = -9; } }   // となりの鍵盤が鳴った時は、それまでの「強くなった」も取り消す
        if (c) {   // 急に強くなった後、高さが動かないかを見る（話し声は動く）
          if (!good || cent(e[2], c.f) > 9) c = null; else if (same && v > c.v * GROW) { c = null; up = -9; } else { if (t - c.t > STAY) { i++; past = []; side8 = []; top = Math.max.apply(null, r.now(f)); up = -9; c = null; from = t + GAP; return true; } return false; }
        }
        // 同じ音が続く時：0.06秒の中で急に強くなったか、0.12秒の中で前と同じくらいの強さまで戻った時だけ（弦のうなりは、もっとゆっくりで、前より弱い）。部屋の雑音のゆれは、となりの高さとくらべて外す
        if (past.length > 1 && (same ? (v > least(WI) * AGAIN && v > top * TP || v > low * UP && v > top * BACK) && Math.pow(Math.sqrt(v) - Math.sqrt(low), 2) > side(r, f) * SIDE && r.jump() > JUMP && !tonari : v > low * UP)) up = t;
        if (good && t - up < (same ? 0.3 : 0.01)) c = { f: e[2], t: t, v: v };
        return false;
      }
    };
  }
  g.Kyoku = { list: KYOKU, read: read, cut: cut, good: good, start: start, name: function (m) { return NAME[m % 12]; }, STEP: STEP, hz: hz, make: make };
})(typeof module !== 'undefined' ? module.exports : window);
