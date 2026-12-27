/* Nuclear fusion: the Sun cut open, then one reaction in its core at true scale, 23 powers of ten further down.
   The slider (u) runs from 0 to 3, one unit for each step of the proton-proton chain. Two copies of the first two steps run side by side, because the third needs both.
   Positions in the reaction are in femtometres, and nucleons are 1.7 across, as on the Proton page. */
const FUSE={HOME:9.33,CORE:8.72,CLOSE:-13.84,GAP:2.8e-11,u:0,time:{value:0},
  /* how strongly to show it: 1 on the page, fading while flying in or out */
  on(){if(!cur)return 0;const f=fl&&fl.from!==cur;return cur.fuse?f?ss(fl.e,.15,.7):1:f&&fl.from.fuse?1-ss(fl.e,.2,.7):0},
  hidesSun(){return this.on()>.98&&L<10},
  bg(l){const hot=[104,42,10],small=[30,12,12],far=[6,8,18],m=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);return l>5?m(hot,far,ss(l,7.9,8.75)):m(small,hot,ss(l,-13.4,-7))},
  /* fly between the whole Sun and the reaction; "Reset" then comes back to the same view */
  go(l){cur.L=l;fly(cur);/* on a phone, bring the slider and its caption into view */if(l===this.CLOSE&&W<820)$('panel').scrollTo({top:$('time').offsetTop-8,behavior:calm?'auto':'smooth'})},
  /* where the six nucleons are at u: [x, y, z, how far it has turned into a neutron] */
  nucleons(u){const near=5-3.4*ss(u,0,.25)+1.9*ss(u,.25,.46)-2.72*ss(u,.48,.72),j=ss(u,1.48,1.62),c=4.3-3*ss(u,2.05,2.5),k=ss(u,2.5,2.62),out=ss(u,2.56,2.98)*4.4,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),P=[];
    for(const s of[-1,1]){P.push([...mix([s*(c-.5*j),near+.02*j,0],[s*.55,.55,s*.55],k),0],[...mix([s*(c-.5*j),-near-.02*j,0],[s*.55,-.55,-s*.55],k),ss(u,.72,.84)],[s*(c+.92+(1-ss(u,1.05,1.6))*.9+out),(1-ss(u,1,1.6))*14,0,0])}return P},
  parts(){if(this.N)return this.N;const G=new THREE.Group(),m=[];for(let i=0;i<6;i++){const q=mat('#e0503f',{roughness:.35});ball(G,[0,0,0],.85,q);m.push([q,[1,false]])}G.userData.m=m;return this.N=G},
  /* specks that stream past on the way down, the same at every scale */
  motes(){return this.M||(this.M=wrap(G=>{const P=[];for(let i=0;i<150;i++){const q=fib(150,i),r=10**(.1+rnd()*.9);P.push([q[0]*r,q[1]*r,q[2]*r,2+rnd()*3,1,.78,.42,.25+rnd()*.35])}points(G,P)}))},
  /* nuclei at the average spacing that the core's density gives: about 1 in 3 is helium */
  crowd(){return this.C||(this.C=wrap(G=>{const P=[];for(let x=-7;x<=7;x++)for(let y=-7;y<=7;y++)for(let z=-7;z<=7;z++){if(!x&&!y&&!z||x*x+y*y+z*z>52)continue;const he=rnd()<.32;P.push([x+gau()*.8,y+gau()*.8,z+gau()*.8,he?6:4,1,he?.85:.5,he?.45:.38,.85])}points(G,P)}))},
  draw(rel,s,scr,lab){const a=this.on();if(a<.01)return;const e=cur.fuse?cur:fl.from,p0=rel(e);this.time.value=calm?0:CLOCK;
    const A=a*ss(L,7.9,8.6)*(1-ss(L,10,10.4));if(A>.01&&p0.length()<14){const d=e.size*s;R.clearDepth();put(this.halo||(this.halo=wrap(G=>glow(G,'#ffb24a',2.1,.6))),p0,d,A,1);put(MODEL(e),p0,d,A,1);if(A>.9&&!fl)this.zones(p0,d,scr,lab)}
    if(L<8.6){const v=a*(1-ss(L,7.9,8.6))*ss(L,-10.6,-9.6);if(v>.02)for(let k=Math.floor(L-1);k<=L+1;k++){const w=10**k*s,b=v*ss(w,.03,.2)*(1-ss(w,1.5,8));if(b>.02)put(this.motes(),p0,w,b,1)}
      const c=a*ss(L,-12.9,-11.4)*(1-ss(L,-9.7,-9));if(c>.02)put(this.crowd(),p0,this.GAP*s,c,1)}
    if(L<-11.6)this.react(p0,1e-15*s,a*(1-ss(L,-12.6,-11.6)),scr,lab)},
  zones(p0,d,scr,lab){const w=55*rad,at=(r,up,s)=>v3(s*Math.sin(w)*r*.5*Math.cos(up),r*.5*Math.sin(up),Math.cos(w)*r*.5*Math.cos(up)).multiplyScalar(d).add(p0);
    lab('Core',p0.clone(),0,9e5,0);if(L>8.95){lab('Radiative zone',at(.5,1.25,-1),0,8e5,0);lab('Convection zone',at(.86,1.38,1),0,7e5,0)}},
  react(p0,k,a,scr,lab){const u=this.u,P=this.nucleons(u),G=this.parts(),red=new THREE.Color('#e0503f'),blue=new THREE.Color('#8fb0c2');
    P.forEach(([x,y,z,n],i)=>{const q=G.children[i];q.position.set(x,y,z);q.material.color.copy(red).lerp(blue,n)});put(G,p0,k,a,1);if(a<.6)return;
    const at=(x,y,z=0)=>v3(x,y,z).multiplyScalar(k).add(p0),S=(x,y)=>scr(at(x,y)),px=Math.abs(S(1,0).x-S(0,0).x)||1,name=(t,x,y,pr,c)=>lab(t,at(x,y),0,pr,0,c);
    const flash=(x,y,t0,r,c='255,226,150')=>{const f=u-t0;if(f<0||f>.3)return;const q=S(x,y),w=r*px*(.5+f*3),o=(1-f/.3)**1.5,g0=g.createRadialGradient(q.x,q.y,0,q.x,q.y,w);g0.addColorStop(0,`rgba(255,255,255,${.95*o})`);g0.addColorStop(.3,`rgba(${c},${.6*o})`);g0.addColorStop(1,`rgba(${c},0)`);g.globalCompositeOperation='lighter';g.fillStyle=g0;g.beginPath();g.arc(q.x,q.y,w,0,T);g.fill();g.globalCompositeOperation='source-over'};
    /* a packet of light, drawn as a wave that moves away from (x, y) */
    const ray=(x,y,dx,dy,t0,t1)=>{const f=(u-t0)/(t1-t0);if(f<=0||f>=1)return;const h=.8+f*7.5,n=36,len=2.4;g.strokeStyle='#ffe98a';g.lineWidth=2.4;g.lineCap='round';g.globalAlpha=1-ss(f,.7,1);g.beginPath();for(let i=0;i<=n;i++){const v=i/n,b=h-len*(1-v);if(b<.5)continue;const w=Math.sin(v*T*4)*.34*Math.sin(v*Math.PI),q=S(x+dx*b-dy*w,y+dy*b+dx*w);g.lineTo(q.x,q.y)}g.stroke();g.globalAlpha=1};
    const dot=(x,y,c,t)=>{const q=S(x,y),r=cl(px*.3,6,11);g.fillStyle=c;g.beginPath();g.arc(q.x,q.y,r,0,T);g.fill();g.strokeStyle='#1a0c08';g.lineWidth=1.8;g.beginPath();g.moveTo(q.x-r*.5,q.y);g.lineTo(q.x+r*.5,q.y);if(t){g.moveTo(q.x,q.y-r*.5);g.lineTo(q.x,q.y+r*.5)}g.stroke()};
    for(const s of[-1,1]){
      flash(s*4.3,0,.7,2.6);
      if(u>.74&&u<.92){const f=ss(u,.74,.92),m=ss(u,.76,.92);dot(s*(4.3+1.9*f),2.6*f,'#ffd84a',1);dot(s*(6.4-.2*m),4.4-1.8*m,'#8fc4ff',0);name('Positron',s*(4.3+1.9*f)-s*1.2,2.6*f+.9,6e5,'#ffe48a')}
      flash(s*6.2,2.6,.92,1.5);ray(s*6.2,2.6,0,1,.92,1.2);ray(s*6.2,2.6,0,-1,.92,1.2);
      if(u>.74&&u<1){const f=(u-.74)/.26,q=S(s*(4.3-2.6*f),-1-7*f),b=S(s*(4.3-2.6*f*.6),-1-7*f*.6);g.strokeStyle='#e8ecff';g.globalAlpha=.8*(1-ss(f,.8,1));g.lineWidth=1.6;g.setLineDash([3,4]);g.beginPath();g.moveTo(b.x,b.y);g.lineTo(q.x,q.y);g.stroke();g.setLineDash([]);g.fillStyle='#fff';g.beginPath();g.arc(q.x,q.y,3.2,0,T);g.fill();g.globalAlpha=1;if(f<.75)name('Neutrino',s*(4.3-2.6*f),-1.9-7*f,5e5,'#e8ecff')}
      flash(s*4.3,0,1.6,2.8);ray(s*4.3,0,0,1,1.6,1.98);if(u>1.68&&u<1.9)name('Gamma ray',s*4.3,5.6,5e5,'#ffe98a');
      if(u<.62)for(const i of[0,1])name('Proton',s*4.3,P[s<0?i:i+3][1]+(i?-1.5:1.5),4e5-i);
      else if(u>.82&&u<1.55)name('Deuterium',s*4.3,-2.4,4e5);
      else if(u>=1.62&&u<2.42)name('Helium-3',P[s<0?1:4][0]+s*.4,-2.4,4e5);
      if(u>1.1&&u<1.5)name('Proton',P[s<0?2:5][0],P[s<0?2:5][1]+1.5,3e5);
      if(u>2.7)name('Proton',P[s<0?2:5][0],-1.6,3e5)}
    flash(0,0,2.52,4.4);if(u>2.62)name('Helium-4',0,-2.4,6e5)}};
