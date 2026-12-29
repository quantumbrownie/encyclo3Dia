import os,sys,pickle;os.chdir('/tmp/bp');sys.path.insert(0,'/home/user/encyclo3Dia/tools/data/body')
import numpy as np
os.makedirs('/tmp/bp/site/data/body',exist_ok=True)
import pack as K
KEEP=K.KEEP;P=K.P;nm=K.nm
skin=[i for i in KEEP if nm(i)=='Skin'][0];b=np.array(P[skin]['b'])
O=np.array([(b[0,0]+b[1,0])/2,(b[0,2]+b[1,2])/2,-(b[0,1]+b[1,1])/2]);S=b[1,2]-b[0,2]
M={}
def cat(i):return 'skin' if i==skin else 'bone' if i in K.bone else 'mus' if i in K.mus else None
for i in KEEP:
    c=cat(i)
    if c:
        V,F=K.ld(i);M[i]=dict(n=nm(i),c=c,V=(np.c_[V[:,0],V[:,2],-V[:,1]]-O)/1000,F=F)
pickle.dump(dict(M=M,O=O,S=S),open('/tmp/bp/m.pkl','wb'));print(len(M),O,S)
print(sorted(m['n'] for m in M.values() if m['c']=='bone'))
