// PLAYWRIGHT=… node asobu/test/pack_play.js <qaフォルダ> [写真の出力先] … 写真から作った問題の流れ（届く→学年→解く→結果）と、読めないとき、ボタンの切れを本物の画面で確かめる
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save, setting: setting, title: title, dungeon: dungeon, today: today };/*END*/'); r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var D = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
var PK = { v: 1, packs: [
  { id: 'p261226a', d: D, g: 2, t: 'かけ算の文章題《ぶんしょうだい》と たんい', q: [
    ['1つの ふくろに あめが 6こずつ 入っています。ふくろは 4つ あります。となりの人《ひと》に 3こ あげると、のこりは 何こ ですか？', '21こ', '24こ', '27こ', '6 × 4 ＝ 24、24 − 3 ＝ 21'],
    ['8 × 7 は？', '56', '54', '63', '8の だんの 九九'], ['「<b>」', '1', '2', '3', 'だめな問題'],
    ['水《みず》を はかる たんいは どれ？', 'デシリットル', 'センチメートル', 'じかんと ふん', 'かさは L・dL・mL で はかる']] },
  { id: 'p261226b', d: D, g: 3, t: 'わり算', q: [['36 ÷ 4 は？', '9', '8', '7', '4 × 9 ＝ 36']] }] };
