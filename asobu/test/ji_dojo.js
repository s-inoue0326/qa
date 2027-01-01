// node asobu/test/ji_dojo.js .  （JI_PHOTOS=1 なら写真も標準出力へ。保存はしない）
// ブラウザの通信はすべて横取りし、手元のファイルだけで返す。サーバーは立てない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const base = path.resolve(process.argv[2] || '.', 'asobu');
const Kanji = require(path.join(base, 'js/kanji.js'));
const chars = Kanji.kana(require(path.join(base, 'data/kana.json'))).ch;
const hyou = require(path.join(base, 'dojo/ji_hira.json')), set = Object.assign({}, hyou, hyou.rows[0]);
const letters = 'あいうえお';
const sizes = [[810,1010], [1080,810], [390,844], [667,375]].filter(z => !process.env.SIZES || process.env.SIZES.split(',').includes(z.join('x')));   // SIZES=667x375 のように絞れる
const origin = 'http://dojo.test';
const types = {'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.webp':'image/webp'};
const outside = [];
// 同じ絵や字の表を画面ごとに F ドライブから読み直さない。
const files = new Map();
async function localFile(file) {
  if (!files.has(file)) files.set(file, fs.promises.readFile(file));
  return files.get(file);
}

function observe() {
  // 音声と動作中の時計を、画面を閉じた直後に調べる。
  const activity = window.activity = {spoken:[], speaking:false, timers:new Set(), frames:new Set()};
  Object.defineProperty(window, 'speechSynthesis', {value:{
    speak(u) {
      if (activity.fail) throw Error('声なし');
      activity.speaking = true;
      activity.spoken.push(u.text);
    },
    cancel() { activity.speaking = false; }
  }});
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  for (const [start, stop, list] of [
    ['setTimeout','clearTimeout',activity.timers],
    ['setInterval','clearInterval',activity.timers],
    ['requestAnimationFrame','cancelAnimationFrame',activity.frames]
  ]) {
    const schedule = window[start].bind(window), cancel = window[stop].bind(window);
    window[start] = (fn, ...args) => {
      const id = schedule((...params) => {
        if (start !== 'setInterval') list.delete(id);
        fn(...params);
      }, ...args);
      list.add(id);
      return id;
    };
    window[stop] = id => { list.delete(id); cancel(id); };
  }
}

function layout() {
  const faults = [], rects = [];
  for (const el of document.querySelectorAll('button,.jid-paper')) {
    const r = el.getBoundingClientRect(), name = el.className || el.id;
    if (r.left < -.1 || r.top < -.1 || r.right > innerWidth + .1 || r.bottom > innerHeight + .1 ||
        r.height < 56 || r.width < 1) faults.push([name, r.toJSON()]);
    if (el.matches('.jid-paper') && Math.abs(r.width - r.height) > 1) faults.push('正方形でない');
    for (const [other,b] of rects) {
      if (Math.min(r.right,b.right) > Math.max(r.left,b.left) + .1 &&
          Math.min(r.bottom,b.bottom) > Math.max(r.top,b.top) + .1) faults.push(name + ' と ' + other);
    }
    rects.push([name,r]);
  }
  return faults;
}

