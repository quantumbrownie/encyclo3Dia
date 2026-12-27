import csv,gzip,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
Image.MAX_IMAGE_PIXELS=None
O='site/'
# --- ESA face-on map: 40 kpc across, centre = galactic centre, Sun 8.2 kpc below
t=Image.open('top.jpg').convert('RGB').resize((2048,2048),Image.LANCZOS);a=np.asarray(t).astype('float32')/255;turned=np.asarray(t.rotate(14,Image.BICUBIC)).astype('float32')/255
s=2048/1400;yy,xx=np.mgrid[0:2048,0:2048];d=np.hypot(xx-608*s,yy-80*s);k=np.clip((d-45*s)/(25*s),0,1)[...,None];a=a*k+turned*(1-k)
low=np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(70))).astype('float32')/255;a=np.clip(a+.9*(a-low),0,1)
r=np.hypot(xx-1024,yy-1024)/1024;a*=np.clip((1-r)/.08,0,1)[...,None]
a=np.clip((a-.012)*1.0,0,1)**.72*1.12;Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(O+'img/galaxy.jpg',quality=84)
sk=np.asarray(Image.open('sky4k.png').convert('RGB')).astype('float32')/255;base=np.percentile(sk,4,axis=(0,1));sk=np.clip(sk-base*1.0,0,1);Image.fromarray((np.clip(sk**1.15*1.0,0,1)*255).astype('uint8')).save(O+'img/gaiasky.jpg',quality=84)
# --- real Gaia DR4 stars, heliocentric galactic x,y,z in parsecs
def xyz(l,b,D): l,b=math.radians(l),math.radians(b);return[round(D*math.cos(b)*math.cos(l)),round(D*math.cos(b)*math.sin(l)),round(D*math.sin(b))]
C=[];
for q in csv.DictReader(open('ceph.csv')):
    try: G,B,R,P=map(float,(q['phot_g_mean_mag'],q['phot_bp_mean_mag'],q['phot_rp_mean_mag'],q['pf']))
    except: continue
    if q['mode_best_classification']!='FUNDAMENTAL': continue
    W=G-1.9*(B-R);D=10**((W-(-5.948-3.165*(math.log10(P)-1)))/5+1);l,b=float(q['l']),float(q['b'])
    if D<28000 and abs(D*math.sin(math.radians(b)))<2600: C.append(xyz(l,b,D))
H=[]
for q in csv.DictReader(open('hot.csv')):
    D=1000/float(q['parallax'])
    if D<5600 and abs(float(q['b']))<35: H.append(xyz(float(q['l']),float(q['b']),D))
print('cepheids',len(C),'hot',len(H))
json.dump({'cepheids':sum(C,[]),'hot':sum(H,[])},open(O+'data/gaia.json','w'),separators=(',',':'))
# --- naked-eye stars from HYG
S=[];N=[]
for q in csv.DictReader(gzip.open('hyg.dat','rt')):
    if q['id']=='0': continue
    m=float(q['mag']);D=float(q['dist']);ci=float(q['ci'] or .6)
    if D>=100000: D=None
    if m<=6.5: S.append([round(float(q['ra']),4),round(float(q['dec']),3),round(D*3.26156,1) if D else 0,round(m,2),round(ci,2)])
    if q['proper'] and D: N.append([q['proper'],round(float(q['ra']),4),round(float(q['dec']),3),round(D*3.26156,2),round(m,2),round(ci,2),q['spect'][:12],round(float(q['lum']),4),q['con']])
print('stars',len(S),'named',len(N),N[:3]);json.dump({'sky':S,'named':N},open(O+'data/stars.json','w'),separators=(',',':'),ensure_ascii=False)
# --- exoplanets
X={};n=0
f=lambda v,k=4:float('%.*g'%(k,float(v))) if v not in('',None) else None
for q in csv.DictReader(open('exo.csv')):
    h=q['hostname'];s=X.setdefault(h,[h,f(q['ra'],8),f(q['dec'],8),f(q['sy_dist']),f(q['st_teff']),f(q['st_rad']),f(q['st_mass']),int(q['cb_flag'] or 0),[]])
    s[8].append([q['pl_name'],f(q['pl_rade']),f(q['pl_bmasse']),f(q['pl_orbper'],5),f(q['pl_orbsmax']),f(q['pl_orbeccen'],3),f(q['pl_eqt'],4),q['discoverymethod'],int(q['disc_year']),1 if 'sini' in q['pl_bmassprov'] else 0]);n+=1
json.dump({'date':'26 December 2026','systems':list(X.values())},open(O+'data/exoplanets.json','w'),separators=(',',':'),ensure_ascii=False);print('exo',n,len(X),sum(1 for v in X.values() if not v[3]))
print([k for k in X if k in('Proxima Cen',"Barnard's star",'TRAPPIST-1','Vega','alf Cen A','Betelgeuse','Pollux','bet Pic')])
# --- Gaia black holes
B=[]
for q in csv.DictReader(open('bh.csv')):
    if q['gaia_black_hole_name']: B.append({k:q[k] for k in q})
B.sort(key=lambda q:int(q['gaia_black_hole_name'][7:]))
json.dump(B,open('bh.json','w'));print(len(B));
for q in B: print(q['gaia_black_hole_name'],q['m1'],q['m2'],q['parallax'],q['period'],q['semi_major_axis'],q['bp_rp_dereddened'],q['abs_g_mag_dereddened'],q['refute_reason'],q['notes'][:80])
