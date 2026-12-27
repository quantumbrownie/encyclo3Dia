import subprocess,numpy as np,io,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as P
os.makedirs('t4',exist_ok=True);Z=4;n=2**Z
def g(a):
    x,y=a;f=f't4/{x}_{y}.png'
    for k in range(4):
        if os.path.exists(f) and os.path.getsize(f)>200:break
        subprocess.run(['curl','-s','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'])
    a=np.asarray(Image.open(f).convert('RGB')).astype('f4');return x,y,a[...,0]*256+a[...,1]+a[...,2]/256-32768
M=np.zeros((n*256,n*256),'f4')
with P(12) as e:
    for x,y,a in e.map(g,[(x,y) for x in range(n) for y in range(n)]):M[y*256:y*256+256,x*256:x*256+256]=a
W=4096;H=2048;la=np.radians(90-(np.arange(H)+.5)*180/H);yy=(1-np.arcsinh(np.tan(np.clip(la,-1.4844,1.4844)))/np.pi)/2*n*256-.5
i=np.clip(np.floor(yy).astype(int),0,n*256-2);f=np.clip(yy-i,0,1)[:,None];E=M[i]*(1-f)+M[i+1]*f;np.save('elev.npy',E.astype('f4'));print(E.shape,E.min(),E.max(),'Bass Strait',E[int((90+39.9)/180*H),int((146+180)/360*W)],'Torres',E[int((90+10)/180*H),int((142+180)/360*W)],'Bering',E[int((90-66)/180*H),int((-169+180)/360*W)])
