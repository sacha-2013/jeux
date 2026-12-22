# Les modèles : un volume (champ), une découpe, un dessin.
OEIL=1.664
def tete():return Champ('tete',(-.15,1.40,-.13),(.15,1.83,.20),.003)
def cagoule(h,trous=0):
    c=tete();F=np.minimum(c.flou(.006),c.flou(.012)+.001)-.0045;v,f=c.surface(F);v,f=plus_gros(v,f)
    v,f=couper(v,f,v[:,1]-(1.468-.02*s_(0,.1,-v[:,2])+.0*v[:,0]));v,f=couper(v,f,.105-np.hypot(v[:,0],v[:,2]-.02)+np.where(v[:,1]>1.53,1,0))
    dv=v[:,2]>.05;x=np.abs(v[:,0]);y=v[:,1]-OEIL
    if not trous:g=np.where(dv,np.maximum((x/.064)**4+((y-.001)/np.interp(x,[0,.03,.064],[.019,.024,.017]))**2-1,-1),1);R=[(0,OEIL)]
    else:g=np.minimum(((x-.031)/.027)**2+((y+.001)/.0175)**2-1,(x/.031)**2+((v[:,1]-1.592)/.0135)**2-1);g=np.where(dv,g,1)
    v,f=couper(v,f,g*.02);v,f=plus_gros(v,f)
    def dessin(P,N,X,Y):
        x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];g=gris(P)+cotes(np.arctan2(P[...,0],z-.03)*.085,.0034)*13;d=y-OEIL
        e=np.where(z>.05,np.sqrt((x/.064)**4+(d/.021)**2)-1,9) if not trous else np.where(z>.05,np.minimum(np.sqrt(((x-.031)/.027)**2+(d/.0175)**2),np.sqrt((x/.031)**2+((y-1.592)/.0135)**2))-1,9)
        g-=np.where(e<.42,16,0)+creux(e-.42,.05,60);g-=creux(P[...,0],.0012,50)*((z<0)|(y>1.72));g-=creux(y-1.492,.0012,30);return g,None
    h.piece(v,f,tour(0,.03,.085),dessin,7000,1600,ep=.0028)
def bonnet(h):
    c=tete();B=np.minimum(c.flou(.008),c.flou(.018));haut=s_(1.70,1.79,c.Y);F=B-.008-.009*haut;ph=lambda z:OEIL+.040-.022*s_(.10,-.06,z)
    v,f=c.surface(F);v,f=plus_gros(v,f);v,f=couper(v,f,v[:,1]-ph(v[:,2])-.004);v,f=plus_gros(v,f)
    def cote_(P,N,X,Y):
        g=gris(P)+cotes(np.arctan2(P[...,0],P[...,2]-.03)*.085,.0052)*24;return g-creux(np.hypot(P[...,0],P[...,2]-.03),.02,40)*(P[...,1]>1.78),None
    h.piece(v,f,tour(0,.03,.085),cote_,3600,900)
    q=c.surface(B-.0135);v,f=plus_gros(*q);v,f=couper(v,f,v[:,1]-ph(v[:,2]));v,f=couper(v,f,ph(v[:,2])+.056-v[:,1]);v,f=plus_gros(v,f);h.piece(v,f,tour(0,.03,.085),None,2600,700,ep=.0065,nom='revers')
