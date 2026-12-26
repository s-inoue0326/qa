# 子供用のあそぶページ（/qa/asobu/、2026-12-25〜 試作）
- 勉強アプリとは別のページ。保存は IndexedDB の `kids_save` だけ。localStorage（qa_…）は読み書きしない。sw.js もこのページを保存しない。
- `data/rules.json` 名前と数字の全部／`data/town.json` 1地方の話・マス・敵の順／`data/art.json` 絵の場所（差し替えはここだけ）。
- `js/engine.js` 戦いの計算／`js/core.js` 進み方（この2つは画面に触らない。スイッチへ移すときに書き直す部分）。
- 歩くマップ：`data/field.json`（マップの形＝文字の表、出来事 `ev`、おうちの場所 `plots`）／`js/field.js`（通れる・道さがし・つぎの目的地。画面に触らない）／`js/tiles.js`（マップの絵を描く）／`js/walk.js`（描いて動かす。指・十字ボタン・矢印キー）。この4つは子供用の文や話を知らないので、別のアプリでも使える。
- 出来事を足す：`field.json` の `ev` に1行（`kind`・`at`、よけた後の場所 `after`、ふさぐマス `block`、進む順番 `node`・`i`）。新しい種類は `js/ui.js` の `LOOK`（見た目）と `EV`（中身）に1つずつ足す。べんきょうの問題を足すときもここ。
- 導入の話：文と絵の順番は `town.json` の `story.intro`、絵の作りは `js/story.js`（`pic` の種類ごとに1つ）。はじめの1回と「せってい→おはなしを みる」で出る。
- 音楽：`bgm/*.mp3`（7曲、自作）。曲は `test/bgm/song.js` に音符で書き、`node asobu/test/bgm/make.js` で音のファイルにする。`js/music.js` は切れ目なくくり返すだけ。`Bgm.play('town')` で切り替え、`Bgm.play(null)` で止める。問題を考える間は止める。
- 町の人：文は `town.json` の `people`（進んだマスの数で変わる）、立つ場所は `field.json` の `person`、絵は `art.json` の `people`。絵が null の人は町に出ない。
- 問題：技を選んだあとに1問。1回目で合えば当たり、まちがえると外れる（`act.miss`。MPは減らない）。解かないと攻撃できない（`core.js` の `C.step`・`C.win` が確かめる）。中身は `js/quiz.js` の `SETS`（44段、1〜4年）。
- 記録：`s.quiz`（段・日ごとの問題数と時間・別の日にまた出た問題）。「せってい→おうちの ひとへ」に出る。記録は1人ずつ別（`js/save.js` の main・p2〜p4、最後に遊んだ子から始まる）。
- お金と道具：`rules.json` の `mode`（難しさ3つの倍率。`lose`＝負けたときに減るコインの割合）・`area`・`tiers.coin`・`items.coin`・`heal`。ブロックは家だけに使う。
- そうさ：`js/pad.js`。画面のスティックと A・B・X・Y、本物のコントローラー（ブラウザの Gamepad API）、キーボード（矢印・Enter・x）を同じ動きにまとめる。歩く画面の割り当ては `ui.js` の `Pad.field`。A と B の番号は機械で逆になるので、はじめに「A を おしてね」と聞いて `s.opt.pad` に覚える。
- ずかん：番号の順と説明は `data/dex.json`（ふえたら後ろに足す）、会った・たおした・さがすの決まりは `core.js` の `C.dex`・`C.dexFind`、画面は `ui.js` の `dic`・`page`。会った子（`s.met`）は絵と説明、たおした子は「よわい いろ」も出る。まだの子は影、絵の無い子（rules.json の art が done でない）は「？」。
- おうち作り：`js/build.js`（設計図の形づくりと答え合わせ。画面を知らない）、段・コインは `data/rules.json` の `plan`、記録は `s.plan`（`core.js` の `C.planDone`）。種類は see 見本の立体／turn 見本と向きがちがう／view うえ・まえ・よこの図。絵は `pixel.js` の `home`（どの角度でも描ける）と `plans`。だいくさんの仕事は `town.json` の `then: job`。
- 急に出会う敵：`field.json` の `foes`（hidden＝見えない、visible＝全部見える）、`show`（見えたままの強い相手）、`safe`（出ない四角）、`zones`（出る相手。消すと、くじで出会う戦いは起きない）。割合は `rules.json` の `meet`、難しさは `mode`、よける合図の長さと幅は `timing`。勉強用の町では `zones` を消し、battle を置かなければ敵は出ない。
- 体力とMP：へった分だけを `hurt`・`tire` に持つ。石（warp）・休む所（rest）・宿屋（person の `then: inn`、代金は `rules.json` の `inn`、足りなければただ）で0に戻る。負けると宿屋の前（`innPos`）から。
- 仲間が倒れた絵 `asobu/img/ko_*.webp`：フェニ・ユニコ（`ko_p1b`・`ko_p2b`）は正式な絵。ほか（`ko_e*`）は仮で、もとの絵の目を描きかえたもの（`test/ko.py`）。正式な絵ができたら `art.json` の `ko` を替える。
- `js/ui.js` 画面／`js/clock.js` 時間・ポーズ・音／`js/pixel.js` ブロックと背景をその場で描く／`js/save.js` 保存。
- 点検：`node asobu/test/test.js`（文の決まり・絵の有無・1,200周の通し）、`PLAYWRIGHT=… node asobu/test/shots.js . <出力先> [iPad縦|iPad横|スマホ|スマホ横]`（本物のブラウザで最初からボスまで＋写真）。
- js や data を直したら、index.html の `?v=` と ui.js の `V` を1つ上げる。
- 主人公の絵：`game/hero/v5_<段>_<武器>_<動き>.webp`（勉強アプリと同じ絵）。余白の合わせ方 `body` と足の分け方 `leg` は `art.json`。武器の見出しの絵だけ `game/hero/v2/item_*.webp`。
- `test/resume.js` 「つづきから」（連戦・ほる）と、保存・読み込みに失敗したときの動きを実際のブラウザで試す。とちゅうの所は `run`・`dig` にマスごとに持つ。

