// あそびかたの動画を撮る：本当の遊びの画面を 自動で動かし、指の絵を重ねて、短い動画（mp4）にする。画面を直したら、もう一度これを動かすだけで撮り直せる。
//   node asobu/mini/douga/toru.js 遊びの名前 [k]     k＝5・6さいの設定で撮る
//   できる物：asobu/mini/douga/名前.mp4（音なし・640×400・毎秒15枚）と、場面の区切り（douga.js の at を書きかえる）
//   場面は nagare.js。要る物：Playwright（環境変数 PLAYWRIGHT＝置き場所）と ffmpeg
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.join(__dirname, '../../..'), [, , id, k] = process.argv, FPS = 15, W = 800, H = 500, name = id + (k ? '_k' : '');
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.glb': 'model/gltf-binary', '.webp': 'image/webp' }, N = require('./nagare.js')[name];
if (!N) { console.log('nagare.js に ' + name + ' がありません'); process.exit(1); }
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); })); await new Promise(ok => s.listen(0, ok));
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { try { localStorage.setItem('ar-look', '1'); localStorage.setItem('densetsu', JSON.stringify(new Proxy({}, {}))); } catch (e) {} let r = 7; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647; });   // でたらめの数を そろえる＝撮り直しても 同じ画面
  await p.goto('http://127.0.0.1:' + s.address().port + '/asobu/mini/index.html?g=2' + (k ? '&s=1' : '')); await p.waitForFunction(() => window.Mini && Mini.now && document.querySelector('.mi-hub'), null, { timeout: 60000 });
  await p.evaluate(kami => { Mini.hold = true; window.DG = { n: 0 }; if (kami) DG.kami = kami; }, N.kami || null);
  await p.addScriptTag({ path: path.join(__dirname, 'ude.js') });
  await p.evaluate(i => DG.open(i), id); await p.waitForFunction(() => window.DG.run(), null, { timeout: 90000 }); await p.waitForTimeout(300);
  await p.evaluate(f => DG.begin(f), N.f.toString());
  const out = path.join(__dirname, name + '.mp4'), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=640:400:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'slow', '-crf', '30', '-g', '15', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const at = [0]; let n = 0; for (; n < FPS * 30; n++) { const r = await p.evaluate(dt => DG.frame(dt), 1 / FPS); if (r === 'end') break; if (r === 'skip') { n--; await p.waitForTimeout(1); continue; } if (r === 'cut') at.push(+(n / FPS).toFixed(2)); await p.waitForTimeout(5); const j = await p.screenshot({ type: 'jpeg', quality: 92 }); if (process.env.SHOT && n % +process.env.SHOT === 0) fs.writeFileSync(path.join(process.env.OUT || '/tmp', name + '_' + String(n).padStart(3, '0') + '.jpg'), j); if (!ff.stdin.write(j)) await new Promise(ok => ff.stdin.once('drain', ok)); }
  ff.stdin.end(); await new Promise(ok => ff.on('close', ok)); at.push(+(n / FPS).toFixed(2)); await b.close(); s.close();
  const f = path.join(__dirname, 'douga.js'); let t = fs.readFileSync(f, 'utf8'); t = t.replace(new RegExp('(\\n    ' + name + ': \\{ at: )\\[[^\\]]*\\]'), (_, a) => a + '[' + at.join(', ') + ']'); fs.writeFileSync(f, t);
  console.log(name, n + '枚', at.join(' '), Math.round(fs.statSync(out).size / 1024) + 'KB'); process.exit();
})().catch(e => { console.log('NG', e.message); process.exit(1); });
