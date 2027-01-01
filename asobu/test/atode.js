// 後回し（先生に きく）。 PLAYWRIGHT=… node asobu/test/atode.js <qaフォルダ> [写真の出力先]
// 紙の問題を2回まちがえる → 後回し → 次の問題 → 戦いの後か、町の知恵の先生の授業 → その問題をもう一度。1まとまりに1回だけ・残りの数は減らない・出す順は最後、も見る
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), Rules = require('../js/engine.js'), Core = require('../js/core.js'), Ky = require('../js/kyouka.js'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } else console.log('ok', k); }
var day = function (t) { return new Date(t + 9 * 36e5).toISOString().slice(0, 10); }, D = day(Date.now()), D2 = day(Date.now() + 864e5), N = [[247, 83], [226, 64], [258, 72], [239, 57]];
var PK = { id: 't' + D.slice(2).replace(/-/g, '') + '0000aa', d: D, g: 2, t: 'ひき算', q: N.map(function (n) { var a = n[0] - n[1]; return [n[0] + ' － ' + n[1] + ' は？', String(a), String(a + 100), String(a + 10), 'ひく。']; }).concat([['12 ＋ 4 は？', '16', '15', '18', 'たす。']]) };
var J = function (f) { return JSON.parse(fs.readFileSync(ROOT + '/asobu/data/' + f)); };
function mk(C) { var v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 1; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1 }; v.pack = { g: 2, st: {} }; return v; }
(function () {   // 計算だけ
  var P = require('../js/pack.js'), C = Core.make(J('rules.json'), Rules, J('town.json'), Ky, function () { return [PK]; }), s = mk(C); C.packs = function () { return [PK]; };
  s.pack.own = {}; s.pack.own[PK.id] = 1; C.owDay(s, D); var l = C.owNow(s, D), X = function (i) { return { k: PK.id + ':' + i, q: PK.q[i][0], a: PK.q[i][1] }; }, ks = function (d) { return C.owNow(s, d).map(function (q) { return q.i; }); };
  is('残り', l.length, 5); is('合う授業がある問題だけ', [C.atAble(s, X(0), D), C.atAble(s, X(4), D)], ['hako', '']);
  C.atSet(s, X(0), 'hako'); is('出す順だけ最後・数は同じ', ks(D), [1, 2, 3, 4, 0]); is('2つ目は後回しにできない', C.atAble(s, X(1), D), ''); is('受ける授業', C.atDue(s, D).id, 'hako'); is('戦いの後の誘いは1回', [C.jgAsk(s, D), C.jgAsk(s, D)], ['hako', '']);
  is('解けたら消える', (function () { C.subDone(s, { sub: 'pk', step: PK.id, k: X(0).k, right: true, sec: 9 }, D); return [C.atDue(s, D), ks(D).length, C.atAble(s, X(1), D)]; })(), [null, 4, '']);
  s = mk(C); s.pack.own = {}; s.pack.own[PK.id] = 1; C.owDay(s, D); C.atSet(s, X(0), 'hako'); C.owDay(s, D2); is('次の日は、ふつうの残りにもどる', [ks(D2).indexOf(0) >= 0, C.atDue(s, D2)], [true, null]);
  s = mk(C); s.small = { age: 5, lv: {} }; C.owDay(s, D); is('小さい子には出さない', C.atAble(s, X(0), D), '');
})();
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, x) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(x); }); });
srv.listen(0, async function () {
  var br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  // how＝'battle' 戦いの後の誘いから／'mura' 町の先生から／'iie' 後回しにしない／'mita' 絵を最後まで見た後
  async function go(z, how) { var T = z + ' ' + how, p; try {
    var cx = await br.newContext({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), n = 0; p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', T, e.message); });
    await p.addInitScript(function () { window.JGT = 300; }); await require('./play.js')(p, false); await cx.route('https://raw.githubusercontent.com/**', function (r) { r.fulfill({ json: { v: 1, packs: [PK] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
    var look = async function (k) { await p.waitForTimeout(500); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + how + (++n) + k + '.png' }); is(T + ' ' + k + ' はみ出し', await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.cmd button,.cmd .qs,.ov .panel button'), function (b) { var r = b.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1 || b.scrollWidth > b.clientWidth + 2); }).map(function (b) { return b.textContent.slice(0, 12); }); }), []); };
    var get = function () { return p.evaluate(function () { return GameSave.load(); }); }, tx = function (q) { return p.evaluate(function (q) { var e = [].slice.call(document.querySelectorAll(q)).pop(); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; }, q); };
    await p.goto(url); await p.waitForSelector('#go', { state: 'attached' });
    await p.evaluate(async function (a) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), v = new Function('C', 'return (' + a[0] + ')(C)')(C); v.pos = [21, 47]; v.km = { d: a[1] }; v.pack.own = {}; v.pack.own[a[2]] = 1; v.jg = { m: { hako: { b: '2020-01-01' } } }; await GameSave.put(v); }, [mk.toString(), D, PK.id]);
    await p.goto('about:blank'); await p.goto(url); await p.waitForTimeout(1800); await p.click('#go'); await p.click('#ag', { timeout: 4000 }).catch(function () {});
    var right = function (q, l) { var i = PK.q.findIndex(function (x) { return q.replace(/\s/g, '').indexOf(x[0].replace(/\s/g, '')) >= 0; }); return i < 0 ? l && l[0] : PK.q[i][1]; }, L = require('./tatakau.js')(p, right);
    // 1問目を、ゆっくり2回まちがえる（数字のボタンでも、選ぶ形でも）
    var c = await L.run(function (c) { return c.q && c.ar; }, 60000), q0 = c.qz, a0 = right(q0), w = String(+a0 + 1), key = PK.id + ':' + PK.q.findIndex(function (x) { return x[1] === a0; });
    // まちがえた後の 助け（絵の小さい問い・絵のヒント）は、とじて もとの問題へ
    var toji = async function () { for (var t = 0; t < 60; t++) { await p.waitForTimeout(400); var g = await p.evaluate(function () { var V = function (q) { return [].filter.call(document.querySelectorAll(q), function (e) { return e.offsetParent && !e.disabled; })[0]; }, e = V('.kri [data-x]') || V('.hbx [data-n]') || V('.cmd:not(.hold) [data-b]'); if (e) { e.click(); return 1; } return document.querySelector('.kri,.hbx,.cmd [data-b]') ? 1 : V('.cmd .kyp,.cmd [data-q],.cmd [data-at]') ? 0 : 1; }); if (!g) return; } };
    if (how === 'mita') {   // 1回まちがえた後、絵を最後まで見て、もう1回まちがえる：答えより先に「先生に きく」が出る
      await p.waitForTimeout(6500); await L.key(w); await p.waitForTimeout(400); await toji(); await p.waitForTimeout(6500); await p.locator('.cmd .kzbt').tap(); var K = require('../js/kurai.js'), m = /(\d+)\D+(\d+)/.exec(q0), S = K.plan(+m[1], '-', +m[2]);
      await p.waitForTimeout(400); if (await p.locator('.hbx [data-h]').count()) await p.locator('.hbx [data-h]').tap();
      for (var k = 0; k < S.length; k++) { await p.locator('.krc [data-v="' + (S[k].t === 'ask' ? +S[k].a : S[k].t === 'kazu' || S[k].t === 'noko' ? S[k].a : '') + '"]').tap(); await p.waitForTimeout(2400); } await p.locator('.kri [data-e]').tap(); await p.waitForSelector('.kri', { state: 'detached' }); await L.key(w); await p.waitForTimeout(900);
      is(T + ' 答えより先に「先生に きく」', [await p.locator('.cmd [data-sen]').count(), /答えは/.test(await tx('.cmd'))], [1, false]); await p.waitForFunction(function () { return !document.querySelector('.cmd.hold'); }); is(T + ' ボタンにさわれる', await require('./ataru.js')(p, '.cmd'), []); await look('絵の後'); return await cx.close();
    }
    for (var i = 0; i < 2; i++) { await toji(); await p.waitForTimeout(6500); if (await p.locator('.cmd .kyp').count()) await L.key(w); else await p.locator('.cmd [data-q]:not([data-q="' + a0 + '"]):not([disabled])').first().click(); await p.waitForTimeout(400); }
    await toji(); is(T + ' 2回で「先生に きく」のボタンが出る・入力はふさがない', [await p.locator('.cmd [data-sen]').count(), await p.locator('.cmd .kyp,.cmd [data-q]').count() > 0], [1, true]); is(T + ' ボタンにさわれる', await require('./ataru.js')(p, '.cmd'), []); await look('ボタン');
    var ky = await p.locator('.cmd .kyp').count(), ir = ''; if (ky) { await p.locator('.cmd [data-y="7"]').tap(); ir = await tx('.cmd .kyd'); }
    await p.locator('.cmd [data-sen]').tap(); await p.waitForSelector('.cmd [data-at]'); await p.click('[data-at="0"]'); await p.waitForSelector('.cmd [data-sen]'); is(T + ' もどる で同じ問題', await tx('.cmd .qz'), q0); if (ky) is(T + ' もどったら、入れかけの数は空（?v=225 の決まり）', [await tx('.cmd .kyd'), ir.slice(-1)], [ir.slice(0, -1), '7']); await p.locator('.cmd [data-sen]').tap();
    await p.waitForSelector('.cmd [data-at]'); await look('先生にきく'); is(T + ' 文とボタンが重ならない', await p.evaluate(function () { var R = function (q) { return [].map.call(document.querySelectorAll(q), function (e) { return e.getBoundingClientRect(); }); }, t = R('.atq div,.atq p'), b = R('.cmd button,.vb'); return document.querySelector('.atq div').scrollHeight > document.querySelector('.atq div').clientHeight + 4 || t.some(function (x) { return x.bottom > innerHeight || b.some(function (y) { return y.width && x.left < y.right && x.right > y.left && x.top < y.bottom - 2 && x.bottom > y.top + 2; }); }); }), false); var n0 = (await get()).ow.left;
    if (how === 'iie') { await p.click('[data-at="0"]'); await p.waitForSelector('.cmd [data-sen]'); is(T + ' 後回しにしない', (await get()).ow.at, undefined); return await cx.close(); }
    await p.click('[data-at="1"]'); await p.waitForFunction(function (q) { var e = document.querySelector('.cmd .qz'); return e && e.textContent !== q; }, q0); await look('次の問題'); var s = await get();
    is(T + ' 別の問題が出る', (await tx('.cmd .qz')) !== q0 && !!(await tx('.cmd .qz')), true); is(T + ' 印と残り', [s.ow.at, s.ow.ati, s.ow.left], ['pk|' + key, 'hako', n0]);
    await L.run(function (c) { return /後回しにした/.test(c.ot); }, 120000); await look('さそい'); is(T + ' まだ残っている', !!(await get()).ow.at, true);
    if (how === 'battle') await p.locator('.ov [data-i="0"]').last().click();
    else {
      await p.locator('.ov [data-i="1"]').last().click(); await L.run(function (c) { return c.fd; }, 40000); await p.waitForTimeout(800);
      await p.evaluate(async function () { var s = await GameSave.load(); var e = (await fetch('data/field.json').then(function (r) { return r.json(); })).ev.find(function (x) { return x.id === 'h_sensei'; }).at; s.pos = [e[0], e[1] + 1]; delete s.live; await GameSave.put(s); }); await p.goto('about:blank'); await p.goto(url); await p.waitForTimeout(1800); await p.click('#go'); await p.click('#ag', { timeout: 3000 }).catch(function () {}); await p.waitForSelector('#fd'); await p.waitForTimeout(1200); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(300);   // 先生の真下に立って、先生の方を向く（先生の場所は field.json から）
      for (i = 0; i < 40 && !/じゅぎょう/.test(await tx('.ov')); i++) { if (await p.locator('.talk').count()) await p.locator('.talk').last().click().catch(function () {}); else await p.evaluate(function () { return window.Walk && Walk.now && Walk.now.act && Walk.now.act(); }); await p.waitForTimeout(350); }
      await look('町の先生'); await p.locator('.ov [data-i="0"]').last().click();
    }
    await p.waitForSelector('[data-v=try]:not([disabled])'); is(T + ' 合う授業', await p.textContent('.jg0 h2'), '3けたの ひき算'); await p.click('[data-v=try]');
    for (var was = '', m, d, i2 = 0; i2 < 2; i2++) { await p.waitForFunction(function (o) { var e = document.querySelector('.jge'); return e && e.dataset.q && e.dataset.q !== o && document.querySelector('.jgp [data-n="1"]:not([disabled])'); }, was); was = await p.getAttribute('.jge', 'data-q'); m = was.split(' − '); for (d of String(m[0] - m[1]).split('').reverse()) await p.click('.jgp [data-n="' + d + '"]:not([disabled])'); await p.click('.jgp [data-ok]'); }
    await p.waitForSelector('.jg0 [data-v=ok]'); await p.waitForTimeout(2300); await p.click('.jg0 [data-v=ok]'); await p.waitForFunction(function () { return !document.querySelector('.jgo') && document.querySelector('.ov .cmd .qz'); });
    await look('さっきの問題'); is(T + ' 後回しの問題が出る', await tx('.ov .cmd .qz'), q0); var h = (await get()).ow.left; await p.waitForTimeout(3000); if (await p.locator('.ov .cmd .kyp').count()) await L.key(a0); else await p.locator('.ov .cmd [data-q="' + a0 + '"]').click();
    await p.waitForTimeout(500); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + how + (++n) + 'できた.png' }); is(T + ' できたの字', /後回しの問題/.test(await tx('.ov .cmd .hd')), true); await p.waitForFunction(function () { return !document.querySelector('.ov .cmd .qz'); }); await p.waitForTimeout(500); s = await get();
    var k = key.split(':'); is(T + ' 解いた記録', [((s.pack.st[k[0]] || {})[k[1]] || {}).r, s.ow.left], [1, h - 1]); await p.waitForTimeout(1500); is(T + ' 遊びにもどる', await p.evaluate(function () { return !!document.querySelector('#fd,.arena,.yge,.ov,.talk,.ttl'); }), true); await cx.close();
  } catch (e) { bad++; console.log('とまった', T, e.message.slice(0, 500)); if (OUT && p) await p.screenshot({ path: OUT + '/' + z + '_' + how + '_NG.png' }).catch(function () {}); } }
  var H = (process.env.HOW || 'battle,mura,iie,mita').split(','), Z = (process.env.SIZES || '810x1010').split(','); for (var z of Z) await Promise.all(H.map(function (h) { return go(z, h); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
});
