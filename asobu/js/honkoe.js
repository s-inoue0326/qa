// 声で話す（本スターファームの会話だけ）。端末の聞き取り（SpeechRecognition）を使い、「話し終わった」を押すまで聞き続ける。声は保存しない
// 決まり：
//   ・Android の Chrome だけ。声を字にするために、声は Google へ送られる。はじめはボタンを出さず、おうちの人が確認して入れた端末だけに出す（localStorage hon_koe）
//   ・iPad には出さない（家の iPad 第6世代は、聞き取りが1秒で止まった。本人の試し 2026-12-26）
//   ・音の大きさは測らない（Android では、マイクを2つの所から同時に使えないことがある）。うなずくのは、言葉が本当に届いた時だけ
//   HonKoe.can() 出せる端末か ／ on() 入れてあるか ／ set(v) ／ start(f, live) → { stop() } 。live()＝話す画面がまだ出ているか。画面が変わった時・隠れた時は、自分で止まる（マイクを残さない）。f({ st, t }) の st＝'wait' 待っている・'sound' 音がした・'word' 言葉が届いた・'quiet' 10秒届かない・'ng' 使えない、'off' 親のリモコンや夜の画面が出たので止めた（t が理由）
(function (root) {
  'use strict';
  var R = root.SpeechRecognition || root.webkitSpeechRecognition, K = 'hon_koe', QUIET = 10000, WHY = { 'not-allowed': 'マイクが使えないよ。おうちの人に見てもらってね。', 'service-not-allowed': 'この端末では、声を聞けないみたい。', 'audio-capture': 'マイクが見つからないよ。', network: '電波が弱くて、声を聞けないみたい。', 'language-not-supported': 'この端末では、声を聞けないみたい。' };
  var H = { can: function () { return !!R && /Android/i.test((root.navigator || {}).userAgent); }, on: function () { try { return H.can() && localStorage.getItem(K) === '1'; } catch (e) { return false; } }, set: function (v) { try { if (v) localStorage.setItem(K, '1'); else localStorage.removeItem(K); } catch (e) { console.error(e); } } };
  // 聞き取りの結果をつなぐ。Android は、同じ言葉を少しずつ長くして何度も返すことがあるので、前の続きなら置きかえる
  H.join = function (l) { var o = []; l.forEach(function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t) return; var p = o[o.length - 1]; if (p && t.indexOf(p) === 0) o[o.length - 1] = t; else if (!p || p.indexOf(t) !== 0 && p !== t) o.push(t); }); return o.join('、'); };
  H.start = function (f, live) {
    var old = [], now = '', r = null, end = false, last = Date.now(), st = 'wait', born = 0, fast = 0, tm = setInterval(function () { if (gone()) return stop(); if (!end && shut()) return f({ st: 'off', t: '', text: stop() }); if (!end && st !== 'quiet' && Date.now() - last > QUIET) say('quiet'); }, 500);
    function gone() { return !!live && !live(); }
    function hid() { if (!document.hidden || end) return; var t = stop(); if (!gone()) f({ st: 'ng', t: '聞くのを止めたよ。もう一度「声で話す」を押してね。', text: t }); }   // 別のアプリへ移った・画面が消えた
    function shut() { return ['Rimocon', 'Yoru', 'Ochi'].some(function (k) { return root[k] && root[k].on && root[k].on(); }); }   // 遊びを止める画面が上に出ている
    function text() { return H.join(old.concat(now ? [now] : [])); }
    function say(s) { st = s; f({ st: s, t: text() }); }
    function go() {
      if (end) return; if (gone()) return stop(); if (shut()) return; r = new R(); r.lang = 'ja-JP'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; born = Date.now(); var me = r;
      r.onsoundstart = r.onspeechstart = function () { if (me === r && !end && st !== 'word') say('sound'); };
      r.onresult = function (e) { if (me !== r || end) return; var l = []; for (var i = 0; i < e.results.length; i++) l.push(e.results[i][0].transcript); var t = H.join(l), was = now; now = t; if (t && t !== was) { last = Date.now(); say('word'); } };
      r.onerror = function (e) { if (me !== r || end) return; if (WHY[e.error]) { stop(); f({ st: 'ng', t: WHY[e.error], text: text() }); } };   // no-speech・aborted は、終わりの合図のあとに始め直す
      r.onend = function () { if (me !== r || end) return; if (now) { old.push(now); now = ''; } fast = Date.now() - born < 1500 ? fast + 1 : 0; if (fast > 5) { stop(); return f({ st: 'ng', t: '声を聞く所が、すぐに止まってしまうよ。書いて教えてね。', text: text() }); } setTimeout(go, fast ? 600 : 150); };
      try { r.start(); } catch (e) { console.error(e); stop(); f({ st: 'ng', t: '声を聞けないみたい。書いて教えてね。', text: text() }); }
    }
    function stop() { if (end) return text(); end = true; clearInterval(tm); document.removeEventListener('visibilitychange', hid); var t = text(); try { r && r.abort(); } catch (e) {} return t; }
    document.addEventListener('visibilitychange', hid); f({ st: 'wait', t: '' }); go(); return { stop: stop };
  };
  if (typeof module !== 'undefined') module.exports = H; else root.HonKoe = H;
})(typeof window === 'undefined' ? globalThis : window);
