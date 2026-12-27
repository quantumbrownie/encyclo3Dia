from cell import *
v=fix(raw('mito_seg'));v[~near|inn]=0;c=np.bincount(v.ravel());ob=nd.find_objects(v);r=[]
for i in range(1,len(c)):
    if 4000<c[i]<16000:
        b=ob[i-1];e=np.array([(q.stop-q.start) for q in b])*R3/1000;r.append((int(i),int(c[i]),np.round(e,2).tolist(),[int(q.start) for q in b]))
r.sort(key=lambda a:abs(max(a[2])-2.2));print(r[:14])
np_=np.asarray(raw('np_seg'));cc=np.bincount(np_.ravel());k=np.flatnonzero(cc)[1:];sh=nd.binary_dilation(nuc,iterations=3)&~nd.binary_erosion(nuc,iterations=3)
co=np.array(nd.center_of_mass(np.ones(np_.shape,np.uint8),np_,k));ok=sh[tuple(co.astype(int).T)];print('pores',len(k),ok.sum(),np.percentile(cc[k][ok],[5,25,50,75,95]));np.save('raw/pores.npy',np.c_[co,cc[k]][ok])
