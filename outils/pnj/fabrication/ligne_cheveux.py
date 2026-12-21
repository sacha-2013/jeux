# La ligne des cheveux : refait crane.webp (cheveux peints sous toutes les coupes) et le crâne des coupes simples dans corps.bin.
# À lancer en dernier : python3 ligne_cheveux.py DONNEES d.json   (d.json : points du mannequin homme en mètres « p1 », triangles « T », « rv », « uv », joints « JN », « nv »)
import json,gzip,sys,numpy as np,cv2
D=sys.argv[1].rstrip('/')+'/'; d=json.load(open(sys.argv[2])); S=2048
P=np.array(d['p1']).reshape(-1,3); T=np.array(d['T']).reshape(-1,3); rv=np.array(d['rv']); uv=np.array(d['uv']).reshape(-1,2)*S-.5; nv=d['nv']; J=lambda n:P[nv+d['JN'].index(n)]; e=J('eye.L')
R=np.random.default_rng(7); lisse=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
# hauteur de la ligne au-dessus de l'œil (en m) selon l'angle autour de la tête (0 = devant) : front, golfe, tempe, patte, oreille, nuque
A=[0,.2,.38,.55,.68,.8,.92,1.05,1.2,1.4,1.75,2.2,3.2]; HL=[.052,.053,.054,.051,.042,.026,.008,-.008,-.014,.0,-.012,-.055,-.072]
def masque(p,bruit=0): th=np.abs(np.arctan2(p[...,0],p[...,2]-.035)); return lisse(-.004,.007,p[...,1]-e[1]-np.interp(th,A,HL)+bruit)
pos=np.zeros((S,S,3),'f4'); vu=np.zeros((S,S),bool); tete=(P[rv[T]][...,1]>e[1]-.10).all(1)&(np.abs(P[rv[T]][...,0])<.13).all(1)
for t in T[tete]:
    a,b,c=uv[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int)-1; x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+2; x0,y0=max(x0,0),max(y0,0); X,Y=np.meshgrid(np.arange(x0,min(x1,S)),np.arange(y0,min(y1,S)))
    de=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(de)<1e-9 or x1-x0>400: continue
    w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/de; w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/de; k=(w1>-.6/max(1,x1-x0))&(w2>-.6/max(1,x1-x0))&(w1+w2<1+.6/max(1,x1-x0))
    q=P[rv[t]]; v=q[0]+w1[...,None]*(q[1]-q[0])+w2[...,None]*(q[2]-q[0]); s=np.s_[y0:y0+X.shape[0],x0:x0+X.shape[1]]; k&=~vu[s]; pos[s][k]=v[k]; vu[s]|=k
# les oreilles : ce qui dépasse sur le côté reste en peau
crx=np.abs(P[:nv][(np.abs(P[:nv,1]-e[1]-.045)<.01)][:,0]).max(); th=np.abs(np.arctan2(pos[...,0],pos[...,2]-.035)); ore=((np.abs(pos[...,0])>crx*.985)&(pos[...,1]<e[1]+.022)&(pos[...,1]>e[1]-.07)).astype('f4')
br=cv2.GaussianBlur(R.normal(0,1,(S,S)).astype('f4'),(0,0),7); br=br/br.std()*.0016
m=masque(pos,br)*(1-np.clip(cv2.GaussianBlur(ore,(0,0),4)*1.3,0,1))*vu
po=cv2.GaussianBlur((R.random((S,S))>.8).astype('f4'),(0,0),.75); po=np.clip(po*2.6,0,1); dd=lisse(.004,.03,pos[...,1]-e[1]-np.interp(np.abs(np.arctan2(pos[...,0],pos[...,2]-.035)),A,HL)); al=m*np.maximum(.45+.55*po,.45+.55*dd)
plein=cv2.dilate(al.astype('f4'),np.ones((5,5))); al=np.where(vu,al,plein)
al_=al[::-1] # dans l'image, le haut est en v = 1
cv2.imwrite(D+'crane.webp',np.dstack([np.full((S,S,3),255,'u1'),(np.clip(al_,0,1)*255).astype('u1')]),[cv2.IMWRITE_WEBP_QUALITY,78])
q=np.clip(np.round(uv).astype(int),0,S-1); cv=np.zeros(nv); np.maximum.at(cv,rv,cv2.dilate(m.astype('f4'),np.ones((9,9)))[q[:,1],q[:,0]])
H=json.load(open(D+'corps.json')); blob=bytearray(gzip.open(D+'corps.bin').read())
def met(o,a):
    if o is None:
        while len(blob)%4: blob.append(0)
        o=len(blob); blob.extend(a.tobytes()); return o
    b=a.tobytes(); blob[o:o+len(b)]=b; return o
met(H['bord'],np.round(np.clip(cv,0,1)*255).astype('u1')); C=T[(cv[rv[T]]>.04).any(1)&tete].astype('<u2').reshape(-1); H['parts']['crane']=[met(None,C),len(C)]
open(D+'corps.json','w').write(json.dumps(H,separators=(',',':'),ensure_ascii=False)); open(D+'corps.bin','wb').write(gzip.compress(bytes(blob),9)); print('crane',len(C)//3)
