import netCDF4,glob,re,numpy as np,json,os
from PIL import Image
from scipy.ndimage import zoom,gaussian_filter
F={}
for f in glob.glob('dem/*.nc'):
    m=re.search(r'_(\d+(?:\.\d+)?)Ma',f)
    if m: F[float(m[1])]=f
ages=sorted(a for a in F if a<=400);print(len(ages),ages)
d=netCDF4.Dataset(F[0.0]);print({k:v.shape for k,v in d.variables.items()});n=[k for k in d.variables if d.variables[k].ndim==2][0];la=d.variables[[k for k in d.variables if 'lat' in k.lower() or k=='y'][0]][:];print(n,la[:3],la[-3:])
ref=np.array(Image.open('site/img/earth/relief.jpg').resize((1440,720))).astype(float)
def load(a):
    d=netCDF4.Dataset(F[a]);z=np.array(d.variables[n][:],float);
    if la[0]<la[-1]: z=z[::-1]
    z=z[:1800,:3600] if z.shape[0]>1800 else z
    return z.reshape(720 if 0 else 1800,3600)
z0=load(0.0);z=zoom(z0,.4,order=1);print(z.shape)
# learn the palette: median colour of our own relief at each height today
E=[-9000,-6000,-5000,-4000,-3000,-2000,-1000,-300,-100,-1];
def pal(lo,hi,mask):
    k=(z>=lo)&(z<hi)&mask;return np.median(ref[k],0) if k.sum()>30 else None
lat=np.abs(np.linspace(90,-90,720))[:,None]*np.ones((1,1440))
for lo,hi in [(-9000,-5500),(-5500,-4500),(-4500,-3500),(-3500,-2500),(-2500,-1500),(-1500,-600),(-600,-200),(-200,-20),(20,200),(200,500),(500,1000),(1000,2000),(2000,3500),(3500,6000)]: print(lo,hi,pal(lo,hi,lat<58))
