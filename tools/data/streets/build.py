import numpy as np,shapely
import sys,json,math,os,unicodedata,re
from tiles import *
import mapbox_vector_tile as M
from shapely.geometry import shape,box as SB,LineString,MultiLineString,Point
from shapely.ops import unary_union,linemerge
from shapely import make_valid,set_precision
from shapely.affinity import affine_transform
from shapely.strtree import STRtree
A46=''.join(chr(c) for c in range(33,127) if chr(c) not in '"\\')   # 92 printable characters
def num(v,o):
    v=v*2 if v>=0 else -v*2-1
    while v>=46:o.append(A46[46+v%46]);v//=46
    o.append(A46[v])
def rings(R,q,ox,oy,closed):
    o=[];px=py=0
    for r in R:
        P=[];l=None
        for x,y in r:
            k=(round((x-ox)/q),round((oy-y)/q))
            if k!=l:P.append(k);l=k
        if closed and len(P)>1 and P[0]==P[-1]:P.pop()
        if len(P)<(3 if closed else 2):continue
        num(len(P),o)
        for x,y in P:num(x-px,o);num(y-py,o);px,py=x,y
    return ''.join(o)
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [p for s in getattr(g,'geoms',[]) for p in polys(s)]
def lines(g):
    if g.is_empty:return []
    if g.geom_type=='LineString':return [g]
    return [p for s in getattr(g,'geoms',[]) for p in lines(s)]
def latin(n):return bool(n) and n.upper()!=n.lower() and all('LATIN' in unicodedata.name(ch,'') for ch in n if ch.isalpha())
GREEN={'park','wood','nature_reserve','forest','golf_course','recreation_ground','garden','cemetery','grass','scrub','grassland','meadow','national_park','zoo','village_green','wetland','pitch','protected_area','orchard','vineyard','farmland'}
SMALLGREEN={'grass','scrub','garden','pitch','village_green'}
URB={'residential':'u','commercial':'k','industrial':'k','retail':'k','railway':'k','aerodrome':'k','airfield':'k','school':'k','university':'k','college':'k','hospital':'k','military':'k','pedestrian':'e','pier':'e','beach':'s','sand':'s'}
RD={'highway':'H','rail':'r','minor_road':'n','path':'p','other':'n'}
pool=ThreadPoolExecutor(16)
def level(lat,lon,half,z,tol,q,opt):
    c=math.cos(math.radians(lat));dy=half/111195;dx=dy/c
    T=box(z,lat-dy,lon-dx,lat+dy,lon+dx);D=list(pool.map(lambda a:tile(*a),T));clip=SB(-dy,-dy,dy,dy);m=1/111195
    P={};Lr={};B={};pl=[];poi=[]
    for (z_,tx,ty),d in zip(T,D):
        if not d:continue
        n=2**z_
        def tr(X,Y,E,tx=tx,ty=ty):
            lo=(tx+X/E)/n*360-180;la=math.degrees(math.atan(math.sinh(math.pi*(1-2*(ty+1-Y/E)/n))));return((lo-lon)*c,la-lat)
        for l,v in M.decode(d).items():
            if l not in('water','landuse','roads','buildings','places','pois'):continue
            E=v['extent']
            tb=SB(0,0,E,E)
            for f in v['features']:
                p=f['properties'];k=p.get('kind');g0=f['geometry'];gt=g0['type'];key=None
                if l=='water':
                    if gt in('Polygon','MultiPolygon'):key='w' if k not in('swimming_pool','fountain','reef') else None
                    elif k in('river','canal') and gt in('LineString','MultiLineString'):key='~'
                elif l=='landuse' and 'Polygon' in gt:
                    key='g' if k in GREEN and not(k in SMALLGREEN and z<14) else URB.get(k)
                    if key in('k','e','s') and z<11 and key!='k' or key in('u','k') and z==13:key=None
                elif l=='roads' and 'Line' in gt:
                    kd=p.get('kind_detail') or ''
                    if k=='major_road':key={'trunk':'t','primary':'t'}.get(kd.replace('_link',''),'m')
                    elif k=='aeroway':key='a'
                    elif k=='ferry':key=None
                    else:key=RD.get(k)
                    if key=='r' and kd not in('rail','light_rail','subway','narrow_gauge','monorail','funicular','tram'):key=None
                    if key=='r' and (kd in('subway','tram') or p.get('is_tunnel')or p.get('service')):key=None
                    if key=='p' and (not opt.get('path') or kd in('sidewalk','crossing','steps','corridor') or p.get('is_tunnel')):key=None
                    if key=='n' and (not opt.get('minor') or kd=='service' and not opt.get('path')):key=None
                    if p.get('is_tunnel') and key in('H','t','m'):key=None
                elif l=='buildings' and opt.get('build') and k=='building' and 'Polygon' in gt:key='b'
                elif l=='places' and 'Point' in gt and k in('locality','neighbourhood','macrohood'):
                    C0=g0['coordinates'];C0=C0[0] if gt=='MultiPoint' else C0
                    if 0<=C0[0]<E and 0<=C0[1]<E:
                        x,y=tr(*C0,E);nm=p.get('name:en') or p.get('name')
                        if latin(nm) and abs(x)<dy and abs(y)<dy:pl.append([nm,x,y,k,p.get('kind_detail'),p.get('min_zoom',15),p.get('population',0)or 0])
                    continue
                elif l=='pois' and opt.get('poi') and 'Point' in gt and k in('museum','stadium','university','zoo','castle','attraction','theme_park','station','aquarium','monument','park','landmark','palace','library','aerodrome','peak'):
                    C0=g0['coordinates'];C0=C0[0] if gt=='MultiPoint' else C0
                    if 0<=C0[0]<E and 0<=C0[1]<E:
                        x,y=tr(*C0,E);nm=p.get('name:en') or p.get('name')
                        if latin(nm) and abs(x)<dy and abs(y)<dy:poi.append([nm,x,y,k,p.get('min_zoom',15)])
                    continue
                if not key:continue
                g=shape(g0)
                if not g.is_valid:g=make_valid(g)
                q0=g.bounds
                if q0[0]<0 or q0[1]<0 or q0[2]>E or q0[3]>E:g=g.intersection(tb)   # drop the overlap that tiles carry
                if g.is_empty:continue
                
                def trv(a,tx=tx,ty=ty):
                    lo=(tx+a[:,0]/E)/n*360-180;la=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(ty+1-a[:,1]/E)/n))));return np.column_stack([(lo-lon)*c,la-lat])
                g=shapely.transform(g,trv)
                if key=='b':B.setdefault(f.get('id') or id(f),[]).append((g,p.get('height')))
                elif key in 'Hrtmnpa~':Lr.setdefault(key,[]).append(g)
                else:P.setdefault(key,[]).append(g)
    out={};eps=tol*.12*m;amin={'w':(tol*3*m)**2,'g':(tol*6*m)**2}
    for k,L in P.items():
        u=unary_union(shapely.buffer(shapely.simplify(np.array(L,dtype=object),tol*.35*m),eps,join_style='mitre')).intersection(clip)
        if k in('u','k','g'):u=u.buffer(tol*.9*m,join_style=2).buffer(-tol*.9*m,join_style=2)
        u=u.simplify(tol*m);R=[]
        for p in polys(u):
            if p.area<amin.get(k,(tol*5*m)**2):continue
            R.append(p.exterior.coords);R+=[h.coords for h in p.interiors if shapely.Polygon(h).area>(tol*4*m)**2]
        if R:out[k]=rings(R,q*m,-dy,dy,True)
    for k,L in Lr.items():
        u=unary_union(L).intersection(clip);u=linemerge(MultiLineString(lines(u))) if len(lines(u))>1 else u
        R=[l.simplify(tol*m).coords for l in lines(u) if l.length>tol*(3 if k in'Hrtma~' else 6)*m]
        if R:out[k]=rings(R,q*m,-dy,dy,False)
    if B:
        R=[]
        for ps in B.values():
            u=unary_union([a.buffer(1e-8) for a,_ in ps]).simplify(tol*m)
            for p in polys(u):
                if p.area>(opt.get('bmin',5)*m)**2 and clip.contains(p.centroid):R.append(p.exterior.coords)
        if R:out['b']=rings(R,q*m,-dy,dy,True)
    return {'y':round(lat,5),'x':round(lon,5),'h':round(dy,6),'q':q,**out},pl,poi,c
