// 海の中のコースの点検：しんじゅが とびらの手前で取れるか・石や宝や門へ行けるか・海の外へ出ないか・進み方。node asobu/mini/test/umi.js
require('../heya_core.js'); require('../umi_core.js'); const C = globalThis.UmiCore, Y = globalThis.HeyaCore; let bad = 0; const ok = (n, v, m) => { if (!v) { bad++; console.log('だめ', n, m === undefined ? '' : m); } }, kana = s => s.replace(/[一-龥々]+《[ぁ-ん]+》/g, '');
C.COURSE.forEach((c, i) => {
  const a = C.reach(c, true), b = C.reach(c, false), G = b.g.G, w = c.id + ' ', pos = (u, s, h) => { const p = G.at(u, s); return [p.x, b.g.floor(p.x, p.z) + h, p.z]; }, near = (r, p) => { for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (r.has(p[0] + x * 0.8, p[1] + y * 0.8, p[2] + z * 0.8)) return true; return false; };
  ok(w + 'しんじゅ 5つ', c.pearl.length === 5); c.pearl.forEach((q, j) => ok(w + 'しんじゅ' + j, near(a, pos(...q)), pos(...q)));
  c.gems.forEach((q, j) => { ok(w + '石' + j, Y.GEM[q[0]] && near(b, pos(q[1], q[2], q[3])), q); }); Object.keys(c.box).forEach(g => ok(w + '宝', Y.GEM[g], g)); ok(w + '生き物', near(b, pos(...c.iki.at)));
  const zg = b.g.gate(c.goal), zd = b.g.gate(c.door); ok(w + '門', b.has(zg, 3, c.goal), zg); ok(w + '閉じると 門へ行けない', !a.has(zg, 3, c.goal)); ok(w + 'とびら', b.has(zd, 3, c.door) && a.has(zd, 3, c.door + 1), zd);
  const out = Object.keys(b.all).filter(k => { const [x, , z] = k.split(',').map(Number); return x <= C.X0 + 1 || x >= C.X1 - 2 || z >= C.Z1 - 2; }); ok(w + '海の外', !out.length, out.length + ' ' + out.slice(0, 3).join(' '));
  c.foe.forEach(f => ok(w + '敵', near(b, pos(f[1], f[2], f[3] + 0.5)), f)); ok(w + '始まりに 敵がいない', c.foe.every(f => f[1] > 20)); ok(w + 'ふりがな', !/[一-龥々]/.test(kana(c.iki.t)), kana(c.iki.t)); ok(w + '深さの順', !i || c.m > C.COURSE[i - 1].m);
});
{ const d = Y.fix(); ok('はじめ', C.open(d, 0) && !C.open(d, 1) && C.next(d) === 0); C.sea(d).c.sango = 1; ok('次が開く', C.open(d, 1) && !C.open(d, 2) && C.next(d) === 1); C.COURSE.forEach(c => { d.sea.c[c.id] = 1; }); ok('ぜんぶ', C.next(d) === -1); ok('控えに残る', Y.fix(JSON.parse(JSON.stringify(d))).sea.c.miyako); }
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
