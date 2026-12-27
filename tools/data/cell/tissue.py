import sys;sys.path.insert(0,'work/cell')
from cellpack import *
SZ=json.load(open('mol.json'))
def save(name,parts,unit,labels=[]):
    """parts already in page axes"""
    P=[(n,np.c_[V[:,0],-V[:,2],V[:,1]],F,c) for n,V,F,c in parts];o,s=pack.save(name,P);d=json.load(open(pack.OUT+name+'.json'));d['l']=[[t,*np.round((np.array(p)-o)/s,4).tolist(),*a] for t,p,*a in labels];json.dump(d,open(pack.OUT+name+'.json','w'),separators=(',',':'));SZ[name]=float(s)*unit;json.dump(SZ,open('mol.json','w'));return o,s
def tubes(lines,n):
    V=[];F=[]
    for P,r in lines:
        P=np.asarray(P,float);b=len(V);u=None
        for j in range(len(P)):
            d=P[min(j+1,len(P)-1)]-P[max(j-1,0)];d=d/(np.linalg.norm(d)+1e-9)
            if u is None:u=np.cross(d,[.3,.5,.81]);
            u=u-d*(u@d);u/=np.linalg.norm(u)+1e-9;w=np.cross(d,u)
            for a in range(n):t=a/n*2*np.pi;V.append(P[j]+r[j]*(u*np.cos(t)+w*np.sin(t)))
        for j in range(len(P)-1):
            for a in range(n):s,t=b+j*n+a,b+j*n+(a+1)%n;F+=[[s,t,s+n],[t,t+n,s+n]]
    return np.array(V),np.array(F)
def rdp(P,e):
    if len(P)<3:return list(range(len(P)))
    a,b=P[0],P[-1];d=b-a;L=np.linalg.norm(d);x=np.linalg.norm(np.cross(P-a,d),axis=1)/L if L>1e-9 else np.linalg.norm(P-a,axis=1);k=x.argmax()
    if x[k]<e:return[0,len(P)-1]
    return rdp(P[:k+1],e)[:-1]+[k+q for q in rdp(P[k:],e)]
w=sys.argv[1:];do=lambda n:not w or n in w
sph=lambda c,r,n=3:(lambda V,F:(V*r+np.array(c),F))(*icos(n))
def icos(n):
    from subs_ico import ico,IF
    V=[tuple(v) for v in ico];F=[tuple(f) for f in IF]
    for _ in range(n):
        m={};N=[]
        def mid(a,b):
            k=(min(a,b),max(a,b))
            if k not in m:p=np.array(V[a])+np.array(V[b]);V.append(tuple(p/np.linalg.norm(p)));m[k]=len(V)-1
            return m[k]
        for a,b,c in F:x,y,z=mid(a,b),mid(b,c),mid(c,a);N+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
        F=N
    return np.array(V),np.array(F)
if do('neuron'):
    R=np.array([list(map(float,l.split())) for l in open('n.swc') if l[0]!='#' and l.strip()]);I={int(r[0]):r for r in R};ch={}
    for r in R:ch.setdefault(int(r[6]),[]).append(int(r[0]))
    root=[int(r[0]) for r in R if r[6]<0][0];S0=I[root][2:5];rs=max(r[5] for r in R if r[1]==1);print('types',{int(t):int((R[:,1]==t).sum()) for t in set(R[:,1])},'soma r',rs,'range',np.ptp(R[:,2:5],0))
    L={3:[],2:[]};tot={2:0,3:0};st=[(root,c) for c in ch.get(root,[])]
    while st:
        p,c=st.pop();P=[I[p]];q=c
        while True:
            P.append(I[q]);k=ch.get(q,[])
            if len(k)!=1:break
            q=k[0]
        st+=[(q,c2) for c2 in k];P=np.array(P);t=2 if P[-1][1]==2 else 3
        if (P[1:,1]==1).all():continue
        X=P[:,2:5]-S0;tot[t]+=np.linalg.norm(np.diff(X,axis=0),axis=1).sum();i=rdp(X,.7 if t==3 else 1.4);rr=P[i,5]
        if P[0][1]==1:rr=rr.copy();rr[0]=min(rr[0],rr[1]*1.8)
        L[t].append((X[i],np.maximum(rr*1.3,1.9 if t==3 else 1.35)))
    print('length mm',{k:v/1000 for k,v in tot.items()})
    D,A=tubes(L[3],5),tubes(L[2],3);V,F=sph((0,0,0),1,3);V=V*[rs*.92,rs*1.25,rs*.92]
    tip=lambda q:max((l[0][-1] for l in L[q]),key=lambda p:p[1]);far=max((l[0][-1] for l in L[2]),key=lambda p:-p[1]);mid=max((l[0][-1] for l in L[3]),key=lambda p:p[1])
    save('neuron',[('dend',*D,(150,190,250)),('axon',*A,(250,196,96)),('soma',V,F,(180,214,255))],1e-6,[('Cell body',(0,0,0)),('Dendrites, which listen',mid*.72),('Axon, which sends',far*.6)])
