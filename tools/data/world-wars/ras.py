import json,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt
F=json.load(open('admin1.json'))['features']
OLD={'Lower Silesian','Opole','Warmian-Masurian','Lubusz','West Pomeranian'};EPUA={'Volyn','Rivne',"Ivano-Frankivs'k","L'viv","Ternopil'"}
MANCH={'Heilongjiang','Jilin','Liaoning'}
G={'uk':'United Kingdom|Isle of Man|Gibraltar|Malta|Cyprus|Northern Cyprus|Akrotiri Sovereign Base Area|Dhekelia Sovereign Base Area|Kenya|Uganda|United Republic of Tanzania|Zambia|Zimbabwe|Malawi|Botswana|Lesotho|Swaziland|Nigeria|Ghana|Sierra Leone|Gambia|Sudan|S. Sudan|Egypt_|Israel|West Bank|Gaza Strip|Jordan|Iraq|India|Pakistan|Bangladesh|Nepal|Siachen Glacier|Sri Lanka|Maldives|Australia|New Zealand|Fiji|Tonga|Samoa|Cook Islands|Niue|Vanuatu|Tuvalu|Norfolk Island|Jamaica|Trinidad and Tobago|The Bahamas|Belize|Guyana|Barbados|Grenada|Saint Lucia|Saint Vincent and the Grenadines|Dominica|Antigua and Barbuda|Saint Kitts and Nevis|Falkland Islands|Mauritius|Seychelles|Kuwait|Bahrain|Qatar|United Arab Emirates|Saint Helena|Bermuda',
'za':'South Africa|Namibia','ca':'Canada','us':'United States of America|Puerto Rico|United States Virgin Islands|American Samoa|United States Minor Outlying Islands|US Naval Base Guantanamo Bay|Cuba|Dominican Republic|Haiti|Costa Rica|Nicaragua|Honduras|Guatemala|El Salvador|Panama',
'fra':'France|Monaco','ffa':'Chad|Central African Republic|Republic of the Congo|Cameroon|Gabon|New Caledonia|French Polynesia|Wallis and Futuna','fna':'Algeria|Morocco|Senegal|Mali|Mauritania|Guinea|Ivory Coast|Burkina Faso|Benin|Niger|Togo','lev':'Syria|Lebanon','mdg':'Madagascar|Comoros','dji':'Djibouti','tun':'Tunisia','icn':'Vietnam|Laos|Cambodia',
'bel':'Belgium','lux':'Luxembourg','cod':'Democratic Republic of the Congo|Rwanda|Burundi','nld':'Netherlands','dei':'Indonesia','sur':'Suriname|Curaçao|Aruba|Caribbean Netherlands','dnk':'Denmark','grl':'Greenland','isl':'Iceland|Faroe Islands','nor':'Norway',
'deu':'Germany|Austria|Czechia|Czech Republic|Liechtenstein_','svk':'Slovakia','hun':'Hungary','rou':'Romania','bgr':'Bulgaria','yug':'Slovenia|Croatia|Bosnia and Herzegovina|Republic of Serbia|Montenegro|Kosovo|Macedonia','grc':'Greece','alb':'Albania','ita':'Italy|San Marino|Vatican','lby':'Libya','egy':'Egypt','eth':'Ethiopia|Eritrea','som':'Somalia','sml':'Somaliland','fin':'Finland|Aland','polw':'Poland',
'su':'Russia|Georgia|Armenia|Azerbaijan|Kazakhstan|Uzbekistan|Turkmenistan|Kyrgyzstan|Tajikistan|Baykonur Cosmodrome|Mongolia|Ukraine|Belarus','bal':'Lithuania|Latvia|Estonia','bes':'Moldova',
'chn':'China|Macau S.A.R_','hk':'Hong Kong S.A.R.','jpn':'Japan|Taiwan|North Korea|South Korea','tha':'Thailand','mys':'Malaysia|Singapore|Brunei','phl':'Philippines','mmr':'Myanmar','png':'Papua New Guinea','slb':'Solomon Islands','tls':'East Timor','gum':'Guam','mnp':'Northern Mariana Islands','mhl':'Marshall Islands','plw':'Palau','fsm':'Federated States of Micronesia','kir':'Kiribati','nru':'Nauru',
'irn':'Iran','mex':'Mexico','bra':'Brazil','bol':'Bolivia','col':'Colombia','late':'Ecuador|Peru|Paraguay|Uruguay|Venezuela|Chile|Argentina|Turkey|Saudi Arabia','lbr':'Liberia'}
A={a:k for k,v in G.items() for a in v.split('|')};ids=['','neu']+list(G)+['pole','man','kar','oki','and'];I={k:i for i,k in enumerate(ids)}
def pol(p):
    a,n=p['admin'],p.get('name')
    if a=='Poland': return 'deu' if n in OLD else 'pole' if n=='Podlachian' else 'polw'
    if a=='Russia': return 'deu' if n=='Kaliningrad' else 'su'
    if a=='Ukraine': return 'pole' if n in EPUA else 'hun' if n=='Transcarpathia' else 'bes' if n=='Chernivtsi' else 'su'
    if a=='Belarus': return 'pole' if n in('Brest','Grodno') else 'su'
    if a=='Lithuania': return 'pole' if n=='Vilniaus' else 'deu' if n=='Klaipedos' else 'bal'
    if a=='China': return 'man' if n in MANCH else 'neu' if n=='Xizang' else 'chn'
    if a=='Japan' and n=='Okinawa': return 'oki'
    if a=='India' and n and 'Andaman' in n: return 'and'
    if a=='Antarctica': return ''
    return A.get(a,'neu')
def draw(W,val,img):
    H=W//2;d=ImageDraw.Draw(img);S=[]
    for f in F:
        g=f['geometry'];v=val(f['properties'])
        if not v: continue
        for P in(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
            q=[((x+180)/360*W-.5,(90-y)/180*H-.5) for x,y in P[0]]
            S.append((-(max(a for a,_ in q)-min(a for a,_ in q))*(max(b for _,b in q)-min(b for _,b in q)),v,q))
    for _,v,q in sorted(S,key=lambda s:s[0]):
        if len(q)>2:d.polygon(q,fill=v)
        d.point(q[0],fill=v)
W=1800;im=Image.new('L',(W,W//2),0);draw(W,lambda p:I[pol(p)],im);A0=np.array(im)
lat=90-(np.arange(900)+.5)*.2;lon=-180+(np.arange(1800)+.5)*.2;LO,LA=np.meshgrid(lon,lat)
A0[(A0==I['su'])&(LA<50)&(LO>141.5)&(LO<157)&((LO>145)|(LA>45.8))]=I['kar']
dist,(yy,xx)=distance_transform_edt(A0==0,return_indices=True);B=np.where(dist<4.5,A0[yy,xx],0).astype('uint8')
runs=[];f=B.ravel();c=np.flatnonzero(np.diff(f))+1;s=np.r_[0,c];e=np.r_[c,len(f)];runs=[[int(f[a]),int(b-a)] for a,b in zip(s,e)]
json.dump({'w':W,'ids':ids,'rle':[x for r in runs for x in r]},open('pol.json','w'),separators=(',',':'))
m=Image.new('L',(4096,2048),0);draw(4096,lambda p:255 if p['admin']!='Antarctica' else 0,m);m.save('site/img/earth/land.png')
import os;print(len(runs),os.path.getsize('pol.json'),os.path.getsize('site/img/earth/land.png'))
print('unmapped neutral:',sorted({p['properties']['admin'] for p in F if pol(p['properties'])=='neu'}))
