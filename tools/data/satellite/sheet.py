# Contact sheet for checking photos: python3 tools/data/satellite/sheet.py sheet.jpg 350 sydney london
import cv2,numpy as np,sys
R=[]
for f in sys.argv[3:]:
    a=[cv2.imread(f'work/satellite/{f}-{k}.png') for k in'ab'];w=int(sys.argv[2])
    if a[0] is None or a[1] is None:continue
    x=np.hstack([cv2.resize(q,(w,w),interpolation=cv2.INTER_AREA) for q in a]);cv2.putText(x,f,(6,20),0,.6,(0,0,0),4);cv2.putText(x,f,(6,20),0,.6,(255,255,255),1);R.append(x)
n=max(1,1400//(2*w));R+=[np.zeros_like(R[0])]*(-len(R)%n);cv2.imwrite(sys.argv[1],np.vstack([np.hstack(R[i:i+n]) for i in range(0,len(R),n)]))
