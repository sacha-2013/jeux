# Les coiffures longues : des mèches qui poussent sur TOUT le crâne (raie, devant, côtés, arrière) et qui tombent autour de la tête.
# python3 cheveux_longs.py DOSSIER_POILS (il faut homme.obj et femme.obj à côté ; garde le dessous des coiffures déjà là)
import sys,os,gzip,json,struct,numpy as np
from scipy import ndimage as nd
from corps_sdf import sdf
D=sys.argv[1].rstrip('/')+'/'
def lire(n):
    b=gzip.open(D+n+'.bin').read();k=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+k]);d=4+k;R=[]
    for p in h['p']:
        N=p['n'];g=lambda t,o,c:np.frombuffer(b,t,c,d+o)
        R.append((np.array(p['mn'])+g('<u2',p['P'],N*3).reshape(3,N).T*p['e'],g('i1',p['N'],N*3).reshape(3,N).T/127,np.array(p['um'])+g('<u2',p['U'],N*2).reshape(2,N).T*p['ue'],g('<u2',p['I'],p['f']).reshape(-1,3).astype(int),p['t'],p['m']))
    return R
def ecrire(n,ref,pcs):
    h={'p':[],'ref':ref};bl=bytearray()
    def met(a):
        while len(bl)%4:bl.append(0)
        o=len(bl);bl.extend(np.ascontiguousarray(a).tobytes());return o
    for V,N,U,F,t,al in pcs:
        assert len(V)<65536;mn=V.min(0);e=(V.max(0)-mn).max()/65535;um=U.min(0);ue=(U.max(0)-um).max()/65535
        h['p'].append(dict(n=len(V),f=len(F)*3,mn=mn.round(6).tolist(),e=float(e),um=um.round(6).tolist(),ue=float(ue),P=met(np.round((V-mn)/e).astype('<u2').T),N=met(np.round(N*127).astype('i1').T),U=met(np.round((U-um)/ue).astype('<u2').T),I=met(F.astype('<u2')),t=t,m=int(al),r=int(len(V)!=1818)))   # r : la racine de chaque mèche est en haut de l'image
    j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);z=gzip.compress(struct.pack('<I',len(j))+j+bytes(bl),9);open(D+n+'.bin','wb').write(z);print(n,len(z)//1024,'Ko',[(len(p[0]),len(p[3])) for p in pcs])
unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9);liss=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
class Tete:
    def __init__(s,ref):
        s.dy=0 if not ref else .118;s.h=.004;s.o=np.array([-.26,1.16+s.dy,-.24]);d=(130,145,128);f=f'sdf_t{ref}.npy'
        if not os.path.exists(f):np.save(f,sdf(['femme.obj','homme.obj'][ref],s.o,s.h,d)[0])
        s.S=nd.gaussian_filter(np.load(f),1.0);s.G=np.stack(np.gradient(nd.gaussian_filter(s.S,2.2),s.h),-1)
        V,N,U,F,t,_=[p for p in lire('homme_mi_longs' if ref else 'femme_chignon') if not p[5]][0];V=V.copy()
        for _ in range(4):V=V+s.n(V)*(.0032-s.d(V))[:,None]   # le dessous : collé au crâne, sous les mèches
        s.cap=(V,N,U,F,t,0);s.C=np.array([0,1.585+s.dy,.045])
    def d(s,p):return nd.map_coordinates(s.S,((p-s.o)/s.h).T,order=1,mode='nearest')
    def n(s,p):q=((p-s.o)/s.h).T;return unit(np.stack([nd.map_coordinates(s.G[...,i],q,order=1,mode='nearest') for i in range(3)],-1))
T_={}
def souple(q,tot): # racine : fidèle au crâne ; la suite : une courbe souple
    t=np.linspace(0,tot,80);l=lambda s:nd.gaussian_filter1d(q,s,axis=0,mode='nearest');m=(liss((t-.05)/.05)*liss((tot-t)/.05))[:,None];return l(1.6)*(1-m)+l(max(1.6,.022/tot*80))*m