setTimeout(function () { console.log("時間切れ"); process.exit(2); }, 200000);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  await Promise.all([[390, 844], [360, 640], [667, 375], [810, 1080], [1080, 810]].map(async function (z) {
    var tag = z.join('x') + ' ', cx = await br.newContext({ viewport: { width: z[0], height: z[1] } }), p = await cx.newPage(), net = 'ok'; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); });
    await cx.route('https://raw.githubusercontent.com/**', function (r) { net === 'ok' ? r.fulfill({ json: PK, headers: { 'Access-Control-Allow-Origin': '*' } }) : net === 'bad' ? r.fulfill({ body: '<html>', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort(); });
    var H = await require('./play.js')(p, false), n = 0, look = async function (k) { await p.waitForTimeout(250); if (OUT) await p.screenshot({ path: OUT + '/' + z.join('x') + '_' + ++n + k + '.png' }); var cut = await p.evaluate(function () { var o = document.querySelector('.ov'); return Array.prototype.filter.call((o || document).querySelectorAll('button,.qz'), function (b) { var r = b.getBoundingClientRect(); return r.width && !b.closest('.scr:not(.title)') && (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || b.scrollWidth > b.clientWidth + 2); }).map(function (b) { return b.textContent.slice(0, 20); }); }); is(tag + k + ' 切れなし', cut, []); };
    await p.goto(url); await p.waitForSelector('#go'); await p.waitForTimeout(1200); is(tag + 'だれが使うか分からない端末には、宿題を出さない', await p.locator('#pk').count(), 0);
    await p.evaluate(function () { var s = __t.save(); s.friend = 'p1'; s.friends = ['p1']; s.hero.name = 'テスト'; s.hero.grade = 2; s.pack = { g: 2, st: {} }; s.clear = 4; s.ended = true; s.told = 0; s.sk = 0, s.pos = [21, 47]; s.warp = { w1: 1 }; s.seen = { intro: 1, cavein: 1, walk: 1, adv: 1, quiz: 1, def: 1, craft: 1 }; return __t.put(); }); await p.reload(); await p.waitForSelector('#pk'); await look('タイトル');
    await p.click('#go'); await p.waitForSelector('#ag'); await look('紙をあげる'); await p.click('#ag'); await p.waitForFunction(function () { return /ごちそうさま/.test(document.querySelector('.cmd').textContent); }); await look('食べた'); // 食べると冒険の続きに出る。ふだんの戦いの中で、紙の問題が出る（くわしくは bouken.js）
    var ANS = ['21こ', '56'], miss = 0, L = require('./tatakau.js')(p, function (q, l) { var a = l.filter(function (x) { return ANS.indexOf(x) >= 0 || /^デシ/.test(x); })[0]; if (l.indexOf('21こ') >= 0 && miss < 2) { miss++; return l.filter(function (x) { return x !== '21こ'; })[0]; } return a || l[0]; });
    await L.run(function (c) { return c.q; }); await look('長い問題'); await L.run(function (c) { return c.n; }); await look('考え方'); await L.run(function (c) { return c.l.some(function (x) { return /^デシ/.test(x); }); }); await look('長い選択肢'); await L.run(function (c) { return c.end; }, 90000); is(tag + 'にげるが いつもある・手書きは無い', [L.nobt, L.write], [0, 0]);
    await p.waitForSelector('.ygb'); is(tag + '倒した数が出る', /モンスター\s*\d+\s*体/.test(await H.text('.ygp')), true); await look('終わり'); is(tag + '次のページを撮る', await p.locator('#cam').count(), 1); await p.click('#fin');
    await p.waitForSelector('.ttl .dne'); await look('今日の分はできた'); is(tag + '終わった後は、いつものはじめの画面（宿題のボタンは無い）', [await p.locator('#pk').count(), await H.text('#go span')], [0, 'あそぶ']);
    await p.reload(); await p.waitForSelector('.ttl .dne'); is(tag + '開き直しても、できたのまま', await H.text('#go span'), 'あそぶ');
    await p.click('#ot'); await p.waitForSelector('.ov button'); await look('大人の確認'); await require('./otona.js')(p, true); await p.click('.otn [data-a="no"]'); await p.waitForTimeout(200); is(tag + '計算がちがうと開かない', await p.locator('.ov').count(), 0);
    await p.click('#ot'); await p.waitForSelector('.ov button'); await require('./otona.js')(p); await p.waitForSelector('.oya'); await look('おうちの方の選び'); await p.click('.ov [data-i="0"]'); await p.click('#go'); await p.waitForSelector('.fld'); is(tag + '終わった後も、冒険は続けられる', await p.evaluate(function () { return __t.save().ow.go; }), 1); var s = await p.evaluate(function () { return JSON.parse(JSON.stringify(__t.save())); }); is(tag + '記録', [s.coin >= 10, Object.keys(s.pack.st.p261226a), s.pack.st.p261226a[0].w], [true, ['0', '1', '3'], 1]);
    await p.evaluate(function () { __t.setting(); }); await p.click('#ad'); await require('./otona.js')(p); await p.click('.adf[data-f=pack] summary'); await p.waitForSelector('#pg'); await p.locator('#pg').scrollIntoViewIfNeeded(); if (OUT) await p.screenshot({ path: OUT + '/' + z.join('x') + '_おうち.png' });
    await p.selectOption('#pg', '3'); is(tag + '学年を替える', await p.evaluate(function () { return __t.save().pack.g; }), 3); await p.waitForTimeout(200);
    // ダンジョンの扉でも出る／通信が無い・こわれた返事でも開く
    is(tag + '読みを聞く字は、声で言わない', await p.evaluate(function () { var K = QuizKyouka.ruby, h = function (q, c) { var d = document.createElement('div'); d.className = 'cmd'; d.innerHTML = '<div class="qz">' + K(q) + '</div><div class="g4">' + c.map(function (x) { return '<button>' + K(x) + '</button>'; }).join('') + '</div>'; document.body.appendChild(d); var t = Yomi.units(d).map(function (x) { return x.t; }); d.remove(); return t; }; return [h('外《》の 読みは？', ['そと', 'ほか']), h('「とり」は どの 漢字？', ['鳥《》', '島《》'])]; }), [['この字 の 読みは？', 'そと', 'ほか'], ['「とり」は どの 漢字？', '', '']]);
    net = 'off'; await p.reload(); await p.waitForSelector('#pk'); is(tag + '通信なしでも写しで出る', /あと1問/.test(await H.text('#go')), true);
    net = 'bad'; await p.reload(); await p.waitForSelector('#pk'); await p.waitForTimeout(300); is(tag + 'こわれた返事は使わない', await p.evaluate(function () { return Pack.all().length; }), 2);
    await cx.close();
    cx = await br.newContext(); p = await cx.newPage(); await cx.route('https://raw.githubusercontent.com/**', function (r) { r.abort(); }); await p.goto(url); await p.waitForSelector('#go'); is(tag + 'はじめてで通信なし', await p.locator('#go').count(), 1); await cx.close();
  }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', e.message.slice(0, 1500)); process.exit(1); });
