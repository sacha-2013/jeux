# finition : allège, coupe en pièces de couture, déplie, peint le tissu, ajoute l'épaisseur. python3 finir.py sim.ply sortie.glb
import sys,re,numpy as np,trimesh,igl,pymeshlab
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import dijkstra
from scipy.sparse import coo_matrix
from scipy import ndimage as nd
from PIL import Image
src=open('vet_tshirt.py').read();ns={'np':np}
exec('A='+re.search(r'^A=(.*)$',src,re.M)[1].split(';')[0]+'\nB=np.array([.36,1.222,.044]);LB=np.linalg.norm(B-A);u=(B-A)/LB',ns);A,LB,u=ns['A'],ns['LB'],ns['u']
exec(src[src.index('def couper'):src.index('def bords')],ns);couper=ns['couper']
hi=trimesh.load(sys.argv[1],process=False);hv,hf=np.asarray(hi.vertices),np.asarray(hi.faces);hn=np.asarray(hi.vertex_normals)
def graphe(v,f):
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);l=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1);return coo_matrix((np.r_[l,l],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr()
def ouvertures(f):
    e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);q,c=np.unique(e,axis=0,return_counts=True);b=q[c==1];n={}
    for i,j in b:n.setdefault(i,[]).append(j);n.setdefault(j,[]).append(i)
    L=[];vu=set()
    for s in n:
        if s in vu:continue
        p=[s];vu.add(s)
        while p[-1] is not None:
            x=[y for y in n[p[-1]] if y not in vu]
            if not x:break
            p.append(x[0]);vu.add(x[0])
        L.append(p)
    return L
# attributs en haute definition : distance aux ouvertures + creux des plis
g=graphe(hv,hf);O=sorted(ouvertures(hf),key=lambda p:hv[p][:,1].mean());bas,col=O[0],O[-1];man=sum(O[1:-1],[])
dist=lambda L:dijkstra(g,indices=L,min_only=True)
dc,db,dm=dist(col),dist(bas),dist(man)
adj=(g>0).astype(float);deg=np.asarray(adj.sum(1)).ravel()
def lis(a,n):
    for _ in range(n):a=(adj@a)/(deg[:,None] if a.ndim>1 else deg)
    return a
creux=lis(((lis(hv,6)-hv)*hn).sum(1),2);creux=np.clip(creux/.0022,-1,1)
ep=np.where(dc<.021,.0016*np.clip((.021-dc)/.002,0,1),0);hv=hv+hn*ep[:,None]   # col un peu plus épais
hi=trimesh.Trimesh(hv,hf,process=False);hn=lis(np.asarray(hi.vertex_normals),1);ar=cKDTree(hv)
def prendre(p,a):
    d,i=ar.query(p,k=4);w=1/(d+1e-5);w/=w.sum(1,keepdims=True);return (a[i]*(w[...,None] if a.ndim>1 else w)).sum(1)
def pieces(n):
    s=pymeshlab.MeshSet();s.add_mesh(pymeshlab.Mesh(hv,hf));s.meshing_decimation_quadric_edge_collapse(targetfacenum=n,preserveboundary=True,boundaryweight=3,preservenormal=True,qualitythr=.4);m=s.current_mesh();v,f=m.vertex_matrix(),m.face_matrix()
    R=[]
    ta=lambda v:np.abs(v[:,0])-(.195+np.maximum(0,1.28-v[:,1])*1.+(v[:,1]-1.37)*.12);zz=lambda v:v[:,2]-.018
    for nom,k in(('torse',-1),('manche',1)):
        V,F=couper(v,f,k*ta(v))
        for s2 in(1,-1):
            W,G=couper(V,F,s2*zz(V))
            for c in trimesh.Trimesh(W,G,process=False).split(only_watertight=False):
                if len(c.faces)<8:continue
                R.append((nom,s2,np.asarray(c.vertices),np.asarray(c.faces)))
    return R
c2=lambda a,b:a[...,0]*b[...,1]-a[...,1]*b[...,0]
ATL=1.3;T=1024
def deplier(R):
    out=[];x=.01;xm=.01
    for nom,s2,v,f in R:
        ax=np.array([0,1,0.]) if nom=='torse' else -u*[np.sign(v[:,0].mean()),1,1]
        t=v@ax;cen=np.abs(v[:,0]) if nom=='torse' else np.abs(v[:,2]-v[:,2].mean())
        a=np.argmin(t+cen*3);b=np.argmax(t-cen*3);q=igl.lscm(v,f,np.array([a,b]),np.array([[0,0],[0,np.linalg.norm(v[a]-v[b])]],float));q=q[1] if isinstance(q,tuple) and np.ndim(q[0])==0 else (q[0] if isinstance(q,tuple) else q)
        # échelle vraie (mètres), centre et sens
        aire=lambda p:np.abs(c2(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])).sum()/2
        A3=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1).sum()/2;q=q*np.sqrt(A3/aire(q))
        sg=(c2(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]])).sum()
        if sg<0:q=q*[-1,1]
        mn,mx=q.min(0),q.max(0)
        if nom=='torse':q=q-[mn[0]-x,mn[1]-.01];x+=mx[0]-mn[0]+.02
        else:q=q-[mn[0]-xm,mn[1]-.8];xm+=mx[0]-mn[0]+.02
        print(nom,s2,len(f),(mx-mn).round(3),q.max(0).round(3));out.append((nom,s2,v,f,q))
    return out
