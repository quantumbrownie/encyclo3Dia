import json,numpy as np,collections,re
from shapely.geometry import LineString
from shapely.ops import linemerge
d=json.load(open('roads.geojson'))['features']
print(len(d),collections.Counter((f['properties']['Type'],f['properties']['Segment_s']) for f in d).most_common(12))
print(collections.Counter(round(f['properties']['Lower_Date'] or 0,-2) for f in d).most_common(12))
km=collections.Counter()
for f in d: km[f['properties']['Type']]+=f['properties']['Shape_Leng']/1e3
print(km)
a=6378137.;e=0.0818191908426
def inv(x,y):
    lo=np.degrees(x/a);t=np.exp(-y/a);p=np.pi/2-2*np.arctan(t)
    for _ in range(6): p=np.pi/2-2*np.arctan(t*((1-e*np.sin(p))/(1+e*np.sin(p)))**(e/2))
    return lo,np.degrees(p)
out=[];n=0
for kind in ('Main Road','Secondary Road'):
    L=[]
    for f in d:
        if (f['properties']['Type'] or '')!=kind: continue
        g=f['geometry']
        if not g: continue
        for c in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
            c=np.array([q[:2] for q in c]);lo,la=inv(c[:,0],c[:,1]);L.append(LineString(np.c_[lo,la]))
    m=linemerge(L);m=list(m.geoms) if hasattr(m,'geoms') else [m]
    tol=.02 if kind=='Main Road' else .035;R=[]
    for l in m:
        s=l.simplify(tol)
        if kind!='Main Road' and s.length<.12: continue
        q=np.round(np.array(s.coords)*100).astype(int);dq=np.r_[q[:1],np.diff(q,axis=0)];R.append(dq.ravel().tolist())
    out.append(R);print(kind,len(R),sum(len(r)//2 for r in R))
json.dump(out,open('roads_s.json','w'),separators=(',',':'));import os;print(os.path.getsize('roads_s.json'))
