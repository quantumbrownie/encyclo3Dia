# Apollo 11: start from NASA's recorded translunar injection state, fly it under Earth, Moon and Sun gravity, nudge it to meet the recorded arrival; same for the trip home
import sys;sys.path.insert(0,'work/trip');import os;os.chdir('work/trip')
from hz import *
from scipy.integrate import solve_ivp
from scipy.optimize import least_squares
import datetime as D
jd=lambda s:(D.datetime.fromisoformat(s)-D.datetime(2000,1,1,12)).total_seconds()/86400+2451545
L0=jd('1969-07-16T13:32:00');dT=39.7/86400;tj=lambda g:L0+dT+g/24
hms=lambda h,m,s=0:h+m/60+s/3600
M=get(301,399,'1969-07-16 12:00','1969-07-25 12:00','1h');S=get(10,399,'1969-07-16','1969-07-26','1d')
muE,muM,muS=398600.4418,4902.8,1.32712e11
def acc(t,y):
    r=y[:3];m=at(M,t);s=at(S,t);d=r-m;q=r-s;R=np.linalg.norm(r);a=-muE*r/R**3-muM*d/np.linalg.norm(d)**3-muM*m/np.linalg.norm(m)**3-muS*q/np.linalg.norm(q)**3-muS*s/np.linalg.norm(s)**3
    pol=np.array([0,1,0]);z=r[1]/R;k=1.5*1.08263e-3*muE*6378.137**2/R**4;return a-k*((1-5*z*z)*r/R+2*z*pol)
def fly(y0,g0,g1,ev=None,dense=True):
    return solve_ivp(lambda g,y:np.r_[y[3:],acc(tj(g),y)]*3600,(g0,g1),y0,rtol=1e-9,atol=1e-6,dense_output=dense)
gm=lambda g:np.radians((280.46062+360.98564737*(L0+g/24-2451545))%360)
def state(lat,lon,alt,v,fpa,head,g):   # inertial, scene axes (y north)
    la=np.radians(lat);th=gm(g)+np.radians(lon);u=np.array([np.cos(la)*np.cos(th),np.sin(la),-np.cos(la)*np.sin(th)]);n=np.array([-np.sin(la)*np.cos(th),np.cos(la),np.sin(la)*np.sin(th)]);e=np.cross(n,u);f,h=np.radians(fpa),np.radians(head)
    return np.r_[u*(6373.2+alt),v*(np.sin(f)*u+np.cos(f)*(np.cos(h)*n+np.sin(h)*e))]
g0=hms(2,50,13.03);Y=state(9.9204,-164.8373,180.581*1.852,35545.6*.3048e-3,7.367,60.073,g0)
s=fly(Y,g0,80);G=np.linspace(60,80,4000);dm=[np.linalg.norm(s.sol(g)[:3]-at(M,tj(g))) for g in G];i=int(np.argmin(dm));print('raw recorded state, no corrections: closest to Moon',round(dm[i]),'km centre at',G[i])
gL=hms(75,49,50.37);hp=1737.4+86.7*1.852   # lunar orbit insertion start: altitude 86.7 n mi, behind the Moon
mvf=lambda g:(at(M,tj(g)+1e-3)-at(M,tj(g)-1e-3))/172.8
def peri(p):
    y=Y.copy();y[3:]+=np.array(p)*1e-3;s=fly(y,g0,77.5);g=np.linspace(74,77.4,340);d=[s.sol(x)[:3]-at(M,tj(x)) for x in g];q=np.linalg.norm(d,axis=1);k=min(max(int(np.argmin(q)),1),338)
    c=np.polyfit(g[k-1:k+2]-g[k],q[k-1:k+2]**2,2);tp=g[k]-c[1]/2/c[0];z=s.sol(tp);m=at(M,tj(tp));mv=(at(M,tj(tp)+1e-3)-at(M,tj(tp)-1e-3))/172.8;d=z[:3]-m;v=z[3:]-mv;H=np.cross(d,v)
    vi=np.sqrt(max(v@v-2*muM/np.linalg.norm(d),.1));B=np.linalg.norm(H)/vi;hh=H/np.linalg.norm(H);return tp,np.linalg.norm(d),B*hh,vi
rp=1737.4+61.5*1.852
def res(p):
    tp,q,Bh,vi=peri(p);Bw=rp*np.sqrt(1+2*muM/(rp*vi*vi));return np.array([(tp-(gL+.055))*1500,(Bh@NP+Bw)/10,(Bh@WW)/10])
NP=np.array([0,.9171,.3987]);s0=fly(Y,g0,60);vr=s0.sol(60)[3:]-mvf(60);WW=np.cross(vr,NP);WW/=np.linalg.norm(WW)
class O_:pass
r=O_();x=np.zeros(3)
for it in range(25):
    f=res(x);J=np.array([(res(x+np.eye(3)[k]*.05)-f)/.05 for k in range(3)]).T;dx=-np.linalg.solve(J,f);n=np.linalg.norm(dx);x=x+dx*min(1,3/n)
    if n<1e-3:break
