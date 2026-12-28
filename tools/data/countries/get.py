# Downloads what make.py needs, into work/: outlines, heights, colours and people. Run it again to carry on after a stop.
# Outlines: Natural Earth 1:10m. Heights: Terrain Tiles on AWS, only levels where the land is GMTED2010 or SRTM, both public domain.
# Colours: ESA WorldCover Sentinel-2 composite 2021, read the same way as in ../land-colour. People: Kontur Population, November 2023.
import gzip,json,math,os,shutil,sys
from concurrent.futures import ProcessPoolExecutor,ThreadPoolExecutor
import numpy as np,requests
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','land-colour'))
import get as colour
from places import PLACES
G=100;S=requests.Session()
KONTUR='https://geodata-eu-central-1-kontur-public.s3.amazonaws.com/kontur_datasets/kontur_population_20231101_%s.gpkg.gz'

def save(url,path):
    if os.path.exists(path):return
    r=S.get(url,timeout=300,stream=True);r.raise_for_status();r.raw.decode_content=True
    with open(path+'.part','wb') as f:shutil.copyfileobj(r.raw,f)
    os.rename(path+'.part',path)

def zoom(p):   # about 700 heights along the longer side; level 7 is the last where everything is public domain, outside Canada
    w,s,e,n=p['box'];return min(7,max(4,math.ceil(math.log2(700/256*360/max(e-w,(n-s)*1.2)))))

def tiles(p):
    z=zoom(p);w,s,e,n=p['box'];y=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**z;x=lambda lo:(lo+180)/360*2**z
    return[(z,i,j) for i in range(int(x(w)),int(x(e))+1) for j in range(int(y(n)),int(y(s))+1)]

def square(k):
    f='work/colour/'+colour.name(k)+'.npy'
    if os.path.exists(f):return
    try:colour.G=G;colour.out='work/colour';colour.square(k)
    except Exception as x:print(k,repr(x))

def many(K):
    with ThreadPoolExecutor(24) as t:list(t.map(square,K))

if __name__=='__main__':
    for d in('tiles','colour'):os.makedirs('work/'+d,exist_ok=True)
    save('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson','work/countries.geojson')
    for r in('r4','r6'):
        if not os.path.exists(f'work/{r}.gpkg'):
            save(KONTUR%r,f'work/{r}.gz')
            with gzip.open(f'work/{r}.gz') as a,open(f'work/{r}.gpkg','wb') as b:shutil.copyfileobj(a,b)
    T={t for p in PLACES.values() for t in tiles(p)}
    with ThreadPoolExecutor(16) as t:list(t.map(lambda q:save('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'%q,'work/tiles/%d-%d-%d.png'%q),T))
    from shapely.geometry import shape,box
    from shapely import union_all
    N=json.load(open('work/countries.geojson'))['features'];code=lambda f:f['properties']['ISO_A2_EH']
    A=union_all([shape(f['geometry']).buffer(0).intersection(box(*p['box'])) for p in PLACES.values() for f in N if code(f)==p['code']])
    def near(k):n=colour.name(k);la=int(n[1:3])*(1 if n[0]=='N' else -1);lo=int(n[4:7])*(1 if n[3]=='E' else -1);return A.intersects(box(lo,la,lo+1,la+1))
    K=[k for k in colour.squares() if near(k)];print(len(T),'tiles of heights,',len(K),'squares of colour')
    with ProcessPoolExecutor(4) as p:list(p.map(many,[K[i::4] for i in range(4)]))
