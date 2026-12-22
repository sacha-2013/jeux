# Ajoute à corps.bin les silhouettes et les réglages fins du visage. À lancer après formes.py : python3 visages.py DOSSIER_DONNEES
import json,gzip,sys,re,numpy as np
D0=sys.argv[1].rstrip('/')+'/';src=open('prep.py').read();exec(src[:src.index('# --- l\'œil')])
H=json.load(open(D0+'corps.json'));blob=bytearray(gzip.open(D0+'corps.bin').read());assert H['nv']==len(utiles) and H['joints']==JN
def met(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
def S(L): # '*' = gauche et droite
    s=0
    for n,k in L: s=s+k*(cible(n.replace('*','l-'))+cible(n.replace('*','r-')) if '*' in n else cible(n))
    return s
def P(a,b=None,k=1): return ([(x,k) for x in a.split()],[(x,k) for x in b.split()] if b else None)
R=[] # clé, rubrique, nom, moins, plus
def r(k,rub,nom,mo,pl): R.append((k,rub,nom,mo,pl))
def pm(k,rub,nom,base,a,b,f=1): r(k,rub,nom,[(x+a,f) for x in base.split()],[(x+b,f) for x in base.split()])
pm('tempes','tete','Tempes','forehead/forehead-temple-','decr','incr');pm('frontB','tete','Front bombé','forehead/forehead-nubian-','decr','incr')
for k,n,t in(('coeur','Visage en cœur','head/head-triangular'),('diamant','Visage en diamant','head/head-diamond')): r(k,'tete',n,None,[(t,1)])
pm('joueC','tete','Creux des joues','cheek/*cheek-inner-','incr','decr');pm('pommH','tete','Hauteur des pommettes','cheek/*cheek-trans-','down','up')
r('amande','yeux','Yeux en amande',[('eyes/*eye-height1-incr',.7),('eyes/*eye-height3-incr',.7)],[('eyes/*eye-height1-decr',.6),('eyes/*eye-height3-decr',.45),('eyes/*eye-corner1-up',.5)])
pm('paupiere','yeux','Pli de la paupière','eyes/*eye-eyefold-','down','up');pm('epic','yeux','Coin intérieur','eyes/*eye-epicanthus-','out','in');pm('yeuxH','yeux','Hauteur des yeux','eyes/*eye-trans-','down','up')
pm('nezA','nez','Largeur de l\'arête','nose/nose-width1- nose/nose-width2-','decr','incr',.8);pm('nezR','nez','Largeur du bout','nose/nose-point-width-','decr','incr');pm('nezG','nez','Nez droit','nose/nose-greek-','decr','incr')
pm('cupidon','bouche','Arc de Cupidon','mouth/mouth-cupidsbow-','decr','incr');pm('levreE','bouche','Épaisseur des lèvres','mouth/mouth-upperlip-height- mouth/mouth-lowerlip-height-','decr','incr');pm('levreP','bouche','Lèvres qui avancent','mouth/mouth-scale-depth-','decr','incr');pm('sourire','bouche','Plis du sourire','mouth/mouth-laugh-lines-','out','in');r('fossJ','bouche','Fossettes des joues',None,[('mouth/mouth-dimples-in',1)])
r('mentonT','menton','Menton pointu',None,[('chin/chin-triangle',1)]);pm('lobes','oreilles','Lobes','ears/*ear-lobe-','decr','incr')
for k,n,t in(('sablier','En sablier','neat-hourglass'),('poire','En poire','triangle'),('pomme','En pomme','apple'),('droite','Droite','rectangle'),('athle','Athlétique','invert-triangle'),('fine','Élancée','lean-column')): r(k,'silh',n,None,[('bodyshapes/bodyshapes-elvs-fem-'+t,1)])
pm('jambesL','corps','Longueur des jambes','measure/measure-upperleg-height- measure/measure-lowerleg-height-','decr','incr',.8);pm('busteL','corps','Longueur du buste','torso/torso-scale-vert-','decr','incr')
r('femme','base','',None,[('eyes/*eye-scale-incr',.22),('eyes/*eye-corner1-up',.2),('eyes/*eye-bag-decr',.5),('eyebrows/eyebrows-trans-up',.25),('mouth/mouth-upperlip-volume-incr',.3),('mouth/mouth-lowerlip-volume-incr',.3),('nose/nose-scale-horiz-decr',.3),('nose/nose-point-up',.12),('chin/chin-bones-decr',.35),('chin/chin-width-decr',.3),('cheek/*cheek-bones-incr',.15)])
CL={x[0] for x in R};H['reglages']=[q for q in H['reglages'] if q['k'] not in CL]
for k,rub,nom,mo,pl in R:
    if rub!='base': H['reglages'].append(dict(k=k,r=rub,n=nom,m=1 if mo else 0))
    for s,L in(('-',mo),('+',pl)):
        if not L: continue
        p=pts(S(L));m=np.abs(p).max();nz=np.nonzero(np.abs(p).max(1)>4e-5)[0];q=np.round(p/m*32767).astype('<i2');H['cibles'][f'r:{k}:{s}']=[float(m),len(nz),met(nz.astype('<u2')),met(q[nz].T.copy())];print(k,s,round(m,2),len(nz))
open(D0+'corps.json','w').write(json.dumps(H,separators=(',',':'),ensure_ascii=False));z=gzip.compress(bytes(blob),9);open(D0+'corps.bin','wb').write(z);print(len(z))