def emballer(P):
    V=[];F=[];U=[];n=0
    for nom,s2,v,f,q in P:V.append(v);F.append(f+n);U.append(q/ATL);n+=len(v)
    V,F,U=np.vstack(V),np.vstack(F),np.vstack(U);N=prendre(V,hn);N/=np.linalg.norm(N,axis=1,keepdims=True)
    # épaisseur : un petit retour vers l'intérieur à chaque ouverture (pas aux coutures)
    dd=np.minimum(np.minimum(prendre(V,dc),prendre(V,db)),prendre(V,dm));e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);k=np.sort(e,1);_,i,c=np.unique(k,axis=0,return_index=True,return_counts=True);b=e[i[c==1]];b=b[(dd[b]<.0035).all(1)]
    s=np.unique(b);r=np.zeros(len(V),int);nv=len(V);r[s]=np.arange(len(s))*2+nv
    bord=np.repeat(V[s],2,0);bn=np.repeat(N[s],2,0);bord[1::2]-=N[s]*.0032;V2=np.vstack([V,bord]);U2=np.vstack([U,np.repeat(U[s],2,0)]);N2=np.vstack([N,np.repeat(N[s],2,0)]);N2[nv+1::2]*=-.2;N2[nv+1::2]+=N[s]*.0
    F2=np.vstack([F,np.c_[b[:,1],b[:,0],r[b[:,0]]+1],np.c_[b[:,1],r[b[:,0]]+1,r[b[:,1]]+1]]);N2/=np.linalg.norm(N2,axis=1,keepdims=True)
    k=np.unique(F2);q=-np.ones(len(V2),int);q[k]=np.arange(len(k));return V2[k],q[F2],U2[k],N2[k]
