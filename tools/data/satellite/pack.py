# Run from the project folder, after photo.py: python3 tools/data/satellite/pack.py   (packs every finished place in work/satellite)
# Brightens each place's two photos alike, saves them as WebP in site/img/photos, and lists them in site/data/photos.json
import json,glob,os,numpy as np,cv2
IN='work/satellite/';OUT='site/img/photos/';os.makedirs(OUT,exist_ok=True)
def level(a):l=a[::4,::4].mean(2)/255;l=l[l>0];return max(.42,float(np.quantile(l,.985)))
def tone(a,hi):
    # the same curve as photo.py, but with one white level for both pictures so nothing jumps while zooming
    x=np.minimum(a/255/hi*.86,1)**.86;l=x.mean(2,keepdims=True);return(np.clip(l+(x-l)*1.12,0,1)*255).astype(np.uint8)
D=json.load(open('site/data/photos.json'));size=0 # keeps places packed earlier
for j in sorted(glob.glob(IN+'*.json')):
    f=os.path.basename(j)[:-5];info=json.load(open(j));P={k:np.load(f'{IN}{f}-{k}.npy') for k in'ab'};hi=(level(P['a'])+level(P['b']))/2
    for k in'ab':o=f'{OUT}{f}-{k}.webp';cv2.imwrite(o,tone(P[k],hi)[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,60]);size+=os.path.getsize(o)
    y=[int(d[:4]) for k in'ab' for d in info[k][1]];D[f]=[min(y),max(y)]
json.dump(dict(sorted(D.items())),open('site/data/photos.json','w'),separators=(',',':'));print(len(D),'places,',round(size/1e6,1),'MB')
