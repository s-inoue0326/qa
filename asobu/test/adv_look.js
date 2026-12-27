// 5・6さい の冒険の点検：はじめて／小さい子の入口からの引っこし→戦い（数える・かたち・ことば だけが出る）→勝つ。PLAYWRIGHT=… node asobu/test/adv_look.js <qaフォルダ> <出力先> [360x640 など]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_adv', bad = 0;
var SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '810x1010', '1080x810', '667x375'], MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; p.setDefaultTimeout(9000); p.on('pageerror', function (e) { ng(size, e.message); });
  await p.addInitScript(function () { window.SAID = []; var S = { getVoices: function () { return []; }, cancel: function () {}, speak: function (u) { SAID.push(u.text); setTimeout(function () { if (u.onend) u.onend(); }, 40); }, addEventListener: function () {} }; Object.defineProperty(window, 'speechSynthesis', { value: S }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    document.addEventListener('DOMContentLoaded', function () { var m = Chiisai.make; Chiisai.make = function () { var x = m.apply(this, arguments); window.__x = x; window.__k = arguments[0]; return x; }; }); });
  await require('./play.js')(p); var load = function () { return p.evaluate(function () { return GameSave.load(); }); }, shot = function (k) { return p.screenshot({ path: OUT + '/' + size + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); };
  var set = function (f) { return p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); }, f); };
  var fit = async function (k) { var r = await p.evaluate(function () { var c = document.querySelector('.chb').getBoundingClientRect(), o = []; document.querySelectorAll('.chb .cho button,.chb .chq,.chb .chs span').forEach(function (b) { var q = b.getBoundingClientRect(); if (q.bottom > Math.min(innerHeight, c.bottom) + 1.5 || q.top < c.top - 1.5 || q.right > innerWidth + 1 || q.left < -1 || b.scrollWidth > b.clientWidth + 3 && b.tagName === 'BUTTON') o.push(b.textContent.slice(0, 12) + Math.round(q.bottom - c.bottom)); }); return o; }); if (r.length) ng(size, k, '切れ', r.join('｜')); };
  var talk = async function () { await p.waitForTimeout(250); while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } };
  var begin = async function () { await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); };
  // はじめて：5・6さい を選ぶと、名前を打つ所をとばして、冒険から始まる
  await p.goto(url); await p.click('#go'); await begin(); await p.click('.osu [data-g=y5]'); await p.waitForSelector('[data-f]'); await shot('1仲間'); await p.locator('[data-f]').first().click(); await p.click('#ok'); await p.waitForSelector('#fd'); var s = await load(); if (!s.small || !s.small.adv || !s.opt.yomi || !s.opt.auto) ng(size, '設定', JSON.stringify([s.small, s.opt]));
  // 引っこし：小さい子の入口の記録は、主人公と仲間を選んでから冒険へ。記録は残る
  await set('s.small={age:5,lv:{kazu:4,onaji:2,kotoba:0},n:7};s.coin=55;s.opt.auto=false;'); await p.reload(); await p.click('#go'); await begin(); await p.locator('[data-f]').nth(1).click(); await p.click('#ok'); await p.waitForSelector('#fd'); s = await load(); if (s.coin !== 55 || s.small.n !== 7 || s.small.lv.onaji !== 2 || s.small.lv.kazu !== 2 || s.small.mv || !s.opt.auto) ng(size, '引っこし', JSON.stringify([s.coin, s.small]));
  await p.waitForTimeout(1500); await talk(); await shot('2町');
  // 戦い
  await p.route('**/field.json*', async function (r) { var F = await (await r.fetch()).json(); delete F.zones; await r.fulfill({ json: F }); });
  await set('s.clear=2;s.seen=Object.assign(s.seen,{craft:1,walk:1,adv:1,n2:1,type:1,fuse:1});s.run[2]={i:1,foes:["e11","e18","e18"]};delete s.pos;s.small.lv={kazu:2,onaji:2,kotoba:3};s.small.y=4;'); await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await talk(); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; });
  await p.evaluate(function () { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 12; }); });
  var seen = {}, n = 0, t0 = Date.now(), miss = 0; await p.waitForSelector('.arena');
  // 指で線を引く1問（6問に1回）。360x640 は「べつの もんだい」、ほかは指で解く
  var yubi = async function () {
    var k = await p.evaluate(function () { var g = __yubi; return g.x.walk ? 'ten' : g.x.food ? 'meiro' : 'musubi'; }), un = 'y' + k; await p.waitForTimeout(500); if (!seen[un]) { seen[un] = 1; await shot('7' + k); }
    var cut = await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.yov button,.yov .chq,.yb,.yb rect,.yb circle'), function (b) { var q = b.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1 || q.top < -1; }).length; }); if (cut) ng(size, un, '切れ', cut);
    if (!seen.skip) seen.skip = 1; if (size === '360x640' && !seen.sk) { seen.sk = 1; await p.click('.yov [data-z]'); await p.waitForSelector('.chb .cho button'); return; }
    var L = await p.evaluate(function () { var g = __yubi, x = g.x; if (x.walk) return x.walk.map(function (v) { return v.map(function (i) { return g.P(i); }); }); if (x.food) { g.t = [x.s]; var l = [x.s], c = x.s; while (c !== x.g) { c = x.near(c).filter(function (q) { return x.open[c < q ? c + '-' + q : q + '-' + c] && x.D[q] < x.D[c]; })[0]; l.push(c); } return [l.map(g.P)]; } return x.a.map(function (n, i) { return i % 2 ? [g.B[x.b.indexOf(n)], g.A[i]] : [g.A[i], g.B[x.b.indexOf(n)]]; }); }), b = await p.locator('.yb svg').boundingBox();
    for (var l of L) { await p.mouse.move(b.x + l[0][0], b.y + l[0][1]); await p.mouse.down(); for (var q of l.slice(1)) await p.mouse.move(b.x + q[0], b.y + q[1], { steps: 3 }); await p.mouse.up(); }
    await p.waitForSelector('.yov', { state: 'detached' }).then(function () { seen.line = 1; }, function () { ng(size, un, '解けない'); });
  };
  while (Date.now() - t0 < 80000 && !await p.locator('#nx').count()) {
    if (await p.locator('.wr,.cmd [data-q],.cmd .kyp').count()) { ng(size, '算数か漢字が出た'); await shot('x'); break; }
    if (await p.locator('.yov .yb:not(.ok) svg *').count()) { await yubi(); continue; }
    if (await p.locator('.chb .cho button:not([disabled])').count() && !await p.locator('.chb .ok').count()) {
      var k = await p.evaluate(function () { return window.__k; }), id = await p.evaluate(function () { return __x.say + __x.key; }); if (!seen[k]) { seen[k] = 1; await p.waitForTimeout(120); await shot('3' + k); await fit(k); }
      if (!miss && k === 'kazu') { miss = 1; await p.locator('.chb .cho button').nth(await p.evaluate(function () { return __x.op.findIndex(function (o) { return !o.a; }); })).click(); await p.waitForFunction(function () { return document.querySelectorAll('.ck').length === __x.n; }); await shot('4数える'); await p.waitForFunction(function () { return /いくつ/.test(document.querySelector('.chq').textContent); }); }
      await p.locator('.chb .cho button').nth(await p.evaluate(function () { return __x.op.findIndex(function (o) { return o.a; }); })).click({ timeout: 2000 }).catch(function () {}); n++; await p.waitForTimeout(150);
    } else if (await p.locator('.cmd [data-m]:not([disabled])').count()) { if (!seen.m) { seen.m = 1; await p.waitForTimeout(700); await shot('5技'); } await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 800 }).catch(function () {}); }
    await p.waitForTimeout(60);
  }
  if (!await p.locator('#nx').count()) { ng(size, '勝てない・進まない', n); await shot('y'); } else await shot('6勝ち'); s = await load(); if (!seen.skip) ng(size, '線の問題が出ない'); if (!seen.kazu || !seen.onaji || !seen.kotoba) ng(size, '出た種類', JSON.stringify(seen)); if (!(s.small.last || []).length || !s.small.day || s.small.lv.kazu > 2 || !(s.hero.exp > 0 || s.hero.lv > 1)) ng(size, '記録', JSON.stringify([s.small, s.hero.lv, s.hero.exp])); if (Object.keys(s.hero.seen).length) ng(size, '算数の記録に混ざった', JSON.stringify(s.hero.seen));
  if (process.env.SAID) console.log(size, (await p.evaluate(function () { return SAID; })).slice(0, 40).join('｜')); await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); await Promise.all(SIZE.map(function (z) { return run(br, z).catch(function (e) { ng(z, e.stack.slice(0, 700)); }); })); await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK 冒険'); process.exit(bad ? 1 : 0); });