async function one(browser, width, height) {
  const tag = width + 'x' + height;
  const ctx = await browser.newContext({viewport:{width,height}, hasTouch:true, offline:true, serviceWorkers:'block'});
  const errors = [];
  let broken = false, failedImages = 0;
  await ctx.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      outside.push(url.href);
      return route.abort();
    }
    const file = path.resolve(base, '.' + url.pathname);
    if (broken && file.endsWith('.webp')) {
      failedImages++;
      return route.abort();
    }
    const body = file.startsWith(base + path.sep) && await localFile(file).catch(() => null);
    if (!body) {
      errors.push('読み込めない ' + url.pathname);
      return route.abort();
    }
    return route.fulfill({body, contentType:types[path.extname(file)]});
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(observe);
  const loc = q => p.locator(q);
  const click = q => loc(q).click();
  const tile = s => '.jid-tile[data-index="' + letters.indexOf(s) + '"]';
  const level = async (s, n) => assert.equal(await loc(tile(s)).getAttribute('data-level'), String(n), s + ' の印');
  async function check(step, timeout) {
    await loc('.jid-root[data-step="' + step + '"]').waitFor({timeout});
    assert.deepEqual(await p.evaluate(layout), [], step + ' ボタンとます');
  }
  async function photo() {
    if (!process.env.JI_PHOTOS) return;
    const data = await p.screenshot({type:'jpeg', quality:78});
    console.log('PHOTO ' + tag + ' ' + data.toString('base64'));
  }
  async function start(query = '') {
    await p.goto(origin + '/dojo/ji.html' + query, {timeout:30000});
    await check('home', 30000);
    assert.equal(await loc('.jid-tile').count(), 5);
  }
  async function blank(s, step = 'try') {
    await check(step);
    assert.ok(!(await loc('body').innerText()).includes(s), '答えが見えている ' + s);
    assert.equal(await loc('svg path,svg circle,svg text,svg image,svg use').count(), 0, 'まっさらなます');
    const hint = set.list.find(x => x.s === s).kotoba[0];
    assert.ok((await loc('.jid-voice').innerText()).includes(hint.e), hint.e);
    if (!broken) assert.equal(await p.evaluate(() => activity.spoken.at(-1)), hint.w + 'の ' + s);
  }
  // 札は iPad と同じく中央をタップする。指の絵ではなく札の枠と実際の押し先を調べる。
  async function tapTile(s) {
    const button = loc(tile(s));
    await button.waitFor({state:'visible'});
    const read = () => button.evaluate(el => {
      const {left,top,width,height} = el.getBoundingClientRect();
      const x = left + width / 2, y = top + height / 2;
      if (el.matches(':disabled') || document.elementFromPoint(x,y)?.closest('button') !== el)
        return null;
      return {x,y,width,height};
    });
    // 描画フレームの通知に依存せず、間を置いて同じ範囲を押せることを確かめる。
    const end = Date.now() + 8000;
    let last = await read();
    while (Date.now() < end) {
      await new Promise(resolve => setTimeout(resolve, 50));
      const now = await read();
      if (now && last && now.x === last.x && now.y === last.y &&
          now.width === last.width && now.height === last.height)
        return p.touchscreen.tap(now.x, now.y);
      last = now;
    }
    throw Error(s + ' の札の位置が安定しないか、中央を押せない');
  }
  async function pick(s) {
    await tapTile(s);
    await blank(s);
  }
  // 実際のますの位置と大きさから、ポインターを動かす。
  async function draw(lines) {
    const r = await loc('.jid-pad').boundingBox();
    for (const l of lines) {
      for (let i = 0; i < l.length; i++) {
        const [x,y] = l[i];
        await p.mouse.move(r.x + x * r.width / 109, r.y + y * r.height / 109);
        if (!i) await p.mouse.down();
      }
      await p.mouse.up();
    }
  }
  async function send(lines) {
    await draw(lines);
    await click('.jid-submit');
  }
  const miss = () => send([[[12,18],[85,90],[92,12],[10,94]]]);
  async function stop() {
    await p.evaluate(() => JiDojo.close());   // 「ホーム」と同じ閉じ方。途中の段が残る
    await loc('#jid-open').waitFor();
    assert.deepEqual(await p.evaluate(layout), []);
    assert.deepEqual(await p.evaluate(() => [activity.speaking, activity.timers.size,
      activity.frames.size, document.querySelectorAll('.jid-root').length]), [false,0,0,0], '閉じたあと');
  }

  try {
    await start();
    await level('あ',0);
    await pick('あ');
    await draw([chars['あ'].s[0]]);
    await stop();
    await click('#jid-open');
    await check('try');
    assert.equal(await loc('.jid-ink path').count(), 1);
    await click('.jid-erase');
    await blank('あ');
    await send(chars['あ'].s.slice().reverse().map(l => l.slice().reverse()));
    await check('home');
    await level('あ',1);
    assert.match(await loc('.jid-purse').innerText(), /3.*5/);
    await pick('あ');
    await send(chars['あ'].s);
    await check('home');
    await level('あ',1);
    assert.match(await loc('.jid-purse').innerText(), /3.*5/);

    await pick('い');
    await miss();
    await check('model');
    await stop();
    await click('#jid-open');
    await check('model');
    await check('trace');
    if (width === 810) await photo();
    const lines = chars['い'].s;
    await draw([lines[0].slice().reverse()]);
    assert.equal(await loc('.jid-ink path').count(), 0, 'なぞりだけ向きを見る');
    await send(lines);
    assert.match(await loc('.jid-note').innerText(), /れんしゅう できた.*1/);
    await stop();
    await click('#jid-open');
    await check('dots');
    assert.ok(await loc('.jid-dots circle').count());
    assert.equal(await loc('svg path').count(), 0);
    if (width === 667) await photo();
    await send(lines);
    await blank('い','free');
    await miss();
    await blank('い','free');
    await miss();
    await check('dots');
    await miss();
    await miss();
    await check('trace');
    await send(lines);
    await check('dots');
    await send(lines);
    await blank('い','free');
    await send(lines);
    await check('home');
    await level('い',1);
    assert.match(await loc('.jid-purse').innerText(), /6.*10/);
    if (width === 1080) await photo();

    await pick('お');
    if (width === 390) await photo();
    await click('.jid-help');
    await check('model');
    await stop();

    // 別の呼び出し元でも、練習だけの時点では初回の印が付かない。
    await p.evaluate(() => {
      window.saved = {};
      window.done = JiDojo.play({box:document.querySelector('main'), still:true, day:1,
        rec:{}, onRec:r => { window.saved = structuredClone(r); }});
    });
    await check('home');
    await tapTile('う');
    await click('.jid-help');
    await check('trace');
    await send(chars['う'].s);
    await check('dots');
    assert.equal(await p.evaluate(() => !!saved.letters['う'].first), false);
    await send(chars['う'].s);
    await check('free');
    assert.equal(await p.evaluate(() => !!saved.letters['う'].first), false);
    const rec = await p.evaluate(() => { JiDojo.close(); return window.done; });
    assert.equal(rec.coin, 1);
    assert.equal(rec.xp, 0);

    // 一覧の言葉の中に、まだの字が見えない（「あぎょう」の あ、「どうじょう」の う、「あと○こ」の あ）
    await start();
    assert.ok(!/[あいうえお]/.test((await loc('.jid-home h1').innerText()) + await loc('.jid-scene').innerText()), '一覧に答え');
    // 書けない字から「もどる」で一覧へ。入り直さなくても、ほかの字を選べる
    await pick('あ');
    await click('.jid-back');
    await check('home');
    assert.equal(await loc(tile('い') + ' .jid-point').count(), 1, '指は ほかの字をさす');
    // 手のひらを置いたままでも、もう1本の指で書ける
    await pick('い');
    const touch = (type, id, x, y, first) => p.evaluate(([type,id,x,y,first]) => {
      const e = document.querySelector('.jid-pad'), r = e.getBoundingClientRect();
      e.dispatchEvent(new PointerEvent(type, {pointerId:id, pointerType:'touch', isPrimary:first, button:0, bubbles:true, cancelable:true,
        clientX:r.left + x * r.width / 109, clientY:r.top + y * r.height / 109}));
    }, [type,id,x,y,first]);
    await touch('pointerdown', 51, 100, 100, true);
    for (const l of chars['い'].s) {
      await touch('pointerdown', 52, ...l[0], false);
      for (const q of l) await touch('pointermove', 52, ...q, false);
      await touch('pointerup', 52, ...l.at(-1), false);
    }
    assert.equal(await loc('.jid-ink path:visible').count(), chars['い'].s.length, '手のひらの線は残らない');
    // 書いている途中で向きが変わったら、その1画だけ捨てる
    await touch('pointerdown', 53, 20, 20, true);
    await touch('pointermove', 53, 60, 60, true);
    await p.evaluate(() => window.dispatchEvent(new Event('resize')));
    await touch('pointermove', 53, 90, 20, true);
    assert.equal(await loc('.jid-ink path').count(), chars['い'].s.length, '途中の1画だけ捨てる');
    await click('.jid-submit');
    await check('home');
    await level('い',1);
    // 止めている間は、お手本が進まない
    await pick('う');
    await click('.jid-help');
    await check('model');
    await p.evaluate(() => JiDojo.pause('x', true));
    await p.waitForTimeout(600);
    const dash = () => p.evaluate(() => [...document.querySelectorAll('.jid-model path')].map(x => x.style.strokeDashoffset + x.style.visibility).join());
    const d0 = await dash();
    await p.waitForTimeout(2500);
    assert.equal(await dash(), d0, '止めている間は動かない');
    await p.evaluate(() => JiDojo.pause('x', false));
    await check('trace');
    // 開いたまま朝になっても、同じ朝の2回では金色にならない
    await stop();
    await p.evaluate(() => { window.D = 1; JiDojo.play({box:document.querySelector('main'), still:true, day:() => window.D, rec:{}}); });
    await check('home');
    await p.evaluate(() => { window.D = 2; });
    for (const n of [1, 1]) {
      await tapTile('え');
      await check('try');
      await send(chars['え'].s);
      await check('home');
      await level('え', n);
    }

    await start('?ok=あい');
    await level('あ',1);
    await level('い',1);
    await level('う',0);
    await start('?d=2');
    await pick('あ');
    await send(chars['あ'].s);
    await check('home');
    await level('あ',2);

    await start('?d=2&ok=' + letters);
    for (const s of letters) {
      await level(s,1);
      await pick(s);
      await send(chars[s].s);
      await check('home');
      await level(s,2);
    }
    assert.match(await loc('.jid-scroll').innerText(), /あぎょうの わざ/);
    assert.equal(await loc('.jid-prize').count(), 5);
    broken = true;
    await start();
    await p.evaluate(() => { activity.fail = true; });
    await pick('え');
    await click('.jid-voice');
    await send(chars['え'].s);
    await check('home');
    await level('え',1);
    assert.ok(failedImages > 0);
    assert.deepEqual(errors, []);
    console.log(tag, 'OK');
  } catch (e) {
    console.error(tag, 'NG', e.stack, errors);
    process.exitCode = 1;
  } finally {
    await ctx.close();
  }
}

