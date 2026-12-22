# Fabrique les images de peau provisoires dans le dépliage de MakeHuman : détails, lèvres, sourcils, barbe, crâne rasé, taches de rousseur, fard, relief.
import numpy as np,cv2,gzip,json
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
O='/home/claude/pnj_src/sortie/'; MP='/home/claude/base/mp/src/mpfb/data/textures/'; S=2048
d=np.load(O+'tmp.npz'); B=d['B'];uv=d['uv'];rv=d['rv'];T=d['tri']; noms=list(d['noms']);DE=d['deltas']
def c(n): return DE[noms.index(n)]
M=B+c('e:caucasian:male:young')+c('u:male:young:average:average') if 'u:male:young:average:average' in noms else B+c('e:caucasian:male:young')
H0=json.load(open(O+'corps.json')); M[:,1]+=7.284-M[H0['nv']+H0['joints'].index('eye.L'),1]
P=M[rv]; N=np.zeros_like(M); a,b,e=[M[rv[T[:,k]]] for k in range(3)]; fn=np.cross(b-a,e-a)
for k in range(3): np.add.at(N,rv[T[:,k]],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; Nr=N[rv]
pos=np.zeros((S,S,3),'f4'); posb=np.zeros((S,S,3),'f4'); Pb=B[rv]; nor=np.zeros((S,S,3),'f4'); ok=np.zeros((S,S),bool)
px=np.stack([uv[:,0]*S-.5,(1-uv[:,1])*S-.5],1)
for t in T:
    q=px[t]; x0,y0=np.floor(q.min(0)).astype(int)-1; x1,y1=np.ceil(q.max(0)).astype(int)+1
    x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,S-1),min(y1,S-1)
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); D=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
    if abs(D)<1e-9: continue
    u=((q[1,1]-q[2,1])*(X-q[2,0])+(q[2,0]-q[1,0])*(Y-q[2,1]))/D; v=((q[2,1]-q[0,1])*(X-q[2,0])+(q[0,0]-q[2,0])*(Y-q[2,1]))/D; w=1-u-v; m=(u>-.02)&(v>-.02)&(w>-.02)
    if not m.any(): continue
    g=np.stack([u[m],v[m],w[m]],1).astype('f4'); pos[Y[m],X[m]]=g@P[t]; posb[Y[m],X[m]]=g@Pb[t]; nor[Y[m],X[m]]=g@Nr[t]; ok[Y[m],X[m]]=1
i=distance_transform_edt(~ok,return_distances=False,return_indices=True); pos=pos[i[0],i[1]]; posb=posb[i[0],i[1]]; nor=nor[i[0],i[1]]   # déborde autour des coutures
R=np.random.default_rng(7)
def bruit(f,s=0,q=pos):
    G=np.random.default_rng(s).random((64,64,64)).astype('f4'); return map_coordinates(G,[(q[...,k]*f+17*k+s)%63 for k in range(3)],order=1,mode='wrap')*2-1
fbm=lambda f,s: bruit(f,s)*.55+bruit(f*2.1,s+1)*.28+bruit(f*4.3,s+2)*.17
x,y,z=pos[...,0],pos[...,1],pos[...,2]; ax=np.abs(x)
bosse=lambda px_,py,pz,r: np.exp(-((ax-px_)**2+(y-py)**2+(z-pz)**2)/(2*r*r))
mask=lambda n: cv2.imread(MP+n,0).astype('f4')/255
lev=mask('mpfb_lips.jpg');pau=mask('mpfb_eyelids.jpg');ore=cv2.GaussianBlur(mask('mpfb_ears.jpg'),(0,0),9);ong=mask('mpfb_fingernails.jpg');bou=mask('mpfb_inside-mouth.jpg')
tetev=y>6.2; oy=7.284
def J(n): 
    H=json.load(open(O+'corps.json')); return M[H['nv']+H['joints'].index(n)]
E_=J('eye.L'); nez=M[:13380][np.argmax(M[:13380,2]*(np.abs(M[:13380,0])<.1)*(M[:13380,1]>6.5))]; print('oeil',E_,'nez',nez)
EX,EY=E_[0],E_[1]
# --- rougeurs et couleur
rouge=.42*bosse(.42,nez[1]+.02,nez[2]-.35,.17)+.42*bosse(0,nez[1],nez[2],.11)+.32*ore+.35*bosse(0,6.5,1.1,.12)
for n,r,k in(('shin',.45,.6),('forearm',.35,.6),('hand',.4,.35),('foot',.7,.4),('toe',.6,.6)): p=J(n+'.L'); rouge+=k*bosse(p[0],p[1],p[2],r)
for q in('f_index','f_middle','f_ring','f_pinky'):
    for i_ in('01','02','03'): p=J(f'{q}.{i_}.L'); rouge+=.4*bosse(p[0],p[1],p[2],.09)
