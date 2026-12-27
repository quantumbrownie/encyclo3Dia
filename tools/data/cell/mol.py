import sys;sys.path.insert(0,'work/cell')
from cellpack import *
import gemmi,re,collections
def atoms(i,sel=None):
    s=gemmi.read_structure(f'pdb/{i}.cif');s.setup_entities();en={}
    for e in s.entities:
        for q in e.subchains:en[q]=e
    A=collections.defaultdict(list)
    for c in s[0]:
        for r in c:
            if r.is_water():continue
            e=en.get(r.subchain)
            for a in r:
                if a.element!=gemmi.Element('H'):A[(c.name,r.name,e.full_name if e and hasattr(e,'full_name') else '')].append((*a.pos.tolist(),a.name))
    return s,A
def group(i,f):
    s,A=atoms(i);G=collections.defaultdict(list)
    for (c,r,_),v in A.items():
        g=f(c,r)
        if g is not None:G[g]+=[x[:3] for x in v]
    return {k:np.array(v) for k,v in G.items()}
def blob(P,h,sg,tris,name,col,lo,hi):
    """surface around atoms, nm page units: P already in page axes (x,y up,z)"""
    n=np.ceil((hi-lo)/h).astype(int)+1;g=np.zeros(n,np.float32);np.add.at(g,tuple(np.clip(((P-lo)/h).round().astype(int),0,n-1).T),1)
    g=nd.gaussian_filter(g,sg/h);lev=.32*np.percentile(g[g>g.max()*.02],60);V,F,_,_=marching_cubes(g,lev);V=V*h+lo
    if len(F)>tris:
        k=400./np.ptp(V,0).max();W=(V*k).astype(np.float32);F=F.astype(np.int32)
        for ag in(5,7,9,11,13):
            if len(F)<tris*1.15:break
            W,F=fs.simplify(W,F,target_count=int(tris),agg=ag);W=np.asarray(W,np.float32);F=np.asarray(F,np.int32)
        V=np.array(W,float)/k
    return(name,np.c_[V[:,0],-V[:,2],V[:,1]],F[:,::-1],col)   # pack.save: (x, z, -y)
def rot(G,axis,to_=(0,1,0)):
    """turn so that `axis` points along to_"""
    a=np.array(axis,float);a/=np.linalg.norm(a);b=np.array(to_,float);b/=np.linalg.norm(b);v=np.cross(a,b);c=a@b
    if c<-.9999:M=np.diag([1.,-1,-1])
    else:K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);M=np.eye(3)+K+K@K/(1+c)
    return{k:v_@M.T for k,v_ in G.items()}
SZ=json.load(open('mol.json')) if os.path.exists('mol.json') else {}
def make(name,G,C,h,sg,tris,labels=()):
    allp=np.vstack(list(G.values()));lo=allp.min(0)-4*sg;hi=allp.max(0)+4*sg;n=sum(len(v)**.67 for v in G.values());parts=[blob(v,h,sg,max(300,tris*len(v)**.67/n),str(k),C[k],lo,hi) for k,v in G.items()]
    o,s=pack.save(name,parts);d=json.load(open(pack.OUT+name+'.json'));L=[]
    for t,ks in labels:
        P=np.vstack([G[k] for k in ks]);L.append([t,*np.round((P.mean(0)-o)/s,4).tolist()])
    d['l']=L;json.dump(d,open(pack.OUT+name+'.json','w'),separators=(',',':'));SZ[name]=s*1e-10;json.dump(SZ,open('mol.json','w'))
