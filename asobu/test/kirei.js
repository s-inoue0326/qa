// 合間の「きれいに かこう」の決まり（kirei/erabu.js・han.js）：いつ出るか・どの言葉か・次の日にまた出るか。 node asobu/test/kirei.js
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), E = require('../kirei/erabu.js'), H = require('../kirei/han.js'), K = JSON.parse(fs.readFileSync(D + '/data/rules.json')).kirei, T = H.load(JSON.parse(fs.readFileSync(D + '/kirei/ten.json')));
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
// 言葉：線が全部ある・2〜4文字・見る字が言葉の中・同じ言葉が無い・見る所の丸が字の線の近く
is('線の無い字', [...new Set(E.L.map(x => x[0]).join(''))].filter(c => !T[c]), []); is('長さ', E.L.filter(x => x[0].length < 2 || x[0].length > 4 || x[2] >= x[0].length), []); is('同じ言葉', E.L.length, new Set(E.L.map(x => x[0])).size);
is('見る所の線', Object.keys(E.M).filter(k => !T[k] || !T[k].s[E.M[k][1]]), []); is('見る所の文は13文字まで', Object.keys(E.M).filter(k => E.M[k][0].replace(/ /g, '').length > 13).map(k => E.M[k][0]), []); is('見る所が無い字', [...new Set(E.L.map(x => x[0]).join(''))].filter(c => !E.miru(c, T[c].s).p), []);
// 点：お手本どおりは100点、濁点のある字は 点々だけ合っていても通らない
is('お手本は全部 合格', Object.keys(T).filter(k => H.han(T, k, T[k].s).p < 70), []);
{ const kuzu = (k, n, v) => T[k].s.map((l, i) => i < T[k].s.length - n ? l.map((p, j) => [p[0] + (i % 2 ? v : -v), p[1] + (i % 2 ? -v : v)]) : l); for (const [k, n] of [['ぶ', 2], ['ぎ', 2], ['ぽ', 1]]) { const h = H.han(T, k, kuzu(k, n, 16)); is(k + '：もとの形が くずれていたら 70点未満', h.p < 70, true); } }
// 大きく ぎざぎざの線は通らない。ふつうの字・少しの ふるえは引かない
{ const KJ = require('../js/kanji.js'), zig = (k, v) => T[k].s.map(l => KJ.even(l, 40).map((q, i) => [q[0] + v * (i % 4 < 2 ? 1 : -1), q[1] + v * (i % 4 < 2 ? -1 : 1)])), ks = [...'ろくきしおパひす']; is('お手本は ガタガタに入らない', Object.keys(T).filter(k => H.gata(T[k], T[k].s) > 1.1), []); is('大きい ぎざぎざは 70点未満', ks.filter(k => H.han(T, k, zig(k, 6)).p >= 70), []); is('少しの ふるえは 通る', ks.filter(k => H.han(T, k, zig(k, 1.5)).p < 70), []); }
// いつ出るか：20日、1日30回勝つ。1回の戦いは2分
const days = Array.from({ length: 20 }, (_, i) => '2027-01-' + String(i + 2).padStart(2, '0')), s = {}; let now = 1.8e12, log = [], first = [];
days.forEach((d, di) => { let n = 0, lt = 0; for (let i = 1; i <= 30; i++) { now += 120000; E.kazoe(s, d, K); if (!E.deru(s, d, now, K)) continue; if (!n) first.push(i); if (lt && now - lt < K.aida * 60000) { ng++; console.log('NG 間が短い'); } lt = now; n++; const w = E.erabu(s, d); E.hajime(s, w, d, now, K); const list = [...w.w].map((k, j) => ({ k, t: [{ p: 80 }], asu: j === w.n && di % 4 === 0 ? 1 : 0 })); E.owari(s, list, d); log.push([d, w.w, w.w[w.n], list.filter(v => v.asu).map(v => v.k)]); } if (n !== 2) { ng++; console.log('NG 1日', n, '回'); } now += 6e7; });
is('1日2回まで・はじめは2〜4回 勝った後', [log.length, Math.min(...first) >= 2, Math.max(...first) <= 4], [40, true, true]); is('はじめの言葉は あやしい字から', log.slice(0, 2).map(x => x[1]), ['ろく', 'ひつじ']);
{ let bad = []; log.forEach(l => l[3].forEach(k => { const nx = days[days.indexOf(l[0]) + 1]; if (nx && !log.some(m => m[0] === nx && m[1].includes(k))) bad.push([l[0], k]); })); is('届かなかった字は 次の日に また出る', bad, []); }
is('同じ日に 同じ言葉は出ない', days.filter(d => { const l = log.filter(x => x[0] === d); return l[0][1] === l[1][1]; }), []);
// 途中で閉じた：その日の回数に数え、見る字は次の日にまた出る
{ const q = {}; E.kazoe(q, 'a1', K); q.kr.w = 0; const w = E.erabu(q, 'a1'); E.hajime(q, w, 'a1', 5e6, K); is('途中で閉じても 1回', [q.kr.n, E.deru(q, 'a1', 6e6, K)], [1, false]); E.kazoe(q, 'a2', K); is('次の日に また出す', E.erabu(q, 'a2').w.includes(w.w[w.n]), true); is('次の日は 回数が もどる', q.kr.n, 0); q.kr.w = 0; is('時計をもどしても 止まらない', E.deru(q, 'a2', 1e6, K), true); }
{ const q = { kr: { d: 'a1', n: 1, w: 9, z: { ん: { d: 'a1', a: 1, p: 50, m: 1 }, り: { d: 'a1', a: 1, p: 50, m: 1 } }, u: {} } }; is('また出す字が2つある言葉が 先', E.erabu(q, 'a2').w, 'りんご'); }
// 長く使っても、全部の言葉が回る
{ const q = {}; const seen = {}; for (let i = 0; i < 70; i++) { const d = 'd' + String(i).padStart(3, '0'); for (let j = 0; j < 2; j++) { E.kazoe(q, d, K); const w = E.erabu(q, d); E.hajime(q, w, d, now += 1e6, K); E.owari(q, [...w.w].map(k => ({ k, t: [{ p: 80 }], asu: 0 })), d); seen[w.w] = 1; } } const z = Object.keys(q.kr.z); is('言葉の字を 全部 書く', [...new Set(E.L.map(x => x[0]).join(''))].filter(c => !z.includes(c)), []); console.log('  記録の大きさ', JSON.stringify(q.kr).length, 'バイト'); }
console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
