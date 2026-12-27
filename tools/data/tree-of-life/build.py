import json,re,math,sys
sys.setrecursionlimit(9000)
D=json.load(open('tree.json'));T={r[0]:r for r in D['tips']}
s=D['nwk'].strip().rstrip(';');pos=0
class N:
    def __init__(o):o.ch=[];o.name='';o.up=None;o.age=None;o.tip=None;o.end=0
def parse():
    global pos
    n=N()
    if s[pos]=='(':
        pos+=1
        while True:
            c=parse();c.up=n;n.ch.append(c)
            if s[pos]==',':pos+=1;continue
            pos+=1;break
    if s[pos:pos+1]=="'":
        e=pos+1
        while True:
            e=s.index("'",e)
            if s[e+1:e+2]=="'":e+=2;continue
            break
        n.name=s[pos+1:e];pos=e+1
    else:
        m=re.match(r'[^,()]*',s[pos:]);n.name=m.group(0);pos+=len(n.name)
    return n
R=parse()
# a species that sits inside the tree as an inner node becomes a tip
byid={}
def walk(n):
    yield n
    for c in list(n.ch):yield from walk(c)
for n in list(walk(R)):
    m=None if n.name.startswith('mrca') else re.search(r'ott(\d+)$',n.name)
    if m and int(m.group(1)) in T:
        i=int(m.group(1))
        if n.ch: c=N();c.up=n;c.tip=T[i];n.ch.append(c);byid[i]=c
        else:n.tip=T[i];byid[i]=n
lbl={n.name:n for n in walk(R)}
for k,v in (D['broken'] or {}).items():
    i=int(k[3:]);h=lbl.get(v) or next((n for n in lbl.values() if v in n.name),None)
    if not h:print('lost',k,v,T.get(i));continue
    # beside the node, under the same parent
    c=N();c.tip=T[i];c.up=h;h.ch.append(c);byid[i]=c
def prune(n):
    for c in list(n.ch):prune(c)
    n.ch=[c for c in n.ch if c.ch or c.tip]
    if len(n.ch)==1 and n.up:
        c=n.ch[0];c.up=n.up;n.up.ch[n.up.ch.index(n)]=c
prune(R)
while len(R.ch)==1:R=R.ch[0];R.up=None
print('root groups',[len(c.ch) for c in R.ch])
sp={T[i][1]:n for i,n in byid.items() if n.up}
print('tips',len(sp),'missing',[T[i][1] for i in T if i not in byid or not byid[i].up])
def anc0(n):
    o=[]
    while n:o.append(n);n=n.up
    return o
# complex cells grew out of the Archaea: hang them beside Sulfolobus's line
hs=next(n for k,n in sp.items() if k.startswith('Homo '));su=next(n for k,n in sp.items() if k.startswith('Sulfolobus'))
ah,as_=anc0(hs),anc0(su);com=next(x for x in ah if any(x is y for y in as_));euk=ah[[x is com for x in ah].index(True)-1]
com.ch.remove(euk);j=N();j.up=su.up;su.up.ch[su.up.ch.index(su)]=j;su.up=j;j.ch=[su,euk];euk.up=j
if len(com.ch)==1:
    c=com.ch[0];c.up=com.up
    if com.up:com.up.ch[com.up.ch.index(com)]=c
    else:R=c
def anc(n):
    o=[]
    while n:o.append(n);n=n.up
    return o
def key(k):
    m=[x for x in sp if x.startswith(k)]
    if len(m)!=1:raise SystemExit(('name',k,m))
    return sp[m[0]]
def mrca(a,b):
    A=anc(key(a));B=set(map(id,anc(key(b))))
    return next(x for x in A if id(x) in B)
