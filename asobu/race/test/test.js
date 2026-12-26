// 走りの自動の試し：node asobu/race/test/test.js  … 遊び方のちがう人で何回も走らせ、止まらない・順位が片寄らない・問題が出ることを確かめる
'use strict';
const C = require('../core.js'), Q = require('../../js/quiz.js'), fs = require('fs'), path = require('path');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('×', m); } };
function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// 遊び方：hands off（何もしない）・kid（ゆっくり直す、問題は7割）・good（ドリフトも使う）・wild（でたらめ）
const go = (g, want, k) => { const m = g.me, a = g.T.at(m.s + 12), t = g.T.pos(m.s + 12, want), h = Math.atan2(t.x - m.x, t.z - m.z), d = Math.atan2(Math.sin(m.h - h), Math.cos(m.h - h)); return Math.max(-1, Math.min(1, g.assist === 2 ? (want - m.o) * k : d * (g.assist ? k * 5 : 3.2))); };   // ねらう横の位置へ ハンドルを切る
const BOT = {
  none: () => ({}),
  mid: (g) => ({ steer: go(g, 0, 0.4) }),   // まん中を走るだけ
  kid: (g, r, m) => { const k = g.me, G = g.gates.find(x => x.q); if (G && m.q !== G.q) { m.q = G.q; m.lane = r() < 0.7 ? G.q.c.indexOf(G.q.q.a) : Math.floor(r() * 3); } const want = G ? (m.lane - 1) * C.R.lanes : Math.sin(g.time * 0.7) * 3; return { steer: go(g, want, 0.3), item: r() < 0.01 }; },
  miss: (g, r, m) => { const k = g.me, G = g.gates.find(x => x.q); if (G && m.q !== G.q) { m.q = G.q; m.lane = (G.q.c.indexOf(G.q.q.a) + 1 + Math.floor(r() * 2)) % 3; } return { steer: go(g, G ? (m.lane - 1) * C.R.lanes : Math.sin(g.time * 0.7) * 3, 0.3), item: r() < 0.01 }; },   // 問題を ぜんぶ まちがえる
  good: (g, r, m) => { const k = g.me, G = g.gates.find(x => x.q), q = g.T.at(k.s + 14), want = G ? (G.q.c.indexOf(G.q.q.a) - 1) * C.R.lanes : -q.cur * 60; const s = go(g, want, 0.5); const dr = Math.abs(q.cur) > 0.024 && Math.abs(k.o) < 5 && !(G && Math.abs(G.s - k.s % g.T.len) < 40); return (dr || k.drift && !k.lv && Math.abs(k.o) < 5.5) && k.lv < 2 ? { steer: k.drift ? Math.max(-1, Math.min(1, -k.o * 0.35)) : -Math.sign(q.cur), drift: true, item: r() < 0.03 } : { steer: s, item: r() < 0.03 }; },
  wild: (g, r, m) => { if (!m.t || g.time > m.t) { m.t = g.time + r() * 1.2; m.i = { steer: r() * 2 - 1, drift: r() < 0.4, brake: r() < 0.15, item: r() < 0.3 }; } return m.i; }
};
for (const c of process.argv[2] ? [process.argv[2]] : ['shima', 'yuki']) {
  const J = JSON.parse(fs.readFileSync(path.join(__dirname, '../m/' + c + '.json'), 'utf8'));
  for (const assist of [1, 0, 2]) for (const bot of Object.keys(BOT)) for (const level of [0, 1, 2]) {
    if (!assist && bot === 'none') continue; const S = { rank: 0, time: 0, hit: 0, wall: 0, q: 0, right: 0, off: 0, dash: 0 }, N = 12;
    for (let s = 1; s <= N; s++) {
      const r = rng(s * 7919 + level), g = C.make({ course: J, racers: ['boy', 'unicorn', 'phoenix', 'ghost', 'grass', 'water'], level, assist, quiz: () => Q.make(4, r), rand: r }), m = {}; g.go(); let n = 0, off = 0;
      while (!g.over && n < 60 * 260) { g.step(1 / 60, BOT[bot](g, r, m)); n++; if (g.me.off) off++; for (const e of g.events) { if (e.t === 'hit' && e.k === 0) S.hit++; if (e.t === 'wall') S.wall++; if (e.t === 'boost') S.dash++; } g.events.length = 0; for (const k of g.karts) if (!isFinite(k.x + k.z + k.v + k.o)) { ok(false, c + bot + 'の位置がこわれた'); n = 1e9; break; } }
      ok(g.over, `${c} ${bot} がゴールできない（${Math.round(g.me.s)}/${Math.round(g.T.len * 3)}）`); const R = g.result(); S.rank += R.rank; S.time += R.time; S.q += R.total; S.right += R.right; S.off += off / n; ok(R.total === 6, `${c} ${bot} 問題の数 ${R.total}`); ok(R.log.every(x => x.ok === (x.pick === x.q.a)), '答えの記録');
    }
    console.log(c, ['じぶんで', 'おたすけ', 'おまかせ'][assist], bot, ['やさしい', 'ふつう', 'むずかしい'][level], '順位', (S.rank / N).toFixed(1), '秒', Math.round(S.time / N), '当たり', (S.hit / N).toFixed(1), 'かべ', (S.wall / N).toFixed(1), '道の外', Math.round(S.off / N * 100) + '%', '加速', (S.dash / N).toFixed(1), '正解', (S.right / N).toFixed(1));
  }
}
// ---- 技が決まりどおりに出るか ----
{
  const J = JSON.parse(fs.readFileSync(path.join(__dirname, '../m/shima.json'), 'utf8')), T = C.track(J), R = C.R;
  const mk = (o) => { const r = rng(5), g = C.make(Object.assign({ course: J, racers: ['boy', 'unicorn', 'phoenix', 'ghost', 'grass', 'water'], level: 0, assist: 0, quiz: () => Q.make(4, r), rand: r }, o)); g.karts.slice(1).forEach((k, i) => { k.s = 500 + i * 9; }); return g; };   // 相手は遠くへ
  const put = (g, s, o) => { const q = T.pos(s, o), k = g.me; Object.assign(k, { x: q.x, y: q.y, z: q.z, h: q.h, i: q.i, s, o: o, v: 25 }); };
  const run = (g, sec, inp) => { const ev = []; for (let i = 0; i < sec * 60; i++) { g.step(1 / 60, typeof inp === 'function' ? inp(i / 60) : inp || {}); ev.push(...g.events); g.events.length = 0; } return ev; }, why = ev => ev.filter(e => e.t === 'boost').map(e => e.why);
  let g = mk({ auto: false }); g.go(); run(g, 1); ok(g.me.v < 0.1, '技：アクセルをはなしても走る'); run(g, 1, { go: true }); ok(g.me.v > 8, '技：A で走らない'); run(g, 3, { brake: true }); ok(g.me.v < -4, '技：B でバックしない');
  g = mk(); g.go(2); const v2 = (run(g, 0.5), g.me.v); g = mk(); g.go(0); const v0 = (run(g, 0.5), g.me.v); g = mk(); g.go(-1); const vm = (run(g, 0.5), g.me.v); ok(v2 > v0 * 2 && vm < 0.1, '技：スタートの加速 ' + [v2, v0, vm]);
  const flat = 160; for (const [sec, n, as] of [[1.0, 1, 0], [2.0, 2, 0], [3.4, 3, 0], [3.4, 2, 1]]) { g = mk({ assist: as }); g.go(); put(g, flat, 0); let top = 0; run(g, 0.05, { steer: 0 }); for (let i = 0; i < (sec + 0.3) * 60; i++) { g.step(1 / 60, { steer: 0.45, drift: true }); g.me.v = 25; const p = T.pos(flat, 0); g.me.x = p.x; g.me.z = p.z; g.me.h = p.h; g.me.i = p.i; g.me.s = flat; top = Math.max(top, g.me.lv); } g.events.length = 0; const w = why(run(g, 0.1)); ok(top === n && w[0] === 'drift' + n, `技：ミニターボ ${sec}秒 → ${top}・${w}`); }
  g = mk(); g.go(); put(g, flat, 0); let e = run(g, 0.5, { drift: true }); ok(e.some(x => x.t === 'hop') && !e.some(x => x.t === 'drift'), '技：まっすぐの R は ジャンプだけ');
  const rp = J.ramps[0][0] * T.step, ro = J.ramps[0][1]; for (const [at, want] of [[null, 0], [0.15, 1], [-0.1, 1], [0.6, 0]]) { g = mk({ assist: 2 }); g.go(); put(g, rp - 12, ro); let jt = null; e = []; for (let i = 0; i < 180; i++) { const q = T.pos(g.me.s, ro); g.me.x = q.x; g.me.z = q.z; g.me.h = q.h; const eta = (rp + 2.2 - g.me.s) / g.me.v, now = jt == null ? -eta : i / 60 - jt; g.step(1 / 60, { drift: at != null && now >= at && now < at + 0.1 }); if (g.events.some(x => x.t === 'jump')) jt = i / 60; e.push(...g.events); g.events.length = 0; } ok(e.some(x => x.t === 'jump') && why(e).includes('trick') === !!want, `技：ジャンプ台で R（${at}秒）→ ${why(e)}`); }
  g = mk({ assist: 2 }); g.go(); put(g, flat, 0); const a = g.karts[1]; e = []; for (let i = 0; i < 120; i++) { a.s = g.me.s + 8; a.o = g.me.o; a.v = 25; g.step(1 / 60, {}); e.push(...g.events); g.events.length = 0; } ok(why(e).includes('draft'), '技：前の車の後ろで加速しない');
  // 後ろに構えて守る・後ろへ・前へ
  const roll = () => { const p = T.pos(flat, 0); g.things.push({ t: 'boulder', s: g.me.s - 14, o: g.me.o, v: 42, by: 1, age: 0, life: 5 }); };
  for (const hold of [true, false]) { g = mk({ assist: 2 }); g.go(); put(g, flat, 0); g.me.item = 'toy'; run(g, 0.1, { item: hold }); roll(); e = run(g, 1, { item: hold }); ok(e.some(x => x.t === 'hit' && x.k === 0) === !hold && e.some(x => x.t === 'block') === hold, '技：構えて守る ' + hold); }
  for (const [it, inp, f] of [['toy', {}, false], ['toy', { up: true }, true], ['boulder', {}, true], ['boulder', { down: true }, false]]) { g = mk(); g.go(); put(g, flat, 0); g.me.item = it; g.me.item2 = 'rocket'; run(g, 0.2, { item: true }); ok(g.me.trail, '技：L で構えない'); run(g, 0.05, inp); const t = g.things[0]; ok(t && (t.s > g.me.s) === f && g.me.item === 'rocket', `技：${it} ${JSON.stringify(inp)} の向き`); }
  g = mk(); g.go(); put(g, flat, 0); g.me.item = 'rocket'; run(g, 0.1, { item: true }); ok(g.me.boost > 0 && !g.me.item, '技：ロケットは押してすぐ');
  console.log('技の点検が終わり');
}
console.log(bad ? '× ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
