// 音楽を鳴らす部品。曲はすべて自作。battle は楽器の音源（MuseScore_General SoundFont、MIT・一部CC0/PD）で作った物、ほかは test/bgm/song.js と make.js で作った物
// Bgm.play('town') で曲を替える（同じ曲なら続ける）。Bgm.on＝あり・なし。ctx は clock.js の Sound と同じものを使う
(function (root) {
  'use strict';
  // くり返す所 [はじめ, おわり]（秒）。make.js が出した数を貼る
  var LOOP = {"field":[1.7391,29.5652],"town":[2.4,40.8],"title":[2.1429,36.4286],"cave":[2.6087,44.3478],"battle":[1.71429,56.57143],"boss":[1.3636,23.1818],"win":[1.7143,22.2857],"race":[1.4286,24.2857]}, SAME = { race2: ['race', 1.12] };
  // SAME：同じ曲を速さだけ変えて使う（レースの最後の1周）
  var P = {}, used = [], cur = null, want = null, low = false, VOL = 0.6, SRC = (root.document && document.currentScript || {}).src || '', DIR = (/^(.*\/)js\/music\.js/.exec(SRC) || ['', ''])[1] + 'bgm/', VER = (/\?v=\d+/.exec(SRC) || [''])[0];
  function vol() { return VOL * (low ? 0.25 : 1); }
  // 曲を読みこむ。だめなら 音楽なしで続け、つぎに呼ばれたときに もう一度ためす
  function get(n) { var G = root.Sound.ctx(); if (!P[n]) P[n] = fetch(DIR + n + '.mp3' + VER).then(function (r) { if (!r.ok) throw new Error('bgm ' + r.status); return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, ng) { G.decodeAudioData(a, ok, ng); }); }).catch(function (e) { console.error(e); setTimeout(function () { delete P[n]; }, 5000); return null; });
    used = used.filter(function (x) { return x !== n; }).concat(n); while (used.length > 2) delete P[used.shift()]; return P[n]; }   // 開いた曲は1つ15MBほど。古いiPadのために、最近の2曲だけ持つ
  function start(name) {
    var G = root.Sound.ctx(); stop(0.3); var me = cur = { name: name }, x = SAME[name] || [name, 1]; get(x[0]).then(function (b) {
      if (cur !== me) return; if (!b) { cur = null; return; } var m = G.createGain(), s = G.createBufferSource(), t = G.currentTime; s.buffer = b; s.loop = true; s.playbackRate.value = x[1]; s.loopStart = LOOP[x[0]][0]; s.loopEnd = LOOP[x[0]][1]; m.gain.setValueAtTime(0.0001, t); m.gain.linearRampToValueAtTime(vol(), t + 0.12); s.connect(m); m.connect(G.destination); s.start(t); me.m = m; me.s = s;
    });
  }
  function stop(sec) { var c = cur; cur = null; if (!c || !c.m) return; var t = root.Sound.ctx().currentTime; c.m.gain.cancelScheduledValues(t); c.m.gain.setValueAtTime(Math.max(0.0001, c.m.gain.value), t); c.m.gain.linearRampToValueAtTime(0.0001, t + sec); c.s.stop(t + sec + 0.05); c.s.onended = function () { c.m.disconnect(); }; }
  function tick() { var G = root.Sound.ctx(); if (!B.on || !want) { if (cur) stop(0.15); return; } if (!G || G.state !== 'running') return; if (!cur || cur.name !== want) start(want); }
  var B = root.Bgm = { on: true, LOOP: LOOP, now: function () { return cur && cur.m ? cur.name : null; }, want: function () { return want; },
    play: function (n) { if (want === n) return; want = n; tick(); }, refresh: tick,
    hush: function (v) { low = v; if (!cur || !cur.m) return; var t = root.Sound.ctx().currentTime, g = cur.m.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(vol(), t + 0.25); } };   // とめている間や、問題を考える場面では小さくする
  if (root.setInterval && root.document) { setInterval(tick, 200); document.addEventListener('visibilitychange', function () { var G = root.Sound.ctx(); if (!G) return; if (document.hidden) G.suspend(); else G.resume(); }); }
})(typeof window === 'undefined' ? globalThis : window);
