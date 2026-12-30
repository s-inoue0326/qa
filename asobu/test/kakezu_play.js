// IN=1 PLAYWRIGHT=… node asobu/test/kakezu_play.js <qaフォルダ> [写真の出力先] … かけ算の絵のヒントを、本物の問題の箱で動かす（ボタン→指で動かす→答える／まちがい→一言→2回目に開く）。SIZES=810x1080,390x844 で大きさ
process.env.IN = '1'; require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { box: quizBox, save: function () { return s; }, core: function () { return C; }, today: today };/*END*/'); r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var X = {
  hitotsu: { k: 'z|0', q: 'ふくろが 2つ あります。中の あめは、6こと 6こです。あめは 1ふくろに 何《なん》こずつ ありますか？', a: '6こずつ', c: ['6こずつ', '2こずつ', '12こずつ', '8こずつ'], see: { t: 'how', lines: ['どの ふくろにも 6こ 入っているね。'] } },
  zenbu: { k: 'z|1', q: '1はこに ケーキが 5こずつ 入っています。同じ はこが 4はこ あります。ケーキは ぜんぶで 何《なん》こですか？', a: '20こ', c: ['20こ', '9こ', '15こ', '25こ'], see: { t: 'how', lines: ['5を 4回 たすよ。5＋5＋5＋5＝20'] } },
  ikutsu: { k: 'z|2', q: 'いちごが 1さらに 9こずつ のっています。', a: '9まい', c: ['9まい', '8まい', '18まい', '81まい'], see: { t: 'how', lines: ['おさらを かぞえるよ。'] }, kz: { ireru: 'おさら', mono: 'いちご', hitotsu: 9, ikutsu: 9, tani: 'こ', kazoe: 'まい', kiku: 'ikutsu' } }
};
setTimeout(function () { console.log('時間切れ'); process.exit(2); }, 240000);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  for (var z of (process.env.SIZES || '810x1080,1080x810,390x844,844x390').split(',')) await one(z);
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
  async function one(z) {
    var wh = z.split('x').map(Number), p = await br.newPage({ viewport: { width: wh[0], height: wh[1] }, hasTouch: true }), n = 0; p.setDefaultTimeout(8000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    await require('./play.js')(p); await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    var shot = async function (k) {
      await p.waitForTimeout(200); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + ('0' + ++n).slice(-2) + k + '.png' });
      var cut = await p.evaluate(function () { var o = document.querySelector('.kzo') || document.querySelector('.tcmd'); return [].filter.call(o.querySelectorAll('button,.kzq,.kzw,.kze,.qz,.qn,.kzn,.kzm'), function (b) { var r = b.getBoundingClientRect(), g = b.closest('.kzg'), G = g && g.getBoundingClientRect(); return r.width && getComputedStyle(b).visibility !== 'hidden' && (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || /BUTTON/.test(b.tagName) && b.scrollWidth > b.clientWidth + 2 || G && (r.bottom > G.bottom + 2 || r.right > G.right + 2 || r.top < G.top - 2)); }).map(function (b) { return b.className + ':' + b.textContent.slice(0, 16); }); });
      is(z + ' ' + k + ' 切れなし', cut, []);
      var hit = await p.evaluate(function () { var o = document.querySelector('.kzp'); if (!o) return []; var L = [].filter.call(o.children, function (e) { return e.offsetWidth && !e.matches('.vb'); }), B = []; L.forEach(function (a, i) { L.slice(i + 1).forEach(function (b) { var r = a.getBoundingClientRect(), s = b.getBoundingClientRect(); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2) B.push(a.className + '×' + b.className); }); if (a.scrollHeight > a.clientHeight + 3 && !a.matches('.kzg')) B.push('はみ出し ' + a.className); }); return B; }); is(z + ' ' + k + ' 重なりなし', hit, []);
    };
    var ask = function (x) { return p.evaluate(function (x) { document.querySelectorAll('.tcmd').forEach(function (e) { e.remove(); }); var d = document.createElement('div'); d.className = 'cmd tcmd'; d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:40;height:auto;max-height:none'; document.body.appendChild(d); window.__r = undefined; var s = __t.save(); s.hero.grade = 2; s.hero.name = s.hero.name || 'テスト'; s.friend = s.friend || 'p1'; __t.box(d, { sub: 'pk', step: 'z', x: x, head: '紙の問題', quit: true, done: function (r) { window.__d = JSON.parse(JSON.stringify(r)); return { exp: 5, say: '命中', ms: 10 }; } }).then(function (r) { window.__r = r; }); }, x).then(function () { return p.waitForSelector('.tcmd [data-kz]'); }); };
    var type = async function (v) { await p.waitForFunction(function () { return !document.querySelector('.cmd.hold'); }); for (var c of v) await p.click('.tcmd [data-y="' + c + '"]'); await p.click('.tcmd [data-y="決定"]'); }, ok1 = function () { return p.click('.kzo .kzd button:has-text("できた")'); }, wt = function () { return p.waitForTimeout(550); }, has = function (q) { return p.locator(q).count(); };
    // 全部を聞く問題：答える前に、ヒントを押す
    await ask(X.zenbu); await shot('問題'); await p.click('.tcmd .hd [data-kz]'); await p.waitForSelector('.kzo'); await shot('1つ分をはじめる');
    for (var i = 0; i < 3; i++) await p.locator('.kzy').nth(i).click(); await ok1(); await p.waitForTimeout(80); is(z + ' 足りないと進まない', await has('.kzl'), 1); await shot('あと2つ');
    var a = await p.locator('.kzy').nth(3).boundingBox(), g = await p.locator('.kzg').boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2, { steps: 5 }); await p.mouse.up(); is(z + ' つまんで運ぶ', await p.textContent('.kzk'), '4');
    await p.locator('.kzy').nth(5).click(); await ok1(); await p.waitForSelector('.kzf1'); await wt(); for (i = 0; i < 3; i++) await p.click('.kzf1'); await shot('ふやした'); await ok1(); await p.waitForSelector('.kzx'); await wt(); await shot('式をえらぶ');
    await p.click('.kzx:has-text("＋")'); await shot('たし算をえらんだ'); await p.click('.kzx:has-text("×")'); await p.waitForSelector('.kzx', { state: 'detached' }); await wt(); is(z + ' 絵の画面に答えを書かない', /20/.test(await p.textContent('.kzo')), false); await shot('さいご'); await p.click('.kzd .go'); await shot('問題にもどる');
    await type('20'); await p.waitForFunction(function () { return window.__r; }); is(z + ' 減点なし（hint 0・ezu 1）', await p.evaluate(function () { return [__d.right, __d.hint, __d.ezu]; }), [true, 0, 1]);
    // 1つ分を聞く問題：まちがい→一言→2回目に開く
    await ask(X.hitotsu); await type('14'); await p.waitForSelector('.kzin', { state: 'attached' }); await shot('1回目のまちがい'); is(z + ' 1回目は自動で開かない', await has('.kzo'), 0); await type('2'); await p.waitForSelector('.kzo'); await shot('2回目で開く'); await p.locator('.kzo .kzc').nth(1).click(); await wt();
    var m = p.locator('.kzo .kzm'); for (i = 0; i < 5; i++) await m.nth(i).click(); await ok1(); is(z + ' 数え残し', /まだ/.test(await p.textContent('.kzw')), true); await shot('数える'); await m.nth(5).click(); await ok1(); await wt(); await shot('数えた'); await p.click('.kzd .go');
    await type('12'); await p.waitForSelector('.tcmd [data-n]'); await shot('考え方'); await p.waitForFunction(function () { return !document.querySelector('.cmd.hold'); }); await p.click('.tcmd [data-n]'); await type('6'); await p.waitForFunction(function () { return window.__r; });
    // いちばん多い 9こ×9まい
    await ask(X.ikutsu); await p.click('.tcmd .hd [data-kz]'); await p.waitForSelector('.kzy'); for (i = 0; i < 9; i++) await p.locator('.kzy').nth(i).click(); await ok1(); await wt(); for (i = 0; i < 9; i++) await p.locator('.kzo .kzc').nth(i).click(); await shot('9まい'); await ok1(); await wt(); await p.click('.kzt button'); is(z + ' もどるで閉じる', await has('.kzo'), 0); await p.close();
  }
})().catch(function (e) { console.log('とまった', e.message.slice(0, 1500)); process.exit(1); });
