import numpy as np,cv2,json,glob
from look import *
from scipy import ndimage as nd
SC=2;HH,WW=H*SC,W*SC
lat=(Y1-(np.arange(HH)+.5)/20)[:,None]*np.ones((1,WW));lon=(X0+(np.arange(WW)+.5)/20)[None,:]*np.ones((HH,1))
land=ras([g for _,g in load('rx/data/10m_land.geojson')],SC)>0
_r=np.random.default_rng(11)
def wob(sig,a): z=nd.gaussian_filter(_r.standard_normal((HH,WW)),sig);return z/z.std()*a
lat0,lon0=lat,lon;lat=lat+wob(14,.16)+wob(4,.05);lon=lon+wob(14,.2)+wob(4,.06)
def fill(l,mx=9):
    d,(i,j)=nd.distance_transform_edt(l==0,return_indices=True);o=l[i,j].copy();o[d>mx]=0;return o
# drop slivers so gaps are filled from real provinces
def clean(l):
    c=np.bincount(l.ravel());l=l.copy();return fill(l,9)
Pn=clean(np.load('p200.npy'));Dn=clean(np.load('pdio.npy'))
def px(a,b):return int((Y1-a)*20),int((b-X0)*20)
def lab_(L,pts):
    m=np.zeros(L.shape,bool)
    for a,b in pts:
        v=L[px(a,b)];assert v,('no province at',a,b);m|=L==v
    return m
P=lambda *p:lab_(Pn,p)
D=lambda *p:lab_(Dn,p)
def box(a0,a1,b0,b1):return(lat>=a0)&(lat<=a1)&(lon>=b0)&(lon<=b1)
def near(a,b,km):return ((lat-a)**2+((lon-b)*np.cos(np.radians(a)))**2)**.5*111<km
def poly(*p):
    m=np.zeros((HH,WW),np.uint8);cv2.fillPoly(m,[np.array([[(b-X0)*20,(Y1-a)*20] for a,b in p]).astype(np.int32)],1);return m>0
ext={p['year_string']:ras([g],SC)>0 for p,g in load('rx/data/CombinedExtentLayers_v6.geojson')}
e200=ras([g for _,g in load('awmc/Cultural-Data/political_shading/roman_empire_ce_200_extent/roman_empire_ce_200_extent.geojson')],SC)>0
grow=lambda m,n:nd.distance_transform_edt(~m)<=n
core=grow(e200,3)
EV=[] # mask, y0, y1, seed, owner
def ev(m,y0,y1=None,seed=None,own=1):
    y1=y0 if y1 is None else y1
    if seed is None: yy=np.full((HH,WW),(y0+y1)/2)
    else:
        d=np.hypot(lat-seed[0],(lon-seed[1])*np.cos(np.radians(seed[0])))
        dm=d[m];lo,hi=dm.min(),dm.max();yy=y0+(y1-y0)*(d-lo)/max(hi-lo,1e-6)
    EV.append((m.copy(),yy,own))
italy=P((44.8,10),(44.6,7.9),(43,11.5),(43.4,12.8),(43.2,13.4),(42.2,13.4),(41,16.4),(40.3,15.8),(41.5,13.5),(45.8,12.5))&(lat<46.9)
S=[('500 B.C.',-500),('338 B.C.',-338),('298 B.C.',-298),('290 B.C.',-290),('272 B.C.',-272),('264 B.C.',-264),('218 B.C.',-218)]
# Italy grows between the dated surveys
have=grow(ext['500 B.C.'],3);ev(have&italy,-509);prev=-500
left=italy&core&~have
for k,y in S[1:]:
    new=grow(ext[k],3)&left
    if new.any():
        d0=nd.distance_transform_edt(~have);d1=nd.distance_transform_edt(have|new);f=d0/(d0+d1+1e-6)
        EV.append((new.copy(),prev+(y-prev)*(.35+.65*f),1))
    have|=new;left&=~new;prev=y
