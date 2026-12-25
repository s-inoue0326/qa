// 音楽。曲はすべて自作で、音のファイルは使わず、その場で音を作って鳴らす（読み込みは この文だけ）。
// 曲の書き方：1小節＝「和音: 8分音符8つ」。- はのばす、. は休み。伴奏と低い音は、和音から自動で作る。
// Bgm.play('town') で曲を替える（同じ曲なら続ける）。Bgm.on＝あり・なし。ctx は clock.js の Sound と同じものを使う
(function (root) {
  'use strict';
  var SONG = {
    title: { bpm: 96, style: 'soft', bars: 'F: c5 - f5 - a5 - g5 f5|C: e5 - g5 - c5 - - .|Dm: d5 - f5 - a5 - - g5|Bb: f5 - d5 - bb4 - - .|F: a5 - c6 - a5 - f5 -|C: g5 - - - e5 - c5 -|Bb: d5 - f5 - bb5 - a5 g5|C: g5 - e5 - c5 - - .|Dm: a5 - - g5 f5 - d5 -|Am: e5 - - - c5 - a4 -|Bb: bb4 - d5 - f5 - - -|F: a5 - f5 - c5 - - .|Gm: bb5 - - a5 g5 - d5 -|C: g5 - - - e5 - c5 e5|F: f5 - a5 - c6 - a5 -|F: f5 - - - - - . .' },
    town: { bpm: 104, style: 'soft', drum: 'light', bars: 'C: e5 - g5 - e5 d5 c5 -|Am: c5 - e5 - a4 - c5 -|F: f5 - e5 d5 c5 - a4 -|G: b4 - d5 - g5 - - .|C: e5 - g5 - c6 - b5 a5|Em: g5 - e5 - b4 - e5 -|F: a5 - g5 f5 a5 - c6 -|G: b5 - - - g5 - - .|F: a5 - - g5 f5 - a5 -|G: g5 - - f5 d5 - g5 -|Em: g5 - - f#5 e5 - b4 -|Am: c5 - - - e5 - - .|Dm: d5 - f5 - a5 - f5 -|G: g5 - f5 - d5 - b4 -|C: c5 - e5 g5 c6 - g5 -|C: e5 - c5 - - - . .' },
    field: { bpm: 126, style: 'march', drum: 'march', bars: 'G: g4 . g4 b4 d5 - - b4|D: a4 - d5 - f#5 - - e5|Em: g5 - f#5 e5 b4 - - e5|C: e5 - d5 c5 g4 - c5 -|G: d5 . d5 e5 g5 - - e5|D: f#5 - e5 d5 a5 - - -|C: g5 - e5 - c5 - e5 g5|D: a5 - - - f#5 - d5 -|Em: b5 - - a5 g5 - e5 -|Bm: f#5 - - e5 d5 - b4 -|C: e5 - g5 - c6 - b5 a5|G: b5 - - - g5 - d5 -|Am: c6 - b5 a5 e5 - a5 -|D: a5 - g5 f#5 d5 - f#5 -|G: g5 - d5 b4 g4 - b4 d5|D: f#5 - a5 - d5 - - .' },
    battle: { bpm: 150, style: 'drive', drum: 'rock', bars: 'Am: a4 . a4 c5 e5 - d5 c5|Am: e5 - a5 - g5 e5 c5 -|F: f5 - f5 e5 c5 - a4 c5|G: d5 - b4 d5 g5 - - .|Am: a5 . a5 g5 e5 - c5 e5|Am: a5 - c6 - b5 a5 e5 -|F: c6 - a5 f5 a5 - c6 -|E: b5 - g#5 - e5 - g#5 b5|Dm: a5 - f5 - d5 - f5 a5|Am: c6 - a5 - e5 - a5 -|Bb: d6 - bb5 - f5 - bb5 d6|E: b5 - - - g#5 - e5 -|F: c5 f5 a5 c6 a5 f5 c5 a4|G: b4 d5 g5 b5 g5 d5 b4 g4|Am: a4 c5 e5 a5 c6 - b5 -|E: g#5 - b5 - e5 - - .' },
    boss: { bpm: 162, style: 'drive', drum: 'rock', bars: 'Dm: d4 . d4 d4 f4 . d4 .|Dm: a4 . g#4 a4 d5 - - .|Bb: bb4 - a4 bb4 d5 - f5 -|C: e5 - c5 - g4 - c5 e5|Dm: f5 . f5 e5 d5 - a4 -|Gm: bb4 - d5 - g5 - - f5|A: e5 - c#5 - a4 - c#5 e5|A: a5 - - - g5 - e5 -|Dm: f5 - d5 f5 a5 - - g5|C: g5 - e5 - c5 - e5 g5|Bb: f5 - d5 - bb4 - d5 f5|A: e5 - c#5 e5 a5 - - -|Gm: bb5 - a5 g5 d5 - g5 -|Dm: a5 - f5 - d5 - f5 a5|Eb: g5 - eb5 - bb4 - eb5 g5|A: a5 - g5 - e5 - c#5 -' },
    cave: { bpm: 84, style: 'cave', bars: 'Em: e5 - - - b4 - - -|Em: g5 - f#5 - e5 - - .|C: c5 - - - e5 - g5 -|B: f#5 - - - d#5 - - .|Em: b4 - e5 - g5 - - -|Am: a5 - - g5 e5 - c5 -|F: c5 - - - f5 - a5 -|B: f#5 - d#5 - b4 - - .|Am: e5 - - - c5 - a4 -|Em: b4 - - - g4 - . .|Am: c5 - e5 - a5 - - -|Em: g5 - - - e5 - . .|C: e5 - - - g5 - - -|G: d5 - - - b4 - - -|B: d#5 - - - f#5 - b5 -|B: b5 - - - f#5 - - .' },
    win: { bpm: 132, style: 'march', drum: 'light', bars: 'C: c5 e5 g5 - e5 g5 c6 -|F: a5 - c6 a5 f5 - a5 -|G: g5 - b5 g5 d5 - g5 -|C: e5 g5 c6 - g5 - - .|Am: a5 - e5 a5 c6 - b5 a5|F: a5 - f5 a5 c6 - a5 -|G: b5 - g5 b5 d6 - b5 -|C: c6 - g5 - e5 - - .' }
  };
  var N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, SEM = { c: 0, 'c#': 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, bb: 10, b: 11 };
  function midi(t) { var m = /^([a-g])([#b]?)(\d)$/.exec(t); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function chord(c) { var m = /^([A-G][#b]?)(m?)$/.exec(c); return { r: SEM[m[1].toLowerCase()], t: [0, m[2] ? 3 : 4, 7] }; }
  // 曲 → 音の一覧 [拍（8分音符の番号）, 長さ, 種類, 高さ, 強さ]
  function compile(S) {
    var out = [], bars = S.bars.split('|');
    bars.forEach(function (b, i) {
      var p = b.split(': '), c = chord(p[0]), n = p[1].split(' '), o = i * 8, j, k;
      for (j = 0; j < 8; j++) if (n[j] !== '-' && n[j] !== '.') { for (k = 1; n[j + k] === '-'; k++); out.push([o + j, k, 'lead', midi(n[j]), 1]); }
      var lo = 36 + (c.r > 7 ? c.r - 12 : c.r), mid = 60 + (c.r > 4 ? c.r - 12 : c.r), T = c.t;
      if (S.style === 'soft') { [[0, 0], [4, 7]].forEach(function (x) { out.push([o + x[0], 3.5, 'bass', lo + x[1], 0.9]); }); [0, 1, 2, 1, 0, 1, 2, 1].forEach(function (x, q) { out.push([o + q, 1, 'pluck', mid + T[x], 0.8]); }); }
      else if (S.style === 'march') { [0, 7, 0, 7].forEach(function (x, q) { out.push([o + q * 2, 1.4, 'bass', lo + x, 1]); }); [1, 3, 5, 7].forEach(function (q) { T.forEach(function (x) { out.push([o + q, 0.6, 'pluck', mid + x, 0.5]); }); }); }
      else if (S.style === 'drive') { for (j = 0; j < 8; j++) out.push([o + j, 0.8, 'bass', lo + (j % 4 === 3 ? 12 : 0), 1]); [0, 1, 2, 1, 0, 1, 2, 1].forEach(function (x, q) { out.push([o + q, 0.7, 'pluck', mid + T[x], 0.6]); }); }
      else { out.push([o, 7.5, 'bass', lo, 0.9]); [0, 2, 1, 2].forEach(function (x, q) { out.push([o + q * 2 + 1, 2.2, 'drip', mid + 12 + T[x], 0.6]); }); }
      if (S.drum === 'light') [2, 6].forEach(function (q) { out.push([o + q, 1, 'hat', 0, 0.6]); });
      if (S.drum === 'march') { [0, 4].forEach(function (q) { out.push([o + q, 1, 'kick', 0, 0.8]); }); [2, 6, 7].forEach(function (q) { out.push([o + q, 1, 'snare', 0, q === 7 ? 0.35 : 0.7]); }); }
      if (S.drum === 'rock') { [0, 3, 4].forEach(function (q) { out.push([o + q, 1, 'kick', 0, 1]); }); [2, 6].forEach(function (q) { out.push([o + q, 1, 'snare', 0, 1]); }); for (j = 0; j < 8; j++) out.push([o + j, 1, 'hat', 0, 0.5]); }
    });
    return { L: out.sort(function (a, b) { return a[0] - b[0]; }), len: bars.length * 8, step: 30 / S.bpm };
  }
  var noiseBuf = null;
  function noise(G) { if (!noiseBuf || noiseBuf.sampleRate !== G.sampleRate) { noiseBuf = G.createBuffer(1, G.sampleRate * 0.3, G.sampleRate); var x = noiseBuf.getChannelData(0), v = 1; for (var i = 0; i < x.length; i++) { v = (v * 16807) % 2147483647; x[i] = v / 1073741823.5 - 1; } } return noiseBuf; }
  function env(g, t, d, v, at, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, Math.max(t + at, t + d - rel)); g.gain.linearRampToValueAtTime(0.0001, t + d); }
  function voice(G, out, t, d, e) {
    var g = G.createGain(), k = e[2], o; g.connect(out);
    if (k === 'hat' || k === 'snare') { o = G.createBufferSource(); o.buffer = noise(G); var f = G.createBiquadFilter(); f.type = k === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = k === 'hat' ? 7000 : 1900; o.connect(f); f.connect(g); d = k === 'hat' ? 0.04 : 0.13; g.gain.setValueAtTime(e[4] * (k === 'hat' ? 0.1 : 0.26), t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); }
    else if (k === 'kick') { o = G.createOscillator(); d = 0.16; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); o.connect(g); g.gain.setValueAtTime(e[4] * 0.42, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); }
    else { o = G.createOscillator(); o.frequency.value = hz(e[3]); o.connect(g);
      if (k === 'lead') { o.type = 'square'; env(g, t, d * 0.94, 0.105, 0.012, Math.min(0.09, d * 0.4)); }
      else if (k === 'bass') { o.type = 'triangle'; env(g, t, d * 0.95, 0.27 * e[4], 0.008, 0.05); }
      else { o.type = k === 'drip' ? 'sine' : 'triangle'; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((k === 'drip' ? 0.13 : 0.12) * e[4], t + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(0.12, d)); d = Math.max(0.12, d); } }
    o.start(t); o.stop(t + d + 0.02); o.onended = function () { g.disconnect(); };
  }
  // まとめ役：曲の音を丸くするフィルター。洞くつだけ、こだまを付ける
  function chain(G, name, dest) { var g = G.createGain(), f = G.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = name === 'cave' ? 1700 : 3400; g.connect(f); f.connect(dest); if (name === 'cave') { var d = G.createDelay(1), b = G.createGain(); d.delayTime.value = 0.36; b.gain.value = 0.38; f.connect(d); d.connect(b); b.connect(d); b.connect(dest); } return g; }
  var P = {}, cur = null, want = null, low = false, VOL = 0.55;
  function vol() { return VOL * (low ? 0.25 : 1); }
  function start(name) {
    var G = root.Sound.ctx(); if (!G || G.state !== 'running') return; stop(0.25); var c = P[name] || (P[name] = compile(SONG[name])), m = G.createGain(); m.gain.setValueAtTime(0.0001, G.currentTime); m.gain.linearRampToValueAtTime(vol(), G.currentTime + 0.25); m.connect(G.destination);
    cur = { name: name, c: c, m: m, in: chain(G, name, m), t0: G.currentTime + 0.12, i: 0, loop: 0 };
  }
  function stop(sec) { if (!cur) return; var G = root.Sound.ctx(), m = cur.m, t = G.currentTime; cur = null; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(Math.max(0.0001, m.gain.value), t); m.gain.linearRampToValueAtTime(0.0001, t + sec); setTimeout(function () { m.disconnect(); }, sec * 1000 + 900); }
  function tick() {
    var G = root.Sound.ctx(); if (!B.on || !want) { if (cur) stop(0.15); return; } if (!G || G.state !== 'running') return; if (!cur || cur.name !== want) start(want); if (!cur) return;
    var c = cur.c, e, t; if (G.currentTime - (cur.t0 + (cur.loop * c.len + (c.L[cur.i] || c.L[0])[0]) * c.step) > 0.5) { cur.t0 = G.currentTime + 0.1; cur.loop = 0; cur.i = 0; }   // 長く止まっていたら、頭から
    for (;;) { e = c.L[cur.i]; t = cur.t0 + (cur.loop * c.len + e[0]) * c.step; if (t > G.currentTime + 0.45) break; voice(G, cur.in, Math.max(t, G.currentTime), e[1] * c.step, e); if (++cur.i >= c.L.length) { cur.i = 0; cur.loop++; } }
  }
  var B = root.Bgm = { on: true, SONG: SONG, compile: compile, chord: chord, now: function () { return cur && cur.name; }, want: function () { return want; },
    play: function (n) { if (want === n) return; want = n; tick(); }, refresh: tick,
    hush: function (v) { low = v; if (!cur) return; var t = root.Sound.ctx().currentTime, g = cur.m.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(vol(), t + 0.25); },   // とめている間や、問題を考える場面では小さくする
    render: function (G, name) { var c = compile(SONG[name]), m = G.createGain(), h; m.gain.value = VOL; m.connect(G.destination); h = chain(G, name, m); c.L.forEach(function (e) { voice(G, h, e[0] * c.step, e[1] * c.step, e); }); return c.len * c.step; } };   // 点検用：1周をまとめて音にする
  if (root.setInterval && root.document) { setInterval(tick, 120); document.addEventListener('visibilitychange', function () { var G = root.Sound.ctx(); if (!G) return; if (document.hidden) G.suspend(); else G.resume(); }); }
})(typeof window === 'undefined' ? globalThis : window);
