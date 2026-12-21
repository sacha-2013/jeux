import numpy as np,ctypes,trimesh,os,pymeshlab,sys
from scipy import ndimage as nd
from scipy.spatial import ConvexHull
from skimage.measure import marching_cubes
from skimage.draw import polygon
from corps_sdf import sdf
h=.004;o=np.array([-.46,.78,-.2]);d=(231,212,116)
if not os.path.exists('sdf_h.npy'): np.save('sdf_h.npy',sdf('homme.obj',o,h,d)[0])
S=np.load('sdf_h.npy');X,Y,Z=[o[i]+h*np.arange(d[i]) for i in range(3)];gx,gy,gz=np.meshgrid(X,Y,Z,indexing='ij')
A=np.array([.17,1.405,.016]);B=np.array([.36,1.222,.044]);LB=np.linalg.norm(B-A);u=(B-A)/LB
def bras(s):
    p=np.stack([gx*s,gy,gz],-1)-A;t=p@u;return t,np.linalg.norm(p-t[...,None]*u,axis=-1)
M=np.zeros(d,bool);t1,r1=bras(1);t2,r2=bras(-1);t=np.maximum(t1,t2);r=np.where(t1>t2,r1,r2)
torse=(S<0)&~((t>.02)&(r<.085)&(gy<1.40)) 
cum=np.zeros((d[0],d[2]),bool)
for j in range(d[1]-1,-1,-1):
    y=Y[j];s=torse[:,j,:]&(np.abs(X)[:,None]<.24)
    if y>1.52: M[:,j]=s;continue
    p=np.argwhere(s)
    if len(p)<10:continue
    if y<1.5:
        H=p[ConvexHull(p).vertices];q=np.zeros_like(s);q[polygon(H[:,0],H[:,1],s.shape)]=1;s=q
    if y<1.30:
        cum|=s if y>1.12 else nd.binary_dilation(s,iterations=1);s=cum.copy()
    M[:,j]=s
M|=(t>-.03)&(t<LB*.95)&(r<.056+.008*np.clip(t/LB,0,1))
M|=(S<0)&(t<LB*.95)
D=np.where(M,-nd.distance_transform_edt(M)+.5,nd.distance_transform_edt(~M)-.5)*h
D=nd.gaussian_filter(D,3.2)
v,f,_,_=marching_cubes(D,.013);v=v*h+o
m=trimesh.Trimesh(v,f[:,::-1],process=False)
if m.volume<0:m.invert()
def remesh(v,f,L,it=8):
    s=pymeshlab.MeshSet();s.add_mesh(pymeshlab.Mesh(v,f));s.meshing_isotropic_explicit_remeshing(targetlen=pymeshlab.PureValue(L),iterations=it);q=s.current_mesh();return q.vertex_matrix(),q.face_matrix()
def couper(v,f,g): # garde g>0, bord net
    g=np.where(np.abs(g)<2e-5,2e-5,g);V=[*v];E={};R=[]
    def pt(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:
            s=g[a]/(g[a]-g[b]);E[k]=len(V);V.append(v[a]+(v[b]-v[a])*s)
        return E[k]
    for t in f:
        p=[g[i]>0 for i in t];n=sum(p)
        if n==3:R.append(t)
        elif n==1:
            i=p.index(True);a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];R.append((a,pt(a,b),pt(a,c)))
        elif n==2:
            i=p.index(False);a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];x,y=pt(a,b),pt(a,c);R+=[(x,b,c),(x,c,y)]
    V=np.array(V);R=np.array(R);k=np.unique(R);q=-np.ones(len(V),int);q[k]=np.arange(len(k));return V[k],q[R]
