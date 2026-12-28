/* The Sun: its face, and the scenes for the sections of its page (see VIEWS in sections.js).
   In the view the Sun is 1 across. Its brightness patterns are worked out in the shader, from the size and life of real granules and spots, and aren't a picture of one day.
   Lengths beyond it, such as the solar wind, are in AU, on the flat plane that the planets nearly share. */
const SUNNY=(()=>{
  const D0=1391e6,SPOT=[15,0],V3=(la,lo,r=.5)=>onBall(la,lo).multiplyScalar(r),mixOf=k=>ss(SECTION.mix[k]||0,0,1);
  /* one group of spots: [degrees north, degrees east, radius as an angle in degrees]. The leading pair is the largest */
  const GROUP=[[15,0,1.75],[14.2,-6.2,1.25],[15.6,-2.6,.5],[13.6,-2.2,.38],[15.4,-4.1,.55],[13,-4.4,.32],[16.7,-5.6,.42],[14.3,-8.4,.36],[16.2,1.9,.3],[-19,38,.8],[-18.4,35,.5],[11,-47,.7],[11.6,-50,.42]];
  /* the 11-year rhythm, in 11 seconds: spots start about 30 degrees from the equator, and later ones form nearer to it. These are made up, but follow that pattern */
  const YEARS=11,RHYTHM=[...Array(120)].map((_,i)=>{const h=n=>{const x=Math.sin(i*127.1+n*311.7)*43758.5;return x-Math.floor(x)},u=(i+h(1))/120,t=.3+YEARS*.93*(u<.4?Math.sqrt(u*.4):1-Math.sqrt((1-u)*.6));return{t,la:(i%2?1:-1)*(29-24*t/YEARS+(h(2)-.5)*11),lo:(h(3)-.5)*130,r:1+h(4)**2*2.6}});
  const PLACES_=[...Array(26)].map(()=>new THREE.Vector4());
  const spots=()=>{const c=mixOf('cycle'),T0=VIEWS.cycle.t%(YEARS+1);PLACES_.forEach(q=>q.set(0,1,0,0));let i=0;for(const[la,lo,r]of GROUP){const v=onBall(la,lo);PLACES_[i++].set(v.x,v.y,v.z,r*rad*(1-c))}
    if(c)for(const q of RHYTHM){const age=T0-q.t;if(age<0||age>.75||i>25)continue;const v=onBall(q.la,q.lo);PLACES_[i++].set(v.x,v.y,v.z,q.r*rad*c*ss(age,0,.12)*(1-ss(age,.5,.75)))}return PLACES_};
  /* ---------- the Sun's face ---------- */
  const NOISE=`float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const live=(f)=>({get value(){return f()}});
  const face=()=>new THREE.ShaderMaterial({clipping:true,extensions:{derivatives:true},uniforms:{a:{value:1},s:live(spots),t:live(()=>calm?0:Math.max(VIEWS.boil.t,VIEWS.spots.t)),turn:live(()=>VIEWS.shear.t%14/8*27),shear:live(()=>mixOf('shear')*ss(VIEWS.shear.t%14,0,.5)*(calm?1:1-ss(VIEWS.shear.t%14,13.3,14))),dim:live(()=>.6*mixOf('earths')+.7*mixOf('shear')+.35*mixOf('cycle')+.45*mixOf('flare'))},
    vertexShader:`#include <clipping_planes_pars_vertex>
varying vec3 n,v,o;void main(){o=position*2.;vec4 mvPosition=modelViewMatrix*vec4(position,1.);v=-mvPosition.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}`,
    fragmentShader:`precision highp float;
#include <clipping_planes_pars_fragment>
varying vec3 n,v,o;uniform float a,t,turn,shear,dim;uniform vec4 s[26];
${NOISE}
/* boiling cells, about 1,000 to 1,500 km across: x is how far from the nearest edge, y a number for each cell */
vec2 cells(vec3 p){vec3 i=floor(p),f=p-i;float a1=9.,a2=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),h=h3(i+g+200.),c=g+.5+.38*sin(t*(.25+.35*h.yzx)+6.283*h)-f;float d=dot(c,c);if(d<a1){a2=a1;a1=d;id=h.x;}else if(d<a2)a2=d;}return vec2(sqrt(a2)-sqrt(a1),id);}
void main(){
#include <clipping_planes_fragment>
 vec3 p=normalize(o),g=p*535.;float mu=clamp(dot(normalize(n),normalize(v)),0.,1.),fine=1.-smoothstep(.25,.8,length(fwidth(g))),b=1.;
 b+=(.5-ns(p*34.))*.07+(.5-ns(p*110.))*.09*(1.-fine)+(ns(p*70.)-.5)*.1*fine;
 if(fine>0.){vec2 c=cells(g+.35*vec3(ns(g*1.7),ns(g*1.7+9.),ns(g*1.7+21.)));b*=mix(1.,mix(.58,1.,smoothstep(-.02,.34,c.x))*(.86+.24*c.y)+.1*smoothstep(.2,.75,c.x),fine);}
 for(int i=0;i<26;i++){float r=s[i].w;if(r<=0.)continue;vec3 q=p-s[i].xyz;float d=length(q)/r;if(d>1.6)continue;d+=.34*(ns(p/r*2.3+float(i))-.5)+.12*(ns(p/r*7.)-.5);
  vec3 e=normalize(cross(vec3(0,1,0),s[i].xyz)),f=cross(s[i].xyz,e);float w=atan(dot(q,f),dot(q,e)),l=ns(vec3(cos(w)*17.,sin(w)*17.,d*2.6-t*.12+float(i)))*.65+ns(vec3(cos(w)*38.,sin(w)*38.,d*4.-t*.2))*.35;
  float pen=.5+.42*l,um=.12+.05*ns(p/r*9.);b=mix(b,mix(pen,um,1.-smoothstep(.36,.52,d+.16*(l-.5))),1.-smoothstep(.84,1.02,d+.2*(l-.5)));}
 b*=.42+.58*pow(mu,.62);b*=1.-dim*.55;
 if(shear>0.){float q=p.y*p.y,lo=degrees(atan(-p.z,p.x))-(14.71-2.39*q-1.78*q*q)*turn,k=abs(fract(lo/45.)-.5)*45.*cos(asin(p.y)),w=fwidth(k)+.35;k=1.-smoothstep(.55,.55+w,22.5*cos(asin(p.y))-k);k*=1.-smoothstep(.93,.985,abs(p.y));b=mix(b,1.5,k*shear);}
 vec3 c=vec3(pow(b,.6),.85*pow(b,1.15),.58*pow(b,2.));gl_FragColor=vec4(min(c,vec3(1.)),a);}`});
  let hush=0;
  const plain=D.star;D.star=(G,e)=>{if(e.id!=='sun')return plain(G,e);mesh(G,new THREE.SphereGeometry(.5,192,128),face());rim(G,'#ff9a4a',.5015,2.4,.4);const q=glow(G,e.color,3.4,.5);q.onBeforeRender=()=>{q.material.opacity*=1-Math.max(hush*mixOf('corona'),.55*mixOf('earths'),.6*mixOf('flare'),.8*mixOf('spots'),.8*mixOf('boil'))}};

  /* ---------- helpers ---------- */
  const own={},get=(k,f)=>own[k]||(own[k]=f()),gold='#ffe48a',flat=(r,a)=>v3(r*Math.cos(a),0,-r*Math.sin(a)),scale=o=>o.d/o.e.size,narrow=()=>W-LX<560;
  const earth=(o,p,a=o.a)=>{HOME.tick(lays(),8,CLOCK,cam.position.clone().sub(p).applyQuaternion(BY.earth.q.clone().invert()).normalize().multiplyScalar(3));put(MODEL(BY.earth),p,BY.earth.size*scale(o),a,0,BY.earth.q)};
  const run=(o,P,c,w,a,dash)=>IDEA.trace(o.scr,P,c,w,a,dash);
  const badge=(o,t,p=o.p,dy=0,c=gold)=>o.lab(t,p,dy,1.2e6,0,c);
  const lineUp=(F,o,a,turn=o.q,at=o.p,size=o.d)=>{F.u.t.value=o.t;F.u.still.value=calm?1:0;F.u.res.value.set(W,H);F.u.w.value=F.w*cl(V/560,.6,1.2);put(F.G,at,size,a,0,turn)};
  /* the big arches over a group of spots, and a rope of gas breaking away. The rope is 1 tall and stands at the origin, pointing along up */
  const frame=()=>{const c=onBall(...SPOT),n=v3(0,1,0).addScaledVector(c,-c.y).normalize(),e=n.clone().cross(c).normalize();return{c,n,e}};
  const arches=()=>{const{c,n,e}=frame(),L=[];for(let i=0;i<34;i++){const r=q=>{const x=Math.sin(i*91.7+q*47.3)*4375.5;return x-Math.floor(x)},w=.016+.075*r(1)**1.4,mid=c.clone().addScaledVector(e,-.055+(r(2)-.5)*.05).addScaledVector(n,(r(3)-.5)*.07).normalize().multiplyScalar(.5),ax=e.clone().multiplyScalar(Math.cos((r(4)-.5)*.9)).addScaledVector(n,Math.sin((r(4)-.5)*.9)),up=c.clone().addScaledVector(n,(r(5)-.5)*.7).normalize(),P=[];for(let k=0;k<=36;k++){const f=k/36*Math.PI;P.push(mid.clone().addScaledVector(ax,-Math.cos(f)*w).addScaledVector(up,Math.sin(f)*w*1.35-.002))}L.push([P,r(6)>.5?[1,.62,.2]:[1,.82,.42],2+r(7)*3,.55+.6*r(8),r(9)])}return GIANT.ribbons(L,3,.5)};
  const rope=()=>{const{c,n,e}=frame(),L=[];for(let i=0;i<24;i++){const P=[],k0=.4+.6*((i*7)%5)/4;for(let k=0;k<=100;k++){const u=k/100*2-1,f=u*Math.PI*.93,foot=ss(Math.abs(u),.45,1),w=(.03+.17*(1-foot))*k0,g=i/24*T+u*9,x=.4*Math.sin(f)*(1-foot*.75),y=(.58+.4*Math.cos(f))*(1-foot)+foot*.18*(1-ss(Math.abs(u),.8,1)),r=w*Math.cos(g);
      P.push(c.clone().multiplyScalar(y+Math.cos(f)*r).addScaledVector(e,x+Math.sin(f)*r).addScaledVector(n,w*Math.sin(g)))}L.push([P,i%3?[1,.5,.18]:[1,.78,.5],2.5+(i%4)*.6,.65,(i*.618)%1])}return GIANT.ribbons(L,3.2,.5)};
  /* a picture of the corona that always faces the reader */
  const photo=()=>{const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},m:{value:null}},transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float;uniform float a;uniform sampler2D m;varying vec2 q;void main(){float r=length(q)*2.;vec3 c=texture2D(m,q/1.283+.5).rgb;c=pow(c,vec3(.85))*1.12;c*=1.-smoothstep(1.02,1.27,max(r*.985,max(abs(q.x),abs(q.y))*2.));gl_FragColor=vec4(c,a*max(1.-smoothstep(.985,1.01,r),clamp(max(c.r,c.g)*1.6,0.,1.)));}'});
    new THREE.TextureLoader().load('img/sun_corona.webp',t=>{t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;m.uniforms.m.value=t;hush=1;redraw()});return{m,G:wrap(G=>mesh(G,new THREE.PlaneGeometry(1.283,1.283),m))}};
  /* specks of the solar wind, carried straight out by the shader */
  const specks=()=>{const n=900,P=new Float32Array(n*3),Q=new Float32Array(n*2);for(let i=0;i<n;i++){const a=rnd()*T,y=(rnd()-.5)*.24;P.set([Math.cos(a),y,Math.sin(a)],i*3);Q.set([rnd(),.5+rnd()*.8],i*2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('w',new THREE.BufferAttribute(Q,2));
    const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},z:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec2 w;uniform float t,z;varying float f;void main(){float r=fract(w.x+t/14.*(.85+.3*w.y))*7.;f=smoothstep(0.,.3,r)*(1.-smoothstep(4.5,7.,r))*w.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*r,1.);gl_PointSize=z*2.6;}',
      fragmentShader:'uniform float a;varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.8,.5)*f,a*(1.-smoothstep(.3,1.,d)));}'});return{m,G:wrap(G=>{const q=new THREE.Points(g,m);q.frustumCulled=false;G.add(q)})}};
  /* the wind leaves straight out while the Sun turns, so what left one spot lies along a spiral. 400 km/s, one turn in 25.4 days */
  const WIND=4e5,SPIN=T/(25.4*86400),spiral=()=>GIANT.ribbons([...Array(8)].map((_,i)=>[[...Array(121)].map((_,k)=>{const r=.01+k/120*7;return flat(r,i/8*T-SPIN*r*AU/WIND)}),i%2?[1,.55,.25]:[.45,.7,1],7,.75,i/8]),2.6,.4);
  const giant=()=>{const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0}},transparent:true,vertexShader:'varying vec3 n,v,o;void main(){o=position*2.;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
      fragmentShader:`precision highp float;uniform float a,t;varying vec3 n,v,o;${NOISE}
