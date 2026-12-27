import json,sys,math,time,traceback
from build import *
D=json.load(open('site/data/places.json'))['rows']
N='''Sydney|AU Melbourne|AU Brisbane|AU Perth|AU Adelaide|AU Canberra|AU Hobart|AU Darwin|AU Gold Coast|AU Newcastle|AU Auckland|NZ Wellington|NZ Christchurch|NZ Queenstown|NZ
Tokyo|JP Osaka|JP Kyoto|JP Sapporo|JP Hiroshima|JP Nagasaki|JP Seoul|KR Busan|KR Beijing|CN Shanghai|CN Guangzhou|CN Shenzhen|CN Chengdu|CN Chongqing|CN Wuhan|CN Xi'an|CN Nanjing|CN Hangzhou|CN Tianjin|CN Hong Kong|HK Macau|MO Taipei|TW Singapore|SG Kuala Lumpur|MY Bangkok|TH Hanoi|VN Ho Chi Minh City|VN Jakarta|ID Manila|PH Phnom Penh|KH Yangon|MM Mumbai|IN Delhi|IN Bengaluru|IN Kolkata|IN Chennai|IN Hyderabad|IN Agra|IN Dhaka|BD Karachi|PK Lahore|PK Kathmandu|NP Colombo|LK Kabul|AF Tehran|IR Baghdad|IQ Dubai|AE Abu Dhabi|AE Doha|QA Riyadh|SA Mecca|SA Jerusalem|IL Tel Aviv|IL Beirut|LB Istanbul|TR Ankara|TR Tashkent|UZ
Cairo|EG Alexandria|EG Lagos|NG Nairobi|KE Addis Ababa|ET Kinshasa|CD Johannesburg|ZA Cape Town|ZA Casablanca|MA Marrakesh|MA Tunis|TN Algiers|DZ Accra|GH Dakar|SN Dar es Salaam|TZ Khartoum|SD Luanda|AO
London|GB Manchester|GB Edinburgh|GB Glasgow|GB Oxford|GB Cambridge|GB Dublin|IE Paris|FR Lyon|FR Marseille|FR Berlin|DE Munich|DE Hamburg|DE Frankfurt am Main|DE Köln|DE Dresden|DE Amsterdam|NL Rotterdam|NL Brussels|BE Zürich|CH Geneva|CH Vienna|AT Prague|CZ Budapest|HU Warsaw|PL Kraków|PL Copenhagen|DK Stockholm|SE Oslo|NO Helsinki|FI Reykjavík|IS Rome|IT Milan|IT Venice|IT Florence|IT Naples|IT Madrid|ES Barcelona|ES Lisbon|PT Porto|PT Athens|GR Bucharest|RO Belgrade|RS Sarajevo|BA Kyiv|UA Moscow|RU Saint Petersburg|RU Volgograd|RU
New York City|US Los Angeles|US Chicago|US San Francisco|US Washington|US Boston|US Seattle|US Miami|US Las Vegas|US Houston|US Dallas|US Philadelphia|US Atlanta|US Denver|US New Orleans|US Honolulu|US Toronto|CA Montréal|CA Vancouver|CA Mexico City|MX Havana|CU Rio de Janeiro|BR São Paulo|BR Brasília|BR Salvador|BR Buenos Aires|AR Santiago|CL Lima|PE Cusco|PE Bogotá|CO Medellín|CO Caracas|VE Quito|EC Panamá|PA'''
import re
W=[tuple(w.strip().rsplit('|',1)) for w in re.findall(r"[^|\n]+\|[A-Z]{2}",N)]
FIX={'Washington':(38.8951,-77.0364),'Cambridge':(52.2053,.1218),'Oxford':(51.752,-1.2577),'Newcastle':(-32.9267,151.7789),'Gold Coast':(-28.0003,153.4309),'Bengaluru':(12.9719,77.5937),'Delhi':(28.6448,77.2167),'Köln':(50.9375,6.9603),'Marrakesh':(31.6295,-7.9811),'Queenstown':(-45.0312,168.6626),'Macau':(22.1987,113.5439),'Cusco':(-13.5167,-71.9788),'Panamá':(8.98,-79.52),"Xi'an":(34.2583,108.9286),'Tel Aviv':(32.0809,34.7806),'Mecca':(21.4225,39.8262),'Venice':(45.4375,12.3358),'Kyiv':(50.4501,30.5234),'Frankfurt am Main':(50.1109,8.6821),'New York City':(40.7306,-73.9866),'Paris':(48.8606,2.3376),'London':(51.5074,-.1278),'Sydney':(-33.8688,151.2093),'Rome':(41.8967,12.4822),'Tokyo':(35.6812,139.7671),'Singapore':(1.2897,103.8501),'Hong Kong':(22.2908,114.1650),'Rio de Janeiro':(-22.9068,-43.1729),'Hiroshima':(34.3955,132.4536),'Nagasaki':(32.7448,129.8737),'Zürich':(47.3769,8.5417),'Quito':(-.2202,-78.5123),'Salvador':(-12.9718,-38.5011)}
# extra close-ups on landmarks near a city
X={'Sydney':[(-33.9173,151.2313),(-33.8908,151.2743)],'Paris':[(48.8584,2.2945)],'New York City':[(40.7127,-74.0134),(40.7484,-73.9857),(40.6892,-74.0445),(40.7813,-73.9665)],'Dubai':[(25.1972,55.2744)],'Cairo':[(29.9792,31.1342)],'Agra':[(27.1751,78.0421)],'London':[(51.5055,-.0754)],'Berlin':[(52.5351,13.3902),(52.5163,13.3777)],'Rome':[(41.8902,12.4922),(41.9022,12.4539)],'Melbourne':[(-37.7963,144.9614)],'San Francisco':[(37.8199,-122.4783)],'Barcelona':[(41.4036,2.1744)],'Athens':[(37.9715,23.7267)],'Beijing':[(39.9163,116.3972)],'Washington':[(38.8895,-77.0353)],'Kyoto':[(35.0394,135.7292)],'Rio de Janeiro':[(-22.9519,-43.2105),(-22.9711,-43.1822)],'Moscow':[(55.7539,37.6208)],'Istanbul':[(41.0086,28.9802)],'Los Angeles':[(34.1015,-118.3268)],'Seoul':[(37.5796,126.977)],'Bangkok':[(13.75,100.4913)],'Lagos':[(6.4281,3.4219)]}
SITES=[('Machu Picchu',-13.1631,-72.545),('Kennedy Space Center',28.6084,-80.6043),('Starbase',25.9968,-97.1551),('Stonehenge',51.1789,-1.8262),('Uluru',-25.3444,131.0369),('Niagara Falls',43.0799,-79.0747),('Auschwitz',50.0266,19.2036),('Dunkirk',51.0343,2.3768),('Pearl Harbor',21.365,-157.95),('Gallipoli',40.24,26.28)]
al=[]
for n,c in W:
    if n in FIX:la,lo=FIX[n]
    else:
        q=[r for r in D if r[0].lower()==n.lower() and r[1]==c] or [r for r in D if r[1]==c and r[0].lower().startswith(n.lower())]
        if not q:print('MISSING',n,c,flush=True);continue
        b=max(q,key=lambda r:r[5]);la,lo=b[3],b[4]
    al.append((n,la,lo))
al=[a for a in al if a[0]!='Pearl Harbor']+[s for s in SITES if s[0]!='Pearl Harbor']
k,m=int(sys.argv[1]),int(sys.argv[2]);print(len(al),'places',flush=True)
for i,(n,la,lo) in enumerate(al):
    if i%m!=k or os.path.exists(f'idx/{slug(n)}.json'):continue
    t=time.time()
    try:
        r,a,b=city(n,la,lo,[(la,lo)]+X.get(n,[]));os.makedirs('idx',exist_ok=True);json.dump(r,open(f'idx/{slug(n)}.json','w'),ensure_ascii=False);print(i,n,a//1000,b//1000,'KB',round(time.time()-t),'s',flush=True)
    except Exception as e:print('FAIL',n,repr(e),flush=True);traceback.print_exc()
