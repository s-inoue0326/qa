// きょうだいの紙が、ほかの子の iPad に出ないこと。撮った子の紙は、消えないこと（?v=85）
//   node asobu/test/kyoudai.js .
require('./tobasu.js');   // 始まりの物語は、全部とばす
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.');
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), N = D.slice(2).replace(/-/g, '');
const pack = (id, g, w) => ({ id: 't' + N + id, d: D, g, t: 'テスト' + id, w, q: [0, 1, 2].map(i => [id + 'の問い' + i, 'あ' + i, 'い' + i, 'う' + i, '考え方']) }), P3 = pack('00000a', 3), P2 = pack('00000b', 2), W3 = pack('00000c', 3, 1), own = p => ({ [p.id]: 1 });
const CASES = [   // 名前・学校の学年（null＝決まっていない）・自分で撮った紙・届いている紙・出るか
  ['2年の子に3年の紙', { g: 2, st: {} }, [P3], false], ['学年が未設定の子に3年の紙', null, [P3], false], ['3年の子に、きょうだいが撮った3年の紙', { g: 3, st: {} }, [W3], false],
  ['3年の子に3年の紙', { g: 3, st: {} }, [P3], true], ['3年の子が自分で撮った紙', { g: 3, st: {}, own: own(W3) }, [W3], true], ['1年の設定のまま、自分で撮った3年の紙', { g: 1, st: {}, own: own(W3) }, [W3], true], ['始めた3年の紙は、学年が1年に戻っても消えない', { g: 1, st: { [P3.id]: { 0: { r: 1, d: D, n: 1, w: 0 } } } }, [P3], true], ['1年の時に始めた紙は、3年になったら出ない', { g: 3, st: { [P2.id]: { 0: { r: 1, d: D, n: 1, w: 0 } } } }, [P2], false], ['2年の子に2年と3年の紙', { g: 2, st: {} }, [P3, P2], true, P2.id]];
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch(); let ng = 0;
  await Promise.all(CASES.map(async ([n, pk, packs, want, id]) => {
    const p = await (await br.newContext({ viewport: { width: 810, height: 1010 }, timezoneId: 'Asia/Tokyo' })).newPage(); p.on('pageerror', e => { ng++; console.log('NG', n, e.message); });
    await p.context().route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs }, headers: { 'Access-Control-Allow-Origin': '*' } })); await p.goto(u); await p.waitForSelector('#go');
    await p.evaluate(async pk => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 'y3'; v.friend = 'p1'; v.friends = ['p1']; v.seen.intro = 1; if (pk) v.pack = pk; await GameSave.put(v); }, pk); await p.goto(u); await p.waitForTimeout(2500);
    const r = await p.evaluate(async () => { const v = (await GameSave.all())[0].v, b = document.querySelector('.gos').cloneNode(true); b.querySelectorAll('rt').forEach(x => x.remove()); return { t: b.textContent.replace(/\s+/g, ' '), hw: document.querySelector('#go').classList.contains('hw'), ow: v.ow && v.ow.p }; }), ok = r.hw === want && !/年生の宿題/.test(r.t) && /あと/.test(r.t) === want && (!id || r.ow === id || r.ow === undefined || r.ow === ''); if (!ok) ng++;
    console.log(ok ? 'ok' : 'NG', n, '→', r.hw ? '出る' : '出ない', r.t); if (process.argv[3]) await p.screenshot({ path: path.join(process.argv[3], 'kyoudai' + CASES.findIndex(c => c[0] === n) + '.png') });
  }));
  await br.close(); sv.close(); process.exitCode = ng ? 1 : 0;
});
