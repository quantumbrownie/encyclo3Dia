/* The 3D scenes on the page about water. Each works like the ones in ideas.js: built 1 unit across with y up, and set down at the size its section asks for.
   liquid and ice are real simulations, made by tools/data/water/molecules.py; the format of their files is described there. */
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace}=IDEA,own={},M4=new THREE.Matrix4(),Q1=new THREE.Quaternion(),ONE=new THREE.Quaternion();
  const RED='#e5484d',WHITE='#eef2f8',BOND='#8fd0ff',GOLD='#ffd84a';
  /* clear water: see-through in the middle, bright round the edge, with one highlight */
  const wet=(c='#4aa8ec',o=.5)=>new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:new THREE.Color(c)}},transparent:true,side:THREE.DoubleSide,depthWrite:false,
    vertexShader:'varying vec3 n,p;void main(){vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
    fragmentShader:`uniform float a;uniform vec3 c;varying vec3 n,p;void main(){vec3 N=normalize(n),V=normalize(-p);if(dot(N,V)<0.)N=-N;float f=pow(1.-dot(N,V),2.2),s=pow(max(0.,dot(N,normalize(V+normalize(vec3(-.5,.8,.6))))),70.);
 gl_FragColor=vec4(c*(.55+.35*max(0.,N.y))+vec3(.55,.75,.9)*f*.75+s,a*clamp(${o.toFixed(2)}+f*.5+s,0.,1.));}`});
  /* soft dots that move: P is [x, y, z, brightness] for each */
  const dots=(G,n,px,c)=>{const o=points(G,Array(n).fill([0,0,0,px,...hex(c),0]));return P=>{const p=o.geometry.attributes.position,q=o.geometry.attributes.c;P.forEach((v,i)=>{p.setXYZ(i,v[0],v[1],v[2]);q.setW(i,v[3])});p.needsUpdate=q.needsUpdate=true}};

  /* ---------- molecules from the simulation ---------- */
  const FILES={},file=f=>{if(FILES[f])return FILES[f].N?FILES[f]:null;FILES[f]={};PIC.hold(fetch(`data/water/${f}.bin`).then(r=>r.ok?r.arrayBuffer():Promise.reject())).then(b=>{const h=new Float32Array(b,0,7),N=h[0],F=h[1],O=new Float32Array(N*F*3),H=new Float32Array(N*F*6),D=new DataView(b,28);
      for(let i=0;i<N*F;i++){for(let k=0;k<3;k++)O[i*3+k]=D.getInt16(i*12+k*2,true)/32767*h[3];for(let k=0;k<6;k++)H[i*6+k]=D.getInt8(i*12+6+k)/127}FILES[f]={N,F,O,H,box:[h[4],h[5],h[6]]};dirty=true}).catch(()=>{delete FILES[f]});return null};
  /* a box of molecules, drawn from one of the files. at(t) puts them where they are at picture t, counting on past the end and back again, so that nothing jumps */
  const box=(G,f,big)=>{const{N,F,O,H,box:B}=f,A=new THREE.Group();G.add(A);const o=many(A,new THREE.SphereGeometry(1,16,12),mat(big?'#fff':RED,{roughness:.35}),N),h=many(A,SPS,mat(WHITE,{roughness:.35}),N*2),b=many(A,new THREE.CylinderGeometry(1,1,1,6,1),lit(BOND,{transparent:true,opacity:.5}),N*2);
    const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...B)),new THREE.LineBasicMaterial({color:'#8fc6ff',transparent:true,opacity:.3}));A.add(edge);const P=new Float32Array(N*3),U=new Float32Array(N*6),v=v3(),w=v3(),d=v3(),s=v3(),c=new THREE.Color();
    return{A,P,B,held:0,at(t,one){const L=2*(F-1);t=((t%L)+L)%L;if(t>F-1)t=L-t;const i0=Math.min(F-2,t|0),u=t-i0,mix=(a,n,out)=>{for(let j=0;j<N*n;j++)out[j]=a[(i0*N)*n+j]*(1-u)+a[(i0+1)*N*n+j]*u};mix(O,3,P);mix(H,6,U);let k=0;this.held=0;
        for(let i=0;i<N;i++){set(o,i,P[i*3],P[i*3+1],P[i*3+2],big?.066:.055);for(let j=0;j<2;j++){const q=i*6+j*3;set(h,i*2+j,P[i*3]+U[q]*.0957,P[i*3+1]+U[q+1]*.0957,P[i*3+2]+U[q+2]*.0957,big?.042:.035)}
          if(big)o.setColorAt(i,c.set(i===one?'#ffc81f':RED))}
        /* a hydrogen bond: two oxygens within 0.35 nm, with one's hydrogen pointing at the other to within 30 degrees */
        for(let i=0;i<N;i++)for(let m=0;m<N;m++){if(i===m)continue;const x=P[m*3]-P[i*3],y=P[m*3+1]-P[i*3+1],z=P[m*3+2]-P[i*3+2],r2=x*x+y*y+z*z;if(r2>.1225)continue;const r=Math.sqrt(r2);for(let j=0;j<2;j++){const q=i*6+j*3,cs=(x*U[q]+y*U[q+1]+z*U[q+2])/r;if(cs<.866||k>=N*2)continue;
            v.set(P[i*3]+U[q]*.0957,P[i*3+1]+U[q+1]*.0957,P[i*3+2]+U[q+2]*.0957);w.set(P[m*3],P[m*3+1],P[m*3+2]);d.copy(w).sub(v);const l=d.length(),mine=i===one||m===one;if(mine)this.held++;Q1.setFromUnitVectors(UP,d.divideScalar(l));const R=(mine?.011:.006)*ss(.1225-r2,0,.02)*ss(cs,.866,.9)+.001;b.setMatrixAt(k,M4.compose(v.addScaledVector(d,l/2),Q1,s.set(R,l,R)));if(one!=null)b.setColorAt(k,c.set(mine?GOLD:'#fff'));k++}}
        b.count=k;for(const q of[o,h,b]){q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true}}}};

  /* ---------- how a falling drop is squashed: Chuang and Beard, 1990. For each width in mm, how far the outline is from a ball, as waves round it from the bottom up ---------- */
  const DROP={3:[-282,-230,-779,-175,21,46,11,-6,-7,0,3],5:[-644,-416,-1629,-246,176,131,2,-44,-18,9,8]};
  const outline=(d,th)=>1+(DROP[d]||[]).reduce((s,c,n)=>s+c*1e-4*Math.cos(n*th),0);

  /* ---------- an iceberg. The water line is worked out from its volume, so that a tenth of it is above ---------- */
  const berg=()=>{const g0=new THREE.IcosahedronGeometry(1,5),p=g0.attributes.position,peak=[[.25,.95,.1,.55],[-.45,.8,-.2,.35],[.5,.55,-.5,.3],[-.1,-.95,.25,.3]];for(let i=0;i<p.count;i++){const q=v3().fromBufferAttribute(p,i).normalize();let r=.7+.42*(fbm(q.x*1.7+5,q.y*1.7,q.z*1.7)-.45)*2+.1*(fbm(q.x*6,q.y*6+3,q.z*6)-.45);for(const[a,b,c,k]of peak)r+=k*Math.pow(Math.max(0,q.dot(v3(a,b,c).normalize())),9);q.multiplyScalar(r);p.setXYZ(i,q.x*1.12,q.y*.95,q.z)}
    /* slices of the volume, from the tetrahedra between each triangle and the middle, by height */
    const S=[],a=v3(),b=v3(),c=v3();for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const V=Math.abs(a.dot(b.clone().cross(c)));for(let k=0;k<12;k++){const r=Math.cbrt((k+.5)/12),u=(k*7%12+.5)/12,w=(1-u)*((k*5%12+.5)/12);S.push([(a.y*(1-u-w)+b.y*u+c.y*w)*r,V])}}
    S.sort((x,y)=>y[0]-x[0]);const all=S.reduce((s,q)=>s+q[1],0);let sum=0,line=0;for(const[y,V]of S){sum+=V;if(sum>all*.1){line=y;break}}
    g0.computeVertexNormals();return{g:g0,line}};
  const iceMat=()=>new THREE.ShaderMaterial({uniforms:{a:{value:1},sea:{value:0}},transparent:true,extensions:{derivatives:true},vertexShader:'varying vec3 p,w;void main(){w=position;vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader:`uniform float a,sea;varying vec3 p,w;void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float l=.5+.5*dot(n,normalize(vec3(-.5,.75,.5))),d=sea-w.y,u=smoothstep(-.01,.03,d);
 vec3 c=mix(vec3(.93,.97,1.)*(.5+.6*l),mix(vec3(.36,.74,.86),vec3(.05,.24,.46),clamp(d*.6,0.,1.))*(.42+.75*l),u);gl_FragColor=vec4(c,a);}`});

  /* ---------- a snowflake grown on a honeycomb of cells (Reiter, 2005): a cell next to ice holds on to the vapour that reaches it, and freezes when it is full ---------- */
  const N=181,C=(N-1)/2;
  const grow=()=>{const S=new Float32Array(N*N),U=new Float32Array(N*N),when=new Int16Array(N*N).fill(-1),nb=[1,-1,N,-N,N-1,1-N],vap=.32+rnd()*.2,out=[];S.fill(vap);S[C*N+C]=1;when[C*N+C]=0;let feed=.0004+rnd()*.0022,far=0,t=0;const turn=[40+rnd()*60|0,130+rnd()*80|0];
    const near=new Uint8Array(N*N),mark=i=>{near[i]=1;for(const d of nb)near[i+d]=1};mark(C*N+C);
    for(;t<900&&far<C-6;t++){if(turn.includes(t))feed=.0002+rnd()*.0032;/* the cloud changes as the flake falls through it */
      for(let i=0;i<S.length;i++)U[i]=near[i]?0:S[i];
      for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){const i=y*N+x,q=x-C,r=y-C;if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>C-3)continue;const u=U[i];let s=0;for(const d of nb)s+=U[i+d];S[i]=(near[i]?S[i]+feed:0)+u/2+s/12}
      for(let y=3;y<N-3;y++)for(let x=3;x<N-3;x++){const i=y*N+x;if(when[i]<0&&near[i]&&S[i]>=1){when[i]=t+1;out.push(i);far=Math.max(far,Math.abs(x-C),Math.abs(y-C),Math.abs(x+y-2*C))}}for(const i of out.splice(0))mark(i)}
    const L=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(when[i]>=0)L.push([(x-C+(y-C)/2),(y-C)*Math.sqrt(3)/2,when[i]/t,S[i]])}L.sort((a,b)=>a[2]-b[2]);return{L,far}};

  /* ---------- a block of country, from the sea on the left to mountains on the right. Heights and distances in widths of the block ---------- */
  const land=(x,z)=>{const r=.11*Math.sin(x*7+1)*(1-ss(x,.2,.42)),v=Math.abs(z-r),hill=ss(x,-.12,.42),h=-.06+.075*ss(x,-.24,-.1)+hill*(.05+.27*fbm(x*5+3,z*5+9,1)*ss(x,.02,.4));return h-(.018+.05*hill)*(1-ss(v,.012,.035+.07*hill))*ss(x,-.2,-.05)*(1-ss(x,.3,.44))};
  const SEA=-.012;

  return{
  /* ---------- one molecule ---------- */
  molecule:{solo:1,wide:5e-10,still:0,note:'To scale. The colours are not real: one molecule is too small to have a colour.',
    build(){const o={};o.G=parts(G=>{const s=2,l=.09572*s,h=104.5/2*rad,k=.058;o.H=[1,-1].map(d=>[Math.sin(h)*l*d,-Math.cos(h)*l+k,0]);o.O=[0,k,0];const O1=mat(RED,{roughness:.3}),H1=mat(WHITE,{roughness:.3});ball(G,o.O,.066,O1);for(const p of o.H){ball(G,p,.045,H1);rod(G,o.O,p,.018,mat('#c9d3e2'))}
        for(const[p,r,c]of[[o.O,.152*s,'#ff7a78'],...o.H.map(p=>[p,.11*s,'#cfe3ff'])])rim(G,c,r,1.6,.75,.05).position.set(...p)});return o},
    draw(o){const S=own.molecule||(own.molecule=this.build()),q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.sin(o.t*.5)*.55));put(S.G,o.p,o.d,o.a,1,q);if(o.a<.9)return;const at=p=>v3(...p).multiplyScalar(o.d).applyQuaternion(q).add(o.p),[A,B]=S.H;
      const arc=[...Array(17)].map((_,i)=>{const w=(i/16-.5)*104.5*rad;return at([Math.sin(w)*.1,S.O[1]-Math.cos(w)*.1,.03])});trace(o.scr,arc,GOLD,2,o.a);o.lab('104.5°',at([0,S.O[1]-.155,.03]),0,9e5,0,GOLD);
      o.lab('Oxygen, slightly negative',at([0,.42,0]),0,9e5,0,'#ffb0ae');o.lab('Hydrogen, slightly positive',at([0,-.36,0]),0,9e5,0,'#dbe8ff')}},

  /* ---------- liquid water ---------- */
  liquid:{solo:1,wide:2.6e-9,still:4,note:'A real simulation of 192 molecules, slowed down about 5 trillion times. Blue rods are hydrogen bonds, and one molecule is picked out in yellow.',
    draw(o){const f=file('liquid');if(!f)return;const K=1/2.6,S=own.liquid||(own.liquid=(()=>{const s={};s.G=parts(G=>{s.B=box(G,f,1)});/* pick one that stays near the middle, a little towards the front, where all its neighbours are in the box too */let best=9;for(let i=0;i<f.N;i++){let r=0;for(let t=0;t<f.F;t+=10){const k=(t*f.N+i)*3;r=Math.max(r,Math.hypot(f.O[k],f.O[k+1],f.O[k+2]-.2))}if(r<best){best=r;s.one=i}}s.B.at(0,s.one);s.G.userData.m.forEach(q=>q[0].needsUpdate=true);return s})());
      S.B.at(o.t*4.2,S.one);const q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.sin(o.t*.11)*.5+.35));put(S.G,o.p,o.d*K,o.a,1,q);if(o.a<.9)return;const P=S.B.P,i=S.one*3,n=S.B.held;S.n=S.n||[];S.n.push(n);if(S.n.length>20)S.n.shift();const m=[...S.n].sort()[S.n.length>>1];
      o.lab(m?`Holding on to ${m}`:'Letting go',v3(P[i],P[i+1],P[i+2]).multiplyScalar(o.d*K).applyQuaternion(q).add(o.p),-26,9e5,0,GOLD)}},

  /* ---------- the same number of molecules as ice and as liquid ---------- */
  ice:{solo:1,wide:4.9e-9,still:4,note:'Two real simulations of 192 molecules: ice at −10 °C and water at 25 °C. The crystal is seen along its six-sided channels.',
    draw(o){const f=file('ice'),w=file('liquid');if(!f||!w)return;const K=1/4.9,S=own.ice||(own.ice=(()=>{const s={};s.I=parts(G=>{s.i=box(G,f);s.i.A.rotation.x=Math.PI/2;G.children[0].position.set(-1.1,0,0)});s.W=parts(G=>{s.w=box(G,w);s.w.A.position.set(1.32,0,0)});return s})());
      S.i.at(o.t*5);S.w.at(o.t*4.2);const q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),.2)).multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.sin(o.t*.35)*.22));put(S.I,o.p,o.d*K,o.a,1,q);put(S.W,o.p,o.d*K,o.a,0,q);if(o.a<.9)return;const at=(x,y)=>v3(x*K,y*K,0).multiplyScalar(o.d).applyQuaternion(q).add(o.p);
      o.lab('Ice',at(-1.1,1.12),-14,9e5,0,'#fff');o.lab('Liquid',at(1.32,1.12),-14,9e5,0,'#fff');o.lab('9% more room',at(-1.1,-1.12),14,9e5,0,GOLD);o.lab('Same number',at(1.32,-1.12),14,9e5,0,'#cfe3ff')}},

  /* ---------- an iceberg in a block of sea ---------- */
  iceberg:{solo:2,wide:400,still:0,note:'An imagined iceberg about 150 m wide, in a block cut out of the sea.',
    build(){const o={};const{g:geo,line}=berg();o.line=line;const m=iceMat();m.uniforms.sea.value=line;o.top=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'uniform float t;varying vec3 n,p;void main(){vec2 q=position.xz;float a=q.x*34.+t*1.1,b=q.y*27.-t*.9,c=(q.x+q.y)*51.+t*1.7;float h=.0035*(sin(a)+sin(b)+.6*sin(c));n=normalMatrix*normalize(vec3(-.0035*(34.*cos(a)+31.*cos(c)),1.,-.0035*(27.*cos(b)+31.*cos(c))));vec4 m=modelViewMatrix*vec4(position+vec3(0.,h,0.),1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
        fragmentShader:'uniform float a;varying vec3 n,p;void main(){vec3 N=normalize(n),V=normalize(-p);float f=pow(1.-abs(dot(N,V)),3.),s=pow(max(0.,dot(N,normalize(V+normalize(vec3(-.5,.8,.3))))),40.);gl_FragColor=vec4(mix(vec3(.1,.4,.6),vec3(.62,.84,.95),f)+s*.8,a*(.42+.4*f+s));}'});
      o.G=parts(G=>{o.I=mesh(G,geo,m,null,.255);const side=new THREE.ShaderMaterial({uniforms:{a:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying float y;void main(){y=position.y+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float a;varying float y;void main(){gl_FragColor=vec4(mix(vec3(.01,.06,.17),vec3(.1,.42,.62),y),a*mix(.62,.26,y));}'});
        const b=new THREE.BoxGeometry(.92,.56,.92);b.setIndex([...b.index.array].filter((_,i)=>i<12||i>17));/* no lid */mesh(G,b,side,[0,-.08,0]);mesh(G,new THREE.PlaneGeometry(.92,.92,90,90).rotateX(-Math.PI/2),o.top,[0,.2,0])});return o},
    draw(o){const S=own.berg||(own.berg=this.build()),b=Math.sin(o.t*.8)*.004;S.top.uniforms.t.value=o.t;S.I.position.y=.2-S.line*.255+b;S.I.rotation.z=Math.sin(o.t*.55)*.018;const q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP,.5+o.t*.05));put(S.G,o.p,o.d,o.a,1,q);if(o.a<.9)return;const X=v3(1,0,0).applyQuaternion(cam.quaternion),up=v3(0,1,0).applyQuaternion(o.q);
      o.lab('One tenth above',o.p.clone().addScaledVector(up,.42*o.d),0,9e5,0,'#fff');o.lab('Nine tenths below',o.p.clone().addScaledVector(up,-.19*o.d),0,9e5,0,GOLD)}},

  /* ---------- snowflakes, each one different ---------- */
  snowflake:{solo:1,wide:.003,still:12,RUN:13,LOOP:18,note:'Grown by a simple computer model of freezing vapour, a new one each time.',
    build(){const o={n:-1};o.G=parts(G=>{o.geo=new THREE.CylinderGeometry(1/Math.sqrt(3),1/Math.sqrt(3),1,6,1).rotateX(Math.PI/2);o.m=mat('#cfe8ff',{roughness:.18,metalness:.15,emissive:'#2f6fa8',emissiveIntensity:.35});o.I=many(G,o.geo,o.m,14000)});return o},
    draw(o){const S=own.flake||(own.flake=this.build()),n=o.t/this.LOOP|0,t=o.t%this.LOOP;if(S.n!==n){S.n=n;const F=S.F=grow();S.k=.46/Math.max(20,F.far);const s=v3(),p=v3();F.L.slice(0,14000).forEach(([x,y,,h],i)=>{const z=.7+Math.min(2.6,h)*1.1;S.I.setMatrixAt(i,M4.compose(p.set(x,y,0),ONE,s.set(1.02,1.02,z*1.6)))});S.I.instanceMatrix.needsUpdate=true}
      const u=cl(t/this.RUN),L=S.F.L;let a=0,b=L.length;while(a<b){const m=a+b>>1;L[m][2]<=u?a=m+1:b=m}S.I.count=Math.min(14000,Math.max(1,a));
      const q=o.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.42+Math.sin(o.t*.3)*.18,Math.sin(o.t*.37)*.5,o.t*.05)));put(S.G,o.p,o.d*S.k,o.a*(1-ss(t,this.LOOP-.8,this.LOOP)),1,q)}},

  /* ---------- raindrops, held still as the air rushes past ---------- */
  raindrops:{solo:1,wide:.036,still:.9,LOOP:6,note:'To scale. The first three are measured shapes. How the last one bursts is simplified, and slowed down about 50 times.',
    AT:[[-.42,1],[-.265,3],[-.06,5],[.27,9.5]],K:1/36,
    build(){const o={};o.G=parts(G=>{const m=wet(),A=48,B=72;o.D=this.AT.map(([x,d],j)=>{const g0=new THREE.SphereGeometry(1,B,A);if(j<3){const p=g0.attributes.position;for(let i=0;i<p.count;i++){const q=v3().fromBufferAttribute(p,i),r=outline(d,Math.acos(cl(-q.y,-1,1)));p.setXYZ(i,q.x*r,q.y*r,q.z*r)}g0.computeVertexNormals()}return mesh(G,g0,m,[x,0,0],d/2*this.K)});
        o.bits=[...Array(46)].map((_,i)=>{const big=i<16,a=i*2.39996,y=big?0:.15+rnd()*.85;return{a,big,y,r:big?1.05+rnd()*.12:Math.sqrt(1-y*y)*1,s:(big?.22:.07)*(.7+rnd()*.7),v:.4+rnd(),q:ball(G,[0,0,0],.01,m,SPS)}});
        o.air=[...Array(60)].map(()=>[(rnd()-.5)*1.04,rnd(),(rnd()-.5)*.5,.6+rnd()*.8])});return o},
    draw(o){const S=own.rain||(own.rain=this.build()),t=o.t%this.LOOP,R=9.5/2*this.K,x0=this.AT[3][0],bag=ss(t,1.2,3.3),pop=t-3.4;
      S.D.forEach((q,j)=>{if(j<3){const w=.025*Math.sin(o.t*(9-j*2)+j)*(j?1:.3),r=this.AT[j][1]/2*this.K;q.scale.set(r*(1+w),r*(1-2*w),r*(1+w))}});
      const D=S.D[3],p=D.geometry.attributes.position,A=48,B=72;D.visible=pop<0;if(pop<0){/* from a squashed drop to a thin bag blown up from a heavy ring. th runs from the bottom of the drop up its outside */let i=0;for(let a=0;a<=A;a++){const th=Math.PI*(1-a/A),r0=outline(5,th)*(1+.18*ss(Math.abs(Math.cos(th)),0,1)*-1+.1*Math.sin(th)),f=1-a/A;/* 0 at the bottom, 1 at the top */
          const thin=th<Math.PI*.47?1:0,z=th/Math.PI,ring=ss(Math.abs(z-.47),.09,.0),dome=thin?z/.47:(1-z)/.53,rad1=1.12*Math.sin(Math.min(1,dome)*Math.PI/2)*(1+(thin?-.07:.03)*(1-ring))+.0,ht=1.25*Math.cos(dome*Math.PI/2)-(thin?.07:0)*(1-ring)-ring*(thin?.16:-.06);
          const rr=(r0*Math.sin(th))*(1-bag)+rad1*bag,yy=(-r0*Math.cos(th))*(1-bag)+ht*bag;for(let b=0;b<=B;b++,i++){const h=b/B*T;p.setXYZ(i,-Math.cos(h)*rr,yy,Math.sin(h)*rr)}}p.needsUpdate=true;D.geometry.computeVertexNormals();D.scale.setScalar(R)}
      for(const q of S.bits){q.q.visible=pop>=0;if(pop>=0){const f=1+pop*.28*q.v,h=(q.big?-.05:1.25*q.y)+pop*(q.big?-.22:.5*q.v)*1;q.q.position.set(x0+Math.cos(q.a)*q.r*R*f,h*R,Math.sin(q.a)*q.r*R*f);q.q.scale.setScalar(q.s*R*Math.min(1,.4+pop*3)*(1-ss(pop,1.9,2.5)))}}
      const up=((o.t*.9)%1);for(const[x,y,z,l]of S.air){const Y=((y+o.t*.75*l)%1)-.5;if(this.AT.some(([a,d])=>Math.abs(x-a)<d/2*this.K+.01&&Math.abs(z)<.12))continue;trace(o.scr,[o.at(x,Y*.8,z),o.at(x,Y*.8+.05*l,z)],'#cfe6ff',1.1,o.a*.3*(1-Math.abs(Y)*2))}
      put(S.G,o.p,o.d,o.a,1,o.q);if(o.a<.9)return;this.AT.forEach(([x,d],j)=>o.lab(j<3?`${d} mm`:pop<0?W-LX<560?'9 mm':'9 mm or more':'Bursts',o.at(x,W-LX<560&&j===1?-.33:-.21,0),0,9e5-j,0,j<3?'#fff':GOLD))}},

  /* ---------- a redwood drinking ---------- */
  tree:{solo:2,wide:140,still:3,note:'A made-up redwood 100 m tall, with its trunk shown see-through. The real pipes are thinner than a hair, and the water climbs far more slowly.',
    build(){const o={};o.G=parts(G=>{const H=.72,y0=-.4,r=y=>.024*(1-y)**.75+.003+.012*Math.exp(-y*28);o.H=H;o.y0=y0;o.r=r;const L=[...Array(40)].map((_,i)=>new THREE.Vector2(r(i/39),y0+i/39*H));mesh(G,new THREE.LatheGeometry(L,28),mat('#8a5138',{roughness:.9,transparent:true,opacity:.42,depthWrite:false}));
        const g0=new THREE.ConeGeometry(1,1,7,1),leaf=mat('#fff',{roughness:.9,flatShading:true}),n=620,I=many(G,g0,leaf,n),c=new THREE.Color(),q=new THREE.Quaternion(),e=new THREE.Euler();o.tips=[];
        for(let i=0;i<n;i++){const u=.4+.6*(i/n)**.85,a=i*2.39996,k=.3+.7*rnd(),w=(.105*(1-u)**.6+.012)*(.75+.5*rnd()),R=w*k,y=y0+u*H-R*.22,s=.012+.02*(1-u)**.5;q.setFromEuler(e.set(rnd()*.7-.35,rnd()*6,rnd()*.7-.35));I.setMatrixAt(i,M4.compose(v3(Math.cos(a)*R,y,Math.sin(a)*R),q,v3(s*1.5,s*.8,s*1.5)));I.setColorAt(i,c.setHSL(.36+rnd()*.05,.42,.17+.13*k+rnd()*.05));if(k>.75)o.tips.push([Math.cos(a)*R,y,Math.sin(a)*R])}
        for(let i=0;i<9;i++){const a=i/9*T+.3,l=.13+rnd()*.07,P=[[0,y0+.02,0],[Math.cos(a)*.03,y0-.012,Math.sin(a)*.03],[Math.cos(a+.2)*l*.6,y0-.03,Math.sin(a+.2)*l*.6],[Math.cos(a+.1)*l,y0-.035-rnd()*.02,Math.sin(a+.1)*l]];tube(G,P,.0034,mat('#7a4a34',{roughness:.9}),18);(o.root=o.root||[]).push(new THREE.CatmullRomCurve3(P.map(p=>v3(...p))))}
        mesh(G,new THREE.CylinderGeometry(.3,.3,.075,64,1),mat('#4b3a2c',{roughness:1,transparent:true,opacity:.5,depthWrite:false}),[0,y0-.0385,0]);mesh(G,new THREE.CircleGeometry(.3,64).rotateX(-Math.PI/2),mat('#3d6238',{roughness:1,transparent:true,opacity:.6,depthWrite:false}),[0,y0,0]);
        /* a person, 1.7 m tall */const m=mat('#ffd84a');limb(G,[.085,y0,.1],[.085,y0+.0105,.1],.0023,m);ball(G,[.085,y0+.0146,.1],.0021,m,SPS)});
      o.D=parts(G=>{o.up=dots(G,260,3.2,'#6cc4ff');o.off=dots(G,220,5,'#cfeaff')});o.w=[...Array(260)].map((_,i)=>[i/260,rnd()*T,Math.sqrt(rnd())*.75,i%9]);o.v=[...Array(220)].map((_,i)=>[rnd(),o.tips[rnd()*o.tips.length|0],rnd()*T]);return o},
    draw(o){const S=own.tree||(own.tree=this.build()),{H,y0,r}=S;S.up(S.w.map(([u,a,k,j])=>{const s=(u+o.t/11)%1;if(s<.16){const p=S.root[j].getPoint(1-s/.16);return[p.x,p.y,p.z,.95]}const y=(s-.16)/.84,R=r(y)*k;return[Math.cos(a)*R,y0+.01+y*H*.97,Math.sin(a)*R,.95]}));
      S.off(S.v.map(([u,p,a])=>{const s=(u+o.t/7)%1;return[p[0]*(1+s*.7)+Math.cos(a+s*3)*.02*s,p[1]+s*.11,p[2]*(1+s*.7)+Math.sin(a+s*3)*.02*s,.55*ss(s,0,.2)*(1-ss(s,.4,1))]}));
      const q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP,o.t*.06));put(S.G,o.p,o.d,o.a,1,q);put(S.D,o.p,o.d,o.a,1,q);if(o.a<.9)return;o.lab('Leaves let water out',o.at(0,.37,0),0,9e5,0,'#cfeaff');o.lab('100 m',o.at(.17,.02,0),0,9e5,0,'#fff');trace(o.scr,[o.at(.135,y0,0),o.at(.135,y0+H,0)],'#fff',1.2,o.a*.6);o.lab('Roots take it in',o.at(0,y0-.1,0),0,9e5,0,'#8fd0ff')}},

  /* ---------- the water cycle ---------- */
  cycle:{solo:2,wide:22000,still:5,note:'A model of made-up country about 20 km wide. Hills and clouds are drawn taller than life, and everything is far faster.',
    build(){const o={};o.G=parts(G=>{const n=150,g0=new THREE.PlaneGeometry(1,.6,n,90).rotateX(-Math.PI/2),p=g0.attributes.position,C1=[],col=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),sand=hex('#c9b27c'),grass=hex('#5f8a45'),wood=hex('#35603a'),rock=hex('#7d7468'),snow=hex('#f4f8fc'),bed=hex('#2d5a6b');
        for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=land(x,z);p.setY(i,h);const f=fbm(x*22,z*22,2);let c=h<SEA?bed:col(sand,grass,ss(h,SEA+.004,SEA+.018));c=col(c,wood,ss(f,.42,.55)*ss(h,.01,.04));c=col(c,rock,ss(h+f*.05,.12,.16));c=col(c,snow,ss(h+f*.04,.19,.205));C1.push(...c)}g0.setAttribute('color',new THREE.Float32BufferAttribute(C1,3));g0.computeVertexNormals();mesh(G,g0,mat('#fff',{vertexColors:true,roughness:.95}));
        /* the cut sides: soil, then rock holding water, then dry rock */const V=[],K=[],F0=-.17,face=(A,B,m)=>{for(let i=0;i<m;i++){const q=[i/m,(i+1)/m].map(t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]),h=q.map(a=>land(...a));const lv=[[a=>a,a=>a-.012,'#5a4330'],[a=>a-.012,a=>Math.min(a-.012,SEA+(a-SEA)*.45-.012),'#8b7355'],[a=>Math.min(a-.012,SEA+(a-SEA)*.45-.012),()=>-.115,'#4f86a0'],[()=>-.115,()=>F0,'#4c4640']];for(const[a,b,c]of lv){const Y=[a(h[0]),a(h[1]),b(h[0]),b(h[1])],P=[[q[0][0],Y[0],q[0][1]],[q[1][0],Y[1],q[1][1]],[q[0][0],Y[2],q[0][1]],[q[1][0],Y[3],q[1][1]]];for(const j of[0,2,1,1,2,3]){V.push(...P[j]);K.push(...hex(c))}}}};
        face([-.5,.3],[.5,.3],150);face([.5,.3],[.5,-.3],80);face([.5,-.3],[-.5,-.3],150);face([-.5,-.3],[-.5,.3],80);const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.Float32BufferAttribute(V,3));s.setAttribute('color',new THREE.Float32BufferAttribute(K,3));s.computeVertexNormals();mesh(G,s,mat('#fff',{vertexColors:true,roughness:1,side:THREE.DoubleSide}));
        /* the sea, and its cut sides */const w=mat('#2f86bd',{roughness:.12,transparent:true,opacity:.72});mesh(G,new THREE.BoxGeometry(.42,.047,.5985),w,[-.2895,SEA-.0235,0]);
        /* the river follows the floor of the valley */const R=[];for(let i=0;i<=60;i++){const x=.4-i/60*.56,z=.11*Math.sin(x*7+1)*(1-ss(x,.2,.42));R.push([x,land(x,z)+.004,z])}o.R=new THREE.CatmullRomCurve3(R.map(q=>v3(...q)));tube(G,R,.0052,mat('#58b4e8',{roughness:.2}),140);
        const cl1=mat('#f3f7fc',{roughness:1,emissive:'#7f95b0',emissiveIntensity:.35}),B1=new THREE.IcosahedronGeometry(1,3);o.C=[...Array(6)].map((_,j)=>{const g1=new THREE.Group();for(let i=0;i<13;i++){const a=rnd()*T,r=Math.sqrt(rnd());const b=new THREE.Mesh(B1,cl1);b.position.set(Math.cos(a)*r*.075,rnd()*.022,Math.sin(a)*r*.045);const k=.02+.024*(1-r)+rnd()*.008;b.scale.set(k,k*.72,k);g1.add(b)}G.add(g1);return{g:g1,u:j/6,z:[-.16,.12,-.02,.19,-.1,.04][j]}})});
      o.D=parts(G=>{o.up=dots(G,240,4.2,'#bfe4ff');o.run=dots(G,70,3.4,'#e4f6ff')});o.e=[...Array(240)].map((_,i)=>[rnd(),i<170?-.48+rnd()*.36:.02+rnd()*.3,(rnd()-.5)*.54]);o.rain=[...Array(150)].map(()=>[rnd(),(rnd()-.5)*.14,(rnd()-.5)*.09]);return o},
    draw(o){const S=own.cycle||(own.cycle=this.build()),K=.98;const wet=[];S.C.forEach(c=>{const u=(c.u+o.t/26)%1,x=-.42+u*.86;c.g.position.set(x,.235+.075*ss(u,.35,.8),c.z);const k=ss(u,0,.18)*(1-ss(u,.86,1));c.g.scale.setScalar(Math.max(.001,k));if(u>.56&&u<.95)wet.push([x,c.g.position.y,c.z,ss(u,.56,.64)*(1-ss(u,.86,.95))])});
      S.up(S.e.map(([u,x,z])=>{const s=(u+o.t/6)%1,y0=Math.max(SEA,land(x,z));return[x+s*.05,y0+s*(.22-Math.max(0,y0)*.6),z,.6*ss(s,0,.15)*(1-ss(s,.55,1))*(x>0?.6:1)]}));S.run([...Array(70)].map((_,i)=>{const p=S.R.getPoint((i/70+o.t/16)%1);return[p.x,p.y+.006,p.z,.8]}));
      const q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),.12)).multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.sin(o.t*.12)*.3)),P=o.p.clone().addScaledVector(UP.clone().applyQuaternion(o.q),-.05*o.d),at=(x,y,z)=>v3(x,y,z).multiplyScalar(o.d*K).applyQuaternion(q).add(P);put(S.G,P,o.d*K,o.a,1,q);put(S.D,P,o.d*K,o.a,0,q);
      if(o.a>.5)for(const[x,y,z,k]of wet)for(let i=0;i<50;i++){const[u,a,b]=S.rain[(i+wet.length*17)%150],X=x+a,Z=z+b,lo=land(cl(X,-.5,.5),Z),h=y-.01-((u+o.t*1.1)%1)*(y-lo);if(X>.5)continue;trace(o.scr,[at(X,h,Z),at(X,h-.018,Z)],lo>.19?'#fff':'#a9d8ff',1.2,k*o.a*.75)}
      if(o.a<.9)return;o.lab('Evaporation',at(-.33,.12,.1),0,9e5,0,'#cfeaff');o.lab('Rain and snow',at(.34,.42,0),0,9e5,0,'#fff');o.lab('River',at(.03,.06,.05),0,9e5,0,'#8fd0ff');o.lab('Sea',at(-.32,-.005,.24),0,8e5,0,'#fff');o.lab('Water underground',at(.17,-.075,.305),0,9e5,0,'#d8efff')}},

  /* ---------- four glasses, and one stays empty ---------- */
  glasses:{solo:1,still:5,wide:.5,LOOP:12,note:'Each glass stands for about 2.1 billion people.',
    build(){const o={};o.G=parts(G=>{const L=q=>new THREE.LatheGeometry(q.map(v=>new THREE.Vector2(...v)),48),clear=(c,lo,hi)=>new THREE.ShaderMaterial({uniforms:{a:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec3 n,p;void main(){vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',fragmentShader:`uniform float a;varying vec3 n,p;void main(){vec3 N=normalize(n),V=normalize(-p);if(dot(N,V)<0.)N=-N;float f=pow(1.-dot(N,V),2.4),s=pow(max(0.,dot(N,normalize(V+normalize(vec3(-.7,.5,.5))))),60.);gl_FragColor=vec4(${c}+s,a*clamp(${lo}+f*${hi}+s,0.,1.));}`}),W1=clear('vec3(.25,.62,.95)','.42','.4'),G1=clear('vec3(.8,.9,1.)','.06','.6');
        o.W=[0,1,2,3].map(i=>{const x=(i-1.5)*.235;let q=null;if(i<3){q=new THREE.Group();q.position.set(x,-.155,0);q.add(new THREE.Mesh(L([[0,0],[.0655,0],[.078,1],[0,1]]),W1));G.add(q);const s=new THREE.Mesh(CYL,W1);G.add(s);q.userData.s=s}mesh(G,L([[0,-.17],[.07,-.17],[.09,.17],[.084,.17],[.066,-.155],[0,-.155]]),G1,[x,0,0]);return q})})
      ;return o},
    draw(o){const S=own.glasses||(own.glasses=this.build()),t=o.t%this.LOOP;S.W.forEach((q,i)=>{if(!q)return;const u=ss(t,.4+i*.7,3+i*.7)*(1-ss(t,this.LOOP-.9,this.LOOP-.1)),h=.27*u,on=t>.3+i*.7&&t<2.7+i*.7,s=q.userData.s,y=-.155+h;q.scale.set(1,Math.max(.0005,h),1);q.visible=h>.001;s.visible=on;s.position.set(q.position.x,(y+.5)/2,0);s.scale.set(.0085,.5-y,.0085)});put(S.G,o.p,o.d,o.a,1,o.q);
      if(o.a>.9){o.lab('3 in 4 have safe water at home',o.at(-.12,-.25,0),0,9e5,0,'#a9d8ff');o.lab('1 in 4 don’t',o.at(.3525,W-LX<560?.24:-.25,0),0,9e5,0,GOLD)}}},

  /* ---------- all of Earth's water, rolled into balls that sit on the globe. The widths are in metres ---------- */
  waterball:{still:0,B:[['All of Earth’s water',1385e3,0,0],['Fresh water that isn’t frozen',272.8e3,-960e3,420e3],['Lakes and rivers',56.2e3,-960e3,760e3]],note:'To scale. The balls are 1,385, 273 and 56 km wide.',
    build(){const o={};o.B=wrap(G=>{ball(G,[0,0,0],.5,mat('#2c87c9',{roughness:.12,metalness:.1,emissive:'#0b3a66',emissiveIntensity:.5}),new THREE.SphereGeometry(1,72,48));rim(G,'#bfe6ff',.506,2.4,.9)});return o},
    draw(o){const S=own.balls||(own.balls=this.build()),near=o.e.size<6e6,small=near&&W-LX<560,X=v3(1,0,0).applyQuaternion(o.q),Z=v3(0,0,1).applyQuaternion(o.q),c=o.relB(BY.earth.b),R=BY.earth.size/2*10**-L;
      for(const[t,w,x,z]of small?[this.B[0],['Fresh, not frozen',272.8e3,-1150e3,250e3],['Lakes and rivers',56.2e3,-150e3,1080e3]]:near?this.B:[this.B[0]]){const d=w/o.e.size*o.d,n=o.p.clone().addScaledVector(X,x/o.e.size*o.d).addScaledVector(Z,z/o.e.size*o.d).sub(c).normalize(),p=c.clone().addScaledVector(n,R+d/2);put(S.B,p,d,o.a,0,o.q);if(o.a>.9){const top=v3(0,1,0).applyQuaternion(cam.quaternion);o.lab(t,p.clone().addScaledVector(top,small?w>1e6?0:-d*.5:d*.5),small?w>1e6?0:15:-16,9e5-x,0,'#fff')}}}},

  /* ---------- Earth, and Jupiter's moon Europa brought close, each with its water ---------- */
  worlds:{still:0,note:'Earth, Europa and the two balls of water are to scale, but Europa is really hundreds of millions of km away.',
    draw(o){const S=own.balls||(own.balls=IDEAS.waterball.build()),E=BY.europa,s=o.d/o.e.size,X=v3(1,0,0).applyQuaternion(cam.quaternion),Y=v3(0,1,0).applyQuaternion(cam.quaternion),c=o.relB(BY.earth.b),wide=W-LX>V*1.25,small=W-LX<560,at=(x,y)=>c.clone().addScaledVector(X,x*s).addScaledVector(Y,y*s),D=(p,w,t,m,q)=>{put(m,p,w*s,o.a,1,q);if(o.a>.9)o.lab(t,p.clone().addScaledVector(Y,-w*s/2),17,9e5,0,'#fff')};
      const n=o.p.clone().sub(c).normalize();put(S.B,c.clone().addScaledVector(n,(BY.earth.size/2+1385e3/2)*s),1385e3*s,o.a,1,o.q);if(o.a>.9)o.lab('Earth’s water',c.clone().addScaledVector(n,(BY.earth.size/2+1385e3/2)*s),26,9e5,0,'#fff');
      const p=small?[at(11.5e6,4.6e6),at(11.5e6,-3.8e6)]:wide?[at(10.2e6,2.6e6),at(10.2e6,-2.6e6)]:[at(-3.4e6,-9.2e6),at(3.4e6,-9.2e6)];D(p[0],E.size,'Europa',MODEL(E),E.q);D(p[1],1745e3,'Europa’s water',S.B,o.q)}}};
})());
