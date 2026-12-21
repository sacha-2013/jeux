# Fabrique corps.bin + corps.json : le mannequin (MakeHuman, CC0), ses morphologies, son visage, ses poids.
import numpy as np, json, glob, os, gzip
D='/home/claude/base/mh/makehuman/data/'; OUT='/home/claude/pnj_src/sortie/'
V=[];VT=[];F={};g=None
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f': F.setdefault(g,[]).append([tuple(int(y)-1 for y in x.split('/')[:2]) for x in p[1:]])
V=np.array(V);VT=np.array(VT); N=len(V)
def cible(f):
    d=np.zeros((N,3))
    for l in open(D+'targets/'+f+'.target'):
        if l[0]=='#' or not l.strip(): continue
        i,x,y,z=l.split(); d[int(i)]+= (float(x),float(y),float(z))
    return d
groupes={'corps':['body'],'dents':['helper-upper-teeth','helper-lower-teeth'],'langue':['helper-tongue'],'cils':[k for k in F if 'eyelashes' in k],'cheveux':['helper-hair']}
sk=json.load(open(D+'rigs/default.mhskel')); W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def jt(b,e): return sk['joints'][sk['bones'][b][e]]
def oeil(c): return sorted({v for f in F['helper-%s-eye'%c] for v,_ in f})
J={}
def add(n,*L): J[n]=sorted({i for l in L for i in l}) if len(L)==1 else [i for l in L for i in l]
for s in 'LR':
    add('shoulder.'+s,jt('clavicle.'+s,'head')); add('upper_arm.'+s,jt('upperarm01.'+s,'head')); add('forearm.'+s,jt('lowerarm01.'+s,'head')); add('hand.'+s,jt('wrist.'+s,'head'))
    for q,k in (('thumb',1),('f_index',2),('f_middle',3),('f_ring',4),('f_pinky',5)):
        for i in (1,2,3): add(f'{q}.0{i}.{s}',jt(f'finger{k}-{i}.{s}','head'))
        add(f'{q}.bout.{s}',jt(f'finger{k}-3.{s}','tail'))
    add('thigh.'+s,jt('upperleg01.'+s,'head')); add('shin.'+s,jt('lowerleg01.'+s,'head')); add('foot.'+s,jt('foot.'+s,'head'))
    add('toe.'+s,*[jt(f'toe{k}-1.{s}','head') for k in range(1,6)]); add('toe.bout.'+s,*[jt(f'toe{k}-{2 if k==1 else 3}.{s}','tail') for k in range(1,6)])
    add('eye.'+s,oeil(s.lower())); add('eyeav.'+s,[max(oeil(s.lower()),key=lambda i:V[i,2])])
add('hips',jt('upperleg01.L','head'),jt('upperleg01.R','head')); add('spine.001',jt('spine03','head')); add('spine.002',jt('spine02','head')); add('spine.003',jt('spine01','head')); add('neck',jt('neck01','head')); add('head',jt('head','head')); add('jaw',jt('jaw','head')); add('haut',jt('head','tail'))
JN=list(J)
utiles=sorted({v for G in groupes.values() for k in G for f in F[k] for v,_ in f}); nv={v:i for i,v in enumerate(utiles)}
def pts(A): return np.vstack([A[utiles]]+[A[J[n]].mean(0)[None] for n in JN])
# --- l'œil : rayon de base
ro={s:np.linalg.norm(V[oeil(s)]-V[oeil(s)].mean(0),axis=1).max() for s in 'lr'}
rend=[];rid={};parts={}
def rv(v,t,k):
    key=(v,t)
    if key not in rid: rid[key]=len(rend); rend.append(key)
    return rid[key]
def tri(k):
    T=[]
    for gname in groupes[k]:
        for f in F[gname]:
            q=[rv(v,t,k) for v,t in f]; T+= [q[0],q[1],q[2]]+([q[0],q[2],q[3]] if len(q)==4 and f[2]!=f[3] else [])
    return T
