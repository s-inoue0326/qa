# 10の どうじょうの見本を1枚の HTML にまとめる：python ju_1mai.py <asobu フォルダ> <出力.html>
import base64, json, os, re, sys
A, O = sys.argv[1:3]; D = A + '/dojo/'; b = lambda f, t: 'data:%s;base64,' % t + base64.b64encode(open(f, 'rb').read()).decode()
I = {'ju.json': json.load(open(D + 'ju.json')), 'me_idle': b(A + '/img/boy/fudan_w0_idle.webp', 'image/webp'), 'me_joy': b(A + '/img/boy/fudan_w0_joy.webp', 'image/webp')}
for f in 'haikei hako10 hako10f shiki hiraku maki mon1 sen_idle sen_talk sen_joy'.split(): I['img/' + f + '.webp'] = b(D + 'img/' + f + '.webp', 'image/webp')
for f in os.listdir(D + 'koe_ju'): I['koe_ju/' + f] = b(D + 'koe_ju/' + f, 'audio/mpeg')
h = open(D + 'ju.html').read(); h = re.sub(r'<script src="\.\./js/yoru[^>]*></script>\n', '', h)
h = re.sub(r'<script src="ju\.js[^>]*></script>', lambda m: '<script>window.DOJO_IN=' + json.dumps(I, ensure_ascii=False) + '</script>\n<script>' + open(D + 'ju.js').read() + '</script>', h)
h = h.replace(',viewport-fit=cover', ''); open(O, 'w').write(h); print(len(h))
