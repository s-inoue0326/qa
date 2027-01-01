// 本だなのカメラ：作り物の映像（机の上の表紙）で、四角が出る → 撮る → 角を確かめる → しまう。カメラを断られた時は、いつもの写真選びになる
// PLAYWRIGHT=… node asobu/test/hon_cam.js <qaフォルダ> [写真の出力先]
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], TMP = fs.mkdtempSync('/tmp/honcam'), bad = 0;
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a), '≠', JSON.stringify(b)); } }
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.slice(-1) === '/') f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
setTimeout(function () { console.log('時間切れ'); process.exit(2); }, 80000);
if (OUT) fs.mkdirSync(OUT, { recursive: true });
srv.listen(0, async function () {
  var base = 'http://127.0.0.1:' + srv.address().port, b0 = await pw.chromium.launch(), g = await b0.newPage({ viewport: { width: 1280, height: 960 } });
  await g.setContent('<body style="margin:0;background:#8a6a48"><div style="position:absolute;left:400px;top:130px;width:480px;height:690px;background:#23479c;transform:rotate(7deg);font:900 64px/1.4 sans-serif;color:#fff;text-align:center;padding-top:60px;box-sizing:border-box">ほしを<br>さがす旅'); await g.screenshot({ path: TMP + '/a.jpg', type: 'jpeg', quality: 90 }); await b0.close();
  cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-loop', '1', '-t', '2', '-i', TMP + '/a.jpg', '-vf', 'fps=8,format=yuvj420p', '-c:v', 'mjpeg', '-q:v', '4', TMP + '/v.mjpeg']);
  var br = await pw.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + TMP + '/v.mjpeg'] });
  await Promise.all(['412x780', '810x1010', '667x375', 'ng'].map(async function (z) {
    var s = (z === 'ng' ? '412x780' : z).split('x'), cx = await br.newContext({ viewport: { width: +s[0], height: +s[1] }, hasTouch: true, isMobile: true }), p = await cx.newPage(), snap = function (k) { return OUT ? p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }) : null; }; p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    try {
      if (z === 'ng') await cx.addInitScript(function () { navigator.mediaDevices.getUserMedia = function () { return Promise.reject(new Error('NotAllowed')); }; });
      await p.goto(base + '/asobu/'); await p.waitForSelector('#go'); await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.friends = ['p1']; s.friend = 'p1'; s.seen.intro = 1; C.setMath(s, 3, 1); C.setKanji(s, 3, 0); s.pack = { g: 3, st: {} }; s.opt.nokami = 1; await GameSave.put(s); });
      await p.reload(); await require('./machi_iri.js')(p, 'hondana'); await p.waitForSelector('#hfm'); var pick = p.waitForEvent('filechooser', { timeout: 20000 }).catch(function () { return null; }); await p.click('#hal');
      if (z === 'ng') { await p.waitForTimeout(1200); await snap('1断られた'); is('断られたら カメラの画面は消える', await p.locator('.hs-c').count(), 0); await p.click('.ov .go'); await p.click('#hal'); is('写真選びになる', !!(await pick), true); return cx.close(); }
      await p.waitForFunction(function () { return /いいね/.test((document.querySelector('.hs-t') || {}).textContent); }); await snap('1四角');
      await p.evaluate(function () { var v = document.querySelector('.hs-c video'); window.__s0 = v.srcObject; v.srcObject.getTracks()[0].stop(); }); await p.waitForFunction(function () { return /つなぎ直/.test(document.querySelector('.hs-t').textContent); }); await p.waitForFunction(function () { var v = document.querySelector('.hs-c video'); return v.srcObject && v.srcObject !== window.__s0 && /いいね/.test(document.querySelector('.hs-t').textContent); }); await snap('1b止まった後');   // 途中で止まっても、自分でつなぎ直す
      await p.click('.hs-x'); is(z + ' やめると消える', await p.locator('.hs-c').count(), 0); await p.click('#hal'); await p.waitForFunction(function () { return /いいね/.test((document.querySelector('.hs-t') || {}).textContent); });
      await p.click('.hs-s'); await p.waitForSelector('#rvy'); await p.waitForTimeout(300); await snap('2角'); var q = await p.evaluate(function () { var r = document.querySelector('#rvc').getBoundingClientRect(); return [].map.call(document.querySelectorAll('#rv .rvh'), function (i) { var b = i.getBoundingClientRect(); return [(b.x + b.width / 2 - r.x) / r.width * 100, (b.y + b.height / 2 - r.y) / r.height * 100]; }); }), T = [[37.7, 10.7], [74.9, 16.9], [68.3, 88.2], [31.1, 82.1]];
      is(z + ' 角が合う', q.every(function (a, i) { return T.some(function (t) { return Math.hypot(a[0] - t[0], a[1] - t[1]) < 4; }); }), true); if (bad) console.log(JSON.stringify(q));
    } catch (e) { bad++; console.log('とまった', z, e.message.slice(0, 300)); await snap('x'); } await cx.close();
  }));
  await br.close(); srv.close(); fs.rmSync(TMP, { recursive: true }); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
