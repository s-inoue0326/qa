// node asobu/test/dojo.js <qaフォルダ> [写真の出力先] … かけ算道場を、本物の画面で最初から最後まで通す（SIZES=810x1010,… KIND=ok,ng,cap,check DAN=1,2）
// 見る物：最後まで行く／切れ・はみ出し／字の重なり／ばらばらで絵も答えも先に見えない／まちがいの助けが3段で変わる／助けのあった問題がもう1回出る
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }, KU = JSON.parse(fs.readFileSync(ROOT + '/asobu/dojo/kuku.json')), C = require('../dojo/dojo.js');
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } }
// 決まりだけ
for (var n = 1; n < 10; n++) for (var k = 1; k < 10; k++) { is('九九 ' + n + k, KU.yomi[n - 1][k - 1].split(' ').length, 2); for (var t = 0; t < 30; t++) { var f = C.four(n, k); is('4つ', [f.length, new Set(f).size, f.indexOf(n * k) >= 0, f.every(function (x) { return x > 0; })], [4, 4, true, true]); } }
is('まちがいは2つ後', C.next([1, 2, 3, 4], false), [2, 3, 1, 4]); is('残り1つは、できた物を間に', C.next([7], false, [3, 5, 7]).length === 3 && C.next([7], false, [3, 5, 7])[2], 7); is('1人でできたら消える', C.next([1, 2], true), [2]);
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { bad++; console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/dojo/index.html';
  async function one(z, kind, dan) {
    var w = +z.split('x')[0], h = +z.split('x')[1], tag = z + ' ' + kind + dan + ' ', cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), no = 0; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); }); await p.addInitScript(function () { window.DJT = 60; });
    var look = async function (name) {
      await p.waitForTimeout(380); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + kind + dan + '_' + ('0' + no++).slice(-2) + name + '.png' });
      is(tag + name + ' 切れ', await p.evaluate(function () { var P = document.querySelector('.pn'); return [].filter.call((P || document.querySelector('.dj')).querySelectorAll('button:not(.sl),.bb,.fm small,.fm b,.hn,.hr button,.cd,h1,h2,.mk div>*,.sl em'), function (e) { var r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 3 && !/^(EM|SMALL|B)$/.test(e.tagName) && !e.matches('.bb')); }).map(function (e) { return e.className + e.textContent.slice(0, 14); }); }), []);
      is(tag + name + ' 重なり', await p.evaluate(function () { if (document.querySelector('.pn') || !document.querySelector('.cl')) return []; var g = function (q) { var e = document.querySelector(q); return e && e.getBoundingClientRect(); }, L = ['.bb', '.fm', '.hr', '.ct', '.gd'].map(function (q) { return [q, g(q)]; }), o = []; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) { var a = L[i][1], b = L[j][1]; if (a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) o.push(L[i][0] + L[j][0]); } return o; }), []);
    };
    var type = async function (v) { for (var c of String(v)) await p.dispatchEvent('.kp [data-n="' + c + '"]', 'pointerdown'); await p.dispatchEvent('.kp .ok:not([disabled])', 'pointerdown'); }, hidden = async function (k) { is(tag + '×' + k + ' 絵が先に見えない', await p.locator('.sl .p').count(), 0); is(tag + '答えが先に見えない', await p.textContent('.fm .z b'), '？'); };
    var q = async function (l) { var x = await p.waitForFunction(function (l) { var e = document.querySelector('.bb b'), m = e && /× (\d) は/.exec(e.textContent); return m && document.querySelector('.kp') && m[1] !== l ? m[1] : null; }, l ? String(l) : ''); return +await x.jsonValue(); };
    await p.goto(url + '#' + dan + (kind === 'check' ? ',check' : kind === 'cap' ? ',bara' : ''));
    var i, k, l = 0;
    if (kind === 'check') { for (i = 0; i < 3; i++) { l = k = await q(l); if (!i) await look('問題'); await hidden(k); await type(dan * k); } await p.waitForSelector('.mk'); await look('まき物'); }
    else if (kind === 'cap') { for (i = 0; i < C.MAX; i++) { l = k = await q(l); await type(90 + k); await p.waitForSelector('.kp'); await type(dan * k); await p.waitForSelector('.kp', { state: 'detached' }); } await p.waitForSelector('.pn .cd'); await look('今日はここまで'); await p.click('.pn button'); await p.waitForSelector('.sh'); await look('まき物のたな'); }
    else {
      await p.waitForSelector('.pn'); await look('はじめ'); await p.click('.pn [data-v=g]');
      for (k = 1; k < 10; k++) { await p.waitForSelector('.ct [data-v=g]'); if (k === 1 || k === 4) await look('置く' + k); if (k % 2) await p.click('.ct [data-v=g]'); else await p.click('.sl[data-i="' + k + '"]'); await p.waitForFunction(function (k) { return document.querySelectorAll('.sl .p').length === k; }, k); if (k === 3 || k === 9) await look('のぼり' + k); } await p.click('.ct [data-v=n]');
      await p.waitForSelector('.pn'); await look('つぎは くだり'); await p.click('.pn [data-v=g]');
      for (k = 9; k > 0; k--) { await p.waitForSelector('.c4'); if (k === 9 || k === 5) await look('くだり' + k); if (kind === 'ng' && k === 4) { await p.click('[data-h]'); await p.waitForSelector('.c4'); await look('くだり4ヒント'); } if (kind === 'ng' && (k === 9 || k === 6)) for (i = 0; i < 2; i++) { await p.locator('.c4 button:not([disabled]):not([data-v="' + dan * k + '"])').first().click(); await p.waitForSelector('.c4'); is(tag + '助けの後も問題が残る', /× \d は/.test(await p.textContent('.bb b')), true); await look('くだり' + k + 'まちがい' + (i + 1)); } await p.click('.c4 [data-v="' + dan * k + '"]'); if (k > 1) { await p.waitForSelector('.ct [data-v=g]'); if (k === 8) await look('とる'); await p.click('.ct [data-v=g]'); } }
      await p.waitForSelector('.pn'); await look('つぎは ばらばら'); await p.click('.pn [data-v=g]');
      var seen = [], want = kind === 'ng' ? 10 : 9;
      for (i = 0; i < want; i++) { l = k = await q(l); seen.push(k); await hidden(k); if (!i) await look('ばらばら'); if (kind === 'ng' && i === 0) for (var m = 0; m < 3; m++) { await type(99); await p.waitForSelector('.kp'); await look('まちがい' + (m + 1)); is(tag + '助けの後も式に答えを出さない', await p.textContent('.fm .z b'), '？'); } await type(dan * k); await p.waitForSelector('.kp', { state: 'detached' }); if (kind === 'ng' && i === 5) { await p.waitForTimeout(400); await p.reload(); }   /* 途中で開き直しても続きから */ }
      if (kind === 'ng') is(tag + 'まちがえた計算が2つ後に もう1回', seen[3], seen[0]); is(tag + '9つ全部', new Set(seen).size, 9);
      await p.waitForSelector('.mk'); await look('クリア'); await p.click('.pn button'); await p.waitForSelector('.pn .cd'); await look('手に入れた'); await p.click('.pn button'); await p.waitForSelector('.sh'); await look('たな');
    }
    await cx.close();
  }
  var Z = (process.env.SIZES || '810x1010,1080x740,390x760,844x340').split(','), Kd = (process.env.KIND || 'ok,ng,cap,check').split(','), Dn = (process.env.DAN || '1,2').split(','), job = []; Z.forEach(function (z) { Kd.forEach(function (d) { Dn.forEach(function (n) { job.push([z, d, +n]); }); }); });
  await Promise.all([0, 1, 2, 3].map(async function () { for (var j; (j = job.shift());) await one.apply(null, j).catch(function (e) { bad++; console.log('NG 止まった', j.join(' '), e.message.split('\n')[0]); }); }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'かけ算道場 OK'); process.exit(bad ? 1 : 0);
})();
