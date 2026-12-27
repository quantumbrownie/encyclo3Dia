import json,urllib.request,concurrent.futures as c
def g(i):
    try: return json.load(urllib.request.urlopen(f'https://3dmr.eu/api/info/{i}',timeout=20))
    except Exception as e: return None
with c.ThreadPoolExecutor(6) as p: r=[x for x in p.map(g,range(60,330)) if x]
json.dump(r,open('3dmr.json','w'))
for x in r: print(x['id'],'|',x['title'],'|',x['lat'],x['lon'],'| lic',x['license'],'|',x['author'],'|',x['desc'][:110].replace('\n',' '),'|',x['categories'])