rank={'city':0,'town':1,'borough':1,'suburb':2,'quarter':2,'village':3,'neighbourhood':4,'locality':5}
def names(pl,poi,lat,lon,c):
    seen={};
    for n,x,y,k,d,z,pop in sorted(pl,key=lambda a:(rank.get(a[4],5),a[5],-a[6])):
        if d=='locality' or n in seen or len(n)>26:continue
        seen[n]=[n,round(lat+y,4),round(lon+x/c,4),rank.get(d,5)]
    o=list(seen.values())[:170]
    q={}
    for n,x,y,k,z in sorted(poi,key=lambda a:a[4]):
        if n in q or n in seen or len(n)>28:continue
        q[n]=[n,round(lat+y,5),round(lon+x/c,5),6 if k!='station' else 7]
    s=[a for a in q.values()];return o+[a for a in s if a[3]==6][:45]+[a for a in s if a[3]==7][:30]
def slug(n):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',n).encode('ascii','ignore').decode().lower()).strip('-')
def city(name,lat,lon,centres=None,small=0,out='site/data/city'):
    os.makedirs(out,exist_ok=True);L=[];pl=[];po=[]
    for half,z,tol,q,opt in((80000,8,130,60,{}),(26000,11,34,16,{}),(8200,13,9,5,{'minor':1,'poi':1})):
        if small and half==26000:pass
        a,p,o,c=level(lat,lon,half,z,tol,q,opt);L.append(a);pl+=p;po+=o
    s=slug(name);json.dump({'l':L,'n':names(pl,po,lat,lon,c)},open(f'{out}/{s}.json','w'),separators=(',',':'),ensure_ascii=False)
    C=[]
    for i,(la,lo) in enumerate(centres or [(lat,lon)]):
        a,p,o,c=level(la,lo,2100 if i==0 else 1100,15,1.8,1,{'minor':1,'path':1,'build':1,'bmin':6});C.append(a)
    json.dump({'l':C},open(f'{out}/{s}-c.json','w'),separators=(',',':'))
    r=[s,name,round(lat,4),round(lon,4),[[round(a['y'],4),round(a['x'],4),a['h']] for a in C]]
    return r,os.path.getsize(f'{out}/{s}.json'),os.path.getsize(f'{out}/{s}-c.json')
