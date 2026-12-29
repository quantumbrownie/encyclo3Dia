"""Run from the project folder: python3 -I tools/data/nuclides/make.py <elements.db>
Every known kind of nucleus with its half-life, for the Radioactive decay page. elements.db is a file inside the Python package mendeleev 1.4.0
(MIT licence): `pip download mendeleev==1.4.0 --no-deps`, then unzip it. Its numbers are those of NUBASE2020 (CC BY 3.0).
Writes site/data/nuclides.json: a list of [protons, neutrons, half-life, main way of decaying]. The half-life is the power of ten in seconds, or 99 if it is stable.
The way is 0 none, 1 beta minus, 2 beta plus or electron capture, 3 alpha, 4 splitting, 5 throwing out protons or neutrons."""
import sys,json,math,sqlite3
Y=31556926
U={'s':1,'m':60,'h':3600,'d':86400,'y':Y}
P={'y':1e-24,'z':1e-21,'a':1e-18,'f':1e-15,'p':1e-12,'n':1e-9,'u':1e-6,'m':1e-3,'k':1e3,'M':1e6,'G':1e9,'T':1e12,'P':1e15,'E':1e18,'Z':1e21,'Y':1e24}
def unit(u):
    for name,s in (('year',Y),('sec',1),('minute',60),('hour',3600),('day',86400)):
        if u.endswith(name):return s*(P[u[:-len(name)]] if u!=name else 1)
    raise ValueError(u)
def way(m):
    m=m.strip()
    if m.startswith('SF'):return 4
    if m.startswith('A'):return 3
    if m.startswith('B-') or m.startswith('2B-'):return 1
    if m.startswith(('B+','EC','e+','2B+','2EC')):return 2
    if m.lstrip('2').startswith(('p','n')):return 5
    return 0
c=sqlite3.connect(sys.argv[1]);out=[];modes={}
for i,m,x in c.execute('select isotope_id,mode,intensity from isotopedecaymodes'):
    if x is not None and x>modes.get(i,('',-1))[1]:modes[i]=(m,x)
for i,z,a,h,u,rad,ab in c.execute('select id,atomic_number,mass_number,half_life,half_life_unit,is_radioactive,abundance from isotopes'):
    if not z:continue
    if h is None or not u:
        if not rad and ab is not None:out.append([z,a-z,99,0])
        continue
    out.append([z,a-z,round(math.log10(h*unit(u)),1),way(modes.get(i,('',0))[0])])
out.sort();json.dump(out,open('site/data/nuclides.json','w'),separators=(',',':'))
print(len(out),'kinds,',sum(r[2]==99 for r in out),'stable')
for q in ((92,146),(88,138),(84,126),(43,56),(6,8),(95,146),(94,144),(55,82),(53,78),(27,33),(6,6)):print(q,[r for r in out if (r[0],r[1])==q])
