import subprocess,urllib.parse as U,numpy as np,time,json,os,hashlib
H='https://ssd.jpl.nasa.gov/api/horizons.api?format=text&MAKE_EPHEM=YES&EPHEM_TYPE=VECTORS&OUT_UNITS=KM-S&VEC_TABLE=2&CSV_FORMAT=YES&REF_PLANE=FRAME&REF_SYSTEM=ICRF&OBJ_DATA=NO'
def get(c,ctr,a,b,st):
    u=f"{H}&COMMAND=%27{U.quote(str(c))}%27&CENTER=%27500@{ctr}%27&START_TIME=%27{U.quote(a)}%27&STOP_TIME=%27{U.quote(b)}%27&STEP_SIZE=%27{st}%27"
    f='cache/'+hashlib.md5(u.encode()).hexdigest();os.makedirs('cache',exist_ok=True)
    if not os.path.exists(f):
        for k in range(5):
            t=subprocess.run(['curl','-s',u],capture_output=True,text=True).stdout
            if '$$SOE' in t:open(f,'w').write(t);break
            time.sleep(3)
        else: print(c,a,b,t[-300:]);raise SystemExit
    o=[]
    for l in open(f).read().split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        p=l.split(',');x=[float(q) for q in p[2:8]];o.append([float(p[0]),x[0],x[2],-x[1],x[3],x[5],-x[4]])
    return np.array(o)   # JD TDB; scene axes
def merge(*A):
    d={round(r[0],6):r for a in A for r in a};return np.array([d[k] for k in sorted(d)])
def herm(a,b,t,day=86400):
    h=(b[0]-a[0])*day;u=(t-a[0])/(b[0]-a[0]);return (2*u**3-3*u*u+1)*a[1:4]+(u**3-2*u*u+u)*h*a[4:7]+(3*u*u-2*u**3)*b[1:4]+(u**3-u*u)*h*b[4:7]
def at(A,t):
    i=min(max(np.searchsorted(A[:,0],t)-1,0),len(A)-2);return herm(A[i],A[i+1],t)
def thin(O,tol,maxgap=400):
    K=[0];i=0
    while i<len(O)-1:
        j=i+1
        while j+1<len(O) and O[j+1,0]-O[i,0]<=maxgap and all(np.linalg.norm(herm(O[i],O[j+1],O[k,0])-O[k,1:4])<tol[k] for k in range(i+1,j+1,max(1,(j-i)//12))):j+=1
        K.append(j);i=j
    return O[K]
def out(A,e,nd=0,nv=5):return [[round(float(r[0]-e),5)]+[round(float(x),nd) if nd else int(round(float(x))) for x in r[1:4]]+[round(float(x),nv) for x in r[4:7]] for r in A]
