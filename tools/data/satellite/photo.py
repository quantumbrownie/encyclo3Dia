# Run from the project folder: python3 tools/data/satellite/photo.py sydney london   (no names = every city; finished ones are skipped)
# Sentinel-2 photos for the mapped cities: clear days from the last few summers, evened out and blended, on a latitude/longitude grid
import os,re,sys,json,math,time,numpy as np,cv2,requests,mgrs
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
    if not path.endswith(('TCI.tif','SCL.tif','B02.tif','B03.tif','B04.tif')):raise FileNotFoundError(path)
    return Web('https://'+path.split('web/',1)[1])
VERB=os.environ.get('V')
OUT='work/satellite'
BUCKET='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def fetch(u):
    for k in range(5):
        try:
            S=getattr(LOC,'S',None) or requests.Session();LOC.S=S;r=S.get(u,timeout=60)
            if r.ok:return r
            if r.status_code==404:return None
        except requests.RequestException:pass
        time.sleep(1+2*k)
    raise OSError('cannot read '+u)
def month(t,y,m):
    # every scene of one map square in one month, from the list kept beside the pictures. Finished months are remembered in work/satellite/list
    p=f'{OUT}/list/{t}-{y}-{m}.json'
    if os.path.exists(p):return json.load(open(p))
    z,b,q=t[:-3],t[-3],t[-2:];r=fetch(f'{BUCKET}?list-type=2&prefix=sentinel-s2-l2a-cogs/{int(z)}/{b}/{q}/{y}/{m}/&delimiter=/');o=[]
    for d in re.findall('<Prefix>([^<]+_L2A)/</Prefix>',r.text):
        j=fetch(f"{BUCKET}{d}/{d.split('/')[-1]}.json")
        if j is None:continue
        j=j.json();v=j['assets'].get('visual',{}).get('href','')
        if v.startswith('https'):o.append({'id':j['id'],'geometry':j['geometry'],'properties':{k:j['properties'][k] for k in('eo:cloud_cover','datetime')},'assets':{'visual':{'href':v}}})
    os.makedirs(OUT+'/list',exist_ok=True);q=f'{p}.{os.getpid()}.{threading.get_ident()}';json.dump(o,open(q,'w'));os.replace(q,p);return o
def find(la,lo,h,cloud,season=True):
    c=math.cos(math.radians(la));y1=2026;M=set()
    for y in(y1,y1-1,y1-2):
        if abs(la)<23 or not season:M|={(y,m) for m in range(1,13)}
        elif la>0:M|={(y,m) for m in range(5,10)}
        else:M|={(y-1,11),(y-1,12),(y,1),(y,2),(y,3)}
    # look a little outside the picture too: near the edge of a map zone, the square that covers it is named after its neighbour
    g=np.linspace(-h-.3,h+.3,50);T={mgrs.MGRS().toMGRS(la+i,(lo+j/c+540)%360-180,MGRSPrecision=0) for i in g for j in g}
    T|={t[:-3]+mgrs.MGRS().toMGRS(la+i,(lo+540)%360-180,MGRSPrecision=0)[-3]+t[-2:] for t in T for i in(-1,1)} # squares across a zone's top or bottom edge carry only one of the two letters
    with ThreadPoolExecutor(24) as X:R=list(X.map(lambda a:month(a[0],*a[1]),[(t,m) for t in sorted(T) for m in sorted(M)]))
    def ok(f):
        d=f['properties']['datetime'][5:10]
        if season and abs(la)>=23 and('09-20'<d<'11-01' if la>0 else '03-20'<d<'11-01'):return False
        return f['properties']['eo:cloud_cover']<cloud and grid(f,la,lo,h).any()
    return[f for r in R for f in r if ok(f)]
