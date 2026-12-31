// 裏のAIの判定（同じ紙・かんたんすぎる紙が続いた）と、遊びの途中の注意、問題集の表紙とページ。中継は作り物
//   node asobu/test/chui.js . [写真の置き場]
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], PIN = '135790', otona = require('./otona.js'), H = require('../js/hantei.js'), P = require('../js/pack.js');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
is('決まり：同じ紙は1回目から、かんたんすぎる紙は2枚目から', [H.verdict(null, 5), H.verdict({ same: true }, 0), H.verdict({ easy: true }, 0), H.verdict({ easy: true }, 1), H.verdict({ easy: false }, 3)], ['', 'same', '', 'raku', '']);
is('ページ', ['24', 'P.24', '２４〜２５', '24ページのよう', '', null].map(P.page), ['24', '24', '24-25', '', '', '']);
is('本の形', [P.book({ id: 'b12345678', t: 'とても長い名前の計算ドリル三年生用', c: 'red', s: 'へん', p: 0 }), P.book({ id: 'x', t: 'a' })], [{ id: 'b12345678', t: 'とても長い名前の計算ドリル三', c: '#4a90d9', c2: '#ffd84d', s: 'なし' }, null]);
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const W = { make: [], jd: [], seen: [], n: 0 }, BOOK = { t: 'けいさん 3年', c: '#2f9e44', c2: '#ffd84d', s: 'けいさん', p: 64 };
function relay(m) {
  if (m.fn === 'toList') return { res: [] }; if (m.fn === 'toSave') { W.saved = m.args[0]; return { res: 1 }; } if (m.fn === 'toCheck') return { res: m.args[0].map(() => 0) };
  if (m.fn === 'toJudge') { W.seen.push(m.args[0]); const r = W.jd.shift(); return r ? { res: r } : { err: '使えない操作' }; } if (m.fn !== 'toMake') return { err: '使えない操作' };
  W.books = m.args[0].books; const i = ++W.n, x = W.make.shift() || {}, a = i * 10; if (x.cover) return { res: { t: '', q: [], extra: [], n: 0, grade: 0, src: [], kind: 'cover', bk: '', book: BOOK } };
  return { res: Object.assign({ t: 'たし算' + i, n: 2, q: [0, 1].map(j => [a + j + ' ＋ 9 は？', String(a + j + 9), String(a + j + 8), String(a + j + 10), '10を作る。']), extra: [], m: ['くり上がり', 'くり上がり'], grade: 3, src: [a + '+9', a + 1 + '+9', a + 2 + '+9'], skip: 0, note: '', pg: String(20 + i), bk: '' }, x) };
}
const sv = http.createServer((q, r) => { if (q.url === '/api') { let b = ''; q.on('data', c => b += c).on('end', () => r.end(JSON.stringify(relay(JSON.parse(b))))); return; } let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const base = 'http://127.0.0.1:' + sv.address().port, br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), cx = await br.newContext({ viewport: { width: 1080, height: 810 }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await require('./chizu.js')(await cx.newPage()); await require('./_iri.js')(p); p.setDefaultTimeout(9000); p.on('pageerror', e => { ng++; console.log('ERR', e.message); });
  await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
  let sn = 0; const shot = async n => { if (OUT) await p.screenshot({ path: path.join(OUT, ('0' + ++sn).slice(-2) + n + '.png') }); }, tx = q => p.evaluate(q => { const e = document.querySelector(q); if (!e) return ''; const c = e.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.replace(/\s/g, ''); }, q);
  const sees = t => p.waitForFunction(t => { const e = [...document.querySelectorAll('.ov')].pop(); if (!e) return false; const c = e.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.replace(/\s/g, '').includes(t); }, t), hit = i => p.locator('.ov [data-i="' + i + '"]').last().click();
  // 写真を n 枚入れる（toru/ で撮ったのと同じ道）
  const add = n => p.evaluate(async n => { if (!Yomu.job()) await Yomu.start({ w: GameSave.id(), g: 3 }); const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 400); x.fillStyle = '#222'; x.font = '30px sans-serif'; x.fillText('さんすう', 60, 80); for (let i = 0; i < n; i++) await Yomu.add(await new Promise(ok => c.toBlob(ok, 'image/jpeg')), 300, 400); }, n);
  const save = () => p.evaluate(() => GameSave.load()), packs = () => p.evaluate(() => Pack.all().map(x => [x.bk ? x.bk.t : '', x.pg || '', x.m || null]));
  try {
    await p.goto(base + '/asobu/'); await p.waitForSelector('#go'); await p.evaluate(async a => {
      localStorage.setItem('qa_ext', JSON.stringify({ api: a.api, key: 'FULLKEY' })); Kagi.take(await Kagi.make(a.pin)); const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1 }; v.pack = { g: 3, st: {} }; v.sk = 0, v.pos = [21, 47]; v.km = { d: '2020-01-01' }; v.opt.sound = false; v.told = 1; v.gate = 1; v.clear = 2; await GameSave.put(v);
    }, { api: base + '/api', pin: PIN }); await p.reload(); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500);
    // 1 表紙だけ → おぼえる
    W.make = [{ cover: 1 }]; await add(1); await p.waitForFunction(() => Yomu.job() && !Yomu.left()); is('表紙は問題にしない', [await p.evaluate(() => [Yomu.of('book').length, Pack.all().length]), W.seen.length], [[1, 0], 0]);
    // 2 続けて中のページ。同じ回の表紙の本になり、ページ番号が付く。比べる紙が無いので、判定は聞かない
    await add(2); await p.waitForFunction(() => Yomu.of('ok').length === 2); is('本とページとねらいが付く', await packs(), [['けいさん 3年', '22', ['くり上がり', 'くり上がり']], ['けいさん 3年', '23', ['くり上がり', 'くり上がり']]]); is('初めての紙は、判定を聞かない', W.seen.length < 2, true); W.seen = [];
    await p.goto(base + '/asobu/#yomu=1&w=main'); await p.reload(); await p.waitForSelector('.tbp'); await shot('食べる'); await p.waitForSelector('.fld', { timeout: 30000 }); await p.waitForFunction(() => !Yomu.job() || Yomu.of('ok').every(x => x.in)); is('聞き直さずに、宿題に入る', Object.keys((await save()).pack.own).length, 2);
    await p.evaluate(() => Yomu.end());
    // 3 かんたんすぎる紙：1枚目は通る（本が分からないので、絵から選べる）
    W.jd = [{ same: false, easy: true, why: 'x' }]; await add(1); await p.waitForFunction(() => Yomu.of('ok').length && Yomu.of('ok').every(x => x.in)); is('窓を出さない', await p.locator('.ov').count(), 0); is('AIに渡す物', (x => [x.g, x.past.length, x.past[0].src.length, Object.keys(x.past[0]).includes('id'), JSON.stringify(x).includes('アオ')])(W.seen[0]), [3, 2, 3, false, false]); is('知っている本を渡す', W.books.map(b => b.t), ['けいさん 3年']);
    is('かんたんな紙を数える', (await save()).pack.ez, 1); await p.evaluate(() => Yomu.end());
    // 4 2枚続くと、ゲームセンターの一覧にいても注意が出る。続けると、宿題には入らない
    const own = Object.keys((await save()).pack.own).length; W.jd = [{ same: false, easy: true, why: 'x' }]; await add(1); await sees('かんたんな紙が続いている'); await p.waitForTimeout(500); await shot('注意_地図'); is('ボタンは2つ', await p.locator('.ov [data-i]').count(), 2); await hit(0); await p.waitForFunction(() => !document.querySelector('.ov') && !Yomu.job()); is('宿題に入らない', Object.keys((await save()).pack.own).length, own);
    // 5 同じ紙は1回目から。戦いの技を選ぶ所で出る。大人は番号で通せる
    const F = require('./tatakau.js')(p, (q, l) => l[0]); await F.run(c => c.m); await p.waitForSelector('.cmd .g4 [data-m]'); W.jd = [{ same: true, easy: false, why: 'x' }]; await add(1); await sees('もう食べたよ'); await p.waitForTimeout(400); await shot('注意_戦い'); await hit(1); await otona(p, false, PIN); await p.waitForFunction(() => Yomu.of('ok').length === 1); is('戦いは、そのまま続く', await p.locator('.cmd .g4 [data-m]').count() > 0, true); is('大人が通した紙は、判定を聞き直さない', [W.jd.length, W.seen.length], [0, 3]);
    // 6 中継が古い・電波が無い時は、判定なしで進む
    await p.evaluate(() => Yomu.end()); W.jd = []; await add(1); await p.waitForFunction(() => Yomu.of('ok').length === 1); is('判定が無くても、紙は読める', true, true);
    for (const [w, h] of [[390, 844], [667, 375]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => Yomu.end()); W.jd = [{ same: true, easy: false, why: 'x' }]; await add(1); await sees('もう食べたよ'); await p.waitForTimeout(400); await shot('注意_' + w); is(w + 'x' + h + ' ボタンが画面の中', await p.evaluate(() => [...document.querySelectorAll('.ov [data-i]')].every(b => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && r.top >= 0; })), true); await hit(0); await p.waitForFunction(() => !document.querySelector('.ov')); }
  } catch (e) { ng++; console.log('NG', (e.stack || '').split('\n').slice(0, 4).join(' '), await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) + JSON.stringify(Yomu.job()).slice(0, 500)).catch(() => '')); await shot('NG').catch(() => {}); }
  await br.close(); sv.close(); console.log(ng ? 'だめ ' + ng : 'だいじょうぶ'); process.exit(ng ? 1 : 0);
});
