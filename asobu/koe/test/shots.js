// PLAYWRIGHT=… MODEL=<部品のフォルダ> WAV=<マイクの代わりの wav> node asobu/koe/test/shots.js <qaフォルダ> <出力先> [画面の名前]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright');
var ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/koe_shots', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); });
function check() { var o = [], W = innerWidth; if (document.documentElement.scrollWidth > W + 1) o.push('横スクロール'); document.querySelectorAll('button,#text span,.box,audio').forEach(function (e) { var r = e.getBoundingClientRect(); if (!r.width) return; if (r.left < 0 || r.right > W) o.push('はみ出し:' + e.textContent); if (e.tagName === 'BUTTON' && (r.height < 44 || e.scrollWidth > e.clientWidth + 2)) o.push('ボタン:' + e.textContent); }); return o; }
(async function () {
  await new Promise(function (k) { srv.listen(0, k); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/koe/';
  function ok(c, m) { if (!c) { bad++; console.log('NG', m); } }
  for (var z of [['iPad縦', 820, 1180], ['iPad横', 1180, 820], ['スマホ', 390, 844], ['スマホ横', 844, 390]].filter(function (x) { return !process.argv[4] || x[0] === process.argv[4]; })) {
    var br = await pw.chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=' + (process.env.MODE === 'lite' ? 'user-gesture-required' : 'no-user-gesture-required'), '--use-file-for-fake-audio-capture=' + process.env.WAV + '%noloop'] });
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, hasTouch: true, permissions: ['microphone'] }), p = await cx.newPage(), net = [], down = true; p.setDefaultTimeout(40000);
    p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); }); cx.on('request', function (r) { if (r.url().indexOf('http://127.0.0.1') && r.url().indexOf('blob:')) net.push([r.method(), r.url(), !!r.postData()]); });
    await cx.route('https://raw.githubusercontent.com/**', function (r) { if (down) return r.abort(); r.fulfill({ path: path.join(process.env.MODEL, path.basename(r.request().url())), headers: { 'access-control-allow-origin': '*' } }); });
    var shot = async function (k) { var c = await p.evaluate(check); if (c.length) { bad++; console.log('?', z[0], k, c.join(' / ')); } await p.screenshot({ path: OUT + '/' + z[0] + '_' + k + '.jpg', type: 'jpeg', quality: 80, fullPage: true }); };
    // MODE：なし＝普通／ipad＝大きすぎるメモリだけ断る（iPad の Safari のまね）／oom＝どんな大きさでも断る／net＝部品が読めない／hang＝聞き取りの途中で止まる／lite＝iPad（重い部品を読まず、録音の形で始まる）
    var mode = process.env.MODE || '', self = mode === 'oom' || mode === 'net' || mode === 'lite'; down = mode === 'net';
    if (mode === 'ipad' || mode === 'oom') await cx.route('**/koe/mem.js*', function (r) { r.fulfill({ contentType: 'text/javascript', body: '{const N=WebAssembly.Memory;const F=function(d){if(d.shared&&d.maximum>' + (mode === 'oom' ? 0 : 8192) + ')throw new RangeError("Out of memory");return new N(d)};F.prototype=N.prototype;WebAssembly.Memory=F}\n' + fs.readFileSync(ROOT + '/asobu/koe/mem.js', 'utf8') }); });
    if (mode === 'hang') await cx.route('**/koe/worker.js*', function (r) { r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + '/asobu/koe/worker.js', 'utf8').replace("if (e.data.t === 'load') await load(); else", "if (e.data.t === 'load') await load(); else throw new Error('とちゅうで止まる試し'); if (0)") }); });
    if (mode === 'lite') await cx.addInitScript("Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15'});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})");
    await p.goto(url); if (mode === 'lite') await p.evaluate("localStorage.setItem('koe_why','12/26 17:11 テスト')"); await shot('1はじめ'); await p.click('#agree'); await p.waitForSelector('#play:not([hidden])'); await shot('2まえ'); var loaded = net.length;
    ok(await p.isVisible('#self') === self, '聞き取りなしへの切り替え'); if (self) console.log(z[0], await p.textContent('#self')); ok(/Wi-Fi/.test(await p.textContent('#self')) === (mode === 'net'), 'Wi-Fi の案内は通信のときだけ');
    await cx.setOffline(true);   // ここから先はネットなし
    await p.click('#mic'); await p.waitForFunction("document.getElementById('mic').textContent==='よみおわった'"); await p.waitForTimeout(self ? 1500 : +process.env.SEC || 5000); await shot('3ろくおん'); await p.click('#mic'); await p.waitForSelector('#mine:not([hidden])');
    console.log(z[0], mode, await p.textContent('#say'), '|', await p.textContent('#heard'), '|', await p.textContent('#sum')); var auto = !self || await p.waitForFunction("document.getElementById('au').played.length>0", null, { timeout: 3000 }).then(function () { return true; }, function () { return false; }); await shot('5けっか');
    if (mode === 'hang') ok(await p.isVisible('#self'), '途中で止まったら切り替え'); else if (!self) ok(await p.locator('#text .ok').count() >= 3, '色が付く');
    ok(await p.evaluate("new Promise(k=>{var a=document.getElementById('au');a.onerror=()=>k(false);a.play().then(()=>k(true),()=>k(false))})"), '自分の声が鳴る'); ok(net.length === loaded, '録音の後の通信 ' + JSON.stringify(net.slice(loaded)));
    if (self) ok(auto, '録音の直後に自動で鳴る');
    if (self) ok(await p.locator('#text .ok').count() === 0 && /よめた/.test(await p.textContent('#say')), '⭕の前は色なし・押す案内');
    if (mode === 'lite') ok(net.length === 0 && /テスト/.test(await p.textContent('#self')), '部品を読まない・前の理由が出る');
    await p.click('[data-v="1"]'); if (self || mode === 'hang') { ok(await p.locator('#text span:not(.ok)').count() === 0, '自分で○'); await shot('7まる'); }
    await p.click('#mic'); await p.waitForFunction("document.getElementById('mic').textContent==='よみおわった'"); await p.waitForTimeout(400); await p.click('#mic'); await p.waitForSelector('#mine:not([hidden])'); ok(await p.locator('#mic').isEnabled(), '2回目も使える');
    await p.locator('#tabs button').nth(2).click(); ok(await p.isHidden('#mine') && !await p.evaluate("document.getElementById('au').getAttribute('src')"), '文を替えると録音が消える');
    ok(net.every(function (x) { return x[0] === 'GET' && !x[2] && /^https:\/\/raw\.githubusercontent\.com\//.test(x[1]); }), '送信は部品の読み込みだけ'); await cx.setOffline(false);
    if (!mode) { await p.goto('about:blank'); await p.goto(url); await p.evaluate("localStorage.setItem('koe_step','load')"); var p2 = await cx.newPage(); await p2.goto(url); p = p2; ok(/重すぎる/.test(await p.textContent('#note')), '途中で閉じたときの知らせ'); await shot('6おもすぎ'); await p.click('#agree'); ok(await p.isVisible('#self') && await p.isVisible('#mic'), '次は聞き取りなしで始まる'); }
    await br.close();
  }
  srv.close(); console.log(bad ? 'NG ' + bad + '件' : 'OK 全部合格'); process.exit(bad ? 1 : 0);
})();
