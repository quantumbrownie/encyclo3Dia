from pack import *
from skimage.measure import marching_cubes
from scipy import ndimage as nd
skin=[i for i in KEEP if nm(i)=='Skin'][0];b=np.array(P[skin]['b']);print('skin box',b)
O=np.array([(b[0,0]+b[1,0])/2,(b[0,2]+b[1,2])/2,-(b[0,1]+b[1,1])/2]);S=b[1,2]-b[0,2];print('height',S)
one=lambda r:{i for i in KEEP if re.fullmatch(r,nm(i),re.I)}
org={}
def add(r,c):
    for i in one(r):org[i]=C[c]
add(r'Hepatovenous segment .*|Caudate lobe of liver','liver');add('Stomach','stomach');add(r'(Proximal|Middle|Distal) part of (jejunum|ileum)|Duodenum|Ileocecal junction','small');add(r'(Ascending|Transverse|Descending|Sigmoid) colon|Rectum|Cecum|Appendix','large');add(r'(Left|Right) kidney','kidney');add('Urinary bladder|(Left|Right) ureter','blad');add('Spleen','spleen');add('Parenchyma of pancreas','panc');add('Gallbladder','gall');add(r'(Left|Right) lobe of thymus','thymus');add('Esophagus','eso');add(r'(Left|Right) adrenal gland','adr');add('Tongue','tongue')
air=(rx(r'bronch|trachea')-rx('arter|vein|segment of'))-art-vein-pulA-pulV
for i in air:org[i]=C['trach']
print('missing organs?',sorted({nm(i) for i in org})[:60])
# lung outlines: fill out around the airways and vessels of each side
def shell(side):
    ids=[i for i in E['right lung' if side>0 else 'left lung'] if i in KEEP];pts=np.vstack([ld(i)[0] for i in ids]);h=4.;lo=pts.min(0)-44
    n=np.ceil((pts.max(0)+44-lo)/h).astype(int);v=np.zeros(n,bool);k=((pts-lo)/h).astype(int);v[tuple(k.T)]=1
    d=nd.distance_transform_edt(~v)*h;f=d<30;f=nd.distance_transform_edt(f)*h>19;f=nd.gaussian_filter(f.astype(float),1.6)
    lb,n=nd.label(f>.5);sz=np.bincount(lb.ravel());sz[0]=0;f=np.where((lb==sz.argmax())|(f<=.5),f,0);V,F,_,_=marching_cubes(f,.5);V=V*h+lo;V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=3000);return('lung',np.array(V,float),np.array(F)[:,::-1],C['lung'])
LUNG=[shell(1),shell(-1)];print('lung mm',[np.round(np.ptp(l[1],0)) for l in LUNG])
hw=rx(r'^Wall of (ventricle|left atrium|right atrium)$');hv=rx('leaflet|cusp of|papillary');cor=(g('heart')&(art|vein))|rx('coronary|cardiac vein|interventricular')&KEEP
a_,b_=(lambda B:(B[:,0].min(0),B[:,1].max(0)))(np.array([P[i]['b'] for i in hw]))
hv={i for i in hv if (np.array(P[i]['b'][0])>a_-9).all() and (np.array(P[i]['b'][1])<b_+9).all()}
hc=lambda i:C['wall'] if i in hw else C['valve'] if i in hv else None
eyes=g('left eyeball','right eyeball')|rx(r'(sclera|cornea|iris|lens)$')
def eyec(i):
    n=nm(i).lower();return (250,250,250) if 'sclera' in n else (70,110,150) if 'iris' in n else (196,222,240) if 'lens' in n else (196,92,64) if 'choroid' in n else (20,20,24) if 'vitreous' in n else (210,225,235)
eyebody=rx(r'(sclera|iris)$')

