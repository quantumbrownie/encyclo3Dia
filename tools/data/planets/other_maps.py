from PIL import Image,ImageEnhance,ImageOps
import numpy as np
Image.MAX_IMAGE_PIXELS=None
c='tx/cc/textures/';s='tx/raw/s_';o='enc/img/'
def sv(m,n,w,q=82,gain=1,sat=1):
    m=m.convert('RGB').resize((w,w//2),Image.LANCZOS)
    a=np.clip(np.asarray(m).astype('float32')*gain,0,255).astype('uint8');m=Image.fromarray(a)
    if sat!=1:m=ImageEnhance.Color(m).enhance(sat)
    m.save(o+n+'.jpg',quality=q)
I=Image.open
sv(I('tx/pk/three-globe-2.45.7/package/example/img/earth-blue-marble.jpg'),'earth',4096,84,1.5)
sv(I('tx/pk/three-globe-2.45.7/package/example/img/earth-topology.png'),'earth_bump',2048,80)
sv(I(c+'hires/mars.jpg'),'mars',4096,82,1.45,1.05);sv(I(c+'hires/moon.jpg'),'moon',4096,80,2.1)
sv(I(c+'hires/mercury.jpg'),'mercury',2048,82,2.1)
for n in ['jupiter','saturn','venus','europa','ganymede','callisto','io']:
    f=c+'hires/'+n+('.png' if n=='io' else '.jpg');sv(I(f),n,4096 if n=='jupiter' else 2048,80 if n=='jupiter' else 82,1.35 if n=='venus' else 1)
sv(I(c+'hires/ceres.jpg'),'ceres',2048,82,2.2);sv(I(c+'hires/titan-clouds.jpg'),'titan',1024,85)
for n in ['uranus','pluto']: sv(I(s+n+'.png'),n,512,90)
sv(I('tx/raw/c_neptune.jpg'),'neptune',1024,85)
I(c+'medres/mars-normal.png').save(o+'mars_n.jpg',quality=88);I(c+'medres/moon-normal.png').save(o+'moon_n.jpg',quality=88)
r=I(c+'hires/saturn-rings.png').convert('RGBA').resize((1024,4));r.save(o+'rings.png')
