"""Simulates a Mars-sized body hitting the young Earth, with smoothed particles (SPH). Needs numpy and numba.
    python3 crash.py crash.npz [particles] [hours]
12,000 particles for 24 hours take about 40 minutes on four cores. pack.py then turns the result into site/data/moon/crash.bin.
Rock and iron follow Tillotson's equation of state, with the constants of Benz and others (1989).
The crash is the 'canonical' one of Canup and Asphaug (2001): 0.13 Earth masses, at the escape speed, 45 degrees off centre."""
import sys, time
import numpy as np
from numba import njit, prange, set_num_threads
G=6.674e-11; ME=5.97e24
#        rho0   a   b    A       B       E0     Eiv    Ecv
EOS=np.array([[2700,.5,1.5,2.67e10,2.67e10,4.87e8,4.72e6,1.82e7],[7800,.5,1.5,1.28e11,1.05e11,9.5e6,2.4e6,8.67e6]])

@njit
def till(r,u,k):
    r0,a,b,A,B,E0,Ei,Ec=EOS_[k]
    u=max(u,1.); x=r/r0; m=x-1; w=u/(E0*x*x)+1
    pc=(a+b/w)*r*u+A*m+(B*m*m if m>0 else 0.)
    if x<1:
        z=1/x-1; pe=a*r*u+(b*r*u/w+A*m*np.exp(-min(5*z,80.)))*np.exp(-min(5*z*z,80.))
        p=pc if u<=Ei else pe if u>=Ec else ((u-Ei)*pe+(Ec-u)*pc)/(Ec-Ei)
        if p<0: p=0. if x<.9 else p
    else: p=pc
    c2=max(A/r0*.25,a*u+p/r+(A+2*B*max(m,0.))/r0*(1. if x>1 else x*x))
    return p,np.sqrt(c2)
EOS_=EOS

@njit
def kern(q):  # cubic spline, support 2
    if q>=2: return 0.,0.
    if q<1: return (1-1.5*q*q+.75*q**3)/np.pi,(-3*q+2.25*q*q)/np.pi
    return .25*(2-q)**3/np.pi,-.75*(2-q)**2/np.pi

@njit(parallel=True,fastmath=True)
def gravity(x,m,h,acc):
    n=len(m)
    for i in prange(n):
        a0=a1=a2=0.; xi,yi,zi=x[i,0],x[i,1],x[i,2]; hi=h[i]
        for j in range(n):
            dx=x[j,0]-xi; dy=x[j,1]-yi; dz=x[j,2]-zi; e=.5*(hi+h[j])*.7
            r2=dx*dx+dy*dy+dz*dz+e*e; f=m[j]/(r2*np.sqrt(r2)); a0+=f*dx; a1+=f*dy; a2+=f*dz
        acc[i,0]=G*a0; acc[i,1]=G*a1; acc[i,2]=G*a2

@njit
def cells(x,s,lo,D):
    n=len(x); c=np.empty(n,np.int64)
    for i in range(n):
        a=min(max(int((x[i,0]-lo)/s),0),D-1); b=min(max(int((x[i,1]-lo)/s),0),D-1); d=min(max(int((x[i,2]-lo)/s),0),D-1); c[i]=(a*D+b)*D+d
    o=np.argsort(c); st=np.zeros(D**3+1,np.int64)
    for i in c: st[i+1]+=1
    return o,np.cumsum(st)

@njit(parallel=True)
def neigh(x,h,o,st,s,lo,D,M):
    n=len(x); N=np.empty((n,M),np.int32); K=np.zeros(n,np.int32)
    for i in prange(n):
        c=np.empty(3,np.int64)
        for k in range(3): c[k]=min(max(int((x[i,k]-lo)/s),0),D-1)
        for a in range(max(c[0]-1,0),min(c[0]+2,D)):
            for b in range(max(c[1]-1,0),min(c[1]+2,D)):
                for d in range(max(c[2]-1,0),min(c[2]+2,D)):
                    q=(a*D+b)*D+d
                    for t in range(st[q],st[q+1]):
                        j=o[t]; r=0.
                        for k in range(3): r+=(x[i,k]-x[j,k])**2
                        if r<4*max(h[i],h[j])**2 and K[i]<M: N[i,K[i]]=j; K[i]+=1
    return N,K