if __name__=='__main__':
    w=sys.argv[1:];do=lambda n:not w or n in w
    if do('info'):
        for i in('6QZP','8H9S','1KX5'):
            s,_=atoms(i);print(i,[(e.name,e.polymer_type.name,[c for c in s[0].get_all_residue_names()][:0],e.subchains[:4],len(e.full_sequence)) for e in s.entities if e.entity_type.name=='Polymer'][:90])
            b=gemmi.cif.read(f'pdb/{i}.cif').sole_block();print([(r[0],r[1][:40]) for r in b.find('_entity.',['id','pdbx_description'])][:90])
            print([(r[0],r[1]) for r in b.find('_entity_poly.',['entity_id','pdbx_strand_id'])][:90])
    if do('ribosome'):
        G=group('6QZP',lambda c,r:'trna' if c=='S6' else ('lr' if c in('L5','L7','L8') else 'sr' if c=='S2' else 'lp' if c[0]=='L' else 'sp' if c[0]=='S' else None) if (r in('A','C','G','U','PSU','OMG','OMC','OMU','A2M','5MC','1MA','6MZ','UR3','UY1','MA6','B8N','4AC','G7M','C4J') or c not in('L5','L7','L8','S2','S6')) else None)
        ax=np.vstack([G['lr'],G['lp']]).mean(0)-np.vstack([G['sr'],G['sp']]).mean(0);G=rot(G,ax)
        make('ribosome',G,dict(lr=(120,150,214),lp=(70,96,176),sr=(250,200,120),sp=(222,140,60),trna=(110,220,150)),2.2,2.4,90000,[('Large half',['lr']),('Small half',['sr']),('tRNA, bringing the next piece',['trna'])])
    if do('nucleosome'):
        G=group('1KX5',lambda c,r:{'I':'d1','J':'d2','A':'h3','E':'h3','B':'h4','F':'h4','C':'ha','G':'ha','D':'hb','H':'hb'}[c] if r not in('MN','CL') else None)
        P=np.vstack([G['d1'],G['d2']]);ax=np.linalg.svd(P-P.mean(0),full_matrices=False)[2][2];G=rot(G,ax,(.35,.45,1));make('nucleosome',G,dict(d1=(255,214,90),d2=(250,150,70),h3=(90,140,230),h4=(90,200,150),ha=(200,110,200),hb=(230,100,110)),1.0,1.25,70000,[('DNA',['d1']),('Histone proteins',['h3','h4','ha','hb'])])
    if do('atp'):
        def f(c,r):
            if r in('CDL','LHG','LPP','ATP','ADP','MG','PCF','LMT','PX4','LP3','CRT') or len(r)<3:return None
            return {'A':'a','B':'a','C':'a','D':'b','E':'b','F':'b','G':'g','H':'g','I':'g'}.get(c,'c' if c.isdigit() else 's')
        G=group('8H9S',f);ax=np.vstack([G['a'],G['b']]).mean(0)-G['c'].mean(0);G=rot(G,ax);make('atp-synthase',G,dict(a=(236,110,100),b=(250,196,90),g=(120,220,160),c=(110,150,240),s=(200,170,220)),1.5,1.7,80000,[('Makes ATP',['a','b']),('Turning axle',['g']),('Rotor in the membrane',['c'])])
    if do('hb'):
        G=group('1A3N',lambda c,r:'heme' if r=='HEM' else {'A':'a1','C':'a2','B':'b1','D':'b2'}[c]);make('haemoglobin',G,dict(a1=(226,84,84),a2=(240,130,110),b1=(120,120,214),b2=(90,160,226),heme=(255,220,90)),.7,1.0,48000,[('Haem, which holds the oxygen',['heme']),('Alpha chains',['a1','a2']),('Beta chains',['b1','b2'])])
    if do('pore'):
        s=gemmi.read_structure('pdb/7R5J.cif');s.setup_entities();m=gemmi.make_assembly(s.assemblies[0],s[0],gemmi.HowToNameCopiedChain.Dup);Q=np.array([a.pos.tolist() for c in m for r in c for a in r if a.name in('CA',)]);print('residues',len(Q),np.ptp(Q,0))
        cen=Q.mean(0);Q=Q-cen;w=np.linalg.eigh(np.cov(Q.T))[1];ax=w[:,0] if 1 else 0;x=Q@ax;t=Q-np.outer(x,ax);rr=np.linalg.norm(t,axis=1);print('radius',np.percentile(rr,[1,50,99]),'height',np.ptp(x))
        k=np.where(rr<430,'in',np.where(x>70,'top',np.where(x<-70,'bot','mid')));G={q:Q[k==q] for q in('in','top','bot','mid')}
        G={k:np.array(v) for k,v in G.items()};print({k:len(v) for k,v in G.items()},[np.ptp(np.vstack(list(G.values()))[:,i]) for i in range(3)])
        G=rot(G,ax);make('nuclear-pore',G,{'in':(250,206,120),'top':(120,150,236),'bot':(110,200,190),'mid':(206,130,206)},6.5,6.5,90000,[('Outer ring',['top']),('Inner ring',['in'])])
