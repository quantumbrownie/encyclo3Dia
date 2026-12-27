import json,re,numpy as np,base64,os,sys,zlib
import fast_simplification as fs
D=json.load(open('parts.json'));P=D['P'];E={k:set(v) for k,v in D['E'].items()}
OUT='site/data/body/';os.makedirs(OUT,exist_ok=True)
def ld(i):
    V=[];F=[]
    for l in open(P[i]['f']):
        if l[:2]=='v ':V.append(l.split()[1:4])
        elif l[:2]=='f ':F.append([int(q.split('/')[0])-1 for q in l.split()[1:4]])
    V=np.array(V,float);F=np.array(F)
    # weld
    k=np.round(V*50).astype(np.int64);u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();F=inv[F];V=V[ix]
    F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return V,F
# one of each: the two trees repeat some parts
seen={};KEEP=set()
for i,p in P.items():
    b=np.round(np.array(p['b'])/3).ravel()
    k=(p['n'],tuple(b))
    if k in seen:continue
    seen[k]=i;KEEP.add(i)
def vol(p):return np.prod([max(b-a,.5) for a,b in zip(*p['b'])])
nm=lambda i:P[i]['n'];rx=lambda r:{i for i in KEEP if re.search(r,nm(i),re.I)}
g=lambda *k:set().union(*[E.get(q,set()) for q in k])&KEEP
bone=g('bone organ','tooth','cartilage organ','intervertebral disk')-rx('larynge|cricoid|thyroid cart|arytenoid|trache')
bone|=rx(r'costal cartilage|manubrium|body of sternum|xiphoid')
pulA=g('pulmonary artery')|rx('pulmonary trunk');pulV=g('pulmonary vein')
private=rx('penis|testis|deferent|pubic hair|perine|bulbospong|ischiocav|glans|scrot|epididym|seminal|prostate|urethra')
vein=(g('vein')|rx(r'\bvein|vena|venous|tributary'))-pulA-pulV-private;art=(g('artery','aorta')|rx(r'arter|aorta|celiac trunk|costocervical|thyrocervical|brachiocephalic'))-pulA-pulV-vein-private-rx('hepatovenous|leaflet')
vein-=rx('Hepatovenous|sinus of nose|ligament')
mus=(g('muscle organ')|rx(r'vastus|biceps|pectoralis|rectus femoris|gastrocnemius|deltoid|trapezius|triceps|flexor|pronator|adductor|iliotibial|calcaneal tendon|linea alba|levatores|iliococc|pubococc|puborect|interossei|lumbrical|longus colli|interosseous membrane|diaphragm|oblique|platysma|plantar aponeurosis'))-bone-art-vein-private-rx('nerve|vein|arter|papillary|gyrus')
mus-=rx(r'levator veli|tensor veli|uvular|constrictor|arytenoid|cricothy|palatogl')
nerv=(g('brain','spinal cord','nerve trunk','optic nerve'))-art-vein-rx('ventricle|arter|vein|cavity|aqueduct|tentorium')
C=dict(bone=(232,220,196),tooth=(250,248,240),cart=(170,196,206),mus=(178,62,54),tend=(224,206,188),art=(206,44,40),vein=(62,92,178),brain=(226,170,160),nerve=(240,214,110),liver=(142,58,44),stomach=(222,146,130),small=(232,160,140),large=(196,120,104),kidney=(150,56,50),blad=(230,196,120),spleen=(124,48,72),panc=(236,196,120),gall=(96,140,70),thymus=(216,170,160),trach=(214,206,190),lung=(236,160,160),eso=(206,130,116),adr=(232,190,90),tongue=(214,110,110),eye=(245,245,245),wall=(190,72,66),valve=(246,226,206),fat=(236,204,120))
def col(i):
    n=nm(i).lower()
    if i in pulA:return C['vein']
    if i in pulV:return C['art']
    if i in vein:return C['vein']
    if i in art:return C['art']
    if i in g('tooth'):return C['tooth']
    if i in bone:return C['cart'] if re.search('cartilage|disk|disc',n) else C['bone']
    if i in mus:return C['tend'] if re.search('tendon|aponeur|membrane|iliotibial|linea|retinac|fascia',n) else C['mus']
    return None
