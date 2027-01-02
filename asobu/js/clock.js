// 時間・動き・音の部品。止める（ポーズ）・早送りは、ここ1か所で全部に効く。
(function (root) {
  'use strict';
  var T = { now: 0, paused: false, rate: 1, boost: 1 /* 点検のときだけ速くする */, still: false, active: 0 }, waits = [], anims = [], last = 0;
  function tick(ms) {
    var dt = Math.min(100, ms - last); last = ms;
    if (!T.paused) { T.now += dt * T.rate * T.boost; T.active += dt / 1000; for (var i = waits.length - 1; i >= 0; i--) if (T.now >= waits[i][0]) { var w = waits.splice(i, 1)[0]; w[1](); } }
    haka();
    if (T.onFrame) T.onFrame(); requestAnimationFrame(tick);
  }
  // 考えた時間から「放置」を外す（本人 2027-01-01「つけっぱなし、怒って放置」）。5分つづけて さわらなければ放置。画面が消えていた間も足して見る。止めている間（ポーズ・休憩）は足さない
  //   5分の理由：3人の記録 2609問で、99%は3分より前に答えている。紙に書いて静かに3〜4分考える子を、放置とまちがえないため短くしない
  //   画面が消えて長くもどらない時は、消える前の さわっていない間も放置と見る（自動で画面が消えるまでの つけっぱなしと、見分けられないため。わざと）
  //   T.sec(t0, 放置の時の下の数)＝t0 から考えた秒（180まで）。放置があれば、その さわらなかった間を引き、残りが少なければ ふつうの1問分（24秒）
  var HO = 300000 /* ミリ秒 */, FU = 24, wall = Date.now(), idle = 0, act0 = 0, hos = [];
  function haka() { var w = Date.now(); if (!T.paused) idle += Math.max(0, w - wall); wall = w; }   // 画面を描くのと さわるのの どちらが先でも同じになるように、使う前に必ず呼ぶ
  function sawaru() { haka(); if (idle >= HO) { hos.push([T.active, T.active - act0]); if (hos.length > 20) hos.shift(); } idle = 0; act0 = T.active; }
  T.sawaru = sawaru; ['pointerdown', 'pointerup', 'keydown'].forEach(function (k) { if (root.addEventListener) root.addEventListener(k, sawaru, true); });
  T.ho = function (t0) { haka(); var n = 0, on = idle >= HO; hos.forEach(function (h) { if (h[0] > t0) { on = true; n += Math.min(h[1], h[0] - t0); } }); if (idle >= HO) n += T.active - Math.max(t0, act0); return on ? n : -1; };   // -1＝放置なし、それより上＝引く秒
  T.sec = function (t0) { var v = T.active - t0, h = T.ho(t0); return Math.min(180, h < 0 ? v : Math.max(Math.min(v, FU), v - h)); };
  requestAnimationFrame(function (m) { last = m; tick(m); });
  T.wait = function (ms) { return new Promise(function (ok) { waits.push([T.now + ms, ok]); }); };
  T.anim = function (el, kf, ms, opt) {       // うごきを とめる設定のときは、場所を動かさず時間だけ待つ
    if (!el) return T.wait(ms); if (T.still && !(opt && opt.keep)) return T.wait(ms);
    var a = el.animate(kf, Object.assign({ duration: ms, easing: 'ease-out' }, opt || {})); a.playbackRate = T.rate * T.boost; anims.push(a);
    var off = function () { var i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); }; a.onfinish = a.oncancel = off; if (T.paused) a.pause(); return T.wait(ms);
  };
  T.pause = function (on) { haka(); T.paused = on; anims.forEach(function (a) { if (on) a.pause(); else a.play(); }); document.documentElement.classList.toggle('paused', on); };
  T.speed = function (r) { if (T.rate === r) return; T.rate = r; anims.forEach(function (a) { a.playbackRate = r * T.boost; }); };
  T.clear = function () { waits.length = 0; anims.slice().forEach(function (a) { a.cancel(); }); T.rate = 1; if (T.paused) T.pause(false); };

  var GA = null, S = { on: true, low: false, LOW: 0.7, ALL: 0.32, VOICE: 0.5, KOE: 0.3, TINY: 0.32, MINI: 0.32, tiny: false }, knob = null;   // low＝音の大きさ「小さい」。LOW＝その時の割合（音楽も同じ）
  // ALL＝全体の音量。耳で半分に聞こえる大きさ（-10dB＝0.32倍。本人 12-28「半分に。最大でも、うるさくない」）。VOICE＝読み上げの声（音楽より聞き取りやすいように、下げ方を少なくする）。KOE＝録音した声（元が大きいので、読み上げより下げる。それでも音楽よりは大きい）
  // どの遊びの音も G.destination へつなぐので、口の出口そのものを ALL の音量つまみに替える。新しい遊びも、G.destination へつなげば同じだけ下がる
  // tiny＝「とても小さい」（本人 12-31「小さいにしていても、iPad を最大にされるとうるさい」）。「小さい」の上に、さらに TINY（-10dB、耳で「小さい」の半分）をかける。音楽・効果音・声の全部に、この1か所で効く
  // mini＝「もっと小さい」（本人 1/2「音量、さらに小さいの作って」）。とても小さいの上に、さらに MINI（-10dB）。リモコンから vt:2 で来る。古い iPad は vt を 1 と同じに扱い「とても小さい」になる
  // duck＝だれかがピアノのページを開いている間（本人 12-31、rimocon.js が決める）。設定は変えずに「とても小さい」と同じ大きさまで下げる。もう「とても小さい」なら、そのまま。音なしは、音なしのまま
  S.duck = false; S.mul = function () { return S.tiny ? (S.tiny === 2 ? S.TINY * S.MINI : S.TINY) : S.duck ? S.TINY * (S.low ? 1 : S.LOW) : 1; }; S.all = function () { return S.ALL * S.mul(); };
  function turn(k, v) { S[k] = k === 'tiny' && v === 2 ? 2 : !!v; var a = S.all(); if (knob && Math.abs(knob.value - a) > 1e-4) knob.value = a; }   // ピアノの間に「小さい」だけが変わった時も、ここで合わせ直す
  S.setTiny = function (v) { turn('tiny', v); }; S.setDuck = function (v) { turn('duck', v); };
  function gate(G) { var m = G.createGain(); m.gain.value = S.all(); knob = m.gain; m.connect(G.destination); Object.defineProperty(G, 'destination', { configurable: true, value: m }); }
  // 声は音の口を通らない（端末が読む）ので、話す所で下げる。0（鳴らさない）や、先に小さくした声も、その割合のまま下がる
  if (root.speechSynthesis && speechSynthesis.speak) (function (y, f) { y.speak = function (u) { u.volume *= S.VOICE * S.mul(); return f.call(y, u); }; })(speechSynthesis, speechSynthesis.speak);
  // 録音した声（授業・道場・かけ算の絵のヒント）は Audio の部品で鳴るので、上のつまみを通らない。iPad は部品の音量も変えられないため、mp3 の中の大きさの数を書きかえてから渡す（music.js の quiet）
  // 新しく録音の声を足す時も、必ずこのどちらかを通す。S.koeData(中身, 前の物)＝もう読んである時（{ u: 鳴らす場所 }。S.koeUse で部品に入れる）。S.koe(部品, 場所, go)＝場所しか無い時。用意ができたら src を入れて go() を呼ぶ。やめる時は 部品.koe = null。いま鳴らしている声の場所は 部品.dataset.koe（src は書きかえた物の場所になるため、点検で見る）
  var KC = {}, MU = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
  S.koeVol = function () { return S.KOE * (S.low ? S.LOW : 1) * S.mul(); };
  S.koeData = function (a, o) {
    var k = S.koeVol(); if (o && o.k === k) return o; var m = root.Bgm && root.Bgm.quiet ? root.Bgm.quiet(a.slice(0), k) : { n: 0 }; if (!m.n) console.error('声の大きさを変えられない');   // 変えられない声は、元の大きい音になるので鳴らさない（無音にする）
    if (o) setTimeout(function () { URL.revokeObjectURL(o.u); }, 60000);
    return { k: k, a: a, u: m.n ? URL.createObjectURL(new Blob([m.b], { type: 'audio/mpeg' })) : MU };
  };
  // S.koeUse(部品, 今の大きさの場所を返す物)＝src を入れて、覚えておく。鳴っている間や止めている間に大きさが変わったら（koeLook）、入れ直して同じ所から続ける。mute＝親がリモコンで「消す」にしている間
  var LV = [], KV = ''; S.mute = false;
  S.koeUse = function (el, f) { LV = LV.filter(function (e) { return e !== el && e.src; }); LV.push(el); el.koeNow = f; el.src = f(); koeMu(el); };
  function koeMu(el) { if (S.mute) el.muted = el.koeMu = true; else if (el.koeMu) el.muted = el.koeMu = false; }
  function koeLook() {
    var k = S.koeVol() + '/' + S.mute; if (k === KV) return; KV = k; LV.forEach(function (el) {
      koeMu(el); if (el.koe || !el.koeNow || !el.src || el.ended) return; var t = el.currentTime, on = !el.paused, u = el.koeNow(); if (!u || u === el.src) return;
      el.src = u; if (t) el.addEventListener('loadedmetadata', function () { if (el.src === u) el.currentTime = t; }, { once: true }); if (on) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }
  if (root.setInterval && root.document) setInterval(koeLook, 250);
  S.koe = function (el, u, go) {
    var me = el.koe = {}, now = function () { return KC[u] ? (KC[u] = S.koeData(KC[u].a, KC[u])).u : MU; }, set = function () {
      if (el.koe !== me) return; if (root.document.hidden) return root.document.addEventListener('visibilitychange', set, { once: true });   // 読んでいる間に別のアプリへ移ったら、もどるまで鳴らさない
      el.koe = null; if (el.dataset) el.dataset.koe = u; S.koeUse(el, now); go(); }; if (KC[u]) return set();
    if (el.dataset) el.dataset.koe = ''; el.src = MU; try { var p = el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}   // 押した その場で1回鳴らしておく（無音）。iPad は、押してから間があくと、初めての部品を鳴らさない
    fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(function (a) { KC[u] = KC[u] || S.koeData(a); }).catch(function (e) { console.error(e); }).then(set);
  };
  function tone(f, t0, d, type, vol, f2) { if (S.low) vol *= S.LOW; var o = GA.createOscillator(), g = GA.createGain(), t = GA.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(GA.destination); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, vol, hz) { if (S.low) vol *= S.LOW; var n = Math.floor(GA.sampleRate * d), b = GA.createBuffer(1, n, GA.sampleRate), x = b.getChannelData(0); for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); var s = GA.createBufferSource(), g = GA.createGain(), f = GA.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; s.buffer = b; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(GA.destination); s.start(); }
  S.ctx = function () { return GA; };
  // iPad・iPhone が消音（コントロールセンターの消音・横のスイッチ）だと、Safari は、ゲームの音（Web Audio）だけを鳴らさない。動画の音は出るので、こわれたように見える。
  // 音の種類を「再生」（playback）にすると、消音でも鳴る（WebKit bug 237322、iOS 17 から）。鳴らしたくない時は、ゲームの設定の「音楽」「効果音」で切る
  function session() { try { var a = root.navigator && root.navigator.audioSession, w = S.rec ? 'play-and-record' : on() ? 'playback' : 'auto'; if (a && a.type !== w) a.type = w; } catch (e) {} }
  S.session = session;                           // 設定が変わった時（ui.js の apply）にも呼ぶ。遠くから変えた時・ほかの子に替えた時も、音の種類がずれないように
  S.unlock = function () { if (hidden()) return; session(); if (!S.on && !(root.Bgm && root.Bgm.on)) return; try { if (!GA) { var A = window.AudioContext || window.webkitAudioContext; if (A) { GA = new A(); gate(GA); watch(GA); } } if (GA && GA.state !== 'running') { var p = GA.resume(); if (p && p.catch) p.catch(function () {}); } } catch (e) {} };
  // ---- 音が止まったままにならないように ----
  // iPad の Safari は、別のアプリ・タブからもどった後や、読み上げ・電話の後に、音の口（AudioContext）が止まったままになることがある（WebKit bug 263627・273511・276687）。
  // 「動いている」と言いながら時計が進まない・音だけ出ないこともあるので、①さわるたびに起こす ②起きなければ、つぎにさわった時に作り直す ③もどった後の最初の1回は、必ず作り直す
  // 電話などに音を取られた（interrupted）口は、起きても音が出ないことがある。次にさわった時に作り直す
  function watch(g) { g.addEventListener('statechange', function () { if (g !== GA) return; if (g.state === 'interrupted') redo = true; else if (g.state === 'running') fails = 0; }); }
  var gone = false;                              // pagehide の後、もどるまで。この時、document.hidden がまだ false のことがある
  var fails = 0, madeAt = 0, cnt = null;       // fails＝続けて何回、起きなかったか。madeAt＝いまの口を作った時。cnt＝もう数えた口
  var redo = false, renewed = 0, played = 0, hidAt = 0, seenT = -1, seenAt = 0;
  function on() { return S.on || !!(root.Bgm && root.Bgm.on); }
  function hidden() { return !!document.hidden || gone || !!S.rec || !!(root.Yoru && root.Yoru.on() && !(root.Yoru.heya && root.Yoru.heya())); }   // 夜の画面（yoru.js）の間も、音楽と効果音を止める。その前の「おしまいの部屋」では、さわった時の音だけ出す
  // 何回作り直しても起きない（本人 12-28「1台だけ、読み上げは出るが音楽が流れない」。口を64回作り直しても suspended のままだった）。この間は、音楽だけを、口を通らない別の鳴らし方（music.js の el）で鳴らす
  // 作り直しは、さわるたびでなく20秒に1回に減らす。作ったばかりの口を閉じ続けると、起きるのがおそい端末では、いつまでも起きられないため。起きたら、いつもの鳴らし方にもどる
  S.stuck = function () { return fails >= 3 && !hidden() && !(GA && GA.state === 'running'); };
  S.hidden = hidden;
  // 声を録る間（houkoku.js）。音の種類が「再生」のままだと、iPad ではマイクが使えない。録る間は音を止め、終わったら、次にさわった時に音の口を作り直す
  S.mic = function (v) { S.rec = !!v; session(); if (v) sleep(); else { redo = !!GA; hidAt = 0; S.unlock(); } };
  S.renew = function () { if (hidden()) { redo = true; return; } var o = GA; renewed++; GA = null; redo = false; seenT = -1; madeAt = Date.now(); if (root.Bgm && root.Bgm.renew) root.Bgm.renew(); S.unlock(); if (o) try { var p = o.close(); if (p && p.catch) p.catch(function () {}); } catch (e) {} };   // 新しい口に替える。曲は、続きから鳴らし直す（music.js）
  function wake(e) { if (!document.hidden) gone = false;                            // 指を離した時・押した時・キー（音を始めてよいのは、この時だけ）
    if (!on() || hidden()) return;
    var ua = root.navigator && root.navigator.userActivation; if (redo && GA && e && e.type === 'touchend' && ua && !ua.isActive) return S.unlock();   // 画面をなぞった後の指ばなしは、音を始めてよい操作に数えられない。古い口を閉じず、次に押した時に作り直す
    if (!GA || !redo || fails >= 3 && Date.now() - madeAt < 20000) S.unlock(); else S.renew(); if (root.Bgm && root.Bgm.touch) root.Bgm.touch(); var g = GA; if (!g || g.state === 'running') return;
    setTimeout(function () { if (g !== GA || g.state === 'running' || hidden()) return; if (g !== cnt) { cnt = g; fails++; } redo = true; }, 500);   // 1つの口につき1回だけ数える
  }
  ['touchend', 'click', 'keydown'].forEach(function (k) { document.addEventListener(k, wake, true); });
  function back() { if (hidden()) return; if (GA && hidAt) redo = true; hidAt = 0; S.unlock(); }
  // 画面を離れたら（iPad のホーム画面・別のアプリ・別のタブ）、必ず止める。離れている間は、だれが起こそうとしても鳴らさない（unlock・renew も、下の見回りも）。
  // 前は、読み上げの途中で離れると「声を止める → 音楽を元の大きさにもどす → 音の口を起こす」の順に動き、止めたはずの音楽が鳴り続けていた
  function sleep() { hidAt = hidAt || Date.now(); if (root.Bgm && root.Bgm.sleep) root.Bgm.sleep(); if (GA && GA.state === 'running') try { var p = GA.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (document.hidden) sleep(); else { gone = false; back(); } });
  root.addEventListener('pagehide', function () { gone = true; sleep(); });
  root.addEventListener('pageshow', function (e) { gone = false; if (e.persisted || hidAt) { hidAt = hidAt || 1; back(); } });
  setInterval(function () { if (hidden()) sleep(); }, 500);
  setInterval(function () {                      // 「動いている」のに時計が進まない＝止まっている
    if (!GA || !on() || hidden() || GA.state !== 'running') { seenT = -1; return; } var t = GA.currentTime, n = Date.now(); if (t !== seenT) { seenT = t; seenAt = n; } else if (n - seenAt > 1500) redo = true;
  }, 300);
  // 音が出ていない時は、画面で知らせる。開いた直後・新しい版に替わった直後は、さわるまで音を出せない（Safari の決まり）ので、こわれたのと見分けがつかなかった
  // 音楽を鳴らすはずなのに、音の口が動いていない時間が 2.5秒続いたら「押すと音が出る」を出す。どこをさわっても音は出る。押せば、新しい口に作り直す
  var sg = null, bad = 0;
  function mute() { var B = root.Bgm; return !!(B && B.on && B.want && B.want()) && !(B.el && B.el()) && !hidden() && (!GA || GA.state !== 'running' || seenT >= 0 && Date.now() - seenAt > 1500); }
  setInterval(function () {
    if (!mute()) { bad = 0; if (sg) { sg.remove(); sg = null; } return; } if (!bad) bad = Date.now(); if (sg && sg.isConnected || Date.now() - bad < 2500 || !document.body) return;
    sg = document.createElement('button'); sg.id = 'otob'; sg.type = 'button'; sg.className = 'novb'; sg.textContent = '🔇 押すと音が出る';
    sg.addEventListener('click', function (e) { e.stopPropagation(); });   // 起こす・作り直すのは wake（さわった時に、ボタンより先に動く）の1か所だけ。ここでも作り直すと、起きなかった回数を数えられない
    document.body.appendChild(sg);
  }, 400);
  // 設定の「音を直す」。新しい口に替えて、音を1つ鳴らす。さわった時に呼ぶこと
  // 音を始められたかを返す（2秒待ってもだめなら false）。本当に聞こえたかは分からないので、画面で聞く
  S.fix = function () { return new Promise(function (ok) { S.renew(); if (!S.on || !GA) return ok(false); var g = GA, n = 0; (function go() { if (g !== GA) return ok(false); if (g.state === 'running') { S.play('win'); return ok(true); } if (n++ < 20) setTimeout(go, 100); else ok(false); })(); }); };
  // 今の音の様子（親の画面・Claude が、離れた所から見て調べるため。enkaku.js が送る）。st＝口の状態、ck＝時計が進んでいるか（1進む・0止まった・u まだ見ていない）、se＝音の種類、rn＝口を作り直した回数、pl＝最後に効果音を鳴らそうとしてからの秒（聞こえた、の意味ではない）、rd＝次にさわると作り直す、bg＝今の曲、fl＝続けて何回起きなかったか、el＝別の鳴らし方（1鳴っている・0待っている）。fl と el は、起きなかった時だけ付く
  S.info = function () { var a = root.navigator && root.navigator.audioSession, B = root.Bgm, v = /\?v=(\d+)/.exec((root.document && document.querySelector('script[src*="clock.js"]') || {}).src || ''); return ['v' + (v ? v[1] : 0), 'st-' + (GA ? GA.state : 'none'), 'ck-' + (!GA || GA.state !== 'running' ? 0 : seenT < 0 ? 'u' : Date.now() - seenAt > 1500 ? 0 : 1), 'se-' + (a ? a.type : 'none'), 'rn-' + renewed, 'rd-' + (redo ? 1 : 0), 'pl-' + (played ? Math.min(9999, Math.round((Date.now() - played) / 1000)) : 'none'), 'bg-' + (B && B.now && B.now() || 'none')].concat(fails ? ['fl-' + Math.min(99, fails), 'el-' + (B && B.el && B.el() ? 1 : 0)] : []).join('.'); };
  S.notes = function (l) { S.unlock(); if (!GA || !S.on) return; l.forEach(function (n) { tone(n[1], n[0], n[2], 'square', 0.06, n[3]); }); };   // レースのホーンの試し聞き [[始まり, 高さ, 長さ, 終わりの高さ]]
  function seq(a, gap, d, type, v) { a.forEach(function (f, i) { tone(f, i * gap, d, type, v); }); }
  S.play = function (k) {
    if (!S.on || !GA) return; if (GA.state === 'running') played = Date.now(); try {
      if (k === 'tap') tone(620, 0, 0.06, 'triangle', 0.1);
      else if (k === 'hit') { noise(0.12, 0.3, 1400); tone(320, 0, 0.14, 'square', 0.07, 110); }
      else if (k === 'big') { noise(0.3, 0.4, 700); tone(220, 0, 0.35, 'square', 0.1, 55); }
      else if (k === 'rai') { noise(0.1, 0.45, 3200); noise(1.3, 0.5, 260); tone(70, 0.05, 0.9, 'sawtooth', 0.07, 38); }   // 雷
      else if (k === 'guard') { tone(1180, 0, 0.25, 'triangle', 0.16); tone(1770, 0, 0.3, 'triangle', 0.08); noise(0.06, 0.2, 3000); }
      else if (k === 'dodge') tone(420, 0, 0.18, 'sine', 0.16, 1300);
      else if (k === 'charge') tone(110, 0, 0.6, 'sawtooth', 0.08, 330);
      else if (k === 'gu') { tone(95, 0, 0.22, 'sawtooth', 0.09, 62); tone(78, 0.24, 0.16, 'sawtooth', 0.08, 110); tone(105, 0.42, 0.34, 'sawtooth', 0.09, 58); }   // おなかの鳴る音
      else if (k === 'heal') seq([523, 659, 880, 1047], 0.07, 0.2, 'sine', 0.12);
      else if (k === 'dig') { noise(0.09, 0.35, 900); tone(180, 0, 0.08, 'square', 0.05, 90); }
      else if (k === 'get') seq([784, 1175], 0.07, 0.14, 'triangle', 0.13);
      else if (k === 'coin') { tone(1319, 0, 0.07, 'square', 0.05); tone(1976, 0.06, 0.32, 'square', 0.055); tone(3951, 0.06, 0.2, 'sine', 0.03); }   // チャリン
      else if (k === 'stone') { tone(300, 0, 0.12, 'sine', 0.2, 760); noise(0.04, 0.14, 1800); tone(1568, 0.09, 0.16, 'triangle', 0.07); }   // ポン
      else if (k === 'item') { tone(520, 0, 0.1, 'sine', 0.16, 900); tone(1175, 0.08, 0.16, 'triangle', 0.09); }
      else if (k === 'put') { noise(0.05, 0.25, 500); tone(240, 0, 0.09, 'triangle', 0.16, 160); }
      else if (k === 'win') seq([523, 659, 784, 1047], 0.09, 0.2, 'square', 0.07);
      else if (k === 'friend') seq([523, 659, 784, 1047, 784, 1047, 1319], 0.11, 0.24, 'square', 0.07);
      else if (k === 'lose') seq([392, 330, 262], 0.16, 0.26, 'triangle', 0.12);
    } catch (e) {}
  };
  root.Clock = T; root.Sound = S;
})(this);