def bords(v,f,n): # lisse les ouvertures le long du bord
    from collections import Counter
    e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u_,c_=np.unique(e,axis=0,return_counts=True);b=u_[c_==1];N={}
    for i,j in b:N.setdefault(i,[]).append(j);N.setdefault(j,[]).append(i)
    k=np.array([i for i in N if len(N[i])==2]);g=np.array([N[i] for i in k]);v=v.copy()
    for s_ in range(n*2):
        w=.5 if s_%2==0 else -.52;v[k]+=w*((v[g[:,0]]+v[g[:,1]])/2-v[k])
    return v
# encolure : cylindre penche autour du cou
C0=np.array([0,1.50,.026]);ax=np.array([0,1,.18]);ax/=np.linalg.norm(ax)
def col(v):
    p=v-C0;y=p@ax;return np.hypot(p[:,0]/.078,(p-y[:,None]*ax)[:,2]/.070)-1
def manche(v):
    q=np.abs(v[:,0:1])*[1,0,0]+v*[0,1,1];p=q-A;t=p@u;r=np.linalg.norm(p-t[:,None]*u,axis=1);return np.where((r<.13)&(v[:,1]>1.12),LB*.66-t,1.)
v,f=m.vertices,m.faces
v,f=couper(v,f,np.where(v[:,1]>1.40,col(v),1.)); v,f=couper(v,f,manche(v)); v,f=couper(v,f,v[:,1]-.945)
m=trimesh.Trimesh(v,f);m=max(m.split(only_watertight=False),key=lambda q:q.area)
v,f=remesh(m.vertices,m.faces,.0085);v=bords(v,f,30);m=trimesh.Trimesh(v,f,process=False);m.merge_vertices();print('tissu',m.vertices.shape,m.faces.shape)
v=m.vertices.astype(np.float32).copy();f=m.faces
e=m.edges_unique.astype(np.int32);L=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
# un peu de tissu en trop en longueur (plis), l'encolure reste tendue
mid=(v[e[:,0]]+v[e[:,1]])/2;dire=np.abs(v[e[:,0]]-v[e[:,1]])/L[:,None];cd=np.abs(col(mid));pc=np.clip((cd-.25)/.5,0,1);pc[mid[:,1]<1.40]=1
L=L*(1+pc*.02*dire[:,1]+pc*.012);L=np.where(cd<.22,L*np.where(mid[:,1]>1.4,.985,1),L)
ad=m.face_adjacency_unshared.astype(np.int32);La=np.linalg.norm(v[ad[:,0]]-v[ad[:,1]],axis=1)
rng=np.random.default_rng(3);E_=np.vstack([e,ad]).astype(np.int32);L_=np.r_[L,La].astype(np.float32);K=np.r_[np.full(len(e),.9),np.full(len(ad),.045)].astype(np.float32);p=rng.permutation(len(E_));E_=E_[p].copy();L_=L_[p].copy();K=K[p].copy()
c=ctypes.CDLL('./sim.so');P=lambda a:a.ctypes.data_as(ctypes.c_void_p);dd=np.array(d,np.int32);oo=o.astype(np.float32);S2=nd.gaussian_filter(S,.8).astype(np.float32).copy()
v=np.ascontiguousarray(v);c.sim(len(v),P(v),len(E_),P(E_),P(L_),P(K),P(S2),P(dd),P(oo),ctypes.c_float(h),ctypes.c_float(.007),int(sys.argv[1]) if len(sys.argv)>1 else 900,12,ctypes.c_float(.006),ctypes.c_float(.35),ctypes.c_float(.985))
m=trimesh.Trimesh(v,f,process=False);trimesh.smoothing.filter_taubin(m,iterations=4);m.vertices=bords(np.asarray(m.vertices),f,12);m.export('sim.ply');np.save('repos.npy',np.asarray(trimesh.Trimesh(m.vertices,f,process=False).vertices));print(m.bounds)
m.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=[225,225,222,255],doubleSided=True,roughnessFactor=.9,metallicFactor=0));_=m.vertex_normals;open('ts.glb','wb').write(m.export(file_type='glb',include_normals=True))
