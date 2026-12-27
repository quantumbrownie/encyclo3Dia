import json,struct,io,os,sys,base64,hashlib,numpy as np
from PIL import Image
from pick import P
R3={x['id']:x for x in json.load(open('3dmr.json'))};O='work/bld/parts/build';I='work/bld/parts/img';os.makedirs(O,exist_ok=True);os.makedirs(I,exist_ok=True)
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def var(a):
    a=np.asarray(a,np.int64).ravel();z=np.where(a>=0,a*2,-a*2-1).astype(np.uint64);out=np.zeros((len(z),5),np.uint8);n=np.ones(len(z),int)
    for k in range(5):
        out[:,k]=(z&127)
        z=z>>np.uint64(7);m=z>0
        out[m,k]|=128;n[m]=k+2
    return base64.b64encode(out[np.arange(5)[None]<n[:,None]].tobytes()).decode()
def quat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def load(i):
    b=open(f'glb/{i}.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);B=b[28+n:]
    def acc(k):
        a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);t=np.dtype(CT[a['componentType']]);c=NC[a['type']];st=v.get('byteStride',0)
        if st and st!=t.itemsize*c:return np.array([np.frombuffer(B,t,c,o+j*st) for j in range(a['count'])])
        return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
    parts={}
    def walk(k,M):
        d=g['nodes'][k];T=np.eye(4)
        if 'matrix' in d:T=np.array(d['matrix']).reshape(4,4).T
        else:
            T[:3,:3]=quat(d.get('rotation',[0,0,0,1]))*np.array(d.get('scale',[1,1,1]));T[:3,3]=d.get('translation',[0,0,0])
        M=M@T
        if 'mesh' in d:
            for p in g['meshes'][d['mesh']]['primitives']:
                v=acc(p['attributes']['POSITION'])@M[:3,:3].T+M[:3,3];u=acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(v),2));ix=acc(p['indices']).ravel() if 'indices' in p else np.arange(len(v))
                parts.setdefault(p.get('material',-1),[]).append((v,u,ix.astype(np.int64)))
        for c in d.get('children',[]):walk(c,M)
    for k in g['scenes'][g.get('scene',0)]['nodes']:walk(k,np.eye(4))
    out=[]
    for m,L in parts.items():
        o=0;V=[];U=[];X=[]
        for v,u,ix in L:V.append(v);U.append(u);X.append(ix+o);o+=len(v)
        md=g['materials'][m] if m>=0 else {};pb=md.get('pbrMetallicRoughness',{});f=np.array(pb.get('baseColorFactor',[1,1,1,1])[:3]);c=np.where(f<.0031308,f*12.92,1.055*f**(1/2.4)-.055);tex=None
        if 'baseColorTexture' in pb:
            im=g['images'][g['textures'][pb['baseColorTexture']['index']]['source']];w=g['bufferViews'][im['bufferView']];raw=B[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']];tex=hashlib.md5(raw).hexdigest()[:8];fn=f'{I}/{tex}.webp'
            if not os.path.exists(fn):
                q=Image.open(io.BytesIO(raw)).convert('RGB');s=512/max(q.size);q.resize((round(q.width*s),round(q.height*s)),Image.LANCZOS).save(fn,quality=78,method=6)
        out.append((np.vstack(V),np.vstack(U),np.concatenate(X),[round(float(x),3) for x in c],tex,round(pb.get('roughnessFactor',1),2),round(pb.get('metallicFactor',1),2),md.get('name','')))
    return out
meta=json.load(open('meta.json')) if os.path.exists('meta.json') else {}
if __name__=='__main__':
    for k in(sys.argv[1:] or P):
        ids,lift,_=P[k];M=[];b0=R3[ids[0]];S=1
        for i in ids:
            for m in load(i):
                x=R3[i];off=np.array([(x['lon']-b0['lon'])*111320*np.cos(np.radians(b0['lat'])),lift,-(x['lat']-b0['lat'])*111195]);M.append((m[0]+off,)+m[1:])
        V=np.vstack([m[0] for m in M]);lo,hi=V.min(0),V.max(0);S=float(max(hi[0]-lo[0],hi[2]-lo[2],hi[1]));q=max(S/24000,.004);D=[];tri=0
        for v,u,X,c,tex,r,me,nm in M:
            v=v.copy();v[:,1]=np.maximum(v[:,1],0);T=X.reshape(-1,3)
            # drop triangles flattened onto the ground or without area
            a=np.linalg.norm(np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]]),axis=1);T=T[(a>1e-5)&~(v[T][:,:,1].max(1)<=.02)]
            if not len(T):continue
            VQ=np.round(v/q).astype(np.int64);UQ=np.round(u*128).astype(np.int64) if tex else np.zeros((len(v),2),np.int64)
            # order points by first use so the index differences stay small
            f,first=np.unique(T.ravel(),return_index=True);o=f[np.argsort(first)];mp=np.zeros(len(v),np.int64);mp[o]=np.arange(len(o));X2=mp[T.ravel()];VQ=VQ[o];UQ=UQ[o]
            e={'n':len(o),'t':len(T),'c':c,'r':r,'m':me,'v':var(np.diff(VQ,axis=0,prepend=0)),'i':var(np.diff(X2,prepend=0))}
            if tex:e['x']=tex;e['u']=var(np.diff(UQ,axis=0,prepend=0))
            D.append(e);tri+=len(T)
        json.dump({'q':round(q,6),'m':D},open(f'{O}/{k}.json','w'),separators=(',',':'))
        meta[k]={'lat':b0['lat'],'lon':b0['lon'],'h':round(float(hi[1]),1),'w':round(float(max(hi[0]-lo[0],hi[2]-lo[2])),1),'S':round(S,1),'c':[round(float((hi[0]+lo[0])/2),1),round(float((hi[2]+lo[2])/2),1)]}
        print(k,tri,os.path.getsize(f'{O}/{k}.json')//1024,'KB',meta[k],flush=True)
    json.dump(meta,open('meta.json','w'))