r.x=x;r.fun=res(x);print('nudge m/s',x,'size',np.linalg.norm(x),'left',r.fun)
y=Y.copy();y[3:]+=r.x*1e-3;out_=fly(y,g0,gL+.055)
z=out_.sol(gL+.055);mR=at(M,tj(gL+.055));mv=lambda g:(at(M,tj(g)+1e-3)-at(M,tj(g)-1e-3))/172.8
rl=z[:3]-mR;vl=z[3:]-mv(gL+.055);h=np.cross(rl,vl);h/=np.linalg.norm(h);print('perilune km',np.linalg.norm(rl)-1737.4,'speed',np.linalg.norm(vl),'orbit pole y',h[1])
# lunar orbit: circle 60 n mi up, 1.97 h, from arrival to leaving at 135:23:42
gT=hms(135,23,42.28);a=1737.4+60*1.852;T=2*np.pi*np.sqrt(a**3/muM)/3600;u0=rl/np.linalg.norm(rl);w0=np.cross(h,u0)
# trip home: leave from the far side, reach entry (400,000 ft) at 195:03:05.7, lat -3.19, lon 171.96
gE=hms(195,3,5.7);la,lo=np.radians(-3.19),np.radians(171.96)+gm(gE);tgt=np.array([np.cos(la)*np.cos(lo),np.sin(la),-np.cos(la)*np.sin(lo)])*(6378+121.9)
ph=2*np.pi*(gT-(gL+.055))/T
def orb(g,w=1):
    k=2*np.pi*(g-(gL+.055))/T*w;return u0*np.cos(k)+w0*np.sin(k),-u0*np.sin(k)+w0*np.cos(k)
def orb(g,w=1):
    k=2*np.pi*(g-(gL+.055))/T*w;return u0*np.cos(k)+w0*np.sin(k),-u0*np.sin(k)+w0*np.cos(k)
VT=2.63
def leave(p):
    k=p[0];ur=u0*np.cos(k)+w0*np.sin(k);uv=-u0*np.sin(k)+w0*np.cos(k);return np.r_[at(M,tj(gT))+ur*a,mv(gT)+uv*p[1]+h*p[2]]
def ent(p):
    s=fly(leave(p),gT,gE);z=s.sol(gE);q=np.linalg.norm(z[:3]);return s,z,q,np.degrees(np.arcsin(z[:3]@z[3:]/q/np.linalg.norm(z[3:])))
best=None
for k in np.linspace(0,2*np.pi,90,endpoint=False):
    _,z,q,f=ent([k,VT,0]);d=abs(q-6500)+(0 if f<0 else 3e5)
    if best is None or d<best[0]:best=(d,k)
print('leaving angle',best)
def hr(p):
    _,z,q,f=ent(p);v2=z[3:]@z[3:];H=np.linalg.norm(np.cross(z[:3],z[3:]));E=v2/2-muE/q;e=np.sqrt(max(0,1+2*E*H*H/muE**2));pg=H*H/muE/(1+e)
    up=z[:3]/q;return np.array([(pg-6378-40)/20,(q-6499.9)/400 if f<0 else (q+30000)/400,(up@tgt/np.linalg.norm(tgt)-1)*3])
b=least_squares(hr,[best[1],VT,0],diff_step=[1e-5,1e-5,1e-3],x_scale=[.02,.02,.02],max_nfev=300);print('home',b.x,b.fun)
back,vE,q,f=ent(b.x);print('entry: radius',q,'speed',np.linalg.norm(vE[3:]),'(recorded 11.03)','fpa',f,'(recorded -6.48)','leaving speed',b.x[1])
kk=(2*np.pi*(gT-(gL+.055))/T);wind=(b.x[0]+2*np.pi*round((kk-b.x[0])/2/np.pi))/kk;print('orbit wind',wind)
R=[]
for g in np.unique(np.r_[np.arange(g0,g0+3,.05),np.arange(g0+3,72,.5),np.arange(72,gL+.055,.05),gL+.055]):R.append([g,*out_.sol(g)])
for g in np.arange(gL+.12,gT-.05,.12):
    ur,uv=orb(g,wind);R.append([g,*(at(M,tj(g))+ur*a),*(mv(g)+uv*2*np.pi*a/T/3600*wind)])
for g in np.unique(np.r_[np.arange(gT+.01,gT+4,.05),np.arange(gT+4,gE-6,.5),np.arange(gE-6,gE,.04),gE]):R.append([g,*back.sol(g)])
rd=lambda A,a,b:[[round(float(r[0]),4)]+[round(float(x),1) for x in r[1:4]]+[round(float(x),5) for x in r[4:7]] for r in A]
MO=[[ (r[0]-L0-dT)*24,*r[1:]] for r in M if tj(-1)<=r[0]][::3];SU=[[round((r[0]-L0-dT)*24,2)]+[round(float(x)/1.496e8,5) for x in r[1:4]] for r in S]
json.dump({'orion':rd(R,0,0),'moon':rd(MO,0,0),'sun':SU},open('site/data/apollo.json','w'),separators=(',',':'));print(len(R),os.path.getsize('site/data/apollo.json'),'start',R[0][0],'end',R[-1][0])
mf=at(M,tj(gL+.055));x=mf/np.linalg.norm(mf);P=np.array([r[1:4] for r in R]);nn=np.cross(P[90],mf);nn/=np.linalg.norm(nn);nn*=np.sign(nn[1]);print('N',nn,'R',x,'far',np.linalg.norm(mf))