C="""Escherichia|Homo|4200
Escherichia|Thermus|3500
Escherichia|Bacillus|3400
Escherichia|Prochlorococcus|3200
Escherichia|Bacteroides|3000
Escherichia|Borrelia|3050
Escherichia|Helicobacter|2600
Escherichia|Rickettsia|2200
Escherichia|Vibrio|900
Escherichia|Salmonella|120
Rickettsia|Agrobacterium|1700
Bacillus|Staphylococcus|1400
Bacillus|Clostridium|2700
Bacillus|Lactobacillus|1700
Streptomyces|Mycobacterium|1700
Prochlorococcus|Nostoc|2300
Methanocaldococcus|Sulfolobus|3500
Methanocaldococcus|Halobacterium|3200
Homo|Sulfolobus|2700
Homo|Arabidopsis|1650
Homo|Amoeba|1450
Dictyostelium|Amoeba|1200
Homo|Saccharomyces|1250
Homo|Monosiga|950
Homo|Amphimedon|760
Homo|Mnemiopsis|780
Homo|Aurelia|680
Homo|Drosophila|630
Homo|Strongylocentrotus|605
Homo|Branchiostoma|565
Homo|Ciona|550
Homo|Petromyzon|505
Homo|Carcharodon|462
Homo|Danio|429
Homo|Latimeria|413
Homo|Neoceratodus|408
Homo|Xenopus|352
Homo|Gallus|319
Homo|Ornithorhynchus|180
Homo|Macropus|160
Homo|Loxodonta|99
Homo|Canis|94
Homo|Mus |87
Homo|Tupaia|82
Homo|Lemur|74
Homo|Tarsius|69
Homo|Cebus|43
Homo|Macaca|29
Homo|Hylobates|19.5
Homo|Pongo|15.2
Homo|Gorilla|8.6
Homo|Pan |6.4
Gallus|Crocodylus|245
Gallus|Struthio|108
Gallus|Chelonia|261
Gallus|Sphenodon|280
Sphenodon|Python|250
Gekko|Python|190
Python|Varanus|167
Python|Naja|90
Chelonia|Chelonoidis|95
Gallus|Anas|78
Gallus|Columba|88
Columba|Corvus|66
Aptenodytes|Diomedea|61
Aptenodytes|Corvus|64
Melopsittacus|Corvus|60
Corvus|Taeniopygia|44
Corvus|Menura|47
Struthio|Dromaius|79
Dromaius|Apteryx|66
Xenopus|Ambystoma|292
Xenopus|Ichthyophis|315
Xenopus|Litoria|204
Danio|Gadus|224
Danio|Acipenser|345
Danio|Lepisosteus|315
Danio|Anguilla|250
Salmo |Gadus|206
Gadus|Thunnus|148
Thunnus|Hippocampus|110
Carcharodon|Callorhinchus|399
Carcharodon|Manta|270
Carcharodon|Rhincodon|180
Petromyzon|Eptatretus|460
Strongylocentrotus|Acanthaster|490
Strongylocentrotus|Saccoglossus|560
Drosophila|Caenorhabditis|600
Drosophila|Hypsibius|590
Drosophila|Limulus|545
Limulus|Latrodectus|490
Latrodectus|Pandinus|440
Drosophila|Scolopendra|525
Drosophila|Homarus|510
Drosophila|Daphnia|490
Homarus|Euphausia|390
Drosophila|Ischnura|405
Drosophila|Locusta|370
Drosophila|Magicicada|360
Drosophila|Apis|344
Drosophila|Tribolium|327
Drosophila|Danaus|290
Drosophila|Aedes|245
Apis|Solenopsis|155
Periplaneta|Locusta|350
Octopus|Drosophila|615
Octopus|Dugesia|585
Octopus|Lumbricus|570
Octopus|Helix|545
Octopus|Nautilus|417
Octopus|Architeuthis|275
Helix|Crassostrea|535
Aurelia|Acropora|620
Aurelia|Hydra|570
Arabidopsis|Chondrus|1450
Chondrus|Porphyra|1050
Arabidopsis|Chlamydomonas|950
Chlamydomonas|Volvox|230
Arabidopsis|Marchantia|490
Arabidopsis|Selaginella|430
Arabidopsis|Pteridium|400
Pteridium|Equisetum|372
Arabidopsis|Pinus|330
Pinus|Ginkgo|290
Ginkgo|Cycas|270
Pinus|Sequoiadendron|250
Arabidopsis|Amborella|190
Arabidopsis|Nymphaea|180
Arabidopsis|Magnolia|158
Arabidopsis|Oryza|154
Oryza|Phalaenopsis|125
Oryza|Musa|108
Oryza|Zea|50
Arabidopsis|Helianthus|118
Arabidopsis|Vitis|117
Arabidopsis|Eucalyptus|112
Arabidopsis|Quercus|110
Quercus|Phaseolus|102
Quercus|Rosa|104
Phaseolus|Acacia|65
Rosa|Malus|80
Helianthus|Solanum|104
Solanum|Coffea|85
Helianthus|Carnegiea|112
Arabidopsis|Thalassiosira|1600
Thalassiosira|Macrocystis|650
Thalassiosira|Phytophthora|850
Thalassiosira|Plasmodium|1350
Plasmodium|Paramecium|1150
Plasmodium|Toxoplasma|650
Saccharomyces|Allomyces|900
Saccharomyces|Rhizopus|760
Saccharomyces|Agaricus|660
Saccharomyces|Penicillium|590
Penicillium|Neurospora|400
Agaricus|Armillaria|125
Canis|Felis|54
Canis|Ursus|44
Ursus|Phoca|40
Felis|Crocuta|37
Felis|Panthera|11
Canis|Equus|78
Canis|Bos|80
Canis|Erinaceus|89
Equus|Diceros|56
Bos|Sus|64
Bos|Camelus|66
Bos|Balaenoptera|58
Hippopotamus|Balaenoptera|54
Balaenoptera|Tursiops|37
Bos|Giraffa|27
Mus |Oryctolagus|79
Mus |Hydrochoerus|71
Loxodonta|Orycteropus|79
Loxodonta|Trichechus|64
Loxodonta|Bradypus|97
Bradypus|Dasypus|68
Ornithorhynchus|Tachyglossus|48
Macropus|Didelphis|78
Macropus|Sarcophilus|65
Macropus|Phascolarctos|54
Phascolarctos|Vombatus|37"""
R.age=4200
for l in C.splitlines():
    a,b,t=l.split('|')
    try:n=mrca(a,b)
    except SystemExit as e:print('skip',e);continue
    t=float(t)
    if n.age is not None and n.age!=t and n is not R:print('same node',a,b,t,'already',n.age);continue
    n.age=t