def casquette(h):
    c=tete();B=np.minimum(c.flou(.010),c.flou(.022));F=B-.010-.012*s_(1.70,1.80,c.Y)*s_(-.10,.10,c.Z);pl=lambda z:OEIL+.050-.030*s_(.13,-.08,z)
    v,f=plus_gros(*c.surface(F));v,f=couper(v,f,v[:,1]-pl(v[:,2]));v,f=plus_gros(v,f)
    def d(P,N,X,Y):
        a=np.arctan2(P[...,0],P[...,2]-.03);g=gris(P);k=(a/(np.pi/3)+.5)%1-.5;r=np.hypot(P[...,0],P[...,2]-.03);g-=creux(k*np.pi/3*r,.0012,60);g-=creux(np.abs(k*np.pi/3*r)-.005,.0006,28)*pointille(X,Y);g-=creux(P[...,1]-pl(P[...,2])-.02,.0008,26)*pointille(X,Y);return g,None
    h.piece(v,f,tour(0,.03,.09),d,4000,1000)
    # la visière : une feuille courbée qui part du bord avant
    na,nr=33,12;V=[];ang=np.linspace(-1.02,1.02,na);b=v[bords(f)].reshape(-1,3);ab=np.arctan2(b[:,0],b[:,2]-.03)
    for i,a in enumerate(ang):
        q=b[np.argmin(np.abs(ab-a))]
        for j in range(nr):
            t=j/(nr-1);l=.078*(1-(abs(a)/1.02)**2.6)**.75;z=q[2]+l*t*1.0-.004*(1-t);x=q[0]*(1+.10*t*(1-abs(a)));y=pl(q[2])+.004-.012*t*t-.34*x*x/.09*.9*t**.6-.10*l*t;V.append((x,y,z))
    V=np.array(V);G=lambda i,j:i*nr+j;Fa=[]
    for i in range(na-1):
        for j in range(nr-1):Fa+=[(G(i,j),G(i,j+1),G(i+1,j+1)),(G(i,j),G(i+1,j+1),G(i+1,j))]
    Fa=np.array(Fa);n=len(V);N=normales(V,Fa)
    if N[:,1].mean()<0:Fa=Fa[:,::-1];N=-N
    bo=bords(Fa);V2=np.vstack([V,V-N*.0035]);F2=np.vstack([Fa,Fa[:,::-1]+n,np.c_[bo[:,1],bo[:,0],bo[:,0]+n],np.c_[bo[:,1],bo[:,0]+n,bo[:,1]+n]]);h.piece(V2,F2,dict(choix=lambda c:np.zeros(len(c),int),uv=lambda k,P,c:P[...,[0,2]]),None,3000,900,ourlet=False,nom='visiere')
# ---------- les hauts à manches longues ----------
def corps_haut(aise=.016,am=.013,bas=.8713,col='rond',boudin=0):
    c=Champ('haut',(-.60,.80,-.22),(.60,1.60,.36),.006);X,Y,Z=c.X,c.Y,c.Z;B=c.flou(.011);tr=B+np.maximum(0,np.abs(X)-.165)*4;C=tr.copy()
    for j in range(C.shape[1]-2,-1,-1):C[:,j]=np.minimum(C[:,j],C[:,j+1]+.0010) if Y[0,j,0]<1.30 else C[:,j]
    C=nd.gaussian_filter(C,1.6);D=np.minimum(B,C*s_(1.32,1.24,Y)+B*(1-s_(1.32,1.24,Y)))
    P=np.stack([X,Y,Z],-1);t,_,_=bras(P);man=s_(-.01,.05,manche_(P));fin=L1+L2-.012;e=aise*(1-man)+(am+.004*s_(.1,.4,t)*s_(fin-.05,fin-.11,t)-.006*s_(fin-.06,fin-.045,t))*man;e=e-.005*s_(bas+.055,bas+.045,Y)*(1-man)
    if boudin:w=np.where(man>.5,t/boudin,(Y-bas)/boudin/1.35);e=e+(.011*np.abs(np.sin(np.pi*w))**.6-.003)*(1-s_(1.44,1.47,Y))
    F=D-e;v,f=c.surface(nd.gaussian_filter(F,.6));v,f=plus_gros(v,f);v,f=couper(v,f,v[:,1]-bas);t,_,_=bras(v);v,f=couper(v,f,np.where(manche_(v)>-.02,fin-t,1));pc=lambda z:1.497-.24*(z-.0)
    v,f=couper(v,f,np.maximum(pc(v[:,2])-v[:,1],np.hypot(v[:,0],v[:,2]-.005)-.092));v,f=couper(v,f,np.where(v[:,2]>.045,1.513,np.where(v[:,1]>1.575,0,1.575))-np.where(v[:,1]>1.575,.01,v[:,1]));v,f=plus_gros(v,f);return v,f,fin,bas,pc
