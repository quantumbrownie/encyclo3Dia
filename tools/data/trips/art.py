import subprocess,json,math,datetime as dt,urllib.parse as U,numpy as np
H='https://ssd.jpl.nasa.gov/api/horizons.api?format=text&MAKE_EPHEM=YES&EPHEM_TYPE=VECTORS&OUT_UNITS=KM-S&VEC_TABLE=2&CSV_FORMAT=YES&REF_PLANE=FRAME&REF_SYSTEM=ICRF&OBJ_DATA=NO'
def get(c,a,b,st):
    t=subprocess.run(['curl','-s',f"{H}&COMMAND=%27{c}%27&CENTER=%27500@399%27&START_TIME=%27{U.quote(a)}%27&STOP_TIME=%27{U.quote(b)}%27&STEP_SIZE=%27{st}%27"],capture_output=True,text=True).stdout
    if '$$SOE' not in t: print(t[-400:]);raise SystemExit
    o=[]
    for l in t.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        p=l.split(',');o.append([(float(p[0])-2400000.5-61131)*24]+[float(x) for x in p[2:8]])
    return o   # hours from 2026-04-01 00:00 TDB
T0=22+35/60+12/3600+69.184/3600   # launch, TDB
def series(c,seg):
    d={}
    for s in seg:
        for r in get(c,*s): d[round(r[0],5)]=r
    return np.array([d[k] for k in sorted(d)])
O=series('-1024',[('2026-Apr-02 02:00','2026-Apr-10 23:53','5m'),('2026-Apr-02 23:00','2026-Apr-03 01:00','1m'),('2026-Apr-10 23:00','2026-Apr-10 23:53','1m')])
M=series('301',[('2026-Apr-02 00:00','2026-Apr-11 02:00','2h')]);S=series('10',[('2026-Apr-02 00:00','2026-Apr-11 02:00','1d')])
for A in(O,M,S):A[:,0]-=T0
R=np.linalg.norm(O[:,1:4],axis=1);print('orion',len(O),O[0,0],O[-1,0],'alt start/end',R[0]-6378,R[-1]-6378)
def herm(a,b,t):
    h=(b[0]-a[0])*3600;u=(t-a[0])/(b[0]-a[0]);return (2*u**3-3*u*u+1)*a[1:4]+(u**3-2*u*u+u)*h*a[4:7]+(3*u*u-2*u**3)*b[1:4]+(u**3-u*u)*h*b[4:7]
def at(A,t):
    i=min(max(np.searchsorted(A[:,0],t)-1,0),len(A)-2);return herm(A[i],A[i+1],t)
MK=[at(M,r[0]) for r in O]
keep=[0];i=0
while i<len(O)-1:
    j=i+1
    while j+1<len(O) and O[j+1,0]-O[i,0]<=6:
        if all(np.linalg.norm(herm(O[i],O[j+1],O[k,0])-O[k,1:4])<max(.8,min(R[k],np.linalg.norm(O[k,1:4]-MK[k])*3)*1.5e-5) for k in range(i+1,j+1)): j+=1
        else: break
    keep.append(j);i=j
K=O[keep];print('kept',len(K))
err=max(np.linalg.norm(at(K,r[0])-r[1:4]) for r in O);print('worst error km',err)
ts=np.linspace(O[0,0],O[-1,0],60000);dm=[np.linalg.norm(at(K,t)-at(M,t)) for t in ts];de=[np.linalg.norm(at(K,t)) for t in ts]
i=int(np.argmin(dm));j=int(np.argmax(de));utc=lambda h:(dt.datetime(2026,4,1,22,35,12)+dt.timedelta(hours=float(h))).isoformat()
print('closest',dm[i],utc(ts[i]),ts[i]);print('farthest',de[j],utc(ts[j]),ts[j])
k=[t for t,x in zip(ts,dm) if x<62800];print('SOI',utc(k[0]),utc(k[-1]))
near=[(ts[q],de[q]-6378) for q in range(1,len(ts)-1) if de[q]<de[q-1] and de[q]<de[q+1]];print('perigees',near)
w=lambda A,nd,nv:[[round(float(r[0]),5)]+[round(float(x),nd) for x in(r[1],r[3],-r[2])]+[round(float(x),nv) for x in(r[4],r[6],-r[5])] for r in A]
json.dump({'orion':w(K,1,5),'moon':w(M,1,6),'sun':[[round(float(r[0]),3)]+[round(float(x)/1.496e8,5) for x in(r[1],r[3],-r[2])] for r in S]},open('site/data/artemis.json','w'),separators=(',',':'))
P=np.array(w(K,1,5))[:,1:4];c=P.mean(0);u,s,v=np.linalg.svd(P-c);print('axes',v.tolist(),s)
Q=np.array([[at(K,t)[0],at(K,t)[2],-at(K,t)[1]] for t in np.linspace(ts[0],ts[-1],800)]);Q=np.vstack([Q,[[r[1],r[3],-r[2]] for r in M if 100<r[0]<140]]);
for a in v:print((Q@a).min(),(Q@a).max())
import os;print(os.path.getsize('site/data/artemis.json'))
