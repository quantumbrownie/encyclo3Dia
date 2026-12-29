import sys,re;sys.path.insert(0,'/tmp/work');exec(open('/tmp/work/fit.py').read().split('SRC=[]')[0])
from rend import draw;from PIL import Image
NUM=dict(zip('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(),range(1,13)))
# bones that both have
pairs={}
for a,k in NUM.items():
    pairs[f'{a.title()} thoracic vertebra']=[f'thoracic_vertebra_{k}']
    if 3<=k<=7:pairs[f'{a.title()} cervical vertebra']=[f'cervical_vertebra_{k}']
pairs.update({'Atlas':['cervical_vertebra_1'],'Axis':['cervical_vertebra_2'],'First lumbar vertebra':['lumbar_vertebra_1'],'Second lumbar vertebra':['lumbar_vertebra_2'],'Fifth lumbar vertebra':['lumbar_vertebra_6'],'Manubrium':['manubrium'],'Body of sternum':['sternum'],'Sacrum':['sacrum']})
HAVE=set()
for s,S in(('Left','L'),('Right','R')):pairs.update({f'{s} hip bone':[f'{q}_compact_bone_{S}' for q in('ilium','pubis','ischium') if f'{q}_compact_bone_{S}' in Fm],f'{s} femur':[f'femur_{S}'],f'{s} tibia':[f'tibia_{S}'],f'{s} fibula':[f'fibula_{S}'],f'{s} patella':[f'patella_{S}']})
X=pickle.load(open('/tmp/hra/fit.pkl','rb'));SRC,DST,OUT=X['SRC'],X['DST'],X['OUT'];H=pickle.load(open('/tmp/bp/head.pkl','rb'))
raw=pickle.load(open('/tmp/hra/f.pkl','rb'));T=np.array([.0061,-.0671,.0555]);T_=T
fb=np.vstack([v for p,v,f in raw if p[2]=='Allen_brain' ])+T
# the head: eyes, brain, teeth, top of the neck and the shape of the skin together settle where her skull goes
H['Right']=H['Right'][H['Right'][:,0]<-.012];H['Left']=H['Left'][H['Left'][:,0]>.012]
c=lambda P:(P.min(0)+P.max(0))/2
up,lo=Fm['set_of_upper_jaw_teeth'][0],Fm['set_of_lower_jaw_teeth'][0]
print('hers',fb.min(0).round(3),fb.max(0).round(3),c(Fm['sclera_L'][0]).round(3),up.min(0).round(3),up.max(0).round(3),lo.min(0).round(3),lo.max(0).round(3))
M,t,e=icp(H['brain'],fb);print('brain',e);hs=[];hd=[]
p=fps(H['brain'],120);hs.append(p);hd.append(p@M.T+t)
box=lambda P:np.array([[a,b,q] for a in(P[:,0].min(),P[:,0].max()) for b in(P[:,1].min(),P[:,1].max()) for q in(P[:,2].min(),P[:,2].max())])
for a,b in((H['Left'],Fm['sclera_L'][0]),(H['Right'],Fm['sclera_R'][0]),(H['upper'],up),(H['lower'],lo)):hs.append(box(a));hd.append(box(b))
M1,t1,e=icp(B['Atlas'],Fm['cervical_vertebra_1'][0]);p=fps(B['Atlas'],30);hs.append(p);hd.append(p@M1.T+t1)
# chin and jaw corners follow the skin of the head
head=lambda P,y:P[(P[:,1]>y)&(np.abs(P[:,0])<.12)]
Ms,ts,e=icp(head(ms,H['lower'][:,1].min()-.03),head(V,lo[:,1].min()-.03));print('head skin',e,np.linalg.svd(Ms)[1])
j=B['Mandible'];low=fps(j[j[:,1]<np.quantile(j[:,1],.4)],50);hs.append(low);hd.append(low@Ms.T+ts)
hs,hd=np.vstack(hs),np.vstack(hd);A=np.c_[hs,np.ones(len(hs))];HM=np.linalg.lstsq(A,hd,rcond=None)[0];res=hd-A@HM;print('skull fit mm',(np.sqrt((res**2).sum(1).mean())*1000).round(1))
rb=RBFInterpolator(hs,hd,kernel='linear',degree=1,smoothing=.03)
for n in H['skull']:
    if n in B:OUT[n]=rb(B[n]);
SRC.append(hs[::2]);DST.append(rb(hs[::2]))
# ribs: her lungs say how wide and deep the chest is
fl=np.vstack([v+T for p,v,f in raw if p[2]=='VH_F_lungs']);
import json,base64
d=json.load(open('/home/user/encyclo3Dia/site/data/body/lung.json'))
def nums(s):
    b=base64.b64decode(s);o=[];v=0;q=0
    for x in b:
        v|=(x&127)<<q;q+=7
        if not x&128:o.append(-(v+1)//2 if v%2 else v//2);v=0;q=0
    return np.array(o)
ml=np.cumsum(nums(d['v']).reshape(-1,3),0)*d['q']*D['S']/1000
for s in(1,-1):
    P,Q=ml[ml[:,0]*s>0],np.vstack([fl[fl[:,0]*s>0],fl[fl[:,0]*s<0]*[-1,1,1]]);M,t,e=icp(P,Q);print('lung mm',e,np.linalg.svd(M)[1].round(2),Q.min(0).round(3),Q.max(0).round(3));mid=P.mean(0);k=(P[:,0]*s>mid[0]*s-.01);p=fps(P[k],45);SRC.append(p);DST.append(p@M.T+t)
B2=pickle.load(open('/tmp/bp/m2.pkl','rb'));RV={p[-1].replace('VH_F_',''):v+T for p,v,f in raw if p[2]=='VH_F_blood_vasculature'}
P=np.vstack([b[1] for b in B2['heart']]);Q=np.vstack([v+T for p,v,f in raw if p[2]=='VH_F_heart' and re.search('atrium|ventricle$',p[-1])]);HMt=icp(P,Q);print('heart mm',HMt[2],np.linalg.svd(HMt[0])[1].round(2));p=fps(P,60);SRC.append(p);DST.append(p@HMt[0].T+HMt[1])
for a,b in(('^arch of aorta$',['aortic_arch']),('^ascending aorta$',['ascending_aorta']),('^superior vena cava$',['superior_vena_cava']),('^abdominal aorta$',['descending_aorta_b']),('^inferior vena cava$',['inferior_vena_cava_a','inferior_vena_cava_b'])):
    q=[x for x in B2['blood'] if re.match(a,x[0],2)]
    if not q:print('none',a);continue
    P=np.vstack([x[1] for x in q]);Q=np.vstack([RV[k] for k in b]);M,t,e=icp(P,Q);print(a,'mm',e.round(1),np.linalg.svd(M)[1].round(2));p=fps(P,30);SRC.append(p);DST.append(p@M.T+t)
S_,D_=np.vstack(SRC),np.vstack(DST);u,i=np.unique(S_.round(4),axis=0,return_index=True);S_,D_=S_[i],D_[i];print(len(S_))
W=RBFInterpolator(S_,D_,kernel='linear',degree=1,smoothing=.004)
def warp(P):return np.vstack([W(q) for q in np.array_split(P,len(P)//20000+1)])
pickle.dump(W,open('/tmp/hra/W.pkl','wb'))
if __name__=='__main__' and 'fit' not in sys.argv:
    t0=time.time();have=set(pairs)|{'Third lumbar vertebra','Fourth lumbar vertebra'}|{n for n in B if 'disk' in n.lower()}
    bones={}
    for x in m.values():
        if x['c']=='bone' and x['n'] not in have:bones.setdefault(x['n'],[]).append((OUT[x['n']] if x['n'] in OUT and len(OUT[x['n']])==len(x['V']) and x['V'] is B[x['n']] else warp(x['V']),x['F']))
    mus=[(x['n'],warp(x['V']),x['F']) for x in m.values() if x['c']=='mus'];
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3):np.add.at(N,F[:,i],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;st=cKDTree(V)
    def tuck(v,gap=.004):
        for _ in range(3):
            d,i=st.query(v,k=6);nn=N[i].mean(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);h=((v-V[i[:,0]])*nn).sum(1);far=d[:,0]>.09;v=v-nn*np.where(far,0,np.clip(h+gap,0,None))[:,None]
        return v
    mus=[(a,tuck(b),c) for a,b,c in mus];bones={k:[(tuck(v,.002),q) for v,q in l] for k,l in bones.items()};blood=[(a,tuck(warp(b),.005),c,d) for a,b,c,d in B2['blood']];print('took',time.time()-t0)
    pickle.dump(dict(bones=bones,mus=mus,blood=blood),open('/tmp/hra/w.pkl','wb'))
