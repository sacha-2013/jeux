# LES HABITS DE RUE (ceux du jeu Assassin, refaits en mieux) : cagoules, bonnet, casquette, sweats à capuche, survêtement, doudoune, jogging, baskets, rangers, gants.
# Méthode : la distance au corps (corps_sdf.py), un volume un peu plus grand pour chaque habit, découpé au bon endroit, puis allégé, déplié et peint.
# python3 vet_rue.py DOSSIER_SORTIE [noms…]     (il faut homme.obj = mannequin_homme.obj à côté)
import sys,os,io,numpy as np,trimesh,pymeshlab
from scipy import ndimage as nd
from skimage import measure
from PIL import Image
from corps_sdf import sdf
OUT=sys.argv[1].rstrip('/')+'/'; QUI=sys.argv[2:]
s_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class Champ:
    def __init__(s,nom,o,fin,h):
        s.o=np.array(o,float);s.h=h;d=tuple(int(round((fin[i]-o[i])/h))+1 for i in range(3));f=f'c_{nom}.npy'
        if not os.path.exists(f):np.save(f,sdf('homme.obj',s.o,h,d)[0])
        s.S=np.load(f);s.X,s.Y,s.Z=np.meshgrid(*[s.o[i]+h*np.arange(d[i]) for i in range(3)],indexing='ij')
    def flou(s,m,A=None):return nd.gaussian_filter(s.S if A is None else A,m/s.h).astype('f4')
    def surface(s,F,niveau=0):
        v,f,_,_=measure.marching_cubes(F,niveau);v=v*s.h+s.o;return v,f
def couper(v,f,g): # garde g>0, bord net
    g=np.where(np.abs(g)<2e-5,2e-5,g);V=[*v];E={};R=[]
    def pt(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:s=g[a]/(g[a]-g[b]);E[k]=len(V);V.append(v[a]+(v[b]-v[a])*s)
        return E[k]
    pos=g>0;n=pos[f].sum(1);R=[f[n==3]];Q=[]
    for t in f[(n==1)|(n==2)]:
        p=pos[t]
        if p.sum()==1:i=int(np.argmax(p));a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];Q.append((a,pt(a,b),pt(a,c)))
        else:i=int(np.argmin(p));a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];x,y=pt(a,b),pt(a,c);Q+=[(x,b,c),(x,c,y)]
    if Q:R.append(np.array(Q))
    return nettoyer(np.array(V),np.vstack(R))
def nettoyer(v,f):k=np.unique(f);q=-np.ones(len(v),int);q[k]=np.arange(len(k));return v[k],q[f]
def plus_gros(v,f,nb=1):
    c=trimesh.Trimesh(v,f,process=False).split(only_watertight=False);c=sorted(c,key=lambda m:-m.area)[:nb];V=[];F=[];n=0
    for m in c:V.append(m.vertices);F.append(m.faces+n);n+=len(m.vertices)
    return np.vstack(V),np.vstack(F)
def dehors(v,f): # normales vers l'extérieur du corps
    t=trimesh.Trimesh(v,f,process=False);return v,f
def alleger(v,f,n):
    if len(f)<=n:return v,f
    s=pymeshlab.MeshSet();s.add_mesh(pymeshlab.Mesh(v,f));s.meshing_decimation_quadric_edge_collapse(targetfacenum=n,preserveboundary=True,boundaryweight=3,preservenormal=True,qualitythr=.5,qualityweight=False);m=s.current_mesh();return m.vertex_matrix(),m.face_matrix()
def bords(f):
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);k=np.sort(e,1);_,i,c=np.unique(k,axis=0,return_index=True,return_counts=True);return e[i[c==1]]
def lisser_bord(v,f,n=8):
    b=bords(f);V=v.copy()
    for _ in range(n):
        A=np.zeros_like(V);c=np.zeros(len(V))
        for i,j in((0,1),(1,0)):np.add.at(A,b[:,i],V[b[:,j]]);np.add.at(c,b[:,i],1)
        k=c==2;V[k]=V[k]*.5+A[k]/2*.5
    return V
