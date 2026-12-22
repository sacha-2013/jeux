import cv2,numpy as np
o='/home/claude/pnj_src/sortie/'
L=[cv2.imread(o+'peau.webp')[600:1500,1250:2048]]+[cv2.cvtColor(cv2.imread(o+n+'.webp',-1)[600:1500,1250:2048,3],cv2.COLOR_GRAY2BGR) for n in('levres','sourcils','barbe','crane','rousseur')]
cv2.imwrite('/tmp/p.png',np.vstack([np.hstack(L[:3]),np.hstack(L[3:])]))
