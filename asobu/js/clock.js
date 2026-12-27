// 時間・動き・音の部品。止める（ポーズ）・早送りは、ここ1か所で全部に効く。
(function (root) {
  'use strict';
  var T = { now: 0, paused: false, rate: 1, boost: 1 /* 点検のときだけ速くする */, still: false, active: 0 }, waits = [], anims = [], last = 0;
  function tick(ms) {
    var dt = Math.min(100, ms - last); last = ms;
    if (!T.paused) { T.now += dt * T.rate * T.boost; T.active += dt / 1000; for (var i = waits.length - 1; i >= 0; i--) if (T.now >= waits[i][0]) { var w = waits.splice(i, 1)[0]; w[1](); } }
    if (T.onFrame) T.onFrame(); requestAnimationFrame(tick);
  }
  requestAnimationFrame(function (m) { last = m; tick(m); });
  T.wait = function (ms) { return new Promise(function (ok) { waits.push([T.now + ms, ok]); }); };
  T.anim = function (el, kf, ms, opt) {       // うごきを とめる設定のときは、場所を動かさず時間だけ待つ
    if (!el) return T.wait(ms); if (T.still && !(opt && opt.keep)) return T.wait(ms);
    var a = el.animate(kf, Object.assign({ duration: ms, easing: 'ease-out' }, opt || {})); a.playbackRate = T.rate * T.boost; anims.push(a);
    var off = function () { var i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); }; a.onfinish = a.oncancel = off; if (T.paused) a.pause(); return T.wait(ms);
  };
  T.pause = function (on) { T.paused = on; anims.forEach(function (a) { if (on) a.pause(); else a.play(); }); document.documentElement.classList.toggle('paused', on); };
  T.speed = function (r) { if (T.rate === r) return; T.rate = r; anims.forEach(function (a) { a.playbackRate = r * T.boost; }); };
  T.clear = function () { waits.length = 0; anims.slice().forEach(function (a) { a.cancel(); }); T.rate = 1; if (T.paused) T.pause(false); };

  var GA = null, S = { on: true, low: false, LOW: 0.5 };   // low＝音の大きさ「小さい」。LOW＝その時の割合（音楽も同じ）
  function tone(f, t0, d, type, vol, f2) { if (S.low) vol *= S.LOW; var o = GA.createOscillator(), g = GA.createGain(), t = GA.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(GA.destination); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, vol, hz) { if (S.low) vol *= S.LOW; var n = Math.floor(GA.sampleRate * d), b = GA.createBuffer(1, n, GA.sampleRate), x = b.getChannelData(0); for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); var s = GA.createBufferSource(), g = GA.createGain(), f = GA.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; s.buffer = b; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(GA.destination); s.start(); }
  S.ctx = function () { return GA; };
  // iPad・iPhone が消音（コントロールセンターの消音・横のスイッチ）だと、Safari は、ゲームの音（Web Audio）だけを鳴らさない。動画の音は出るので、こわれたように見える。
  // 音の種類を「再生」（playback）にすると、消音でも鳴る（WebKit bug 237322、iOS 17 から）。鳴らしたくない時は、ゲームの設定の「音楽」「効果音」で切る
  function session() { try { var a = root.navigator && root.navigator.audioSession, w = on() ? 'playback' : 'auto'; if (a && a.type !== w) a.type = w; } catch (e) {} }
  S.unlock = function () { if (hidden()) return; session(); if (!S.on && !(root.Bgm && root.Bgm.on)) return; try { if (!GA) { var A = window.AudioContext || window.webkitAudioContext; if (A) GA = new A(); } if (GA && GA.state !== 'running') { var p = GA.resume(); if (p && p.catch) p.catch(function () {}); } } catch (e) {} };
  // ---- 音が止まったままにならないように ----
  // iPad の Safari は、別のアプリ・タブからもどった後や、読み上げ・電話の後に、音の口（AudioContext）が止まったままになることがある（WebKit bug 263627・273511・276687）。
  // 「動いている」と言いながら時計が進まない・音だけ出ないこともあるので、①さわるたびに起こす ②起きなければ、つぎにさわった時に作り直す ③もどった後の最初の1回は、必ず作り直す
  var redo = false, renewed = 0, played = 0, hidAt = 0, seenT = -1, seenAt = 0;
  function on() { return S.on || !!(root.Bgm && root.Bgm.on); }
  function hidden() { return !!document.hidden; }
  S.renew = function () { if (hidden()) { redo = true; return; } var o = GA; renewed++; GA = null; redo = false; seenT = -1; if (root.Bgm && root.Bgm.renew) root.Bgm.renew(); S.unlock(); if (o) try { var p = o.close(); if (p && p.catch) p.catch(function () {}); } catch (e) {} };   // 新しい口に替える。曲は、続きから鳴らし直す（music.js）
  function wake() {                              // 指を離した時・押した時・キー（音を始めてよいのは、この時だけ）
    if (!on() || hidden()) return; if (!GA || !redo) S.unlock(); else S.renew(); var g = GA; if (!g || g.state === 'running') return;
    setTimeout(function () { if (g === GA && g.state !== 'running' && !hidden()) redo = true; }, 500);
  }
  ['touchend', 'click', 'keydown'].forEach(function (k) { document.addEventListener(k, wake, true); });
  function back() { if (hidden()) return; if (GA && hidAt) redo = true; hidAt = 0; S.unlock(); }
  // 画面を離れたら（iPad のホーム画面・別のアプリ・別のタブ）、必ず止める。離れている間は、だれが起こそうとしても鳴らさない（unlock・renew も、下の見回りも）。
  // 前は、読み上げの途中で離れると「声を止める → 音楽を元の大きさにもどす → 音の口を起こす」の順に動き、止めたはずの音楽が鳴り続けていた
  function sleep() { hidAt = hidAt || Date.now(); if (GA && GA.state === 'running') try { var p = GA.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (hidden()) sleep(); else back(); });
  root.addEventListener('pagehide', sleep);
  root.addEventListener('pageshow', function (e) { if (e.persisted) { hidAt = 1; back(); } });
  setInterval(function () { if (hidden()) sleep(); }, 500);
  setInterval(function () {                      // 「動いている」のに時計が進まない＝止まっている
    if (!GA || !on() || hidden() || GA.state !== 'running') { seenT = -1; return; } var t = GA.currentTime, n = Date.now(); if (t !== seenT) { seenT = t; seenAt = n; } else if (n - seenAt > 1500) redo = true;
  }, 300);
  // 音が出ていない時は、画面で知らせる。開いた直後・新しい版に替わった直後は、さわるまで音を出せない（Safari の決まり）ので、こわれたのと見分けがつかなかった
  // 音楽を鳴らすはずなのに、音の口が動いていない時間が 2.5秒続いたら「押すと音が出る」を出す。どこをさわっても音は出る。押せば、新しい口に作り直す
  var sg = null, bad = 0;
  function mute() { var B = root.Bgm; return !!(B && B.on && B.want && B.want()) && !hidden() && (!GA || GA.state !== 'running' || seenT >= 0 && Date.now() - seenAt > 1500); }
  setInterval(function () {
    if (!mute()) { bad = 0; if (sg) { sg.remove(); sg = null; } return; } if (!bad) bad = Date.now(); if (sg && sg.isConnected || Date.now() - bad < 2500 || !document.body) return;
    sg = document.createElement('button'); sg.id = 'otob'; sg.type = 'button'; sg.className = 'novb'; sg.textContent = '🔇 押すと音が出る';
    sg.addEventListener('click', function (e) { e.stopPropagation(); if (GA && GA.state !== 'running') S.renew(); else S.unlock(); }); document.body.appendChild(sg);
  }, 400);
  // 設定の「音を直す」。新しい口に替えて、音を1つ鳴らす。さわった時に呼ぶこと
  S.fix = function () { S.renew(); if (!S.on || !GA) return; var g = GA, n = 0; (function go() { if (g !== GA) return; if (g.state === 'running') return S.play('win'); if (n++ < 20) setTimeout(go, 100); })(); };
  // 今の音の様子（親の画面・Claude が、離れた所から見て調べるため。enkaku.js が送る）。st＝口の状態、ck＝時計が進んでいるか、se＝音の種類、rn＝口を作り直した回数、pl＝最後に効果音を鳴らしてからの秒、bg＝今の曲
  S.info = function () { var a = root.navigator && root.navigator.audioSession, B = root.Bgm, v = /\?v=(\d+)/.exec((root.document && document.querySelector('script[src*="clock.js"]') || {}).src || ''); return ['v' + (v ? v[1] : 0), 'st-' + (GA ? GA.state : 'none'), 'ck-' + (GA && GA.state === 'running' && !(seenT >= 0 && Date.now() - seenAt > 1500) ? 1 : 0), 'se-' + (a ? a.type : 'none'), 'rn-' + renewed, 'pl-' + (played ? Math.min(9999, Math.round((Date.now() - played) / 1000)) : 'none'), 'bg-' + (B && B.now && B.now() || 'none')].join('.'); };
  S.notes = function (l) { S.unlock(); if (!GA || !S.on) return; l.forEach(function (n) { tone(n[1], n[0], n[2], 'square', 0.06, n[3]); }); };   // レースのホーンの試し聞き [[始まり, 高さ, 長さ, 終わりの高さ]]
  function seq(a, gap, d, type, v) { a.forEach(function (f, i) { tone(f, i * gap, d, type, v); }); }
  S.play = function (k) {
    if (!S.on || !GA) return; if (GA.state === 'running') played = Date.now(); try {
      if (k === 'tap') tone(620, 0, 0.06, 'triangle', 0.1);
      else if (k === 'hit') { noise(0.12, 0.3, 1400); tone(320, 0, 0.14, 'square', 0.07, 110); }
      else if (k === 'big') { noise(0.3, 0.4, 700); tone(220, 0, 0.35, 'square', 0.1, 55); }
      else if (k === 'guard') { tone(1180, 0, 0.25, 'triangle', 0.16); tone(1770, 0, 0.3, 'triangle', 0.08); noise(0.06, 0.2, 3000); }
      else if (k === 'dodge') tone(420, 0, 0.18, 'sine', 0.16, 1300);
      else if (k === 'charge') tone(110, 0, 0.6, 'sawtooth', 0.08, 330);
      else if (k === 'heal') seq([523, 659, 880, 1047], 0.07, 0.2, 'sine', 0.12);
      else if (k === 'dig') { noise(0.09, 0.35, 900); tone(180, 0, 0.08, 'square', 0.05, 90); }
      else if (k === 'get') seq([784, 1175], 0.07, 0.14, 'triangle', 0.13);
      else if (k === 'put') { noise(0.05, 0.25, 500); tone(240, 0, 0.09, 'triangle', 0.16, 160); }
      else if (k === 'win') seq([523, 659, 784, 1047], 0.09, 0.2, 'square', 0.07);
      else if (k === 'friend') seq([523, 659, 784, 1047, 784, 1047, 1319], 0.11, 0.24, 'square', 0.07);
      else if (k === 'lose') seq([392, 330, 262], 0.16, 0.26, 'triangle', 0.12);
    } catch (e) {}
  };
  root.Clock = T; root.Sound = S;
})(this);
