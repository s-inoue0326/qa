// 早寝の抜き打ちチェックへの返事（enkaku/henji.js）：メールから開く画面と、リモコンの一番上の枠。中継は、にせ物。
// NODE_PATH=/opt/node22/lib/node_modules node asobu/test/henji.js [写真を置く場所]
var http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), OUT = process.argv[2] || '', bad = 0, calls = [], fail = 0, kids, slow = 0;
function is(k, a, b) { a = JSON.stringify(a); b = JSON.stringify(b); if (a !== b) { bad++; console.log('NG', k, a, '≠', b); } else console.log('ok', k); }
function day(n) { var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
var A = 'aaaaaaaaaaaa', B = 'bbbbbbbbbbbb', C = 'cccccccccccc', q = {};
function kid(id, o) { return Object.assign({ id: id, kind: 'girl', lv: 9, coin: 50, first: 'p1', friend: 'p1', friends: 'p1', opt: {}, log: [], small: 0, sch: 2, at: Date.now(), ne: '' }, o); }
function dev(d, n, k) { return { dev: d, name: n, at: Date.now(), now: 'main', kids: k, q: q[d] || [], r: [] }; }
var F = {
  enList: function () { return [dev(A, 'iPad', [kid('main', { ne: kids.a || '', small: 5, sch: 0 })]), dev(B, 'iPad', [kid('main', { ne: kids.b || '' })]), dev(C, 'Android', [kid('main', { ne: day(0) + 'a1-' })])]; },
  enPut: function (x, id) { q[x.dev] = (q[x.dev] || []).concat({ id: id, who: x.who, at: Date.now(), c: x.c }); return 1; },
  enLook: function () { return { t: Date.now(), b: '', l: [A, B].map(function (d) { return { dev: d, who: 'main', kind: 'girl', lv: 9, small: d === A ? 5 : 0, sch: d === A ? 0 : 2, seen: Date.now(), st: 'f', n: 0, g: { n: 0 }, c: { na: d === A ? 'ひまわり' : 'たんぽぽ' } }; }) }; },
  bkList: function () { return []; }, enSend: function () { return {}; }
};
var T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
var srv = http.createServer(function (r, w) {
  if (r.method === 'POST') { var b = ''; r.on('data', function (c) { b += c; }); r.on('end', function () { var j = JSON.parse(b); calls.push([j.fn, j.args]); if (fail && j.fn === 'enPut') { fail--; w.end('{"err":"BUSY"}'); return; } setTimeout(function () { w.end(JSON.stringify(F[j.fn] ? { res: F[j.fn].apply(null, j.args) } : { err: '使えない操作' })); }, slow); }); return; }
  var p = path.join(root, decodeURIComponent(r.url.split('?')[0])); if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, d) { w.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); w.end(d); });
});
srv.listen(0, async function () {
  var u = 'http://localhost:' + srv.address().port, br = await require('playwright').chromium.launch(), c = await br.newContext({ viewport: { width: 412, height: 800 }, deviceScaleFactor: 2 }), p = await c.newPage(), errs = []; p.on('pageerror', function (e) { errs.push(e.message + (e.stack || '').split('\n')[1]); });
  await c.addInitScript(function (a) { if (!window.name && location.protocol === 'http:') localStorage.setItem('qa_ext', JSON.stringify({ api: a + '/exec/', key: 'k'.repeat(40) })); }, u);
  var go = async function (h) { await p.goto('about:blank'); await p.goto(u + '/enkaku/' + h); }, shot = async function (n) { if (OUT) await p.screenshot({ path: OUT + '/' + n + '.png' }); }, puts = function () { return calls.filter(function (x) { return x[0] === 'enPut'; }); }, txt = function () { return p.locator('#hj').innerText(); };
  try {
    kids = { a: day(1) + 'a1y,' + day(0) + 'a1-' }; await go('#henji'); await p.waitForSelector('#hj [data-v]'); await shot('1_メールから');
    is('質問とボタン3つだけ', [await p.locator('button:visible').allInnerTexts(), await p.locator('#top').isVisible(), await p.locator('#old').isVisible()], [['合っている', 'ちがう', '分からない'], false, false]); is('名前は中継の名札から', /ひまわりさんは/.test(await txt()), true); is('大人の端末の分は出さない', await p.locator('#hj .box').count(), 1); is('小さい子はコインを減らさないと書く', /ちがう＝今日の強さなし/.test(await txt()), true); is('返事なしの1行', /返事をしなくても、何も変わりません/.test(await txt()), true); is('横はみ出し', await p.evaluate(function () { return document.documentElement.scrollWidth - innerWidth; }), 0);
    await p.waitForTimeout(800); fail = 1; await p.click('[data-v=y]'); await p.waitForSelector('#hj [role=alert]'); await shot('2_失敗'); await p.waitForTimeout(800); await p.click('[data-v=y]'); await p.waitForSelector('#hj .ok'); await shot('3_送った後');
    is('送った中身', puts()[1][1][0], { dev: A, who: 'main', c: { ne: day(0) + 'y' } }); is('送り直しは同じ番号', puts()[0][1][1] === puts()[1][1][1], true); is('送った後', [/返事を送りました/.test(await txt()), await p.locator('button:visible').allInnerTexts()], [true, ['リモコンへもどる']]);
    await p.waitForTimeout(800); await p.click('[data-back]'); await p.waitForSelector('.stop'); is('リモコンへもどった', [await p.locator('#top').isVisible(), await p.evaluate(function () { return location.hash; }), await p.locator('#hj').innerText()], [true, '', '']);
    await go('#henji'); await p.waitForSelector('#hj [data-back]'); is('もう待っていない', /いまありません/.test(await txt()), true); await shot('4_待ちなし');
    q = {}; kids = { a: day(0) + 'a1-', b: day(1) + 'a1-,' + day(5) + 'a1-' }; calls = []; await go('#henji'); await p.waitForSelector('#hj [data-v]'); is('2人分・古い分は出さない', await p.locator('#hj .box').count(), 2); is('前の日の書き方', /の夜、9時より前に/.test(await txt()), true); await shot('5_2人');
    await p.evaluate(function () { document.querySelectorAll('#hj [data-v=n]')[1].click(); }); is('出た直後の押しは受けない', puts().length, 0); await p.waitForTimeout(800); await p.evaluate(function () { var b = document.querySelectorAll('#hj [data-v=n]')[1]; b.click(); b.click(); }); await p.waitForSelector('#hj .ok'); is('二度押しでも1回・もう1人が残る間はもどるボタンなし', [puts().length, await p.locator('[data-back]').count()], [1, 0]);
    // リモコンの一番上
    q = {}; calls = []; kids = { b: day(0) + 'a1-' }; slow = 0; await go(''); await p.waitForSelector('.stop'); await p.waitForSelector('#hj [data-v]'); await p.waitForTimeout(900); await shot('6_リモコンの上'); var y0 = (await p.locator('.stop').first().boundingBox()).y; is('しずめるより上', (await p.locator('#hj').boundingBox()).y < y0, true); is('スクロールしないで「しずめる」が見える', y0 < 700, true);
    await p.click('#hj [data-v=u]'); await p.waitForSelector('#hj .ok'); is('リモコンの上でも送れる', puts()[0][1][0].c, { ne: day(0) + 'u' }); await p.waitForTimeout(800); await shot('7_リモコンで送った後');
    q = {}; kids = { a: day(0) + 'a1-', b: day(0) + 'a1-' }; await go(''); await p.waitForSelector('#hj [data-v]'); await p.waitForTimeout(900); is('リモコンでは1つずつ', await p.locator('#hj .box').count(), 1); await p.click('#hj [data-v=y]'); await p.waitForFunction(function () { return /たんぽぽ/.test(document.getElementById('hj').innerText); }); is('次の子の質問が出る', await p.locator('#hj [data-v]').count(), 3);
    kids = { a: day(0) + 'a0-', b: day(0) + 'b0-' }; q = {}; await go(''); await p.waitForSelector('.stop'); await p.waitForTimeout(600); is('待ちが無ければ何も出さない', await p.locator('#hj').innerHTML(), '');
    slow = 1500; kids = { b: day(0) + 'a1-' }; await go(''); await p.waitForSelector('#hj [data-v]', { timeout: 9000 }); calls = []; await p.evaluate(function () { document.querySelector('.stop').click(); }); is('枠が出た直後は「しずめる」も受けない', calls.filter(function (x) { return x[0] === 'enSend'; }).length, 0); await p.waitForTimeout(800); await p.evaluate(function () { document.querySelector('.stop').click(); }); await p.waitForTimeout(300); is('少し後なら効く', calls.filter(function (x) { return x[0] === 'enSend'; }).length, 1); slow = 0;
    // つながっていない端末
    await p.goto(u + '/enkaku/rimo.css'); await p.evaluate(function () { window.name = 'x'; localStorage.clear(); }); await p.goto(u + '/enkaku/#henji'); await p.waitForSelector('#hj [role=alert]'); is('つながっていない', /つながっていません/.test(await txt()), true); await shot('8_つながっていない'); is('エラーなし', errs, []);
  } catch (e) { bad++; console.log('ERR', e.message); if (OUT) await shot('err'); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
