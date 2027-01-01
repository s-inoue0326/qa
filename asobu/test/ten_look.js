// 7大天使の話を、本物の流れ（大ボスに勝った後）で通して写す。絵がまだの天使は、出る事だけ見る（ONB=1 で全員を出したつもりで見る）
// PLAYWRIGHT=… [SMALL=1] [ONB=1] [CH=3,6,9,10] node asobu/test/ten_look.js <qaフォルダ> <出力先> [810x1080,…]
require('./tobasu.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/ten', bad = 0, B = process.env.ONB, SM = !!process.env.SMALL;
var A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json', 'utf8')), R = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')), TEN = A.tale.ten, MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
if (B) TEN.list.forEach(function (x) { x.on = 1; }); var ALL = TEN.list.every(function (x) { return x.on; }), CH = (process.env.CH || '3,6,9,10').split(',').map(Number); fs.mkdirSync(OUT, { recursive: true });
var NK = !!process.env.NOKAMI, OKK = function (x) { return (x.kami == null || !!x.kami === !NK) && x.hj !== 0; }; TEN.list = TEN.list.map(function (x) { return Object.assign({}, x); });   // NOKAMI=1＝紙を食べさせた事が無い子
var TX = { list: TEN.list.filter(OKK).map(function (x) { return Object.assign({}, x, { e: x.e.filter(OKK) }); }), fin: TEN.fin.filter(OKK) };
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
var srv = http.createServer(function (q, r) {
  var u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u); if (f.endsWith('/')) f += 'index.html'; if (/data\/town\.json$/.test(f)) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(A)); }
  if (B && /img\/tasuke\/\w+\.webp$/.test(f) && !fs.existsSync(f)) f = process.env.STAND || ROOT + '/asobu/img/tasuke/sasaeru_idle.webp';   // まだの絵の代わり
  fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save, core: function () { return C; } };/*END*/'); r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
