// PLAYWRIGHT=… SIZES=1080x810,360x640 node asobu/test/buroko_look.js <写真の保存先>
// ファイルはすべて作業ツリーから読む。土地の点検ページで1問の返事だけを手動で進める。
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const home = path.resolve(__dirname, '../..'), out = process.argv[2], per = require('../data/rules.json').zai.brick.per;
const origin = 'https://tochi.invalid';
async function run(browser, size) {
  const [width, height] = size.split('x').map(Number), errors = [];
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block' });
  page.on('pageerror', e => { errors.push(e.message); });
  await page.route('**/*', route => {
    const u = new URL(route.request().url()), file = path.resolve(home, '.' + decodeURIComponent(u.pathname));
    if (u.origin !== origin || !file.startsWith(home + path.sep) || !fs.existsSync(file)) return route.abort();
    if (u.pathname !== '/asobu/tochi/index.html') return route.fulfill({ path: file });
    const body = fs.readFileSync(file, 'utf8').replace(/<script src="\.\.\/js\/kagi[\s\S]*?(?=<script src="tochi\.js)/, '<script src="../js/loot.js"></script>');
    return route.fulfill({ body, contentType: 'text/html' });
  });
  await page.addInitScript(per => {
    let tochi;
    Object.defineProperty(window, 'Tochi', { configurable: true, get: () => tochi, set(v) {
      const open = v.open; tochi = v;
      v.open = o => {
        window.calls = 0;
        o.toi = b => new Promise(resolve => {
          if (!b || !b.teki) throw Error('戦いの1問ではない');
          calls++;
          window.answer = result => {
            window.answer = null;
            if (result === 'ok') window.POOL = (window.POOL ?? 30) + per;
            resolve(result === 'photo' ? { photo: true } : result === 'back' ? null : { ok: result === 'ok' });
          };
        });
        o.soto.win = () => { throw Error('外の戦いの景品'); };
        return open(o);
      };
    } });
  }, per);
  const shot = name => page.screenshot({ path: path.join(out, size + '_' + name + '.png') });
  await page.goto(origin + '/asobu/tochi/index.html' + (width < 500 ? '?s=1' : ''));
  await page.waitForFunction(() => window.Tochi && Tochi.now?.buro?.kids.length === 2 && !document.querySelector('.tc-load'), null, { timeout: 90000 });
  await page.evaluate(() => {
    Tochi.hold = true;
    window.N = Tochi.now; window.A = N.walk(); window.f = N.buro.kids[0];
    window.steps = n => { for (let i = 0; i < n; i++) N.step(0.04, 0); };
    window.move = (x, z) => { A.player.put(x, 0.02, z, 0); A.cam.snap(0); steps(5); };
    move(f.x + 1.65, f.z + 4.5);
  });
  async function tag(near) {
    const data = await page.evaluate(() => {
      const t = f.tag, r = t.getBoundingClientRect(), bottom = f.bar.hidden ? r.bottom : f.bar.getBoundingClientRect().bottom;
      const over = [...document.querySelectorAll('.tc button,.ar-b,.ar-s,.tc-buro,.tc-msg.on,.lt-b')].some(b => {
        if (b === t || getComputedStyle(b).visibility === 'hidden') return false;
        const a = b.getBoundingClientRect();
        return a.width && a.height && r.left < a.right && r.right > a.left && r.top < a.bottom && bottom > a.top;
      });
      return [!t.hidden && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && bottom <= innerHeight,
        !!t.querySelector('canvas') && t.textContent.includes('ブロック'), !f.bar.hidden, over, !!t.querySelector('ruby')];
    });
    assert.deepEqual(data, [true, true, near, false, width >= 500], '材料の絵、札、体力とボタンの重なり');
  }
  await tag(false); await shot('歩く');
  // 体をさわっても、そこに ブロックは置かれない（遠い時は 何も起きない）
  assert.deepEqual(await page.evaluate(() => { const r = f.tag.parentNode.getBoundingClientRect(), v = f.m.g.position.clone().project(A.camera), n = N.W.rest();
    N.touch(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height); steps(2); return [n - N.W.rest(), window.calls]; }), [0, 0]);
  await page.evaluate(() => move(f.x + 1.25, f.z + 2.1));
  await tag(true);
  async function press() {
    const r = await page.locator('.ar-a').boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down(); await page.evaluate(() => steps(1)); await page.mouse.up();
    await page.waitForFunction(() => !!window.answer, null, { timeout: 8000 });
    assert.ok(await page.evaluate(() => { const t = f.t; steps(3); return N.busy && t === f.t; }));
  }
  async function reply(s) { await page.evaluate(s => answer(s), s); await page.evaluate(() => steps(2)); }
  if (width >= 500) {
    await press(); await reply('photo');
    assert.match(await page.locator('.tc-ov').textContent(), /撮/);
    await page.locator('.tc-ov [data-i="1"]').click(); await page.evaluate(() => steps(15));
  }
  await press(); await reply('back'); await page.evaluate(() => steps(15));
  assert.deepEqual(await page.evaluate(() => [f.hp, N.W.rest()]), [4, 30]);
  await press(); await reply('ok');
  assert.deepEqual(await page.evaluate(() => [f.hp, N.W.rest()]), [2, 30 + per]);
  await shot('戦う');
  await page.evaluate(() => steps(15));
  await press(); await reply('ok');
  await page.evaluate(() => steps(18));
  assert.ok(await page.evaluate(() => f.m.g.visible && !f.m.parts.visible && f.die < 1.4));
  await shot('ブロックに変わる');
  await page.evaluate(() => steps(20));
  await page.waitForFunction(n => document.querySelector('.lt-t b')?.textContent === '＋' + n, 2 * per);
  assert.deepEqual(await page.evaluate(() => [calls, N.W.rest(), f.m.g.visible]), [width >= 500 ? 4 : 3, 30 + 2 * per, false]);
  await page.locator('[data-x=walk]').click();
  assert.ok(await page.evaluate(() => !N.walk() && N.buro.kids.every(k => !k.m.g.visible && k.tag.hidden) &&
    +document.querySelector('.tc-pal button.on').dataset.b === f.b.id));
  assert.deepEqual(errors, []);
  console.log(size, 'NG 0'); await page.close();
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--disable-background-networking', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try { for (const size of (process.env.SIZES || '1080x810,360x640').split(',')) await run(browser, size); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
