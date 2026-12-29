import json,struct,numpy as np,pickle
f=open('/tmp/hra/latest.glb','rb');f.read(12);n,_=struct.unpack('<II',f.read(8));J=json.loads(f.read(n));f.read(8);off=f.tell()
B=np.memmap('/tmp/hra/latest.glb',np.uint8,'r',offset=off)
T={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'};K={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);k=K[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0) or t.itemsize*k
    r=np.lib.stride_tricks.as_strided(B[o:o+s*(a['count']-1)+t.itemsize*k],(a['count'],t.itemsize*k),(s,1)) if 0 else np.stack([np.frombuffer(B[o:o+s*(a['count']-1)+t.itemsize*k].tobytes().ljust(s*a['count'],b'\0'),np.uint8).reshape(a['count'],s)[:,:t.itemsize*k]])[0]
    return np.frombuffer(r.tobytes(),t).reshape(-1,k)
def mat(n):
    if 'matrix' in n:return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);M[:3,:3]=R*np.array(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
out=[]
def go(i,M,path):
    n=J['nodes'][i];M=M@mat(n);path=path+[n.get('name','?')]
    if 'mesh' in n:
        V=[];F=[];b=0
        for p in J['meshes'][n['mesh']]['primitives']:
            v=acc(p['attributes']['POSITION'])@M[:3,:3].T+M[:3,3];q=acc(p['indices']).reshape(-1,3).astype(int)+b;V.append(v);F.append(q);b+=len(v)
        V=np.vstack(V);F=np.vstack(F);k=np.round(V*1e5).astype(np.int64);u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);F=inv.ravel()[F];V=V[ix];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
        if np.linalg.det(M[:3,:3])<0:F=F[:,::-1]
        out.append((path,V,F))
    for c in n.get('children',[]):go(c,M,path)
for r in J['scenes'][0]['nodes']:go(r,np.eye(4),[])
pickle.dump(out,open('/tmp/hra/f.pkl','wb'));A=np.vstack([v for _,v,_ in out]);print(len(out),A.min(0),A.max(0))
# The newest set (v1.10) has lost the pubis and ischium, so run this twice: as it is, and with v1.8.glb in place of latest.glb,
# writing f18.pkl and keeping only paths with 'pelvis' in them. Then put both into one list by name, in the man's frame (metres):
def together():
    T=np.array([.0061,-.0671,.0555]);A={}
    for f in('f','f18'):
        for p,v,q in pickle.load(open(f'/tmp/hra/{f}.pkl','rb')):A[p[-1].replace('VH_F_','')]=(v+T,q)
    pickle.dump(A,open('/tmp/hra/fm.pkl','wb'))
