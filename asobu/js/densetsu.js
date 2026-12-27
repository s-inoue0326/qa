// 世界の伝説（遊びごとの世界観。本人の依頼 2026-12-28「各々のミニゲームやメインのゲーム、すべてに別々の世界観を」）
//   Densetsu.start(id, { small, back, F }).then(function () { 続き })  … はじめて来た時だけ、絵と声で伝説を出す（約10秒、いつでも とばせる）。2回目からは すぐ続きへ
//   Densetsu.open(id, 同じ).then(…)  … 何回目でも出す（「でんせつ」のボタン）
//   Densetsu.clear(id, small)        … 遊び終わった時の1文（ふりがなの書き方は「漢字《かんじ》」）。無い遊びは ''
//   Densetsu.has(id)                 … 伝説がある遊びか。id の後ろの _k・_cup などは取って見る
// 足し方：W に1つ足して node asobu/test/densetsu.js。敵の絵ができたら img/densetsu/<id>.webp を置いて pic: 1（無い間は、遊びの絵と名前だけ）
//   w 世界の名前 ／ a 主人公の二つ名 ／ e 敵 ／ l 伝説（1〜2文）／ m 使命（1文）／ z 終わりの1文／ k 5・6さいの文 [伝説, 使命, 終わり]（漢字なし）
//   ・声で読むのは l と m。合わせて11秒まで ／ z は、負けた時や途中でも うそにならない言い方で書く（「弱まった」「もどってきた」）
//   ・やり方・数・答えは書かない（すぐ後の案内 annai.js が言う）。「助けないと消える」のように せかさない。血・死・がいこつは出さない
//   ・全部の敵は「何かをうばう者」。うばわれた物＝みんながわすれた物で、奥で大魔王ワスレギアにつながる（本編の最後で分かる。ここでは言わない）
(function (root) {
  'use strict';
  var W = {
    bowl: { w: '巨兵《きょへい》の谷《たに》 ゴルドガン', a: '雷玉《らいぎょく》の使《つか》い手《て》', e: '岩石魔王《がんせきまおう》 ゴロゴーン',
      l: '岩石魔王《がんせきまおう》ゴロゴーンが、谷《たに》の道《みち》を 白《しろ》い石《いし》の兵《へい》で ふさいだ。', m: '伝説《でんせつ》の雷玉《らいぎょく》で、石《いし》の兵《へい》を うち倒《たお》せ！', z: '石《いし》の兵《へい》が くずれ、谷《たに》に 風《かぜ》が もどってきた。',
      k: ['いわの まおうが、みちを ふさいじゃった。', 'かみなりの たまで、いしの へいを たおそう！', 'みちが あいて、かぜが ふいてきたよ。'] },
    rhythm: { w: '鼓動《こどう》の都《みやこ》 ドンガルド', a: '目《め》ざめの鼓手《こしゅ》', e: '静寂《せいじゃく》の魔王《まおう》 シズマール',
      l: '静寂《せいじゃく》の魔王《まおう》シズマールが、世界《せかい》から 音《おと》を ぬすんだ。太陽《たいよう》は 眠《ねむ》ったままだ。', m: '太鼓《たいこ》を 鳴《な》らし、太陽《たいよう》を 起《お》こせ！', z: '太鼓《たいこ》の音《おと》が ひびき、太陽《たいよう》が 目《め》を 開《あ》けた。',
      k: ['おとが ぬすまれて、おひさまが ねむっているよ。', 'たいこを ならして、おひさまを おこそう！', 'おひさまが、めを あけたよ。'] },
    dig: { w: '黄金海《おうごんかい》の かくれ島《じま》', a: '星図《せいず》の探検家《たんけんか》', e: '幽霊船長《ゆうれいせんちょう》 クロボーシ',
      l: '幽霊船長《ゆうれいせんちょう》クロボーシは、夜空《よぞら》から 星《ほし》の宝《たから》を ぬすみ、島《しま》に うめた。', m: '古《ふる》い地図《ちず》を たよりに、星《ほし》の宝《たから》を 取《と》り返《かえ》せ！', z: '宝《たから》は 星《ほし》になって、夜空《よぞら》へ 帰《かえ》っていった。',
      k: ['ゆうれいの せんちょうが、おほしさまの たからを かくしたよ。', 'ちずを みて、たからを みつけよう！', 'たからは、おほしさまに なったよ。'] },
    paint: { w: '色《いろ》を失《うしな》った国《くに》 イロハニア', a: '虹《にじ》の騎士《きし》', e: '灰色《はいいろ》の魔女《まじょ》 グレイジア',
      l: '灰色《はいいろ》の魔女《まじょ》グレイジアの呪文《じゅもん》で、国中《くにじゅう》の色《いろ》が 消《き》えた。', m: '魔女《まじょ》の手下《てした》より 広《ひろ》く ぬり、国《くに》に 虹《にじ》を 取《と》りもどせ！', z: '灰色《はいいろ》の国《くに》に、色《いろ》が もどってきた。',
      k: ['まじょが、くにの いろを けしちゃった。', 'いっぱい ぬって、にじを とりもどそう！', 'くにに、いろが もどってきたよ。'] },
    rail: { w: '黄金大陸《おうごんたいりく》 レールガルド', a: '幻《まぼろし》の列車《れっしゃ》の車掌《しゃしょう》', e: '強欲王《ごうよくおう》 ガメルダ',
      l: '強欲王《ごうよくおう》ガメルダが、大陸中《たいりくじゅう》の お店《みせ》の明《あ》かりを うばった。', m: '幻《まぼろし》の列車《れっしゃ》で 旅《たび》をして、町《まち》の明《あ》かりを 取《と》りもどせ！', z: '線路《せんろ》の先《さき》の町《まち》に、明《あ》かりが ともった。',
      k: ['よくばりな おうさまが、まちの あかりを とっちゃった。', 'れっしゃに のって、あかりを とりもどそう！', 'まちに、あかりが ついたよ。'] },
    koro: { w: '宝玉《ほうぎょく》の神殿《しんでん》 オーブリス', a: '宝玉《ほうぎょく》の守《まも》り手《て》', e: '混沌《こんとん》の魔王《まおう》 バラバルス',
      l: '混沌《こんとん》の魔王《まおう》バラバルスが、神殿《しんでん》の宝玉《ほうぎょく》を ばらばらにした。', m: '宝玉《ほうぎょく》を 光《ひかり》の線《せん》で つなぎ、魔王《まおう》の力《ちから》を 封《ふう》じろ！', z: '宝玉《ほうぎょく》が 輝《かがや》き、魔王《まおう》の力《ちから》が 弱《よわ》まった。',
      k: ['まおうが、ひかる たまを ばらばらに しちゃった。', 'たまを つないで、ひかりを とりもどそう！', 'たまが、きらきら ひかったよ。'] },
    cook: { w: '天空《てんくう》の厨房《ちゅうぼう》 グランキッチン', a: '伝説《でんせつ》の料理人《りょうりにん》', e: '空腹《くうふく》の魔竜《まりゅう》 ハラペゴン',
      l: '空腹《くうふく》の魔竜《まりゅう》ハラペゴンが 目《め》ざめた！おなかが すいて、大《おお》あばれしている。', m: '伝説《でんせつ》のケーキを つくり、竜《りゅう》の心《こころ》を しずめよ！', z: '魔竜《まりゅう》は にっこり笑《わら》って、いびきを かきはじめた。',
      k: ['おなかが ぺこぺこの りゅうが、おきちゃった。', 'おいしい ケーキを つくって あげよう！', 'りゅうが、にっこり わらったよ。'] },
    dash: { w: '無限《むげん》の迷宮《めいきゅう》 ラビリオン', a: '時《とき》を かける走者《そうしゃ》', e: '迷宮《めいきゅう》の番人《ばんにん》 ナゾロス',
      l: '迷宮《めいきゅう》の番人《ばんにん》ナゾロスが、出口《でぐち》を かくした。だれも 外《そと》へ 出《で》られない。', m: 'とびらに かくれた きまりを 見《み》やぶり、かけぬけろ！', z: '迷宮《めいきゅう》の とびらが 開《ひら》き、外《そと》の光《ひかり》が さしこんだ。',
      k: ['めいろの ばんにんが、でぐちを かくしちゃった。', 'つぎの とびらを みつけて、はしりぬけよう！', 'とびらが あいて、ひかりが みえたよ。'] },
    golf: { w: '風《かぜ》の聖域《せいいき》 ソヨギア', a: '風読《かぜよ》みの勇者《ゆうしゃ》', e: '嵐《あらし》の巨人《きょじん》 アラシオン',
      l: '嵐《あらし》の巨人《きょじん》アラシオンが、風《かぜ》を 穴《あな》に とじこめた。', m: '風《かぜ》の玉《たま》を 旗《はた》の穴《あな》へ とどけ、封印《ふういん》を とけ！', z: '封印《ふういん》が ゆるみ、やさしい風《かぜ》が ふきはじめた。',
      k: ['おおきな きょじんが、かぜを あなに とじこめたよ。', 'たまを あなに いれて、かぜを だしてあげよう！', 'やさしい かぜが、ふいてきたよ。'] },
    picnic: { w: '精霊《せいれい》の森《もり》 フォレシオン', a: '森《もり》の約束《やくそく》の子《こ》', e: '眠《ねむ》りの魔女《まじょ》 ネムリーヌ',
      l: '眠《ねむ》りの魔女《まじょ》ネムリーヌが、森《もり》の精霊《せいれい》から 元気《げんき》を うばった。', m: '森《もり》の めぐみを 集《あつ》めて、精霊《せいれい》たちに 力《ちから》を とどけよう！', z: '精霊《せいれい》たちが 目《め》を さまし、森《もり》に 歌《うた》が もどってきた。',
      k: ['もりの せいれいたちが、げんきを なくしちゃった。', 'たべものを あつめて、とどけよう！', 'せいれいたちが、うたいだしたよ。'] },
    sora: { w: '天空王国《てんくうおうこく》 スカイアーク', a: '蒼《あお》き翼《つばさ》の騎士《きし》', e: '黒雲《くろくも》の魔王《まおう》 クモクライ',
      l: '黒雲《くろくも》の魔王《まおう》クモクライが、空《そら》の道《みち》を 消《け》した。島《しま》と島《しま》は、はなればなれだ。', m: '蒼《あお》き翼《つばさ》で、空《そら》の道《みち》を つなぎ直《なお》せ！', z: '黒《くろ》い雲《くも》が うすくなり、空《そら》の道《みち》が 見《み》えてきた。',
      k: ['くろい くもの まおうが、そらの みちを けしちゃった。', 'つばさで とんで、みちを つなごう！', 'くろい くもが、うすく なったよ。'] },
    yuki: { w: '白銀《はくぎん》の王国《おうこく》 スノウガルド', a: '雪《ゆき》の守護者《しゅごしゃ》', e: '氷《こおり》の皇帝《こうてい》 ヒエルゼオン',
      l: '氷《こおり》の皇帝《こうてい》ヒエルゼオンが、王国《おうこく》を 永遠《えいえん》の冬《ふゆ》に とじこめた。', m: '雪《ゆき》の守《まも》り神《がみ》を よみがえらせ、王国《おうこく》に 春《はる》を よべ！', z: '雪《ゆき》の守《まも》り神《がみ》が 立《た》ち上《あ》がり、氷《こおり》が とけはじめた。',
      k: ['こおりの おうさまが、はるを かくしちゃった。', 'ゆきだるまを つくって、はるを よぼう！', 'こおりが、すこし とけたよ。'] },
    shima: { w: 'はじまりの島《しま》 エデリオン', a: '世界樹《せかいじゅ》の守《まも》り手《て》', e: '枯《か》れ葉《は》の魔王《まおう》 カレハドン',
      l: '枯《か》れ葉《は》の魔王《まおう》カレハドンが、天《てん》まで とどく 世界樹《せかいじゅ》を たねに もどした。', m: '光《ひか》る たねを 集《あつ》め、世界樹《せかいじゅ》を よみがえらせろ！', z: 'たねが 光《ひか》り、世界樹《せかいじゅ》の めが 出《で》た。',
      k: ['おおきな きの たねが、しまに ちらばっちゃった。', 'ひかる たねを あつめよう！', 'ちいさな めが、でてきたよ。'] },
    shima2: { w: '時《とき》が凍《こお》った島《しま》 フリズレア', a: 'オーロラの勇者《ゆうしゃ》', e: '吹雪《ふぶき》の魔狼《まろう》 シロガルド',
      l: '吹雪《ふぶき》の魔狼《まろう》シロガルドが 遠《とお》ぼえすると、空《そら》の オーロラが くだけ散《ち》った。', m: '光《ひか》る たねを 集《あつ》め、オーロラを 空《そら》へ 返《かえ》せ！', z: '夜空《よぞら》に、オーロラが ゆれはじめた。',
      k: ['そらの オーロラが、われちゃった。', 'ひかる たねを あつめて、そらに かえそう！', 'オーロラが、ゆらゆら ひかったよ。'] },
    shima3: { w: '太古《たいこ》の大陸《たいりく》 ダイノガイア', a: '竜《りゅう》と話《はな》す者《もの》', e: '化石王《かせきおう》 ホネザルド',
      l: '化石王《かせきおう》ホネザルドが、恐竜《きょうりゅう》の時代《じだい》の 時計《とけい》を 止《と》めた。', m: '光《ひか》る たねの力《ちから》で、太古《たいこ》の時《とき》を 動《うご》かせ！', z: '石《いし》の時計《とけい》が 動《うご》き、恐竜《きょうりゅう》たちの声《こえ》が ひびいた。',
      k: ['きょうりゅうの しまの とけいが、とまっちゃった。', 'ひかる たねで、とけいを うごかそう！', 'とけいが、カチカチ うごいたよ。'] },
    shima4: { w: '海《うみ》に沈《しず》んだ都《みやこ》 アクアレム', a: '潮《しお》の紋章《もんしょう》を持《も》つ者《もの》', e: '深海《しんかい》の魔王《まおう》 クラーヴァ',
      l: '千年前《せんねんまえ》、深海《しんかい》の魔王《まおう》クラーヴァが、光《ひかり》の都《みやこ》を 海《うみ》に 沈《しず》めた。', m: '光《ひか》る たねを 集《あつ》め、都《みやこ》の明《あ》かりを 取《と》りもどせ！', z: '波《なみ》の下《した》で、都《みやこ》の明《あ》かりが ともった。',
      k: ['ひかりの まちが、うみに しずんじゃった。', 'ひかる たねで、あかりを つけよう！', 'うみの なかが、ぴかっと ひかったよ。'] },
    nihon: { w: '八《やっ》つの光《ひかり》の国《くに》', a: '方位《ほうい》を読《よ》む者《もの》', e: '霧《きり》の大妖怪《だいようかい》 モヤモヤン',
      l: '霧《きり》の大妖怪《だいようかい》モヤモヤンが、日本中《にほんじゅう》の 土地《とち》の名前《なまえ》を かくした。', m: '光《ひかり》の柱《はしら》に 立《た》ち、土地《とち》の名《な》を よび起《お》こせ！', z: '名前《なまえ》を よばれた土地《とち》から、霧《きり》が 晴《は》れていった。',
      k: ['もやもやの ようかいが、にほんを かくしちゃった。', 'ひかる はしらへ いって、きりを はらおう！', 'きりが、すうっと はれたよ。'] },
    sekai: { w: '光《ひかり》をつなぐ 六《むっ》つの大陸《たいりく》', a: '世界《せかい》を めぐる者《もの》', e: '言葉泥棒《ことばどろぼう》 ダンマリ伯爵《はくしゃく》',
      l: '言葉泥棒《ことばどろぼう》ダンマリ伯爵《はくしゃく》が、世界中《せかいじゅう》の「こんにちは」を ぬすんだ。', m: '国々《くにぐに》を めぐり、世界《せかい》の声《こえ》を 取《と》りもどせ！', z: '世界《せかい》の あちこちから、あいさつの声《こえ》が 聞《き》こえてきた。',
      k: ['どろぼうが、せかいの「こんにちは」を とっちゃった。', 'いろいろな くにへ いって、とりもどそう！', '「こんにちは」が、きこえてきたよ。'] },
    race: { w: '星界《せいかい》グランプリ', a: '流星《りゅうせい》の走《はし》り手《て》', e: '闇《やみ》の帝王《ていおう》 ヤミノス',
      l: '千年《せんねん》に一度《いちど》の 大会《たいかい》。闇《やみ》の帝王《ていおう》ヤミノスが、優勝《ゆうしょう》の星《ほし》を ねらう。', m: '光《ひかり》より 速《はや》く かけぬけ、星《ほし》を 守《まも》れ！', z: '君《きみ》の走《はし》りが、夜空《よぞら》に 光《ひかり》の道《みち》を 残《のこ》した。',
      k: ['やみの おうさまが、おほしさまを ねらっているよ。', 'びゅーんと はしって、おほしさまを まもろう！', 'そらに、ひかりの みちが できたよ。'] },
    tochi: { w: '創世《そうせい》の大地《だいち》 ハジマリア', a: '大地《だいち》を創《つく》る者《もの》', e: '虚無王《きょむおう》 カラッポス',
      l: '虚無王《きょむおう》カラッポスが 去《さ》ったあと、この大地《だいち》には 何《なに》も 残《のこ》らなかった。', m: '君《きみ》の家《いえ》から、新《あたら》しい世界《せかい》を 創《つく》りだせ！', z: '君《きみ》の家《いえ》の明《あ》かりが、大地《だいち》を てらした。',
      k: ['ここは、まだ なにも ない せかい。', 'きみの おうちを つくって、にぎやかに しよう！', 'おうちに、あかりが ついたよ。'] },
    honster: { w: '封印《ふういん》の大図書館《だいとしょかん》 ビブリオン', a: '本《ほん》の召喚士《しょうかんし》', e: '本食《ほんく》いの魔王《まおう》 モジクイーン',
      l: '本食《ほんく》いの魔王《まおう》モジクイーンが、物語《ものがたり》の けものたちを 本《ほん》に 封《ふう》じた。', m: '読《よ》んだ物語《ものがたり》を 語《かた》り、君《きみ》だけの けものを よび出《だ》せ！', z: '君《きみ》の言葉《ことば》で、本《ほん》の封印《ふういん》が とけた。',
      k: ['ほんの なかに、モンスターが とじこめられているよ。', 'ほんの おはなしを して、だしてあげよう！', 'ほんから、モンスターが でてきたよ。'] },
    kyo: { w: '絆《きずな》の聖戦《せいせん》', a: '光《ひかり》の戦士団《せんしだん》', e: '影《かげ》の巨神《きょしん》 ヒトリボス',
      l: '影《かげ》の巨神《きょしん》ヒトリボスは、一人《ひとり》の力《ちから》では 倒《たお》せない。', m: '心《こころ》を 合《あ》わせ、伝説《でんせつ》の合体《がったい》わざを 放《はな》て！', z: 'みんなの光《ひかり》が、影《かげ》を 照《て》らした。',
      k: ['おおきな かげの まおうが きたよ。', 'みんなで、ちからを あわせよう！', 'みんなの ひかりが、ぴかっと ひかったよ。'] },
    cave: { w: 'わすれられた地下王国《ちかおうこく》', a: '闇《やみ》を照《て》らす者《もの》', e: '影《かげ》の番兵《ばんぺい》',
      l: '地《ち》の底《そこ》には、大魔王《だいまおう》に 名前《なまえ》を うばわれた 王国《おうこく》が ねむっている。', m: '影《かげ》の番兵《ばんぺい》を こえ、一番奥《いちばんおく》の とびらを 開《ひら》け！', z: '地下《ちか》の王国《おうこく》に、小《ちい》さな光《ひかり》が ともった。',
      k: ['つちの なかに、わすれられた くにが あるよ。', 'かげの へいを こえて、おくまで いこう！', 'つちの なかに、ひかりが ついたよ。'] },
    yubi: { w: '星《ほし》つなぎの神殿《しんでん》', a: '星《ほし》を結《むす》ぶ者《もの》', e: '夜《よる》の魔法使《まほうつか》い ホシカクシ',
      l: '夜《よる》の魔法使《まほうつか》いホシカクシが、星座《せいざ》の線《せん》を 消《け》してしまった。', m: '指先《ゆびさき》の光《ひかり》で、もう一度《いちど》 線《せん》を 結《むす》べ！', z: '線《せん》が 結《むす》ばれ、夜空《よぞら》が 輝《かがや》いた。',
      k: ['まほうつかいが、おほしさまの せんを けしちゃった。', 'ゆびで、せんを つなごう！', 'おそらが、きらきら ひかったよ。'] }
  };
  function base(id) { return W[id] ? id : String(id || '').split('_')[0]; }
  function has(id) { return !!W[base(id)]; }
  function of(id, small) { var b = W[base(id)]; return b ? { w: b.w, a: b.a, e: b.e, l: small ? b.k[0] : b.l, m: small ? b.k[1] : b.m, z: small ? b.k[2] : b.z, pic: b.pic } : null; }
  function clear(id, small) { var b = of(id, small); return b ? b.z : ''; }
  var API = { all: W, has: has, of: of, clear: clear };
  if (typeof module !== 'undefined') { module.exports = API; return; }

  // ---- はじめての時だけ（端末におぼえる。あそぶページの記録には入れない） ----
  var KEY = 'densetsu', ME = document.currentScript && document.currentScript.src || '', DIR = ME.replace(/js\/densetsu\.js.*$/, ''), VER = (ME.match(/\?.*$/) || [''])[0];
  function memo() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function seen(id) { return !!memo()[base(id)]; }
  function mark(id) { var m = memo(); m[base(id)] = 1; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }
  function ruby(s) { return String(s).replace(/([一-龥々]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  function yomi(s) { return String(s).replace(/([一-龥々]+)《([^》]+)》/g, '$2').replace(/([ぁ-んー]) (?=[ぁ-ん])/g, '$1'); }   // むずかしい言葉が多いので、声には全部 よみがなで渡す

  var CSS = '.dn{position:fixed;inset:0;z-index:70;overflow:auto;background:radial-gradient(120% 90% at 50% 30%,#3a2a78 0,#150f38 55%,#07051a 100%);color:#fff;font:700 22px/1.7 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;word-break:keep-all;text-align:center;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:12px 16px;box-sizing:border-box;touch-action:manipulation;animation:dn-in .5s both}@keyframes dn-in{from{opacity:0}}'
    + '.dn-fb{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;opacity:.2}.dn-b{position:relative;max-width:820px;width:100%}.dn-t{margin:0 0 6px;font-size:15px;letter-spacing:.3em;color:#ffd873}.dn h2{margin:2px 0 8px;font-size:32px;line-height:1.5;color:#ffe9a8;text-shadow:0 0 18px #ff9d2e,0 2px 0 #5a2c00}.dn-s{position:relative;margin:0 auto;box-sizing:border-box;width:min(700px,100%,74vh);aspect-ratio:8/5;border-radius:16px;overflow:hidden;border:3px solid #ffd873;box-shadow:0 0 34px rgba(160,110,255,.65);background:#1b1444}.dn-s img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.dn-s .bg{filter:brightness(.62) saturate(.9);animation:dn-z 12s linear both}.dn-s .ek{object-fit:contain;filter:drop-shadow(0 0 16px #b28cff);animation:dn-e 1.1s .3s both}@keyframes dn-z{to{transform:scale(1.12)}}@keyframes dn-e{from{opacity:0;transform:translateY(24px) scale(.92)}}'
    + '.dn-e{position:absolute;left:0;right:0;bottom:0;padding:14px 8px 4px;font-size:21px;line-height:1.6;background:linear-gradient(transparent,rgba(7,5,26,.88) 45%)}.dn p.dn-l{margin:12px 0 0}.dn p.dn-m{margin:4px 0 0;font-size:25px;color:#ffe27a}.dn p.von{text-shadow:0 0 14px #fff}.dn button{font:inherit;font-size:24px;margin-top:14px;min-height:60px;padding:4px 40px;border-radius:14px;border:3px solid #7a3600;background:#ff8a1f;color:#fff;box-shadow:0 5px 0 #7a3600;cursor:pointer}'
    + '@media (min-width:760px) and (min-height:700px){.dn{font-size:25px}.dn h2{font-size:42px}.dn p.dn-m{font-size:31px}.dn-e{font-size:26px}.dn button{font-size:30px;min-height:74px;padding:4px 56px}}@media (max-width:620px){.dn{font-size:18px}.dn h2{font-size:23px}.dn p.dn-m{font-size:20px}.dn-e{font-size:17px}}@media (max-height:480px){.dn{font-size:15px;line-height:1.5;padding:4px 12px}.dn h2{font-size:19px;margin:0 0 2px}.dn-t{display:none}.dn-s{width:45vh}.dn-e{font-size:13px;padding:8px 4px 0}.dn p.dn-l{margin-top:4px}.dn p.dn-m{font-size:17px;margin:0}.dn button{font-size:18px;min-height:44px;margin-top:4px}}'
    + '.dn.still,.dn.still *{animation:none!important}@media (prefers-reduced-motion:reduce){.dn,.dn *{animation:none!important}}';
  function open(id, o) {
    o = o || {}; var b = of(id, o.small); if (!b) return Promise.resolve(); mark(id);
    if (!document.getElementById('dn-css')) { var s = document.createElement('style'); s.id = 'dn-css'; s.textContent = CSS; document.head.appendChild(s); }
    var d = document.createElement('div'); d.className = 'dn novb noruby' + (o.still ? ' still' : '');
    d.innerHTML = (o.img ? '<img class="dn-fb" src="' + o.img + '" alt="">' : '') + '<div class="dn-b"><p class="dn-t">' + (o.small ? 'でんせつ' : ruby('伝説《でんせつ》')) + '</p><h2>' + (o.small ? yomi(b.w) : ruby(b.w)) + '</h2><div class="dn-s">' + (o.img ? '<img class="bg" src="' + o.img + '" alt="">' : '') + (b.pic ? '<img class="ek" src="' + DIR + 'img/densetsu/' + base(id) + '.webp' + VER + '" alt="">' : '')
      + (o.small ? '' : '<div class="dn-e">' + ruby(b.e) + '</div>') + '</div><p class="dn-l">' + ruby(b.l) + '</p><p class="dn-m">' + ruby(b.m) + '</p><button>' + (o.small ? 'いくぞ！' : ruby('行《い》くぞ！')) + '</button></div>';
    document.body.appendChild(d);
    return new Promise(function (ok) {
      var over = false, t0 = Date.now(), min = 2500 + yomi(b.l + b.m).length * 150, Y = root.Yomi, ls = [['.dn-l', b.l], ['.dn-m', b.m]].map(function (x) { return { t: yomi(x[1]), el: d.querySelector(x[0]) }; });
      function end() { if (over) return; over = true; if (Y) Y.stop(); d.remove(); ok(); }
      function auto() { if (over) return; if (document.hidden) return setTimeout(auto, 800); var left = min - (Date.now() - t0); if (left > 0) return setTimeout(auto, left); end(); }   // 声が終わり、読む時間もたったら 自動で始まる
      ['pointerdown', 'pointerup', 'touchstart', 'click'].forEach(function (k) { d.addEventListener(k, function (e) { e.stopPropagation(); }); });
      d.querySelector('button').onclick = end; d.querySelector('button').focus({ preventScroll: true });
      setTimeout(function () { if (over) return; if (Y && Y.ok()) Y.say(ls).then(function () { setTimeout(auto, 700); }); else auto(); }, 500);
    });
  }
  function start(id, o) { return !has(id) || seen(id) ? Promise.resolve() : open(id, o); }
  API.open = open; API.start = start; API.seen = seen; root.Densetsu = API;
})(typeof window === 'undefined' ? globalThis : window);
