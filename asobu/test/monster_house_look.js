// PLAYWRIGHT=… node asobu/test/monster_house_look.js . <出力先> [--notice]
// あそぶページと同じ部品（tochi/index.html）を本物のブラウザで開き、払う前から引っ越しまでを、押して写真に撮る。
// --notice は、完成した家の画面から お知らせの絵（img/kawatta/monhouse.webp）も作る。ブラウザの要求は全て手元のファイルから返す。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const pw = require(process.env.PLAYWRIGHT || 'playwright');
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const root = path.resolve(args[0] || '.'), out = path.resolve(args[1] || '/tmp/monster_house');
const M = require('../tochi/machi.js'), price = require('../data/rules.json').machi.monster_house.price;
const ids = ['k013','k027','k032','k109','k152'];
const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.webp':'image/webp' };
async function run(browser, width, height) {
  const size = width + 'x' + height, errors = [];
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(90000);   // 遅い機械でも、立体の用意と撮影を待てる長さ
  p.on('pageerror', e => errors.push(e.message));
  await ctx.route('**/*', async route => {
    const url = new URL(route.request().url()), file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (url.hostname !== 'localhost' || !file.startsWith(root + path.sep)) return route.abort();
    let body;
    try { body = await fs.promises.readFile(file); } catch (e) { return route.fulfill({ status: 404 }); }
    if (file.endsWith('/tochi/index.html')) body = body.toString().replace('Tochi.open({ pool:', 'Tochi.open({ seen: window.SEEN, pool:')
      .replace('town: { day:', 'town: { monsterHouse: window.HOUSE, day:');
    await route.fulfill({ body, contentType: mime[path.extname(file)] || 'application/octet-stream' });
  });
  await p.addInitScript(({ town, ids, price }) => {
    window.POWER = window.TANE = 380; window.TOWN = town; window.POOL = 0;
    window.SEEN = { dk_town: 1, dk_hit: 1, dk_mhVisit: 1, dk_gather: 1 };
    window.REC = null; window.LATE = 0; window.HELD = null; window.FRIENDS = ids.slice(); window.PAID = 0;
    // 計算は本編と同じ決まり。本編そのものは monster_house.js が見る
    window.HOUSE = {
      read: () => window.REC, total: used => used + window.POOL,
      wait: () => window.HELD,
      buy: () => { if (window.REC || window.POOL < price) return null; window.POOL -= price; window.PAID++; window.REC = { use: price, pal: [] };
        const p = new Promise(f => { if (window.LATE) { window.LATE = 0; window.GO = () => f(true); } else f(true); }).then(ok => { window.HELD = null; return ok; }); return window.HELD = p; },
      next: () => window.REC && window.REC.pal.length < 5 && window.FRIENDS.find(id => !window.REC.pal.includes(id)) || null,
      join: () => { const id = window.HOUSE.next(); if (id) window.REC.pal.push(id); return id; },
      art: id => ({ idle: '../img/kid/' + id + '_1_idle.webp', joy: '../img/kid/' + id + '_1_joy.webp', flip: true })
    };
  }, { town: M.make({ v: 1, b: {}, w: [], k2: 1, free: 30, rank: 3, fete: 3 }, 380, 2).d, ids, price });
  await p.goto('http://localhost/asobu/tochi/index.html?s=' + Number(width < 500));
  await p.waitForFunction(() => window.Tochi && Tochi.now && Tochi.now.walk() && !document.querySelector('.tc-load'));
  await p.evaluate(ids => Promise.all(ids.map(id => { const im = new Image(); im.src = window.HOUSE.art(id).idle; return im.decode(); })), ids);
  await p.evaluate(() => { Tochi.now.toi(() => { window.POOL += 8; return { ok: true }; }); });
  const button = k => p.locator('[data-mh="' + k + '"]');
  const frames = (n, dt) => p.evaluate(([n, dt]) => { Tochi.hold = true; for (let i = 0; i < n; i++) Tochi.now.step(dt); }, [n, dt || 0.05]);
  async function visit(pool, rec) {
    await p.evaluate(([pool, rec]) => { if (document.querySelector('.tc-mh')) document.querySelector('[data-mh=back]').click(); window.POOL = pool; window.REC = rec; }, [pool, rec]);
    if (!await p.locator('.tc-r4 [data-monhouse]').count()) {
      await p.evaluate(() => { Tochi.hold = false; });
      await p.click('.tc-g[data-x=goto]');
      await p.click('.tc-r4open:not([hidden])');
      await p.waitForSelector('.tc-r4 [data-monhouse]');
    }
    await p.evaluate(() => { document.querySelector('.tc-r4 [data-monhouse]').click(); Tochi.hold = true; });
    await p.waitForSelector('.tc-mh'); await frames(3);
  }
  async function shot(name) {
    await p.waitForTimeout(250); await frames(1, 0.001);   // 仲間の絵は後から届く
    const bad = await p.evaluate(() => {
      const box = e => e.getBoundingClientRect(), on = e => e.getClientRects().length > 0, bad = [];
      const pay = document.querySelector('.tc-mh-pay:not([hidden])'), top = pay || document.querySelector('.tc-mh');
      const list = pay ? [...pay.querySelectorAll('button')] : [...top.querySelectorAll('header>*,.tc-mh-stock,.tc-mh-tip,.tc-mh-sign,[data-mh=inside],[data-mh=skip]')];
      const l = list.filter(on).map(e => [e.className || e.dataset.mh || e.tagName, box(e)]);
      l.forEach(([n, a], i) => {
        if (a.x < 0 || a.y < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) bad.push('画面外 ' + n);
        l.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) bad.push('重なり ' + n + ' と ' + m); });
      });
      // 飛ぶブロックは、手元の数を隠さない
      const n = box(document.querySelector('.tc-mh-stock'));
      for (const e of document.querySelectorAll('.tc-mh-bit')) { const a = box(e); if (a.left < n.right - 1 && a.right > n.left + 1 && a.top < n.bottom - 1 && a.bottom > n.top + 1) bad.push('飛ぶブロックが数にかぶる'); }
      for (const e of top.querySelectorAll('button,.tc-mh-left,.tc-mh-stock strong,header b')) {
        if (!on(e)) continue;
        const r = document.createRange(), rows = new Set();
        for (const t of e.childNodes) if (t.nodeType === 3) { r.selectNodeContents(t); for (const q of r.getClientRects()) rows.add(Math.round(q.top)); }
        if (rows.size > 1) bad.push('字の折れ ' + e.textContent);
        if (e.scrollWidth > e.clientWidth + 1) bad.push('字のはみ出し ' + e.textContent);
      }
      return bad;
    });
    const file = path.join(out, size + '_' + name + '.png');
    await p.screenshot({ path: file });
    console.log(bad.length ? 'NG' : 'ok', path.basename(file), bad.join('、'));
    if (bad.length) process.exitCode = 1;
  }
  await visit(620, null); await shot('01_足りない');
  assert.equal(await button('build').isVisible(), false);
  await button('gather').click(); await p.waitForSelector('.tc-ov'); await p.waitForTimeout(600); await shot('13_集めた後');
  await p.locator('.tc-ov button', { hasText: 'おわり' }).click();
  assert.equal(await p.evaluate(() => window.POOL), 628);
  await visit(price + 300, null); await shot('02_たまった');
  // 押せない間かは、開いたその場で見る（撮影に0.9秒より長くかかる機械があるため）
  const open = () => p.evaluate(() => { document.querySelector('[data-mh=build]').click(); return document.querySelector('[data-mh=yes]').disabled; });
  assert.ok(await open()); await shot('03_払う前の確かめ');
  assert.equal(await p.evaluate(() => window.PAID), 0);
  await button('no').click();
  assert.deepEqual(await p.evaluate(() => [window.PAID, window.POOL]), [0, price + 300]);
  // 保存できたか分からない間（くわしくは monster_house_hozon.js）
  await p.evaluate(() => { window.LATE = 1; }); await open(); await button('yes').click();
  await p.waitForSelector('.tc-mh[data-state=wait]'); await shot('14_待っている時');
  await p.evaluate(() => GO()); await p.waitForSelector('.tc-mh[data-state=grow]');
  assert.deepEqual(await p.evaluate(() => [window.PAID, window.POOL]), [1, 300]);
  await p.evaluate(() => { window.PAID = 0; }); await visit(price + 300, null);
  await open();
  await button('yes').click(); await p.waitForSelector('.tc-mh[data-state=grow]');
  assert.deepEqual(await p.evaluate(() => [window.PAID, window.POOL]), [1, 300]);
  await frames(40); await shot('04_のびる1'); await frames(30); await shot('05_のびる2'); await frames(30); await shot('06_のびる3');
  await frames(32); await p.waitForSelector('.tc-mh[data-state=done]'); await frames(20); await shot('07_完成');
  await frames(40); await shot('08_引っ越し');
  await frames(70, 0.2); assert.equal(await p.evaluate(() => window.REC.pal.length), 5); await shot('09_みんな');
  if (process.argv.includes('--notice') && width === 1080) {
    const data = await p.evaluate(() => {
      Tochi.now.step(0.01);
      const src = document.querySelector('.tc>canvas'), c = document.createElement('canvas');
      c.width = 640; c.height = 400;
      const h = src.width * 400 / 640;
      c.getContext('2d').drawImage(src, 0, (src.height - h) * 0.45, src.width, h, 0, 0, 640, 400);
      for (let q = 94; q >= 16; q -= 3) { const url = c.toDataURL('image/webp', q / 100); if (url.length < 81920) return url; }
    });
    fs.writeFileSync(path.join(root, 'asobu/img/kawatta/monhouse.webp'), Buffer.from(data.split(',')[1], 'base64'));
  }
  await button('inside').click(); await frames(40); await shot('10_中');
  await button('inside').click(); await frames(40);
  await button('day').click(); await frames(3); await shot('11_夜'); await button('day').click();
  // 途中で町へ戻っても、次に開くと建っている
  await visit(price, null); await open(); await button('yes').click(); await p.waitForSelector('.tc-mh[data-state=grow]'); await frames(10);
  await button('back').click(); await visit(0, await p.evaluate(() => window.REC));
  assert.equal(await p.evaluate(() => document.querySelector('.tc-mh').dataset.state), 'done');
  // とばす
  await visit(price, null); await open(); await button('yes').click(); await p.waitForSelector('.tc-mh[data-state=grow]'); await frames(10);
  await button('skip').click();
  assert.equal(await p.evaluate(() => document.querySelector('.tc-mh').dataset.state), 'done');
  // 重い時：1コマ0.15秒でも、建つ長さは6.5秒のまま（0.05秒をこえた分も進む）
  await visit(price, null); await open(); await button('yes').click(); await p.waitForSelector('.tc-mh[data-state=grow]');
  const slow = n => p.evaluate(n => { for (let i = 0; i < n; i++) Tochi.now.step(0.05, 0.1); return document.querySelector('.tc-mh').dataset.state; }, n);
  assert.equal(await slow(42), 'grow'); assert.equal(await slow(3), 'done');
  // 仲間が2体だけ
  await p.evaluate(() => { window.FRIENDS = window.FRIENDS.slice(0, 2); });
  await visit(40, { use: price, pal: ids.slice(0, 2) }); await shot('12_仲間が2体');
  assert.deepEqual(errors, []);
  await ctx.close();
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const z of (process.env.SIZES || '1080x810,360x640').split(',')) await run(b, ...z.split('x').map(Number));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