## 女の子・きせかえ・わざの見た目
- 女の子の絵は `js/dress.js` が、服と髪の体の絵（`img/girl/{服}_{髪}_body.webp`）に武器を重ねて作る。服と髪の名前、歩く足の割合も `dress.js` にある。踊りの絵の位置は `data/art.json` の `girl`。
- 選んだ姿は記録の `hero.kind`（boy / girl）・`hero.wear`・`hero.hair`。前からの記録には、開いたときに足す。
- 絵が読めないときは、男の子の絵で続ける。踊りの絵は大きいので、いま選んでいる1つだけを持つ（iPad のメモリのため）。
- わざの見た目は `js/fx.js`（属性5つ×強さ3つ）。画面全体をちかちか点滅させない。
- 女の子での通し点検：`GIRL=1 node asobu/test/shots.js . <出力先>`

## レベル100・わざ・ボスのランプ
- 育ちの計算は `js/grow.js`（画面に触らない。`rules.json` の `learn`・`moves`・`boss`・`foe` を読む）。経験値は問題に答えたときだけ入る（`C.quizDone`）。戦いに勝っただけでは入らない。記録は `s.hero` の `st`（段ごとの成績）・`miss`（まちがえた問題）・`won`（勝ったボスの数）。昔の `s.quiz` の段は使わない。
- 10レベル＝算数の1段＝ボス1体。出る順番は `rules.json` の `boss.order`。町は1つのままで、ボスに勝つと、お城のボスと外の敵が次の章のものに替わる（`C.chap`・`C.foeIdx`）。
- ボスの扉（`C.door`）：章の上のレベルになり、いまの段が身につくと開く。開かない理由は `why`（more＝もっと解く、tomorrow＝別の日にもう3問）。
- ボスのランプ：12問のうち8問を1回目で合うと全部つく。たりないと、体力を1より下げられない。当てずっぽうでは勝てないのが正しい動き。
- とっくん（`train()`）：まちがえた問題を5つ。次のボスの体力が1割へる（5割まで）。町の先生と、ボスに負けたあとから入る。
- わざ：4つまで持てる（`s.set`）。決めていなければ `T.best` のおまかせ。きほんの技はいつも使える。`s.hero.know` は、前の版で使えた技をレベルに関係なく残すための一覧。
- 前の記録の引きつぎは `C.upgrade`。レベルは章の上まで（1章＝10）に収め、合格していた段は「前の記録で合格」として残す。
- レベル100まで行けるかは `test/test.js` の「100まで」で確かめる。
- ボスの弱り方は `rules.json` の `boss.weak`：ランプ1つごとにボスの攻撃が7%弱まり、8つでこちらの攻撃が2倍。全問正解の子が、受け方だけで負けないため。
- まちがえた瞬間に `s.pend` へ書きとめ、合う前にやめても次に開いたとき（`C.settle`）まちがいとして残す。
- 長い技の名前の折り返しは `moves` の `br`（何文字目で折るか）。無ければ「ノ」のあと。

