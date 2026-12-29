import os,sys,re,pickle,json;os.chdir('/tmp/bp');sys.path.insert(0,'/home/user/encyclo3Dia/tools/data/body');import numpy as np,pack as K
from scipy import ndimage as nd;from skimage.measure import marching_cubes;import fast_simplification as fs
O=pickle.load(open('/tmp/bp/m.pkl','rb'));O,S=O['O'],O['S'];C=K.C;K.OUT='/home/user/encyclo3Dia/site/data/body/'
T=np.array([.0061,-.0671,.0555]);raw=[(re.sub('VH_F_|Allen_','',p[-1]),'/'.join(p),v+T,f) for p,v,f in pickle.load(open('/tmp/hra/f.pkl','rb'))];Fm=pickle.load(open('/tmp/hra/fm.pkl','rb'));w=pickle.load(open('/tmp/hra/w.pkl','rb'))
_s=K.fs.simplify
def safe(V,F,target_count,**k):return _s(V,F,target_count=target_count,**k) if target_count<len(F) else (V,F)
K.fs=type('f',(),dict(simplify=staticmethod(safe)))
STORE={};NM={};COL={}
def add(n,V,F,c):i=f'{len(STORE)}';A=V*1000+O;STORE[i]=(np.c_[A[:,0],-A[:,2],A[:,1]],np.asarray(F));NM[i]=n;COL[i]=c;return i
K.ld=lambda i:STORE[i]
def lab(L,ids):
    o=[]
    for r,t,*pg in L:
        q=[i for i in ids if re.search(r,NM[i],re.I)]
        if not q:print('no label',r);continue
        A=np.vstack([STORE[i][0] for i in q]);c=np.c_[A[:,0],A[:,2],-A[:,1]];m=(c.max(0)+c.min(0))/2;m=((c.mean(0)+m)/2-O)/S;o.append([t,*np.round(m,4).tolist(),*pg])
    return o
def save(n,ids,tot,labels=None,mind=20):K.save('f-'+n,K.mesh(ids,tot,lambda i:COL[i],mind=mind),O,S,lab(labels,ids) if labels else None)
def do(n):return len(sys.argv)<2 or n in sys.argv
def hers(r,c,no='^$'):return [add(n,v,f,c) for n,p,v,f in raw if re.search(r,n) and not re.search(no,n)]
cart=C['cart'];bone=C['bone']
if do('skin'):save('skin',[add('Skin',*Fm['skin'],(224,172,140))],20000)
if do('bone'):
    ids=[add(k,*Fm[k],bone) for k in Fm if re.search(r'^(cervical|thoracic|lumbar)_vertebra_\d|^sacrum$|^coccyx$|_compact_bone_|^(femur|tibia|fibula|patella)_[LR]$|^manubrium$|^sternum$',k)]
    ids+=[add(k,*Fm[k],cart) for k in Fm if re.search(r'^intervertebral_disk|^meniscus_|^articular_cartilage',k)]
    col=lambda n:C['tooth'] if 'tooth' in n else cart if re.search('cartilage|disk',n) else bone
    ids+=[add(k,v,q,col(k)) for k,l in w['bones'].items() for v,q in l]
    save('bone',ids,56000,[('^(Frontal|Left parietal) bone','Skull'),('^Mandible','Jaw'),('^left clavicle','Collarbone'),('^left scapula','Shoulder blade'),('^sternum','Breastbone'),('^left (seventh|eighth) rib','Ribs'),('lumbar_vertebra','Spine'),('^(ilium|pubis|ischium)_compact_bone_L','Hip bone'),('^left humerus','Humerus'),('^femur_L','Thigh bone (femur)'),('^patella_L','Kneecap'),('^tibia_L','Shinbone (tibia)'),('^left calcaneus','Heel bone')])
if do('muscle'):
    col=lambda n:C['tend'] if re.search('tendon|aponeur|membrane|iliotibial|linea|retinac|fascia',n.lower()) else C['mus']
    save('muscle',[add(n,v,q,col(n)) for n,v,q in w['mus']],56000,[('part of left deltoid','Deltoid'),('part of left pectoralis major','Pectoralis major'),('left biceps brachii','Biceps'),('left triceps','Triceps'),('left external oblique','External oblique'),('left (rectus femoris|vastus medialis)','Quadriceps'),('left biceps femoris','Hamstrings'),('head of left gastrocnemius','Calf'),('left gluteus maximus','Gluteus maximus'),('part of left trapezius','Trapezius'),('left tibialis anterior','Tibialis anterior'),('left sternocleido','Sternocleidomastoid')],16)
if do('blood'):save('blood',[add(n,v,q,C['art'] if a else C['vein']) for n,v,q,a in w['blood']],44000,[('^arch of aorta','Aorta'),('^superior vena cava','Superior vena cava'),('^inferior vena cava','Inferior vena cava'),('^left common carotid','Carotid artery'),('^left femoral artery','Femoral artery')],12)
if do('heartin'):
    ids=hers('^(left|right)_(cardiac_atrium|ventricle)$|^interventricular_septum$',C['wall'])+hers('(anterior_descending|circumflex|coronary|marginal)_?.*artery|marginal_branch',C['art'],'Drummond')+hers('coronary_sinus|cardiac_vein|marginal_vein|vein_of_left',C['vein']);save('heartin',ids,8000,mind=12)
