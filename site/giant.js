/* What sections.js can show on a giant planet: moving winds, the storms at a pole, marks left by a comet, the magnetic field, auroras and faint rings.
   Winds, storms and marks are painted into the planet's own surface. The rest is drawn round it. Settings are described in docs/how-it-works.md. */
const GIANT={KEYS:['winds','cap','scars','field','aurora','rings'],
  FAST:16000, /* how many times faster than life the winds blow */
  note:{winds:'The wind speeds are measured, but shown about 16,000 times faster than in life. Orange streaks blow east, and purple streaks blow west.',
    cap:'A real picture of heat, taken by NASA’s Juno in February 2017. Bright places are warm gaps in the clouds. The turning is added, and is thousands of times faster than in life.',
    scars:'The places are from records of the time. The shapes of the marks are simplified, and six days of impacts are squeezed into a few seconds.',
    field:'The lines follow the field as Juno measured it. Far out, the solar wind and gas from Io bend the real lines, which isn’t shown.',
    aurora:'The places are worked out from the measured magnetic field. The light is imagined, and drawn far taller than it is.',
    rings:'The rings are drawn to scale, but far brighter than they are.'},
  /* a world that spins fast is wider at its equator. flat is how much shorter it is from pole to pole; size stays its average width */
  shape(e){const w=(1-(e.flat||0))**(-1/3);return v3(w,w*(1-(e.flat||0)),w)},
  /* east wind in m/s at each latitude, with smooth changes between the measured jets, as a strip of 256 greys from south to north */
  strip(W){const J=[[-90,0],[-78,0],...W,[78,0],[90,0]].sort((a,b)=>a[0]-b[0]),A=new Uint8Array(1024);for(let i=0;i<256;i++){const la=(i+.5)/256*180-90;let k=0;while(k<J.length-2&&la>J[k+1][0])k++;const a=J[k],b=J[k+1],u=a[1]+(b[1]-a[1])*ss(la,a[0],b[0]);A[i*4]=Math.round(cl(u/200*127+128,0,255));A[i*4+3]=255}
    const t=new THREE.DataTexture(A,256,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t},
  /* the parts of the surface shader that this page needs */
  paint(e,C){const f=v=>`(${Number(v).toFixed(5)})`,W=e.winds,P=e.cap,S=e.scars,deg=e.size/2*rad;let head='',body='';for(const k of['winds','cap','scars','field','aurora','rings'])head+=`uniform float q_${k};`;
    head+=`uniform float q_since;vec2 q_spin(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\n`;
    /* the picture is pulled along for a few seconds, twice over and half a turn apart, fading from one to the other, so that it never stretches far */
    const phases='float f1=fract(q_time/8.),f2=fract(q_time/8.+.5),k2=abs(1.-2.*f1);';
    if(W){C.wind={value:this.strip(W)};const Q=e.whirls||[];head+='uniform sampler2D q_wind;'+`vec2 q_blow(vec2 u,float t){float la=(u.y-.5)*180.,w=(texture2D(q_wind,vec2(u.y,.5)).r*255.-128.)/127.*200.*${f(this.FAST/deg/360)}/max(.2,cos(la*.0174533)),in1=0.;vec2 d=vec2(0.);
${Q.map(([la,lo,rx,ry,days])=>`{vec2 c=vec2(${f((lo+180)/360)},${f((la+90)/180)}),z=vec2(${f(rx/360)},${f(ry/180)}),p=(u-c)/z;float r=length(p),k=1.-smoothstep(.8,1.35,r);if(k>0.){d+=(c+q_spin(p,-${f(this.FAST/864e2/days*6.28318)}*t*(1.-smoothstep(.75,1.35,r)))*z-u)*k;in1=max(in1,k);}}`).join('')}
return u-vec2(w*t,0.)*(1.-in1)+d;}\n`;
      body+=`if(q_winds>0.){${phases}vec3 a=mapTexelToLinear(texture2D(map,q_blow(vUv,(f1-.5)*8.))).rgb,b=mapTexelToLinear(texture2D(map,q_blow(vUv,(f2-.5)*8.))).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,mix(a,b,k2),q_winds);
 float row=floor(vUv.y*100.),ry=fract(vUv.y*100.)-.5,la=(row+.5)*1.8-90.,w=(texture2D(q_wind,vec2((row+.5)/100.,.5)).r*255.-128.)/127.*200.,n=max(3.,floor(13.*cos(la*.0174533))),x=vUv.x*n+q_h1(vec3(row,1.7,.3))*7.-w*${f(this.FAST/deg/360)}/max(.2,cos(la*.0174533))*n*q_time,s=fract(x),some=step(.45,q_h1(vec3(mod(floor(x),n),row,2.1)));if(w<0.)s=1.-s;
 float on=some*pow(smoothstep(.1,.94,s),1.6)*(1.-smoothstep(.94,.98,s))*(1.-smoothstep(.06+.1*s,.12+.14*s,abs(ry)))*smoothstep(12.,45.,abs(w));${Q.map(([la,lo,rx,ry])=>`on*=smoothstep(1.,1.5,length((vUv-vec2(${f((lo+180)/360)},${f((la+90)/180)}))/vec2(${f(rx/360)},${f(ry/180)})));`).join('')}diffuseColor.rgb=mix(diffuseColor.rgb,w>0.?vec3(1.,.27,.02):vec3(.25,.1,.75),on*q_winds*.8);}\n`}
    if(P){C.pole={value:null};head+='uniform sampler2D q_pole;'+`vec3 q_top(vec2 p,float t){vec2 o=p;${P.whirls.map(([x,y,r])=>`{vec2 c=vec2(${f(x)},${f(y)}),d=p-c;float l=length(d)/${f(r)};if(l<1.)o=c+q_spin(d,-.5*t*pow(1.-l,1.2));}`).join('')}return texture2D(q_pole,vec2(.5+.5*o.x,.5-.5*o.y)).rgb;}\n`;
      body+=`if(q_cap>0.&&vUv.y<${f((P.reach+1)/180)}){${phases}float r=vUv.y*180./${f(P.reach)},lo=(vUv.x-.5)*6.28318;vec2 p=r*vec2(sin(lo),-cos(lo));vec3 c=mix(q_top(p,(f1-.5)*8.),q_top(p,(f2-.5)*8.),k2);float glow=q_cap*(1.-smoothstep(.86,.99,r));q_hot+=c*c*glow;diffuseColor.rgb*=(1.-.5*q_cap)*(1.-glow);}else diffuseColor.rgb*=1.-.5*q_cap;\n`}
    if(S)body+=`if(q_scars>0.){vec3 h=vec3(0.);float k=1.,v=(vUv.y-.5)*180.,n=q_noise(vec3(vUv.x*220.,vUv.y*110.,3.));vec2 d;float r,t;${S.map(([,la,lo,w],i)=>`d=vec2(mod((vUv.x-.5)*360.-${f(lo)}+540.,360.)-180.,v-${f(la)});d.x*=${f(Math.cos(la*rad))};t=q_since-${f(.6+i*.3)};if(t>0.){r=length(d)/${f(w/2/deg*1000)};k*=1.-.86*(1.-smoothstep(.3,.62,r+.35*(n-.5)))*smoothstep(0.,.5,t);k*=1.-.5*(1.-smoothstep(.0,.2,abs(length(d-vec2(.0,.0))/${f(w/2/deg*1000)}-.88+.2*(n-.5))))*smoothstep(.2,1.,t)*smoothstep(.75,-.35,d.y/max(.01,length(d)));h+=vec3(1.,.8,.5)*(1.-smoothstep(0.,1.1,r))*exp(-t*3.);}`).join('\n')}
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.16,.1,.08),vec3(1.),k),q_scars);q_hot+=h*q_scars;}\n`;
    body+='diffuseColor.rgb*=1.-max(max(.45*q_field,.78*q_aurora),.72*q_rings);\n';C.since={value:0};
    return{head,body}},
  load(e,C){if(e.cap)new THREE.TextureLoader().load('img/'+e.cap.img,t=>{t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;C.pole.value=t;redraw()})},
  /* before each frame. The marks appear one by one from the moment their section opens */
  tick(e,dt,show){const u=e.coat;if(!u||!u.since)return 0;const on=show==='scars'||u.scars.value>0;u.since.value=on?calm?1e3:u.since.value+dt/1000:0;return!calm&&(this.KEYS.includes(show)&&show!=='rings')},
  need(e){if(e.lines||!e.field)return;e.lines=1;fetch('data/field/'+e.field).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{e.lines=d;redraw()}).catch(()=>setTimeout(()=>{e.lines=0;redraw()},8000))},
  /* bands of light along lines in space. Each line: points, colour, seconds for a pulse to run along it, brightness, start of the pulse */
  ribbons(L,w,glow){const pos=[],nx=[],dat=[],col=[],idx=[];for(const[P,c,sec,b,seed]of L){const b0=pos.length/3,n=P.length;P.forEach((p,i)=>{const q=P[Math.min(i+1,n-1)].clone().sub(P[Math.max(0,i-1)]).add(p);for(const s of[-1,1]){pos.push(p.x,p.y,p.z);nx.push(q.x,q.y,q.z);dat.push(s,i/(n-1),seed,b);col.push(...c,sec)}if(i)idx.push(b0+2*i-2,b0+2*i-1,b0+2*i,b0+2*i-1,b0+2*i+1,b0+2*i)})}
    const g=new THREE.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));A('position',pos,3);A('nxt',nx,3);A('dat',dat,4);A('col',col,4);g.setIndex(idx);
    const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},res:{value:new THREE.Vector2(1,1)},w:{value:w},still:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:RIBBON,
      fragmentShader:`precision highp float;uniform float a,t,still;varying vec4 D,C;void main(){float d=fract(D.z+t/C.w-D.y),b=mix(pow(1.-d,7.),.25,still),e=1.-D.x*D.x;gl_FragColor=vec4(C.rgb*(${glow.toFixed(2)}+b)*D.w*e*a,1.);}`});
    const G=wrap(G=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;G.add(q)});return{G,u:m.uniforms,w}},
  points(A,e){const o=[],k=e.size/2;for(let i=0;i<A.length;i+=3)o.push(v3(A[i],A[i+1],A[i+2]).divideScalar(2000));return o},
  loops(e){const D=e.lines;return e.loops||(e.loops=this.ribbons([...D.lines.map((q,i)=>{const P=this.points(q,e),far=Math.max(...P.map(p=>Math.hypot(p.x,p.z)));return[P,far>3?[.55,.42,1]:far>2?[.75,.5,1]:[1,.62,.85],3+far*1.6,1,(i*.618)%1]})],3,.3))},
  /* the line that joins Io to both poles, wherever Io is now */
  flux(e){const io=BY.io,D=e.lines.io;if(!io||!D)return null;const x=((io.orbit[1]/T*D.length)%D.length+D.length)%D.length,i=Math.floor(x);if(e.flux&&Math.abs(e.flux.x-x)<.02)return e.flux;const A=this.points(D[i],e),B=this.points(D[(i+1)%D.length],e),P=A.map((p,k)=>p.lerp(B[k],x-i));if(e.flux)e.flux.G.children[0].geometry.dispose();
    const spot=wrap(G=>{for(const p of[P[0],P[P.length-1]])glow(G,'#cfdcff',.045,1,p.clone().multiplyScalar(1.01).toArray())});return e.flux={...this.ribbons([[P,[1,.85,.3],5,1.6,0]],3.4,.55),spot,P,x}},
  /* curtains of light standing on the two ovals, and the spots where Io's line comes down */
  curtains(e){if(e.curtains)return e.curtains;const D=e.lines,pos=[],dat=[],idx=[],add=(P,h)=>{const b=pos.length/3,n=P.length;P.concat([P[0]]).forEach((p,i)=>{for(const u of[0,1]){const q=p.clone().multiplyScalar(1+.0015+h*u);pos.push(q.x,q.y,q.z);dat.push(i/n,u,0)}if(i)idx.push(b+2*i-2,b+2*i-1,b+2*i,b+2*i-1,b+2*i+1,b+2*i)})};
    const N=this.points(D.north,e),S=this.points(D.south,e);for(const P of[N,S]){add(P,.085);const c=P.reduce((a,p)=>a.add(p),v3()).divideScalar(P.length);/* a glow on the clouds below */const b=pos.length/3,n=P.length;P.concat([P[0]]).forEach((p,i)=>{for(const u of[0,1]){const q=p.clone().lerp(c,u?.2:-.2);q.multiplyScalar(p.length()/q.length()*1.004);pos.push(q.x,q.y,q.z);dat.push(i/n,u,1)}if(i)idx.push(b+2*i-2,b+2*i-1,b+2*i,b+2*i-1,b+2*i+1,b+2*i)})}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('dat',new THREE.Float32BufferAttribute(dat,3));g.setIndex(idx);
    const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'attribute vec3 dat;varying vec3 D;void main(){D=dat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`precision highp float;uniform float a,t;varying vec3 D;float h(float x){return fract(sin(x*91.7)*4375.5);}float n(float x,float p){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(mod(i,p)),h(mod(i+1.,p)),f);}
void main(){if(D.z>.5){float u=1.-abs(D.y*2.-1.);gl_FragColor=vec4(vec3(.3,.3,1.)*u*u*(.35+.5*n(D.x*9.-t*.25,9.))*a,1.);return;}float r=.55*n(D.x*90.+t*.9,90.)+.45*n(D.x*300.-t*1.7,300.),big=.35+.65*n(D.x*9.-t*.25,9.),b=(1.-D.y)*(1.-D.y)*(.35+1.1*r)*big+.9*exp(-D.y*26.);vec3 c=mix(vec3(.35,.5,1.),vec3(.75,.25,1.),smoothstep(.0,.8,D.y));gl_FragColor=vec4(c*b*1.5*a,1.);}`});
    const G=wrap(G=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;G.add(q)});
    return e.curtains={G,u:m.uniforms,at:N.reduce((a,p)=>p.y<a.y?p:a)}},
  /* each ring: name, inner and outer edge in km from the centre, brightness, colour */
  hoops(e){return e.hoops||(e.hoops=wrap(G=>{for(const[,a,b,k,c]of e.faint){const q=new THREE.RingGeometry(a*980/e.size,b*1020/e.size,240,1),m=new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:new THREE.Color(c)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,extensions:{derivatives:true},vertexShader:'varying float r;void main(){r=length(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`precision highp float;uniform float a;uniform vec3 c;varying float r;void main(){float k=(r-${(a*1000/e.size).toFixed(5)})/${((b-a)*1000/e.size).toFixed(5)},w=fwidth(k);/* a ring thinner than a pixel is drawn a pixel wide, and fainter */gl_FragColor=vec4(c*a*${k.toFixed(3)}*smoothstep(-w,.12,k)*(1.-smoothstep(.93,1.+w,k))*(.55+.45*clamp(k,0.,1.))*min(1.,1.4/max(w,.01)),1.);}`});mesh(G,q,m).rotation.x=-Math.PI/2}}))},
  draw(e,p,d,a){const M=SECTION.mix,t=e.coat?e.coat.time.value:0,say=k=>a*ss(M[k],0,1);if(M.field||M.aurora)this.need(e);
    if(e.lines&&e.lines.lines){const I=this.flux(e);if(M.field)for(const F of[this.loops(e),I])if(F){F.u.t.value=t;F.u.still.value=calm?1:0;F.u.res.value.set(W,H);F.u.w.value=F.w*cl(V/560,.6,1.2);put(F.G,p,d,say('field'),0,e.q)}
      if(M.aurora){const F=this.curtains(e);F.u.t.value=t;put(F.G,p,d,say('aurora'),0,e.q);if(I)put(I.spot,p,d,say('aurora'),0,e.q)}}
    if(M.rings&&e.faint)put(this.hoops(e),p,d,say('rings'),0,e.q)},
  marks(e,p,d,show,lab,faces){const at=q=>p.clone().addScaledVector(q.clone().applyQuaternion(e.q),d);
    if(show==='aurora'&&e.curtains){for(const[t,q]of[['Main aurora',e.curtains.at],['Io’s footprint',e.flux&&e.flux.P[0]]])if(q){const n=q.clone().applyQuaternion(e.q).normalize(),z=at(q);if(faces(z,n))lab(t,z,20,9e4,0,'#dfe4ff')}}
    
    if(show==='rings'&&e.faint)e.faint.forEach(([t,a,b,,,turn])=>{const r=(a+b)/2*1000/e.size,x=v3(1,0,0).applyQuaternion(cam.quaternion).applyQuaternion(e.q.clone().invert());x.y=0;x.normalize().applyAxisAngle(UP,turn*rad);lab(t,at(x.multiplyScalar(r)),0,9e4,0,'#ffe48a')})}};
