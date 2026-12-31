// どの子も同じゲームか。3〜6さい には、字を読む・打つ・書く問題が、紙からも 1問も出ないか（本人 12-27・12-29）。小3・小2 は紙の問題が、同じ冒険の戦いで出るか
//   PLAYWRIGHT=playwright NODE_PATH=$(npm root -g) node asobu/test/onaji.js . [写真の置き場]
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), N = D.slice(2).replace(/-/g, '');
const PK = g => ({ id: 't' + N + '0000a' + g, d: D, g, t: '漢字', q: [['「山《やま》に のぼる」の「山」の よみは？', 'やま', 'かわ', 'そら', 'x'], ['「川で およぐ」の「川」の よみは？', 'かわ', 'やま', 'そら', 'x']].concat([11, 12, 13].map(i => [i + ' ＋ 4 は？', String(i + 4), String(i + 3), String(i + 14), 'たす。'])) });
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  // key＝おすすめの設定、set＝記録に足す物、job＝撮った紙の様子
  const part = async (n, key, set, packs, job, f) => {
    const cx = await br.newContext({ viewport: { width: 810, height: 1010 }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await require('./chizu.js')(await cx.newPage()); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    await p.addInitScript(ids => {
      try { if (!localStorage.getItem('densetsu')) localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {}
      // 別の画面・読む問題・打つボタン・書く画面が、一度でも出たら覚えておく
      const L = window.__NG = {}; new MutationObserver(() => { const b = document.body; if (!b) return; if (/宿題バトル/.test(b.textContent) || document.querySelector('.owb')) L.betsu = 1; if (document.querySelector('.cmd .qz [class], .cmd .qz') && document.querySelector('.cmd [data-q], .cmd .kyp')) L.yomu = document.querySelector('.cmd .qz').textContent; if (document.querySelector('.kyp')) L.utsu = 1; if (document.querySelector('.wr')) L.kaku = 1; }).observe(document, { childList: true, subtree: true });
    }, Object.keys(require('../js/densetsu.js').all));
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    const X = {
      open: async () => { await p.goto('about:blank'); await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500); }, ng: () => p.evaluate(() => window.__NG), db: () => p.evaluate(() => GameSave.load()), snap: t => OUT ? p.screenshot({ path: path.join(OUT, n + '_' + t + '.png') }) : 0,
      map: async () => { await p.waitForSelector('#fd'); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas); },
      // 歩いて、ふだんの戦いに入り、問題を k 回見るまで。見えた物を返す
      fight: async k => { const l = [], T0 = Date.now(), K = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']; let i = 0, last = '';
        while (Date.now() - T0 < 60000 && l.length < k) {
          const c = await p.evaluate(() => { const v = q => [].some.call(document.querySelectorAll(q), e => e.offsetParent !== null); return { ar: !!document.querySelector('.arena'), chb: v('.cmd .chb') ? document.querySelector('.cmd .chb').className + document.querySelector('.cmd .chc').innerHTML.length : '', yb: v('.yov [data-z]'), qz: v('.cmd .qz') && (v('.cmd [data-q]') || v('.cmd .kyp')) ? document.querySelector('.cmd .qz').textContent : '', wr: v('.wr'), m: v('.cmd .g4 [data-m]:not([disabled])'), n: v('.cmd [data-n]'), nx: v('#nx'), talk: !!document.querySelector('.talk'), ov: v('.ov button'), fd: !!document.querySelector('#fd'), chi: v('.chi') }; });
          const now = c.chb ? 'え' : c.yb ? 'ゆび' : c.qz ? '字:' + c.qz.slice(0, 14) : c.wr ? '書く' : ''; if (now && (now + c.chb) !== last) { if (c.ar) { l.push(now); if (l.length === 1) { await p.waitForTimeout(500); await X.snap('問題'); } } } last = now ? now + c.chb : '';
          if (l.length >= k) break;
          if (await p.locator('.an .go').count()) await p.evaluate(() => document.querySelector('.an .go').click()).catch(() => {}); else if (c.yb) await p.click('.yov [data-z]', { timeout: 700 }).catch(() => {}); else if (c.talk) await p.locator('.talk').click({ timeout: 700 }).catch(() => {}); else if (c.ov) await p.locator('.ov button').filter({ hasNotText: '🔊' }).last().click({ timeout: 700 }).catch(() => {}); else if (c.nx) await p.click('#nx', { timeout: 700 }).catch(() => {}); else if (c.m) await p.locator('.cmd .g4 [data-m]:not([disabled])').first().click({ timeout: 700 }).catch(() => {});
          else if (c.chb) await p.locator('.cmd .chb button:not([data-s]):not([data-z])').nth(i++ % 3).click({ timeout: 700 }).catch(() => {}); else if (c.n) await p.locator('.cmd [data-n]').first().click({ timeout: 700 }).catch(() => {});
          else if (c.ar) await p.locator('.arena').click({ position: { x: 150, y: 150 }, timeout: 700 }).catch(() => {}); else if (c.fd) { const d = K[i++ % 4]; await p.keyboard.down(d); await p.waitForTimeout(400); await p.keyboard.up(d); } await p.waitForTimeout(150);
        } if (l.length < k) await X.snap("戦えない"); return l; }
    };
    try {
      await X.open(); await p.evaluate(async ([key, set, job, packs]) => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.friend = 'p1'; v.friends = ['p1']; if (key) C.osusume(v, key, false, Chiisai); v.hero.lv = 9; v.den = 1; v.seen = Object.assign(v.seen, { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1, n2: 1, type: 1, fuse: 1 }); v.clear = 4; v.told = 0; v.ended = true; v.warp = { w1: 1 }; v.sk = 0, v.pos = [21, 47]; v.km = { d: '2020-01-01' }; v.opt.sound = false; v.opt.noneru = true; new Function('v', set)(v); await GameSave.put(v); if (job) for (const k of packs) await Pack.add(k); if (job) await Pack.put('yomu', { id: 'j1', w: GameSave.id(), g: 0, at: Date.now(), ate: 1, p: job }); }, [key, set, job, job ? packs : []]); await f(p, X);
    } catch (e) { ng++; console.log('NG', n, (e.stack || '').split('\n').slice(0, 4).join(' ')); await X.snap('NG'); } await cx.close();
  };
  const P1 = PK(1), P2 = PK(2), P3 = PK(3), EAT = (P, own) => `v.pack={g:${P.g},st:{}${own ? `,own:{'${P.id}':5}` : ''}};v.ow={d:'${D}',k:'pk',p:'${P.id}',N:5,ok:0,dr:0,ms:{},rt:[],n:0,x:0,c:0,rd:0};`;
  const small = (t, key, set, job) => part(t, key, set + 'v.clear=2;v.run={2:{i:1,foes:["e11","e18","e18"]}};delete v.pos;', [P1, P2], job, async (p, X) => {
    await X.open(); is(t + '：はじめの画面に宿題のボタンが無い', await p.locator('#go.hw').count(), 0); await p.click('#go'); await X.map(); await X.snap('地図'); await p.evaluate(async () => { const F = await fetch('data/tochi_kusa.json').then(r => r.json()), e = F.ev.find(x => x.id === 'n3b'), q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 12; }); await p.waitForSelector('.arena', { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; }); const l = await X.fight(4); is(t + '：ふだんの戦いで、声と絵の問題だけ ' + l.join(), [l.length, l.filter(x => !/^(え|ゆび)$/.test(x))], [4, []]);
    is(t + '：別の画面・読む・打つ・書く が一度も出ない', await X.ng(), {}); const s = await X.db(); is(t + '：紙の記録は消えない・今日の分は紙でない', [!!s.pack, s.ow.k, s.small.age], [true, 'free', key === 'y3' ? 3 : 5].map((x, i) => i === 2 ? s.small.age : x));
  });
  const big = (t, key, P) => part(t, key, EAT(P, 1) + `v.km={d:'${D}'};`, [P], null, async (p, X) => { await X.open(); await p.click('#go'); await p.waitForSelector('#ag'); await p.click('#ag'); await p.waitForSelector('#fd,.arena'); const l = await X.fight(1), s = await X.ng(); is(t + '：同じ冒険の戦いで、紙の問題が出る ' + l.join(), [/^字:|書く/.test(l[0]), s.betsu || 0], [true, 0]); });
  const Q = [
    () => small('5歳・小学生の紙が残った', 'y5', EAT(P1) + "v.live={k:'pk',v:0};"),
    () => small('5歳・自分で撮った紙', 'y5', EAT(P2, 1)),
    () => small('5歳・撮ったばかり', 'y5', '', [{ id: P2.id, rid0: 'r', rid: 'r', st: 'ok' }]),
    () => small('3歳・小学生の紙が残った', 'y3', EAT(P1, 1)),
    () => big('小2', 'g2', P2), () => big('小3', 'g3', P3),
    () => part('5歳・めいろの紙', 'y5', '', [], [{ id: 'tx1', rid0: 'r', rid: 'r', st: 'play', raw: { kind: 'meiro', lv: 0 } }], async (p, X) => { await X.open(); await p.click('#go'); await p.waitForSelector('.chi, .an'); await X.snap('めいろ'); is('5歳・めいろの紙：めいろが始まる', [/めいろ/.test(await p.evaluate(() => document.body.textContent)), (await X.ng()).betsu || 0], [true, 0]); }),
    () => part('記録', '', '', [], null, async p => is('設定を 1年生→5・6さい に変えても、宿題の学年が残らない。1年生に戻すと紙も戻る', await p.evaluate(async P => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); C.packs = () => [P]; C.osusume(v, 'g1', false, Chiisai); v.pack.own = { [P.id]: 1 }; C.owEat(v, P.d, P.id); const a = C.owNow(v, P.d).length; C.osusume(v, 'y5', false, Chiisai); const b = [C.owNow(v, P.d).length, v.pack.g, v.ow.k, C.owDay(v, P.d).k, !!v.pack.own[P.id], C.owEat(v, P.d, P.id).k]; C.osusume(v, 'g1', false, Chiisai); return [a].concat(b, C.owNow(v, P.d).length); }, P1), [5, 0, 0, 'pk', 'free', true, 'free', 5]))
  ].filter((_, i) => !process.env.PART || process.env.PART.split(',').includes(String(i)));
  await Promise.all([0, 1, 2].map(async () => { while (Q.length) await Q.shift()(); })); await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
