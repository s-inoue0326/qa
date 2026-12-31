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
  // ---- 別の鳴らし方（口が起きない時だけ） ----
  // clock.js の口（AudioContext）が何回作り直しても起きない iPad のために、動画と同じ仕組み（Audio の部品）で曲だけ鳴らす。効果音は鳴らない
  // iPad では、この部品の音量を変えられない（いつも最大）。大きな音にしないため、mp3 の中の「音の大きさ」の数（global_gain、1つで約1.5dB）を、鳴らす前に書きかえる
  var E = null, eKey = '', eName = null, eBad = 0;
  function quiet(a, k) {                         // a＝mp3（Layer3。MPEG1＝曲、MPEG2＝録音した声）、k＝大きさ（1でそのまま）。書きかえた数を返す。1つでも知らない形のかたまりがあれば0（そこだけ元の大きな音で鳴るため、鳴らさない）
    var b = new Uint8Array(a), d = Math.round(4 * Math.log2(k)), i = 0, n = 0, BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    if (b[0] === 73 && b[1] === 68 && b[2] === 51) i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]);
    while (i + 40 < b.length) {
      var m2 = b[i + 1] === 0xf3, br = (m2 ? BR2 : BR)[b[i + 2] >> 4], sr = SR[b[i + 2] >> 2 & 3] / (m2 ? 2 : 1); if (b[i] !== 255 || b[i + 1] !== 0xfb && !m2 || !br || !sr) { if (b.length - i > 600) n = 0; break; }   // 0xfb＝MPEG1、0xf3＝MPEG2。どちらも Layer3・検査の数なし
      var one = b[i + 3] >> 6 === 3, c = one ? 1 : 2, p0 = m2 ? (one ? 9 : 10) : one ? 18 : 20, len = m2 ? 63 : 59;
      for (var g = 0; g < (m2 ? 1 : 2) * c; g++) { var p = (i + 4) * 8 + p0 + g * len + 21, q = p >> 3, s = 8 - (p & 7), w = b[q] << 8 | b[q + 1], v = w >> s & 255; if (v) { v = Math.max(1, Math.min(255, v + d)); w = w & ~(255 << s) | v << s; b[q] = w >> 8; b[q + 1] = w & 255; n++; } }
      i += Math.floor((m2 ? 72000 : 144000) * br / sr) + (b[i + 2] >> 1 & 1);
    }
    return { b: b, n: n };
  }
  if (root.document && document.currentScript && document.currentScript.dataset.m === 'quiet') { root.Bgm = { quiet: quiet }; return; }   // ピアノのページ：大きさを書きかえる所だけ使う（曲は鳴らさない）
  function elGo() { if (!B.on || !want || !root.Sound.stuck()) return; if (E && E.src && E.paused && eName) { var p = E.play(); if (p && p.catch) p.catch(function () {}); } }   // さわる前は断られる。つぎにさわった時（touch）に、もう一度
  function elStop() { if (E && !E.paused) E.pause(); }
  function elTick() {
    var x = SAME[want] || [want, 1], k = vol() * root.Sound.all(), key = want + '/' + k.toFixed(3); if (Date.now() < eBad) return;
    if (!E) { E = new Audio(); E.preload = 'auto'; E.addEventListener('loadedmetadata', function () { if (E.on) E.currentTime = E.on; E.on = 0; }); E.addEventListener('ended', function () { E.currentTime = LOOP[E.n] ? LOOP[E.n][0] : 0; elGo(); }); }
    if (key !== eKey) {
      var on = eName === want ? E.currentTime : 0; eKey = key; if (eName !== want) { elStop(); eName = null; }   // 大きさだけが変わった時は、今の所から続ける
      return void fetch(DIR + x[0] + '.mp3' + VER).then(function (r) { if (!r.ok) throw new Error('bgm ' + r.status); return r.arrayBuffer(); }).then(function (a) {
        if (key !== eKey) return; var m = quiet(a, k); if (!m.n) throw new Error('bgm の大きさを変えられない'); if (E.old) URL.revokeObjectURL(E.old);   // 小さくできない曲は、大きな音になるので鳴らさない
        if (eName) on = E.currentTime; E.old = E.src = URL.createObjectURL(new Blob([m.b], { type: 'audio/mpeg' })); E.n = x[0]; eName = want; E.on = on; E.defaultPlaybackRate = E.playbackRate = x[1]; elTick();
      }).catch(function (e) { console.error(e); if (key === eKey) { eKey = ''; eBad = Date.now() + 5000; } });
    }
    if (!eName) return; var l = LOOP[x[0]]; if (E.currentTime >= l[1]) E.currentTime -= l[1] - l[0]; elGo();
  }
  function tick() { var G = root.Sound.ctx(); if (B.on && want && root.Sound.stuck && root.Sound.stuck()) return elTick(); if (E) { elStop(); if (eKey) { eKey = ''; eName = null; } } if (!B.on || !want) { if (cur) stop(0.15); return; } if (!G || G.state !== 'running') return; if (cur && !cur.m && Date.now() - cur.at > 15000) { delete P[(SAME[cur.name] || [cur.name])[0]]; cur = null; } if (!cur || cur.name !== want) start(want); }   // 曲を開く途中で止まったら、もう一度
  var B = root.Bgm = { on: true, small: false, LOOP: LOOP, now: function () { return cur && cur.m ? cur.name : B.el() ? eName : null; }, el: function () { return !!(E && !E.paused && eName); }, sleep: elStop, quiet: quiet,
    touch: function () { if (B.on && want && root.Sound.stuck()) elGo(); }, want: function () { return want; },
    play: function (n) { if (want === n) return; want = n; tick(); }, refresh: tick,
    renew: function () { var c = cur; cur = null; if (c && c.m) { if (KEEP[c.name]) try { at[c.name] = place(c, c.G.currentTime); } catch (e) {} try { c.s.stop(); c.m.disconnect(); } catch (e) {} } },   // 音の口が替わる（clock.js の S.renew）。つぎの tick で鳴らし直す
    hush: function (v) { var o = low; low = v; B.level(); return o; }, talk: function (v) { talk = v; B.level(); },   // talk＝読み上げの間だけ小さく（yomi.js）
    level: function () { if (!cur || !cur.m) return; var t = root.Sound.ctx().currentTime, g = cur.m.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(vol(), t + 0.25); } };   // とめている間や、問題を考える場面では小さくする
  if (root.setInterval && root.document) setInterval(tick, 200);   // 画面を離れた時・もどった時は clock.js
})(typeof window === 'undefined' ? globalThis : window);
