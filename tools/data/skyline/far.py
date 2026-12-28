# the buildings around famous landmarks, several kilometres out: site/data/skyline/<group>.json. Format: top of site/skyline.js.
# Landmarks close together share a file. python3 far.py [group ...]
import sys,os,re,glob,json,math,base64,numpy as np,shapely
from shapely import STRtree
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../');OUT=S+'site/data/skyline/'
REACH=5000;CELL=1000                              # how far out buildings go, and the size of a piece, in metres
NEAR={'great-pyramid':900,'golden-gate-bridge':900,'brooklyn-bridge':900}   # everything is kept this close, otherwise NEAR0
NEAR0=800
OPEN='golden-gate-bridge brooklyn-bridge tower-bridge millau-viaduct pont-du-gard gateway-arch stonehenge'.split()   # you can see through these
def entries():
    o=[]
    for f in sorted(glob.glob(S+'pages/*.md')):
        t=open(f).read()
        if re.search(r'\n  blocks: "',t):a,b=re.search(r'on: \["earth",([-\d.]+),([-\d.]+)\]',t).groups();o.append((os.path.basename(f)[:-3],float(a),float(b)))
    return o
def km(a,b):return math.hypot((a[1]-b[1])*111.195,(a[2]-b[2])*111.195*math.cos(math.radians(a[1])))
def groups():
    """landmarks within 9 km of each other go together, named after the first in the alphabet"""
    G=[]
    for e in entries():
        m=[g for g in G if any(km(e,x)<9 for x in g)];G=[g for g in G if g not in m]+[sorted(sum(m,[])+[e])]
    return{g[0][0]:g for g in G}
def nums(s,n):
    b=base64.b64decode(s);o=[];v=0;m=1
    for c in b:
        v+=(c&127)*m;m*=128
        if c<128:o.append(-(v+1)//2 if v%2 else v//2);v=0;m=1
    return np.array(o[:n])
def outline(id):
    """the ground a landmark's own model covers, in metres east and north of it"""
    if id=='statue-of-liberty':return shapely.Point(0,0).buffer(48)
    if id=='eiffel-tower':return shapely.box(-63,-63,63,63)
    d=json.load(open(S+f'site/data/buildings/{id}.json'));G=[]
    for m in d['m']:
        V=np.cumsum(nums(m['v'],m['n']*3).reshape(-1,3),0)*d['q'];T=V[np.cumsum(nums(m['i'],m['t']*3))].reshape(-1,3,3);T=T[T[:,:,1].max(1)>1][:,:,[0,2]]*[1,-1];a,b=T[:,1]-T[:,0],T[:,2]-T[:,0];T=T[abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])>.02]
        if len(T):G.append(shapely.union_all(shapely.buffer(shapely.polygons(T),.15),grid_size=.1))
    g=shapely.union_all(G).buffer(1.5).buffer(-1.5)
    return g.simplify(.3) if id in OPEN else shapely.union_all([shapely.Polygon(p.exterior) for p in shapely.get_parts(g) if p.geom_type=='Polygon']).simplify(.3)
def varint(a):
    o=bytearray()
    for v in a:
        v=int(v);v=v*2 if v>=0 else -v*2-1
        while v>127:o.append(v&127|128);v>>=7
        o.append(v)
    return base64.b64encode(bytes(o)).decode().rstrip('=')
