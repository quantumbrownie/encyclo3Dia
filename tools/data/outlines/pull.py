# keeps the city, borough and suburb boundaries the encyclopedia can use
import pyarrow.parquet as pq,pyarrow as pa,subprocess,re,os,json,math,sys
import numpy as np
B='https://overturemaps-us-west-2.s3.amazonaws.com/';s=subprocess.run(['curl','-s',B+'?list-type=2&prefix=release/2026-12-16.0/theme=divisions/type=division_area/'],capture_output=True,text=True).stdout
K=re.findall(r'<Key>(.*?)</Key>',s)
C=json.load(open('site/data/streets/index.json'));R=json.load(open('site/data/places.json'))['rows']
big=np.array([(r[3],r[4]) for r in R if r[5]>=40000]);cell=set()
for la,lo in big:cell.add((math.floor(la*10),math.floor(lo*10)))
cc=[(c[2],c[3],math.cos(math.radians(c[2]))) for c in C]
for n,k in enumerate(K):
    out=f'k{n}.parquet'
    if os.path.exists(out):continue
    if subprocess.run(['curl','-s','-m','900','--retry','4','-o','t.parquet',B+k]).returncode:print('fail',n,flush=True);continue
    f=pq.ParquetFile('t.parquet');
    if n==0:print(f.schema_arrow.names,f.num_row_groups,f.metadata.num_rows,flush=True)
    T=[]
    for g in range(f.num_row_groups):
        t=f.read_row_group(g,columns=['id','bbox','country','subtype','class','names','geometry']+(['admin_level'] if 'admin_level' in f.schema_arrow.names else []));d=t.column('subtype').to_pylist();cl=t.column('class').to_pylist();bb=t.column('bbox').combine_chunks();x0,x1,y0,y1=[bb.field(q).to_numpy() for q in('xmin','xmax','ymin','ymax')];keep=np.zeros(len(d),bool)
        for i in range(len(d)):
            if d[i] in('country','region','dependency') or cl[i]=='maritime':continue
            w,h=x1[i]-x0[i],y1[i]-y0[i]
            if h>2.2 or w>4:continue
            la=(y0[i]+y1[i])/2;lo=(x0[i]+x1[i])/2
            if d[i]!='microhood' and any(abs(la-a)<.21 and abs(lo-b)*c<.21 for a,b,c in cc):keep[i]=1;continue
            if d[i] in('locality','localadmin','county'):
                ok=0
                for a in range(math.floor(y0[i]*10),math.floor(y1[i]*10)+1):
                    for b in range(math.floor(x0[i]*10),math.floor(x1[i]*10)+1):
                        if (a,b) in cell:ok=1;break
                    if ok:break
                keep[i]=ok
        if keep.any():T.append(t.filter(pa.array(keep)))
    t=pa.concat_tables(T);pq.write_table(t,out,compression='zstd');print(n,t.num_rows,os.path.getsize(out)//10**6,'MB',flush=True);os.remove('t.parquet')
print('DONE',flush=True)
