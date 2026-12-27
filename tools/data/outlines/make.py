import json,math,re,unicodedata,os,glob,sys
import numpy as np,shapely,shapely.affinity
from shapely.geometry import shape,Point,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
import pyarrow.parquet as pq
O='site/data/areas/';os.makedirs(O,exist_ok=True)
A46=''.join(chr(c) for c in range(33,127) if chr(c) not in '"\\')
def num(v,o):
    v=v*2 if v>=0 else -v*2-1
    while v>=46:o.append(A46[46+v%46]);v//=46
    o.append(A46[v])
norm=lambda s:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower().replace('ø','o').replace('ł','l').replace('ß','ss').replace('đ','d')).encode('ascii','ignore').decode()).strip()
polys=lambda g:[] if g.is_empty else [g] if g.geom_type=='Polygon' else [p for s in getattr(g,'geoms',[]) for p in polys(s)]
def metres(g):
    x0,y0,x1,y1=g.bounds;c=max(.05,math.cos(math.radians((y0+y1)/2)));return max((x1-x0)*c,y1-y0)*111195
def km2(g):
    a=0
    for p in polys(g):
        for r,s in[(p.exterior,1)]+[(i,-1) for i in p.interiors]:
            q=np.array(r.coords);x=np.radians(q[:,0]);y=np.sin(np.radians(q[:,1]));a+=s*abs(np.sum((x[1:]-x[:-1])*(y[1:]+y[:-1]))/2)
    return a*6371.007**2
SH=[];CUR=[];SIZE=0
def pack(g,n=850,cap=1400):
    """an outline as text: step size, then each ring's length and steps"""
    global CUR,SIZE
    d=metres(g)/111195
    if not g.is_valid:g=shapely.make_valid(g)
    for k in range(9):
        t=max(d/n,.00009)*1.6**k;h=g.simplify(t);P=sorted(polys(h),key=lambda p:-p.area)
        if not P:return None
        P=[p for p in P if p.area>max(P[0].area*2e-5,(t*2)**2)] or P[:1]
        if sum(len(p.exterior.coords) for p in P)<cap:break
    u=max(1,round(t/2.2*1e5));o=[];num(u,o);px=py=0
    for p in P:
        for r in[p.exterior]+[i for i in p.interiors if shapely.Polygon(i).area>P[0].area*2e-3]:
            q=[];l=None
            for x,y in list(r.coords)[:-1]:
                v=(round(x*1e5/u),round(y*1e5/u))
                if v!=l:q.append(v);l=v
            if len(q)<3:continue
            num(len(q),o)
            for x,y in q:num(x-px,o);num(y-py,o);px,py=x,y
    s=''.join(o)
    if SIZE+len(s)>330000:SH.append(CUR);CUR=[];SIZE=0
    CUR.append(s);SIZE+=len(s);return [len(SH),len(CUR)-1]
def ctr(g):
    p=max(polys(g),key=lambda p:p.area);c=p.centroid;c=c if p.contains(c) else p.representative_point();x0,y0,x1,y1=g.bounds;return round(c.y,4),round(c.x,4),round((y0+y1)/2,4),round((x0+x1)/2,4)
K=[];kid={}
def kind(s):
    if s not in kid:kid[s]=len(K);K.append(s)
    return kid[s]
sig=lambda a:float(f'{a:.3g}') if a<1000 else round(a,-1) if a<1e4 else float(f'{a:.4g}')
ROWS=[];E={};PL={};ST1={}
def row(name,k,par,g,w,alt='',extra=''):
    z=pack(g)
    if not z:return
    x0,y0,x1,y1=g.bounds
    ROWS.append([name,kind(k),par,round((y0+y1)/2,4),round((x0+x1)/2,4),int(f'{metres(g):.4g}'.split('.')[0]) if metres(g)<1000 else round(metres(g),-2),z[0],z[1],w,int(sig(km2(g))) if km2(g)>=10 else round(km2(g),1),alt,extra]);return len(ROWS)-1
PP=json.load(open('site/data/places.json'));R=PP['rows'];CT={c['c']:c for c in json.load(open('site/data/countries.json'))}
pt=[Point(r[4],r[3]) for r in R];PT=STRtree(pt)
def biggest(g,cc):
    b=None
    for i in PT.query(g,predicate='contains'):
        if R[i][1]==cc and (b is None or R[i][5]>R[b][5]):b=i
    return b
