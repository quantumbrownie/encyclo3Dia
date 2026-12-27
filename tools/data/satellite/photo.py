# Run from the project folder: python3 tools/data/satellite/photo.py sydney london   (no names = every city; finished ones are skipped)
# Sentinel-2 photos for the mapped cities: clear scenes from the last few summers, middle value of several, on a latitude/longitude grid
import os,sys,json,math,time,numpy as np,cv2,requests,datetime as dt
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIPLEX='YES',GDAL_HTTP_MAX_RETRY='4',GDAL_HTTP_RETRY_DELAY='2',VSI_CACHE='TRUE',GDAL_CACHEMAX='256')
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_bounds
from rasterio.enums import Resampling
from concurrent.futures import ThreadPoolExecutor
import io,threading
LOC=threading.local()
class Web(io.RawIOBase):
    # a remote file, read in pieces
    def __init__(s,u):
        s.u=u;s.p=0;s.c={};s.S=getattr(LOC,'S',None) or requests.Session();LOC.S=s.S;r=s.get(0,65535);s.n=int(r.headers['Content-Range'].split('/')[1]);s.head=r.content
    def get(s,a,b):
        for k in range(4):
            try:
                r=s.S.get(s.u,headers={'Range':f'bytes={a}-{b}'},timeout=60)
                if r.status_code==206:return r
                if r.status_code==404:break
            except requests.RequestException:pass
            time.sleep(1+k)
        raise OSError('cannot read '+s.u)
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def tell(s):return s.p
    def readable(s):return True
    def seekable(s):return True
    def read(s,n=-1):
        if n is None or n<0:n=s.n-s.p
        n=min(n,s.n-s.p)
        if n<=0:return b''
        a=s.p;s.p+=n
        if a+n<=len(s.head):return s.head[a:a+n]
        if n>=60000:return s.get(a,a+n-1).content
        k=a//65536;o=b''
        while len(o)<n:
            if k not in s.c:s.c[k]=s.get(k*65536,min(s.n,(k+1)*65536)-1).content
            o+=s.c[k][a+len(o)-k*65536:][:n-len(o)];k+=1
        return o
def OP(path,mode='rb',**k):
    path=str(path)
    if not path.endswith('TCI.tif'):raise FileNotFoundError(path)
    return Web('https://'+path.split('web/',1)[1])
VERB=os.environ.get('V')
OUT='work/satellite'
API='https://earth-search.aws.element84.com/v1/search'
def find(la,lo,h,cloud,season=True):
    c=math.cos(math.radians(la));bb=[lo-h/c,la-h,lo+h/c,la+h];o=[];y1=2026
    for y in(y1,y1-1,y1-2):
        if abs(la)<23 or not season:a,b=f'{y}-01-01',f'{y}-12-20'
        elif la>0:a,b=f'{y}-05-01',f'{y}-09-20'
        else:a,b=f'{y-1}-11-01',f'{y}-03-20'
        for k in range(5):
            try:
                r=requests.post(API,json={'collections':['sentinel-2-l2a'],'bbox':bb,'datetime':f'{a}T00:00:00Z/{b}T23:59:59Z','query':{'eo:cloud_cover':{'lt':cloud}},'limit':200,'fields':{'include':['properties.eo:cloud_cover','properties.datetime','properties.s2:nodata_pixel_percentage','properties.grid:code','assets.visual.href','bbox']}},timeout=60)
                if r.ok:o+=r.json()['features'];break
            except Exception:pass
            time.sleep(3*(k+1))
    return o
def read(f,la,lo,h,n):
    c=math.cos(math.radians(la))
    for k in range(3):
        try:
            with rasterio.open(f['assets']['visual']['href'].replace('https://','web/'),opener=OP,**({'overview_level':1} if h>.2 else {})) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(lo-h/c,la-h,lo+h/c,la+h,n,n),width=n,height=n,resampling=Resampling.bilinear if h<.2 else Resampling.average,src_nodata=0,nodata=0) as v:return v.read().transpose(1,2,0)
        except Exception as e:err=e;time.sleep(2)
    print('   read failed',str(err)[:120]);return None
