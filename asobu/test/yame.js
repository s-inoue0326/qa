// やめた時の記録（js/yame.js）。 node asobu/test/yame.js
var Y = require('../js/yame.js'), bad = 0, ck = function (k, ok) { if (!ok) { bad++; console.log('NG', k); } }, M = 60000, H = 60 * M, T = 1e12;
ck('きっかけ：何も無い', Y.why(null, false, T) === '' && Y.why({ n: 0 }, false, T) === '');
ck('夜', Y.why({ stop: T + M }, true, T) === 'yoru'); ck('親が止めている間', Y.why({ stop: T + M }, false, T) === 'oya'); ck('つづけるを押した後は親ではない', Y.why({ stop: T + M, skip: T + M }, false, T) === '');
ck('終わる時間', Y.why({ until: T + 2 * M }, false, T) === 'oya' && Y.why({ until: T + 9 * M }, false, T) === '' && Y.why({ until: T - H }, false, T) === 'oya' && Y.why({ until: T - 20 * H }, false, T) === ''); ck('おしまい', Y.why({ end: 1, at: T - M }, false, T) === 'oya');
var s = {}, l = [{ i: 'main', t: T, p: 'fld', q: 5, m: 3, w: '' }, { i: 'p2', t: T, p: 'ie', q: 5, m: 3, w: '' }, null, { i: 'main', t: T + H - 30000, p: 'ie' }], r = Y.move(s, l, 'main', T + H);
ck('その子の分だけ移す・1分より短い時は数えない', r.n === 1 && r.rest.length === 1 && r.rest[0].i === 'p2' && s.yame.length === 1 && s.yame[0].b === 3600 && s.yame[0].p === 'fld' && s.yame[0].i === undefined);
ck('2回移しても増えない', Y.move(s, l, 'main', T + H).n === 0 && s.yame.length === 1); ck('こわれた物でも動く', Y.move({ yame: 'x' }, 'x', 'main', T).n === 0);
var i, b = {}; for (i = 0; i < 160; i++) Y.push(b, 'yaba', { t: i }); ck('新しい150回', b.yaba.length === 150 && b.yaba[149].t === 159);
var z = {}, o = [], run = function (p, n) { for (var j = 0; j < n; j++) { var x = Y.stay(z, p, 1); if (x) o.push(x.p + x.x); } }; run('fld', 5); run('mi:golf', 30); run('ov:mp', 9); run('toi', 9); run('mi:golf', 10); run('mi:erabu', 5); run('ie', 4); run('fld', 2); run('ie', 20); run('mi:beat', 12); run('fld', 1);
ck('居た秒（上の画面と問題の間は数えず、続きにする）', o.join() === 'mi:golf40,ie20,mi:beat12');
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
