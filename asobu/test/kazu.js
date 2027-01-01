// 正しい答えを入れたのに不正解になる書き方が無いか（3.0・3時05分・全角・単位・あまり・分数）と、ちがう答えが通らないか（2026-12-29）
//   node asobu/test/kazu.js .            NOVIEW=1 で画面を省く
require('./tobasu.js');   // 始まりの物語は、全部とばす
const http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], Q = require('../js/quiz.js'), P = require('../js/pack.js');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), ID = 't' + D.slice(2).replace(/-/g, '') + '0000cf';
// [答え, ちがう, ちがう, 入れる数（押したまま）, ちがう数]
const T = [
  ['3.0', '3.2', '2.8', ['3'], ['30']], ['3.0', '3.2', '2.8', ['3.0'], ['0.3']], ['3', '4', '5', ['3.0'], ['3.1']], ['0.50L', '0.6L', '0.4L', ['0.5'], ['5']], ['12.05m', '12.5m', '1.25m', ['12.05'], ['12.5']],
  ['3時05分', '3時15分', '4時05分', ['3', '05'], ['3', '50']], ['3時05分', '3時15分', '4時05分', ['3', '5'], ['5', '3']], ['3時《じ》5分《ふん》', '3時《じ》15分《ふん》', '4時《じ》5分《ふん》', ['3', '05'], ['3', '15']], ['午後3時00分', '午後4時00分', '午後2時00分', ['3', '0'], ['3', '10']],
  ['14まい', '15まい', '13まい', ['14'], ['4']], ['１４まい', '１５まい', '１３まい', ['14'], ['41']], ['14 まい', '15 まい', '13 まい', ['14'], ['1']], ['３．５cm', '４．５cm', '２．５cm', ['3.5'], ['35']], ['３時０５分', '３時１５分', '４時０５分', ['3', '5'], ['3', '50']], ['11ぴき', '12ひき', '13びき', ['11'], ['12']],
  ['5あまり2', '5あまり3', '4あまり2', ['5', '2'], ['2', '5']], ['5 あまり 2', '5 あまり 3', '4 あまり 2', ['5', '2'], ['52', '0']], ['１ ／ ４', '２ ／ ４', '３ ／ ４', ['1', '4'], ['4', '1']], ['１／４', '２／４', '３／４', ['2', '8'], ['4', '1']], ['4/8', '1/8', '3/8', ['1', '2'], ['1', '3']], ['1/2L', '1/3L', '1/4L', ['1', '2'], ['2', '4']],
  ['100', '10', '1000', ['100'], ['10']], ['0', '1', '2', ['0'], ['10']]
];
T.forEach(([a, b, c, v, w]) => {
  P.set({ v: 1, packs: [{ id: ID, d: D, g: 3, t: 'x', q: [['いくつに なりますか？', a, b, c, 'h']] }] }); const x = P.make(P.all()[0], 0, Math.random), raw = { q: 'いくつに なりますか？', a: a, c: [a, b, c] };
  [['紙', x]].concat(/[０-９]/.test(a) ? [] : [['そのまま', raw]]).forEach(([n, x]) => { const f = Q.formK(x); is(n + ' ' + a + ' ← ' + v.join('・'), !!f && [Q.same(Q.typed(f, v), x.a), Q.same(Q.typed(f, w), x.a), x.c.filter(t => t === x.a).length], [true, false, 1]); });
});
// 数を入れる形にせず、選ぶ形で出す物。4つめの札が、もう1つの正解にならない
[['100万を 数字で 書くと？', '1,000,000', '100,000', '10,000,000'], ['100万を 数字で 書くと？', '1000000', '100000', '10000000'], ['□に あてはまる 数を 左から 書きましょう。', '100,200', '100,300', '200,100'], ['いくらですか？', '１，０５０円', '１，１５０円', '９５０円'], ['1.20の 右はしの 0を 取った 書き方は？', '1.2', '1.20', '12'], ['次の 中で 一番 大きい数は？', '７３', '３７', '６９'], ['つぎの うち いちばん ちいさい かずは？', '1,200', '1,300', '1,250'], ['一番 長い ものは 何cm？', '3.5cm', '3.2cm', '2.9cm']].forEach(([q, a, b, c]) => {
  P.set({ v: 1, packs: [{ id: ID, d: D, g: 3, t: 'x', q: [[q, a, b, c, 'h']] }] }); const x = P.make(P.all()[0], 0, Math.random), N = t => +(t.replace(/,/g, '').match(/\d+(\.\d+)?/) || [0])[0], A = N(x.a);
  is('選ぶ形 ' + q + a, [Q.formK(x), x.c.filter(t => t === x.a).length, /大きい|長い/.test(q) ? x.c.every(t => N(t) <= A) : /ちいさい/.test(q) ? x.c.every(t => N(t) >= A) : true], [null, 1, true]);
});
is('一番大きい3けたの数は、入れる形のまま', !!Q.formK({ q: '一番 大きい 3けたの 数は？', a: '999', c: ['999', '100', '990'] }), true);
is('日付の 1/2 は、選ぶ形', [Q.formK({ q: '１月１日の 次の日は？', a: '1/2', c: ['1/2', '1/3', '2/1'] }), !!Q.formK({ q: '赤いつみ木は 全体の 何分の いくつ？', a: '4/8', c: ['4/8', '1/8', '3/8'] })], [null, true]);
is('「全体」があっても、何月何日は日付', [Q.formK({ q: '学校全体の遠足は 何月何日ですか？', a: '5/10', c: ['5/10', '6/12', '5/11'] }), Q.formK({ q: '学校全体の えんそくは なんがつ なんにち？', a: '5/10', c: ['5/10', '6/12', '5/11'] }), Q.pick('6/12', '5/10', '学校全体の遠足は何月何日ですか？')], [null, null, false]);
is('「日は」の字が入っていても、分数は入れる形', !!Q.formK({ q: '雨の 日は 全体の 何分の いくつですか？', a: '1/2', c: ['1/2', '1/3', '1/4'] }), true);
is('「いつ」の字が入っていても、分数は同じ', Q.same('1/2', '4/8'), true);
is('札は、書き方をそろえない', [Q.pick('1.20', '1.2'), Q.pick('ここでは きものを', 'ここで はきものを'), Q.pick('1/2', '2/4'), Q.pick('待《》', '待')], [false, false, true, true]);
// 4つめを指定した紙・１番（全角）・点を打った数の4つめ
{ const go = (q, a, b, c, e) => { P.set({ v: 1, packs: [Object.assign({ id: ID, d: D, g: 3, t: 'x', q: [[q, a, b, c, 'h']] }, e ? { e: [e] } : {})] }); return P.make(P.all()[0], 0, Math.random); }; let x = go('1.20の 右はしの 0を 取った 書き方は？', '1.2', '1.02', '12', '1.20'); is('指定した4つめ 1.20 が残る', [x.c.includes('1.20'), Q.formK(x)], [true, null]);
  for (const w of ['１番', '一番', 'いちばん', '1ばん']) for (const [a, b, c] of [['１２０', '１３０', '１４０'], ['1.2', '1.3', '1.4'], ['120円', '130円', '140円']]) { x = go('つぎの 中で ' + w + ' 小さい 数は？', a, b, c); const N = t => +/[\d.]+/.exec(t)[0]; is(w + ' 小さい ' + a, [Q.formK(x), x.c.every(t => N(t) >= N(x.a))], [null, true]); }
  for (const [q, a, b, c] of [['次の 4けたの 数から 一番 小さい 数は？', '1,200', '1,300', '1,250'], ['いちばん 安い 値段は？', '1,200円', '1,300円', '1,250円'], ['1,000に いちばん 近い 数は？', '1,200', '1,300', '1,250'], ['３けたの 数の 中で いちばん 大きい 数は？', '９８０', '７５０', '６１０'], ['つぎの カードの うち 一番 重い のは？', '3.5kg', '3.2kg', '2.9kg']]) { x = go(q, a, b, c); is('札を指す問い ' + q, [Q.formK(x), x.c.length === 3 || +x.a.replace(/,/g, '') === Math.max(...x.c.map(t => +t.replace(/,/g, '')))], [null, true]); }
  x = go('こどもの日は いつ？', '５／５', '３／３', '７／７'); is('日付の札は1まいだけ正解', [Q.formK(x), x.c.filter(t => Q.pick(t, x.a, x.q)).length], [null, 1]);
  x = go('１．２０の 右はしの ０を 取った 書き方は？', '１．２', '１．２０', '１２'); is('札が2まいにへっても、選ぶ形のまま', Q.formK({ q: x.q, a: x.a, c: [x.a, '12'] }), null);
  x = go('次の 中で 1 番 小さい 数は？', '1,200', '1,300', '1,250'); is('間の空いた「1 番」にも、近い数を足さない', x.c.length, 3);
  x = go('こどもの 日は いつかな？', '５／５', '３／３', '７／７'); is('いつかな', Q.formK(x), null);
  x = go('8日間の うち 晴れは 4日。全体を 1と すると、晴れの 日は？', '4/8', '1/8', '3/8'); is('全体を1とする問いは分数', [!!Q.formK(x), Q.same('1/2', x.a), Q.pick('1/2', x.a, x.q)], [true, true, true]);
  x = go('いくらですか？', '1,050円', '1,150円', '950円'); is('点を打った数の4つめ', x.c.every(t => /^(\d{1,3}|\d,\d{3})円$/.test(t)) && x.c.length === 4, true); }