for k in groupes: parts[k]=tri(k)
# --- poids : os MakeHuman -> os d'Assassin (DEF-)
def os_de(b):
    s=b[-2:] if b[-2:] in('.L','.R') else ''; r=b[:-2] if s else b
    if r in('root','pelvis','spine05','spine04'): return 'hips'
    if r=='spine03': return 'spine.001'
    if r=='spine02': return 'spine.002'
    if r in('spine01','breast'): return 'spine.003'
    if r.startswith('neck'): return 'neck'
    if r in('clavicle','shoulder01'): return 'shoulder'+s
    if r.startswith('upperarm'): return 'upper_arm'+s
    if r.startswith('lowerarm'): return 'forearm'+s
    if r=='wrist' or r.startswith('metacarpal'): return 'hand'+s
    if r.startswith('finger'): return {'1':'thumb','2':'f_index','3':'f_middle','4':'f_ring','5':'f_pinky'}[r[6]]+'.0'+r[8]+s
    if r.startswith('upperleg'): return 'thigh'+s
    if r.startswith('lowerleg'): return 'shin'+s
    if r=='foot': return 'foot'+s
    if r.startswith('toe'): return 'toe'+s
    return 'head'
OS=['hips','spine.001','spine.002','spine.003','neck','head']+[a+c for c in('.L','.R') for a in ['shoulder','upper_arm','forearm','hand']+[f'{q}.0{i}' for q in('f_index','f_middle','f_pinky','f_ring','thumb') for i in(1,2,3)]+['thigh','shin','foot','toe']]
P=np.zeros((N,len(OS)))
for b,L in W.items():
    o=OS.index(os_de(b))
    if b.startswith('shoulder01'): # le deltoïde suit à moitié le bras : pas de creux quand le bras se lève
        a=OS.index('upper_arm'+b[-2:])
        for i,w in L: P[i,o]+=w*.45; P[i,a]+=w*.55
        continue
    for i,w in L: P[i,o]+=w
# plis adoucis autour de l'épaule et du coude (la peau se partage sur une zone plus large)
BF=[[v for v,_ in f] for f in F['body']]; VO=[set() for _ in range(N)]
for f in BF:
    for i in range(len(f)): VO[f[i]].add(f[i-1]); VO[f[i-1]].add(f[i])
P/=np.maximum(P.sum(1,keepdims=True),1e-9)
for noms,tours in((['upper_arm.L','upper_arm.R'],9),(['forearm.L','forearm.R'],3)):
    k=[OS.index(n) for n in noms]; m=P[:,k].max(1); z=[i for i in range(N) if VO[i] and .01<m[i]<.985 and P[i,[OS.index('hand.L'),OS.index('hand.R')]].sum()<.01]
    for _ in range(tours):
        Q=P.copy()
        for i in z: Q[i]=.5*P[i]+.5*P[list(VO[i])].mean(0)
        P=Q
P=P[utiles]; vide=P.sum(1)<1e-6; P[vide,OS.index('head')]=1
idx=np.argsort(-P,1)[:,:4]; w=np.take_along_axis(P,idx,1); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
# --- les morphologies
C=[]  # (nom, deltas)
for r in('caucasian','african','asian'):
    for s in('female','male'):
        for a in('young','old'): C.append((f'e:{r}:{s}:{a}',cible(f'macrodetails/{r}-{s}-{a}')))
for s in('female','male'):
    for a in('young','old'):
        for m in('min','average','max'):
            for p in('min','average','max'): C.append((f'u:{s}:{a}:{m}:{p}',cible(f'macrodetails/universal-{s}-{a}-{m}muscle-{p}weight')))
    for p in('min','average','max'):
        for h in('min','max'): C.append((f'h:{s}:{p}:{h}',cible(f'macrodetails/height/{s}-young-averagemuscle-{p}weight-{h}height')))
def paire(dos,a,b,lr=0):
    f=lambda x: None if x is None else (cible(f'{dos}/l-{x}')+cible(f'{dos}/r-{x}') if lr else cible(f'{dos}/{x}'))
    return f(a),f(b)
