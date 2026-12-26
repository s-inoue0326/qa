// node asobu/test/bgm/make.js [曲の名前…] … song.js の曲を音にして bgm/*.mp3 を作り、js/music.js に貼る LOOP の数を出す（ffmpeg が いる）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const out = path.join(__dirname, '../../bgm'), loop = {};
(async () => {
  const b = await chromium.launch(), open = async () => { const p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ path: path.join(__dirname, 'song.js') }); return p; };
  const p0 = await open(), names = process.argv.length > 2 ? process.argv.slice(2) : await p0.evaluate(() => Object.keys(Song.SONG)); fs.mkdirSync(out, { recursive: true });
  const todo = names.slice(), work = async () => { const p = await open(); for (let n; (n = todo.shift());) {
    const r = await p.evaluate(async n => { const r = await Song.render(n), L = r.b.getChannelData(0), R = r.b.getChannelData(1), I = new Int16Array(L.length * 2); let pk = 0, s = 0; for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); s += L[i] * L[i]; } const k = 0.89 / pk; for (let i = 0; i < L.length; i++) { I[i * 2] = L[i] * k * 32767; I[i * 2 + 1] = R[i] * k * 32767; } let o = ''; const u = new Uint8Array(I.buffer); for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768)); return { loop: r.loop, pk, rms: Math.sqrt(s / L.length) * k, o: btoa(o) }; }, n);
    const raw = path.join(os.tmpdir(), 'bgm_' + n + '.raw'); fs.writeFileSync(raw, Buffer.from(r.o, 'base64')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', raw, '-af', 'volume=' + (0.14 / r.rms).toFixed(3) + ',alimiter=limit=0.9:level=false', '-ar', '44100', '-b:a', '96k', path.join(out, n + '.mp3')]);
    loop[n] = r.loop.map(x => +x.toFixed(4)); console.log(n, 'peak', r.pk.toFixed(2), 'rms', r.rms.toFixed(3), fs.statSync(path.join(out, n + '.mp3')).size); } };
  await Promise.all([work(), work(), work()]); await b.close(); console.log(JSON.stringify(loop));
})();
