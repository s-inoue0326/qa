// 「決めない」（l0）を、いつ iPad へ入れるか。enkaku.js の ask・put1 を、にせの中継と時計で通す。node asobu/test/kimenai.js
const vm = require('vm'), fs = require('fs'), src = fs.readFileSync(process.env.ENK || __dirname + '/../js/enkaku.js', 'utf8'); let ng = 0;
async function run(name, want, relay, hoka) {
  const iv = [], ls = {}, s = { v: 1, friend: 'p1', friends: ['p1'], hero: new Proxy({ lv: 35, lim: 35 }, { deleteProperty(o, k) { if (k === 'lim') keshi++; return delete o[k]; } }), opt: {}, at: 1 }; let keshi = 0, fight = true, n = 0, now = 1e12;
  const D = class extends Date { static now() { return now; } }, w = { console, Promise, Date: D, setTimeout: (f, ms) => ms === 3000 && String(f).includes('native') ? setTimeout(f, 1) : 0, setInterval: (f, ms) => { iv.push([ms, f]); }, localStorage: { getItem: k => ls[k] || '', setItem: (k, v) => { ls[k] = v; } }, addEventListener() {}, document: { hidden: false, addEventListener() {} }, indexedDB: { open() { return {}; } }, Keikaku: { can: () => true } };
  w.window = w; w.Hikae = { cred: async () => true, me: async () => ({ id: 'd', name: 'n' }), call: async (f, a) => relay(++n, a[0]) }; vm.createContext(w); vm.runInContext(src, w);
  w.Enkaku.start({ C: { kyou: () => '2027-01-01', matsu() {} }, save: () => s, id: () => 'main', all: async () => [{ id: 'main', v: s }], put: async () => true, ready: () => !fight, shown() {}, rest: () => true });
  const put1 = iv.find(x => x[0] === 700)[1], T = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 5; i++) { await w.Enkaku.now(); now += 25000; }   // 戦いの間に5回 返事が届く
  fight = false; for (let i = 0; i < 8; i++) { put1(); await T(8); now += 1000; } const ok = s.hero.lim === want && !!keshi === (want === undefined) && (!hoka || (s.en && s.en.log || []).some(x => x.id === hoka));   // 一度でも外れたら だめ（すぐ もどっても、その間に追い越すため）
  if (!ok) ng++; console.log(ok ? 'ok' : 'NG', name, s.hero.lim, n + '回');
}
const l0 = [{ id: 'oldl0aaa', who: 'main', c: { friend: 'l0' } }], oto = [{ id: 'autostop1', who: 'main', c: { austop: true } }], had = (x, id) => x.done.some(d => d.id === id);
(async () => {
  await run('戦いが終わる直前に選び直し（取り消し済み）', 35, k => k <= 5 ? { lim: {}, q: l0 } : { lim: { main: 35 }, q: [] }); await run('戦いが終わる直前に、2台目の親が選び直し（l0は残る）', 35, k => k <= 5 ? { lim: {}, q: l0 } : { lim: { main: 35 }, q: l0 });
  await run('数字が2回だけ抜けた', 35, k => k === 2 || k === 3 ? { lim: {}, q: l0 } : { lim: undefined, q: l0 }); await run('本当の解除', undefined, (k, x) => ({ lim: {}, q: had(x, 'oldl0aaa') ? [] : l0 }));
  await run('たずねて失敗が続いても、ほかの依頼は入る', 35, (k, x) => { if (k > 5) throw new Error('net'); return { lim: {}, q: l0.concat(had(x, 'autostop1') ? [] : oto) }; }, 'autostop1');
  console.log(ng ? 'NG ' + ng : '全部 ok'); process.exit(ng ? 1 : 0);
})();
