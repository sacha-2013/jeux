# Lisse le buste du mannequin femme (forme générale, comme sous une brassière) pour servir de support aux vêtements
import numpy as np,sys,cv2
f=sys.argv[1]; L=open(f).read().split('\n'); V=np.array([[float(x) for x in l.split()[1:]] for l in L if l.startswith('v ')]); F=np.array([[int(x)-1 for x in l.split()[1:]] for l in L if l.startswith('f ')])
s=lambda a,b,v: np.clip((v-a)/(b-a),0,1)
x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]; m=s(1.125,1.185,y)*s(1.36,1.28,y)*s(.15,.12,x)*s(-.02,.03,z)
from scipy.sparse import coo_matrix,diags
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);E=np.vstack([E,E[:,::-1]]); A=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(len(V),)*2).tocsr();A.data[:]=1; A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
# la surface de devant, vue comme un relief z(x,y), floutée à l'échelle d'une brassière
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.interpolate import griddata
gx,gy=np.meshgrid(np.linspace(-.2,.2,161),np.linspace(.95,1.45,201)); d=(z>-.02)&(x<.2)&(y>.93)&(y<1.47); Z=griddata(V[d][:,:2],V[d][:,2],(gx,gy),method='linear'); Z=np.where(np.isnan(Z),griddata(V[d][:,:2],V[d][:,2],(gx,gy),method='nearest'),Z)
B=gaussian_filter(Z,10)+.007; zz=map_coordinates(B,[(y-.95)/.0025,(V[:,0]+.2)/.0025],order=1,mode='nearest'); W=V.copy(); k=m*m*(3-2*m); W[:,2]=z*(1-k)+zz*k
a,b,c=W[F[:,0]],W[F[:,1]],W[F[:,2]]; n=np.cross(b-a,c-a); N=np.zeros_like(W); [np.add.at(N,F[:,q],n) for q in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
i=iter(W); open(f,'w').write('\n'.join('v %.5f %.5f %.5f'%tuple(next(i)) if l.startswith('v ') else l for l in L))
im=np.full((700,1000,3),200,'u1')
for ox,ry in((250,0),(750,.9)):
    R=np.array([[np.cos(ry),0,np.sin(ry)],[0,1,0],[-np.sin(ry),0,np.cos(ry)]]);Q=W@R.T;a,b,c=Q[F[:,0]],Q[F[:,1]],Q[F[:,2]];M=N[F].mean(1)@R.T;fz=np.cross(b-a,c-a)[:,2]
    for k in np.argsort((a+b+c)[:,2]):
        if fz[k]>0: cv2.fillConvexPoly(im,np.stack([ox+Q[F[k],0]*650,1150-Q[F[k],1]*650],1).astype('i4'),[float(np.clip(60+170*M[k,2],0,255))]*3)
cv2.imwrite('/tmp/man.png',im)
