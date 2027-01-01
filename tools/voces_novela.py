"""Graba los diálogos de la novela con VOICEVOX (motor local y gratis), cada personaje con su voz, en public/voz/novela-<idioma>/.
Primero abre el motor: D:\\AI\\voicevox\\windows-cpu\\run.exe
    python tools/voces_novela.py japones --revisar   # solo compara lo que leería el motor con lo escrito
    python tools/voces_novela.py japones             # graba lo que falte y borra lo que ya no se usa
Cada voz exige su crédito «VOICEVOX:personaje»: está al pie de cada capítulo y en public/voz/CREDITOS.txt."""
import glob, hashlib, json, os, re, subprocess, sys, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from voces_hablar import ROOT, api, loose, written
sys.stdout.reconfigure(encoding='utf-8')
# personaje: (voz, velocidad). 3 ずんだもん, 16 九州そら, 19 九州そら susurrando, 61 中国うさぎ, 2 四国めたん, 11 玄野武宏
CAST = {'Nagi': (3, 0.9), 'Yuki': (16, 0.88), 'Leo': (11, 0.9), 'Espejo': (2, 0.86), 'Kagami': (2, 0.94), 'Mike': (61, 0.92), 'Shijima': (19, 0.8), 'Shizuka': (16, 0.98)}
words = lambda course: [l for f in sorted(glob.glob(f'{ROOT}/docs/novela/{course}/palabras-*.txt')) for l in open(f, encoding='utf8') if l.strip()]
def script(course):
    """(quién, texto) de cada diálogo, palabra suelta y letra."""
    base = f'{ROOT}/docs/novela/{course}'; out = {}
    for f in sorted(glob.glob(f'{base}/[0-9]*.txt')):
        for l in open(f, encoding='utf8'):
            c = [x.strip() for x in l[2:].split('|')]
            if l.startswith('> '): out[c[0], c[1]] = 1
            elif l.startswith('= '): out['Narra', l[2:].split('|')[0].strip()] = 1
            elif l.startswith('+ '): out['Letrero', l[2:].split('|')[0].strip()] = 1
            elif l.startswith('! '): out['Nagi', c[0]] = 1
            elif not l.startswith(('@', '#', '~')):
                for t in re.findall(r'{(.+?)}', l): out['Yuki', t] = 1
    for l in words(course):
        if l.strip(): out['Yuki', l.split('|')[0].strip()] = 1
    for d in json.load(open(f'{ROOT}/src/content/idiomas/{course}.json', encoding='utf8'))['letters']:
        if not d['title'].startswith('Kanji'):
            for x in d['items']: out['Yuki', x['t']] = 1
    return list(out)
def main(course, check):
    folder = f'{ROOT}/public/voz/novela-{course}'; os.makedirs(folder, exist_ok=True)
    read = {c[0].strip(): c[1].strip() for c in (l.split('|') for l in reversed(words(course)) if l.strip())}
    # は suelto es la partícula en una frase; en la tabla es la letra «ha», y se pide en katakana para que no dude.
    kana = lambda t: ' '.join(re.sub(r'[\u4e00-\u9fff]+', lambda m: read.get(m[0], m[0]), w) for w in t.split())
    def one(x):
        who, t = x; voice, speed = CAST[who]
        plain = kana(t)
        src = {'は': 'ハ', 'へ': 'ヘ'}.get(t) or written(' '.join(re.sub(r'^(\W*)(\w+)', lambda m: m[1] + FIX.get(m[2], m[2]), w) for w in plain.split()))
        q = json.loads(api('/audio_query?' + urllib.parse.urlencode({'text': src, 'speaker': voice})))
        heard = ''.join(m['text'] for a in q['accent_phrases'] for m in a['moras'])
        name = hashlib.sha1(f'{voice}|{speed}|{src}'.encode()).hexdigest()[:10]; out = f'{folder}/{name}.m4a'
        same = lambda s: loose(s.replace('…', ' ')).replace('せんせえ', 'せんせい')
        ok = same(plain) == same(heard.replace('センセエ', 'センセイ')) or t in ('は', 'へ')
        if not check and ok and not os.path.exists(out):
            q.update(speedScale=speed, outputSamplingRate=24000, prePhonemeLength=0.12, postPhonemeLength=0.15)
            wav = api(f'/synthesis?speaker={voice}', json.dumps(q).encode())
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ac', '1', '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', out], input=wav, check=True)
        return who, t, name, src, heard, ok
    bad = 0; index = {}; lines = script(course)
    with ThreadPoolExecutor(4) as ex:
        for who, t, name, src, heard, ok in ex.map(one, lines):
            index[f"{who}|{re.sub(r'\s', '', t)}"] = name
            if not ok: bad += 1; print('distinto:', t, '→', src, '→', heard)
    print(len(lines), 'frases,', bad, 'por mirar', flush=True)
    if check or bad: return sys.exit(1 if bad else 0)
    for f in os.listdir(folder):
        if f.endswith('.m4a') and f[:-4] not in index.values(): os.remove(f'{folder}/{f}')
    dest = f'{ROOT}/src/content/novela/{course}'; os.makedirs(dest, exist_ok=True)
    json.dump(index, open(f'{dest}/voz.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    print(round(sum(os.path.getsize(f'{folder}/{f}') for f in os.listdir(folder)) / 1024), 'KB')
# Con caracteres acierta la lectura y la entonación.
FIX = {'はち': '八', 'はいて': '吐いて', 'すって': '吸って', 'かね': '鐘', 'まち': '町', 'あさ': '朝', 'よる': '夜', 'いま': '今', 'いきます': '行きます', 'いちど': '一度'}
if __name__ == '__main__': main(sys.argv[1], '--revisar' in sys.argv)
