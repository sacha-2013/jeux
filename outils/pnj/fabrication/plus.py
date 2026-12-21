# Ajoute à corps.bin : le caleçon, la brassière, le crâne (cheveux), et la version légère du maillage
import numpy as np,json,gzip,subprocess,os
O='/home/claude/pnj_src/sortie/'; H=json.load(open(O+'corps.json')); blob=bytearray(gzip.open(O+'corps.bin').read()); d=np.load(O+'tmp.npz'); B=d['B'];rv=d['rv'];T=d['tri'];uv=d['uv'];P=d['P'];cr=np.load(O+'crane_pts.npy'); OS=H['os']
def met(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
def ajoute(n,t): t=np.asarray(t,'<u2').reshape(-1); H['parts'][n]=[met(t),len(t)]
b=B[:H['nv']]; bras=P[:,[i for i,o in enumerate(OS) if o.startswith(('forearm','hand','f_','thumb','upper_arm'))]].sum(1)
def zone(f): v=f(b)&(bras<.35); return v[rv[T]].all(1)
def dedans(z): # les faces dont tous les voisins sont aussi dans la zone : cachées sous le tissu
    bord=np.zeros(H['nv'],bool); bord[rv[T[~z]]]=1; return z&~bord[rv[T]].any(1)
cal=zone(lambda p:(p[:,1]>-1.75)&(p[:,1]<1.75)); haut=zone(lambda p:(p[:,1]>3.1)&(p[:,1]<4.95)); print('calecon',cal.sum(),'haut',haut.sum())
ci=dedans(zone(lambda p:(p[:,1]>-.98+.2*np.clip(1-np.abs(p[:,0])/1.2,0,1))&(p[:,1]<1.08))); hi=dedans(zone(lambda p:(p[:,1]>3.52)&(p[:,1]<4.46-.2*np.clip(1-np.abs(p[:,0])/.8,0,1)*(p[:,2]>0))))
hx=T_h=None
ajoute('tout',T);ajoute('calecon',T[cal]);ajoute('haut',T[haut]);ajoute('sousHaut',T[hi]);ajoute('corps',T[~ci&~hi]);ajoute('crane',T[(cr[rv[T]]>.04).any(1)]); H['bord']=met(np.round(np.clip(cr[:H['nv']],0,1)*255).astype('u1'))
# cheveux longs provisoires : sans les mèches qui cachent le visage
o,n=H['parts']['cheveux']; ch=np.frombuffer(bytes(blob[o:o+2*n]),'<u2').reshape(-1,3); r2=np.frombuffer(bytes(blob[H['rv']:H['rv']+2*H['nr']]),'<u2'); q=b[r2[ch]].mean(1); bas=b[r2[ch]][...,1].min(1)
vis=(q[:,2]>.75)&(np.abs(q[:,0])<.62); non=vis&(q[:,1]<7.75); non=np.repeat(non.reshape(-1,2).any(1),2); ajoute('cheveux',ch[~non])
# version légère (meshoptimizer) : mêmes points, moins de faces
x=np.zeros(H['nv'],bool)
for n,c in H['cibles'].items():
    if n[0]=='x': i=np.frombuffer(bytes(blob[c[2]:c[2]+2*c[1]]),'<u2'); x[i[i<H['nv']]]=1
tt=x[rv[T]].any(1); L={}
lots=dict(tete=(T[tt],.42),corps=(T[~tt&~ci&~hi],.2),sousHaut=(T[hi],.3),calecon=(T[cal],.3),haut=(T[haut],.3)); M=B[rv].astype('f4')
json.dump(dict(p=M.reshape(-1).tolist(),uv=uv.reshape(-1).tolist(),l={k:[np.asarray(a).reshape(-1).tolist(),r] for k,(a,r) in lots.items()}),open('/tmp/lod.json','w'))
print(subprocess.run(['node','lod.mjs'],capture_output=True,text=True)); R=json.load(open('/tmp/lod_r.json'))
ajoute('L_corps',R['tete']+R['corps']); 
for k in('sousHaut','calecon','haut'): ajoute('L_'+k,R[k])
H['cheveux0']=0
open(O+'corps.json','w').write(json.dumps(H,separators=(',',':'),ensure_ascii=False)); z=gzip.compress(bytes(blob),9); open(O+'corps.bin','wb').write(z); print(len(z),{k:v[1]//3 for k,v in H['parts'].items()})
