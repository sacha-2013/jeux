import numpy as np,trimesh
from scipy.spatial import cKDTree
def sdf(obj,o,h,d):
    m=trimesh.load(obj,process=False,force='mesh');m.merge_vertices();np.random.seed(1)
    P,f=trimesh.sample.sample_surface(m,900000);N=m.face_normals[f]
    G=np.stack(np.meshgrid(*[o[i]+h*np.arange(d[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3)
    D,i=cKDTree(P).query(G,distance_upper_bound=.12,workers=2);ok=i<len(P);S=np.full(len(G),.12)
    # signe : parite des traversees le long de z
    ins=np.zeros(d,bool);T=m.triangles
    for t in T:
        a,b,c=t+[1.37e-6,2.11e-6,0];x0,x1=min(a[0],b[0],c[0]),max(a[0],b[0],c[0]);y0,y1=min(a[1],b[1],c[1]),max(a[1],b[1],c[1])
        i0,i1=int(np.ceil((x0-o[0])/h)),int(np.floor((x1-o[0])/h));j0,j1=int(np.ceil((y0-o[1])/h)),int(np.floor((y1-o[1])/h))
        for I in range(max(i0,0),min(i1,d[0]-1)+1):
            for J in range(max(j0,0),min(j1,d[1]-1)+1):
                x,y=o[0]+h*I,o[1]+h*J;det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
                if abs(det)<1e-14:continue
                u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det
                if u<0 or v<0 or u+v>1:continue
                k=int(np.ceil((u*a[2]+v*b[2]+(1-u-v)*c[2]-o[2])/h));ins[I,J,max(k,0):]^=True
    S[ok]=D[ok];S=S.reshape(d);S[ins]*=-1
    return S.astype(np.float32),m
