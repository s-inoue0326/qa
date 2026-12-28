// node asobu/test/benkyou.js … お父さんの勉強の文と、街へ渡す形
var B = require('../js/benkyou.js'), bad = 0; function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function D(n, y, w, f) { return { d: Array.from({ length: n }, function (_, i) { return '2027-01-' + ('0' + (i + 1)).slice(-2); }), y: y, w: w || 0, f: f || 0 }; }
is('3日目', B.look(D(3, 'ok', 4)), { n: 3, done: 0, at: 3, top: 'work', w: 4 }); is('7日で1つ', B.look(D(7, 'ok', 9)), { n: 7, done: 1, at: 0, top: 'work', w: 5 });
is('やらなかった日も減らない', B.look(D(9, 'no')), { n: 9, done: 1, at: 2, top: 'stop', w: 0 }); is('休み', B.look(D(9, 'rest')).top, 'rest'); is('始まる前', [B.look(D(0, '')).top, B.say(D(0, '')).length], ['wait', 1]);
is('文', B.say(D(5, 'ok', 2, 3)), ['きのう、おとうさんは べんきょうを したよ。', 'まえに まちがえた もんだいが、3こ できるように なったよ。', 'あと 2にちで、たてものが できるよ。']);
is('できた問題が無い日は、その文を出さない', B.say(D(7, 'ok', 1, 0)), ['きのう、おとうさんは べんきょうを したよ。', 'あたらしい たてものが できたよ！']);
is('漢字を使わない', ['ok', 'rest', 'no', ''].some(function (y) { return /[一-龥]/.test(B.say(D(3, y, 1, 1)).join('')); }), false); is('こわれた返事では出さない', [B.look(null), B.look({}), B.say({ d: [], y: 'x' })], [null, null, []]);
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