R=[ # cle, rubrique, nom, dossier, moins, plus, gauche+droite
('rond','tete','Visage rond','head',None,'head-round',0),('carre','tete','Visage carré','head',None,'head-square',0),('ovale','tete','Visage ovale','head',None,'head-oval',0),('triangle','tete','Visage en triangle','head',None,'head-invertedtriangular',0),
('joues','tete','Joues','cheek','cheek-volume-decr','cheek-volume-incr',1),('pommettes','tete','Pommettes','cheek','cheek-bones-decr','cheek-bones-incr',1),('front','tete','Hauteur du front','forehead','forehead-scale-vert-decr','forehead-scale-vert-incr',0),('teteL','tete','Largeur de la tête','head','head-scale-horiz-decr','head-scale-horiz-incr',0),
('yeuxT','yeux','Taille des yeux','eyes','eye-scale-decr','eye-scale-incr',1),('yeuxE','yeux','Écart des yeux','eyes','eye-trans-in','eye-trans-out',1),('yeuxI','yeux','Coin des yeux','eyes','eye-corner1-down','eye-corner1-up',1),('yeuxO','yeux','Ouverture','eyes','eye-height2-decr','eye-height2-incr',1),('cernes','yeux','Poches sous les yeux','eyes','eye-bag-decr','eye-bag-incr',1),('sourcilH','yeux','Hauteur des sourcils','eyebrows','eyebrows-trans-down','eyebrows-trans-up',0),('sourcilA','yeux','Angle des sourcils','eyebrows','eyebrows-angle-down','eyebrows-angle-up',0),
('nezL','nez','Largeur du nez','nose','nose-scale-horiz-decr','nose-scale-horiz-incr',0),('nezH','nez','Longueur du nez','nose','nose-scale-vert-decr','nose-scale-vert-incr',0),('nezP','nez','Nez qui avance','nose','nose-scale-depth-decr','nose-scale-depth-incr',0),('nezB','nez','Bosse du nez','nose','nose-hump-decr','nose-hump-incr',0),('nezC','nez','Courbe du nez','nose','nose-curve-concave','nose-curve-convex',0),('nezT','nez','Bout du nez','nose','nose-point-down','nose-point-up',0),('narines','nez','Narines','nose','nose-flaring-decr','nose-flaring-incr',0),
('boucheL','bouche','Largeur de la bouche','mouth','mouth-scale-horiz-decr','mouth-scale-horiz-incr',0),('levreH','bouche','Lèvre du haut','mouth','mouth-upperlip-volume-decr','mouth-upperlip-volume-incr',0),('levreB','bouche','Lèvre du bas','mouth','mouth-lowerlip-volume-decr','mouth-lowerlip-volume-incr',0),('boucheA','bouche','Coins de la bouche','mouth','mouth-angles-down','mouth-angles-up',0),('boucheY','bouche','Hauteur de la bouche','mouth','mouth-trans-down','mouth-trans-up',0),
('mentonL','menton','Largeur du menton','chin','chin-width-decr','chin-width-incr',0),('mentonH','menton','Hauteur du menton','chin','chin-height-decr','chin-height-incr',0),('mentonP','menton','Menton qui avance','chin','chin-prominent-decr','chin-prominent-incr',0),('machoire','menton','Mâchoire','chin','chin-bones-decr','chin-bones-incr',0),('fossette','menton','Fossette','chin','chin-cleft-decr','chin-cleft-incr',0),('double','menton','Double menton','neck','neck-double-decr','neck-double-incr',0),
('oreillesT','oreilles','Taille des oreilles','ears','ear-scale-decr','ear-scale-incr',1),('oreillesD','oreilles','Oreilles décollées','ears','ear-wing-decr','ear-wing-incr',1),
('epaules','corps','Épaules','torso','torso-scale-horiz-decr','torso-scale-horiz-incr',0),('vshape','corps','Torse en V','torso','torso-vshape-decr','torso-vshape-incr',0),('hanches','corps','Hanches','hip','hip-scale-horiz-decr','hip-scale-horiz-incr',0),('cou','corps','Cou','neck','neck-scale-horiz-decr','neck-scale-horiz-incr',0)]
def somme(L): return sum(k*(cible(f'{d}/l-{n}')+cible(f'{d}/r-{n}') if lr else cible(f'{d}/{n}')) for d,n,k,lr in L)
reg=[]
ex=lambda n: os.path.exists(D+'targets/armslegs/l-'+n+'.target')
GROS=[('armslegs',n,k,1) for n,k in(('hand-fingers-diameter-incr',.9),('hand-scale-incr',.22),('foot-scale-incr',.3)) if ex(n)]+[('measure',n,k,0) for n,k in(('measure-ankle-circ-incr',.8),('measure-wrist-circ-incr',.8),('measure-knee-circ-incr',.8),('measure-calf-circ-incr',.5),('measure-thigh-circ-incr',.4),('measure-upperarm-circ-incr',.4))]
FORT=[('armslegs',n,k,1) for n,k in(('hand-fingers-diameter-incr',.45),('hand-scale-incr',.12)) if ex(n)]+[('measure',n,k,0) for n,k in(('measure-calf-circ-incr',.4),('measure-wrist-circ-incr',.35),('measure-upperarm-circ-incr',.35),('measure-thigh-circ-incr',.3))]+[('chin','chin-bones-incr',.35,0)]
MINCE=[('armslegs',n,k,1) for n,k in(('hand-fingers-diameter-decr',.6),('upperarm-fat-decr',.8),('lowerarm-fat-decr',.6),('upperleg-fat-decr',.8),('lowerleg-fat-decr',.6)) if ex(n)]+[('measure',n,k,0) for n,k in(('measure-waist-circ-decr',.4),('measure-hips-circ-decr',.4),('measure-neck-circ-decr',.5),('measure-thigh-circ-decr',.35),('measure-knee-circ-decr',.4))]+[('head','head-fat-decr',.7,0),('cheek','cheek-volume-decr',.5,1),('torso','torso-scale-depth-decr',.3,0)]
A2=lambda *n: [('armslegs',x,1,1) for x in n]
for k,rub,nom,mo,pl in(
 ('mBras','muscle','Bras',A2('upperarm-muscle-decr','lowerarm-muscle-decr'),A2('upperarm-muscle-incr','lowerarm-muscle-incr')),('mEpaules','muscle','Épaules',A2('upperarm-shoulder-muscle-decr'),A2('upperarm-shoulder-muscle-incr')),
 ('mPecs','muscle','Pectoraux',[('torso','torso-muscle-pectoral-decr',1,0)],[('torso','torso-muscle-pectoral-incr',1,0)]),('mDos','muscle','Dos',[('torso','torso-muscle-dorsi-decr',1,0)],[('torso','torso-muscle-dorsi-incr',1,0)]),('mJambes','muscle','Jambes',A2('upperleg-muscle-decr','lowerleg-muscle-decr'),A2('upperleg-muscle-incr','lowerleg-muscle-incr')),
 ('gVentre','graisse','Ventre',[('measure','measure-waist-circ-decr',.6,0),('stomach','stomach-tone-incr',.6,0)],[('stomach','stomach-pregnant-incr',.45,0),('measure','measure-waist-circ-incr',.7,0),('stomach','stomach-tone-decr',.6,0)]),('gBras','graisse','Bras',A2('upperarm-fat-decr','lowerarm-fat-decr'),A2('upperarm-fat-incr','lowerarm-fat-incr')),
 ('gJambes','graisse','Jambes',A2('upperleg-fat-decr','lowerleg-fat-decr'),A2('upperleg-fat-incr','lowerleg-fat-incr')),('gFesses','graisse','Fesses',[('buttocks','buttocks-volume-decr',1,0)],[('buttocks','buttocks-volume-incr',1,0)]),('gVisage','graisse','Visage',[('head','head-fat-decr',1,0)],[('head','head-fat-incr',1,0),('neck','neck-double-incr',.5,0)])):
    reg.append(dict(k=k,r=rub,n=nom,m=1)); C.append((f'r:{k}:-',somme(mo))); C.append((f'r:{k}:+',somme(pl)))