def dessin_haut(fin,bas,pc,zip_=0,poche=0,bandes=0,boudin=0,cote=1):
    def d(P,N,X,Y):
        x,y,z=P[...,0],P[...,1],P[...,2];m=manche_(P);t,a,r=bras(P);g=gris(P);man=m>0;dev=N[...,2]>0
        g-=creux(m,.0014,40)*(y>1.2);cz=.05
        if cote:
            k=np.where(man,fin-t,y-bas);w=np.where(man,a*.045,np.arctan2(x,z)*.155);rb=k<cz;g=np.where(rb,g-8+cotes(w,.0046)*17,g);g-=creux(k-cz,.0014,55)
        if boudin:
            w=np.where(man,t/boudin,(y-bas)/boudin/1.35);q=np.abs((w+.5)%1-.5);g-=creux(q*boudin,.0028,85);g+=np.clip(np.sin(np.pi*(w%1)),0,1)*14
        if poche: # la poche kangourou
            px=np.abs(x);h_=np.clip((y-.915)/.165,0,1);bord=np.where(y<1.0,.128,.128-(y-1.0)*.62);de=(px<bord)&(y>.925)&(y<1.085)&dev&~man
            db=np.minimum(np.abs(px-bord),np.where(px<bord+.002,np.minimum(np.abs(y-1.085),np.abs(y-.925)),9));db=np.where((y>.922)&(y<1.088)&(px<bord+.004)&dev&~man,db,9);g=np.where(de,g+5,g);g-=creux(db,.0016,75);g-=creux(db-.006,.0007,32)*pointille(X,Y)*de
        cal=None
        if zip_ or bandes:
            cal=np.zeros(P.shape[:2]+(4,),'f4');cal[...,:3]=240
            if boudin:
                h_=np.clip(np.sin(np.pi*(w%1)),0,1);up=s_(.35,.95,(w%1) if 1 else 0)*(1-s_(.90,1.,w%1));up=np.where(man,h_**2,up);cal[...,3]=up*62;fo=np.exp(-(q*boudin/.0045)**2);k=fo>.12;cal[k,:3]=0;cal[k,3]=fo[k]*190
            if bandes:
                for o in(-.0085,.0085):q=np.where(man,np.abs(((a-BANDE)+np.pi)%(2*np.pi)-np.pi)*.05-0,9);
                ang=((a-BANDE)+np.pi)%(2*np.pi)-np.pi;s=ang*.052;k=man&((np.abs(s-.0085)<.0048)|(np.abs(s+.0085)<.0048))&(t<fin-cz);cal[k,3]=235
            if zip_:
                q=dev&~man&(np.abs(x)<.0075);g-=creux(np.where(dev&~man,np.abs(x)-.012,9),.002,40);de=q&(np.abs(x)<.0042);cal[q]=[22,22,24,255];den=(np.sin(y*2*np.pi/.0042)>0)^(x>0);cal[de]=[150,150,155,255];cal[de&den]=[70,70,74,255]
        return g,cal
    return d
BANDE=-np.pi/2
def capuche_baissee(h,pc):
    c=Champ('haut',(-.60,.80,-.22),(.60,1.60,.36),.006);X,Y,Z=c.X,c.Y,c.Z;B=c.flou(.008)
    a=np.arctan2(X,Z-.005);R=np.interp(np.abs(a),[0,.6,1.5,2.4,np.pi],[.083,.084,.088,.082,.078]);y0=np.interp(np.abs(a),[0,.5,1.2,2.1,np.pi],[1.448,1.468,1.503,1.497,1.482]);rr=np.interp(np.abs(a),[0,.5,1.2,2.1,np.pi],[.0165,.0175,.022,.031,.037]);r=np.hypot(X,Z-.005)
    ry=np.interp(np.abs(a),[0,1.2,2.1,np.pi],[1.2,1.25,1.5,1.9]);T_=np.sqrt(((r-R-rr*.55))**2+((Y-y0)/ry)**2)-rr;T_=nd.gaussian_filter(T_,1.0)
    v,f=plus_gros(*c.surface(T_));v,f=couper(v,f,trilin(c,B,v)-.0035);v,f=plus_gros(v,f)
    def d(P,N,X_,Y_):
        g=gris(P);a=np.arctan2(P[...,0],P[...,2]);g-=creux(a*.1,.0012,0);r=np.hypot(P[...,0],P[...,2]-.005);g-=34*s_(.092,.078,r)*(N[...,1]<.75);return g-creux(r-np.interp(np.abs(a),[0,1.2,2.4,np.pi],[.094,.103,.103,.103]),.0014,45)*(N[...,1]>.2),None
    h.piece(v,f,tour(0,0,.12),d,3600,900,ourlet=False,nom='capuche')