# --- states and provinces
d=json.load(open('ne_10m_admin_1_states_provinces.geojson'));seen=set()
TY={'Metropolitan department':'Department','Commune|Municipality':'Municipality','Unitary Authority':'District','Metropolitan Borough':'District','London Borough':'London borough','Highly Urbanized City':'City','Administrative County':'County','Unitary District':'District','Statistical Region':'Region','Unitary Single-Tier County':'County','Unitary Authority (Wales)':'County','Metropolitan Borough (city)':'City','Unitary Authority (city)':'City','Capital Metropolitan City':'City','Centrally Administered Area':'Region','Unitary Single-Tier City':'City'}
for f in d['features']:
    p=f['properties'];n=p.get('name') or p.get('name_en');cc=p['iso_a2']
    if not n or not f['geometry'] or cc not in CT or p.get('featurecla')!='Admin-1 states provinces' and 'Admin-1' not in p.get('featurecla',''):continue
    ne=re.sub(r'^(Province|Region|Department|Canton|State|Autonomous Community) of (the )?','',p.get('name_en') or '')
    if ne and len(ne)<34 and all('LATIN' in unicodedata.name(ch,'') for ch in ne if ch.isalpha()):n=ne
    n=re.sub(r' (Province|Governorate|Region|Oblast|Prefecture|County|District|Department|Voivodeship|Municipality)$','',n) if cc not in('AU',) else n
    if 'Crimea' in n:n='Crimea'
    if (cc,n) in seen or norm(n)==norm(CT[cc]['n']):continue
    seen.add((cc,n));g=shape(f['geometry']);t=TY.get(p.get('type_en'),p.get('type_en')) or 'Region'
    if '|' in t or len(t)>28:t='Region'
    if t=='Union Territory':t='Union territory'
    ST1[cc,norm(n)]=g;b=biggest(g,cc);sr=p.get('scalerank') or 9
    if cc in('RU','UA') and norm(n) in('crimea','sevastopol','krym'):t='Disputed region';cc='UA'
    row(n,t[0]+t[1:].lower(),cc,g,round(19-sr*1.4,1),'|'.join(dict.fromkeys(x for x in[p.get('name'),p.get('name_en')] if x and norm(x) and norm(x)!=norm(n))),R[b][0] if b is not None else '')
# larger regions, joined from their provinces
RN={'Lombardia':'Lombardy','Piemonte':'Piedmont','Sardegna':'Sardinia','Toscana':'Tuscany',"Valle d'Aosta":'Aosta Valley','Trentino-Alto Adige':'Trentino-South Tyrol','Bretagne':'Brittany','Corse':'Corsica','Normandie':'Normandy','Bourgogne-Franche-Comté':'Burgundy–Franche-Comté',"Provence-Alpes-Côte-d'Azur":'Provence-Alpes-Côte d’Azur','Andalucía':'Andalusia','Cataluña':'Catalonia','País Vasco':'Basque Country','Castilla y León':'Castile and León','Castilla-La Mancha':'Castilla–La Mancha','Canary Is.':'Canary Islands','Islas Baleares':'Balearic Islands','Valenciana':'Valencian Community','Foral de Navarra':'Navarre','Murcia':'Region of Murcia','Flemish':'Flanders','Walloon':'Wallonia'}
for cc,key,k in(('IT','region','Region'),('FR','region','Region'),('ES','region','Autonomous community'),('BE','region','Region'),('GB','geonunit','Country of the UK')):
    G={}
    for f in d['features']:
        p=f['properties']
        if p['iso_a2']==cc and p.get(key) and f['geometry']:G.setdefault(p[key],[]).append(shape(f['geometry']))
    if cc=='GB':G['Greater London']=[shape(f['geometry']) for f in d['features'] if f['properties'].get('region')=='Greater London']
    for n,L in G.items():
        e=RN.get(n,n)
        if (cc,e) in seen or n in('Capital Region','Ceuta','Melilla','Guadeloupe','Martinique','Mayotte','Réunion','Guyane française'):continue
        seen.add((cc,e));g=unary_union([a.buffer(.003) for a in L]).buffer(-.003);b=biggest(g,cc);row(e,k if e!='Greater London' else 'Region',cc,g,17,n if e!=n else '',R[b][0] if b is not None else '')
        if e=='Greater London':ST1['GB','london']=g