@njit(parallel=True)
def density(x,m,h,N,K):
    n=len(m); r=np.empty(n)
    for i in prange(n):
        s=0.
        for t in range(K[i]):
            j=N[i,t]; d=0.
            for k in range(3): d+=(x[i,k]-x[j,k])**2
            s+=m[j]*kern(np.sqrt(d)/h[i])[0]
        r[i]=s/h[i]**3
    return r

@njit(parallel=True)
def forces(x,v,m,h,rho,u,mat,N,K,acc,du):
    n=len(m); P=np.empty(n); C=np.empty(n); vs=np.empty(n)
    for i in prange(n): P[i],C[i]=till(rho[i],u[i],mat[i])
    for i in prange(n):
        ax=ay=az=0.; e=0.; big=C[i]
        for t in range(K[i]):
            j=N[i,t]
            if j==i: continue
            dx=x[i,0]-x[j,0]; dy=x[i,1]-x[j,1]; dz=x[i,2]-x[j,2]; r=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-3; H=.5*(h[i]+h[j])
            w=kern(r/H)[1]/H**4/r
            if w==0: continue
            dv=(v[i,0]-v[j,0])*dx+(v[i,1]-v[j,1])*dy+(v[i,2]-v[j,2])*dz; Q=0.
            if dv<0:
                mu=H*dv/(r*r+.01*H*H); c=.5*(C[i]+C[j]); R=.5*(rho[i]+rho[j]); Q=(-1.5*c*mu+3*mu*mu)/R; big=max(big,c-2*mu)
            f=m[j]*(P[i]/rho[i]**2+P[j]/rho[j]**2+Q)*w
            ax-=f*dx; ay-=f*dy; az-=f*dz; e+=m[j]*(P[i]/rho[i]**2+.5*Q)*w*dv
        acc[i,0]+=ax; acc[i,1]+=ay; acc[i,2]+=az; du[i]=e; vs[i]=h[i]/big
    return vs.min()

class Sim:
    def __init__(s,x,v,m,mat,u): s.x,s.v,s.m,s.mat,s.u=x,v,m,mat,u; s.h=np.full(len(m),1.3*(m/3000)**(1/3)); s.t=0; s.eval()
    def eval(s):
        S=2*np.percentile(s.h,99.5)*1.02; s.h=np.minimum(s.h,S/2.04); L=S*32; o,st=cells(s.x,S,-L,64); N,K=neigh(s.x,s.h,o,st,S,-L,64,400)
        s.K=K; s.rho=density(s.x,s.m,s.h,N,K); s.a=np.zeros_like(s.x); s.du=np.zeros(len(s.m)); gravity(s.x,s.m,s.h,s.a); s.dt=.3*forces(s.x,s.v,s.m,s.h,s.rho,s.u,s.mat,N,K,s.a,s.du)
    def step(s,damp=0,cold=False):
        d=s.dt; s.v+=s.a*d/2; s.u=np.maximum(s.u+s.du*d/2,1e3); s.x+=s.v*d
        want=1.3*(s.m/s.rho)**(1/3); s.h=np.minimum(s.h+(want-s.h)*.2,3e6*(len(s.m)/1e4)**(-1/3))
        s.eval(); s.v+=s.a*d/2; s.u=np.maximum(s.u+s.du*d/2,1e3); s.t+=d
        if damp: s.v*=1-damp
        if cold: s.u=np.minimum(s.u,cold)