def trilin(c,A,v):return nd.map_coordinates(A,((v-c.o)/c.h).T,order=1,mode='nearest')
def capuche_mise(h):
    c=Champ('capuche',(-.24,1.36,-.20),(.24,1.88,.24),.005);X,Y,Z=c.X,c.Y,c.Z;B=np.minimum(c.flou(.012),c.flou(.026)-.002)
    e=.017+.012*s_(1.62,1.80,Y)+.014*s_(.0,-.10,Z)*s_(1.56,1.66,Y);F=nd.gaussian_filter(B-e,1.0);v,f=plus_gros(*c.surface(F))
    x,y,z=v.T;v,f=couper(v,f,v[:,1]-(1.462-.30*(v[:,2])));v,f=couper(v,f,.135-np.hypot(v[:,0],v[:,2]+.0)+np.where(v[:,1]>1.56,1,0))
    x,y,z=v.T;fr=np.interp(y,[1.44,1.52,1.58,1.66,1.74,1.83],[.13,.105,.072,.070,.092,.115]);w=(np.abs(x)/np.interp(y,[1.46,1.52,1.58,1.66,1.72,1.765],[.03,.052,.072,.076,.066,.034]));g=np.where((z>.03)&(y>1.475),np.maximum(w-1,(y-1.757)/.05),1);g=np.where((z>.03)&(y>1.475)&(y<1.50),np.maximum(g,(1.487-y)/.02),g);v,f=couper(v,f,g*.02);v,f=plus_gros(v,f)
    def d(P,N,X_,Y_):
        x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];g=gris(P);g-=creux(P[...,0],.0013,45)*(z<.05);w=x/np.interp(y,[1.46,1.52,1.58,1.66,1.72,1.765],[.03,.052,.072,.076,.066,.034]);k=np.maximum(w-1,(y-1.757)/.05);k=np.where((z>.0)&(y>1.47),k,9);return g-creux(k-.26,.03,55),None
    h.piece(v,f,tour(0,.02,.11),d,4600,1100,ep=.006,nom='capuche')
def cordons(h,y0=1.452,x0=.030,l=.13):
    V=[];F=[];c=Champ('haut',(-.60,.80,-.22),(.60,1.60,.36),.006);B=c.flou(.011)
    for s in(1,-1):
        p=np.array([s*x0,y0,0.]);n=0;L=[]
        for i in range(16):
            y=y0-l*i/15*(1 if s>0 else .88);x=s*(x0+.004*np.sin(i*.35));zs=np.arange(.02,.25,.001);q=np.c_[np.full(len(zs),x),np.full(len(zs),y),zs];k=trilin(c,B,q);z=zs[np.argmax(k>.0215)];L.append((x,y,z))
        L=nd.gaussian_filter1d(np.array(L),1.5,axis=0,mode='nearest');r=np.full(16,.0026);r[-2:]=.0034;o=len(V)
        for i,q in enumerate(L):
            for a in np.linspace(0,2*np.pi,7)[:-1]:V.append(q+np.array([np.cos(a),0,np.sin(a)])*r[i])
        for i in range(15):
            for j in range(6):a,b=o+i*6+j,o+i*6+(j+1)%6;F+=[(a,b,b+6),(a,b+6,a+6)]
        F+=[(o+90,o+90+j,o+91+j) for j in range(1,5)]
    V,F=np.array(V),np.array(F)
    if (np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]])@(V[F[0]].mean(0)-L[0]*[-1,1,1]))<0:F=F[:,::-1]
    return V,F
def sweat(h,mise=0,capuche=1):
    v,f,fin,bas,pc=corps_haut();h.piece(v,f,HAUT,dessin_haut(fin,bas,pc,poche=capuche),9000,2600)
    if capuche:(capuche_mise(h) if mise else capuche_baissee(h,pc))
def survet(h):
    v,f,fin,bas,pc=corps_haut(.014,.013);h.piece(v,f,HAUT,dessin_haut(fin,bas,pc,zip_=1,bandes=1),9000,2600);col_montant(h,.040)
def col_montant(h,H,e=.0115):
    c=Champ('haut',(-.60,.80,-.22),(.60,1.60,.36),.006);B=c.flou(.012);v,f=plus_gros(*c.surface(B-e-.004-.009*s_(1.525,1.475,c.Y+.35*c.Z)));pb=lambda z:1.462-.42*z;v,f=couper(v,f,v[:,1]-pb(v[:,2]));v,f=couper(v,f,1.523+H*.55-.18*v[:,2]-v[:,1]);v,f=couper(v,f,.112-np.hypot(v[:,0],v[:,2]-.01));v,f=plus_gros(v,f)
    def d(P,N,X,Y):
        g=gris(P);q=(N[...,2]>.3);g-=creux(np.where(q,P[...,0],9),.004,150);return g,None
    h.piece(v,f,tour(0,.01,.075),d,2600,700,ep=.005,nom='col')
