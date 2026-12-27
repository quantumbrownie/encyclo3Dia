from n5 import *
import time
for l in ['pm_seg','nucleus_seg','ne_seg','er_seg','golgi_seg','mito_seg','lyso_seg','endo_seg','ld_seg','cent_seg','chrom_seg','np_seg','nucleolus_seg']:
    f=f'raw/{l}_s3.npy'
    if os.path.exists(f):continue
    try:
        t=time.time();v=vol(l,'s3');np.save(f,v);u=np.unique(v);print(l,v.shape,v.dtype,'ids',len(u)-1,'fill',round((v>0).mean(),4),round(time.time()-t),'s',flush=True)
    except Exception as e:print(l,repr(e)[:200],flush=True)
