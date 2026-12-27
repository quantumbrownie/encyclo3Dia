from n5 import *
import cv2,os
def g(n,l,s,lo,hi):
    f=f'raw/{n}.npy'
    if not os.path.exists(f):np.save(f,vol(l,s,[int(q) for q in lo],[int(q) for q in hi]))
    return np.load(f)
b=np.array([475,49,141])*4-12;e=b+np.array([69,22,27])*4+24
m=g('m_out','mito_seg','s1',b,e);q=g('m_mem','mito-mem_seg','s1',b,e);r=g('m_ribo','mito-ribo_seg','s1',b,e) if 0 else None
print(m.shape,np.bincount(m.ravel()).argsort()[::-1][:4],(q>0).mean())
R=[]
for y in(40,55,70):R.append(np.dstack([(m[:,y]>0)*80,(q[:,y]>0)*255,(m[:,y]>0)*120]).astype(np.uint8))
b=np.array([2920,250,1760]);e=b+[190,170,150]
er=g('e_er','er_seg','s1',b,e);ri=g('e_ri','ribo_seg','s1',b,e);nu=g('e_nu','nucleus_seg','s1',b,e);mi=g('e_mi','mito_seg','s1',b,e);print('ribos',len(np.unique(ri))-1,'nuc',(nu>0).mean())
for y in(30,85,140):R.append(np.dstack([(nu[:,y]>0)*120,(er[:,y]>0)*200,((ri[:,y]>0)*255)|(mi[:,y]>0)*90]).astype(np.uint8))
R=[cv2.resize(cv2.copyMakeBorder(a,0,320-a.shape[0],0,190-a.shape[1],0),None,fx=2,fy=2,interpolation=0) for a in R]
cv2.imwrite('look.jpg',np.hstack(R))