if do('rbc'):
    n,m=96,28;V=[];F=[];Rm=3.91
    rho=np.sin(np.linspace(0,np.pi/2,m+1));z=lambda x:.5*np.sqrt(np.maximum(1-x*x,0))*(.81+7.83*x*x-4.39*x**4)/3.91*3.91/1.0
    # Evans and Fung (1972): thickness across an average human red cell, micrometres
    for sg in(1,-1):
        b=len(V)
        for i,x in enumerate(rho):
            for a in range(n):t=a/n*2*np.pi;V.append([Rm*x*np.cos(t),sg*z(x),Rm*x*np.sin(t)])
        for i in range(m):
            for a in range(n):
                p,q,r,s=b+i*n+a,b+i*n+(a+1)%n,b+(i+1)*n+(a+1)%n,b+(i+1)*n+a;F+=[[p,q,r],[p,r,s]] if sg<0 else [[p,r,q],[p,s,r]]
    save('red-blood-cell',[('rbc',np.array(V),np.array(F),(206,44,44))],1e-6)
if do('air'):
    # a bunch of air sacs opening off a small airway, about life size: each about 0.2 mm across
    rng=np.random.default_rng(12);R0=100.;C=[]
    core=[np.array([0,90*k-120,0.])+rng.normal(0,12,3) for k in range(4)]
    for k,c in enumerate(core):
        for u in ico_dirs(12) if 0 else [np.array([np.cos(a)*np.cos(e),np.sin(e),np.sin(a)*np.cos(e)]) for e,a in [(.25*(-1)**j-(.1 if k<3 else -.35),j/6*6.283+k*.52) for j in range(6)]]:C.append(c+u*150+rng.normal(0,8,3))
    C.append(core[0]+[0,-150,0]);C=np.array(C);C[:,1]*=1.0;rad=R0*rng.uniform(.88,1.1,len(C));h=6.;lo=C.min(0)-150;hi=C.max(0)+[150,330,150];n=np.ceil((hi-lo)/h).astype(int);G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).astype(np.float32)
    f=np.full(n,9e9,np.float32);k_=22.
    ds=[np.linalg.norm(G-c,axis=-1)-r for c,r in zip(C,rad)]
    duct=np.maximum(np.hypot(G[...,0],G[...,2])-62,np.maximum(-140-G[...,1],G[...,1]-(hi[1]-40)));sm=-k_*.5*np.log(sum(np.exp(np.clip(-d/(k_*.5),-60,60)) for d in ds)+np.exp(np.clip(-duct/(k_*.5),-60,60)))
    shell=np.maximum(sm,-(sm+11));cut=(G[...,2]>70)&(G[...,1]<120);solid=shell.copy()
    # open the front so the hollow inside shows
    solid=np.maximum(shell,np.where(G[...,1]<150,G[...,2]-95,-99))
    V,F,_,_=marching_cubes(np.pad(solid,1,constant_values=50),0);V=(V-1)*h+lo;k=400/np.ptp(V,0).max();W,F=(V*k).astype(np.float32),F.astype(np.int32)
    for ag in(5,7,9,11):
        if len(F)<52000:break
        W,F=fs.simplify(W,F,target_count=46000,agg=ag);W=np.asarray(W,np.float32);F=np.asarray(F,np.int32)
    wall=('wall',np.array(W,float)/k,F,(240,176,168))
    # capillaries: a net laid over the outside, along the edges between scattered cells
    from scipy.spatial import SphericalVoronoi
    T=[];sd=lambda p:min([np.linalg.norm(p-c)-r for c,r in zip(C,rad)]+[np.hypot(p[0],p[2])-62 if p[1]<hi[1]-40 else 9])
    for i,(c,r) in enumerate(zip(C,rad)):
        N=46;g=np.arange(N)+.5;ph=np.arccos(1-2*g/N);th=np.pi*(1+5**.5)*g+i;q=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]+rng.normal(0,.07,(N,3));q/=np.linalg.norm(q,axis=1)[:,None];sv=SphericalVoronoi(q,1.);sv.sort_vertices_of_regions();E=set()
        for reg in sv.regions:
            for a,b in zip(reg,reg[1:]+reg[:1]):E.add((min(a,b),max(a,b)))
        for a,b in E:
            A,B=sv.vertices[a],sv.vertices[b];P=[(A*(1-t)+B*t) for t in(0,.5,1)];P=[c+p/np.linalg.norm(p)*(r+5) for p in P]
            if any(p[2]>95 and p[1]<150 for p in P) or min(sd(p) for p in P)<1.5:continue
            T.append((P,[4.2]*3,P[1][1]+P[1][0]*.6))
    T.sort(key=lambda t:t[2]);half=len(T)//2;print('capillary pieces',len(T))
    save('air-sacs',[wall,('blue',*tubes([(p,r) for p,r,_ in T[:half]],5),(84,104,196)),('red',*tubes([(p,r) for p,r,_ in T[half:]],5),(214,52,48))],1e-6,[('Small airway',(0,hi[1]-90,0)),('Air sac (alveolus)',C[1]),('Blood vessels one cell wide',C[14]+[0,0,-60],'red-blood-cell')])
