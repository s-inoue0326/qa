// レースの「あそびかたの動画」を撮る：本物のレースを自動で動かし、指の絵を重ねて、短い動画（mp4）にする。画面を直したら、もう一度動かすだけで撮り直せる
//   node asobu/race/douga/toru.js solo ／ small（5・6さい）
//   できる物：asobu/race/douga/名前.mp4（音なし・640×400・毎秒15枚）と、場面の区切り（douga.js の at を書きかえる）。撮り直したら douga.js の V を1つ上げる
//   時間は Playwright の時計で1コマずつ進めるので、遅いパソコンでも同じ動画になる。要る物：Playwright（環境変数 PLAYWRIGHT＝置き場所、CHROME＝ブラウザの場所）と ffmpeg。OUT と SHOT=15 を渡すと、15枚ごとに写真も残す
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.join(__dirname, '../../..'), name = process.argv[2] || 'solo', small = name === 'small', FPS = 15, W = 800, H = 500;
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
// 画面の中で動く腕。1コマごとに yield する。'cut'＝場面の区切り、'skip'＝撮らない
function arm(small) {
  const DT = 1 / 15, $ = q => document.querySelector(q), h = document.createElement('div'), r = document.createElement('div'), css = document.createElement('style');
  css.textContent = '.rc .rc-bk,.rc .rc-ps,.rc .rc-fh,.rc .rc-n2{display:none!important}.dg-h{position:fixed;left:0;top:0;width:84px;height:104px;z-index:999;pointer-events:none;filter:drop-shadow(0 4px 3px rgba(20,12,40,.45))}.dg-r{position:fixed;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:7px solid #ff2e88;z-index:998;pointer-events:none;opacity:0}'; document.head.appendChild(css);
  h.className = 'dg-h'; r.className = 'dg-r'; h.innerHTML = '<svg viewBox="-3 0 58 66"><path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3.4" stroke-linejoin="round"/></svg>'; h.style.opacity = 0; document.body.append(r, h);
  const F = { x: 0, y: 0, on: false, u: 9, seen: false }, R = Race.now, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ev = t => { if (t === 'pointerdown') F.el = document.elementFromPoint(F.x, F.y) || document.body; F.el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 91, pointerType: 'touch', isPrimary: true, clientX: F.x, clientY: F.y, buttons: t === 'pointerup' ? 0 : 1 })); };
  const at = (x, y) => { F.x = x; F.y = y; F.seen = true; if (F.on) ev('pointermove'); }, down = () => { F.on = true; F.u = 0; ev('pointerdown'); }, up = () => { if (F.on) { F.on = false; ev('pointerup'); } };
  const mid = q => { const b = (typeof q === 'string' ? $(q) : q).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  function* wait(s) { for (let i = 0; i < s / DT; i++) yield; }
  function* move(x, y, s) { const x0 = F.seen ? F.x : x + 60, y0 = F.seen ? F.y : y + 90, n = Math.round(s / DT); for (let i = 1; i <= n; i++) { let u = i / n; u = u * u * (3 - 2 * u); at(x0 + (x - x0) * u, y0 + (y - y0) * u); yield; } }
  function* skip(f) { while (!f()) yield 'skip'; }
  // 車を置く。ほかの車は、前と後ろへ散らす
  function put(s, v, ahead, lead) { const g = R.g, T = g.T; g.karts.forEach((k, i) => { const z = i ? s + (i <= ahead ? (lead || 7) + i * 6 : -4 - i * 5) : s, o = i ? [0, 3, -3, 4, -4, 1][i] : 0, q = T.pos(z, o); Object.assign(k, { s: z, o, x: q.x, y: q.y, z: q.z, h: q.h, i: q.i, v, boost: 0, spin: 0, safe: 0, drift: 0, item: null, item2: null, lane: o, trail: false, air: false }); }); g.things.length = 0; g.boxes.concat(g.stars).forEach(b => { b.off = 0; }); R.view.reset(); }
  const road = () => { if (R.g.me.off) throw new Error('道の外へ出た。手本にならないので撮り直す'); };
  // 道の先のねらう所へ、左の丸を指で動かして曲がる。本物の入力だけで走る
  let ring = null; function* hold() { ring = mid('.rc-ring'); yield* move(ring[0], ring[1], 0.4); down(); yield; }
  function steer(o, k) { const g = R.g, me = g.me, a = g.T.pos(me.s + 14, o || 0), w = wrap(Math.atan2(a.x - me.x, a.z - me.z) - me.h), st = Math.max(-1, Math.min(1, -w * (k || 2.4))), m = $('.rc-ring').offsetWidth * 0.36; const x = ring[0] + st * m; at(F.x + (x - F.x) * 0.55, ring[1]); }
  function* run(s, o, k) { for (let i = 0; i < s / DT; i++) { steer(o, k); road(); yield; } }
  // 5・6さい用：道の曲がりは車が自分で曲がるので、右や左へ よる分だけ指を動かす
  function* lean(s, o) { for (let i = 0; i < s / DT; i++) { const me = R.g.me, A = z => { const q = R.g.T.pos(me.s + 14, z); return Math.atan2(q.x - me.x, q.z - me.z); }, st = Math.max(-1, Math.min(1, -wrap(A(o) - A(me.o)) * 7)), m = $('.rc-ring').offsetWidth * 0.36; at(F.x + (ring[0] + st * m - F.x) * 0.5, ring[1]); road(); yield; } }
  function* tapL() { const p = mid('.rc-bL'); up(); yield* move(p[0], p[1], 0.35); down(); yield; yield; up(); yield; }
  function* play() {
    const step = R.g.T.step; yield* skip(() => $('.rc-ask [data-i]')); yield* wait(small ? 0.8 : 0.6);
    // 1 問題。合っている札をさわる
    const q = R.snap().q, b = document.querySelectorAll('.rc-ask [data-i]')[q.c.indexOf(q.a)], p = mid(b); yield* move(p[0], p[1], 0.7); down(); yield; b.click(); yield; up(); F.seen = false; yield* wait(2.1);   // 問題の箱が消えて、自分の車が前へ進む所まで
    // のこりの問題と、数える前の手本は撮らない
    while (R.mode !== 'count') { const l = document.querySelectorAll('.rc-ask [data-i]:not([disabled])'); if (l.length) { const z = R.snap().q; z && l[z.c.indexOf(z.a)].click(); } else { const go = $('.rc-ask .rc-c .go'); go && go.click(); } yield 'skip'; }
    yield* skip(() => $('.rc-msg').textContent.trim() === '3'); yield 'cut';
    // 2 「2」が出たら Aを押したまま、スタートダッシュ
    const a = mid('.rc-bA'); yield* move(a[0], a[1], 0.7); while ($('.rc-msg').textContent.trim() !== '2') yield; yield; down(); while (R.mode === 'count') yield; if (!(R.g.me.boost > 0)) throw new Error('スタートダッシュになっていない'); yield* wait(1.2); up(); F.seen = false;
    const g = R.g; g.lits[0].fill(true);
    const msgOff = () => { const m = $('.rc-msg'); m && m.classList.remove('show'); };
    if (small) { put(g.T.len + 100 * step, 17, 3); msgOff(); yield 'skip'; yield 'cut'; yield* wait(0.3); yield* hold(); yield* lean(1.2, -4); yield* lean(1.2, 4); up(); F.seen = false; }
    else {
      // 3 曲がる
      up(); put(g.T.len + 176 * step, 20, 3); msgOff(); yield 'skip'; yield 'cut'; yield* hold(); yield* run(2.7, 0, 2.6);
      // 4 箱をとって、L
      up(); put(g.T.len + 337 * step - 30, 19, 2, 32); msgOff(); yield 'skip'; yield 'cut'; yield* hold(); for (let i = 0; i < 40 && !g.me.item; i++) { steer(0); yield; }
      if (!g.me.item) throw new Error('箱を取れていない'); g.me.item = 'boulder'; g.me.roll = 0.5; while (g.me.roll > 0) { steer(0); yield; } yield* run(0.2, 0); yield* tapL(); F.seen = false; yield* wait(1);
    }
    // 5 ゴール
    g.karts.forEach(k => { k.lap0 = 0; }); put(g.T.len * g.laps - 34, 21, 0); msgOff(); yield 'skip'; yield 'cut'; yield* wait(3);
  }
  const it = play(); window.DGF = () => { F.u += DT; h.style.opacity = F.seen ? 1 : 0; h.style.transform = `translate(${F.x - 32}px,${F.y - 8}px) scale(${F.on ? 0.92 : 1.04})`; const u = F.u / 0.45; r.style.left = F.x + 'px'; r.style.top = F.y + 'px'; r.style.opacity = u < 1 ? 1 - u : 0; r.style.transform = `scale(${0.5 + u})`; document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = (+a.currentTime || 0) + DT * 1000; } catch (e) {} }); const z = it.next(); return z.done ? 'end' : z.value || ''; };
}
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); })); await new Promise(ok => s.listen(0, ok));
  const b = await chromium.launch(Object.assign({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, process.env.CHROME ? { executablePath: process.env.CHROME } : {}));
  const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 400))); await p.addInitScript(() => { let r = 11; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647; Object.defineProperty(window, 'Annai', { get: () => undefined, set() {} }); });   // 撮る時は、始まりの案内を出さない
  await p.clock.install(); await p.goto('http://127.0.0.1:' + s.address().port + '/asobu/race/index.html'); await p.addScriptTag({ url: '/asobu/js/chiisai.js' }); await p.waitForFunction(() => window.Race && Race.now);
  await p.evaluate(small => { Race.now.close(); let i = 0; const Q = [['8 ＋ 5 は？', '13', '12', '14', '3'], ['7 ＋ 6 は？', '13', '12', '14', '11'], ['9 ＋ 4 は？', '13', '12', '14', '15'], ['6 ＋ 5 は？', '11', '12', '10', '13']]; Race.open({ who: 'boy_fudan', course: 'sakura', small, still: false, store: { get: () => null, set() {} }, onAnswer() {}, onResult: () => '', quiz: () => { if (small) { const x = Chiisai.make('kazu', 0, Math.random), c = x.op.map(o => /^<b>(\d+)/.exec(o.h)[1]); return { small: 'kazu', k: x.key, x, say: x.say, q: x.show.join(''), c, a: c[x.op.findIndex(o => o.a)] }; } const q = Q[i++ % 4]; return { q: q[0], a: q[1], c: [q[2], q[1], q[3], q[4]] }; } }); }, small);
  await p.waitForFunction(() => Race.now.view && Race.now.view.ok && !document.querySelector('.rc-load'), null, { timeout: 90000 }); await p.evaluate(() => { document.querySelector('[data-go]').click(); }); await p.waitForSelector('.rc-ask [data-i]', { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.clock.pauseAt(new Date(Date.now() + 600000)); await p.evaluate(`(${arm})(${small})`);
  const out = path.join(__dirname, name + '.mp4'), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=640:400:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'slow', '-crf', '31', '-g', '15', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const at = [0]; let n = 0, k = 0; for (; n < FPS * 30 && k < 3000; k++) { const r = await p.evaluate(() => DGF()); if (r === 'end') break; if (r === 'cut') at.push(+(n / FPS).toFixed(2)); await p.clock.fastForward(1000 / FPS); if (r === 'skip') { await p.waitForTimeout(3); continue; } const j = await p.screenshot({ type: 'jpeg', quality: 92 }); if (process.env.SHOT && n % +process.env.SHOT === 0) fs.writeFileSync(path.join(process.env.OUT || '/tmp', name + '_' + String(n).padStart(3, '0') + '.jpg'), j); if (!ff.stdin.write(j)) await new Promise(ok => ff.stdin.once('drain', ok)); n++; }
  ff.stdin.end(); await new Promise(ok => ff.on('close', ok)); at.push(+(n / FPS).toFixed(2)); await b.close(); s.close();
  const f = path.join(__dirname, 'douga.js'); if (fs.existsSync(f)) { const t = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, t.replace(new RegExp('(\\n    ' + name + ': \\{ at: )\\[[^\\]]*\\]'), (_, a) => a + '[' + at.join(', ') + ']')); }
  console.log(name, n + '枚', at.join(' '), Math.round(fs.statSync(out).size / 1024) + 'KB'); process.exit();
})().catch(e => { console.log('NG', e.message); process.exit(1); });
