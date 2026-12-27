# self-consistent atomic structure (local density approximation, non-relativistic), hartree units
import numpy as np,json,sys
from scipy.linalg import eigh_tridiagonal
from multiprocessing import Pool
import periodictable as pt
EX={24:'3d5 4s1',29:'3d10 4s1',41:'4d4 5s1',42:'4d5 5s1',44:'4d7 5s1',45:'4d8 5s1',46:'4d10',47:'4d10 5s1',57:'5d1 6s2',58:'4f1 5d1 6s2',64:'4f7 5d1 6s2',78:'4f14 5d9 6s1',79:'4f14 5d10 6s1',89:'6d1 7s2',90:'6d2 7s2',91:'5f2 6d1 7s2',92:'5f3 6d1 7s2',93:'5f4 6d1 7s2',96:'5f7 6d1 7s2',103:'5f14 7s2 7p1'}
ORD='1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p'.split();CAP=dict(s=2,p=6,d=10,f=14);LL='spdf'
def config(Z):
    if Z in EX:
        o={};val={x[:2]:int(x[2:]) for x in EX[Z].split()};c=Z-sum(val.values());core=[g for g in(2,10,18,36,54,86) if g<=c][-1];n=core
        o=config(core);o.update(val);assert sum(o.values())==Z,(Z,o);return o
    o={};n=Z
    for s in ORD:
        if n<=0:break
        k=min(n,CAP[s[1]]);o[s]=k;n-=k
    return o
def xc(n):
    n=np.maximum(n,1e-30);vx=-(3*n/np.pi)**(1/3);rs=(3/(4*np.pi*n))**(1/3)
    hi=rs<1;l=np.log(np.where(hi,rs,1));v1=.0311*l+(-.048-.0311/3)+2/3*.002*rs*l+(2*-.0116-.002)/3*rs
    q=np.sqrt(rs);d=1+1.0529*q+.3334*rs;v2=-.1423*(1+7/6*1.0529*q+4/3*.3334*rs)/d**2
    return vx+np.where(hi,v1,v2)
def solve(Z):
    c=config(Z);N=1700;x=np.linspace(np.log(4e-3/Z),np.log(45),N);h=x[1]-x[0];r=np.exp(x)
    # start from a screened nucleus
    a=.8853/Z**(1/3);t=r/a;V=-(1+(Z-1)/(1+t*.6)**2)/r;need={}
    for s,o in c.items(): need.setdefault(LL.index(s[1]),[]).append((int(s[0]),o,s))
    rho_old=None
    for it in range(160):
        rho=np.zeros(N);orb={}
        for l,S in need.items():
            k=max(n for n,_,_ in S)-l
            D=(1/h**2+.125+l*(l+1)/2)/r**2+V;E=-.5/h**2/(r[:-1]*r[1:])
            w,v=eigh_tridiagonal(D,E,select='i',select_range=(0,k-1))
            for n,o,s in S:
                z=v[:,n-l-1];y=z/r;u2=r*y*y  # |u|^2
                u2/=np.sum(u2*r)*h;orb[s]=(u2,w[n-l-1],z.copy());rho+=o*u2
        if rho_old is not None:
            err=np.sum(abs(rho-rho_old)*r)*h;mix=.25 if Z>20 else .4
            if err<2e-4*max(1,Z/20):break
            rho=rho_old+mix*(rho-rho_old)
        rho_old=rho
        q=np.cumsum(rho*r)*h;o_=np.cumsum((rho)[::-1])[::-1]*h
        V=-Z/r+q/r+o_+xc(rho/(4*np.pi*r*r))
    out=[];A=.529177
    for s in c:
        u2,e,z=orb[s];F=np.cumsum(u2*r)*h;F/=F[-1];qs=np.concatenate([[.001,.006],np.arange(1,72)/72,[.993,.9985]])
        big=abs(z)>2e-4*abs(z).max();sg=np.sign(np.where(big,z,0));k=np.nonzero(sg)[0];nd=[float('%.3g'%(r[(k[i]+k[i+1])//2]*A)) for i in range(len(k)-1) if sg[k[i]]!=sg[k[i+1]]]
        out.append([s,c[s],[float('%.3g'%(np.interp(p,F,r)*A)) for p in qs],round(float(e)*27.2114,2),nd])
    F=np.cumsum(rho*r)*h;R=float(np.interp(Z-.1*min(1,1) if False else Z-0.25,F,r))*A
    vm=max(o[2][-8] for o in out)
    return Z,out,it,round(vm,3)
if __name__=='__main__':
    with Pool(2) as p: R=p.map(solve,range(1,119),chunksize=1)
    El=[]
    for Z,o,it,vm in R:
        e=pt.elements[Z];El.append([Z,e.symbol,e.name.capitalize(),round(e.mass,3),o])
        if Z in(1,2,3,6,8,10,26,29,55,68,79,92) or it>150: print(Z,e.symbol,'iters',it,[(q[0],q[1],q[2][20],q[3]) for q in o][-4:])
    json.dump(El,open('elements.json','w'),separators=(',',':'));
