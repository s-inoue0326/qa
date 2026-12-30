// 敵が たまごを落とす場面を写す：小学生の戦い・5さいの戦い・宿題の戦い（hw＝小学生、hw5＝5さいの「宿題バトル」） → 地図のお知らせ → たまごを選ぶ
// SIZES=810x1010,412x780 PLAYWRIGHT=… node asobu/test/tamago_look.js <qaフォルダ> <出力先>
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_tamago', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var B = "s.hero.lv=12;s.hero.grade=2;s.clear=2;s.ended=true;s.told=s.hero.won;s.gate=s.hero.won;s.warp={w1:1};s.seen={intro:1,walk:1,adv:1,craft:1,quiz:1,type:1,def:1,cave:1,cavein:1,home:1,fuse:1,win:1};s.hero.egg={all:20,wait:0,rev:0,day:'',id:'',n:0,dw:9};";
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], t = z + '_' + kind, cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), i, s; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', t, e.message); });
    var hw = kind.slice(0, 2) === 'hw', y5 = /5$/.test(kind); if (!hw) var H = await require('./play.js')(p); await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (!window.GameCore) return; var m = GameCore.make; GameCore.make = function () { var C = m.apply(this, arguments); C.fastSec = function () { return 0; }; return C; }; var c = window.Chiisai && Chiisai.make; if (c) Chiisai.make = function () { return window.__x = c.apply(this, arguments); }; }); });   // 点検は答えるのが早いので「早い」の判定を止める
    var shot = function (k) { return p.screenshot({ path: OUT + '/' + t + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); }, load = function () { return p.evaluate(function () { return GameSave.load(); }); }, set = async function (f) { await p.evaluate(async function (f) { var s = await GameSave.load(); delete s.live; new Function('s', f)(s); await GameSave.put(s); }, f); await p.reload(); };
    var cut = async function (k) { is(t + ' ' + k + '：ボタンが切れない', await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.cmd button,.ov button'), function (b) { var r = b.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1); }).map(function (b) { return b.textContent; }); }), []); };
    try {
      await p.goto(url); await p.waitForSelector('#go'); await p.waitForFunction(function () { return window.Pack && window.GameSave; }); await p.click('#go'); await p.click('.skip'); await p.click('#kok'); await p.click('.osu [data-g=' + (y5 ? 'y5' : 'g2') + ']'); if (!y5) await p.click('[data-a=ok]'); await p.click('[data-f=p2]'); await p.click('#ok'); await require('./kamio.js')(p); await p.waitForTimeout(900);
      if (hw) {
        await set(B + 's.clear=8;s.pack={g:2,st:{},own:{}};'); await p.waitForSelector('#go'); var D = await p.evaluate(async function () { var d = new Date(), D = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), id = 't' + D.slice(2).replace(/-/g, '') + 'abc123'; await Pack.add({ id: id, d: D, g: 2, t: '二けたの たし算', q: [['12＋5', '17', '16', '18', '12に5をたす'], ['20＋8', '28', '27', '29', '20に8をたす'], ['31＋6', '37', '36', '38', '31に6をたす']] }); var s = await GameSave.load(); s.pack.own[id] = Date.now(); await GameSave.put(s); return id; });
        await p.goto(url + '?a=2#taberu=' + D + '&w=main'); await p.reload(); await p.waitForSelector('#ag,#go'); if (!await p.locator('#ag').count()) await p.click('#go', { timeout: 2500 }).catch(function () {});
      } else { await set(B + "s.run={2:{i:0,foes:['e11','e01']}};s.hero.lv=30;"); await p.click('#go'); await p.waitForSelector('#fd'); await p.waitForTimeout(700); for (i = 0; i < 8 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click().catch(function () {}); await p.waitForTimeout(250); }
        await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function () { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); }); }); }
      var egg = false, A = { '12': '17', '20': '28', '31': '37' }, k = 0, end = Date.now() + 80000;
      while (Date.now() < end) {
        if (await p.locator('.egf').count()) { egg = true; await shot('1とび出す'); await p.waitForTimeout(450); await shot('2落ちた'); await cut('落ちた'); break; }
        if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 700 }).catch(function () {});
        else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').first().click({ timeout: 700 }).catch(function () {});
        else if (await p.locator('#ag').count()) await p.click('#ag', { timeout: 700 }).catch(function () {});
        else if (hw && await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 700 }).catch(function () {});
        else if (hw && await p.locator('.wr').count()) await p.locator('.wr button,.ov button', { hasText: 'よける' }).first().click({ timeout: 700 }).catch(function () {});   // 受ける番の漢字は、よける
        else if (hw) { if (await p.locator('.kyp').count()) { var q = await p.locator('.cmd').innerText(), a = A[(q.match(/(12|20|31)\s*＋/) || [])[1]]; if (a) { if (await p.locator('.cmd .hsn').count()) a = a.split('').reverse().join(''); for (var ch of a) await p.click('.cmd [data-y="' + ch + '"]', { timeout: 700 }).catch(function () {}); await p.click('.cmd [data-y="決定"]', { timeout: 700 }).catch(function () {}); } } else if (await p.locator('.cmd [data-q]:not([disabled])').count()) await p.evaluate(function () { var b = [].filter.call(document.querySelectorAll('.cmd [data-q]'), function (b) { return /^(17|28|37)$/.test(b.dataset.q); })[0]; if (b) b.click(); }); else if (await p.locator('#fd').count()) { var y = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'][k++ % 4]; await p.keyboard.down(y); await p.waitForTimeout(400); await p.keyboard.up(y); } }
        else if (await p.locator('.yov [data-z]').count()) await p.click('.yov [data-z]', { timeout: 700 }).catch(function () {});   // 線を引く問題は、別の問題にかえる
        else if (await p.locator('.chb .cho button').count()) { await p.locator('.chb .cho button').nth(await p.evaluate(function () { return __x.op.findIndex(function (o) { return o.a; }); })).click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
        else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 700 }).catch(function () {});
        else if (await p.locator('.cmd [data-q]:not([disabled]),.cmd [data-y]:not([disabled])').count()) await H.quiz().catch(function () {});
        else if (await p.locator('.wr').count()) await H.write().catch(function () {});
        await p.waitForTimeout(40);
      }
      is(t + ' たまごが落ちる', egg, true); if (!egg) { await shot('_NG'); return cx.close(); }
      s = await load(); is(t + ' 記録', [s.hero.egg.wait, s.hero.egg.dw, s.hero.egg.dn], [1, 0, 1]);
      if (kind !== 'hw5') { await p.waitForSelector('#nx'); await p.waitForTimeout(700); await shot('3勝った'); await cut('勝った'); await p.click('#nx'); }
      if (!hw || await p.waitForSelector('.talk', { timeout: 12000 }).catch(function () {})) { await p.waitForSelector('.talk'); await p.waitForTimeout(500); await shot('4お知らせ'); for (i = 0; i < 20 && !await p.locator('.egs').count(); i++) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(250); } await p.waitForSelector('.egs'); await p.waitForTimeout(300); await shot('5選ぶ'); await cut('選ぶ'); }
    } catch (e) { bad++; console.log('NG', t, (e.stack || '').split('\n').slice(0, 4).join(' ')); await shot('_NG'); }
    await cx.close();
  }
  var l = []; (process.env.SIZES || '810x1010,412x780,1080x810').split(',').forEach(function (z) { (process.env.KIND || 'g2,y5,hw,hw5').split(',').forEach(function (k) { l.push([z, k]); }); });
  await Promise.all([0, 1, 2, 3].map(async function () { while (l.length) { var x = l.shift(); await one(x[0], x[1]); } })); await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
