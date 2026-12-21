# Un PNJ exporté par l'outil → un « skin » pour Assassin : une seule image, 2 niveaux de détail, même squelette, sans animations (celles du jeu servent).
# python3 skin_jeu.py entree.glb criminel.glb sortie.glb
import sys,json,struct,io,subprocess,numpy as np
from PIL import Image
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:]
    def a(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);k=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0)
        if st and st!=t.itemsize*k: r=np.stack([np.frombuffer(s.b,t,k,o+q*st) for q in range(a['count'])])
        else: r=np.frombuffer(s.b,t,a['count']*k,o).reshape(-1,k)
        if a.get('normalized'): r=r/np.iinfo(t).max
        return r
def mat(n):
    if 'matrix' in n:return np.array(n['matrix'],float).reshape(4,4).T
    x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);M=np.eye(4);M[:3,:3]=R*np.array(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
g=G(sys.argv[1]);J=g.j;N=J['nodes'];par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
def monde(i):
    M=mat(N[i])
    while i in par:i=par[i];M=mat(N[i])@M
    return M
sk=J['skins'][0];jt=sk['joints'];rang={n:i for i,n in enumerate(jt)};ibm=g.a(sk['inverseBindMatrices']);tete=next(i for i,n in enumerate(jt) if N[n].get('name')=='DEF-head')
S=1024;srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055);lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def image(i):return Image.open(io.BytesIO(g.b[J['bufferViews'][J['images'][i]['bufferView']].get('byteOffset',0):][:J['bufferViews'][J['images'][i]['bufferView']]['byteLength']])).convert('RGBA')
pc=[]
for i,n in enumerate(N):
    if 'mesh' not in n:continue
    for p in J['meshes'][n['mesh']]['primitives']:
        A=p['attributes'];P=g.a(A['POSITION']).astype(float);Q=g.a(A['NORMAL']).astype(float);U=g.a(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(P),2));I=g.a(p['indices']).ravel().astype(int);m=J['materials'][p['material']]
        if 'COLOR_0' in A:print('ATTENTION couleurs par point ignorées',m.get('name'))
        if 'skin' in n:
            s2=J['skins'][n['skin']];r=np.array([rang[x] for x in s2['joints']]);a=r[g.a(A['JOINTS_0']).astype(int)];w=g.a(A['WEIGHTS_0']).astype(float)
        else:
            M=monde(i);P=P@M[:3,:3].T+M[:3,3];Q=Q@np.linalg.inv(M[:3,:3]);Q/=np.linalg.norm(Q,axis=1,keepdims=True)+1e-9;a=np.zeros((len(P),4),int);a[:,0]=tete;w=np.zeros((len(P),4));w[:,0]=1
        pc.append(dict(P=P,Q=Q,U=U,I=I,a=a,w=w,m=m,nom=m.get('name','')))
# ---------- la peau rentre de 1,8 cm sous les habits (sauf au bord : col, manches) : elle ne ressort plus dans les mouvements
from scipy.spatial import cKDTree
H=[q for q in pc if q['nom'].startswith('vetement')];hp=np.concatenate([q['P'] for q in H]);bo=[]
for q in H:
    _,w=np.unique(np.round(q['P'],4),axis=0,return_inverse=True);w=w.ravel();f=w[q['I'].reshape(-1,3)];E=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u,n=np.unique(E,axis=0,return_counts=True);bo.append(q['P'][np.isin(w,u[n==1].ravel())])
bo=np.concatenate(bo);TB=cKDTree(bo) if len(bo) else None;TH=cKDTree(hp)
for q in pc:
    if q['nom']!='peau':continue
    d,i=TH.query(q['P'],k=6);v=hp[i]-q['P'][:,None];dehors=((v*q['Q'][:,None]).sum(-1)>-.012).any(1);b=TB.query(q['P'])[0] if TB else np.full(len(d),1.);t=np.clip((b-.012)/.03,0,1);t=t*t*(3-2*t)*(d[:,0]<.045)*dehors;q['P']=q['P']-q['Q']*(.018*t)[:,None];print('peau rentrée :',int((t>.5).sum()),'/',len(t))
# ---------- une seule image : chaque matière a sa case, coupée au plus juste
def taille(n):
    if n=='peau':return 512,512
    if 'T-shirt' in n or 'weat' in n or 'oudoune' in n or 'este' in n or 'apuche' in n:return 512,512
    if 'Pantalon' in n or 'Jogging' in n:return 512,320
    if 'cheveux_meches' in n:return 256,192
    if 'askets' in n or 'angers' in n:return 256,192
    if 'oeil' in n:return 96,96
    if 'cils' in n:return 64,32
    if 'cheveux_dessous' in n:return 192,192
    return 128,128
