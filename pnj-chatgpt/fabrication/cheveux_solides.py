# LES COUPES SOLIDES (22/12, sa décision) : chaque coiffure devient UN seul volume lisse, qui épouse la forme de l'ancienne coupe (mèches + dessous),
# avec les cheveux peints dessus. Rien ne tombe ni ne flotte : la coupe suit la tête.  python3 cheveux_solides.py ORIGINAUX/ SORTIE/ [noms…]
import sys,os,gzip,json,struct,subprocess,numpy as np
from scipy import ndimage as nd
from skimage import measure
from PIL import Image
SRC,OUT=[a.rstrip('/')+'/' for a in sys.argv[1:3]]
def lire(n):
    b=open(SRC+n+'.bin','rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b;k=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+k]);d=4+k;R=[]
    for p in h['p']:
        N=p['n'];g=lambda t,o,c:np.frombuffer(b,t,c,d+o)
        R.append((np.array(p['mn'])+g('<u2',p['P'],N*3).reshape(3,N).T*p['e'],g('<u2',p['I'],p['f']).reshape(-1,3).astype(int),p['m']))
    return h['ref'],R
def ecrire(n,ref,pcs):
    h={'p':[],'ref':ref};bl=bytearray()
    def met(a):
        while len(bl)%4:bl.append(0)
        o=len(bl);bl.extend(np.ascontiguousarray(a).tobytes());return o
    for V,N,U,F,t in pcs:
        assert len(V)<65536;mn=V.min(0);e=(V.max(0)-mn).max()/65535;um=U.min(0);ue=(U.max(0)-um).max()/65535
        h['p'].append(dict(n=len(V),f=len(F)*3,mn=mn.round(6).tolist(),e=float(e),um=um.round(6).tolist(),ue=float(ue),P=met(np.round((V-mn)/e).astype('<u2').T),N=met(np.round(N*127).astype('i1').T),U=met(np.round((U-um)/ue).astype('<u2').T),I=met(F.astype('<u2')),t=t,m=0,s=1))
    j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);z=gzip.compress(struct.pack('<I',len(j))+j+bytes(bl),9);open(OUT+n+'.bin','wb').write(z);print(n,len(z)//1024,'Ko',len(V),'points',len(F),'triangles')
liss=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1));unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
CORPS={}
def corps(ref):  # la distance à la peau du mannequin (négatif = dedans)
    if ref not in CORPS:
        dy=0 if not ref else .118;S=nd.gaussian_filter(np.load(f'sdf_t{ref}.npy'),1.0);CORPS[ref]=(S,np.array([-.26,1.16+dy,-.24]),.004)
    S,o,h=CORPS[ref];return lambda p:nd.map_coordinates(S,((p-o)/h).T,order=1,mode='nearest')
def echantillons(V,F,pas=.0012):
    A=V[F];ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1)/2;k=np.maximum(1,np.ceil(ar/pas**2)).astype(int);T=np.repeat(np.arange(len(F)),k);g=np.random.default_rng(1);a=g.random((len(T),2));s=a.sum(1)>1;a[s]=1-a[s]
    return np.vstack([V,A[T,0]+(A[T,1]-A[T,0])*a[:,:1]+(A[T,2]-A[T,0])*a[:,1:]])
