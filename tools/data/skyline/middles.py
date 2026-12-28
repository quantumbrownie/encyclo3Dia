# the middle of each mapped city: adds buildings its street map lacks to b in data/streets/<city>.json, and the height of each to z. python3 middles.py [city ...]
import sys,os,json,numpy as np,shapely
from shapely import STRtree
from heights import load
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../site/data/streets/')
A46=''.join(chr(c) for c in range(33,127) if chr(c) not in '"\\')   # as in ../streets/build.py
IN={c:i for i,c in enumerate(A46)}
def nums(s):
    o=[];v=0;m=1
    for ch in s:
        c=IN[ch];v+=c%46*m;m*=46
        if c<46:o.append(-(v+1)//2 if v%2 else v//2);v=0;m=1
    return o
def num(v):
    v=v*2 if v>=0 else -v*2-1;o=''
    while v>=46:o+=A46[46+v%46];v//=46
    return o+A46[v]
def rings(s,o):
    """outlines in metres east and north of the middle"""
    a=nums(s);i=x=y=0;R=[]
    while i<len(a):
        n=a[i];i+=1;r=[]
        for _ in range(n):x+=a[i];y+=a[i+1];i+=2;r.append((x-o,o-y))
        R.append(r)
    return R
def one(f):
    d=json.load(open(S+f+'.json'));T=[]
    for q in d['c']:
        if not q.get('b'):continue
        o=q['h']*111195;P=shapely.make_valid(shapely.polygons([shapely.linearrings(r if len(r)>2 else r+r[-1:]*(4-len(r))) for r in rings(q['b'],o)]));D=load(q['y'],q['x'],o+40)
        # buildings that only the other maps have, simplified like the rest
        t=STRtree(P);g=D['g'];i,j=t.query(g,predicate='intersects');seen=np.zeros(len(g));np.add.at(seen,i,shapely.area(shapely.intersection(g[i],P[j])));m=(seen<.15*D['area'])&(D['area']>36)&~D['roof']&(np.abs(D['xy'])<o).all(1)
        a=nums(q['b']);px=py=k=0
        while k<len(a):
            n=a[k];px+=sum(a[k+1:k+1+2*n:2]);py+=sum(a[k+2:k+1+2*n:2]);k+=1+2*n
        more=[];new=[]
        for p in shapely.get_parts(shapely.simplify(g[m],1.8)):
            if p.geom_type!='Polygon' or p.area<36:continue
            r=[]
            for x,y in p.exterior.coords[:-1]:
                v=(round(x+o),round(o-y))
                if not r or v!=r[-1]:r.append(v)
            if len(r)>1 and r[0]==r[-1]:r.pop()
            if len(r)<3:continue
            more.append(num(len(r)));new.append(shapely.make_valid(shapely.Polygon([(x-o,o-y) for x,y in r])))
            for x,y in r:more.append(num(x-px)+num(y-py));px,py=x,y
        q['b']+=''.join(more);P=np.append(P,np.array(new,object));print(f,len(P)-len(new),'buildings and',len(new),'more')
        # the building that shares most ground with each outline; the few that were taken down since get the usual height nearby
        t=STRtree(D['g']);i,j=t.query(P,predicate='intersects');a=shapely.area(shapely.intersection(P[i],shapely.make_valid(D['g'][j])));k=np.lexsort((a,i));best=np.full(len(P),-1);best[i[k]]=j[k]
        _,near=t.query_nearest(P,all_matches=False);best=np.where(best<0,near,best);h=np.maximum(1,np.round(D['h'][best])).astype(int);q['z']=''.join(num(int(v)) for v in h);T.append([round(100*float((D['kind'][best]==i).mean())) for i in range(4)])
    json.dump(d,open(S+f+'.json','w'),separators=(',',':'),ensure_ascii=False);print(f,'mapped/floors/Google/guess %',T,flush=True)
if __name__=='__main__':
    for f in sys.argv[1:] or [c[0] for c in json.load(open(S+'index.json'))]:one(f)
