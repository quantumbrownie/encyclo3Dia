from cell import *
import sys
H1=np.array([8.,8.,10.48]);OC=np.array(O);AT={}
if os.path.exists('at.json'):AT=json.load(open('at.json'))
which=sys.argv[1:];do=lambda n:not which or n in which
ico=np.array([[0,1,1.618],[0,-1,1.618],[0,1,-1.618],[0,-1,-1.618],[1,1.618,0],[-1,1.618,0],[1,-1.618,0],[-1,-1.618,0],[1.618,0,1],[-1.618,0,1],[1.618,0,-1],[-1.618,0,-1]])/1.902
from scipy.spatial import ConvexHull
IF=ConvexHull(ico).simplices;IF=np.array([f if np.dot(np.cross(ico[f[1]]-ico[f[0]],ico[f[2]]-ico[f[0]]),ico[f[0]])>0 else f[::-1] for f in IF])
def dots(c,r,name,col):
    V=(c[:,None,:]+ico[None]*r).reshape(-1,3);F=(IF[None]+np.arange(len(c))[:,None,None]*12).reshape(-1,3);return(name,to(V),F,col)
def page(name,parts,labels=None):
    o,s=pack.save(name,parts);d=json.load(open(pack.OUT+name+'.json'));d['l']=[[n,*np.round((out(np.array([p],float))[0]-o)/s,4).tolist(),*a] for n,p,*a in(labels or[])];json.dump(d,open(pack.OUT+name+'.json','w'),separators=(',',':'))
    AT[name]={'at':((np.array(o)-OC)*1e-9).tolist(),'size':float(s)*1e-9};json.dump(AT,open('at.json','w'),indent=0);return o,s
pt=lambda v,h,lo=(0,0,0):(np.array(v)+np.array(lo)+.5)*h
if do('mito'):
    b=np.array([475,49,141])*4-12;m=np.load('raw/m_out.npy')==59;m=nd.binary_fill_holes(nd.binary_closing(m,iterations=2));lb,n=nd.label(m);m=lb==np.bincount(lb.ravel())[1:].argmax()+1
    # double the grid so the folds are smooth
    M=nd.zoom(nd.gaussian_filter(m.astype(np.float32),1.2),(2,2,2.62),order=1);h=np.array([4.,4.,4.]);G=M>.5;d=nd.distance_transform_edt(G)*4;I=d>22
    p=np.argwhere(G)[::200];c0=p.mean(0);u=np.linalg.svd(p-c0,full_matrices=False)[2];i=np.indices(G.shape).reshape(3,-1).T.astype(np.float32)-c0
    # follow the curved middle line
    t=(i@u[0]).reshape(G.shape)*4;a=(i@u[1]).reshape(G.shape)*4;q=(i@u[2]).reshape(G.shape)*4;del i
    T=np.linspace(t[G].min(),t[G].max(),24);w=(T[1]-T[0]);am=np.array([a[G&(abs(t-x)<w)].mean() for x in T]);qm=np.array([q[G&(abs(t-x)<w)].mean() for x in T])
    a-=np.interp(t,T,am);q-=np.interp(t,T,qm);sl=np.interp(t,T,np.gradient(am,T));s=t+sl*a
    rng=np.random.default_rng(4);nz=nd.gaussian_filter(rng.standard_normal(G.shape).astype(np.float32),22);nz/=nz.std();s=s+nz*20
    sp=88.;k=np.floor(s/sp).astype(int);f=(s/sp-k-.5)*sp;ang=rng.random(4000)*6.283;A=ang[k%4000];side=a*np.cos(A)+q*np.sin(A);R=nd.gaussian_filter(np.hypot(a,q),1)
    # each fold is a flat pouch, joined to the wall on one side and stopping short of the other
    pouch=(abs(f)<15)&(d>20)&(side>-np.interp(t,T,[np.percentile(np.hypot(a,q)[G&(abs(t-x)<w)],80) for x in T])*.45)
    matrix=I&~pouch;print('mito grid',G.shape,I.mean(),pouch.mean())
    vox=lambda v:(np.array(v)/np.array([2,2,2.62]))
    def S_(mask,tris,name,col,sig=1.):
        n_,V,F,c=surf(mask,np.array([4.,4.,4.]),tris=tris,sig=sig,name=name,col=col);V=V+to(np.array([b*H1]));return(n_,V,F,c)
    pa=[S_(G,14000,'outer',(236,120,84),2),S_(matrix,74000,'inner',(250,196,120),.9)]
    cu=lambda x:((c0+u[0]*x/4+u[1]*np.interp(x,T,am)/4+u[2]*np.interp(x,T,qm)/4)*4+b*H1)
    # a fold whose face points up or down suits the molecule best: take one near the middle
    page('mitochondrion',pa,[('Outer membrane',cu(T[3])),('Inner membrane folds',cu(T[11])),('Matrix',cu(T[17]))])
    x=cu(T[12]);AT['atp']={'at':((out(np.array([x]))[0]-OC)*1e-9).tolist()}