void main(){vec3 p=normalize(o);float mu=clamp(dot(normalize(n),normalize(v)),0.,1.),b=.62+.5*ns(p*2.6+t*.12)+.3*(ns(p*6.-t*.2)-.5);b*=.3+.7*pow(mu,.7);gl_FragColor=vec4(pow(b,.7)*1.1,.5*pow(b,1.5),.2*pow(b,2.2),a*smoothstep(0.,.12,mu));}`});
    return{m,G:wrap(G=>mesh(G,new THREE.SphereGeometry(.5,96,64),m)),halo:wrap(G=>glow(G,'#ff6a3a',2.1,.5)),cloud:wrap(G=>{rim(G,'#6fd0ff',.5,1.6,.55);rim(G,'#ff7a5a',.62,2.4,.5);glow(G,'#7fc4ff',1.2,.25)}),dwarf:wrap(G=>glow(G,'#dfeaff',1,1))}};
  /* Parker Solar Probe's path: 6.9 million km from the Sun's centre at its nearest, out to about the orbit of Venus */
  const NEAR=(6.1e9+D0/2)/AU,FAR=.73,PA=(NEAR+FAR)/2,PE=1-NEAR/PA,GM=1.32712e20,DIR=2.2;
  const probe=E=>{const x=PA*(Math.cos(E)-PE),y=PA*Math.sqrt(1-PE*PE)*Math.sin(E);return flat(Math.hypot(x,y),Math.atan2(y,x)+DIR)};
  const planets=['mercury','venus','earth','mars'];

  SECTION.add({
    earths:{still:9,note:'Sizes are to scale, but not the gaps: the real Earth is 107 times the Sun’s width away.',
      draw(o){const n=109,S=get('row',()=>{const w={};w.G=IDEA.parts(G=>{const m=mat('#4d9bea',{roughness:.6});m.emissive=new THREE.Color('#1c4f8f');w.M=IDEA.many(G,new THREE.SphereGeometry(1,16,12),m,n)});return w}),f=ss(o.t,.6,4.6)*n;for(let i=0;i<n;i++)IDEA.set(S.M,i,(i+.5)/n-.5,0,0,.5/n*ss(f-i,0,1)+1e-6);S.M.instanceMatrix.needsUpdate=true;const D=o.p.distanceTo(cam.position),k=D/Math.sqrt(D*D-o.d*o.d/4);put(S.G,o.p,o.d*k,o.a,1,cam.quaternion);
        const J=BY.jupiter,j=o.p.clone().add(v3(-.12,-.27,0).multiplyScalar(o.d*k).applyQuaternion(cam.quaternion));put(MODEL(J),j,J.size*scale(o),o.a*ss(o.t,4.6,5.4),0,J.q)},
      marks(o){if(o.k<.9)return;const at=(x,y)=>o.p.clone().add(v3(x,y,0).multiplyScalar(o.d).applyQuaternion(cam.quaternion)),n=Math.round(ss(o.t,.6,4.6)*109);if(n)badge(o,n<109?`${n} Earths`:'109 Earths side by side',at(0,.055),0,'#fff');if(o.t>5)badge(o,'Jupiter',at(-.12,-.27),V*o.d*.06+12,'#fff')}},
    boil:{still:0,aim:[9,-3,1],note:'They are drawn at their real size, in made-up places. They change about 100 times faster here than in life. Earth is there only for scale.',
      draw(o){earth(o,this.at(o))},at:o=>o.p.clone().add(V3(9,-3,.5046).add(v3(.0085,-.0065,0).applyAxisAngle(UP,-3*rad+Math.PI/2)).multiplyScalar(o.d).applyQuaternion(o.q)),
      marks(o){if(o.k<.9)return;badge(o,'Earth',this.at(o),V*BY.earth.size*scale(o)*.5+15,'#fff')}},
    spots:{still:0,aim:[14.4,-3,1],note:'A made-up group with typical sizes. Earth is there only for scale.',
      draw(o){earth(o,this.at(o))},at:o=>o.p.clone().add(V3(10.2,1.4,.506).multiplyScalar(o.d).applyQuaternion(o.q)),
      marks(o){if(o.k<.9)return;const at=(la,lo)=>o.p.clone().add(V3(la,lo).multiplyScalar(o.d).applyQuaternion(o.q));badge(o,'Earth',this.at(o),V*BY.earth.size*scale(o)*.5+15,'#fff');const u=at(15,0);if(o.pin(u,3,'#ffd84a'))badge(o,'Dark centre, about 3,400 °C',u,-16)}},
    shear:{still:8,note:'The lines are imagined, to show the turning. Each second here is about three days.',
      marks(o){if(o.k<.9)return;const at=(la,lo)=>o.p.clone().add(V3(la,lo,.51).multiplyScalar(o.d).applyQuaternion(o.q));badge(o,`Day ${Math.round(o.t%14/8*27)}`,o.p.clone().add(v3(0,-.5,0).multiplyScalar(o.d).applyQuaternion(cam.quaternion)),24,'#fff');badge(o,'Equator: about 25 days a turn',at(0,6));badge(o,'Near the poles: about 36 days',at(66,6))}},
    cycle:{still:5.6,note:'These spots are made up, but they follow the real pattern. Each second here is one year.',
      marks(o){if(o.k<.9)return;const y=o.t%(YEARS+1),n=Math.min(11,Math.floor(y)+1);badge(o,y<1.6?`Year ${n}: few spots, far from the equator`:y<4.2?`Year ${n}: more and more spots`:y<6.8?`Year ${n}: the busiest time`:y<9.8?`Year ${n}: fewer, and nearer the equator`:'Quiet again, with the magnetic poles swapped',o.p.clone().add(v3(0,-.5,0).multiplyScalar(o.d).applyQuaternion(cam.quaternion)),17,'#fff')}},
    flare:{still:4.3,aim:[14,-3,1.2,1],note:'A simplified drawing of a typical flare and eruption, thousands of times faster than in life. Earth is there only for scale.',LOOP:10,high:t=>.08+1.15*ss(t,1,9.5),
      base:o=>o.p.clone().add(V3(14.4,-3.2).multiplyScalar(o.d).applyQuaternion(o.q)),
      draw(o){const t=o.t%this.LOOP,A=get('arches',arches),B=get('rope',rope),F=get('flash',()=>wrap(G=>glow(G,'#fff3cf',1,1))),h=this.high(t),k=t<1.4?0:ss(t,1.4,2)*(1-ss(t,6.4,9)),hot=t>1.2?Math.exp(-(t-1.2)/.9):ss(t,1,1.2);
        lineUp(A,o,o.a*(.75+hot*.9));if(k>.01)lineUp(B,{...o,t:o.t},o.a*k,o.q,this.base(o),o.d*h);if(hot>.02)put(F,this.base(o),o.d*(.06+.26*hot),o.a*Math.min(1,hot*1.2),0);put(get('dot',()=>wrap(G=>{const m=mat('#4d9bea');m.emissive=new THREE.Color('#1c4f8f');ball(G,[0,0,0],.5,m,SPS)})),this.at(o),BY.earth.size*scale(o),o.a,0)},
      at:o=>o.p.clone().add(V3(-10,-3,.56).multiplyScalar(o.d).applyQuaternion(o.q)),
      marks(o){if(o.k<.9)return;const t=o.t%this.LOOP;badge(o,'Earth',this.at(o),16,'#fff');if(t<1)badge(o,'Arches of hot gas',this.base(o),-V*o.d*.13-8);else if(t<2.8)badge(o,'Flare: a flash of light',this.base(o),-V*o.d*.13-8);else if(t<8){const{c}=frame(),h=this.high(t);badge(o,'Eruption: billions of tonnes of gas',this.base(o).addScaledVector(c.applyQuaternion(o.q),o.d*Math.min(.3,h*.5)),-V*o.d*h*.34-14)}}},
    corona:{still:0,note:'A real picture in ultraviolet light, taken by NASA’s Solar Dynamics Observatory on 10 September 2025. The gold colour is added, because our eyes can’t see this light.',
      draw(o){const S=get('photo',photo);if(!S.m.uniforms.m.value)return;const D=o.p.distanceTo(cam.position),k=D/Math.sqrt(D*D-o.d*o.d/4);put(S.G,o.p,o.d*k,o.a,1,cam.quaternion)},
      marks(o){if(o.k<.9)return;const at=(x,y)=>o.p.clone().add(v3(x,y,0).multiplyScalar(o.d).applyQuaternion(cam.quaternion));badge(o,'Arches over sunspots',at(.21,-.2),26);badge(o,'Corona',at(0,.56),0)}},
    sunlight:{still:8.4,note:'The planets are where they are today, and the distances are to scale. The light is 60 times faster here than in life, so each second is a minute.',LOOP:15,
      marks(o){const t=Math.max(0,o.t%this.LOOP-.6),k=AU*scale(o),r=t*60*2.998e8/AU,ring=q=>[...Array(145)].map((_,i)=>o.p.clone().add(flat(q*k,i/144*T))),out=1-ss(o.t%this.LOOP,14,15);for(let i=0;i<14;i++){const q=r-i*.018;if(q>.004)run(o,ring(q),'#ffe9a8',i?3:2.6,o.a*out*(i?.3*(1-i/14)**1.6:.95))}
        if(o.k<.9)return;badge(o,t<.1?'Light sets off':`${Math.floor(t)} minute${Math.floor(t)===1?'':'s'}`,o.p.clone().add(v3(0,0,1).applyQuaternion(cam.quaternion).setY(0).normalize().multiplyScalar(k*Math.max(.12,r))),20,'#fff');
        for(const n of planets){const v=BY[n].b.clone().sub(o.e.b),m=v.length()/2.998e8/60;if(t>m){const p=o.p.clone().addScaledVector(v,scale(o));o.pin(p,3.5,'#ffd84a');badge(o,`${m.toFixed(n==='mercury'?1:0)} minutes`,p,-15)}}}},
    solarwind:{still:3,note:'Simplified: the real wind is gusty, and much too thin to see. The planets’ paths are to scale. Each second here is about two days.',
      draw(o){const k=AU*scale(o),S=get('spiral',spiral),P=get('specks',specks),q=new THREE.Quaternion().setFromAxisAngle(UP,o.t/2*AU/WIND*SPIN);lineUp(S,o,o.a*.8,q,o.p,k);P.m.uniforms.t.value=o.t;P.m.uniforms.z.value=PR*cl(V/560,.7,1.3);put(P.G,o.p,k,o.a,0)},
      marks(o){if(o.k<.9)return;badge(o,'Solar wind',o.p.clone().add(flat(3.4*AU*scale(o),-1.1)),0)}},
    redgiant:{still:9,note:'Sizes and distances are to scale, from computer models of stars like the Sun. The planets are drawn over the giant, on today’s paths, though they will drift outwards. How the Sun will shed its last layers is less certain.',LOOP:18,
      size(t){return t<3?1:t<8.5?10**(Math.log10(256)*ss(t,3,8.5)**.8):t<11?256:256*(1-ss(t,11,12.6))},
      draw(o){const t=o.t%this.LOOP,S=get('giant',giant),r=this.size(t),a=o.a*ss(r,1,4)*(1-ss(t,12,12.6));S.m.uniforms.t.value=o.t;if(a>.01){put(S.halo,o.p,o.d*r*1.25,a*.8,0);put(S.G,o.p,o.d*r*(1+.012*Math.sin(o.t*1.7)*ss(r,60,256)),a,0,o.q)}
        const c=ss(t,11,12.4)*(1-ss(t,16.4,17.8));if(c>.01){put(S.cloud,o.p,o.d*256*(1+(t-11)*.17),o.a*c*.9,0,o.q)}if(t>12)put(S.dwarf,o.p,.05,o.a*ss(t,12,13)*(1-ss(t,17.3,18)),1)},
      marks(o){if(o.k<.9)return;const t=o.t%this.LOOP,r=Math.max(this.size(t),20)*o.d/2;badge(o,t<3?'Today: a dot at this scale':t<8?'Swelling, in more than 5 billion years':t<11?'A red giant, about 256 times wider':t<13?'The outer layers drift away':'A white dwarf, about as wide as Earth',o.p.clone().add(v3(0,-r,0).applyQuaternion(cam.quaternion)),24)}},
    parker:{still:3.2,note:'The path’s size and shape are to scale, but not which way it points. The probe is slowed down near the Sun here. In life, one lap takes about 88 days.',LOOP:12,
      marks(o){const k=AU*scale(o),E=Math.PI+(o.t%this.LOOP)/this.LOOP*T,at=e=>o.p.clone().addScaledVector(probe(e),k),n=160;run(o,[...Array(n+1)].map((_,i)=>at(i/n*T)),'#ffffff',1.3,o.a*.4);run(o,[...Array(41)].map((_,i)=>at(E-(1-i/40)*1.1)),'#ffd84a',2.6,o.a*.95);
        const p=at(E),r=PA*(1-PE*Math.cos(E))*AU,v=Math.sqrt(GM*(2/r-1/(PA*AU)))*3.6;o.pin(p,6,'#ffd84a',1);if(o.k<.9)return;badge(o,'Parker Solar Probe',p,-20);badge(o,`${(Math.round(v/1e4)*1e4).toLocaleString('en')} km/h`,p,20,'#fff')}}
  });
  return{SPOT,frame}})();
