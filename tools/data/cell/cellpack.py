import sys;sys.path.insert(0,'work/cell');sys.path.insert(1,'work/body')
import numpy as np,json,os,fast_simplification as fs
from scipy import ndimage as nd
from skimage.measure import marching_cubes
os.chdir('work/body')
import pack
os.chdir('work/cell')
pack.OUT='site/data/cell/';os.makedirs(pack.OUT,exist_ok=True)
R3=np.array([32.,32.,41.92])   # nm per voxel at s3
raw=lambda l,s='s3':np.load(f'raw/{l}_{s}.npy',mmap_mode='r')
def surf(m,h,lo=(0,0,0),tris=20000,sig=.8,lev=.5,name='p',col=(200,200,200),agg=5,minvox=0):
    """smoothed surface of a mask; h = voxel size, lo = corner in voxels; result in page axes, nm"""
    m=np.asarray(m)
    if minvox:
        lb,n=nd.label(m);c=np.bincount(lb.ravel());c[0]=0;m=(c>=minvox)[lb]
    f=nd.gaussian_filter(np.pad(m.astype(np.float32),2),sig);V,F,_,_=marching_cubes(f,lev);del f
    V=(V-2+np.array(lo)+.5)*h
    if len(F)>tris:
        k=400./max(np.ptp(V,0).max(),1);W=(V*k).astype(np.float32);F=F.astype(np.int32)
        for ag in(agg,7,9,11,13):
            if len(F)<tris*1.15:break
            W,F=fs.simplify(W,F,target_count=int(tris),agg=ag);W=np.asarray(W,np.float32);F=np.asarray(F,np.int32)
        V=np.array(W,float)/k
    V=np.array(V,float);F=np.array(F);return(name,to(V),F[:,::-1] if WIND else F,col)
WIND=True
def to(V):return np.c_[V[:,0],V[:,2],-V[:,1]]     # pack.save turns this into x, -y, -z
def out(V):return np.c_[V[:,0],-V[:,1],-V[:,2]]
