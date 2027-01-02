// カメラの映像を、止まらせない部品（宿題を撮る toru/・本だな honsha.js・レースのQR link.js が使う）
// iPad の Safari は、ページが何もしなくてもカメラを止める事がある（アドレス欄のカメラの絵に斜線が付き、映像が真っ黒になる。本人の写真 2026-12-29 7:47）
// 止まったカメラは、ページからは動かせない。一度切って、開き直す（WebKit bug 269846・272704 で報告されている直り方）
//   var c = Cam.hold({ video, box, get: function (n) → Promise<MediaStream>（n＝続けて何回目のつなぎ直しか）,
//                      ok: function (初めてか), lost: function (わけ), stuck: function (), fail: function (e) })
//   c.live … 映っているか（撮る前に必ず見る）  c.close() … 終わる  Cam.black(canvas) … 真っ黒な絵か
// 自動のつなぎ直しは続けて2回まで。だめなら、box に「もういちど カメラ」の大きいボタンを出す。撮った写真には触らない
// soto: function () を渡すと、その下に「いつもの カメラで とる」も出す。ページの中の映像が止まっていても、iPad のカメラは別に開くので撮れる（本人の写真 2027-01-02 9:50：開いた時から真っ黒で、3回つなぎ直しても映らなかった）
(function (root) {
  'use strict';
  var D = document, K = { tick: 400, mute: 900, first: 6000, dead: 2500, wait: 800, tries: 2, calm: 10000, froze: 4000, again: 30000 }, Cam = root.Cam = {};
  Cam.K = K;
  var ST = 'width:100%;min-height:96px;padding:12px 10px;font-size:clamp(20px,6vw,26px);font-weight:900;white-space:nowrap;border-radius:20px;border:4px solid #fff;color:#fff;box-shadow:0 6px 0 rgba(0,0,0,.35);';
  function cut(s) { if (s) s.getTracks().forEach(function (t) { t.stop(); }); }
  function note(why, v, n, t) { try { var l = JSON.parse(localStorage.getItem('cam_log') || '[]'); l.push({ t: new Date().toISOString(), w: why, n: n, s: v.videoWidth + 'x' + v.videoHeight, m: t ? (t.muted ? 1 : 0) : -1, r: t ? t.readyState : '' }); localStorage.setItem('cam_log', JSON.stringify(l.slice(-20))); } catch (e) {} }   // 何が起きたかを、この端末に20回分だけ残す（控え hikae.js で届く。入るのは時こく・わけ・何回目か・映像の大きさだけ）
  Cam.black = function (c) { var s = D.createElement('canvas'), x = s.getContext('2d'), d, i, m = 0; s.width = s.height = 16; x.drawImage(c, 0, 0, 16, 16); d = x.getImageData(0, 0, 16, 16).data; for (i = 0; i < d.length; i += 4) m = Math.max(m, d[i], d[i + 1], d[i + 2]); return m < 6; };
  Cam.hold = function (o) {
    var v = o.video, st = null, tr = null, gen = 0, n = 0, since = 0, muted = 0, seen = 0, frames = 0, last = 0, froze = 0, on = false, no = false, first = true, end = false, btn = null, te = false, me = { get live() { return on && shown(); } };   // live＝今、絵が来ているか。Safari が止めた瞬間から false（切ると決めるのは、その0.9秒後）。no＝カメラを断られた
    function off() { gen++; on = false; cut(st); if (st) v.srcObject = null; st = tr = null; }   // 止めた映像を持ったままにしない（古い iPad のメモリ）
    function hide() { if (btn) btn.remove(); btn = null; }
    function count(g) { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(function () { if (g !== gen) return; frames++; count(g); }); }
    function shown() { return !!tr && tr.readyState === 'live' && !tr.muted && v.videoWidth > 0 && v.readyState >= 2; }
    async function go() {
      off(); hide(); var g = gen, s, t0, md; try { s = await o.get(n); } catch (e) { if (end) return; if (e && e.name === 'NotAllowedError') no = e; if (g !== gen) return; console.error(e); note('ng-' + (e && e.name), v, n); if (first) { me.close(); return o.fail(e); } if (no) return stuck(); return again(); }   // 断られた後は、ボタンを押すまで聞き直さない
      if (end || g !== gen) return cut(s);
      st = s; tr = s.getVideoTracks()[0]; v.srcObject = s; var p = v.play(); if (p && p.catch) p.catch(function () {}); t0 = md = Date.now();
      while (!shown()) { await new Promise(function (ok) { setTimeout(ok, 100); }); if (end || g !== gen) return; if (!tr.muted) md = Date.now(); if (tr.readyState === 'ended' || Date.now() - md > K.dead && !te || Date.now() - t0 > K.first) { note('no-picture', v, n, tr); off(); if (o.lost) o.lost('no-picture'); return again(); } }   // 止められたまま（muted）なら、6秒は待たずに開き直す。手で押した時（te）は、遅い iPad のために6秒待つ
      if (n) note('back', v, n, tr); on = true; no = te = false; since = Date.now(); muted = 0; frames = seen = 0; last = Date.now(); count(g); var f = first; first = false; o.ok(f);
    }
    function again() { if (n >= K.tries) return stuck(); n++; var g = gen; setTimeout(function () { if (!end && g === gen) go(); }, K.wait * n); }
    function stuck() {
      var bt = function (c, t, k) { var b = D.createElement('button'); b.type = 'button'; b.className = c + ' noic'; b.textContent = t; b.style.cssText = ST + k; btn.appendChild(b); return b; };
      note('stuck', v, n); off(); hide(); btn = D.createElement('div'); btn.className = 'camb'; var cs = D.createElement('style'); cs.textContent = '.camb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;width:min(340px,84%);display:flex;flex-direction:column;gap:18px}@media(max-height:480px){.camb{top:58%;flex-direction:row;width:min(620px,92%)}.camb button{flex:1;min-width:0}}'; btn.appendChild(cs);   /* 背の低い画面（横向き）では横に並べる。たてだと、上のページの切りかえに重なる */
      bt('cam-r', '📷 もういちど カメラ', 'background:#ff8a1f').addEventListener('click', function () { n = K.tries; no = false; te = true; if (o.lost) o.lost('tap'); go(); });
      if (o.soto) bt('cam-s', '📱 いつもの カメラ', 'background:#1f7ae0').addEventListener('click', function () { note('soto', v, n); o.soto(); });
      o.box.appendChild(btn); if (o.stuck) o.stuck();
    }
    function lost(why) { note(why, v, n, tr); if (Date.now() - since > K.calm) n = 0; off(); if (o.lost) o.lost(why); again(); }
    var sg = ''; function moved() { var s = D.createElement('canvas'), x = s.getContext('2d'), a = sg; s.width = s.height = 24; try { x.drawImage(v, 0, 0, 24, 24); sg = [].join.call(x.getImageData(0, 0, 24, 24).data); } catch (e) { return false; } return !!a && a !== sg; }   // 絵が動いているか。知らせ（requestVideoFrameCallback）だけが止まる事もあるので、絵でも見る
    function look() {
      if (end || D.hidden || !on || !tr) return; var now = Date.now();
      if (tr.readyState === 'ended') return lost('ended');
      if (tr.muted) { muted = muted || now; if (now - muted > K.mute) lost('muted'); return; } muted = 0;   // 一瞬だけ止まって、自分でもどる事もある
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      if (frames !== seen) { seen = frames; last = now; } else if (now - last > K.froze / 2 && moved()) last = now; else if (v.requestVideoFrameCallback && now - last > K.froze && now - froze > K.again) { froze = now; lost('froze'); }   // 絵が進まない・はじめから来ない時。まちがって切り続けないように、30秒に1回まで
    }
    function vis() { if (end) return; if (no) { if (!D.hidden && !btn && !on) { if (first) { var e = no; me.close(); return o.fail(e); } stuck(); } return; } if (D.hidden) { off(); hide(); if (o.lost) o.lost('hidden'); } else if (!st) { n = 0; go(); } }   // 見えない間は切る。もどったら、つなぎ直す
    var tm = setInterval(look, K.tick); D.addEventListener('visibilitychange', vis);
    me.close = function () { if (end) return; end = true; clearInterval(tm); D.removeEventListener('visibilitychange', vis); off(); hide(); v.srcObject = null; };
    go(); return me;
  };
})(this);
