// たばほどきの、前に起きた不具合の点検（Astra3 5回目の4つ）。node asobu/test/hodoki_naoshi.js <qa の場所>
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.'), T = { html: 'text/html', js: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', webp: 'image/webp' };
const slow = { on: false }, sv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (slow.on && /shu\.json/.test(f)) return; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
(async () => {
  let bad = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), U = 'http://localhost:' + sv.address().port + '/asobu/jugyou/';
  const open = async (st, fast, w = 412, h = 760) => { const c = await br.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('NG', e.message); }); if (fast) await p.addInitScript(() => { window.SGT = 200; window.SGG = 0; }); await p.addInitScript(s => { if (s && !localStorage.nk_mihon3) localStorage.nk_mihon3 = JSON.stringify(s); }, st); await p.goto(U + 'hodoki.html'); await p.click('#g'); return p; };
  // 1 番号の重なり：前の「しゅぎょう」の文と声が、さくせんの文に入れかわらない
  const say = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/shu.json')).say, ids = say.map(x => x[0]); is('番号の重なり', ids.filter((x, i) => ids.indexOf(x) !== i), []); is('声のファイルが全部ある', ids.filter(x => !fs.existsSync(ROOT + '/asobu/jugyou/koe/shu/' + x + '.mp3')), []);
  is('しゅぎょうの問い', ['q2', 'q3'].map(k => say.find(x => x[0] === k)[1]), ['あげたら、のこりは なんこ？', 'すうじだけで できるかな？']);
  // 2 メモを開いた時：どのますに・何を入れた後でも、⌫ と数字は答えの□□だけを変える
  { const p = await open({ at: 0, sub: 2, k: 0 }, 1); await p.click('[data-g="1"]'); await p.waitForFunction(() => window.HD_ && HD_.st() && HD_.st().now === 'all' && document.querySelector('.sgp'));
    const K = async (...l) => { for (const x of l) { await p.click('[data-n="' + x + '"]'); await p.waitForTimeout(15); } }, v = () => p.evaluate(() => Object.assign({}, HD_.st().v)); let n = 0; const ng = [];
    for (const c of ['r', 'm', 's', 'one', 'ten']) for (const pre of [[], [1], [1, 0], [1, 0, 5], [1, 0, 5, 1]]) for (const aft of [['b', 5, 1], ['b', 'b', 5, 1], ['b', 'b', 'b', 7]]) {
      await p.evaluate(() => { const s = HD_.st(); ['r', 'm', 's', 'one', 'ten'].forEach(k => delete s.v[k]); s.was = ''; }); await p.click('.hs [data-c="' + c + '"]'); await K(...pre); const a = await v(); await K('e', ...aft); const b = await v(), sel = await p.evaluate(() => HD_.st().sel); await K('e'); n++;
      if (['r', 'm', 's'].some(k => a[k] !== b[k]) || !/one|ten/.test(sel) || !(b.one || b.ten)) ng.push([c, pre, aft, a, b, sel]); }
    is('メモを開いた後の⌫（' + n + 'とおり）', ng, []); }
  // 3 出会いの途中で画面を回す：落ちる前の たまごが画面に入らない、最後は地面
  for (const ms of [1200, 3200, 4300, 4600]) { const p = await open(null, 0, ms % 400 ? 760 : 412, ms % 400 ? 412 : 760); await p.waitForTimeout(ms); const z = p.viewportSize(); await p.setViewportSize({ width: z.height, height: z.width }); await p.waitForTimeout(60);
    const s = await p.evaluate(() => { const g = document.querySelectorAll('.sgs svg > g, svg > g')[2], r = g.getBoundingClientRect(); return { b: r.bottom, t: g.getAttribute('transform') || g.style.transform }; }); if (ms < 4000) is('回しても上に かくれている ' + ms, s.b <= 1, true);
    await p.waitForSelector('[data-g="1"]', { timeout: 20000 }); is('最後は地面 ' + ms, await p.evaluate(() => { const g = document.querySelectorAll('svg > g')[2], r = g.getBoundingClientRect(); return r.top > -20 && r.bottom < innerHeight && !document.querySelector('.dk'); }), true); await p.context().close(); }
  // 4 今は無い さくせん（ps1）を持っていても、選んでいない物を見せない。正しい物は見せる
  for (const [id, want] of [['ps1', 0], ['ps5', 1]]) { const p = await open({ at: 1, sub: 0, k: 2, plan: { p: id } }, 1); let pl = 0; for (let i = 0; i < 200; i++) { if (await p.$('.pl')) pl = 1; if (await p.$('.sgp')) break; const b = await p.$('.kt button:visible'); if (b) await b.click().catch(() => {}); await p.waitForTimeout(40); } is('前の さくせん ' + id, [pl, !!await p.$('.sgp')], [want, true]); await p.context().close(); }
  // 5 文が届かない時：10秒で始めの画面にもどる
  slow.on = true; { const p = await open(null, 0); await p.waitForTimeout(500); is('待っている', await p.isVisible('#g'), false); await p.waitForSelector('#g', { state: 'visible', timeout: 15000 }); is('届かなければ もどる', await p.isVisible('#g'), true); }
  await Promise.all([1, 2].map(async k => { const s = { at: 1, sub: 0, k: k }, p = await open(s, 0); await p.waitForTimeout(500); await p.waitForSelector('#g', { state: 'visible', timeout: 13000 }); is('届かない時に 先へ進まない k=' + k, await p.evaluate(() => { const s = JSON.parse(localStorage.nk_mihon3); return [s.k, s.at, s.plan == null]; }), [k, 1, true]); }));
  console.log(bad ? 'NG ' + bad : 'ぜんぶ OK'); await br.close(); sv.closeAllConnections(); sv.close(); process.exitCode = bad ? 1 : 0;
})();
