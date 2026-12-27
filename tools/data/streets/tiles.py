import requests,gzip,os,threading,math,functools
from pmtiles.tile import deserialize_header,deserialize_directory,find_tile,zxy_to_tileid
from concurrent.futures import ThreadPoolExecutor
URL='https://build.protomaps.com/20261226.pmtiles';loc=threading.local();os.makedirs('cache',exist_ok=True)
def rng(o,n):
    s=getattr(loc,'s',None) or requests.Session();loc.s=s
    for k in range(6):
        try:
            r=s.get(URL,headers={'Range':f'bytes={o}-{o+n-1}'},timeout=60)
            if r.status_code==206:return r.content
        except Exception as e:pass
        import time;time.sleep(1+k*2)
    raise IOError(o)
_h=rng(0,16384);H=deserialize_header(_h[:127]);ROOT=deserialize_directory(_h[H['root_offset']:H['root_offset']+H['root_length']])
lk={}
@functools.lru_cache(4000)
def leaf(o,n):return deserialize_directory(rng(H['leaf_directory_offset']+o,n))
def tile(z,x,y):
    f=f'cache/{z}_{x}_{y}'
    if os.path.exists(f):return open(f,'rb').read()
    i=zxy_to_tileid(z,x,y);d=ROOT
    for _ in range(4):
        e=find_tile(d,i)
        if not e:b=b'';break
        if e.run_length==0:d=leaf(e.offset,e.length);continue
        b=gzip.decompress(rng(H['tile_data_offset']+e.offset,e.length));break
    open(f,'wb').write(b);return b
def xy(z,lat,lon):
    n=2**z;s=math.sin(math.radians(lat));return (lon+180)/360*n,(.5-math.log((1+s)/(1-s))/4/math.pi)*n
def box(z,la0,lo0,la1,lo1):
    a,b=xy(z,la1,lo0);c,d=xy(z,la0,lo1);return[(z,x,y) for x in range(int(a),int(c)+1) for y in range(int(b),int(d)+1)]
