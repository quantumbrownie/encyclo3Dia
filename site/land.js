/* Real ground, on other worlds and on Earth: pages with model 'land'. data/land/<id>.json: box = west, south, east and north in degrees,
   w and h = grid size, q = step in metres, z = heights from the north-west corner as base64 varints (differences, zigzag), map = the picture, a base64 WebP.
   The patch is bent to the curve of its world and drawn over the plain globe. Its edges sink to the globe's level and fade out.
   In the page: tall = how many times to stretch heights at first, and spots = view buttons as [name, latitude, longitude, frame width in metres, turn, height of the camera in degrees].
   A page opens turned by its own turn, and spots count from north all the same. */
const LAND={
  need(e){if(e.ask)return;e.ask=1;const G=MODEL(e);fetch('data/land/'+e.id+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
      const{w,h,q,box:[W0,S0,E0,N0]}=d,V=BLD.nums(d.z,w*h),Z=new Float32Array(w*h);let k=0;for(let i=0;i<Z.length;i++)Z[i]=(k+=V[i])*q;
      let edge=0,n=0;for(let i=0;i<w;i++){edge+=Z[i]+Z[(h-1)*w+i];n+=2}for(let j=0;j<h;j++){edge+=Z[j*w]+Z[j*w+w-1];n+=2}edge/=n;
      const m=e.body.size/2*rad,my=(N0-S0)*m/h,fx=Math.min(.16,.07*Math.max(1,h/w*1.2)),fy=Math.min(.16,fx*w/h);
      const fade=(u,v)=>ss(Math.min(u,1-u)/fx,0,1)*ss(Math.min(v,1-v)/fy,0,1);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)Z[j*w+i]=(Z[j*w+i]-edge)*fade((i+.5)/w,(j+.5)/h);
      /* slope to the east, slope to the north, height: the shader lights the ground from these, finer than the mesh */
      const half=THREE.DataUtils.toHalfFloat,X=new Uint16Array(w*h*4),top=e.size/20;for(let j=0;j<h;j++){const mx=(E0-W0)*m/w*Math.cos((N0-(j+.5)/h*(N0-S0))*rad),a=Math.max(0,j-1),b=Math.min(h-1,j+1);for(let i=0;i<w;i++){const l=Math.max(0,i-1),r=Math.min(w-1,i+1),o=(j*w+i)*4;X[o]=half((Z[j*w+r]-Z[j*w+l])/(r-l)/mx);X[o+1]=half((Z[a*w+i]-Z[b*w+i])/(b-a)/my);X[o+2]=half(Z[j*w+i]/top);X[o+3]=half(1)}}
      const t=new THREE.DataTexture(X,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
      e.high=(la,lo)=>{const i=cl(Math.floor((lo-W0)/(E0-W0)*w),0,w-1),j=cl(Math.floor((N0-la)/(N0-S0)*h),0,h-1);return Z[j*w+i]};
      const st=w*h>2e5?2:1,cw=Math.floor((w-1)/st),ch=Math.floor((h-1)/st),P=[],H=[],U=[],I=[],r=e.body.size/2/e.size,back=e.q.clone().invert();
      for(let j=0;j<=ch;j++)for(let i=0;i<=cw;i++){const a=Math.round(i/cw*(w-1)),b=Math.round(j/ch*(h-1)),u=(a+.5)/w,v=(b+.5)/h,p=onBall(N0-v*(N0-S0),W0+u*(E0-W0)).applyQuaternion(e.body.q).applyQuaternion(back);P.push(p.x,p.y,p.z);H.push(Z[b*w+a]/e.size);U.push(u,v);if(i&&j){const o=j*(cw+1)+i;I.push(o-cw-2,o-1,o,o-cw-2,o,o-cw-1)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('high',new THREE.Float32BufferAttribute(H,1));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
      const c=document.createElement('canvas');c.width=c.height=1;const map=new THREE.CanvasTexture(c);map.flipY=false;map.anisotropy=8;createImageBitmap(new Blob([BODY.bytes(d.map)],{type:'image/webp'})).then(b=>{c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);map.dispose()/* a texture can't change size once it is on the graphics card */;map.needsUpdate=true;M.uniforms.a0.value=1;dirty=true}).catch(()=>{});
      const M=e.land=new THREE.ShaderMaterial({transparent:true,uniforms:{a:{value:1},a0:{value:0},map:{value:map},hs:{value:t},r:{value:r},up:{value:1},mid:{value:0},f:{value:new THREE.Vector2(fx,fy)},px:{value:new THREE.Vector2((E0-W0)*m*Math.cos((N0+S0)/2*rad),(N0-S0)*m)},top:{value:top},sun:{value:v3(0,1,0)},shadow:{value:0},photo:{value:1},grey:{value:0},L:{value:v3()},hemi:{value:.42}},
        vertexShader:`attribute float high;uniform float r,up,mid;varying vec2 u;varying vec3 n;void main(){u=uv;n=normalize(mat3(modelMatrix)*position);vec3 p=position*(r+high*up)-vec3(0.,r+mid,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader:`precision highp float;uniform sampler2D map;uniform highp sampler2D hs;uniform float a,a0,up,top,shadow,photo,grey,hemi;uniform vec2 f,px;uniform vec3 sun,L;varying vec2 u;varying vec3 n;
void main(){vec2 e=min(u,1.-u)/f;float k=smoothstep(0.,1.,e.x)*smoothstep(0.,1.,e.y);if(k<.004)discard;vec3 h=texture2D(hs,u).xyz;vec3 s=normalize(vec3(-h.x*up,1.,h.y*up));float lit=max(dot(s,sun),0.);
 if(shadow>.5&&sun.y<.98){vec2 d=normalize(vec2(sun.x,sun.z))/px;float t=sun.y/max(length(sun.xz),.001),z=h.z*top;for(int i=1;i<=48;i++){float m=float(i)*22.;vec2 q=u+d*m;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;lit*=1.-smoothstep(0.,14.,texture2D(hs,q).z*top-z-m*t);if(lit<.01)break;}}
 float rel=lit/max(sun.y,.2);vec3 c=texture2D(map,u).rgb;vec3 flat_=vec3(.675,.404,.243);
 vec3 bare=mix(flat_,vec3(.42),grey)*(.12+.88*min(rel,2.4));
 c=mix(bare,c*(shadow>.5?1.:clamp(.4+.6*rel,.25,1.7)),photo);
 vec3 N=normalize(n);c*=.88*max(dot(N,L),0.)+hemi*mix(vec3(.416,.431,.502),vec3(.875,.918,1.),N.y*.5+.5);gl_FragColor=vec4(c,a*a0*k);}`});
      const q3=new THREE.Mesh(g,M);q3.frustumCulled=false;G.add(q3);e.up_=e.up_||e.tall||1;if(e.sunup==null)e.sunup=40;BLD.arm(G);this.set(e);if(e===cur&&e.aimed&&e.pan)this.go(e,e.aimed,1)}).catch(()=>setTimeout(()=>{e.ask=0;dirty=true},8000))},
  /* the page's own spot stays at the height of the real ground there */
  set(e){if(!e.land)return;const u=e.land.uniforms,z=e.high(e.on[1],e.on[2]);u.mid.value=z*e.up_/e.size;e.o=e.n.clone().multiplyScalar(z*e.up_);
    const az=(e.sunfrom??300)*rad,el=(e.light?e.sunup:38)*rad;u.sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));u.shadow.value=e.light?1:0;u.photo.value=e.light&&!e.shot?0:1;u.grey.value=e.old?1:0;if(e.aimed&&e.pan)this.pan(e);dirty=true},
  pan(e){const[,la,lo]=e.aimed;e.pan=la===e.on[1]&&lo===e.on[2]?null:onBall(la,lo).applyQuaternion(e.body.q).multiplyScalar(e.body.size/2+(e.high?e.high(la,lo):0)*e.up_).add(e.body.b.clone().sub(e.b)).sub(e.o)},
  go(e,v,quiet){e.aimed=v;this.pan(e);if(quiet)return;go=null;const l=lg(v[3]);yaw=(v[4]-(e.turn||0))*rad;tilt=rise(e,l)-v[5]*rad;ZT={L:l}},
  /* seen from afar, on the whole planet, heights go back to their true scale */
  tick(e){if(!e.land)return;const u=e.land.uniforms;u.up.value=1+(e.up_-1)*(1-ss(L,e.L+.2,e.L+.42));u.L.value.copy(sunL.position).normalize();u.hemi.value=hemi.intensity}};
D.land=()=>{};
const landInit=e=>{e.aimed=null;e.up_=e.tall||1;LAND.set(e)};
CTL.relief={init:landInit,range:()=>[1,Math.max(6,cur.tall||1),.05],get:()=>cur.up_||1,set(v){cur.up_=v;LAND.set(cur);return[v<1.03?'True height':`Heights ×${v.toFixed(1).replace('.0','')}`,v<1.03?'Heights and distances are at the same scale.':'Heights are stretched to make slopes easier to see. Distances are not.']},rate:()=>1.3,views:e=>e.spots,view(v){LAND.go(cur,v)}};
/* ground at its true height only: the view buttons, and no slider */
CTL.ground={init:landInit,still:1,range:()=>null,get:()=>1,set:()=>['',''],rate:()=>0,views:e=>e.spots,view(v){LAND.go(cur,v)}};
/* the Sun as an angle above the horizon. Below 'shot' the shadows are worked out from the height model alone */
CTL.sunlight={init(e){landInit(e);e.shot=1;e.old=0;e.sunup=e.sun1976;e.keep=1},range:()=>[5,90,.5],get:()=>cur.sunup,
  set(v){const e=cur;if(!e.keep){e.shot=0;e.old=0}e.keep=0;e.sunup=v;LAND.set(e);return e.shot?['Photo from 2007','A sharp picture from orbit, laid over the measured shape of the hill.']:[`Sun ${Math.round(v)}° up`,v<13?'Long shadows hide most of the hill.':v<28?'Shadows fill the hollows, and they look like eyes and a mouth.':v<55?'As the Sun climbs, the shadows shrink.':'With the Sun high, there is no face, only a worn hill.']},
  rate:()=>14,views:()=>[['Photo from 2007','photo'],['As seen in 1976','old'],['High Sun','high'],['From the side','side']],
  view(v){const e=cur,k=v[1],[la,lo]=[e.on[1],e.on[2]];e.old=k==='old'?1:0;e.shot=k==='photo'||k==='side'?1:0;e.keep=1;LAND.go(e,['',la,lo,k==='side'?e.size*1.5:e.size*(k==='photo'?1.6:1.35),0,k==='side'?9:k==='photo'?32:88]);ctl(k==='high'?60:e.sun1976)}};
