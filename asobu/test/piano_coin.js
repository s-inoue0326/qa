// ピアノの練習のコインを、地図が開いた時に1回だけ受け取る（ui.js の pianoCoin）。始め方は bouken.js と同じ
//   node asobu/test/piano_coin.js . [写真の出力先]　（PART=0〜3 で画面の大きさを1つずつ）
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3];
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), ID = 't' + D.slice(2).replace(/-/g, '') + '00000a';
const LONG = '公園に 子どもが 12人 いました。あとから 5人 来て、そのあと 3人 帰りました。いま 公園には 何人 いますか？', Q = [[LONG, '14人', '15人', '20人', '12＋5＝17、17−3＝14'], ['「はしる」の 漢字は？', '走る', '歩く', '起きる', '走'], ['1Lは 何dL？', '10dL', '100dL', '1dL', '1L＝10dL'], ['「うみ」の 漢字は？', '海', '池', '湖', '海'], ['「そら」の 漢字は？', '空', '雲', '星', '空']], A = {}; Q.forEach(q => { A[q[0]] = q[1]; });
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch(); let bad = 0;
  await Promise.all([[1080, 740], [810, 1010], [390, 844], [667, 375]].filter((_, i) => !process.env.PART || process.env.PART.indexOf(i) >= 0).map(async z => {
    const t = z.join('x'), is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', t, n, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
    const p = await (await br.newContext({ viewport: { width: z[0], height: z[1] }, timezoneId: 'Asia/Tokyo' })).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => { bad++; console.log('ERR', t, e.message); }); const shot = async n => { if (OUT) { await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, t + '_' + n + '.png') }); } };
    await p.context().route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [{ id: ID, d: D, g: 2, t: 'テスト', q: Q }] }, headers: { 'Access-Control-Allow-Origin': '*' } })); await require('./play.js')(p, false); await p.goto(u); await p.waitForSelector('#go');
    await p.evaluate(async () => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 2; v.hero.lv = 8; v.friend = 'p1'; v.friends = ['p1']; v.clear = 4; v.told = 0; v.ended = true; v.pos = [21, 47]; v.warp = { w1: 1 }; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, type: 1, def: 1, cave: 1, cavein: 1, home: 1, fuse: 1 }; v.pack = { g: 2, st: {} }; await GameSave.put(v); });
    await p.reload(); await p.waitForSelector('#go.hw'); await p.click('#go'); await p.waitForSelector('#ag'); await p.click('#ag'); await p.waitForSelector('#fd'); const ow = () => p.evaluate(async () => { const s = await GameSave.load(); return [s.ow.left, s.ow.ok, s.coin]; });
    // gt＝ピアノの記録にある、あげた合計。ow()[2]＝コイン
    const c0 = (await ow())[2], gt = n => p.evaluate(n => { localStorage.qa_piano = JSON.stringify({ days: [], idol: { sec: {}, gt: { main: n, p2: 999 } } }); }, n), map = async () => { await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.locator('#ag, #fd').first().waitFor(); if (await p.locator('#ag').count()) await p.click('#ag'); await p.waitForSelector('#fd'); await p.waitForTimeout(600); }, told = n => p.locator('.toast', { hasText: 'コイン ＋' + n }).waitFor({ timeout: 4000 }).then(() => true, () => false);
    await gt(13); await map(); is('ピアノのコインを受け取る', [await told(13), (await ow())[2] - c0], [true, 13]); await shot('ピアノのコイン');
    await map(); is('2回は もらわない', (await ow())[2] - c0, 13);
    await gt(523); await map(); is('510枚たまっていたら、まず500枚', (await ow())[2] - c0, 513); await map(); is('残りの10枚も 無くならない', (await ow())[2] - c0, 523);
    // 保存が1回だけ失敗する：その後のふつうの保存で、コインと「受け取った合計」がいっしょに入る
    await gt(533); await p.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const f = GameSave.put, t = sessionStorage.once; if (t) return; sessionStorage.once = 1; GameSave.put = function (v) { return v.pcn === 533 && !window.__ng ? (window.__ng = 1, Promise.reject(new Error('ためしの失敗'))) : f.apply(this, arguments); }; }); });
    await map(); await map(); is('保存の失敗の後も、ちょうど1回分', (await ow())[2] - c0, 533); await map(); is('開き直しても ふえない', (await ow())[2] - c0, 533);
    await gt(4); await map(); is('ピアノの記録が消えても、へらない', (await ow())[2] - c0, 533); await gt(14); await map(); is('その後の分は もらえる', (await ow())[2] - c0, 543);
  }).map(x => x.catch(e => { bad++; console.log('NG とまった', e.stack.slice(0, 500)); })));
  await br.close(); sv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exitCode = bad ? 1 : 0;
});
