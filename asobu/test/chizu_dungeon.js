// 地図（X）に「ダンジョン」の名札が出るか。中ボスがいて「次」の印がそちらへ付く間も、頼まれた所が分かるか
// node asobu/test/chizu_dungeon.js <qaフォルダ> <写真の出力先> [1024x698,768x921 など]
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/chizu_dungeon', SIZE = (process.argv[4] || '1024x698,768x921,390x780,844x390').split(','), bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
function is(t, a, b) { if (JSON.stringify(a) === JSON.stringify(b)) return console.log('ok', t); bad++; console.log('NG', t, JSON.stringify(a), '≠', JSON.stringify(b)); }
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, ev: EV, map: function () { overview(); } };/*END*/'); r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
async function one(br, z, on) {
  var T = z + (on ? ' 頼まれた後' : ' 頼まれる前'), w = z.split('x'), cx = await br.newContext({ viewport: { width: +w[0], height: +w[1] }, hasTouch: true }), p = await cx.newPage(), er = []; p.setDefaultTimeout(25000); p.on('pageerror', function (e) { er.push(e.message); });
  try {
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async function (on) {
      var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(77);
      C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); Object.assign(s.hero, { name: 'アオ', grade: 2, lv: 23, won: 2 }); s.friend = 'p3'; s.friends = ['p3']; s.clear = 8; s.told = 2; s.gate = 2; s.ended = true; s.opt.nokami = 1; s.pos = [16, 36];
      s.tale = { w: 2, i: 1, on: on, n: 0 }; s.seen = { intro: 1, craft: 1, walk: 1, adv: 1, quiz: 1, type: 1, fuse: 1, def: 1, cave: 1, home: 1, shop: 1 }; await GameSave.put(s);
    }, on);
    await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); for (var i = 0; i < 40 && await p.locator('.ov').count(); i++) { await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }).catch(function () {}); await p.waitForTimeout(250); }
    await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function () { __t.map(); }); await p.waitForSelector('.mapv'); await p.waitForTimeout(900);
    var x = await p.evaluate(function () { var b = document.querySelector('.mpc'), t = b && b.querySelector('span'), q = t && t.getBoundingClientRect(), m = document.querySelector('.mapi').getBoundingClientRect(), hit = q && [].filter.call(document.querySelectorAll('.mpw span,.mpm i,.mpm b'), function (y) { var c = y.getBoundingClientRect(); return y !== t && getComputedStyle(y).visibility !== 'hidden' && c.left < q.right - 1 && c.right > q.left + 1 && c.top < q.bottom - 1 && c.bottom > q.top + 1; }).map(function (y) { return y.textContent; }); return b && { n: document.querySelectorAll('.mpc').length, vis: getComputedStyle(t).visibility, face: !!t.querySelector('img'), out: q.left < m.left - 1 || q.right > m.right + 1, hit: hit, t: t.textContent.slice(-5), todo: document.querySelector('.todo').textContent }; });
    await p.screenshot({ path: OUT + '/' + T.replace(' ', '_') + '.png' }); console.log(T, x && x.todo);
    is(T + ' 名札が1つ見える', x && [x.n, x.vis, x.out, x.hit, x.t], [1, 'visible', false, [], 'ダンジョン']); is(T + ' 頼んだ人の顔', x && x.face, on);
    if (x) { await p.locator('.mpc').click(); await p.waitForTimeout(300); is(T + ' 押しても地図は閉じない', await p.locator('.mapv').count(), 1); }
    if (!on) { await p.evaluate(function () { document.querySelector('.ov .mapv').closest('.ov').remove(); __t.ev.guest(); }); var all = ''; for (i = 0; i < 8; i++) { await p.waitForTimeout(700); var tx = await p.evaluate(function () { var o = document.querySelector('.ov,.talk'); if (!o) return ''; o = o.cloneNode(true); o.querySelectorAll('rt').forEach(function (r) { r.remove(); }); return o.textContent; }); if (!tx && all) break; all += tx; if (/名前を/.test(tx)) await p.screenshot({ path: OUT + '/' + z + '_話.png' }); await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }).catch(function () {}); } is(T + ' 話の中で、地図に名前があると言う', /名前を出して/.test(all.replace(/\s/g, '')), true); }
    is(T + ' エラー', er, []);
  } catch (e) { bad++; console.log('NG', T, String(e.stack).slice(0, 400)); await p.screenshot({ path: OUT + '/NG.png' }).catch(function () {}); } await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(), l = []; SIZE.forEach(function (z) { l.push([z, true], [z, false]); }); await Promise.all([1, 2, 3, 4].map(async function () { while (l.length) { var x = l.shift(); await one(br, x[0], x[1]); } })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