// Chromium を起動できない環境でも、jsdom が手元にあれば描画以外を点検する。
// 実画面を見られないので、ここが通っても全体の終了コードは失敗のままにする。
async function checkWithoutBrowser() {
  const {JSDOM} = require('jsdom');
  const read = file => fs.readFileSync(path.join(base, file), 'utf8');
  const {window:w} = new JSDOM(read('dojo/ji.html'), {
    url:origin + '/dojo/ji.html', runScripts:'outside-only', pretendToBeVisual:true
  });
  const $ = q => w.document.querySelector(q);
  const step = name => assert.equal($('.jid-root')?.dataset.step, name);
  const wait = async name => {
    for (let i = 0; i < 100 && $('.jid-root')?.dataset.step !== name; i++)
      await new Promise(resolve => setTimeout(resolve, 20));
    step(name);
  };
  w.fetch = async file => {
    assert.equal(file, '../data/kana.json');
    return {ok:true, json:() => JSON.parse(read('data/kana.json'))};
  };
  w.eval(read('js/kanji.js'));
  w.eval(read('dojo/ji.js'));
  const rec = {}, box = $('main'), say = text => { say.last = text; };
  say.cancel = () => { say.last = null; };
  const open = day => w.JiDojo.play({box, day, set, rec, still:true, say});
  function pick(s) {
    step('home');
    $('[data-index="' + letters.indexOf(s) + '"]').click();
    step('try');
    assert.ok(!box.textContent.includes(s) && !$('svg path,svg circle'));
    assert.equal(say.last, set.list.find(x => x.s === s).kotoba[0].w + 'の ' + s);
  }
  function send(lines) {
    const pad = $('.jid-pad');
    pad.getBoundingClientRect = () => ({left:0,top:0,width:109,height:109});
    pad.setPointerCapture = () => {};
    for (const line of lines) {
      line.forEach(([x,y],i) => {
        const type = !i ? 'pointerdown' : i === line.length - 1 ? 'pointerup' : 'pointermove';
        const e = new w.MouseEvent(type,{clientX:x,clientY:y});
        Object.assign(e, {isPrimary:true,pointerId:1});
        pad.dispatchEvent(e);
      });
    }
    assert.equal($('.jid-submit').disabled, false);
    $('.jid-submit').click();
  }
  try {
    const first = open(1);
    await wait('home');
    const bad = [[[12,18],[85,90],[92,12],[10,94]]];
    pick('い');
    send(bad);
    step('model');
    $('.jid-quit').click();
    await first;
    assert.equal(say.last, null);
    const again = open(1);
    await wait('trace');
    send(chars['い'].s);
    await wait('dots');
    send(chars['い'].s);
    await wait('free');
    assert.equal(rec.letters['い'].first, undefined);
    assert.equal(rec.coin, 1);
    send(bad);
    send(bad);
    step('dots');
    send(bad);
    send(bad);
    step('trace');
    send(chars['い'].s);
    await wait('dots');
    send(chars['い'].s);
    await wait('free');
    send(chars['い'].s);
    step('home');
    assert.equal(rec.letters['い'].first, '1');
    for (const s of letters) {
      pick(s);
      send(chars[s].s.slice().reverse().map(l => l.slice().reverse()));
      step('home');
      assert.ok(rec.letters[s].first && !rec.letters[s].clear);
    }
    assert.equal(rec.xp, 25);
    w.JiDojo.close();
    await again;
    const next = open(2);
    await wait('home');
    for (const s of letters) {
      pick(s);
      send(chars[s].s);
      assert.ok(rec.letters[s].clear);
    }
    assert.match($('.jid-scroll').textContent, /あぎょうの わざ/);
    w.JiDojo.close();
    await next;
    console.log('jsdom で5字の判定・助け・再開・別日クリア・巻物 OK（実画面は未点検）');
  } finally {
    w.close();
  }
}

(async () => {
  assert.equal(set.list.map(x => x.s).join(''), letters);
  let browser;
  try {
    const args = process.env.JI_SINGLE ? ['--single-process','--no-zygote'] : [];
    browser = await chromium.launch({executablePath:process.env.CHROME || undefined, args});
  } catch (e) {
    console.error('Chromium 起動失敗', e.message.split('\n').filter(l => /FATAL/.test(l))[0] || e.message);
    process.exitCode = 1;
    if (process.env.JI_DOM) await checkWithoutBrowser();
    return;
  }
  try {
    // 読み込みと描画が競合しないよう、前の画面を閉じてから次を開く。
    for (const [w,h] of sizes) await one(browser,w,h);
  } finally {
    await browser.close();
    if (outside.length) {
      console.error('外部への要求を遮断', outside);
      process.exitCode = 1;
    } else console.log('外部への要求なし');
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