def peindre(P):
    K=2;S=T*K;at=np.zeros((S,S,6),np.float32);m=np.zeros((S,S),bool)
    for nom,s2,v,f,q in P:
        a=np.c_[prendre(v,dc),prendre(v,db),prendre(v,dm),prendre(v,creux),np.abs(v[:,2]-.018),np.abs(np.abs(v[:,0])-(.195+np.maximum(0,1.28-v[:,1])+(v[:,1]-1.37)*.12))];p=q/ATL*S
        for t in f:
            A_,B_,C_=p[t];x0,y0=np.floor(p[t].min(0)).astype(int)-1;x1,y1=np.ceil(p[t].max(0)).astype(int)+1;X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));de=(B_[1]-C_[1])*(A_[0]-C_[0])+(C_[0]-B_[0])*(A_[1]-C_[1])
            if abs(de)<1e-9:continue
            l0=((B_[1]-C_[1])*(X+.5-C_[0])+(C_[0]-B_[0])*(Y+.5-C_[1]))/de;l1=((C_[1]-A_[1])*(X+.5-C_[0])+(A_[0]-C_[0])*(Y+.5-C_[1]))/de;l2=1-l0-l1;o=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)&(X>=0)&(Y>=0)&(X<S)&(Y<S)
            at[Y[o],X[o]]=l0[o][:,None]*a[t[0]]+l1[o][:,None]*a[t[1]]+l2[o][:,None]*a[t[2]];m[Y[o],X[o]]=1
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);at=at[i[0],i[1]];c,b,ma,cr,z,ar_=np.moveaxis(at,2,0)
    rng=np.random.default_rng(2);L=np.full((S,S),236.,np.float32);yy,xx=np.mgrid[:S,:S];L+=nd.gaussian_filter(rng.normal(0,1,(S,S)),(3,.6))*9+nd.gaussian_filter(rng.normal(0,1,(S,S)),(.6,3))*6+nd.gaussian_filter(rng.normal(0,1,(S,S)),40)*90
    L-=np.clip(cr,0,1)*26;L+=np.clip(-cr,0,1)*7
    trait=lambda d,p,w,f:np.exp(-((d-p)/w)**2)*f
    cot=c<.021;L=np.where(cot,L-8+np.sin(xx*ATL/S*2*np.pi/.0026)*7,L);L-=trait(c,.0215,.0011,46)
    pt=(np.sin((xx+yy)*ATL/S*2*np.pi/.0048)>-.35)
    for d,p in((b,.019),(b,.0225),(ma,.019),(ma,.0225),(c,.0255)):L-=trait(d,p,.0006,40)*pt;L+=trait(d,p-.0011,.0008,6)
    L-=trait(ar_,0,.0011,34)*(c>.03);L-=trait(z,0,.0009,22)*(c>.022)
    L=np.clip(L,0,255).astype(np.uint8);im=Image.fromarray(L).resize((T,T),Image.LANCZOS).convert('RGB');return im
P=deplier(pieces(int(sys.argv[3]) if len(sys.argv)>3 else 8000));im=peindre(P);im.save('tissu.png')
R=pieces(1900);L=[]   # version légère : mêmes coordonnées de texture, prises sur la version fine
for nom,s2,v,f in R:
    c=[p for p in P if p[0]==nom and p[1]==s2 and np.sign(p[2][:,0].mean())==np.sign(v[:,0].mean())] if nom=='manche' else [p for p in P if p[0]==nom and p[1]==s2];c=c[0];_,_,cv,cf,cq=c
    tm=trimesh.Trimesh(cv,cf,process=False);pt,_,ti=trimesh.proximity.closest_point(tm,v);ba=trimesh.triangles.points_to_barycentric(tm.triangles[ti],pt);L.append((nom,s2,v,f,(cq[cf[ti]]*ba[...,None]).sum(1)))
import io;b=io.BytesIO();im.save(b,'JPEG',quality=88);im2=Image.open(b)
mat=trimesh.visual.material.PBRMaterial(name='tissu',baseColorTexture=im2,roughnessFactor=.92,metallicFactor=0,doubleSided=True);sc=trimesh.Scene()
for n,Q in(('fin',P),('leger',L)):
    V,F,U,N=emballer(Q);m=trimesh.Trimesh(V,F,vertex_normals=N,process=False,visual=trimesh.visual.TextureVisuals(uv=np.c_[U[:,0],1-U[:,1]],material=mat));sc.add_geometry(m,geom_name=n,node_name=n);print(n,len(V),len(F))
open(sys.argv[2],'wb').write(sc.export(file_type='glb',include_normals=True))
