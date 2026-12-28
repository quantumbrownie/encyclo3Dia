# Turns work/land/*.npy from get.py into site/img/earth/land_colour.jpg: longitude/latitude, 4096 x 2048.
# Every pixel gets the same treatment, so places can be compared: haze off, reflected light x GAIN, a soft shoulder for snow, then the sRGB curve.
# The colour carries on past the coast, so no sea shows at the edges when the page draws land over it.
import glob,sys
import cv2,numpy as np
G=12;W,H=4096,2048;GAIN=float(sys.argv[1]) if len(sys.argv)>1 else 1.7
A=np.zeros((180*G,360*G,4),np.float32)
for f in glob.glob('work/land/*.npy'):
    n=f[-11:-4];la=int(n[1:3])*(1 if n[0]=='N' else -1);lo=int(n[4:7])*(1 if n[3]=='E' else -1);y,x=(89-la)*G,(lo+180)*G;A[y:y+G,x:x+G]=np.load(f)
rgb,has=A[...,:3]/1e4,A[...,3]
# Thin haze is left over rainforest and other cloudy places: it makes leaves look blue-grey. Leaves reflect less blue than red,
# so where a green pixel has more, take off the haze that explains it (haze is strongest in blue, weaker in green and red).
r,g,b=rgb[...,0],rgb[...,1],rgb[...,2];leaf=np.clip((g/np.maximum(r,1e-4)-1)/.12,0,1)*np.clip((.14-b)/.04,0,1);haze=np.clip((b-.9*r)/.37,0,.06)*leaf
rgb=np.maximum(rgb-haze[...,None]*np.array([.7,.85,1],np.float32),.004)
relief=cv2.resize(cv2.imread('site/img/earth/relief.jpg')[...,::-1],(360*G,180*G),interpolation=cv2.INTER_AREA).astype(np.float32)
water=relief[...,2]-relief[...,0];w=np.where((has>.5)&(water<36),1,0).astype(np.float32)   # land with data, away from the painted sea and lakes
# fill sea and gaps from the nearest land, finest first
P=[(rgb*w[...,None],w)]
while min(P[-1][1].shape)>4:c,m=P[-1];s=(max(1,m.shape[1]//2),max(1,m.shape[0]//2));P.append((cv2.resize(c,s,interpolation=cv2.INTER_AREA),cv2.resize(m,s,interpolation=cv2.INTER_AREA)))
c,m=P[-1];F=c/np.maximum(m,1e-6)[...,None]
for c,m in P[-2::-1]:
    F=cv2.resize(F,m.shape[::-1],interpolation=cv2.INTER_LINEAR);k=np.clip(m*4,0,1)[...,None];F=F*(1-k)+c/np.maximum(m,1e-6)[...,None]*k
F=cv2.resize(F,(W,H),interpolation=cv2.INTER_AREA)*GAIN
F=np.where(F<.7,F,.7+.3*(1-np.exp(-(F-.7)/.3)));S=np.where(F<=.0031308,12.92*F,1.055*np.power(np.maximum(F,1e-6),1/2.4)-.055)
cv2.imwrite('site/img/earth/land_colour.jpg',(np.clip(S,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,86])
for n,la,lo in[('Sahara',24,10),('Amazon',-4,-63),('Uluru',-25.3,131),('England',52,-1),('Siberia',62,100),('Greenland',73,-40),('Ganges plain',26,82)]:print(n,F[int((90-la)/180*H),int((lo+180)/360*W)].round(3),(S[int((90-la)/180*H),int((lo+180)/360*W)]*255).round())
