// 小学生は、その日の紙を食べさせるまで遊べないこと。小さい子・大人の記録・残った宿題・読めない時に、遊べなくならないこと（?v=88）
//   node asobu/test/kami.js . [写真の置き場]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3];
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, day = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10), D = day(Date.now()), N = D.slice(2).replace(/-/g, '');
const PK = { id: 't' + N + '0000aa', d: D, g: 2, t: 'たし算', q: [11, 12, 13].map(i => [i + ' ＋ 4 は？', String(i + 4), String(i + 3), String(i + 14), 'たす。']) };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const part = async (n, set, packs, f, vp) => {
    const cx = await br.newContext({ viewport: vp || { width: 1080, height: 740 }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    const X = {
      go: async (h) => { await p.goto('about:blank'); await p.goto(u + (h || '')); if (h) return; await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1800); },
      see: () => p.evaluate(() => { const g = document.querySelector('#go'), k = document.querySelector('.kmn'), t = document.querySelector('#tr'), x = k && k.cloneNode(true); if (x) x.querySelectorAll('rt').forEach(e => e.remove()); return [!!g && g.offsetParent !== null, !!t && t.classList.contains('go'), x ? x.textContent.slice(0, 5) : '']; }),
      db: () => p.evaluate(() => GameSave.load()),
      job: (l) => p.evaluate(async l => { await Pack.put('yomu', { id: 'j' + Math.random(), w: GameSave.id(), g: 2, at: Date.now(), ate: 1, p: l.map((x, i) => Object.assign({ id: 'tx' + i, rid0: 'r' + i, rid: 'r' + i }, x)) }); }, l),
      oya: async (t) => { await p.click('#ot'); await require('./otona.js')(p); await p.waitForTimeout(300); const l = await p.evaluate(() => [].map.call(document.querySelectorAll('.ov button'), b => { b = b.cloneNode(true); b.querySelectorAll('rt').forEach(e => e.remove()); return b.textContent; })), i = l.findIndex(x => x.includes(t)); if (OUT) await p.screenshot({ path: path.join(OUT, n + '_おうちの方.png') }); if (i >= 0) await p.locator('.ov button').nth(i).click(); else await p.locator('.ov button').first().click(); await p.waitForTimeout(500); return i >= 0; },
      snap: async (t) => { if (OUT) await p.screenshot({ path: path.join(OUT, n + (t || '') + '.png') }); }
    };
    try {
      await X.go(); await p.evaluate(async set => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 1; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1 }; v.pack = { g: 2, st: {} }; v.pos = [21, 47]; v.km = { d: '2020-01-01' }; new Function('v', set)(v); await GameSave.put(v); }, set); await f(p, X);
    } catch (e) { ng++; console.log('NG', n, (e.stack || '').split('\n').slice(0, 4).join(' ')); await X.snap('_NG'); } await cx.close();
  };
  const NEED = [false, true, '紙を食べさ'], fd = p => p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd'));
  await Promise.all([
    part('必須', '', [], async (p, X) => {
      await X.go(); is('小学生：紙を食べさせるまで「あそぶ」が無い', await X.see(), NEED); await X.snap(); await p.click('#tr'); await p.waitForURL(/toru\//); is('大きいボタンで、撮るページへ', /#w=main/.test(p.url()), true);
      await X.go(); is('紙なしで始める（大人だけ）', await X.oya('今日は紙なしで始める'), true); is('そのあとは遊べる', (await X.see())[0], true); await p.click('#go'); await fd(p); is('地図に出る', 1, 1); await X.go(); is('同じ日は、開き直しても聞かない', (await X.see())[0], true); is('もう一度は出さない', await X.oya('今日は紙なしで始める'), false);
    }),
    part('縦の画面', '', [], async (p, X) => { await X.go(); is('縦の画面', await X.see(), NEED); is('横にはみ出さない', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await X.snap(); }, { width: 390, height: 844 }),
    part('途中から', 'v.live={k:"mini",got:0};', [], async (p, X) => { await X.go(); is('前の日の途中があっても、先に紙', await X.see(), NEED); }),
    part('5歳', 'v.small={age:5,lv:{kazu:1,onaji:1,kotoba:1},n:0,adv:1};delete v.pack;', [], async (p, X) => { await X.go(); is('5歳は、紙なしで遊べる', (await X.see()).slice(0, 1).concat((await X.see())[2]), [true, '']); }),
    part('大人', 'v.oya=1;', [], async (p, X) => { await X.go(); is('大人の記録は止めない', (await X.see())[2], ''); }),
    part('しない', 'v.opt.nokami=true;', [], async (p, X) => { await X.go(); is('決まりを切った子は、今までどおり', (await X.see())[0], true); is('大人が「する」にもどせる', await X.oya('紙を食べさせてから遊ぶ'), true); await p.locator('.ov button').first().click(); await p.waitForTimeout(600); is('もどすと、紙が先', await X.see(), NEED); }),
    part('前の版の日', 'delete v.km;', [], async (p, X) => { await X.go(); is('決まりが入った日に もう遊んでいた子は、止めない', (await X.see())[0], true); }),
    part('残った宿題', '', [PK], async (p, X) => { await X.go(); const r = await X.see(); is('届いている宿題があれば、始められる', [r[0], r[2]], [true, '']); await p.click('#go'); await p.click('#ag'); await fd(p); is('食べさせた日になる', (await X.db()).km.d, D); await X.go(); is('途中でも遊べる', (await X.see())[0], true); }),
    part('撮った紙', '', [PK], async (p, X) => { await X.go('#taberu=' + PK.id + '&w=main'); await p.click('#ag', { timeout: 15000 }).catch(() => {}); await fd(p); is('撮った紙を食べると、冒険が始まる', (await X.db()).km.d, D); }),
    part('読めない', '', [], async (p, X) => {
      const bad = [{ st: 'ng', why: '紙の文字を読めませんでした。' }]; for (let i = 1; i <= 3; i++) { await X.job(bad); await X.go(); const d = await X.db(); is('読めない ' + i + '回目', [d.km.n && d.km.n[1], d.km.d === D], [i, i === 3]); await X.go(); is('開き直しても、二重に数えない', (await X.db()).km.n[1], i); await p.evaluate(() => Pack.put('yomu', null)); }
      await X.go(); is('3回読めなければ、このまま遊べる', [(await X.see())[0], (await X.see())[2]], [true, '紙が読めな']); await X.snap();
    }),
    part('使えない', '', [], async (p, X) => { await X.job([{ st: 'ng', why: '今日使える分を使い切りました。', dead: 1 }]); await X.go(); is('もう一度でも直らない時は、1回で遊べる', (await X.db()).km.d, D); }),
    part('同じ紙', '', [], async (p, X) => { await X.job([{ st: 'same' }]); await X.go(); const d = await X.db(); is('もう食べた紙では、始まらない・数えない', [d.km.n || 0, d.km.d === D], [0, false]); await p.click('#go').catch(() => {}); await p.waitForTimeout(1500); await X.snap(); await p.evaluate(() => Pack.put('yomu', null)); await X.go(); is('そのあとも、紙が先', await X.see(), NEED); }),
    // 出すのをやめた紙（pack.js の OUT）：残りの紙へ移る。残りが無ければ問題は出ず、止まりもしない。同じ紙を撮り直せる
    ...[[PK], []].map(L => part('外した紙' + L.length, `v.pack.own={t26122749f629:9,'${PK.id}':5};v.ow={d:'${D}',k:'pk',p:'t26122749f629',n:3,N:12,ok:3,dr:0,ms:{},rt:['pk|t26122749f629:2'],x:0,c:0};`, L, async (p, X) => {
      await X.go(); is('外した紙は出ない', await p.evaluate(() => Pack.out('t26122749f629') && !Pack.all().some(x => x.id === 't26122749f629')), true); is('遊べる（残りの紙 ' + L.length + 'まい）', (await X.see())[0], true); await X.snap(); await p.click('#go'); if (L.length) await p.click('#ag', { timeout: 5000 }).catch(() => {}); await fd(p); await p.waitForTimeout(1500); is('地図へ出る。数えるのは残りの紙だけ', await p.evaluate(async () => { const s = await GameSave.load(); return !!s.ow && s.ow.p === 't26122749f629'; }), false); is('「全部できた」とは出さない', await p.locator('.yge,.ygb').count(), 0); await X.snap('_地図');
      is('同じ紙を撮り直せる', await p.evaluate(async () => { const f = ['a1', 'b1', 'c1'], h = {}; h.t26122749f629 = f; await Pack.put('fp', h); const s = await GameSave.load(), own = Object.keys(s.pack.own); return [!!Hantei.find(f, own, h), !!Hantei.find(f, own.filter(x => !Pack.out(x)), h)]; }), [true, false]);
    })),
    part('電波なし', '', [], async (p, X) => { await X.go(); await p.context().setOffline(true); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(800); is('電波が無い時は、遊べる', (await X.see())[0], true); }),
    part('次の日', '', [], async (p, X) => { await p.clock.install({ time: Date.now() }); await X.go(); await X.oya('今日は紙なしで始める'); await p.click('#go'); await fd(p); await p.waitForTimeout(1500); await p.clock.setSystemTime(Date.now() + 864e5); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1500); is('地図を開いたまま次の日になったら、紙が先', await X.see(), NEED); })
  ]);
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
