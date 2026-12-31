// PLAYWRIGHT=… node asobu/test/zu_tatakai.js <qaフォルダ> [写真の出力先] … 本物の戦いの中で、1回まちがえて「おしい！」が出た後も、「絵で ヒント」を指で押すと開くか。SIZES で大きさ
process.env.IN = '1'; require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save };/*END*/'); r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var D = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), PK = { v: 1, packs: [{ id: 'p261230z', d: D, g: 2, t: '数の しくみ', q: [process.env.HEYA ? ['10が 8こと 1が 2こで、いくつ？', '82', '28', '10', '10が 8こで 80。'] : ['10が 12こと 1が 3こで、いくつ？', '123', '132', '15', '10が 12こで 120。']] }] };
var IRO = process.env.IRO; if (IRO) PK.packs[0].q = [['白・黄・茶・みどり・むらさきの つみ木が 1つずつ あるよ。1回ずつ つかった ものは どれ？', '茶白黄みどりむらさき', '白白黄みどりむらさき', '黄茶茶みどり', '同じ 色が 2回 出て いないかな。']];   // IRO=1：色の名前で選ぶ問題の、色の箱の付いたボタンだけを見る
setTimeout(function () { console.log('時間切れ'); process.exit(2); }, 100000);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  await Promise.all((process.env.SIZES || '1024x768,768x1024,1080x810,390x844,844x390,667x375').split(',').map(one)); console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
  async function one(z) {
    var wh = z.split('x').map(Number), p = await br.newPage({ viewport: { width: wh[0], height: wh[1] }, hasTouch: true }), n = 0; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    await p.route('https://raw.githubusercontent.com/**', function (r) { r.fulfill({ json: PK, headers: { 'Access-Control-Allow-Origin': '*' } }); }); await require('./play.js')(p, false); await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.Quiz) Quiz.kaite = function () { return null; }; }); });   // 「1つ分」を聞く絵のヒントを見るため、順に聞く形（kotaekaite.js）には替えない
     
    var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; await p.goto(url); await p.waitForSelector('#go'); await p.waitForTimeout(800);
    await p.evaluate(function () { var s = __t.save(); s.friend = 'p1'; s.friends = ['p1']; s.hero.name = 'テスト'; s.hero.grade = 2; s.pack = { g: 2, st: {} }; s.clear = 4; s.ended = true; s.told = 0; s.pos = [21, 47]; s.warp = { w1: 1 }; s.seen = { intro: 1, cavein: 1, walk: 1, adv: 1, quiz: 1, def: 1, craft: 1 }; return __t.put(); }); await p.reload(); await p.waitForSelector('#pk'); await p.click('#go'); await p.click('#ag');
    var L = require('./tatakau.js')(p, function (q, l) { return l[0]; });
    var look = async function (k) {
      await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_戦' + ++n + k + '.png' });
      is(z + ' ' + k + ' 切れ・重なりなし', await p.evaluate(function () {
        var c = document.querySelector('.kzp') || document.querySelector('.cmd'), v = [].filter.call(c.querySelectorAll('button,.qz,.qn'), function (e) { return e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.kzg'); }), B = [];
        v.forEach(function (e, i) { var r = e.getBoundingClientRect(), nm = e.className + ':' + e.textContent.slice(0, 9); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1 || e.scrollWidth > e.clientWidth + 2) B.push('切れ ' + nm); v.slice(i + 1).forEach(function (f) { if (e.contains(f)) return; var s = f.getBoundingClientRect(); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3) B.push('重なり ' + nm + '×' + f.className + ':' + f.textContent.slice(0, 9)); }); }); return B;
      }), []);
    };
    var look0 = look; look = async function (k) { await look0(k); is(z + ' ' + k + ' ボタンが さわれる', await require('./ataru.js')(p, '.cmd'), []); };
    await L.run(function (c) { return c.q && (IRO ? c.l.length > 1 : c.ky); }); await look('問題');
    if (IRO) { is(z + ' 色の箱', await p.evaluate(function () { return [].map.call(document.querySelectorAll('.cmd .irs button'), function (b) { return b.querySelectorAll('.irt i').length; }).sort().join(); }), '4,5,5'); return p.close(); }
    // HEYA=1：「10が 8こと 1が 2こ」は、位の部屋（kurai.js）で数える。「80」とまちがえたら、まちがえた 一の位の部屋だけが開き、終わると 答えの画面へもどる
    if (process.env.HEYA) {
      var ma = function () { return p.waitForFunction(function () { return !document.querySelector('.cmd.hold,.cmd.yom'); }); }, kazoe = async function (v) { await p.locator('.kri .krc [data-v="' + v + '"]').first().click(); await p.waitForTimeout(1900); }, na = async function (k) { if (OUT) await p.screenshot({ path: OUT + '/' + z + '_戦' + ++n + k + '.png' }); };
      await ma(); await L.key('80'); await p.waitForSelector('.kri .krc [data-v]'); await p.waitForTimeout(400); await na('80の後'); await kazoe(2); await p.waitForSelector('.kri', { state: 'detached' });
      // 数えた「2」だけを答えにしても、まちがいにしない。答えの箱の 一の位に うすい2が出る（2027-01-01）
      await ma(); is(z + ' 答えの箱', await p.evaluate(function () { return [].map.call(document.querySelectorAll('.cmd .ket s'), function (e) { return e.textContent + (e.querySelector('u') ? 'u' : ''); }).join('|'); }), '|2u'); await look('もどった後'); await L.key('2'); await p.waitForTimeout(500); is(z + ' 1つだけでは まちがいにしない', await p.evaluate(function () { return document.querySelectorAll('.cmd .ket s.ari').length + ',' + !!document.querySelector('.kri,.cmd.hold'); }), '1,false'); await na('2だけ'); await p.locator('.cmd [data-y="消す"]').click();
      await ma(); await p.locator('.cmd .kzbt').tap(); await p.waitForSelector('.kri .krc [data-v]'); await p.waitForTimeout(400); await na('部屋'); is(z + ' 部屋の絵の数', await p.evaluate(function () { return document.querySelectorAll('.kri .krb u').length + ',' + document.querySelectorAll('.kri .krb i').length; }), '8,2');
      await kazoe(2); await kazoe(8); await p.waitForTimeout(2500); await na('終わり'); await p.locator('.kri [data-e]').click(); await p.waitForSelector('.kri', { state: 'detached' });
      await ma(); is(z + ' 部屋を全部見た後は うすい数を出さない', await p.evaluate(function () { return document.querySelectorAll('.cmd .ket s').length + ',' + document.querySelectorAll('.cmd .ket u').length; }), '2,0'); await L.key('82'); await p.waitForTimeout(600); is(z + ' 正解になる', await p.evaluate(function () { return !document.querySelector('.cmd .kyp [data-y]:not([disabled])'); }), true); return p.close();
    }
    var free = function () { return p.waitForFunction(function () { return !document.querySelector('.cmd.hold,.cmd.yom'); }); }, osu = async function (k) { await free(); await p.locator('.cmd .kzbt').tap(); await p.waitForSelector('.hbx'); await look(k); await p.locator('.hbx [data-n]').tap(); await p.waitForSelector('.hbx', { state: 'detached' }); };
    await osu('ヒント'); await L.key('38'); await p.waitForSelector('.cmd [data-b]'); await free(); await look('小さい問い'); await p.locator('.cmd [data-b="120"]').tap(); await p.waitForSelector('.cmd [data-y]'); await look('おしいの後'); await osu('おしいの後のヒント');
    await free(); await L.key('123'); await p.waitForTimeout(600); is(z + ' 正解になる', await p.evaluate(function () { return !document.querySelector('.cmd .kyp [data-y]:not([disabled])'); }), true); await p.close();
  }
})().catch(function (e) { console.log('とまった', e.message.slice(0, 900)); process.exit(1); });
