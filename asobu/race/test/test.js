// 走りの自動の試し：node asobu/race/test/test.js  … 遊び方のちがう人で何回も走らせ、止まらない・順位が片寄らない・問題が出ることを確かめる
'use strict';
const C = require('../core.js'), Q = require('../../js/quiz.js'), fs = require('fs'), path = require('path');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('×', m); } };
function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// 遊び方：hands off（何もしない）・kid（ゆっくり直す、問題は7割）・good（ドリフトも使う）・wild（でたらめ）
const go = (g, want, k) => { const m = g.me, a = g.T.at(m.s + 12), t = g.T.pos(m.s + 12, want), h = Math.atan2(t.x - m.x, t.z - m.z), d = Math.atan2(Math.sin(m.h - h), Math.cos(m.h - h)); return Math.max(-1, Math.min(1, g.assist ? (want - m.o) * k : d * 3.2)); };   // ねらう横の位置へ ハンドルを切る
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
  for (const assist of [true, false]) for (const bot of Object.keys(BOT)) for (const level of [0, 1, 2]) {
    if (!assist && bot === 'none') continue; const S = { rank: 0, time: 0, hit: 0, wall: 0, q: 0, right: 0, off: 0, dash: 0 }, N = 12;
    for (let s = 1; s <= N; s++) {
      const r = rng(s * 7919 + level), g = C.make({ course: J, racers: ['boy', 'unicorn', 'phoenix', 'ghost', 'grass', 'water'], level, assist, quiz: () => Q.make(4, r), rand: r }), m = {}; g.go(); let n = 0, off = 0;
      while (!g.over && n < 60 * 260) { g.step(1 / 60, BOT[bot](g, r, m)); n++; if (g.me.off) off++; for (const e of g.events) { if (e.t === 'hit' && e.k === 0) S.hit++; if (e.t === 'wall') S.wall++; if (e.t === 'boost') S.dash++; } g.events.length = 0; for (const k of g.karts) if (!isFinite(k.x + k.z + k.v + k.o)) { ok(false, c + bot + 'の位置がこわれた'); n = 1e9; break; } }
      ok(g.over, `${c} ${bot} がゴールできない（${Math.round(g.me.s)}/${Math.round(g.T.len * 3)}）`); const R = g.result(); S.rank += R.rank; S.time += R.time; S.q += R.total; S.right += R.right; S.off += off / n; ok(R.total === 6, `${c} ${bot} 問題の数 ${R.total}`); ok(R.log.every(x => x.ok === (x.pick === x.q.a)), '答えの記録');
    }
    console.log(c, assist ? 'おたすけ' : 'じぶんで', bot, ['やさしい', 'ふつう', 'むずかしい'][level], '順位', (S.rank / N).toFixed(1), '秒', Math.round(S.time / N), '当たり', (S.hit / N).toFixed(1), 'かべ', (S.wall / N).toFixed(1), '道の外', Math.round(S.off / N * 100) + '%', '加速', (S.dash / N).toFixed(1), '正解', (S.right / N).toFixed(1));
  }
}
console.log(bad ? '× ' + bad + '件' : 'すべて○'); process.exit(bad ? 1 : 0);
