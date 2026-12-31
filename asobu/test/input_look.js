// 数字の入力・ステータス・仲間と家・助けの出し方を、いろいろな大きさで写し、切れ・はみ出しを見る
// PLAYWRIGHT=… node asobu/test/input_look.js <qaフォルダ> <出力先>
require('./wakaru.js');
process.env.IN = '1';
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_input', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
var SIZE = (process.env.SIZES || '412x780,360x640,390x844,844x390,1080x810,810x1010,768x954,1024x768').split(',');
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  async function one(z) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(12000); var H = await require('./play.js')(p); p.on('pageerror', function (e) { ng(z, e.message); });
    var shot = async function (k) {
      var c = await p.evaluate(function () { var o = [].slice.call(document.querySelectorAll('.ov')).pop(), r = o || document, l = [].slice.call(r.querySelectorAll('.cmd button,.wr button,.stc,.stt b,.top button')).filter(function (b) { var q = b.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1 || (b.closest('.cmd') && q.bottom > innerHeight + 1)); }).map(function (b) { return b.textContent.slice(0, 12); }); document.querySelectorAll('.stc').forEach(function (s) { if (s.getBoundingClientRect().width < Math.min(280, innerWidth - 40)) l.push('細いカード'); }); return l; });
      if (c.length) ng(z, k, '切れ', c.join('/')); await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' });
    };
    var save = function (f) { return p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); }, f); };
    var go = async function () { await save('delete s.live;'); await p.reload(); await p.click('#go'); await p.waitForTimeout(400); if (await p.locator('.ov .list').count()) await p.locator('.list button').nth(1).click(); await p.waitForSelector('#fd,.skip'); if (await p.locator('.skip').count()) await p.click('.skip'); await p.waitForSelector('#fd'); await p.waitForTimeout(500); for (var i = 0; i < 8 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(250); } };
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.kind = 'girl'; s.hero.lv = 6; s.hero.w = 'w3'; s.friends = ['p1', 'k027', 'k138', 'e01']; s.friend = 'k138'; s.hero.pv = 2; s.seen = { craft: 1, walk: 1, n2: 1, quiz: 1, type: 1, fuse: 1, def: 1 }; C.setMath(s, 1, 1); C.setKanji(s, 2, 0); C.setAns(s, 'self'); s.grade.word = 0; s.beaten = { e18: 1, e25: 1 }; s.bag.ku = 30; s.clear = 2; s.run[2] = { i: 1, foes: ['e11', 'e18', 'e18'] }; delete s.pos; await GameSave.put(s); });
    await go(); await shot('0歩く'); await p.click('#stt'); await p.waitForTimeout(500); await shot('1ステータス'); await p.click('#bk'); await p.waitForSelector('#fd'); await p.click('#isl'); await p.waitForTimeout(300); await shot('2仲間'); await p.click('#bk'); await p.waitForSelector('#fd');
    // 問題の箱を、決まった問題で開く
    var asks = [['ma', 22, { k: '29÷4', q: '29 ÷ 4 は？', a: '7 あまり 1', c: ['7 あまり 2', '6 あまり 5', '7 あまり 1'], see: { t: 'how', lines: ['4 × 7 ＝ 28'] } }], ['long', 43, { k: 'x', q: 'りんごが 168こあります。4人で同じ数ずつ分けると、1人分は何こ？', a: '42こ', c: ['43こ', '42こ', '41こ'], see: { t: 'how', lines: ['168÷4'] } }], ['small', 28, { k: '2.2+2.7', q: '2.2 ＋ 2.7 は？', a: '4.9', c: ['4.8', '3.9', '4.9'], see: { t: 'how', lines: ['2＋2、0.2＋0.7'] } }], ['frac', 29, { k: '4/7-3/7', q: '4/7 − 3/7 は？', a: '1/7', c: ['2/7', '3/7', '1/7'], see: { t: 'how', lines: ['分子だけ'] } }]];
    await save('s.hero.miss=' + JSON.stringify([]) + ';'); await go();
    await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; });
    if (process.env.LONG) { var ho = function (k, q, a) { return [k, 1, { k: 'z' + k, q: q, a: a, c: [a, String(+a + 1), String(+a + 2)], see: { t: 'how', lines: ['数えてみよう'] } }]; }, E = function (n) { return Array(n + 1).join('🍎'); };   // 長い聞き方・絵文字がならぶ聞き方
      asks = [ho('絵10', E(9) + ' あと何こで 10こ？', '1'), ho('絵かけ', [E(4), E(4), E(4), E(4)].join('　') + ' 全部で何こ？', '16'), ho('文', '1こ 90円のあめを 6こ買って、1000円出しました。おつりは何円？', '460'), ho('絵たし', E(5) + ' と ' + E(5) + ' 合わせて何こ？', '10'), ho('文2', '本を 40ページ読んだ。明日から毎日 9ページ、9日読むと全部で何ページ？', '121')]; }
    await p.evaluate(function (l) { window.__q = l; window.__qi = -1; }, asks);
    await p.evaluate(function () { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0]; var q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 8; }); });
    var n = 0, kj = 0; for (var i = 0; i < 260 && (n < 3 || !kj); i++) {
      if (await p.locator('.wr').count()) { if (!kj++) { await p.waitForTimeout(500); await shot('8漢字'); } await H.write(); }
      else if (await p.locator('.ov .hp').count()) { ng(z, 'ヒントが勝手に出た'); break; }
      else if (await p.locator('.cmd .kyp [data-y="1"]:not([disabled])').count()) {
        var a = asks[n % asks.length], v = a[2].a.match(/\d+(\.\d+)?/g); await p.click('.cmd [data-y="' + v[0][0] + '"]'); await shot('4入力' + (n + 1) + a[0]); await p.click('.cmd [data-y="消す"]'); await p.evaluate(function (x) { window.__ans = x; }, a[2].a);
        if (n === 1) { await H.type(a[2].a, true); await p.waitForSelector('.cmd .qn,.cmd [data-n]'); await shot('5まちがい'); await H.fill(); if (await p.locator('.cmd [data-n]').count()) await p.click('.cmd [data-n]'); await p.waitForSelector('.cmd .kyp'); if (!await p.locator('.kyp').count()) ng(z, '自分で：入力のまま'); }
        await H.type(a[2].a); n++; await p.waitForTimeout(120);
      } else if (await p.locator('#nx').count()) { await p.click('#nx').catch(function () {}); } else if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 500 }).catch(function () {}); else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 500 }).catch(function () {}); else if (await p.locator('.ov .go').count()) await p.locator('.ov .go').first().click({ timeout: 500 }).catch(function () {});
      await p.waitForTimeout(70);
    }
    if (n < 3 || !kj) ng(z, '通し', n, kj); await go(); await p.click('#set'); await p.click('#ad'); await require('./otona.js')(p); await p.waitForSelector('[data-am]'); await p.locator('[data-am]').first().evaluate(function (e) { e.scrollIntoView({ block: 'center' }); }); await shot('9助け'); await cx.close();
  }
  for (var i = 0; i < SIZE.length; i += 3) await Promise.all(SIZE.slice(i, i + 3).map(function (z) { return one(z).catch(function (e) { ng(z, (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|input_look/.test(l); }).join(' ')); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
