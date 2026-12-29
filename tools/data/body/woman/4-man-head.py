import os,sys;os.chdir('/tmp/bp');sys.path.insert(0,'/home/user/encyclo3Dia/tools/data/body');import pack as K,numpy as np,pickle
O=pickle.load(open('/tmp/bp/m.pkl','rb'))['O'];g=lambda *k:K.g(*k)
ld=lambda i:(lambda V:(np.c_[V[:,0],V[:,2],-V[:,1]]-O)/1000)(K.ld(i)[0])
r={'brain':np.vstack([ld(i) for i in g('brain')-K.art-K.vein if not __import__('re').search('tentorium|cavity|aqueduct|ventricle',K.nm(i),2)])}
for s in('Left','Right'):r[s]=np.vstack([ld(i) for i in K.rx(f'^{s} sclera$')])
for j in('upper','lower'):r[j]=np.vstack([ld(i) for i in g('tooth') if j in K.nm(i).lower()])
r['skull']={K.nm(i) for i in(g('skull')|g('tooth')|K.rx('^(Mandible|Hyoid bone)$')|K.rx('nasal|alar|concha')) if i in K.bone}
pickle.dump(r,open('/tmp/bp/head.pkl','wb'));print({k:(v.min(0).round(3),v.max(0).round(3)) for k,v in r.items() if k!='skull'},len(r['skull']))
