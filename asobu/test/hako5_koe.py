# 5さい用「はこを かぞえる」の声（dojo/koe/5*.mp3）。python hako5_koe.py <VOICEVOX のフォルダ> <dojo フォルダ>　声は「VOICEVOX:九州そら」。画面の表記は消さない
import glob, io, subprocess, sys, wave
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
D, J = sys.argv[1:3]; ID = 16
syn = Synthesizer(Onnxruntime.load_once(filename=glob.glob(D + '/**/libvoicevox_onnxruntime.so*', recursive=True)[0]), OpenJtalk(glob.glob(D + '/**/open_jtalk_dic*', recursive=True)[0]))
with VoiceModelFile.open(D + '/2.vvm') as m: syn.load_voice_model(m)
T = {'home': 'どの箱を、開けようかな。', 'kazu': 'モンスターを触って、数えてね。', 'onaji': '同じ箱が、もう一つ。黄色い所に、置いてね。', 'mou': 'もう一つ、置いてね。', 'tsuzu': '続きから、数えてね。', 'mi': 'よーく見てね。蓋が、閉まるよ。', 'nan': '箱の中は、どれかな。', 'soda': '当たり！', 'issho': '蓋を開けるね。一緒に、数えよう。', 'maki': '全部、出来たね！巻物を、どうぞ。'}
for z in (1, 2, 3, 4, 5, 6, 8, 9, 10): T['z%d' % z] = '全部で、%d。' % z
for no, t in T.items():
    q = syn.create_audio_query(t, ID); q.speed_scale = .95; q.intonation_scale = 1.05; q.volume_scale = 1.35; q.pre_phoneme_length = .05; q.post_phoneme_length = .12
    for p in q.accent_phrases:
        if p.pause_mora: p.pause_mora['vowel_length'] = .22
    wav = syn.synthesis(q, ID); w = wave.open(io.BytesIO(wav)); print(no, round(w.getnframes() / w.getframerate(), 2), q.kana or '')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-b:a', '40k', J + '/koe/5' + no + '.mp3'], input=wav, check=True)
