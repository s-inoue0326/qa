// 音量の点検。本物の clock.js・music.js を動かし、口から出る音を書き出して大きさを測る（iPad のスピーカーの聞こえ方は確かめられない）。PLAYWRIGHT=… node asobu/test/onryou.js [qaフォルダ] [くらべる前の版のフォルダ]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
function is(n, a) { if (!a) { bad++; console.log('NG', n); } else console.log('ok', n); }
async function measure(br, ROOT) {
  if (!fs.existsSync(path.join(ROOT, 'asobu/js/music.js'))) throw new Error('qa フォルダではない：' + ROOT);
  var srv = http.createServer(function (q, r) { var u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><body><script src="/asobu/js/clock.js"></script><script src="/asobu/js/music.js"></script><script src="/asobu/js/yomi.js"></script></body>'); } fs.readFile(path.join(ROOT, decodeURIComponent(u)), function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(function (ok) { srv.listen(0, ok); }); var p = await require('./chizu.js')(await br.newPage()); p.on('console', function (m) { if (m.type() === 'error') console.log('page:', m.text().slice(0, 300)); }); p.on('pageerror', function (e) { bad++; console.log('NG', e.message); });
  await p.addInitScript(function () {   // 口を、早回しで書き出せる口（OfflineAudioContext）に替える
    window.VOL = []; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: function () { return [{ lang: 'ja-JP' }]; }, cancel: function () {}, resume: function () {}, speak: function (u) { VOL.push(u.volume); setTimeout(function () { u.onend && u.onend(); }, 5); } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; this.volume = 1; };
    window.AudioContext = function () { var c = new OfflineAudioContext(1, 44100 * 14, 44100); Object.defineProperty(c, 'state', { value: 'running' }); c.close = c.resume = c.suspend = function () { return Promise.resolve(); }; return c; };
  });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/');
  var R = await p.evaluate(async function () {
    var out = {}, sleep = function (m) { return new Promise(function (r) { setTimeout(r, m); }); };
    async function one(name, f, skip) { Bgm.on = false; Bgm.play('none'); Bgm.refresh(); Sound.renew(); await f(); var c = Sound.ctx(), b = await OfflineAudioContext.prototype.startRendering.call(c), x = b.getChannelData(0).subarray((skip || 0) * 44100), pk = 0, best = 0, w = 17640, s = 0, i; for (i = 0; i < x.length; i++) { pk = Math.max(pk, Math.abs(x[i])); s += x[i] * x[i]; if (i >= w) s -= x[i - w] * x[i - w]; best = Math.max(best, s / w); } out[name] = [20 * Math.log10(pk), 10 * Math.log10(best)]; }
    for (var k of ['tap', 'hit', 'big', 'guard', 'dodge', 'charge', 'heal', 'dig', 'get', 'put', 'win', 'friend', 'lose']) await one('効果音 ' + k, function () { Sound.play(k); });
    async function song(n, o) { await one('音楽 ' + n + (o || ''), async function () { Bgm.small = Sound.low = /小/.test(o); Bgm.hush(/問/.test(o)); Bgm.on = true; Bgm.play(n); Bgm.refresh(); for (var i = 0; i < 200 && Bgm.now() !== n; i++) await sleep(50); if (Bgm.now() !== n) throw new Error('曲が始まらない ' + n); }, 1); Bgm.small = Sound.low = false; Bgm.hush(false); }
    for (var n of Object.keys(Bgm.LOOP)) await song(n); await song('town', '（問題中）'); await song('town', '（小さい）'); await song('town', '（小さい・問題中）');
    Bgm.on = false; await one('効果音 big（小さい）', function () { Sound.low = true; Sound.play('big'); }); Sound.low = false;
    // 別の鳴らし方（口が起きない iPad で、曲だけ Audio の部品で鳴らす。music.js の elTick）。音量を変えられない部品なので、渡された mp3 そのものの大きさを測る
    if (Bgm.quiet) { var stuck = Sound.stuck, A = window.Audio, el = null; Sound.stuck = function () { return true; }; window.Audio = function () { el = this; this.paused = true; this.currentTime = 0; this.addEventListener = function () {}; this.play = function () { this.paused = false; return Promise.resolve(); }; this.pause = function () { this.paused = true; }; };
      async function elsong(n, o) { Bgm.on = false; Bgm.play('none'); Bgm.refresh(); Bgm.small = Sound.low = /小/.test(o); Bgm.hush(/問/.test(o)); Bgm.on = true; if (el) { el.src = ''; el.paused = true; } Bgm.play(n); Bgm.refresh(); for (var i = 0; i < 200 && !(el && el.src && !el.paused); i++) { await sleep(25); Bgm.refresh(); } if (!el || !el.src) throw new Error('別の鳴らし方で曲が始まらない ' + n);
        var a = await (await fetch(el.src)).arrayBuffer(); await one('別 ' + n + (o || ''), async function () { var G = Sound.ctx(), s = G.createBufferSource(), d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'destination').get.call(G); s.buffer = await G.decodeAudioData(a); s.connect(d); s.start(); }, 1); Bgm.small = Sound.low = false; Bgm.hush(false); }
      for (n of Object.keys(Bgm.LOOP)) await elsong(n); await elsong('town', '（問題中）'); await elsong('town', '（小さい）'); await elsong('town', '（小さい・問題中）'); Sound.stuck = stuck; window.Audio = A; }
    Bgm.on = false; await Yomi.say('こんにちは'); Sound.low = true; await Yomi.say('こんにちは'); Sound.low = false; var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); return { out: out, vol: VOL };
  }); await p.close(); srv.close(); return R;
}
(async function () {
  var br = await pw.chromium.launch(); try {
    var a = await measure(br, path.resolve(process.argv[2] || path.join(__dirname, '../..'))), b = process.argv[3] && await measure(br, path.resolve(process.argv[3])), f = function (x) { return x.toFixed(1).padStart(6); };
    console.log('[いちばん高い所, 0.4秒の平均の最大] dB' + (b ? '　前 → 後（平均の差）' : '')); Object.keys(a.out).forEach(function (k) { var x = a.out[k], y = b && b.out[k]; console.log((y ? f(y[0]) + f(y[1]) + '  → ' : '') + f(x[0]) + f(x[1]) + (y ? '  (' + f(x[1] - y[1]) + ')' : '') + '  ' + k); }); console.log('声の大きさ（ふつう・小さい・鳴らさない）', b ? JSON.stringify(b.vol) + ' → ' : '', JSON.stringify(a.vol));
    var o = a.out; Object.keys(o).forEach(function (k) { if (!(o[k][0] < -12)) is('大きすぎない ' + k, false); if (!(o[k][0] > -40)) is('聞こえる大きさ ' + k, false); }); is('どの音も、最大の4分の1（-12dB）より小さく、消えてもいない', !bad);
    var el = Object.keys(o).filter(function (k) { return /^別 /.test(k); }), far = el.filter(function (k) { return !(Math.abs(o[k][1] - o[k.replace('別 ', '音楽 ')][1]) < 1.5); }); if (el.length) is('別の鳴らし方の曲も、ふつうの鳴らし方と同じ大きさ（差 1.5dB まで、' + el.length + '通り）' + far.join(), !far.length);
    is('問題中は音楽が小さい', o['音楽 town（問題中）'][1] < o['音楽 town'][1] - 4); is('「小さい」は、ふつうより小さい', o['音楽 town（小さい）'][1] < o['音楽 town'][1] - 2 && o['効果音 big（小さい）'][1] < o['効果音 big'][1] - 2);
    is('声も下がり、鳴らさない声は0のまま', a.vol[0] === 0.5 && Math.abs(a.vol[1] - 0.4) < 1e-6 && a.vol[2] === 0);
  } catch (e) { bad++; console.log('NG とまった', e.stack.slice(0, 600)); }
  await br.close(); console.log(bad ? 'NG ' + bad : 'OK 音量'); process.exit(bad ? 1 : 0);
})();
