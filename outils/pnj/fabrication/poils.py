# Range les coiffures, barbes, sourcils, tissus, motifs et détails de peau faits avec ChatGPT, en version légère. python3 poils.py DOSSIER_PERSONNAGES DOSSIER_PEAU
import sys,json,struct,io,glob,os,gzip,hashlib,numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
P,S=sys.argv[1],sys.argv[2];O='../donnees/';[os.makedirs(O+d,exist_ok=True) for d in('poils','tissus','motifs','peau','vig')]
CT={5120:'b',5121:'B',5122:'h',5123:'H',5125:'I',5126:'f'}
def lire(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=28+n
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];w={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];q=o+v.get('byteOffset',0)+a.get('byteOffset',0);assert not v.get('byteStride') or v['byteStride']==w*np.dtype(CT[a['componentType']]).itemsize
        return np.frombuffer(b,CT[a['componentType']],a['count']*w,q).reshape(-1,w)
    ims=[]
    for i in j['images']:v=j['bufferViews'][i['bufferView']];q=o+v.get('byteOffset',0);ims.append(Image.open(io.BytesIO(b[q:q+v['byteLength']])))
    R=[]
    for m in j['meshes']:
        for p in m['primitives']:
            M=j['materials'][p['material']];t=j['textures'][M['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
            R.append((acc(p['attributes']['POSITION']).astype(float),acc(p['attributes']['NORMAL']).astype(float),acc(p['attributes']['TEXCOORD_0']).astype(float),acc(p['indices']).reshape(-1,3).astype(int),ims[t],M.get('alphaMode')=='MASK'))
    return R
TX={}
def texture(im,alpha):
    h=hashlib.md5(im.tobytes()).hexdigest()[:6]
    if h not in TX:
        a=np.asarray(im.convert('RGBA')).astype(float);l=a[...,:3].mean(2);w=a[...,3]>100 if alpha else np.ones(l.shape,bool);l=np.clip(l/l[w].mean()*(172 if alpha else 150),0,255)
        if alpha: l=np.where(a[...,3]>8,l,172)
        q=Image.fromarray(np.dstack([l,l,l,a[...,3]]).astype(np.uint8));W=1024 if im.width>1024 else 512;q=q.resize((W,W*im.height//im.width),Image.LANCZOS);q=q if alpha else q.convert('RGB');q.save(O+f'poils/t_{h}.webp',quality=82,method=6,exact=True);TX[h]=1
    return h
cat=[]
for f in sorted(glob.glob(P+'/0[12]_*/*/*.glb')):
    n=os.path.basename(f)[:-4];g='sourcils' if 'sourcils' in n else 'barbe' if any(k in n for k in('barbe','bouc_','moustache')) or n.endswith('bouc') else 'cheveux'
    if g=='sourcils' and n.startswith('femme'):continue
    ref=int(n.startswith('homme'));R=lire(f);top=max(r[0][:,1].max() for r in R);yc=1.68 if ref else 1.565;pcs=[];rng=np.random.default_rng(4)
    for V,N,U,F,im,al in R:
        # normale : vers l'extérieur de la tête → plus jamais de mèches noires ; chaque face regarde dehors
        c=np.stack([V[:,0]*0,np.minimum(V[:,1],yc),V[:,0]*0+.045],1);rad=V-c;rad/=np.linalg.norm(rad,axis=1,keepdims=True)+1e-9
        N=np.where((N*rad).sum(1,keepdims=True)<0,-N,N);k=.45 if al else .3;N=N*(1-k)+rad*k;N/=np.linalg.norm(N,axis=1,keepdims=True)
        fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);inv=(fn*N[F].mean(1)).sum(1)<0;F=np.where(inv[:,None],F[:,[0,2,1]],F)
        ar=np.linalg.norm(fn,axis=1)>1e-12;F=F[ar]
        if al: # mèches mélangées : prendre le début de la liste = la version légère
            e=np.vstack([F[:,[0,1]],F[:,[1,2]]]);_,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2),directed=False);o=rng.permutation(lab.max()+1);F=F[np.argsort(o[lab[F[:,0]]],kind='stable')]
        u,i=np.unique(F.ravel(),return_index=True);ordre=F.ravel()[np.sort(i)];q=np.full(len(V),-1);q[ordre]=np.arange(len(ordre));F=q[F];V,N,U=V[ordre],N[ordre],U[ordre]
        pcs.append((V,N,U,F,texture(im,al),al))
    h={'p':[],'ref':ref};bl=bytearray()
    def met(a):
        while len(bl)%4:bl.append(0)
        o=len(bl);bl.extend(np.ascontiguousarray(a).tobytes());return o
    for V,N,U,F,t,al in pcs:
        mn=V.min(0);e=(V.max(0)-mn).max()/65535;um=U.min(0);ue=(U.max(0)-um).max()/65535
        h['p'].append(dict(n=len(V),f=len(F)*3,mn=mn.round(6).tolist(),e=float(e),um=um.round(6).tolist(),ue=float(ue),P=met(np.round((V-mn)/e).astype('<u2').T),N=met(np.round(N*127).astype('i1').T),U=met(np.round((U-um)/ue).astype('<u2').T),I=met(F.astype('<u2')),t=t,m=int(al)))
    j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);z=gzip.compress(struct.pack('<I',len(j))+j+bytes(bl),9);open(O+f'poils/{n}.bin','wb').write(z)
    a=glob.glob(P+f'/0[12]_*/Apercus/{n}_{"face" if g!="cheveux" else "profil"}.png')[0];Image.open(a).convert('RGB').resize((160,160),Image.LANCZOS).save(O+f'vig/{n}.webp',quality=78);cat.append((g,n,len(z)//1024,sum(len(p[3]) for p in pcs)))
print(*cat,sep='\n');print({t:os.path.getsize(O+f'poils/t_{t}.webp')//1024 for t in TX})
for f in sorted(glob.glob(P+'/03_Tissus/*.png')):
    n=os.path.basename(f)[:-4];im=Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS);a=np.asarray(im).astype(float);m=a.mean((0,1));bd=max(np.abs(a[0]-a[-1]).mean(),np.abs(a[:,0]-a[:,-1]).mean());vo=np.abs(np.diff(a,axis=0)).mean()
    im.resize((160,160),Image.LANCZOS).save(O+f'vig/{n}.webp',quality=78)
    if n not in('camouflage','carreaux','rayures'):l=a.mean(2);l=l/l.mean();l=np.clip(1+(l-1)*(1.0 if m.mean()>90 else .8),0,1.25)*204;im=Image.fromarray(l.astype(np.uint8)).convert('RGB')
    im.save(O+f'tissus/{n}.webp',quality=80);print(n,'#%02x%02x%02x'%tuple(int(x) for x in m),'raccord',round(bd,1),'voisin',round(vo,1),os.path.getsize(O+f'tissus/{n}.webp')//1024)
def image(f,d,W):
    im=Image.open(f).convert('RGBA');b=im.getchannel('A').point(lambda x:255 if x>12 else 0).getbbox();c=max(b[2]-b[0],b[3]-b[1]);x,y=(b[0]+b[2])//2,(b[1]+b[3])//2;q=Image.new('RGBA',(c+8,c+8));q.paste(im.crop((x-c//2-4,y-c//2-4,x+c//2+4,y+c//2+4)),(0,0));q=q.resize((W,W),Image.LANCZOS);q.save(d,quality=84,method=6);return os.path.getsize(d)//1024
print([image(f,O+'motifs/'+os.path.basename(f)[3:-4]+'.webp',1024) for f in sorted(glob.glob(P+'/05_Motifs/*.png'))])
for d,p,W in(('Tatouages','t',512),('Cicatrices','c',256),('Grains','g',160)):print(d,[image(f,O+'peau/'+p+os.path.basename(f)[:-4]+'.webp',W) for f in sorted(glob.glob(S+'/07_Peau/'+d+'/*.png'))])
