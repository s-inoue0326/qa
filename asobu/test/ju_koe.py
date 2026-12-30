# 10の どうじょう の声を作る（dojo/koe_ju/*.mp3）。python ju_koe.py <VOICEVOX のフォルダ> <dojo フォルダ> [作り直す番号… か nai＝まだ無い声だけ]
# 声は「VOICEVOX:九州そら」。画面の表記は利用の決まりなので消さない。置く物は jugyou_koe.py と同じ
import glob, io, json, os, subprocess, sys, wave
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
D, J, only = sys.argv[1], sys.argv[2], sys.argv[3:]
ort = Onnxruntime.load_once(filename=glob.glob(D + '/**/libvoicevox_onnxruntime.so*', recursive=True)[0])
syn = Synthesizer(ort, OpenJtalk(glob.glob(D + '/**/open_jtalk_dic*', recursive=True)[0]))
with VoiceModelFile.open(D + '/2.vvm') as m: syn.load_voice_model(m)
def out(no, t):
    if only and no not in only and not (only == ['nai'] and not os.path.exists(J + '/koe_ju/' + no + '.mp3')): return
    q = syn.create_audio_query(t, 16)
    for p in q.accent_phrases:
        if p.pause_mora: p.pause_mora['vowel_length'] = .25
    q.speed_scale = .97; q.intonation_scale = 1.05; q.volume_scale = 1.35; q.pre_phoneme_length = .05; q.post_phoneme_length = .12
    wav = syn.synthesis(q, 16); w = wave.open(io.BytesIO(wav)); print(no, round(w.getnframes() / w.getframerate(), 2), q.kana)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-b:a', '32k', J + '/koe_ju/' + no + '.mp3'], input=wav, check=True)
for no, _, y in json.load(open(J + '/ju.json'))['say']: out(no, y)
for n in range(1, 10):
    out('m%d' % n, '十から、%dを引くと、いくつ？' % n)
    out('l%d' % n, '%dと、いくつで、十？' % n)
    out('d%d' % n, '%dと%dで、十。だから、十引く%dは、%d。' % (n, 10 - n, n, 10 - n))
    out('o%d' % n, '箱から、%d個、外へ出してみよう。' % n)
for n in range(1, 11): out('z%d' % n, '%d' % n)
# 筆算の助け（ju.js の C.bun と同じ言葉）。x＝上の一の位、y＝下の一の位（x＜y）
for x in range(9):
    out('b%d' % x, '十の位から、十をもらうよ。' + ('十と%dで、%d。' % (x, 10 + x) if x else ''))
    for y in range(x + 1, 10):
        out('a%d%d' % (x, y), '一の位で、止まったね。%dから%dは、引けないね。' % (x, y))
        if x: out('c%d%d' % (x, y), '箱に残った%dと、ばらの%dを足すと、いくつ？' % (10 - y, x))
        out('e%d%d' % (x, y), '%d引く%dは、%d。一の位に、%dを書くよ。' % (10 + x, y, 10 + x - y, 10 + x - y))
