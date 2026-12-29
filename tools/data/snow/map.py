"""Run from the project folder: python3 tools/data/snow/map.py <Snow-cholera-map-1.jpg>   (needs numpy, opencv-python-headless and pillow)
John Snow's cholera map of 1854 for the Statistics page. The picture is the 1920-pixel version of
https://commons.wikimedia.org/wiki/File:Snow-cholera-map-1.jpg (public domain).
Writes site/img/statistics/snow-map.webp, the part round the pump in Broad Street, and prints the deaths found on it as [x, y, how many],
in thousandths of the picture's width from its top left corner. They go in `cholera` in site/statistics.js.
Add -v to write a picture that marks what was counted to work/snow-check.png.
Each death is a short black bar on the map. The script finds the black patches too thick to be lines or letters, and divides the area of each by the area of one bar."""
import os,sys,json,numpy as np,cv2
from PIL import Image
LONG,WIDE=34,4               # the smallest bar to look for, on the enlarged picture
PUMPS=[(646,455),(659,699),(1078,823),(1512,1112),(1175,1250),(848,1302)]
X,Y,R=1078,823,560                      # the pump, and half the width of the part shown, in pixels
K=3                                     # work on the picture three times as large
BAR=float(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2]!='-v' else 400
a=np.array(Image.open(sys.argv[1]).convert('L'));c=cv2.resize(a[Y-R:Y+R,X-R:X+R],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC);ink=(c<128).astype(np.uint8);thick=np.zeros_like(ink)
# keep only what a short thick bar fits into, turned any way
for d in range(0,180,6):
    e=np.zeros((41,41),np.uint8);cv2.fillPoly(e,[cv2.boxPoints(((20,20),(LONG,WIDE),d)).round().astype(np.int32)],1);thick|=cv2.morphologyEx(ink,cv2.MORPH_OPEN,e)
for x,y in PUMPS:cv2.circle(thick,(int((x-X+R)*K),int((y-Y+R)*K)),20,0,-1)
# bars of one stack lie a pixel or two apart: join them, then measure the ink inside
join=cv2.dilate(thick,np.ones((5,5),np.uint8));n,lab,st,ce=cv2.connectedComponentsWithStats(join);out=[]
for i in range(1,n):
    m=(lab==i)&(thick>0);area=int(m.sum());ys,xs=np.nonzero(m)
    if area<BAR*.4:continue
    x,y=xs.mean()/(2*R*K)*1000,ys.mean()/(2*R*K)*1000
    # the dashes of the dividing lines at the top and on the right aren't deaths
    if y<56 and x<360 or abs((x-857)*367-y*143)/394<13:continue
    if area>12*BAR:                     # several houses side by side
        q=np.float32(np.stack([xs,ys],1));k=round(area/BAR/8);cv2.setRNGSeed(1);_,w,_=cv2.kmeans(q,k,None,(3,50,.5),5,cv2.KMEANS_PP_CENTERS)
        for j in range(k):
            z=q[w[:,0]==j].mean(0)/(2*R*K)*1000;out.append([round(float(z[0])),round(float(z[1])),max(1,round((w==j).sum()/BAR)),int((w==j).sum())])
        continue
    out.append([round(xs.mean()/(2*R*K)*1000),round(ys.mean()/(2*R*K)*1000),max(1,round(area/BAR)),area])
if '-v' in sys.argv:
    v=cv2.cvtColor(c,cv2.COLOR_GRAY2BGR);v[thick>0]=(0,0,255)
    for x,y,k,_ in out:cv2.putText(v,str(k),(int(x*2*R*K/1000)+20,int(y*2*R*K/1000)),0,1.2,(255,0,0),3)
    os.makedirs('work',exist_ok=True);cv2.imwrite('work/snow-check.png',v)
print(len(out),'stacks,',sum(o[2] for o in out),'deaths; areas',sorted(o[3] for o in out)[:60]);print(json.dumps([o[:3] for o in out],separators=(',',':')))
os.makedirs('site/img/statistics',exist_ok=True)
Image.fromarray(a[Y-R:Y+R,X-R:X+R]).resize((1024,1024),Image.LANCZOS).save('site/img/statistics/snow-map.webp',quality=45,method=6)
