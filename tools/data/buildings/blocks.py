# buildings round each landmark, with heights: enc/data/build/<id>-b.json = {r:[height, base, points..]} packed with base64 varints, decimetres
import sys,json,os,math,statistics;sys.path.insert(0,'../bld')
from build import *
import importlib.util,shapely.affinity
sp=importlib.util.spec_from_file_location('conv','../bld/conv.py');os.chdir('../bld');conv=importlib.util.module_from_spec(sp);sp.loader.exec_module(conv);os.chdir('../city')
from pick import P
meta=json.load(open('../bld/meta.json'));O='work/bld/parts/build/'
EX={'eiffel-tower':(48.8584,2.2945,600),'statue-of-liberty':(40.6892,-74.0445,350)}
AL={k:(m['lat'],m['lon'],P[k][2]) for k,m in meta.items()};AL.update(EX)
# ground outline of every landmark, in metres round itself
OUT={}
os.chdir('../bld')
for k,(ids,lift,_) in P.items():
    G=[]
    for i in ids:
        a=conv.R3[i];b=conv.R3[ids[0]];dx=(a['lon']-b['lon'])*111320*math.cos(math.radians(b['lat']));dy=(a['lat']-b['lat'])*111195
        for v,u,X,*_ in conv.load(i):
            T=v[X.reshape(-1,3)];T=T[T[:,:,1].max(1)>1][:,:,[0,2]]*[1,-1]+[dx,dy];_a=T[:,1]-T[:,0];_b=T[:,2]-T[:,0];ar=abs(_a[:,0]*_b[:,1]-_a[:,1]*_b[:,0]);T=T[ar>.02]
            G.append(shapely.union_all(shapely.buffer(shapely.polygons(T),.15),grid_size=.1))
    g=unary_union(G).buffer(1.5).buffer(-1.5)
    if k not in('golden-gate-bridge','brooklyn-bridge','tower-bridge','millau-viaduct','pont-du-gard','gateway-arch','stonehenge'):g=unary_union([shapely.Polygon(p.exterior) for p in polys(g)])
    OUT[k]=g.simplify(.3)
os.chdir('../city')
OUT['statue-of-liberty']=Point(0,0).buffer(48)
OUT['eiffel-tower']=SB(-63,-63,63,63)
for k,(la,lo,R) in AL.items():
    if not R or sys.argv[1:] and k not in sys.argv[1:]:continue
    c=math.cos(math.radians(la));dy=R/111195;T=box(15,la-dy,lo-dy/c,la+dy,lo+dy/c);D=list(pool.map(lambda a:tile(*a),T));B={};n=2**15
    for (z,tx,ty),d in zip(T,D):
        if not d:continue
        l=M.decode(d).get('buildings')
        if not l:continue
        E=l['extent'];tb=SB(0,0,E,E)
        for f in l['features']:
            p=f['properties']
            if 'Polygon' not in f['geometry']['type'] or p.get('kind') not in('building','building_part'):continue
            g=shape(f['geometry']);g=g if g.is_valid else make_valid(g);g=g.intersection(tb)
            if g.is_empty:continue
            def tr(a):
                x=(tx+a[:,0]/E)/n*360-180;y=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(ty+1-a[:,1]/E)/n))));return np.column_stack([(x-lo)*c*111195,(y-la)*111195])
            B.setdefault((p['kind'],f.get('id'),p.get('height'),p.get('min_height')),[]).append(shapely.transform(g,tr))
    B={q:unary_union([a.buffer(.03) for a in v]) for q,v in B.items()}
    bl=[(g,q[2],0) for q,g in B.items() if q[0]=='building'];pt=[(g,q[2],q[3] or 0) for q,g in B.items() if q[0]=='building_part' and q[2]]
    pu=unary_union([g for g,_,_ in pt]) if pt else shapely.Polygon()
    out=[];hs=[h for _,h,_ in bl if h];med=statistics.median(hs) if len(hs)>8 else 8;med=4 if k=='great-pyramid' else min(med,18)
    near=[]
    for j,(la2,lo2,_) in AL.items():
        x=(lo2-lo)*c*111195;y=(la2-la)*111195
        if j in OUT and abs(x)<R+1200 and abs(y)<R+1200:near.append(shapely.affinity.translate(OUT[j],x,y).buffer(1.5))
    lm=unary_union(near) if near else shapely.Polygon()
    if not lm.is_valid:lm=make_valid(lm)
    keep=[]
    for g,h,b in bl:
        if g.area>12 and g.intersection(pu).area<.6*g.area:keep.append((g,h or 0,0))
    for g,h,b in pt:
        if h-b>.8 and g.area>8:keep.append((g,h,b))
    r=[];miss=0
    for g,h,b in keep:
        if (k=='arc-de-triomphe' and not h or k=='lincoln-memorial') and g.centroid.distance(Point(0,0))<130:continue
        if g.centroid.distance(Point(0,0))>R or g.intersection(lm).area>.3*g.area:continue
        if not h:miss+=1;h=max(4,min(med,2.2*g.area**.5/3+3))
        for p in polys(g.simplify(.7)):
            q=list(p.exterior.coords)[:-1]
            if len(q)<3 or p.area<8:continue
            if p.exterior.is_ccw is False:q=q[::-1]
            r.append((h,b,q,[list(i.coords)[:-1] for i in p.interiors if shapely.Polygon(i).area>25]))
    a=[]
    # 0.25 m steps for plan, 0.25 m for heights
    for h,b,q,I in r:
        a+=[round(h*4),round(b*4),1+len(I)]
        px=py=0
        for ring in[q]+I:
            a.append(len(ring))
            for x,y in ring:X,Y=round(x*4),round(-y*4);a+=[X-px,Y-py];px,py=X,Y
    json.dump({'k':len(r),'n':len(a),'v':conv.var(a),**({'p':1} if k=='great-pyramid' else {})},open(O+k+'-b.json','w'),separators=(',',':'));print(k,len(r),'blocks',miss,'without height',os.path.getsize(O+k+'-b.json')//1024,'KB tallest',max([x[0] for x in r],default=0),flush=True)