def cord():
    pts=[]
    vt=[i for i in KEEP if re.search(r'vertebra$|^Atlas$|^Axis$',nm(i),re.I)]
    for i in vt:
        V,F=ld(i);
        import trimesh
        m=trimesh.Trimesh(V,F,process=False);x0=0;z0=(V[:,2].min()+V[:,2].max())/2
        best=None
        for dz in np.linspace(-.25,.35,9)*np.ptp(V[:,2]):
            sec=m.section(plane_origin=[0,0,z0+dz],plane_normal=[0,0,1])
            if sec is None:continue
            q=np.vstack([sec.vertices]);q=q[abs(q[:,0])<7]
            y=np.sort(q[:,1]);
            if len(y)<4:continue
            gaps=np.diff(y);k=gaps.argmax()
            if gaps[k]>9 and gaps[k]<34 and (best is None or gaps[k]<best[2]):best=(z0+dz,(y[k]+y[k+1])/2,gaps[k])
        if best:pts.append(best)
    pts=np.array(sorted(pts,reverse=True));print('canal',len(vt),len(pts),np.round(pts[:3]),np.round(pts[-3:]));return pts
def tube(c,r,n=10):
    V=[];F=[]
    for k,(p,q) in enumerate(zip(c,r)):
        for j in range(n):
            a=j/n*2*np.pi;V.append([p[0]+q*1.15*np.cos(a),p[1]+q*np.sin(a),p[2]])
    for k in range(len(c)-1):
        for j in range(n):
            a=k*n+j;b=k*n+(j+1)%n;F+=[[a,b,a+n],[b,b+n,a+n]]
    return np.array(V,float),np.array(F)[:,::-1]
def spinal():
    p=cord();z=np.linspace(1512,p[-1,0],90);from_=np.interp(z[::-1],p[::-1,0],p[::-1,1])[::-1];y=nd.gaussian_filter1d(from_,2.5);top=ld(next(i for i in KEEP if nm(i)=='Medulla oblongata'))[0];mz=top[:,2].min();my=top[top[:,2]<mz+6][:,1].mean();z[0]=mz+4;y[0]=my;y[1:6]=my+(y[6]-my)*np.arange(1,6)/6
    L1=1512-(1512-p[-1,0])*.0;end=np.interp(.74,[0,1],[z[0],z[-1]]);r=np.where(z>end,5.2,5.2*np.clip(1-(end-z)/60,.42,1));V,F=tube(np.c_[np.zeros(90),y,z],r);return('cord',V,F,C['nerve'])
def lab(L,ids_all,o,s):
    out=[]
    for r,t,*pg in L:
        q=[i for i in ids_all if re.search(r,nm(i),re.I)]
        if not q:print('no label',r);continue
        A=np.vstack([ld(i)[0] for i in q]);c=turn(np.array([A[:,0],A[:,2],-A[:,1]]).T);m=(c.max(0)+c.min(0))/2;m=(c.mean(0)+m)/2;m=(m-o)/s;out.append([t,*np.round(m,4).tolist(),*(pg or [])])
    return out
LOBE={'frontal':(224,132,118),'parietal':(238,186,120),'temporal':(150,176,120),'occipital':(140,150,200)}
def brainc(i):
    n=nm(i).lower()
    if re.search('frontal|precentral|orbital gyrus',n):return LOBE['frontal']
    if re.search('parietal|postcentral|angular|supramarg|precuneus',n):return LOBE['parietal']
    if re.search('temporal|fusiform|hippocamp',n):return LOBE['temporal']
    if re.search('occipital|cuneus|lingual',n):return LOBE['occipital']
    if 'cerebell' in n:return (196,140,170)
    if re.search('pons|medulla|midbrain|collic',n):return (214,190,120)
    if 'white matter' in n or 'callosum' in n or 'capsule' in n:return (244,236,222)
    if 'cingulate' in n or 'insula' in n:return (214,150,160)
    return (190,130,140)
def cut(M,lo,hi):
    o=[]
    for i,V,F,c in M:
        k=((V>lo)&(V<hi)).all(1);F=F[k[F].all(1)]
        if len(F)>3:u,v=np.unique(F.ravel(),return_inverse=True);o.append((i,V[u],v.reshape(-1,3),c))
    return o
