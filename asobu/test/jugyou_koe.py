# 授業の声を作る（jugyou/koe/*.mp3 と、口の動き jugyou/koe.json）。文は jugyou/kuri.json の say＝[番号, 画面の文, 読み]
# 使い方：VOICEVOX CORE（0.17）・onnxruntime・open_jtalk の辞書・2.vvm を1つのフォルダに置き、python jugyou_koe.py <そのフォルダ> <jugyou フォルダ> [作り直す番号…]
# 声は「VOICEVOX:九州そら」。使う時は、この表記を画面から消さない（利用の決まり）
import glob, io, json, os, re, subprocess, sys, wave, array
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
D, J, only = sys.argv[1], sys.argv[2], sys.argv[3:]
T = only.pop(0)[1:] if only and only[0][0] == '@' else ''   # 2本目からは、番号の前に @<授業の番号>（例 @hako）
ort = Onnxruntime.load_once(filename=glob.glob(D + '/**/libvoicevox_onnxruntime.so*', recursive=True)[0])
syn = Synthesizer(ort, OpenJtalk(glob.glob(D + '/**/open_jtalk_dic*', recursive=True)[0]))
# @ido（アイドルの授業）だけ、話す人ごとに声を変える：タイチ＝玄野武宏(11、4.vvm)、アヤメ＝中部つるぎ(94、18.vvm)、ムギ＝小夜/SAYO(46、15.vvm)。アイドルの物語（ピアノ）と同じ声にそろえる。どれも「VOICEVOX:名前」の表記が要る
KOE = {'t': 11, 'a': 94, 'm': 46}; HAYA = {'t': (1.08, 1.05), 'a': (1.08, 1.2), 'm': (.98, 1.15)}   # 速さ・調子
for f in ['2'] + (['4', '15', '18'] if T == 'ido' else []):
    with VoiceModelFile.open(D + '/%s.vvm' % f) as m: syn.load_voice_model(m)
# 数と「棒」の調子（アクセント）を、ふつうの話し方に直す。声の部品がまちがえて読む所（はち→わち、へって→えって）も直す
FIX = [(r"バラ((?:ダケデ|カラ|デ|[ガワノト])?)'(ワ?)(_ス)?", r"バ'ラ\1\2\3"), (r"バラデ'_ス", "バ'ラデ_ス"), (r"(ニ'?)?/?ジュ'ウ([ニゴ])/コ'", lambda m: ('ニ' if m.group(1) else '') + 'ジュウ' + m.group(2) + "'コ"), (r"ニ'ジュ/ウゴコデ_ス'", "ニジュウゴ'コデ_ス"), (r"サンジュウ'/ニ'コ", "サンジュウニ'コ"),
       (r"ニ'/ジュ'ウゴ", "ニ'ジュウゴ"), (r"ワ'/チ'ワ", "ハチ'ワ"), (r"(ニ'/)?ジュ'ッ/コト'", lambda m: 'ニ' * bool(m.group(1)) + "ジュ'ッコト"), (r"ナン'コ|ナ'ン/コ'", "ナ'ンコ"),
       (r"ニ'ジュウワ/チデ'_ス", "ニ'ジュウハチデ_ス"), (r"ジュ'ウ/ヨンコデ_ス'", "ジュウヨ'ンコデ_ス"), (r"ジュウ'/ヨンコ'", "ジュウヨ'ンコ"), (r"ヨンコ(デ|ニ)?(_ス)?'", r"ヨ'ンコ\1\2"), (r"ニ'ジュウ/ハチ'コ", "ニジュウハチ'コ"),
       (r"ワ'?/チ'?オ?'?(?=、|$)", lambda m: "ハチ'オ" if 'オ' in m.group() else "ハチ'"), (r"イ'チ([ガワ])", r"イチ'\1"), (r"ジュ'ッ/コ'", "ジュ'ッコ"), (r"イッ'/ポ'ン", "イ'ッポン"), (r"イ'ッポンエッテ", "イ'ッポン/ヘッテ'"),
       (r"ニホ'ン", "ニ'ホン"), (r"ボ'ウ([ガワオ]?)", lambda m: 'ボオ' + m.group(1) + "'"), (r"ニ'/コト'", "ニ'コト"), (r"ニコ'", "ニ'コ"), (r"サンコダケ'", "サ'ンコダケ"), (r"ハ'_チコ", "ハチ'コ"), (r"ヨン'/コト'", "ヨ'ンコト"), (r"ロッ'コ|ロ'ッ/コ'", "ロ'ッコ"),
       (r"ヨン'", "ヨ'ン"), (r"サンモン(デ?)'", r"サ'ンモン\1"), (r"ニ'/モンメ'", "ニモンメ'"), (r"ノコ'リ([ワオ])", r"ノコリ'\1"), (r"ナ'ンボ/ン'デ_スカ", "ナ'ンボンデ_スカ")]
