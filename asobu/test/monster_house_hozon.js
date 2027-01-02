// PLAYWRIGHT=… node asobu/test/monster_house_hozon.js . [写真の出力先]
// 本物のブラウザの IndexedDB で、モンスターハウスの払いの保存が遅れる・失敗する時に、画面と記録が食い違わないかを見る（Astra3 の2回目の指摘）。
// あそぶページ（asobu/index.html）をそのまま開き、家→看板→広場→たてる を押す。記録は点検用に作った物で、実際の子の記録には触れない。
// 遅れは SLOW ミリ秒（初めは1500。本当の長さで見る時は SLOW=8400）。ONLY=名前 で1つだけ、SIZES=360x640 で大きさを変える。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const pw = require(process.env.PLAYWRIGHT || 'playwright');
const root = path.resolve(process.argv[2] || '.'), out = process.argv[3] && path.resolve(process.argv[3]), SLOW = +(process.env.SLOW || 1500);
const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.glb':'model/gltf-binary', '.woff2':'font/woff2' };
const wait = ms => new Promise(f => setTimeout(f, ms));
async function seed() {   // ページの中で動く：小2、ブロックの手元1,800個、仲間3体
  const g = async f => (await fetch('data/' + f)).json(), C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5);
  s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.pv = 2; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1', 'k013', 'k027'];
  C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.pack = { g: 2, st: {} }; s.seen.craft = s.seen.walk = s.seen.adv = 1;
  s.clear = 8; s.warp = { w1: 1, w2: 1 }; s.pos = [19, 37]; s.ended = true; s.told = s.gate = s.hero.won = 1;
  ['intro', 'cave', 'mate', 'dk_town', 'dk_hit', 'dk_gather', 'dk_mhVisit'].forEach(k => { s.seen[k] = 1; }); for (let i = 0; i < 20; i++) s.seen['n' + i] = 1;
  C.hako(s, 1770); s.live = { k: 'tochi' }; s.opt = Object.assign(s.opt || {}, { mute: true }); await GameSave.put(s);
}
async function child(browser, size, name, play) {
  const [width, height] = size.split('x').map(Number), errors = [];
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'no-preference' }), p = await ctx.newPage();
  p.setDefaultTimeout(90000); p.on('pageerror', e => errors.push(e.message));
  await ctx.route('**/*', async route => {
    const url = new URL(route.request().url()); let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
    if (url.hostname !== 'localhost' || !file.startsWith(root + path.sep)) return route.abort();
    if (/data\/kawatta\.js$/.test(file)) return route.fulfill({ body: '', contentType: 'text/javascript' });
    if (/(packs|jiji)\.json$/.test(file)) return route.fulfill({ body: '{"v":1,"packs":[],"l":[]}', contentType: 'application/json' });
    try { await route.fulfill({ body: await fs.promises.readFile(file), contentType: mime[path.extname(file)] || 'application/octet-stream' }); } catch (e) { await route.fulfill({ status: 404 }); }
  });
  // 保存の邪魔をする所は、いちばん下の GameSave.put だけ。mode：ok／late＝記録には入るが、返事が SLOW ミリ秒より遅れる（見終わって GO を呼ぶまで）／hang＝返事が来るまで待たせる／ng＝書かずに失敗
  await p.addInitScript(() => {
    window.MODE = 'ok'; window.PUTS = 0;
    document.addEventListener('DOMContentLoaded', () => {
      if (window.Story) Story.min = 0;
      const real = GameSave.put;
      GameSave.put = async function (v) {
        window.PUTS++;
        const mode = window.MODES && window.MODES.length ? window.MODES.shift() : window.MODE;
        if (mode === 'ng') throw new Error('点検：書けない');
        if (mode === 'hang') await new Promise(f => { window.GO = f; });
        const r = await real.call(GameSave, v);
        if (mode === 'late') await Promise.all([new Promise(f => setTimeout(f, window.SLOW)), new Promise(f => { window.GO = f; })]);
        return r;
      };
      const make = GameCore.make; GameCore.make = function () { const C = make.apply(this, arguments); C.askIn = () => false; C.hdAsk = () => null; return C; };
    });
  });
  const load = async () => { await p.goto('http://localhost/asobu/'); await p.waitForSelector('#go', { state: 'attached' }); await p.evaluate(n => { window.SLOW = n; }, SLOW); };
  const disk = () => p.evaluate(async () => { const s = await GameSave.load(); return s.tochi && s.tochi.mh || null; });
  const on = k => p.evaluate(k => document.querySelector(k).click(), k);
  const state = () => p.evaluate(() => { const e = document.querySelector('.tc-mh'); return e && { state: e.dataset.state, n: e.querySelector('.tc-mh-stock strong').textContent, text: e.innerText.replace(/\s+/g, ' '), pay: !e.querySelector('.tc-mh-pay').hidden }; });
  const plaza = async () => {
    await p.waitForFunction(() => window.Tochi && Tochi.now && Tochi.now.walk && Tochi.now.walk() && !document.querySelector('.tc-load'));
    await p.evaluate(async () => { for (let i = 0; i < 12; i++) { const b = document.querySelector('.tc-ov .go,.tc-ov .row button'); if (b) b.click(); await new Promise(f => setTimeout(f, 150)); } const q = TochiMachi.SIGN; Tochi.now.walk().player.put(q[0] + 1.5, 0.02, q[1] + 1.8); });
    await p.waitForFunction(() => { const b = document.querySelector('.tc-act'); return b && !b.hidden && /モンスターハウス/.test(b.textContent); });
    await on('.tc-act'); await p.waitForSelector('.tc-mh');
  };
  const home = async () => { await load(); await on('#go'); await plaza(); };
  const press = async () => { await on('[data-mh=build]'); await p.waitForFunction(() => !document.querySelector('[data-mh=yes]').disabled); await on('[data-mh=yes]'); };
  const until = k => p.waitForFunction(k => { const e = document.querySelector('.tc-mh'); return e && e.dataset.state === k; }, k, { timeout: SLOW + 20000 });
  const mode = (m, list) => p.evaluate(([m, list]) => { window.MODE = m; window.MODES = list; }, [m, list]);
  const shot = async n => { if (out) await p.screenshot({ path: path.join(out, size + '_' + n + '.png') }); };
  try {
    await load(); await p.evaluate(seed); await home();
    assert.deepEqual([(await state()).state, (await state()).n, await disk()], ['ready', '1800', null]);
    await clear({ p }); await play({ p, home, plaza, press, until, mode, disk, state, on, shot, load });
    assert.deepEqual(errors, []); console.log('ok', size, name);
  } catch (e) { process.exitCode = 1; await shot('NG_' + name); console.log('NG', size, name, String(e.message).split('\n').slice(0, 12).join(' ').slice(0, 400), JSON.stringify(await state().catch(() => null)).slice(0, 300), '記録', JSON.stringify(await disk().catch(() => '？'))); }
  await ctx.close();
}
// 上に並ぶ物が、いつも出ている「ホーム」・赤い帯・たがいに重ならない（ここは土地だけのページの写真には写らない）
async function clear(x) {
  assert.deepEqual(await x.p.evaluate(() => {
    const l = ['#end', '#warn', '[data-mh=back]', '.tc-mh header b', '[data-mh=day]', '.tc-mh-stock', '[data-mh=inside]'].map(q => document.querySelector(q)).filter(e => e && e.getClientRects().length).map(e => [e.textContent.trim(), e.getBoundingClientRect()]), bad = [];
    l.forEach(([n, a], i) => { if (a.left < 0 || a.right > innerWidth) bad.push('画面外 ' + n); l.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) bad.push(n + ' と ' + m); }); });
    // 赤い帯の字とボタンが、帯の中に収まっている
    const w = document.getElementById('warn'), t = w && document.createTreeWalker(w, NodeFilter.SHOW_TEXT);
    while (w && t.nextNode()) { const r = document.createRange(), b = w.getBoundingClientRect(); r.selectNodeContents(t.currentNode); for (const q of r.getClientRects()) if (q.width && (q.top < b.top || q.bottom > b.bottom || q.left < b.left || q.right > b.right)) bad.push('帯の字が切れる ' + t.currentNode.textContent); }
    return l.length < 5 ? ['見つからない'] : bad;
  }), [], '上の重なり');
}
// 分からない間：減った・減っていないを言わず、払い直せず、町へは戻れる
async function unsure(x) {
  await x.until('wait'); const a = await x.state();
  assert.ok(!/へって|もういちど|たてられる/.test(a.text) && !a.pay && a.n === '…', '分からない間に決めつけない ' + a.text);
  assert.ok(await x.p.evaluate(() => document.querySelector('[data-mh=build]').getClientRects().length === 0 && document.querySelector('[data-mh=gather]').getClientRects().length === 0), '払い直せない');
  await clear(x);
}
const built = async x => { await x.p.evaluate(() => { if (window.GO) GO(); }); await x.until('grow'); assert.deepEqual(await x.disk().then(h => h.use), 1500); await x.on('[data-mh=skip]'); assert.deepEqual([(await x.state()).state, (await x.state()).n], ['done', '300']); await clear(x); };
const cases = {
  'ふつう': async x => { await x.press(); await built(x); await x.shot('17_本編_完成'); },
  '遅れて成功': async x => { await x.mode('late'); await x.press(); await unsure(x); await x.shot('15_まっている'); await built(x); },
  '遅れて、その後の保存も失敗': async x => { await x.mode('ng', ['late']); await x.press(); await unsure(x); await built(x); await x.mode('ng'); await x.home(); assert.equal((await x.state()).state, 'done'); assert.equal((await x.state()).n, '300'); },
  '失敗してから成功': async x => { await x.mode('ng'); await x.press(); await unsure(x); assert.equal(await x.disk(), null); await wait(700); await x.shot('16_まっている_赤い帯'); await x.mode('ok'); await built(x); },
  'ずっと失敗して、開き直す': async x => { await x.mode('ng'); await x.press(); await unsure(x); await x.home(); const a = await x.state(); assert.deepEqual([a.state, a.n, await x.disk()], ['ready', '1800', null]); await x.press(); await built(x); },
  '待つ間に町へ戻って、また来る': async x => {
    await x.mode('hang'); await x.press(); await unsure(x); await x.on('[data-mh=back]'); await x.p.waitForFunction(() => !document.querySelector('.tc-mh')); await x.plaza(); await unsure(x);
    await x.mode('ok'); await built(x);
  },
  '待つ間に開き直す': async x => { await x.mode('late'); await x.press(); await unsure(x); const h = await x.disk(); await x.home(); const a = await x.state(); assert.deepEqual([a.state, a.n], h ? ['done', '300'] : ['ready', '1800']); },
  '待つ間の連打': async x => {
    await x.mode('late'); await x.press(); for (let i = 0; i < 12; i++) { await x.p.evaluate(() => ['yes', 'build', 'gather', 'no'].forEach(k => document.querySelector('[data-mh=' + k + ']').click())); await wait(60); }
    await unsure(x); await built(x); assert.equal((await x.disk()).use, 1500);
  }
};
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const size of (process.env.SIZES || '1080x810').split(',')) {
      const list = Object.entries(cases).filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n));
      await Promise.all([0, 1].map(async k => { for (let i = k; i < list.length; i += 2) await child(b, size, ...list[i]); }));
    }
  } finally { await b.close(); }
  console.log(process.exitCode ? 'NG' : 'OK');
})().catch(e => { console.error(e); process.exitCode = 1; });
