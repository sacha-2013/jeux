# Le pantalon : une grille droite (bassin, puis deux jambes), un vrai patron à 4 panneaux, une simulation de tissu pour les plis. python3 vet_pantalon.py sortie.glb
import json,sys,os,io,ctypes,numpy as np,trimesh
from scipy.spatial import ConvexHull
from scipy import ndimage as nd
from PIL import Image,ImageDraw,ImageFilter
from corps_sdf import sdf
m=trimesh.load('homme.obj',process=False,force='mesh');m.merge_vertices();V=m.vertices;E=m.edges_unique
def coupe(y):
    a,b=V[E[:,0]],V[E[:,1]];k=(a[:,1]-y)*(b[:,1]-y)<0;a,b=a[k],b[k];t=((y-a[:,1])/(b[:,1]-a[:,1]))[:,None];p=(a+(b-a)*t)[:,[0,2]];return p[np.abs(p[:,0])<.30]
def jambe(y): p=coupe(y);p=p[(p[:,0]>-.002)&(p[:,0]<.26)];return p
def rayon(p,c,ph): # distance du bord de l'enveloppe convexe dans chaque direction
    h=p[ConvexHull(p).vertices]-c;q=np.roll(h,-1,0);R=[]
    for t in ph:
        d=np.array([np.sin(t),np.cos(t)]);e=q-h;den=d[0]*e[:,1]-d[1]*e[:,0];s=(h[:,0]*e[:,1]-h[:,1]*e[:,0])/np.where(np.abs(den)<1e-9,1e9,den);u=(h[:,0]*d[1]-h[:,1]*d[0])/np.where(np.abs(den)<1e-9,1e9,den);k=(s>0)&(u>=-1e-3)&(u<=1.001);R.append(s[k].max() if k.any() else .01)
    return np.array(R)
# hauteur de l'entrejambe
ye=min(y for y in np.arange(.70,.95,.002) if (np.abs(coupe(y)[:,0])<.004).any());print('entrejambe',ye)
CE,BAS=float(1.045),.022;YC=ye-.012;PAS=.0125
NO,NI=48,16;hautR=np.linspace(CE,YC,int(round((CE-YC)/PAS))+1);basR=np.linspace(YC,BAS,int(round((YC-BAS)/PAS))+1)[1:]
def reg(P,n): # points régulièrement espacés
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,d[-1],n);return np.stack([np.interp(t,d,P[:,i]) for i in range(P.shape[1])],1)
# bassin : demi-anneau, du milieu devant au milieu derrière par le côté
T=np.linspace(0,np.pi,181);Rb=[]
zc=.01
# la taille monte derrière (comme un vrai pantalon) : elle couvre les fesses, même accroupi ou assis
MONTE=.040;mt=lambda y:MONTE*np.clip((y-YC)/(CE-YC),0,1)[...,None]*(lambda u:u*u*(3-2*u))(T/np.pi)
yy=np.arange(YC-.004,CE+MONTE+.008,.004);Rt=[]
for y in yy: p=coupe(y);p=p[np.abs(p[:,0])<.235];p=np.vstack([p,p*[-1,1]]);Rt.append(rayon(p,np.array([0,zc]),T))
Rt=np.array(Rt);Yh=hautR[:,None]+mt(hautR);Rb=np.stack([np.interp(Yh[:,k],yy,Rt[:,k]) for k in range(len(T))],1)
Rb=nd.gaussian_filter(Rb,(1.2,3),mode='nearest');Rb=Rb+np.interp(hautR,[YC,.95,1.02,CE],[.012,.010,.008,.006])[:,None]
H=[reg(np.c_[r*np.sin(T),y,zc+r*np.cos(T)],NO+1) for r,y in zip(Rb,Yh)]
# anneau de jambe à l'entrejambe : le demi-anneau + la couture du milieu
A0=H[-1];zf,zb=A0[0,2],A0[-1,2];cr=np.c_[np.zeros(NI+1),YC-.006*np.sin(np.linspace(0,np.pi,NI+1)),np.linspace(zb,zf,NI+1)][1:-1];an0=np.vstack([A0,cr])  # NO+1+NI-1 points
n=len(an0)
# axes des jambes
C_=[];
for y in np.r_[YC,basR]:
    p=jambe(max(y,.10));h=p[ConvexHull(p).vertices];C_.append([(h[:,0].min()+h[:,0].max())/2,(h[:,1].min()+h[:,1].max())/2])