def polys(g):return[p for p in shapely.get_parts(g) if p.geom_type=='Polygon' and p.area>4]
def pack(L,x0,y0,q,giza):
    """buildings (outline, height, base) to steps of q metres from a corner; heights in half metres"""
    L=sorted(L,key=lambda b:(int(b[0].centroid.y//60),b[0].centroid.x));a=[];n=0;px=py=0
    for g,h,b in L:
        R=[np.asarray(g.exterior.coords)[:-1]]+[np.asarray(i.coords)[:-1] for i in g.interiors];Q=[]
        for r in R:
            r=np.round((r-[x0,y0])/q).astype(int);r=r[np.any(r!=np.roll(r,1,0),1)]
            if len(r)>2:Q.append(r)
        if not Q or len(Q[0])<3:continue
        H,b=max(1,round(h*2)),round(b*2)
        if b>=H:continue
        more=b>0 or len(Q)>1;a+=[len(Q[0])*2+more,H]
        if more:a+=[b,len(Q)-1]
        for i,r in enumerate(Q):
            if i:a.append(len(r))
            for x,y in r:a+=[x-px,y-py];px,py=x,y
        n+=1
    return{'x':x0,'y':y0,'q':q,'k':n,'n':len(a),'v':varint(a),**({'p':1} if giza else {})}
def make(name,E):
    from heights import load,flat
    la=(min(e[1] for e in E)+max(e[1] for e in E))/2;lo=(min(e[2] for e in E)+max(e[2] for e in E))/2;half=max(max(abs(e[1]-la)*111195,abs(e[2]-lo)*111195*math.cos(math.radians(la))) for e in E)+REACH
    T=flat(la,lo);C=T(np.array([[e[2],e[1]] for e in E]));d=load(la,lo,half);g,h,A,X=d['g'],d['h'],d['area'],d['xy'];pg,ph,pb=d['parts']
    D=np.hypot(X[:,None,0]-C[None,:,0],X[:,None,1]-C[None,:,1]);r=D.min(1);who=D.argmin(1);near=np.array([NEAR.get(e[0],NEAR0) for e in E])
    # the landmarks' own ground
    lm=shapely.union_all([shapely.transform(outline(e[0]),lambda P,i=i:P+C[i]).buffer(1.5) for i,e in enumerate(E)]);shapely.prepare(lm)
    hit=shapely.intersects(lm,g);own=np.zeros(len(g),bool);k=np.flatnonzero(hit);own[k]=shapely.area(shapely.intersection(lm,g[k]))>.3*A[k]
    for i,e in enumerate(E):
        if e[0]=='lincoln-memorial':own|=D[:,i]<130
        if e[0]=='arc-de-triomphe':own|=(D[:,i]<130)&(d['kind']==3)
    # towers built up from parts take the place of their plain outline
    bits=[]
    if len(pg):
        t=STRtree(pg);i,j=t.query(g,predicate='intersects');cut=np.zeros(len(g));np.add.at(cut,i,shapely.area(shapely.intersection(g[i],pg[j])));full=cut>.6*A
        px=shapely.get_coordinates(shapely.centroid(pg));pr=np.hypot(px[:,None,0]-C[None,:,0],px[:,None,1]-C[None,:,1]).min(1);pa=shapely.area(pg);mine=np.zeros(len(pg),bool);k=np.flatnonzero(shapely.intersects(lm,pg));mine[k]=shapely.area(shapely.intersection(lm,pg[k]))>.3*pa[k]
        ok=(pr<REACH)&~mine&(ph-pb>.8)&(pa>np.where(pr<1500,8,40));bits=[(pg[q],ph[q],pb[q],pr[q]) for q in np.flatnonzero(ok)];g_=~full
    else:g_=np.ones(len(g),bool)
    use=g_&~own&(r<REACH)&(A>12)&~d['roof'];B=[]
    lim=near[who];full=use&(r<lim+150);tall=use&~full&((h>=15)|(A>700)|(r<1500)&(A>60));low=use&~full&~tall
    q=np.flatnonzero(full);B+=[(s,h[i],0,r[i]) for i,s in zip(q,shapely.simplify(g[q],.6))]
    q=np.flatnonzero(tall);B+=[(s,h[i],0,r[i]) for i,s in zip(q,shapely.simplify(g[q],np.where(r[q]<2500,1,1.8)))]
    # low houses further out melt together with neighbours of much the same height
    cx=np.floor(X/250).astype(int);key={}
    for i in np.flatnonzero(low):key.setdefault((cx[i,0],cx[i,1],int(min(h[i],15)//2.5)),[]).append(i)
    for k,v in key.items():
        w=1.2 if r[v[0]]<2500 else 2;u=shapely.union_all(shapely.buffer(g[v],w,join_style='mitre')).buffer(-w,join_style='mitre').simplify(w);H=float(np.average(h[v],weights=A[v]))
        for p in shapely.get_parts(u):
            if p.geom_type=='Polygon' and p.area>(40 if r[v[0]]<2500 else 90):B.append((shapely.Polygon(p.exterior,[i for i in p.interiors if shapely.Polygon(i).area>200]),H+((p.area*7)%5-2)*.35,0,r[v[0]]))
    B+=[(s,a,b,c) for s,(o,a,b,c) in zip(shapely.simplify([b[0] for b in bits],.6),bits)] if bits else []
    cell={}
    for s,a,b,c in B:
        for p in polys(shapely.make_valid(s)):
            p=shapely.Polygon(p.exterior,[i for i in p.interiors if shapely.Polygon(i).area>25]);z=p.centroid;c=float(np.hypot(*(C-[z.x,z.y]).T).min());w=1 if c<REACH*.85 else max(.15,(REACH-c)/(REACH*.15))
            f=int(c>=NEAR0+150);cell.setdefault((math.floor(z.x/CELL),math.floor(z.y/CELL),f),[]).append((p,a*w,b*w))
    P=[pack(v,k[0]*CELL,k[1]*CELL,1 if k[2] else .25,'great-pyramid' in name and not k[2]) for k,v in sorted(cell.items())]
    os.makedirs(OUT,exist_ok=True);json.dump({'at':[round(la,6),round(lo,6)],'c':[p for p in P if p['k']]},open(OUT+name+'.json','w'),separators=(',',':'))
    K=d['kind'][r<REACH];print(name,sum(p['k'] for p in P),'shapes from',len(K),'buildings;',len(P),'pieces',os.path.getsize(OUT+name+'.json')//1024,'KB; mapped/floors/Google/guess %',[round(100*float((K==i).mean())) for i in range(4)],flush=True)
    return{'s':[round(100*float((K==i).mean())) for i in range(4)],'n':len(K)}
if __name__=='__main__':
    for n,E in groups().items():
        if not sys.argv[1:] or n in sys.argv[1:]:make(n,E)