if T == 'kake': FIX = [(r"チイサイマ'_スワ", "チイサ'イ/マス'ワ"), (r"イ'_チト", "イチ'ト"), (r"サン'([デワ])", r"サ'ン\1"), (r"ワ'/チ'ト", "ハチ'ト"), (r"ハチジュウワ'/チデ'_ス", "ハチジュウハチデ_ス'"), (r"キイロイマ'_スカラ", "キイロ'イ/マス'カラ"), (r"クリア'ガリ([オト])", r"クリアガリ\1'"), (r"フエ'タワ/コ([ノワ])'", r"フ'エタ/ハコ\1'"), (r"フ'エ/タカ'?ズ([オワ])'?", r"フ'エタ/カ'ズ\1"), (r"フエ'タ", "フ'エタ"), (r"イレルト'", "イレル'ト"), (r"ニ'/コ'デ", "ニ'コデ"), (r"サンニ'/ン'ニ", "サンニ'ンニ"), (r"ヒャッ'/コ'イリ", "ヒャッコイリ'"), (r"ジュ'ウニ/コト'", "ジュウニ'コト")] + FIX
if T: FIX = [(r"ヒャクノク'ライ(ノ|ニワ)", r"ヒャク'ノ/クライ\1'"), (r"ロクジュ'ウニ/コワ'", "ロクジュウニ'コワ"), (r"ワタ'/_スカ'ズ", "ワタスカ'ズ"), (r"センオ'", "セ'ンオ"), (r"ワ'/コワ'|ハコ'ワ", "ハコワ'"), (r"ワ'/コノ'", "ハコノ'"), (r"ナ'/ナ'ツ", "ナナ'ツ"), (r"ヒャッ'/コ'イリノ", "ヒャッコイリノ'"), (r"ヒャ_?クサ'ンジュ/ウゴコ'", "ヒャクサンジュウゴ'コ"), (r"ヒャクヨンジュウ'/ナ'ナコ", "ヒャクヨンジュウナナ'コ"), (r"ヒャク'サン/ジュ'ウゴ", "ヒャクサンジュウ'ゴ"),
       (r"ロクジュ'ウ/ニ'コ", "ロクジュウニ'コ"), (r"ハチジュウ'/サ'ンコ", "ハチジュウサ'ンコ"), (r"ナナ'ジュウサンデ_ス", "ナナジュウサンデ_ス'"), (r"ロクジュ'ウ/ヨンデ_ス'", "ロクジュウヨ'ンデ_ス"), (r"ジュ'ウ/ヨンデ_ス'", "ジュウヨ'ンデ_ス"), (r"(?<![ュウ])ヨンデ_ス'", "ヨ'ンデ_ス"),
       (r"イチノク'ライ(ニ|カラ)", r"イ'チノ/クライ\1'"), (r"ロクジュ'ウ/ヨンコデ_ス'", "ロクジュウヨ'ンコデ_ス")] + FIX
if T == 'shu': FIX = [(r"ク'ル/ン'ト", "クル'ント"), (r"_クチバシ", "クチバシ"), (r"_クツ", "クツ"), (r"ソレワ'、エ'", "ソレワ'、ヘ'"), (r"_ツカッタ'/ノワ'", "_ツカッタノ'ワ"), (r"カラワ/チ'ワ|カラハチ'ワ", "カラ/ハチ'ワ"), (r"カラワ/チオ'", "カラ/ハチ'オ"), (r"カラナナ([ワオ])", r"カラ/ナ'ナ\1"), (r"ロ'/クワ_ヒケ'ナイ", "ロク'ワ/_ヒケナイ'"), (r"ナ'/ナ'ニ", "ナ'ナニ"), (r"ワ'/チ'ト", "ハチ'ト"), (r"ニガ'", "ニ'ガ"), (r"ニワ'、イ", "ニ'ワ、イ"), (r"サ'ンガ、_ヒ", "サンガ'、_ヒ"), (r"_ヒト'タバ", "_ヒトタ'バ"), (r"ハジメ'/ノニオ'", "ハジメノ'/ニオ'"), (r"ハジメノサンオ'", "ハジメノ'/サンオ'"), (r"ヨ'/ン'オ", "ヨ'ンオ")] + FIX   # 「たすける」の流れ
if T == 'ido':   # 2けた・3けたの数は、1つの言葉として読む
    N = {"ヒャク'/ゴジュウ'/イチ'": "ヒャクゴジュウイチ'", "ヒャク'/ナ'ナジュウ/イチ'": "ヒャクナナジュウイチ'", "サ'ンビャ_ク/ハチジュウ'/ヨ'ン": "サ'ンビャ_ク/ハチジュウヨ'ン", "サ'ンビャク/ロクジュウ'/ヨ'ン": "サ'ンビャ_ク/ロクジュウヨ'ン", "ハチジュウ'/ニ'": "ハチジュウニ'", "キュ'ウジュウ/ニ'": "キュウジュウニ'", "ゴジュウ'/ナ'ナ": "ゴジュウナ'ナ", "キュ'ウジュウ/ロク'": "キュウジュウロク'", "ナ'ナジュウ/サン'": "ナナジュウサン'", "サ'ンジュウ/ロク'": "サンジュウロク'", "ニ'ジュウ/イチ'": "ニジュウイチ'", "ニ'ジュウ/ヨ'ン": "ニジュウヨ'ン", "ニ'ジュウ/ハチ'": "ニジュウハチ'", "ジュウ'/ゴ'": "ジュ'ウゴ", "ジュウ'/ニ'": "ジュウニ'"}
    FIX = [(re.escape(a), b) for a, b in N.items()] + [("アヤメガ'", "ア'ヤメガ"), ("アカイマ'_スワ", "アカ'イ/マス'ワ"), ("カ'ク/ン'ダネ", "カ'クンダネ"), ("タス'/ノオ'", "タスノ'オ")] + FIX
