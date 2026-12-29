# the belly wall goes round her own organs, which take more room than his
import sys,re,pickle,numpy as np
from scipy.ndimage import gaussian_filter,maximum_filter,distance_transform_edt,map_coordinates;from scipy.spatial import cKDTree
T=np.array([.0061,-.0671,.0555]);raw=pickle.load(open('/tmp/hra/f.pkl','rb'));w=pickle.load(open('/tmp/hra/w.pkl','rb'));V,F=pickle.load(open('/tmp/hra/fm.pkl','rb'))['skin']
mus=w['mus0'] if 'mus0' in w else w['mus'];w['mus0']=mus
og=np.vstack([(v[f].mean(1) if 0 else v)+T for p,v,f in raw if p[1] in('VH_F_digestive_system','VH_F_urinary_system','VH_F_reproductive_system') and not re.search('placenta|mouth|tonsil|adipose|omentum',' '.join(p))])
zc=-.03;NA,NY=72,60;y0,y1=-.12,.42;wrap=('wrap','nearest')
def pol(P):x,z=P[:,0],P[:,2]-zc;return np.arctan2(x,z),np.hypot(x,z)
def grid(P,fn,fill):
    a,r=pol(P);k=(P[:,1]>y0)&(P[:,1]<y1);g=np.full((NA,NY),fill);fn.at(g,(((a[k]+np.pi)/(2*np.pi)*NA).astype(int)%NA,((P[k,1]-y0)/(y1-y0)*NY).astype(int)),r[k]);return g
BELLY='oblique|transversus|rectus abd|linea alba'
env=maximum_filter(grid(og,np.maximum,0.),3,mode=wrap);wall=np.vstack([b for a,b,c in mus if re.search(BELLY,a,2) and not re.search('capitis|cervic|superior oblique|inferior oblique',a,2)])
inner=grid(wall,np.minimum,9.);inner=inner[tuple(distance_transform_edt(inner>8,return_distances=False,return_indices=True))]
ang=np.abs((np.arange(NA)+.5)/NA*2*np.pi-np.pi)[:,None]
push=np.clip(env+.006-inner,0,.07)*np.clip((2.-ang)/.5,0,1);push=gaussian_filter(maximum_filter(push,3,mode=wrap),1.3,mode=wrap);print('pushed out by up to mm',(push.max()*1000).round(1),'pushed cells',(push>.002).mean().round(2))
def belly(P):
    a,r=pol(P);q=map_coordinates(np.vstack([push[-2:],push,push[:2]]),[(a+np.pi)/(2*np.pi)*NA-.5+2,(P[:,1]-y0)/(y1-y0)*NY-.5],order=1,mode='constant')*(np.abs(P[:,0])<.2);return P+np.stack([np.sin(a),0*a,np.cos(a)],1)*q[:,None]
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
for i in range(3):np.add.at(N,F[:,i],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;st=cKDTree(V)
def tuck(v,gap=.004):
    for _ in range(3):
        d,i=st.query(v,k=6);n=N[i].mean(1);n/=np.linalg.norm(n,axis=1,keepdims=True);h=((v-V[i[:,0]])*n).sum(1);v=v-n*np.where(d[:,0]>.09,0,np.clip(h+gap,0,None))[:,None]
    return v
w['mus']=[(a,tuck(belly(b)) if re.search(BELLY+'|pectoralis major',a,2) and b[:,1].max()<.6 else b,c) for a,b,c in mus];pickle.dump(w,open('/tmp/hra/w.pkl','wb'))
