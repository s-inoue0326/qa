// PLAYWRIGHT=… node asobu/test/monster_house_look.js . /tmp/monster_house --notice
// --notice は実画面からお知らせ画像も作る。--notice-only は画像だけ。
// 本編の計算で作った撮影専用の記録。ブラウザの要求は全て手元のファイルから返す。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const pw = require(process.env.PLAYWRIGHT || 'playwright');
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const root = path.resolve(args[0] || '.'), out = path.resolve(args[1] || '/tmp/monster_house');
const only = process.argv.includes('--notice-only'), notice = only || process.argv.includes('--notice');
const M = require('../tochi/machi.js'), rule = require('../data/rules.json');
const game = require('../js/core.js').make(rule, require('../js/engine.js'), require('../data/town.json'), require('../js/kyouka.js'));
const ids = ['k013','k027','k032','k109','k152'];
function fixture() {
  const t = M.make({ v: 1, b: {}, w: [], k2: 1, free: 30, rank: 3, fete: 3 }, 380, 2);
  for (let z = -38; z <= 29 && t.count() < 30; z++) for (let x = -38; x <= 29; x++) {
    for (let r = 0; r < 4; r++) if (t.place(M.KIND[t.count() % M.KIND.length].k, x, z, (r + 2) % 4)) break;
  }
  assert.equal(t.count(), 30);
  t.claim(); t.celebrate();
  const s = game.newSave(5), stages = [null], results = [null];
  s.friends = ids; s.friend = ids[0]; s.tochi = { br: { b: 1800, v: 2, t: 0 } };
  game.ieNow = () => 'machi';
  for (let n = 1; n <= 125; n++) {
    const ticket = game.mhTicket(s);
    game.solved(s, { right: true, k: 'picture' + n, step: 1 }, '2027-01-02');
    results.push(game.mhAnswer(s, ticket, 0, () => stages.push(structuredClone(s.tochi.mh))));
  }
  assert.equal(stages[125].use, 1500);
  return { town: t.d, stages, results };
}
const data = fixture();
const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.webp':'image/webp' };
async function run(browser, width, height) {
  const size = width + 'x' + height;
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(60000);
  p.on('pageerror', e => { console.error(e); errors.push(e.message); });
  await ctx.route('**/*', async route => {
    const url = new URL(route.request().url()), file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (url.hostname !== 'localhost' || !file.startsWith(root + path.sep)) return route.abort();
    let body;
    try { body = await fs.promises.readFile(file); } catch (e) { return route.fulfill({ status: 404 }); }
    if (file.endsWith('/tochi/index.html')) {
      body = body.toString().replace('Tochi.open({ pool:', 'Tochi.open({ seen: { dk_town: 1, dk_hit: 1, dk_mhIn: 1, dk_mhNight: 1, dk_mhGrow: 1 }, pool:')
        .replace('town: { day:', 'town: { monsterHouse: window.testHouse, day:');
    }
    await route.fulfill({ body, contentType: mime[path.extname(file)] || 'application/octet-stream' });
  });
  await p.addInitScript(({ town, stages, results }) => {
    window.POWER = window.TANE = 380; window.TOWN = town;
    window.sampleQ = 24;
    window.testHouse = {
      read: () => stages[window.sampleQ],
      next: () => stages[125].pal[Math.floor(window.sampleQ / 25)],
      ticket: () => window.sampleQ < 125 ? window.sampleQ + 1 : null,
      answer: ticket => ticket === window.sampleQ + 1 ? results[++window.sampleQ] : null,
      total: used => used + 1800 - window.sampleQ * 12,
      art: id => ({ idle: '../img/kid/' + id + '_1_idle.webp', joy: '../img/kid/' + id + '_1_joy.webp', flip: true })
    };
  }, data);
  await p.goto('http://localhost/asobu/tochi/index.html?s=' + Number(width < 500));
  await p.waitForFunction(() => window.Tochi && Tochi.now && Tochi.now.walk() && !document.querySelector('.tc-load'));
  await p.evaluate(() => {
    Tochi.now.toi(b => { if (!b.machi) throw Error('町の看板以外の出題'); b.credit(); return { ok:true }; });
  });
  await p.click('.tc-g[data-x=goto]');
  await p.click('.tc-r4open:not([hidden])');
  await p.waitForSelector('.tc-r4 [data-monhouse]');
  const button = k => p.locator('[data-mh="' + k + '"]');
  async function frames(n) {
    await p.evaluate(n => {
      Tochi.hold = true;
      for (let i = 0; i < n; i++) Tochi.now.step(0.05);
    }, n);
  }
  async function open(q) {
    await p.evaluate(async ({q, ids}) => {
      await Promise.all(ids.map(id => {
        const im = new Image(); im.src = window.testHouse.art(id).idle; return im.decode();
      }));
      window.sampleQ = q; window.POOL = 1800 - q * 12;
      document.querySelector('.tc-r4 [data-monhouse]').click();
      Tochi.hold = true;
    }, {q, ids});
    await p.waitForSelector('.tc-mh[data-q="' + q + '"]');
    await p.waitForTimeout(300); await frames(2);
  }
  async function shot(name) {
    await p.evaluate(() => {
      for (const b of document.querySelectorAll('.tc-mh button:not([hidden])')) {
        const r = b.getBoundingClientRect();
        if (r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) throw Error('画面外 ' + b.dataset.mh);
      }
    });
    // 案内と札が重ならない。札とボタンの字が折れない
    await p.evaluate(() => {
      const tip = document.querySelector('.tc-mh-tip:not([hidden])'), sign = document.querySelector('.tc-mh-sign:not([hidden])');
      if (!sign) return;
      const b = sign.getBoundingClientRect(), a = tip && tip.getBoundingClientRect();
      if (a && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) throw Error('案内と札の重なり');
      for (const e of [sign.firstChild, sign.querySelector('button:not([hidden])')]) {
        if (!e) continue;
        const r = document.createRange(), tops = new Set();
        for (const t of e.childNodes) if (t.nodeType === 3) { r.selectNodeContents(t); for (const q of r.getClientRects()) tops.add(Math.round(q.top)); }
        if (tops.size > 1) throw Error('字の折れ ' + e.textContent);
      }
    });
    const file = path.join(out, size + '_' + name + '.png');
    await p.screenshot({ path: file }); console.log(file);
  }
  if (!only) {
    await p.click('.tc-r4 [aria-label="ひく"]');
    await shot('08_town');
    for (const q of [0, 3, 8, 16]) {   // 1段目ができるまでの育ち方
      await open(q); await shot('12_kabe' + String(q).padStart(2, '0'));
      await button('back').click();
    }
    await open(24); await shot('09_sign');
    await button('solve').click();
    await p.waitForSelector('.tc-mh[data-flight="12"]');
    await frames(15); await shot('10_flight');
    await frames(26);
    await p.waitForSelector('.tc-mh[data-arrival]');
    await shot('11_move_in');
    await frames(38);
    assert.equal(await p.evaluate(() => window.sampleQ), 25);
    await shot('01_dome');
    for (let i = 2; i <= 5; i++) {
      await button('back').click();
      await open(i*25);
      await shot('0' + i + '_dome');
    }
  } else await open(125);
  if (notice && width === 1080) {
    // 実画面の立体を同じフレーム内で、上と下を同じ量だけ切って縮小する。
    const dataURL = await p.evaluate(() => {
      Tochi.now.step(0.01);
      const src = document.querySelector('.tc>canvas'), c = document.createElement('canvas');
      c.width = 640; c.height = 400;
      const h = src.width * 400 / 640;
      c.getContext('2d').drawImage(src, 0, (src.height-h)/2, src.width, h, 0, 0, 640, 400);
      for (let q = 94; q >= 16; q -= 3) {
        const url = c.toDataURL('image/webp', q/100);
        if (url.startsWith('data:image/webp;') && url.length < 81920) return url;
      }
      throw Error('60KB以内にできませんでした');
    });
    const bytes = Buffer.from(dataURL.split(',')[1], 'base64');
    assert.ok(bytes.length < 61440 && bytes.length > 2500);
    const file = path.join(root, 'asobu/img/kawatta/monhouse.webp');
    fs.writeFileSync(file, bytes); console.log(file, bytes.length, 'bytes');
  }
  if (!only) {
    await button('inside').click(); await frames(26); await shot('06_inside');
    await button('inside').click(); await frames(26);
    await button('day').click(); await frames(2); await shot('07_night');
  }
  assert.deepEqual(errors, []);
  await ctx.close();
}
(async () => {
  if (!only) fs.mkdirSync(out, { recursive:true });
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader','--disable-background-networking'] });
  try {
    await run(b, 1080, 810);
    if (!only) await run(b, 360, 640);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
