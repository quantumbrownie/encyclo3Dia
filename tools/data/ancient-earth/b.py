exec(open('a.py').read().split("ref=np")[0].replace("print(","(lambda *a,**k:None)("))
from shapely.geometry import Polygon,Point,box
from shapely.prepared import prep
from shapely.ops import unary_union
import math
# ---- images in the butterfly map's colours
KZ=[-9000,-5000,-4000,-3000,-2000,-1000,-400,-60,0,.1,90,350,750,1500,2700,4500];KC=[(38,74,101),(44,84,109),(54,96,120),(63,110,130),(76,128,145),(90,149,162),(105,170,179),(115,185,191),(118,196,200),(25,40,53),(32,46,57),(48,57,66),(74,76,79),(112,105,100),(168,146,132),(242,214,190)]
KC=np.array(KC,float);OUT='site/img/past/';os.makedirs(OUT,exist_ok=True)
def load(a):
    d=netCDF4.Dataset(F[a]);z=np.array(d.variables['z'][:],float);return z[:1800,:3600]
masks={};tot=0
for a in ages:
    z=zoom(load(a),.4,order=1);z=gaussian_filter(z,.5,mode=('nearest','wrap'));c=np.stack([np.interp(z,KZ,KC[:,i]) for i in range(3)],-1)
    k=np.maximum(.12,np.cos(np.radians(np.linspace(90,-90,720))))[:,None];gx=(np.roll(z,-1,1)-np.roll(z,1,1))/k;gy=np.gradient(z,axis=0)*2
    sh=np.clip((gx+gy)/np.where(z>0,900,2600),-1,1);c*=(1+np.where(z>0,.42,.16)*sh)[...,None]
    f=OUT+'%d.webp'%a;Image.fromarray(np.clip(c,0,255).astype('uint8')).save(f,quality=66,method=6);tot+=os.path.getsize(f);masks[a]=z>0
print('images',tot/1e6,'MB')
# ---- rotations
ROT={}
for l in open('at/PALEOMAP_PlateModel.rot'):
    p=l.split('!')[0].split()
    if len(p)<6: continue
    pid,t,la,lo,an,fx=int(p[0]),*map(float,p[1:5]),int(p[5])
    if pid==999: continue
    ROT.setdefault(pid,[]).append((t,la,lo,an,fx))
def q(la,lo,an):
    a,b,h=map(math.radians,(la,lo,an/2));s=math.sin(h);return np.array([math.cos(h),s*math.cos(a)*math.cos(b),s*math.cos(a)*math.sin(b),s*math.sin(a)])
def mul(a,b): w,x,y,z=a;W,X,Y,Z=b;return np.array([w*W-x*X-y*Y-z*Z,w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W])
def slerp(a,b,t):
    d=a@b
    if d<0:b=-b;d=-d
    if d>.99999:r=a+(b-a)*t;return r/np.linalg.norm(r)
    o=math.acos(d);return (math.sin((1-t)*o)*a+math.sin(t*o)*b)/math.sin(o)
def tot_rot(pid,t,dep=0):
    if pid==0 or dep>40:return np.array([1.,0,0,0])
    R=ROT.get(pid)
    if not R:return None
    for i in range(len(R)-1):
        A,B=R[i],R[i+1]
        if A[0]<=t<=B[0] and A[4]==B[4] and B[0]>A[0]:
            r=slerp(q(*A[1:4]),q(*B[1:4]),(t-A[0])/(B[0]-A[0]));f=tot_rot(A[4],t,dep+1);return None if f is None else mul(f,r)
    return None
# ---- plate polygons
s=open('at/PALEOMAP_PlatePolygons.gpml').read();PP=[]
for f in s.split('<gml:featureMember>')[1:]:
    pid=int(re.search(r'<gpml:reconstructionPlateId>.*?<gpml:value>(\d+)',f,re.S)[1])
    for m in re.finditer(r'<gml:posList[^>]*>([^<]+)',f):
        v=list(map(float,m[1].split()));
        if len(v)>=8:
            p=Polygon([(v[i+1],v[i]) for i in range(0,len(v)-1,2)]).buffer(0)
            if not p.is_empty: PP.append((pid,p,prep(p)))
print('polygons',len(PP),'plates',len({p[0] for p in PP}),'bounds',unary_union([p[1] for p in PP]).bounds)
def plate(lo,lat):
    P0=Point(lo,lat);c=[p for p in PP if p[2].contains(P0)]
    if not c:
        c=[min(PP,key=lambda p:p[1].distance(P0))]
        if c[0][1].distance(P0)>(25 if lat<-60 else 6):return None
    return min(c,key=lambda p:p[1].area)[0]
for n,lo,la in(('Sydney',151.2,-33.9),('London',0,51.5),('New York',-74,40.7),('Rio',-43.2,-22.9),('Delhi',77.2,28.6)):
    p=plate(lo,la);print(n,p,end=': ')
    for t in(0,100,200,250,300):
        r=tot_rot(p,t)
        if r is None: print(t,None,end=' ');continue
        a,b=math.radians(la),math.radians(lo);v=np.array([0,math.cos(a)*math.cos(b),math.cos(a)*math.sin(b),math.sin(a)]);w=mul(mul(r,v),r*[1,-1,-1,-1]);lt,ln=math.degrees(math.asin(w[3])),math.degrees(math.atan2(w[2],w[1]));m=masks[float(t)];print(t,round(lt),round(ln),'land' if m[int((90-lt)*4),int((ln+180)*4)%1440] else 'sea',end=' | ')
    print()
