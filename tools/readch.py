import re, io, sys
t = io.open(sys.argv[1], encoding='utf-8').read()
t = re.sub(r'=== p\d+ ===', '', t)
t = t.replace('ﬁ', 'fi').replace('ﬂ', 'fl')
t = re.sub(r'\s+', ' ', t)
a = int(sys.argv[2]) if len(sys.argv) > 2 else 0
b = int(sys.argv[3]) if len(sys.argv) > 3 else len(t)
sys.stdout.reconfigure(encoding='utf-8')
print(f'[{len(t)} chars]', t[a:b])
