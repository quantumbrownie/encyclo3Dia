import glob,json,numpy as np,cv2,sys
from look import *
SC=2
land=ras([g for _,g in load('rx/data/10m_land.geojson')],SC)
ext=ras([g for _,g in load('awmc/Cultural-Data/political_shading/roman_empire_ce_200_extent/roman_empire_ce_200_extent.geojson')],SC)
allp=[g for p,g in load('rx/data/CombinedExtentLayers_v6.geojson') if p['year_string']=='All Periods']
ext2=ras(allp,SC)
def cut(f,E):
    bar=np.zeros_like(land)
    for _,g in load(f):
        if g is None or g.is_empty: continue
        for l in (g.geoms if hasattr(g,'geoms') else [g]):
            pts=np.round([[(x-X0)*S*SC*16,(Y1-y)*S*SC*16] for x,y,*_ in l.coords]).astype(np.int32)
            if len(pts)>1: cv2.polylines(bar,[pts],False,255,1,cv2.LINE_8,4)
    m=((E>0)&(bar==0)).astype(np.uint8)
    n,lb,st,ce=cv2.connectedComponentsWithStats(m,connectivity=4)
    return bar,lb,st,ce
import glob
for nm,f,E in [('p200','awmc/Cultural-Data/political_shading/roman_empire_ce_200_provinces/roman_empire_ce_200_provinces.geojson',ext|ext2),('pdio',glob.glob('awmc/Cultural-Data/political_shading/roman_empire_provinces post*/*json')[0],ext|ext2)]:
    bar,lb,st,ce=cut(f,E);np.save(nm+'.npy',lb)
    im=np.full(lb.shape+(3,),(90,60,40),np.uint8);im[land>0]=(120,130,130);rng=np.random.default_rng(5)
    col=rng.integers(120,245,(lb.max()+1,3)).astype(np.uint8);im[lb>0]=col[lb[lb>0]]
    im=cv2.resize(im,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_NEAREST)
    k=0
    for i in range(1,len(st)):
        if st[i,4]>60:
            ys,xs=np.where(lb==i);d=cv2.distanceTransform((lb==i).astype(np.uint8),cv2.DIST_L2,3);y,x=np.unravel_index(d.argmax(),d.shape);k+=1
            cv2.putText(im,str(i),(int(x*1.5)-12,int(y*1.5)+6),0,.5,(0,0,0),1,cv2.LINE_AA)
    print(nm,k,len(st));cv2.imwrite(nm+'.png',im)