def make(la,lo,h,n,want):
    for cloud,season in((3,1),(12,1),(12,0),(35,0),(80,0)):
        need=want if cloud<=3 else want+2;F=find(la,lo,h,cloud,season);T={}
        for f in F:T.setdefault(f['properties'].get('grid:code'),[]).append(f)
        pick=[]
        for t,L in T.items():
            L.sort(key=lambda f:f['properties']['eo:cloud_cover']+.25*(f['properties'].get('s2:nodata_pixel_percentage') or 0));seen=[]
            for f in L:
                day=f['properties']['datetime'][:10]
                if day not in seen:seen.append(day);pick.append((len(seen),f))
                if len(seen)>=need+3:break
        pick.sort(key=lambda p:p[0]);S=[];cnt=np.zeros((n,n),np.uint8);used=[]
        t0=time.time()
        for i in range(0,len(pick),6):
            with ThreadPoolExecutor(6) as X:A=list(X.map(lambda p:read(p[1],la,lo,h,n),pick[i:i+6]))
            for a,p in zip(A,pick[i:i+6]):
                if a is None:continue
                ok=a.any(2);
                if ok.mean()<.02 or (cnt[ok]>=need).mean()>.97:continue
                S.append(a);cnt+=ok;used.append(p[1]['properties']['datetime'][:10])
            if (cnt>=need).mean()>.985:break
        if (cnt>=min(want,2)).mean()>.985:break
    if VERB:print('  ',h,'scenes',len(F),'tiles',len(T),'used',len(S),'cloud<',cloud,'cover',round(float((cnt>=want).mean()),3),round(time.time()-t0,1),'s')
    out=np.zeros((n,n,3),np.uint8);A=np.stack(S[:10])
    for r in range(0,n,256):
        # sort by brightness and take the middle scene, or the one just below it: thin cloud is brighter than the ground
        q=A[:,r:r+256];l=q.sum(3,dtype=np.int32);l[l==0]=9999;o=np.argsort(l,axis=0);k=(l<9999).sum(0);i=np.clip((k-1)//2,0,None)
        t=np.take_along_axis(o,i[None],0)[0];out[r:r+256]=np.take_along_axis(q,t[None,:,:,None],0)[0]
    return out,used,float(cnt.astype(bool).mean())
def tone(a):
    # gentle lift of the shadows, a touch more colour
    x=np.clip(a/255,0,1);l=x.mean(2,keepdims=True);v=l[l>0];hi=max(.42,np.quantile(v,.985));x=x/hi*.86;x=np.where(x<1,x,1)**.86;l=x.mean(2,keepdims=True);x=l+(x-l)*1.12;return(np.clip(x,0,1)*255).astype(np.uint8)
def city(f,la,lo):
    os.makedirs(OUT,exist_ok=True);p=f'{OUT}/{f}'
    if os.path.exists(p+'.json'):return
    t=time.time();info={}
    for k,h,n,w in(('a',.45,1280,3),('b',.0925,2048,3)):
        o,u,cov=make(la,lo,h,n,w);np.save(p+f'-{k}.npy',o);cv2.imwrite(p+f'-{k}.png',tone(o)[:,:,::-1],[cv2.IMWRITE_PNG_COMPRESSION,1]);info[k]=[round(float(cov),3),sorted(set(u))]
    json.dump(info,open(p+'.json','w'));print(f,round(time.time()-t),'s',info['a'][0],info['b'],flush=True)
if __name__=='__main__':
    L=json.load(open('site/data/streets/index.json'));w=sys.argv[1:]
    for f,n,la,lo,_ in L:
        if not w or f in w:
            try:city(f,la,lo)
            except Exception as e:print('FAILED',f,repr(e)[:200],flush=True)
