// 5・6さい、3・4さい の設定で、全部の遊びに入って、字を読んで選ぶ・打つ・書く問題が1つも出ないか（本人 2026-12-29「そもそも文字読めない」）。公開のたびに流す
//   PLAYWRIGHT=playwright NODE_PATH=$(npm root -g) node asobu/test/yomanai.js . [写真の置き場]      PART=0,1 で一部だけ、SEC=秒 で1つの遊びの長さ
//   見る物：問題の札（ミニゲーム・島のクイズ・レース・戦い・家）に、かな・漢字・英字だけの札が無いか。文字ばん・数字ばん・書く画面が出ないか。札が絵か数なら合格
//   限り：遊びの中は でたらめに押すだけなので、終わりまでは行かない。終わりのクイズと、途中の問いは、じかに呼んで確かめる
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], SEC = +process.env.SEC || 10; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), DN = D.split('-').map(Number).join('-');
const PK = { id: 't' + D.slice(2).replace(/-/g, '') + '0000b1', d: D, g: 1, t: '漢字', q: [['「山《やま》に のぼる」の「山」の よみは？', 'やま', 'かわ', 'そら', 'x'], ['「川で およぐ」の「川」の よみは？', 'かわ', 'やま', 'そら', 'x']] };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); }, no = (n, v) => { if (!v) ng++; console.log(v ? 'ok' : 'NG', n); };
const IDS = fs.readFileSync(path.join(R, 'asobu/mini/mini.js'), 'utf8').split('var LIST = [')[1].split('var made')[0].match(/\{ id: '\w+'/g).map(s => s.slice(7, -1)), ISLE = ['nihon', 'sekai', 'kusa', 'hosi', 'machi', 'kazan'];
function eye() {   // ページの中で、0.15秒ごとに札を見る
  const L = window.__BAD = {}, see = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed', txt = e => { const c = e.cloneNode(true); c.querySelectorAll('rt,svg,.chd').forEach(x => x.remove()); return c.textContent.trim(); };
  window.__SEEN = 0; setInterval(() => {
    document.querySelectorAll('.mi-ans button,.rc-ans button,.cho button,.cmd [data-q],.cmd [data-b]').forEach(b => { if (!see(b)) return; window.__SEEN++; const t = txt(b); if (/[ぁ-んァ-ヶ一-龥a-zA-Z]/.test(t.replace(/[円こ個]$/, ''))) L['札：' + t.slice(0, 16)] = 1; });
    [['.kyp', '文字ばん'], ['.wr', '書く画面'], ['.rc-key', '数字ばん'], ['input[type=text]', '字を打つ所']].forEach(([q, n]) => { document.querySelectorAll(q).forEach(e => { if (see(e)) L[n] = 1; }); });
  }, 150);
  let mk = window.Omoi; Object.defineProperty(window, 'Omoi', { configurable: true, get: () => mk, set: v => { const f = v.make; v.make = function () { return window.__OM = f.apply(this, arguments); }; mk = v; } });
}
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const part = async (n, key, set, f) => {
    const cx = await br.newContext({ viewport: { width: 810, height: 1010 }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(), er = []; p.setDefaultTimeout(40000); p.on('pageerror', e => er.push(e.message));
    await p.addInitScript(ids => { try { localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {} }, Object.keys(require(path.join(R, 'asobu/js/densetsu.js')).all)); await p.addInitScript(eye);
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [PK] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    const X = { snap: t => OUT ? p.screenshot({ path: path.join(OUT, n.replace(/\W*：/g, '_') + '_' + t + '.png') }) : 0, bad: () => p.evaluate(() => Object.keys(window.__BAD)),
      map: async () => { await p.goto('about:blank'); await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500); await p.click('#go'); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas); },
      go: async id => { await p.evaluate(async id => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.id === id), q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 12; }, id); },
      yes: async (q, ms) => { const T0 = Date.now(); while (Date.now() - T0 < (ms || 40000)) { if (await p.evaluate(q => !!document.querySelector(q), q)) { await p.evaluate(() => { Clock.boost = 1; }); return true; } await p.evaluate(() => { const v = e => e.offsetParent !== null; const b = document.querySelector('.an .go') || [].filter.call(document.querySelectorAll('.ov button'), v)[0] || [].filter.call(document.querySelectorAll('.talk'), v)[0]; if (b) b.click(); }); await p.waitForTimeout(300); } await X.snap('来ない'); return false; } };
    try {
      await p.goto(u); await p.waitForFunction(() => window.GameSave && window.GameCore && window.Chiisai); await p.evaluate(async ([key, set]) => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.friend = 'p1'; v.friends = ['p1']; if (key) C.osusume(v, key, false, Chiisai); v.hero.lv = 9; v.den = 1; v.seen = Object.assign(v.seen, { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1, n2: 1, type: 1, fuse: 1, shop_shop: 1 }); v.clear = 4; v.told = 0; v.ended = true; v.warp = { w1: 1 }; v.pos = [21, 34]; v.km = { d: '2020-01-01' }; v.opt.sound = false; v.opt.noneru = true; new Function('v', set)(v); await GameSave.put(v); }, [key, set]); await f(p, X);
    } catch (e) { ng++; console.log('NG', n, (e.stack || '').split('\n').slice(0, 3).join(' ')); await X.snap('NG').catch(() => {}); } if (er.length) { ng++; console.log('ERR', n, er.slice(0, 3)); } await cx.close();
  };
  const mini = (key, l) => part(key + '：' + l.join('・'), key, '', async (p, X) => {
    await X.map(); await X.go('mini'); if (!await X.yes('.mi-hub')) return no(key + '：一覧が開く', false);
    for (const id of l) {
      await p.evaluate(() => { window.__BAD && Object.keys(window.__BAD).forEach(k => delete window.__BAD[k]); window.__SEEN = 0; window.__OM = null; }); await p.waitForTimeout(400); await p.evaluate(id => { Mini.now.tobira(id); document.querySelector('.mi-hub [data-g="' + id + '"]').click(); }, id);
      const T0 = Date.now(); let on = false, i = 0; while (Date.now() - T0 < (on ? SEC * 1000 : 60000)) {
        const s = await p.evaluate(() => { const v = e => e.offsetParent !== null, q = s => [].filter.call(document.querySelectorAll(s), v), b = q('.an .go')[0] || q('.mi-ml [data-m],.mi-ml [data-c]:not([disabled])')[0] || q('.mi-ov .mi-c .go')[0] || q('.mi-hd button,.cho button:not([disabled]),.mi-ans button:not([disabled])')[0]; if (b) b.click(); return !!document.querySelector('.mi-ps'); });
        if (s && !on) { on = true; } if (on) { if (Date.now() - T0 > 60000) break; const a = [[200, 700], [405, 600], [600, 700], [405, 820], [300, 500], [520, 500]][i++ % 6]; await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(a[0] + 40, a[1] - 60, { steps: 3 }); await p.mouse.up(); const k = ['ArrowUp', 'ArrowRight', ' ', 'ArrowLeft'][i % 4]; await p.keyboard.down(k); await p.waitForTimeout(250); await p.keyboard.up(k); on = on === true ? Date.now() : on; if (Date.now() - on > SEC * 1000) break; } else await p.waitForTimeout(250);
      }
      no(key + '・' + id + '：始まる', !!on); if (!on) { await X.snap(id + '_始まらない'); }
      // 途中の問い：字の札は、絵と声の1問に替わる
      if (on && await p.evaluate(() => !!Mini.now)) {
        const [r] = await Promise.all([p.evaluate(() => new Promise(ok => { const X = Mini.now; X.ask0({ k: 'x', q: 'どれ？', a: 'やま', c: ['やま', 'かわ', 'そら', 'うみ'] }).then(v => { clearInterval(t); ok([typeof v, n]); }); let n = 0; const t = setInterval(() => { const b = Date.now() - T0 > 2500 && document.querySelector('.qd .cho button:not([disabled])'); if (b) { n = 1; b.click(); } }, 200), T0 = Date.now(); setTimeout(() => { clearInterval(t); ok(['おわらない', n]); }, 30000); })), p.waitForTimeout(1600).then(() => X.snap(id + '_途中の問い'))]);
        is(key + '・' + id + '：途中の字の問いは、絵の1問に替わる', r, ['boolean', 1]);
        if (ISLE.includes(id)) {
          const [q] = await Promise.all([p.evaluate(() => new Promise(ok => { const O = window.__OM, A = O && O.A; if (!A) return ok('無い'); A.W.q.l.forEach(o => { A.W.found[o.r] = 1; }); let n = 0; const seen = []; O.quiz().then(r => { clearInterval(t); ok([r.n, n > 0]); }); const t = setInterval(() => { const b = document.querySelector('.qd .cho button:not([disabled])') || document.querySelector('.om .mi-ans button:not([disabled])') || document.querySelector('.om .mi-c .go'); if (b && Date.now() - T0 > 2500) { n++; b.click(); } }, 700), T0 = Date.now(); setTimeout(() => { clearInterval(t); ok('おわらない'); }, 60000); })), p.waitForTimeout(1600).then(() => X.snap(id + '_終わりのクイズ'))]);
          is(key + '・' + id + '：終わりのクイズは2問で、絵で答えられる', q, [2, true]);
        }
      }
      is(key + '・' + id + '：字を読む・打つ・書く問題が出ない', await X.bad(), []);
      await p.evaluate(() => { if (Mini.now) Mini.now.hub(); }); if (!await X.yes('.mi-hub', 20000)) return no(key + '・' + id + '：一覧へもどる', false);
    }
  });
  const Q3 = { q: '「山」の よみは？', a: 'やま', c: ['やま', 'かわ', 'そら', 'うみ'], k: PK.id + ':0', sub: 'pk', step: PK.id };
  const race = (t, set) => part('レース・' + t, 'y5', set, async (p, X) => {
    await X.map(); await X.go('race'); no('レース・' + t + '：問題が出る', await X.yes('.rc-ask .rc-ans button')); for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); if (!i) await X.snap('問題'); await p.evaluate(() => { const b = document.querySelector('.rc-ask .rc-ans button:not([disabled])') || document.querySelector('.rc-ask .go'); if (b) b.click(); }); await p.waitForTimeout(1300); } is('レース・' + t + '：字を読む・打つ問題が出ない', await X.bad(), []);
  });
  const per = 3, Q = []; for (let i = 0; i < IDS.length; i += per) Q.push(() => mini('y5', IDS.slice(i, i + per))); Q.push(() => mini('y3', ['nihon', 'bowl']));
  Q.push(() => race('はじめから', ''), () => race('小学生の問題が途中に残っていた', `v.raceBest={_to:{d:'${DN}',sm:true,log:[],now:{q:${JSON.stringify(Q3)},at:0,again:false},cup:null}};`));
  // 先生：漢字をまちがえた記録が残っていても、字の練習をすすめない。家：材料集めの1問
  Q.push(() => part('先生', 'y5', "v.kan=v.kan||{};", async (p, X) => { await X.map(); await X.go('h_sensei'); const T0 = Date.now(); while (Date.now() - T0 < 25000) { await p.evaluate(() => { const v = e => e.offsetParent !== null, b = [].filter.call(document.querySelectorAll('.talk,.ov button,.cho button:not([disabled])'), v)[0]; if (b) b.click(); }); await p.waitForTimeout(400); } no('先生：特訓の問題が出た', await p.evaluate(() => window.__SEEN > 0)); is('先生：字を読む・書く問題が出ない', await X.bad(), []); }));
  // 数え方（画面なし）：Astra3 の指摘（2026-12-29）
  Q.push(() => part('数え方', '', '', async p => {
    is('撮った後に5・6さいを選ぶと10問、途中の宿題とまちがいの出し直しは、小学生にもどすと続きから', await p.evaluate(async P => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), d = P.d; let v = C.newSave(5); C.packs = () => [P]; C.owDay(v, d); const a = v.ow.N; C.osusume(v, 'y5', false, Chiisai); const b = C.owDay(v, d).N;
      v = C.newSave(5); C.osusume(v, 'g1', false, Chiisai); v.pack.own = { [P.id]: 1 }; C.owEat(v, d, P.id); C.owAdd(v, 'pk|' + P.id + ':0', false, d); const rt = v.ow.rt.length; C.osusume(v, 'y5', false, Chiisai); C.owDay(v, d); C.owAdd(v, 'sm|1', true, d); const k = v.ow.k; C.osusume(v, 'g1', false, Chiisai); const o = C.owDay(v, d); return [a > b, b, rt, k, o.k, o.rt.length, o.pk === undefined]; }, PK), [true, 10, 1, 'free', 'pk', 1, true]);
    is('外から小2 → 端末で5・6さい → 外の「元に戻す」で、小3の学年と紙にもどる', await p.evaluate(async P => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5), Dx = { C, Small: Chiisai, now: 1 }; v.friend = 'p1'; v.friends = ['p1']; C.osusume(v, 'g3', false, Chiisai); const a = Enkaku.apply(v, 'aaaaaaaa1', { os: 'g2' }, Dx), g2 = v.pack.g; C.osusume(v, 'y5', false, Chiisai); const g0 = v.pack.g; const b = Enkaku.apply(v, 'aaaaaaaa2', { undo: 'aaaaaaaa1' }, Dx); return [!!a.ok, g2, g0, !!b.ok, v.pack.g, !!v.small]; }, PK), [true, 2, 0, true, 3, false]);
    is('ことばの段は、字の札の段へ進まない', await p.evaluate(() => [5, 3].map(a => { const S = Chiisai.start(a); for (let i = 0; i < 9; i++) Chiisai.step(S, 'kotoba', 3); return S.lv.kotoba; })), [2, 1]);
  }));
  // 学年がまだの記録で、届いた紙を食べた後に、冒険まで進む（?v=137 は「ごちそうさま！」で止まった）
  Q.push(() => part('学年がまだの記録', '', `v.pack={g:1,st:{},own:{'${PK.id}':1}};delete v.hero.grade;`, async (p, X) => { await p.goto('about:blank'); await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500); const T0 = Date.now(); let ok = false, ate = false, osu = false; while (Date.now() - T0 < 60000 && !ok) { const z = await p.evaluate(() => { const v = e => e.offsetParent !== null, q = s => [].filter.call(document.querySelectorAll(s), v)[0], g = q('.osu [data-g="g1"]'), t = document.body.textContent, b = g || q('.ov .go,.ov button') || q('#ag,#hw,.tbd button,#go,.scr .go'); if (b) b.click(); return [!!document.querySelector('#fd,.arena'), /ごちそうさま/.test(t), !!g]; }); ok = z[0]; ate = ate || z[1]; osu = osu || z[2]; await p.waitForTimeout(500); } if (!ok) await X.snap('止まった'); is('学年がまだの記録：紙を食べて、学年を選ぶと、冒険へ出る', [ate, osu, ok], [true, true, true]); }));
  const W = Q.map((f, i) => [f, i]).filter(x => !process.env.PART || process.env.PART.split(',').includes(String(x[1])));
  await Promise.all([0, 1, 2].map(async () => { while (W.length) await W.shift()[0](); })); await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK 遊び ' + IDS.length + '本'); process.exit(ng ? 1 : 0);
});
