// 紙の漢字の問題を、プリントと同じように答える所（README「小学生には、食べさせた紙の問題だけを出す」）：「漢字は？」は指で書く、「よみは？」は ひらがなを入れる
//   node asobu/test/kaku.js . [写真の置き場]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], Q = require('../js/quiz.js');
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
// ---- 形の見分け ----
const f = (q, a) => { const k = Q.kaku({ q: q, a: a, c: [] }); return k && (k.t === 'ji' ? k.ks.join('') + '|' + k.pre + '|' + k.yomi + '|' + k.post : k.a); };
[['「犬《》と あるく」の「犬《》」の よみは？', 'いぬ', 'いぬ'], ['「室内《》で あそぶ」の「室《》」の よみかたは？「内」は「ない」と よむよ。', 'しつ', 'しつ'], ['「海」は 何と 読む？', 'うみ', 'うみ'], ['「バスを まつ」の「ま」の かんじは？', '待《》', '待|バスを |ま|つ'], ['「いのちを まもる」の「まもる」の かん字は？', '守《》る', '守|いのちを |まも|る'], ['「うみ」を 漢字で書くと？', '海', '海||うみ|'], ['「学校《がっこう》へ いく」の「がっこう」の 漢字は？', '学校', '学校|「学校へ いく」の |がっこう|'], ['「きって きを うえる」の「き」の 漢字は？', '木', '木|「きって きを うえる」の |き|'],
  ['「海」と おなじ なかまの 漢字は？', '川', null], ['「本」を 読んだ人は だれ？', 'おかあさん', null], ['「山」は 何画？', '3画', null], ['「一本の 木」の「木」の いみは？', 'き', null], ['よみが ちがう のは どれ？', 'あ', null], ['37 ＋ 4 は？', '41', null]].forEach(c => is(c[0], f(c[0], c[1]), c[2]));
