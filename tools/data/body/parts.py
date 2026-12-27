import glob,os,re,collections,json
P={}
for f in glob.glob('x/*/*.obj')+glob.glob('y/*/*.obj'):
    i=os.path.basename(f)[:-4]
    if i in P:continue
    h=open(f).read(1200);n=re.search(r'English name : (.*)',h).group(1);b=re.search(r'Bounds\(mm\): \(([^)]*)\)-\(([^)]*)\)',h);v=re.search(r'Volume\(cm3\): ([\d.]+)',h)
    s=open(f).read();P[i]=dict(f=f,n=n,b=[list(map(float,q.split(','))) for q in b.groups()],v=float(v.group(1)) if v else 0,t=s.count('\nf '))
E=collections.defaultdict(set)
for t in('partof','isa'):
    for l in open(t+'_element_parts.txt').read().splitlines()[1:]:
        a,b,c=l.split('\t');E[b].add(c)
json.dump({'P':P,'E':{k:sorted(v) for k,v in E.items()}},open('parts.json','w'))
print(len(P))
def L(k):print('##',k,[(P[i]['n'],round(P[i]['v'],1),P[i]['t']) for i in sorted(E[k],key=lambda i:-P[i]['v'])][:45])
u=set().union(*[E[k] for k in('bone organ','muscle organ','artery','vein','tooth','cartilage organ','intervertebral disk')])
rest=[(P[i]['n'],round(P[i]['v'],1),P[i]['t']) for i in sorted(P,key=lambda i:-P[i]['v']) if i not in u]
print(len(rest),rest[:330])
L('right lung');L('liver');L('heart')