rouge=np.clip(rouge*(1+.5*fbm(5,3)),0,1.2)
tache=fbm(1.6,11); fin=fbm(9,21); grain=fbm(38,31); micro=R.normal(0,1,(S,S)).astype('f4'); micro=gaussian_filter(micro,.7)*1.6
lum=.93+.035*tache+.03*fin+.022*grain+.012*micro
veine=np.clip(-fbm(1.1,41),0,1)*.05
coul=np.stack([lum+.025*rouge*0+0*x, lum-.17*rouge+veine*.3, lum-.155*rouge+veine*.8],-1)
# creux : la courbure de la peau assombrit les plis (oreilles, narines, paupières)
L=N; dep=np.zeros(len(M)); nb=np.zeros(len(M))
for (i0,i1) in((0,1),(1,2),(2,0)):
    p,q=rv[T[:,i0]],rv[T[:,i1]]; v=M[q]-M[p]; l=np.linalg.norm(v,axis=1)+1e-6; k=np.einsum('ij,ij->i',v,N[p]-N[q])/l/l; np.add.at(dep,p,-k*0+np.einsum('ij,ij->i',v,N[p])/l); np.add.at(nb,p,1); np.add.at(dep,q,-np.einsum('ij,ij->i',v,N[q])/l); np.add.at(nb,q,1)
cr=dep/np.maximum(nb,1)
A_=np.zeros((S,S),'f4');
from collections import defaultdict
for _ in range(2):
    s=cr.copy();n_=np.ones(len(M))
    for (i0,i1) in((0,1),(1,2),(2,0)):
        p,q=rv[T[:,i0]],rv[T[:,i1]]; np.add.at(s,p,cr[q]);np.add.at(n_,p,1);np.add.at(s,q,cr[p]);np.add.at(n_,q,1)
    cr=s/n_
from scipy.interpolate import griddata
crp=np.clip(cr,0,.5)[rv]
for t in T:
    pass
def etaler(val): # valeur par point → image
    im=np.zeros((S,S),'f4')
    for t in T: 
        q=np.round(px[t]*16).astype(int); 
    return im
qs=np.round(px).astype(int)
creux=np.zeros((S,S),'f4')
for t in T: cv2.fillConvexPoly(creux,qs[t].astype('i4'),float(crp[t].mean()))
creux=creux[i[0],i[1]]; creux=cv2.GaussianBlur(creux,(0,0),2.2); coul*=(1-.75*np.clip(creux-.05,0,.4))[...,None]
coul=coul*(1-ong[...,None])+ong[...,None]*np.array([1.,.86,.84])*.98
coul=coul*(1-bou[...,None])+bou[...,None]*np.array([.5,.17,.17])
cv2.imwrite(O+'peau.webp',(np.clip(coul,0,1)[...,::-1]*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,82])
# --- masques : blancs, avec la transparence
def alpha(n,a,q=80): a=np.clip(a,0,1); im=np.dstack([np.full((S,S,3),255,'u1'),(a*255).astype('u1')]); cv2.imwrite(O+n,im,[cv2.IMWRITE_WEBP_QUALITY,q])
alpha('levres.webp',cv2.GaussianBlur(lev,(0,0),2.5)*(.86+.2*fin)*(1-bou))
alpha('fard.webp',cv2.GaussianBlur(pau,(0,0),6)*(1-bou))
# projection de face : une image en x,y où l'on dessine des poils
K=900; x0,y0_=-1.2,6.0; FW,FH=int(2.4*K),int(2.6*K)
def face(draw):
    im=np.zeros((FH,FW),'u1'); draw(im); im=im.astype('f4')/255; r=cv2.remap(im,((x-x0)*K).astype('f4'),((8.6-y)*K).astype('f4'),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR); return r*np.clip((nor[...,2]-.3)*3.2,0,1)*(z>.4)
def poil(im,X,Y,an,l,g=1,v=255): cv2.line(im,(int((X-x0)*K*16),int((8.6-Y)*K*16)),(int((X+np.cos(an)*l-x0)*K*16),int((8.6-Y-np.sin(an)*l)*K*16)),int(v),g,cv2.LINE_AA,4)
def sourcils(im):
    for s in(-1,1):
        for _ in range(620):
            u=R.random(); X=.115+.47*u; Yc=EY+.178+.062*np.sin(min(1,u*1.25)*np.pi*.62)-.075*max(0,u-.55)**1.2*2.2; h=.042*(1-.75*u**1.6)*(min(1,u*9+.45)); Y=Yc+R.uniform(-1,1)*h
            an=(1.15-1.25*min(1,u*1.6))+R.normal(0,.16); 
            if s<0: X,an=-X,np.pi-an
            poil(im,X,Y,an,R.uniform(.045,.075),1,R.uniform(130,255))