def doudoune(h):
    v,f,fin,bas,pc=corps_haut(.021,.019,.885,boudin=.052);h.piece(v,f,HAUT,dessin_haut(fin,bas,pc,zip_=1,boudin=.052,cote=0),11000,3000,rug=.62);col_montant(h,.055,.020)
# ---------- le bas ----------
def jogging(h):
    c=Champ('bas',(-.34,.0,-.20),(.34,1.16,.24),.005);X,Y,Z=c.X,c.Y,c.Z;B=c.flou(.008);B=np.where(Y>.80,np.minimum(B,c.flou(.018)),B);CH=.0985;e=.0125+.008*s_(.80,.55,Y)*s_(CH+.02,.22,Y);e=e-.0065*s_(CH+.055,CH+.035,Y)-.006*s_(1.02,1.04,Y)
    e=e+.0035*np.sin(Y*75+np.arctan2(Z,np.abs(X)-.17)*1.4)*s_(.30,.14,Y)*s_(CH+.035,CH+.06,Y)
    cx=np.interp(Y,[.0,.07,.52,.80],[.196,.196,.154,.13]);cz=np.interp(Y,[0,.07,.52,.8],[.016,.014,.03,.0]);tube=np.hypot(np.abs(X)-cx,Z-cz)-np.interp(Y,[0,.07,.12,.2,.45,.62,.8],[.047,.047,.060,.069,.076,.083,.02]);F=np.minimum(B-e,tube)
    F=np.maximum(F,-(np.abs(X)-.0025+np.maximum(0,Y-.815)*3));v,f=c.surface(nd.gaussian_filter(F,.7));v,f=couper(v,f,v[:,1]-CH);v,f=couper(v,f,1.045+.040*s_(.06,-.12,v[:,2])-v[:,1]);v,f=plus_gros(v,f)
    def ch(k):return np.where(k[:,1]>.835,0,np.where(k[:,0]>0,1,2))
    def uv(k,P,q):
        if k==0:return tour(0,.01,.15)['uv'](0,P*[1,1,1],q)
        sx=1 if k==1 else -1;ax=lambda y:(sx*np.interp(y,[.0,.07,.52,.84],[.196,.196,.154,.13]),np.interp(y,[0,.07,.52,.84],[.016,.014,.03,.0]));f_=lambda R:(lambda a:np.arctan2(sx*(R[...,0]-a[0]),R[...,2]-a[1]))(ax(R[...,1]));a=f_(P);m=f_(q)[:,None];a=m+(a-m+np.pi)%(2*np.pi)-np.pi;return np.stack([a*.075*sx,-P[...,1]],-1)
    def d(P,N,X_,Y_):
        x,y,z=P[...,0],P[...,1],P[...,2];g=gris(P);cx=np.interp(y,[.0,.07,.52,.84,1.05],[.196,.196,.154,.10,.0]);cz=np.interp(y,[0,.07,.52,.84],[.016,.014,.03,.0]);a=np.arctan2(np.abs(x)-cx,z-cz);rb=y<CH+.045;ha=y>1.045+.040*s_(.06,-.12,z)-.042
        g=np.where(rb|ha,g-8+cotes(np.where(ha,np.arctan2(x,z)*.15,a*.045),.0046)*17,g);g-=creux(y-CH-.045,.0014,55);g-=creux(y-(1.003+.040*s_(.06,-.12,z)),.0014,55);r=np.hypot(np.abs(x)-cx,z-cz);s=(a-np.pi/2)*np.where(y>.84,.10,.085);s=np.where(np.abs(x)>cx,s,9)
        cal=np.zeros(P.shape[:2]+(4,),'f4');cal[...,:3]=240;k=((np.abs(s-.0085)<.0048)|(np.abs(s+.0085)<.0048))&~rb&~ha;cal[k,3]=235
        po=(z>.0)&(np.abs(x)>.09)&(y>.86)&(y<.99);g-=creux(np.where(po,np.abs(x)-(.115+(.99-y)*.38),9),.002,85);return g,cal
    h.piece(v,f,dict(choix=ch,uv=uv),d,12000,3200)