if do('organ'):
    P=(226,128,158);W=pickle.load(open('/tmp/hra/W.pkl','rb'));gut=pickle.load(open('/tmp/bp/m2.pkl','rb'))['gut']
    from scipy.spatial import cKDTree
    lv=np.vstack([v for n,p,v,f in raw if n=='capsule_of_the_liver']);
    for n,v,f in gut:print(n,W(v).min(0).round(3),W(v).max(0).round(3),'liver',lv.min(0).round(3),lv.max(0).round(3))
    ids=[add(n,W(v),f,C['stomach'] if n=='Stomach' else C['eso']) for n,v,f in gut]+hers('^capsule_of_the_liver$',C['liver'])+hers('^(jejenum|ileum|ileum_terminal|duodenum_.*)$',C['small'])+hers('colon$|^caecum$|^rectum$|appendix$',C['large'])+hers('^kidney_capsule',C['kidney'])+hers('^(left|right)_ureter$|^fundus_of_urinary|^urinary_bladder_neck',C['blad'])+hers('_surface_of_spleen$|hilum_of_spleen',C['spleen'])+hers('^(tail|body|head|neck|ucinate).*pancreas$|^ucinate',C['panc'])+hers('^gallbladder$',C['gall'])+hers('^thymus_lobe',C['thymus'])+hers('^trachea$|_bronchus$|_bronchi$',C['trach'],'cartilage')+hers('^(dorsal|ventral|posterior_part_of)_?.*tongue$',C['tongue'])
    ids+=hers('^(body|fundus)_of_uterus$|^cornua$|^lower_uterine_segment$|^(anterior|posterior)_wall_of_uterus$|^cervix$',P)+hers('uterine_tube|fallopian',(240,160,176),'ostium')+hers('^(left|right)_ovary$',(246,226,206))
    own=hers('^vagina$|^cervicovaginal',(214,120,136))+hers('^mammary_lobes|^main_lactiferous',(240,176,170));save('own',own,7000,[('^vagina$','Vagina','own'),('^mammary_lobes_L','Milk glands','own')],30)
    save('organ',ids,34000,[('^(body|fundus)_of_uterus','Uterus','own'),('^left_ovary','Ovary','own'),('ampulla_of_uterine_tube_R','Fallopian tube','own'),('^Stomach','Stomach'),('capsule_of_the_liver','Liver'),('^(jejenum|ileum)$','Small intestine'),('^(ascending|transverse|descending)_colon','Large intestine'),('^kidney_capsule_L','Kidney'),('^fundus_of_urinary','Bladder'),('surface_of_spleen','Spleen'),('pancreas$','Pancreas'),('^trachea$','Windpipe')],30)
if do('lung'):
    out=[]
    for s in 'LR':
        pts=np.vstack([v[f].reshape(-1,3) for n,p,v,f in raw if '/VH_F_lungs/' in p and (v[:,0].mean()>0)==(s=='L')]);cen=np.vstack([np.vstack([v[f].mean(1),v[f][:,:2].mean(1)]) for n,p,v,f in raw if '/VH_F_lungs/' in p and (v[:,0].mean()>0)==(s=='L')]);pts=np.vstack([pts,cen]);h=.003;lo=pts.min(0)-.02;n=np.ceil((pts.max(0)+.02-lo)/h).astype(int);v=np.zeros(n,bool);v[tuple(((pts-lo)/h).astype(int).T)]=1;v=nd.binary_dilation(v,iterations=2);v=nd.binary_fill_holes(v);v=nd.binary_erosion(v,iterations=2);l,k=nd.label(v);z=np.bincount(l.ravel());z[0]=0;v=nd.gaussian_filter((l==z.argmax()).astype(float),1.4);A,F,_,_=marching_cubes(v,.5);A=A*h+lo;A,F=fs.simplify(A.astype(np.float32),F[:,::-1].astype(np.int32),target_count=3000);out.append(add('lung',np.array(A,float),F,C['lung']))
    save('lung',out,6000)
if do('nerve'):
    hull=np.vstack([v for n,p,v,f in raw if '/Allen_brain/' in p]);from scipy.spatial import ConvexHull,cKDTree;m=[(n,v,f) for n,p,v,f in raw if '/Allen_brain/' in p]
    # only what can be seen from outside: parts that some ray from far away meets first
    seen=set();G=.0015;R=np.random.default_rng(0)
    tri=[(k,v[f].mean(1)) for k,(n,v,f) in enumerate(m)];P=np.vstack([t for _,t in tri]);I=np.concatenate([np.full(len(t),k) for k,t in tri])
    for d in R.normal(size=(60,3)):
        d/=np.linalg.norm(d);a=np.cross(d,[.3,.5,.8]);a/=np.linalg.norm(a);b=np.cross(d,a);q=np.round(np.c_[P@a,P@b]/G).astype(int);o=np.lexsort((-(P@d),q[:,1],q[:,0]));q=q[o];first=np.r_[True,(q[1:]!=q[:-1]).any(1)];u,c=np.unique(I[o][first],return_counts=True);seen|=set(u[c>12])
    ids=[add(m[k][0],m[k][1],m[k][2],C['brain']) for k in sorted(seen)];print('brain parts seen',len(ids),'of',len(m));cord=hers('spinal_cord',C['nerve']);eye=hers('^sclera_',(250,250,250))+hers('^iris_',(70,110,150))+hers('^pupil_',(20,20,24))+hers('^(left|right)_optic_nerve$',C['nerve']);save('nerve',ids+cord+eye,32000,[('gyrus|lobe|cortex','Brain'),('lumbar_spinal|thoracic_spinal','Spinal cord'),('^sclera_L','Eye')],20)