so=face(sourcils); so=np.clip(cv2.GaussianBlur(so,(0,0),.7)*1.15+cv2.GaussianBlur(so,(0,0),5)*.35,0,1); alpha('sourcils.webp',so,86)
# barbe et crâne : en faisant le tour de la tête
th=np.arctan2(x,z-.35); fy=nez[1]
bz=J('jaw')
lisse=lambda a,b,v: np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
bouche_y=(pos[lev>.9][:,1]).mean(); print('bouche',bouche_y)
ligne=np.interp(ax,[0,.3,.45,.62,.8],[fy-.13,fy-.2,bouche_y+.02,bouche_y+.34,EY+.02])       # haut de la barbe
bar=lisse(0,.07,ligne-y)*lisse(5.98,6.2,y-.25*np.clip(z-.6,-1,1))*lisse(.38,.5,z+.1*(y>6.9))*lisse(-.35,.1,nor[...,2]+.9)*(ax<.86)
bar*=1-.9*lisse(.0,.06,(bouche_y-.2-y)*(ax<.33)*(y>bouche_y-.34)*(ax>.12))*0
bar*=(1-cv2.GaussianBlur(lev,(0,0),3)*1.0)*(1-ore)*tetev
bar=np.clip(bar*(1+.35*fbm(6,51)),0,1)
pts=R.random((S,S)).astype('f4'); poils=cv2.GaussianBlur((pts>.80).astype('f4'),(0,0),.75); poils=np.clip(poils*2.6,0,1)
alpha('barbe.webp',cv2.GaussianBlur(bar,(0,0),4)*(.28+.72*poils),78)
hl=np.interp(np.abs(th),[0,.35,.75,1.05,1.35,1.7,2.2,3.2],[EY+.72,EY+.73,EY+.60,EY+.42,EY+.02,EY-.12,EY-.55,EY-.72])
cra=lisse(-.05,.11,y-hl+.03*fbm(7,61))*(1-cv2.GaussianBlur(ore,(0,0),6))*tetev; alpha('crane.webp',cra*(.45+.55*poils),78)
np.save(O+'crane.npy',cra)
rs=np.zeros((S,S),'f4')
fo=np.clip(.9*bosse(.36,nez[1]+.12,nez[2]-.32,.2)+.7*bosse(0,nez[1]+.1,nez[2]-.1,.15),0,1)
yy,xx=np.nonzero(fo>.12)
for k in R.choice(len(yy),1500):
    if R.random()<fo[yy[k],xx[k]]: cv2.circle(rs,(int(xx[k]),int(yy[k])),int(R.choice([1,1,2,2,3])),float(R.uniform(.3,.85)),-1,cv2.LINE_AA)
alpha('rousseur.webp',cv2.GaussianBlur(rs,(0,0),.9))
# --- le tissu : la forme exacte du caleçon et de la brassière (découpés dans l'image, donc des bords nets)
xb,yb,zb=np.abs(posb[...,0]),posb[...,1],posb[...,2]; bd=lambda v,k=.012: np.clip(v/k+.5,0,1)
TA,JA=1.12,-1.02
mc=np.minimum(bd(TA-yb+.05*np.clip(zb,-1,1)*0),bd(yb-(JA+.22*np.clip(1-xb/1.2,0,1)))); ourc=np.maximum(np.exp(-((yb-(TA-.27))/.018)**2),np.exp(-((yb-(JA+.22*np.clip(1-xb/1.2,0,1)+.12))/.012)**2)); bande=(yb>TA-.26)
bret=np.minimum(bd(xb-.72),bd(1.06-xb)); mh=np.minimum(bd(yb-3.5),bd(4.5-yb-.2*np.clip(1-xb/.8,0,1)*(zb>0))); ourh=np.exp(-((yb-3.72)/.015)**2)
lig=np.where(yb>3.,mh,mc); our=np.where(yb>3.,ourh,ourc); bras_=(xb>2.3); lig=lig*(~bras_)
tr=.9+.05*np.sin(xb*260)*np.sin(yb*260)+.04*fin-.3*our+.1*np.where(yb>3.,yb<3.72,bande)
im=np.dstack([np.clip(np.dstack([tr]*3),0,1)*255,np.clip(lig,0,1)*255]).astype('u1'); cv2.imwrite(O+'tissu.webp',im,[cv2.IMWRITE_WEBP_QUALITY,84])
# --- relief : pores, plis des lèvres
h=grain*.5+micro*.35+fin*.5+lev*fbm(24,71)*1.6-poils*bar*0; h=cv2.resize(h.astype('f4'),(1024,1024),interpolation=cv2.INTER_AREA); gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)*.16; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)*.16
n=np.dstack([-gx,gy,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True); cv2.imwrite(O+'peau_n.webp',((n[...,::-1]*.5+.5)*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,70])
# points du crâne (pour les cheveux provisoires) et de la barbe
q=np.clip(np.round(px).astype(int),0,S-1); cv=np.zeros(len(M)); np.maximum.at(cv,rv,cra[q[:,1],q[:,0]]); np.save(O+'crane_pts.npy',cv)