if T == 'osa': FIX = [(r"ゴマ'/イニ'", "ゴマイニ'"), (r"_ヒト'ツ/ブ'ンノ", "ヒトツブンノ'"), (r"イ_クツ'ブンノ", "イ_クツブンノ'"), (r"オ'/?サ'?ラ([^']*?)'?(?=[/、]|$)", r"オサラ\1'"), (r"_ヒト'/?サ'?ラ(ニ|ノ)'?", r"_ヒト'サラ\1"), (r"ヒトワ'/コ'ニ", "ヒト'ハコニ"), (r"ナ'ン/コアリ", "ナ'ンコ/アリ"), (r"ニ'/ジュ'ッ/?コ'?", "ニジュ'ッコ"), (r"ア'ッテ/イルヨ'", "アッテ'/イルヨ'"), (r"ヨンコズツガ'?/?ニ'?/?マ'イデ", "ヨンコズツガ'/ニマ'イデ"), (r"ガ/?ニ'?/?マ'イデ", "ガ/ニマ'イデ"), (r"ベツ'/ノカ'ズデ", "ベツノ'/カ'ズデ"), (r"[/、]*(ニ|サン|ヨン|ゴ|ロク)'?/?カケ'?ル/?(ニ|サン|ヨ/?ン|ゴ)'?/?(デ|ダネ)'?", lambda m: '、' + {'サン': "サ'ン", 'ヨン': "ヨ'ン"}.get(m.group(1), m.group(1) + "'") + "/カケ'ル/" + {'ニ': "ニ'", 'サン': "サ'ン", 'ゴ': "ゴ'"}.get(m.group(2), "ヨ'ン") + m.group(3)), (r"ゴマ'/イデ'", "ゴマ'イデ"), (r"サンマイ'", "サ'ンマイ"), (r"ハ'ッ/コ'", "ハ'ッコ")] + FIX   # いちごを くばる授業
FIX = [(r"ニ'/マ'イ", "ニ'マイ"), (r"ダ'イ/?マオオ?'?ワ?'?/?[^ダ]*レ'?[エー]?ル'?ダ", "ダイマ'オオ/ワスレ'エルダ")] + FIX
KUKU = {'ku_a': "シサ'ン/ジュウニ'", 'ku_b': "ゴサ'ン/ジュ'ウゴ", 'ku_c': "ニシガ'/ハチ'", 'ku_d': "シゴ'/ニ'ジュウ"} if T == 'osa' else {}   # 九九は 決まった調子で読む
out = J + ('/koe_%s.json' % T if T else '/koe.json')
os.makedirs(J + '/koe/' + T, exist_ok=True)
mouth = json.load(open(out)) if os.path.exists(out) else {}
say = json.load(open(J + '/%s.json' % (T or 'kuri')))['say']
assert len({x[0] for x in say}) == len(say), '同じ番号の文が2つある'   # 後の文が前の授業の声を上書きするため
MAOU = json.load(open(J + '/%s.json' % (T or 'kuri'))).get('maou', ['', ''])[1]   # 大魔王の名前の読み（文の {maou}）
def haku(x): return len(re.sub(r"[ァィゥェォャュョ_'/？|]", '', x))
def tsunagu(k):
    # 1文字＋「は・を・が・の・だね」は 1つの言葉に（「く、は」→「くは」）。1文字ずつ読む所（く、つ。）の間は残す。長い文だけ、24拍より長く続く前で短く休む
    k = re.sub(r"(^|[/、])(_?[ア-ン])'?、(ワ|オ|ガ|ノ|ダネ|ダヨ|カラ)'?(?=[/、]|$)", r"\1\2'\3", k)
    k = re.sub(r'[/、]*、[/、]*', '、', k).strip('、')
    l, o, m = k.split('、'), '', 0
    for i, x in enumerate(l):
        if i:
            rest = haku('/'.join(l[i:])); one = haku(l[i - 1]) == 1 or haku(x) == 1
            if one or (m + haku(x) > 24 and m > 7 and rest > 4): o += '|'; m = 0
            else: o += '/'
        o += x; m += haku(x)
    return o