C_=nd.gaussian_filter1d(np.array(C_),4,axis=0,mode='nearest');c0=C_[0]
ph=np.unwrap(np.arctan2(an0[:,0]-c0[0],an0[:,2]-c0[1]));cible=np.linspace(ph[0],ph[0]+2*np.pi*np.sign(ph[-1]-ph[0]),n+1)[:-1]
Rj=[];Rd=nd.gaussian_filter1d
for i,y in enumerate(basR):
    f=min(1,(i+1)/14);f=f*f*(3-2*f);p=ph*(1-f)+cible*f;p=np.array(p);r=rayon(jambe(max(y,.10)),C_[i+1],p) if y>.1 else r
    droit=np.interp(y,[.03,.45,.62,YC],[.0605,.0625,.071,.0])   # jean normal : il suit la jambe, avec un peu d'aisance
    Rj.append((p,np.maximum(r+.0105,droit)))
Ph=np.array([p for p,_ in Rj]);Rr=nd.gaussian_filter(np.array([r for _,r in Rj]),(2.2,1.5),mode=('nearest','wrap'))
r0=np.hypot(an0[:,0]-c0[0],an0[:,2]-c0[1]);k=np.clip(np.arange(len(basR))/9,0,1)[:,None];Rr=Rr*k+(r0*(1-np.arange(len(basR))[:,None]/9)+Rr*(np.arange(len(basR))[:,None]/9))*(1-k)
L=[an0]
for i,y in enumerate(basR):
    q=np.c_[C_[i+1,0]+Rr[i]*np.sin(Ph[i]),np.full(n,y),C_[i+1,1]+Rr[i]*np.cos(Ph[i])];q[:,0]=np.maximum(q[:,0],.004+.0012*min(i,8));L.append(q)
# --- maillage soudé : côté gauche (x>0) puis miroir
P=[];nh=len(H);nl=len(L);idx={}
def pt(cle,p):
    if cle not in idx:idx[cle]=len(P);P.append(p)
    return idx[cle]
def gh(s,i,j): return pt(('h',i,j,0 if j in(0,NO) else s),H[i][j]*[s,1,1]*([0,1,1] if j in(0,NO) else 1))
def gl(s,i,j):
    j%=n
    if i==0:
        if j<=NO:return gh(s,nh-1,j)
        return pt(('c',j),L[0][j]*[0,1,1])
    return pt((s,i,j),L[i][j]*[s,1,1])
F=[];Q=[]   # Q : quads avec leur panneau (côté, avant/arrière, ligne, colonne)
MI=NO//2
def quad(s,a,b,c,d,info):F.extend([(a,b,c),(a,c,d)] if s>0 else [(a,c,b),(a,d,c)]);Q.append(info)
for s in(1,-1):
    for i in range(nh-1):
        for j in range(NO):quad(s,gh(s,i,j),gh(s,i+1,j),gh(s,i+1,j+1),gh(s,i,j+1),(s,'h',i,j))
    for i in range(nl-1):
        for j in range(n):quad(s,gl(s,i,j),gl(s,i+1,j),gl(s,i+1,j+1),gl(s,i,j+1),(s,'l',i,j))
P=np.array(P);F=np.array(F);t=trimesh.Trimesh(P,F,process=False);print(P.shape,F.shape,'sens',(t.face_normals*(t.triangles_center-[0,.8,0])).sum(1).mean())
# --- simulation : un peu de tissu en trop en longueur
h=.005;o=np.array([-.42,-.03,-.2]);d=(168,226,92)
if not os.path.exists('sdf_p.npy'):np.save('sdf_p.npy',sdf('homme.obj',o,h,d)[0])
S=nd.gaussian_filter(np.load('sdf_p.npy'),.8).astype(np.float32).copy()
e=t.edges_unique.astype(np.int32);l0=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1);mid=(P[e[:,0]]+P[e[:,1]])/2;dy=np.abs(P[e[:,0],1]-P[e[:,1],1])/l0
l0=l0*(1+dy*np.interp(mid[:,1],[0,.2,.42,.6,.85],[.045,.05,.035,.03,.0]));ad=t.face_adjacency_unshared.astype(np.int32);la=np.linalg.norm(P[ad[:,0]]-P[ad[:,1]],axis=1)
E_=np.vstack([e,ad]);L_=np.r_[l0,la].astype(np.float32);K=np.r_[np.full(len(e),.9),np.full(len(ad),.09)].astype(np.float32);g=np.random.default_rng(2).permutation(len(E_));E_,L_,K=E_[g].copy(),L_[g].copy(),K[g].copy()
fixe=(P[:,1]>CE-.05).astype(np.float32);x=np.ascontiguousarray(P.astype(np.float32)+np.random.default_rng(1).normal(0,.0006,P.shape).astype(np.float32));c=ctypes.CDLL('./sim2.so');A=lambda a:a.ctypes.data_as(ctypes.c_void_p);dd=np.array(d,np.int32);oo=o.astype(np.float32)
c.sim2(len(x),A(fixe),A(x),len(E_),A(E_),A(L_),A(K),A(S),A(dd),A(oo),ctypes.c_float(h),ctypes.c_float(.008),500,12,ctypes.c_float(.006),ctypes.c_float(.3),ctypes.c_float(.98))
t.vertices=x.astype(float);trimesh.smoothing.filter_taubin(t,iterations=5);X=np.asarray(t.vertices).copy();X[fixe>0]=P[fixe>0];X[:,1]=np.maximum(X[:,1],.012);t=trimesh.Trimesh(X,F,process=False);print('simulé',t.bounds.round(3).tolist())
# --- patron : devant et derrière de chaque jambe, à plat, longueurs vraies (prises avant les plis)
ATL=1.6;PAN={};x0=.012
rows=np.r_[hautR,basR];JC=NO+NI//2   # milieu de l'intérieur de la jambe
def ligne(s,av,i): # colonnes d'un panneau à la ligne i, de l'intérieur vers le côté
    if i<nh-1:return [(('h',i,j)) for j in (range(0,MI+1) if av else range(NO,MI-1,-1))]
    k=i-(nh-1);return [('l',k,j%n) for j in (range(JC-n,MI+1) if av else range(JC,MI-1,-1))]
