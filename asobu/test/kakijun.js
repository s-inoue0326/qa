// node asobu/test/kakijun.js … 書き順の見分け（Kanji.jun）を、わざと くずした字で確かめる。V=1 で くわしく
// いちばん大事なのは「合っている字に、ちがうと言わない」こと。見のがしは ある程度あってよい（何も言わないだけ）
const fs = require('fs'), K = require('../js/kanji.js'), G = require('../js/engine.js'), rd = f => JSON.parse(fs.readFileSync(__dirname + '/../data/' + f, 'utf8')), r = G.rng(11);
const KJ = Object.values(K.load(rd('kanji.json'))), KN = Object.values(K.kana(rd('kana.json')).ch), SJ = KJ.map(x => x.s), SN = KN.map(x => x.s), n = () => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.7; };
function warp(ss, a) {   // test/kana.js と同じ くずし方（かたむき・線ごとのずれ・長さ・ゆがみ）
  const rot = n() * 0.05 * a, sx = 1 + n() * 0.08 * a, sy = 1 + n() * 0.08 * a, sh = n() * 0.06 * a, ph = r() * 6, ph2 = r() * 6, w = 2.2 * a;
  return ss.map(l => { const dx = n() * 2.2 * a, dy = n() * 2.2 * a, k = 1 + n() * 0.09 * a, t = n() * 0.06 * a, cx = l.reduce((x, p) => x + p[0], 0) / l.length, cy = l.reduce((x, p) => x + p[1], 0) / l.length;
    return l.map(p => { let x = (p[0] - cx) * k, y = (p[1] - cy) * k; [x, y] = [x - y * t + cx + dx, y + x * t + cy + dy]; x += Math.sin(y / 20 + ph) * w + n() * 0.5 * a; y += Math.sin(x / 20 + ph2) * w + n() * 0.5 * a; x -= 54; y -= 54; return [(x + y * sh - y * rot) * sx, (y + x * rot) * sy]; }); });
}
let bad = 0; const pc = (a, b) => (a / b * 100).toFixed(2) + '%', top = m => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0] + x[1]).join(' '), add = (o, k) => { o[k] = (o[k] || 0) + 1; }, ng = t => { bad++; console.log('NG', t); };
const len = l => l.reduce((s, p, i) => i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0);
for (const [nm, L, S, M] of [['ひらがな', KN, SN, 60], ['漢字', KJ, SJ, 8]]) {
  for (const [name, a, lim, say] of [['ていねい', 0.6, 0.0005, 0.97], ['ふつう', 1, 0.002, 0.9], ['くずれた', 1.7, 0.01, 0.6], ['ひどい', 2.6, 0.02, 0]]) {
    let t = 0, w = 0, ok = 0; const m = {}; for (const x of L) for (let i = 0; i < M; i++) { const s = warp(x.s, a); if (K.judge(x.s, s, S).g === 'miss') continue; t++; const v = K.jun(x.s, s, x.k); if (v && !v.ok) { w++; add(m, x.k + (v.i + 1) + v.t[0]); } if (v && v.ok) ok++; }
    console.log(nm, name, '／ 合っているのに ちがうと言った', pc(w, t), top(m), '／ ほめた', pc(ok, t)); if (w / t > lim) ng('まちがった指摘が多い'); if (ok / t < say) ng('ほめる割合が少ない');
  }
  let t = 0, f = 0, wr = 0, pr = 0; const m = {}; for (const x of L) if (x.s.length > 1) for (let i = 0; i < M; i++) { const s = warp(x.s, 1), j = Math.floor(r() * (s.length - 1)), q = r() < 0.6 ? j + 1 : j + 1 + Math.floor(r() * (s.length - 1 - j)); [s[j], s[q]] = [s[q], s[j]]; t++; const v = K.jun(x.s, s, x.k); if (!v) continue; if (v.ok) { pr++; add(m, x.k + (j + 1) + (q + 1)); } else if (v.i === j && v.t === 'order') f++; else wr++; }
  console.log(nm, '順番の入れかえを 言い当てた', pc(f, t), '／ ちがう所を指した', pc(wr, t), '／ ほめてしまった', pc(pr, t), top(m)); if (wr / t > 0.005) ng('指す所がちがう'); if (pr / t > 0.03) ng('ちがう順をほめた'); if (f / t < 0.6) ng('見のがしが多い');
  t = f = wr = pr = 0; const m2 = {}; for (const x of L) for (let i = 0; i < M; i++) { const s = warp(x.s, 1), j = Math.floor(r() * s.length), l = s[j]; if (Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 20) continue; s[j] = l.slice().reverse(); t++; const v = K.jun(x.s, s, x.k); if (!v) continue; if (v.ok) { pr++; add(m2, x.k + (j + 1)); } else if (v.i === j && v.t === 'dir') f++; else wr++; }
  console.log(nm, '逆向きを 言い当てた', pc(f, t), '／ ちがう所を指した', pc(wr, t), '／ ほめてしまった', pc(pr, t), top(m2)); if (wr / t > 0.005) ng('指す所がちがう'); if (f / t < 0.75) ng('見のがしが多い');
  // つなげて書いた・線が1本多い時は、何も言わない
  t = f = 0; for (const x of L) if (x.s.length > 1) { const s = warp(x.s, 1), j = Math.floor(r() * (s.length - 1)), a = s.slice(); a.splice(j, 2, s[j].concat(s[j + 1])); t += 2; if (K.jun(x.s, a, x.k)) f++; const b = s.slice(); b.push([[20, 20], [60, 70]]); if (K.jun(x.s, b, x.k)) f++; } console.log(nm, '画数が合わない時に 何か言った', f + '／' + t); if (f) ng('画数が合わないのに言った');
}
// 決まった字：よくある まちがい と、どちらの順番でもよい字
const J = K.load(rd('kanji.json')), D = K.kana(rd('kana.json')).ch, sw = (s, a, b) => { s = s.slice(); [s[a], s[b]] = [s[b], s[a]]; return s; }, is = (t, v, w) => { const ok = JSON.stringify(v) === JSON.stringify(w); if (!ok) ng(t + ' ' + JSON.stringify(v)); };
is('十', K.jun(J['十'].s, sw(J['十'].s, 0, 1), '十'), { ok: false, i: 0, t: 'order' }); is('一', K.jun(J['一'].s, [J['一'].s[0].slice().reverse()], '一'), { ok: false, i: 0, t: 'dir' }); is('も', K.jun(D['も'].s, sw(D['も'].s, 0, 1), 'も'), { ok: false, i: 0, t: 'order' });
is('上は どちらの順でもよい', K.jun(J['上'].s, sw(J['上'].s, 0, 1), '上'), null); is('線の4・5画目', K.jun(J['線'].s, sw(J['線'].s, 3, 4), '線'), { ok: true }); is('線の1・2画目', K.jun(J['線'].s, sw(J['線'].s, 0, 1), '線'), { ok: false, i: 0, t: 'order' }); is('線の4・5画目と、ほかの所', K.jun(J['線'].s, sw(sw(J['線'].s, 3, 4), 8, 9), '線'), { ok: false, i: 8, t: 'order' }); is('点の向きは見ない', K.jun(D['が'].s, D['が'].s.map((l, i) => i > 2 ? l.slice().reverse() : l), 'が'), { ok: true }); is('点どうしの前後は言わない', K.jun(D['が'].s, sw(D['が'].s, 3, 4), 'が'), null);
// 記録：書き順がちがっても、合否・段・経験値は変わらない。くり返しちがう字だけ、次の日と「字の練習」に出す
const C = require('../js/core.js').make(rd('rules.json'), G, rd('town.json'), require('../js/kyouka.js')), KW = K.kana(rd('kana.json')), day = n => new Date(Date.UTC(2027, 0, 1) + n * 864e5).toISOString().slice(0, 10), t0 = Date.UTC(2027, 0, 1) / 864e5;
const kid = () => { const s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 3, 1); C.setKanji(s, 3, 0); s.pack = { g: 3, st: {} }; return s; }, wr = (s, d, o) => C.kanjiDone(s, Object.assign({ g: 'ok', k: '荷', sec: 5 }, o), day(d)), P = s => s.hero.kan['荷'], kn = (s, d, o) => C.kanaDone(s, { g: 'ok', sec: 5, list: [Object.assign({ k: 'も', g: 'ok', raw: 'ok' }, o)] }, day(d));
let a = kid(), b = kid(), ea = wr(a, 0, { order: false, jl: 1 }), eb = wr(b, 0, { order: true }); is('漢字：結果と経験値は同じ', ea, eb); is('漢字：1回目に数える', [P(a).b, P(a).due - t0], [1, 3]); is('漢字：記録', [P(a).ot, P(a).oo, P(a).jz, P(b).ot, P(b).oo, P(b).jz], [1, 0, 1, 1, 1, undefined]);
is('1回だけなら 字の練習に出さない', C.jiWeak(a, J).length, 0); wr(a, 3, { order: false, jl: 1 }); is('2回続いたら 字の練習と次の日に', [P(a).b, P(a).due - t0, C.jiWeak(a, J).map(x => x.k + x.f)], [2, 4, ['荷order']]); is('おうちの方への数', [C.kanjiStat(a, J).ot, C.kanjiStat(a, J).oo, C.kanjiStat(a, J).jun], [2, 0, ['荷']]); wr(a, 4, { order: true }); is('合ったら 外れる', [C.jiWeak(a, J).length, P(a).b], [0, 2]);
a = kid(); wr(a, 0, {}); is('自信が無い時は 記録しない', [P(a).ot, P(a).jz], [undefined, undefined]);
a = kid(); wr(a, 0, { order: true }); C.junSaw(a, '荷', day(3)); wr(a, 3, { order: true }); is('見せた後に とちゅうでやめたら、その日は段が上がらない', P(a).b, 1); wr(a, 4, { order: true }); is('次の日は上がる', P(a).b, 2);
a = kid(); wr(a, 0, { order: true }); C.junSaw(a, '荷', day(3)); wr(a, 3, { order: false, jl: 1 }); is('書けてから見せた時は 数える', P(a).b, 2); a = kid(); C.junSaw(a, '荷', day(0)); wr(a, 0, { order: true }); is('はじめての字も同じ', P(a).b, 0);
a = kid(); C.setKana(a, 1); b = kid(); C.setKana(b, 1); ea = kn(a, 0, { order: false, jl: 1 }); eb = kn(b, 0, { order: true }); is('ひらがな：結果は同じ', ea, eb); is('ひらがな：段も同じ', [a.hero.kana['も'].b, a.hero.kana['も'].due], [b.hero.kana['も'].b, b.hero.kana['も'].due]); is('ひらがな：記録', [a.hero.kana['も'].ot, a.hero.kana['も'].oo], [1, 0]); kn(a, 3, { order: false }); is('ひらがな：2回続いたら次の日', a.hero.kana['も'].due - t0, 4);
a = kid(); wr(a, 0, { trace: true, peek: true, order: false }); is('なぞりでも記録する', [P(a).ot, P(a).oo, P(a).b], [1, 0, 0]);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
