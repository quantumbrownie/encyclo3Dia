from n5 import *
import sys,pickle
# microtubules: gather each one's points block by block, at 16 nm
a=attrs('mt-out_seg','s2');D=a['dimensions'];S={}
for x0 in range(0,D[0],250):
    v=vol('mt-out_seg','s2',[x0,0,0],[x0+250,D[1],D[2]]);i=np.argwhere(v>0)
    if not len(i):continue
    k=v[tuple(i.T)].astype(np.int64);i[:,0]+=x0;q=np.unique(np.c_[k,i//3],axis=0)
    for g in np.split(q,np.flatnonzero(np.diff(q[:,0]))+1):S.setdefault(int(g[0,0]),[]).append(g[:,1:])
    print(x0,len(S),flush=True)
pickle.dump({k:np.vstack(v).astype(np.int16) for k,v in S.items()},open('raw/mt.pkl','wb'))
