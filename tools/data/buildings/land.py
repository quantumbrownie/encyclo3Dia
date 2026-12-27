import sys,json,os,glob,math;sys.path.insert(0,'../bld')
from build import *
meta=json.load(open('../bld/meta.json'));IDX={f[4:-5]:json.load(open(f)) for f in glob.glob('idx/*.json')}
DST='site/data/streets/'
AL=[(k,m['lat'],m['lon']) for k,m in meta.items()]
NEW={'pont-du-gard':'Pont du Gard','mont-saint-michel':'Mont-Saint-Michel','millau-viaduct':'Millau','chambord':'Chambord','pisa-tower':'Pisa','gateway-arch':'St. Louis'}
for k,la,lo in AL:
    c=math.cos(math.radians(la))
    # is there already a building-level square with room round this spot?
    if any(max(abs(y-la),abs(x-lo)*c)<h-.0045 for q in IDX.values() for y,x,h in q[4]):continue
    if k in NEW:
        r,a,b=city(NEW[k],la,lo,[(la,lo)]);s=r[0];o=json.load(open(f'site/data/city/{s}.json'));o['c']=json.load(open(f'site/data/city/{s}-c.json'))['l']
        json.dump(o,open(DST+s+'.json','w'),separators=(',',':'),ensure_ascii=False);json.dump(r,open(f'idx/{s}.json','w'),ensure_ascii=False);IDX[s]=r;print('new',s,os.path.getsize(DST+s+'.json')//1024,'KB',flush=True)
    else:
        s=min(IDX,key=lambda s:math.hypot(IDX[s][2]-la,(IDX[s][3]-lo)*c));a,_,_,_=level(la,lo,1300,15,1.8,1,{'minor':1,'path':1,'build':1,'bmin':6})
        o=json.load(open(DST+s+'.json'));o['c'].append(a);json.dump(o,open(DST+s+'.json','w'),separators=(',',':'),ensure_ascii=False);IDX[s][4].append([round(a['y'],4),round(a['x'],4),a['h']]);json.dump(IDX[s],open(f'idx/{s}.json','w'),ensure_ascii=False);print('added',k,'to',s,os.path.getsize(DST+s+'.json')//1024,'KB',flush=True)
json.dump([IDX[k] for k in sorted(IDX)],open(DST+'index.json','w'),separators=(',',':'),ensure_ascii=False)
