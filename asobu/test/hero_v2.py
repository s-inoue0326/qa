# 新しい主人公（2Dの絵。hero_1_idle.png の形の名前、背景は透明、右向き）を入れる：python3 asobu/test/hero_v2.py <絵のフォルダ>  … 本人のOKが出てから使う
# game/hero/v2/ に 320px の webp を作り、asobu/data/art.json の主人公を3段階（Lv1・10・20）に差し替える
import json, os, sys
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); out = os.path.join(root, 'game/hero/v2'); os.makedirs(out, exist_ok=True)
forms = []
for n, lv in ((1, 1), (2, 10), (3, 20)):
    f = {'lv': lv}
    P = ('idle', 'attack', 'hit', 'joy', 'guard', 'dodge', 'sleep'); ims = {p: Image.open(f'{src}/hero_{n}_{p}.png').convert('RGBA') for p in P if os.path.exists(f'{src}/hero_{n}_{p}.png')}
    for p in ('idle', 'attack', 'joy'): assert p in ims, f'{n}段目の {p} の絵がない'   # ほかの動きは無くてもよい（画面は待つ絵のまま動かす）
    b = [i.getbbox() for i in ims.values()]; x0, y0, x1, y1 = min(v[0] for v in b), min(v[1] for v in b), max(v[2] for v in b), max(v[3] for v in b)   # 全部の動きが入る正方形で、同じ位置に切る（まわりの余白を減らす）
    z = int(max(x1 - x0, y1 - y0) * 1.04); cx = (x0 + x1) // 2; box = (cx - z // 2, y1 + z // 50 - z, cx - z // 2 + z, y1 + z // 50)
    for p in ims:
        im = ims[p].crop(box); im.thumbnail((320, 320), Image.LANCZOS); im.save(f'{out}/hero_{n}_{p}.webp', quality=88); f[p] = f'../game/hero/v2/hero_{n}_{p}.webp'
    forms.append(f)
p = os.path.join(root, 'asobu/data/art.json'); a = json.load(open(p, encoding='utf-8')); a['hero']['forms'] = forms; json.dump(a, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('入れかえました', out)
