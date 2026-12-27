import eccodes as ec,numpy as np,json
from PIL import Image
from scipy.ndimage import gaussian_filter,uniform_filter
f=open('jet.grib2','rb');F={}
while True:
    g=ec.codes_grib_new_from_file(f)
    if g is None:break
    a=ec.codes_get_values(g).reshape(ec.codes_get(g,'Nj'),ec.codes_get(g,'Ni'));F[ec.codes_get(g,'shortName')]=a
    print(ec.codes_get(g,'shortName'),a.shape,ec.codes_get(g,'level'),ec.codes_get(g,'dataDate'),ec.codes_get(g,'dataTime'),ec.codes_get(g,'latitudeOfFirstGridPointInDegrees'),ec.codes_get(g,'longitudeOfFirstGridPointInDegrees'),a.min(),a.max())
U=np.roll(F['u'],360,1);V=np.roll(F['v'],360,1)  # -180..179.5, 90..-90
s=np.hypot(U,V);enc=lambda x:np.clip(np.round(x*127/110+128),0,255).astype('uint8')
Image.fromarray(np.dstack([enc(U),enc(V),np.zeros_like(enc(U))])).save('../enc/img/earth/jet.png',optimize=True)
lat=90-np.arange(361)*.5;lon=-180+np.arange(720)*.5
i=np.unravel_index(s.argmax(),s.shape);print('max',s.max(),s.max()*3.6,lat[i[0]],lon[i[1]])
q=gaussian_filter(np.where(U>0,s,0),(4,8),mode=('nearest','wrap'))
B={'Subtropical jet (north)':(18,36),'Polar jet (north)':(42,68),'Subtropical jet (south)':(-36,-18),'Polar jet (south)':(-68,-42)};L=[]
for n,(a,b) in B.items():
    r=(lat>=a)&(lat<=b);z=q[r].max(0);print(n,'max',round(q[r].max(),1),'mean zonal max',round(z.mean(),1))
    for k in range(4):
        c=slice(k*180,k*180+180);sub=q[r][:,c];j=np.unravel_index(sub.argmax(),sub.shape);sp=sub[j]
        if sp>30: L.append([n,float(lat[r][j[0]]),float(lon[c][j[1]]),round(float(sp)*3.6)])
for l in L:print(l)
json.dump(L,open('jetlab.json','w'))
