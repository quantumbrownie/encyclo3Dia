import json,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt
F=json.load(open('admin1.json'))['features']
OLD={'Lower Silesian','Opole','Warmian-Masurian','Lubusz','West Pomeranian'};EPUA={'Volyn','Rivne',"Ivano-Frankivs'k","L'viv","Ternopil'"}
MANCH={'Heilongjiang','Jilin','Liaoning'}
G={'uk':'United Kingdom|Ireland|Isle of Man|Gibraltar|Malta|Cyprus|Northern Cyprus|Akrotiri Sovereign Base Area|Dhekelia Sovereign Base Area|Kenya|Uganda|Zambia|Zimbabwe|Malawi|Botswana|Lesotho|Swaziland|Nigeria|Ghana|Sierra Leone|Gambia|Sudan|S. Sudan|Egypt|Somaliland|India|Pakistan|Bangladesh|Myanmar|Malaysia|Singapore|Brunei|Siachen Glacier|Sri Lanka|Maldives|Australia|New Zealand|Fiji|Tonga|Cook Islands|Niue|Vanuatu|Tuvalu|Kiribati|Solomon Islands|Papua New Guinea|Norfolk Island|Jamaica|Trinidad and Tobago|The Bahamas|Belize|Guyana|Barbados|Grenada|Saint Lucia|Saint Vincent and the Grenadines|Dominica|Antigua and Barbuda|Saint Kitts and Nevis|Falkland Islands|Mauritius|Seychelles|Kuwait|Bahrain|Qatar|United Arab Emirates|Saint Helena|Bermuda|South Africa|Canada|Hong Kong S.A.R.',
'us':'United States of America|Puerto Rico|American Samoa|United States Minor Outlying Islands|US Naval Base Guantanamo Bay|Philippines|Guam|Cuba|Panama','car':'Haiti|Honduras|Guatemala|Nicaragua|Costa Rica',
'fra':'France|Monaco','fco':'Algeria|Morocco|Tunisia|Senegal|Mali|Mauritania|Guinea|Ivory Coast|Burkina Faso|Benin|Niger|Chad|Central African Republic|Republic of the Congo|Gabon|Madagascar|Comoros|Djibouti|Vietnam|Laos|Cambodia|New Caledonia|French Polynesia|Wallis and Futuna','bel':'Belgium','cod':'Democratic Republic of the Congo','lux':'Luxembourg',
'deu':'Germany','ah':'Austria|Hungary|Czechia|Czech Republic|Slovakia|Slovenia|Croatia|Bosnia and Herzegovina|Liechtenstein_','tgo':'Togo','cmr':'Cameroon','swa':'Namibia','eaf':'United Republic of Tanzania|Rwanda|Burundi','sam':'Samoa','mic':'Federated States of Micronesia|Palau|Marshall Islands|Northern Mariana Islands','nru':'Nauru',
'srb':'Republic of Serbia|Kosovo|Macedonia','mne':'Montenegro','alb':'Albania','grc':'Greece','bgr':'Bulgaria','rom':'Romania','ott':'Turkey|Syria|Lebanon|Iraq|Israel|West Bank|Gaza Strip|Jordan','yem':'Yemen',
'ita':'Italy|San Marino|Vatican','itc':'Libya|Eritrea|Somalia','rus':'Russia|Georgia|Armenia|Azerbaijan|Kazakhstan|Uzbekistan|Turkmenistan|Kyrgyzstan|Tajikistan|Baykonur Cosmodrome|Ukraine|Belarus|Lithuania|Latvia|Estonia|Moldova','fin':'Finland|Aland',
'jpn':'Japan|Taiwan|South Korea|North Korea','chn':'China','sia':'Thailand','prt':'Portugal|Angola|Mozambique|Guinea Bissau|Cape Verde|East Timor|Sao Tome and Principe','bra':'Brazil','lbr':'Liberia'}
A={a:k for k,v in G.items() for a in v.split('|')};ids=['','neu']+list(G)+['hej','gng','kar'];I={k:i for i,k in enumerate(ids)}
AHR={'Satu Mare','Arad','Bihor','Timis','Caras-Severin','Maramures','Cluj','Bistrita-Nasaud','Salaj','Hunedoara','Covasna','Brasov','Sibiu','Mures','Harghita','Alba'}
AHS={'Severno-Backi','Zapadno-Backi','Severno-Banatski','Južno-Backi','Srednje-Banatski','Južno-Banatski','Sremski'}
NG={'Sandaun','East Sepik','Madang','Morobe','West New Britain','East New Britain','New Ireland','Manus','North Solomons','Chimbu','Enga','Western Highlands','Eastern Highlands'}
def pol(p):
    a,n=p['admin'],p.get('name')
    if a=='Poland': return 'deu' if n in OLD|{'Greater Poland','Pomeranian','Kuyavian-Pomeranian','Silesian'} else 'ah' if n in('Lesser Poland','Subcarpathian') else 'rus'
    if a=='Russia': return 'deu' if n=='Kaliningrad' else 'rus'
    if a=='Lithuania' and n=='Klaipedos': return 'deu'
    if a=='Ukraine' and n in("L'viv","Ivano-Frankivs'k","Ternopil'",'Transcarpathia','Chernivtsi'): return 'ah'
    if a=='Romania' and n in AHR: return 'ah'
    if a=='Republic of Serbia' and n in AHS: return 'ah'
    if a=='Italy' and n in('Bozen','Trento','Gorizia','Trieste'): return 'ah'
    if a=='France' and n in('Moselle','Bas-Rhin','Haute-Rhin'): return 'deu'
    if a=='Turkey' and n in('Kars','Ardahan','Artvin','Iğdir'): return 'rus'
    if a=='Saudi Arabia': return 'hej' if n in('Tabuk','Al Madinah','Makkah','`Asir','Al Bahah','Jizan') else 'neu'
    if a=='Papua New Guinea' and n in NG: return 'gng'
    if a=='China' and n=='Xizang' or a=='Antarctica': return '' if a=='Antarctica' else 'neu'
    if a=='France' and p.get('region') in('Guyane française','Guadeloupe','Martinique','Mayotte','Réunion'): return 'fco'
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
A0[(A0==I['rus'])&(LA<50)&(LO>141.5)&(LO<157)&((LO>145)|(LA>45.8))]=I['kar']
dist,(yy,xx)=distance_transform_edt(A0==0,return_indices=True);B=np.where(dist<4.5,A0[yy,xx],0).astype('uint8')
runs=[];f=B.ravel();c=np.flatnonzero(np.diff(f))+1;s=np.r_[0,c];e=np.r_[c,len(f)];runs=[[int(f[a]),int(b-a)] for a,b in zip(s,e)]
json.dump({'w':W,'ids':ids,'rle':[x for r in runs for x in r]},open('pol1.json','w'),separators=(',',':'))
m=Image.new('L',(4096,2048),0);draw(4096,lambda p:255 if p['admin']!='Antarctica' else 0,m);m.save('work/land1.png')
import os;print(len(runs),os.path.getsize('pol.json'))
print('unmapped neutral:',sorted({p['properties']['admin'] for p in F if pol(p['properties'])=='neu'}))