K={}
for q in pc:
    b=q['m'].get('pbrMetallicRoughness',{});t=b.get('baseColorTexture');c=tuple(np.round(b.get('baseColorFactor',[1,1,1,1]),4));k=(t['index'] if t else -1,c,q['m'].get('alphaMode','OPAQUE'));q['k']=k
    e=K.setdefault(k,dict(nom=q['nom'],lo=np.array([9.,9]),hi=np.array([-9.,-9])))
    if t:e['lo']=np.minimum(e['lo'],np.clip(q['U'],0,1).min(0));e['hi']=np.maximum(e['hi'],np.clip(q['U'],0,1).max(0))
at=np.zeros((S,S,4),np.uint8);at[...,3]=255;L=[]
for k,e in K.items():L.append((k,e,*(taille(e['nom']) if k[0]>=0 else (16,16))))
L.sort(key=lambda x:(-x[3],-x[2]));libre=[(0,0,S,S)]
for k,e,w,h in L:
    libre.sort(key=lambda r:(r[3]-h if r[3]>=h else 9e9,r[2]));z=next((r for r in libre if r[2]>=w and r[3]>=h),None);assert z,('plus de place',e['nom'],libre);libre.remove(z);x,y,W,H=z
    if W-w>H-h:libre+=[(x+w,y,W-w,H),(x,y+h,w,H-h)]
    else:libre+=[(x+w,y,W-w,h),(x,y+h,W,H-h)]
    libre=[r for r in libre if r[2]>7 and r[3]>7];pad=4;f=np.array(k[1])
    if k[0]>=0:
        im=image(J['textures'][k[0]].get('source',J['textures'][k[0]].get('extensions',{}).get('EXT_texture_webp',{}).get('source')));iw,ih=im.size;a0=e['lo']*[iw,ih];b0=e['hi']*[iw,ih];ew=(b0-a0)/(np.array([w,h])-2*pad);box=(a0[0]-pad*ew[0],a0[1]-pad*ew[1],b0[0]+pad*ew[0],b0[1]+pad*ew[1])
        px=np.array(im);al=px[...,3:]/255.
        if k[2]!='OPAQUE':  # la couleur déborde sous la transparence : pas de liseré
            moy=(px[...,:3]*al).sum((0,1))/max(1,al.sum());px=np.concatenate([(px[...,:3]*al+moy*(1-al)).astype(np.uint8) if k[2]=='BLEND' else np.where(al>.05,px[...,:3],moy).astype(np.uint8),px[...,3:]],-1)
        ag=int(np.ceil(max(ew.max(),1)*pad))+2;px=np.pad(px,((ag,ag),(ag,ag),(0,0)),'edge');im=Image.fromarray(px).crop(tuple(int(round(v+ag)) for v in box)).resize((w,h),Image.LANCZOS);v=np.array(im)/255.;v[...,:3]=np.clip(srgb(lin(v[...,:3])*f[:3]),0,1)
        if k[2]=='OPAQUE':v[...,3]=1
        elif k[2]=='MASK':v[...,3]=np.clip(v[...,3]*1.25,0,1)
        e['lo_']=e['lo'];e['ech']=(np.array([w,h])-2*pad)/np.maximum(e['hi']-e['lo'],1e-6);e['o']=np.array([x+pad,y+pad])
    else:v=np.ones((h,w,4));v[...,:3]=srgb(f[:3]);e['ech']=None;e['o']=np.array([x+w/2,y+h/2])
    at[y:y+h,x:x+w]=np.round(v*255)
P=[];Q=[];U=[];AJ=[];W=[];parts=[];o=0
for q in pc:
    e=K[q['k']];u=np.tile(e['o'],(len(q['P']),1)).astype(float)
    if e['ech'] is not None:u=e['o']+(np.clip(q['U'],0,1)-e['lo'])*e['ech']
    P.append(q['P']);Q.append(q['Q']);U.append(u/S);AJ.append(q['a']);W.append(q['w']);parts.append((q['I']+o).tolist());o+=len(q['P'])
P,Q,U,AJ,W=[np.concatenate(x) for x in(P,Q,U,AJ,W)];P.astype('<f4').tofile('/tmp/p.bin');np.c_[Q,U].astype('<f4').tofile('/tmp/a.bin')
def but(n,t,l):
    if l==0:
        for k,v in(('oeil',160),('langue',0),('dents',60),('cils',120),('T-shirt',2600),('Pantalon',2200),('askets',900),('angers',900),('Gants',900),('Bonnet',600),('cheveux_dessous',2200),('cheveux_meches',1500),('barbe',900),('sourcils',300)):
            if k in n:return min(t,v)
        return min(t,1500)
    for k,v in(('oeil',24),('langue',0),('dents',0),('cils',0),('T-shirt',700),('Pantalon',600),('askets',160),('angers',160),('Gants',200),('Bonnet',160),('cheveux_dessous',500),('cheveux_meches',250),('barbe',150),('sourcils',60)):
        if k in n:return min(t,v)
    return min(t,350)
