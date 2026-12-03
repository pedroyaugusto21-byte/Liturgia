#!/usr/bin/env python3
"""Uso:  python3 scripts/gerar-identidade.py . identidade-bordado-cores.css   (rode na raiz do site; só precisa se as cores dos CSS mudarem)
Gera identidade-bordado-cores.css (a parte mecânica; a parte manual fica em identidade-bordado.css): copia, sob html[data-identidade="bordado"], cada regra dos CSS originais que usa as cores
azul-marinho, trocando-as por verde-petróleo. O CSS original não é tocado (visão Comercial continua idêntica)."""
import re, sys, os
SRC = sys.argv[1]; OUT = sys.argv[2]
FILES = ['astral.css','calendarium.css','teurgica.css','mansoes.css','coelum.css']
HEX = {'#0b1120':'#0b3330','#16213d':'#14504b','#111927':'#0f3d39','#0c1421':'#0c3633','#0a0e14':'#082523','#0b1220':'#0a2d2b',
       '#1e2d40':'#2f6e66','#121b2b':'#103a37','#1a2535':'#1c4a45','#1a1a2e':'#14403c','#0d0d1a':'#0a2a28','#8197aa':'#a3c7be','#c8d8ea':'#dcebe4','#b9c6db':'#cfe3da'}
RGBA = [(re.compile(r'rgba\(\s*11\s*,\s*17\s*,\s*32\s*'), 'rgba(11,51,48'), (re.compile(r'rgba\(\s*5\s*,\s*8\s*,\s*16\s*'), 'rgba(4,28,26'),
        (re.compile(r'rgba\(\s*6\s*,\s*9\s*,\s*14\s*'), 'rgba(4,28,26'),
        (re.compile(r'rgba\(\s*26\s*,\s*26\s*,\s*46\s*'), 'rgba(20,64,60'), (re.compile(r'rgba\(\s*10\s*,\s*10\s*,\s*22\s*'), 'rgba(8,38,36')]
def remap(v):
    for k, n in HEX.items(): v = re.sub(re.escape(k), n, v, flags=re.I)
    for r, n in RGBA: v = r.sub(n, v)
    return v
def tem(v): return remap(v) != v
PFX = 'html[data-identidade="bordado"] '
def pref(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s: continue
        s2 = re.sub(r'^(html|:root)\s*', '', s) if re.match(r'^(html|:root)\b', s) else s
        s2 = re.sub(r'^body\b', 'body', s2)
        out.append(PFX + s2)
    return ', '.join(out)
def blocks(css):
    """divide em (cabeçalho, corpo) de nível 0"""
    i, n, res = 0, len(css), []
    while i < n:
        j = css.find('{', i)
        if j < 0: break
        head = css[i:j].strip(); d = 1; k = j + 1
        while k < n and d:
            if css[k] == '{': d += 1
            elif css[k] == '}': d -= 1
            k += 1
        res.append((head, css[j+1:k-1])); i = k
    return res
def regra(head, body):
    decls = [d.strip() for d in re.split(r';(?![^()]*\))', body) if d.strip()]
    sel = [d for d in decls if tem(d)]
    if not sel: return ''
    return pref(head) + ' { ' + '; '.join(remap(d) for d in sel) + '; }\n'
def processa(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = ''
    for head, body in blocks(css):
        if head.startswith('@media') or head.startswith('@supports'):
            inner = ''.join(regra(h, b) for h, b in blocks(body) if not h.startswith('@'))
            if inner: out += head + ' {\n' + inner + '}\n'
        elif head.startswith('@'): continue
        else: out += regra(head, body)
    return out
res = '/* Identidade "Bordado" (gerada por gerar_identidade.py) — vale só com html[data-identidade="bordado"] */\n'
for f in FILES:
    res += '\n/* ' + f + ' */\n' + processa(open(os.path.join(SRC, f), encoding='utf-8').read())
open(OUT, 'w', encoding='utf-8').write(res)
print(len(res), 'bytes;', res.count('{'), 'regras')
# cores azuladas escuras não mapeadas (para revisão)
allc = set()
for f in FILES: allc |= set(re.findall(r'#[0-9a-fA-F]{6}\b', open(os.path.join(SRC, f), encoding='utf-8').read()))
for c in sorted(allc):
    r, g, b = int(c[1:3],16), int(c[3:5],16), int(c[5:7],16)
    if c.lower() not in HEX and b > r + 12 and b > g and max(r,g,b) < 120: print('não mapeada (azul escuro?):', c)
