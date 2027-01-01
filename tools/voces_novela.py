"""Graba los diálogos de la novela con VOICEVOX (motor local y gratis), cada personaje con su voz, en public/voz/novela-<idioma>/.
Primero abre el motor: D:\\AI\\voicevox\\windows-cpu\\run.exe
    python tools/voces_novela.py japones --revisar   # solo compara lo que leería el motor con lo escrito
    python tools/voces_novela.py japones             # graba lo que falte y borra lo que ya no se usa
Cada voz exige su crédito «VOICEVOX:personaje»: está al pie de cada capítulo y en public/voz/CREDITOS.txt."""
import glob, hashlib, json, os, re, subprocess, sys, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from voces_hablar import ROOT, api, loose, written
sys.stdout.reconfigure(encoding='utf-8')
# personaje: (voz, velocidad, tono). 94 中部つるぎ, 107 東北ずん子, 108 東北きりたん, 109 東北イタコ, 113 a 116 あんこもん.
# 3 ずんだもん, 16 九州そら, 19 九州そら susurrando, 61 中国うさぎ, 2 四国めたん, 11 玄野武宏
CAST = {'Nagi': (3, 0.9), 'Yuki': (16, 0.88), 'Leo': (11, 0.9), 'Espejo': (2, 0.86), 'Kagami': (2, 0.94), 'Mike': (61, 0.92), 'Shijima': (19, 0.8), 'Shizuka': (16, 0.98),
        'Narra': (109, 0.9), 'Letrero': (107, 0.95), 'Ponta': (113, 0.95), 'Mako': (107, 0.92), 'Gonta': (11, 0.8, -0.06), 'Ume': (109, 0.84, -0.03), 'Chagama': (94, 0.92, -0.05), 'Iro': (41, 0.9),
        'Nemu': (108, 0.86), 'Tomo': (116, 0.95), 'Lluvia': (19, 0.86), 'Popo': (1, 0.95, 0.05), 'Kinu': (108, 0.95), 'Donta': (39, 0.95), 'Kero': (64, 0.95), 'Kappa': (115, 0.92), 'Garza': (94, 0.9),
        'Tetsu': (11, 0.94, -0.04), 'Tatsuko': (107, 0.86, -0.05), 'Kage': (41, 0.88, -0.03), 'Aji': (95, 0.96), 'Yoru': (116, 0.9), 'Oyuki': (109, 0.86, 0.02), 'Nami': (94, 0.86), 'Yuge': (114, 0.95), 'Mapa': (97, 0.95), 'Sanpun': (1, 1.0),
        'Kiku': (109, 0.84, -0.04), 'Encargada': (107, 0.94), 'Enfermera': (2, 0.92), 'Farmacéutica': (108, 0.92), 'Operador': (39, 0.94), 'Agente A': (11, 0.92), 'Agente Un': (94, 0.94), 'Haru': (1, 0.9),
        'Kuro': (109, 0.96), 'Niji': (108, 0.96, 0.03), 'Hako': (114, 1.0), 'Keshi': (62, 0.95), 'Koyomi': (107, 0.9), 'Maimai': (64, 0.82), 'Autobús': (11, 0.86, -0.05), 'Armario': (94, 0.86, -0.04), 'Radio': (2, 1.0),
        'Sora': (113, 1.0, 0.02), 'Cha': (11, 0.84, -0.03), 'Mato': (94, 0.88), 'Ishi': (11, 0.76, -0.09), 'Hou': (116, 0.9, -0.02), 'Kakashi': (41, 0.94), 'Hashimoto': (39, 0.95, -0.02), 'Hidari': (95, 0.95), 'Migi': (94, 0.96, 0.03),
        'Hazure': (115, 0.95), 'Omote': (2, 0.9, -0.02), 'Sara': (108, 0.94, 0.02), 'Mogu': (97, 0.96), 'Goro': (11, 0.9, -0.07), 'Wan': (114, 1.0, 0.03), 'Nobu': (39, 0.92), 'Kazari': (107, 0.96, 0.03), 'El otro Nagi': (7, 0.92), 'El otro Mike': (63, 0.95)}
