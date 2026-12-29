/* The 3D scenes of the Light page. See ideas.js for what a scene needs. */
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace,fit,turned,say,under}=IDEA,own={},get=(k,f)=>own[k]||(own[k]=f()),ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide};
  const glass=(o={})=>mat('#bfe4ff',{transparent:true,opacity:.2,roughness:.06,metalness:.1,depthWrite:false,side:THREE.DoubleSide,...o});
  /* the colour the eye sees for one wavelength in nanometres: a fit to the CIE 1931 measurements by Wyman, Sloan and Shirley (2013). xyz adds up, hue is for drawing */
  const bell=(x,m,a,b)=>Math.exp(-.5*((x-m)/(x<m?a:b))**2);
  const xyz=n=>[1.056*bell(n,599.8,37.9,31)+.362*bell(n,442,16,26.7)-.065*bell(n,501.1,20.4,26.2),.821*bell(n,568.8,46.9,40.5)+.286*bell(n,530.9,16.3,31.1),1.217*bell(n,437,11.8,36)+.681*bell(n,459,26,13.8)];
  const rgb=([x,y,z])=>[3.2406*x-1.5372*y-.4986*z,-.9689*x+1.8758*y+.0415*z,.0557*x-.204*y+1.057*z];
  const hue=n=>{const c=rgb(xyz(n)).map(v=>Math.max(0,v)),m=Math.max(...c,1e-9),k=ss(n,372,425)*(1-ss(n,665,745));return c.map(v=>(v/m)**.4545*k)},css=n=>{const c=hue(n).map(v=>255*v|0);return`rgb(${c})`};
  /* the colour of something glowing at a temperature in kelvin, from Planck's law */
  const planck=(nm,K)=>1/((nm/1000)**5*(Math.exp(14387.77/(nm/1000*K))-1));
  const heat=K=>{const s=[0,0,0];for(let n=380;n<=780;n+=10){const p=planck(n,K);xyz(n).forEach((v,i)=>s[i]+=v*p)}const c=rgb(s).map(v=>Math.max(0,v)),m=Math.max(...c);return c.map(v=>(v/m)**.4545)};
  Object.assign(IDEA,{hue,planck});
  /* flat coloured strips: a mesh of triangles with a colour at each corner */
  const strips=(G,T3,m)=>{const g=new THREE.BufferGeometry(),P=[],C=[];for(const[p,c]of T3){P.push(...p);C.push(...c)}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return mesh(G,g,m||new THREE.MeshBasicMaterial({vertexColors:true,...ADD}))};
  /* bending at a surface: direction d, unit normal n against it, and the ratio of the two indexes */
  const bend=(d,n,k)=>{const c=-(d[0]*n[0]+d[1]*n[1]),s=1-k*k*(1-c*c),q=k*c-Math.sqrt(s);return[k*d[0]+q*n[0],k*d[1]+q*n[1]]};
  /* where a ray from p along d meets the line from a to b */
  const meet=(p,d,a,b)=>{const e=[b[0]-a[0],b[1]-a[1]],D=d[0]*e[1]-d[1]*e[0],t=((a[0]-p[0])*e[1]-(a[1]-p[1])*e[0])/D;return[p[0]+d[0]*t,p[1]+d[1]*t]};
  /* a picture that fills the view behind the words, facing the reader */
  const PLAIN='varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

  return{
  /* ---------- opening view: a prism. Every ray is worked out for real dense flint glass (SF10) ---------- */
  prism:{solo:1,bare:1,still:4,note:'The paths are worked out for a real kind of glass, dense flint, which spreads the colours widely. In life you see the beams only where dust or mist catches them.',
    n(nm){const w=(nm/1000)**2;return Math.sqrt(1+1.62153902*w/(w-.0122241457)+.256287842*w/(w-.0595736775)+1.64447552*w/(w-147.468793))},
    build(){const s={},r=.2,A=[-.08,r],B=[-.08-r*.866,-r/2],C=[-.08+r*.866,-r/2],h=.17,z=.03,X=.5;
      const unit=v=>{const l=Math.hypot(...v);return[v[0]/l,v[1]/l]},nL=unit([-(A[1]-B[1]),A[0]-B[0]]),nR=unit([C[1]-A[1]<0?A[1]-C[1]:C[1]-A[1],C[0]-A[0]]);
      /* the way in that takes yellow light through level */const n0=this.n(580),i=Math.asin(n0/2),d=(()=>{const a=Math.atan2(-nL[1],-nL[0])+i;return[Math.cos(a),Math.sin(a)]})(),inn=[A[0]+(B[0]-A[0])*.5,A[1]+(B[1]-A[1])*.5],start=[inn[0]-d[0]*.5,inn[1]-d[1]*.5];
      s.G=parts(G=>{const w=.011,quad=(a,b,c,e,ca,cb)=>[[a,ca],[b,ca],[c,cb],[b,ca],[c,cb],[e,cb]],side=[-d[1]*w/2,d[0]*w/2],T3=[];
        for(const k of[-1,0,1]){const Z=k*z/2;T3.push(...quad([start[0]+side[0],start[1]+side[1],Z],[start[0]-side[0],start[1]-side[1],Z],[inn[0]+side[0],inn[1]+side[1],Z],[inn[0]-side[0],inn[1]-side[1],Z],[.05,.05,.05],[.5,.5,.5]))}
        for(const k of[-1,1]){const y=k*w/2;T3.push(...quad([start[0],start[1],-z],[start[0],start[1],z],[inn[0],inn[1],-z],[inn[0],inn[1],z],[.05,.05,.05],[.4,.4,.4]))}
        /* one thin wedge for each step of colour */
        const N=60,path=nm=>{const n=this.n(nm),a=bend(d,nL,1/n),p=meet(inn,a,A,C),b=bend(a,[-nR[0],-nR[1]],n),q=[X,p[1]+b[1]*(X-p[0])/b[0]];return{p,q,b}},stripe=[];
        for(let j=0;j<N;j++){const a=408+j/N*282,b=408+(j+1)/N*282,P=path(a),Q=path(b),c=hue((a+b)/2),k=v=>c.map(x=>x*v);for(const Z of[-z*.7,0,z*.7]){T3.push(...quad([inn[0],inn[1],Z],[inn[0],inn[1],Z],[...P.p,Z],[...Q.p,Z],k(.4),k(.55)));T3.push(...quad([...P.p,Z],[...Q.p,Z],[...P.q,Z],[...Q.q,Z],k(.5),k(.28)))}
          stripe.push(...quad([X-.003,P.q[1],-.09],[X-.003,P.q[1],.09],[X-.003,Q.q[1],-.09],[X-.003,Q.q[1],.09],c,c))}
        const mid=path(560).q[1];mesh(G,new THREE.BoxGeometry(.012,.42,.3),mat('#dfe5ee',{roughness:.9}),[X+.005,mid,0]);strips(G,stripe,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
        const f=new THREE.Shape();f.moveTo(...A);f.lineTo(...B);f.lineTo(...C);f.closePath();const geo=new THREE.ExtrudeGeometry(f,{depth:h*2,bevelEnabled:false});geo.translate(0,0,-h);mesh(G,geo,glass({opacity:.13}));G.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:'#dff3ff',transparent:true,opacity:.75})));
        s.b=strips(G,T3);s.b.renderOrder=3;glow(G,'#fff',.1,.7,[...inn,0])});return s},
    draw(o){o=fit(o,.98,1.12,.02);const S=get('prism',()=>this.build());put(S.G,o.p,o.d,o.a,1,turned(o,-.42+.2*Math.sin(o.t*.22),.16).q)}},

  /* ---------- a shaken charge sends out a wave of electricity and magnetism ---------- */
  shaken:{solo:1,bare:1,still:3,note:'A diagram: arrows show how strong each field is along one line, and which way it points. Nothing moves up and down in space except the charge.',
    build(){const s={n:58};s.G=parts(G=>{const geo=new THREE.CylinderGeometry(1,1,1,10).translate(0,.5,0),tip=new THREE.ConeGeometry(1,1,14).translate(0,.5,0);s.K=['#ffcf4a','#5aa8ff'].map(c=>{const m=mat(c,{roughness:.4,emissive:c,emissiveIntensity:.25});return{a:many(G,geo,m,s.n),b:many(G,tip,m,s.n)}});mesh(G,CYL,mat('#6f86ab',{transparent:true,opacity:.6}),[.04,0,0],[.0018,.94,.0018]).rotation.z=Math.PI/2;s.E=ball(G,[-.47,0,0],.026,mat('#9ff0ff',{emissive:'#3fc4e6',emissiveIntensity:.6,roughness:.25}));s.g=glow(G,'#7fe6ff',.17,.8)});return s},
    draw(o){o=fit(o,.96,1.4,.02);const S=get('shaken',()=>this.build()),q=turned(o,.5+.18*Math.sin(o.t*.2),.32),k=14.5,w=2.6,at=x=>Math.sin(k*(x+.47)-w*o.t),M=new THREE.Matrix4(),E=[[],[]],up=[v3(0,1,0),v3(0,0,1)];
      for(let i=0;i<S.n;i++){const x=-.4+i/(S.n-1)*.88,v=-at(x)*.17*ss(x,-.42,-.3);[0,1].forEach(j=>{const d=up[j].clone().multiplyScalar(Math.sign(v)||1),Q=new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),d),L=Math.abs(v),h=Math.min(.024,L*.6);S.K[j].a.setMatrixAt(i,M.compose(v3(x,0,0),Q,v3(.0021,Math.max(1e-4,L-h),.0021)));S.K[j].b.setMatrixAt(i,M.compose(v3(x,0,0).addScaledVector(d,L-h),Q,v3(h*.3+1e-5,h+1e-5,h*.3+1e-5)));E[j].push(q.at(x,j?0:v,j?v:0))})}
      for(const K of S.K)K.a.instanceMatrix.needsUpdate=K.b.instanceMatrix.needsUpdate=true;S.E.position.y=S.g.position.y=.12*Math.sin(w*o.t);S.g.position.x=-.47;put(S.G,o.p,o.d,o.a,1,q.q);trace(o.scr,E[0],'#ffdf85',2,o.a*.9);trace(o.scr,E[1],'#8cc2ff',2,o.a*.9);
      say(o,'Electric field',q.at(.2,.23,0),0,'#ffdf85');say(o,'Magnetic field',q.at(.34,0,.25),W-LX>520?6:0,'#9fccff');say(o,'A shaken charge',q.at(-.47,-.19,0),0,'#b5f2ff')}},

  /* ---------- to the Moon and back, to scale and in real time. 1 unit is 430,000 km ---------- */
  dash:{solo:2,bare:1,still:.8,note:'Sizes, the distance and the speed are all to scale. The clock runs in real time. The Moon is on average 384,400 km away, measured between the middles.',
    build(){const s={},K=4.3e5;s.x=[-.447,.447];s.r=[6371/K,1737/K];s.G=parts(G=>{const geo=new THREE.SphereGeometry(1,64,40),p=geo.attributes.position,C=[];for(let i=0;i<p.count;i++){const v=fbm(p.getX(i)*1.7+5,p.getY(i)*1.7,p.getZ(i)*1.7),c=Math.abs(p.getY(i))>.93?[.9,.95,1]:v>.53?[.45,.62,.3]:[.16,.4,.8];C.push(...c)}geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
        s.E=mesh(G,geo,new THREE.MeshBasicMaterial({vertexColors:true}),[s.x[0],0,0],s.r[0]);glow(G,'#6db4ff',s.r[0]*4.4,.5,[s.x[0],0,0]);mesh(G,SPH,lit('#c9c6be'),[s.x[1],0,0],s.r[1]);s.p=glow(G,'#fff3b0',.05,1);s.q=glow(G,'#ffd84a',.12,.6)});return s},
    draw(o){o=fit(o,1,1.28,.03);const S=get('dash',()=>this.build()),a=S.x[0]+S.r[0],b=S.x[1]-S.r[1],c=299792.458/4.3e5,T1=(b-a)/c,w=.7,u=o.t%(2*(T1+w)),back=u>T1+w,v=u-(back?T1+w:0),f=cl(v/T1),x=back?b+(a-b)*f:a+(b-a)*f,q=turned(o,.12*Math.sin(o.t*.2),.06);
      S.p.position.x=S.q.position.x=x;S.E.rotation.y=.6;put(S.G,o.p,o.d,o.a,1,q.q);trace(o.scr,[q.at(back?Math.min(b,x+.12):Math.max(a,x-.12),0,0),q.at(x,0,0)],'#ffe58a',2.4,o.a*(f<1?.9:.25));trace(o.scr,[q.at(a,0,0),q.at(b,0,0)],'#7fa6e0',1,o.a*.35,[2,6]);
      say(o,'Earth',q.at(S.x[0],.04,0),0,'#bfe0ff');say(o,'Moon',q.at(S.x[1],.04,0),0,'#e8e6e0');say(o,`${Math.min(v,T1).toFixed(2)} seconds`,q.at(0,.12,0),0,'#ffe48a');say(o,f<1?back?'Back to Earth':'Light leaves for the Moon':back?'Home again':'It arrives',o.at(0,-.13,0),0,'#cfe0ff')}},

  /* ---------- a rainbow. Every raindrop gets the colour it really sends to the eye of the person below ---------- */
  rainbow:{solo:2,bare:1,still:4,note:'The colour of each drop is worked out from how light bends and bounces inside it, for the person in the middle. The drops are far bigger and fewer than in real rain.',
    /* brightness and colour against the angle from the point opposite the Sun, 0 to 60 degrees */
    table(){const N=600,L=new Float32Array(N*3),D=T/360,add=(a,w,c)=>{/* the Sun is half a degree wide */for(let j=-2;j<=2;j++){const i=Math.floor((Math.abs(a)/D+j*.11)*10);if(i<0||i>=N)continue;const k=w*[.6,.95,1,.95,.6][j+2]/Math.sin(Math.max(.02,Math.abs(a)));for(let q=0;q<3;q++)L[i*3+q]+=c[q]*k}};
      for(let nm=400;nm<=700;nm+=6){const n=1.32435+3065/nm/nm,c=rgb(xyz(nm));for(let j=0;j<1500;j++){const b=(j+.5)/1500,i=Math.asin(b),r=Math.asin(b/n),R=((Math.sin(i-r)/Math.sin(i+r))**2+(Math.tan(i-r)/Math.tan(i+r))**2)/2,w=b*(1-R)**2*R;add(4*r-2*i,w,c);add(T/2-6*r+2*i,w*R,c)}}
      let m=0;for(const v of L)m=Math.max(m,v);const P=new Uint8Array(N*4);for(let i=0;i<N;i++){const v=[0,1,2].map(q=>L[i*3+q]/m),d=(v[0]+v[1]+v[2])/3;for(let q=0;q<3;q++)P[i*4+q]=255*Math.min(1,Math.max(0,d+(v[q]-d)*1.35)*1.55)**1.1;P[i*4+3]=255}const t=new THREE.DataTexture(P,N,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t},
    eye:[0,-.245,.3],sun:.26,
    build(){const s={T:this.table()},[X,Y,Z]=this.eye,n=60000,P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=(rnd()*2-1)*.72;P[i*3+1]=rnd();P[i*3+2]=-.3+(rnd()-.5)*.02}
      s.m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},px:{value:3},map:{value:s.T},eye:{value:v3(X,Y,Z)},to:{value:v3(0,-Math.sin(this.sun),-Math.cos(this.sun))}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        vertexShader:'uniform float t,px;uniform vec3 eye,to;uniform sampler2D map;varying vec3 c;void main(){vec3 p=position;float v=.3+.12*fract(p.x*917.);p.y=fract(p.y-t*v*.35);float e=smoothstep(0.,.1,p.y)*smoothstep(1.,.72,p.y)*smoothstep(.72,.5,abs(p.x));p.y=-.31+p.y*.82;float A=degrees(acos(clamp(dot(normalize(p-eye),to),-1.,1.)));c=(texture2D(map,vec2(A/60.,.5)).rgb*.8+vec3(.018,.026,.04))*e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=px;}',
        fragmentShader:'uniform float a;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(1.-r*r),a);if(r>1.)discard;}'});
      /* the same colours as a soft veil, for the drops too small to draw */s.v=new THREE.ShaderMaterial({uniforms:{a:{value:1},map:{value:s.T},eye:s.m.uniforms.eye,to:s.m.uniforms.to},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:PLAIN,
        fragmentShader:'uniform float a;uniform vec3 eye,to;uniform sampler2D map;varying vec2 q;void main(){vec3 p=vec3(q,-.3);float A=degrees(acos(clamp(dot(normalize(p-eye),to),-1.,1.))),y=(q.y+.31)/.82;gl_FragColor=vec4((texture2D(map,vec2(A/60.,.5)).rgb*.8+vec3(.012,.018,.03))*smoothstep(0.,.1,y)*smoothstep(1.,.72,y)*smoothstep(.72,.5,abs(q.x)),a);}'});
      s.G=parts(G=>{const vg=new THREE.PlaneGeometry(1.5,.84);vg.translate(0,.1,0);mesh(G,vg,s.v,[0,0,-.3]).renderOrder=3;const geo=new THREE.CylinderGeometry(.5,.44,.05,96,1);mesh(G,geo,mat('#3f6b3a',{roughness:1}),[0,-.335,.02],[1.3,1,.76]);const m=mat('#e9b45c',{roughness:.6}),b=mat('#2f4a7d',{roughness:.7});mesh(G,CYL,b,[X,-.29,Z],[.013,.045,.009]);mesh(G,CYL,m,[X,-.262,Z],[.015,.036,.01]);ball(G,[X,-.236,Z],.0125,mat('#c98f6b'),SPS);
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));const q=new THREE.Points(g,s.m);q.frustumCulled=false;q.renderOrder=4;G.add(q)});return s},
    draw(o){o=fit(o,.9,1.12,.05);const S=get('rainbow',()=>this.build()),q=turned(o,.3*Math.sin(o.t*.16+.6),.1),D=Math.min(2,devicePixelRatio||1),E=v3(...this.eye),n=v3(0,-Math.sin(this.sun),-Math.cos(this.sun)),e1=v3(1,0,0),e2=v3().crossVectors(e1,n).normalize();S.m.uniforms.t.value=o.t;S.m.uniforms.px.value=Math.max(1.6,o.d/cam.position.distanceTo(o.p)*H*.0062)*D;put(S.G,o.p,o.d,o.a,1,q.q);
      for(const[A,c]of[[42.3,'#ff6a55'],[40.6,'#8f7dff']])for(const f of[25,90,155]){const a=A*T/360,d=n.clone().multiplyScalar(Math.cos(a)).addScaledVector(e1,Math.sin(a)*Math.cos(f*T/360)).addScaledVector(e2,Math.sin(a)*Math.sin(f*T/360)),k=(-.3-E.z)/d.z,p=E.clone().addScaledVector(d,k);trace(o.scr,[q.at(p.x,p.y,p.z),q.at(E.x,E.y,E.z)],c,1.3,o.a*.6)}
      for(const x of[-.3,.3]){const p=v3(x,.1,.5);trace(o.scr,[q.at(p.x,p.y,p.z),q.at(p.x+n.x*.3,p.y+n.y*.3,p.z+n.z*.3)],'#fff3c4',1.6,o.a*.7,[7,6])}say(o,'Sunlight from behind',q.at(.3,.13,.5),0,'#fff3c4');say(o,'Only this person sees this rainbow',o.at(0,o.low,0),W-LX>520?16:8,'#ffe48a')}},

  /* ---------- all the kinds of light, by wavelength. Each step along is ten times shorter ---------- */
  bands:{solo:1,bare:1,still:3,note:'Each mark along the strip is ten times shorter than the one before it. The wave above only hints at this: drawn honestly, its waves would shrink a million billion times.',
    /* name, short name, longest and shortest wavelength in powers of ten of a metre, colour */
    B:[['Radio','Radio',3,0,'#8a4b3a'],['Microwaves','Micro',0,-3,'#a8562f'],['Infrared','IR',-3,-6.155,'#c2322c'],['Ultraviolet','UV',-6.42,-8,'#6a4fd6'],['X-rays','X-ray',-8,-11,'#4d78d8'],['Gamma rays','Gamma',-11,-13,'#4fa6c9']],
    x:l=>.5-(l+13)/16,
    build(){const s={};s.G=parts(G=>{const y=-.13,d=.24;for(const[,,a,b,c]of this.B){const u=this.x(a),v=this.x(b);mesh(G,new THREE.BoxGeometry(v-u-.004,.035,d),mat(c,{roughness:.5}),[(u+v)/2,y,0])}const u=this.x(-6.155),v=this.x(-6.42),n=24;for(let i=0;i<n;i++){const nm=10**(-6.155-(i+.5)/n*.265)*1e9;mesh(G,new THREE.BoxGeometry((v-u)/n,.075,d),lit(new THREE.Color(...hue(nm))),[u+(i+.5)/n*(v-u),y+.02,0])}
        for(let l=-13;l<=3;l++)mesh(G,new THREE.BoxGeometry(.0016,.006,.03),lit('#dbe8ff'),[this.x(l),y+.02,d/2-.015])});
      /* the wave: how far through its turns it is at each place */s.f=[0];for(let i=1;i<=900;i++)s.f.push(s.f[i-1]+(1.6*28**(i/900))/900);return s},
    draw(o){o=fit(o,1,1.42,.03);const S=get('bands',()=>this.build()),q=turned(o,-.12+.12*Math.sin(o.t*.2),.42),n=900,big=W-LX>520;put(S.G,o.p,o.d,o.a,1,q.q);
      let P=[],last='';const flush=()=>{if(P.length>1)trace(o.scr,P,last,2,o.a)};for(let i=0;i<=n;i++){const x=i/n-.5,l=3-16*i/n,b=this.B.find(b=>l<=b[2]&&l>b[3]),c=b?b[4]==='#8a4b3a'?'#d98a70':b[4]==='#a8562f'?'#ec8b57':b[4]==='#c2322c'?'#ff6a5e':b[4]==='#6a4fd6'?'#a48cff':b[4]==='#4d78d8'?'#8eb2ff':'#8fdcff':css(10**l*1e9),p=q.at(x,.08+.075*Math.sin((S.f[i]*T)-o.t*2.2),0);if(c!==last){P.push(p);flush();P=[];last=c}P.push(p)}flush();
      for(const[a,s,u,v]of this.B)say(o,big?a:s,q.at((this.x(u)+this.x(v))/2,-.11,.13),big?18:14,'#e6eeff');say(o,'What we see',q.at((this.x(-6.155)+this.x(-6.42))/2,.17,0),-12,'#fff');
      say(o,'1 km',q.at(-.5,-.19,.12),big?34:28,'#9fb6dd');say(o,'1 metre',q.at(this.x(0),-.19,.12),big?34:28,'#9fb6dd');say(o,big?'1 millionth of a metre':'1 millionth',q.at(this.x(-6),-.19,.12),big?34:28,'#9fb6dd',8e5);say(o,big?'Size of an atom':'An atom',q.at(this.x(-10),-.19,.12),big?34:28,'#9fb6dd',8e5)}},

  /* ---------- a lens makes a picture of a candle. Thin lens: 1/s + 1/i = 1/f ---------- */
  lens:{solo:1,bare:1,still:2,note:'Drawn with the rule for a thin lens. Each point of the candle sends light in every direction, and only a few rays are shown.',
    f:.15,X:-.06,
    build(){const s={},candle=G=>{const w=mat('#eef0f5',{roughness:.6,emissive:'#8c7a55',emissiveIntensity:.3});mesh(G,CYL,w,[0,-.045,0],[.021,.07,.021]);const P=[[0,.0],[.011,.012],[.0155,.028],[.012,.05],[.005,.075],[0,.092]].map(p=>new THREE.Vector2(...p));mesh(G,new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(30),24),lit('#ffb43a'));mesh(G,new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(30),24),lit('#fff4cf'),[0,.006,0],[.6,.62,.6])};
      s.G=parts(G=>{s.o=new THREE.Group();candle(s.o);glow(s.o,'#ffb54a',.22,.6,[0,.045,0]);G.add(s.o);s.i=new THREE.Group();candle(s.i);G.add(s.i);s.w=mesh(G,new THREE.BoxGeometry(.008,.5,.36),mat('#39465c',{roughness:.95}));
        const R=.26,h=.15,c=Math.sqrt(R*R-h*h),L=[];for(let i=0;i<=24;i++){const y=i/24*h;L.push(new THREE.Vector2(y,Math.sqrt(R*R-y*y)-c))}for(let i=24;i>=0;i--){const y=i/24*h;L.push(new THREE.Vector2(y,c-Math.sqrt(R*R-y*y)))}mesh(G,new THREE.LatheGeometry(L,72).rotateZ(Math.PI/2),glass({opacity:.3}),[this.X,0,0]).renderOrder=2;mesh(G,new THREE.TorusGeometry(h,.004,10,90).rotateY(Math.PI/2),mat('#c9d6e8',{metalness:.5}),[this.X,0,0])});return s},
    draw(o){o=fit(o,.98,1.3,.02);const S=get('lens',()=>this.build()),s=.31-.075*Math.cos(o.t*.55),i=1/(1/this.f-1/s),k=i/s,q=turned(o,.42+.08*Math.sin(o.t*.2),.16),X=this.X,xo=X-s,xi=X+i;S.o.position.x=xo;S.i.position.x=xi-.006;S.i.scale.set(.05,-k,k);S.w.position.x=xi+.004;put(S.G,o.p,o.d,o.a,1,q.q);
      for(const[y,c]of[[.09,'#ffd36a'],[-.08,'#8fc4ff']])for(const h of[-.115,-.04,.04,.115])trace(o.scr,[q.at(xo,y,0),q.at(X,h,0),q.at(xi-.006,-y*k,0)],c,1.4,o.a*.75);
      say(o,'Candle',q.at(xo,.17,0),0,'#ffe0a0');say(o,'Lens',q.at(X,.2,0),0,'#cdeaff');say(o,'Its picture, upside down',q.at(xi,-.29,0),0,'#fff')}},

  /* ---------- two slits. Dots land one at a time, where the waves say ---------- */
  slits:{solo:1,bare:1,still:13,note:'The dots land at random, but the waves set the odds. The slits are drawn much wider and further apart than they would be for light.',
    k:92,g:.17,w:.05,N:2600,
    /* how likely each place on the screen is: z from the middle, at a distance L */
    odds(z,L){const s=z/Math.hypot(z,L),a=this.k*this.g*s/2,b=this.k*this.w*s/2;return Math.cos(a)**2*(b?Math.sin(b)/b:1)**2},
    build(){const s={},x0=-.14,x1=.42,L=x1-x0;s.G=parts(G=>{const m=mat('#4b5b78',{roughness:.7}),g=this.g/2,w=this.w/2,h=.2,Z=.36;for(const[a,b]of[[-Z,-g-w],[-g+w,g-w],[g+w,Z]])mesh(G,new THREE.BoxGeometry(.014,h,b-a),m,[x0,-.13,(a+b)/2]);
        mesh(G,new THREE.BoxGeometry(.012,.5,.9),mat('#101a2c',{roughness:.9}),[x1+.008,.02,0]);s.D=many(G,new THREE.CircleGeometry(1,10).rotateY(-Math.PI/2),lit('#8ff0a8'),this.N);let i=0,j=0;while(i<this.N&&j<2e5){j++;const z=(HN(j,1,5)-.5)*.86;if(HN(j,2,9)>this.odds(z,L))continue;set(s.D,i++,x1-.0005,.02+(HN(j,3,4)-.5)*.44,z,.0036)}
        s.w=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float a,t;varying vec2 q;void main(){float v;if(q.x<${x0.toFixed(3)})v=.75*cos(q.x*${this.k}.-t);else{vec2 s=vec2(q.x-(${x0.toFixed(3)}),0.);float A=length(vec2(s.x,q.y-${g})),B=length(vec2(s.x,q.y+${g}));v=(cos(A*${this.k}.-t)/sqrt(1.+A*14.)+cos(B*${this.k}.-t)/sqrt(1.+B*14.))*.95;}
 float e=smoothstep(.36,.3,abs(q.y)*(q.x<${x0.toFixed(3)}?1.:.84))*smoothstep(-.55,-.42,q.x);gl_FragColor=vec4(mix(vec3(.02,.12,.08),vec3(.45,1.,.62),clamp(v*.5+.5,0.,1.)),a*e*(.12+.6*clamp(v,0.,1.)));}`});
        mesh(G,new THREE.PlaneGeometry(.97,.8).rotateX(-Math.PI/2),s.w,[-.065,-.2,0]);s.q=glow(G,'#c8ffd6',.09,1)});return s},
    draw(o){o=fit(o,.86,1.06,.03);const S=get('slits',()=>this.build()),all=17,u=o.t%all,n=Math.min(this.N,Math.floor(4*Math.exp(Math.max(0,u-.6)*.56))),q=turned(o,.92+.1*Math.sin(o.t*.2),.3);S.D.count=u<.6?0:n;S.w.uniforms.t.value=o.t*5;const M=new THREE.Matrix4(),p=v3();S.D.getMatrixAt(Math.max(0,n-1),M);p.setFromMatrixPosition(M);S.q.position.copy(p);S.q.visible=u>.6&&n<this.N;put(S.G,o.p,o.d,o.a*Math.min(ss(u,0,.4),1-ss(u,all-.4,all)),1,q.q);
      say(o,'Two slits',q.at(-.14,.02,0),0,'#cfe0ff');under(o,u<.6?'Light, one packet at a time':`${n.toLocaleString('en')} packets have landed`,'#a8ffc0')}},

  /* ---------- the hotter it is, the bluer it glows. Bars are Planck's law ---------- */
  hotter:{solo:1,bare:1,still:8.2,note:'The bars show how the light is shared out, worked out from Planck’s law. Each set of bars is drawn to the same height, though hotter things shine far more brightly. Dark bars are infrared or ultraviolet, which we can’t see.',
    /* temperature in degrees Celsius, and what is about that hot */
    L:[[700,'700 °C: a dull red'],[1660,'About 1,660 °C: a candle flame'],[2550,'About 2,550 °C: an old light bulb'],[5500,'About 5,500 °C: the Sun'],[12000,'12,000 °C: a blue-white star']],
    build(){const s={n:46};s.G=parts(G=>{s.m=new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:new THREE.Color()}},transparent:true,vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float a;uniform vec3 c;varying vec3 n,v;void main(){float f=max(0.,dot(normalize(n),normalize(v)));gl_FragColor=vec4(min(vec3(1.),c*(.62+.5*f)+vec3(.35)*pow(f,3.)*c),a);}'});mesh(G,SPH,s.m,[-.31,.02,0],.13);s.g=glow(G,'#fff',.62,.7,[-.31,.02,0]);
        s.B=many(G,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#fff'}),s.n);for(let i=0;i<s.n;i++){const nm=this.nm(i),c=hue(nm),d=nm<400?[.24,.2,.36]:[.36,.14,.13],k=nm>395&&nm<720?1:0;s.B.setColorAt(i,new THREE.Color(...c.map((v,j)=>Math.max(k*v,d[j]))))}mesh(G,new THREE.BoxGeometry(.62,.004,.05),mat('#8298bb'),[.17,-.202,0])});return s},
    nm:i=>220+i*38,
    draw(o){o=fit(o,.98,1.28,.03);const S=get('hotter',()=>this.build()),c=2.9,n=this.L.length,i=Math.floor(o.t/c)%n,u=o.t%c,b=this.L[i][0],a=this.L[(i+n-1)%n][0],C=i?a*(b/a)**ss(u,0,.9):b,K=C+273,col=heat(K),q=turned(o,.22*Math.sin(o.t*.2),.12),M=new THREE.Matrix4(),Q=new THREE.Quaternion();let top=0;for(let j=0;j<S.n;j++)top=Math.max(top,planck(this.nm(j),K));
      for(let j=0;j<S.n;j++){const h=.0015+.4*planck(this.nm(j),K)/top;S.B.setMatrixAt(j,M.compose(v3(-.13+j*.0133,-.2+h/2,0),Q,v3(.0112,h,.03)))}S.B.instanceMatrix.needsUpdate=true;const dim=.45+.55*ss(C,500,1700);S.m.uniforms.c.value.setRGB(...col.map(v=>v*dim));S.g.material.color.setRGB(...col);S.g.scale.setScalar(.36+.34*ss(Math.log(C),6.5,9.3));put(S.G,o.p,o.d,o.a*(i?1:ss(u,0,.4)),1,q.q);
      say(o,this.L[i][1],o.at(0,o.low,0),2,'#ffe48a');say(o,'We see',q.at(-.13+(550-220)/38*.0133,-.2,0),16,'#fff',9.5e5);if(W-LX>520)say(o,'Infrared',q.at(-.13+(1350-220)/38*.0133,-.2,0),16,'#e29a92')}},

  /* ---------- the sky, from high Sun to dusk: light scattered once by air and haze, added up along each line of sight ---------- */
  dusk:{solo:2,bare:1,still:11.2,note:'This sky is worked out from how strongly air scatters each colour, on the way in and on the way to your eye. It counts light that has bounced once.',
    build(){const s={};s.m=new THREE.ShaderMaterial({uniforms:{a:{value:1},el:{value:.3},t:{value:0},zoom:{value:1}},transparent:true,depthWrite:false,depthTest:false,vertexShader:PLAIN,fragmentShader:`precision highp float;uniform float a,el,t,zoom;varying vec2 q;
const float R=6371.,TOP=6451.;const vec3 bR=vec3(5.8,13.5,33.1)*1e-3,bO=vec3(.65,1.881,.085)*1e-3;const float bM=2.2e-3;
/* the air passed on the way out to space, for air that thins by e every H km (Chapman's function, after Schueler) */
float air(float r,float c,float H){float X=r/H,k=sqrt(1.5708*X);if(c>=0.)return H*exp(-(r-R)/H)*k/((k-1.)*c+1.);float s=sqrt(max(0.,1.-c*c)),x=X*s;return H*exp(-(r-R)/H)*(2.*sqrt(1.5708*x)*exp(min(X-x,50.))-k/((k-1.)*-c+1.));}
vec3 depth(float r,float c){return bR*air(r,c,8.)+vec3(bM*1.1)*air(r,c,1.2)+bO*air(r,c,15.);}
vec3 sky(vec3 d,vec3 S){vec3 o=vec3(0.,R+.05,0.),L=vec3(0.),Mi=vec3(0.),D=vec3(0.);float b=dot(o,d),far=-b+sqrt(b*b-dot(o,o)+TOP*TOP);const int N=18;float last=0.;
 for(int i=0;i<N;i++){float f=(float(i)+1.)/float(N),e=far*f*f*f,h=e-last,m=(e+last)*.5;last=e;vec3 p=o+d*m;float r=length(p),z=r-R,dR=exp(-z/8.)*h,dM=exp(-z/1.2)*h;D+=(bR+bO)*dR+vec3(bM*1.1)*dM;float c=dot(p,S)/r;if(c<0.&&r*sqrt(1.-c*c)<R)continue;vec3 T=exp(-(D+depth(r,c)));L+=T*dR;Mi+=T*dM;}
 float m=dot(d,S),g=.8;return L*bR*.0597*(1.+m*m)+Mi*bM*.1194*(1.-g*g)*(1.+m*m)/((2.+g*g)*pow(1.+g*g-2.*g*m,1.5));}
void main(){vec2 u=q*zoom;vec3 S=vec3(0.,sin(el),-cos(el)),d=normalize(vec3(u.x,u.y+.13,-1.45));float w=0.;
 if(d.y<0.){w=1.;float z=.02/-d.y;float n=sin(u.x*z*900.+t*1.3)*.4+sin(z*2600.+t*2.1+sin(u.x*z*340.)*2.)*.6;d.y=-d.y+n*.02*smoothstep(0.,.06,-d.y);d.y=abs(d.y)+.002;d=normalize(d);}
 vec3 c=sky(d,S)*22.;float ex=mix(2.6,.5,smoothstep(-.06,.14,el))*mix(1.,1.7,smoothstep(.3,.8,el));vec3 T=exp(-depth(R+.05,max(d.y,.0)));float disc=smoothstep(.0002,.00008,1.-dot(d,S));c+=T*disc*(w>0.?5.:40.);if(w>0.)c*=.5;
 c=1.-exp(-c*ex);c=pow(c,vec3(.4545));gl_FragColor=vec4(c,a);}`});s.G=parts(G=>{mesh(G,new THREE.PlaneGeometry(14,5),s.m)});return s},
    draw(o){const S=get('dusk',()=>this.build()),all=18,u=o.t%all,el=1.05-.83*ss(u,1.2,7)-.262*ss(u,5.4,13.4)-.03*cl((u-13)/4);S.m.uniforms.el.value=el;S.m.uniforms.t.value=o.t;S.m.uniforms.zoom.value=W-LX>520?1.45:1.5;put(S.G,o.p,o.d,o.a*Math.min(ss(u,0,.6),1-ss(u,all-.6,all)),1,cam.quaternion);const d=Math.round(el/T*360);under(fit(o,1,1),el>.12?'High Sun: blue comes at us from all over the sky':d>=0?'Low Sun: most of the blue is lost on the way':'The Sun has set, and the air above is still lit','#fff')}},

  /* ---------- three coloured lamps on a white wall. The wall works out which lamps reach each point ---------- */
  primaries:{solo:1,bare:1,still:0,note:'Each point of the wall adds up the lamps that reach it. The ball blocks each lamp from a different place, so its three shadows show the mixtures two at a time.',
    P:[[-.34,-.36,.42],[0,-.38,.5],[.34,-.36,.42]],C:['#ff2a2a','#25e04a','#3a5cff'],
    build(){const s={};s.m=new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:[0,1,2].map(()=>new THREE.Vector2())},l:{value:this.P.map(p=>v3(...p))},b:{value:v3()}},transparent:true,vertexShader:PLAIN,fragmentShader:`uniform float a;uniform vec2 c[3];uniform vec3 l[3],b;varying vec2 q;
float lamp(vec2 k,vec3 L){vec3 p=vec3(q,-.2),d=normalize(p-L),o=b-L;float t=dot(o,d),r=length(o-d*t),s=smoothstep(.066,.074,r);return smoothstep(.25,.235,length(q-k))*s;}
void main(){vec3 v=vec3(.018)+vec3(1.,.03,.02)*lamp(c[0],l[0])+vec3(.02,.92,.05)*lamp(c[1],l[1])+vec3(.03,.06,1.)*lamp(c[2],l[2]);gl_FragColor=vec4(pow(min(v,vec3(1.)),vec3(.4545))*.97,a);}`});
      s.G=parts(G=>{mesh(G,new THREE.PlaneGeometry(1.3,.86),s.m,[0,.03,-.2]).geometry.translate(0,.03,0);G.children[0].position.y=0;s.b=ball(G,[0,0,0],.07,mat('#e8ecf4',{roughness:.5}));const body=mat('#3b475c',{roughness:.5,metalness:.3});s.L=this.P.map((p,i)=>{const k=new THREE.Group();mesh(k,new THREE.CylinderGeometry(.032,.024,.08,32).rotateX(-Math.PI/2),body,[0,0,0]);mesh(k,new THREE.CircleGeometry(.028,32).rotateY(Math.PI),lit(this.C[i]),[0,0,-.041]);glow(k,this.C[i],.16,.7,[0,0,-.05]);k.position.set(...p);G.add(k);return k});
        s.K=this.C.map(c=>{const m=new THREE.MeshBasicMaterial({color:c,opacity:.035,...ADD}),q=mesh(G,new THREE.CylinderGeometry(.24,.024,1,48,1,true).translate(0,.5,0),m);q.renderOrder=5;return q})});return s},
    draw(o){o=fit(o,.84,1,.02);const S=get('primaries',()=>this.build()),k=.15+.035*Math.sin(o.t*.5),q=turned(o,.3*Math.sin(o.t*.23),.05),y=.05,c=[[-k,y-k*.55],[0,y+k*.9],[k,y-k*.55]];S.b.position.set(.05*Math.sin(o.t*.6),-.13+.015*Math.sin(o.t*.9),-.05);S.m.uniforms.b.value.copy(S.b.position);c.forEach((p,i)=>{S.m.uniforms.c.value[i].set(...p);const A=v3(...this.P[i]),d=v3(p[0],p[1],-.2).sub(A);S.K[i].position.copy(A);S.K[i].scale.set(1,d.length(),1);S.K[i].quaternion.setFromUnitVectors(v3(0,1,0),d.clone().normalize());S.L[i].quaternion.setFromUnitVectors(v3(0,0,-1),d.normalize())});put(S.G,o.p,o.d,o.a,1,q.q);
      for(const[t,x,Y]of[['Yellow',-k*.95,y+k*.75],['Cyan',k*.95,y+k*.75],['White',0,y+k*.3]])say(o,t,q.at(x,Y,-.19),0,'#fff')}},

  /* ---------- a glass fibre: light keeps bouncing off the inside of the core ---------- */
  fibre:{solo:1,bare:1,still:2.3,note:'The core is drawn far wider than it is, and the bends far tighter. In the thinnest cores light spreads as one wave and doesn’t bounce like this, but it is held in for the same reason.',
    build(){const s={},c=s.c=new THREE.CatmullRomCurve3([[-.56,-.2,.05],[-.36,-.17,.06],[-.17,.02,.02],[.0,.13,-.04],[.17,.03,-.03],[.34,-.1,.03],[.56,-.06,.06]].map(p=>v3(...p))),n=280,F=c.computeFrenetFrames(n,false);
      s.G=parts(G=>{mesh(G,new THREE.TubeGeometry(c,n,.062,40),glass({opacity:.12,color:'#9cc8ff'})).renderOrder=1;mesh(G,new THREE.TubeGeometry(c,n,.03,32),glass({opacity:.3,color:'#d6f0ff'})).renderOrder=2;s.p=[...Array(16)].map(()=>glow(G,'#ff6a58',.1,1));s.e=glow(G,'#ff6a52',.2,.8,c.getPoint(1).toArray())});
      /* a zigzag from wall to wall, always across the way the fibre bends */const m=17,A=[];for(let i=0;i<=m;i++){const u=i/m,j=Math.round(u*n),side=v3(0,0,1).cross(c.getTangentAt(u)).normalize();A.push(c.getPointAt(u).addScaledVector(side,(i%2?1:-1)*.0285))}s.A=A;return s},
    bits:'1011001110100101',
    draw(o){o=fit(o,.88,1.22,.02);const S=get('fibre',()=>this.build()),q=turned(o,.3*Math.sin(o.t*.2),.14),m=S.A.length-1,at=u=>{const x=cl(u)*m,i=Math.min(m-1,Math.floor(x));return S.A[i].clone().lerp(S.A[i+1],x-i)};let end=0;S.p.forEach((g,i)=>{const u=(o.t*.22+i/16)%1,on=this.bits[i]==='1';g.visible=on;if(on){g.position.copy(at(u));if(u>.965)end=1}});S.e.material.userData=S.e.material.userData||{};S.e.scale.setScalar(end?.26:.1);put(S.G,o.p,o.d,o.a,1,q.q);trace(o.scr,S.A.map(p=>q.at(p.x,p.y,p.z)),'#ff8a78',1.4,o.a*.55);
      say(o,'Core',q.at(.0,.17,-.04),-18,'#ffd0c8');say(o,'Outer glass',q.at(-.3,-.2,.06),18,'#bcd9ff');say(o,'Each flash is a 1, each gap a 0',o.at(0,o.low,0),4,'#ffe48a')}}};
})());