if do('er'):
    b=np.load('raw/erbox.npy')+[32,16,14];cr=(slice(32,152),slice(16,136),slice(14,130));e=np.load('raw/e_er.npy')[cr]>0;r=np.load('raw/e_ri.npy')[cr]
    e=nd.binary_opening(e,np.ones((1,1,3)));e=nd.binary_closing(e,iterations=1)
    k=np.unique(r);k=k[k>0];c=np.array(nd.center_of_mass(np.ones(r.shape,np.uint8),r,k));sz=np.bincount(np.unique(r,return_inverse=True)[1].ravel())[1:];c=c[sz>=3];de=nd.distance_transform_edt(~e)*8;on=de[tuple(c.astype(int).T)]
    keep=on>4;c=c[keep];on=on[keep];print('ribosomes',len(c),'on ER',(on<30).sum())
    P_=(c+b+.5)*H1;bound=on<30
    pa=[surf(np.pad(e,0),H1,b,tris=60000,sig=.9,lev=.45,minvox=300,col=(96,184,116)),dots(P_[bound],12.5,'rb',(244,176,92)),dots(P_[~bound],12.5,'rf',(226,206,170))]
    mid=np.array([60,60,58]);j=np.argmin(np.linalg.norm(c-mid,axis=1)+(~bound)*50);ei=np.argwhere(nd.binary_erosion(e,iterations=3));l1=ei[np.argmin(np.linalg.norm(ei-mid-[20,-20,20],axis=1))]
    page('rough-er',pa,[('Ribosome',P_[j],'ribosome'),('ER membrane',(l1+b+.5)*H1)]);AT['ribosome']={'at':((out(P_[[j]])[0]-OC)*1e-9).tolist()}
if do('golgi'):
    import n5
    b=np.array([626,8,262])*2;f='raw/gol.npy'
    if not os.path.exists(f):np.save(f,n5.vol('golgi_seg','s2',b.tolist(),[1870,104,944],binary=True))
    g=np.load(f);H2=np.array([16.,16.,20.96]);lb,n=nd.label(nd.binary_closing(g,iterations=1));c=np.bincount(lb.ravel());c[0]=0;print('golgi',g.shape,sorted(c)[-5:])
    pal=[(250,200,70),(246,168,64),(236,140,80),(252,220,120),(220,170,60)];ids=np.argsort(-c)[:14];ids=[i for i in ids if c[i]>1500];ob=nd.find_objects(lb)
    page('golgi-apparatus',[surf(lb[ob[i-1]]==i,H2,b+np.array([q.start for q in ob[i-1]]),tris=70000*c[i]/c[ids].sum()+400,sig=.8,lev=.45,col=pal[j%5]) for j,i in enumerate(ids)])