def read(f,la,lo,h,n,href=None,bright=0):
    # ESA's ready-made colour picture turns pale desert plain white, so for bright places build it from the three colour bands with more room at the top
    if bright:
        B=[read(f,la,lo,h,n,f['assets']['visual']['href'].replace('TCI.tif',b+'.tif')) for b in('B04','B03','B02')]
        if any(b is None for b in B):return None
        a=np.concatenate(B,2);return np.where(a.all(2)[...,None],np.clip(a/3558*255*.6,1,255),0).astype(np.uint8)
    c=math.cos(math.radians(la))
    for k in range(3):
        try:
            with rasterio.open((href or f['assets']['visual']['href']).replace('https://','web/'),opener=OP,**({'overview_level':1} if h>.2 else {})) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(lo-h/c,la-h,lo+h/c,la+h,n,n),width=n,height=n,resampling=Resampling.bilinear if h<.2 else Resampling.average,src_nodata=0,nodata=0) as v:return v.read().transpose(1,2,0)
        except Exception as e:err=e;time.sleep(2)
    print('   read failed',str(err)[:120]);return None
def kinds(f,la,lo,h,n):
    # what the ground is, by ESA's own sorting (6 water; 3, 8, 9 and 10 cloud or its shadow), at half size
    c=math.cos(math.radians(la));n//=2
    for k in range(3):
        try:
            with rasterio.open(f['assets']['visual']['href'].replace('https://','web/').replace('TCI.tif','SCL.tif'),opener=OP) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(lo-h/c,la-h,lo+h/c,la+h,n,n),width=n,height=n,resampling=Resampling.nearest,src_nodata=0,nodata=0) as v:return v.read(1)
        except Exception as e:time.sleep(2)
    return np.zeros((n,n),np.uint8)
def grid(f,la,lo,h,k=96):
    # where a scene has data, on a coarse grid over the picture
    c=math.cos(math.radians(la));m=np.zeros((k,k),np.uint8);g=f['geometry'];R=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    for r in R:cv2.fillPoly(m,[np.array([[(((x-lo+540)%360-180)*c+h)/(2*h)*k,(la+h-y)/(2*h)*k] for x,y,*_ in r[0]]).round().astype(np.int32)],1)
    return m.astype(bool)
def plan(F,have,need,la,lo,h):
    # clearest scenes first, keeping only those that add a new day where there are too few. have: day -> area already read
    P={d:cv2.resize(m.astype(np.uint8),(96,96),interpolation=cv2.INTER_AREA).astype(bool) for d,m in have.items()};o=[]
    for f in sorted(F,key=lambda f:f['properties']['eo:cloud_cover']):
        d=f['properties']['datetime'][:10];m=grid(f,la,lo,h);cnt=sum(P.values(),np.zeros((96,96),int));p=P.get(d,np.zeros((96,96),bool));gain=(m&~p&(cnt<need)).sum()
        if gain<max(12,.12*m.sum()) and not(gain and (m&(cnt==0)).any()):continue
        P[d]=p|m;o.append(f)
        if len(o)>=60:break
    return o
