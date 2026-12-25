バトルの背景6枚（480×160、アプリでは2倍で表示）。本人が 2026-12-25 に「6枚とも入れる」を選択。
- vox.js・common.js・*_main.js でブロックの世界を描き、Pixel Core（github.com/xikhar/pixelcore、MIT、commit 8c77ab4）で光と色を付けて書き出した。
- index.html の .gmbar.sc.sc-* に、損失なしの WebP を data URI で入れている（保存場所を使わず、電波がなくても出る）。
- 敵の立つ所（絵の横 255〜350）には、大きな物と敵に近い色を置かない。
