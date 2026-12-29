# vessels and heart of the man, in the shared frame
import os,sys,pickle,re;os.chdir('/tmp/bp');sys.path.insert(0,'/home/user/encyclo3Dia/tools/data/body');import numpy as np,pack as K
O=pickle.load(open('/tmp/bp/m.pkl','rb'))['O'];P=K.P
to=lambda V:(np.c_[V[:,0],V[:,2],-V[:,1]]-O)/1000
big=[i for i in (K.art|K.vein)-K.g('left lung','right lung')-K.g('heart') if K.vol(P[i])>1500]
hw=K.rx(r'^Wall of (ventricle|left atrium|right atrium)$');r=dict(blood=[(K.nm(i),*(lambda V,F:(to(V),F))(*K.ld(i)),i in K.art) for i in big],heart=[(K.nm(i),*(lambda V,F:(to(V),F))(*K.ld(i))) for i in hw])
r['gut']=[(K.nm(i),*(lambda V,F:(to(V),F))(*K.ld(i))) for i in K.rx('^(Stomach|Esophagus)$')]
pickle.dump(r,open('/tmp/bp/m2.pkl','wb'));print([x[0] for x in r['gut']],len(big),sum(len(b[2]) for b in r['blood']),[b[0] for b in r['blood'] if re.search('aorta|vena cava|iliac|carotid',b[0],2)][:30])
