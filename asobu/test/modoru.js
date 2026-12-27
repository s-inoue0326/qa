// 「もどる」が、どの画面でも右上の同じ所にあり、押すと1つ前の画面へもどるか
// SIZES=810x1010,412x780 PLAYWRIGHT=… node asobu/test/modoru.js <qaフォルダ> <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_modoru', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  async function one(z) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    var shot = function (k) { return p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); };
    var look = async function (k, sel) {         // 右上にあり、言葉は「もどる」、ほかのボタンに隠れていない
      await p.waitForSelector(sel || '#bk'); await p.waitForTimeout(350); await shot(k);
      var v = await p.evaluate(function (sel) { var b = document.querySelector(sel), q = b.getBoundingClientRect(), t = b.cloneNode(true); t.querySelectorAll('rt').forEach(function (r) { r.remove(); }); var e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return [t.textContent.trim(), innerWidth - q.right < 26 && innerWidth - q.right >= 0 && q.top < 22 && q.top >= 0, q.height >= 43, !!e && b.contains(e)]; }, sel || '#bk'); is(z + ' ' + k, v, [sel === '#bt' ? 'にげる' : 'もどる', true, true, true]);
    };
    var clear = async function () { for (var i = 0; i < 14 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(280); } };
    var field = async function () { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.waitForTimeout(500); await clear(); };
    var go = async function (f) { await p.evaluate(async function (f) { var s = await GameSave.load(); delete s.live; new Function('s', f)(s); await GameSave.put(s); }, f || ''); await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await field(); };
    var last = '', ev = function (k) { last = k; return p.evaluate(function (k) { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === k || x.kind === k; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 6; }); }, k); };
    var until = async function (sel, btn) { for (var i = 0; i < 160 && !await p.locator(sel).count(); i++) { await clear(); if (!/data-m/.test(sel) && await p.locator('.arena .bkb').count() && await p.locator('.cmd [data-m]').count()) { await p.click('#bt').catch(function () {}); await p.click('.ov [data-i="1"]').catch(function () {}); await field(); await ev(last); } if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button')[btn || 'first']().click({ timeout: 800 }).catch(function () {}); await p.waitForTimeout(150); } await p.waitForSelector(sel); };
    try {
      // はじめて遊ぶ時：進んで、1つずつもどる
      await p.goto(url); await p.click('#go'); await p.click('.skip'); await look('0主人公'); await p.click('#bk'); await p.waitForSelector('#go'); await p.click('#go'); await p.click('.skip'); await p.click('#kok'); await p.waitForSelector('.osu'); await shot('0だれ'); await p.click('.osu [data-x]'); await p.waitForSelector('#kok');
      await p.click('#kok'); await p.click('.osu [data-g=g2]'); await p.waitForSelector('.kana'); await shot('0名前'); await p.click('[data-a=no]'); await p.waitForSelector('.osu'); await p.click('.osu [data-g=g2]'); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await look('0仲間を選ぶ'); await p.click('#bk'); await p.waitForSelector('.kana'); await p.click('[data-a=ok]'); await p.click('[data-f=p3]'); await p.click('#ok'); await field();
      is(z + ' はじめての記録', await p.evaluate(async function () { var s = await GameSave.load(); return [s.hero.name.slice(-1), s.friend, s.hero.grade]; }), ['ア', 'p3', 1]);
      var B = "s.hero.lv=14;s.coin=900;s.friends=['p1','k027'];s.friend='p1';s.clear=8;s.ended=true;s.told=s.hero.won;s.gate=s.hero.won;s.warp={w1:1,w2:1};s.seen={intro:1,walk:1,adv:1,craft:1,quiz:1,type:1,def:1,cave:1,cavein:1,home:1};s.bag={ho:9,mi:9,ku:9,ka:9,to:9,li:9,ya:9};s.pos=[21,45];";
      await go(B);
      for (var k of [['#stt', '1ステータス'], ['#isl', '1仲間'], ['#dic', '1図鑑'], ['#set', '1設定']]) { await p.click(k[0]); await look(k[1]); await p.click('#bk'); await field(); }
      await p.click('#isl'); await p.click('#mv'); await look('2技'); await p.click('#bk'); await p.waitForSelector('#ks'); is(z + ' 技→仲間', await p.locator('#ks').count(), 1); await p.click('#ks'); await look('2主人公'); await p.click('#bk'); await p.waitForSelector('#ks'); await p.click('#bk'); await field();
      await p.click('#set'); await p.click('#ad'); await look('2おうちの方へ'); await p.click('#bk'); await p.waitForSelector('#os'); is(z + ' おうちの方へ→設定', await p.locator('.adx').count(), 0); await p.click('#bk'); await field();
      await go(B + "s.pos=[9,60];"); await p.click('#ov'); await p.waitForSelector('.mpb [data-t]'); await p.waitForTimeout(400); await shot('2町へ行く'); await p.click('.mpb [data-t]'); await p.click('.flyq [data-i="0"]'); await field(); is(z + ' 地図から町へ', await p.evaluate(async function () { return (await GameSave.load()).pos; }), [12, 37]); await go(B);
      await p.click('#au'); await p.waitForSelector('.ov'); await shot('2オート確かめ'); await p.click('.ov [data-i="0"]'); is(z + ' オートは確かめてから', await p.locator('.fld.aut').count(), 0);
      await go(B + "s.pos=[9,60];s.live=null;"); await p.click('#au'); await p.click('.ov [data-i="1"]'); await p.waitForTimeout(500); await shot('2オート'); is(z + ' オートを止めるボタンが見える', await p.evaluate(function () { var b = document.querySelector('#ax'), q = b.getBoundingClientRect(); return q.top >= 0 && q.bottom < innerHeight / 3 && b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)); }), true);
      await p.waitForSelector('.arena', { timeout: 30000 }); await p.waitForSelector('#am'); await p.waitForTimeout(300); await shot('2オートの戦い'); await p.click('#am'); is(z + ' 戦いの中でも止まる', await p.locator('#am').count(), 0); await go(B);
      await p.click('#set'); await p.click('#sr'); await look('2仲間を選び直す'); await p.click('#bk'); await p.waitForSelector('#sr'); await p.click('#sr'); await p.click('[data-f=p3]'); await field(); await shot('2選び直した'); is(z + ' 押すだけで仲間が替わり、ほかは残る', await p.evaluate(async function () { var s = await GameSave.load(); return [s.friend, s.friends, s.hero.lv, s.coin]; }), ['p3', ['p3', 'p1', 'k027'], 14, 900]);
      await ev('shop'); await until('#bk'); await look('3お店'); await p.click('#bk'); await field();
      await go(B); await ev('cave'); await until('#out'); await p.waitForTimeout(500); await clear(); await look('3ダンジョン', '#out'); await p.click('#out'); await p.click('.ov [data-i="1"]'); await p.click('.ov .go >> nth=0'); await field();
      await go(B + "s.clear=1;s.run={};delete s.pos;"); await ev('dig'); await until('.wall'); await clear(); await look('3ブロックほり'); await p.click('#bk'); await field();
      await go(B + "s.clear=2;s.run={2:{i:0,foes:['e11','e01']}};delete s.pos;"); await ev('n3b'); await until('.cmd [data-m]', 'last'); await look('4戦い', '#bt'); await p.click('#bt'); await p.click('.ov [data-i="0"]'); await p.waitForSelector('.cmd [data-m]'); await p.click('#bt'); await p.click('.ov [data-i="1"]'); await field(); is(z + ' 戦い→地図', await p.locator('.arena').count(), 0);
      await p.reload(); await p.click('#go'); await field(); await p.click('#set'); await p.click('#san'); await look('5三問'); await p.click('#bk'); await p.waitForSelector('#go');
      await go(B + "s.small={lv:{kazu:1,onaji:1,kotoba:1},n:0};").catch(async function () { await p.waitForSelector('.chm'); }); 
      if (await p.locator('.chm').count()) { await p.click('[data-p=kazu]'); await look('6小さい子'); await p.click('#bk'); await p.waitForSelector('.chm'); await p.click('[data-p=hanashi]'); await look('6会話'); await p.click('#bk'); await p.waitForSelector('.chm'); }
    } catch (e) { bad++; console.log('NG', z, (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|modoru/.test(l); }).join(' ')); await shot('_NG'); }
    await cx.close();
  }
  await Promise.all((process.env.SIZES || '810x1010,412x780,1080x810,360x640').split(',').map(one)); await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