pos=lambda s,c:P[gh(s,c[1],c[2]) if c[0]=='h' else gl(s,c[1],c[2])]
out=[];INF=[]
for lv,(pi,pj) in(('fin',(1,1)),('leger',(3,2))):
    VV=[];UU=[];FF=[];NN=np.asarray(t.vertex_normals);x0=.012
    for s in(1,-1):
        for av in(1,0):
            I=list(range(0,len(rows),pi));I=sorted(set(I)|{nh-1,len(rows)-1});g={};larg=0
            for i in I:
                c=ligne(s,av,i);p=np.array([pos(s,q) for q in c]);w=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];cot=w[-1]-w   # 0 = couture du côté
                for q,(cc,ww) in enumerate(zip(c,cot)):
                    j=cc[2]
                    if pj>1 and q%pj and q!=len(c)-1 and not(cc[0]=='l' and j%n in(0,NO)):continue
                    v=gh(s,cc[1],j) if cc[0]=='h' else gl(s,cc[1],j);g[(i,cc[0] if i>=nh-1 else 'h',j%n)]=len(VV);VV.append(v);UU.append((ww,CE-rows[i]))
                larg=max(larg,w[-1])
            if lv=='fin':PAN[(s,av)]=(x0,larg);INF.append((s,av,round(x0,3),round(larg,3)))
            X0,lg=PAN[(s,av)]
            for k in range(len(UU)-1,-1,-1):
                if len(UU[k])==2:UU[k]=((X0+(UU[k][0] if s>0 else lg-UU[k][0])),.012+UU[k][1],1)
                else:break
            x0+=larg+.014
            col=lambda i:[q for q in ligne(s,av,i)]
            for a,b in zip(I[:-1],I[1:]):
                hh='h' if b<=nh-1 else 'l';cb=[(('l' if b>=nh-1 else 'h'),j%n) for (_,_,j) in ligne(s,av,b if hh=='h' else b)]
                ca=[('l' if a>=nh-1 else 'h',q[2]%n) for q in ligne(s,av,a)] if not(a<nh-1<=b) else [('h',q[2]) for q in ligne(s,av,a)]
                if a<nh-1<=b: cb=[('l',q[1]) for q in ca]
                ca=[q for q in ca if (a,)+q in g];cb=[q for q in cb if (b,)+q in g]
                assert len(ca)==len(cb),(a,b,len(ca),len(cb))
                for u in range(len(ca)-1):
                    A_,B_,C2,D_=g[(a,)+ca[u]],g[(b,)+cb[u]],g[(b,)+cb[u+1]],g[(a,)+ca[u+1]]
                    f=[(A_,B_,C2),(A_,C2,D_)]
                    if (s>0)!=bool(av):f=[(r[0],r[2],r[1]) for r in f]
                    FF+=f
    VV=np.array(VV);UU=np.array(UU)[:,:2]/ATL;out.append((lv,X[VV],NN[VV],UU,np.array(FF)))
    # ourlet et ceinture : un petit retour vers l'intérieur
