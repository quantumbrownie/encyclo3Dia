# fold textures and surrounding buildings into one file per landmark: data/build/ (parts) -> data/buildings/
import json,glob,os,base64
S='work/bld/parts/build/';O='site/data/buildings/';I='work/bld/parts/img/';os.makedirs(O,exist_ok=True)
ids={os.path.basename(f)[:-5].removesuffix('-b') for f in glob.glob(S+'*.json')}
for k in sorted(ids):
    d=json.load(open(S+k+'.json')) if os.path.exists(S+k+'.json') else {'q':1,'m':[]}
    d['T']={m['x']:base64.b64encode(open(I+m['x']+'.webp','rb').read()).decode() for m in d['m'] if 'x' in m}
    if os.path.exists(S+k+'-b.json'):d['b']=json.load(open(S+k+'-b.json'))
    json.dump(d,open(O+k+'.json','w'),separators=(',',':'))
print(len(ids),sum(os.path.getsize(f) for f in glob.glob(O+'*'))//1024,'KB')