def pousser(ref,nb,bout,raie=.0,frange=None,onde=(0,.1),vol=.017,larg=.019,lignes=12,graine=3,serre=1.0,cote=0,tube=None,recul=.55,pointe=.985,lmax=9):
    """nb : combien de mèches ; bout : hauteur de la pointe (+ hasard) ; raie : où est la raie ; frange : hauteur de la frange"""
    T=T_.setdefault(ref,Tete(ref));g=np.random.default_rng(graine);V,N,U,F=T.cap[:4];ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)
    # racines bien réparties sur tout le cuir chevelu
    c=V[F].mean(1);poids=ar*(1+1.2*liss((c[:,1]-T.C[1]-.03)/.04)+1.2*liss((c[:,2]-.085)/.03));k=g.choice(len(F),nb*14,p=poids/poids.sum());a=np.sort(g.random((len(k),2)),axis=1);B=np.c_[a[:,0],a[:,1]-a[:,0],1-a[:,1]];cand=(V[F[k]]*B[:,:,None]).sum(1);
    pris=[0];dm=np.linalg.norm(cand-cand[0],axis=1)
    while len(pris)<nb:
        i=int(np.argmax(dm));pris.append(i);dm=np.minimum(dm,np.linalg.norm(cand-cand[i],axis=1))
    # des racines en plus le long de la raie : on n'y voit pas le crâne
    xc=raie*liss(cand[:,2]/.05);z_=np.flatnonzero((np.abs(cand[:,0]-xc)<.007)&(cand[:,2]>.0)&(cand[:,1]>T.C[1]+.03));z_=z_[np.argsort(cand[z_,2])];pris=pris+list(z_[np.linspace(0,len(z_)-1,min(len(z_),nb//6)).astype(int)]) if len(z_) and frange is None else pris
    R=cand[pris];n=len(R);dy=T.dy;xr=raie*liss((R[:,2]-.0)/.05)*1.0;s=np.sign(R[:,0]-xr+1e-6);av=liss((R[:,2]-.02)/.06)   # av : devant de la tête
    fr=np.zeros(n,bool)
    if frange is not None: fr=(R[:,2]>.098)&(np.abs(R[:,0])<.052)
    haut=liss((R[:,1]-T.C[1]-.02)/.05);ray=unit((R-np.array([0,0,.02]))*[1,0,1]);dep=av[:,None]*np.c_[s*1.0,0*s-.1,0*s-recul]+(1-av[:,None])*np.c_[ray[:,0],0*s-.25,np.minimum(ray[:,2],.0)-.15]
    basb=liss((T.C[1]+.035-R[:,1])/.05)[:,None]*(1-av[:,None]);dep=dep*(1-basb)+basb*np.array([0,-1.,0]);dep[fr]=np.c_[R[fr,0]*2,0*R[fr,0]-.2,0*R[fr,0]+1];nn=T.n(R);d=unit(dep-(dep*nn).sum(1,keepdims=True)*nn);couche=g.random(n)**.8;ep=.004+vol*couche*(1-.62*haut)*(.35+.65*liss(np.abs(R[:,0]-xr)/.035));ep[fr]*=.45
    yb=bout+dy+g.normal(0,1,n)*(.012 if tube is None else .02)+(cote*np.abs(R[:,0])/.08);yb[fr]=(frange or 0)+dy+g.normal(0,.004,fr.sum())+.10*np.abs(R[fr,0])**1.0*-.12
    ds=.0045;p=R+nn*.001;Q=[p.copy()];L=np.zeros(n);fini=np.zeros(n,bool);LF=np.zeros(n)
    for i in range(170):
        nn=T.n(p);dist=T.d(p);g_=np.tile([0.,-1.,0.],(n,1));cotes=(~fr)&(p[:,2]>.050);g_[:,2]-=.75*cotes*liss((p[:,2]-.050)/.05);g_[:,0]-=.55*np.sign(p[:,0])*(~fr)*liss((1.545+dy-p[:,1])/.05)*liss((np.abs(p[:,0])-.062)/.03)*liss((p[:,1]-1.43-dy)/.04)
        ep_=(~fr)*liss((1.52+dy-p[:,1])/.06)*liss((np.abs(p[:,0])-.045)/.03);g_[:,2]+=ep_*np.where(p[:,2]>.035,.9*liss((.125-p[:,2])/.05),-.9*liss((p[:,2]+.075)/.05))   # devant ou derrière l'épaule, jamais dessus
        k=.05+.16*liss(L/.09);pres=dist<ep+.006;gt=np.where(pres[:,None],g_-np.minimum((g_*nn).sum(1),0)[:,None]*nn,g_);d=unit(d*(1-k)[:,None]+gt*k[:,None]);d=np.where(pres[:,None],unit(d-np.minimum((d*nn).sum(1),0)[:,None]*nn),d);p=p+d*ds*(~fini)[:,None]
        L+=ds*~fini;e=.0062+.0026*couche+np.where(fr,.002*couche,vol*couche*liss((L-.045)/.09)*liss((T.C[1]+.045-p[:,1])/.09));e=.0045+(e-.0045)*liss(L/.010);   # la racine est plaquée sur le crâne ; le relief ne vient qu'après
        m=T.d(p);p=p+T.n(p)*np.clip(e-m,0,.006)[:,None]*(~fini)[:,None]
        # sur le crâne, la mèche épouse la courbe de la tête ; elle ne s'en détache que sous l'endroit le plus large
        m=T.d(p);colle=liss((p[:,1]-(T.C[1]-.045))/.07);p=p-T.n(p)*(np.clip(m-e,0,.0045)*colle*(~fini))[:,None]
        # jamais devant le visage
        vis=(~fr)&(p[:,1]<T.C[1]+.040)&(p[:,1]>1.44+dy)&(p[:,2]>.075)&~fini;xm=.080 if ref else .075;sg=np.where(np.abs(p[:,0])>.02,np.sign(p[:,0]),s);dx=np.maximum(0,xm-np.abs(p[:,0]))*vis;p[:,0]+=sg*np.minimum(dx,.004);p[:,2]-=np.minimum(dx,.003)
        Q.append(p.copy());fini|=(p[:,1]<=yb)|(L>lmax*(.85+.3*couche))
    Q=np.stack(Q,1);Pt=[];OK=[]
    for i in range(n):
        q=Q[i];l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];tot=l[-1]
        if tot<.03:OK.append(0);Pt.append(np.zeros((lignes,3)));continue
        q=souple(np.stack([np.interp(np.linspace(0,tot,80),l,q[:,j]) for j in range(3)],1),tot);Pt.append(np.stack([np.interp(np.linspace(0,79,lignes),np.arange(80),q[:,j]) for j in range(3)],1));OK.append(1)
    for i in range(n):
        q=Pt[i]
        if OK[i] and not fr[i] and ((q[:,1]<T.C[1]+.030)&(q[:,1]>1.45+dy)&(q[:,2]>.085)&(np.abs(q[:,0])<xm-.008)).any():OK[i]=0
    for i in range(n):
        if fr[i] and np.abs(Pt[i][:,0]).max()>.056:OK[i]=0
    Pt=np.array(Pt)[np.array(OK)>0];ok=np.array(OK)>0;R=R[ok];fr=fr[ok];couche=couche[ok];n=len(Pt);t=np.linspace(0,1,lignes);tg=unit(np.gradient(Pt,axis=1));nm=T.n(Pt.reshape(-1,3)).reshape(Pt.shape);ax=Pt-np.array([0,0,.03]);ax[...,1]=np.maximum(0,Pt[...,1]-T.C[1]);nm=unit(nm*.5+unit(ax)*.5);nm=unit(nm-(nm*tg).sum(-1,keepdims=True)*tg);sd=np.cross(tg,nm)
    lg=np.linalg.norm(np.diff(Pt,axis=1),axis=2).sum(1);sl=lg[:,None]*t
    if onde[0]:
        az=np.arctan2(R[:,0],R[:,2]);ph=np.sin(az*3)*1.6+g.normal(0,.55,n);A=onde[0]*liss((sl-.05)/.08);w=np.sin(ph[:,None]+sl*2*np.pi/onde[1]);Pt=Pt+sd*(A*w)[...,None]+nm*(A*.6*(1+np.cos(ph[:,None]*1.3+sl*2*np.pi/onde[1])))[...,None]
        tg=unit(np.gradient(Pt,axis=1));nm=unit(nm-(nm*tg).sum(-1,keepdims=True)*tg);sd=np.cross(tg,nm)
    VV,NN_,UU,FF=[],[],[],[];o=0
    if tube is None:
        for i in g.permutation(n):
            W=larg*(.8+.45*g.random())*(1 if not fr[i] else .8);w=W*(.62+.38*liss(t/.25))*(1-.35*serre*liss((t-.6)/.4));tw=(g.normal(0,.22)*liss((sl[i]-.05)/.08))[:,None];S_=sd[i]*np.cos(tw)+nm[i]*np.sin(tw);c=g.integers(8);u0=(c+.07)/8;u1=(c+.93)/8;inv=g.random()<.5
            for j,x in enumerate((-.5,0,.5)):
                q=Pt[i]+S_*(w*x)[:,None]+nm[i]*((.16 if j==1 else 0)*w*liss((sl[i]-.03)/.08))[:,None];q=q+T.n(q)*((T.d(Pt[i])-T.d(q))*(T.d(Pt[i])<.03)*(1-liss((sl[i]-.06)/.08)))[:,None];VV.append(q);NN_.append(unit(nm[i]+S_*x*.7));UU.append(np.c_[np.full(lignes,(u1-(u1-u0)*(x+.5)) if inv else u0+(u1-u0)*(x+.5)),.03+t*(pointe-.03)])
            for a in range(2):
                for r in range(lignes-1):A=o+a*lignes+r;b=A+lignes;FF+=[(A,A+1,b),(b,A+1,b+1)]
            o+=3*lignes
    else:
        kt=7
        for i in range(n):
            rr=tube*(.85+.3*g.random())*(.75+.25*liss(t/.1))*(1-.45*liss((t-.85)/.15))
            for j in range(kt+1):
                a=2*np.pi*j/kt;dirn=nm[i]*np.cos(a)+sd[i]*np.sin(a);VV.append(Pt[i]+dirn*rr[:,None]+nm[i]*rr[:,None]*.4);NN_.append(dirn);UU.append(np.c_[np.full(lignes,j/kt),.51+.47*t])
            for a in range(kt):
                for r in range(lignes-1):A=o+a*lignes+r;b=A+lignes;FF+=[(A,A+1,b),(b,A+1,b+1)]
            o+=(kt+1)*lignes
    V,N,U,F=map(np.concatenate,(VV,NN_,UU,[np.array(FF)]));fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);inv=(fn*N[F].mean(1)).sum(1)<0;F=np.where(inv[:,None],F[:,[0,2,1]],F)
    return T,(V,N,U,F)
M='b859e9'
def coiffure(nom,ref,**k):T,m=pousser(ref,**k);ecrire(nom,ref,[T.cap,(*m,M,1)])
def tresses(nom,ref,tex,**k):T,m=pousser(ref,**k);ecrire(nom,ref,[T.cap,(*m,tex,0)])
if __name__=='__main__':
    q=sys.argv[2:]
    L=dict(femme_longs_lisses=lambda n:coiffure(n,0,nb=330,bout=1.26,raie=.0,lignes=13),
     femme_longs_ondules=lambda n:coiffure(n,0,nb=340,bout=1.27,raie=.022,onde=(.0085,.105),vol=.026,lignes=16,larg=.021),
     femme_carre=lambda n:coiffure(n,0,nb=340,bout=1.458,raie=.022,vol=.021,lignes=11,serre=.1,pointe=.86),
     femme_frange=lambda n:coiffure(n,0,nb=350,bout=1.425,raie=.0,frange=1.560,lignes=12,serre=.5,pointe=.98),
     femme_longues_tresses=lambda n:tresses(n,0,'cb470c',graine=11,nb=140,recul=.35,bout=1.27,raie=.0,tube=.0042,lignes=20,vol=.016),
     homme_locks=lambda n:tresses(n,1,'171046',nb=135,recul=.3,bout=1.43,raie=.0,tube=.0052,lignes=16,vol=.018),
     homme_mi_longs=lambda n:coiffure(n,1,nb=340,bout=1.455,raie=.024,vol=.019,lignes=10,onde=(.003,.12)))
    for n in q or L:L[n](n)
