# ブロック カート（レースのミニゲーム）

あそぶページから関数で呼ぶ部品です。このフォルダの中だけで動き、あそぶページのファイルは変えません。記録も残しません（`kids_save` にも localStorage にも触りません）。

単独で試す：`/qa/asobu/race/index.html`

## 呼び方

```html
<script src="race/race.js?r=3"></script>
```
```js
Race.open({
  who: 'boy',                       // 'boy' か 'girl_<服>_<髪>'（dress.js と同じ名前。例 girl_y2k_twin5）
  quiz: function () { return { q: '7 ＋ 5 は？', a: '12', c: ['12', '13', '11'] }; },   // 門に来るたびに1問。c は3つ
  onAnswer: function (q, first, info) {},   // first＝1回目で合った。info＝{ again: もう一度の問題か, ok: 合ったか, pick: えらんだ答え }
  onResult: function (r) { return 'コイン +5'; },   // 1レース終わるごと。返した文を結果の画面に出す（無くてよい）
  still: false, level: 0, course: 'shima'          // 動きをひかえめに・相手の強さ 0〜2・コース（どれも無くてよい）
}).then(function (list) {});        // 「もどる」「おわる」で閉じたとき。list＝終えたレースの結果
```
結果 `r`：`rank`・`time`・`right`（正解の数。もう一度の問題も含む）・`total`・`log`（`{q, ok, pick, again}` の一覧）・`course`・`level`。
ページの `Sound`・`Bgm`・`Pad` があれば使います。閉じると、曲と `Pad.field` を元に戻します。開くまで大きいファイル（立体と three.js）は読みません。

## 決まり

- 3周・6台・約90秒。門は1周に2つ、合計6問。まちがえても減る物は無く、正しい式を見せ、あとの門でもう一度出す。
- 正解すると長く加速する。全部まちがえると、やさしい相手でも下の順位になる強さにしてある（`test/test.js` の miss と kid で確かめる）。
- 星は最高の速さが少し上がるだけで、コインではない。コインを渡すなら正解の数で決める。
- おたすけハンドル：道にそって自動で曲がる。子供は左右に寄せるだけでよい。

## 古い端末

- 目安は iPad 第6世代（iPadOS 17.7）。`view.js` の `LV` が4段の軽さで、1コマの長さを見て自動で下げる（細かさ → 見える遠さ → 小さい物 → 遠くの相手を軽い形 `far` に）。
- WebKitGTK 2.44（Safari 17 と同じ世代）で最初から最後まで通ることを `wk.py` で確認。実機の速さは未確認。

## ファイル

- `core.js` 計算（数字は上の `R` だけで変える。画面を知らない）／`view.js` 絵／`race.js` 画面・操作・音／`race.css`
- `m/` 立体（.glb）と道の表（.json）。Blender（bpy）で作成。作り方は project-files の `ゲーム/レース/作り方/`（rlib.py・riders.py・props.py・course.py）
- コースを足す：`course.py` の `COURSES` に1つ足して作り、`race.js` の `COURSES` に名前を足す
- 直したら、読み込む側の `?r=` を1つ上げる（中のファイルにも同じ番号が付く）
- 点検：`node asobu/race/test/test.js`（コース名を付けると片方だけ）。写真は project-files の作り方にある s1.js・s2.js・emb.js
