# Turns the downloads from get.py into site/data/countries/<page>.json. The format is described at the top of site/country.js.
import base64,io,json,math,os,sqlite3,sys
import cv2,h3,numpy as np,shapely
from PIL import Image
from shapely.geometry import shape,box
from get import tiles,zoom,G
from places import PLACES
GRID,PIC=340,1100;GAIN=1.7;R=6371.0088
here=os.path.dirname(os.path.abspath(__file__));site=os.path.join(here,'..','..','..','site')
N=json.load(open('work/countries.geojson'))['features']
code=lambda f:f['properties']['ISO_A2_EH']

def pack(V):
    o=bytearray()
    for v in V:
        v=int(v);v=v*2 if v>=0 else -v*2-1
        while v>127:o.append(v&127|128);v>>=7
        o.append(v)
    return base64.b64encode(bytes(o)).decode()

def heights(id,X,Y):
    T=tiles(PLACES[id]);z=T[0][0];I=[t[1] for t in T];J=[t[2] for t in T];i0,j0=min(I),min(J);A=np.zeros(((max(J)-j0+1)*256,(max(I)-i0+1)*256),np.float32)
    for q in T:
        a=np.array(Image.open('work/tiles/%d-%d-%d.png'%q).convert('RGB')).astype(np.float32);y,x=(q[2]-j0)*256,(q[1]-i0)*256;A[y:y+256,x:x+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    k=256*2**z;x=(X+180)/360*k-i0*256;y=(1-np.arcsinh(np.tan(np.radians(Y)))/math.pi)/2*k-j0*256
    s=max(1.,(x[-1]-x[0])/len(x));A=cv2.GaussianBlur(np.maximum(A,-430),(0,0),.42*s) if s>1.2 else np.maximum(A,-430)
    return cv2.remap(A,*np.meshgrid((x-.5).astype(np.float32),(y-.5).astype(np.float32)),cv2.INTER_LINEAR)

def picture(p,area,w,h):
    W,S,E,T=p['box'];lo0,lo1,la0,la1=math.floor(W),math.ceil(E),math.floor(S),math.ceil(T);A=np.zeros(((la1-la0)*G,(lo1-lo0)*G,4),np.float32)
    for la in range(la0,la1):
        for lo in range(lo0,lo1):
            f='work/colour/%s%02d%s%03d.npy'%('N' if la>=0 else 'S',abs(la),'E' if lo>=0 else 'W',abs(lo))
            if os.path.exists(f):a=np.load(f);y,x=(la1-1-la)*G,(lo-lo0)*G;A[y:y+G,x:x+G]=a[:G,:G]
    rgb=A[...,:3]/1e4;ground=np.zeros(A.shape[:2],np.uint8)   # past the coast the colour of the land carries on, so no sea shows at the edges
    cv2.fillPoly(ground,[np.round((np.array(r.coords)-[lo0,la1])*[G,-G]-.5).astype(np.int32) for g in shapely.get_parts(area) for r in [g.exterior]],1);has=((A[...,3]>.5)&(ground>0)).astype(np.float32)
    # the same treatment as the globe, in ../land-colour/make.py, so that both have the same colours
    r,g,b=rgb[...,0],rgb[...,1],rgb[...,2];leaf=np.clip((g/np.maximum(r,1e-4)-1)/.12,0,1)*np.clip((.14-b)/.04,0,1);haze=np.clip((b-.9*r)/.37,0,.06)*leaf
    rgb=np.maximum(rgb-haze[...,None]*np.array([.7,.85,1],np.float32),.004)*GAIN
    fill=cv2.GaussianBlur(rgb*has[...,None],(0,0),6)/np.maximum(cv2.GaussianBlur(has,(0,0),6),1e-3)[...,None];F=np.where(has[...,None]>0,rgb,fill)
    X=((W+(np.arange(w)+.5)/w*(E-W)-lo0)*G-.5).astype(np.float32);Y=((la1-(T-(np.arange(h)+.5)/h*(T-S)))*G-.5).astype(np.float32)
    s=max((X[1]-X[0]),(Y[1]-Y[0]));F=cv2.GaussianBlur(F,(0,0),.42*float(s)) if s>1.2 else F
    F=cv2.remap(F,*np.meshgrid(X,Y),cv2.INTER_LINEAR);F=np.where(F<.7,F,.7+.3*(1-np.exp(-(F-.7)/.3)));S_=np.where(F<=.0031308,12.92*F,1.055*np.power(np.maximum(F,1e-6),1/2.4)-.055)
    b=io.BytesIO();Image.fromarray((np.clip(S_,0,1)*255+.5).astype(np.uint8)).save(b,'WEBP',quality=80,method=6);return base64.b64encode(b.getvalue()).decode()

def people(p,area):   # counted in 3 km hexagons first, so that coasts and borders are followed closely
    W,S,E,T=p['box'];c=sqlite3.connect('work/r6.gpkg');f=lambda lo,la:(lo*111319.4908,math.log(math.tan(math.pi/4+math.radians(la)/2))*6378137)
    a,b=f(W,S),f(E,T);rows=c.execute('select h3,population from population where fid in (select id from rtree_population_geom where maxx>=? and minx<=? and maxy>=? and miny<=?)',(a[0],b[0],a[1],b[1])).fetchall()
    at=np.array([h3.cell_to_latlng(k) for k,_ in rows]);pts=shapely.points(at[:,1],at[:,0]);shapely.prepare(area);inn=shapely.contains(area,pts)
    edge=area.buffer(.05);shapely.prepare(edge);rest=shapely.union_all([shape(q['geometry']).buffer(0).intersection(box(W-1,S-1,E+1,T+1)) for q in N if code(q)!=p['code']]);shapely.prepare(rest)
    inn|=shapely.contains(edge,pts)&~shapely.contains(rest,pts);C={}
    for i in np.flatnonzero(inn):C.setdefault(h3.cell_to_parent(rows[i][0],p['cells']),[]).append((at[i][0],at[i][1],rows[i][1]))
    L=[(np.mean([q[1] for q in v]),np.mean([q[0] for q in v]),sum(q[2] for q in v)) for v in C.values()]
    return sorted((round(x*100),round(y*100),round(n)) for x,y,n in L if n>=100),sum(q[2] for q in L)

for id,p in PLACES.items():
    if sys.argv[1:] and id not in sys.argv[1:]:continue
    W,S,E,T=p['box'];area=shapely.union_all([shape(f['geometry']).buffer(0).intersection(box(*p['box'])) for f in N if code(f)==p['code']])
    big=max(p['box'][2]-p['box'][0],p['box'][3]-p['box'][1]);all_=area;area=shapely.union_all([g for g in shapely.get_parts(area) if g.area>(big/GRID)**2*3]);W,S,E,T=area.bounds;m=.012*max(E-W,T-S);p=dict(p,box=(W-m,S-m,E+m,T+m));W,S,E,T=p['box'];kx=(E-W)*math.cos(math.radians((S+T)/2));ky=T-S;big=max(kx,ky)
    w,h=round(GRID*kx/big),round(GRID*ky/big);X=W+(np.arange(w)+.5)/w*(E-W);Y=T-(np.arange(h)+.5)/h*(T-S);Z=heights(id,X,Y)
    gx,gy=np.meshgrid(X,Y);keep=shapely.contains_xy(area.buffer(2.5*(T-S)/h),gx,gy);Z=np.where(shapely.contains_xy(area,gx,gy),np.maximum(Z,-150),np.maximum(Z,0));q=5;Z=np.where(keep,np.round(Z/q),0).astype(int)
    rings=[r for g in shapely.get_parts(area) if g.area>(big/GRID)**2*3 for s in [g.simplify(big/GRID*.35)] for r in [s.exterior,*[i for i in s.interiors if shapely.Polygon(i).area>(big/GRID)**2*4]]]
    e=[]
    for r in rings:
        a=np.round(np.array(r.coords)[:-1]*1000).astype(int);e+=[len(a),*np.diff(a,axis=0,prepend=[[0,0]]).ravel()]
    P,total=people(p,all_);P=np.array(P);D=np.diff(P[:,:2],axis=0,prepend=[[0,0]])
    d=dict(box=[round(v,4) for v in p['box']],w=w,h=h,q=q,z=pack(np.diff(Z.ravel(),prepend=0)),edge=pack(e),rings=len(rings),edges=len(e),cell=[0,0,0,0,1770,253][p['cells']],n=len(P),p=pack(np.column_stack([D,P[:,2]]).ravel()),map=picture(p,area,round(PIC*kx/big),round(PIC*ky/big)))
    os.makedirs(site+'/data/countries',exist_ok=True);f=f'{site}/data/countries/{id}.json';json.dump(d,open(f,'w'),separators=(',',':'))
    print(id,'zoom',zoom(PLACES[id]),(w,h),'top',Z.max()*q,'m, low',Z.min()*q,'m,',len(P),'cells,',f'{total/1e6:.1f} million people, most in one {P[:,2].max():,},',len(rings),'rings,',os.path.getsize(f)//1000,'kB; middle',round((S+T)/2,2),round((W+E)/2,2),'across',round(big*111.2),'km')
