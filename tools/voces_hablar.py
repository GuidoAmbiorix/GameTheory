"""Graba las frases de «Hablar» con VOICEVOX (motor local, gratis, sin clave) y las deja en public/voz/<idioma>/.
Primero abre el motor: D:\\AI\\voicevox\\windows-cpu\\run.exe
    python tools/voces_hablar.py japones --revisar   # solo compara lo que leería el motor con lo escrito
    python tools/voces_hablar.py japones             # graba lo que falte y borra lo que ya no se usa
La voz exige el crédito «VOICEVOX:玄野武宏», que aparece en la pantalla de Hablar."""
import glob, hashlib, json, os, re, subprocess, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API, SPEAKER = 'http://127.0.0.1:50021', 11
# Con caracteres el motor acierta la entonación; escrito solo con kana a veces parte mal las palabras.
KANJI = {'げんき': '元気', 'だいすき': '大好き', 'すき': '好き', 'なまえ': '名前', 'なに': '何', 'おくに': 'お国', 'くに': '国', 'きょうわこく': '共和国', 'がくせい': '学生', 'せんせい': '先生', 'かいしゃいん': '会社員', 'いしゃ': '医者', 'かんごし': '看護師', 'りょこうしゃ': '旅行者', 'おんがく': '音楽', 'まんが': '漫画', 'えいが': '映画', 'いぬ': '犬', 'ねこ': '猫', 'にほんご': '日本語', 'にほん の': 'ニホンの', 'にほん！': 'ニホン！', 'やきゅう': '野球', 'おちゃ': 'お茶', 'うみ': '海', 'ほん が': '本が', 'ほん です': '本です', 'ほん は': '本は', 'わたし': '私', 'ともだち': '友達', 'つかれました': '疲れました', 'ちがいます': '違います', 'むずかしい': '難しい', 'おもしろい': '面白い', 'おしごと': 'お仕事', 'あした': '明日', 'きょう は': '今日は', 'もう いちど': 'もう一度', 'じかん': '時間', 'とおい': '遠い', 'たいへん': '大変', 'ねむい': '眠い', 'じょうず': '上手', 'かなしい': '悲しい', 'うれしい': '嬉しい', 'おぼえて': '覚えて', 'べんきょう': '勉強', 'がんばって': '頑張って', 'はじめて です': '初めてです', 'はじめて': '初めて', 'にかいめ': '二回目', 'やすんで': '休んで', 'レイ さん': 'レイさん', 'ハナ さん': 'ハナさん', 'ここ まで': 'ここまで', 'かぎ': '鍵', 'かさ': '傘', 'さいふ': '財布', 'くるま': '車', 'きっぷ': '切符', 'でんわ': '電話', 'かばん': '鞄', 'とけい': '時計', 'ぼうし': '帽子', 'くつ': '靴', 'ちず': '地図', 'みず': '水', 'たまご': '卵', 'えき': '駅', 'ぎんこう': '銀行', 'びょういん': '病院', 'くうこう': '空港', 'バスてい': 'バス停', 'ちかてつ': '地下鉄', 'こうえん': '公園', 'おてら': 'お寺', 'でぐち': '出口', 'みぎ': '右', 'ひだり': '左', 'となり': '隣', 'だれ': '誰', 'げんきん': '現金', 'ふくろ': '袋', 'へや': '部屋', 'でんしゃ': '電車', 'かんこく': '韓国', 'うんてんしゅ': '運転手', 'りょうりにん': '料理人', 'たなか': '田中', 'やまだ': '山田', 'さとう': '佐藤', 'すずき': '鈴木', 'モリ': '森', 'ひとり': '一人', 'ふたり': '二人', 'さんにん': '三人', 'よにん': '四人', 'ごにん': '五人', 'おいしい': '美味しい', 'りょこう': '旅行', 'しごと': '仕事', 'あいましょう': '会いましょう', 'ちかい': '近い', 'わかい': '若い', 'ひみつ': '秘密', 'おおさか': '大阪', 'とうきょう': '東京', 'きょうと': '京都', 'おのみもの': 'お飲み物', 'ごちゅうもん': 'ご注文', 'はし は': '箸は', 'ぜんぶ': '全部', 'にかい': '二階', 'はち。': '八。', 'はち、': '八、', 'はち です': '八です', 'じゅうはち': '十八', 'さんじゅう です': '三十です', 'いります': '要ります', 'なんじ': '何時', 'なんさい': '何歳', 'なんめいさま': '何名様'}

def api(path, body=b''):
    r = urllib.request.Request(API + path, data=body, method='POST', headers={'Content-Type': 'application/json'})
    return urllib.request.urlopen(r, timeout=120).read()
def written(t):
    for k in sorted(KANJI, key=len, reverse=True):
        t = re.sub(r'(?<![^\s、。！？])' + re.escape(k), KANJI[k], t)
    return t.replace(' ', '')
hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
def loose(s):
    # は/へ/を suenan わ/え/お y las vocales largas se escriben de varias formas: se comparan por sonido.
    s = re.sub(r'(?<=\s)は(?=[\s、。！？]|$)|(?<=こんに[ち])は|(?<=こんばん)は', 'わ', s)
    s = re.sub(r'(?<=\s)へ(?=\s)', 'え', s)
    s = hira(re.sub(r'[\s。、！？…・]', '', s)).replace('を', 'お').replace('づ', 'ず').replace('ぢ', 'じ')
    s = re.sub(r'(?<=[おこそとのほもよろごぞどぼぽょ])う', 'ー', s)
    s = re.sub(r'(?<=[えけせてねへめれげぜでべぺ])い', 'ー', s)
    out = ''
    rows = {'あ': 'あかさたなはまやらわがざだばぱゃ', 'い': 'いきしちにひみりぎじびぴ', 'う': 'うくすつぬふむゆるぐずぶぷゅ', 'え': 'えけせてねへめれげぜでべぺ', 'お': 'おこそとのほもよろごぞどぼぽょ'}
    for c in s:
        out += next((v for v, r in rows.items() if out and out[-1] in r), c) if c == 'ー' else c
    return out
def lines(course):
    base = os.path.join(ROOT, 'src/content/hablar', course)
    teacher = json.load(open(f'{base}/profesor.json', encoding='utf8'))
    out = {}
    add = lambda p, pool=None: [out.setdefault(p['t'].replace('{}', x['t'])) for x in pool] if '{}' in p['t'] and pool else out.setdefault(p['t']) if '{}' not in p['t'] else None
    def turn(t, pools):
        for p in t.get('say', []): add(p, pools.get(t.get('pool')) or pools.get('gustos'))
        for a in t.get('answers', []):
            pool = pools.get(t.get('pool') if a.get('same') else a.get('pool'))
            add(a, pool)
            for p in a.get('reply', []): add(p, pool)
    basic = f'{base}/base.json'
    if os.path.exists(basic):
        b = json.load(open(basic, encoding='utf8'))
        for c in b['classes']:
            for p in c['teach']: add(p)
            for t in c['turns'] + [x for k in c['talks'] for x in k['turns'].values()]: turn(t, b['pools'])
    pools = {}
    for f in sorted(glob.glob(f'{base}/n*.json')):
        n = json.load(open(f, encoding='utf8')); pools = {**pools, **n['pools']}
        for t in n['talks']:
            for x in t['turns'].values(): turn(x, n['pools'])
        for q in n['questions']: turn(q, n['pools'])
    turn(teacher['remember'], pools); turn(teacher['bye'], pools)
    for p in [h['t'] for h in teacher['hello']] + teacher['pardon'] + teacher['praise'] + [a['reply'] for a in teacher['asks'] if a.get('reply')]: add(p)
    return list(out)
def main(course, check):
    folder = os.path.join(ROOT, 'public/voz', course); os.makedirs(folder, exist_ok=True)
    texts = lines(course); bad = 0; index = {}
    def one(t):
        src = written(t)
        q = json.loads(api('/audio_query?' + urllib.parse.urlencode({'text': src, 'speaker': SPEAKER})))
        heard = ''.join(m['text'] for a in q['accent_phrases'] for m in a['moras'])
        name = hashlib.sha1(f'{SPEAKER}|{src}'.encode()).hexdigest()[:10]
        out = f'{folder}/{name}.m4a'
        if not check and not os.path.exists(out):
            q.update(speedScale=0.92, outputSamplingRate=24000, prePhonemeLength=0.12, postPhonemeLength=0.15)
            wav = api(f'/synthesis?speaker={SPEAKER}', json.dumps(q).encode())
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ac', '1', '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', out], input=wav, check=True)
        return t, name, src, heard
    with ThreadPoolExecutor(4) as ex:
        for t, name, src, heard in ex.map(one, texts):
            index[re.sub(r'\s', '', t)] = name
            if loose(t) != loose(heard): bad += 1; print('distinto:', t, '→', src, '→', heard)
    print(len(texts), 'frases,', bad, 'por mirar', flush=True)
    if check or bad: return print('' if check else 'No grabo nada hasta que todas se lean bien.')
    for f in os.listdir(folder):
        if f.endswith('.m4a') and f[:-4] not in index.values(): os.remove(f'{folder}/{f}')
    json.dump(index, open(os.path.join(ROOT, 'src/content/hablar', course, 'voz.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    print(round(sum(os.path.getsize(f'{folder}/{f}') for f in os.listdir(folder)) / 1024), 'KB')
if __name__ == '__main__': main(sys.argv[1], '--revisar' in sys.argv)
