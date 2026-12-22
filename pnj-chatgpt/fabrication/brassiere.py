# La brassière : une bande droite, qui descend sous la poitrine (sinon elle fait des dents quand la poitrine est grande)
import json,gzip,numpy as np,cv2
D='../donnees/';H=json.load(open(D+'corps.json'));blob=bytearray(gzip.open(D+'corps.bin').read());R=json.load(open('/home/claude/w/refs.json'))
g=lambda o,n,t:np.frombuffer(bytes(blob[o:o+n*np.dtype(t).itemsize]),t)
P=np.array(R['f']).reshape(-1,3);G=np.array(R['fp']).reshape(-1,3);rv=g(H['rv'],H['nr'],'<u2');uv=g(H['uv'],H['nr']*2,'<u2').reshape(-1,2)/65535.;T=g(H['parts']['tout'][0],H['parts']['tout'][1],'<u2').reshape(-1,3)
si=g(H['si'],H['nv']*4,'u1').reshape(-1,4);sw=g(H['sw'],H['nv']*4,'u1').reshape(-1,4)
br=np.array([o.startswith(('upper_arm','forearm','hand','f_','thumb')) for o in H['os']]);bras=(br[si]*sw).sum(1)/255.
BAS,HAUT=1.115,1.262   # hauteurs en mètres sur la femme de 1,66 m
y=P[:,1];t3=rv[T];z=(y[t3].max(1)>BAS-.045)&(y[t3].min(1)<HAUT+.03)&(bras[t3]<.45).all(1);print(z.sum(),'faces')
def met(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
t=T[z].reshape(-1).astype('<u2')
for k in('haut','L_haut'):H['parts'][k]=[met(t),len(t)]
S=2048;im=cv2.imread(D+'tissu.webp',cv2.IMREAD_UNCHANGED);U=np.c_[uv[:,0],1-uv[:,1]]*S
from_y=lambda a:a
top=np.zeros((S,S),np.uint8);M=np.full((S,S),np.nan,np.float32);reste=np.zeros((S,S),bool)
low=T[(y[t3].max(1)<1.05)|(P[t3][...,1].min(1)>1.3)]
for f in T[z]:
    p=U[f];x0,y0=np.floor(p.min(0)).astype(int)-2;x1,y1=np.ceil(p.max(0)).astype(int)+3;X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));a,b,c=p;d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(d)<1e-9:continue
    l=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/d;m=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/d;n=1-l-m;e=-.12;o=(l>e)&(m>e)&(n>e)&(X>=0)&(Y>=0)&(X<S)&(Y<S);q=y[rv[f]];M[Y[o],X[o]]=(l*q[0]+m*q[1]+n*q[2])[o]
ok=~np.isnan(M);old=np.zeros((S,S),bool);o_,n_=H['parts']['calecon'];cal=g(o_,n_,'<u2').reshape(-1,3)
c=np.zeros((S,S),np.uint8)
for f in cal: cv2.fillConvexPoly(c,np.round(U[f]).astype(np.int32),255)
im[(cv2.dilate(c,np.ones((9,9)))==0),3]=0            # on efface l'ancienne brassière, pas le caleçon
A=np.clip(np.minimum(M-BAS,HAUT-M)/.0012+.5,0,1);A[~ok]=0
r=np.random.default_rng(1);L=226+cv2.GaussianBlur(r.normal(0,1,(S,S)).astype(np.float32),(0,0),1)*14
d0=M-BAS;d1=HAUT-M
for dd in(d0,d1):
    b=np.where(np.isnan(dd),1,dd);L=np.where(b<.016,L+14,L);L-=np.exp(-((b-.0165)/.0007)**2)*70
w=ok&(A>0);im[w,:3]=np.clip(L,0,255)[w][:,None];im[ok,3]=np.maximum(im[ok,3]*(c[ok]>0),A[ok]*255)
cv2.imwrite(D+'tissu.webp',im,[cv2.IMWRITE_WEBP_QUALITY,84]);open(D+'corps.json','w').write(json.dumps(H,separators=(',',':'),ensure_ascii=False));q=gzip.compress(bytes(blob),9);open(D+'corps.bin','wb').write(q);print(len(q))
