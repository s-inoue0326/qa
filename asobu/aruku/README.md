# 歩く立体の土台（`js/aruku3d.js`、2026-12-27〜）

人が歩く・走る・跳ぶ、後ろから追うカメラ、画面のスティックとボタン、床と壁の当たり。3Dの島（`mini/shima.js`）と 家づくりが同じ物を使う。遊びの中身は ここに入れない。直したら、使っている両方の遊びを確かめる。

試すページ：`/qa/asobu/aruku/`（`?w=girl_y2k_bob` で人を替える）。点検：`node asobu/test/aruku3d.js`

## 約束
- 1ブロック＝1、Y が上、向き0で -Z が前。体の位置は足もとの まん中。体は はば0.6・高さ1.7。1段は歩いて上がる。跳ぶ高さは約2.2（2ブロック）。数字は `Aruku3D.B`
- 地面は `solidAt(x,y,z)`（整数のマス→うまっているか）か `groundAt(x,z,y)`（高さ）。動く床や箱は `boxes()`（`{x0,x1,y0,y1,z0,z1, dx,dy,dz}`、dx〜dz は前のコマから動いた分。step の前に動かす。`off: true` で無いことになる）

## まとめて使う（ゲームセンターの外）
```js
var A = Aruku3D.make({ canvas, el: ボタンの入れ物, solidAt, boxes, x, y, z, yaw, dead: -8, onFall: function (p) { p.back(); },
  who: 歩く人の部品（stage.load('aruku/w_boy_fudan.glb') の戻り値）, on: function () { return 操作を受けてよいか; }, act: 2つ目のボタンの絵（svg）, tap: function (x, y) {} });
// 毎コマ：動く床を動かす → var P = A.step(dt)（P.act＝2つ目のボタン） → 自分の処理 → A.draw(dt)。終わりに A.close()
A.scene / A.camera / A.ren / A.player（x,y,z,yaw,on,speed） / A.cam（yaw,pitch,dist） / A.ray(画面x, 画面y, 遠さ) → 当たったマスと面の向き
```
自分の `ren`・`scene`・`camera` を渡してもよい（`make({ canvas, ren, scene, solidAt, start: [x, y, z], yaw, onTap })`）。その時は `close()` でも捨てず、足した人・影・明かり・ボタンだけ外す。大きさと細かさの調整は渡した側がする。
`onTap(画面x, 画面y)` は、右側（スティックとボタン以外）を 短く動かさずに さわった時だけ呼ぶ。

絵を別の所で出す時は、部品だけ使う：`mover`（体）・`camera`・`pad`・`hito`（歩く人）・`cast`（線とマス）・`land`（ブロックの網目。すみを暗くする）。

## 歩く人（`w_<名前>.glb`）
`race/m/` と同じ名前（`dress.js` の服と髪）。体・腕・足の5つに分かれ、付け根の場所は全員同じ（`Aruku3D.PIV`）。作り方は共有フォルダの `ゲーム/歩く立体/作り方/walk.py`（riders.py・rlib.py と同じ所に置いて使う）。

- `boxes()` の箱に `still: true` を付けると、動かない床として「落ちた時にもどる場所」に使われる（動く床には付けない）。
- `cam.aim = { yaw, pitch, dist, x, z }`：なぞの場所などで、カメラを見やすい向きへ ゆっくり寄せる。`x, z` を入れると 主人公と そこの間を見る。`null` で元にもどる。右側をなでている間は 遊ぶ人が優先。
