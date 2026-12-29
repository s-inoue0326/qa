// 旅の計算の点検：土地の形・光る物の場所・歩いて行けるか・行って帰る順番と記録・失敗しても家へもどる。node asobu/tochi/test/tabi.js
var C = require('../core.js'), T = require('../tabi.js'), G = require('../tabi_go.js'), bad = 0, ck = function (k, ok, v) { if (!ok) bad++; console.log((ok ? '○ ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); };
Object.keys(T.LAND).forEach(function (id) {
  var L = T.LAND[id], mk = function () { var W = C.make(null, { fill: function (c, a) { a.fill(0); } }); L.fill(W, C); return W; }, W = mk(), at = L.at.map(Math.floor); ck(id + ' 毎回 同じ形', W.pack() === mk().pack()); ck(id + ' 着く所は あいている', !W.id(at[0], at[1], at[2]) && !W.id(at[0], at[1] + 1, at[2]) && !!W.id(at[0], at[1] - 1, at[2]));
  var seen = {}, q = [[at[0], at[1], at[2]]], free = function (x, y, z) { return x >= 0 && z >= 0 && x < 32 && z < 32 && y < C.H - 1 && !W.id(x, y, z) && !W.id(x, y + 1, z); }; seen[q[0].join()] = 1;
  while (q.length) { var p = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { for (var y = p[1] + 1; y >= 1; y--) { var x = p[0] + d[0], z = p[2] + d[1]; if (free(x, y, z) && W.id(x, y - 1, z) && (y <= p[1] || !W.id(p[0], p[1] + 2, p[2]))) { var k = [x, y, z].join(); if (!seen[k]) { seen[k] = 1; q.push([x, y, z]); } break; } if (x < 0 || z < 0 || x > 31 || z > 31 || W.id(x, y, z)) { if (y <= p[1]) break; } } }); }
  var b = L.back, near = Object.keys(seen).some(function (k) { var a = k.split(','); return Math.hypot(+a[0] + 0.5 - b[0], +a[2] + 0.5 - b[1]) < b[2]; }); ck(id + ' 帰る所へ 歩いて行ける', near, Object.keys(seen).length); ck(id + ' 着いてすぐ 帰らされない', Math.hypot(L.at[0] - b[0], L.at[2] - b[1]) > b[2] + 1);
  ck(id + ' 光る物は ' + L.n1 + 'つ・ちがう場所・物の上', L.oreAt.length === L.n1 && new Set(L.oreAt.map(String)).size === L.n1 && L.oreAt.every(function (p) { return W.id(p[0], p[1], p[2]); }), L.oreAt.filter(function (p) { return !W.id(p[0], p[1], p[2]); }));
  var ng = L.oreAt.filter(function (p) { return !Object.keys(seen).some(function (k) { var a = k.split(',').map(Number); return Math.abs(a[0] - p[0]) + Math.abs(a[2] - p[2]) === 1 && Math.abs(a[1] - p[1]) <= 1; }); }); ck(id + ' 光る物の となりまで 歩いて行ける', !ng.length, ng);
});
(async function () {
  var log = [], clock = 0, day = '2026-12-29', d = {}, fail = false, home; globalThis.Tochi = { now: { tabi: function (id, o) { log.push(id === null ? '家' : id); if (id) { clock += 90000; home = o.onHome; setTimeout(home, 1); } } } };
  globalThis.TochiTetsu = { ride: function (a) { log.push('電車→' + a.to + (a.toi ? '？' : '')); return fail ? Promise.reject(new Error('ためし')) : Promise.resolve({ sec: 12, miss: a.toi ? 1 : 0, toi: a.toi }); } }; globalThis.TochiTobu = { fly: function (a) { log.push('飛行機→' + a.to + (a.again ? '2' : '')); return Promise.resolve({ sec: 60 }); } };
  var g = G.make({ d: d, day: function () { return day; }, now: function () { return clock; }, ekiAt: [0, 0, 0, 0] }), ctx = { V: {}, msg: function () { log.push('案内'); } };
  await g.eki(ctx); await g.kuko(ctx); ck('仲間になる前は 乗れない', log.join() === '案内', log); d.ok = 1; log = []; var p = g.eki(ctx), two = await g.kuko(ctx); await p; ck('行って帰る・はじめての帰りに 方角を聞く・同時に2つは 乗れない', two === false && log.join() === '電車→tochigi,tochigi,電車→ie？,家', log);
  log = []; await g.eki(ctx); ck('同じ日は、1回だけ 方角を聞く', log.filter(function (s) { return /？/.test(s); }).length === 0, log); day = '2026-12-30'; log = []; await g.eki(ctx); ck('次の日は 行きに1回だけ 聞く', log.join() === '電車→tochigi？,tochigi,電車→ie,家', log);
  log = []; await g.kuko(ctx); await g.kuko(ctx); ck('飛行機は 2回目から はやく が出る', log.join() === '飛行機→tai,tai,飛行機→ie2,家,飛行機→tai2,tai,飛行機→ie2,家', log); ck('場面ごとの時間', JSON.stringify(d.t['2026-12-30']) === '{"densha":24,"tochigi":90,"hikouki":240,"tai":180}', d.t);
  var e0 = console.error; console.error = function () {}; fail = true; log = []; var r = await g.eki(ctx); console.error = e0; ck('とちゅうで失敗しても 次に乗れる', r === false && !g.busy(), log); fail = false; ck('…もう一度 乗れる', await g.eki(ctx) === true);
  console.log(bad ? 'NG ' + bad : 'すべて○'); process.exit(bad ? 1 : 0);
})();
