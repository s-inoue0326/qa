// 数字・かなの入力ボタン（js/osu.js）：指が重なる・手のひらが触れている・少しずれる押し方でも、1回ずつ入るか（README「入力ボタンの押し方」）
//   PLAYWRIGHT=… node asobu/test/osu.js .
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), rd = f => fs.readFileSync(path.join(R, 'asobu', f), 'utf8');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
is('冒険の数字・かなは osu.js を通る', [/push\('\[data-y\]'/, /push\('\[data-kn\]'/].map(r => r.test(rd('js/ui.js'))), [true, true]);
is('レースの数字は osu.js を通る', /Osu\.on\(ks, tap1/.test(rd('race/race.js')), true);
is('osu.js を読みこむ', [rd('index.html'), rd('race/index.html')].map(t => /js\/osu\.js/.test(t)), [true, true]);
(async () => {
  const br = await chromium.launch(), cx = await br.newContext({ viewport: { width: 768, height: 954 }, hasTouch: true, isMobile: true }), p = await require('./chizu.js')(await cx.newPage()), cd = await cx.newCDPSession(p); p.on('pageerror', e => { ng++; console.log('ERR', e.message); });
  await p.setContent('<meta name="viewport" content="width=device-width"><style>body{margin:0}button{position:absolute;top:800px;width:110px;height:64px}</style><div id="a"></div>'); await p.addScriptTag({ content: rd('js/osu.js') });
  // 決定で画面が替わり、同じ所に別のボタン（N）が出る形
  await p.evaluate(() => { const a = document.querySelector('#a'); window.reset = () => { window.v = ''; window.n = 0; a.innerHTML = ['1', '4', 'X', 'OK'].map((k, i) => `<button data-k="${k}" style="left:${i * 130 + 10}px"${k === 'X' ? ' disabled' : ''}>${k}</button>`).join(''); Osu.on(a.querySelectorAll('button'), b => { v += b.dataset.k; if (b.dataset.k === 'OK') { a.innerHTML = '<button style="left:400px" id="n">N</button>'; document.querySelector('#n').onclick = () => { n++; }; } }, b => b.dataset.k === 'OK'); }; });
  const at = k => ({ x: { '1': 65, '4': 195, X: 325, OK: 455 }[k], y: 832 }), T = (type, l) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: l }), W = ms => p.waitForTimeout(ms), t = (k, id, dx) => ({ x: at(k).x + (dx || 0), y: at(k).y, id });
  const tap = async (k, ms) => { await T('touchStart', [t(k, 1)]); await W(ms || 40); await T('touchEnd', []); await W(70); };
  const go = async (n, f, want) => { await p.evaluate(() => reset()); await f(); await W(120); is(n, await p.evaluate(() => [v, n]), want); };
  await go('ふつう', async () => { await tap('1'); await tap('4'); await tap('OK'); }, ['14OK', 0]);
  await go('長く押す', async () => { await tap('1', 700); await tap('4', 700); }, ['14', 0]);
  await go('同じ数を続けて', async () => { await tap('1'); await tap('1'); }, ['11', 0]);
  await go('前の指を離す前に次', async () => { await T('touchStart', [t('1', 1)]); await T('touchStart', [t('1', 1), t('4', 2)]); await T('touchEnd', [t('4', 2)]); await T('touchStart', [t('4', 2), t('OK', 3)]); await W(30); await T('touchEnd', [t('4', 2)]); await T('touchEnd', []); }, ['14OK', 0]);
  /* 指の番号は毎回かえる（CDP の touchEnd は、残す指を渡しても番号が残ることがある） */ const palm = { x: 300, y: 300, id: 9 }; await go('手のひらが触れたまま', async () => { await T('touchStart', [palm]); let i = 0; for (const k of ['1', '4', 'OK']) { await T('touchStart', [palm, t(k, ++i)]); await W(60); await T('touchEnd', [palm]); await W(60); } await T('touchEnd', []); }, ['14OK', 0]);
  await go('押したまま少しずれる', async () => { for (const k of ['1', '4', 'OK']) { await T('touchStart', [t(k, 1)]); for (let i = 1; i < 5; i++) await T('touchMove', [t(k, 1, i * 6)]); await T('touchEnd', []); await W(70); } }, ['14OK', 0]);
  await go('決定から大きくずらすと、やめられる', async () => { await tap('1'); await T('touchStart', [t('OK', 1)]); for (let i = 1; i < 8; i++) await T('touchMove', [t('OK', 1, i * 20)]); await T('touchEnd', []); }, ['1', 0]);
  await go('決定の後、次の画面のボタンはすぐ押せる', async () => { await tap('OK'); await tap('OK'); }, ['OK', 1]);
  await go('押せないボタンは入らない', async () => { await tap('X'); }, ['', 0]);
  await go('パッド（b.click()）', async () => { await p.evaluate(() => ['1', '4', 'OK'].forEach(k => document.querySelector(`[data-k="${k}"]`).click())); }, ['14OK', 0]);
  await go('マウス', async () => { for (const k of ['1', '4', 'OK']) await p.click(`[data-k="${k}"]`); }, ['14OK', 0]);
  await go('決定をさわったまま数字をさわると、決定はやめる', async () => { await tap('1'); await T('touchStart', [t('OK', 31)]); await W(20); await T('touchStart', [t('OK', 31), t('4', 32)]); await W(20); await T('touchEnd', []); }, ['14', 0]);
  await go('ほかの指が後からさわっても、遅れた click は次の画面に当たらない', async () => { await p.evaluate(() => { const o = document.querySelector('[data-k="OK"]'), e = (n, x, i) => new PointerEvent(n, { bubbles: true, clientX: x, clientY: 832, pointerId: i, button: 0 }); o.dispatchEvent(e('pointerdown', 455, 41)); o.dispatchEvent(e('pointerup', 455, 41)); document.body.dispatchEvent(e('pointerdown', 65, 42)); }); await p.mouse.move(455, 832); await cd.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 455, y: 832, button: 'left', clickCount: 1 }); }, ['OK', 0]);
  // すき間にさわる（12-30「0と書いたのに6」）。iPad は pointerdown がすき間のまま、click だけ近くのボタンへ寄せる
  await go('すき間は、どの数字も入れない', async () => { await T('touchStart', [{ x: 130, y: 832, id: 61 }]); await T('touchEnd', []); }, ['', 0]);
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="g" class="g4" style="position:absolute;top:0;left:0;width:400px;height:200px"><button data-c="6" style="position:absolute;top:20px;left:20px">6</button><button data-c="0" style="position:absolute;top:92px;left:20px">0</button></div>'); window.w = ''; Osu.on(document.querySelectorAll('#g button'), b => { w += b.dataset.c; }); });
  const G = async (x, y, sel) => { await p.evaluate(() => { w = ''; document.querySelectorAll('.osu-m').forEach(e => e.remove()); }); await T('touchStart', [{ x, y, id: 62 }]); await W(30); await T('touchEnd', []); await W(120); return p.evaluate(() => [w, document.querySelectorAll('.osu-m').length]); };
  is('すき間：入れずに「もう1回」', [await G(70, 88), await G(70, 50), await G(70, 110)], [['', 1], ['6', 0], ['0', 0]]);
  // iPad の形：pointerdown は すき間（親）のまま、本物の click だけが 6 へ来る。札（.g4、onclick）も同じ
  await p.evaluate(() => { window.sw = null; window.addEventListener('pointerdown', e => { if (!sw || !e.isTrusted) return; e.stopImmediatePropagation(); document.querySelector(sw).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: 70, clientY: 88, pointerId: e.pointerId })); }, true); });
  const S1 = async (html, sel, f) => { const mk = () => p.evaluate(([h, f]) => { document.querySelector('#g').innerHTML = h; if (f) Osu.on(document.querySelectorAll('#g button'), b => { w += b.dataset.c; }); else document.querySelectorAll('#g button').forEach(b => { b.onclick = () => { w += b.dataset.c; }; }); sw = null; }, [html, f]); await mk(); const a = await G(70, 50); await W(3100); await mk(); await p.evaluate(() => { sw = '#g'; }); const b = await G(70, 50); await p.evaluate(() => { sw = null; }); return [a, b]; }, BT = '<button data-c="6" style="position:absolute;top:20px;left:20px">6</button><button data-c="0" style="position:absolute;top:92px;left:20px">0</button>';
  is('すき間から寄せられた click は入れない（数字）', await S1(BT, '', 1), [['6', 0], ['', 1]]); is('すき間から寄せられた click は入れない（選ぶ札）', await S1(BT, '', 0), [['6', 0], ['', 1]]);
  await W(3100); await p.evaluate(() => { w = ''; }); await T('touchStart', [{ x: 70, y: 50, id: 71 }]); await W(40); await T('touchStart', [{ x: 70, y: 50, id: 71 }, { x: 600, y: 600, id: 72 }]); await W(40); await T('touchEnd', []); await p.evaluate(() => document.querySelector('#g').remove());
  // レースの数字（race.js の keypad をそのまま動かす）
  const src = rd('race/race.js'), a = src.indexOf('function keypad('), b = src.indexOf('// old：', a);
  await p.evaluate(src => { const yo = (k, a) => a[0][0] + a[1][0] + a[0][1], F = t => t, esc = t => t, keypad = new Function('yo', 'F', 'esc', src + ';return keypad')(yo, F, esc); window.r = []; const d = document.querySelector('#a'); d.innerHTML = '<style>#a button{position:static;width:100px}</style><div id="k"></div>'; keypad(document.querySelector('#k'), { q: '6まいと 8まいで？', c: ['14まい'] }, ['', 'まい'], v => r.push(v)); }, src.slice(a, b));
  const c = async k => p.evaluate(k => { const q = document.querySelector(`[data-y="${k}"]`).getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, k), P = [await c('1'), await c('4'), await c('決定')].map((q, i) => ({ ...q, id: 20 + i }));
  await T('touchStart', [P[0]]); await W(30); await T('touchStart', [P[0], P[1]]); await W(30); await T('touchEnd', []); await W(80); await T('touchStart', [P[2]]); await W(40); await T('touchEnd', []); await W(120);
  is('レースの数字：指が重なっても 14', await p.evaluate(() => r), ['14まい']);
  // 欄が2つ（7 あまり 1）：「次」を離す前に、別の指で数字をさわる
  await p.evaluate(src => { const yo = (k, a) => a[0].map((f, i) => f + (a[1][i] || '')).join(''), F = t => t, esc = t => t, keypad = new Function('yo', 'F', 'esc', src + ';return keypad')(yo, F, esc); window.r = []; keypad(document.querySelector('#k'), { q: '29 ÷ 4 は？', c: ['7 あまり 4'] }, ['', ' あまり ', ''], v => r.push(v)); }, src.slice(a, b));
  const S = async (k, id) => ({ ...await c(k), id }), n = await S('決定', 52), four = await S('4', 53);
  await T('touchStart', [await S('7', 51)]); await T('touchEnd', []); await W(60); await T('touchStart', [n]); await W(20); await T('touchStart', [n, four]); await W(20); await T('touchEnd', []); await W(100); await T('touchStart', [{ ...n, id: 54 }]); await W(20); await T('touchEnd', []); await W(100);
  is('欄が2つ：「次」を離す前に数字', await p.evaluate(() => r), ['7 あまり 4']);
  await br.close(); console.log(ng ? 'NG ' + ng : 'ぜんぶ ok'); process.exit(ng ? 1 : 0);
})();