const ma = Q.kaku({ q: '「ともだちを 待つ」の「待」の よみは？', a: 'ま', c: [] }), ky = Q.kaku({ q: '「でん球が ひかる」の「球」の よみは？', a: 'きゅう', c: [] });
is('前後の かなまで入れても正解', ['ま', 'まつ', 'つま', 'も', ''].map(ma.ok).concat(['きゅう', 'でんきゅう', 'きゅうが', 'たまきゅう'].map(ky.ok)), [true, true, false, false, false, true, true, true, false]);
// ---- 画面 ----
const PK = { id: 't' + D.slice(2).replace(/-/g, '') + '0000ce', d: D, g: 3, t: '漢字', q: [['「ともだちを 待《》つ」の「待《》」の よみは？', 'ま', 'も', 'た', 'まつ。'], ['「バスを まつ」の「ま」の かんじは？', '待《》', '持《》', '時《》', 'ぎょうにんべん。'], ['「がっきを ならす」の「がっき」の かんじは？', '楽器《》', '学校《》', '外国《》', 'おとを ならす どうぐ。'], ['「川の 岸《》」の「岸《》」の よみは？', 'きし', 'いし', 'はし', 'みずべ。'], ['「ふねが すすむ」の「ふね」の かんじは？', '船《》', '般《》', '航《》', 'うみを いく。']] };
const sv = http.createServer((q, r) => { let g = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (g.endsWith('/')) g += 'index.html'; fs.readFile(g, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(g)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (w, h) => {
    const n = w + 'x' + h, cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    const snap = async t => { if (OUT) await p.screenshot({ path: path.join(OUT, n + '_' + t + '.png') }); };
    // 画面からはみ出した物・切れた字
    const out = () => p.evaluate(() => [].filter.call(document.querySelectorAll('.qd .qz,.qd .qn,.qd [data-kn],.qd .knv,.qd [data-wr],.wr .ws,.wr .wb,.wr .wk button'), e => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1 || e.scrollWidth > e.clientWidth + 2; }).map(e => e.className + '|' + e.textContent.slice(0, 8)));
    const kana = async t => { for (const c of Array.from(t).concat('決定')) await p.locator('.qd [data-kn="' + c + '"]').click(); };
    // k の字を書く。k が空なら、字にならない線
    const draw = async k => {
      await p.waitForSelector('.wr .wb'); await p.waitForTimeout(500); const b = await p.locator('.wr .wb svg').boundingBox(), l = k ? await p.evaluate(async k => { const K = Kanji.load(await fetch('data/kanji.json').then(r => r.json())); return K[k].s; }, k) : [[[20, 90], [90, 88]], [[20, 80], [90, 78]]];
      for (const s of l) { const at = q => [b.x + q[0] / 109 * b.width, b.y + q[1] / 109 * b.height]; await p.mouse.move(...at(s[0])); await p.mouse.down(); for (const q of s.slice(1)) await p.mouse.move(...at(q), { steps: 3 }); await p.mouse.up(); } await p.locator('.wr [data-w=ok]').click();
    };
    const said = () => p.waitForFunction(() => { const e = document.querySelector('.qd .qz'), c = e && e.cloneNode(true); if (!c) return ''; c.querySelectorAll('rt').forEach(x => x.remove()); return (/^(正解|できた)！/.exec(c.textContent) || [''])[0]; }).then(h => h.jsonValue());
    const next = t => p.waitForFunction(t => { const z = document.querySelector('.qd .qz'), e = z && z.cloneNode(true); if (e) e.querySelectorAll('rt').forEach(x => x.remove()); return e && e.textContent.replace(/\s/g, '').indexOf(t) >= 0; }, t);
    try {
      await p.addInitScript(ids => { try { localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {} }, Object.keys(require('../js/densetsu.js').all));
      await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [PK] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
      await p.goto(u); await p.waitForSelector('#go', { state: 'attached' });
      await p.evaluate(async ([D, id]) => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1 }; v.pack = { g: 3, st: {}, own: { [id]: 5 } }; v.pos = [21, 47]; v.km = { d: D }; v.told = 1; v.gate = 1; v.clear = 9; v.hero.won = 1; v.ended = 1; v.opt.sound = false; await GameSave.put(v); }, [D, PK.id]);
      await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#go').click()); await p.waitForTimeout(900); if (await p.locator('#ag').count()) await p.click('#ag'); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd')); await p.waitForTimeout(500);
      await p.evaluate(async () => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.kind === 'mini'); Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); await p.waitForSelector('.mi-hub', { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; Mini.now.tobira('shima'); }); await p.click('[data-g=shima]'); await p.waitForTimeout(700); await p.evaluate(() => { const b = document.querySelector('.mi-ov .an .go'); if (b) b.click(); });
      // 1 よみ：送りがなまで入れても正解
      await next('待つ'); await p.waitForSelector('.qd .kna'); await p.waitForTimeout(400); is(n + ' よみの画面が全部見える', await out(), []); await snap('1よみ'); is(n + ' 選ぶ物は出さない', await p.locator('.qd [data-q]:visible').count(), 0); for (const [k, z] of [['か゛', 'が'], ['か゛゛', 'か'], ['は゛゜', 'ぱ'], ['つ小', 'っ'], ['つ小゛', 'づ'], ['しよ小', 'しょ']]) { for (const c of k) await p.locator('.qd [data-kn="' + c + '"]').click(); is(n + ' ' + k, await p.locator('.qd .knv').textContent(), z); for (let i = 0; i < z.length; i++) await p.locator('.qd [data-kn="消す"]').click(); } await kana('まつ'); is(n + ' よみ', await said(), '正解！');
      // 2 漢字：自分から書く画面が開き、書けたら正解。「もどる」でも、もう一度開ける
      await next('まつ'); await p.waitForSelector('.wr'); await p.waitForTimeout(400); is(n + ' 書く画面が全部見える', await out(), []); is(n + ' 文の中に書く', await p.locator('.wr .ws').textContent(), 'バスを まつ'); await snap('2漢字'); await p.locator('.wr [data-w=alt]').click(); await p.waitForTimeout(300); is(n + ' もどった画面', await out(), []); await snap('3もどる'); await p.locator('.qd [data-wr]').click(); await draw('待'); is(n + ' 漢字', await said(), '正解！');
      // 3 二字の言葉。1字目を2回外しても進む
      await next('がっきを'); await p.waitForSelector('.wr'); await p.waitForTimeout(400); is(n + ' 二字の画面', await out(), []); await snap('4二字'); await p.locator('.wr [data-w=peek]').click(); await p.waitForTimeout(500); await p.locator('.wr [data-w=alt]').click(); await p.waitForTimeout(300); await p.locator('.qd [data-wr]').click(); await draw('楽'); await p.waitForFunction(() => document.querySelectorAll('.wr .bx b')[1].classList.contains('on')); await draw('器'); is(n + ' 二字', await said(), '正解！');
      // 4 よみをまちがえる：選ぶ形に変えずに、もう一度入れる
      await next('岸'); await p.waitForSelector('.qd .kna'); await kana('いし'); await p.waitForSelector('.qd .qn'); await p.waitForTimeout(3500); is(n + ' まちがいの後も入れる形', [await p.locator('.qd .kna').count(), await p.locator('.qd [data-q]:visible').count()], [1, 0]); is(n + ' まちがいの後の画面', await out(), []); await snap('5まちがい'); await kana('はし'); await p.waitForSelector('.qd [data-n]'); await p.waitForTimeout(3500); await p.locator('.qd [data-n]').click(); await kana('きし'); is(n + ' 直した', await said(), 'できた！');
      await p.waitForFunction(() => !document.querySelector('.qd')); const st = await p.evaluate(async id => (await GameSave.load()).pack.st[id], PK.id); is(n + ' 記録', [0, 1, 2, 3].map(i => st[i] && [st[i].n, st[i].w || 0]), [[1, 0], [1, 0], [1, 0], [1, 1]]); is(n + ' お手本を見た問題は、1回目の正解に数えない', [0, 1, 2, 3].map(i => st[i].r), [1, 1, 0, 0]);
      is(n + ' 書いた字は 次の日の復習に入る', await p.evaluate(async D => { const K = (await GameSave.load()).hero.kan, t = Date.parse(D + 'T00:00:00Z') / 864e5; return ['待', '楽', '器'].map(k => K[k] && [K[k].b, K[k].due - t]); }, D), [[0, 1], [0, 1], [0, 1]]);
    } catch (e) { ng++; console.log('NG', n, (e.stack || '').split('\n').slice(0, 4).join(' ')); await snap('_NG'); } await cx.close();
  };
  const L = (process.env.SIZES || '1080x700,810x1000,915x360,390x760').split(',').map(t => t.split('x').map(Number)); for (let i = 0; i < L.length; i += 2) await Promise.all(L.slice(i, i + 2).map(v => run(v[0], v[1])));
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
