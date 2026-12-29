/* Ideas shown as small moving 3D scenes, each at a real place and size. A page with stops turns one on with "## Title | idea"; see lives.js.
   Other subjects keep theirs in a file of their own: Object.assign(IDEAS,(()=>{const{parts,many,set,trace,net}=IDEA;return{...}})()).
   Every scene is built 1 unit across and y up, like the models. In each:
     solo   1: it is something small, set down just above the ground. 2: it is about 100 m to 100 km wide, and floats with nothing behind it. If the Earth shows below it, put it higher with high, in metres
     still  the moment to show, in seconds, where the reader has asked for less movement
     note   the small print under the section
     wide   how much to show, in metres, where the page doesn't say
     elev   for something small: how high to look from, in radians above the horizon, instead of 0.2
     bare   1: its size means nothing, as in a diagram, so the rings and the width of the view are left out. 2: only the rings are
     model  1: the page's own model stays in view, and the scene works on it
     lens   1: it draws a black hole or the bent sky (drawLens in engine.js). hole is the page of a real one to draw behind it
     end    end(e) tidies up when the reader leaves the scene
     more   more(e) gives HTML to go under the note, such as buttons
     draw   o.p and o.d are the middle and size in the view, o.a how strongly to draw it, o.q its turn, o.t seconds since it opened, o.dt the time since the last frame,
            and o.at(x,y,z) gives a point of the scene in the view */
