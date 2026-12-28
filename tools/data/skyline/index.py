# lists where everything is in the two big public sources, once: work/skyline/overture.json and google.json
import json,os,time,requests,pyarrow.fs as F,pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
RELEASE='2026-12-16.0'
W=os.path.join(os.path.dirname(__file__),'../../../work/skyline/');os.makedirs(W,exist_ok=True)
def s3():return F.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY') or None)
def again(f,*a):
    for k in range(5):
        try:return f(*a)
        except Exception:
            if k==4:raise
            time.sleep(1+k*2)
def overture():
    s=s3();out=[]
    def one(p):
        m=again(lambda:pq.ParquetFile(s.open_input_file(p)).metadata);n={m.schema.column(i).path:i for i in range(m.num_columns)};r=[]
        for g in range(m.num_row_groups):
            c=lambda k:m.row_group(g).column(n['bbox.'+k]).statistics
            r.append([p,g,c('xmin').min,c('ymin').min,c('xmax').max,c('ymax').max])
        return r
    for t in('building','building_part'):
        fs=[f.path for f in s.get_file_info(F.FileSelector(f'overturemaps-us-west-2/release/{RELEASE}/theme=buildings/type={t}/')) if f.path.endswith('.parquet')]
        with ThreadPoolExecutor(16) as P:out+=[[t]+x for r in P.map(one,fs) for x in r]
    json.dump(out,open(W+'overture.json','w'));print(len(out),'blocks of Overture buildings')
def google():
    G='https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o';N=[];t=None
    while 1:
        r=requests.get(G,params={'prefix':'v1/manifests/','maxResults':1000,'fields':'items(name),nextPageToken',**({'pageToken':t} if t else {})},timeout=60).json();N+=[i['name'] for i in r['items'] if '_2023_' in i['name']];t=r.get('nextPageToken')
        if not t:break
    def one(n):
        d=again(lambda:requests.get('https://storage.googleapis.com/open-buildings-temporal-data/'+n,timeout=120).json());p=d['uriPrefix'].replace('gs://','')
        return[[int(n.split('EPSG_')[1].split('_')[0]),p+s['uris'][0],a['translateX'],a['translateY'],a['scaleX'],s['dimensions']['width'],s['dimensions']['height']] for s in d['tilesets'][0]['sources'] for a in[s['affineTransform']]]
    with ThreadPoolExecutor(12) as P:o=[x for r in P.map(one,N) for x in r]
    json.dump(o,open(W+'google.json','w'));print(len(o),'height pictures from Google')
if __name__=='__main__':overture();google()
