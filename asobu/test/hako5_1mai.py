# 5さい用の見本を1枚の HTML にまとめる：python hako5_1mai.py <asobu フォルダ> <出力.html>
import base64, json, os, re, sys
A, O = sys.argv[1:3]; D = A + '/dojo/'; b = lambda f, t: 'data:%s;base64,' % t + base64.b64encode(open(f, 'rb').read()).decode()
I = {'kuku.json': json.load(open(D + 'kuku.json'))}
for f in os.listdir(D + 'img'):
    if not re.match(r'mon[6-9]|obi|rou|hi\.', f): I['img/' + f] = b(D + 'img/' + f, 'image/webp')
for f in os.listdir(D + 'koe'):
    if re.match(r'5|n(\d|10)\.', f): I['koe/' + f] = b(D + 'koe/' + f, 'audio/mpeg')
h = open(D + 'hako5.html').read(); h = re.sub(r'<script src="\.\./js/yoru[^>]*></script>\n', '', h)
for n in ('dojo', 'hako5'): h = re.sub(r'<script src="%s\.js[^>]*></script>' % n, lambda m: ('<script>window.DOJO_IN=' + json.dumps(I, ensure_ascii=False) + '</script>\n' if n == 'dojo' else '') + '<script>' + open(D + n + '.js').read() + '</script>', h)
h = h.replace(',viewport-fit=cover', '').replace('</title>', '</title>\n<meta name="claude:search" content="字を読まない5歳の子が、箱の中のモンスターをさわって数え、同じ箱を増やし、ふたの中の数を当てる遊びの見本。">', 1)
open(O, 'w').write(h); print(len(h))