for n in walk(R):
    if n.tip:n.age=0
def low(n):return n.age if n.age is not None else max(low(c) for c in n.ch)
def depth(n):return 0 if n.age is not None else 1+max(depth(c) for c in n.ch)
def fix(n):
    for c in n.ch:
        if c.tip:continue
        lo=max([low(q) for q in c.ch]+[0])
        if c.age is None:
            k=depth(c);x=max(lo,3)
            c.age=n.age*(x/n.age)**(1/(k+1)) if x<n.age else n.age*.97
        if c.age>=n.age:print('clash',c.name[:30],c.age,n.age);c.age=n.age*.97
        fix(c)
fix(R)
# extinct groups: split from the line leading to a living species, and died out
X=[('Gallus','Tyrannosaurus',195,66,8,'tyrannosaurus'),('Gallus','Long-necked dinosaurs',232,66,6,''),('Gallus','Horned and armoured dinosaurs',238,66,6,'triceratops'),('Gallus','Pterosaurs',244,66,7,''),('Gallus','Ichthyosaurs',292,90,5,''),('Gallus','Plesiosaurs',270,66,5,''),('Homo','Dimetrodon',306,270,6,''),('Homo','Tiktaalik',384,372,7,''),('Homo','Placoderms',470,359,6,''),('Homo','Neanderthals',.6,.04,7,''),('Limulus','Trilobites',532,252,9,''),('Octopus','Ammonites',408,66,8,''),('Drosophila','Anomalocaris',550,485,7,''),('Homo','Dickinsonia',650,545,6,''),('Carcharodon carcharias','Megalodon',95,3.6,6,'megalodon'),('Loxodonta','Woolly mammoth',6.5,.004,7,'woolly-mammoth'),('Vombatus','Diprotodon',25,.04,5,'diprotodon'),('Sarcophilus','Thylacine',38,.0001,5,''),('Selaginella','Scale trees',385,255,6,''),('Columba','Dodo',24,.0003,6,''),('Ischnura','Giant griffinflies',345,275,5,'')]
import copy
ENT={e['id'] for e in json.load(open('site/data/entries.json'))}
for a,nm,t,e,p,i in X:
    n=key(a)
    while n.up and n.up.age<t:n=n.up
    u=n.up;assert u and u.age>t>n.age,(nm,t,n.age,u and u.age)
    m=N();m.age=t;m.up=u;u.ch[u.ch.index(n)]=m;n.up=m;x=N();x.up=m;x.age=e;x.end=e;x.tip=[0,nm,nm,p,nm];x.dead=1;x.ent=i;m.ch=[n,x]
    if i and i not in ENT:print('no entry',i,[q for q in ENT if q[:4]==i[:4]])
