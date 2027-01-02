# 声（wav）を文字にする。外のサービスへは送らない。初めに：pip install sherpa-onnx、下の URL の部品（約560MB）を取って展開する
#   https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-turbo.tar.bz2
#   python3 koe.py <展開したフォルダ> a.wav b.wav …
import sys,wave,numpy as np,sherpa_onnx as S
d=sys.argv[1].rstrip('/')+'/'
r=S.OfflineRecognizer.from_whisper(encoder=d+'turbo-encoder.int8.onnx',decoder=d+'turbo-decoder.int8.onnx',tokens=d+'turbo-tokens.txt',language='ja',num_threads=4)
for f in sys.argv[2:]:
    w=wave.open(f); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
    p=float(abs(x).max()) if len(x) else 0; n=w.getframerate()//10
    e=[float(np.sqrt((x[i:i+n]**2).mean())) for i in range(0,len(x)-n,n)] or [0]
    # iPad の録音はとても小さい（本物の iPad 第6世代で、いちばん大きい所が 0.003）。大きさだけで無音と決めず、大小の差（声なら3倍以上）で見る
    if p<0.0005 or max(e)<3*max(np.percentile(e,10),1e-6): print(f,'｜（無音）'); continue   # 音が無いと、無い言葉を作ることがあるため
    if p<0.01: print(f,'｜（小さい声。聞きまちがいに注意 最大',round(p,4),'）',end=' ')
    s=r.create_stream(); s.accept_waveform(w.getframerate(),x/p*.8); r.decode_stream(s); print(f,'｜',s.result.text)
