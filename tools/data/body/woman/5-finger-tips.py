import sys;sys.path.insert(0,'/tmp/work');import pickle,numpy as np
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import dijkstra,connected_components
from scipy.spatial import cKDTree
Fm=pickle.load(open('/tmp/hra/fm.pkl','rb'));m=pickle.load(open('/tmp/bp/m.pkl','rb'))['M'];B={}
for x in m.values():
    if x['c']=='bone':B.setdefault(x['n'],x['V'])
ms=[x for x in m.values() if x['c']=='skin'][0]['V']
V,F=Fm['skin'];E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);w=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1);n=len(V);G=coo_matrix((w,(E[:,0],E[:,1])),(n,n)).tocsr()
J={}
FING=['thumb','index finger','middle finger','ring finger','little finger']
for side,sg in(('left',1),('right',-1)):
    X=V*[sg,1,1]
    # the hand is the part farthest out; walk from the farthest finger tip
    start=np.argmax(X[:,0]-.0*X[:,1]);d0=dijkstra(G,indices=int(np.argmin(np.abs(X-np.array([0.0,.35,.08])).sum(1))),directed=False)
    far=(X[:,0]>.33)&(X[:,1]<.0+.2)
    # finger tips: places farther along the skin from the chest than all their neighbours within 2 cm
    H=np.where(far)[0];t=cKDTree(V[H]);tips=[i for k,i in enumerate(H) if d0[i]>=d0[H[t.query_ball_point(V[i],.017)]].max()]
    print(side,'tips',[(np.round(X[i],3).tolist(),round(d0[i],3)) for i in tips])
    J[side]=dict(tips=tips,d0=d0)
pickle.dump(J,open('/tmp/hra/j.pkl','wb'))