print('states',len(ROWS),flush=True)
# --- natural regions, seas and lakes
KN={'Range/mtn':'Mountain range','Pen/cape':'Peninsula','Geoarea':'Natural region','Coast':'Coast','generic':None,'reef':'Reef','river':None}
nat=[]
for fn in('ne_10m_geography_regions_polys','ne_10m_geography_marine_polys','ne_10m_lakes'):
    for f in json.load(open(fn+'.geojson'))['features']:
        p={a.lower():b for a,b in f['properties'].items()};n=(p.get('name') if fn.endswith('lakes') else p.get('name_en')) or p.get('name') or p.get('name_en') or '';fc=p.get('featurecla') or ''
        if not n or not f['geometry'] or 'ragons' in fc or 'ragons' in n or fc in('Continent','Lake Centerline','Dam'):continue
        k='Lake' if fn.endswith('lakes') else KN.get(fc,fc)
        if not k or fn.endswith('lakes') and (p.get('scalerank',9)>7):continue
        if fc in('Reservoir','Alkaline Lake','Playa'):k={'Reservoir':'Reservoir','Alkaline Lake':'Salt lake','Playa':'Salt flat'}[fc]
        n=n.title() if n.isupper() else n
        g=shape(f['geometry']);g=g if g.is_valid else shapely.make_valid(g);nat.append((n,k[0].upper()+k[1:],p.get('region') or '',g,p.get('scalerank',6),p.get('name') or ''))
ENT=json.load(open('site/data/entries.json'));ENT=ENT if isinstance(ENT,list) else ENT['entries'];EN={}
for e in ENT:
    if not e.get('battle') and e.get('on') and e['on'][0]=='earth' and e.get('model','none')=='none':
        for a in[e['name']]+e.get('alias',[]):EN.setdefault(norm(a),e['id'])
byn={}
AT=list(ST1.items());AR=STRtree([g for _,g in AT])
def inn(g):
    C={}
    for i in AR.query(g.buffer(.02),predicate='intersects'):C[AT[i][0][0]]=C.get(AT[i][0][0],0)+AT[i][1].intersection(g.buffer(.02)).area
    return ','.join(sorted(C,key=lambda c:-C[c])[:2])
for x in nat:byn.setdefault((norm(x[0]),x[1]),[]).append(x)
used=set()
for (nn,k),L in sorted(byn.items(),key=lambda q:q[0]):
    L=sorted(L,key=lambda x:-x[3].area);x=L[0]
    if nn in EN and EN[nn] not in E:
        z=pack(x[3]);E[EN[nn]]=[*z,round(metres(x[3]),-3),round((x[3].bounds[1]+x[3].bounds[3])/2,3),round((x[3].bounds[0]+x[3].bounds[2])/2,3)];continue
    for x in L[:3]:
        if (nn,round(x[3].centroid.x),round(x[3].centroid.y)) in used:continue
        used.add((nn,round(x[3].centroid.x),round(x[3].centroid.y)));row(x[0],k,x[2],x[3],round(13-x[4]*1.1,1),x[5] if norm(x[5])!=nn else '',inn(x[3]) if not x[2] else '')
def ocean(i,*names):
    G=[g for n,k,_,g,_,a in nat if a in names];
    if G:
        if i=='pacific-ocean':G=[shapely.affinity.translate(q,360) if q.centroid.x<0 else q for a in G for q in polys(a)]
        g=unary_union([a.buffer(.05) for a in G]);g=unary_union([shapely.Polygon(q.exterior,[h for h in q.interiors if shapely.Polygon(h).area>.5]) for q in polys(g) if q.area>5]);z=pack(g,500);E[i]=[*z,0,0,0]
ocean('pacific-ocean','North Pacific Ocean','South Pacific Ocean');ocean('atlantic-ocean','North Atlantic Ocean','South Atlantic Ocean');ocean('indian-ocean','Indian Ocean')
EUR={'Northern Europe','Western Europe','Southern Europe','Eastern Europe','Southeast Europe','Central Europe','Europe'}
def land(L):
    G=[]
    for g in L:
        for q in polys(g):G.append((shapely.affinity.translate(q,360) if q.centroid.x<-150 else q).buffer(.004))
    return unary_union(G)