def mesh(ids,tot,colour=None,mind=24,power=.5):
    M=[(i,*ld(i)) for i in ids];a=[]
    for i,V,F in M:
        e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);a.append(np.linalg.norm(e,axis=1).sum()/2)
    a=np.array(a);w=a**power;w/=w.sum();o=[]
    # hand out triangles by size, never more than a part has
    n=np.array([len(F) for _,_,F in M]);t=np.minimum(n,np.maximum(mind,w*tot))
    for _ in range(6):
        left=tot-t.sum();f=t<n
        if left<=0 or not f.any():break
        t=np.minimum(n,t+f*w*left/max(w[f].sum(),1e-9))
    for (i,V,F),k in zip(M,t):
        if k<len(F)*.95 and len(F)>40:
            
            for ag in(5,8,10):
                if len(F)<k*1.25:break
                V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=int(max(k,20)),agg=ag,lossless=False);V=np.array(V,float);F=np.array(F)
        if len(F)<4:continue
        c=(colour(i) if colour else None) or col(i) or (200,150,140);o.append((i,V,F,c))
    return o
def zz(a):a=a.astype(np.int64);return np.where(a>=0,a*2,-a*2-1)
def var(a):
    o=bytearray()
    for v in a.tolist():
        while v>127:o.append(v&127|128);v>>=7
        o.append(v)
    return bytes(o)
ROT=[0]
def turn(A):return np.c_[A[:,2],A[:,1],-A[:,0]] if ROT[0] else A
def save(name,parts,origin=None,scale=None,labels=None,swap=True):
    # x: his left, y: up, z: forward; millimetres
    A=[turn(np.c_[V[:,0],V[:,2],-V[:,1]]) for _,V,_,_ in parts];lo=np.min([a.min(0) for a in A],0);hi=np.max([a.max(0) for a in A],0)
    if origin is None:origin=(lo+hi)/2
    if scale is None:scale=(hi-lo).max()
    q=(hi-lo).max()/65535 if (hi-lo).max()>400 else (hi-lo).max()/16383
    q=max(q,scale/16000);vs=[];ix=[];cs=[];base=0;prev=np.zeros(3,np.int64);last=0;T=0
    for (i,_,F,c),a in zip(parts,A):
        u,first=np.unique(F.ravel(),return_index=True);order=u[np.argsort(first)];mp=np.zeros(len(a),int);mp[order]=np.arange(len(order));F=mp[F];a=np.round((a[order]-origin)/q).astype(np.int64)
        vs.append(zz(np.diff(np.vstack([prev,a]),axis=0)).ravel());prev=a[-1]
        f=(F+base).ravel();ix.append(zz(np.diff(np.r_[last,f])));last=f[-1];base+=len(a);cs.append([len(a),*c]);T+=len(F)
    v=var(np.concatenate(vs));x=var(np.concatenate(ix));d={'q':q/scale,'n':base,'t':T,'c':cs,'v':base64.b64encode(v).decode(),'i':base64.b64encode(x).decode()}
    if labels:d['l']=labels
    json.dump(d,open(OUT+name+'.json','w'),separators=(',',':'));print(name,len(parts),'parts',T,'tris',base,'verts',os.path.getsize(OUT+name+'.json')//1024,'KB','size mm',np.round(hi-lo),flush=True);return origin,scale
def centre(ids):
    b=np.array([P[i]['b'] for i in ids]);lo=b[:,0].min(0);hi=b[:,1].max(0);c=(lo+hi)/2;return np.array([c[0],c[2],-c[1]])
