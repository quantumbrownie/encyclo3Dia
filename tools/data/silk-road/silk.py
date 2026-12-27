import json,numpy as np,cv2,sys,os
from scipy import ndimage as nd
from shapely.geometry import shape
X0,Y1,S=-12,60,4;W,H=648,288;SS=2
def ras(gs):
    m=np.zeros((H*SS,W*SS),np.uint8)
    for g in gs:
        for p in (g.geoms if hasattr(g,'geoms') else [g]):
            if p.geom_type!='Polygon':continue
            t=np.zeros_like(m);f=lambda r:np.round([[(x-X0)*S*SS,(Y1-y)*S*SS] for x,y,*_ in r.coords]).astype(np.int32)
            cv2.fillPoly(t,[f(p.exterior)],1)
            for h in p.interiors: cv2.fillPoly(t,[f(h)],0)
            m|=t
    return m[::SS,::SS]>0
# borders: Cliopatria (Bennett and others 2025, Scientific Data 12, 247), CC BY 4.0
import glob
C0=json.load(open(glob.glob('../lic/clio/**/*.geojson',recursive=True)[0]))['features'];G0={}
def g(y,*names):
    r=[]
    for n in names:
        hit=0
        for f in C0:
            p=f['properties']
            if p['Name']==n and p['FromYear']<=y<=p['ToYear'] and f['geometry']:
                k=id(f);G0.setdefault(k,None)
                if G0[k] is None:G0[k]=shape(f['geometry']).buffer(0)
                r.append(G0[k]);hit=1
        if not hit:print(y,'missing',n)
    return ras(r)
z=np.load('../rome/hist.npz');RT,RO=z['T'],z['O']
def rome(y):
    r=np.zeros(RT.shape[:2],bool)
    for k in range(RT.shape[2]):r=np.where(RT[...,k]<=y,RO[...,k]>0,r)
    o=np.zeros((H,W),bool);la=Y1-(np.arange(H)+.5)/S;lo=X0+(np.arange(W)+.5)/S
    i=((58-la)*10).astype(int);j=((lo+12)*10).astype(int);ok=(i>=0)&(i<400);oj=j<640
    o[np.ix_(ok,oj)]=r[np.ix_(i[ok],j[oj])];return o
box=lambda a0,a1,b0,b1:(LA>=a0)&(LA<=a1)&(LO>=b0)&(LO<=b1)
LA=(Y1-(np.arange(H)+.5)/S)[:,None]*np.ones((1,W));LO=(X0+(np.arange(W)+.5)/S)[None]*np.ones((H,1))
O=np.zeros((H,W),bool)
tarim=((LA-40.3)/3)**2+((LO-86.5)/11)**2<1
O_=lambda y,*n:g(y,*n)
N=[]
CH={-200:['Han Dynasty'],-130:['Han Dynasty'],-60:['Han Dynasty'],30:['Han Dynasty'],100:['Han Dynasty'],200:['Han Dynasty'],250:['Cao Wei','Shu Han'],300:['Western Jin'],400:['Western Jin'],450:['Northern Wei','Liu Song Dynasty'],500:['Northern Wei'],580:['Northern Zhou'],600:['Sui Dynasty'],633:['Tang Dynasty'],652:['Tang Dynasty'],715:['Tang Dynasty'],760:['Tang Dynasty'],800:['Tang Dynasty'],900:['Tang Dynasty'],1000:['Northern Song'],1100:['Northern Song'],1200:['Southern Song'],1230:['Southern Song'],1250:['Southern Song'],1270:['Southern Song'],1285:[],1320:[],1351:[],1380:['Ming Dynasty'],1405:['Ming Dynasty'],1500:['Ming Dynasty']}
ME={-200:['Seleucid Empire'],-130:['Parthian Empire'],-60:['Parthian Empire'],30:['Parthian Empire'],100:['Parthian Empire'],200:['Parthian Empire'],250:['Sasanian Empire'],300:['Sasanian Empire'],400:['Sasanian Empire'],450:['Sasanian Empire'],500:['Sasanian Empire'],580:['Sasanian Empire'],600:['Sasanian Empire'],633:['Sasanian Empire','Rashidun Caliphate'],652:['Rashidun Caliphate'],715:['Umayyad Caliphate'],760:['Abbasid Caliphate'],800:['Abbasid Caliphate'],900:['Abbasid Caliphate','Samanid Empire'],1000:['Fatimid Caliphate','Buyid Dynasty','Ghaznavid Empire','Kara-Khanids'],1100:['Great Seljuk Empire','Fatimid Caliphate','Ghaznavid Empire'],1200:['Great Seljuk Empire','Ayyubid Sultanate','Ghurid Dynasty','Abbasid Caliphate'],1230:['Khwarezmid Empire','Ayyubid Sultanate','(Delhi Sultanate)','Abbasid Caliphate'],1250:['Mamluk Sultanate','(Delhi Sultanate)','Abbasid Caliphate'],1270:['Mamluk Sultanate','(Delhi Sultanate)'],1285:['Mamluk Sultanate','(Delhi Sultanate)'],1320:['Mamluk Sultanate','(Delhi Sultanate)'],1351:['Mamluk Sultanate','(Delhi Sultanate)'],1380:['Mamluk Sultanate','(Delhi Sultanate)','Timurid Empire','Ottoman Empire'],1405:['Mamluk Sultanate','(Delhi Sultanate)','Timurid Empire','Ottoman Empire'],1500:['Mamluk Sultanate','(Delhi Sultanate)','Timurid Empire','Ottoman Empire','Aq Qoyunlu']}
ST={-200:['Xiongnu'],-130:['Xiongnu'],-60:['Xiongnu'],30:['Xiongnu'],100:['Kushan Empire'],200:['Kushan Empire'],250:['Eastern Kushans'],300:[],400:[],450:['Rouran Khaganate','Hephthalites'],500:['Rouran Khaganate','Hephthalites'],580:['Göktürk Khaganate'],600:['Eastern Göktürks','Western Göktürks'],633:['Western Göktürks','Khazaria'],652:['Western Göktürks','Khazaria'],715:['Khazaria'],760:['Uyghur Khaganate','Khazaria'],800:['Uyghur Khaganate','Khazaria'],900:['Khazaria'],1000:['Liao Dynasty'],1100:['Liao Dynasty'],1200:['Great Jin'],1230:['Mongol Empire','Great Jin'],1250:['Mongol Empire'],1270:['Mongol Empire'],1285:['Mongol Empire'],1320:['Yuan Dynasty','Golden Horde','Chagatai Khanate','Ilkhanate'],1351:['Yuan Dynasty','Golden Horde','Chagatai Khanate'],1380:['Northern Yuan','Golden Horde','Chagatai Khanate'],1405:['Northern Yuan','Golden Horde','Chagatai Khanate','Four Oirats'],1500:['Northern Yuan','Golden Horde','Kazakh Khanate','Khanate of Sibir']}
for y in CH:N.append((y,[g(y if y!=580 else 575,*CH[y]),g(y,*ME[y]),None,g(y,*ST[y])]))
def lay(y,L):
    r=np.zeros((H,W),np.uint8)
    for o in (4,2,1): 
        if L[o-1] is not None:r[L[o-1]]=o
    r[rome(y)]=3
    r=cv2.medianBlur(r,5);return r