alps=left&(lat>44);ev(left&~alps,-268);ev(alps,-25,-14,(45,9))
ev(P((37.5,14.2)),-241);ev(P((42.1,9.1),(40,9)),-238)
sp=P((41,-3),(39.5,-7),(37.8,-5))&core
c133=sp&grow(ext['133 B.C.'],3);c60=sp&~c133&grow(ext['60 B.C.'],3)
ev(c133&(lat>43.2)==1 if False else c133,-209,-135,(38.5,-.5));ev(c60,-133,-61,(40,-2));ev(sp&~c133&~c60,-29,-19,(41.5,-3))
ev(box(38,40.3,1,4.6)&core,-123)
ev(P((41,22),(38.5,22.5),(39.5,20.5)),-148,-146,(41,22))
ev(P((38.5,28))&box(35.5,40.6,25,29.9),-133,-129,(39.1,27.2))
ev(P((36,9.7))&core&box(33.5,38,7,11.6),-146);ev(P((36,7.2))&core&(lon>5),-46)
ev(P((44,4.5)),-125,-118,(43.3,5.4))
ev(P((47,2),(48.5,1),(50,4),(51.4,4.6),(44.5,0.3),(47.5,4))&core&(lon<8.3),-58,-51,(46.2,6))
ev(P((48,8))&core&(lon<8.3)&(lat<50.4),-58,-50,(46.5,6.2))
ev(P((49.2,9.4))&core&(lon>=8.3),74,90,(48.4,8))
dal=P((44,17.5));coast=dal&grow(ext['133 B.C.'],4);ev(coast,-168);ev(dal&~coast,-35,-9,(43.7,16))
ev(P((47.8,14)),-15);ev(P((48.2,11.2),(46.8,10))&core&~italy,-15)
ev(P((46.7,17.5),(46.6,19)),-13,-9,(45.8,15.5))
ev(P((43,21.5)),-29);ev(P((43.6,25))&core&(lat<45.6)&(lon>22),-28,6,(43.5,22.5))
ev(P((42,25.5))&box(40,43.2,22.5,29.5)&(lon<29.2),46)
dac=P((45.8,24));ev(dac&(lat>43.8),101,106,(44.7,22))
ev(P((40.9,31))&(lat>39.8)&(lon>29.2),-74,-63,(40.7,30));ev(P((36.8,31)),-101,-74,(36.9,30.7))
ev(P((36.6,29.6))&box(35.8,37.2,28.8,30.6),43)
gc=P((39.3,34))&core;ev(gc&(lon<34.7),-25);ev(gc&(lon>=34.7)&(lat<40.6),17);ev(gc&(lon>=34.7)&(lat>=40.6),-63,64,(40.7,36))
ev(P((36.8,35)),-67);ev(P((35,37))&core&~P((36.8,35)),-64);ev(P((34,36.4))&core,-64)
ev(P((33.6,39.5))&core,-64,17,(34.5,37))
ev(P((35.2,33.2)),-58);ev(P((35.2,24.9)),-67);ev(P((32,35.1)),6);ev(P((30.5,35.5)),106)
ev(P((31,22))&core&box(28,33.5,18.5,25.2),-74,-67,(32.8,21.9));ev(P((32,13.5))&core&(lon<18.5)&(lon>8),-46,-20,(32.9,13.2))
ev(P((28.5,30.8))&core&(lon>25.1),-30)
ev(P((35,2),(34,-5),(31.8,-8))&core&(lon<=5),40,44,(36.5,2))
ev(P((53,-1.5))&core,43,78,(51.2,1.1))
sco=land&poly((55,-3.2),(54.9,-5.2),(55.9,-4.9),(56.05,-3.2),(55.9,-2),(55.7,-1.6),(55,-1.4))
ev(sco,79,82,(54.9,-2.5));ev(sco,100,None,None,0);ev(sco,142);ev(sco,162,None,None,0)
hl=land&poly((56,-4.9),(56.05,-3.2),(56.5,-2.6),(57.7,-2),(57.6,-3.8),(56.6,-4.3));ev(hl,83);ev(hl,87,None,None,0)
ger=land&poly((52,5.5),(53.4,6),(53.9,9),(53.5,10),(52.2,11.6),(51.2,11.8),(50.6,10),(50,8.2),(51,6.9))&~core;ev(ger,-12,-7,(51.6,6.5));ev(ger,9,None,None,0)
alln=np.zeros((HH,WW),bool)
for m,_,_ in EV: alln|=m
mes=core&land&~alln&box(34.5,38.7,37.6,43.5);ev(mes,115);ev(mes,118,None,None,0);ev(mes,195,198,(37,38.5))
ex=grow(ext['A.D. 117'],2)&land&box(29.9,42,38,48.6)&~core;ev(ex,114,117,(39.8,39.5));ev(ex,118,None,None,0)
ev(mes&(lon>40.9),363,None,None,0)
# losses before the split
ev(dac&(lat>44.2),271,275,(47,24.5),0);ev(P((49.2,9.4))&core&(lon>=8.3)&(lat>47.75),233,260,(50,9.5),0)
alln=np.zeros((HH,WW),bool)
for m,_,_ in EV: alln|=m
missing=land&e200&~alln
ev(missing&box(45,47.2,6,8.5),-14);alln|=missing&box(45,47.2,6,8.5)
val=land&~alln&box(43.5,47.2,6,9);ev(val,-14);alln|=val
MISS=land&e200&~alln;NEAR=nd.distance_transform_edt(~(alln&land),return_distances=False,return_indices=True)
from late import later
later(globals())
# islands and slivers copy their nearest neighbour; then a few cells past the coast
SRC=np.stack(np.meshgrid(np.arange(HH),np.arange(WW),indexing='ij'))
cov=np.zeros((HH,WW),bool)
for m,_,_ in EV: cov|=m
cov&=land
d,idx=nd.distance_transform_edt(~cov,return_indices=True);use=(d<=6)&(~land|MISS)
SRC=np.where(use,idx,SRC)
K=16;T=np.full((HH,WW,K),9999.);O=np.zeros((HH,WW,K),np.uint8);n=np.zeros((HH,WW),int)
for m,yy,o in EV:
    m=m&(n<K);i,j=np.where(m);k=n[i,j];T[i,j,k]=yy[i,j];O[i,j,k]=o;n[i,j]+=1
