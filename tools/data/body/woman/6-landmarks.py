import sys;sys.path.insert(0,'/tmp/work');import pickle,numpy as np,time
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree;from scipy.interpolate import RBFInterpolator
Fm=pickle.load(open('/tmp/hra/fm.pkl','rb'));D=pickle.load(open('/tmp/bp/m.pkl','rb'));m=D['M'];J=pickle.load(open('/tmp/hra/j.pkl','rb'));B={}
for x in m.values():
    if x['c']=='bone':B.setdefault(x['n'],x['V'])
ms=[x for x in m.values() if x['c']=='skin'][0]['V']
V,F=Fm['skin'];E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);w=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1);n=len(V);G=coo_matrix((w,(E[:,0],E[:,1])),(n,n)).tocsr()
un=lambda a:a/np.linalg.norm(a)
def rot(a,b):
    a,b=un(a),un(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def seg(P,a,b,A,Bb,up=None,Up=None,rad=.93):
    """from his joint a..b to her joint A..B; up/Up fix the roll"""
    def fr(d,u):d=un(d);u=un(u-d*(u@d));return np.stack([d,u,np.cross(d,u)],1)
    if up is None:up=np.array([.0,.1,1.]);Up=rot(b-a,Bb-A)@up
    f,g=fr(b-a,up),fr(Bb-A,Up);q=(P-a)@f;k=np.linalg.norm(Bb-A)/np.linalg.norm(b-a);return A+(q*[k,rad,rad])@g.T
def icp(P,Q,it=40,affine=True):
    """his points P onto hers Q: start from the boxes, then nearest points both ways"""
    lo,hi=P.min(0),P.max(0);l2,h2=Q.min(0),Q.max(0);s=(h2-l2)/(hi-lo);M=np.diag(s);t=(l2+h2)/2-M@((lo+hi)/2);r=np.random.default_rng(0);p=P[r.choice(len(P),min(1500,len(P)),0)];q=Q[r.choice(len(Q),min(1500,len(Q)),0)];tq=cKDTree(Q)
    for _ in range(it):
        y=p@M.T+t;i=tq.query(y)[1];tp=cKDTree(P@M.T+t);j=tp.query(q)[1];a=np.vstack([p,P[j]]);b=np.vstack([Q[i],q]);A=np.c_[a,np.ones(len(a))];reg=1e-3*len(a)*.01**2
        X=np.linalg.lstsq(A,b,rcond=None)[0];M=X[:3].T;t=X[3]
    y=P@M.T+t;return M,t,np.sqrt((tq.query(y)[0]**2).mean())*1000
fps=lambda P,k:P[np.random.default_rng(1).choice(len(P),min(k,len(P)),0)]
SRC=[];DST=[];OUT={}
def land(p,q):SRC.append(p);DST.append(q)
NUM=dict(zip('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(),range(1,13)))
# bones that both have
pairs={}
for a,k in NUM.items():
    pairs[f'{a.title()} thoracic vertebra']=[f'thoracic_vertebra_{k}']
    if 3<=k<=7:pairs[f'{a.title()} cervical vertebra']=[f'cervical_vertebra_{k}']
pairs.update({'Atlas':['cervical_vertebra_1'],'Axis':['cervical_vertebra_2'],'First lumbar vertebra':['lumbar_vertebra_1'],'Second lumbar vertebra':['lumbar_vertebra_2'],'Fifth lumbar vertebra':['lumbar_vertebra_6'],'Manubrium':['manubrium'],'Body of sternum':['sternum'],'Sacrum':['sacrum']})
HAVE=set()
for s,S in(('Left','L'),('Right','R')):pairs.update({f'{s} hip bone':[f'{q}_compact_bone_{S}' for q in('ilium','pubis','ischium') if f'{q}_compact_bone_{S}' in Fm],f'{s} femur':[f'femur_{S}'],f'{s} tibia':[f'tibia_{S}'],f'{s} fibula':[f'fibula_{S}'],f'{s} patella':[f'patella_{S}']})
for a,b in pairs.items():
    if any(q in a for q in('femur','tibia','fibula')):continue
    P=B[a];Q=np.vstack([Fm[k][0] for k in b]);M,t,e=icp(P,Q);p=fps(P,60 if 'hip' in a or 'femur' in a or 'tibia' in a else 26);land(p,p@M.T+t);print(a,'off by mm',round(e,1),'scale',np.round(np.linalg.svd(M)[1],2)) if e>4 else 0
def flesh(a,b,A_,Bb,sg,lo_,hi_,up=None,Up=None,rad=.9,k=70,wide=.13):
    P=ms[ms[:,0]*sg>.02];d=b-a;t=((P-a)@d)/(d@d);r=np.linalg.norm(P-a-t[:,None]*d,axis=1);q=fps(P[(t>lo_)&(t<hi_)&(r<wide)],k);land(q,seg(q,a,b,A_,Bb,up,Up,rad))
def hipj(P,sg):
    q=P[P[:,1]>P[:,1].max()-.05];c=q[np.argmin(q[:,0]*sg)];return P[np.linalg.norm(P-c-[.02*sg,0,0],axis=1)<.027].mean(0)
def leg(side,sg):
    L=side.title();S=L[0];f,F_=B[f'{L} femur'],Fm[f'femur_{S}'][0];t,T_=B[f'{L} tibia'],Fm[f'tibia_{S}'][0]
    kn=lambda P:P[P[:,1]<P[:,1].min()+.03].mean(0);an=lambda P:P[P[:,1]<P[:,1].min()+.015].mean(0)
    h,H,k,K_,a,A=hipj(f,sg),hipj(F_,sg),kn(f),kn(F_),an(t),an(T_);u=np.array([0,0,1.]);print(side,'hip',h.round(3),H.round(3),'knee',k.round(3),K_.round(3),'ankle',a.round(3),A.round(3))
    U=rot(k-h,K_-H)@u;p=fps(f,60);land(p,seg(p,h,k,H,K_,u,U,.95));flesh(h,k,H,K_,sg,.3,.9,u,U,.88);q=ms[(ms[:,0]*sg>h[0]*sg+.05)&(ms[:,1]<h[1]+.05)&(ms[:,1]>h[1]-.12)&(ms[:,0]*sg<h[0]*sg+.11)];q=fps(q,40);land(q,seg(q,h,k,H,K_,u,U,.88))
    U=rot(a-k,A-K_)@u
    for P in(t,B[f'{L} fibula']):p=fps(P,40);land(p,seg(p,k,a,K_,A,u,U,.95))
    flesh(k,a,K_,A,sg,.12,.95,u,U,.88)
for a_ in(('left',1),('right',-1)):leg(*a_)
FI=['index finger','middle finger','ring finger','little finger'];ORD=['third','fourth']
info={}
for side,sg in(('left',1),('right',-1)):
    X=V*[sg,1,1];tips=J[side]['tips'];tips=sorted(tips,key=lambda i:(V[i,1]<-.05,X[i,0]))
    thumb=max(tips,key=lambda i:V[i,1]);rest=sorted([i for i in tips if i!=thumb],key=lambda i:-X[i,0]);T=[thumb]+rest
    d=dijkstra(G,indices=T,directed=False,limit=.75);own=d.argmin(0)
    def ring(i,s,h=.003,mine=True):
        k=(np.abs(d[i]-s)<h)&(X[:,0]>.1)
        if mine:k&=own==i
        return V[k].mean(0) if k.sum()>5 else None
    # wrist: the narrowest place between the hand and the forearm
    tm=T[2];S=np.arange(.12,.24,.004);gi=[]
    for s in S:
        k=(np.abs(d[2]-s)<.004)&(X[:,0]>.1);c=V[k]-V[k].mean(0);gi.append(np.sqrt(np.linalg.eigvalsh(c.T@c/len(c))[1:]).prod()**.5)
    ws=S[int(np.argmin(gi))];W_=ring(2,ws,mine=False)
    # his joints
    L=side.title();b=lambda n:B[n]
    hum,rad,uln=b(f'{L} humerus'),b(f'{L} radius'),b(f'{L} ulna')
    sh=hum[hum[:,1]>hum[:,1].max()-.035].mean(0);el=hum[hum[:,1]<hum[:,1].min()+.022].mean(0);wr=np.vstack([rad[rad[:,1]<rad[:,1].min()+.012],uln[uln[:,1]<uln[:,1].min()+.012]]).mean(0)
    # her shoulder: as deep under the skin as his, plus a little fat
    def top(P,x):q=P[(np.abs(P[:,0]*sg-x)<.006)&(P[:,1]>.35)];return q[:,1].max()
    def out(P,y):q=P[(np.abs(P[:,1]-y)<.006)];return (q[:,0]*sg).max()
    dy=top(ms,sh[0]*sg)-sh[1];dx=out(ms,sh[1])-sh[0]*sg
    y=.46;x=.16
    for _ in range(30):x=.6*x+.4*min(.2,out(V[(V[:,1]>.38)&(X[:,0]<.3)],y)-dx-.008);y=.6*y+.4*(top(V,x)-dy-.004)
    print(side,'shoulder',x.round(3),y.round(3),'under the skin',dx.round(3),dy.round(3))
    q=V[(np.abs(V[:,1]-y)<.012)&(np.abs(X[:,0]-x)<.02)];SH=np.array([x*sg,y,(q[:,2].min()+q[:,2].max())/2+(sh[2]-(lambda q:(q[:,2].min()+q[:,2].max())/2)(ms[(np.abs(ms[:,1]-sh[1])<.012)&(np.abs(ms[:,0]-sh[0])<.02)]))])
    # her elbow: where the arm is divided as his is
    r=np.linalg.norm(el-sh)/(np.linalg.norm(el-sh)+np.linalg.norm(wr-el));best=None
    for s in np.arange(ws+.1,ws+.4,.004):
        c=ring(2,s,mine=False)
        if c is None:continue
        a1,a2=np.linalg.norm(c-SH),np.linalg.norm(W_-c);k=abs(a1/(a1+a2)-r)
        if best is None or k<best[0]:best=(k,c)
    EL=best[1]
    # hands
    hs=np.linalg.norm(V[tm]-W_)/np.linalg.norm(b(f'Distal phalanx of {side} middle finger')[np.argmax(np.linalg.norm(b(f'Distal phalanx of {side} middle finger')-wr,axis=1))]-wr)
    pal=un(V[T[1]]-V[T[4]]);tp=lambda f:(lambda P:P[np.argmax(np.linalg.norm(P-wr,axis=1))])(b(f'Distal phalanx of {side} {f}'));hp=un(tp('index finger')-tp('little finger'))
    print(side,'wrist',ws.round(3),'hand scale',hs.round(3),'upper arm',np.linalg.norm(EL-SH).round(3),np.linalg.norm(el-sh).round(3),'forearm',np.linalg.norm(W_-EL).round(3),np.linalg.norm(wr-el).round(3),SH.round(3),sh.round(3),EL.round(3),el.round(3))
    k1=np.linalg.norm(W_-EL)/np.linalg.norm(wr-el)
    R1=rot(el-sh,EL-SH);up=np.array([0,0,1.])
    OUT[f'{L} humerus']=seg(hum,sh,el,SH,EL,up,R1@up,.9)
    # forearm: turned halfway to the hand
    U=R1@up;hu=np.cross(wr-el,hp);HU=np.cross(W_-EL,pal)
    a=rot(wr-el,W_-EL)
    for nme,P in((f'{L} radius',rad),(f'{L} ulna',uln)):OUT[nme]=seg(P,el,wr,EL,W_,hu,HU,.9)
    flesh(sh,el,SH,EL,sg,.35,.9,up,R1@up,.86,40,.07);flesh(el,wr,EL,W_,sg,.1,.95,hu,HU,.86,50,.07)
    # each finger, joint by joint from the tip
    N={'thumb':'first','index finger':'second','middle finger':'third','ring finger':'fourth','little finger':'fifth'}
    ends=lambda P,frm:(P[np.argsort(np.linalg.norm(P-frm,axis=1))[:max(6,len(P)//12)]].mean(0),P[np.argsort(-np.linalg.norm(P-frm,axis=1))[:max(6,len(P)//12)]].mean(0))
    hf=lambda j:(W_+(wr*0))
    car={}
    for fi,f in enumerate(['thumb']+FI):
        chain=[f'{L} {N[f]} metacarpal bone',f'Proximal phalanx of {side} {f}']+([] if f=='thumb' else [f'Middle phalanx of {side} {f}'])+[f'Distal phalanx of {side} {f}']
        es=[ends(b(c),wr) for c in chain];j=[es[0][0]]+[(es[i][1]+es[i+1][0])/2 for i in range(len(es)-1)]+[es[-1][1]]
        # distance of each joint from the tip along his finger, scaled to her hand
        ln=[np.linalg.norm(j[i+1]-j[i])*hs for i in range(len(j)-1)];dist=[sum(ln[i:]) for i in range(len(j))]
        web=next(s for s in np.arange(.02,.09,.002) if ((np.abs(d[fi]-s)<.002)&(own!=fi)&(X[:,0]>.3)).sum()>3)
        jj=[];
        for i,s in enumerate(dist):
            s=s+.006
            if i==len(dist)-1:jj.append(ring(fi,.006,.003));continue
            jj.append(ring(fi,s) if s<web+.004 else None)
        # knuckles inside the palm: carry on from the finger towards where his would sit
        fr=lambda a,u:np.stack([un(a),un(u-un(a)*(u@un(a))),np.cross(un(a),un(u-un(a)*(u@un(a))))],1)
        HF,hF=fr(V[tm]-W_,pal),fr(tp('middle finger')-wr,hp)
        base=W_+((j[0]-wr)@hF*hs)@HF.T
        jj[0]=base;miss=[i for i,q in enumerate(jj) if q is None]
        for i in reversed(miss):
            nx=jj[i+1];hisway=un(((j[i]-j[i+1])@hF)@HF.T);toward=un(base-nx);jj[i]=nx+ln[i]*un(toward if i==1 else hisway+toward)
        # keep the palm's bones as long as they should be
        info[side,f]=(web.round(3),[round(float(x),3) for x in dist])
        for i,c in enumerate(chain):OUT[c]=seg(b(c),j[i],j[i+1],jj[i],jj[i+1],np.cross(j[i+1]-j[i],hp),np.cross(jj[i+1]-jj[i],pal),.9)
    for c in 'capitate hamate lunate pisiform scaphoid trapezium trapezoid triquetral'.split():OUT[f'{L} {c}']=W_+((b(f'{L} {c}')-wr)@hF*hs)@HF.T
    # feet: the foot under the ankle bones, fitted to the skin
    fk=lambda P:P[(P[:,0]*sg>0)&(P[:,1]<-.76)];M,t,e=icp(fk(ms),fk(V));print(side,'foot',round(e,1),np.linalg.svd(M)[1].round(2))
    for nme,P in B.items():
        if side in nme.lower() and __import__('re').search('toe|metatarsal|calcaneus|cuboid|cuneiform bone|navicular|talus|sesamoid',nme.lower()):OUT[nme]=P@M.T+t
    J[side].update(SH=SH,sh=sh,W=W_,EL=EL)
print(info)
for k,q in OUT.items():
    P=B[k];i=np.random.default_rng(2).choice(len(P),min(40 if len(P)>3000 else 14,len(P)),0);land(P[i],q[i])
pickle.dump(dict(SRC=SRC,DST=DST,OUT=OUT,J=J),open('/tmp/hra/fit.pkl','wb'));print(sum(map(len,SRC)))
