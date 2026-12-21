# Des sourcils plus fins pour les femmes, à partir de sourcils.webp. python3 sourcils_femme.py DOSSIER_DONNEES
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
D=sys.argv[1].rstrip('/')+'/';im=np.asarray(Image.open(D+'sourcils.webp').convert('RGBA')).astype(np.float32);A=im[...,3];O=im.copy();O[...,3]=0;ys=np.flatnonzero(A.max(1)>8);x=np.arange(A.shape[1],dtype=np.float32)
cx=np.array([(A[y]*x).sum()/max(A[y].sum(),1) for y in ys]);L,n=nd.label(A.max(1)>8);cg=np.zeros(len(ys))
for i in range(1,n+1):
    k=L[ys]==i;cg[k]=nd.gaussian_filter1d(cx[k],6,mode='nearest')
for y,c in zip(ys,cg):O[y,:,3]=np.interp(c+(x-c)/.60,x,nd.gaussian_filter1d(A[y],.5))
Image.fromarray(O.clip(0,255).astype(np.uint8)).save(D+'sourcils_f.webp',quality=90,method=6,exact=True)