if do('nucleus'):
    del C,near,h,B,T,ws;bb=[slice(max(q.start-8,0),q.stop+8) for q in nd.find_objects(nuc.astype(np.uint8))[0]];l0=np.array([q.start for q in bb]);nuc=nuc[tuple(bb)].copy()
    cropped=lambda l:(np.array(raw(l)[tuple(bb)])>0)
    def fz(v):
        for z in bad:
            z-=l0[2]
            if 3<z<v.shape[2]-3:v[:,:,z]=v[:,:,z-3] if z+l0[2]!=303 else v[:,:,z+1]
        return v
    P0=np.load('raw/pores.npy');cc=P0[:,:3]-l0;gs=nd.gaussian_filter(nuc.astype(np.float32),4);gr=np.stack([nd.map_coordinates(np.gradient(gs,axis=a).astype(np.float32),cc.T,order=1) for a in range(3)],1)*(-1/R3);gr/=np.linalg.norm(gr,axis=1)[:,None]+1e-9
    # settle each pore on the surface
    sm=nd.distance_transform_edt(nuc,sampling=R3).astype(np.float32);sm-=nd.distance_transform_edt(~nuc,sampling=R3).astype(np.float32);de=nd.map_coordinates(sm,cc.T,order=1);pos=(cc+.5)*R3+gr*de[:,None];pos,ix=np.unique(np.round(pos/90),axis=0,return_index=True);pos=((cc+.5+l0)*R3+gr*de[:,None])[ix];gr=gr[ix];print('pores drawn',len(pos))
    V=[];F=[];n=6;m=3
    for p,g_ in zip(pos,gr):
        x=np.cross(g_,[.3,.9,.1]);x/=np.linalg.norm(x);y_=np.cross(g_,x);b0=len(V)
        for i in range(n):
            a=i/n*6.2832;r_=x*np.cos(a)+y_*np.sin(a)
            for j in range(m):q=j/m*6.2832;V.append(p+r_*(52+19*np.cos(q))+g_*(19*np.sin(q)+4))
        for i in range(n):
            for j in range(m):
                A,B_,C_,D_=b0+i*m+j,b0+((i+1)%n)*m+j,b0+((i+1)%n)*m+(j+1)%m,b0+i*m+(j+1)%m;F+=[[A,B_,C_],[A,C_,D_]]
    ch=fz(cropped('chrom_seg'));ch&=nd.binary_erosion(nuc,iterations=2);nl=nd.binary_closing(fz(cropped('nucleolus_seg'))&nuc,iterations=2);nl=nd.gaussian_filter(nl.astype(np.float32),2.5)>.5;ch&=~nl
    top=np.argmax(-gr[:,1]*1.0-np.linalg.norm((pos-np.array([np.argwhere(nuc)[::999].mean(0)+l0])*R3)[:,[0,2]],axis=1)/9000);print('pore normal',gr[top])
    cm=np.argwhere(nd.binary_erosion(ch,iterations=2));w0=np.argwhere(nuc)[::999].mean(0);cp=cm[np.argmin(np.linalg.norm(cm-w0-[0,-10,-30],axis=1))];np_l=np.argwhere(nd.binary_erosion(nl,iterations=6)).mean(0)
    page('cell-nucleus',[surf(nuc,R3,l0,tris=16000,sig=1.6,col=(126,136,216)),('pores',to(np.array(V)),np.array(F),(214,220,255)),surf(ch[::2,::2,::2]&nuc[::2,::2,::2],R3*2,l0/2,tris=80000,sig=.75,lev=.45,minvox=60,col=(206,110,190)),surf(nl,R3,l0,tris=9000,sig=1,minvox=800,col=(120,60,140))],[('Nuclear pore',pos[top],'nuclear-pore'),('Packed DNA (chromatin)',(cp+l0+.5)*R3,'nucleosome'),('Nucleolus',(np_l+l0+.5)*R3)])
    AT['nuclear-pore']={'at':((out(pos[[top]])[0]-OC)*1e-9).tolist(),'n':out(gr[[top]])[0].tolist()};AT['nucleosome']={'at':((out((cp[None]+l0+.5)*R3)[0]-OC)*1e-9).tolist()}
json.dump(AT,open('at.json','w'),indent=0);print(json.dumps(AT)[:1500])