async function run(br, z) {
  var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { ng(z, e.message); });
  await p.route('**/packs.json', function (r) { return r.fulfill({ json: { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go'); var seen = {}; ['intro', 'walk', 'adv', 'craft', 'quiz', 'type', 'cave', 'home', 'shop'].forEach(function (k) { seen[k] = 1; });
  for (var c of CH) {
    await p.evaluate(async function (o) { if (window.Walk && Walk.now) Walk.now.stop(); var s = __t.save(), C = __t.core(); if (!s.hero.grade) { C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); if (o.sm) C.osusume(s, 'y5', false, Chiisai); } Object.assign(s.hero, { name: 'テスト', won: o.c, lv: Math.min(100, o.c * o.L), exp: 0, bank: 0 }); Object.assign(s, { friend: 'p1', friends: ['p1'], seen: o.seen, clear: 8, ended: true, told: o.c - 1, gate: o.c - 1, den: 1, ate: o.ate, pos: [12, 38], tale: null, ten: [1, 3, 4, 5, 6, 7, 8, 9].reduce(function (m, w) { if (w < o.c) m[w] = 1; return m; }, { pal: 1 }) }); await __t.put(); }, { c: c, L: R.learn.lvPerStep, seen: seen, sm: SM, ate: NK ? [] : ['t1'] });
    await p.reload(); await p.click('#go'); await p.waitForSelector('.ov'); var o = [], pic = 0;
    for (var i = 0; i < 70; i++) {
      await p.waitForTimeout(300); if (!await p.locator('.ov').count()) { await p.waitForTimeout(300); if (!await p.locator('.ov').count()) break; }
      var t = await p.evaluate(function () { var e = document.querySelector('.ov .tx'); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; });
      if (await p.locator('.ov.story .sac').count() && (/天使|てんし|エル|羽|はね|大魔王|だいまおう|いす|名前|昔話|太陽神|たいよう|火|ひ|姿|へんしん|おはなし|きみ|君/.test(t))) { await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/' + z + (SM ? 's' : '') + '_' + c + '_' + (++pic) + '.jpg', type: 'jpeg', quality: 82 }); var q = await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.stage .sac img'), function (x) { return !x.naturalWidth; }).length + ([].some.call(document.querySelectorAll('.ov .panel,.ov .stage'), function (b) { var q = b.getBoundingClientRect(); return q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1; }) ? 100 : 0); }); if (q) ng(z, c, '絵か はみ出し', q); }
      o.push(t); await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }).catch(function () {});
    }
    if (process.env.CUT && c === +process.env.CUT) await cut(p, z, c);
    var T = TX.list.filter(function (x) { return x.w === c; })[0], k = SM ? 'ss' : 'say', all = o.join('｜');
    if (T && T.on !== +(T.e.every(function (x) { return all.indexOf(x[k][0].split('{')[0]) >= 0; }))) ng(z, c, '天使の話', all); if (c === 10 && ALL !== TX.fin.every(function (x) { return all.indexOf(x[k][0].split('{')[0]) >= 0; })) ng(z, '終わりの話', all); if (c === 10 && ALL === all.indexOf('さびしかった、') >= 0) ng(z, '前の終わりと かさなる'); if (c === 10 && ALL) { var mt = all.split('うで試しに来る'); if (mt.length !== 2 || mt[0].indexOf(TX.fin[TX.fin.length - 1][k][0]) < 0) ng(z, 'クリア後の案内は、結末の後に1回', all); } if (/\{maou\}/.test(all)) ng('{maou}');
    var tn = await p.evaluate(function () { return __t.save().ten; }); if (T && !!T.on !== !!(tn || {})[c]) ng(z, c, '会った印', JSON.stringify(tn)); console.log(z, c, '場面', pic);
  }
  await cx.close();
}
// NOKAMI=1：紙を食べさせた事が無い子
// CUT=9：話の途中で閉じて開き直すと、また初めから出て、見終わると もう出ない事。told（章の話を見た印）は付いたままにする。10章まで済んだ古い記録で、7人と終わりの話が1話ずつ順に出る事も見る
async function cut(p, z, c) {
  var T = c === 10 ? { e: TX.fin } : TX.list.filter(function (x) { return x.w === c; })[0], k = SM ? 'ss' : 'say', head = function (e) { return e[0][k][0].replace('{maou}', 'ワスレール'); }, tx = function () { return p.evaluate(function () { var e = document.querySelector('.ov.story .tx'); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; }); };
  var open = async function () { await p.reload(); await p.click('#go'); await p.waitForTimeout(1800); return tx(); }, through = async function () { for (var i = 0; i < 20 && await p.locator('.ov').count(); i++) { await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }).catch(function () {}); await p.waitForTimeout(350); } await p.waitForTimeout(400); };
  await p.evaluate(async function (c) { var s = __t.save(); s.told = c; delete s.ten[c]; await __t.put(); }, c);
  if ((await open()).indexOf(head(T.e)) < 0) ng(z, '閉じた後に出ない'); await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }); await p.waitForTimeout(500);
  if ((await open()).indexOf(head(T.e)) < 0) ng(z, '途中で閉じたら、もう出ない'); await through(); if (await open()) ng(z, '見終わったのに、また出る');
  await p.evaluate(async function () { if (window.Walk && Walk.now) Walk.now.stop(); var s = __t.save(); s.hero.won = s.told = 10; s.ten = null; await __t.put(); });
  for (var e of TX.list.map(function (x) { return x.e; }).concat([TEN.pal.e, TX.fin])) { var t = await open(); if (t.indexOf(head(e)) < 0) ng(z, '古い記録', head(e), t); if (e === TEN.pal.e) { await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }); await p.waitForTimeout(500); if ((await open()).indexOf(head(e)) < 0) ng(z, '4体の話：途中で閉じたら、もう出ない'); } await through(); } if (await open()) ng(z, '古い記録：まだ出る');
  // 11体目より後：結末をまだ見ていない子は「結末→案内」、見た子は案内だけ。どちらも案内は1回
  for (var fin of [0, 1]) {
    await p.evaluate(async function (fin) { if (window.Walk && Walk.now) Walk.now.stop(); var s = __t.save(); s.hero.won = 11; s.told = 10; s.clear = 8; s.ten = { pal: 1 }; for (var i = 1; i < 10 + fin; i++) s.ten[i] = 1; await __t.put(); }, fin);
    var l = [await open()]; for (var i = 0; i < 40 && await p.locator('.ov').count(); i++) { await p.locator('.ov').last().click({ position: { x: 5, y: 5 } }).catch(function () {}); await p.waitForTimeout(350); var x = await p.evaluate(function () { var e = document.querySelector('.ov .tx'); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; }); if (x !== l[l.length - 1]) l.push(x); }
    l = l.join('｜'); if (l.split('まだおぼえているかな').length !== 2 || (l.indexOf(head(TX.fin)) >= 0) === !!fin) ng(z, '11体目より後', fin, l);
  }
  await p.evaluate(async function (c) { var s = __t.save(); s.hero.won = s.told = 10; s.ten = { 10: 1, pal: 1 }; s.ten[c] = 1; await __t.put(); }, c); console.log(z, '閉じる点検', c);
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); await Promise.all((process.argv[4] || '810x1080').split(',').map(function (x) { return run(br, x).catch(function (e) { ng(x, e.stack); }); })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
