src=open('b.py').read();src=src.replace("for a in ages:\n    z=zoom","for a in []:\n    z=zoom").split("for n,lo,la in(('Sydney'")[0]
exec(src)
OK={p[0]:tot_rot(p[0],0) is not None for p in PP};print('no rotation today',[k for k,v in OK.items() if not v][:20]);PP=[p for p in PP if OK[p[0]]]
C=json.load(open('site/data/countries.json'));P=[]
for c in C:
    for r in c['g']:
        x=y=0;p=[]
        for i in range(0,len(r),2): x+=r[i];y+=r[i+1];p.append((x/100,y/100))
        if len(p)<4: continue
        xs=[u for u,_ in p]
        if max(xs)-min(xs)>180 and min(v for _,v in p)>-75:
            from shapely.affinity import translate
            g=Polygon([(u+360 if u<0 else u,v) for u,v in p]).buffer(0);P+=[h.buffer(.05) for h in (g.intersection(box(0,-90,180,90)),translate(g.intersection(box(180,-90,360,90)),-360)) if not h.is_empty]
        else: P.append(Polygon(p).buffer(.05))
U=unary_union(P).buffer(-.04).simplify(.22);L=[];used={}
def pid(x,y):
    p=plate(x,y)
    if p is None or tot_rot(p,0) is None:return None
    return used.setdefault(p,len(used))
from shapely.ops import nearest_points
from collections import Counter
for g in U.geoms:
    if g.area<2.2: continue
    inn=g.buffer(-.8);inn=g.buffer(-.3) if inn.is_empty else inn;inn=g.representative_point() if inn.is_empty else inn
    X=list(g.exterior.segmentize(2.).coords);K=[None if abs(x)>179.9 or y<-88.5 else pid(*nearest_points(Point(x,y),inn)[1].coords[0]) for x,y in X]
    n=len(X);S=[]
    for i in range(n):
        if K[i] is None: S.append(None);continue
        S.append(Counter(k for k in (K[(i+j)%n] for j in range(-3,4)) if k is not None).most_common(1)[0][0])
    ln=[]
    for i in range(n-1):
        if S[i] is None or S[i+1] is None:
            if len(ln)>=5:L.append(ln)
            ln=[];continue
        x,y=X[i];x2,y2=X[i+1]
        if not ln: ln=[S[i],round(x,1),round(y,1)]
        elif ln[0]!=S[i]: L.append(ln);ln=[S[i],round(x,1),round(y,1)]
        ln+=[round(x2,1),round(y2,1)]
    if len(ln)>=5:L.append(ln)
print('coast lines',len(L),'points',sum(len(l)-1 for l in L)//2,'plates',len(used))
LB=[]
for t,n,la,lo in [(1,'Africa',8,20),(1,'South America',-12,-56),(1,'North America',46,-100),(1,'Europe',50,20),(1,'Siberia',63,100),(1,'India',22,79),(1,'Australia',-25,134),(1,'Antarctica',-80,60),(1,'Arabia',23,46),(1,'China',33,108),(1,'Greenland',72,-40),(0,'Sydney',-33.9,151.2),(0,'London',51.5,-.1),(0,'New York',40.7,-74),(0,'Rio de Janeiro',-22.9,-43.2),(0,'Cape Town',-33.9,18.6),(0,'Delhi',28.6,77.2),(0,'Beijing',39.9,116.4)]:
    k=pid(lo,la);LB.append([t,n,la,lo,k]);print(n,plate(lo,la),max(t2 for t2 in range(0,401,10) if tot_rot(plate(lo,la),t2) is not None),end='; ')
print(LB)

import csv
from functools import lru_cache
R=list(csv.DictReader(open('../dino/all.csv')))
print({g:next((r['class'] for r in R if r['genus']==g),None) for g in('Tyrannosaurus','Velociraptor','Diplodocus','Plateosaurus','Stegosaurus','Triceratops','Eoraptor','Herrerasaurus','Archaeopteryx')})
KC2={'Ornithischia':2,'Saurischia':1,'Reptilia':0}
pcache=lru_cache(None)(lambda lo,la:pid(lo,la))
seen={};GEN={}
for r in R:
    a,b=float(r['max_ma']),float(r['min_ma'])
    if r['class'] not in KC2 or b<65.9 or a-b>25 or r['order'].endswith('formes'): continue
    lo,la=round(float(r['lng']),1),round(float(r['lat']),1);k=pcache(lo,la)
    if k is None: continue
    seen.setdefault((k,lo,la,round(a,1),round(b,1),3 if r['accepted_name'] in('Dinosauria','Saurischia') else KC2[r['class']]),0)
    if r['genus']: GEN.setdefault(r['genus'],[]).append((k,lo,la,a,b))
DN=[list(k) for k in seen];print('dino points',len(DN),'genera',len(GEN),'plates',len(used))
FAM={'Tyrannosaurus':67,'Triceratops':67,'Velociraptor':74,'Stegosaurus':151,'Brachiosaurus':152,'Diplodocus':152,'Allosaurus':152,'Spinosaurus':98,'Ankylosaurus':67,'Iguanodon':125,'Parasaurolophus':75,'Archaeopteryx':149,'Plateosaurus':210,'Coelophysis':205,'Dilophosaurus':190,'Giganotosaurus':98,'Argentinosaurus':96,'Therizinosaurus':70,'Muttaburrasaurus':103,'Australovenator':95,'Cryolophosaurus':190,'Pachycephalosaurus':67,'Protoceratops':74,'Herrerasaurus':230}
O={}
for g,t in FAM.items():
    src=GEN.get(g,[])
    if g=='Archaeopteryx': src=[(pcache(11.0,48.9),11.0,48.9,149.2,145.06)]
    c=Counter((k,lo,la) for k,lo,la,a,b in src)
    if not c: print('none',g);continue
    def back(k,lo,la,t):
        p=[q for q,v in used.items() if v==k][0];r=tot_rot(p,t);a,b=math.radians(la),math.radians(lo);w=mul(mul(r,np.array([0,math.cos(a)*math.cos(b),math.cos(a)*math.sin(b),math.sin(a)])),r*[1,-1,-1,-1]);return w[1:]
    V=sum(np.array(back(*k,t))*n for k,n in c.items());V/=np.linalg.norm(V);best=c.most_common(1)[0][0]
    O[g]={'t':t,'lat':round(math.degrees(math.asin(V[2])),1),'lon':round(math.degrees(math.atan2(V[1],V[0])),1),'site':[best[2],best[1]],'pts':[list(k) for k in c],'n':len(src)}
    print(g,t,O[g]['lat'],O[g]['lon'],'sites',len(c),'finds',len(src),'at',O[g]['site'])
print('by group',Counter(d[5] for d in DN));json.dump({'dots':DN,'genera':{g:o['pts'] for g,o in O.items()}},open('site/data/dinos.json','w'),separators=(',',':'));json.dump(O,open('../dino/fam2.json','w'))
print('dinos.json',os.path.getsize('site/data/dinos.json'))
Q=[]
for p in used:
    a=[]
    for t in range(0,401,10):
        r=tot_rot(p,t)
        if r is None: break
        if a and np.dot(prev,r)<0: r=-r
        prev=r;a+=[round(float(v),4)+0. for v in (r[1],r[3],-r[2],r[0])]
    Q.append(a)
json.dump({'coast':L,'q':Q,'labels':LB},open('site/data/past.json','w'),separators=(',',':'));print(os.path.getsize('site/data/past.json'))
