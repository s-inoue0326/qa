// ピアノのページ（モンタマ・ライブ！）の音の大きさ（本人 2026-12-31「ライブ 音うるさい」）。歌・声・曲・ライブの伴奏は、全部ここを通す。数を変える時も、ここだけ
// ・ふだんの大きさ：モンタマの曲（約 -33 LUFS）と耳で同じくらい。歌は元が大きい（約 -16 LUFS）ので、大きく下げる
// ・親のリモコンの「小さい」「とても小さい」「消す」と、設定の「音の大きさ」にも合わせる。割合は clock.js と同じ。鳴っているとちゅうで変わっても、0.5秒で合わせる
// ・iPad は <audio> の大きさを変えられないので、mp3 の中の大きさの数を書きかえてから渡す（music.js の quiet。data-m="quiet" で読むと、それだけ使える）
(function (g) {
  'use strict';
  var K = { uta: 0.14, koe: 0.3, live: 0.075, hajimari: 0.165, gemuchuu: 0.11, shita: 0.042 }, LOW = 0.7, TINY = 0.32, fs = [], last = null, el = null;
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  // いまの段。リモコンの合図がゲームにまだ入っていない時は、その合図。入った後は、ゲームが書いた kids_vol（ui.js の apply）
  function dan() { var r = null; try { r = JSON.parse(read('kids_rimo')); } catch (e) {} var o = r && /^(off|low|norm)$/.test(r.vol) ? r.vol === 'low' && r.vt ? 'tiny' : r.vol : ''; if (o && r.volAt && r.volAt !== r.volDone) return o; var v = read('kids_vol'); return /^(off|low|tiny|norm)$/.test(v) ? v : o || 'low'; }   // kids_vol がまだ無い（新しい版のゲームを1回も開いていない）時は、親が最後に送った段。それも無ければ、小さい方にしておく
  function wari() { return { off: 0, low: LOW, tiny: LOW * TINY, norm: 1 }[dan()]; }
  // file(中身, 種類)＝歌や声の1本。put(部品, file)＝部品に入れる（このあと play する）。大きさが変わったら入れ直して、続きから鳴らす
  function make(f) { var k = K[f.n] * (wari() || LOW * TINY); if (f.k === k) return f.u; if (f.u) setTimeout(URL.revokeObjectURL.bind(URL, f.u), 60000); var m = g.Bgm && g.Bgm.quiet ? g.Bgm.quiet(f.a.slice(0), k) : { n: 0 }; if (!m.n) console.warn('音の大きさを変えられない'); f.k = k; f.ok = !!m.n; return f.u = URL.createObjectURL(new Blob([m.n ? m.b : f.a], { type: 'audio/mpeg' })); }
  function put(A, f) { el = A; A.oto = f; A.src = make(f); A.muted = !wari() || !f.ok; }   // 書きかえられない形の mp3 は、元の大きい音になるので鳴らさない（Layer3・検査の数なしだけ使える。歌を差しかえる時は test/piano_oto.js で確かめる）
  function look() {
    var w = wari(); if (last === null) last = w; if (w === last) return; last = w; fs.forEach(function (f) { f(); }); var A = el, f = A && A.oto; if (!f || !A.src) return;
    var t = A.currentTime, on = !A.paused && !A.ended; if (A.ended) return; A.muted = !w || !f.ok; if (!w || f.k === K[f.n] * w) return; put(A, f); if (t) A.addEventListener('loadedmetadata', function () { A.currentTime = t; }, { once: true }); if (on) A.play().catch(function () {});
  }
  g.Oto = { K: K, dan: dan, wari: wari, v: function (n) { return Math.max(0.0001, K[n] * wari()); }, file: function (a, n) { return { a: a, n: n }; }, put: put, on: function (f) { fs.push(f); }, make: make, look: look, free: function (f) { if (f && f.u) { URL.revokeObjectURL(f.u); f.u = f.k = null; } } };   // free＝もう使わない歌の片付け
  setInterval(look, 500);
})(window);
