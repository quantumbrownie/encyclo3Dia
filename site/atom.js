/* The 3D scenes of the Atom page. See ideas.js for what a scene needs. Shapes of electron clouds come from orbitals.js. */
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace,fit,turned,say,under}=IDEA,GOLD='#ffd84a',BLUE='#5fb4ff',CORAL='#ff7d6b',PROTON='#e0503f',NEUTRON='#8fb0c2',own={},get=(k,f)=>own[k]||(own[k]=f());
  const dot=(o,p,r,c,a=1)=>{const q=o.scr(p);if(!q.ok)return;g.save();g.globalAlpha=o.a*a;g.fillStyle=c;g.beginPath();g.arc(q.x,q.y,r,0,T);g.fill();g.restore()};
  /* a tight ball of protons and neutrons, 1 across for the largest. n of them, z protons */
  const nucleus=(G,z,n,k=1)=>{const N=new THREE.Group();if(n<2)ball(N,[0,0,0],.5,mat(PROTON,{roughness:.35}));else D.nucleus(N,{Z:z,A:n});N.scale.setScalar(Math.cbrt(n)*k);G.add(N);return N};
  /* a small wave of light: a curl of line that fades at both ends */
  const packet=(o,x,y,z,c,len=.13,turns=5,amp=.018)=>trace(o.scr,[...Array(61)].map((_,i)=>{const u=i/60-.5;return o.at(x+u*len,y+Math.sin(u*turns*T)*amp*Math.cos(u*Math.PI)**2,z)}),c,2.4,o.a);

  /* ---------- a pencil line, ten million times closer at the end than at the start ---------- */
  const ZOOM={/* seconds at each picture, and seconds to the next */stay:2.6,go:1.7,at:[-2.62,-4.42,-7.42,-8.92],
    paper(){const c=document.createElement('canvas'),n=c.width=c.height=1024,x=c.getContext('2d');x.fillStyle='#e9e4d8';x.fillRect(0,0,n,n);
      for(let i=0;i<5200;i++){const a=rnd()*T,l=20+rnd()*90,px=rnd()*n,py=rnd()*n,k=rnd();x.strokeStyle=k<.5?`rgba(120,108,88,${.05+rnd()*.12})`:`rgba(255,253,246,${.1+rnd()*.25})`;x.lineWidth=1+rnd()*4;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.cos(a)*l*.5+gau()*9,py+Math.sin(a)*l*.5+gau()*9,px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}
      for(let i=0;i<26000;i++){const u=gau()*.13,px=n/2+u*n,py=rnd()*n,r=.6+rnd()**3*5;if(noise(px*.03,py*.03,4)<.36+Math.abs(u)*.9)continue;const k=40+rnd()*40|0;x.fillStyle=`rgba(${k},${k+3},${k+10},${.3+rnd()*.5})`;x.beginPath();x.ellipse(px,py,r,r*(.35+rnd()*.5),rnd()*T,0,T);x.fill()}return new THREE.CanvasTexture(c)}};

  /* ---------- alpha particles going through gold. Real paths for a force that falls with the square of the distance ---------- */
  const FOIL={X:[-.13,0,.13],step:.13,R:.064,K:.0006,V:.42};

  /* ---------- the periodic table: where each element goes ---------- */
  const seat=Z=>{for(const[a,b,row]of[[1,2,0],[3,10,1],[11,18,2],[19,36,3],[37,54,4],[55,86,5],[87,118,6]]){if(Z>b)continue;const n=Z-a,w=b-a+1;if(w===2)return[n?17:0,row];if(w===8)return[n<2?n:n+10,row];if(w===18)return[n,row];if(n<2)return[n,row];if(n<16)return[n+1,row+2.4];return[n-14,row]}};

  /* ---------- light from hydrogen: which step it falls from, the wavelength in nanometres and its colour ---------- */
  const FALLS=[[3,656,'#ff4438'],[4,486,'#38d2ff'],[5,434,'#5f6bff'],[6,410,'#9a58ff']];

  return{
  /* ---------- opening view: a krypton atom, cut open ---------- */
  whole:{solo:1,wide:4.4e-10,still:1,note:'A krypton atom, worked out from its 36 electrons and shown at its real size. Rings are electron shells, brighter where more of the electrons are. The colours stand for kinds of orbital, not real colours. The nucleus is far too small to see.',
    draw(o){const Z=36;if(!ELS.length)return;const S=get('whole',()=>{const s={};s.G=parts(G=>{s.q=ORB.shells(G,ELS[Z-1][4],4.4e-10)});return s}),q=turned(o,.55*Math.sin(o.t*.22),.08);ORB.near(S.q,o.d);if(S.w===undefined)S.w=.35;ORB.slice(S.q,S.w,false);put(S.G,o.p,o.d,o.a,1,q.q);
      }},

  /* ---------- how small they are ---------- */
  pencil:{solo:1,bare:1,still:14,note:'The paper and the flake are drawn, not photographed. The spacing of the carbon atoms is real: 0.142 nanometres between neighbours, and 0.335 between sheets.',
    build(){const s={};s.L=[
      /* the width of each picture in metres, and how it is turned */
      [2.4e-3,.5,parts(G=>{mesh(G,new THREE.PlaneGeometry(14,7),lit('#e4dfd3'),[0,0,-.01]);mesh(G,new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({map:ZOOM.paper()}))})],
      [3.2e-5,.95,parts(G=>{const m=['#5d6370','#6c7380','#4a505c','#7b8290'].map(c=>mat(c,{roughness:.36,metalness:.35}));for(let i=0;i<26;i++){const n=5+(rnd()*4|0),h=new THREE.Shape(),r=.2+rnd()*.34,a0=rnd()*T;for(let j=0;j<n;j++){const a=a0+j/n*T,k=r*(.75+.35*rnd());h[j?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k*.8)}h.closePath();const q=mesh(G,new THREE.ExtrudeGeometry(h,{depth:.012+rnd()*.02,bevelEnabled:true,bevelSize:.006,bevelThickness:.004,bevelSegments:1}),m[i%4],[gau()*.16,gau()*.13,i*.013-.22]);q.rotation.set(gau()*.13,gau()*.13,0)}})],
      [3.4e-8,1.05,parts(G=>{const m=['#55607a','#8794ad'].map(c=>mat(c,{roughness:.42,metalness:.15}));/* sheets 0.335 nm apart, torn into steps */for(let i=0;i<44;i++){const h=new THREE.Shape(),r=.52-.0085*i-.03*(i/7|0);for(let j=0;j<11;j++){const a=j/11*T,k=r*(.86+.24*noise(Math.cos(a)*1.6+(i/7|0)*.5,Math.sin(a)*1.6,i*.03));h[j?'lineTo':'moveTo'](Math.cos(a)*k*1.1,Math.sin(a)*k*.85)}h.closePath();mesh(G,new THREE.ExtrudeGeometry(h,{depth:.0045,bevelEnabled:false}),m[i%2],[0,0,(i-20)*.00985])}})],
      [1.5e-9,.62,parts(G=>{const b=.142/1.5,P=[],B=[],n=9;for(let l=0;l<3;l++){const z=-l*.335/1.5,ox=l%2?b:0;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=(i+j)*1.5*b+ox,y=(i-j)*Math.sqrt(3)/2*b;if(Math.hypot(x,y)>.92)continue;P.push([x,y,z]);const c=[x+b,y,z];if(Math.hypot(c[0],c[1])<.92)P.push(c);B.push([[x,y,z],c],[[x,y,z],[x-b/2,y+b*.866,z]],[[x,y,z],[x-b/2,y-b*.866,z]])}}
        const q=many(G,new THREE.SphereGeometry(1,22,16),mat('#8a97ab',{roughness:.3,metalness:.1}),P.length);P.forEach((p,i)=>set(q,i,...p,.031));const m=mat('#4d5a6e',{roughness:.5}),r=new THREE.InstancedMesh(CYL,m,B.length),X=new THREE.Matrix4();r.frustumCulled=false;B.forEach(([a,c],i)=>{const A=v3(...a),C=v3(...c);r.setMatrixAt(i,X.compose(A.clone().add(C).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(UP,C.clone().sub(A).normalize()),v3(.009,A.distanceTo(C),.009)))});G.add(r)})]];return s},
    draw(o){o=fit(o,1,1.35);const S=get('pencil',()=>this.build()),{stay,go,at}=ZOOM,all=4*stay+3*go+1.4,u=o.t%all,n=Math.min(3,Math.floor(u/(stay+go))),part=u-n*(stay+go),x=n<3?at[n]+(at[n+1]-at[n])*ss(part,stay,stay+go)-.06*part/stay:at[3]-.03*(part-stay),w=10**x,f=o.a*Math.min(ss(u,0,.6),1-ss(u,all-.6,all));
      S.L.forEach(([size,tip,G],i)=>{const k=size/w,l=Math.log10(k),a=(i?ss(-l,1.1,.6):1)*(i<3?1-ss(l,.8,1.35):1);if(a<.01||k>30||k<.02)return;put(G,o.p,o.d*k,f*a,1,turned(o,.1*Math.sin(o.t*.2),-tip).q)});
      const say1=x>-3.6?'A pencil line on paper':x>-5.6?'Flakes of graphite':x>-7.9?'A flake is a stack of sheets':'Each sheet is a net of carbon atoms',big=w>=1e-3?(w*1e3).toFixed(1)+' mm':w>=1e-6?(w*1e6).toPrecision(2)*1+' micrometres':(w*1e9).toPrecision(2)*1+' nanometres';under(o,say1,'#ffe48a','This view is '+big+' across')}},

  /* ---------- the gold leaf experiment ---------- */
  gold:{solo:1,bare:1,still:13,note:'The paths follow the real law of force between charges. The nuclei are drawn hundreds of times too big, so far more particles are knocked aside here than in life. Real gold leaf is also many hundreds of atoms thick.',
    build(){const s={A:[],P:[],n:0,back:0};s.G=parts(G=>{const{X,step,R}=FOIL,shell=mat('#ffcf5a',{transparent:true,opacity:.13,depthWrite:false,roughness:.3}),core=lit('#fff1b8');X.forEach((x,i)=>{for(let y=-2;y<=2;y++)for(let z=-1;z<=1;z++){const p=[x,(y+(i%2?.5:0))*step,(z+(i%2?.5:0))*step];if(p[1]>.27)continue;s.A.push(p);ball(G,p,R,shell);ball(G,p,.0065,core,SPS)}});for(const p of s.A)glow(G,'#ffd98a',.045,.8,p)});return s},
    fire(S){const y=(rnd()-.5)*.5,z=(rnd()-.5)*.3;S.P.push({p:[-.62,y,z],v:[FOIL.V,0,0],T:[],w:0,k:0})},
    move(S,dt){for(const q of S.P){for(let n=0;n<10;n++){const h=dt/10;let ax=0,ay=0,az=0;for(const a of S.A){const x=q.p[0]-a[0],y=q.p[1]-a[1],z=q.p[2]-a[2],r2=x*x+y*y+z*z;if(r2>FOIL.R**2)continue;const r=Math.sqrt(r2)+1e-4,f=FOIL.K/r2/r*(1-r/FOIL.R);ax+=f*x;ay+=f*y;az+=f*z}q.v[0]+=ax*h;q.v[1]+=ay*h;q.v[2]+=az*h;for(let i=0;i<3;i++)q.p[i]+=q.v[i]*h}
        q.w+=dt;if(q.w>.03){q.w=0;q.T.push([...q.p]);if(q.T.length>34)q.T.shift()}const a=Math.acos(cl(q.v[0]/Math.hypot(...q.v),-1,1));q.k=a>Math.PI/2?2:a>.12?1:0}
      S.P=S.P.filter(q=>{const out=Math.abs(q.p[0])>.64||Math.abs(q.p[1])>.5||Math.abs(q.p[2])>.5;if(out){S.n++;if(q.k===2)S.back++}return!out})},
    draw(o){o=fit(o,.95,1.2);const S=get('gold',()=>this.build());if(S.last===undefined||calm&&!S.n){S.last=0;for(let i=0;i<(calm?900:0);i++){if(i%6===0)this.fire(S);this.move(S,.016)}}const dt=Math.min(.04,o.dt||0);if(dt){S.last+=dt;while(S.last>.085){S.last-=.085;this.fire(S)}this.move(S,dt)}
      const q=turned(o,-.42+.1*Math.sin(o.t*.2),.14);put(S.G,o.p,o.d,o.a,1,q.q);for(const k of S.P){const P=[...k.T,k.p].map(p=>q.at(...p)),c=['#d6ecff',GOLD,CORAL][k.k];trace(o.scr,P,c,k.k?2.2:1.3,o.a*(k.k?.95:.5));dot(o,P[P.length-1],k.k?3.4:2.4,c)}
      say(o,'Gold atoms',q.at(0,.36,0),0,'#ffe48a');say(o,'Fast particles',q.at(-.5,.3,0),0,'#d6ecff');if(S.n>20)say(o,`${S.n-S.back} went through, ${S.back} bounced back`,o.at(.08,o.low,0),0,'#ffb3a8')}},

  /* ---------- an atom as big as the Eiffel Tower ---------- */
  marble:{wide:1050,still:2,note:'For a hydrogen atom, taking its edge as Bohr’s radius, 0.053 nanometres. The proton is 0.0017 millionths of a nanometre across, here grown to 1 centimetre. The dots thin out with distance, as the real cloud does.',
    build(){return parts(G=>{const L=[];for(let i=0;i<5200;i++){let r=0;for(let k=0;k<3;k++)r-=Math.log(1-rnd()*.9999);r=r/2*.3;const q=fib(4999,rnd()*4999|0);if(r>1.1||q[1]<.004)continue;L.push([q[0]*r,q[1]*r,q[2]*r,1.7,.55,.95,.9,.4])}points(G,L,2);rim(G,'#8ff5e4',.3,2.4,.8,.05);glow(G,'#fff2c0',.05,.9,[0,.004,0])})},
    draw(o){const S=get('marble',()=>this.build()),k=1050/o.e.size;put(S,o.p,o.d*k,o.a*ss(o.t,0,1.2),0,o.q);
      /* the edge on the ground */trace(o.scr,[...Array(97)].map((_,i)=>o.at(Math.cos(i/96*T)*.3*k,.001,Math.sin(i/96*T)*.3*k)),'#8ff5e4',1.6,o.a*.8);say(o,'Nucleus: a 1 cm marble',o.at(0,0,0),20,'#fff1c2',2e6);say(o,'The rest of the atom, 620 m across',o.at(0,.36*k,0),0,'#b5fff2',2e6)}},

  /* ---------- nuclei, from the lightest to one of the heaviest ---------- */
  nuclei:{solo:1,bare:1,still:5.4,note:'Sizes are right beside each other. Real protons and neutrons are fuzzy, always moving, and have no colour.',
    L:[['Hydrogen',1,1],['Helium',2,4],['Carbon',6,12],['Oxygen',8,16],['Iron',26,56],['Gold',79,197],['Uranium',92,238]],
    draw(o){o=fit(o,.95,1.05,.03);const c=2.7,n=this.L.length,i=Math.floor(o.t/c)%n,u=o.t%c,[name,z,a]=this.L[i],S=get('nuclei'+i,()=>parts(G=>nucleus(G,z,a,.8/Math.cbrt(238)))),k=1+.05*Math.exp(-u*5)*Math.sin(u*22);put(S,o.p,o.d*k*(.6+.4*ss(u,0,.3)),o.a*Math.min(ss(u,0,.25),1-ss(u,c-.2,c)),1,turned(o,o.t*.35,.2).q);
      under(o,`${name}: ${z} proton${z>1?'s':''}`,'#ffa598',a-z?`${a-z} neutrons`:'no neutrons','#c3dcea')}},

  /* ---------- hydrogen's orbitals ---------- */
  orbitals:{solo:1,bare:1,still:8.4,note:'Exact shapes for hydrogen. Each surface holds 90% of the electron, and gold and blue mark opposite signs of its wave. They are drawn at one size here, though the higher ones are really larger.',
    L:[[1,'s',0,'1s, the lowest: a ball'],[2,'p',0,'2p: two lobes'],[3,'d',4,'3d: four lobes'],[3,'d',0,'3d again: two lobes and a ring'],[4,'f',3,'4f: eight lobes'],[4,'f',5,'4f again: six lobes'],[3,'p',1,'3p, cut open: lobes inside lobes']],
    draw(o){o=fit(o,.92,1.02,.03);const c=3.4,n=this.L.length,i=Math.floor(o.t/c)%n,u=o.t%c,[N,l,m,t]=this.L[i],S=get('orb'+i,()=>{const s={};s.G=parts(G=>{s.q=ORB.shape(G,ORB.exact(N,'spdf'.indexOf(l),1),l,m);s.k=.44/s.q.B;s.q.scale.setScalar(s.k)});return s}),open=i===n-1,y=open?-S.q.face-.45+.25*Math.sin(u):.5+o.t*.45;
      ORB.near(S.q,o.d*S.k);ORB.slice(S.q,open?S.q.face:null,true);put(S.G,o.p,o.d*(.8+.2*ss(u,0,.35)),o.a*Math.min(ss(u,0,.3),1-ss(u,c-.25,c)),1,turned(o,y,.28).q);say(o,t,o.at(0,o.low,0),4,'#ffe48a')}},

  /* ---------- the table as a landscape: the height of each block is the size of the atom ---------- */
  radii:{solo:1,bare:1,still:6,note:'Heights show how far out the outermost electrons reach, worked out for single atoms from the same data as the element pages. The two rows in front belong in the gap above them.',
    build(){const s={},u=.052;s.G=parts(G=>{s.M=many(G,new THREE.BoxGeometry(1,1,1),mat('#fff',{roughness:.45}),118);s.L=ELS.map((q,i)=>{const[c,r]=seat(q[0]),R=Math.max(...q[4].map(k=>k[2][66])),out=[...q[4]].sort((a,b)=>b[2][66]-a[2][66])[0];const l=q[0]===2?'s':c<2?'s':r>7?'f':c<12?'d':'p';s.M.setColorAt(i,new THREE.Color(SUBC[l]));return{x:(c-8.5)*u,z:(r-4.4)*u,h:R*.05,s:q[1],Z:q[0]}})});return s},
    draw(o){if(!ELS.length)return;o=fit(o,1,1.45,.03);const S=get('radii',()=>this.build()),M=new THREE.Matrix4(),q=turned(o,-.12+.16*Math.sin(o.t*.25),.95),I=new THREE.Quaternion();S.L.forEach((k,i)=>{const f=ss(o.t,.3+i*.03,1.1+i*.03),h=.004+k.h*f;S.M.setMatrixAt(i,M.compose(v3(k.x,h/2-.08,k.z),I,v3(.046,h,.046)))});S.M.instanceMatrix.needsUpdate=true;put(S.G,o.p,o.d,o.a,1,q.q);
      if(o.t>4.6||calm)for(const[s,n]of[['H','Hydrogen'],['Li','Lithium'],['Na','Sodium'],['K','Potassium'],['Cs','Caesium'],['He','Helium'],['Ne','Neon'],['Ar','Argon'],['Fe','Iron'],['Au','Gold'],['U','Uranium']]){const k=S.L.find(k=>k.s===s);say(o,W-LX>520?n:s,q.at(k.x,k.h-.08,k.z),-13,'#fff',9e5-k.Z)}}},

  /* ---------- an electron falls, and light comes out ---------- */
  jumps:{solo:1,bare:1,still:10.6,note:'The steps are hydrogen’s real energy levels, to scale. The electron is drawn as a ball only to show which level it is on. The four lines are the ones people can see; other falls give ultraviolet or infrared.',
    y:n=>-.38+.78*(1-1/n/n)/(1-1/36),
    build(){const s={};s.G=parts(G=>{const m=mat('#7fb7e8',{transparent:true,opacity:.34,depthWrite:false,roughness:.2}),e=mat('#bfe0ff',{roughness:.3});for(let n=1;n<=6;n++){const y=this.y(n);mesh(G,new THREE.CylinderGeometry(.17,.17,.007,64),m,[-.27,y,0]);const t=mesh(G,new THREE.TorusGeometry(.17,.0022,8,72).rotateX(Math.PI/2),e,[-.27,y,0]);t.renderOrder=1}s.E=ball(G,[0,0,0],.022,mat(BLUE,{roughness:.25,emissive:'#2a78d0',emissiveIntensity:.5}));s.g=glow(G,'#8fd0ff',.13,.7);mesh(G,new THREE.BoxGeometry(.012,.62,.3),mat('#0c1220',{roughness:.7}),[.44,.05,0]);s.S=FALLS.map(([,w,c])=>mesh(G,new THREE.BoxGeometry(.004,.5,.012),lit(c,{transparent:true}),[.432,.05,.12-(w-400)/270*.25]))});return s},
    draw(o){o=fit(o,.98,1.05,-.01);const S=get('jumps',()=>this.build()),c=3.1,i=Math.floor(o.t/c)%4,u=o.t%c,[n,w,col]=FALLS[i],f=ss(u,.9,1.15),y=this.y(n)+(this.y(2)-this.y(n))*f,up=ss(u,0,.5),y0=u<.6?this.y(2)+(this.y(n)-this.y(2))*up:y,q=turned(o,.55,.12),a=o.t*2.2;S.E.position.set(-.27+Math.cos(a)*.1,y0+.022,Math.sin(a)*.1);S.g.position.copy(S.E.position);
      S.S.forEach((l,k)=>{const done=o.t>c*4||k<i||k===i&&u>2.35;l.visible=done;l.scale.set(1,1,k===i&&u>2.35?1+2*Math.exp(-(u-2.35)*4):1)});put(S.G,o.p,o.d,o.a,1,q.q);
      const v=cl((u-1.1)/1.25);if(v>0&&v<1)packet({...q},-.1+.5*v,.05+(this.y(2)+.03-.05)*(1-v),(.12-(w-400)/270*.25)*v,col,.15,w>600?4:w>450?5.4:6.2,.022);
      for(const k of[1,2,3])say(o,k===1?'Lowest level':`Level ${k}`,q.at(-.47,this.y(k),0),0,'#cfe6ff',8e5);say(o,u>1?`Falls from ${n} to 2: ${w} nm`:'Takes in energy, and rises',q.at(.24,-.3,0),0,u>1?col==='#5f6bff'?'#a9b1ff':col==='#9a58ff'?'#cfa9ff':col:'#fff');say(o,'Hydrogen’s own colours',q.at(.44,.41,0),0,'#fff')}},

  /* ---------- two hydrogen atoms become a molecule. Lengths in nanometres / 0.55 ---------- */
  bond:{solo:1,bare:1,still:6,note:'The surface is where the electrons’ combined cloud is equally dense, from a simple sum of the two atoms’ waves. The red dots mark the protons, thousands of times too big.',
    build(){const s={};s.G=parts(G=>{s.q=ORB.wave(G,'uniform float h,lev;float psi(vec3 p){float a=exp(-length(p-vec3(h,0.,0.))*10.4),b=exp(-length(p+vec3(h,0.,0.))*10.4);return (a+b)*(a+b)*lev;}',{h:{value:.3},lev:{value:1}},.62,'#4fe0cc');s.q.U.op.value=.5;const m=lit('#ff6a58');s.P=[0,1].map(()=>ball(G,[0,0,0],.011,m,SPS));s.g=[0,1].map(()=>glow(G,'#ff9a80',.07,.9))});return s},
    draw(o){o=fit(o,.98,1.3);const S=get('bond',()=>this.build()),c=9,u=o.t%c,r0=.0673,/* half of 0.074 nm */f=ss(u,.6,3.6)**1.6,h=.33+(r0-.33)*f+(u>3.5?.011*Math.exp(-(u-3.5)*.7)*Math.sin((u-3.5)*9):0),a=.0529/.55,R=2*h/a,over=Math.exp(-R)*(1+R+R*R/3);S.q.U.h.value=h;/* two electrons in all, however far apart */S.q.U.lev.value=24/(1+over);for(const i of[0,1]){S.P[i].position.set(i?h:-h,0,0);S.g[i].position.copy(S.P[i].position)}ORB.near(S.q,o.d);
      put(S.G,o.p,o.d,o.a*Math.min(ss(u,0,.5),1-ss(u,c-.5,c)),1,turned(o,.35*Math.sin(o.t*.3),.15).q);say(o,u<2.4?'Two hydrogen atoms':u<3.6?'Their clouds start to overlap':'One hydrogen molecule: 0.074 nm between protons',o.at(0,o.low,0),0,'#b5fff2')}},

  /* ---------- carbon-14 atoms change into nitrogen, each at its own moment ---------- */
  decay:{solo:1,bare:1,still:8.05,note:'Each atom here has its own random moment, and the count is what really came up. The clock runs thousands of years a second.',
    N:[20,10,2],HALF:4,
    build(){const s={},[a,b,c]=this.N,n=a*b*c;s.G=parts(G=>{s.M=many(G,new THREE.SphereGeometry(1,18,12),mat('#fff',{roughness:.35}),n);s.A=[...Array(n)].map((_,i)=>({x:(i%a-(a-1)/2)*.046,y:((i/a|0)%b-(b-1)/2)*.046,z:((i/a/b|0)-.5)*.06,t:-Math.log(1-HN(i,3,7)*.9999)/Math.LN2*4}));s.g=[...Array(14)].map(()=>glow(G,'#cfe6ff',.1,1));s.M.setColorAt(0,new THREE.Color('#fff'))});return s},
    draw(o){o=fit(o,.98,1.22,.04);const S=get('decay',()=>this.build()),run=this.HALF*5,u=Math.min(run,o.t%(run+2)),q=turned(o,-.35+.15*Math.sin(o.t*.2),.16),C=new THREE.Color(),A=new THREE.Color('#ffc94a'),B=new THREE.Color('#3f6fb8');let left=0,k=0;S.g.forEach(z=>z.visible=false);
      S.A.forEach((p,i)=>{const d=u-p.t;if(d<0)left++;else if(d<.5&&k<S.g.length){const z=S.g[k++];z.visible=true;z.position.set(p.x,p.y,p.z);z.scale.setScalar(.12*(1-d/.5)+.001)}set(S.M,i,p.x,p.y,p.z,.0185);S.M.setColorAt(i,C.copy(d<0?A:B))});S.M.instanceMatrix.needsUpdate=S.M.instanceColor.needsUpdate=true;put(S.G,o.p,o.d,o.a,1,q.q);
      /* the electron each one throws out */S.A.forEach(p=>{const d=u-p.t;if(d<0||d>.7)return;const a=p.t*37%T,e=[p.x+Math.cos(a)*d*.8,p.y+Math.sin(a)*d*.8,p.z+d*.4];trace(o.scr,[q.at(p.x+Math.cos(a)*Math.max(0,d-.12)*.8,p.y+Math.sin(a)*Math.max(0,d-.12)*.8,p.z+Math.max(0,d-.12)*.4),q.at(...e)],'#bfe2ff',1.8,o.a*(1-d/.7))});
      say(o,`After ${Math.round(u/this.HALF*5730/10)*10} years`.replace(/(\d)(\d{3}) /,'$1,$2 '),o.at(0,.33,0),0,'#fff');under(o,`Carbon-14 left: ${left} of ${S.A.length}`,'#ffe08a','The rest are nitrogen','#a9c8f5')}},

  /* ---------- a chain reaction in uranium ---------- */
  chain:{solo:1,bare:1,still:6.3,note:'Simplified: each nucleus here gives three neutrons, one of which is lost. In life it is two or three, the pieces vary, and it is all over in millionths of a second.',
    build(){const s={N:[]};for(let k=0;k<4;k++){const n=2**k;for(let i=0;i<n;i++)s.N.push({k,i,p:[-.42+k*.235+(k===3?(i%2)*.11:0),(i-(n-1)/2)*[0,.4,.2,.097][k],k===3?((i%2)-.5)*.2:k===2?((i%2)-.5)*.1:0]})}
      s.G=parts(G=>{const geo=parts(q=>nucleus(q,20,44,.056/Math.cbrt(44)));for(const n of s.N){n.h=[-1,1].map(d=>{const c=geo.children[0].clone();c.rotation.set(rnd()*6,rnd()*6,rnd()*6);G.add(c);return c});n.g=glow(G,'#ffd9a0',.3,1,n.p)}});return s},
    draw(o){o=fit(o,.98,1.12,.03);const S=get('chain',()=>this.build()),c=9.5,u=o.t%c,q=turned(o,-.3+.12*Math.sin(o.t*.25),.12),hit=k=>1.1+k*1.45,f=o.a*Math.min(ss(u,0,.4),1-ss(u,c-.5,c)),lines=[];let split=0;
      for(const n of S.N){const d=u-hit(n.k),w=d<0?0:ss(d,0,.35)*.35+Math.max(0,d-.25)*.55,a=HN(n.k,n.i,1)*2-1+Math.PI/2,w1=.018+(d>-.02?.012*ss(d,0,.25):0)+Math.min(n.k===3?.03:.06,w*.1);if(d>0)split++;n.h.forEach((c,j)=>{const s=j?1:-1;c.position.set(n.p[0]+Math.cos(a)*s*w1,n.p[1]+Math.sin(a)*s*w1,n.p[2]);c.visible=true});n.g.visible=d>0&&d<1;n.g.scale.setScalar(.36*Math.exp(-Math.max(0,d)*4)+.001);
        const fly=(A,B,t0,t1,lost)=>{const v=(u-t0)/(t1-t0);if(v<0||v>(lost?2.2:1))return;const at=v=>q.at(...A.map((x,i)=>x+(B[i]-x)*v));lines.push([at(Math.max(0,v-.18)),at(v),lost?Math.max(0,1-v/2.2):1])};
        if(!n.k)fly([-.6,0,0],n.p,.2,hit(0));if(n.k<3){const j=S.N.filter(m=>m.k===n.k+1&&(m.i>>1)===n.i);for(const m of j)fly(n.p,m.p,hit(n.k)+.15,hit(n.k+1))}fly(n.p,[n.p[0]+.25,n.p[1]+(n.i%2?-.5:.5)*(n.k===3?.4:1),n.p[2]+.5],hit(n.k)+.15,hit(n.k)+1.6,1);if(n.k===3)fly(n.p,[n.p[0]+.4,n.p[1]*1.3,n.p[2]-.2],hit(3)+.15,hit(3)+1.4,1)}
      put(S.G,o.p,o.d,f,1,q.q);for(const[a,b,k]of lines){trace(o.scr,[a,b],'#dff1ff',2,f*k*.8);dot(o,b,3.6,'#fff',k*f/Math.max(.01,o.a))}
      say(o,u<1.1?'A neutron heads for a uranium nucleus':`${split} nucle${split===1?'us':'i'} split`,o.at(0,o.low,0),0,'#ffe48a')}},

  /* ---------- 48 iron atoms on copper, and the electrons' waves inside the ring. Lengths in units of 17.6 nm ---------- */
  corral:{solo:1,bare:1,still:5,note:'Redrawn from the published numbers: 48 atoms in a ring 14.3 nanometres across. The waves are the ones expected for electrons on copper. Heights are exaggerated, and the colours are added.',
    R:.405,
    build(){const s={};s.G=parts(G=>{s.m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},on:{value:1}},transparent:true,side:THREE.DoubleSide,extensions:{derivatives:true},vertexShader:`uniform float t,on;varying vec3 p,E;varying vec2 q;
float J(float x){x=abs(x);if(x<3.){float y=x*x/9.;return 1.+y*(-2.2499997+y*(1.2656208+y*(-.3163866+y*(.0444479-y*.0039444))));}return sqrt(.63662/x)*cos(x-.785398-.125/x);}
/* the ring holds a wave with five rings of its own: its fifth zero is at the iron atoms */
float H(vec2 v){float r=length(v)/${'.405'},w=J(r*14.931);float z=on*.085*w*w*(1.-smoothstep(.93,1.,r));if(r>1.)z+=on*.0035*cos((r-1.)*29.8)*exp(-(r-1.)*3.)*smoothstep(1.,1.08,r);return z;}
void main(){q=position.xz;p=vec3(position.x,H(q),position.z);E=(modelViewMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader:`uniform float a;varying vec3 p,E;varying vec2 q;void main(){vec3 n=normalize(cross(dFdx(E),dFdy(E)));if(n.z<0.)n=-n;vec3 L=normalize(vec3(-.6,.7,.45)),v=normalize(-E);float d=max(dot(n,L),0.),s=pow(max(dot(n,normalize(L+v)),0.),36.),r=length(q);vec3 c=mix(vec3(.32,.12,.07),vec3(1.,.62,.34),clamp(p.y*17.+.28,0.,1.));gl_FragColor=vec4(c*(.3+.95*d)+s*.35,a*(1.-smoothstep(.47,.56,r)));}`});const q=mesh(G,new THREE.PlaneGeometry(1.14,1.14,260,260).rotateX(-Math.PI/2),s.m);q.frustumCulled=false;
        const geo=new THREE.SphereGeometry(1,18,14);s.A=many(G,geo,mat('#9fd0ff',{roughness:.25}),48);s.T=new THREE.Group();const m=mat('#d5dbe6',{metalness:.5,roughness:.3});mesh(s.T,new THREE.ConeGeometry(.075,.34,40).rotateX(Math.PI),m,[0,.2,0]);ball(s.T,[0,.032,0],.0085,m,SPS);G.add(s.T);s.g=glow(G,'#cfeaff',.09,.7)});return s},
    draw(o){o=fit(o,.98,1.18,.03);const S=get('corral',()=>this.build()),R=this.R,q=turned(o,o.t*.06,.5),k=calm?48:Math.min(48,Math.max(0,(o.t-.6)/.16)),n=Math.floor(k),f=k-n,done=n>=48;
      for(let i=0;i<48;i++){const a=i/48*T,r=i<n?R:i===n?R+.11*(1-f):R,h=i<n||done?.012:i===n?.012:-1;set(S.A,i,Math.sin(a)*r,h,Math.cos(a)*r,i<=n?.0145:1e-4)}S.A.instanceMatrix.needsUpdate=true;const a=Math.min(n,47)/48*T,r=R+.11*(1-f),up=done?Math.min(.5,(o.t-8.3)*.25):0;S.T.visible=!done||up<.5&&!calm;S.T.position.set(Math.sin(a)*r,.01+Math.max(0,up),Math.cos(a)*r);S.g.position.set(Math.sin(a)*r,.02,Math.cos(a)*r);S.g.visible=!done;S.m.uniforms.on.value=calm?1:.12*ss(k,20,47)+.88*ss(o.t,8.1,9.4);
      put(S.G,o.p,o.d,o.a,1,q.q);say(o,done?'48 iron atoms, and electron waves inside the ring':`Placing iron atoms: ${n}`,o.at(0,o.low,0),W-LX>520?14:8,'#cfe6ff')}}};
})());
