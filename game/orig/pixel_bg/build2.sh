cd /home/user/w; S=/home/user/ext/pc/pixelcore/skills/pixelcore
one(){ n=$1; cp vox.js common.js $n/; if [ -f ${n}_main.js ]; then cp ${n}_main.js $n/main.js; else sed "s/__SCENE__/$n/" scenes_main.js > $n/main.js; fi; cd $n; export PX_PORT=$2; node $S/scripts/serve.mjs --port $PX_PORT --detach >/dev/null
 echo null > pal.json
 node $S/scripts/shot.mjs index.html --out shots/p.png --t 0 --view prelut >/dev/null 2>&1
 python3 -I - $(ls shots/p*.png | head -1) <<'P'
import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB');q=im.quantize(96,method=Image.Quantize.MEDIANCUT,kmeans=3)
p=q.getpalette()[:96*3];c=sorted({p[i]<<16|p[i+1]<<8|p[i+2] for i in range(0,len(p),3)});json.dump(c,open('pal.json','w'));print(sys.argv[1],len(c))
P
 node $S/scripts/shot.mjs index.html --out shots/f.png --t 0 --strict 2>&1 | grep -E "strict|OK"; }
for n in "$@"; do case $n in tower) p=8321;; maze) p=8322;; fort) p=8323;; work) p=8324;; boss) p=8325;; battle) p=8301;; esac; (one $n $p) & done; wait