C.append(('o:maigre',somme(MINCE)))
C.append(('o:gros',somme([('stomach','stomach-pregnant-incr',.62,0),('stomach','stomach-tone-decr',.8,0),('measure','measure-waist-circ-incr',.9,0),('measure','measure-hips-circ-incr',.75,0),('measure','measure-underbust-circ-incr',.7,0),('measure','measure-bust-circ-incr',.45,0),('hip','hip-scale-depth-incr',.5,0),('torso','torso-scale-depth-incr',.35,0),('buttocks','buttocks-volume-incr',.6,0),('neck','neck-double-incr',.8,0),('measure','measure-neck-circ-incr',.75,0),('head','head-fat-incr',.75,0),
 ('armslegs','upperarm-fat-incr',1.1,1),('armslegs','lowerarm-fat-incr',.9,1),('armslegs','upperleg-fat-incr',1.1,1),('armslegs','lowerleg-fat-incr',.9,1),('cheek','cheek-volume-incr',.5,1),*GROS])))
C.append(('o:muscle',somme([('torso','torso-muscle-pectoral-incr',.7,0),('torso','torso-muscle-dorsi-incr',.7,0),('torso','torso-vshape-incr',.45,0),('measure','measure-neck-circ-incr',.35,0),('stomach','stomach-tone-incr',.6,0),('armslegs','upperarm-muscle-incr',.8,1),('armslegs','upperarm-shoulder-muscle-incr',.7,1),('armslegs','lowerarm-muscle-incr',.7,1),('armslegs','upperleg-muscle-incr',.7,1),('armslegs','lowerleg-muscle-incr',.6,1),*FORT])))
for k,rub,nom,dos,a,b,lr in R:
    da,db=paire(dos,a,b,lr); reg.append(dict(k=k,r=rub,n=nom,m=0 if da is None else 1))
    if da is not None: C.append((f'r:{k}:-',da))
    C.append((f'r:{k}:+',db))
