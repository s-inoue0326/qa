// 「教えた」の印の画面（oshi_e.js）：紙の問題と5さいの問題で、ボタン・後から付ける一覧・見出しの折り返し・記録
//   SIZES=390x844,1080x810 node asobu/test/oshi_look.js . [写真の置き場]
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const PK = { id: 't' + D.slice(2).replace(/-/g, '') + '0000ce', d: D, g: 3, t: 'たし算', q: [[46, 27], [38, 25], [57, 36], [64, 19], [29, 45], [73, 18]].map(([a, b]) => [`${a} ＋ ${b} は？`, String(a + b), String(a + b + 1), String(a + b - 10), '一の位から。']) };
const sv = http.createServer((q, r) => { let g = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (g.endsWith('/')) g += 'index.html'; fs.readFile(g, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(g)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (w, h, small) => {
    const n = w + 'x' + h + (small ? ' 5さい' : ' 紙'), cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    const snap = async t => { if (OUT) await p.screenshot({ path: path.join(OUT, w + 'x' + h + (small ? '_5_' : '_k_') + t + '.png') }); };
    const rec = () => p.evaluate(async D => { const v = (await GameSave.all())[0].v, l = await Kiroku.day(GameSave.id(), D); return { st: Object.values(v.pack && v.pack.st || {})[0] || {}, os: l.filter(e => e.os).length, n: l.length, osh: (v.osh || []).map(e => e.os || 0), fl: v.small && v.small.fl }; }, D);
    // 見出しの行：ボタンどうしが重ならない・はみ出さない・44px以上
    const head = () => p.evaluate(() => { const b = [].filter.call(document.querySelectorAll('.qd .hd>button,.qd .chx>button,.qd .hd>.mmk'), e => e.offsetWidth).map(e => ({ k: e.className || 'b', r: e.getBoundingClientRect() })), o = []; b.forEach((x, i) => { if (x.r.right > innerWidth + 1 || x.r.left < 0) o.push(x.k + ' はみ出し'); if (/osb/.test(x.k) && (x.r.width < 43 || x.r.height < 43)) o.push('小さい'); b.slice(i + 1).forEach(y => { if (Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left) > 1 && Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top) > 1) o.push(x.k + '×' + y.k); }); }); if (!b.some(x => /osb/.test(x.k))) o.push('ボタンが無い'); return o; });
    try {
      await p.addInitScript(ids => { try { localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {} }, Object.keys(require('../js/densetsu.js').all));
      await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [PK] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
      await p.goto(u); await p.waitForSelector('#go', { state: 'attached' });
      await p.evaluate(async ([D, id, small]) => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1 }; if (small) { v.small = { age: 5, adv: 1, lv: { kazu: 1, onaji: 1, kotoba: 1 } }; } else v.pack = { g: 3, st: {}, own: { [id]: 5 } }; v.pos = [21, 47]; v.km = { d: D }; v.told = 1; v.gate = 1; v.clear = 9; v.hero.won = 1; v.ended = 1; v.opt.sound = true; v.opt.nokaku = 1; await GameSave.put(v); }, [D, PK.id, small]);
      await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#go').click()); await p.waitForTimeout(900); if (await p.locator('#ag').count()) await p.click('#ag'); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd')); await p.waitForTimeout(500);
      await p.evaluate(async () => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.kind === 'mini'); Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); await p.waitForSelector('.mi-hub', { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; Mini.now.tobira('shima'); }); await p.click('[data-g=shima]'); await p.waitForTimeout(700); await p.evaluate(() => { const b = document.querySelector('.mi-ov .an .go'); if (b) b.click(); });
      const solve = async ok => {
        if (small) { await p.waitForSelector('.qd .cho button'); await p.waitForTimeout(300); const a = await p.evaluate(() => [].findIndex.call(document.querySelectorAll('.qd .cho button'), b => b.dataset.ok != null)); return a; }
        const t = await p.evaluate(() => { const e = document.querySelector('.qd .qz').cloneNode(true); e.querySelectorAll('rt').forEach(x => x.remove()); return e.textContent; }), m = t.match(/(\d+)\s*＋\s*(\d+)/), v = String(+m[1] + +m[2] + (ok ? 0 : 1)); for (const c of Array.from(v).reverse()) await p.locator('.qd [data-y="' + c + '"]').click(); await p.locator('.qd [data-y="決定"]').click();
      };
      await p.waitForSelector('.qd .osb'); await p.waitForTimeout(700); is(n + ' 見出し', await head(), []); await snap('1問題');
      await p.click('.qd .osb'); await p.waitForTimeout(300); is(n + ' 押すと付く', await p.getAttribute('.qd .osb', 'aria-pressed'), 'true'); await snap('2付けた');
      if (small) return;
      await solve(true); await p.waitForFunction(() => /正解/.test((document.querySelector('.qd .qz') || {}).textContent || '')); await p.waitForFunction(() => document.querySelector('.qd .kyp')); await p.waitForTimeout(600);
      let r = await rec(); is(n + ' 記録：1問目だけ印', [r.osh, r.os, Object.values(r.st).map(z => z.r)], [[1], 1, [0]]); is(n + ' 次の問題には付かない', await p.getAttribute('.qd .osb', 'aria-pressed'), 'false');
      await solve(true); await p.waitForFunction(() => document.querySelector('.qd .kyp') && /＋/.test(document.querySelector('.qd .qz').textContent) && document.querySelector('.qd .osb')); await p.waitForTimeout(900);
      await p.click('.qd .osb'); await p.waitForSelector('.ost'); await p.click('.qd .osb'); await p.waitForTimeout(200); await snap('3まえの'); await p.click('.ost'); await p.waitForSelector('.osl'); await p.waitForTimeout(300); await snap('4一覧');
      is(n + ' 一覧がはみ出さない', await p.evaluate(() => [].filter.call(document.querySelectorAll('.osl,.osl button'), e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < 0; }).length), 0);
      await p.locator('.osl [data-t]').nth(1).click(); await p.waitForTimeout(500); r = await rec(); is(n + ' 後から付く', [r.osh, r.os, Object.values(r.st).map(z => z.r)], [[1, 1], 2, [0, 0]]); await snap('5付けた一覧');
      await p.locator('.osl [data-t]').nth(2).click(); await p.waitForTimeout(500); r = await rec(); is(n + ' 後から外れる', [r.osh, r.os, Object.values(r.st).map(z => z.r).sort()], [[0, 1], 1, [0, 1]]); await p.click('.osl [data-x]'); await p.waitForTimeout(300); is(n + ' 閉じると問題のまま', await p.locator('.osl').count() + '|' + await p.locator('.qd .kyp').count(), '0|1');
    } catch (e) { ng++; console.log('NG', n, String(e).slice(0, 300)); await snap('止まった'); } finally { await cx.close(); }
  };
  const S = (process.env.SIZES || '390x844,810x1080,1080x810').split(',').map(x => x.split('x').map(Number)); for (const [w, h] of S) await Promise.all([run(w, h, false), run(w, h, true)]); await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
