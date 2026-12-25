# 子供用のあそぶページ（/qa/asobu/、2026-12-25〜 試作）
- 勉強アプリとは別のページ。保存は IndexedDB の `kids_save` だけ。localStorage（qa_…）は読み書きしない。sw.js もこのページを保存しない。
- `data/rules.json` 名前と数字の全部／`data/town.json` 1地方の話・マス・敵の順／`data/art.json` 絵の場所（差し替えはここだけ）。
- `js/engine.js` 戦いの計算／`js/core.js` 進み方（この2つは画面に触らない。スイッチへ移すときに書き直す部分）。
- 歩くマップ：`data/field.json`（マップの形＝文字の表、出来事 `ev`、おうちの場所 `plots`）／`js/field.js`（通れる・道さがし・つぎの目的地。画面に触らない）／`js/tiles.js`（マップの絵を描く）／`js/walk.js`（描いて動かす。指・十字ボタン・矢印キー）。この4つは子供用の文や話を知らないので、別のアプリでも使える。
- 出来事を足す：`field.json` の `ev` に1行（`kind`・`at`、よけた後の場所 `after`、ふさぐマス `block`、進む順番 `node`・`i`）。新しい種類は `js/ui.js` の `LOOK`（見た目）と `EV`（中身）に1つずつ足す。べんきょうの問題を足すときもここ。
- 導入の話：文と絵の順番は `town.json` の `story.intro`、絵の作りは `js/story.js`（`pic` の種類ごとに1つ）。はじめの1回と「せってい→おはなしを みる」で出る。
- 音楽：`js/music.js`。自作の曲を文字（和音と音の長さ）で書き、その場で鳴らす（音のファイルは無い）。`Bgm.play('town')` で切り替え、`Bgm.play(null)` で止める。問題を考える間は止める。
- 町の人：文は `town.json` の `people`（進んだマスの数で変わる）、立つ場所は `field.json` の `person`、絵は `art.json` の `people`。絵が null の人は町に出ない。
- 問題：手番ごとに1問（解かないと攻撃できない。`core.js` の `C.step`・`C.win` が確かめる）。中身は `js/quiz.js` の `SETS`（10をつくる〜九九の8段）。はじめの1問でもらえるキラは `rules.json` の `quiz`。
- 記録：`s.quiz`（段・日ごとの問題数と時間・別の日にまた出た問題）。「せってい→おうちの ひとへ」に出る。記録は1人ずつ別（`js/save.js` の main・p2〜p4、最後に遊んだ子から始まる）。
- お金と道具：`rules.json` の `mode`（難しさ3つの倍率。`lose`＝負けたときに減るコインの割合）・`area`・`tiers.coin`・`items.coin`・`heal`。ブロックは家だけに使う。
- そうさ：`js/pad.js`。画面のスティックと A・B・X・Y、本物のコントローラー（ブラウザの Gamepad API）、キーボード（矢印・Enter・x）を同じ動きにまとめる。歩く画面の割り当ては `ui.js` の `Pad.field`。A と B の番号は機械で逆になるので、はじめに「A を おしてね」と聞いて `s.opt.pad` に覚える。
- ずかん：番号の順と説明は `data/dex.json`（ふえたら後ろに足す）、会った・たおした・さがすの決まりは `core.js` の `C.dex`・`C.dexFind`、画面は `ui.js` の `dic`・`page`。会った子（`s.met`）は絵と説明、たおした子は「よわい いろ」も出る。まだの子は影、絵の無い子（rules.json の art が done でない）は「？」。
- おうち作り：`js/build.js`（設計図の形づくりと答え合わせ。画面を知らない）、段・コインは `data/rules.json` の `plan`、記録は `s.plan`（`core.js` の `C.planDone`）。種類は see 見本の立体／turn 見本と向きがちがう／view うえ・まえ・よこの図。絵は `pixel.js` の `home`（どの角度でも描ける）と `plans`。だいくさんの仕事は `town.json` の `then: job`。
- 急に出会う敵：`field.json` の `foes`（hidden＝見えない、visible＝全部見える）、`show`（見えたままの強い相手）、`safe`（出ない四角）、`zones`（出る相手。消すと、くじで出会う戦いは起きない）。割合は `rules.json` の `meet`、難しさは `mode`、よける合図の長さと幅は `timing`。勉強用の町では `zones` を消し、battle を置かなければ敵は出ない。
- 体力：へった分だけを `hurt` に持つ。石（warp）と やすむ所（rest）で0に戻る。負けると `rest`（最後に通った石）へ。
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
