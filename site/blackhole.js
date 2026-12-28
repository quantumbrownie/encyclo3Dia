/* The 3D scenes of the Black hole page. See ideas.js for what a scene needs. Lengths in the working are in horizon radii unless they say otherwise. */
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace,net,fit,turned,say,under}=IDEA,own={},get=(k,f)=>own[k]||(own[k]=f()),GOLD='#ffd84a',PALE='#ffe48a',BLUE='#9fccff',RED='#ff8f7a',D2=Math.PI/180,wide=()=>W-LX>520;
  /* a real one, with the light bent round it: r is the radius of its horizon in the scene, q the turn of its disc */
  const hole=(o,r,q,more={},p=o.p,a=o.a)=>{if(!GAIASKY||fl&&LENS.wait>performance.now())return 0;drawLens({size:2*r*o.d*10**L,q,disc:1,plain:1,...more},p,a,1);return 1};
  /* one for diagrams: a black ball with a thin bright edge */
  const dark=(G,r,p=[0,0,0],c='#cfe0ff')=>{const q=new THREE.Group();q.position.set(...p);ball(q,[0,0,0],1,lit('#000'));rim(q,c,1.05,3.4,1.1);q.scale.setScalar(r);G.add(q);return q};
  const tilt=(y,x=0,z=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
  const world=(G,f,r,p=[0,0,0],o={})=>{const m=mat('#8aa',{roughness:.85,...o}),q=ball(G,p,r,m);load(f,t=>{m.map=t;m.color.set('#fff');m.needsUpdate=true});return q};
  const num=(n,p=3)=>(+n.toPrecision(p)).toLocaleString('en');
  Object.assign(IDEA,{dark,world,num,tilt});

  /* ---------- light set off in space that is falling in ---------- */
  /* Space is pictured as flowing inwards at the speed of something dropped from far away, sqrt(1/r) of the speed of light, and light moves at its own speed through that flow.
     The paths are worked out from this and match general relativity. One unit of time is how long light takes to cross one horizon radius */
  const N=121,STEP=.05,LAST=90,flash=(r0,a0)=>Array.from({length:N},(_,j)=>{/* more of them outwards, where they spread the most */const k=j/(N-1)*2-1,a=a0+Math.PI*Math.sign(k)*Math.abs(k)**2.2;let x=r0*Math.cos(a0),y=r0*Math.sin(a0),p=Math.cos(a),q=Math.sin(a);const o=[[x,y]];
    for(let i=0;i<LAST;i++){for(let k=0;k<10;k++){const h=STEP/10,r=Math.max(.06,Math.hypot(x,y)),l=Math.hypot(p,q),b=r**-1.5,f=1.5*(p*x+q*y)*r**-3.5;if(r<=.06)break;x+=(p/l-x*b)*h;y+=(q/l-y*b)*h;p+=(p*b-f*x)*h;q+=(q*b-f*y)*h}o.push([x,y])}return o});

  /* ---------- light passing by: how far round it goes ---------- */
  const rays=B=>B.map(b=>{const s=Math.sign(b),h=Math.abs(b);let x=-7.4,y=h,p=1,q=0;const o=[[x,y*s]],h2=(x*q-y*p)**2;let caught=0;
    for(let i=0;i<5200;i++){const r=Math.hypot(x,y);if(r<1){caught=1;break}if(Math.abs(x)>7.5||Math.abs(y)>7.5)break;const d=.0062*Math.min(1.6,r*.6),k=-1.5*h2/r**5;p+=k*x*d;q+=k*y*d;x+=p*d;y+=q*d;if(i%5===0)o.push([x,y*s])}
    /* evenly spaced along the way, so that light moves at an even speed */
    const l=[0];for(let i=1;i<o.length;i++)l.push(l[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));const n=Math.floor(l.at(-1)/.06),e=[];for(let i=0,k=0;i<=n;i++){while(k<l.length-2&&l[k+1]<i*.06)k++;const t=(i*.06-l[k])/(l[k+1]-l[k]||1);e.push([o[k][0]+(o[k+1][0]-o[k][0])*t,o[k][1]+(o[k+1][1]-o[k][1])*t])}return{P:e,caught,b}});

  return{
  /* ---------- opening view ---------- */
  horizon:{solo:1,bare:1,wide:1,elev:.12,still:3,lens:1,note:'Worked out by following the light for every point of the picture through the curved space round the hole. The disc is hot gas. The stars are the real sky.',
    draw(o){o=fit(o,1,.92,wide()?0:.03);hole(o,.062,tilt(.5+o.t*.02,.16+.07*Math.sin(o.t*.17),.2),{wide:1.05})}},

  /* ---------- three flashes ---------- */
  nogo:{solo:1,bare:1,elev:.12,still:2.3,note:'A diagram. Space is drawn as a sheet that slides into the hole, and light moves over it. The speeds are worked out properly for a hole that doesn’t spin.',LOOP:7,R:.13,
    H(r){return .16-.15/Math.sqrt(Math.max(r,.2))},
    build(){const s={F:[[2.75,195,'#8fd0ff'],[1.24,318,'#ffd84a'],[.78,84,'#ff8f7a']].map(([r,a,c])=>({r,a:a*D2,c,P:flash(r,a*D2)}))},R=this.R;
      s.G=parts(G=>{s.N=net(G,1.16,34,'#7ea6e8',`return .16-.15/sqrt(max(r/${R.toFixed(3)},.2));`,200);s.D=many(G,SPS,lit('#c8dcff'),150);const h=new THREE.TorusGeometry(R,.0032,8,120).rotateX(Math.PI/2);mesh(G,h,lit('#fff'),[0,this.H(1)+.003,0])});
      s.dust=Array.from({length:150},()=>({a:rnd()*T,u:rnd()}));return s},
    draw(o){o=fit(o,1,.95,wide()?.02:.05);const S=get('nogo',()=>this.build()),R=this.R,q=turned(o,.18*Math.sin(o.t*.15),.78),at=(x,y)=>{const r=Math.hypot(x,y);return q.at(x*R,this.H(r)+.004,-y*R)};
      S.dust.forEach((d,i)=>{const u=(d.u+o.t/11)%1,r=Math.max(.1,(4.3**1.5*(1-u))**(2/3));set(S.D,i,Math.cos(d.a)*r*R,this.H(r)+.004,-Math.sin(d.a)*r*R,.0022*ss(u,0,.1))});S.D.instanceMatrix.needsUpdate=true;put(S.G,q.p,q.d,q.a,1,q.q);
      const t=o.t%this.LOOP;S.F.forEach((f,k)=>{const u=t-.5-k*.35,n=u/STEP,i=Math.floor(n);if(u<0){trace(o.scr,[at(f.r*Math.cos(f.a),f.r*Math.sin(f.a)),at(f.r*Math.cos(f.a)+.02,f.r*Math.sin(f.a))],f.c,7,o.a*ss(u,-.5,0));return}
        for(let e=0;e<3;e++){const m=n-e*7,j=Math.min(LAST-1,Math.floor(m)),w=m-j;if(m<0||j>=LAST-1)continue;const P=f.P.map(p=>at(p[j][0]+(p[j+1][0]-p[j][0])*w,p[j][1]+(p[j+1][1]-p[j][1])*w)).filter((v,x)=>{const c=f.P[x][j];return Math.hypot(...c)<4.4&&Math.hypot(...c)>.09});if(P.length<3)continue;if(P.length===N)P.push(P[0]);trace(o.scr,P,f.c,2.6-e*.6,o.a*(1-e*.3)*(1-ss(t,this.LOOP-.7,this.LOOP-.1)))}});
      say(o,'Far out: light gets away',wide()?at(-2.9,2.5):at(-1.9,3.7),0,'#8fd0ff');say(o,'Closer: some falls in',at(2.9,-1.9),0,GOLD);say(o,'Inside: all of it falls in',at(wide()?.5:1.4,2.1),0,RED);say(o,'Event horizon',at(-.6,-1.9),0,'#fff')}},

  /* ---------- the Earth squeezed to 17.7 mm beside a coin of 23.25 mm. 1 unit is 6 cm ---------- */
  squeeze:{solo:1,wide:.06,elev:.14,still:9,LOOP:11,note:'The ball and the coin are to scale with each other at the end. Nothing in nature is known to squeeze a planet like this.',
    build(){const s={};s.G=parts(G=>{const c=new THREE.Group();c.position.set(.24,-.055,0);G.add(c);const g=mat('#e8c468',{metalness:.25,roughness:.38}),v=mat('#d5dae2',{metalness:.25,roughness:.35}),r=.19375,ax=q=>q.rotateX(Math.PI/2);mesh(c,ax(new THREE.CylinderGeometry(r,r,.0388,72)),g);mesh(c,ax(new THREE.CylinderGeometry(r*.72,r*.72,.0405,72)),v);
        mesh(c,new THREE.TorusGeometry(r*.97,.006,8,80),g,[0,0,.0194]);const one=new THREE.Shape();one.moveTo(-.012,-.075);one.lineTo(.02,-.075);one.lineTo(.02,.08);one.lineTo(-.008,.08);one.lineTo(-.045,.045);one.lineTo(-.03,.03);one.lineTo(-.012,.045);one.closePath();mesh(c,new THREE.ExtrudeGeometry(one,{depth:.006,bevelEnabled:false}),mat('#8d95a5',{metalness:.2,roughness:.4}),[0,0,.02]);c.rotation.y=-.3;s.c=c;
        s.E=world(G,'earth.jpg',1);s.B=dark(G,.1475)});return s},
    draw(o){o=fit(o,1,.92,.03);const S=get('squeeze',()=>this.build()),t=o.t%this.LOOP,u=ss(t,1.2,7),r=1.05*Math.pow(.1475/1.05,u),x=-.2,km=12756*Math.pow(1.77e-5/12756,u),done=t>7.15,q=turned(o,.16*Math.sin(o.t*.3));S.E.visible=!done;S.B.visible=done;S.E.position.set(x*u,.1*(1-u)-.02*u,-1.1*(1-u));S.E.scale.setScalar(r);S.E.rotation.y=o.t*.3+u*9;S.B.position.set(x,-.02,0);S.c.visible=u>.6;S.c.scale.setScalar(Math.max(.001,ss(u,.6,.95)));
      const f=1-ss(t,this.LOOP-.5,this.LOOP-.05);put(S.G,q.p,q.d,o.a*f*ss(t,0,.4),1,q.q);if(f<.9)return;const w=km>=1?num(km,2)+' km':km>=1e-3?num(km*1e3,2)+' m':num(km*1e5,2)+' cm';
      say(o,done?wide()?'Earth as a black hole: 1.8 cm':'Earth: 1.8 cm':'Earth, squeezed to '+w,q.at(x*u,done||u>.9?.2:.42,0),0,done?'#fff':BLUE);if(u>.95)say(o,'€1 coin: 2.3 cm',q.at(.24,.2,0),0,PALE)}},

  /* ---------- swap the Sun for a hole of the same mass, and nothing else changes ---------- */
  swap:{solo:1,bare:1,elev:.12,still:8,LOOP:14,note:'Not to scale. A real hole with the Sun’s mass would be 6 km across, far too small to see here. The planets move at their right speeds compared with each other.',
    build(){const s={P:[['Mercury','#b9a89a',.12,.013,88],['Venus','#f0d49a',.2,.02,225],['Earth','#5fa8ff',.29,.021,365],['Mars','#ff8a5a',.4,.016,687]].map(([n,c,a,r,y])=>({n,c,a,r,y}))};s.G=parts(G=>{s.sun=new THREE.Group();G.add(s.sun);ball(s.sun,[0,0,0],.05,lit('#ffe9a8'));glow(s.sun,'#ffc24a',.34,.9);s.B=dark(G,.014);for(const p of s.P)p.q=ball(G,[0,0,0],p.r,mat(p.c,{roughness:.7,emissive:p.c,emissiveIntensity:.12}))});return s},
    draw(o){o=fit(o,1.1,1.02,.02);const S=get('swap',()=>this.build()),t=o.t%this.LOOP,k=ss(t,4.6,5.6)*(1-ss(t,12.8,13.8)),q=turned(o,0,.5);S.sun.scale.setScalar(Math.max(.001,1-k));S.B.visible=k>.8;
      for(const p of S.P){const a=o.t*365/p.y*1.05+p.a*20,P=[],R=x=>q.at(Math.cos(x)*p.a,0,-Math.sin(x)*p.a);for(let i=0;i<=90;i++)P.push(R(i/90*T));trace(o.scr,P,'#9fb8e0',1,o.a*.35);trace(o.scr,Array.from({length:26},(_,i)=>R(a-1.1+i/25*1.1)),p.c,2.4,o.a*.8);p.q.position.set(Math.cos(a)*p.a,0,-Math.sin(a)*p.a);p.at=R(a)}
      put(S.G,q.p,q.d,o.a,1,q.q);for(const p of S.P)say(o,p.n,p.at,17,p.c);under(o,k>.5?'A black hole with the Sun’s mass':'The Sun',k>.5?'#fff':PALE,k>.5?'Every planet stays in its orbit':0,BLUE)}},

  /* ---------- a heavy star at the end ---------- */
  collapse:{solo:1,bare:1,elev:.12,still:2.5,LOOP:13,note:'The layers are drawn thicker than they are, and the collapse is slowed down: the iron core falls in within about a second. Some heavy stars may fall in with little or no explosion.',
    build(){const s={},C=[['#ff7a4a',.36],['#ffa04a',.285],['#ffc85a',.22],['#ffe89a',.16],['#bfe0ff',.105]],cut=T*.78;s.S=[];s.G=parts(G=>{s.K=new THREE.Group();G.add(s.K);C.forEach(([c,r],i)=>{const k=new THREE.Group();mesh(k,new THREE.SphereGeometry(r,56,36,0,cut),mat(c,{emissive:c,emissiveIntensity:.42,side:THREE.DoubleSide,roughness:1}));for(const a of[0,cut])mesh(k,new THREE.RingGeometry(C[i+1]?C[i+1][1]:.001,r,48,1,-Math.PI/2,Math.PI),lit(new THREE.Color(c).multiplyScalar(.93),{side:THREE.DoubleSide})).rotation.y=Math.PI+a;s.K.add(k);s.S.push(k)});
        s.I=ball(G,[0,0,0],1,mat('#7e8798',{metalness:.3,roughness:.45,emissive:'#4b5a78',emissiveIntensity:.5}));s.g=glow(G,'#ff9a4a',1.15,.35);s.f=glow(G,'#e8f2ff',1,0);s.B=dark(G,.03);
        const L=[];for(let i=0;i<2600;i++){const v=v3(...fib(2600,i)),n=.55+.8*noise(v.x*3.2+9,v.y*3.2,v.z*3.2)+.18*gau(),c=hex(['#ff8a5a','#ffc27a','#8fc4ff','#ff6f8a'][i%4]);L.push([v.x*n*.4,v.y*n*.4,v.z*n*.4,1.5+rnd()*3,...c,.35+.5*rnd()])}s.c=new THREE.Group();G.add(s.c);points(s.c,L,.5)});return s},
    draw(o){o=fit(o,1.05,1,.02);const S=get('collapse',()=>this.build()),t=o.t%this.LOOP,fall=ss(t,4.4,4.9),bang=cl((t-5)/6),core=.03+.035*ss(t,0,4.2),q=turned(o,2.6+.12*Math.sin(o.t*.2),.16);
      S.I.scale.setScalar(Math.max(.001,core*(1-fall)));S.I.visible=fall<.97;const grow=1-.1*fall;S.K.visible=t<5.35;S.S.forEach((k,i)=>k.scale.setScalar(grow+ss(t,5,5.35)*.4));S.g.material.opacity=.35*(1-ss(t,5,5.6));S.g.userData.k=0;
      S.f.scale.setScalar(.2+2.4*ss(t,4.95,5.6));S.G.userData.m.forEach(m=>{if(m[0]===S.f.material)m[1][0]=t>4.9?(1-ss(t,5.2,7)):0;if(m[0]===S.g.material)m[1][0]=.35*(1-ss(t,5,5.6))});S.c.visible=t>5.05;S.c.scale.setScalar(.1+1.5*Math.pow(bang,.6));S.B.visible=t>5.1;put(S.G,q.p,q.d,o.a*ss(t,0,.5)*(1-ss(t,this.LOOP-.7,this.LOOP-.05)),1,q.q);
      if(t<4.4){say(o,'Iron core, growing',q.at(0,0,.1),30,'#fff');say(o,'Lighter elements in layers',q.at(0,.42,0),0,PALE)}else if(t<5.2)say(o,'The core falls in',q.at(0,.42,0),0,RED);else if(t>6.4&&t<this.LOOP-.8){say(o,'Black hole',q.at(0,0,0),24,'#fff');say(o,'The rest of the star, thrown out',q.at(0,.44,0),0,PALE)}}},

  /* ---------- light going past ---------- */
  around:{solo:1,bare:1,elev:.12,still:5,note:'Each path is worked out from Einstein’s equations for a hole that doesn’t spin. The two pale lines are 2.6 times as far out as its edge.',
    build(){const s={R:.062};s.P=rays([.5,1.3,2.1,2.5,2.603,2.9,3.6,4.6,5.8].flatMap(b=>[b,-b]));s.G=parts(G=>{dark(G,s.R);s.M=many(G,SPS,lit('#fff'),s.P.length*5)});return s},
    draw(o){o=fit(o,1.06,1,.03);const S=get('around',()=>this.build()),R=S.R,q=turned(o,.22*Math.sin(o.t*.2),.72+.1*Math.sin(o.t*.13)),at=p=>q.at(p[0]*R,0,-p[1]*R),far=[],near=[];let i=0;const M=.06*46;
      for(const s of[1,-1])trace(o.scr,[at([-7.4,2.598*s]),at([0,2.598*s])],'#dfe8ff',1.2,o.a*.5,[4,6]);
      for(const r of S.P){const c=r.caught?RED:Math.abs(r.b)<2.7?'#fff':GOLD;trace(o.scr,r.P.map(at),c,Math.abs(r.b)>2.59&&Math.abs(r.b)<2.7?2.4:1.6,o.a*.62);for(let k=0;k<5;k++){const n=(o.t*3.1+k*3.4)%17,p=r.P[Math.floor(n/.06)];if(p)set(S.M,i,p[0]*R,0,-p[1]*R,.0062);else set(S.M,i,0,0,0,.0001);i++}}
      S.M.instanceMatrix.needsUpdate=true;put(S.G,q.p,q.d,o.a,1,q.q);say(o,'Light from behind',at([-6.6,6.5]),0,'#fff');say(o,'Caught',at([-1.2,0]),-24,RED);say(o,'Bent, and on its way',at([5.2,wide()?6.7:7.3]),0,PALE);if(wide())say(o,'This one goes right round',at([-.4,-4]),0,'#fff')}},

  /* ---------- the hole in M87, as it is and as eight telescopes saw it ---------- */
  firstlook:{hole:'m87-black-hole',lens:1,wide:3.0e14,still:9,LOOP:12,note:'Both are worked out for this hole’s mass, distance and tilt. The second is blurred as much as the real picture was. The orange stands for radio waves, which have no colour.',
    draw(o){const t=o.t%this.LOOP,f=ss(t,4.5,5.7)*(1-ss(t,10.6,11.8));if(o.e===cur){LENS.shot=f>.99;if(f>.01&&f<.99){LENS.shot=true;drawLens(BY['m87-black-hole'],o.p,f*o.a,1);LENS.shot=false}}
      o=fit(o,1,.95,0);say(o,f>.5?'What the telescopes could make out':'What it might look like up close',o.at(0,wide()?-.43:-.36,0),0,f>.5?PALE:'#fff')},
    end(){LENS.shot=undefined}},

  /* ---------- the stars round Sagittarius A*. sstars.js draws them: here only time moves ---------- */
  sorbits:{wide:3.6e14,still:0,note:'Measured orbits, seen from Earth. A second here is about a year and a half. The stars are drawn much bigger than they are.',
    draw(o){if(o.e!==cur)return;if(o.dt)SS.t=SS.t+o.dt*1.5>2036?1992:SS.t+o.dt*1.5;o=fit(o,1,.95,0);say(o,String(Math.floor(SS.t)),o.at(0,wide()?-.44:-.38,0),0,PALE)},end(){SS.t=NOW}},

  /* ---------- a star circling nothing you can see: Gaia BH1 ---------- */
  wobble:{solo:1,bare:1,elev:.12,still:4,note:'The orbit has its measured shape and size. The star is drawn about ten times too big, and the black hole much more than that. The tilt is not the real one.',E:.45,A:1.4*1.496e11/5.2e11,
    /* where the star is, as seen from the point both of them circle */spot(M){let E=M;for(let i=0;i<12;i++)E-=(E-this.E*Math.sin(E)-M)/(1-this.E*Math.cos(E));return[this.A*(Math.cos(E)-this.E),this.A*Math.sqrt(1-this.E**2)*Math.sin(E)]},
    build(){const s={};s.G=parts(G=>{s.S=new THREE.Group();G.add(s.S);ball(s.S,[0,0,0],.024,lit('#fff0cc'));glow(s.S,'#ffd98a',.16,.9);s.B=dark(G,.012)});return s},
    draw(o){o=fit(o,1.25,1.1,.02);const S=get('wobble',()=>this.build()),m=8.7/9.63,M=o.t/9*T,[x,z]=this.spot(M),q=turned(o,.5,.35),at=(x,z,k)=>q.at(.12+x*k,0,z*k),P=[],Q=[];for(let i=0;i<=120;i++){const p=this.spot(i/120*T);P.push(at(...p,m));Q.push(at(...p,m-1))}
      trace(o.scr,P,'#ffd98a',1.4,o.a*.5);trace(o.scr,Q,'#cfe0ff',1.2,o.a*.5,[3,4]);trace(o.scr,Array.from({length:30},(_,i)=>at(...this.spot(M-1.2+i/29*1.2),m)),GOLD,2.6,o.a*.9);S.S.position.set(.12+x*m,0,z*m);S.B.position.set(.12-x*(1-m),0,-z*(1-m));put(S.G,q.p,q.d,o.a,1,q.q);
      say(o,'A star like the Sun',at(x,z,m),24,PALE);say(o,'Black hole, 9 Suns',at(x,z,m-1),-20,'#fff');say(o,`Day ${Math.floor((M/T%1)*185.6)+1} of 185`,o.at(0,wide()?-.4:-.36,0),0,BLUE)}},

  /* ---------- from the size of a town to wider than the planets' orbits. The view backs away, and each one takes its place in a row ---------- */
  ladder:{solo:1,bare:1,elev:.1,still:25.5,note:'Every size is to scale with the others in the same view. Orbits are drawn as flat rings. The biggest is known only roughly.',
    /* name, width in metres, what it is, the words under it */
    R:[['Gaia BH1',5.1e4,0,'9 Suns, 51 km'],['Cygnus X-1',1.25e5,0,'21 Suns, 125 km'],['A 2023 collision',1.33e6,0,'225 Suns, 1,300 km'],['The Moon',3.47e6,'moon.jpg'],['Earth',1.274e7,'earth.jpg'],['Jupiter',1.4e8,'jupiter.jpg'],['The Sun',1.39e9,'sun'],['Sagittarius A*',2.5e10,0,'4 million Suns'],['Mercury’s orbit',1.16e11,'ring'],['Earth’s orbit',2.99e11,'ring'],['Neptune’s orbit',9e12,'ring'],['M87*',3.84e13,0,'6.5 billion Suns'],['TON 618',2.4e14,0,'40 billion Suns or more']],
    build(){const s={O:[]};let x=0,r0=0;s.G=parts(G=>{for(const[n,d,k,w]of this.R){const g=new THREE.Group(),r=d/2;G.add(g);if(!k)dark(g,1);else if(k==='ring'){mesh(g,new THREE.RingGeometry(.97,1,96),lit('#9fccff',{side:THREE.DoubleSide,transparent:true,opacity:.9}))}else if(k==='sun'){ball(g,[0,0,0],1,lit('#ffdf8a'));glow(g,'#ffc24a',3.4,.55)}else world(g,k,1);x+=r0?(r0+r)*1.12:0;r0=r;s.O.push({n,d,k,w,g,x})}});
      s.K=s.O.map(q=>[q.d/.4,q.x]);return s},
    draw(o){o=fit(o,1,.86,wide()?0:.03);const S=get('ladder',()=>this.build()),n=S.K.length,LOOP=n*2+4,t=o.t%LOOP,u=cl(t/2-.35,0,n-1),i=Math.min(n-2,Math.floor(u)),f=u-i,e=ss(f,.3,.95),w=Math.exp(Math.log(S.K[i][0])*(1-e)+Math.log(S.K[i+1][0])*e),x=S.K[i][1]+(S.K[i+1][1]-S.K[i][1])*(w-S.K[i][0])/(S.K[i+1][0]-S.K[i][0]);
      S.O.forEach((q,j)=>{const r=q.d/2/w,X=(q.x-x)/w;q.g.visible=r>.0016&&Math.abs(X)-r<1.6&&r<4;q.g.scale.setScalar(r);q.g.position.set(X,0,0);if(q.k&&q.k!=='ring'&&q.k!=='sun')q.g.rotation.y=-1.2+o.t*.15});put(S.G,o.p,o.d,o.a*ss(t,0,.4)*(1-ss(t,LOOP-.6,LOOP)),1,o.q);
      if(t>LOOP-.7)return;S.O.forEach((q,j)=>{const r=q.d/2/w,X=(q.x-x)/w;if(!q.g.visible||r<.022||r>.42||Math.abs(X)>(wide()?.8:.42))return;const main=r>.09;say(o,q.n,o.at(X,r+(main?.05:.03),0),0,q.k?BLUE:'#fff',4e5+r*4e5);if(q.w&&main)say(o,q.w,o.at(X,-r-.06,0),0,PALE,3e5+r*4e5)})}},

  /* ---------- lowering yourself towards one ---------- */
  closer:{solo:1,bare:1,elev:.1,still:9,lens:1,LOOP:27,note:'What a camera held still at each distance would see. The colour of the starlight and the slowing of time are worked out too. Nothing real could hang so close for long.',
    draw(o){const t=o.t%this.LOOP,u=ss(t,1,16),r=1.045+11.5*Math.pow(1-u,2.4),/* how much of the sky the hole covers, from its middle to its edge. The view turns so that the edge stays in the picture, and at the end looks straight out */x=Math.asin(Math.min(1,2.598/r*Math.sqrt(1-1/r))),edge=r>1.5?x:Math.PI-x,f=ss(t,17,21),turn=Math.max(0,edge-(wide()?.42:.25))*(1-f)+Math.PI*f,far=cam.position.distanceTo(o.p),slow=1/Math.sqrt(1-1/r),a=o.a*ss(t,0,.6)*(1-ss(t,this.LOOP-.8,this.LOOP-.1));
      hole({...o,d:1},far/r,cam.quaternion.clone().multiply(tilt(.3,.2,.16)),{near:1.03,wide:(1.8+1.4*ss(r,6,1.4))*(wide()?1:1.45),gaze:cam.quaternion.clone().multiply(tilt(-turn))},o.p,a);if(a<.95)return;o=fit(o,1,1,0);
      const k=wide()?1:.86;say(o,r>1.3?`${num(r,2)} times as far out as the horizon`:`${num((r-1)*100,2)}% further out than the horizon`,o.at(0,-.4*k,0),0,'#fff');say(o,`One hour here is ${slow<1.995?num(Math.round((slow-1)*60),2)+' minutes more':num(slow,2)+' hours'} far away`,o.at(0,-.4*k,0),21,PALE);if(f>.9)say(o,'Looking back out: the whole sky in one patch',o.at(0,.36*k,0),0,BLUE)}},

  /* ---------- falling in feet first ---------- */
  stretch:{solo:1,bare:1,elev:.08,still:7.5,LOOP:15,note:'For a hole as heavy as ten Suns, 59 km across. The hole and the person are not drawn to the same scale. The pulls are worked out for a person 1.7 m tall.',
    build(){const s={};s.G=parts(G=>{s.P=new THREE.Group();G.add(s.P);D.person(s.P);s.B=dark(G,.46,[0,-.8,0]);s.A=[1,-1].map(k=>{const q=new THREE.Group(),m=lit(k>0?BLUE:RED);mesh(q,CYL,m,[0,-.5,0],[.012,1,.012]);mesh(q,new THREE.ConeGeometry(.035,.09,20).rotateX(Math.PI),m,[0,-1.02,0]);G.add(q);return q})});return s},
    draw(o){o=fit(o,.98,.92,.02);const S=get('stretch',()=>this.build()),t=o.t%this.LOOP,u=cl((t-1)/11),km=30000*Math.pow(700/30000,u),g=2*6.674e-11*1.989e31*1.7/(km*1e3)**3/9.81,s=1+1.15*Math.pow(cl((Math.log10(g)-.3)/2.3),1.4),h=.35,w=1/Math.sqrt(s),q=turned(o,.35*Math.sin(o.t*.3)),y=.075+.012*Math.sin(o.t*.8);
      S.P.scale.set(h*w,h*s,h*w);S.P.position.y=y;const e=.05+.1*cl(Math.log10(g+1)/3);S.A.forEach((a,i)=>{a.position.set(.16,y+(i?-.5*h*s+.1:.5*h*s),0);a.scale.set(.7,i?.05+e:.05,.7)});
      put(S.G,q.p,q.d,o.a*ss(t,0,.5)*(1-ss(t,12.6,13.6)),1,q.q);if(t>13)return;const y0=wide()?-.375:-.39;say(o,`${num(km,2)} km from the middle`,o.at(0,y0,.3),0,'#fff');say(o,g<.095?'You would hardly notice':g<1.5?`Your feet are pulled ${num(g,1)} g harder than your head`:`Feet and head pulled apart at ${num(g,2)} g`,o.at(0,y0,.3),21,g<1.5?PALE:RED)}},

  /* ---------- jets ---------- */
  beams:{solo:1,bare:1,elev:.12,still:6,lens:0,note:'A diagram, not to scale. How exactly the gas is caught and thrown is still being worked out.',
    build(){const s={n:1500};s.G=parts(G=>{s.B=dark(G,.05);const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0}},side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`uniform float a,t;varying vec2 q;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(q)/.36,w=.42*pow(r,-1.5)*t;float d=0.;for(int i=0;i<2;i++){float k=fract(t/14.+.5*float(i)),b=atan(q.y,q.x)-.42*pow(r,-1.5)*(k-.5)*14.;d+=(n(vec2(cos(b),sin(b))*3.+r*9.+float(i)*7.)*.6+n(vec2(cos(b),sin(b))*7.+r*26.)*.4)*(1.-abs(2.*k-1.));}
 vec3 c=mix(vec3(1.,.93,.8),vec3(1.,.42,.12),smoothstep(.2,.95,r));gl_FragColor=vec4(c*(.45+1.1*d),a*smoothstep(.17,.24,r)*(1.-smoothstep(.7,1.,r))*(.35+.75*d));}`});s.D=mesh(G,new THREE.PlaneGeometry(.76,.76).rotateX(-Math.PI/2),m);s.m=m;
        s.L=Array.from({length:s.n},()=>[0,0,0,1.6+rnd()*2.6,...hex(['#9fccff','#d8ecff','#b7a0ff'][Math.floor(rnd()*3)]),.25+.5*rnd()]);s.Q=points(G,s.L,.5);s.k=s.L.map(()=>({u:rnd(),a:rnd()*T,r:Math.sqrt(rnd()),s:rnd()<.5?-1:1}));for(const y of[-1,1])glow(G,'#a9c8ff',.3,.5,[0,y*.1,0])});return s},
    draw(o){o=fit(o,.9,.84,.01);const S=get('beams',()=>this.build()),q=turned(o,.3+o.t*.05,.24),P=S.Q.geometry.attributes.position;S.m.uniforms.t.value=o.t;S.k.forEach((k,i)=>{const u=(k.u+o.t*.42)%1,y=.045+u*.44,r=k.r*(.018+.075*Math.sqrt(u)),a=k.a+o.t*2-u*5;P.setXYZ(i,Math.cos(a)*r,y*k.s,Math.sin(a)*r)});P.needsUpdate=true;put(S.G,q.p,q.d,o.a,1,q.q);
      for(const s of[1,-1])for(let j=0;j<4;j++)trace(o.scr,Array.from({length:60},(_,i)=>{const u=i/59,y=.03+u*.44,r=.03+.085*Math.sqrt(u),a=j/4*T+o.t*2-u*7;return q.at(Math.cos(a)*r,y*s,Math.sin(a)*r)}),'#cfe0ff',1.2,o.a*.42);
      say(o,'Jet, close to the speed of light',o.at(wide()?-.37:-.02,wide()?.36:.52,0),0,'#cfe4ff');say(o,wide()?'Magnetic field, wound up by the spin':'Magnetic field',o.at(wide()?.37:.3,.3,0),0,BLUE);say(o,'Hot gas going round',q.at(0,0,0),wide()?92:58,'#ffc08a')}},

  /* ---------- giving off heat and shrinking ---------- */
  fade:{solo:1,bare:1,elev:.1,still:7,LOOP:16,note:'Predicted, never seen. The size follows the calculation, but time is squeezed: almost all of it goes by before the hole looks any smaller.',
    build(){const s={n:260};s.G=parts(G=>{s.B=dark(G,1);s.g=glow(G,'#fff',1,1);s.f=glow(G,'#fff',1,0);s.M=many(G,SPS,lit('#fff'),s.n)});s.P=Array.from({length:s.n},(_,i)=>({d:v3(...fib(s.n,i*97%s.n)),u:rnd()}));s.c=new THREE.Color;return s},
    draw(o){o=fit(o,1,.95,.02);const S=get('fade',()=>this.build()),t=o.t%this.LOOP,u=cl((t-.5)/11.5),m=Math.cbrt(1-u),r=.24*m,hot=1-m,bang=t-12;S.B.scale.setScalar(Math.max(.0005,r));S.B.visible=bang<0;S.c.setRGB(1,.42+.55*cl(hot*1.6),.2+.8*cl(hot*1.5));
      S.g.material.color.copy(S.c);S.f.material.color.set('#eaf2ff');S.g.scale.setScalar(Math.max(.001,bang<0?r*3.2+.12*hot:.001));S.f.scale.setScalar(.05+2.2*ss(bang,0,.5));S.M.material.color.copy(S.c);S.G.userData.m.forEach(k=>{if(k[0]===S.g.material)k[1][0]=.12+.8*hot;if(k[0]===S.f.material)k[1][0]=bang>0?1-ss(bang,.15,1.3):0});
      S.P.forEach((p,i)=>{const v=(p.u+o.t*(.1+.25*hot))%1,e=r+v*.42,k=bang<0?1:0;set(S.M,i,p.d.x*e,p.d.y*e,p.d.z*e,k*(.0018+.0045*hot)*(1-v)*(i/S.n<.15+hot?1:0))});S.M.instanceMatrix.needsUpdate=true;put(S.G,o.p,o.d,o.a*ss(t,0,.4),1,o.q);
      if(bang<0)under(o,u<.45?'Slowly giving off heat':u<.96?'Lighter, so smaller and hotter':'The last moments',u<.45?RED:u<.96?PALE:'#fff',u<.45?'A hole with the Sun’s mass: 10⁶⁷ years to go':u<.96?'As heavy as the Eiffel Tower: about a day to go':'About 230 tonnes: one second to go');else if(bang>1&&bang<3.4)under(o,'Gone',BLUE,'or perhaps something is left. Nobody knows')}}
  }})());
