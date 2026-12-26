// 作曲のデータと音作り（すべて自作）。ページでは読まない。make.js が これで bgm/*.mp3 を作り、js/music.js が それを鳴らす
// 曲の書き方：1小節＝「和音: 音符8つ（16こ書くと16分音符）」。- はのばす、. は休み。伴奏・低い音・太鼓は、和音と style から自動で作る。h は 下のハモりを付けはじめる小節
(function (root) {
  'use strict';
  var SONG = {
    title: { bpm: 112, style: 'epic', h: 8, bars: 'Dm: a4 - d5 - e5 - f5 -|Bb: f5 - - e5 d5 - - -|F: c5 - f5 - g5 - a5 -|C: g5 - - - e5 - - -|Dm: a5 - - g5 f5 - e5 d5|Bb: bb5 - - a5 f5 - d5 -|Gm: d5 - g5 - bb5 - a5 g5|A: a5 - - - c#6 - - -|Bb: d6 - - c6 bb5 - a5 -|C: c6 - - bb5 g5 - e5 -|Am: c6 - - a5 e5 - a5 -|Dm: d6 - - - a5 - f5 -|Gm: bb5 - - a5 g5 - d5 -|C: c6 - - bb5 c6 - e6 -|F: f6 - - - c6 - a5 -|A: a5 - - - - - . .' },
    town: { bpm: 100, style: 'groove', h: 99, bars: 'FM7: a5 - - g5 - e5 c5 -|G7: b4 - d5 - f5 - e5 d5|Em7: e5 - - g5 - - d5 -|Am7: c5 - - - e5 - - .|Dm7: f5 - - a5 - g5 f5 -|G7: g5 - - f5 d5 - b4 -|CM7: e5 - - - g5 - b5 -|C7: bb5 - g5 - e5 - c5 -|FM7: a5 - c6 - - a5 g5 -|G7: b5 - - a5 g5 - d5 -|Em7: g5 - - b5 - - g5 -|Am7: e5 - - c5 e5 - a5 -|Dm7: a5 - - f5 d5 - f5 -|G7: g5 - a5 b5 - - g5 -|CM7: c6 - - - g5 - e5 -|CM7: c5 - - - - - . .' },
    field: { bpm: 138, style: 'epic', h: 8, bars: 'D: d5 - - a4 d5 - e5 f#5|C: g5 - - e5 c5 - - -|G: b5 - - a5 g5 - d5 -|D: a5 - - - f#5 - d5 -|Bm: b5 - - a5 f#5 - d5 -|G: b5 - - d6 b5 - g5 -|Em: e5 - g5 - b5 - a5 g5|A: a5 - - - e5 - - .|G: d6 - - b5 g5 - b5 -|A: c#6 - - a5 e5 - a5 -|F#m: a5 - - c#6 a5 - f#5 -|Bm: b5 - - a5 f#5 - - -|G: g5 - a5 - b5 - d6 -|A: c#6 - - b5 a5 - e5 -|D: d6 - - - a5 - f#5 -|D: d5 - - - - - . .' },
    battle: { bpm: 164, style: 'rock', h: 8, bars: 'Em: e5 - - g5 f#5 - e5 d5|C: e5 - - - c5 - d5 e5|D: f#5 - - a5 g5 - f#5 e5|Bm: d5 - f#5 - b5 - - -|Em: e5 - - g5 f#5 - e5 d5|C: e5 - g5 - c6 - b5 a5|D: a5 - - b5 a5 - f#5 d5|B: d#5 - f#5 - b5 - - .|C: c6 - - b5 a5 - g5 -|D: a5 - - g5 f#5 - d5 -|Bm: b5 - - a5 f#5 - d5 f#5|Em: g5 - - f#5 e5 - - -|C: c6 - - b5 c6 - d6 -|D: d6 - - c6 b5 - a5 -|B: b5 - f#5 - d#5 - f#5 -|B: b5 - - - - - . .' },
    boss: { bpm: 176, style: 'metal', h: 8, bars: 'Dm: d5 - d5 a4 d5 - e5 f5|Dm: e5 - - d5 c#5 - a4 -|Bb: d5 - d5 bb4 d5 - f5 g5|A: e5 - - f5 e5 - c#5 -|Dm: a5 - - g5 f5 - e5 d5|Gm: bb5 - - a5 g5 - d5 -|Eb: g5 - - bb5 a5 - g5 eb5|A: e5 - g5 - a5 - - -|Bb: d6 - - c6 bb5 - f5 -|C: c6 - - bb5 g5 - e5 -|Am: a5 - - g5 e5 - c5 e5|Dm: f5 - - e5 d5 - - -|Gm: g5 - bb5 - d6 - c6 bb5|A: a5 - - - c#6 - - -|Bb: d6 - c#6 d6 f6 - d6 -|A: e6 - - - - - . .' },
    cave: { bpm: 92, style: 'cave', h: 99, bars: 'Em: e5 - - - b4 - - -|Em: g5 - f#5 - e5 - - .|C: c5 - - - e5 - g5 -|B: f#5 - - - d#5 - - .|Em: b4 - e5 - g5 - - -|Am: a5 - - g5 e5 - c5 -|F: c5 - - - f5 - a5 -|B: f#5 - d#5 - b4 - - .|Am: e5 - - - c5 - a4 -|Em: b4 - - - g4 - . .|Am: c5 - e5 - a5 - - -|Em: g5 - - - e5 - . .|C: e5 - - - g5 - - -|G: d5 - - - b4 - - -|B: d#5 - - - f#5 - b5 -|B: b5 - - - f#5 - - .' },
    race: { bpm: 168, style: 'rock', h: 8, bars: 'C: c5 - e5 g5 - e5 g5 c6|G: b5 - g5 - d5 - g5 b5|Am: a5 - c6 a5 e5 - a5 c6|F: c6 - a5 - f5 - a5 -|C: g5 - g5 e5 c5 - e5 g5|G: d5 - g5 b5 d6 - b5 g5|F: a5 - f5 a5 c6 - a5 f5|G: g5 - - - b5 - d6 -|F: c6 - a5 f5 a5 - c6 -|G: b5 - g5 d5 g5 - b5 -|Em: g5 - b5 g5 e5 - g5 b5|Am: c6 - b5 a5 e5 - - .|F: f5 a5 c6 a5 f5 a5 c6 -|G: g5 b5 d6 b5 g5 b5 d6 -|C: c6 - g5 - e5 - g5 -|G: b5 - a5 - g5 - d5 -' },
    win: { bpm: 140, style: 'epic', h: 0, bars: 'C: g4 c5 e5 g5 - e5 g5 -|Ab: ab5 - - g5 ab5 - c6 -|Bb: bb5 - - ab5 bb5 - d6 -|C: c6 - - - - - . .|F: a5 - - g5 f5 - a5 -|G: b5 - - a5 g5 - b5 -|Em: g5 - - b5 e5 - g5 -|Am: c6 - - b5 a5 - - .|F: a5 - c6 - a5 - f5 -|G: b5 - d6 - b5 - g5 -|C: c6 - - g5 e5 - g5 -|C: c6 - - - - - . .' }
  };
  var N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, SEM = { c: 0, 'c#': 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, ab: 8, a: 9, bb: 10, b: 11 };
  function midi(t) { var m = /^([a-g])([#b]?)(\d)$/.exec(t); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function chord(c) { var m = /^([A-G][#b]?)(m?)(M7|7|)$/.exec(c), t = [0, m[2] ? 3 : 4, 7]; if (m[3]) t.push(m[3] === 'M7' ? 11 : 10); return { r: SEM[m[1].toLowerCase()], t: t }; }
  // 伴奏の型。数字は小節の中の位置（8分音符＝1、16分音符＝0.5）
  //  bass [位置, 長さ, 根音からの高さ]、kick・snare・hat・open 位置、stab 和音を短く刻む位置、arp 16分のきらきら、pad 和音をのばす強さ
  var UP = [0, 1, 2, 3, 4, 5, 6, 7];
  var STYLE = {
    epic: { bass: [[0, 1.4, 0], [1.5, 0.4, 0], [2, 0.9, 0], [3, 0.9, 7], [4, 1.4, 0], [5.5, 0.4, 0], [6, 0.9, 7], [7, 0.9, 12]], kick: [0, 1.5, 4, 5.5], snare: [2, 6], hat: UP, open: [7], arp: 0.55, pad: 0.8, tom: true },
    groove: { bass: [[0, 1.3, 0], [1.5, 0.4, 0], [3, 0.8, 7], [4, 0.9, 0], [5.5, 0.9, 12], [7, 0.7, 7]], kick: [0, 3, 4], snare: [2, 6], hat: UP, swing: 0.16, open: [], stab: [1.5, 3, 5.5], pad: 0.6, ghost: [3.5, 7.5], soft: 0.62 },
    rock: { bass: UP.reduce(function (a, q) { return a.concat(q % 2 ? [[q, 0.45, 0], [q + 0.5, 0.45, 0]] : [[q, 0.9, 0]]); }, []), kick: [0, 1.5, 3, 4, 5.5], snare: [2, 6], hat: UP, open: [7], stab: [0, 1.5, 3, 4.5, 6], power: true, arp: 0.42, pad: 0.45, tom: true },
    metal: { bass: UP.concat(UP.map(function (x) { return x + 0.5; })).map(function (q) { return [q, 0.42, q === 7.5 ? 1 : 0]; }), kick: UP.concat([0.5, 2.5, 4.5, 6.5]), snare: [2, 6], hat: [0, 2, 4, 6], open: [4], stab: [0, 0.5, 1.5, 3, 4, 4.5, 5.5, 7], power: true, arp: 0.36, pad: 0.6, tom: true },
    cave: { bass: [[0, 3.6, 0], [4, 2.6, 0], [7, 0.8, 1]], kick: [], snare: [], hat: [], open: [], drip: true, pad: 1, deep: [0, 0.75] }
  };
  // 曲 → 音の一覧 [拍（8分音符の番号）, 長さ, 種類, 高さ, 強さ]
  function compile(S) {
    var out = [], bars = S.bars.split('|'), Y = STYLE[S.style], sf = Y.soft || 1;
    bars.forEach(function (b, i) {
      var p = b.split(': '), c = chord(p[0]), n = p[1].split(' '), u = 8 / n.length, o = i * 8, last = i === bars.length - 1, four = i % 4 === 3, T = c.t, j, k;
      var lo = 36 + (c.r > 7 ? c.r - 12 : c.r), mid = 60 + (c.r > 4 ? c.r - 12 : c.r); function sw(q) { return Y.swing && q % 1 === 0 && q % 2 === 1 ? q + Y.swing : q; } function put(q, d, kind, m, v) { out.push([o + q, d, kind, m, v]); }
      for (j = 0; j < n.length; j++) if (n[j] !== '-' && n[j] !== '.') {
        for (k = 1; n[j + k] === '-'; k++); var m = midi(n[j]); put(sw(j * u), k * u, Y.drip ? 'bell' : Y.swing ? 'keys' : 'lead', m, 1);
        if (i >= S.h) { var h = m - 3; while (T.every(function (x) { return (h - c.r - x) % 12; })) h--; put(j * u, k * u, 'harm', h, 1); }   // 和音の中で、すぐ下の音
      }
      Y.bass.forEach(function (x) { put(x[0], x[1], 'bass', lo + x[2], 1); });
      T.forEach(function (x) { put(0, 7.9, 'pad', mid - 12 + x, Y.pad); });
      (Y.stab || []).forEach(function (q) { (Y.power ? [0, 7, 12] : T).forEach(function (x) { put(q, Y.power ? 0.42 : 0.7, Y.power ? 'chug' : 'ep', (Y.power ? lo + 12 : mid) + x, 1); }); });
      if (Y.arp) for (j = 0; j < 16; j++) put(j / 2, 0.5, 'arp', mid + 12 + [T[0], T[1], T[2], 12][[0, 1, 2, 3, 2, 1, 2, 3][j % 8]], Y.arp * (j % 4 ? 0.75 : 1));
      if (Y.drip) [1, 3, 4.5, 6].forEach(function (q, z) { put(q, 1.5, 'drip', mid + 12 + T[z % 3], 0.6); }); (Y.deep || []).forEach(function (q) { put(q, 1, 'kick', 0, 0.55); });
      Y.kick.forEach(function (q) { if (!(last && q > 4)) put(q, 1, 'kick', 0, sf); }); Y.hat.forEach(function (q) { put(sw(q), 1, 'hat', 0, (q % 2 ? 0.55 : 0.9) * sf); }); (Y.ghost || []).forEach(function (q) { put(q, 1, 'snare', 0, 0.16); }); Y.open.forEach(function (q) { if (!four) put(q, 1, 'open', 0, 0.8); });
      Y.snare.forEach(function (q) { if (!(four && q > 5)) put(q, 1, 'snare', 0, sf); }); if (four && Y.snare.length) (i % 8 === 7 && Y.tom ? [5, 5.5, 6, 6.5, 7, 7.5] : [6, 7, 7.5]).forEach(function (q) { put(q, 1, 'snare', 0, (0.5 + (q - 5) * 0.2) * sf); });   // 4小節ごとに 太鼓の つなぎ
      if (Y.tom && i % 8 === 0) put(0, 1, 'crash', 0, 1);
    });
    return { L: out.sort(function (a, b) { return a[0] - b[0]; }), len: bars.length * 8, step: 30 / S.bpm };
  }
  var noiseBuf = null;
  function noise(G) { if (!noiseBuf || noiseBuf.sampleRate !== G.sampleRate) { noiseBuf = G.createBuffer(1, G.sampleRate * 1.2, G.sampleRate); var x = noiseBuf.getChannelData(0), v = 1; for (var i = 0; i < x.length; i++) { v = (v * 16807) % 2147483647; x[i] = v / 1073741823.5 - 1; } } return noiseBuf; }
  // 音色。w 波の形、det ずらして重ねる幅（セント）、v 大きさ、a 立ち上がり、r 消えるまで、f [はじめの明るさ, おわりの明るさ, 変わる速さ]、dec だんだん消える
  var TONE = {
    lead: { w: ['sawtooth', 'sawtooth', 'square'], det: [-8, 8, 0], v: 0.062, a: 0.012, r: 0.09, f: [4200, 2300, 0.25], vib: 1 },
    harm: { w: ['sawtooth', 'square'], det: [-5, 6], v: 0.036, a: 0.015, r: 0.09, f: [2600, 1700, 0.25] },
    bass: { w: ['sawtooth', 'square'], det: [0, 0], oct: [0, -12], v: 0.15, a: 0.006, r: 0.04, f: [900, 260, 0.14] },
    pad: { w: ['sawtooth', 'sawtooth'], det: [-11, 11], v: 0.019, a: 0.12, r: 0.25, f: [900, 1300, 1] },
    chug: { w: ['sawtooth', 'square'], det: [-9, 7], v: 0.045, a: 0.004, r: 0.03, f: [2600, 700, 0.09] },
    arp: { w: ['square'], det: [0], v: 0.05, a: 0.003, dec: 0.16, f: [3600, 900, 0.12] },
    ep: { w: ['triangle', 'sine'], det: [0, 3], oct: [0, 12], v: 0.034, a: 0.005, dec: 0.3 },
    keys: { w: ['triangle', 'sine'], det: [-3, 4], oct: [0, 12], v: 0.12, a: 0.008, dec: 1.3 },
    bell: { w: ['sine', 'sine'], det: [0, 4], oct: [0, 19], v: 0.12, a: 0.004, dec: 2 },
    drip: { w: ['sine'], det: [0], v: 0.1, a: 0.004, dec: 0.5 }
  };
  function voice(G, out, t, d, e) {
    var g = G.createGain(), k = e[2], v = e[4], end, src = [], Q = TONE[k], tail = g, pn = G.createStereoPanner(), PAN = { harm: 0.3, hat: 0.28, open: -0.25, crash: -0.3, ep: -0.3 };
    pn.pan.value = k === 'arp' || k === 'drip' ? (Math.round(e[0] * 2) % 2 ? 0.55 : -0.55) : k === 'pad' || k === 'chug' ? (e[3] % 2 ? 0.6 : -0.6) : PAN[k] || 0; g.connect(pn); pn.connect(out[k === 'bass' || k === 'kick' ? 'dry' : k === 'lead' || k === 'arp' || k === 'keys' || k === 'bell' || k === 'drip' || k === 'harm' ? 'wet' : 'room']);
    if (Q) {
      if (Q.f) { var f = G.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = k === 'arp' || k === 'bass' ? 3 : 0.8; f.frequency.setValueAtTime(Q.f[0], t); f.frequency.setTargetAtTime(Q.f[1], t, Q.f[2]); f.connect(g); tail = f; }
      var V = v * Q.v, G0 = g.gain; G0.setValueAtTime(0.0001, t);
      if (Q.dec) { end = Math.max(Q.dec, Math.min(d, Q.dec)); G0.linearRampToValueAtTime(V, t + Q.a); G0.exponentialRampToValueAtTime(0.0005, t + end); }
      else { end = d * 0.95; var a = Math.min(Q.a, end * 0.4), r = Math.min(Q.r, end * 0.4); G0.linearRampToValueAtTime(V, t + a); G0.linearRampToValueAtTime(V * 0.8, t + end - r); G0.linearRampToValueAtTime(0.0001, t + end); }
      Q.w.forEach(function (w, i) { var o = G.createOscillator(); o.type = w; o.frequency.value = hz(e[3] + (Q.oct ? Q.oct[i] : 0)); o.detune.value = Q.det[i]; if (Q.vib && d > 0.5) { for (var x = 0.3; x < end; x += 0.09) o.detune.linearRampToValueAtTime(Q.det[i] + (Math.round(x / 0.09) % 2 ? 13 : -13), t + x); } o.connect(tail); src.push(o); });
    } else if (k === 'kick') {
      end = 0.24; var b = G.createOscillator(); b.frequency.setValueAtTime(165, t); b.frequency.exponentialRampToValueAtTime(44, t + 0.09); g.gain.setValueAtTime(v * 0.62, t); g.gain.exponentialRampToValueAtTime(0.0005, t + end); b.connect(g); src.push(b);
    } else {
      var hp = G.createBiquadFilter(), s = G.createBufferSource(), Z = { hat: ['highpass', 8500, 0.045, 0.1], open: ['highpass', 7500, 0.24, 0.1], snare: ['highpass', 1100, 0.19, 0.3], crash: ['highpass', 4800, 1.1, 0.16] }[k]; s.buffer = noise(G); hp.type = Z[0]; hp.frequency.value = Z[1]; end = Z[2]; s.connect(hp); hp.connect(g); src.push(s); g.gain.setValueAtTime(v * Z[3], t); g.gain.exponentialRampToValueAtTime(0.0005, t + end);
      if (k === 'snare') { var y = G.createOscillator(); y.type = 'triangle'; y.frequency.setValueAtTime(250, t); y.frequency.exponentialRampToValueAtTime(150, t + 0.08); y.connect(g); src.push(y); }
    }
    src.forEach(function (o) { o.start(t); o.stop(t + end + 0.02); }); src[0].onended = function () { g.disconnect(); };
  }
  // まとめ役：dry＝そのまま、room＝部屋のひびき、wet＝ひびき＋テンポに合わせた こだま。さいごに大きさを そろえる
  function chain(G, name) {
    var o = { dry: G.createGain(), room: G.createGain(), wet: G.createGain() }, c = G.createDynamicsCompressor(), d = G.createDelay(2), b = G.createGain(), l = G.createBiquadFilter(), z = G.createGain(), cave = name === 'cave', rv = G.createConvolver(), rg = G.createGain();
    var sec = cave ? 3.2 : name === 'town' ? 1.1 : 1.6, ir = G.createBuffer(2, G.sampleRate * sec, G.sampleRate), v = 7; for (var ch = 0; ch < 2; ch++) { var x = ir.getChannelData(ch); for (var i = 0; i < x.length; i++) { v = (v * 16807) % 2147483647; x[i] = (v / 1073741823.5 - 1) * Math.pow(1 - i / x.length, 3.2); } } rv.buffer = ir;
    c.threshold.value = -15; c.ratio.value = 3.5; c.attack.value = 0.006; c.release.value = 0.16; c.connect(G.destination); rg.gain.value = cave ? 0.55 : 0.26; [o.dry, o.room, o.wet, rg].forEach(function (n) { n.connect(c); }); o.room.connect(rv); o.wet.connect(rv); rv.connect(rg);
    d.delayTime.value = 30 / SONG[name].bpm * (cave ? 3 : 1.5); b.gain.value = cave ? 0.45 : 0.28; z.gain.value = cave ? 0.5 : 0.22; l.type = 'lowpass'; l.frequency.value = 2600; o.wet.connect(d); d.connect(l); l.connect(b); b.connect(d); l.connect(z); z.connect(c); return o;
  }
  // 1周＋2小節分（つなぎ目を2小節目の頭に置くため）。くり返しは js/music.js の LOOP
  function render(name) {
    var c = compile(SONG[name]), len = c.len * c.step, G = new OfflineAudioContext(2, Math.ceil((len + 16 * c.step + 0.3) * 44100), 44100), h = chain(G, name);
    c.L.concat(c.L.filter(function (e) { return e[0] < 16; }).map(function (e) { return [e[0] + c.len].concat(e.slice(1)); })).forEach(function (e) { voice(G, h, e[0] * c.step, e[1] * c.step, e); });
    return G.startRendering().then(function (b) { return { b: b, loop: [8 * c.step, 8 * c.step + len] }; });
  }
  root.Song = { SONG: SONG, compile: compile, render: render };
})(typeof window === 'undefined' ? globalThis : window);
