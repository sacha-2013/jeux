# Les animations déjà utilisées dans Assassin (Quaternius, CC0) : rotations des os DEF- + hauteur du bassin
import json,struct,numpy as np,gzip
OUT='/home/claude/pnj_src/sortie/'
def ouvrir(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[20+n+8:]
j,B=ouvrir('/home/claude/jeux/assassin/modeles/criminel.glb'); h,_=ouvrir('/home/claude/jeux/assassin/modeles/heros.glb'); print([a['name'] for a in h['animations']])
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    assert a['componentType']==5126; return np.frombuffer(B,'<f4',a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],c)
s=j['skins'][0];ib=acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); N=[j['nodes'][i]['name'] for i in s['joints']]
par={}
for i,n in enumerate(j['nodes']):
    for c in n.get('children',[]): par[c]=i
nom={i:j['nodes'][i]['name'] for i in s['joints']}
def quat(m):
    from math import sqrt
    w=sqrt(max(0,1+m[0,0]+m[1,1]+m[2,2]))/2;x=sqrt(max(0,1+m[0,0]-m[1,1]-m[2,2]))/2;y=sqrt(max(0,1-m[0,0]+m[1,1]-m[2,2]))/2;z=sqrt(max(0,1-m[0,0]-m[1,1]+m[2,2]))/2
    return [float(x*np.sign(m[2,1]-m[1,2]) if m[2,1]!=m[1,2] else x),float(y*np.sign(m[0,2]-m[2,0]) if m[0,2]!=m[2,0] else y),float(z*np.sign(m[1,0]-m[0,1]) if m[1,0]!=m[0,1] else z),float(w)]
os_=[]
for k,i in enumerate(s['joints']):
    m=np.linalg.inv(ib[k]); r=m[:3,:3]/np.linalg.norm(m[:3,:3],axis=0); nd=j['nodes'][i]
    os_.append(dict(n=N[k],p=nom.get(par.get(i)),pos=[round(float(x),5) for x in m[:3,3]],m=[round(float(x),6) for x in r.T.reshape(-1)],r=nd.get('rotation',[0,0,0,1]),t=nd.get('translation',[0,0,0])))
haut=par.get(s['joints'][0]); print('parent racine',j['nodes'][haut] if haut is not None else None, [ (o['n'],o['p']) for o in os_ if o['n'].startswith(('root','DEF-hips','DEF-spine','DEF-shoulder','DEF-thigh','DEF-neck'))])
FR={'Idle_Loop':'Debout','Idle_Talking_Loop':'Parler','Walk_Loop':'Marcher','Walk_Formal_Loop':'Marcher chic','Jog_Fwd_Loop':'Courir','Sprint_Loop':'Sprinter','Sitting_Idle_Loop':'Assis','Sitting_Talking_Loop':'Assis qui parle','Dance_Loop':'Danser','Interact':'Toucher','PickUp_Table':'Prendre un objet','Fixing_Kneeling':'Réparer à genoux','Crouch_Idle_Loop':'Accroupi','Crouch_Fwd_Loop':'Marcher accroupi','Push_Loop':'Pousser','Driving_Loop':'Conduire','Jump_Start':'Sauter','Jump_Loop':'En l\'air','Jump_Land':'Atterrir','Punch_Jab':'Coup de poing','Punch_Cross':'Coup croisé','Punch_Enter':'Poings en garde','Hit_Chest':'Touché au torse','Hit_Head':'Touché à la tête','Death01':'Tomber','Roll':'Roulade','Pistol_Idle_Loop':'Pistolet','Pistol_Aim_Neutral':'Viser','Pistol_Shoot':'Tirer','Pistol_Reload':'Recharger','Sword_Idle':'Arme en main','Sword_Attack':'Coup d\'arme','Idle_Torch_Loop':'Tenir une lampe','Sitting_Enter':'S\'asseoir','Sitting_Exit':'Se lever'}
blob=bytearray();A=[]
def met(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
def interp(t,T,Y,q):
    if len(T)==1: return np.repeat(Y,len(t),0)
    i=np.clip(np.searchsorted(T,t,side='right')-1,0,len(T)-2); f=np.clip((t-T[i])/(T[i+1]-T[i]),0,1)[:,None]; a=Y[i];b=Y[i+1].copy()
    if q: b[np.sum(a*b,1)<0]*=-1
    r=a+(b-a)*f; return r/np.linalg.norm(r,axis=1,keepdims=True) if q else r
for a in j['animations']:
    if a['name'] not in FR: continue
    dur=max(float(acc(x['input'])[-1,0]) for x in a['samplers']); fps=24; n=max(2,int(round(dur*fps))+1); t=np.linspace(0,dur,n); R=[];hip=None
    for c in a['channels']:
        o=nom.get(c['target']['node']); x=a['samplers'][c['sampler']]; 
        if o is None: continue
        T=acc(x['input'])[:,0];Y=acc(x['output'])
        if c['target']['path']=='rotation':
            q=interp(t,T,Y,1)
            if np.abs(q-q[0]).max()<1.5e-3: R.append([N.index(o),1,met(np.round(q[:1]*32767).astype('<i2'))])
            else:
                for i in range(1,n):
                    if np.dot(q[i],q[i-1])<0:q[i]*=-1
                R.append([N.index(o),n,met(np.round(q*32767).astype('<i2').T.copy())])
        elif c['target']['path']=='translation' and o=='DEF-hips': hip=interp(t,T,Y,0)
        elif c['target']['path']=='translation' and o=='root' and np.ptp(Y,axis=0).max()>.01: print('racine bouge',a['name'],np.ptp(Y,axis=0))
    A.append(dict(k=a['name'],n=FR[a['name']],d=round(dur,4),f=n,r=R,h=met(hip.astype('<f4'))))
A.sort(key=lambda a:list(FR).index(a['k']))
open(OUT+'anims.json','w').write(json.dumps(dict(os=os_,clips=A),ensure_ascii=False,separators=(',',':'))); z=gzip.compress(bytes(blob),9); open(OUT+'anims.bin','wb').write(z); print(len(blob),len(z),len(A))
