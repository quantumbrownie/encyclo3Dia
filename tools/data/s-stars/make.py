import re,json
R={};t=open('work/sstars/src/paper.tex').read()
for l in t[t.index('orbitsTable'):].split('\\\\'):
    c=[x.strip() for x in l.replace('\\hline','').split('&')]
    if len(c)<10 or not re.match(r'^[SR]\d+$',c[0]):continue
    f=lambda x:float(re.match(r'\$?(-?[\d.]+)',x)[1]) if re.match(r'\$?(-?[\d.]+)',x) else None
    v=[f(x) for x in c[1:8]]
    if None in v or v[0]<0:continue
    R[c[0]]=v+[c[8],f(c[9])]
def P(a):return (a*8277)**1.5/4.297e6**.5
for k,v in {'S2':(.12495,.88441,134.70,228.19,66.25,2018.3789),'S38':(.14254,.8145,166.65,109.45,27.17,2022.7044),'S29':(.3975,.9693,144.37,7.00,205.79,2021.4104),'S55':(.10440,.7267,158.52,314.94,322.78,2021.6940)}.items():R[k]=list(v)+[round(P(v[0]),2)]+R[k][7:];print(k,R[k])
R['S301']=[.0830,.9832,124.09,73.8,293.4,2023.126,8.68,'e',19.3]
json.dump([[k]+v for k,v in R.items()],open('site/data/sstars.json','w'),separators=(',',':'));print(len(R))