/* one material for every cut face, coloured by how far each point is from the centre */
D.fusion=G=>{const w=55*Math.PI/180,m=core=>new THREE.ShaderMaterial({uniforms:{a:{value:1},t:FUSE.time,core:{value:core}},transparent:true,side:THREE.DoubleSide,
    vertexShader:'varying vec3 p,n,e;void main(){vec4 m=modelViewMatrix*vec4(position,1.);p=position*2.;n=normalMatrix*normal;e=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec3 p,n,e;uniform float a,t,core;
float h(vec3 q){q=fract(q*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
float v(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float r=length(p),face=abs(dot(normalize(n),normalize(e)));vec3 c;
 if(core>.5){vec3 q=p*26.+40.;vec3 i=floor(q);float s=h(i),b=pow(max(0.,sin(t*(1.5+s*2.)+s*40.)),14.)*smoothstep(.5,.0,length(fract(q)-.5))*step(.55,s);c=mix(vec3(1.,.74,.26),vec3(1.,.95,.74),smoothstep(.15,.95,face))+b*.5;}
 else if(r>.99){float g=v(p*22.+vec3(0.,0.,t*.25))*.6+v(p*48.-vec3(t*.3,0.,0.))*.4;c=mix(vec3(.86,.36,.05),vec3(1.,.8,.34),g)*(.55+.5*face);}
 else if(r>.7){float d=(r-.7)/.3;vec3 q=p*9.;q+=1.4*vec3(v(q+t*.22),v(q+9.-t*.2),v(q+17.+t*.18));float g=v(q)*.65+v(q*2.3)*.35;c=mix(vec3(.62,.13,.02),vec3(1.,.55,.14),smoothstep(.25,.75,g))*(1.-.12*d);}
 else{float d=clamp((r-.25)/.45,0.,1.);c=mix(vec3(1.,.8,.32),vec3(.93,.4,.08),d)*(.95+.1*v(p*14.+t*.1));}
 if(core<.5&&r<.99)c*=1.-.45*smoothstep(.007,.0,abs(r-.7));
 gl_FragColor=vec4(c,a);}`});
  const cut=m(0),keep=T-2*w,at=Math.PI/2+w;
  mesh(G,new THREE.SphereGeometry(.5,96,40,0,T,Math.PI/2,Math.PI/2),cut);mesh(G,new THREE.SphereGeometry(.5,80,40,at,keep,0,Math.PI/2),cut);
  for(const s of[-1,1])mesh(G,new THREE.CircleGeometry(.4965,64,0,Math.PI/2).rotateY(Math.atan2(-Math.cos(s*w),Math.sin(s*w))),cut);
  mesh(G,new THREE.CircleGeometry(.4965,64,Math.PI/2-w,2*w).rotateX(Math.PI/2),cut);mesh(G,SPH,m(1),null,.125)};
CTL.fusion={range:()=>[0,3,.005],get:()=>FUSE.u,what:'Progress of the reaction',
  init(e){if(cur!==e){e.L=FUSE.HOME;FUSE.u=0}},
  set(u){const moved=Math.abs(u-FUSE.u)>1e-6;FUSE.u=u=cl(u,0,3);if(moved&&!fl&&L>-13)FUSE.go(FUSE.CLOSE);
    if(!u)return['One reaction','Press Play to dive into the core and watch hydrogen become helium.'];
    if(u<.62)return['Step 1: two protons meet','Both carry a positive charge, so they push each other away. An average proton in the core bounces around for billions of years before it sticks to another.'];
    if(u<1)return['Step 1: two protons fuse','This time they stick. One proton turns into a neutron, and a positron and a neutrino fly out. What’s left is deuterium, a heavy form of hydrogen.'];
    if(u<1.6)return['Step 2: a third proton arrives','Within seconds, another proton hits the deuterium.'];
    if(u<2)return['Step 2: helium-3 forms','The three join up as helium-3, and a gamma ray carries energy away.'];
    if(u<2.52)return['Step 3: two helium-3 nuclei meet','This can take a long time. Estimates of the average wait run from hundreds of years to about a million.'];
    return['Step 3: helium-4 forms','Two protons are thrown back. Overall, four protons have become one helium nucleus with 0.7% less mass. The missing mass has turned into energy.']},
  rate:()=>fl?0:.2,views:()=>[['Whole Sun',FUSE.HOME],['Core',FUSE.CORE],['One reaction',FUSE.CLOSE]],view(v){FUSE.go(v[1])}};
