// 点検用：町の中の入口まで行って開く。M(p, 'hondana'｜'yasumi'｜'sensei')。はじめの画面にいる時は、紙を食べさせた後にして町へ入る。もう町にいる時は、そこから歩く
module.exports = async function (p, k) {
  var on = function () { return p.evaluate(function () { return !!(window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas); }); };
  if (!await on()) {
    await p.evaluate(async function () { var s = await GameSave.load(), d = new Date(), D = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); if (!s.small) s.km = { d: D }; s.sk = 0, s.pos = [18, 34]; delete s.live; s.hero.grade = s.hero.grade || 2; s.clear = Math.max(s.clear || 0, 8); s.told = s.gate = s.hero.won; s.warp = Object.assign({ w1: 1, w2: 1 }, s.warp); ['intro', 'walk', 'adv', 'craft', 'noau'].forEach(function (x) { s.seen[x] = 1; }); await GameSave.put(s); });
    await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(400); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; });
  }
  for (var i = 0; i < 16; i++) { await p.waitForTimeout(280); if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click({ timeout: 900 }).catch(function () {}); else if (i > 1) break; }
  await p.evaluate(async function (k) { var F = await (await fetch('data/tochi_kusa.json')).json(), e = F.ev.filter(function (x) { return x.kind === k || x.who === k; })[0]; Clock.boost = 6; Walk.now.go(e.at[0], e.at[1] + 1, e); }, k);
  await p.waitForSelector(k === 'hondana' ? '#hal,.hon-s,#hfm' : k === 'yasumi' ? '.ysv' : '.ov .row button,.talk'); await p.evaluate(function () { Clock.boost = 1; });
  if (k === 'sensei') { while (await p.locator('.talk').count()) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(260); } await p.waitForSelector('.ov .row button'); await p.locator('.ov .row button').first().click(); }
};
