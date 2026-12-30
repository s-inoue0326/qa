# 10こ入りの木の箱を、道場の青い箱（hako・hakof）から作る：python ju_hako.py <dojo/img>
# 横に長くして、木の色に変える（青い箱＝かけ算の「1つ分」と分けるため）
import sys
from PIL import Image
import numpy as np
D = sys.argv[1] + '/'
def nine(src, cols, W, H, rows):
    im = Image.open(D + src).convert('RGBA'); o = Image.new('RGBA', (W, H))
    def plan(p, T):
        e = (T - sum(b - a for a, b, s in p if not s)) / sum(1 for q in p if q[2]); r = []; x = 0
        for a, b, s in p: w = e if s else b - a; r.append((a, b, round(x), round(x + w))); x += w
        return r
    for a, b, x0, x1 in plan(cols, W):
        for c, d, y0, y1 in plan(rows, H): o.paste(im.crop((a, c, b, d)).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    return o
def wood(i):
    a = np.array(i); h = np.array(i.convert('RGB').convert('HSV')).astype(int); m = (h[..., 0] > 100) & (h[..., 0] < 190) & (h[..., 1] > 8)
    s = h[..., 1].copy(); h[..., 0] = np.where(m, 14, h[..., 0]); h[..., 1] = np.where(m, np.clip(s * 1.15, 0, 255), s); h[..., 2] = np.where(m & (s > 40), h[..., 2] * .66, h[..., 2])
    return Image.fromarray(np.dstack([np.array(Image.fromarray(h.astype('uint8'), 'HSV').convert('RGB')), a[..., 3]]))
wood(nine('hako.webp', [(0, 40, 0), (40, 415, 1), (415, 455, 0)], 820, 369, [(0, 40, 0), (40, 324, 1), (324, 364, 0)])).save(D + 'hako10.webp', quality=88)
wood(nine('hakof.webp', [(0, 45, 0), (45, 150, 1), (150, 250, 0), (250, 355, 1), (355, 402, 0)], 700, 314, [(0, 314, 1)])).save(D + 'hako10f.webp', quality=88)