def normales(v,f):return np.array(trimesh.Trimesh(v,f,process=False).vertex_normals)
def ourler(v,f,uv,ep=.0035,prof=.0): # épaisseur : un petit retour vers l'intérieur à chaque ouverture
    b=bords(f);N=normales(v,f);s=np.unique(b);r=np.zeros(len(v),int);r[s]=np.arange(len(s))+len(v);V=np.vstack([v,v[s]-N[s]*ep]);U=np.vstack([uv,uv[s]]);F=np.vstack([f,np.c_[b[:,1],b[:,0],r[b[:,0]]],np.c_[b[:,1],r[b[:,0]],r[b[:,1]]]]);return V,F,U
T=1024
def emballer(v,f,carte): # carte(centre des triangles, points) → liste (numéro de carte, u, v en mètres) ; les coutures dédoublent les points
    c=v[f].mean(1);ch=carte['choix'](c);P=v[f];uv=np.zeros((len(f),3,2))
    for k in np.unique(ch):
        q=ch==k;uv[q]=carte['uv'](k,P[q],c[q])
    # rangement dans l'image
    x=.004;h=0;y=.004;W=0;L=1.4 if 'large' not in carte else carte['large'];ligne=0;pos={}
    for k in np.unique(ch):
        q=ch==k;mn=uv[q].reshape(-1,2).min(0);mx=uv[q].reshape(-1,2).max(0);w,hh=mx-mn
        if x+w>L-.004 and x>.01:x=.004;y+=ligne+.008;ligne=0
        uv[q]+=np.array([x,y])-mn;x+=w+.008;ligne=max(ligne,hh);W=max(W,x);h=max(h,y+hh)
    at=max(W,h)+.004;uv/=at
    cle=np.round(np.c_[np.repeat(ch,3),f.reshape(-1),uv.reshape(-1,2)*1e5]).astype(np.int64);_,i,inv=np.unique(cle,axis=0,return_index=True,return_inverse=True);return v[f.reshape(-1)[i]],inv.reshape(-1,3),uv.reshape(-1,2)[i],at,f.reshape(-1)[i]
def peindre(v,f,uv,fn,S=T*2): # fn(points 3D, normales, u, v) → gris 0-255, et un calque de couleur RGBA (ou rien)
    N=normales(v,f);A=np.zeros((S,S,6),'f4');m=np.zeros((S,S),bool);p=uv*S
    for t in f:
        a,b,c=p[t];x0,y0=np.maximum(np.floor(p[t].min(0)).astype(int)-1,0);x1,y1=np.minimum(np.ceil(p[t].max(0)).astype(int)+2,S);X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));de=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(de)<1e-9:continue
        l0=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/de;l1=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/de;l2=1-l0-l1;o=(l0>=-.03)&(l1>=-.03)&(l2>=-.03)
        for q,B in((0,v),(3,N)):A[Y[o],X[o],q:q+3]=l0[o][:,None]*B[t[0]]+l1[o][:,None]*B[t[1]]+l2[o][:,None]*B[t[2]]
        m[Y[o],X[o]]=1
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);A=A[i[0],i[1]];yy,xx=np.mgrid[:S,:S];g,cal=fn(A[...,:3],A[...,3:],xx,yy)
    rng=np.random.default_rng(3);g=g+nd.gaussian_filter(rng.normal(0,1,(S,S)),(2.4,.6))*7+nd.gaussian_filter(rng.normal(0,1,(S,S)),(.6,2.4))*5
    red=lambda a,mode:Image.fromarray(np.clip(a,0,255).astype('u1'),mode).resize((T,T),Image.LANCZOS);return red(g,'L').convert('RGB'),(red(cal,'RGBA') if cal is not None else None)
