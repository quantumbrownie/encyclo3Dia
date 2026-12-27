from hz import *
import datetime as D
jd=lambda s:(D.datetime.fromisoformat(s)-D.datetime(2000,1,1,12)).total_seconds()/86400+2451545
iso=lambda j:(D.datetime(2000,1,1,12)+D.timedelta(days=j-2451545)).strftime('%Y-%m-%d %H:%M')
EN='2031-01-01'
for n,c,L,enc in(('voyager-1',-31,'1977-09-05 14:00',[('jupiter',599,'1979-03-05'),('saturn',699,'1980-11-12')]),('voyager-2',-32,'1977-08-20 15:40',[('jupiter',599,'1979-07-09'),('saturn',699,'1981-08-26'),('uranus',799,'1986-01-24'),('neptune',899,'1989-08-25')])):
    e=jd(L);win=lambda d,k:(iso(jd(d+' 12:00')-k),iso(jd(d+' 12:00')+k))
    A=[get(c,10,L,iso(e+3),'30m'),get(c,10,iso(e+3),iso(e+4800),'1d'),get(c,10,iso(e+4800),EN,'10d')]+[get(c,10,*win(d,12),'1h') for _,_,d in enc]+[get(c,10,*win(d,1),'5m') for _,_,d in enc]
    O=merge(*A);B={'earth':merge(get(399,10,'1977-08-01',EN,'16d'),get(399,10,L,iso(e+30),'1d'))}
    for p,b in(('jupiter',5),('saturn',6),('uranus',7),('neptune',8)):
        far=get(b,10,'1977-08-01',EN,'80d');w=[get(i,10,*win(d,12),'12h') for q,i,d in enc if q==p]
        if w:
            lo,hi=w[0][0,0],w[0][-1,0];far=far[(far[:,0]<lo-12)|(far[:,0]>hi+12)]
        B[p]=merge(far,*w)
    dd=np.array([min(np.linalg.norm(r[1:4]-at(B[p],r[0])) for p in B) for r in O])
    K=thin(O,np.maximum(30,dd*1e-4));err=max(np.linalg.norm(at(K,r[0])-r[1:4])/d for r,d in zip(O,dd))
    M={};
    for q,ids in(('jupiter',{'io':501,'europa':502,'ganymede':503,'callisto':504}),('saturn',{'titan':606,'enceladus':602}),('neptune',{'triton':801})):
        for p,i,d in enc:
            if p==q:
                for m,k in ids.items():M[m]=get(k,i,*win(d,6),'4h')
    enc2=[]
    for p,i,d in enc:
        ts=np.linspace(jd(d+' 12:00')-2,jd(d+' 12:00')+2,20000);r=[np.linalg.norm(at(K,t)-at(B[p],t)) for t in ts];k=int(np.argmin(r));enc2.append([p,round(ts[k]-e,4),round(r[k])]);print(n,p,iso(ts[k]),round(r[k]),'km')
    now=jd('2026-12-27');print(n,'kept',len(K),'rel err',round(err,5),'now AU from Sun',np.linalg.norm(at(K,now))/1.495978707e8,'from Earth km',np.linalg.norm(at(K,now)-at(B['earth'],now)));t=jd('2026-11-18T10:16:00');print('light-day check',np.linalg.norm(at(K,t)-at(B['earth'],t))/299792.458/86400)
    json.dump({'epoch':(e-2440587.5)*86400000,'craft':out(K,e),'bodies':{k:out(v,e,0,5) for k,v in B.items()},'moons':{k:out(v,e,0,4) for k,v in M.items()},'enc':enc2},open(f'site/data/{n}.json','w'),separators=(',',':'));print(os.path.getsize(f'site/data/{n}.json'))
H_=merge(get('90000030',10,'1899-01-01','2075-01-01','10d'),*[get('90000030',10,a,b,'1d') for a,b in(('1909-10-01','1910-12-01'),('1985-08-01','1986-10-01'),('2061-01-01','2062-03-01'))])
e=jd('1900-01-01');K=thin(H_,np.maximum(3000,np.linalg.norm(H_[:,1:4],axis=1)*1e-4),900);r=np.linalg.norm(H_[:,1:4],axis=1);print('halley',len(K));
for a,b in(('1909','1911'),('1985','1987'),('2061','2062')):
    m=(H_[:,0]>jd(a+'-01-01'))&(H_[:,0]<jd(b+'-12-01'));k=np.argmin(np.where(m,r,9e99));print('perihelion',iso(H_[k,0]),r[k]/1.496e8)
print('aphelion',r.max()/1.496e8,iso(H_[np.argmax(r),0]))
json.dump({'epoch':(e-2440587.5)*86400000,'craft':out(K,e),'bodies':{},'moons':{}},open('site/data/halley.json','w'),separators=(',',':'))
# Webb: turning frame, x away from the Sun, y north
a,b='2021-12-25 13:10','2027-06-01';J=merge(get(-170,399,'2021-12-25 13:10','2022-01-25','3h'),get(-170,399,'2022-01-25',b,'1d'));S=merge(get(10,399,'2021-12-24','2027-06-03','1d'))
pole=np.array([0,np.cos(np.radians(23.43928)),np.sin(np.radians(23.43928))])
Q=[]
for q in J:
    x=-at(S,q[0]);x/=np.linalg.norm(x);z=np.cross(x,pole);z/=np.linalg.norm(z);y=np.cross(z,x);Q.append([q[0],q[1:4]@x,q[1:4]@y,q[1:4]@z])
Q=np.array(Q);V=np.gradient(Q[:,1:],Q[:,0],axis=0)/86400;Q=np.hstack([Q,V]);e=jd('2021-12-25T12:20:00');K=thin(Q,np.maximum(300,np.linalg.norm(Q[:,1:4],axis=1)*5e-4),20);print('webb',len(K),Q[-400:,1].min(),Q[-400:,1].max(),abs(Q[-400:,2]).max(),abs(Q[-400:,3]).max())
json.dump({'epoch':(e-2440587.5)*86400000,'craft':out(K,e),'bodies':{},'moons':{}},open('site/data/webb.json','w'),separators=(',',':'))
