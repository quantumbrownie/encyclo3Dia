import requests,zlib,numpy as np,os,json,threading,itertools
from concurrent.futures import ThreadPoolExecutor
B='https://janelia-cosem-datasets.s3.amazonaws.com/jrc_hela-2/jrc_hela-2.n5/labels/';loc=threading.local();os.makedirs('raw',exist_ok=True)
def get(u):
    s=getattr(loc,'s',None) or requests.Session();loc.s=s
    for k in range(6):
        try:
            r=s.get(B+u,timeout=60)
            if r.status_code==200:return r.content
            if r.status_code in(403,404):return None
        except Exception:pass
        import time;time.sleep(1+k)
    raise IOError(u)
def attrs(l,s):return json.loads(get(f'{l}/{s}/attributes.json'))
def vol(l,s,lo=None,hi=None,binary=False):
    """array [x,y,z] of labels, for a box in voxels"""
    a=attrs(l,s);D=a['dimensions'];K=a['blockSize'];lo=lo or[0,0,0];hi=hi or D;hi=[min(h,d) for h,d in zip(hi,D)];dt=np.dtype(a['dataType']).newbyteorder('>')
    out=np.zeros([h-q for h,q in zip(hi,lo)],np.uint8 if binary else a['dataType'])
    G=list(itertools.product(*[range(q//k,(h-1)//k+1) for q,h,k in zip(lo,hi,K)]))
    def one(g):
        b=get(f'{l}/{s}/{g[0]}/{g[1]}/{g[2]}')
        if b is None:return
        n=int.from_bytes(b[2:4],'big');d=[int.from_bytes(b[4+4*i:8+4*i],'big') for i in range(n)];v=np.frombuffer(zlib.decompress(b[4+4*n:],47),dt).reshape(d[::-1]).transpose(2,1,0)
        o=[i*k for i,k in zip(g,K)];A=[max(q,x) for q,x in zip(lo,o)];Z=[min(h,x+e) for h,x,e in zip(hi,o,d)]
        if any(z<=x for x,z in zip(A,Z)):return
        w=v[tuple(slice(x-p,z-p) for x,z,p in zip(A,Z,o))];out[tuple(slice(x-q,z-q) for x,z,q in zip(A,Z,lo))]=(w>0) if binary else w
    with ThreadPoolExecutor(24) as p:list(p.map(one,G))
    return out
