// 離れた時・はじめの画面にもどった時に、音と声が残らないかの点検。 PLAYWRIGHT=… node asobu/test/tomaru.js [qaフォルダ]
// 声は、止めるまで終わらない物に替える（長い文を読んでいる途中と同じ）。本物の iPad の音は確かめられない
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.css': 'text/css' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', n, JSON.stringify(a), JSON.stringify(b)); } else console.log('ok', n); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch();
  async function page(small, live) {
    var cx = await br.newContext({ viewport: { width: 810, height: 1010 } }), p = await cx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', function (e) { bad++; console.log('NG', e.message); });
    await p.addInitScript(function () {
      window.TALK = 0; window.SAID = []; var cur = null, S = { getVoices: function () { return []; }, cancel: function () { var c = cur; cur = null; window.TALK = 0; if (c && c.onend) c.onend(); }, speak: function (u) { cur = u; window.TALK = 1; window.SAID.push(u.text); }, addEventListener: function () {} };
      Object.defineProperty(window, 'speechSynthesis', { value: S }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      var A = window.AudioContext; window.CTX = []; window.AudioContext = function () { var c = new A(); window.CTX.push(c); return c; };
      window.leave = function (h) { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return h; } }); document.dispatchEvent(new Event('visibilitychange')); };
      window.live = function () { return window.CTX.filter(function (c) { return c.state === 'running'; }).length; };
    });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async function (a) {
      var small = a[0];
      var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5);
      s.hero.name = 'アオ'; s.clear = 4; s.friends = ['p1']; s.friend = 'p1'; s.seen.intro = 1; C.setMath(s, 1, 1); C.setKanji(s, 1, 0); if (small) s.small = { age: 4, lv: {}, n: 0 }; if (a[1]) s.live = { k: a[1] }; await GameSave.put(s);
    }, [small, live]); await p.reload(); await p.waitForSelector('#go'); return p;
  }
  var hear = function (p) { return p.waitForFunction(function () { return live() && Bgm.now(); }).then(function () { return true; }, function () { return false; }); };
  try {
    for (var small of [false, true]) {
      var n = small ? '小さい子' : '小学生', p = await page(small); await p.click('#go'); await p.waitForSelector(small ? '.chm' : '#fd'); is(n + ' 曲が鳴る', await hear(p), true);
      // iPad のホーム画面に出る：何も読んでいない時・読んでいる時
      for (var talk of [false, true]) {
        await p.evaluate(function (t) { if (t) Yomi.say('ながい もんだいを よんでいる とちゅう'); leave(true); }, talk); await p.waitForTimeout(900);
        is(n + (talk ? ' 読んでいる時' : '') + ' 離れたら止まる', await p.evaluate(function () { return [live(), TALK]; }), [0, 0]);
        await p.evaluate(function () { Yomi.say('あとから'); Sound.unlock(); Bgm.play('shop'); Sound.renew(); }); await p.waitForTimeout(900); is(n + ' 離れている間は、起こしても鳴らない', await p.evaluate(function () { return [live(), TALK]; }), [0, 0]);
        await p.evaluate(function () { Bgm.play('town'); leave(false); }); await p.mouse.click(3, 3); is(n + ' もどると鳴る', await hear(p), true);
      }
      // 読んでいる途中で、はじめの画面へ
      if (small) { await p.click('[data-p=kazu]'); await p.waitForSelector('.cho,.chc'); await p.waitForTimeout(600); } {
        await p.evaluate(function () { document.querySelector('#end').click(); }); await p.waitForSelector('.endp'); await p.click('.endp button[data-i="1"]'); await p.waitForSelector('#hm'); await p.evaluate(function () { Yomi.say('まだ よんでいる'); }); await p.evaluate(function () { document.querySelector('#hm').dispatchEvent(new MouseEvent('click')); }); await p.waitForSelector('#go');
        is(n + ' 声が止まる', await p.evaluate(function () { return TALK; }), 0); await p.evaluate(function () { SAID.length = 0; }); await p.waitForTimeout(12000); is(n + ' 後から声が出ない', await p.evaluate(function () { return [TALK, SAID]; }), [0, []]); is(n + ' はじめの画面の曲', await p.evaluate(function () { return Bgm.now(); }), 'title');
      }
      await p.context().close();
    }
    // ゲームセンター・レース・自分の家から「おわる」→ はじめの画面。中の声・エンジンの音・曲が残らない
    for (var k of ['mini', 'race', 'tochi']) {
      p = await page(false, k); await p.evaluate(function () { window.OSC = 0; var s = AudioContext.prototype || {}; ['createOscillator', 'createBufferSource'].forEach(function (n) { var B = BaseAudioContext.prototype, f = B[n]; B[n] = function () { var o = f.call(this), st = o.start; o.start = function () { window.OSC++; o.addEventListener('ended', function () { window.OSC--; }); return st.apply(o, arguments); }; return o; }; }); });
      await p.click('#go'); await p.waitForSelector('.mi-games,.rc-pn .go,.tc-ui,.tc', { timeout: 40000 }); await p.waitForTimeout(1500); is(k + ' 曲が鳴る', await hear(p), true);
      if (k === 'race') { await p.click('.rc-pn .go'); await p.waitForTimeout(2500); }
      await p.evaluate(function () { Yomi.say('まだ よんでいる'); document.querySelector('#end').dispatchEvent(new MouseEvent('click')); }); await p.waitForSelector('.endp'); await p.click('.endp button[data-i="1"]'); await p.waitForSelector('#hm'); await p.click('#hm'); await p.waitForSelector('#go'); await p.waitForTimeout(3000);
      is(k + ' 残る音は、はじめの画面の曲だけ', await p.evaluate(function () { return [TALK, Bgm.now(), OSC]; }), [0, 'title', 1]);
      await p.evaluate(function () { leave(true); }); await p.waitForTimeout(700); is(k + ' 離れたら止まる', await p.evaluate(function () { return live(); }), 0); await p.context().close();
    }
  } catch (e) { bad++; console.log('NG とまった', e.stack.slice(0, 500)); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
