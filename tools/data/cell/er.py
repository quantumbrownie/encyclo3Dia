from cell import *
import cv2
from hi import g
e=org('er').astype(np.float32);w=(46,38,36);d=nd.uniform_filter(e,w);mt=nd.uniform_filter((raw('mito_seg')>0).astype(np.float32),w);nn=nd.uniform_filter(nuc.astype(np.float32),w);cc=nd.uniform_filter(C.astype(np.float32),w)
s=d-.6*mt-nn-(1-cc)*.6;c=np.array(np.unravel_index(s.argmax(),s.shape));print(c,d[tuple(c)],mt[tuple(c)],nn[tuple(c)],cc[tuple(c)])
b=(c-np.array(w)//2)*4;e_=b+np.array(w)*4;np.save('raw/erbox.npy',b)
for f in('e_er','e_ri','e_mi'):
    if os.path.exists(f'raw/{f}.npy'):os.remove(f'raw/{f}.npy')
er=g('e_er','er_seg','s1',b,e_);ri=g('e_ri','ribo_seg','s1',b,e_);mi=g('e_mi','mito_seg','s1',b,e_);print(er.shape,'ribos',len(np.unique(ri))-1)
R=[np.dstack([mi[:,y]*0,(er[:,y]>0)*170,((ri[:,y]>0)*255)|(mi[:,y]>0)*90]).astype(np.uint8) for y in(30,70,110)]
cv2.imwrite('look.jpg',cv2.resize(np.hstack(R),None,fx=3,fy=3,interpolation=0))