## 相性・たまご・しんか・がったい
- 相性の輪（`wheel()`）は `rules.json` の `beats` から描く。技のボタンの「ばつぐん！」「いまいち」は `rate()`。
- たまごの子（`rules.json` の `monsters` で `art: "egg"`）は野生では出ない。たまごは問題を解くと見つかり、5問でかえる。中の子は選んだたまごで決まっていて、くじはない。数字は `egg`、計算は `js/grow.js` の `egg*`・`pal*`。`T.eggStep` は `T.answer` より先に呼ぶ。
- 進化は2回で、姿は3つ（`T.stage`、`rules.json` の `egg.evolve`）。合体できるのは3の姿から（`fuse.from`）。進化が1回だった版の記録は、開いたときに1度だけ直す（`T.palFix`、目印は `hero.pv`）。絵は `test/kid_art.py` で作り、姿の大きさは `STAGE` で決める。
- 見つけた・かえった・しんかした、の知らせは `s.news` にためて、歩く画面に出たときに順番に見せる（`tellAll`）。戦いやとっくんは止めない。
- がったい：しんかした子といっしょで、ゲージが20になると使える。1つの戦いで1回、3手番。数字は `fuse`。必殺技は、相性が悪くても弱くならない。
- 絵の動きは `img/fuse/{id}_join.webp`（合体）と `_hit.webp`（必殺技）。1枚に8×5コマ。位置と、当たるコマは `art.json` の `fuse`。作り直しは `test/kid_art.py`。
- 女の子は `_girl` つきの動き。つながるまでのコマは飛んでくるブロックだけなので、いまの服と髪の立ち絵を下に敷く（位置は `art.json` の `fuse.girl`）。合体した後は、どの服・髪でも同じ姿になる。
- 合体中は、画面の主人公と仲間（`U.hero`・`U.friend`）が同じ1人を指す。動きの絵が読めないときは、主人公が仲間の色の光をまとう。

## MP・漢字・学年・ふりがな（?v=30〜）
- 部品（`engine.js`・`grow.js`・`quiz.js`・`rules.json`）はルール担当が作った物をそのまま置く。数字は `rules.json` だけを直す。`"wait": true` の武器は、絵がまだ無いので店に出さない。絵を入れたら消す。
- 相手の攻撃：`defend()`。漢字を1字書いて受ける（`js/write.js`）か、よける。`guard` は a きれい／b 書けた／c 雑／d ちがう。ダメージの割合は `rules.json` の `guard`。はじめて書く字は、お手本をなぞる形で始まり、見ても損をしない。
- 漢字のデータ `data/kanji.json`（1〜4年の642字）：文と読みは `test/kanji.txt`、作り直しは `node asobu/test/kanji_data.js <KanjiVGのkanjiフォルダ>`。線は KanjiVG（© Ulrich Apel、CC BY-SA 3.0）を加工した物なので、`by` の文と「おうちの方へ」の表示を消さない。
- 字の判定 `js/kanji.js`：線の向き・位置と形の特ちょうを見くらべる。まちがいの判定は甘め（`LIM`）。書き順は問わない。直したら `node asobu/test/kanji.js` を回す。作った手本のくずれ方で調べた物で、実際の子供の字ではまだ確かめていない。
- 書く画面の文には漢字を使わない（答えが見えてしまうため）。
- 学年：算数は `hero.grade`・`hero.from`、漢字は `s.grade`。子供1人ずつ、教科ごとに持つ。「おうちの方へ」で変える。遊ぶ画面に学年は出さない。
- ふりがな：文はふつうに漢字で書く。`js/ruby.js` が表を見て自動で付ける。表に無い字は `node asobu/test/ruby.js` が知らせる（`-v` で読みを全部出す。2通りの読みがある字は目で見る）。付けたくない所は `class="noruby"`。
- 記録の形を変えるときは `core.js` の `C.VER` を上げ、`C.upgrade` で直す。直す前の写しが `old_main` などの名前で1つ残る（`GameSave.keep`）。
- 点検の順：`test.js` → `ruby.js` → `resume.js` → `shots.js`（`GRADE=1〜4` で学年を選べる）。画面を動かす助けは `test/play.js`。