EXP=[os.path.basename(f)[:-7] for f in sorted(glob.glob(D+'targets/expression/units/caucasian/*.target'))]
for e in EXP: C.append((f'x:{e}',cible(f'expression/units/caucasian/{e}')))
# --- écriture
blob=bytearray(); H={'os':OS,'joints':JN,'nv':len(utiles),'nr':len(rend),'reglages':reg,'oeil':ro,'parts':{},'cibles':{}}
def met(a):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return o
B=pts(V); H['base']=met(B.astype('<f4')); H['rv']=met(np.array([nv[v] for v,_ in rend],'<u2')); H['uv']=met(np.round(np.clip(VT[[t for _,t in rend]],0,1)*65535).astype('<u2'))
H['si']=met(idx.astype('u1')); H['sw']=met(w8.astype('u1'))
for k,T in parts.items(): H['parts'][k]=[met(np.array(T,'<u2')),len(T)]
for n,d in C:
    p=pts(d)
    if np.abs(p).max()<4e-5: continue
    nz=np.nonzero(np.abs(p).max(1)>4e-5)[0]; m=np.abs(p).max() or 1; q=np.round(p/m*32767).astype('<i2')
    dense=len(nz)>.72*len(p)
    if dense: H['cibles'][n]=[float(m),0,met(q.T.copy())]          # x puis y puis z : se compresse mieux
    else: H['cibles'][n]=[float(m),len(nz),met(nz.astype('<u2')),met(q[nz].T.copy())]
np.savez(OUT+'tmp.npz',B=B,uv=VT[[t for _,t in rend]],rv=np.array([nv[v] for v,_ in rend]),tri=np.array(parts['corps']).reshape(-1,3),deltas=np.array([pts(d) for n,d in C]),noms=[n for n,_ in C],P=P,scalp=np.array(sorted({nv[v] for f in F['helper-hair'] for v,_ in f if v in nv})or[0]))
open(OUT+'corps.json','w').write(json.dumps(H,separators=(',',':'),ensure_ascii=False)); z=gzip.compress(bytes(blob),9); open(OUT+'corps.bin','wb').write(z)
print(len(utiles),len(rend),len(C),len(blob),len(z),{k:len(t)//3 for k,t in parts.items()},ro)
for n in('thigh.L','foot.L','toe.L','hand.L','head','eye.L'): print(n,np.round(B[len(utiles)+JN.index(n)],3))
