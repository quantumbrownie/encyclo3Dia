# every building in a square, with the best height there is.
# In order: a mapped height, floors x 3.2 m, Google's height map (2023, about 5 m out on average, not everywhere), then a guess from similar neighbours.
import json,math,os,warnings,numpy as np,shapely,rasterio,pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform,transform_bounds
from rasterio.windows import from_bounds
from scipy.spatial import cKDTree
from index import W,s3,again
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MAX_RETRY='5',GDAL_HTTP_RETRY_DELAY='2')
warnings.filterwarnings("ignore",message="All-NaN");R0=6371000;OV=json.load(open(W+'overture.json'));GG=json.load(open(W+'google.json'));fs=s3()
def flat(la0,lo0):
    """degrees to metres east and north on the plane that touches the ground at a point"""
    s0,c0=math.sin(math.radians(la0)),math.cos(math.radians(la0))
    def f(P):
        a=np.radians(P[:,1]);l=np.radians(P[:,0]-lo0);return np.column_stack([R0*np.cos(a)*np.sin(l),R0*(np.sin(a)*c0-np.cos(a)*np.cos(l)*s0)])
    return f
def overture(la,lo,half):
    dy=half/111195;dx=dy/math.cos(math.radians(la));a,b,c,d=lo-dx,la-dy,lo+dx,la+dy;out=[]
    for t in('building','building_part'):
        cols=['id','bbox','geometry','height','num_floors','is_underground','class' if t=='building' else 'building_id']+(['has_parts'] if t=='building' else ['min_height'])
        def one(q):
            q=again(lambda:pq.ParquetFile(fs.open_input_file(q[1]),pre_buffer=True).read_row_group(q[2],columns=cols));B=q['bbox'].combine_chunks();f=lambda n:pc.struct_field(B,n)
            return q.filter(pc.and_(pc.and_(pc.less(f('xmin'),c),pc.greater(f('xmax'),a)),pc.and_(pc.less(f('ymin'),d),pc.greater(f('ymax'),b)))).drop(['bbox'])
        with ThreadPoolExecutor(8) as P:r=list(P.map(one,[q for q in OV if q[0]==t and q[3]<=c and q[5]>=a and q[4]<=d and q[6]>=b]))
        out.append(pa.concat_tables(r).to_pandas(types_mapper=None) if r else None)
    return out
def google(la,lo,half,G):
    """mean of Google's height map under each outline (degrees), or nan"""
    H=np.full(len(G),np.nan);dy=half/111195;dx=dy/math.cos(math.radians(la));BB={}
    for e,u,x,y,s,w,h in GG:
        if abs(e%100*6-183-lo)>5 or (e//100==326)!=(la>=0):continue
        if e not in BB:BB[e]=transform_bounds('EPSG:4326',f'EPSG:{e}',lo-dx,la-dy,lo+dx,la+dy)
        a,b,c,d=BB[e]
        if x>=c or x+w*s<=a or y<=b or y-h*s>=d:continue
        a,b,c,d=max(a,x),max(b,y-h*s),min(c,x+w*s),min(d,y);n=(int((d-b)/2),int((c-a)/2))
        if min(n)<2:continue
        def rd():
            with rasterio.open('/vsicurl/https://storage.googleapis.com/'+u) as r:return r.read(2,window=from_bounds(a,b,c,d,r.transform),out_shape=n)
        A=again(rd);g=shapely.transform(G,lambda P:np.column_stack(transform('EPSG:4326',f'EPSG:{e}',P[:,0],P[:,1])));B=shapely.bounds(g);k=np.flatnonzero((B[:,0]>=a)&(B[:,2]<=c)&(B[:,1]>=b)&(B[:,3]<=d)&np.isnan(H))
        if not len(k):continue
        M=rasterize(((g[i],j+1) for j,i in enumerate(k)),out_shape=n,transform=from_origin(a,d,(c-a)/n[1],(d-b)/n[0]),fill=0,dtype='int32');ok=(M>0)&(A>=0)
        N=np.bincount(M[ok],minlength=len(k)+1)[1:];S=np.bincount(M[ok],A[ok].astype(float),minlength=len(k)+1)[1:]
        C=shapely.get_coordinates(shapely.centroid(g[k]));r=np.clip(((d-C[:,1])/2).astype(int),0,n[0]-1);q=np.clip(((C[:,0]-a)/2).astype(int),0,n[1]-1);p=A[r,q].astype(float)
        v=np.where(N>0,S/np.maximum(N,1),np.where(p>=0,p,np.nan));v[v<1.5]=np.nan;H[k]=np.maximum(v,2.5)
    return H
def guess(X,A,H):
    """five known buildings of like size within 300 m, or failing that a height that fits the outline"""
    k=np.isfinite(H);o=np.full(len(H),np.nan);m=~k
    if k.sum()>=5 and m.any():
        F=np.column_stack([X,np.log2(np.maximum(A,8))*60]);d,i=cKDTree(F[k]).query(F[m],5,distance_upper_bound=300);V=np.append(H[k],np.nan)[i];o[m]=np.where(np.isfinite(d).sum(1)>=3,np.nanmedian(np.column_stack([V,np.full(len(V),np.nan)]),1),np.nan)
    known=H[k];med=min(np.median(known),18) if len(known)>8 else 8;f=np.maximum(3.5,np.minimum(med,2.2*np.sqrt(A)/3+3))
    # a small footprint is never a tower on a guess
    return np.where(np.isfinite(o),np.minimum(np.minimum(o,45),3.2*np.sqrt(A)),f)
def load(la,lo,half,at=None):
    """buildings: outlines in metres round `at`, heights, how each is known (0 mapped, 1 floors, 2 Google, 3 guess). parts: outline, height, base"""
    b,p=overture(la,lo,half);T=flat(*(at or(la,lo)))
    b=b[~b['is_underground'].fillna(False).astype(bool)];g=shapely.make_valid(shapely.from_wkb(b['geometry'].to_numpy()));h=b['height'].to_numpy(float,na_value=np.nan).copy();n=b['num_floors'].to_numpy(float,na_value=np.nan);h[h<1]=np.nan
    kind=np.where(np.isfinite(h),0,np.where(np.isfinite(n)&(n>0),1,3));h=np.where(kind==1,n*3.2+.8,h);q=np.flatnonzero(kind==3)
    if len(q):v=google(la,lo,half,g[q]);h[q]=v;kind[q[np.isfinite(v)]]=2
    G=shapely.transform(g,T);A=shapely.area(G);X=shapely.get_coordinates(shapely.centroid(G));f=guess(X,A,h);h=np.where(np.isfinite(h),h,f)
    roof=(b['class']=='roof').to_numpy();parts=(np.array([],object),np.array([]),np.array([]))
    if p is not None and len(p):
        ph=p['height'].to_numpy(float,na_value=np.nan);pn=p['num_floors'].to_numpy(float,na_value=np.nan);ph=np.where(np.isfinite(ph),ph,pn*3.2+.8);ok=np.isfinite(ph)&~p['is_underground'].fillna(False).astype(bool).to_numpy()
        parts=(shapely.transform(shapely.make_valid(shapely.from_wkb(p['geometry'].to_numpy()[ok])),T),ph[ok],np.nan_to_num(p['min_height'].to_numpy(float,na_value=np.nan)[ok]))
    return{'g':G,'h':h,'kind':kind,'area':A,'xy':X,'roof':roof,'parts':parts}
