from cellpack import *
h=np.load('raw/hf.npz');B,T,ws=h['B'],h['T'],h['ws'];th=B-T
M=(ws==1)&(th>7);M=nd.binary_opening(M,iterations=4);lb,n=nd.label(M);M=lb==lb[750,350];M=nd.binary_fill_holes(M);M=nd.gaussian_filter(M.astype(float),5)>.5
ed=np.minimum(nd.distance_transform_edt(np.pad(M,1)[1:-1,1:-1]),14);X,Y,Z=1500,200,796
mid=(B+T)/2;hf=(B-T)/2*np.sqrt(np.clip(1-(1-ed/14)**2,0,1));y=np.arange(Y)[None,:,None]
C=(y>(mid-hf)[:,None,:])&(y<(mid+hf)[:,None,:])&M[:,None,:]
print('cell nm3',C.sum()*np.prod(R3)/1e9,'um3');np.save('raw/C.npy',C)
bad=[208,301,302,303]
def fix(v):
    v=np.array(v)
    for z in bad:
        lo,hi=z-1,z+1
        while lo in bad:lo-=1
        while hi in bad:hi+=1
        v[:,:,z]=v[:,:,lo] if z-lo<=hi-z else v[:,:,hi]
    return v
nuc=nd.binary_fill_holes(nd.binary_closing(fix(raw('nucleus_seg'))==1,iterations=3));inn=nd.binary_erosion(nuc,iterations=5)
near=C|nd.binary_dilation(C,iterations=1);P=[]
c=np.argwhere(nuc).mean(0);i=np.argwhere(C[::4,::4,::4])*4;O=(i.min(0)+i.max(0))/2;O=O*R3;O=np.array([O[0],-O[1],-O[2]]);S=float((i.max(0)-i.min(0)).max()*32);print('origin',O,'size',S)
json.dump({'O':O.tolist(),'S':S},open('frame.json','w'))
def org(l,**k):
    v=fix(raw(l+'_seg'))>0;v&=near&~inn;return v
if __name__=='__main__':
    skin=nd.zoom(C[:,:,:],(.5,.5,.5),order=0);pack.save('membrane',[surf(skin,R3*2,tris=26000,sig=1.4)],O,S)
    pack.save('nucleus',[surf(nuc,R3,tris=14000,sig=2,col=(120,130,214))],O,S)
    e=org('er');pack.save('er',[surf(e,R3,tris=95000,sig=.6,lev=.42,minvox=150,col=(104,190,120))],O,S)
    v=fix(raw('mito_seg'));v[~near|inn]=0;c=np.bincount(v.ravel());ids=[i for i in np.argsort(-c) if i and c[i]>250];print('mitochondria',len(ids))
    sh=[(236,104,72),(226,122,60),(214,86,80),(240,136,84)];Pm=[];ob=nd.find_objects(v)
    for j,i in enumerate(ids):
        b=ob[i-1];Pm.append(surf(v[b]==i,R3,[q.start for q in b],tris=max(60,48000*(c[i]/c[ids].sum())**.0*(c[i]**.6)/sum(c[k]**.6 for k in ids)),sig=.9,lev=.45,col=sh[j%4]))
    pack.save('mito',Pm,O,S)
    pack.save('golgi',[surf(org('golgi'),R3,tris=20000,sig=.6,lev=.42,minvox=60,col=(250,200,70))],O,S)
    ly=org('lyso');en=org('endo');ld=org('ld');pack.save('sacs',[surf(ly,R3,tris=9000,sig=.7,lev=.4,minvox=40,col=(206,96,206)),surf(en,R3,tris=12000,sig=.7,lev=.4,minvox=40,col=(120,200,230)),surf(ld,R3,tris=2500,sig=.7,lev=.4,minvox=20,col=(250,240,170))],O,S)
    import pickle
    MT=pickle.load(open('raw/mt.pkl','rb'));h2=np.array([16.,16.,20.96])*3;tb=[];tot=0
    for k,p in MT.items():
        q=(p+.5)*h2;d=np.ptp(q,0);
        if len(q)<9 or np.linalg.norm(d)<900:continue
        c0=q.mean(0);u=np.linalg.svd(q-c0,full_matrices=False)[2][0];t=(q-c0)@u;L=np.ptp(t);n=max(3,int(L/500)+1);e=np.linspace(t.min(),t.max(),n);w=(e[1]-e[0])*.6;c_=[];
        for a in e:
            m=abs(t-a)<w
            if m.any():c_.append(q[m].mean(0)+u*(a-t[m].mean()))
        c_=np.array(c_);i=np.clip((c_/R3).astype(int),0,[1499,199,795]);ok=near[tuple(i.T)]&~inn[tuple(i.T)]
        if ok.mean()<.8 or len(c_)<3:continue
        # skip tangles: a real one is long and thin
        if np.abs((q-c0)-np.outer(t,u)).max()>.35*L:continue
        tot+=L;tb.append((L,c_))
    tb.sort(key=lambda a:-a[0]);print('microtubules',len(tb),'total mm',tot/1e6)
    V=[];F=[];b=0
    for L,c_ in tb[:1500]:
        r=26.
        for j,p in enumerate(c_):
            d=c_[min(j+1,len(c_)-1)]-c_[max(j-1,0)];d/=np.linalg.norm(d);x=np.cross(d,[0,0,1.]);x/=np.linalg.norm(x)+1e-9;y_=np.cross(d,x)
            for a in range(3):V.append(p+r*(x*np.cos(a*2.094)+y_*np.sin(a*2.094)))
        for j in range(len(c_)-1):
            for a in range(3):
                s,t_=b+j*3+a,b+j*3+(a+1)%3;F+=[[s,t_,s+3],[t_,t_+3,s+3]]
        b+=len(c_)*3
    pack.save('threads',[('mt',to(np.array(V)),np.array(F),(150,220,235))],O,S)