def jambe_axe(y):return .196,.016
# ---------- les pieds ----------
def pied():return Champ('pied',(.10,-.02,-.12),(.32,.36,.30),.003)
def deux(v,f):return np.vstack([v,v*[-1,1,1]]),np.vstack([f,f[:,::-1]+len(v)])
def empreinte(c,marge): # le contour du pied vu de dessus
    k=(c.Y[0,:,0]<.055)&(c.Y[0,:,0]>.004);return nd.gaussian_filter(np.min(c.flou(.006)[:,k],1),4)-marge
UVP=dict(choix=lambda c:np.where(c[:,0]>0,0,1),uv=lambda k,P,c:np.stack([(np.abs(P[...,0])-.2)*1.2*(1 if k==0 else -1)+P[...,2]*0+np.sign(np.abs(c[:,0:1])-.2)*np.maximum(0,.09-P[...,1])*0,P[...,2]*1.0-P[...,1]*.8],-1))
def forme_pied(c,e,ouv):
    B=np.minimum(c.flou(.007),c.flou(.016));orteils=s_(.10,.18,c.Z);D=nd.gaussian_filter(np.minimum(B,nd.grey_erosion(B,size=(7,3,7))*orteils+B*(1-orteils)),1.4);return D-e
def baskets(h):
    c=pied();E=empreinte(c,.0085)[:,None,:]*np.ones_like(c.X);U=np.maximum(forme_pied(c,.0085,0),.004-c.Y);U=np.maximum(U,-(c.Y-.012));pl=lambda z:np.interp(z,[-.10,-.05,.0,.045,.075],[.105,.090,.080,.098,.120])
    U=np.minimum(U,np.maximum(np.maximum(E+.004+.35*np.maximum(0,c.Y-.03),c.Y-.052-.02*s_(.06,-.05,c.Z)),.006-c.Y));v,f=plus_gros(*c.surface(nd.gaussian_filter(U,.8)));v,f=couper(v,f,v[:,1]-.0171);v,f=couper(v,f,pl(v[:,2])-v[:,1]);v,f=plus_gros(v,f)
    def d(P,N,X,Y):
        x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];g=gris(P);g-=creux(pl(z)-y-.012,.0012,50)*(z<.07);b=z-(.128-.9*np.maximum(0,.055-y)*0+(x-.2)**2*9);g-=creux(b,.0016,75);g-=creux(b+.005,.0007,35)*pointille(X,Y);lan=(np.abs(x-.203)<.022)&(z>.03)&(z<.125);g=np.where(lan,g-20,g);g-=creux(np.where((z>.02)&(z<.128)&(y>.04),np.abs(x-.203)-.022,9),.0014,85);g-=creux(z+.045+.25*(y-.05),.0014,60)*(y<.085);g-=creux(np.where(N[...,1]<.8,y-.040-.10*np.abs(z-.03),9),.0014,38);return g,None
    v,f=deux(v,f);h.piece(v,f,UVP,d,7000,1800,ep=.006,nom='basket')
    S=np.maximum(E-.0035-.004*np.sin(np.clip((c.Y)/.03,0,1)*np.pi),np.maximum(c.Y-(.027+.010*s_(.0,-.08,c.Z)+.010*s_(.15,.21,c.Z)),.0005-c.Y));v,f=plus_gros(*c.surface(nd.gaussian_filter(S,.7)));v,f=deux(v,f);h.piece(v,f,UVP,None,3600,900,couleur='#eeeeea',rug=.6,ourlet=False,nom='semelle')
    lacets(h,c,forme_pied(c,.0085,0),'#f2f2ee')
