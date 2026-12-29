# 見本を1枚の HTML にまとめる：python dojo_1mai.py <asobu フォルダ> <出力.html>
import base64, json, os, re, sys
A, O = sys.argv[1:3]; D = A + '/dojo/'; b = lambda f, t: 'data:%s;base64,' % t + base64.b64encode(open(f, 'rb').read()).decode()
I = {'kuku.json': json.load(open(D + 'kuku.json'))}
for d in ('img', 'koe'):
    for f in os.listdir(D + d): I[d + '/' + f] = b(D + d + '/' + f, 'image/webp' if d == 'img' else 'audio/mpeg')
for f in ('kenshi_idle', 'kenshi_joy', 'kodomo_idle'): I['../img/people/%s.webp' % f] = b(A + '/img/people/%s.webp' % f, 'image/webp')
h = open(D + 'index.html').read(); h = re.sub(r'<script src="\.\./js/yoru[^>]*></script>\n', '', h)
h = re.sub(r'<script src="dojo\.js[^>]*></script>', lambda m: '<script>window.DOJO_IN=' + json.dumps(I, ensure_ascii=False) + '</script>\n<script>' + open(D + 'dojo.js').read() + '</script>', h)
h = h.replace(',viewport-fit=cover', '').replace('</title>', '</title>\n<meta name="claude:search" content="かけ算の1つの段を、のぼり・くだり・ばらばらの3つで通す子ども向けの遊び。おさらにみかんを置きながら九九を読み、最後は絵なしで答える。">', 1)
open(O, 'w').write(h); print(len(h))
