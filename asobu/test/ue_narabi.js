// PLAYWRIGHT=… node asobu/test/ue_narabi.js . [写真の出力先]
// 本物のブラウザで あそぶページをそのまま開き、町・家・町をつくる・広場の画面で、ボタンが ほかの物（ホーム・太陽神・ほかのボタン・案内）に かくれていないかを見る。
// 記録は点検用に作った物で、実際の子の記録には触れない。SIZES=360x640,1080x810 で大きさ、SMALL=1 で5歳、BAD=1 で赤い帯が出た時。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const pw = require(process.env.PLAYWRIGHT || 'playwright');
const root = path.resolve(process.argv[2] || '.'), out = process.argv[3] && path.resolve(process.argv[3]);
const mime = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.glb':'model/gltf-binary', '.woff2':'font/woff2' };
const wait = ms => new Promise(f => setTimeout(f, ms));
async function seed(small) {   // ページの中で動く：小2（small なら5歳）、ブロックの手元1,800個、仲間3体
  const g = async f => (await fetch('data/' + f)).json(), C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5);
  s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.pv = 2; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1', 'k013', 'k027'];
  C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.pack = { g: 2, st: {} }; if (small) C.osusume(s, 'y5', false, Chiisai);
  s.seen.craft = s.seen.walk = s.seen.adv = 1; s.clear = 8; s.warp = { w1: 1, w2: 1 }; s.pos = [19, 37]; s.ended = true; s.told = s.gate = s.hero.won = 1;
  ['intro', 'cave', 'mate', 'dk_town', 'dk_hit', 'dk_gather', 'dk_mhVisit'].forEach(k => { s.seen[k] = 1; }); for (let i = 0; i < 20; i++) s.seen['n' + i] = 1;
  C.hako(s, 1770); s.live = { k: 'tochi' }; s.opt = Object.assign(s.opt || {}, { mute: true }); await GameSave.put(s);
}
// 11×11 の点で、ボタンの何%が ほかの物の下・画面の外かを数える
function hidden() {
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.1;
  const ov = document.querySelector('.tc-ov') || document.querySelector('.tc-mh') || document.querySelector('.tc-r4'), bad = [];
  const name = e => (e.textContent.replace(/\s+/g, '').slice(0, 10) || e.getAttribute('aria-label') || '') + '.' + e.className, here = e => !ov || ov.contains(e) || e.id === 'end' || e.id === 'warn' || e.closest('.tc-dk');
  const all = [...document.querySelectorAll('button,#warn,.ygi,.ar-a,.ar-j,.tc-dk,.tc-r4area,.tc-ttl,.tc-buro:not([hidden])')].filter(e => vis(e) && here(e));
  all.filter(e => e.matches('button,.ygi,.ar-a,.ar-j,.tc-r4area') && !e.closest('.tc-pal,footer,#warn')).forEach(e => {
    const r = e.getBoundingClientRect(), by = new Set(); let n = 0;
    for (let a = 1; a < 12; a++) for (let b = 1; b < 12; b++) {
      const x = r.left + r.width * a / 12, y = r.top + r.height * b / 12;
      if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) { if (!e.closest('.tc-ov')) { n++; by.add('画面の外'); } continue; }   // 問いの箱は、中を送って見られる
      const q = all.find(o => { if (o === e || e.contains(o) || o.contains(e) || o.matches('.tc-ttl') && e.closest('.tc-dk')) return false;   /* 案内は 題より上に出る */ const z = o.getBoundingClientRect(); return x > z.left && x < z.right && y > z.top && y < z.bottom; });
      if (q) { n++; by.add(name(q)); }
    }
    if (n > 9) bad.push(name(e) + ' ' + Math.round(n * 100 / 121) + '% ← ' + [...by].join('、'));
  });
  return bad;
}
async function child(browser, size) {
  const [width, height] = size.split('x').map(Number), errors = [], ng = [];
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
  await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    if (window.Story) Story.min = 0;
    const real = GameSave.put; GameSave.put = async v => { if (window.NG) throw new Error('点検：書けない'); return real.call(GameSave, v); };
    const make = GameCore.make; GameCore.make = function () { const C = make.apply(this, arguments); C.askIn = () => false; C.hdAsk = () => null; return C; };
  }));
  const load = async () => { await p.goto('http://localhost/asobu/'); await p.waitForSelector('#go', { state: 'attached' }); };
  const tap = async (q, n) => { await p.evaluate(([q, n]) => { const l = [...document.querySelectorAll(q)].filter(e => e.getClientRects().length), b = l[n < 0 ? l.length - 1 : n || 0]; if (b) b.click(); }, [q, n]); await wait(500); };
  const shut = () => p.evaluate(async () => { for (let i = 0; i < 12; i++) { const b = [...document.querySelectorAll('.tc-ov button')].pop(); if (!b) break; b.click(); await new Promise(f => setTimeout(f, 200)); } });
  const go = (x, z) => p.evaluate(([x, z]) => Tochi.now.walk().player.put(x, 0.02, z), [x, z]);
  const look = async (n, must) => {
    await wait(700); await p.waitForFunction(() => !document.querySelector('.tc-msg.on'), null, { timeout: 8000 }).catch(() => 0);   // 少しの間だけ出る字の帯は、消えてから
    if (out) await p.screenshot({ path: path.join(out, size + '_' + n + '.png') });
    if (!await p.evaluate(q => !!document.querySelector(q) && document.querySelector(q).getClientRects().length > 0, must)) ng.push(n + '：画面が開いていない');
    (await p.evaluate(hidden)).forEach(t => ng.push(n + '：' + t));
  };
  try {
    await load(); await p.evaluate(seed, !!process.env.SMALL); await load(); await tap('#go');
    await p.waitForFunction(() => window.Tochi && Tochi.now && Tochi.now.walk && Tochi.now.walk() && !document.querySelector('.tc-load')); await shut();
    if (process.env.BAD) await p.evaluate(() => { window.NG = 1; });
    const at = await p.evaluate(() => TochiMachi.SIGN);
    await go(at[0] + 1.5, at[1] + 1.8); await wait(900); await look('1_町を歩く', '.tc-r4open:not([hidden])');
    await tap('.tc-r4open'); await wait(900); await look('2_町をつくる', '.tc-r4 header'); await tap('.tc-r4 footer button', 2); await look('3_建物を選ぶ', '.tc-r4 header');
    await tap('.tc-r4 header button', 1); await look('4_箱えらび', '.tc-ov'); await shut(); await tap('.tc-r4 header button'); await wait(500);
    await tap('[data-x=map]'); await look('5_地図', '.tc-ov'); await shut();
    await go(0.5, 11); await wait(1200); await look('6_家の前を歩く', '.tc.walk:not(.town)');
    await tap('[data-x=walk]'); await wait(1200); await shut(); await look('7_家を建てる', '.tc:not(.walk) .tc-tool');
    await tap('[data-t=many]'); await look('8_まとめて', '.tc-mt'); await tap('[data-t=put]'); await tap('[data-x=walk]'); await wait(1500); await shut();
    await go(at[0] + 1.5, at[1] + 1.8); await p.waitForFunction(() => { const b = document.querySelector('.tc-act'); return b && !b.hidden && /モンスターハウス/.test(b.textContent); });
    await tap('.tc-act'); await p.waitForSelector('.tc-mh'); await wait(1500); await look('9_広場', '.tc-mh');
    ng.push(...errors);
  } catch (e) { if (out) await p.screenshot({ path: path.join(out, size + '_NG.png') }); ng.push('止まった ' + String(e.message).split('\n')[0]); }
  if (ng.length) process.exitCode = 1;
  console.log(ng.length ? 'NG' : 'ok', size, ng.join('\n   '));
  await ctx.close();
}
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try { for (const size of (process.env.SIZES || '360x640,1080x810').split(',')) await child(b, size); } finally { await b.close(); }
  console.log(process.exitCode ? 'NG' : 'OK');
})().catch(e => { console.error(e); process.exitCode = 1; });
