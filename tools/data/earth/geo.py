import json,csv,math,numpy as np
from shapely.geometry import shape,Point
from shapely.prepared import prep
from PIL import Image
# boundaries
KL={'OSR':0,'CRB':0,'OTF':1,'CTF':1,'SUB':2,'CCB':3,'OCB':3}
S=[f['properties'] for f in json.load(open('PB2002_steps.json'))['features']];S.sort(key=lambda p:p['SEQNUM']);L=[]
for p in S:
    k=KL[p['STEPCLASS'].strip(':* ')];a=[round(p['STARTLONG'],2),round(p['STARTLAT'],2)];b=[round(p['FINALLONG'],2),round(p['FINALLAT'],2)]
    if L and L[-1][0]==k and L[-1][-2:]==a: L[-1]+=b
    else: L.append([k]+a+b)
print('lines',len(L),sum(map(len,L)))
# plate motion: NNR-MORVEL56 poles (lat, lon, deg/Myr)
P={'PA':(-63.58,114.70,.651),'AU':(33.86,37.94,.632),'NA':(-4.85,-80.64,.209),'EU':(48.85,-106.50,.223),'AF':(47.68,-68.44,.292),'AN':(65.42,-118.11,.250),'SA':(-22.62,-112.83,.109),'NZ':(46.23,-101.06,.696),'IN':(50.37,-3.29,.544),'AR':(48.88,-8.49,.559),'PS':(-46.02,-31.36,.910),'CO':(26.93,-124.31,1.198),'CA':(35.20,-92.62,.286),'SO':(49.95,-84.52,.339),'SU':(50.06,-95.02,.337)}
R=math.radians
def vel(c,la,lo):
    a,b,w=P[c];w=R(w)*6.371e8/1e6  # cm/yr
    W=w*np.array([math.cos(R(a))*math.cos(R(b)),math.cos(R(a))*math.sin(R(b)),math.sin(R(a))]);r=np.array([math.cos(R(la))*math.cos(R(lo)),math.cos(R(la))*math.sin(R(lo)),math.sin(R(la))]);v=np.cross(W,r)
    return v@np.array([-math.sin(R(lo)),math.cos(R(lo)),0]),v@np.array([-math.sin(R(la))*math.cos(R(lo)),-math.sin(R(la))*math.sin(R(lo)),math.cos(R(la))])
for n,c,la,lo in(('Sydney','AU',-33.9,151.2),('Hawaii','PA',21,-157),('London','EU',51,0),('New York','NA',41,-74),('Delhi','IN',25,78)):
    u,v=vel(c,la,lo);print(n,round(math.hypot(u,v),1),'cm/yr az',round(math.degrees(math.atan2(u,v))%360))
D={}
for p in S:
    a,b=p['PLATEBOUND'][:2],p['PLATEBOUND'][3:]
    if a in P and b in P:
        la,lo=p['STARTLAT'],p['STARTLONG'];x=np.subtract(vel(a,la,lo),vel(b,la,lo));D.setdefault(a+'-'+b,[]).append((np.hypot(*x)*10,p['VELOCITYLE']))
for k,v in sorted(D.items(),key=lambda x:-len(x[1]))[:22]: m=np.mean(v,0);print(k,'mine',m[0].round(),'Bird',m[1].round(),end=' | ')
print()
F=json.load(open('PB2002_plates.json'))['features'];img=np.zeros((360,720,3),'uint8');img[...,:2]=128;cen={}
G=[(f['properties']['Code'],shape(f['geometry']).buffer(0)) for f in F if f['properties']['Code'] in P];PG=[(c,prep(g),g.bounds) for c,g in G]
for j in range(360):
    la=89.75-j*.5
    for i in range(720):
        lo=-179.75+i*.5
        for c,g,b in PG:
            if b[0]<=lo<=b[2] and b[1]<=la<=b[3] and g.contains(Point(lo,la)):
                u,v=vel(c,la,lo);img[j,i]=(round(u*127/12+128),round(v*127/12+128),255);break
Image.fromarray(img).save('site/img/earth/drift.png',optimize=True);print('covered',(img[...,2]>0).mean().round(2))
NM={'PA':('Pacific',5,-150),'AU':('Australian',-27,133),'NA':('North American',48,-100),'EU':('Eurasian',55,70),'AF':('African',5,10),'AN':('Antarctic',-82,60),'SA':('South American',-15,-52),'NZ':('Nazca',-18,-88),'IN':('Indian',14,78),'AR':('Arabian',23,47),'PS':('Philippine Sea',18,132),'CO':('Cocos',10,-95),'CA':('Caribbean',15,-73),'SO':('Somali',-12,50)}
lab=[[f'{n} plate',la,lo,round(math.hypot(*vel(c,la,lo)),1)] for c,(n,la,lo) in NM.items()];print(lab)
q=[[round(float(r['longitude']),1),round(float(r['latitude']),1),round(float(r['mag']),1),round(float(r['depth'] or 10))] for r in csv.DictReader(open('quakes.csv'))]
csv.field_size_limit(10**7);v=[[round(float(r['Longitude']),2),round(float(r['Latitude']),2)] for r in csv.DictReader(open('volc.csv'))]
E=[r for r in csv.DictReader(open('volc.csv'))];rec=sum(1 for r in E if r['Last_Eruption_Year'].lstrip('-').isdigit() and int(r['Last_Eruption_Year'])>=1900);print(len(q),len(v),'erupted since 1900',rec,'mag8+',sum(x[2]>=8 for x in q))
# share near the Pacific rim: within 700 km of a Pacific-side trench or margin line
RP={'PA','NZ','CO','JF','RI','PS'};near=[(p['STARTLAT'],p['STARTLONG']) for p in S if (p['PLATEBOUND'][:2] in RP) ^ (p['PLATEBOUND'][3:] in RP) and p['STEPCLASS'].strip(':* ')in('SUB','OCB','CTF','OTF') and not {'AN'}&{p['PLATEBOUND'][:2],p['PLATEBOUND'][3:]}]
A=np.array(near);X=np.c_[np.cos(np.radians(A[:,0]))*np.cos(np.radians(A[:,1])),np.cos(np.radians(A[:,0]))*np.sin(np.radians(A[:,1])),np.sin(np.radians(A[:,0]))]
def sh(l):
    l=np.radians(np.array(l));Y=np.c_[np.cos(l[:,1])*np.cos(l[:,0]),np.cos(l[:,1])*np.sin(l[:,0]),np.sin(l[:,1])];return ((Y@X.T).max(1)>math.cos(700/6371)).mean()
print('share quakes',sh([x[:2] for x in q]).round(2),'M8+',sh([x[:2] for x in q if x[2]>=8]).round(2),'volcanoes',sh(v).round(2))
json.dump({'lines':L,'quakes':q,'volcanoes':v,'labels':lab},open('site/data/plates.json','w'),separators=(',',':'))