# groups named on the map: MRCA, colour, label
G=[('Escherichia','Thermus','Bacteria',0,10),('Methanocaldococcus','Sulfolobus','Archaea',1,8),('Homo','Arabidopsis','Complex cells',2,9),('Thalassiosira','Plasmodium','Algae and single-celled relatives',2,3),('Arabidopsis','Chlamydomonas','Green plants',3,8),('Arabidopsis','Marchantia','Land plants',3,7),('Arabidopsis','Amborella','Flowering plants',3,8),('Saccharomyces','Allomyces','Fungi',4,8),('Homo','Amphimedon','Animals',5,10),('Aurelia','Acropora','Jellyfish and corals',5,4),('Octopus','Helix','Molluscs',6,7),('Drosophila','Limulus','Arthropods',6,8),('Drosophila','Ischnura','Insects',6,8),('Homo','Petromyzon','Vertebrates',7,8),('Homo','Danio','Bony fish',7,7),('Homo','Xenopus','Four-legged animals',7,8),('Gallus','Sphenodon','Reptiles and birds',7,7),('Gallus','Struthio','Birds',7,8),('Homo','Ornithorhynchus','Mammals',8,9),('Homo','Loxodonta','Mammals with a placenta',8,5),('Macropus','Didelphis','Marsupials',8,5),('Homo','Lemur','Primates',8,7),('Homo','Pongo','Great apes',8,7)]
for n in walk(R):n.g=None;n.lab=None
for a,b,nm,c,p in G:
    n=mrca(a,b)
    if n.lab:print('label clash',nm,n.lab)
    n.lab=(nm,p);n.g=c
def col(n,c):
    n.c=n.g if n.g is not None else c
    for q in n.ch:col(q,n.c)
col(R,2)
def cnt(n):n.k=1 if n.tip else sum(cnt(c) for c in n.ch);return n.k
cnt(R)
rad=lambda t:1-(t/4200)**.35
# split the dome between branches in proportion to their tips; z = height (equal areas), a = angle
def place(n,z0,z1,a0,a1):
    n.z=(z0+z1)/2;n.a=(a0+a1)/2
    if n.tip:return
    ch=sorted(n.ch,key=lambda c:c.k);tot=n.k
    zz=n.z;wa=(a1-a0)*math.sqrt(max(1-zz*zz,.03));wz=(z1-z0)/math.sqrt(max(1-zz*zz,.03))
    if len(ch)>2:
        # group in two halves
        ch=sorted(n.ch,key=lambda c:-c.k);A=[];B=[];x=y=0
        for c in ch:
            if x<=y:A.append(c);x+=c.k
            else:B.append(c);y+=c.k
        g=[(A,x),(B,y)]
    else:g=[([c],c.k) for c in ch]
    # keep each area slightly fairer for small branches
    w=[k**.88 for _,k in g];W=sum(w);p=0
    for (cs,k),q in zip(g,w):
        f0=p/W;p+=q;f1=p/W
        box=(z0,z1,a0+(a1-a0)*f0,a0+(a1-a0)*f1) if wa>=wz else (z0+(z1-z0)*f0,z0+(z1-z0)*f1,a0,a1)
        if len(cs)==1:place(cs[0],*box)
        else:
            f=N();f.ch=cs;f.k=k;f.tip=None;z,a=n.z,n.a;place(f,*box)
place(R,.02,1,-math.pi,math.pi)
out=[];idx={}
for i,n in enumerate(walk(R)):
    idx[id(n)]=i;r=rad(n.age);h=math.sqrt(max(0,1-n.z**2))
    e=[idx[id(n.up)] if n.up else -1,round(n.age,4),round(r*h*math.cos(n.a),4),round(r*n.z,4),round(r*h*math.sin(n.a),4),n.c,n.k]
    if n.tip:e+=[n.tip[2],n.tip[3],1 if getattr(n,'dead',0) else 0]+([n.ent] if getattr(n,'ent','') else [])
    elif n.lab:e+=[n.lab[0],n.lab[1],2]
    out.append(e)
json.dump(out,open('site/data/life.json','w'),separators=(',',':'),ensure_ascii=False)
import os;print(len(out),os.path.getsize('site/data/life.json'))