ru=land([g for (c,_),g in ST1.items() if c=='RU'])
def big(g,m):P=polys(g);return unary_union([p for p in P if p.area>m])
for e,g in(('c-ru',big(ru,.02)),('europe',big(unary_union([land([g for (c,_),g in ST1.items() if c!='RU' and CT[c]['r'] in EUR and g.centroid.x>-32]),ru.intersection(box(-40,0,60,90))]),.05)),('asia',big(unary_union([land([g for (c,_),g in ST1.items() if c!='RU' and 'Asia' in (CT[c]['r'] or '')]),ru.intersection(box(60,0,200,90))]),.05))):
    E[e]=[*pack(g,900,2600),0,0,0]
print('natural',len(ROWS),'existing',list(E),flush=True)
D46={c:i for i,c in enumerate(A46)}
def unpack(t):
    i=0;o=[]
    while i<len(t):
        v=0;m=1
        while 1:
            d=D46[t[i]];i+=1;v+=d%46*m;m*=46
            if d<46:break
        o.append(-(v+1)//2 if v%2 else v//2)
    return o
WAT={}
def water(ci):
    if ci in WAT:return WAT[ci]
    f='site/data/streets/'+STI[ci][0]+'.json';q=json.load(open(f))['l'][1];g=None
    if q.get('w'):
        a=unpack(q['w']);i=0;x=y=0;R0=[];u=q['q']/111195;c=math.cos(math.radians(q['y']))
        while i<len(a):
            n=a[i];i+=1;r=[]
            for _ in range(n):x+=a[i];y+=a[i+1];i+=2;r.append((q['x']+(x*u-q['h'])/c,q['y']+q['h']-y*u))
            if len(r)>2:R0.append(shapely.Polygon(r))
        P=[]
        for r in sorted((r if r.is_valid else shapely.make_valid(r) for r in R0),key=lambda r:-r.area):
            if any(p.contains(r.representative_point()) for p in P if p.area>r.area) :
                P=[p.difference(r) if p.intersects(r) else p for p in P]
            else:P.append(r)
        P=[z for p in P for z in polys(p) if z.area*111195**2*c>4e5]
        g=unary_union(P) if P else None
        if g is not None:g=g.buffer(-.00012).buffer(.00022)
    WAT[ci]=g;return g
def dry(g,ci):
    w=water(ci)
    if w is None or not g.intersects(w):return g
    try:h=(g if g.is_valid else shapely.make_valid(g)).difference(w)
    except Exception:return g
    P=polys(h)
    if not P or sum(p.area for p in P)<.12*g.area:return g
    m=max(p.area for p in P);h=unary_union([p for p in P if p.area>max(m*.004,2e-7)]);return h.buffer(.0024).buffer(-.0024).union(h).intersection(g)
# --- cities, boroughs and suburbs
ST=json.load(open('site/data/streets/index.json'));SC=[(c[2],c[3],math.cos(math.radians(c[2])),c[1]) for c in ST];top={}
STI=ST
for i,(la,lo,c,n) in enumerate(SC):
    b=max((r for r in R if abs(r[3]-la)<.12 and abs(r[4]-lo)*c<.12),key=lambda r:r[5],default=None);top[i]=(b[5] if b else 0,b[1] if b else '',b)
cand={};sub=[]
for f in sorted(glob.glob('k*.parquet')):
    t=pq.read_table(f)
    for r in t.to_pylist():
        nm=r['names'];ns=[nm['primary']]+[b for a,b in (nm.get('common') or []) if a in('en','es','fr','de','pt','it')]
        en=dict(nm.get('common') or []).get('en');g=None;s=r['subtype'];bb=r['bbox']
        if s in('locality','localadmin','county'):
            keys={norm(x) for x in ns if x};keys|={re.sub(r'^(city of|municipality of|greater|metropolitan city of|ville de) | (city|municipality|county|district|special city|metropolitan city)$','',k) for k in keys}
            for i in PT.query(box(bb['xmin'],bb['ymin'],bb['xmax'],bb['ymax']),predicate='contains'):
                if R[i][5]>=40000 and (norm(R[i][0]) in keys or re.sub(r' city$','',norm(R[i][0])) in keys) and R[i][1]==r['country']:
                    g=g or shapely.from_wkb(r['geometry'])
                    if g.distance(pt[i])<.02:cand.setdefault(int(i),[]).append((s,g,r['id']))
        la=(bb['ymin']+bb['ymax'])/2;lo=(bb['xmin']+bb['xmax'])/2;m=min(range(len(SC)),key=lambda i:abs(SC[i][0]-la)+abs(SC[i][1]-lo)*SC[i][2]);z=SC[m]
        if abs(z[0]-la)<.21 and abs(z[1]-lo)*z[2]<.21 and top[m][1]==r['country']:
            nn=en or nm['primary']
            if nn and all('LATIN' in unicodedata.name(ch,'') for ch in nn if ch.isalpha()) and any(ch.isalpha() for ch in nn) and len(nn)<34:sub.append((nn,nm['primary'],s,m,g or shapely.from_wkb(r['geometry']),r['id']))
print('candidates',len(cand),'suburbs',len(sub),flush=True)
UR=[shape(f['geometry']) for f in json.load(open('urban.geojson'))['features']];UT=STRtree(UR);took=set();nu=0
for i in sorted(range(len(R)),key=lambda i:-R[i][5]):
    pop=R[i][5]
    if pop<40000:break
    best=None
    for s,g,q in cand.get(i,[]):
        a=km2(g);den=pop/max(a,.01)
        if den<45 and a>400 or den>38000 or metres(g)>260000:continue
        v=({'locality':0,'localadmin':1,'county':2}[s],abs(math.log(den/2500)))
        if best is None or v<best[0]:best=(v,g,q)
    if best:g=best[1];took.add(best[2]);u=0
    else:
        g=ST1.get((R[i][1],norm(R[i][0])));u=0
        if g is not None:
            g=unary_union([p for p in polys(g) if p.distance(pt[i])<.6] or [g])
            if not(500<pop/km2(g)<38000):g=None
        if g is None:
            j=[k for k in UT.query(pt[i],predicate='within')] or [k for k in UT.query(pt[i].buffer(.02),predicate='intersects')]
            if not j or pop<150000:continue
            g=max((UR[k] for k in j),key=lambda g:g.area);u=1;nu+=1
            if not(700<pop/km2(g)<30000) or km2(g)>5000:continue
    ci=min(range(len(SC)),key=lambda k:abs(SC[k][0]-R[i][3])+abs(SC[k][1]-R[i][4])*SC[k][2])
    if abs(SC[ci][0]-R[i][3])<.2 and abs(SC[ci][1]-R[i][4])*SC[ci][2]<.2 and not u:g=dry(g,ci)
    z=pack(g,650,700)
    if z:x0,y0,x1,y1=g.bounds;PL[i]=[*z,round(metres(g),-2),round((y0+y1)/2,4),round((x0+x1)/2,4),int(max(1,sig(km2(g)))),u]
print('cities',len(PL),'as built-up area',nu,flush=True)
dn=set();cnt={}
order={'county':0,'localadmin':1,'locality':2,'macrohood':3,'neighborhood':4}
for nn,pr,s,m,g,q in sorted(sub,key=lambda x:(x[3],order[x[2]]>3,(x[4].centroid.x-SC[x[3]][1])**2*SC[x[3]][2]**2+(x[4].centroid.y-SC[x[3]][0])**2)):
    a=km2(g);city=SC[m];pop,cc,b=top[m]
    if q in took or a<.08 or a>4000 or norm(nn)==norm(city[3]) or (m,norm(nn)) in dn or (cc,norm(nn)) in ST1 and ST1[cc,norm(nn)].intersects(g):continue
    if s=='neighborhood' and (a<.4 or cnt.get(m,0)>=110):continue
    if s in('locality','county','localadmin') and any(R[i][0]==nn and i in PL for i in PT.query(g,predicate='contains')):continue
    if s!='neighborhood' and cnt.get(m,0)>=230:continue
    g=dry(g,m);a=km2(g)
    dn.add((m,norm(nn)));cnt[m]=cnt.get(m,0)+1
    row(nn,'Part of' if s!='county' else 'District of',f'{cc}|{city[3]}',g,round(math.log10(max(pop,1e4))*4.2-10-{'county':7,'localadmin':8,'locality':9,'macrohood':9,'neighborhood':13}[s],1),pr if norm(pr) and norm(pr)!=norm(nn) else '')
SH.append(CUR)
for i,s in enumerate(SH):json.dump(s,open(O+f'{i}.json','w'),separators=(',',':'))
json.dump({'k':K,'r':ROWS,'p':PL,'e':E},open(O+'index.json','w'),separators=(',',':'),ensure_ascii=False)
print('total',len(ROWS),'shards',len(SH),'index',os.path.getsize(O+'index.json')//1024,'KB',flush=True)