def even(A,V):
    # match each day's brightness and haze to the others, using only textured ground (not water or cloud) that they share
    k=len(A);n=A[0].shape[0];s=max(1,n//512);B=[a[::s,::s].astype(np.float32) for a in A];l=[b.mean(2) for b in B];T=[]
    for q,v in zip(l,V):m=cv2.blur(q,(9,9));T.append(v[::s,::s]&(cv2.blur(q*q,(9,9))-m*m>16)&(q<215)&(q>12))
    out=[]
    for c in range(3):
        M=[];y=[]
        for i in range(k):
            for j in range(i):
                t=T[i]&T[j];w=t.mean()
                if w<.01:continue
                w=min(1,w*4);p=(20,50,80)
                for a,b in zip(np.percentile(B[i][:,:,c][t],p),np.percentile(B[j][:,:,c][t],p)):r=np.zeros(2*k);r[2*i]=a/100*w;r[2*i+1]=w;r[2*j]=-b/100*w;r[2*j+1]=-w;M.append(r);y.append(0)
            r=np.zeros(2*k);r[2*i]=.35;M.append(r);y.append(.35);r=np.zeros(2*k);r[2*i+1]=.35;M.append(r);y.append(0)
        G=np.linalg.lstsq(np.array(M),np.array(y),rcond=None)[0].reshape(k,2)
        # the fit alone would dull each colour by a different amount and leave a tint, so bring back the average brightness and contrast
        use=[i for i in range(k) if T[i].mean()>=.01]
        if use:
            r=np.array([np.percentile(B[i][:,:,c][T[i]],(20,80)) for i in use]);m=(r*G[use,:1]+G[use,1:]*100).mean(0);r=r.mean(0);g=np.clip((r[1]-r[0])/max(m[1]-m[0],1),.5,2);G[:,1]=(G[:,1]*100*g+r.mean()-g*m.mean())/100;G[:,0]*=g
        out.append(G)
    return[np.stack([np.clip(np.arange(256)*np.clip(out[c][i,0],.6,1.6)+out[c][i,1]*100,1,255) for c in range(3)],1).astype(np.uint8) for i in range(k)]
def sea(A,K):
    # match the days again over water alone, where glint and haze differ most. Returns a shift for each day and how watery each spot is
    k=len(A);wet=sum((q==6).astype(np.uint8) for q in K);dry=sum(((q==4)|(q==5)|(q==7)|(q==2)|(q==11)).astype(np.uint8) for q in K)
    W=(wet>dry).astype(np.uint8);W=cv2.morphologyEx(W,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n=A[0].shape[0]
    if W.mean()<.01:return None,None
    deep=cv2.erode(W,np.ones((9,9),np.uint8),borderValue=1).astype(bool);s=max(1,n//512);t=2 if n//512>=2 else 1
    G=[a[::2,::2][::max(1,s//2),::max(1,s//2)].astype(np.float32) for a in A];U=[((q!=0)&~np.isin(q,(3,8,9,10))&deep)[::max(1,s//2),::max(1,s//2)] for q in K];M=[];y=[]
    for i in range(k):
        for j in range(i):
            t=U[i]&U[j];w=t.mean()
            if w<.002:continue
            w=min(1,w*8);r=np.zeros(k);r[i]=w;r[j]=-w;M.append(r);y.append(w*np.median(G[j][t]-G[i][t],0))
        r=np.zeros(k);r[i]=.08;M.append(r);y.append(np.zeros(3))
    S=np.linalg.lstsq(np.array(M),np.array(y),rcond=None)[0];S-=np.quantile(S,.7,0) # as dark as the clearer days
    return S.astype(np.float32),cv2.resize(cv2.GaussianBlur(W.astype(np.float32),(0,0),1.5),(n,n))
def blend(A,V,h,q,K):
    # middle value of all days at each spot. Each day counts for less towards the edge of its pass, so passes melt together
    n=A[0].shape[0];wide=n*(.07 if h>.2 else .22);W=[]
    for v in V:d=np.clip(cv2.distanceTransform(np.pad(v,0).astype(np.uint8),cv2.DIST_L2,5)/wide,0,1);W.append((d*d*(3-2*d)+1e-4).astype(np.float32)*v)
    T=even(A,V);A=[np.dstack([t[:,c][a[:,:,c]] for c in range(3)]) for a,t in zip(A,T)];S,wet=sea(A,K) if K else(None,None)
    if S is not None:A=[shift(a,wet,x)*v[:,:,None] for a,x,v in zip(A,S,V)]
    out=np.zeros((n,n,3),np.uint8)
    for r in range(0,n,128):
        X=np.stack([a[r:r+128] for a in A]).astype(np.float32);w=np.stack([x[r:r+128] for x in W]);l=X.sum(3);l[w<=0]=9999;o=np.argsort(l,0);w=np.take_along_axis(w,o,0);c=(np.cumsum(w,0)-w/2)/np.maximum(w.sum(0),1e-9)
        ok=w>0;last=ok.sum(0)-1;i=np.clip((ok&(c<=q)).sum(0)-1,0,None);j=np.minimum(i+1,np.maximum(last,0));g=lambda a,i:np.take_along_axis(a,i[None],0)[0];ci,cj=g(c,i),g(c,j);t=np.where(cj>ci,np.clip((q-ci)/np.maximum(cj-ci,1e-9),0,1),0)[...,None]
        P=lambda i:np.take_along_axis(X,g(o,i)[None,:,:,None],0)[0]
        out[r:r+128]=(P(i)*(1-t)+P(j)*t)*(last>=0)[...,None]
    return(out,None) if S is None else(calm(out,wet,h),wet)
def shift(a,wet,x):return np.clip(np.maximum(a+wet[...,None]*x,a*.5*(np.asarray(x)<0)),1,255).astype(np.uint8) # dark lakes never go below half, so they don't turn black
def calm(o,wet,h):
    # well away from land, spread any step that is left between two days' water over a few km
    n=o.shape[0];km=n/(h*222);z=max(1,int(km*.4));m=n//z;W=((wet>.9)&o.any(2)).astype(np.uint8);d=cv2.distanceTransform(np.pad(W,1,mode='edge'),cv2.DIST_L2,5)[1:-1,1:-1]/km;f=np.clip((d-1.5)/4,0,1);f=(f*f*(3-2*f)).astype(np.float32)
    if not f.any():return o
    w=(d>.5).astype(np.float32);A=o.astype(np.float32)*w[...,None];g=lambda x,s:cv2.GaussianBlur(x,(0,0),s);small=lambda x:cv2.resize(x,(m,m),interpolation=cv2.INTER_AREA)
    near=g(A,2)/np.maximum(g(w,2),1e-3)[...,None];k=km/(n/m)*5;far=g(small(A),k)/np.maximum(g(small(w),k),1e-3)[...,None]
    return np.clip(o+f[...,None]*(cv2.resize(far,(n,n))-near),1,255).astype(np.uint8)*o.any(2)[...,None]
def make(la,lo,h,n,want,skip=(),months=None,extra=0,dry=0,bright=0):
    want+=extra
    D={};E={};done=set();t0=time.time()
    for cloud,season,need in((3,1,want),(12,1,want),(12,0,want),(35,0,want+3),(80,0,want+5)):
        F=[f for f in find(la,lo,h,cloud,season and not months) if f['properties']['datetime'][:10] not in skip and (not months or int(f['properties']['datetime'][5:7]) in months)]
        for turn in range(3):
            pick=plan([f for f in F if f['id'] not in done],{d:a.any(2) for d,a in D.items()},need,la,lo,h)
            if not pick:break
            with ThreadPoolExecutor(6) as X:R=list(X.map(lambda f:read(f,la,lo,h,n,bright=bright),pick));C=list(X.map(lambda f:kinds(f,la,lo,h,n),pick))
            for f,a,e in zip(pick,R,C):
                done.add(f['id'])
                if a is None or not a.any():continue
                d=f['properties']['datetime'][:10];b=D.get(d);D[d]=a if b is None else np.where(b.any(2)[...,None],b,a);b=E.get(d);E[d]=e if b is None else np.where(b>0,b,e)
        cnt=sum((a.any(2).astype(np.uint8) for a in D.values()),np.zeros((n,n),np.uint8))
        if (cnt>=want).mean()>.99 or (cloud<80 and cloud>3 and (cnt>=max(3,want-1)).mean()>.995):break
    days=sorted(D);A=[D[d] for d in days];V=[cv2.erode(a.any(2).astype(np.uint8),np.ones((5,5),np.uint8),borderValue=1).astype(bool) for a in A]
    if extra:
        # leave out what ESA's sorting calls cloud or its shadow, wherever a clear day remains
        U=[v&~cv2.resize(cv2.dilate(np.isin(E[d],(3,8,9)).astype(np.uint8),np.ones((9,9),np.uint8)),(n,n),interpolation=cv2.INTER_NEAREST).astype(bool) for v,d in zip(V,days)];few=sum(u.astype(np.uint8) for u in U)<1;V=[u|(v&few) for u,v in zip(U,V)]
    if VERB:print('  ',h,'days',len(days),'cloud<',cloud,'fewest',int(cnt.min()),'gap',round(float((cnt==0).mean()),4),round(time.time()-t0,1),'s')
    return blend(A,V,h,.42 if cloud<=12 and not extra else .3,None if dry else [E[d] for d in days]),days,float((cnt>0).mean())
def tone(a):
    # gentle lift of the shadows, a touch more colour
    x=np.clip(a/255,0,1);l=x.mean(2,keepdims=True);v=l[l>0];hi=max(.42,np.quantile(v,.985));x=x/hi*.86;x=np.where(x<1,x,1)**.86;l=x.mean(2,keepdims=True);x=l+(x-l)*1.12;return(np.clip(x,0,1)*255).astype(np.uint8)
# places where the clearest days are dusty or smoky: use only these months, or skip these days. extra: blend this many more days where cloud lingers. bright: pale desert. dry: mountains whose shadows are mistaken for water
FIX={'bogota':{'extra':12},'honolulu':{'extra':12},'kathmandu':{'extra':8,'dry':1},'hong-kong':{'extra':6},'miami':{'extra':6},'panama':{'extra':12},'medellin':{'extra':8},'quito':{'extra':8},'hanoi':{'extra':6},'salvador':{'extra':12},'taipei':{'extra':8},'machu-picchu':{'dry':1},'cusco':{'dry':1},**{f:{'months':(1,2,11,12),'bright':1} for f in('riyadh','doha','dubai','abu-dhabi','cairo','mecca','baghdad')},**{f:{'bright':1} for f in('marrakesh','jerusalem','kabul','las-vegas','ankara','athens','alexandria','uluru','tunis')},'khartoum':{'bright':1,'months':(1,2,10,11,12)},'havana':{'months':(1,2,3,10,11,12)},'luanda':{'months':(2,3,4,5,10,11,12)},'lagos':{'months':(3,4,5,6,9,10,11)}}
def city(f,la,lo):
    os.makedirs(OUT,exist_ok=True);p=f'{OUT}/{f}'
    if os.path.exists(p+'.json'):return
    t=time.time();info={};P={};W={}
    for k,h,n,w in(('a',.45,1280,4),('b',.0925,2048,5)):
        (P[k],W[k]),u,cov=make(la,lo,h,n,w,**FIX.get(f,{}));info[k]=[round(float(cov),3),sorted(set(u))]
    if W['a'] is not None and W['b'] is not None:
        # give the wide picture's water the colour it has in the close one, which uses the clearest days, so the join doesn't show
        r=round(1280*.0925/.9);c=slice(640-r,640+r);q=lambda x:cv2.resize(x,(2*r,2*r),interpolation=cv2.INTER_AREA);m=(W['a'][c,c]>.98)&(q(W['b'])>.98)
        if m.mean()>.01:
            d=np.median(q(P['b'])[m].astype(np.float32)-P['a'][c,c][m],0);P['a']=shift(P['a'],W['a'],d)*P['a'].any(2)[...,None]
    for k,o in P.items():
        # Sentinel-2 skips the open sea far from land: carry the colour of the nearest water into any such gap
        gap=cv2.dilate((~o.any(2)).astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
        if W[k] is None or not (~o.any(2)).any():continue
        w=((W[k]>.98)&~gap).astype(np.float32);c=[cv2.GaussianBlur(x,(0,0),o.shape[0]*.04) for x in(*cv2.split(o.astype(np.float32)*w[...,None]),w)];P[k]=np.where(gap[...,None],np.stack(c[:3],2)/np.maximum(c[3],1e-6)[...,None],o).clip(1,255).astype(np.uint8)
    for k,o in P.items():np.save(p+f'-{k}.npy',o);cv2.imwrite(p+f'-{k}.png',tone(o)[:,:,::-1],[cv2.IMWRITE_PNG_COMPRESSION,1])
    json.dump(info,open(p+'.json','w'));print(f,round(time.time()-t),'s',info['a'][0],info['b'],flush=True)
if __name__=='__main__':
    L=json.load(open('site/data/streets/index.json'));w=sys.argv[1:]
    for f,n,la,lo,_ in L:
        if not w or f in w:
            try:city(f,la,lo)
            except Exception as e:print('FAILED',f,repr(e)[:200],flush=True)