json.dump(dict(parts=parts,lods=[[(i,but(q['nom'],len(q['I'])//3,l)) for i,q in enumerate(pc)] for l in(0,1)]),open('/tmp/lod.json','w'));print(subprocess.run(['node','lod.mjs'],capture_output=True,text=True));R=json.load(open('/tmp/lod_r.json'))
# ---------- le bassin : comment l'outil a adapté sa hauteur (mesuré sur « Attente »)
def bassin(h,nom):
    a=next(a for a in h.j['animations'] if a['name']==nom);c=next(c for c in a['channels'] if c['target']['path']=='translation' and h.j['nodes'][c['target']['node']].get('name')=='DEF-hips');return h.a(a['samplers'][c['sampler']]['output'])
c=G(sys.argv[2]);x,y=bassin(c,'Idle_Loop'),bassin(g,'Attente');k=float((y[:,1]@x[:len(y),1])/(x[:len(y),1]@x[:len(y),1])) if len(x)==len(y) else float(y[0,1]/x[0,1]);db=float(np.mean(y[:,2])/k-np.mean(x[:,2]));print('bassin',k,db)
# ---------- écrire
B=bytearray();out=dict(asset=dict(version='2.0',generator='skin_jeu.py'),extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],scene=0,bufferViews=[],accessors=[])
def vue(d,cible=None):
    while len(B)%4:B.append(0)
    v=dict(buffer=0,byteOffset=len(B),byteLength=len(d));B.extend(d);out['bufferViews'].append({**v,**({'target':cible} if cible else {})});return len(out['bufferViews'])-1
def acc(a,ct,ty,cible=None,**k):
    out['accessors'].append(dict(bufferView=vue(a.astype(CT[ct]).tobytes(),cible),componentType=ct,count=len(a),type=ty,**k));return len(out['accessors'])-1
osn=[i for i,n in enumerate(N) if n.get('name') and (i in rang or n['name']=='root')];num={i:k for k,i in enumerate(osn)};nn=[]
for i in osn:
    n=N[i];nn.append({k:v for k,v in dict(name=n['name'],translation=n.get('translation'),rotation=n.get('rotation'),scale=n.get('scale'),children=[num[c] for c in n.get('children',[]) if c in num]).items() if v})
rac=[num[i] for i in osn if par.get(i) not in num];ibt=acc(ibm,5126,'MAT4');ms=[]
for l,I in enumerate(R):
    I=np.array(I);ut,inv=np.unique(I,return_inverse=True);p=P[ut];ww=np.round(W[ut]*255);ww[np.arange(len(ww)),ww.argmax(1)]+=255-ww.sum(1)
    ms.append(dict(name=f'skin_{l}',primitives=[dict(attributes=dict(POSITION=acc(p,5126,'VEC3',34962,min=p.min(0).tolist(),max=p.max(0).tolist()),NORMAL=acc(np.c_[np.round(Q[ut]*127),np.zeros(len(ut))],5120,'VEC3',34962,normalized=True) if 0 else acc(Q[ut],5126,'VEC3',34962),TEXCOORD_0=acc(np.clip(np.round(U[ut]*65535),0,65535),5123,'VEC2',34962,normalized=True),JOINTS_0=acc(AJ[ut],5121,'VEC4',34962),WEIGHTS_0=acc(ww,5121,'VEC4',34962,normalized=True)),indices=acc(inv.ravel(),5123 if len(ut)<65536 else 5125,'SCALAR',34963),material=0)]));nn.append(dict(name=f'skin_{l}',mesh=l,skin=0))
fi=io.BytesIO();Image.fromarray(at).save(fi,'WEBP',quality=88,method=6,exact=True);Image.fromarray(at).save(sys.argv[3]+'.png')
e=next(n for n in N if n.get('extras',{}).get('type')=='pnj')['extras'];nn.append(dict(name='PNJ',children=rac+[len(osn),len(osn)+1],extras=dict(type='skin',nom=e['nom'],genre=e['genre'],age=e['age'],taille=e['taille'],bassinK=k,bassinD=db)))
out.update(nodes=nn,scenes=[dict(nodes=[len(nn)-1])],skins=[dict(joints=[num[x] for x in jt],inverseBindMatrices=ibt)],meshes=ms,materials=[dict(name='skin',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.82),alphaMode='MASK',alphaCutoff=.4,doubleSided=True)],textures=[dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=0)))],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],images=[dict(mimeType='image/webp',bufferView=vue(fi.getvalue()))])
while len(B)%4:B.append(0)
out['buffers']=[dict(byteLength=len(B))];js=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4);open(sys.argv[3],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(B))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(B),b'BIN\0')+B);print(sys.argv[3],(28+len(js)+len(B))//1024,'Ko')
