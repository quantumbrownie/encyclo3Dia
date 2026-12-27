import subprocess,re,numpy as np,eccodes as ec,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
B='https://noaa-gfs-bdp-pds.s3.amazonaws.com'
def get(j):
    d,h=j;u=f'{B}/gfs.{d}/{h}/atmos/gfs.t{h}z.pgrb2.0p50.f000'
    for _ in range(3):
        try:
            t=subprocess.run(['curl','-sS','-m','30',u+'.idx'],capture_output=True,text=True).stdout.split('\n')
            k=next(i for i,l in enumerate(t) if ':UGRD:10 m above' in l);a=int(t[k].split(':')[1]);b=int(t[k+2].split(':')[1])-1
            r=subprocess.run(['curl','-sS','-m','60','-r',f'{a}-{b}',u],capture_output=True).stdout
            i=r.find(b'GRIB',4);o=[]
            for m in(r[:i],r[i:]):
                g=ec.codes_new_from_message(m);o.append(ec.codes_get_values(g).reshape(361,720));ec.codes_release(g)
            return np.array(o)
        except Exception as e: err=e
    print('fail',j,repr(err)[:80]);return None
J={'jan':[(f'202601{d:02d}',h) for d in range(1,32) for h in('00','12')],'jul':[(f'202607{d:02d}',h) for d in range(1,32) for h in('00','12')],'year':[(f'2026{m:02d}{d:02d}',['00','06','12','18'][(i+m)%4]) for m in range(1,13) for i,d in enumerate((3,8,13,18,23))]}
J['year']=[x for x in J['year'] if x[0]<'20261226']
enc=lambda x,m:np.clip(np.round(x*127/m+128),0,255).astype('uint8')
with ThreadPoolExecutor(8) as ex:
    for k,js in J.items():
        R=[x for x in ex.map(get,js) if x is not None];M=np.roll(np.mean(R,0),360,2);np.save(k+'.npy',M);s=np.hypot(*M);print(k,len(R),'of',len(js),'max mean',s.max().round(1),flush=True)
        Image.fromarray(np.dstack([enc(M[0],20),enc(M[1],20),np.zeros((361,720),'uint8')])).save(f'site/img/earth/wind_{k}.png',optimize=True)