o=np.argsort(T,axis=2,kind='stable');T=np.take_along_axis(T,o,2);O=np.take_along_axis(O,o,2)
T=T[SRC[0],SRC[1]];O=O[SRC[0],SRC[1]]
bad=(~cov)&~use;T[bad]=9999
def at(y):
    r=np.zeros((HH,WW),np.uint8)
    for k in range(K): r=np.where(T[...,k]<=y,O[...,k],r)
    return r
if __name__=='__main__':
    print('most changes in a cell',n.max())
    np.savez_compressed('hist.npz',T=T[::2,::2].astype(np.int16),O=O[::2,::2])
    cells=[]
    for y in [-260,-200,-130,-60,-20,20,60,117,160,260,390,425,460,475,500,565,600,625,650,720,850,1000,1070,1085,1150,1210,1270,1340,1400,1452]:
        im=np.full((HH,WW,3),(90,60,40),np.uint8);im[land]=(170,180,180);r=at(y)*land;im[r==1]=(60,60,220);im[r==2]=(200,80,160)
        im=cv2.resize(im,(480,300),interpolation=cv2.INTER_AREA);cv2.putText(im,str(y),(8,24),0,.8,(255,255,255),2);cells.append(im)
    cv2.imwrite('hist.png',np.vstack([np.hstack(cells[i:i+5]) for i in range(0,30,5)])[:, :])

    # pack: one layer per change, owner and year in the red, green and blue of a tall picture
    t=np.round(T[::2,::2]).astype(int);w=O[::2,::2];h2,w2=t.shape[:2];rt=np.full((h2,w2,16),2047);ro=np.zeros((h2,w2,16),int);cnt=np.zeros((h2,w2),int);last=np.zeros((h2,w2),int)
    for k in range(K):
        ch=(t[...,k]<9000)&(w[...,k]!=last)
        # a change in the same year replaces the earlier one
        i,j=np.where(ch);c=cnt[i,j];rt[i,j,c]=t[i,j,k]+600;ro[i,j,c]=w[i,j,k];cnt[i,j]+=1;last=np.where(ch,w[...,k],last)
    N=cnt.max();print('layers',N)
    img=np.zeros((h2*N,w2,3),np.uint8)
    for k in range(N): img[k*h2:(k+1)*h2,:,2]=ro[...,k]*16+(rt[...,k]>>8);img[k*h2:(k+1)*h2,:,1]=rt[...,k]&255
    cv2.imwrite('site/img/earth/rome.png',img,[cv2.IMWRITE_PNG_COMPRESSION,9]);import os;print(img.shape,os.path.getsize('site/img/earth/rome.png'))