// 単位や言葉がちがう・数の切れ目がちがう物は、同じにしない
[['14まい', '14こ'], ['1 23', '12 3'], ['3時5分', '35分'], ['1.5', '15'], ['0.05', '0.5'], ['10', '1'], ['100', '1.00'], ['1/2L', '1/2m'], ['1/2L', '2/4L'], ['1/0', '2/0'], ['やま', 'かわ'], ['1と23', '12と3']].forEach(([a, b]) => is(a + ' と ' + b, [Q.same(a, b), Q.same(b, a)], [false, false]));
is('小さい数も、そのままの形', Q.typed(['', ''], ['0.0000001']), '0.0000001'); is('漢字の答え', [Q.same('待《》', '待'), Q.same('待', '持')], [true, false]);
// ゲームが作る計算（全部の段）も、答えの数をそのまま入れたら正解
{ let bad = [], n = 0, s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let l = 1; l <= Q.MAX; l++) for (let i = 0; i < 300; i++) { const x = Q.make(l, r), f = Q.form(x); if (!f) continue; n++; const v = x.a.replace(/《[^》]*》/g, '').match(/\d+(\.\d+)?/g); if (!Q.same(Q.typed(f, v), x.a) || x.c.some(c => c !== x.a && Q.same(c, x.a))) bad.push([x.q, x.a, x.c]); } is('ゲームの計算 ' + n + '問', bad.slice(0, 3), []); }
if (process.env.NOVIEW) { console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0); }
// ---- 画面：本物の数字のボタンで入れて、「正解」になる ----
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const V = [['水が 1.2Lと 1.8L。あわせて なんL？', '３．０L', '３．２L', '２．８L', ['3']], ['2時50分の 15分あとは？', '3時05分', '3時15分', '4時05分', ['3', '05']], ['シールを 6まいと 8まい。あわせて なんまい？', '１４まい', '１５まい', '１３まい', ['14']], ['1.20の 右はしの 0を 取った 書き方は？', '1.2', '1.20', '12', '1.20']];
const sv = http.createServer((q, r) => { let g = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (g.endsWith('/')) g += 'index.html'; fs.readFile(g, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(g)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), PK = { id: ID, d: D, g: 3, t: 'さんすう', q: V.map(v => v.slice(0, 4).concat('かんがえかた')) };
  const cx = await br.newContext({ viewport: { width: 768, height: 954 }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', e.message); });
  try {
    await p.addInitScript(ids => { try { localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {} }, Object.keys(require('../js/densetsu.js').all));
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [PK] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    await p.goto('http://127.0.0.1:' + sv.address().port + '/asobu/'); await p.waitForSelector('#go', { state: 'attached' });
    await p.evaluate(async ([D, id]) => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1 }; v.pack = { g: 3, st: {}, own: { [id]: 5 } }; v.pos = [21, 47]; v.km = { d: D }; v.told = 1; v.gate = 1; v.clear = 9; v.hero.won = 1; v.ended = 1; v.opt.sound = false; await GameSave.put(v); }, [D, ID]);
    await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#go').click()); await p.waitForTimeout(900); if (await p.locator('#ag').count()) await p.click('#ag'); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd')); await p.waitForTimeout(500);
    await p.evaluate(async () => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.kind === 'mini'); Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); await p.waitForSelector('.mi-hub', { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; (delete Mini.SAN.shima, Mini.now.tobira('shima')); }); await p.click('[data-g=shima]'); await p.waitForTimeout(700); await p.evaluate(() => { const b = document.querySelector('.mi-ov .an .go'); if (b) b.click(); });
    for (const v of V) {
      const k = v[0].replace(/\s/g, '').slice(0, 5); await p.waitForFunction(k => { const z = document.querySelector('.qd .qz'), e = z && z.cloneNode(true); if (e) e.querySelectorAll('rt').forEach(x => x.remove()); return e && e.textContent.replace(/\s/g, '').indexOf(k) >= 0 && document.querySelector('.qd [data-y],.qd [data-q]'); }, k); await p.waitForTimeout(700);
      if (typeof v[4] === 'string') { await p.waitForFunction(() => !document.querySelector('.qd .hold')); await p.waitForTimeout(400); await p.locator('.qd [data-q="' + v[4] + '"]').click(); await p.waitForTimeout(1200); is('画面 選ぶ形で、書き方のちがう物は正解にしない', /^正/.test(await p.locator('.qd .qz').first().textContent()), false); break; }
      for (let i = 0; i < v[4].length; i++) { for (const d of v[4][i]) await p.locator('.qd [data-y="' + d + '"]').click(); await p.waitForTimeout(80); if (OUT && i === v[4].length - 1) await p.screenshot({ path: path.join(OUT, 'kazu_' + V.indexOf(v) + '.png') }); await p.locator('.qd [data-y="決定"]').click(); await p.waitForTimeout(80); }
      const r = await p.waitForFunction(() => { const z = document.querySelector('.qd .qz'), n = document.querySelector('.qd .qn'); return /^正/.test(z && z.textContent) ? 'ok' : n && n.textContent ? 'ng:' + n.textContent : 0; }).then(h => h.jsonValue()); is('画面 ' + v[1] + ' ← ' + v[4].join('・'), r, 'ok'); if (r !== 'ok') break;
    }
  } catch (e) { ng++; console.log('NG', (e.stack || '').split('\n').slice(0, 4).join(' ')); if (OUT) await p.screenshot({ path: path.join(OUT, 'kazu_NG.png') }); }
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
