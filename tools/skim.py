# Muestra un capítulo completo si es corto; si es largo, ventanas espaciadas a lo largo del texto.
# Uso: python tools/skim.py work/<slug>/chNN.txt [máximo_de_caracteres]
import re, sys
t = open(sys.argv[1], encoding='utf-8').read()
t = re.sub(r'=== p\d+(?: \[[^\]]*\])? ===', ' ', t).replace('ﬁ', 'fi').replace('ﬂ', 'fl')
t = re.sub(r'\s+', ' ', t)
cap = int(sys.argv[2]) if len(sys.argv) > 2 else 32000
sys.stdout.reconfigure(encoding='utf-8')
if len(t) <= cap:
    print(f'[{len(t)} chars, completo]', t)
else:
    n = 5
    w = cap // n
    step = (len(t) - w) // (n - 1)
    print(f'[{len(t)} chars, {n} ventanas de {w}]')
    for i in range(n):
        a = i * step
        print(f'\n--- ventana {i + 1} (desde {a}) ---\n', t[a:a + w])