def lacets(h,c,F,coul,n=6,haut=0):
    V=[];G=[];zs=np.linspace(.115,.052,n)
    P=[(z,None) for z in zs] if not haut else [(None,y) for y in np.linspace(.10,.19,5)]
    for z,y in P:
        L=[]
        for x in np.linspace(.203-.021,.203+.021,9):
            if z is not None:ys=np.arange(.16,.02,-.001);q=np.c_[np.full(len(ys),x),ys,np.full(len(ys),z+(x-.203)*.12)]
            else:zz=np.arange(.16,-.02,-.001);q=np.c_[np.full(len(zz),x),np.full(len(zz),y),zz]
            k=trilin(c,F,q);i=np.argmax(k<.0016);L.append(q[i])
        L=np.array(L);o=len(V);nn=6
        for i,q in enumerate(L):
            t=L[min(i+1,8)]-L[max(i-1,0)];t/=np.linalg.norm(t);a=np.array([0,1,0.]) if z is not None else np.array([0,0,1.]);a=a-t*(a@t);a/=np.linalg.norm(a);b=np.cross(t,a)
            for w in np.linspace(0,2*np.pi,nn+1)[:-1]:V.append(q+a*np.cos(w)*.0019+b*np.sin(w)*.0034)
        for i in range(8):
            for j in range(nn):A,B=o+i*nn+j,o+i*nn+(j+1)%nn;G+=[(A,B+nn,B),(A,A+nn,B+nn)]
    V,G=np.array(V),np.array(G);t=trimesh.Trimesh(V,G,process=False)
    if t.volume<0:G=G[:,::-1]
    v,f=deux(V,G);h.piece(v,f,UVP,None,2000,700,couleur=coul,rug=.8,ourlet=False,nom='lacets')
def rangers(h):
    c=pied();E=empreinte(c,.0095)[:,None,:]*np.ones_like(c.X);D=forme_pied(c,.0100-.005*s_(.085,.12,c.Y),0);r=np.hypot(c.X-np.interp(c.Y,[.07,.24],[.196,.182]),c.Z-np.interp(c.Y,[.07,.24],[.018,.012]));D=np.minimum(D,np.maximum(np.maximum(r-np.interp(c.Y,[.07,.12,.24],[.046,.045,.050]),.07-c.Y),c.Y-.26));D=np.minimum(D,np.maximum(np.maximum(E+.003+.30*np.maximum(0,c.Y-.03),c.Y-.056),.006-c.Y))
    v,f=plus_gros(*c.surface(nd.gaussian_filter(D,1.3)));v,f=couper(v,f,v[:,1]-.02);v,f=couper(v,f,.225-v[:,1]);v,f=plus_gros(v,f)
    def d(P,N,X,Y):
        x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];g=gris(P);b=z-(.135+(x-.2)**2*9);g-=creux(b,.0016,80);g-=creux(b+.005,.0007,40)*pointille(X,Y);dv=(np.abs(x-.2)<.021)&(z>.03);g=np.where(dv&(b<0),g-26,g);g-=creux(np.where((z>.03)&(b<0),np.abs(x-.2)-.021,9),.0014,90);g-=creux(y-.205,.0014,70);g-=creux(z+.02+.2*(y-.05),.0014,60)*(y<.11);return g,None
    v,f=deux(v,f);h.piece(v,f,UVP,d,8000,2000,ep=.006,rug=.42,nom='cuir')
    dents=.0035*(np.sin(c.Z*2*np.pi/.016)>0)*(c.Y<.014);S=np.maximum(E-.005+dents,np.maximum(np.maximum(c.Y-.030,.0005-c.Y),np.minimum(.010-c.Y,np.abs(c.Z-.055)-.022)*-1*0-1));v,f=plus_gros(*c.surface(nd.gaussian_filter(S,.6)));v,f=deux(v,f);h.piece(v,f,UVP,None,5000,1200,couleur='#17171a',rug=.75,ourlet=False,nom='semelle');lacets(h,c,D,'#0c0c0e',5);
def gants(h):
    c=Champ('main',(.42,.94,.12),(.62,1.18,.40),.002);F=c.flou(.0022)-.0026;v,f=plus_gros(*c.surface(F));v,f=couper(v,f,(v-CO)@u2-(L2-.035));v,f=plus_gros(v,f)
    def d(P,N,X,Y):
        g=gris(P);t,a,r=bras(P);k=t-(L1+L2-.035);g-=creux(k-.012,.001,55);g-=creux(k-.03,.001,30);return g,None
    v,f=deux(v,f);h.piece(v,f,dict(choix=lambda c:np.where(c[:,0]>0,0,1),uv=lambda k,P,c:np.stack([(P[...,2]+np.abs(P[...,0])*.3)*(1 if k==0 else -1),-P[...,1]],-1)),d,9000,2200,ep=.002,rug=.6)
MODELES=dict(cagoule=cagoule,cagoule3=lambda h:cagoule(h,1),bonnet=bonnet,casquette=casquette,sweat=lambda h:sweat(h,0,0),capuche=lambda h:sweat(h,0),capuche_mise=lambda h:sweat(h,1),survet=survet,doudoune=doudoune,jogging=jogging,baskets=baskets,rangers=rangers,gants=gants)