def ball(n,M,seed):
    """n particles of equal mass, in shells, a third of the mass in an iron core. Then left to settle"""
    rho=lambda r,R:np.where(r<.52*R,11000,4600); R=(M/(4/3*np.pi*(4600+.52**3*6400)))**(1/3)
    rr=np.linspace(0,R,4000); c=np.concatenate([[0],np.cumsum(4*np.pi*rr[1:]**2*rho(rr[1:],R)*np.diff(rr))]); c/=c[-1]
    i=np.arange(n)+.5; r=np.interp(i/n,c,rr); rng=np.random.default_rng(seed); X=[]; k=0
    while k<n:
        d=(M/n/rho(r[k],R))**(1/3); q=min(n-k,max(1,int(4*np.pi*max(r[k],d*.5)**2/d**2*1.0))); a=np.arange(q)+.5; ph=np.arccos(1-2*a/q); th=np.pi*(1+5**.5)*a
        p=np.c_[np.sin(ph)*np.cos(th),np.sin(ph)*np.sin(th),np.cos(ph)]; A=np.linalg.qr(rng.normal(size=(3,3)))[0]; X.append(p@A*r[min(n-1,k+q//2)]); k+=q
    x=np.concatenate(X); rad=np.linalg.norm(x,axis=1); o=np.argsort(rad); mat=np.zeros(n,np.int64); mat[o[:int(.3*n)]]=1
    s=Sim(x,np.zeros_like(x),np.full(n,M/n),mat,np.full(n,5e5)); t=time.time()
    for i in range(700 if n>3000 else 500): s.step(.03 if i<500 else .01,cold=2e6)
    rad=np.linalg.norm(s.x,axis=1); print('settled',n,'radius',np.percentile(rad,98)/1e3,'speed',np.linalg.norm(s.v,axis=1).mean(),'rho',s.rho.max(),'s',time.time()-t,flush=True)
    s.x-=s.x.mean(0); s.v[:]=0; return s

if __name__=='__main__':
    n=int(sys.argv[2]) if len(sys.argv)>2 else 10000; Mi=.13*ME; Mt=.89*ME; ni=int(n*Mi/(Mi+Mt)); hrs=float(sys.argv[3]) if len(sys.argv)>3 else 30
    A,B=ball(n-ni,Mt,1),ball(ni,Mi,2)
    Ra,Rb=[np.percentile(np.linalg.norm(s.x,axis=1),99) for s in (A,B)]; Rt=Ra+Rb; MU=G*(Mi+Mt); vesc=np.sqrt(2*MU/Rt)
    # back along the parabola from the moment of touching, to a few radii apart
    b=.72; pos=np.array([Rt*np.sqrt(1-b*b),Rt*b,0.]); vel=np.array([-vesc,0.,0.])
    d=2.
    while np.linalg.norm(pos)<3.2*Rt: a=-MU*pos/np.linalg.norm(pos)**3; vel-=a*d; pos-=vel*d
    f=Mi/(Mi+Mt); x=np.concatenate([A.x-pos*f,B.x+pos*(1-f)]); v=np.concatenate([A.v-vel*f,B.v+vel*(1-f)])
    s=Sim(x,v,np.concatenate([A.m,B.m]),np.concatenate([A.mat,B.mat]),np.concatenate([A.u,B.u]))
    # frames close together at first, then further apart
    T=np.concatenate([np.arange(0,4,.125),np.arange(4,10,.25),np.arange(10,hrs+.01,.75)])*3600; F=[]; U=[]; t0=time.time(); k=0
    while len(F)<len(T):
        if s.t>=T[len(F)]:
            F.append(s.x.copy()); U.append(s.u.copy())
            if len(F)%6==1: r=np.linalg.norm(s.x,axis=1); print(f'{s.t/3600:.2f} h  step {k} dt {s.dt:.1f}  beyond 1.6 R {(r>1.6*Ra).sum()}  Umax {s.u.max():.2e}  {time.time()-t0:.0f} s',flush=True)
        s.step(); k+=1
    np.savez(sys.argv[1],x=np.array(F,np.float32),u=np.array(U,np.float32),v=s.v,m=s.m,mat=s.mat,t=T,ni=ni,Ra=Ra)
