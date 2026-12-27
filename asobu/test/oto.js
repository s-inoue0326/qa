// 音が止まったままにならないかの点検。iPad の Safari で起きる止まり方を、まねて作る（本物の Safari の音は確かめられない）。PLAYWRIGHT=… node asobu/test/oto.js [qaフォルダ]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', n, JSON.stringify(a), JSON.stringify(b)); } else console.log('ok', n); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), cx = await br.newContext({ viewport: { width: 810, height: 1010 }, hasTouch: true }), p = await cx.newPage(); await cx.addInitScript(function () { var t = 'auto'; window.SES = []; Object.defineProperty(navigator, 'audioSession', { configurable: true, value: { get type() { return t; }, set type(v) { t = v; SES.push(v + (window.Sound && Sound.ctx() ? '後' : '前')); } } }); }); p.setDefaultTimeout(9000); p.on('pageerror', function (e) { bad++; console.log('NG', e.message); });
  try {
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    var tap = function () { return p.touchscreen.tap(400, 300); }, wait = function (f, a) { return p.waitForFunction(f, a, { timeout: 6000 }).then(function () { return true; }, function () { return false; }); };
    var up = function () { return wait(function () { var c = Sound.ctx(); return c && c.state === 'running' && Bgm.now() === 'title'; }); }, mark = function () { return p.evaluate(function () { window.C0 = Sound.ctx(); }); }, same = function () { return p.evaluate(function () { return window.C0 === Sound.ctx(); }); };
    is('さわる前は「押すと音が出る」を出す', await wait(function () { return document.querySelector('#otob'); }), true); await p.click('#otob'); is('押すと鳴って、お知らせが消える', [await up(), await wait(function () { return !document.querySelector('#otob'); })], [true, true]);
    await tap(); is('はじめの音', await up(), true);
    await mark(); await p.evaluate(function () { return Sound.ctx().suspend(); }); await tap(); is('止められても、さわれば起きる', [await up(), await same()], [true, true]);
    // 消音の iPad でも鳴るように、音の種類を「再生」にする。口を作る前に決める（本人 12-27 19:14「音が出ない」）
    is('音の種類は、口を作る前に「再生」', await p.evaluate(function () { return [navigator.audioSession.type, SES[0]]; }), ['playback', 'playback前']);
    await p.evaluate(function () { Sound.on = Bgm.on = false; Sound.unlock(); }); is('音楽も効果音も切ったら、「再生」をやめる', await p.evaluate(function () { return navigator.audioSession.type; }), 'auto'); await p.evaluate(function () { Sound.on = Bgm.on = true; }); await tap(); is('入れたら、また「再生」', [await up(), await p.evaluate(function () { return navigator.audioSession.type; })], [true, 'playback']);
    // 音を直す。動いているのに聞こえない時も、新しい口に替えて鳴らす
    await mark(); await p.evaluate(function () { var b = document.createElement('button'); b.id = 'fx'; b.style.cssText = 'position:fixed;left:0;top:0;width:60px;height:60px;z-index:999'; b.onclick = function () { b.remove(); window.N0 = 0; var c = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { N0++; return c.call(this); }; Sound.fix(); }; document.body.appendChild(b); }); await p.click('#fx'); is('音を直す：新しい口で、音と曲が鳴る', [await up(), await same(), await wait(function () { return N0 >= 4; })], [true, false, true]);
    is('音の様子を1行で出す', await p.evaluate(function () { return /^v\d+\.st-running\.ck-1\.se-playback\.rn-\d+\.pl-\d+\.bg-title$/.test(Sound.info()) || Sound.info(); }), true);
    // 起こしても起きない（interrupted のまま）
    await p.evaluate(function () { var c = Sound.ctx(); c.resume = function () { return Promise.reject(new Error('no')); }; return c.suspend(); }); await tap(); await p.waitForTimeout(700); await tap(); is('起きなければ作り直す', [await up(), await same()], [true, false]);
    // 「動いている」のに時計が進まない
    await mark(); await p.evaluate(function () { var t = Sound.ctx().currentTime; Object.defineProperty(Sound.ctx(), 'currentTime', { get: function () { return t; } }); }); await p.waitForTimeout(2300); await tap(); is('時計が止まったら作り直す', [await up(), await same()], [true, false]);
    // 別のアプリからもどる
    await mark(); await p.evaluate(function () { var h = true; Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return h; } }); document.dispatchEvent(new Event('visibilitychange')); window.show = function () { h = false; document.dispatchEvent(new Event('visibilitychange')); }; }); is('離れたら止まる', await wait(function () { return Sound.ctx().state === 'suspended'; }), true);
    await p.evaluate(function () { show(); }); is('もどったら、さわる前に起きる', [await up(), await same()], [true, true]); await tap(); is('もどって最初にさわると作り直す', [await up(), await same()], [true, false]); await mark(); await tap(); await tap(); is('その後は作り直さない', await same(), true);
    // 曲を開く途中で止まる
    await p.evaluate(function () { var n = Date.now, d = 0; Date.now = function () { return n() + d; }; Sound.ctx().decodeAudioData = function () {}; Bgm.play('shop'); setTimeout(function () { delete Sound.ctx().decodeAudioData; d = 20000; }, 900); }); is('開きかけの曲をやり直す', await wait(function () { return Bgm.now() === 'shop'; }), true);
    // 読み上げの後に、音楽が小さいままにならない。はじめが絵だけの時に止めても
    var T = await p.evaluate(async function () { var log = [], t = Bgm.talk; Bgm.talk = function (v) { log.push(v); t(v); }; Yomi.ok = Yomi.ok; Yomi.say([{ t: '🍎', el: document.querySelector('#go') }, 'りんご']); await new Promise(function (r) { setTimeout(r, 100); }); Yomi.stop(); Yomi.stop(); Bgm.talk = t; return log; }); is('読み上げをやめたら、音楽がもどる', T.length % 2 === 0 && T[T.length - 1] !== true, true); if (!T.length) console.log('（この端末は声が無いので、読み上げは通っていない）');
  } catch (e) { bad++; console.log('NG とまった', e.stack.slice(0, 600)); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK 音'); process.exit(bad ? 1 : 0);
});