rng=np.random.default_rng(2);nz=nd.gaussian_filter(rng.standard_normal((H,W)),5);nz/=nz.std()
st=[(y,lay(y,L)) for y,L in N]
T=[[] for _ in range(1)]
Tt=np.full((H,W,24),2047);Oo=np.zeros((H,W,24),int);n=np.zeros((H,W),int)
i,j=np.where(st[0][1]>0);Tt[i,j,0]=st[0][0]-300+600;Oo[i,j,0]=st[0][1][i,j];n[i,j]=1
for (y0,a),(y1,b) in zip(st,st[1:]):
    ch=a!=b;t=np.zeros((H,W))
    for o in range(5):
        m=ch&(b==o)
        if not m.any():continue
        d0=nd.distance_transform_edt(a!=o) if (a==o).any() else np.full((H,W),30.)
        d1=nd.distance_transform_edt(b==o)
        f=d0/(d0+d1+1e-6);f=np.clip(f+nz*.05,.02,1);t[m]=(y0+(y1-y0)*f)[m]
    i,j=np.where(ch);Tt[i,j,n[i,j]]=np.round(t[i,j]).astype(int)+600;Oo[i,j,n[i,j]]=b[i,j];n[i,j]+=1
K=n.max();print('layers',K)
img=np.zeros((H*K,W,3),np.uint8)
for k in range(K):img[k*H:(k+1)*H,:,2]=Oo[...,k]*16+(Tt[...,k]>>8);img[k*H:(k+1)*H,:,1]=Tt[...,k]&255
p='site/img/earth/silk.png';cv2.imwrite(p,img,[cv2.IMWRITE_PNG_COMPRESSION,9]);print(os.path.getsize(p))
land=ras([shape(f['geometry']) for f in json.load(open('../rome/rx/data/10m_land.geojson'))['features']])
C=[(150,155,155),(60,70,220),(90,170,70),(190,80,150),(60,170,240)];cells=[]
for y in [-190,-110,-30,60,120,210,330,430,520,610,645,680,740,850,950,1090,1180,1215,1230,1245,1275,1345,1390,1495]:
    r=np.zeros((H,W),int)
    for k in range(K):r=np.where((Tt[...,k]!=2047)&(Tt[...,k]-600<=y),Oo[...,k],r)
    im=np.full((H,W,3),(90,60,40),np.uint8)
    for o in range(5):im[land&(r==o)]=C[o]
    cv2.putText(im,str(y),(6,276),0,.8,(255,255,255),2);cells.append(cv2.resize(im,(480,213),interpolation=cv2.INTER_AREA))
cv2.imwrite('silk.png',np.vstack([np.hstack(cells[i:i+4]) for i in range(0,24,4)]))
