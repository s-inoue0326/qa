// 音楽を鳴らす部品。boss・field・rock・mini2 は Gemini のアプリで作った曲。ほかは Claude が作り、楽器の音源（MuseScore_General SoundFont、MIT・一部CC0/PD）で鳴らした物
// Bgm.play('town') で曲を替える（同じ曲なら続ける）。Bgm.on＝あり・なし。ctx は clock.js の Sound と同じものを使う
(function (root) {
  'use strict';
  // くり返す所 [はじめ, おわり]（秒）。曲といっしょに渡される数を貼る
  var LOOP = {"field":[2.28549, 57.15224],"town":[2.30769,57.69231],"title":[2.0339,50.84746],"cave":[2.60868,49.56522],"battle":[1.71429,56.57143],"boss":[16.06,54.46],"win":[1.81819,30.90909],"race":[1.41177,46.58823],
    "rock": [2.30769, 39.23113], "castle": [2.35295, 58.82354], "shop": [2.06896, 51.72413], "build": [2.18181, 54.54544], "study": [3.15789, 53.68422], "storm": [3.63637, 47.27274], "evolve": [2.14286, 36.42857], "lose": [3.15789, 53.68422], "mini": [1.6, 40.0], "mini2": [1.96769, 33.44304], "puzzle": [2.30769, 39.23077]}, SAME = { race2: ['race', 1.12] };
  // SAME：同じ曲を速さだけ変えて使う（レースの最後の1周）
  // KEEP：歩く間の曲。戦いやお店から戻ったら、頭からでなく 止めた所の続きから鳴らす（短い間に何度も同じ出だしを聞かせない）
  var KEEP = { field: 1, town: 1, rock: 1, castle: 1, cave: 1 }, at = {};
  var P = {}, used = [], cur = null, want = null, low = false, talk = false, VOL = 0.6, SRC = (root.document && document.currentScript || {}).src || '', DIR = (/^(.*\/)js\/music\.js/.exec(SRC) || ['', ''])[1] + 'bgm/', VER = (/\?v=\d+/.exec(SRC) || [''])[0];
  function vol() { return VOL * (low || talk ? (B.small ? 0.6 : 0.4) : 1) * (B.small ? root.Sound.LOW : 1); }   // 問題や読み上げの間は小さく。全体の音量（clock.js の ALL）を下げた分、ここでは下げすぎない（聞こえなくなるため）
  // 曲を読みこむ。だめなら 音楽なしで続け、つぎに呼ばれたときに もう一度ためす
  function get(n) { var G = root.Sound.ctx(); if (!P[n]) P[n] = fetch(DIR + n + '.mp3' + VER).then(function (r) { if (!r.ok) throw new Error('bgm ' + r.status); return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, ng) { G.decodeAudioData(a, ok, ng); }); }).catch(function (e) { console.error(e); setTimeout(function () { delete P[n]; }, 5000); return null; });
    used = used.filter(function (x) { return x !== n; }).concat(n); while (used.length > 2) delete P[used.shift()]; return P[n]; }   // 開いた曲は1つ15MBほど。古いiPadのために、最近の2曲だけ持つ
  function start(name) {
    var G = root.Sound.ctx(); stop(0.3); var me = cur = { name: name, at: Date.now() }, x = SAME[name] || [name, 1]; get(x[0]).then(function (b) {
      if (cur !== me) return; G = root.Sound.ctx(); if (!b || !G) { cur = null; return; } var m = G.createGain(), s = G.createBufferSource(), t = G.currentTime; s.buffer = b; s.loop = true; s.playbackRate.value = x[1]; s.loopStart = LOOP[x[0]][0]; s.loopEnd = LOOP[x[0]][1]; m.gain.setValueAtTime(0.0001, t); m.gain.linearRampToValueAtTime(vol(), t + 0.12); s.connect(m); m.connect(G.destination); var p = KEEP[name] && at[name] || 0; s.start(t, p); me.G = G; me.m = m; me.s = s; me.t = t; me.p = p;
    });
  }
  function place(c, t) { var l = LOOP[c.name], p = c.p + t - c.t; return p < l[1] ? p : l[0] + (p - l[0]) % (l[1] - l[0]); }   // いま曲のどこか（秒）
  function stop(sec) { var c = cur; cur = null; if (!c || !c.m) return; var t = root.Sound.ctx().currentTime; if (KEEP[c.name]) at[c.name] = place(c, t); c.m.gain.cancelScheduledValues(t); c.m.gain.setValueAtTime(Math.max(0.0001, c.m.gain.value), t); c.m.gain.linearRampToValueAtTime(0.0001, t + sec); c.s.stop(t + sec + 0.05); c.s.onended = function () { c.m.disconnect(); }; }
  function tick() { var G = root.Sound.ctx(); if (!B.on || !want) { if (cur) stop(0.15); return; } if (!G || G.state !== 'running') return; if (cur && !cur.m && Date.now() - cur.at > 15000) { delete P[(SAME[cur.name] || [cur.name])[0]]; cur = null; } if (!cur || cur.name !== want) start(want); }   // 曲を開く途中で止まったら、もう一度
  var B = root.Bgm = { on: true, small: false, LOOP: LOOP, now: function () { return cur && cur.m ? cur.name : null; }, want: function () { return want; },
    play: function (n) { if (want === n) return; want = n; tick(); }, refresh: tick,
    renew: function () { var c = cur; cur = null; if (c && c.m) { if (KEEP[c.name]) try { at[c.name] = place(c, c.G.currentTime); } catch (e) {} try { c.s.stop(); c.m.disconnect(); } catch (e) {} } },   // 音の口が替わる（clock.js の S.renew）。つぎの tick で鳴らし直す
    hush: function (v) { var o = low; low = v; B.level(); return o; }, talk: function (v) { talk = v; B.level(); },   // talk＝読み上げの間だけ小さく（yomi.js）
    level: function () { if (!cur || !cur.m) return; var t = root.Sound.ctx().currentTime, g = cur.m.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(vol(), t + 0.25); } };   // とめている間や、問題を考える場面では小さくする
  if (root.setInterval && root.document) setInterval(tick, 200);   // 画面を離れた時・もどった時は clock.js
})(typeof window === 'undefined' ? globalThis : window);