def solide(n,ref,P,R,ferme,cible):
    h=.0025;lo=P.min(0)-.03;hi=P.max(0)+.03;D=np.ceil((hi-lo)/h).astype(int)+1;occ=np.zeros(D,bool);q=np.round((P-lo)/h).astype(int);occ[q[:,0],q[:,1],q[:,2]]=True
    dist=nd.distance_transform_edt(~occ)*h;A=dist<R+ferme;A=nd.distance_transform_edt(A)*h>ferme   # le volume des cheveux, trous refermés
    G=np.stack(np.meshgrid(*[lo[i]+h*np.arange(D[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3);sd=corps(ref)(G).reshape(D)
    A|=sd<-.004;A=nd.binary_fill_holes(A);lab,nl=nd.label(A);
    if nl>1:t=np.bincount(lab.ravel());t[0]=0;A=lab==t.argmax()
    f=nd.gaussian_filter(np.where(A,1.,0.),1.7);v,fc,_,_=measure.marching_cubes(f,.5,spacing=(h,h,h));v+=lo
    c=v[fc].mean(1);fc=fc[corps(ref)(c)>-.0025]   # on garde la surface des cheveux, pas l'intérieur de la tête
    json.dump(dict(p=v.ravel().tolist(),i=fc.ravel().tolist()),open('/tmp/s.json','w'));subprocess.run(['node','simpl.mjs','/tmp/s.json',str(cible)],check=True);F=np.array(json.load(open('/tmp/s.json.r'))).reshape(-1,3)
    u,inv=np.unique(F,return_inverse=True);V=v[u];F=inv.reshape(-1,3)
    lab=np.arange(len(V))   # petits morceaux détachés : retirés
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    E=np.r_[F[:,[0,1]],F[:,[1,2]]];k,cc=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(len(V),)*2));t=np.bincount(cc[F[:,0]],minlength=k);F=F[t[cc[F[:,0]]]>40]
    u,inv=np.unique(F,return_inverse=True);V=V[u];F=inv.reshape(-1,3)
    N=np.zeros_like(V);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for j in range(3):np.add.at(N,F[:,j],fn)
    gr=np.stack(np.gradient(f,h),-1);q=((V-lo)/h).T;Gv=np.stack([nd.map_coordinates(gr[...,i],q,order=1) for i in range(3)],-1)
    sens=(N*-Gv).sum(1);fl=(sens[F].sum(1))<0;F[fl]=F[fl][:,[0,2,1]];N=np.zeros_like(V);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])   # les normales vers l'extérieur
    for j in range(3):np.add.at(N,F[:,j],fn)
    N=unit(N);return V,N,F
def uv(V,N,F,ref):   # les lignes des cheveux partent du sommet du crâne et descendent
    c=np.array([0,1.585+(.118 if ref else 0),.03]);d=V-c;az=(np.arctan2(d[:,0],-d[:,2])/(2*np.pi)+.5)*7;th=np.arctan2(np.hypot(d[:,0],d[:,2]),d[:,1])/np.pi*3.2
    U=np.c_[az,th];V2=list(V);N2=list(N);U2=list(U);F=F.copy()
    for i,f in enumerate(F):   # la couture derrière la tête
        a=U[f,0]
        if a.max()-a.min()>3.5:
            for j in range(3):
                if a[j]<3.5:V2.append(V[f[j]]);N2.append(N[f[j]]);U2.append(U[f[j]]+[7,0]);F[i,j]=len(V2)-1
    return np.array(V2),np.array(N2),np.array(U2),F
def texture(nom,boucle):  # 512 px, se répète dans les deux sens ; gris clair : la couleur de la coiffure le teinte
    g=np.random.default_rng(5);S=512;k=np.fft.fftfreq(S)[:,None],np.fft.fftfreq(S)[None,:]
    def bruit(sx,sy):b=np.fft.ifft2(np.fft.fft2(g.normal(size=(S,S)))*np.exp(-(k[0]**2*sy**2+k[1]**2*sx**2))).real;return (b-b.mean())/b.std()
    if boucle:t=.6*bruit(2.2,2.2)+.4*bruit(7,7);t=np.tanh(t*1.4)
    else:t=.62*bruit(.9,40)+.3*bruit(3,120)+.18*bruit(25,25)   # des fils très fins et très longs, quelques mèches plus larges
    a=np.clip(.68+.2*t,0,1);Image.fromarray((np.stack([a*1.0,a*.985,a*.97],-1)*255).astype(np.uint8)).save(OUT+f't_{nom}.webp',quality=90)
if __name__=='__main__':
    texture('solide',0);texture('solide_b',1)
    L=[f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith('.bin') and not any(x in f for x in('barbe','bouc','moustache','sourcils'))]
    for n in sys.argv[3:] or L:
        ref,pcs=lire(n);P=np.vstack([echantillons(V,F) for V,F,m in pcs]);lng=any(x in n for x in('longs','queue','carre','frange','tresses','locks','afro','boucles'))
        V,N,F=solide(n,ref,P,.0045 if not lng else .006,.004 if not lng else .011,9000 if lng else 6000)
        ecrire(n,ref,[(*uv(V,N,F,ref),'solide_b' if any(x in n for x in('afro','boucles')) else 'solide')])