AIVIS = set('Kc2 Kc5 Kc8 Kd3 Kd4 Kd5 Kh1 Kh3 Kh6'.split()) if T == 'ido' else set()   # アヤメの声は、本人が決めた「みちのくあいり」（AivisSpeech）で別に作る。ここで上書きしない
for no, text, yomi, *who in say:
    ID = KOE[who[0]] if who else 16
    yomi = yomi.replace('{maou}', MAOU)
    if only and no not in only: continue
    if no in AIVIS: continue
    # 1文ずつ読みを作り、文の中の「、」の間は なくす（本人 2026-12-30「見本の音声がとびとびになっています」。読みちがいを防ぐために入れた「、」の数だけ 0.2〜0.3秒の間が空いていた）
    bun = []
    for y in re.findall(r'[^。？！]+[？]?', yomi):
        kana = syn.create_audio_query(y, ID).kana
        for a, b in FIX: kana = re.sub(a, b, kana)
        kana = KUKU.get(no, kana)
        bun.append(tsunagu(kana))
    kana = '、'.join(bun).replace('|', '、'); hard = set(); n = 0
    for x in bun[:-1]: n += x.count('|') + 1; hard.add(n)
    q = syn.create_audio_query_from_kana(kana, ID); n = 0
    for p in q.accent_phrases:
        if p.pause_mora: n += 1; p.pause_mora['vowel_length'] = 0.3 if n in hard else 0.14
    q.speed_scale, q.intonation_scale = HAYA[who[0]] if who else (1.0, 1.05); q.volume_scale = 1.35; q.speed_scale = .8 if no in KUKU else q.speed_scale; q.pre_phoneme_length = 0.05; q.post_phoneme_length = 0.12
    wav = syn.synthesis(q, ID); w = wave.open(io.BytesIO(wav)); a = array.array('h', w.readframes(w.getnframes())); n = w.getframerate() // 10
    lv = [max(map(abs, a[i:i + n])) for i in range(0, len(a), n)]; top = max(lv)
    mouth[no] = {'s': round(len(a) / w.getframerate(), 2), 'm': ''.join('1' if v > top * .3 and (i % 3 != 2) else '0' for i, v in enumerate(lv))}
    if who:   # 口の形：50ミリ秒ごとに n＝とじる・a＝あ・i＝い/え・o＝お/う
        t, seq = q.pre_phoneme_length, ''
        def upto(x, c):
            global seq
            seq += c * max(0, round(x * 20) - len(seq))
        upto(t, 'n')
        for p in q.accent_phrases:
            for m in p.moras + ([p.pause_mora] if p.pause_mora else []):
                t += (m['consonant_length'] if isinstance(m, dict) else m.consonant_length) or 0; upto(t, 'n' if (m['consonant'] if isinstance(m, dict) else m.consonant) in ('m', 'my', 'b', 'by', 'p', 'py') else seq[-1:])
                v = (m['vowel'] if isinstance(m, dict) else m.vowel).lower(); t += m['vowel_length'] if isinstance(m, dict) else m.vowel_length; upto(t, {'a': 'a', 'i': 'i', 'e': 'i', 'u': 'o', 'o': 'o'}.get(v, 'n'))
        mouth[no]['m'] = seq + 'n'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', J + '/koe/' + (T + '/' if T else '') + no + '.mp3'], input=wav, check=True)
    if not only or no in only: print(no, mouth[no]['s'], kana)
    if no in KUKU: u = q.pre_phoneme_length; print('  1音ずつの終わり（秒 × 1/速さ）', [(m.text, round(u := u + (m.consonant_length or 0) + m.vowel_length, 2)) for p in q.accent_phrases for m in p.moras])
for k in [k for k in mouth if k not in [x[0] for x in say]]: del mouth[k]
json.dump(mouth, open(out, 'w'), separators=(',', ':'))
print('合計', round(sum(v['s'] for v in mouth.values())), '秒')
