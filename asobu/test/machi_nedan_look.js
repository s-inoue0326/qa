// PLAYWRIGHT=… node asobu/test/machi_nedan_look.js . [写真の出力先] 1080x810
// 通信は全リクエストをファイルに置き換える。実際の記録は読まない。
'use strict';
const fs = require('fs'), path = require('path'), pw = require(process.env.PLAYWRIGHT || 'playwright');
const root = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3] || 'shots/machi_nedan_r4');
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
    if (file.endsWith('/tochi/tochi.js')) body = body.toString().replace('root.Tochi.now = {', 'root.Tochi.now = { shotThumb: thumb, get stats() { return ren.info; },');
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
      Tochi.now.toi(b => { window.calls.push(b.machi); if (b.machi) b.credit(); return { ok: true }; });
      const a = Tochi.now.walk(), f = TochiMachi.front(TochiMachi.LOTS[0]);
      a.player.put(f[0], 0.02, 18); a.cam.snap(Math.PI);
    });
    await p.waitForSelector('.tc-r4open:not([hidden])');
  }
  const pick = i => p.click('.tc-ov [data-i="' + i + '"]');
  const read = () => p.evaluate(() => window.TOWN);
  async function grass(x, z) {
    const r = await p.locator('.tc-r4>canvas').boundingBox(), scale = Math.min(r.width / 99, r.height / 84);
    const cs = 20 / Math.hypot(6, 20), sn = cs * 0.3, pitch = 28 / Math.hypot(28, 20, 6);
    await p.mouse.click(r.x + r.width / 2 + (x * cs - z * sn) * scale, r.y + r.height / 2 + (x * sn + z * cs) * scale * pitch);
  }
  async function frames(label) {
    const result = await p.evaluate(async () => {
      const intervals = [], triangles = [], a = Tochi.now.walk();
      let last = 0;
      for (let i = 0; i < 85; i++) {
        const t = await new Promise(requestAnimationFrame);
        if (i >= 25) { intervals.push(t - last); triangles.push(Tochi.now.stats.render.triangles); }
        last = t; a.pad.x = 0.7;
      }
      a.pad.x = 0;
      intervals.sort((a, b) => a - b);
      return { medianMs: intervals[30], p95Ms: intervals[56], triangles: Math.max(...triangles) };
    });
    console.log(size, label, result);
  }
  try {
    const start = M.make({ v: 1, b: { 1: ['ie', 2] }, w: [], p0: 380, k2: 1, free: 0, rank: 1, fete: 1 }, 380, 2);
    await enter(start.d, 380);
    await shot('00_walk');
    await p.click('.tc-r4open');
    check('17種類と道', await p.locator('.tc-r4 footer button').count() === 18);
    await shot('01_candidates');
    await p.click('[data-kind=pan]');
    await grass(0, 0);
    const build = p.locator('.tc-r4 section button').nth(5);
    check('赤', await build.isDisabled()); await shot('02_red');
    await grass(-25.5, 25.5);
    check('緑', await build.isEnabled()); await shot('03_green');
    await build.click(); await p.waitForSelector('.tc-machie');
    await shot('04_zero');
    check('5さいはかな', !small || !/[一-龥]/.test(await p.locator('.tc-machie').innerText()));
    for (let i = 1; i <= 10; i++) {
      await pick(0); await p.waitForSelector('.tc-machie');
      if (i === 5 || i === 10) { await p.waitForTimeout(850); await shot(i === 5 ? '05_half' : '06_built'); }
    }
    check('10問で完成', (await read()).plots[16].n === 1);
    await pick(0); await grass(-25.5, 25.5); await pick(0);
    await shot('07_upgrade'); await pick(1);
    await p.click('[data-kind=road]'); await p.locator('.tc-r4 section button').nth(2).click();
    await pick(0); await pick(0);
    await grass(25, 25); await shot('08_road');
    for (const n of [16, 30]) {
      const d = { v: 1, b: {}, w: [], k2: 1, free: 30, rank: 3, fete: 3 };
      if (n === 16) M.LOTS.forEach(l => { d.b[l.i] = [M.KIND[l.i].k, 0]; });
      const t = M.make(d, 380, 2);
      if (n === 30) {
        for (let z = -38; z <= 29; z++) for (let x = -38; x <= 29; x++) for (let r = 0; r < 4; r++)
          if (t.place(M.KIND[t.count() % 17].k, x, z, (r + 2) % 4)) break;
        for (const l of t.lots()) for (let j = 0; j < 2; j++) {
          t.upgrade(l.i); while (l.job) t.answer(l.i);
        }
      }
      await enter(t.d, 380);
      await frames(n + '棟');
      if (n === 30) { await p.click('.tc-r4open'); await shot('10_limit'); }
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
          item.textContent = 'レベル' + n;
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
    for (const size of [process.argv[4] || '1080x810']) {
      try { await run(browser, size); } catch (e) { console.error('NG', size, e); bad++; }
    }
  } finally { await browser.close(); }
  console.log('NG', bad, out); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