def creux(d,w,f):return np.exp(-(d/w)**2)*f
class Habit:
    def __init__(s,nom):s.nom=nom;s.sc=trimesh.Scene();s.calque=None
    def piece(s,v,f,carte,fn=None,fin=8000,leger=1800,couleur=None,rug=.9,ep=.0035,nom='tissu',ourlet=True,metal=0):
        v=lisser_bord(v,f)
        img=None
        for lv,n in(('fin',fin),('leger',leger)):
            a,b=alleger(v,f,n);a,b,uv,at,src=emballer(a,b,carte) if lv=='fin' or carte.get('at') is None else emballer(a,b,carte)
            if lv=='fin':
                if fn is not None and couleur is None:
                    img,cal=peindre(a,b,uv,fn);
                    if cal is not None:s.calque=cal
                    ref=(a,b,uv)
            elif img is not None: # version légère : les mêmes coordonnées d'image, prises sur la version fine
                a,b=alleger(v,f,n);R=ref;tm=trimesh.Trimesh(R[0],R[1],process=False);ch=carte['choix'];cf=ch(R[0][R[1]].mean(1));cl=ch(a[b].mean(1));VV=[];FF=[];UU=[];k0=0
                for k in np.unique(cl):
                    q=np.where(cl==k)[0];g=np.where(cf==k)[0];sous=trimesh.Trimesh(R[0],R[1][g],process=False);P=a[b[q]].reshape(-1,3);C=np.repeat(a[b[q]].mean(1),3,0);p,_,ti=trimesh.proximity.closest_point(sous,P*.98+C*.02);ba=trimesh.triangles.points_to_barycentric(sous.triangles[ti],p);U=(R[2][R[1][g][ti]]*ba[...,None]).sum(1).reshape(-1,3,2)
                    dU=np.abs(U-U.mean(1,keepdims=True)).max((1,2));med=np.median(dU)
                    VV.append(P);UU.append(U.reshape(-1,2));FF.append(np.arange(len(P)).reshape(-1,3)+k0);k0+=len(P)
                VV,FF,UU=np.vstack(VV),np.vstack(FF),np.vstack(UU);cle=np.round(np.c_[VV*2e4,UU*400]).astype(np.int64);_,i,inv=np.unique(cle,axis=0,return_index=True,return_inverse=True);a,b,uv=VV[i],inv.reshape(-1,3),UU[i]
            sd=np.round(a*2e4).astype(np.int64);_,i,inv=np.unique(sd,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);fs=inv[b];ok=(fs[:,0]!=fs[:,1])&(fs[:,1]!=fs[:,2])&(fs[:,0]!=fs[:,2]);b=b[ok];fs=fs[ok]
            Ns=normales(a[i],fs)
            if ourlet:
                bo=bords(fs);inb=set(map(tuple,np.sort(bo,1)));e=np.vstack([b[:,[0,1]],b[:,[1,2]],b[:,[2,0]]]);es=np.sort(inv[e],1);k=np.array([tuple(x) in inb for x in es]);e=e[k];ss=np.unique(e);r=np.zeros(len(a),int);r[ss]=np.arange(len(ss))+len(a);nN=Ns[inv];b=np.vstack([b,np.c_[e[:,1],e[:,0],r[e[:,0]]],np.c_[e[:,1],r[e[:,0]],r[e[:,1]]]]);a2=np.vstack([a,a[ss]-nN[ss]*ep]);NN=np.vstack([nN,nN[ss]*.3-(a[ss]*0)]);uv=np.vstack([uv,uv[ss]]);a=a2;NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9
            else:NN=Ns[inv]
            if img is not None:q=io.BytesIO();img.save(q,'JPEG',quality=86);mt=dict(baseColorTexture=Image.open(q))
            else:c=couleur or '#ffffff';mt=dict(baseColorFactor=[int(c[i:i+2],16) for i in(1,3,5)]+[255])
            mat=trimesh.visual.material.PBRMaterial(name=('fixe_' if couleur else '')+nom,roughnessFactor=rug,metallicFactor=metal,doubleSided=True,**mt);n_=('leger_' if lv=='leger' else 'fin_')+nom;s.sc.add_geometry(trimesh.Trimesh(a,b,vertex_normals=NN,process=False,visual=trimesh.visual.TextureVisuals(uv=np.c_[uv[:,0],1-uv[:,1]],material=mat)),geom_name=n_,node_name=n_);print('  ',s.nom,n_,len(a),len(b))
    def ecrire(s):
        open(OUT+f'vet_{s.nom}.glb','wb').write(s.sc.export(file_type='glb',include_normals=True))
        if s.calque:s.calque.save(OUT+f'vet_{s.nom}_d.webp',quality=86)
        print(s.nom,os.path.getsize(OUT+f'vet_{s.nom}.glb')//1024,'Ko')
# --- cartes de dépliage
def tour(cx,cz,R,dos=0): # autour d'un axe vertical, couture derrière
    def uv(k,P,c):
        a=np.arctan2(P[...,0]-cx,P[...,2]-cz);m=np.arctan2(c[:,0]-cx,c[:,2]-cz)[:,None];a=m+(a-m+np.pi)%(2*np.pi)-np.pi;r=np.hypot(P[...,0]-cx,P[...,2]-cz);return np.stack([a*R,-(P[...,1]+np.maximum(0,R-r)*.8)],-1)
    return dict(choix=lambda c:np.zeros(len(c),int),uv=uv)
EP=np.array([.188,1.423,.02]);CO=np.array([.359,1.229,.021]);MA=np.array([.492,1.102,.208]);u1=(CO-EP)/np.linalg.norm(CO-EP);u2=(MA-CO)/np.linalg.norm(MA-CO);L1=np.linalg.norm(CO-EP);L2=np.linalg.norm(MA-CO)
def bras(P): # position le long du bras (m depuis l'épaule), angle autour, distance à l'os
    x=P*1.;x[...,0]=np.abs(x[...,0]);t1=(x-EP)@u1;t2=(x-CO)@u2;haut=(((x-CO)@(u1+u2))<0);t=np.where(haut,t1,L1+t2);q=np.where(haut[...,None],x-EP-u1*t1[...,None],x-CO-u2*t2[...,None]);e=np.array([0,0,1.]);ea=np.where(haut[...,None],e-u1*u1[2],e-u2*u2[2]);ea=ea/np.linalg.norm(ea,axis=-1,keepdims=True);eb=np.where(haut[...,None],np.cross(u1,e/1.)[None]*np.ones_like(q),np.cross(u2,ea));eb=eb/np.linalg.norm(eb,axis=-1,keepdims=True);return t,np.arctan2((q*eb).sum(-1),(q*ea).sum(-1)),np.linalg.norm(q,axis=-1)
def manche_(P):return np.abs(P[...,0])-(.195+np.maximum(0,1.28-P[...,1])*1.+(P[...,1]-1.37)*.12)
def uv_haut(k,P,c):
    if k==0:return tour(0,.0,.155)['uv'](0,P,c)
    t,a,_=bras(P);_,m,_=bras(c);m=m[:,None];a=m+(a-m+np.pi)%(2*np.pi)-np.pi;return np.stack([a*.055*(1 if k==1 else -1),t],-1)
HAUT=dict(choix=lambda c:np.where(manche_(c)>0,np.where(c[:,0]>0,1,2),0),uv=uv_haut)
gris=lambda A:np.full(A.shape[:2],225.,'f4')
pointille=lambda x,y,p=.7:(np.sin((x+y)*p)>-.3)
def cotes(x,p):return np.sin(x*2*np.pi/p)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vet_rue_modeles.py')).read())
for n,fn in MODELES.items():
    if not QUI or n in QUI:print(n);h=Habit(n);fn(h);h.ecrire()
