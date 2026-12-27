// 2章からの物語の点検：ボスの後の話 → 次の土地 → 頼みごと3つ（話を聞く・進める・箱を探す・知らせる）→ 扉が開いた時の話 を、章ごとに画面で通す。
// PLAYWRIGHT=… [CH=2,8] node asobu/test/tale_look.js <qaフォルダ> <出力先> [412x780,1080x810 など]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_tale', bad = 0;
var SIZE = (process.argv[4] || '412x780').split(','), CH = (process.env.CH || '2,3,4,5,6,7,8,9,10').split(',').map(Number), A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json', 'utf8')), R = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save, field: field, map: function () { return FM; }, core: function () { return C; } };/*END*/'); r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { ng(size, e.message); });
  await p.route('**/packs.json', function (r) { return r.fulfill({ json: { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.route('**/rules.json*', function (r) { var j = JSON.parse(JSON.stringify(R)); Object.keys(j.meet.rate).forEach(function (k) { j.meet.rate[k] = 0; }); return r.fulfill({ json: j }); });   // 敵に会わない
  var get = function () { return p.evaluate(function () { return JSON.parse(JSON.stringify(__t.save())); }); }, plain = function (q) { return p.evaluate(function (q) { var e = document.querySelector(q); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; }, q); };
  // 話を最後まで読む。出た文を全部返す。箱が画面から出たら知らせる
  var read = async function (tag) {
    var o = []; await p.waitForSelector('.ov'); for (var i = 0; i < 60; i++) { await p.waitForTimeout(270); if (!await p.locator('.ov').count()) { await p.waitForTimeout(250); if (!await p.locator('.ov').count()) break; }
      if (await p.evaluate(function () { return [].some.call(document.querySelectorAll('.ov .panel,.ov img'), function (b) { var q = b.getBoundingClientRect(); return q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1; }); })) ng(size, tag, '画面から出た', await plain('.ov'));
      if (tag && (!i || await p.locator('.ov .spk').count() && o.length && (await plain('.ov .spk')) !== o.sp)) { await p.screenshot({ path: OUT + '/' + size + '_' + tag + '_' + i + '.jpg', type: 'jpeg', quality: 80 }); } o.sp = await plain('.ov .spk'); o.push(await plain('.ov .tx') || await plain('.ov .ah')); if (await p.locator('.ov .talk').count()) await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }).catch(function () {}); else await p.locator('.ov button').first().click().catch(function () {}); }
    return o;
  };
  var todo = async function (want, tag) { await p.waitForSelector('.todo'); var t = await plain('.todo'); if (t.indexOf(want) < 0) ng(size, tag, '「次は」', t, '←', want); if (await p.evaluate(function () { var q = document.querySelector('.todo').getBoundingClientRect(); return q.right > innerWidth + 1 || q.height > 74; })) ng(size, tag, '「次は」が大きすぎる', t); };
  var go = async function (kind) { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.evaluate(function (k) { Clock.boost = 12; var F = __t.map().F, e = F.ev.filter(function (x) { return x.kind === k; })[0]; Walk.now.go(e.at[0], e.at[1], e); }, kind); };
  var set = async function (o) { await p.evaluate(async function (o) { if (Walk.now) Walk.now.stop(); var s = __t.save(); Object.keys(o).forEach(function (k) { if (k === 'hero') Object.assign(s.hero, o.hero); else s[k] = o[k]; }); var C = __t.core(); if (!s.hero.grade) { var h = Object.assign({}, s.hero); C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.hero.won = h.won; s.hero.lv = h.lv; } await __t.put(); }, o); await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); };
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go'); var seen = {}; ['intro', 'walk', 'adv', 'craft', 'quiz', 'type', 'cave', 'home', 'shop'].forEach(function (k) { seen[k] = 1; });
  for (var c of CH) {
    var T = A.tale.list[c - 2], tag = c + '章', who = A.people[JSON.parse(fs.readFileSync(ROOT + '/asobu/data/art.json', 'utf8')).map.guests[c - 1]].name;
    await set({ friend: 'p1', friends: ['p1'], seen: seen, clear: 8, ended: true, told: c - 2, gate: c - 2, pos: [12, 38], warp: { w1: 1, w2: 1 }, hero: { name: 'テスト', won: c - 1, lv: (c - 1) * R.learn.lvPerStep, exp: 0, bank: 0 }, coin: 0, tale: null });
    var o = await read(tag + '_0始まり'); if (o.join().indexOf(T.open[0][0]) < 0) ng(size, tag, '土地の話が無い', o.join('｜')); var pe = c === 2 ? A.tale.first : A.tale.list[c - 3].end; if (c > 2 && pe.some(function (x) { return o.join().indexOf(x.say[0][0]) < 0; })) ng(size, tag, 'ボスの後の話が無い');
    for (var i = 0; i < 3; i++) {
      var a = T.asks[i], cl = (await get()).coin; if (i) { await todo('で次の頼みごと', tag); await set({ hero: { lv: (c - 1) * R.learn.lvPerStep + i * A.tale.step } }); } await todo(who + 'の話を聞こう', tag);
      await go('guest'); o = await read(tag + '_' + (i + 1) + '頼み'); if (o.length !== a.say.length) ng(size, tag, '頼みの文', o.length); await todo(a.goal.slice(0, 5), tag); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/' + size + '_' + tag + '_' + (i + 1) + '行き先.jpg', type: 'jpeg', quality: 80 });
      if (a.kind === 'find') { await go('found'); o = await read(tag + '_' + (i + 1) + '見つけた'); if (o.length !== a.found.length) ng(size, tag, '見つけた時', o.join()); } else await p.evaluate(function (a) { for (var k = 0; k < a.n; k++) __t.core().taleAdd(__t.save(), a.kind); __t.put(); __t.field(); }, a);
      await todo(who + 'に知らせよう', tag); await set({ pos: [12, 38] }); await go('guest'); o = await read(tag + '_' + (i + 1) + 'お礼'); if (o.length !== a.done.length + 1 || (await get()).coin <= cl) ng(size, tag, 'お礼', o.join('｜'));
    }
    await todo('レベル', tag); await set({ hero: { lv: c * R.learn.lvPerStep } }); o = await read(tag + '_9扉'); if (o.join().indexOf(T.gate[0][0]) < 0) ng(size, tag, '扉の話', o.join('｜')); await todo('ボスにいどもう', tag);
  }
  // 全部のボスの後と、町長に読ませてもらう「塔の記録」
  if (CH.indexOf(10) >= 0) { await set({ hero: { won: 10, lv: 100 }, told: 9 }); o = await read('最後'); if (o.join().indexOf(A.story.fin[0][0]) < 0) ng(size, '終わりの話', o.join('｜')); }
  await cx.close(); console.log(size, '終わり');
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); await Promise.all(SIZE.map(function (x) { return run(br, x).catch(function (e) { ng(x, e.stack); }); })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
