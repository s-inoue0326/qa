// 記録を控えへ戻す（js/fukugen.js）。node asobu/test/fukugen.js
var F = require('../js/fukugen.js'), bad = 0; function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var now = { v: 1, friend: 'p1', at: 9, coin: 50, oya: 1, en: { log: [{ id: 'a' }] }, hero: { name: '今', lv: 5, lim: 7 }, log: [{ t: 150 }], extra: 1 }, old = { v: 1, friend: 'p4', at: 1, coin: 3, hero: { name: '前', lv: 2, lim: 4 }, log: [] };
is('進みは前、名前と印は今', F.merge(now, old), { v: 1, friend: 'p4', at: 10, coin: 3, hero: { name: '今', lv: 2, lim: 7 }, log: [], en: { log: [{ id: 'a' }] }, oya: 1, sv: 1 }); is('元の控えは変えない', old.hero.name, '前');
var ks = ['p4|d|99', 'p4|d|100', 'p4|d|199', 'p4|d|200']; is('外すのは from 以上 to 未満', F.inside(ks, 100, 200), ['p4|d|100', 'p4|d|199']); is('後から遊んだ', [F.later(now, ks, 200), F.later(now, ks, 201), F.later(now, [], 150)], [true, false, true]);
var p = { id: 'abcdef', who: 'p4', from: 1, to: 2, v: old }; is('形', [F.good(p), F.good(Object.assign({}, p, { who: 'x' })), F.good(Object.assign({}, p, { v: { v: 2 } })), F.good(Object.assign({}, p, { to: 1 })), F.good(null)], [true, false, false, false, false]);
var K3 = 'p4|2026-12-30|1798612301321', o3 = function (o) { return F.osiOk(Object.assign({ who: 'p4', u: { m22: 1 }, keys: [K3], on: 1 }, o)); };
is('教えた印の設定の形', [o3(), o3({ u: undefined }), o3({ keys: undefined, on: undefined }), o3({ u: {} }), o3({ u: { 'ma:12': 1, 'kk:kk11': 1 } })], [true, true, true, true, true]);
is('ちがう形は ことわる', [F.osiOk(null), o3({ who: 'x' }), o3({ u: undefined, keys: undefined }), o3({ u: { '<b>': 1 } }), o3({ u: { m22: 2 } }), o3({ u: [] }), o3({ on: 2 }), o3({ keys: ['main|2026-12-30|1798612301321'] }), o3({ keys: [K3, K3] }), o3({ keys: ['p4|2026-12-30|1'] })], Array(10).fill(false));
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
