// PLAYWRIGHT=… node asobu/test/machi_nedan_look.js . [写真の出力先]
// 通信は全リクエストをファイルに置き換える。実際の記録は読まない。
'use strict';
const fs = require('fs'), path = require('path'), pw = require(process.env.PLAYWRIGHT || 'playwright');
const root = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3] || 'shots/machi_nedan');
const M = require('../tochi/machi.js'), rule = require('../data/rules.json').machi;
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp' };
let bad = 0;
async function run(browser, size) {
  const [width, height] = size.split('x').map(Number), small = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  function check(label, ok) { if (!ok) bad++; console.log(ok ? 'OK' : 'NG', size, label); }
  p.on('pageerror', e => { console.error(size, e.message); bad++; });
  let town, tane;
  await p.route('**/*', async route => {
    const u = new URL(route.request().url()), file = path.resolve(root, '.' + decodeURIComponent(u.pathname));
    if (u.hostname !== 'localhost' || !file.startsWith(root + path.sep)) return route.abort();
    let body;
    try { body = await fs.promises.readFile(file); } catch (e) { return route.fulfill({ status: 404 }); }
    if (file.endsWith('/tochi/index.html')) body = body.toString().replace('<body>', '<body><script>window.TOWN=' +
      JSON.stringify(town) + ';window.POWER=window.TANE=' + tane + ';</script>');
    // 撮影時だけ、候補の絵と同じ関数で3段を並べる。
    if (file.endsWith('/tochi/tochi.js')) body = body.toString().replace('root.Tochi.now = {', 'root.Tochi.now = { shotThumb: thumb,');
    return route.fulfill({ body, contentType: mime[path.extname(file)] || 'application/octet-stream' });
  });
  async function shot(name) {
    await p.waitForTimeout(350);
    check(name + ' 画面内', await p.evaluate(() => {
      const panel = document.querySelector('.tc-ov>div');
      return !panel || panel.scrollHeight <= panel.clientHeight + 1 &&
        [panel, ...panel.querySelectorAll('button,canvas')].every(b => {
          const r = b.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1 && r.width > 0;
        });
    }));
    await p.screenshot({ path: path.join(out, size + '_' + name + '.png') });
  }
  async function enter(save, t) {
    town = save; tane = t;
    await p.goto('http://localhost/asobu/tochi/index.html?s=' + Number(small));
    await p.waitForFunction(() => window.Tochi && Tochi.now && Tochi.now.walk() && !document.querySelector('.tc-load'), null, { timeout: 60000 });
    await p.evaluate(() => {
      window.calls = [];
      Tochi.now.toi(b => { window.calls.push(b); return null; });
      const a = Tochi.now.walk(), f = TochiMachi.front(TochiMachi.LOTS[0]);
      a.player.put(f[0], 0.02, f[1] - 1); a.cam.snap(Math.PI);
    });
    await p.waitForSelector('.tc-act:not([hidden]),.tc-machie');
  }
  const pick = i => p.click('.tc-ov [data-i="' + i + '"]');
  const read = () => p.evaluate(() => window.TOWN);
  try {
    await enter({ v: 1, p0: 380, b: { 1: ['ie', 2] }, w: [], q: null }, 380);
    await p.click('.tc-act'); await p.waitForSelector('.tc-machie .big');
    check('候補3つ', await p.locator('.big .tc-nedan').count() === 3);
    await shot('01_candidates'); await pick(0);
    await p.waitForSelector('.tc-machie .pc.tc-danpic');
    const initial = await read(), price = rule.price.hatake[0];
    check('建てかけ0', initial.job.k === 'hatake' && !initial.use && !initial.b[0]);
    check('5さいはかな', !small || !/[一-龥]/.test(await p.locator('.tc-machie').innerText()));
    await shot('02_zero'); await pick(0);
    await p.waitForFunction(() => window.calls.length === 1);
    check('押すと材料の問題', await p.evaluate(() => window.calls[0].atsu === 1));
    await shot('03_zero_walk');
    await enter(initial, 380 + price / 2);
    await p.waitForSelector('.tc-machie .pc.tc-danpic');
    await p.waitForTimeout(1500); await shot('04_half');
    check('足りない数', (await p.locator('.tc-machie p').innerText()).includes('あと' + price / 2));
    await pick(1); await shot('05_half_walk');
    await enter(await read(), 380 + price + 2);
    await p.waitForSelector('.tc-machie .pc.tc-danpic');
    await p.click('.tc-machie .pc canvas'); await shot('06_built');
    const result = await read();
    check('完成とあまり', result.b[0][0] === 'hatake' && result.use === price && !result.job && tane - result.t0 - result.use === 2);
    await pick(0); await shot('07_built_walk');
    for (let rank = 1; rank <= 3; rank++) {
      const d = { v: 1, p0: 380, x: 70, b: {}, w: [], q: null };
      M.LOTS.forEach(l => { d.b[l.i] = [M.KIND[l.i].k, rank === 3 ? 2 : 0]; });
      const t = M.make(d, 380, 2, 380);
      M.LOTS.forEach(l => { t.d.dan[d.b[l.i][0]] = rank; });
      await enter(t.d, 380); await p.waitForSelector('.tc-machie .tc-face');
      check('お祝い ' + rank, (await read()).fete === rank);
      await p.evaluate(() => Promise.all(Array.from(document.querySelectorAll('.tc-machie img'), i => i.decode())));
      await shot('08_fete_' + rank); await pick(0);
      if (rank === 1) {
        await p.click('.tc-act'); await shot('09_talk');
        await p.locator('.tc-machie .c button').filter({ hasText: 'きくする' }).click();
        await shot('10_upgrade'); await pick(0); await shot('11_extension');
        check('段1を残して段2へ', (await read()).job.n === 2 && (await read()).b[0][0] === 'ie');
      }
    }
    for (let i = 0; i < M.KIND.length; i++) {
      const visible = await p.evaluate(i => {
        const k = TochiMachi.KIND[i], box = document.createElement('section');
        document.getElementById('gallery')?.remove(); box.id = 'gallery';
        box.style.cssText = 'position:fixed;inset:0;z-index:1000;display:grid;align-content:center;justify-content:center;gap:10px;background:#e3f2ff;color:#34291d;text-align:center;font:bold 22px sans-serif';
        box.textContent = k.n.replace(/《[^》]+》/g, '');
        document.body.appendChild(box);
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:center;gap:8px;flex-direction:' + (innerWidth < 500 ? 'column' : 'row');
        box.appendChild(row);
        for (let n = 1; n <= 3; n++) {
          const pic = Tochi.now.shotThumb(k.k, n, 0, 1), item = document.createElement('div');
          item.textContent = 'だん ' + n;
          pic.style.cssText = 'display:block;margin:auto;width:min(29vw,300px);height:auto';
          if (innerWidth < 500) pic.style.width = 'min(55vw,26vh)';
          item.appendChild(pic); row.appendChild(item);
          if (!pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data.some((v, j) => j % 4 === 3 && v)) return false;
        }
        return row.getBoundingClientRect().bottom <= innerHeight;
      }, i);
      check('段1〜3 ' + M.KIND[i].k, visible);
      await shot('12_' + M.KIND[i].k);
    }
  } finally { await ctx.close(); }
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const size of ['1080x810', '390x780']) {
      try { await run(browser, size); } catch (e) { console.error('NG', size, e); bad++; }
    }
  } finally { await browser.close(); }
  console.log('NG', bad, out); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