# Los personajes de paso reciben siempre la misma voz, según su nombre.
EXTRA = [(2, 0.9), (107, 0.9, 0.04), (108, 0.9, -0.04), (109, 0.95), (94, 0.95), (113, 0.9), (61, 0.9, -0.04), (11, 0.9, 0.04), (2, 0.88, -0.05), (114, 0.92)]
cast = lambda who: CAST.get(who) or EXTRA[int(hashlib.sha1(who.encode()).hexdigest(), 16) % len(EXTRA)]
number = lambda f: int(re.search(r'(\d+)\.txt$', f)[1])
words = lambda course: [l for f in sorted(glob.glob(f'{ROOT}/docs/novela/{course}/palabras-*.txt'), key=number) for l in open(f, encoding='utf8') if l.strip()]
def script(course):
    """(quién, texto) de cada diálogo, palabra suelta y letra."""
    base = f'{ROOT}/docs/novela/{course}'; out = {}
    for f in sorted(glob.glob(f'{base}/[0-9]*.txt')):
        for l in open(f, encoding='utf8'):
            c = [x.strip() for x in l[2:].split('|')]
            if l.startswith(('> ', '& ')): out[c[0], c[1]] = 1
            elif l.startswith('? '): out['Narra', c[0]] = 1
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
    SAY = {'17:30': 'じゅうしちじさんじゅっぷん', '18:00': 'じゅうはちじ', '110番': 'ひゃくとおばん', '119番': 'ひゃくじゅうきゅうばん', '24時間': 'にじゅうよじかん'}
    core = lambda w: re.match(r'^(\W*)(.*?)(\W*)$', w).groups()
    def parts(t):
        t = re.sub(r'^は(?=…)', 'ハ', t)   # un estornudo o una risa a medias, no la partícula
        """Cada palabra con sus signos, cómo se pide al motor y cómo debe sonar."""
        for w in t.split():
            pre, k, post = core(w)
            if k in SAY: yield pre + SAY[k] + post, pre + SAY[k] + post, False; continue
            han = re.search(r'[\u4e00-\u9fff々]', k)
            yield (pre + (k if han else FIX.get(k, k)) + post), (pre + (read.get(k) or k if han else k) + post), bool(han)
    # Partículas pegadas a otra palabra (では, とは) o ante un signo (へ。), y vocales pequeñas alargadas.
    HEAR = [(r'(?<=[でと])は(?=[\s、。！？…」]|$)|(?<=また)は(?=[\s、。]|$)', 'わ'), (r'(?<=\s)へ(?=[\s、。！？…」]|$)', 'え'), ('ティー', 'てぃい'), ('フォー', 'ふぉお')]
    def sounds(s):
        for a, b in HEAR: s = re.sub(a, b, s)
        return smooth(s)
    smooth = lambda s: re.sub('(?<=お)[うお]+', '', loose(re.sub(r'[…：「」『』〜～（）()・，]', ' ', s)).replace('せんせえ', 'せんせい'))
    def one(x):
        who, t = x; voice, speed, *pitch = cast(who)
        ps = list(parts(t)); plain = ' '.join(p[1] for p in ps)
        # は suelto es la partícula en una frase; en la tabla es la letra «ha», y se pide en katakana para que no dude.
        tries = [{'は': 'ハ', 'へ': 'ヘ'}[t]] if t in ('は', 'へ') else [written(' '.join(p[0] for p in ps)), written(plain), plain.replace(' ', ''), plain]
        for src in tries:
            name = hashlib.sha1((f'{voice}|{speed}|{src}' + (f'|{pitch[0]}' if pitch else '')).encode()).hexdigest()[:10]; out = f'{folder}/{name}.m4a'
            if os.path.exists(out): return who, t, name, src, '', True   # ya se comprobó al grabarla
            q = json.loads(api('/audio_query?' + urllib.parse.urlencode({'text': src, 'speaker': voice})))
            heard = ''.join(m['text'] for a in q['accent_phrases'] for m in a['moras'])
            ok = t in ('は', 'へ') or sounds(plain) == sounds(heard.replace('センセエ', 'センセイ')) or sounds(plain.replace(' ', '')) == sounds(heard)
            if ok: break
        if not check and ok:
            q.update(speedScale=speed, pitchScale=pitch[0] if pitch else 0, outputSamplingRate=24000, prePhonemeLength=0.12, postPhonemeLength=0.15)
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
FIX = {'はブラシ': 'ハブラシ', 'はち': '八', 'はいて': '吐いて', 'すって': '吸って', 'かね': '鐘', 'まち': '町', 'あさ': '朝', 'よる': '夜', 'いま': '今', 'いきます': '行きます', 'いちど': '一度'}
if __name__ == '__main__': main(sys.argv[1], '--revisar' in sys.argv)