def bbox(ids):
    b=np.array([P[i]['b'] for i in ids]);return b[:,0].min(0),b[:,1].max(0)
if __name__=='__main__':
    which=sys.argv[1:]
    def do(n):return not which or n in which
    META=json.load(open('meta.json')) if os.path.exists('meta.json') else {}
    big=lambda s,m:[i for i in s if vol(P[i])>m]
    left=lambda r:r'^left '+r
    if do('skin'):save('skin',mesh([skin]+[i for i in rx('^External ear$')],26000,lambda i:(224,172,140)),O,S)
    if do('bone'):save('bone',mesh(bone,64000),O,S,lab([('^(Frontal|Left parietal) bone','Skull','skull'),('^Mandible','Jaw','skull'),('^left clavicle','Collarbone'),('^left scapula','Shoulder blade'),('^Body of sternum','Breastbone'),('^left (seventh|eighth) rib','Ribs'),('lumbar vertebra','Spine'),('^left hip bone','Hip bone'),('^left humerus','Humerus'),('^left radius','Radius'),('^left ulna','Ulna'),('^left femur','Thigh bone (femur)'),('^left patella','Kneecap'),('^left tibia','Shinbone (tibia)'),('^left fibula','Fibula'),('^left calcaneus','Heel bone'),('^right (capitate|third metacarpal)','27 bones in each hand')],bone,O,S))
    if do('muscle'):save('muscle',mesh(mus,66000,mind=20),O,S,lab([('part of left deltoid','Deltoid'),('part of left pectoralis major','Pectoralis major'),('left biceps brachii','Biceps'),('left triceps','Triceps'),('left rectus abdominis','Abdominals'),('left external oblique','External oblique'),('left (rectus femoris|vastus medialis)','Quadriceps'),('left biceps femoris','Hamstrings'),('head of left gastrocnemius','Calf'),('left calcaneal tendon','Achilles tendon'),('left gluteus maximus','Gluteus maximus'),('left latissimus','Latissimus dorsi'),('part of left trapezius','Trapezius'),('left masseter','Masseter'),('left sartorius','Sartorius'),('left tibialis anterior','Tibialis anterior'),('left (brachioradialis|flexor carpi radialis)','Forearm muscles'),('left sternocleido','Sternocleidomastoid')],mus,O,S))
    if do('blood'):save('blood',mesh(big((art|vein)-g('left lung','right lung')-g('heart'),1500),52000,mind=14),O,S,lab([('^arch of aorta','Aorta'),('^superior vena cava','Superior vena cava'),('^inferior vena cava','Inferior vena cava'),('^left common carotid','Carotid artery'),('^left brachial artery','Brachial artery'),('^left femoral artery','Femoral artery'),('^(left great saphenous|great saphenous)','Great saphenous vein'),('left radial artery','Radial artery'),('left (internal|external) jugular','Jugular vein'),('left (anterior|posterior) tibial artery','Tibial arteries')],art|vein,O,S)+lab([('^Wall of ventricle','Heart','heart')],hw,O,S))
    if do('organ'):save('organ',mesh(list(org),32000,lambda i:org[i],mind=30),O,S,lab([('Hepatovenous segment (V|VI|VIII)$','Liver','digestive-system'),('^Stomach','Stomach','digestive-system'),('(jejunum|ileum)$','Small intestine','digestive-system'),('^(ascending|transverse|descending) colon','Large intestine','digestive-system'),('^left kidney','Kidney','kidneys'),('^Urinary bladder','Bladder','kidneys'),('^Spleen','Spleen'),('^Parenchyma','Pancreas','digestive-system'),('^Trachea','Windpipe','lungs'),('left lobe of thymus','Thymus'),('^Gallbladder','Gallbladder','digestive-system')],org,O,S)+[['Lungs',.05,.24,.02,'lungs']]+lab([('^Wall of ventricle','Heart','heart')],hw,O,S))
    if do('heartin'):save('heartin',cut(mesh([i for i in KEEP if i in hw or i in cor],9000,hc,mind=12),bbox(hw)[0]-5,bbox(hw)[1]+5),O,S)
    if do('lung'):save('lung',LUNG,O,S)
    if do('nerve'):save('nerve',mesh(nerv|eyebody,32000,lambda i:eyec(i) if i in eyebody else C['brain'] if i in g('brain') else C['nerve'])+[spinal()],O,S,lab([('gyrus$','Brain','brain'),('^Cerebellum','Cerebellum','brain'),('^left sclera','Eye','eye')],nerv|eyebody,O,S)+[['Spinal cord',0,.2,-.03]])
    def organ(name,M,L,ids,front=None):
        o,s=save(name,M,labels=None);d=json.load(open(OUT+name+'.json'));d['l']=lab(L,ids,o,s);json.dump(d,open(OUT+name+'.json','w'),separators=(',',':'));META[name]=round(float(s),1);o_=np.array([-o[2],o[1],o[0]]) if ROT[0] else o;META[name+'_at']=[round(float(v)/1000,5) for v in (o_-O)];print(name,'mm',round(s))
    if do('heart'):
        a,b=bbox(hw);gv=rx(r'^(arch of aorta|ascending aorta|pulmonary trunk|superior vena cava|inferior vena cava|descending aorta|(left|right) pulmonary artery|trunk of (left|right) pulmonary artery|brachiocephalic artery|left common carotid artery|left subclavian artery|(left|right) (superior|inferior) pulmonary vein)$')|{i for i in pulA|pulV if vol(P[i])>2500 and (np.array(P[i]['b'][0])<b+8).all() and (np.array(P[i]['b'][1])>a-8).all() and not re.search('segment|lobar|basal|intercost|bronch',nm(i),re.I)}
        M=mesh([i for i in hw]+list(hv),26000,hc)+cut(mesh([i for i in cor if i not in gv],9000,mind=16),a-6,b+6)+cut(mesh([i for i in gv if i not in cor],12000),a-[14,16,16],b+[14,16,46]);organ('heart',M,[('^Wall of ventricle','Ventricles'),('^Wall of left atrium','Left atrium'),('^Wall of right atrium','Right atrium'),('^arch of aorta','Aorta'),('^pulmonary trunk','Pulmonary artery'),('^superior vena cava','Superior vena cava'),('leaflet of mitral','Mitral valve'),('leaflet of tricuspid','Tricuspid valve'),('cusp of aortic','Aortic valve'),('^Trunk of anterior interventricular','Coronary artery')],KEEP)
    if do('brain'):
        ids=[i for i in g('brain')|rx('^(Corpus callosum|Medulla oblongata|Pons|Midbrain|Cerebellum|White matter.*)$') if i not in art and i not in vein and not re.search('tentorium|cavity|aqueduct|ventricle',nm(i),re.I)]
        organ('brain',mesh(ids,62000,brainc,mind=60),[('frontal gyrus$','Frontal lobe'),('superior parietal','Parietal lobe'),('middle temporal','Temporal lobe'),('occipital lobe','Occipital lobe'),('^Cerebellum','Cerebellum'),('^(Pons|Medulla)','Brainstem'),('^Corpus callosum','Corpus callosum'),('thalamus$','Thalamus'),('left hippocampus','Hippocampus'),('left precentral','Movement (motor cortex)')],ids)
    if do('lungs'):
        za=min(P[i]['b'][0][2] for i in air);v=[i for i in (pulA|pulV) if vol(P[i])>150 and P[i]['b'][1][2]>za-12];organ('lungs',mesh(list(air),20000,lambda i:C['trach'],mind=30)+mesh(v,34000,mind=16),[('^Trachea','Windpipe'),('^right main bronchus','Right main airway'),('^pulmonary trunk','Pulmonary artery'),('^left superior pulmonary vein|left superior.*vein','Pulmonary vein')],set(air)|pulA|pulV)
        d=json.load(open(OUT+'lungs.json'));A=np.concatenate([[P[i]['b'][0],P[i]['b'][1]] for i in list(air)+v]);save('lungs-shell',LUNG,*[ (lambda lo,hi:(np.array([(lo[0]+hi[0])/2,(lo[2]+hi[2])/2,-(lo[1]+hi[1])/2])))(A.min(0),A.max(0)),META['lungs']])
    if do('gut'):
        ids=[i for i in org if re.search('Hepato|liver|stomach|jejunum|ileum|duoden|ileocecal|colon|rectum|cecum|appendix|pancreas|gallbl|esoph|tongue',nm(i),re.I)];organ('gut',mesh(ids,52000,lambda i:org[i],mind=80),[('Hepatovenous segment (V|VI|VIII)$','Liver'),('^Stomach','Stomach'),('^Esophagus','Oesophagus'),('(jejunum|ileum)$','Small intestine'),('^transverse colon','Large intestine'),('^Parenchyma','Pancreas'),('^Gallbladder','Gallbladder'),('^Appendix$','Appendix'),('^Rectum','Rectum'),('^Tongue','Tongue')],ids)
    if do('kidneys'):
        ids=[i for i in org if re.search('kidney|ureter|bladder$|adrenal',nm(i),re.I) and 'Gall' not in nm(i)];a,b=bbox(ids);v=rx('renal (artery|vein)|^abdominal aorta$|^inferior vena cava$')
        organ('kidneys',mesh(ids,14000,lambda i:org[i])+cut(mesh(v,12000,mind=60),a-[9,60,-60],b+[9,60,12]),[('^left kidney','Left kidney'),('^right kidney','Right kidney'),('^left ureter','Ureter'),('^urinary bladder','Bladder'),('^left adrenal','Adrenal gland'),('^abdominal aorta','Aorta'),('trunk of right renal artery','Renal artery')],set(ids)|v)
    if do('eye'):
        em=[i for i in g('extra-ocular muscle') if re.search('^left',nm(i),re.I)];ids=list(g('left eyeball'))+list(rx('^left optic nerve$'))
        ROT[0]=1;sc=np.array(P[next(i for i in ids if nm(i)=='Left sclera')]['b']).mean(0)
        inn=lambda M:[(i,(sc+(V-sc)*.965 if 'horoid' in nm(i) else V),F,c) for i,V,F,c in M]
        organ('eye',inn(mesh([i for i in ids if not re.search('cornea|vitreous|chamber',nm(i),re.I)],40000,lambda i:eyec(i) if 'nerve' not in nm(i) else C['nerve']))+mesh(em,9000),[('left lens$','Lens'),('left iris','Iris'),('left sclera','Sclera (the white)'),('left optic nerve','Optic nerve'),('left lateral rectus','Eye muscles'),('left choroid','Retina and choroid')],set(ids)|set(em));ROT[0]=0
    if do('skull'):
        ids=[i for i in (g('skull')|g('tooth')|rx('^(Mandible|Hyoid bone)$')) if i in bone];pal=[(236,224,200),(226,206,170),(214,196,176),(240,214,182),(222,214,190)]
        organ('skull',mesh(ids,56000,lambda i:C['tooth'] if i in g('tooth') else pal[zlib.crc32(nm(i).replace('Left','').replace('Right','').encode())%5],mind=60),[('^Frontal bone','Frontal bone'),('^left parietal bone','Parietal bone'),('^Occipital bone','Occipital bone'),('^left temporal bone','Temporal bone'),('^left zygomatic','Cheekbone'),('^left maxilla','Upper jaw'),('^Mandible','Lower jaw'),('^left nasal bone','Nasal bone')],ids)
    json.dump(META,open('meta.json','w'));print(META)
