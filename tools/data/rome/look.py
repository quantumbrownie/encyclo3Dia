import json,glob,numpy as np,cv2
from shapely.geometry import shape
from shapely.ops import unary_union
X0,Y1,S=-12,58,10 # 0.1 deg
W,H=640,400
def ras(geoms,scale=1):
    m=np.zeros((H*scale,W*scale),np.uint8)
    for g in geoms:
        if g is None or g.is_empty: continue
        for p in (g.geoms if hasattr(g,'geoms') else [g]):
            if p.geom_type!='Polygon':continue
            t=np.zeros_like(m)
            f=lambda r:np.round([[(x-X0)*S*scale,(Y1-y)*S*scale] for x,y,*_ in r.coords]).astype(np.int32)
            cv2.fillPoly(t,[f(p.exterior)],255)
            for h in p.interiors: cv2.fillPoly(t,[f(h)],0)
            m|=t
    return m
def load(f): return [(x['properties'],shape(x['geometry']) if x['geometry'] else None) for x in json.load(open(f))['features']]
if __name__=='__main__':
    land=ras([g for _,g in load('rx/data/10m_land.geojson')])
    tiles=[]
    ex={p['year_string']:g for p,g in load('rx/data/CombinedExtentLayers_v6.geojson')}
    for k in ['500 B.C.','338 B.C.','290 B.C.','264 B.C.','218 B.C.','133 B.C.','60 B.C.','A.D. 16','A.D. 47','A.D. 84','A.D. 117']:
        tiles.append((k,[ras([ex[k]])]))
    tiles.append(('awmc200',[ras([g for _,g in load('awmc/Cultural-Data/political_shading/roman_empire_ce_200_extent/roman_empire_ce_200_extent.geojson')])]))
    for y in ['300','400','500','600','700','800','900','1000','1100','1200','1279','1300','1400']:
        F=load(f'w{y}.json');a=[g for p,g in F if (p['NAME'] or '') in('Roman Empire','Eastern Roman Empire','Byzantine Empire')];b=[g for p,g in F if (p['NAME'] or '')=='Western Roman Empire']
        tiles.append((y,[ras(a),ras(b)]))
        print(y,sorted({p['NAME'] for p,g in F if p['NAME'] and g is not None and g.intersects(shape({'type':'Point','coordinates':[29.0,41.05]}).buffer(1))}))
    cells=[]
    for n,ms in tiles:
        im=np.full((H,W,3),(90,60,40),np.uint8);im[land>0]=(170,180,180)
        for m,c in zip(ms,[(60,60,220),(200,80,160)]): im[m>0]=c
        cv2.putText(im,n,(10,30),0,1,(255,255,255),2);cells.append(cv2.resize(im,(480,300),interpolation=cv2.INTER_AREA))
    while len(cells)%4: cells.append(cells[-1]*0)
    cv2.imwrite('look.png',np.vstack([np.hstack(cells[i:i+4]) for i in range(0,len(cells),4)]))
    for n,f in [('p200','awmc/Cultural-Data/political_shading/roman_empire_ce_200_provinces/roman_empire_ce_200_provinces.geojson'),('pdio',glob.glob('awmc/Cultural-Data/political_shading/roman_empire_provinces post*/*json')[0])]:
        F=load(f);im=np.full((H*3,W*3,3),(90,60,40),np.uint8);rng=np.random.default_rng(3);print(F[0][0])
        for i,(p,g) in enumerate(F): im[ras([g],3)>0]=rng.integers(120,240,3)
        for i,(p,g) in enumerate(F):
            c=g.representative_point();
            if g.area>.15: cv2.putText(im,str(i),(int((c.x-X0)*S*3)-10,int((Y1-c.y)*S*3)+6),0,.6,(0,0,0),2)
        cv2.imwrite(n+'.png',im)
