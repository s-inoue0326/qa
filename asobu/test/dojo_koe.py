# かけ算道場の声を作る（dojo/koe/*.mp3）。python dojo_koe.py <VOICEVOX のフォルダ> <dojo フォルダ> <段,段,…>
# 声は「VOICEVOX:九州そら」。画面の表記は利用の決まりなので消さない。置く物は jugyou_koe.py と同じ
import glob, io, json, os, re, subprocess, sys, wave
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
D, J, dan, only = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(',') if x != '0'], sys.argv[4:]   # 段に 0＝文だけ、4つ目からは作り直す文の番号
ort = Onnxruntime.load_once(filename=glob.glob(D + '/**/libvoicevox_onnxruntime.so*', recursive=True)[0])
syn = Synthesizer(ort, OpenJtalk(glob.glob(D + '/**/open_jtalk_dic*', recursive=True)[0]))
with VoiceModelFile.open(D + '/2.vvm') as m: syn.load_voice_model(m)
K = json.load(open(J + '/kuku.json')); ID = 16
def kata(t): return ''.join(chr(ord(c) + 96) if 'ぁ' <= c <= 'ん' else c for c in t)
def out(no, q, sp=1.0):
    for p in q.accent_phrases:
        if p.pause_mora: p.pause_mora['vowel_length'] = .2
    q.speed_scale = sp; q.intonation_scale = 1.05; q.volume_scale = 1.35; q.pre_phoneme_length = .05; q.post_phoneme_length = .12
    wav = syn.synthesis(q, ID); w = wave.open(io.BytesIO(wav)); print(no, round(w.getnframes() / w.getframerate(), 2), q.kana or '')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-b:a', '40k', J + '/koe/' + no + '.mp3'], input=wav, check=True)
def text(no, t): out(no, syn.create_audio_query(t, ID), 1.12 if re.match(r'i\d', no) else 1.0)   # はじめの説明は少し速く
nums = set()
for n in dan:
    text('d%d' % n, '%dの段。一つのお皿に、%d個ずつ。' % (n, n)); text('c%d' % n, '%dの段、クリア。技の巻物を、授けます。' % n)
    for k in range(1, 10):
        a, b = K['yomi'][n - 1][k - 1].split(' ')
        out('k%d%d' % (n, k), syn.create_audio_query_from_kana(kata(a) + "'、" + kata(b) + "'", ID), .95)   # 九九は、前と答えを平らに読む
        text('q%d%d' % (n, k), '%dかける、%dは？' % (n, k)); nums.add(n * k)
for z in sorted(nums): text('n%d' % z, str(z))
for no, t, y in K['say']:
    if not only or no in only: text(no, y)
