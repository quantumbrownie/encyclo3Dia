# planet maps from clearly open sources, lined up with longitude 0 at the centre of the picture
import numpy as np,cv2,os
O='site/img/';old=lambda n:cv2.imread(O+n)
TONE={'mars.jpg':((90,126,163),(9,17,24)),'moon.jpg':((148,165,173),(24,27,27)),'mercury.jpg':((163,177,183),(12,13,14)),'neptune.jpg':((205,184,135),(8,7,6)),'ceres.jpg':((135,140,143),(11,11,11))}
def lum(a,w=720):return cv2.resize(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY),(w,w//2),interpolation=cv2.INTER_AREA).astype(float)
def shift(new,ref):
    a=lum(new)[60:300];b=lum(ref)[60:300];a-=cv2.GaussianBlur(a,(0,0),30);b-=cv2.GaussianBlur(b,(0,0),30);best=[]
    for fl in(0,1):
        q=a[:,::-1] if fl else a;c=np.fft.ifft(np.conj(np.fft.fft(q,axis=1))*np.fft.fft(b,axis=1),axis=1).real.sum(0);k=int(c.argmax());best.append((c[k]/np.sqrt((q**2).sum()*(b**2).sum()),k/2,fl))
    return max(best)
def save(n,a,w,q=82,gain=1,ref=None):
    a=cv2.resize(a,(w,w//2),interpolation=cv2.INTER_AREA);R=old(n)
    if R is not None:
        s=shift(a,R);print(n,'match',np.round(s,3),'brightness',lum(R).mean().round(),'->',lum(a).mean().round())
        if s[0]>.25 and not s[2]:a=np.roll(a,int(round(s[1]/360*w)),1)
        # tone: average colour and contrast, blue green red
        h=len(a);m,d=TONE[n];f=a.astype(np.float32);z=f[h//5:-h//5].reshape(-1,3);
        if n=='neptune.jpg':f=np.repeat(f.mean(2,keepdims=True),3,2);z=f[h//5:-h//5].reshape(-1,3)
        a=np.clip((f-z.mean(0))/z.std(0)*np.array(d)+m,0,255).astype(np.uint8)
        if n=='mars.jpg':a[...,1]=np.minimum(a[...,1],a[...,2]);a[...,0]=np.minimum(a[...,0],(a[...,2]*.93).astype(np.uint8))
    cv2.imwrite('new_'+n,a,[cv2.IMWRITE_JPEG_QUALITY,q])
save('mars.jpg',cv2.imread('8k_mars.jpg'),4096);save('moon.jpg',cv2.imread('8k_moon.jpg'),4096,80);save('mercury.jpg',cv2.imread('8k_mercury.jpg'),2048);save('neptune.jpg',cv2.imread('2k_neptune.jpg'),1024,85);save('ceres.jpg',cv2.imread('ceres_s.png'),512,90)
STR={'moon_n.jpg':26,'mars_n.jpg':22}
def normal(n,h,k):
    h=cv2.resize(h.astype(np.float32),(2048,1024),interpolation=cv2.INTER_AREA);R=old(n)
    gx=(np.roll(h,-1,1)-np.roll(h,1,1));gy=np.zeros_like(h);gy[1:-1]=h[2:]-h[:-2];cs=np.maximum(.15,np.cos((np.arange(1024)+.5)/1024*np.pi-np.pi/2))[:,None]
    r=cv2.split(R.astype(np.float32));sx=np.std(r[2]);best=None
    X=-gx/cs*k;Y=gy*k
    f=.0
    s=STR[n]/np.percentile(np.abs(X[200:824]),90);X=np.clip(X*s,-100,100);Y=np.clip(Y*s,-100,100)
    c=lambda a,b:np.corrcoef(cv2.GaussianBlur(a,(0,0),2)[200:800].ravel(),cv2.GaussianBlur(b,(0,0),2)[200:800].ravel())[0,1]
    bx=max((abs(c(np.roll(X,q,1),r[2])),c(np.roll(X,q,1),r[2]),q) for q in range(0,2048,8));X=np.roll(X,bx[2],1)*np.sign(bx[1]);Y=np.roll(Y,bx[2],1);cy=c(Y,r[1]);Y*=np.sign(cy);print(n,'relief match',np.round(bx,2),round(cy,2))
    Z=np.sqrt(np.maximum(0,127**2-X**2-Y**2));cv2.imwrite('new_'+n,np.clip(np.dstack([Z+128,Y+128,X+128]),0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88])
normal('moon_n.jpg',np.fromfile('ldem16.img','<i2').reshape(2880,5760),1);normal('mars_n.jpg',np.fromfile('mola16.img','>i2').reshape(2880,5760),1)
r=cv2.imread('ss_saturn_ring_alpha.png',-1)[60:64].astype(np.float32);R=cv2.imread(O+'rings.png',-1)[1,:,3].astype(float)
A=r.mean(0);x=np.arange(1024)/1023;q=np.arange(len(A))/(len(A)-1);best=(0,)
for a0 in np.arange(-.12,.121,.004):
    for a1 in np.arange(.88,1.121,.004):
        c=np.corrcoef(np.interp(a0+(a1-a0)*x,q,A[:,3],0,0),R)[0,1]
        if c>best[0]:best=(c,a0,a1)
print('rings fit',best)
T=best[1]+(best[2]-best[1])*x;n=np.stack([np.interp(T,q,cv2.GaussianBlur(A[:,k][None],(5,1),0)[0],0,0) for k in range(4)],1);n[:,:3]=np.clip(n[:,:3]*1.35+18,0,255)
n=np.repeat(n[None],4,0).astype(np.uint8);cv2.imwrite('new_rings.png',n)
W=[]
for f in('mars.jpg','moon.jpg','mercury.jpg','neptune.jpg','ceres.jpg','moon_n.jpg','mars_n.jpg'):W.append(np.hstack([cv2.resize(cv2.imread(O+f),(600,300)),cv2.resize(cv2.imread('new_'+f),(600,300))]))
o=cv2.imread(O+'rings.png',-1);f=lambda a:np.repeat((a[:1,:,:3]*(a[:1,:,3:]/255.)).astype(np.uint8),60,0)
W.append(cv2.resize(np.vstack([f(o),f(n)]),(1200,120)));cv2.imwrite('cmp.jpg',np.vstack(W))
