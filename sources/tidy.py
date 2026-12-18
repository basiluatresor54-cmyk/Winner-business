# Rangement sans rien enlever : mêmes résultats, en plus rapide
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
R=[
("const dAbs = (iso, long) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', long ? {weekday:'long', day:'numeric', month:'long', year:'numeric'} : {day:'numeric', month:'short'});",
 "// Dates en clair : gardées en mémoire (même texte, calcul 1 seule fois par date)\nconst dAbs = (() => { const C = new Map(); return (iso, long) => { const k = iso + (long ? '|L' : ''); let v = C.get(k); if(v === undefined){ v = new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', long ? {weekday:'long', day:'numeric', month:'long', year:'numeric'} : {day:'numeric', month:'short'}); if(C.size > 5000) C.clear(); C.set(k, v); } return v; }; })();"),
("const c = getComputedStyle(H).getPropertyValue('--brand').trim(), c1 = okHex(c) ? c : '#0F766E', c2 = soft2(c1);",
 "const c = (H.style.getPropertyValue('--brand') || getComputedStyle(H).getPropertyValue('--brand')).trim(), c1 = okHex(c) ? c : '#0F766E', c2 = soft2(c1); // lu directement : évite de recalculer toute la page"),
]
for a,b in R:
    assert s.count(a)==1, a[:60]; s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s); print('tidy applied')