const IDEA={},IDEAS=(()=>{
  /* like wrap in models.js, but the parts stay separate, so they can move */
  const parts=f=>{const G=new THREE.Group();f(G);const M=new Map();G.traverse(q=>{if(q.material)M.set(q.material,[q.material.opacity,q.material.transparent])});G.userData.m=[...M];return G};
  const many=(G,geo,m,n)=>{const q=new THREE.InstancedMesh(geo,m,n);q.frustumCulled=false;G.add(q);return q},M4=new THREE.Matrix4(),ONE=new THREE.Quaternion();
  const set=(q,i,x,y,z,r)=>q.setMatrixAt(i,M4.compose(v3(x,y,z),ONE,v3(r,r,r)));
  /* a line through points of the view, drawn over the scene */
  const trace=(scr,P,c,w,a,dash)=>{g.save();g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.lineJoin=g.lineCap='round';if(dash)g.setLineDash(dash);g.beginPath();let on=0;for(const p of P){const q=scr(p);if(!q.ok){on=0;continue}on?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);on=1}g.stroke();g.restore()};
  /* a square net that a formula pushes up and down: h(r, x, z) in GLSL, with t for the time */
  const net=(G,size,cells,c,glsl,n=150)=>{const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},c:{value:new THREE.Color(c)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,extensions:{derivatives:true},
      vertexShader:`uniform float t;varying vec2 q;varying float y;float h(float r,float x,float z){${glsl}}
void main(){q=position.xz;y=h(length(q),q.x,q.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,y,position.z,1.);}`,
      fragmentShader:`uniform float a;uniform vec3 c;varying vec2 q;varying float y;void main(){float r=length(q)*${(2/size).toFixed(5)};vec2 u=q*${(cells/size).toFixed(5)},w=fwidth(u)+1e-5,k=abs(fract(u-.5)-.5)/w;
 float l=1.-min(min(k.x,k.y)/1.25,1.),e=1.-smoothstep(.72,1.,r);gl_FragColor=vec4(c*(.75+.25*l),a*e*(l*.85+.07));}`}),q=mesh(G,new THREE.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2),m);q.frustumCulled=false;return m};
  /* on a phone the space for the view is wide and low: draw the scene k times as large on a wide screen, m times on a phone, and y higher.
     low is then the height for words under it */
  const fit=(o,k,m=k,y=0)=>{const big=W-LX>520;k=big?k:m;return{...o,low:((big?-.47:-.4)-y)/k,d:o.d*k,p:o.at(0,y,0),at:(a,b,c)=>o.at(a*k,b*k+y,c*k)}};
  /* the same scene turned: y round the upright axis, then x towards the reader */
  const turned=(o,y,x=0)=>{const q=o.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,0)));return{...o,q,at:(a,b,c)=>v3(a,b,c).multiplyScalar(o.d).applyQuaternion(q).add(o.p)}};
  const say=(o,t,p,dy=0,c='#fff',pr=9e5)=>{if(o.a>.9)o.lab(t,p,dy,pr,0,c)};
  /* one or two lines of words under a scene that has been through fit */
  const under=(o,a,c='#ffe48a',b,c2='#cfe0ff')=>{const y=b&&W-LX<=520?-19:0;say(o,a,o.at(0,o.low,0),y,c);if(b)say(o,b,o.at(0,o.low,0),y+20,c2,8e5)};
  Object.assign(IDEA,{parts,many,set,trace,net,fit,turned,say,under});const own={};let I;

  return I={
  /* ---------- light hits a metal ---------- */
  packets:{solo:1,still:2.02,note:'Not to scale: a real packet of light is far wider than these atoms. The metal here is like sodium. Other metals need bluer light, and some need ultraviolet.',
    build(){const o={};o.G=parts(G=>{const n=9,k=8,A=many(G,new THREE.SphereGeometry(1,28,18),mat('#c4c9d6',{roughness:.3,metalness:.25}),n*k*2);let i=0;for(let l=0;l<2;l++)for(let x=0;x<n;x++)for(let z=0;z<k;z++)set(A,i++,(x-(n-1)/2+l*.5)*.086,-.3-l*.066,(z-(k-1)/2+l*.5)*.086,.043);
        const P=c=>{const k=c==='#ff4a3d'?74:128,q=[];for(let j=0;j<=70;j++){const u=(j/70-.5)*.2;q.push([Math.sin(u*k)*.026*Math.exp(-((u/.052)**2)),u,0])}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(v=>v3(...v))),140,.0055,8)};
        o.waves=[['#ff4a3d',-1],['#9a6bff',1]].map(([c,s])=>{const geo=P(c),m=lit(c);return[0,1,2,3].map(()=>({s,q:mesh(G,geo,m)}))}).flat();const e=lit('#eaffff');o.out=[0,1,2,3].map(()=>ball(G,[0,0,0],.013,e,SPS));o.glow=o.waves.map(w=>glow(G,w.s<0?'#ff4a3d':'#b89aff',.16,1))});return o},
    draw(o){const S=own.packets||(own.packets=this.build());S.waves.forEach((w,i)=>{const j=i%4,u=(o.t/3+j*.25+(w.s>0?.12:0))%1,x=w.s*(.13+.075*j),z=[.12,-.14,.2,-.02][j],f=cl(u/.45),y=.3-.54*f,hit=u-.45;w.q.position.set(x-w.s*.12*(1-f),y,z);w.q.rotation.z=-w.s*.17;w.q.visible=hit<0;S.glow[i].position.set(x,-.235,z);S.glow[i].scale.setScalar(.2*Math.max(1e-3,hit>0?1-hit/.14:0));
        if(w.s>0){const e=S.out[j],v=hit/.55;e.visible=hit>0;e.position.set(x+v*(.06+.07*j),-.25+v*.8,z+v*(.1-.12*(j%2)))}});
      put(S.G,o.p,o.d,o.a,1,o.q);if(o.a>.9){o.lab('Red light: nothing comes out',o.at(-.26,.41,0),0,9e5,0,'#ff9d92');o.lab('Violet light: electrons fly out',o.at(.24,.41,0),W-LX<560?22:0,9e5,0,'#cbb8ff')}}},

  /* ---------- a grain jostled by molecules: a real, if small, simulation ---------- */
  jostle:{solo:1,still:20,note:'A working simulation, with the grain’s path in yellow. In life the molecules are thousands of times smaller than the grain, and there are billions of them.',
    build(){const n=460,b=.42,o={n,b,P:new Float32Array(n*3),V:new Float32Array(n*3),g:v3(),v:v3(),trail:[],at:0};for(let i=0;i<n*3;i++){o.P[i]=(rnd()*2-1)*b;o.V[i]=gau()*.72}
      for(let i=0;i<n;i++)if(Math.hypot(o.P[i*3],o.P[i*3+1],o.P[i*3+2])<.15)o.P[i*3]=b*.8;
      o.G=parts(G=>{o.M=many(G,SPS,mat('#7fbdf2',{roughness:.3}),n);const geo=new THREE.SphereGeometry(1,48,32),p=geo.attributes.position;for(let i=0;i<p.count;i++){const q=v3().fromBufferAttribute(p,i),k=.9+.2*fbm(q.x*2+4,q.y*2,q.z*2);p.setXYZ(i,q.x*k,q.y*k,q.z*k)}geo.computeVertexNormals();o.B=mesh(G,geo,mat('#e3a64a',{roughness:.8}),null,.125);
        G.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b*2,b*2,b*2)),new THREE.LineBasicMaterial({color:'#8fc6ff',transparent:true,opacity:.28})))});return o},
    move(o,dt){const{P,V:U,g:c,v,n,b}=o,R=.137,m=26;for(let i=0;i<n;i++){const j=i*3;for(let k=0;k<3;k++){P[j+k]+=U[j+k]*dt;if(P[j+k]>b){P[j+k]=b;U[j+k]=-Math.abs(U[j+k])}else if(P[j+k]<-b){P[j+k]=-b;U[j+k]=Math.abs(U[j+k])}}
        const x=P[j]-c.x,y=P[j+1]-c.y,z=P[j+2]-c.z,r=Math.hypot(x,y,z);if(r<R){const a=x/r,e=y/r,f=z/r,w=(U[j]-v.x)*a+(U[j+1]-v.y)*e+(U[j+2]-v.z)*f;if(w<0){const J=2*w/(1+1/m);U[j]-=J*a;U[j+1]-=J*e;U[j+2]-=J*f;v.x+=J/m*a;v.y+=J/m*e;v.z+=J/m*f}P[j]=c.x+a*R;P[j+1]=c.y+e*R;P[j+2]=c.z+f*R}}
      c.addScaledVector(v,dt);for(const k of['x','y','z'])if(Math.abs(c[k])>b-.14){c[k]=Math.sign(c[k])*(b-.14);v[k]*=-1}
      if((o.at+=dt)>.05){o.at=0;o.trail.push(c.clone());if(o.trail.length>520)o.trail.shift()}},
    draw(o){let S=own.jostle;if(!S){S=own.jostle=this.build();if(calm)for(let i=0;i<900;i++)this.move(S,.022)}if(o.dt)this.move(S,Math.min(.034,o.dt));for(let i=0;i<S.n;i++)set(S.M,i,S.P[i*3],S.P[i*3+1],S.P[i*3+2],.0125);S.M.instanceMatrix.needsUpdate=true;S.B.position.copy(S.g);put(S.G,o.p,o.d,o.a,1,o.q);
      trace(o.scr,S.trail.concat(S.g).map(q=>o.at(q.x,q.y,q.z)),'#ffd84a',1.8,o.a*.95);if(o.a>.9){o.lab('Grain',o.at(S.g.x,S.g.y,S.g.z),0,9e5,0,'#fff');o.lab('Water molecules',o.at(0,.4,0),0,8e5,0,'#a9d6ff')}}},

  /* ---------- two clocks that tick when light reaches a mirror. Lengths in units, light at C a second ---------- */
  clocks:{solo:1,still:5,H:.27,C:.27/1.05,v:.8,run:5.6,note:'Slowed down about 600 million times. The moving clock is also shorter along its path, which relativity predicts too. At this speed it runs at 60% of the usual rate.',
    build(){const o={};o.G=parts(G=>{const mir=mat('#dfe9f7',{roughness:.12,metalness:.4}),bar=mat('#5f7390');o.K=[0,1].map(()=>{const k=new THREE.Group(),h=this.H/2;for(const s of[-1,1]){const d=new THREE.Mesh(CYL,mir);d.scale.set(.085,.014,.085);d.position.y=s*(h+.007);k.add(d)}for(const a of[.6,2.7,4.7]){const r=new THREE.Mesh(CYL,bar);r.scale.set(.004,h*2,.004);r.position.set(Math.cos(a)*.074,0,Math.sin(a)*.074);k.add(r)}G.add(k);return k});o.L=[0,1].map(()=>{const l=new THREE.Group();ball(l,[0,0,0],.0125,lit('#fff6cf'),SPS);glow(l,'#ffd84a',.13,.95);G.add(l);return l})});return o},
    draw(o){const S=own.clocks||(own.clocks=this.build()),{H:h,C,v}=this,t=Math.min(this.run,o.t%(this.run+1.1)),up=n=>{const k=n%2;return(k<1?k:2-k)*h-h/2},n0=t*C/h,n1=n0*Math.sqrt(1-v*v),x=u=>-.56+v*C*u,Y=[.235,-.2],Z=[0,0];
      S.K[0].position.set(0,Y[0],0);S.K[1].position.set(x(t),Y[1],0);S.K[1].scale.x=.6;S.L[0].position.set(0,Y[0]+up(n0),0);S.L[1].position.set(x(t),Y[1]+up(n1),0);put(S.G,o.p,o.d,o.a,1,o.q);
      const path=[];for(let k=0;k<=Math.floor(n1);k++)path.push(o.at(x(k*h/C/.6),Y[1]+up(k),0));path.push(o.at(x(t),Y[1]+up(n1),0));trace(o.scr,path,'#ffd84a',2.2,o.a*.9);
      if(o.a>.9){const s=n=>{const k=Math.floor(n+1e-6);return k===1?'1 tick':k+' ticks'};o.lab(`Standing still: ${s(n0)}`,o.at(0,Y[0]+h/2+.075,0),0,9e5,0,'#fff');o.lab(`Passing at 80% of the speed of light: ${s(n1)}`,o.at(0,Y[1]-h/2-.075,0),0,9e5,0,'#ffe48a')}}},

  /* ---------- the Sun, losing weight as light ---------- */
  mass:{still:2,build(){return wrap(G=>{const P=[];for(let i=0;i<420;i++){const q=fib(420,i),r=.42+rnd()*.16;P.push([q[0]*r,q[1]*r,q[2]*r,1.6+rnd()*1.8,1,.86,.55,.5])}points(G,P)})},
    draw(o){const S=own.mass||(own.mass=this.build()),R=BY.sun.size/o.e.size*o.d;for(let k=0;k<4;k++){const u=(o.t/9+k/4)%1;put(S,o.p,R*(1.1+u*2.6),o.a*ss(u,0,.12)*(1-ss(u,.45,1)),0,new THREE.Quaternion().setFromAxisAngle(UP,k*1.3))}if(o.a>.9)o.lab('4 million tonnes lighter every second',o.p.clone().add(v3(0,-R*.66,0).applyQuaternion(cam.quaternion)),0,9e5,0,'#ffe48a')}},

  /* ---------- space bent by the Sun. Lengths in units of the Sun's radius ---------- */
  bend:{still:3,note:'The sheet is a way to picture it: real space bends in every direction, and time bends too. The bending is drawn thousands of times stronger than it is, and Earth is much further away.',
    /* the path of the light: closest to the Sun at x = 0, and turned towards it by the same amount on each side */
    y:x=>1.42-.34*(Math.sqrt(x*x+.8)-.89),
    build(){const o={};o.G=parts(G=>{o.N=net(G,15,30,'#8fc3ff','return .55-1.62/sqrt(1.+pow(r/1.35,2.));');tube(G,[...Array(41)].map((_,i)=>{const x=(i/40-.5)*9.6;return[x,this.y(x),0]}),.022,lit('#ffe9a6'),120);o.L=[...Array(6)].map(()=>glow(G,'#fff2c0',.42,1));glow(G,'#cfe2ff',.9,1,[-4.8,this.y(4.8),0]);ball(G,[-4.8,this.y(4.8),0],.05,lit('#fff'),SPS);ball(G,[4.8,this.y(4.8),0],.13,mat('#4f9be8'))});return o},
    draw(o){const S=own.bend||(own.bend=this.build()),k=BY.sun.size/2/o.e.size;S.L.forEach((l,i)=>{const x=((o.t/6+i/6)%1-.5)*9.6;l.position.set(x,this.y(x),0)});put(S.G,o.p,o.d*k,o.a,0,o.q);
      const at=(x,y)=>o.at(x*k,y*k,0),e=this.y(4.8),g1=.34*4.8/Math.sqrt(4.8*4.8+.8),far=[-4.8,e+g1*9.6];trace(o.scr,[at(4.8,e),at(...far)],'#fff',1.6,o.a*.75,[3,7]);const q=o.scr(at(...far));if(q.ok){g.save();g.globalAlpha=o.a;g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.arc(q.x,q.y,5,0,T);g.stroke();g.restore()}
      if(o.a>.9){o.lab('Star',at(-4.8,e),19,9e5,0,'#fff');o.lab('Where it seems to be',at(...far),-18,9e5,0,'#fff');o.lab('Earth',at(4.8,e),21,9e5,0,'#fff')}}},

  /* ---------- the Moon's shadow on 29 May 1919: where its middle was every six minutes from 11:30 Greenwich time ---------- */
  eclipse:{still:9.6,note:'The track of the full shadow, worked out from where the Moon and Sun were that day. Times are Greenwich time.',
    P:[[-19.45,-74.48],[-12.27,-58.19],[-9.29,-52.04],[-7.08,-47.57],[-5.28,-43.93],[-3.76,-40.81],[-2.45,-38.04],[-1.3,-35.51],[-.29,-33.17],[.61,-30.98],[1.39,-28.89],[2.08,-26.88],[2.69,-24.94],[3.2,-23.05],[3.64,-21.18],[4,-19.34],[4.29,-17.51],[4.5,-15.68],[4.63,-13.84],[4.69,-11.97],[4.67,-10.07],[4.57,-8.12],[4.39,-6.12],[4.11,-4.04],[3.74,-1.86],[3.26,.44],[2.66,2.89],[1.92,5.54],[1.01,8.46],[-.11,11.74],[-1.51,15.56],[-3.35,20.26],[-6.01,26.82]],R:.118/6.371,
    draw(o){const E=BY.earth,s=1/10**L,C=o.relB(E.b),N=this.N||(this.N=this.P.map(q=>onBall(...q))),n=N.length-1,w=n=>n.clone().applyQuaternion(E.q),pt=n=>C.clone().addScaledVector(w(n),E.size/2*s*1.001),edge=[[],[]];
      N.forEach((q,i)=>{const d=N[Math.min(n,i+1)].clone().sub(N[Math.max(0,i-1)]).normalize(),c=q.clone().cross(d);for(const k of[0,1])edge[k].push(q.clone().addScaledVector(c,(k?-1:1)*this.R).normalize())});
      const seen=q=>w(q).dot(cam.position.clone().sub(pt(q)))>0,A=edge[0].filter(seen).map(pt),B=edge[1].filter(seen).map(pt);g.save();g.globalAlpha=o.a*.55;g.fillStyle='#04070d';g.beginPath();[...A,...B.slice().reverse()].map(o.scr).forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.fill();g.restore();trace(o.scr,A,'#ffd84a',1.6,o.a*.9);trace(o.scr,B,'#ffd84a',1.6,o.a*.9);
      const u=Math.min(n,(o.t%13)/11*n),i=Math.min(n-1,u|0),q=N[i].clone().lerp(N[i+1],u-i).normalize();if(seen(q)){const z=o.scr(pt(q)),r=Math.max(6,.118e6*s*V*z.k),h=g.createRadialGradient(z.x,z.y,r*.55,z.x,z.y,r*3.4);h.addColorStop(0,'#000000f2');h.addColorStop(.16,'#000000a8');h.addColorStop(1,'#00000000');g.save();g.globalAlpha=o.a*(1-ss(o.t%13,12,13));g.fillStyle=h;g.beginPath();g.arc(z.x,z.y,r*3.4,0,T);g.fill();g.restore();
        if(o.a>.9){const m=690+Math.round(u*6);o.lab(`${m/60|0}:${String(m%60).padStart(2,'0')}`,pt(q),-r-14,8e5,0,'#fff')}}}},

  /* ---------- two black holes collide. tau is the time left, in seconds as shown ---------- */
  ripples:{still:6.2,END:7.4,LOOP:13,note:'Slowed down, and the ripples are drawn enormously stronger than they were. The black holes are to scale, but their outlines are drawn in. The place is only roughly known: somewhere in the far southern sky.',
    /* how far round they are. A real pair speeds up as the time left to the power 0.625; the extra bit keeps the last turns wide enough to see */turn:u=>u>0?-9.5*((u+.6)**.625-.6**.625):0,
    build(){const o={};o.G=parts(G=>{o.N=net(G,1.7,42,'#9cc9ff',`float u=${this.END.toFixed(2)}-t+r/.24,f=u>0.?-9.5*(pow(u+.6,.625)-.7267):-7.2*u,k=u>0.?.026*pow(u+.12,-.3):.049*exp(u*1.9),w=smoothstep(.06,.2,r);
 if(t<0.)k=0.;return w*k*cos(2.*atan(z,x)+2.*f)*(1.-.45*r)-.055/(1.+pow(r/.09,2.));`,220);const m=lit('#000');o.B=[0,1,2].map(()=>{const b=new THREE.Group();ball(b,[0,0,0],1,m);rim(b,'#bcd8ff',1.04,2.6,1);G.add(b);return b})});return o},
    draw(o){const S=own.ripples||(own.ripples=this.build()),t=o.t%this.LOOP,u=this.END-t,k=1/o.e.size,f=this.turn(u),r=u>0?(80e3+175e3*u**.5)*k:0;S.N.uniforms.t.value=t;const M1=36,M2=29,m=M1+M2;S.B[0].position.set(Math.cos(f)*r*M2/m*2,.02,Math.sin(f)*r*M2/m*2);S.B[1].position.set(-Math.cos(f)*r*M1/m*2,.02,-Math.sin(f)*r*M1/m*2);[36,29,62].forEach((M,i)=>{S.B[i].scale.setScalar(2953*M*k);S.B[i].visible=i<2?u>0:u<=0});S.B[2].position.set(0,.02,0);
      put(S.G,o.p,o.d,o.a*Math.min(1,ss(t,0,.5),1-ss(t,this.LOOP-.6,this.LOOP)),1,o.q);if(o.a>.9)o.lab(u>0?'Two black holes, 36 and 29 times the Sun’s mass':'One black hole, 62 times the Sun’s mass',o.at(0,.3,-.2),0,9e5,0,'#fff')}}};
})();
