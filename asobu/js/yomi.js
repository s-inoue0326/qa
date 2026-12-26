// おんどくの部品。聞こえた文と照らし合わせて、読めた まとまりを返す。画面・保存・コインには触らない。文は data/yomi.json
// 声も、聞き取った文も、この部品からは外へ出さない（返すのは「どこまで読めたか」だけ）。聞き取りはブラウザの音声認識なので、端末によっては声が Apple や Google へ送られる
(function (root) {
  'use strict';
  function kana(s, k) {
    s = String(s || '').normalize('NFKC').replace(/[\s、。,.!?「」・…]/g, '');
    Object.keys(k || {}).sort(function (a, b) { return b.length - a.length; }).forEach(function (x) { s = s.split(x).join(k[x]); });
    return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }
  function dist(a, b) {
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return p[b.length];
  }
  function hits(seg, txt) {   // 短い言葉は ぴったりだけ。5文字からは1文字ちがいまで（子供の声の聞きまちがい）
    var o = [];
    seg.slice(1).forEach(function (k) { var ok = k.length >= 5 ? 1 : 0; for (var s = 0; s < txt.length; s++) for (var L = k.length - ok; L <= k.length + ok; L++) if (s + L <= txt.length && dist(k, txt.substr(s, L)) <= ok) o.push([s, s + L]); });
    return o;
  }
  function match(t, heard) {   // 順番を守って、いちばん多く見つかる組み合わせ
    var txt = kana(heard, t.k).slice(-300), H = t.s.map(function (x) { return hits(x, txt); }), memo = {};
    return (function go(i, pos) {
      if (i === H.length) return [0, []]; var key = i + '_' + pos; if (memo[key]) return memo[key];
      var r = go(i + 1, pos), best = [r[0], [false].concat(r[1])], end = Infinity; H[i].forEach(function (h) { if (h[0] >= pos && h[1] < end) end = h[1]; });
      if (end < Infinity) { r = go(i + 1, end); if (r[0] + 1 >= best[0]) best = [r[0] + 1, [true].concat(r[1])]; } return memo[key] = best;
    })(0, 0)[1];
  }
  function SR() { return root.SpeechRecognition || root.webkitSpeechRecognition; }
  // 聞き始める。かならず ボタンを押した その場で呼ぶ（間に await を入れると iPad で断られることがある）。
  // done＝前に読めた まとまり（同じ文の読みなおしで引きつぐ）。on.change(done)＝色が増えた、on.end({ full, done, got, code })＝終わり（1回だけ）。返り値の stop() で終える
  function listen(t, done, on, limit) {
    done = t.s.map(function (_, i) { return !!(done && done[i]); }); var live = true, rec = null, prev = '', now = '', again = 0, got = false, code = '', timer = setTimeout(stop, limit || 45000);
    function hide() { if (root.document.hidden) stop(); }
    function stop() {
      if (!live) return; live = false; clearTimeout(timer); if (root.document) root.document.removeEventListener('visibilitychange', hide); var r = rec; rec = null; try { r && r.stop(); } catch (e) {}
      on.end({ full: done.every(Boolean), done: done, got: got, code: got ? '' : code });
    }
    function begin() {
      var r = rec = new (SR())(), t0 = Date.now(), heard = false; r.lang = 'ja-JP'; r.continuous = true; r.interimResults = true;
      r.onresult = function (e) {
        if (r !== rec) return; var s = '', add = false; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; if (s) { heard = got = true; again = 0; } now = s;
        match(t, prev + now).forEach(function (x, i) { if (x && !done[i]) done[i] = add = true; });   // 一度ついた色は消さない
        if (add) on.change(done.slice()); if (done.every(Boolean)) stop();
      };
      r.onerror = function (e) { if (r === rec && e.error !== 'aborted' && e.error !== 'no-speech') code = e.error; };
      r.onend = function () { if (r !== rec) return; prev += now; now = ''; if (code || (!heard && Date.now() - t0 < 1500) || ++again > 4) return stop(); try { begin(); } catch (e) { stop(); } };   // だまると切れるので、続きから聞きなおす
      r.start();
    }
    if (root.document) root.document.addEventListener('visibilitychange', hide);
    try { begin(); } catch (e) { code = 'service-not-allowed'; setTimeout(stop, 0); }
    return { stop: stop };
  }
  // つぎの文。学年の中で、読んだ回数（seen[id]）がいちばん少ないもの。同じなら前から
  function pick(texts, g, seen) { var l = texts.filter(function (t) { return t.g === g; }); if (!l.length) l = texts; return l.slice().sort(function (a, b) { return ((seen || {})[a.id] || 0) - ((seen || {})[b.id] || 0); })[0]; }
  root.GameYomi = { can: function () { return !!SR(); }, match: match, listen: listen, pick: pick };
})(typeof window === 'undefined' ? globalThis : window);
