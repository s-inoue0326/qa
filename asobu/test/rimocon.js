// 親のリモコンの受け口（js/rimocon.js）の決まり：止める・残り・終わり・言葉・赤い丸の形。node asobu/test/rimocon.js
var R = require('../js/rimocon.js'), P = require('../../enkaku/rimo.js'), bad = 0, M = 60000, t = new Date(2026, 11, 28, 9, 0).getTime();
function is(k, a, b) { a = JSON.stringify(a); b = JSON.stringify(b); if (a !== b) { bad++; console.log('NG', k, a, '≠', b); } }
is('何も無い', R.view({ n: 0 }, t), { stop: 0, over: -1, left: 0, all: 0 });
is('止める', R.view({ stop: t + M }, t).stop, t + M); is('止める時間が過ぎた', R.view({ stop: t - 1 }, t).stop, 0);
is('残り', R.view({ until: t + 10 * M, from: t }, t + 4 * M), { stop: 0, over: -1, left: 6 * M, all: 10 * M });
is('時間が来た', R.view({ until: t, from: t - M }, t + 5).over, 5); is('おしまい', R.view({ end: 1, at: t }, t + 7).over, 7);
is('次の朝は消える', R.view({ until: t }, new Date(2026, 11, 29, 4, 0).getTime()).over, -1); is('夜中は残る', R.view({ until: t }, new Date(2026, 11, 29, 3, 59).getTime()).over > 0, true);
is('言葉', R.words({ say: 'ほいくえんの じゅんび' }), 'これから ほいくえんの じゅんびだよ'); is('言葉なし', R.words({}), 'きょうは おしまいだよ'); is('だよ付き', R.words({ say: 'おふろだよ' }), 'これから おふろだよ'); is('印は消す', R.words({ say: '<b>ごはん' }), 'これから bごはんだよ');
is('絵', ['ほいくえんの じゅんび', 'ごはん', 'おふろ', 'ねる じかん', 'そうじ'].map(R.kind), ['kaban', 'gohan', 'furo', 'neru', 'ie']);
is('半分', R.pie(0.5), 'M50 50V10A40 40 0 0 0 50.00 90.00z'); is('0', R.pie(0), '');
// 親の側
var k = { sig: { until: t + 10 * M, from: t } }; is('時刻で', P.clock('09:10', t), t + 10 * M); is('過ぎた時刻', P.clock('08:59', t), null); is('＋5分', P.sig({ p: '5' }, k, t), { until: t + 15 * M, from: t }); is('−5分で過ぎない', P.sig({ p: '-5' }, { sig: { until: t + 2 * M, from: t } }, t).until, t + M);
is('今日だけ', P.sig({ y: 'ytoday', val: '1110' }, k, t), { ytoday: '2026-12-28/1110' }); is('毎日', P.sig({ y: 'yend', val: '1080' }, k, t), { yend: 1080 }); is('届いていない', P.state({ seq: 2, ack: 1, at: t, on: 1 }, t + 31000).c, 'ng'); is('続ける', P.sig({ x: 'go' }, { sig: { stop: t + M, until: t + M } }, t), { stop: 0 }); is('終わった後の続ける', P.sig({ x: 'go' }, { sig: { stop: t + M, until: t } }, t), { stop: 0, end: 0, until: 0 });
// 遊べる時間
is('枠の順', [P.check([[360, 480], null, [960, 1080]]), P.check([null, null, null]), P.check([[480, 360], null, null]), P.check([[360, 800], [720, 780], null])], ['', '1つは入れてください。', '朝の終わりは、始まりより後にしてください。', '昼の始まりは、朝の終わり（13:20）より後にしてください。']);
is('枠を送る', [P.sig({ w: [[360, 480], null, null] }, k, t), P.sig({ w: 0 }, k, t), P.sig({ n: '30' }, { sig: { waku: { d: [null, null, [960, 1080]] } } }, t)], [{ waku: { d: [[360, 480], null, null] } }, { waku: 0 }, { waku: { d: [null, null, [960, 1080]], now: '2026-12-28/570' } }]); is('しせい', P.sig({ h: 'near' }, k, t), { shi: 'near' });
// 宿題の紙
var Q = require('../../enkaku/kami.js'), L = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../enkaku/kami.json'), 'utf8')), D = 864e5, id = function (m, n, d) { return Q.pick(L, 2, m, n, t + d * D).map(function (x) { return x.id; }); };
is('初めの日', [id({}, 1, 0), id({}, 2, 0)], [['g2-t1'], ['g2-t1', 'g2-01']]); is('印刷した日は同じ紙、次の日は次の紙', [id({ 'g2-t1': t }, 1, 0), id({ 'g2-t1': t }, 1, 1)], [['g2-t1'], ['g2-01']]);
var m3 = { 'g2-t1': t, 'g2-01': t, 'g2-02': t + D, 'g2-03': t + D }; is('たしかめは日がたってから', [id(m3, 2, 2), id(m3, 2, 3)], [['g2-04', 'g2-05'], ['g2-t2', 'g2-04']]);
is('紙がある', L.filter(function (x) { return !require('fs').existsSync(require('path').join(__dirname, '../../enkaku', x.file)); }), []);
// 家族のスマホとそろえる
var N = require('../../enkaku/onaji.js').t; is('届いた物を入れる。待っている分は入れない', N.take({ v: 3, m: [1, 2, 3, 4], w: 'ごはん', k: { a: 1, b: 2 } }, { w: 'おふろ', k: { b: 0 } }), { m: [1, 2, 3, 4], k: { a: 1, b: 0 } });
is('中継に無い物だけ送る', [N.lack({ w: 'ごはん', p: 1, k: { a: 1, b: 2 } }, { p: 0, k: { a: 5 } }), N.lack({ p: 1 }, { p: 0 })], [{ w: 'ごはん', k: { b: 2 } }, {}]); is('送っている間に変えた物は残す', N.done({ w: 'おふろ', p: 1, k: { a: 1, b: 2 } }, { w: 'ごはん', p: 1, k: { a: 1 } }), { w: 'おふろ', k: { b: 2 } });
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
