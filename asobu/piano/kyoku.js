// 音符が待つ練習の、曲と「合っているか」の見分け（画面・マイクには触らない）
// 曲は、著作権の切れた物か自作だけ。教本の曲は、公開の場所なのでここに書かない
(function (g) {
  'use strict';
  // n＝[高さ（ド=60）, 長さ（拍）]、c＝小節ごとの伴奏の和音
  var KYOKU = [{ id: 'kira', name: 'きらきらぼし', bpm: 96, n: [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2]], c: [[48, 55, 64], [53, 60, 65, 48, 55, 64]] }];
  var NAME = ['ド', 'ド♯', 'レ', 'レ♯', 'ミ', 'ファ', 'ファ♯', 'ソ', 'ソ♯', 'ラ', 'ラ♯', 'シ'];
  var UP = 2, GAP = 0.12, STAY = 0.075, STEP = 0.04;   // 何倍に強くなったら弾いたとするか、合った後に待つ秒、高さが動かないのを見る秒、見る間隔（短く切った音も落とさないよう、おどりの時より細かく）
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // 次に弾く音だけを待つ。その高さの音が、急に強くなったら「弾いた」とする（鳴り続けている音や、前の音の倍音は、強くならない）
  function make(notes) {
    var i = 0, past = [], from = -9, top = 0, was = 0, c = null;
    function cent(a, b) { return Math.abs(1200 * Math.log2(a / b)); }
    return {
      get i() { return i; },
      // r＝Kiku の返す物、t＝秒。返す物：合ったら true
      step: function (r, t) {
        if (i >= notes.length || t < from) return false;
        var f = hz(notes[i][0]), e = r.at(f), same = i && notes[i][0] === notes[i - 1][0], good = r.loud && e[1] > 30 && cent(e[2] || 1, f) < 50, d = r.at(f / 3), low, quiet; past.push([t, e[0], r.vol]); while (past[0][0] < t - 0.6) past.shift(); if (same) top = Math.max(top * Math.pow(0.5, t - was), e[0]); was = t;   // 強い音の後に弱く弾いても分かるよう、くらべる強さは1秒で半分にする
        if (f / 3 > 105 && d[1] > 30 && cent(d[2] || 1, f / 3) < 25 && d[0] > e[0] * 0.15) good = false;   // 低い鍵盤の3倍の音（低いドの中のソ）は、別の鍵盤
        if (c) {   // 急に強くなった後、高さが動かないかを見る（話し声は動く）
          if (!good || cent(e[2], c.f) > 9) c = null; else { c.f = e[2]; if (t - c.t > STAY) { i++; past = []; top = e[0]; c = null; from = t + GAP; return true; } return false; }
        }
        low = Math.min.apply(null, past.map(function (p) { return p[1]; })); quiet = Math.min.apply(null, past.map(function (p) { return p[2]; }));
        if (past.length > 1 && good && e[0] > low * UP && r.vol > quiet * 1.1 && !(same && e[0] < top * 0.08)) c = { f: e[2], t: t };   // 同じ音が続く時は、消えていく途中のゆれ（弦のうなり）を、弾き直しと数えない
        return false;
      }
    };
  }
  g.Kyoku = { list: KYOKU, name: function (m) { return NAME[m % 12]; }, STEP: STEP, hz: hz, make: make };
})(typeof module !== 'undefined' ? module.exports : window);
