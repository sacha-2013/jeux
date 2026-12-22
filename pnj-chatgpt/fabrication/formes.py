# Ajoute à corps.bin les formes de la femme : poitrine, fesses, taille. À lancer après plus.py : python3 formes.py DOSSIER_DONNEES
import json,gzip,sys,re,numpy as np
D0=sys.argv[1].rstrip('/')+'/';src=open('prep.py').read();exec(src[:src.index('# --- l\'œil')])
H=json.load(open(D0+'corps.json'));blob=bytearray(gzip.open(D0+'corps.bin').read());assert H['nv']==len(utiles) and H['joints']==JN
def met(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
b='breast/female-young-averagemuscle-averageweight-%scup-averagefirmness'
S=lambda *L:sum(k*cible(n) for n,k in L)
F_={'poitrine':('Poitrine',[(b%'min',1)],[('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness',.55),('breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness',.45)]),
 'fesses':('Fesses',[('buttocks/buttocks-volume-decr',1)],[('buttocks/buttocks-volume-incr',1.5),('measure/measure-hips-circ-incr',.25)]),
 'tailleF':('Tour de taille',[('measure/measure-waist-circ-decr',.8)],[('measure/measure-waist-circ-incr',.8)])}
for k,(nom,mo,pl) in F_.items():
    H['reglages']=[r for r in H['reglages'] if r['k']!=k]+[dict(k=k,r='formes',n=nom,m=1)]
    for s,L in(('-',mo),('+',pl)):
        p=pts(S(*L));m=np.abs(p).max();nz=np.nonzero(np.abs(p).max(1)>4e-5)[0];q=np.round(p/m*32767).astype('<i2');H['cibles'][f'r:{k}:{s}']=[float(m),len(nz),met(nz.astype('<u2')),met(q[nz].T.copy())];print(k,s,round(m,3),len(nz))
open(D0+'corps.json','w').write(json.dumps(H,separators=(',',':'),ensure_ascii=False));z=gzip.compress(bytes(blob),9);open(D0+'corps.bin','wb').write(z);print(len(z))