print(INF)
# --- le dessin des coutures (gris clair, multiplié par le tissu)
Z=2048;SS=2;k=Z*SS/ATL;im=Image.new('L',(Z*SS,Z*SS),222);D=ImageDraw.Draw(im);ombre=Image.new('L',im.size,0);O_=ImageDraw.Draw(ombre)
for(s,av),(X0,lg) in PAN.items():
    U=lambda w,y:((X0+(w if s>0 else lg-w))*k,(.012+y)*k)      # w depuis la couture du côté, y depuis la ceinture
    def trait(pts,l=.0012,c=250,om=1):
        q=[U(*p) for p in pts]
        if om:O_.line(q,fill=120,width=int(.006*k),joint='curve')
        # points de couture
        q=np.array(q);dd_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];T_=np.arange(0,dd_[-1],.0042*k)
        for a in T_:
            s0=[np.interp(a,dd_,q[:,i]) for i in(0,1)];s1=[np.interp(min(a+.0028*k,dd_[-1]),dd_,q[:,i]) for i in(0,1)];D.line([*s0,*s1],fill=c,width=max(2,int(l*k)))
    pli=lambda pts:D.line([U(*p) for p in pts],fill=120,width=int(.0016*k),joint='curve')
    w0=[ (lambda p:np.linalg.norm(np.diff(p,axis=0),axis=1).sum())(np.array([pos(s,q) for q in ligne(s,av,i)])) for i in range(len(rows))];yl=CE-rows
    W=lambda y:np.interp(y,yl,w0)
    ys=np.linspace(0,yl[-1],120)
    trait([(.004,y) for y in ys[4:]],om=1);trait([(W(y)-.004,y) for y in ys if y>CE-YC+.02],om=1)
    trait([(W(y)-.004,y) for y in np.linspace(.04,CE-YC-.004,20)],om=1)
    pli([(0,.038),(W(.038),.038)]);trait([(0,.004),(W(0),.004)],om=0);trait([(0,.034),(W(.034),.034)],om=0);trait([(0,.043),(W(.043),.043)],om=0)
    trait([(0,yl[-1]-.018),(W(yl[-1]),yl[-1]-.018)]);trait([(0,yl[-1]-.004),(W(yl[-1]),yl[-1]-.004)],om=0)
    for w in((.0,.10) if av else(.0,.125)): # passants
        q=[U(w+.004,.0),U(w+.016,.046)];D.rectangle([min(q[0][0],q[1][0]),q[0][1],max(q[0][0],q[1][0]),q[1][1]],fill=236,outline=130,width=int(.001*k))
    if av:
        a=np.linspace(0,np.pi/2,24);poche=[(.095-.093*np.sin(t_)+.002,.043+.075*(1-np.cos(t_))) for t_ in a];pli([(w-.0025,y-.0025) for w,y in poche]);trait(poche);trait([(w+.006,y+.005) for w,y in poche],om=0)
        w=W(.1);
        if s>0:trait([(W(y)-.034,y) for y in np.linspace(.043,.14,10)]+[(W(.165)-.034+.030*np.sin(t_),.14+.025*(1-np.cos(t_))) for t_ in np.linspace(0,np.pi/2,12)]);trait([(W(y)-.040,y) for y in np.linspace(.043,.142,10)],om=0)
    else:
        trait([(0,.075),(W(.10),.115)]);trait([(0,.081),(W(.10),.121)],om=0)
        w,y=.055,.125;B=[(w,y),(w+.125,y+.018),(w+.120,y+.140),(w+.055,y+.158),(w-.004,y+.122),(w,y)];pli(B);O_.polygon([U(*p) for p in B],outline=150);trait([( (p[0]-w-.06)*.93+w+.06,(p[1]-y-.075)*.94+y+.075) for p in B]);trait([(w,y+.012),(w+.125,y+.030)],om=0)
im=Image.fromarray(np.clip(np.asarray(im,np.float32)-np.asarray(ombre.filter(ImageFilter.GaussianBlur(.0045*k)),np.float32)*.45,0,255).astype(np.uint8)).resize((Z,Z),Image.LANCZOS)
b=io.BytesIO();im.convert('RGB').save(b,'JPEG',quality=84);im.save('pant.png');mat=trimesh.visual.material.PBRMaterial(name='tissu',baseColorTexture=Image.open(b),roughnessFactor=.92,metallicFactor=0,doubleSided=True);sc=trimesh.Scene()
for lv,v,nn,u,f in out:
    a=np.einsum('ij,ij->i',np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),nn[f[:,0]]);print(lv,len(v),len(f),'à l\'envers',(a<0).mean().round(3));mm=trimesh.Trimesh(v,f,vertex_normals=nn,process=False,visual=trimesh.visual.TextureVisuals(uv=np.c_[u[:,0],1-u[:,1]],material=mat));sc.add_geometry(mm,geom_name=lv,node_name=lv)
open(sys.argv[1],'wb').write(sc.export(file_type='glb',include_normals=True));print(os.path.getsize(sys.argv[1]))
