// node asobu/test/kakezu.js … かけ算の絵のヒント（js/kakezu.js）：文から読む所と、まちがえた時の一言
var K = require('../js/kakezu.js'), bad = 0;
function is(n, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function f(q, a) { var k = K.of({ q: q, a: a }); return k && [k.ireru, k.mono, k.hitotsu, k.ikutsu, k.kiku]; }
is('どのおさらにも', f('おさらが 3まい あります。どの おさらにも りんごが 4こ のっています。りんごは 1まいに 何《なん》こずつ ありますか？', '4こずつ'), ['おさら', 'りんご', 4, 3, 'hitotsu']);
is('6こと 6こ', f('ふくろが 2つ あります。中の あめは、6こと 6こです。あめは 1ふくろに 何《なん》こずつ ありますか？', '6こずつ'), ['ふくろ', 'あめ', 6, 2, 'hitotsu']);
is('3＋3＋3', f('みかんを 5まいの おさらに 同じ 数ずつ のせると、ぜんぶで 3＋3＋3＋3＋3（こ）です。1まいに 何《なん》こずつ ですか？', '3こずつ'), ['おさら', 'みかん', 3, 5, 'hitotsu']);
is('ぜんぶ', f('1はこに ケーキが 5こずつ 入っています。同じ はこが 4はこ あります。ケーキは ぜんぶで 何《なん》こですか？', '20こ'), ['はこ', 'ケーキ', 5, 4, 'zenbu']);
is('いくつ分', f('あめが 1ふくろに 3こずつ 入っています。ふくろが 4つ あります。ふくろは いくつ ありますか？', '4つ'), ['ふくろ', 'あめ', 3, 4, 'ikutsu']);
is('式だけ', f('6 × 2 は？', '12'), ['', '', 6, 2, 'zenbu']);
is('2けたは出さない', f('378 × 4 は？', '1512'), null); is('足し算は出さない', f('あめが 8こ あります。8こ もらうと、ぜんぶで 何こ？', '16こ'), null);
is('わり算は出さない', f('あめ 12こを 3つの ふくろに 同じ数ずつ 分けます。1ふくろに 何こずつ？', '4こずつ'), null); is('答えと合わなければ出さない', f('1はこに ケーキが 5こずつ 入っています。4はこで ぜんぶで 何こですか？', '9こ'), null);
is('10のまとまり（1けたでない）', f('10まいの たばが 6つ あります。ぜんぶで なんまい？', '60まい'), null);
is('印つき', !!K.of({ q: 'x', a: '12こ', kz: { ireru: '', mono: '', hitotsu: 4, ikutsu: 3, kiku: 'zenbu' } }), true); is('印と答えがちがう', K.of({ q: 'x', a: '7こ', kz: { ireru: '', mono: '', hitotsu: 4, ikutsu: 3, kiku: 'zenbu' } }), null);
var S = { ireru: 'おさら', mono: 'いちご', hitotsu: 4, ikutsu: 3, tani: 'こ', kiku: 'hitotsu' }, Z = Object.assign({}, S, { kiku: 'zenbu' });
is('入れ物の数', /^3は、おさらの/.test(K.miss(S, '3こずつ')), true); is('全部の数', /ぜんぶの/.test(K.miss(S, '12こずつ')), true); is('分からない時は決めつけない', /^おさら 1まいに のっている いちご/.test(K.miss(S, '534こずつ')), true); is('たしてしまう', /たすと/.test(K.miss(Z, '7こ')), true);
[S, Z, Object.assign({}, S, { kiku: 'ikutsu' })].forEach(function (k) { for (var v = 0; v < 40; v++) { var a = k.kiku === 'hitotsu' ? 4 : k.kiku === 'ikutsu' ? 3 : 12; if (v !== a && (K.miss(k, v + 'こ').match(/\d+/g) || []).some(function (d) { return +d === a; })) is('一言に答えを書かない ' + k.kiku + v, 1, 0); } });
var y = function (t) { return t; }; is('色', K.color('おさらが 3まい。いちごが 4こ。1まいに 何こずつ？', S, y), 'おさらが <b class="kz2">3</b>まい。いちごが <b class="kz1">4</b>こ。1まいに 何こずつ？');
is('同じ数の色', K.color('ふくろが 3つ。中に 3こずつ。', { hitotsu: 3, ikutsu: 3 }, y), 'ふくろが <b class="kz2">3</b>つ。中に <b class="kz1">3</b>こずつ。');
[['おさらが 3まい あります。1まい目に りんご 2こ、2まい目に 1こ、3まい目に 3こ。ぜんぶで 何こ？', '6'], ['1はこに 2れつ、1れつに 3こずつ 入っています。1はこには ぜんぶで 何こ？', '6'], ['おさらが 3まい あります。りんごを 2こずつ のせます。みかんは 1こです。りんごは ぜんぶで 何こ？', '6'], ['1はこに 2ケース、1ケースに 3こずつ 入っています。1はこには ぜんぶで 何こ？', '6'], ['1ふくろに 4こずつ、2ふくろ あります。5こ 食べると 何こ？', '3']].forEach(function (z) { is('うその絵を出さない：' + z[0].slice(0, 18), K.of({ q: z[0], a: z[1] }), null); });
is('「1まいあたり」も読める', !!K.of({ q: 'おさら 1まいあたり りんごが 2こずつ のっています。おさらは 3まいです。りんごは ぜんぶで 何こ？', a: '6こ' }), true);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
