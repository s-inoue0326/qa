// 休みの木（js/yasu.js）。 PLAYWRIGHT=… node asobu/test/yasu.js <qaフォルダ> [絵の出力先] ／ 計算だけなら、出力先を付けない。ONLY=810x1080 で1つの大きさだけ
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0, Y = require(ROOT + '/asobu/js/yasu.js'), K = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')).yasu, H = 3600000;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function at(d, h) { return Date.parse('2026-12-' + d + 'T00:00:00+09:00') + h * H; }
function n(r, y, now) { return Y.calc({ r: r }, y || {}, now || at(31, 0), K).n; }
is('1時間より短いと育たない・1時間ごとに1こ・昼は3こまで', [n([[at(28, 9), at(28, 9.9)]]), n([[at(28, 9), at(28, 10)]]), n([[at(28, 9), at(28, 11.5)]]), n([[at(28, 8), at(28, 17)]])], [0, 1, 2, 3]);
is('夜は8時間より長くて2こ。短い夜は1こ。朝6時からの分は、昼として足す', [n([[at(28, 18), at(29, 6)]]), n([[at(28, 22), at(29, 5)]]), n([[at(28, 18), at(29, 7)]]), n([[at(28, 17), at(29, 16)]])], [2, 1, 3, 5]);
is('短い休みを何度しても、育たない', n([0, 1, 2, 3, 4, 5].map(function (i) { return [at(28, 9 + i), at(28, 9.9 + i)]; })), 0);
is('夜と昼で、1日5こまで。何日休んでも5こまで', [n([[at(27, 18), at(28, 7)], [at(28, 8), at(28, 12)], [at(28, 13), at(28, 17)]]), n([[at(24, 18), at(28, 16)]]), n([[at(26, 18), at(27, 7)], [at(27, 8), at(27, 12)], [at(27, 18), at(28, 7)]])], [5, 5, 5]);
is('今の休みも数える（さわる前）', Y.calc({ t: at(28, 9) }, {}, at(28, 11), K).n, 2);
var s = { friends: ['p1', 'p2'] }, m = { r: [[at(28, 8), at(28, 10)]], t: at(28, 10) }; is('受け取るのは1回だけ', [Y.take(s, m, at(28, 10), K), Y.take(s, m, at(28, 10.1), K), s.ya.n], [2, 0, 2]);
m.r.push([at(28, 11), at(28, 15)]); m.t = at(31, 0); is('受け取っても、昼は1日3こまで。次の日はまた育つ', [Y.take(s, m, at(28, 15), K), (m.r.push([at(28, 16), at(28, 18)]), Y.take(s, m, at(28, 18), K)), (m.r.push([at(28, 18), at(29, 6)]), Y.take(s, m, at(29, 6), K)), s.ya.n], [1, 0, 2, 5]);
is('光らせる：足りない・仲間でない・変な色はできない', [Y.shine(s, 'p9', 1, K), Y.shine(s, 'p1', 4, K), Y.shine(s, 'p1', 2, K), s.ya.n, Y.shine(s, 'p2', 1, K), s.ya.g], [false, false, true, 0, false, { p1: 2 }]);
is('時計を戻しても、増えない', [Y.calc({ t: at(29, 0) }, {}, at(28, 0), K).n, n([[at(29, 0), at(28, 0)]])], [0, 0]);
if (!OUT) { console.log('NG', bad); process.exit(bad ? 1 : 0); }
var pw = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' }; fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, async function () {
  var br = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  async function one(size, small) {
    var nm = size + (small ? '_小さい子' : ''), z = size.split('x'), cx = await br.newContext({ viewport: { width: +z[0], height: +z[1] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', nm, e.message); });
    var shot = async function (t) { await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/' + nm + '_' + t + '.png' }); var v = await p.evaluate(function () { var o = document.querySelector('.ysv'), l = (o || document.querySelector('.gos')).querySelectorAll('button,h2,.yst,.ysh,.ys3'); return [].filter.call(l, function (e) { if (e.closest('.ysl')) return false; var r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight); }).map(function (e) { return e.id || e.className.baseVal || e.className || e.tagName; }); }); is(nm + ' ' + t + '：はみ出さない', v, []); };
    try {
      await p.goto(url); await p.waitForSelector('#go', { state: 'attached' });
      await p.evaluate(async function (a) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 2; s.coin = 320; s.friend = 'p4'; s.friends = ['p1', 'p4', 'p2', 'p3', 'k199', 'k027', 'k030']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.ended = true; s.pos = [21, 45]; s.told = s.gate = s.hero.won; s.warp = { w1: 1, w2: 1 }; s.seen = { intro: 1, walk: 1, adv: 1, craft: 1 }; s.ya = { n: 3, g: {} }; if (a) s.small = { age: 5, lv: {}, n: 0, adv: 1 }; s.seen.noau = 1; s.opt.noauto = false; await GameSave.put(s); localStorage.kids_yasu = JSON.stringify({ t: Date.now() - 2.5 * 3600000 }); }, small);
      await p.reload(); await p.waitForSelector('#go', { state: 'attached' }); await shot('1はじめ'); await require('./machi_iri.js')(p, 'yasumi'); await shot('2木'); await p.click('[data-y=take]'); await shot('3もらった');
      await p.click('[data-y=list]'); await shot('4だれ'); await p.click('[data-y=who][data-v=p4]'); await shot('5どの星'); await p.click('[data-y=col][data-v="1"]'); await shot('6光った'); await p.click('.ysv [data-y=x]');
      var v = await p.evaluate(async function () { return [(await GameSave.load()).ya, document.querySelectorAll('.ysv').length, JSON.parse(localStorage.kids_yasu).r.length]; }); is(nm + ' 記録に入る・木は空になる・休みは1回', [v[0].n, v[0].g, v[1], v[2]], [0, { p4: 1 }, 0, 1]);
      await p.reload(); await require('./machi_iri.js')(p, 'yasumi'); is(nm + ' 開き直しても、もう一度は もらえない', await p.locator('[data-y=take]').count(), 0); await p.click('.ysv [data-y=x]'); await p.reload(); await p.waitForSelector('#go');
      if (size === '810x1080' && !small) { await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); for (var i = 0; i < 14 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(260); } await p.click('#au'); await p.click('.ov [data-i="1"]'); await p.waitForSelector('.arena .ysg', { timeout: 40000, state: 'attached' }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/' + nm + '_7戦い.png' }); is(nm + ' 光るのは、その仲間だけ', await p.locator('.arena .ysg').count(), 1); }
    } catch (e) { bad++; console.log('NG', nm, e.message.split('\n')[0]); await p.screenshot({ path: OUT + '/' + nm + '_NG.png' }).catch(function () {}); } await cx.close();
  }
  var l = [['810x1080', 0], ['810x1080', 1], ['1080x810', 0], ['390x844', 0], ['390x844', 1], ['667x375', 0], ['360x640', 0]].filter(function (x) { return !process.env.ONLY || x[0] === process.env.ONLY; });
  await Promise.all([0, 1, 2].map(async function () { for (var j; j = l.shift();) await one(j[0], j[1]); })); await br.close(); srv.close(); console.log('NG', bad); process.exit(bad ? 1 : 0);
});
