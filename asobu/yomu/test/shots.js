// PLAYWRIGHT=… node asobu/yomu/test/shots.js <qaフォルダ> <出力先> … 音声認識を模型に替えて、動きと見た目を3サイズで見る
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright');
var ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/yomu_shots', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': /js$/.test(f) ? 'text/javascript' : 'text/html' }); r.end(b); }); });
// window.PLAN＝1回の聞き取りごとの台本。文字列＝とちゅうの結果、{error}＝失敗。最後まで行くと、だまって切れたことにする
function mock() {
  window.PLAN = []; window.LIVE = 0;
  function R() {} R.prototype.start = function () { var me = this, p = window.PLAN.shift() || [], i = 0; window.LIVE++; me.x = 0;
    (function step() { if (me.x) return; if (i >= p.length) { if (p.hold) return; return me.stop(); } var v = p[i++]; if (v.error) { me.onerror({ error: v.error, message: v.message || '' }); return me.stop(); } me.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: v }], { isFinal: i === p.length })] }); setTimeout(step, 60); })(); };
  R.prototype.stop = R.prototype.abort = function () { if (this.x) return; this.x = 1; window.LIVE--; var me = this; setTimeout(function () { me.onend(); }, 5); };
  window.SpeechRecognition = window.webkitSpeechRecognition = R;
}
function check() { var o = [], W = innerWidth; if (document.documentElement.scrollWidth > W + 1) o.push('横スクロール'); document.querySelectorAll('button,#text span,.box').forEach(function (e) { var r = e.getBoundingClientRect(); if (!r.width) return; if (r.left < 0 || r.right > W) o.push('はみ出し:' + e.textContent); if (e.tagName === 'BUTTON' && r.height < 44) o.push('小さい:' + e.textContent); if (e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON') o.push('切れ:' + e.textContent); }); return o; }
(async function () {
  await new Promise(function (k) { srv.listen(0, k); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/yomu/', br = await pw.chromium.launch();
  function ok(c, m) { if (!c) { bad++; console.log('NG', m); } }
  for (var z of [['iPad縦', 820, 1180], ['iPad横', 1180, 820], ['スマホ', 390, 844], ['スマホ横', 844, 390]].filter(function (x) { return !process.argv[4] || x[0] === process.argv[4]; })) {
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, hasTouch: true }), p = await cx.newPage(), out = [];
    p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); }); p.on('request', function (r) { if (r.url().indexOf(url)) out.push(r.url()); });
    var shot = async function (k) { var c = await p.evaluate(check); if (c.length) { bad++; console.log('?', z[0], k, c.join(' / ')); } await p.screenshot({ path: OUT + '/' + z[0] + '_' + k + '.jpg', type: 'jpeg', quality: 80, fullPage: true }); };
    var read = async function (plan, wait) { await p.evaluate(function (x) { window.PLAN = x; }, plan); await p.click('#mic'); await p.waitForTimeout(wait || 700); };
    var oks = function () { return p.locator('#text .ok').count(); }, say = function () { return p.textContent('#say'); };
    await p.addInitScript(mock); await p.goto(url); await shot('1はじめ'); await p.click('#agree'); await shot('2まえ');
    await p.evaluate(function () { window.PLAN = [Object.assign(['大きな', '大きな犬が', '大きな犬が公園で'], { hold: 1 })]; }); await p.click('#mic'); await p.waitForTimeout(400); ok(await oks() === 3, 'とちゅうの色'); await p.screenshot({ path: OUT + '/' + z[0] + '_画面.jpg', type: 'jpeg' }); await shot('3とちゅう');
    await p.click('#mic'); await p.waitForTimeout(100); ok(/3こ/.test(await say()), 'おわる'); ok(await p.evaluate('LIVE') === 0, 'マイクが閉じる');
    await read([['大きな犬が'], ['公園でボールを'], ['追いかけています']]); ok(await oks() === 5 && /さいごまで/.test(await say()), 'だまって切れても続きから'); await shot('4ぜんぶ');
    await read([['大きな犬が公園でボールを追いかけています']]); ok(/使えそう/.test(await p.textContent('#sum')), '3回の判定'); ok(await p.evaluate('LIVE') === 0, 'マイクが閉じる2');
    await read([[{ error: 'service-not-allowed' }]]); ok(await p.locator('#err').isVisible(), '使えないとき'); await shot('5つかえない');
    var ab = { error: 'aborted', message: 'Siri and Dictation are disabled' };
    await read([[ab], [ab]], 1200); ok(/すぐに止まりました/.test(await p.textContent('#err')) && /disabled/.test(await p.textContent('#err')) && await p.evaluate('LIVE') === 0 && await p.evaluate('PLAN.length') === 0, 'Safari の失敗の理由'); await shot('7すぐ止まる');
    await read([[ab], ['大きな犬が公園でボールを追いかけています']], 1200); ok(await oks() === 5, 'やり直しで聞き取れる');
    await read([[], []], 1200); ok(/quick/.test(await p.textContent('#err')), '理由なしですぐ終わる'); ok(/動かせる/.test(await p.textContent('#dev')), '端末の下調べ');
    await cx.setOffline(true); await read([[{ error: 'network' }]]); ok(/送られている/.test(await p.textContent('#where')), 'ネットなしで失敗');
    await read([['大きな犬が公園でボールを追いかけています']]); ok(/端末の中だけで処理/.test(await p.textContent('#where')), 'ネットなしで成功'); await cx.setOffline(false);
    for (var i of [0, 2]) { await p.locator('#tabs button').nth(i).click(); await shot('6文' + i); }
     ok(!out.length, '外への通信 ' + out); await cx.close();
  }
  var c2 = await br.newContext(), p2 = await c2.newPage(); await p2.addInitScript('delete window.webkitSpeechRecognition;delete window.SpeechRecognition;window.webkitSpeechRecognition=undefined;window.SpeechRecognition=undefined'); await p2.goto(url); ok(await p2.locator('#env').isVisible(), '音声認識の無いブラウザ'); await p2.click('#agree'); ok(await p2.locator('#mic').isDisabled() && /つかえない/.test(await p2.textContent('#say')) && await p2.locator('#err').isVisible(), '無いときの案内');
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad + '件' : 'OK 全部合格'); process.exit(bad ? 1 : 0);
})();
