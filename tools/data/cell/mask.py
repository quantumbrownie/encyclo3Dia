from cellpack import *
from skimage.segmentation import watershed
import cv2
pm=np.asarray(raw('pm_seg'))>0;nuc=np.asarray(raw('nucleus_seg'))
# drop faulty slices: whole z planes with far more membrane than their neighbours
s=pm.sum((0,1)).astype(float);md=nd.median_filter(s,15);bad=np.where(s>md*1.5)[0];print('bad z slices',bad)
pm[:,:,bad]=0
pm=nd.binary_opening(pm,np.ones((2,1,2)))
Y=pm.shape[1];any_=pm.any(1);bot=np.where(any_,Y-1-pm[:,::-1].argmax(1),np.nan);top=np.where(any_,pm.argmax(1),np.nan)
org=np.zeros_like(pm)
for l in('er_seg','mito_seg','golgi_seg','nucleus_seg'):org|=np.asarray(raw(l))>0
org[:,:,bad]=0;org=nd.binary_opening(org,np.ones((2,2,2)))
oa=org.any(1);ob=np.where(oa,Y-1-org[:,::-1].argmax(1),-1);ot=np.where(oa,org.argmax(1),Y)
def med(a,k):
    v=np.isfinite(a);i=nd.distance_transform_edt(~v,return_distances=False,return_indices=True);b=a[tuple(i)];return nd.median_filter(b,k)
B=med(bot,(15,13));T=med(top,(15,13));B=np.maximum(B,nd.maximum_filter(ob,3)+1);T=np.minimum(T,nd.minimum_filter(ot,3)-1)
B=nd.gaussian_filter(nd.median_filter(B,9),2.2);T=nd.gaussian_filter(nd.median_filter(T,15),4);th=B-T
print('thickness nm',np.percentile(th*32,[1,25,50,75,99]))
mk=np.zeros(th.shape,int);n2=nuc.max(1)
for k,i in((1,1),(2,3),(3,2)):
    m=n2==i;mk[nd.binary_erosion(m,iterations=4)]=k
mk[1480:,:14]=4
ws=watershed(-nd.gaussian_filter(th,4),mk);
np.savez('raw/hf.npz',B=B,T=T,ws=ws)
im=(np.clip(th/170,0,1)*255).astype(np.uint8);im=cv2.applyColorMap(im,cv2.COLORMAP_VIRIDIS);im[ws!=1]//=3
cv2.imwrite('look.jpg',cv2.resize(im.transpose(1,0,2),(1125,780)))
