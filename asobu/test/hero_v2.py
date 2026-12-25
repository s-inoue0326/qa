# 主人公の絵（2D、見本から作ったもの）を入れる：python3 asobu/test/hero_v2.py <主人公v3_見本の絵 のフォルダ> <武器の絵 のフォルダ>
# 絵/hero_<段>_<動き>.png（待つ・くらう・眠る）と、武器つき/hero_<段>_<w1〜w6>_<動き>.png（攻撃・喜ぶ・まもる・よける）を game/hero/v2/ に webp で作り、
# asobu/data/art.json の主人公（Lv1・10・20 の3段階）と武器の絵を書きかえる。勉強アプリの絵（game/hero/hero_w…、game/items/）には触らない
import json, os, sys
from PIL import Image
src, wsrc = sys.argv[1], sys.argv[2]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); out = os.path.join(root, 'game/hero/v2'); os.makedirs(out, exist_ok=True)
W = ['w%d' % i for i in range(1, 7)]; URL = '../game/hero/v2/'; forms = []; ims = {}
for n in (1, 2, 3):
    for p in ('idle', 'hit', 'sleep'): ims[n, f'hero_{n}_{p}'] = Image.open(f'{src}/絵/hero_{n}_{p}.png').convert('RGBA')
    for w in W:
        for p in ('attack', 'joy', 'guard', 'dodge'): ims[n, f'hero_{n}_{w}_{p}'] = Image.open(f'{src}/武器つき/hero_{n}_{w}_{p}.png').convert('RGBA')
b = [i.getbbox() for i in ims.values()]; x0, y0, x1, y1 = min(v[0] for v in b), min(v[1] for v in b), max(v[2] for v in b), max(v[3] for v in b)   # 全部の絵を同じ正方形で切る（動きや武器が変わっても、位置と大きさが変わらない）
z = max(x1 - x0, y1 - y0) + 6; cx = (x0 + x1) // 2; box = (cx - z // 2, y1 + 4 - z, cx - z // 2 + z, y1 + 4); print('切る所', (x0, y0, x1, y1), box)
for (n, k), im in ims.items(): im.crop(box).save(f'{out}/{k}.webp', quality=88, method=6)
for n, lv in ((1, 1), (2, 10), (3, 20)):
    f = {'lv': lv, 'leg': {1: [0.578, 0.835, 0], 2: [0.578, 0.82, 0], 3: [0.5375, 0.865, 0.375]}[n]}; f.update({p: f'{URL}hero_{n}_{p}.webp' for p in ('idle', 'hit', 'sleep')}); f.update({p: f'{URL}hero_{n}_{{w}}_{p}.webp' for p in ('attack', 'joy', 'guard', 'dodge')}); forms.append(f)
for w in W:
    im = Image.open(f'{wsrc}/{w}.png').convert('RGBA'); im = im.crop(im.getbbox()); s = max(im.size); c = Image.new('RGBA', (s + 8, s + 8)); c.paste(im, ((s + 8 - im.width) // 2, (s + 8 - im.height) // 2)); c.thumbnail((192, 192), Image.LANCZOS); c.save(f'{out}/item_{w}.webp', quality=88, method=6)
p = os.path.join(root, 'asobu/data/art.json'); a = json.load(open(p, encoding='utf-8'))
a['hero'] = {'_': 'forms は Lv の小さい順。今の Lv 以下でいちばん大きいものを使う。{w} は もっている武器の番号（w1〜w6）', 'forms': forms}
a['item'] = {'w': URL + 'item_{id}.webp', 'a': '../game/items/{id}.webp'}
json.dump(a, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('入れかえました', len(ims) + len(W), '枚')
