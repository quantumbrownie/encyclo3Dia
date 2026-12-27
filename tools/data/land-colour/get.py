# Downloads the colour of all land in 2021, for land_colour.jpg. Run it again to carry on after a stop.
# Source: ESA WorldCover Sentinel-2 median composite, 10 m, one file for each square degree.
# Only the smallest copy inside each file is read (about 3 MB, 50 GB in all, roughly 15 minutes on a fast line).
# Saves work/land/<square>.npy: 12 x 12 averages of red, green and blue, and the share of the square that has data.
import os,re,struct,sys,threading,time,zlib
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Process
import numpy as np,requests
B='https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/';out='work/land';G=12;loc=threading.local()
name=lambda k:k.split('v200_')[1][:7]

def squares():
    K=[];t=None
    while True:
        r=requests.get(B,params={'list-type':'2','prefix':'rgbnir/2021/',**({'continuation-token':t} if t else {})},timeout=60).text
        K+=[k for k in re.findall('<Key>(.*?)</Key>',r) if k.endswith('.tif')];m=re.search('<NextContinuationToken>(.*?)<',r)
        if not m:return K
        t=m[1]

def get(k,a,b):
    if not hasattr(loc,'s'):loc.s=requests.Session()
    for i in range(5):
        try:
            r=loc.s.get(B+k,headers={'Range':f'bytes={a}-{b}'},timeout=30)
            if r.status_code==206:return r.content
        except requests.RequestException:pass
        time.sleep(.5*2**i)
    raise IOError(k)

def smallest(h):   # walk the TIFF directories to the last one, the smallest overview; files over 4 GB use the "big" layout
    big=h[2]==43;N,E,P,z=('<Q','<HHQ8s','<Q',20) if big else ('<H','<HHI4s','<I',12);u=lambda f,a:struct.unpack(f,h[a:a+struct.calcsize(f)])
    at=u('<Q',8)[0] if big else u('<I',4)[0]
    while at:
        n=u(N,at)[0];b=at+struct.calcsize(N);d={}
        for i in range(n):t,ty,c,v=u(E,b+z*i);d[t]=(int.from_bytes(v[:2 if ty==3 else 8],'little'),c)
        at=u(P,b+z*n)[0]
    return d

def square(k):
    d=smallest(get(k,0,65535));w,h,tw,th=(d[t][0] for t in(256,257,322,323));assert d[324][1]==1
    o,s=d[324][0],d[325][0];a=np.frombuffer(zlib.decompress(get(k,o,o+s-1)),'<u2').reshape(th,tw,4)
    a=np.cumsum(a,axis=1,dtype=np.uint16)[:h,:w,:3];y,x=h//G,w//G   # undo the "difference from the left" packing
    a=a[:y*G,:x*G].reshape(G,y,G,x,3).astype(np.float32);v=a.min(-1,keepdims=True)>0;c=v.sum((1,3))
    np.save(f'{out}/{name(k)}.npy',np.concatenate([(a*v).sum((1,3))/np.maximum(c,1),c/(x*y)],-1).astype(np.float32))

def safe(k):
    try:square(k)
    except Exception as e:print(k,repr(e))

def work(K):
    with ThreadPoolExecutor(20) as p:list(p.map(safe,K))

if __name__=='__main__':
    os.makedirs(out,exist_ok=True);done={f[:7] for f in os.listdir(out)};K=[k for k in squares() if name(k) not in done]
    P=[Process(target=work,args=(K[i::4],)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
    print(len(os.listdir(out)),'squares saved')
