// PLAYWRIGHT=… node asobu/test/machi_nedan_look.js . [写真の出力先] 1080x810
// 通信は全リクエストをファイルに置き換える。実際の記録は読まない。
'use strict';
const fs = require('fs'), path = require('path'), pw = require(process.env.PLAYWRIGHT || 'playwright');
const root = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3] || 'shots/machi_nedan_r7');
const M = require('../tochi/machi.js'), rule = require('../data/rules.json').machi;
const zai = require('../data/rules.json').zai;
const winter = zai.list.concat(zai.seasons[0].list);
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
    if (file.endsWith('/tochi/index.html')) body = body.replace('have: window.HAVE', `
      have: { tairu: 6, hashira: 2, kin: 12, yukihana: 24 },
      boxMenu: function () { return ${JSON.stringify(winter)}; },
      chooseBox: function (k) { window.wanted = k; return true; },
      nextBox: function () {
        var items = ${JSON.stringify(winter)};
        return Object.assign({ on: 2, per: 5 }, items.find(a => a.k === window.wanted) || items[0]);
      }`).replace("town: { day:", `town: {
        decorate: function (t, i, slot, on, left) {
          var change = t.decorate(i, slot, on, left);
          if (change) window.TOWN = JSON.parse(JSON.stringify(t.d));
          return change;
        },
        exchange: function () { return function () { return true; }; }, day:`);
    // 撮影時だけ、候補の絵と同じ関数で3段を並べる。
    if (file.endsWith('/tochi/tochi.js')) body = body.toString().replace('root.Tochi.now = {', 'root.Tochi.now = { shotThumb: thumb, shotGrass: () => V.mapTile(2), lessons: opt.seen, get stats() { return ren.info; },');
    return route.fulfill({ body, contentType: mime[path.extname(file)] || 'application/octet-stream' });
  });
  async function shot(name) {
    await p.waitForTimeout(350);
    check(name + ' 案内は1つまで・操作に重ならない', await p.evaluate(() => {
      const guides = document.querySelectorAll('.tc-dk');
      if (!guides.length) return true;
      const scope = document.querySelector('.tc-ov') || document.querySelector('.tc-r4') || document.querySelector('.tc');
      const card = guides[0], r = card.getBoundingClientRect();
      return guides.length === 1 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
        Array.from(scope.querySelectorAll('button,.ar-s,.ar-b,[data-job] .tc-danpic,[data-job] p,.tc-r4:has(>.tc-dk)>canvas')).every(b => {
          if (card.contains(b) || !b.offsetWidth || getComputedStyle(b).visibility === 'hidden') return true;
          const a = b.getBoundingClientRect();
          return r.right <= a.left || a.right <= r.left || r.bottom <= a.top || a.bottom <= r.top;
        });
    }));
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
    });
    await p.click('.tc-g[data-x=goto]');
    await p.waitForSelector('.tc-r4open:not([hidden])');
    check('まちへで門の外の道に出る', await atGate());
  }
  const pick = i => p.click('.tc-ov [data-i="' + i + '"]');
  const read = () => p.evaluate(() => window.TOWN);
  async function mapPoint(x, z) {
    const map = p.locator('.tc-r4>canvas'), r = await map.boundingBox();
    const [cx, cy, scale] = (await map.getAttribute('data-projection')).split(',').map(Number);
    const cs = 20 / Math.hypot(6, 20), sn = cs * 0.3, pitch = 28 / Math.hypot(28, 20, 6);
    return [r.x + cx + (x * cs - z * sn) * scale, r.y + cy + (x * sn + z * cs) * scale * pitch];
  }
  async function grass(x, z) { await p.mouse.click(...await mapPoint(x, z)); }
  async function drag(x, z, xx, zz) {
    await p.mouse.move(...await mapPoint(x, z)); await p.mouse.down();
    await p.mouse.move(...await mapPoint(xx, zz), { steps: 7 }); await p.mouse.up();
  }
  function atGate() {
    return p.evaluate(() => {
      const a = Tochi.now.walk(), q = a.player;
      return q.x === 0.5 && q.z === 18 && q.free(q.x, q.y, q.z) && !Tochi.now.naka()?.room &&
        !document.querySelector('.tc-r4open').hidden;
    });
  }
  // 文字やボタンを一切写さない当てっこ用。地図と同じ投影で台の横幅を70pxにする。
  async function guessingGame() {
    const count = await p.evaluate(() => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.id = 'r7-guess';
      c.width = innerWidth*2; c.height = innerHeight*2;
      c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:10000;pointer-events:none';
      g.scale(2,2); g.fillStyle = '#c2ebf6'; g.fillRect(0,0,innerWidth,innerHeight);
      const order = [5,8,2,12,0,7,14,1,11,4,16,3,10,9,15,6,13];
      const cols = innerWidth < 500 ? 3 : 5, rows = Math.ceil(order.length/cols);
      const dx = Math.min(156, innerWidth/cols), dy = Math.min(142, innerHeight/rows);
      const cs = 20/Math.hypot(6,20), sn = cs*0.3, pitch = 28/Math.hypot(6,20,28);
      const scale = 70/(9*(cs+sn)), lift = Math.sqrt(1-pitch*pitch);
      const grass = Tochi.now.shotGrass();
      let count = 0;
      order.forEach((id,i) => {
        const row = Math.floor(i/cols), len = Math.min(cols,order.length-row*cols);
        const x = innerWidth/2 + (i%cols-(len-1)/2)*dx, y = innerHeight/2 + (row-(rows-1)/2)*dy + 12;
        g.save(); g.translate(x,y);
        g.transform(cs*scale,pitch*sn*scale,-sn*scale,pitch*cs*scale,0,0);
        g.fillStyle = '#90693c'; g.fillRect(-4.4,-4.1,9,9);
        for (let a=0;a<9;a++) for (let b=0;b<9;b++) g.drawImage(grass,a-4.5,b-4.5,1.03,1.03);
        g.restore();
        const pic = Tochi.now.shotThumb(TochiMachi.KIND[id].k,1,0,1);
        g.drawImage(pic,x-9*scale,y-(9+4.5*lift)*scale,18*scale,18*scale);
        if (pic.getContext('2d').getImageData(0,0,pic.width,pic.height).data.some((v,j) => j%4===3 && v)) count++;
      });
      document.body.appendChild(c);
      return new Set(order).size === order.length ? count : 0;
    });
    check('文字なしの17種類がすべて描けた', count === 17);
    await shot('r7_17');
    await p.evaluate(() => document.getElementById('r7-guess').remove());
  }
  async function frames(label) {
    // 同じ85コマでも端末ごとに歩く距離は異なる。計測中はカメラの自動回転を止め、門前の道を往復する。
    const result = await p.evaluate(async () => {
      const intervals = [], triangles = [], a = Tochi.now.walk(), q = a.player, auto = a.cam.auto;
      const button = document.querySelector('.tc-r4open');
      let last = 0, x = q.x, moved = 0, inTown = true, key;
      function press(next) {
        if (key === next) return;
        if (key) window.dispatchEvent(new KeyboardEvent('keyup', { key }));
        key = next;
        if (key) window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      }
      a.cam.auto = false;
      a.cam.snap(Math.PI);
      try {
        press('ArrowRight');
        for (let i = 0; i < 85; i++) {
          const t = await new Promise(requestAnimationFrame);
          moved += Math.abs(q.x - x); x = q.x;
          if (button.hidden || Math.abs(x) >= 16 || q.z < 17 || q.z >= 19) inTown = false;
          if (x <= -6) press('ArrowLeft');
          if (x >= 6) press('ArrowRight');
          if (i >= 25) { intervals.push(t - last); triangles.push(Tochi.now.stats.render.triangles); }
          last = t;
        }
      } finally {
        press(null);
        a.cam.auto = auto;
      }
      intervals.sort((a, b) => a - b);
      return { moved, inTown, medianMs: intervals[30], p95Ms: intervals[56], triangles: Math.max(...triangles) };
    });
    check(label + ' 町の道を歩行中', result.moved > 0 && result.inTown);
    console.log(size, label, result);
  }
  try {
    const start = M.make({ v: 1, b: { 1: ['ie', 2] }, w: [], p0: 380, k2: 1, free: 0, rank: 1, fete: 1 }, 380, 2);
    await enter(start.d, 380);
    await p.waitForSelector('.tc-dk[data-lesson=town]');
    await shot('00_walk');
    await p.click('.tc-dk button:last-child');
    check('わかっただけでは記録しない', await p.evaluate(() => !Tochi.now.lessons.dk_town));
    await p.evaluate(() => Tochi.now.walk().player.put(0.5, 0.02, 14.5));
    await p.waitForSelector('.tc-r4open[hidden]', { state: 'attached' });
    await p.evaluate(() => Tochi.now.walk().player.put(0.5, 0.02, 18));
    await p.waitForSelector('.tc-r4open:not([hidden])');
    await p.waitForSelector('.tc-dk[data-lesson=town]');
    check('未完了で再入場', await p.locator('.tc-dk').count() === 1);
    await p.click('.tc-r4open');
    check('17種類と道', await p.locator('.tc-r4 footer button').count() === 18);
    await p.waitForSelector('.tc-dk[data-lesson=pick]');
    await shot('01_candidates');
    // 読み上げが使える時も、選ぶ→やめる で ふつうの操作に戻る。
    const learnt = await p.evaluate(() => { window.keptYomi = window.Yomi; window.Yomi = { ok: () => true, say: () => {}, busy: () => false, stop: () => {} }; return Object.assign({}, Tochi.now.lessons); });
    for (const k of ['pan', 'road']) {
      await p.click('.tc-r4 footer button[data-kind=' + k + ']');
      await p.locator('.tc-r4 button:visible', { hasText: 'やめる' }).first().click();
      await p.waitForTimeout(150);
      check('やめるで戻る ' + k, await p.locator('.tc-r4 button:visible', { hasText: 'やめる' }).count() === 0);
    }
    await p.evaluate(old => {
      window.Yomi = window.keptYomi; const l = Tochi.now.lessons;
      Object.keys(l).forEach(k => { if (!(k in old)) delete l[k]; });
    }, learnt);
    check('17種の名前・読み・問数', await p.evaluate(small => {
      const buttons = Array.from(document.querySelectorAll('.tc-r4 footer button[data-kind]:not([data-kind=road])'));
      return buttons.length === 17 && buttons.every(b => {
        const name = b.querySelector('b'), price = b.querySelector('span');
        return name && name.textContent && /もん$/.test(price.textContent) &&
          (small ? !/[一-龥]/.test(name.textContent) : !/[一-龥]/.test(name.textContent) || name.querySelector('rt'));
      });
    }, small));
    await guessingGame();
    check('町をつくる完了、建物はまだ', await p.evaluate(() => Tochi.now.lessons.dk_town && !Tochi.now.lessons.dk_pick));
    await p.click('[data-kind=pan]');
    await grass(0.5, 0.5);
    const build = p.locator('.tc-r4 section button').nth(5);
    check('赤', await build.isDisabled()); await shot('02_red');
    await drag(0.5, 0.5, -11.5, -25.5);
    check('家とパンの店がつながる', await p.getAttribute('.tc-r4>canvas', 'data-pairs') === '1');
    const hint = p.locator('.tc-dk[data-lesson=place]');
    await hint.getByText('ここに たてる を おそう', { exact: true }).waitFor();
    check('置く案内は語の途中で折らない', await hint.evaluate(card => {
      const words = card.querySelector(':scope > span'), range = document.createRange();
      return Array.from(words.textContent.matchAll(/\S+/g)).every(m => {
        range.setStart(words.firstChild, m.index);
        range.setEnd(words.firstChild, m.index + m[0].length);
        return range.getClientRects().length === 1;
      });
    }));
    await shot('02_pair');
    await grass(-25.5, 25.5);
    check('緑', await build.isEnabled()); await shot('03_green');
    await build.click(); await p.waitForSelector('.tc-machie');
    await shot('04_zero');
    check('5さいはかな', !small || !/[一-龥]/.test(await p.locator('.tc-machie').innerText()));
    for (let i = 1; i <= 10; i++) {
      await pick(0); await p.waitForSelector('.tc-machie');
      if (i === 5 || i === 10) { await p.waitForTimeout(850); await shot(i === 5 ? '05_half' : '06_built'); }
    }
    check('実行した説明だけ完了', await p.evaluate(() => {
      const s = Tochi.now.lessons;
      return s.dk_town && s.dk_pick && s.dk_place && s.dk_sign && s.dk_finish && !s.dk_move && !s.dk_road;
    }));
    check('10問で完成', (await read()).plots[16].n === 1);
    await pick(0); await grass(-25.5, 25.5); await pick(0);
    check('大きくする窓に看板と同じゲージ', await p.locator('.tc-machie .tc-nedan').count() === 1);
    await shot('07_upgrade'); await pick(1);
    await p.click('.tc-r4 header .tc-r5box');
    await p.waitForSelector('.tc-zpick');
    check('箱の材料は通常9種と冬4種', await p.locator('[data-zai]').count() === winter.length);
    await shot('r5_01_box');
    await p.click('[data-zai=kin]'); await pick(0);
    const ornaments = async (x, z) => {
      await grass(x, z);
      await p.locator('.tc-machie [data-i]').filter({ hasText: 'かざる' }).click();
      await p.waitForSelector('.tc-kazari');
    };
    await ornaments(-25.5, 25.5);
    await shot('r5_02_before');
    await p.locator('.tc-kazari [data-action=decor]').first().click();
    await shot('r5_03_blocks');
    await p.waitForSelector('.tc-r5fly', { state: 'detached' });
    await ornaments(-25.5, 25.5);
    await shot('r5_04_gold');
    await p.click('.tc-kazari [data-action=decor]');
    await p.waitForTimeout(1050);
    check('金と雪を両方付ける', (await read()).decorations[16].map(a => a.k).join() === 'kin,yukihana');
    await ornaments(-25.5, 25.5);
    await shot('r5_05_winter');
    await p.locator('.tc-kazari [data-action=remove]').first().click();
    check('外したのは金だけ', !(await read()).decorations[16][0] && (await read()).decorations[16][1].k === 'yukihana');
    await ornaments(0.5, -25.5);
    await shot('r5_06_short');
    await p.locator('.tc-kazari [data-action=want]').first().click();
    await pick(0);
    check('足りない材料を選んで3つの案内が完了', await p.evaluate(() => {
      const s = Tochi.now.lessons;
      return window.wanted === 'hoshi' && s.dk_want && s.dk_decor && s.dk_remove;
    }));
    await p.click('[data-kind=road]'); await p.locator('.tc-r4 section button').nth(2).click();
    await pick(0); await pick(0);
    check('道を自動拡大', Number((await p.getAttribute('.tc-r4>canvas', 'data-projection')).split(',')[2]) >= 30);
    await drag(1.5, 20.5, 4.5, 20.5);
    check('なぞった道と案内の完了', Object.keys((await read()).paths).length === 4 && await p.evaluate(() => Tochi.now.lessons.dk_road));
    await shot('08_road');
    await p.locator('.tc-r4 header button').first().click();
    await p.waitForTimeout(450);
    check('完了した町の説明は出ない', await p.locator('.tc-dk[data-lesson=town]').count() === 0);
    await p.evaluate(() => {
      const a = Tochi.now.walk(), f = TochiMachi.front(TochiMachi.LOTS[1]);
      a.player.put(f[0], 0.02, f[1] + 1); a.cam.snap(0);
    });
    await shot('r7_entrance');
    await p.click('.tc-act:not([hidden])'); await pick(0);
    await p.waitForSelector('.tc-koukan');
    check('なかよし2の交換3つ', await p.locator('.tc-koukan').count() === 3);
    await shot('09_trade'); await pick(0); await shot('09_confirm'); await pick(0); await shot('09_undo'); await pick(1);
    for (const mode of ['16', 'r5', '30']) {
      const decorated = mode === 'r5', n = decorated ? 30 : Number(mode);
      const kinds = decorated ? Object.keys(rule.decoration.patterns) : M.KIND.map(b => b.k);
      const d = { v: 1, b: {}, w: [], k2: 1, free: 30, rank: 3, fete: 3 };
      if (n === 16) M.LOTS.forEach(l => { d.b[l.i] = [M.KIND[l.i].k, 0]; });
      const t = M.make(d, 380, 2);
      if (n === 30) {
        for (let z = -38; z <= 29; z++) for (let x = -38; x <= 29; x++) for (let r = 0; r < 4; r++)
          if (t.place(kinds[t.count() % kinds.length], x, z, (r + 2) % 4)) break;
        for (const l of t.lots()) for (let j = 0; j < 2; j++) {
          t.upgrade(l.i); while (l.job) t.answer(l.i);
        }
        for (let z = -38; z <= 29; z++) for (let x = -38; x <= 29; x++) for (let r = 0; r < 4; r++) {
          const gift = t.medals().find(l => l.stored);
          if (!gift || t.move(gift.i, x, z, (r + 2) % 4)) break;
        }
        t.claim();
        for (let j = 0; j < 4; j++) { t.roadStart(); t.roadFinish(); }
        for (let z = -38; z < 38 && t.tiles(); z++) for (let x = -38; x < 38 && t.tiles(); x++) t.pave(x, z);
        if (decorated) {
          const buildings = t.lots().filter(l => !l.special);
          for (const l of buildings) {
            l.b[1] = 3;
            for (const slot of [0, 1]) t.decorate(l.i, slot, true, () => rule.decoration.cost[slot]);
          }
          check('30棟に60個の飾りと記念4棟', buildings.length === 30 && t.lots().length === 34 &&
            buildings.every(l => l.n === 3 && t.adorn(l).every(Boolean)));
          t.claim();
        } else check('30棟と記念4棟・星3つ', t.lots().length === 34 && t.d.stars === 3);
      } else t.claim();
      await enter(t.d, 380);
      if (n === 30 && !decorated) {
        await p.waitForSelector('.tc-matsuri');
        await shot('10_festival');
        await pick(0);
        await p.waitForSelector('.tc-matsuri', { state: 'detached' });
        check('お祭りの直後も門前で町をつくれる', await atGate());
      }
      if (n === 30) {
        await p.click('.tc-r4open');
        await p.waitForSelector('.tc-r4>canvas');
        check('上限の操作と建物の列', await p.locator('.tc-r4 section button').count() === 2 &&
          await p.locator('.tc-r4 footer button:disabled').count() === 17);
        await shot(decorated ? 'r5_08_full' : '10_limit');
        if (decorated) {
          for (let i=0; i<6; i++) {
            const scale = Number((await p.getAttribute('.tc-r4>canvas','data-projection')).split(',')[2]);
            if (9*scale*26/Math.hypot(20,6) >= 120) break;
            await p.locator('.tc-r4 header button').last().click();
          }
          const map = await p.locator('.tc-r4>canvas').boundingBox();
          const [x,z] = await mapPoint(0,0), [tx,tz] = await mapPoint(-24,-21);
          await p.mouse.move(map.x+map.width*0.25,map.y+map.height*0.3);
          await p.mouse.down();
          await p.mouse.move(map.x+map.width*0.25+x-tx,map.y+map.height*0.3+z-tz,{ steps: 8 });
          await p.mouse.up();
          await shot('r7_zoom');
        }
        if (!decorated) {
          await p.locator('.tc-r4 section button').last().click();
          await shot('10_store');
        }
        await p.locator('.tc-r4 header button').first().click();
      }
      await frames(decorated ? 'r5 30棟60飾り＋記念4棟' : n === 30 ? '30棟と記念4棟' : '16棟');
    }
    const gifts = rule.monuments.map(row => row[1]);
    for (const k of gifts) {
      const l = Object.values((await read()).places);
      check('記念の建物がすべて残る', l.length === 4);
      await p.evaluate(k => {
        const box = document.createElement('div');
        box.id = 'award';
        box.style.cssText = 'position:fixed;inset:0;z-index:1000;display:grid;place-content:center;justify-items:center;gap:8px;background:#e3f2ff;color:#34291d;text-align:center;font:bold 24px sans-serif';
        box.textContent = TochiMachi.SPECIAL[k].n.replace(/[一-龥]+《([^》]+)》/g, '$1');
        const pic = Tochi.now.shotThumb(k, 1, 0, 1);
        pic.style.width = 'min(80vw,65vh,480px)';
        box.appendChild(pic); document.body.appendChild(box);
      }, k);
      await shot('11_' + k);
      await p.evaluate(() => document.getElementById('award').remove());
    }
    await p.evaluate(patterns => {
      const box = document.createElement('section');
      box.id = 'ornaments';
      box.style.cssText = 'position:fixed;inset:0;z-index:1000;display:grid;grid-template-columns:repeat(3,auto);place-content:center;justify-items:center;gap:3px;background:#fff3d3;color:#563b1d;font:bold 17px sans-serif';
      for (const title of ['もとの すがた', 'いつもの', 'いつもの＋ふゆ']) {
        const b = document.createElement('b'); b.textContent = title; box.appendChild(b);
      }
      for (const [k, pair] of Object.entries(patterns)) {
        const [a, b] = pair.map(p => p[0]);
        for (const adorn of [null, [a, null], [a, b]]) {
          const pic = Tochi.now.shotThumb(k, 1, 0, 1, 0, adorn);
          pic.style.width = 'min(31vw,18vh)'; box.appendChild(pic);
        }
      }
      document.body.appendChild(box);
    }, rule.decoration.patterns);
    await shot('r5_07_gallery');
    await p.evaluate(() => document.getElementById('ornaments').remove());
    if (size !== '1080x810') return;
    for (let i = 0; i < M.KIND.length; i++) {
      const visible = await p.evaluate(i => {
        const k = TochiMachi.KIND[i], box = document.createElement('section');
        document.getElementById('gallery')?.remove(); box.id = 'gallery';
        box.style.cssText = 'position:fixed;inset:0;z-index:1000;display:grid;align-content:center;justify-content:center;gap:10px;background:#e3f2ff;color:#34291d;text-align:center;font:bold 22px sans-serif';
        box.textContent = k.n.replace(/《[^》]+》/g, '');
        document.body.appendChild(box);
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:center;gap:8px';
        box.appendChild(row);
        for (let n = 1; n <= 3; n++) {
          const pic = Tochi.now.shotThumb(k.k, n, 0, 1), item = document.createElement('div');
          item.textContent = 'レベル' + n;
          pic.style.cssText = 'display:block;margin:auto;width:min(29vw,300px);height:auto';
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
