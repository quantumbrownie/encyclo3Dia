/* The heart: the scenes for the sections of its page (see VIEWS in sections.js).
   They all use the anatomical heart from data/body/heart.json. x runs towards the person's left, y up and z forward, and the heart is about 1 across, or 16.7 cm.
   Each scene says how the heart itself should look, in S, and the scenes in view are blended, so one turns into the next:
     K     how solid each kind of part is (see KIND): 0 hidden, about 0.3 glass, 1 solid
     cut   [x, y, z, distance]: take away everything beyond this plane
     sv,sa how far the ventricles (below) and atria (above) are squeezed, from 0 to 1
     wave  milliseconds since the beat began, for the electric wave. lit: how brightly the arteries that feed the heart glow. sick: how far a heart attack has spread */
const HEART=(()=>{
  const ORG={},KIND=['ventricles','right atrium','left atrium','valves','arteries of the heart','veins of the heart','large vessels'],SM=166.7;
  const AX=v3(.36,-.9,.2).normalize(),BASE=v3(0,-.07,.05),SA=v3(-.19,.17,.06),AV=v3(-.05,-.1,.03);
  const kindOf=(i,[,r])=>r>240?3:i<3?i:i===58?5:i<110||i===113?(r>200?4:5):6;
  /* the beat, from 0 to 1. The atria squeeze first, and the ventricles about a tenth of a second later. These are the usual times at 70 beats a minute, as shares of a beat */
  const BEAT=857,squeeze=u=>{u=((u%1)+1)%1;return{a:ss(u,0,.08)*(1-ss(u,.11,.2)),v:ss(u,.19,.4)*(1-ss(u,.5,.68))}},ml=v=>130-75*v;
  /* extra numbers for every point: its kind, when the electric wave gets there, how far the heart attack reaches it, and how far along the arteries it is */
  const dress=()=>{if(ORG.G)return ORG;const P=BODY.need('heart');if(!P.G||!P.parts)return null;const src=P.G.children[0].geometry,pos=src.attributes.position,n=pos.count,X=new Float32Array(n*4),q=v3();let k=0;
    const lad=[];P.parts.forEach((d,i)=>{const kind=kindOf(i,d);for(let j=0;j<d[0];j++,k++){X[k*4]=kind;if(i===60)lad.push(v3().fromBufferAttribute(pos,k))}});
    /* the artery down the front, below the place where it is blocked */const low=lad.filter(p=>p.y<BLOCK.y-.005);
    for(let i=0;i<n;i++){q.fromBufferAttribute(pos,i);const kind=X[i*4],h=q.clone().sub(BASE).dot(AX),r=q.clone().sub(BASE).addScaledVector(AX,-h).length();X[i*4+1]=kind===1||kind===2?q.distanceTo(SA)*SM*1.05:kind===0||kind===3?172+62*cl(1-h/.42)+26*r:-999;
      if(kind===0||kind===4||kind===5){let m=9;for(let j=0;j<low.length;j+=2)m=Math.min(m,q.distanceToSquared(low[j]));m=Math.sqrt(m);X[i*4+2]=kind===0?1-ss(m,.05,.155):q.y<BLOCK.y-.005?1-ss(m,.03,.12):0}
      X[i*4+3]=q.distanceTo(v3(.02,.08,.05))}
    const g=new THREE.BufferGeometry();for(const a of['position','normal','color'])g.setAttribute(a,src.attributes[a]);g.setIndex(src.index);g.setAttribute('x',new THREE.BufferAttribute(X,4));
    const U=ORG.U={a:{value:1},K:{value:[1,1,1,1,1,1,1]},cut:{value:new THREE.Vector4(0,0,1,.6)},sv:{value:0},sa:{value:0},wave:{value:-999},lit:{value:0},sick:{value:0},t:{value:0},glass:{value:0},flat:{value:0}};
    const shade=glass=>new THREE.ShaderMaterial({uniforms:{...U,glass:{value:glass}},transparent:true,depthWrite:!glass,side:THREE.DoubleSide,
      vertexShader:`attribute vec3 color;attribute vec4 x;uniform float sv,sa;varying vec3 c,n,v,o;varying vec4 q;
void main(){c=color;q=x;o=position;vec3 A=vec3(${AX.toArray().map(k=>k.toFixed(4))}),B=vec3(${BASE.toArray().map(k=>k.toFixed(3))}),p=position,d=p-B;float h=dot(d,A);vec3 r=d-A*h;
 float w=x.x>5.5?0.:smoothstep(-.1,.14,h);r*=1.-.17*sv*w;h+=.06*sv*smoothstep(-.4,-.02,h)*(1.-smoothstep(0.,.42,h));p=B+A*h+r;
 if(x.x>.5&&x.x<2.5){vec3 m=x.x<1.5?vec3(-.21,-.03,.05):vec3(.0,-.02,-.1);p=m+(p-m)*(1.-.12*sa*(1.-smoothstep(-.05,.1,h)));}
 n=normalize(normalMatrix*normal);vec4 z=modelViewMatrix*vec4(p,1.);v=normalize(-z.xyz);gl_Position=projectionMatrix*z;}`,
      fragmentShader:`precision highp float;uniform float a,K[7],wave,lit,sick,t,glass;uniform vec4 cut;varying vec3 c,n,v,o;varying vec4 q;
void main(){if(dot(o,cut.xyz)>cut.w)discard;int i=int(q.x+.5);float k=0.;for(int j=0;j<7;j++)if(j==i)k=K[j];bool solid=k>.985;if(k<.01||(glass>.5)==solid)discard;
 vec3 N=normalize(n),b=c;float f=dot(N,v);bool back=f<0.;if(back)N=-N;f=abs(f);if(!solid&&back&&k<.6)discard;
 float ill=0.;if(sick>0.){float edge=1.-sick;ill=smoothstep(edge,edge+.25,q.z)*step(.001,q.z);b=mix(b,i==0?vec3(.29,.16,.3):vec3(.3,.16,.2),ill*.94);}
 if(lit>0.){if(i==4)b=mix(b,vec3(1.,.22,.14),lit*(1.-ill));if(i==5)b=mix(b,vec3(.4,.58,1.),lit*.6);}
 vec3 l=normalize(vec3(-.45,.7,.75));float d=max(dot(N,l),0.),s=pow(max(dot(N,normalize(l+v)),0.),38.);vec3 e=b*b;e*=.3+.85*d+.22*max(dot(N,vec3(.8,-.1,.3)),0.);e+=s*.12*(1.-.7*ill);e*=mix(.62,1.,smoothstep(0.,.45,f));if(back)e=b*b*(.5+.12*d);
 if(lit>0.&&i==4)e+=vec3(.9,.25,.12)*lit*(1.-ill)*(.25+.75*pow(max(0.,1.-abs(fract(t*.9-q.w*1.1)-.5)*3.4),2.));
 if(wave>-900.&&q.y>-900.){float u=wave-q.y;e+=vec3(1.,.78,.28)*(exp(-u*u/190.)*1.15+.2*smoothstep(0.,14.,u)*(1.-smoothstep(90.,260.,u)));}
 float al=1.;if(!solid){float z=smoothstep(.35,1.,k);al=mix(.07+.6*pow(1.-f,2.),1.,z)*smoothstep(0.,.3,k);e=mix(e*1.25+.03,e,z);}
 gl_FragColor=vec4(sqrt(max(e,0.)),a*al);}`});
    ORG.S=[0,1].map(glass=>wrap(G=>{const m=new THREE.Mesh(g,shade(glass));m.frustumCulled=false;G.add(m)}));return ORG.G=1,ORG};
  const BLOCK=v3(.2,-.02,.27);

  /* ---------- how the heart should look now ---------- */
  const REST=()=>({K:[1,1,1,1,1,1,1],cut:[0,0,1,.5-(cur.s0||0)*(cur.deepcut||.5)+(cur.s0?0:.1)],sv:beatNow().v,sa:beatNow().a,lit:0,sick:0,wave:-999,show:1});
  const beatNow=()=>calm?{a:0,v:0}:squeeze(performance.now()/BEAT),mix=()=>{const R=REST(),L=[];let sum=0;for(const k in VIEWS)if(VIEWS[k].S&&SECTION.mix[k]){const w=ss(SECTION.mix[k],0,1);sum+=w;L.push([w,{...R,...(typeof VIEWS[k].S==='function'?VIEWS[k].S(VIEWS[k].t):VIEWS[k].S)}])}
    if(sum<1)L.push([1-sum,R]);const o={},n=Math.max(1,sum),top=L.reduce((a,b)=>b[0]>a[0]?b:a)[1];for(const k in R)o[k]=k==='wave'?top.wave:Array.isArray(R[k])?R[k].map((_,i)=>L.reduce((a,[w,s])=>a+w*s[k][i],0)/n):L.reduce((a,[w,s])=>a+w*s[k],0)/n;return o};
  const set=(S,t)=>{const U=ORG.U;U.K.value=S.K.map(k=>k>.98?1:k);U.cut.value.set(...S.cut);const l=Math.hypot(...S.cut.slice(0,3))||1;U.cut.value.divideScalar(l);U.sv.value=S.sv;U.sa.value=S.sa;U.wave.value=S.wave;U.lit.value=S.lit;U.sick.value=S.sick;U.t.value=t};
  const pass=(i,p,d,a,q)=>put(ORG.S[i],p,d,a,0,q);
  /* everything on the page while one of its own scenes is on */
  const scene=(rel,s,scr,lab,pin)=>{const e=cur,p=rel(e),d=e.size*s;if(!dress())return BODY.scene(rel,s);const S=mix(),t=calm?0:performance.now()/1000;R.clearDepth();if(S.show>.02){set(S,t);pass(0,p,d,S.show,e.q)}SECTION.scenes('draw',e,p,d,1,scr,lab,pin);if(S.show>.02){set(S,t);pass(1,p,d,S.show,e.q)}SECTION.scenes('over',e,p,d,1,scr,lab,pin);if(!fl)SECTION.scenes('marks',e,p,d,1,scr,lab,pin);if(!calm)flowing=1};

  /* ---------- helpers ---------- */
  const own={},get=(k,f)=>own[k]||(own[k]=f()),gold='#ffe48a',blue='#a9c8ff',red='#ffb3a4',narrow=()=>W-LX<560;
  const badge=(o,t,p,dy=0,c='#fff')=>{if(o.k>.9)o.lab(t,p,dy,1.2e6,0,c)},by=(p,x)=>narrow()?p.clone().add(v3(x/V,0,0).applyQuaternion(cam.quaternion)):p,
    /* side: how far to move the name sideways on a phone, in pixels, so that names don't cover each other */name=(o,t,x,y,z,c='#fff',dy=-13,side=0)=>{if(o.k<.9)return;const p=o.at(x,y,z);o.pin(p,3,c);o.lab(t,by(p,side),dy,1.2e6,0,c)};
  const view=(o,x,y)=>o.p.clone().add(v3(x,y,0).applyQuaternion(cam.quaternion));/* x and y in view widths */
  const curve=P=>new THREE.CatmullRomCurve3(P.map(p=>v3(...p)));
  /* a graph over the view: the middle of its line at x, y in view widths, drawn from left to right with a dot at now (0 to 1) */
  const graph=(o,f,now,y,h,c,w=.62)=>{if(o.k<.5)return;const z=scrOf(o,0,y),wide=w*V*(narrow()?1.25:1),x0=z.x-wide/2,Y=v=>z.y-v*h*V;g.save();g.globalAlpha=ss(o.k,.5,1);g.lineJoin=g.lineCap='round';g.fillStyle='#04070db0';g.beginPath();g.rect(x0-12,Y(1.12),wide+24,h*V*1.45);g.fill();
    for(const part of[0,1]){g.strokeStyle=part?c:'#ffffff50';g.lineWidth=part?2.4:1.4;g.beginPath();for(let i=0;i<=160;i++){const u=i/160;if(part&&u>now)break;const X=x0+u*wide;i?g.lineTo(X,Y(f(u))):g.moveTo(X,Y(f(u)))}g.stroke()}g.fillStyle='#fff';g.beginPath();g.arc(x0+now*wide,Y(f(now)),4.5,0,T);g.fill();g.restore();return{x0,wide,Y}};
  const scrOf=(o,x,y)=>o.scr(view(o,x,y)),word=(t,x,y,c='#fff',al='center',z=13)=>{g.save();g.font=`600 ${z}px Archivo,system-ui,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#04070dcc';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);g.restore()};

  /* ---------- the two loops ---------- */
  const PATHS=[['blue',[[-.22,.44,.0],[-.225,.24,.01],[-.23,.02,.04],[-.18,-.09,.1],[-.09,-.15,.13],[.02,-.27,.2],[.09,-.2,.25],[.05,-.03,.24],[.03,.07,.17],[.03,.19,.11],[.1,.22,-.02],[.24,.2,-.13],[.36,.12,-.17]]],['blue',[[-.22,-.52,.0],[-.22,-.33,.0],[-.21,-.1,.04],[-.1,-.14,.12],[.03,-.25,.2],[.08,-.17,.25],[.04,-.02,.23],[.03,.08,.16],[.02,.2,.08],[-.08,.21,-.06],[-.25,.18,-.12],[-.4,.12,-.16]]],
    ['red',[[.42,.03,-.12],[.28,.02,-.12],[.1,-.02,-.13],[.05,-.08,-.1],[.08,-.17,-.05],[.17,-.29,.04],[.15,-.21,.07],[.04,-.08,.04],[-.01,.01,.03],[-.06,.13,.05],[-.09,.27,.05],[-.05,.35,-.04],[.01,.33,-.18],[.03,.18,-.28],[-.02,-.1,-.29],[-.03,-.5,-.25]]],['red',[[-.42,-.06,-.16],[-.28,-.05,-.17],[-.12,-.04,-.14],[.0,-.06,-.12],[.07,-.15,-.06],[.16,-.27,.05],[.13,-.2,.07],[.03,-.07,.04],[-.01,.02,.03],[-.06,.14,.05],[-.08,.27,.03],[-.03,.36,-.08],[.0,.42,-.12],[.01,.5,-.12]]]];
  const beads=()=>{const S={};S.G=IDEA.parts(G=>{S.L=PATHS.map(([c,P])=>{const C=curve(P),n=Math.round(C.getLength()*46),m=mat(c==='blue'?'#4f86ff':'#ff4a38',{roughness:.35});m.emissive=new THREE.Color(c==='blue'?'#16308a':'#7a140c');return{C:C.getSpacedPoints(400),n,M:IDEA.many(G,SPS,m,n)}})});return S};
  /* ---------- four valves, redrawn as clean shapes at their real places ---------- */
  const down=AX.clone(),VALVES=[{t:'Mitral valve',at:[.075,-.145,-.05],r:.1,n:2,dir:down,av:1,sizes:[.62,.38]},{t:'Tricuspid valve',at:[-.1,-.14,.115],r:.112,n:3,dir:down.clone().add(v3(.1,0,.1)).normalize(),av:1},{t:'Aortic valve',at:[-.01,.012,.028],r:.068,n:3,dir:v3(-.25,.92,.2).normalize(),av:0},{t:'Pulmonary valve',at:[.03,.067,.17],r:.068,n:3,dir:v3(.02,.95,-.25).normalize(),av:0}];
  const flaps=()=>{const S={V:[]};S.G=IDEA.parts(G=>{const ring=mat('#c98d6a',{roughness:.6}),leaf=mat('#f7e6cd',{roughness:.45,side:THREE.DoubleSide});for(const v of VALVES){const H=new THREE.Group();H.position.set(...v.at);H.quaternion.setFromUnitVectors(v3(0,0,1),v.dir);mesh(H,new THREE.TorusGeometry(v.r,v.r*.09,12,64),ring);const L=[];let a0=v.av?.5:.2;for(let i=0;i<v.n;i++){const w=T*(v.sizes?v.sizes[i]:1/v.n),g=new THREE.PlaneGeometry(1,1,20,10);L.push({g,a0,w});a0+=w;mesh(H,g,leaf)}G.add(H);S.V.push({v,L})}});
    /* open runs from 0 to 1. Each flap hinges at the ring, and bends as it moves */
    S.move=(i,open)=>{const{v,L}=S.V[i],R=v.r;for(const{g,a0,w}of L){const p=g.attributes.position;for(let j=0,k=0;j<=10;j++)for(let q=0;q<=20;q++,k++){const f=j/10,e=q/20,a=a0+w*e,rim=Math.sin(Math.PI*e),len=R*f*.985,b=(v.av?.32:.5)*(1-open)*Math.sin(f*Math.PI)*.35+f*(v.av?.16:.08)*(1-open),turn=open*(v.av?1.28:1.36)*(.55+.45*rim)*(.45+.55*f),x=R-len*Math.cos(turn),z=len*Math.sin(turn)+R*b*(.35+.65*rim);p.setXYZ(k,Math.cos(a)*x,Math.sin(a)*x,z)}p.needsUpdate=true;g.computeVertexNormals()}};return S};
  /* ---------- the electric beat ---------- */
  const WIRES=[[[-.19,.17,.06],[-.17,.05,.07],[-.11,-.05,.05],[-.05,-.1,.03]],[[-.05,-.1,.03],[-.01,-.14,.05],[.03,-.18,.08]],[[.03,-.18,.08],[.1,-.27,.09],[.17,-.36,.1],[.24,-.33,.12],[.27,-.22,.13]],[[.03,-.18,.08],[.08,-.27,.13],[.12,-.36,.16],[.03,-.33,.22],[-.06,-.25,.22]],[[.06,-.22,.085],[.14,-.31,.03],[.2,-.29,-.02],[.22,-.2,-.05]]].map(curve),TIMES=[[0,50],[150,172],[172,225],[172,225],[180,225]];
  const bump=(x,m,w)=>Math.exp(-(((x-m)/w)**2)),ECG=ms=>.16*bump(ms,48,24)-.1*bump(ms,176,8)+1*bump(ms,196,10)-.22*bump(ms,217,9)+.27*bump(ms,400,44);
  /* ---------- the first weeks: a tube that bends into a loop ---------- */
  const TUBE=[[[0,-.46,0],[0,-.28,0],[0,-.1,0],[0,.08,0],[0,.26,0],[0,.44,0]],[[0,-.4,-.04],[.03,-.26,-.02],[-.12,-.1,.06],[-.15,.08,.09],[.0,.26,.03],[.02,.42,-.02]],[[-.02,-.12,-.26],[.13,.07,-.19],[.2,-.12,.0],[-.03,-.29,.12],[-.19,.02,.12],[-.05,.38,-.02]]],FAT=[[.075,.085,.1,.1,.085,.065],[.09,.11,.13,.12,.085,.06],[.09,.115,.13,.135,.095,.065]];
  const looper=()=>{const S={},n=70,k=28,g=new THREE.BufferGeometry(),P=new Float32Array((n+1)*(k+1)*3),C=new Float32Array(P.length),I=[];for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j;I.push(a,a+1,a+k+1,a+1,a+k+2,a+k+1)}g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(I);
    S.G=wrap(G=>{const m=mat('#ffffff',{roughness:.38,vertexColors:true,side:THREE.DoubleSide});const q=mesh(G,g,m);q.frustumCulled=false});
    S.move=(w,t)=>{const i=Math.min(1,Math.floor(w)),f=ss(w-i,0,1),L=(a,b)=>a+(b-a)*f,c=curve(TUBE[i].map((p,j)=>p.map((x,y)=>L(x,TUBE[i+1][j][y])))),F=c.computeFrenetFrames(n,false),fat=TUBE[0].map((_,j)=>L(FAT[i][j],FAT[i+1][j]));
      for(let a=0;a<=n;a++){const u=a/n,x=u*5,j=Math.min(4,Math.floor(x)),r0=fat[j]+(fat[j+1]-fat[j])*ss(x-j,0,1),s=Math.max(0,Math.sin((u*1.15-t*1.1)*T))**6,r=r0*(1-.34*s)*(.82+.18*Math.sin(Math.PI*u)),p=c.getPoint(u);for(let b=0;b<=k;b++){const h=b/k*T,z=(a*(k+1)+b)*3,q=p.clone().addScaledVector(F.normals[a],Math.cos(h)*r).addScaledVector(F.binormals[a],Math.sin(h)*r);P[z]=q.x;P[z+1]=q.y;P[z+2]=q.z;C[z]=.78+.1*s;C[z+1]=.24+.16*u-.08*s;C[z+2]=.22+.12*u-.08*s}}g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals()};return S};
  /* ---------- hearts of all sizes. Each is the human one, scaled by weight: name, kilograms, beats a minute, place in the row, words ---------- */
  const ZOO=[['Shrew',2.4e-5,835,-6.75,'over 800 a minute'],['Human',.27,70,-5.75,'about 70 a minute'],['Giraffe',12,60,-3.1,'about 60 a minute'],['Blue whale',180,6,3.25,'about 6 a minute in a dive']],times=q=>Math.cbrt(q[1]/.27);
  /* ---------- a pacemaker and its two wires ---------- */
  const LEADS=[[[.36,.5,.24],[.22,.6,.16],[.02,.56,.04],[-.17,.5,-.01],[-.22,.36,.0],[-.225,.16,.02],[-.2,.03,.1],[-.24,.0,.15]],[[.36,.47,.25],[.2,.57,.17],[.0,.53,.05],[-.16,.47,.0],[-.215,.33,.01],[-.22,.1,.03],[-.17,-.08,.09],[-.08,-.17,.14],[.04,-.29,.19],[.13,-.34,.17]]];
  const pacer=()=>wrap(G=>{const r=.05,s=new THREE.Shape(),w=.14,h=.13;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);const b=mesh(G,new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:4}),mat('#dfe6ef',{roughness:.3,metalness:.08}),[.47,.42,.22]);b.rotation.z=.12;const c=mat('#7fd0ff',{roughness:.4});for(const P of LEADS){tube(G,P,.0085,c,120);ball(G,P[P.length-1],.02,mat('#e7edf5',{roughness:.2,metalness:.5}),SPS)}ball(G,[.37,.485,.245],.035,mat('#93a4b8'),SPS)});

  const H=()=>BY.human,layer=(k,o,a,wave=-9)=>{const P=BODY.need(k);if(!P.G||a<.02)return;P.U.w.value=wave;P.U.cut.value=9;const e=H(),s=o.d/o.e.size,p=o.p.clone().add(e.b.clone().sub(o.e.b).add(e.o).sub(o.e.o).multiplyScalar(s));P.U.hc.value.set(...[0,1,2].map(i=>(o.e.exhibit[i]-e.exhibit[i])/e.size));/* bones overlap: find the nearest surface first, so that only it shows */if(k==='bone'){P.m.colorWrite=false;put(P.G,p,e.size*s,a,0,e.q);P.m.colorWrite=true}put(P.G,p,e.size*s,a,0,e.q);P.U.w.value=-9};
  SOUND.KIND.thud=[[1,1,.07],[1.52,.5,.05],[3.1,.3,.03],[4.7,.18,.02]];
  SONGS.heartbeat={len:12*BEAT/1000,notes:[...Array(12)].flatMap((_,i)=>{const t=i*BEAT/1000;return[[t+.17,58,.16,'thud',1],[t+.17,41,.2,'thud',.8],[t+.47,84,.1,'thud',.62],[t+.47,60,.12,'thud',.5]]})};
  const heard=()=>{const t=SOUND.at('heartbeat');return t<0?null:t*1000/BEAT},GL=.3;
  const slow=(t,k)=>t*1000/BEAT/k;

  SECTION.add({
    ribs:{note:'The bones and lungs are drawn see-through. The heart is a real one’s shape, from scans of a body.',
      draw(o){layer('lung',o,o.a*.9);layer('bone',o,o.a*.42)},
      marks(o){name(o,'Left lung',.62,.12,.1,blue,0);name(o,'Right lung',-.72,.12,.1,blue,0)}},
    rooms:{S:{cut:[.49,.6,.63,-.067]},note:'Cut open along a slant, so that all four chambers show.',
      marks(o){name(o,'Right atrium',-.235,-.06,.03,blue,-13,-48);name(o,'Left atrium',.02,-.03,-.14,red,-13,46);name(o,'Right ventricle',-.02,-.27,.19,blue,-13,-52);name(o,'Left ventricle',.16,-.27,.0,red,-13,50);if(!narrow())name(o,'Wall between the sides',.085,-.3,.12,'#fff',15)}},
    pumping:{still:1.6,note:'Slowed down four times. The amounts are typical for a resting adult.',S(t){const q=squeeze(slow(t,4));return{sv:q.v*1.25,sa:q.a*1.25}},
      marks(o){const u=slow(o.t,4)%1,q=squeeze(u),G0=graph(o,x=>(ml(squeeze(x).v)-40)/90,u,-.47,.13,'#ff8a76');if(!G0||o.k<.9)return;word(`${Math.max(55,Math.round(ml(q.v)/5)*5)} ml in the left ventricle`,G0.x0+G0.wide/2,G0.Y(-.19),'#fff');badge(o,u<.17?'The atria squeeze':u<.42?'The ventricles squeeze':u<.68?'Everything relaxes':'Blood flows in',view(o,0,.47),0,gold)}},
    loops:{still:3,S:{K:[GL,GL,GL,0,0,0,GL]},note:'The dots stand for blood, and are far larger than real blood cells. Red blood carries more oxygen. Blood is never really blue.',
      draw(o){const S=get('beads',beads),u=slow(o.t,1.6),go=u*.075+.012*Math.sin(u*T);for(const{C,n,M}of S.L){for(let i=0;i<n;i++){const x=((i+.5)/n+go)%1,p=C[Math.floor(x*400)],w=.0135*ss(x,0,.05)*(1-ss(x,.95,1));IDEA.set(M,i,p.x+.012*Math.sin(i*7.3),p.y+.012*Math.sin(i*3.1),p.z+.012*Math.cos(i*5.7),w+1e-5)}M.instanceMatrix.needsUpdate=true}put(S.G,o.p,o.d,o.a,0,o.q)},
      marks(o){badge(o,'From the body',o.at(-.22,.46,0),-12,blue);badge(o,'To the lungs',o.at(.38,.12,-.17),-14,blue);badge(o,'From the lungs',o.at(.42,.03,-.12),narrow()?22:18,red);badge(o,'To the body',o.at(-.03,-.5,-.25),14,red)}},
    flaps:{still:.6,S(t){return{K:[GL*.8,0,0,0,0,0,0],sv:0,sa:0}},note:'Seen from above and behind, with the top chambers and large vessels taken away. The valves are redrawn as simpler shapes, in their real places. They move three times slower than in life until you press the button.',more:()=>SOUND.buttons([['Hear “lub-dub”','heartbeat']]),
      now(o){const h=heard();return((h===null?slow(o.t,3):h)%1+1)%1},
      draw(o){const S=get('flaps',flaps),u=this.now(o),av=1-ss(u,.18,.23)+ss(u,.6,.7),sl=ss(u,.24,.3)*(1-ss(u,.49,.55));S.V.forEach(({v},i)=>S.move(i,v.av?av:sl));put(S.G,o.p,o.d,o.a,0,o.q)},
      marks(o){const u=this.now(o);VALVES.forEach((v,i)=>badge(o,v.t,by(o.at(...v3(...v.at).addScaledVector(v.dir,v.av?-.02:.02).toArray()),[-40,48,-66,0][i]),i===3?-V*o.d*v.r-12:i===2&&narrow()?0:V*o.d*v.r+13));if(u>.17&&u<.36)badge(o,'“Lub”: the large valves shut',view(o,0,-.44),0,gold);else if(u>.48&&u<.68)badge(o,'“Dub”: the small valves shut',view(o,0,-.44),0,gold)}},
    spark:{still:.95,S(t){const ms=slow(t,5)%1*BEAT,q=squeeze(ms/BEAT-.02);return{wave:ms,sv:q.v,sa:q.a,K:[.62,.62,.62,GL,0,0,GL*.8]}},note:'Slowed down five times. The glow follows typical timings, and the wiring is simplified. The line below is what a heart monitor shows.',
      marks(o){const u=slow(o.t,5)%1,ms=u*BEAT;WIRES.forEach((C,i)=>{const P=C.getPoints(40).map(p=>o.at(p.x,p.y,p.z)),[a,b]=TIMES[i],f=cl((ms-a)/(b-a));IDEA.trace(o.scr,P,'#ffffff',1.6,o.a*.45);if(ms>=a&&ms<b+90)IDEA.trace(o.scr,P.slice(0,Math.max(2,Math.round(f*40)+1)),'#ffd84a',3.2,o.a*(1-ss(ms,b+20,b+90)))});
        name(o,'Pacemaker cells',...SA.toArray(),gold);name(o,'Relay',...AV.toArray(),gold);const G0=graph(o,x=>.2+.75*ECG(x*BEAT),u,-.47,.13,'#8dffb0');if(G0&&o.k>.9)word(ms<110?'The atria get the signal':ms<165?'A short wait, while the ventricles fill':ms<240?'The ventricles get the signal':ms<330?'The ventricles squeeze':ms<500?'The muscle resets':'Rest',G0.x0+G0.wide/2,G0.Y(-.17))}},
    supply:{still:.5,S:{K:[.5,.42,.42,0,1,.8,GL*.7],lit:1},note:'The vessels are from the same body. Red ones bring blood to the heart’s muscle, and blue ones take it away. The glow is added.',
      marks(o){name(o,'Left coronary artery',.12,.08,.17,red);name(o,'Right coronary artery',-.2,-.04,.27,red,16)}},
    blocked:{still:6,LOOP:11,S(t){const u=t%11;return{K:[1,1,1,1,1,1,1],lit:.75,sick:.95*ss(u,1.6,8)*(1-ss(u,10.2,11)),sv:squeeze(slow(t,1.4)).v*(1-.4*ss(u,1.6,8))}},note:'A typical blockage, with the damage drawn by estimate from which muscle the artery feeds. It is sped up: in life it takes hours.',
      draw(o){const u=o.t%this.LOOP,G0=get('clot',()=>wrap(G=>{const m=mat('#e8b04a',{roughness:.6});m.emissive=new THREE.Color('#5a3a08');ball(G,[0,0,0],.5,m)}));put(G0,o.at(BLOCK.x,BLOCK.y,BLOCK.z+.012),o.d*.038*ss(u,.6,1.5)*(1-ss(u,10.2,11))+1e-5,o.a,0,o.q)},
      marks(o){const u=o.t%this.LOOP;if(u>1)badge(o,'Blocked artery',o.at(BLOCK.x,BLOCK.y,BLOCK.z+.02),-20,gold);if(u>3.6)badge(o,'Muscle without oxygen',o.at(.2,-.26,.3),0)}},
    circuit:{still:.4,shift:[-.4,-2.55,0],S:{K:[1,1,1,1,1,1,1]},note:'Only the larger vessels are drawn. The bright pulse is added, and slowed down.',
      draw(o){const u=(o.t/2.6)%1;layer('blood',o,o.a,u*.95)},over(o){layer('skin',o,o.a*.7)}},
    firstbeats:{still:9,LOOP:15,S:{show:0},note:'A simplified drawing, far larger than life: at this age the whole embryo is only a few millimetres long.',
      week(t){const u=t%this.LOOP;return 2*ss(u,2.5,12)},
      draw(o){const S=get('looper',looper);S.move(this.week(o.t),o.t);const f=1-ss(o.t%this.LOOP,14.3,15);put(S.G,o.p,o.d,o.a*f*ss(o.t%this.LOOP,0,.5),0,o.q)},
      marks(o){const w=this.week(o.t);badge(o,`Day ${Math.round(22+w*3)}`,view(o,0,-.44),0,gold);badge(o,w<.25?'A simple tube, already beating':w<1.7?'The tube bends':'Folded into a loop',view(o,0,.44),0)}},
    zoo:{S:{show:0},note:'The shrew is an Etruscan shrew, whose heart is only a dot here. Sizes are to scale by weight, but every heart is drawn with the human shape. Real ones differ. The rates are typical ones, and each heart beats at its own.',
      place:(o,q)=>o.p.clone().add(v3(q[3]*o.d,0,0).applyQuaternion(cam.quaternion)),
      draw(o){const t=calm?.3:o.t;for(const q of ZOO){const b=squeeze(t*q[2]/60);set({...REST(),sv:b.v*1.3,sa:b.a*1.3,cut:[0,0,1,.6]},t);pass(0,this.place(o,q),o.d*times(q),o.a,o.q)}},
      marks(o){ZOO.forEach((q,i)=>{const p=this.place(o,q),r=Math.max(.03*V,times(q)*o.d*.5*V*.94);const up=i===0?-1:1;badge(o,q[0],p,up*(r+(i?12:26)));if(!narrow())badge(o,q[4],p,up*(r+(i?12:26))+20,gold)})}},
    pacemaker:{S(t){const q=squeeze(slow(t,1.5));return{K:[.42,.42,.42,0,0,0,GL],sv:q.v,sa:q.a}},note:'A typical two-wire pacemaker, drawn at its real size. The flashes are added.',
      draw(o){put(get('pacer',pacer),o.p,o.d,o.a,0,o.q);const u=slow(o.t,1.5)%1,F=get('zap',()=>wrap(G=>glow(G,'#ffe07a',1,1)));LEADS.forEach((P,i)=>{const k=bump(u,i?.2:.03,.05);if(k>.03&&!calm)put(F,o.at(...P[P.length-1]),o.d*.22*k,o.a*k,0)})},
      marks(o){name(o,'Pacemaker',.47,.42,.27,'#fff',V*o.d*.15+12);name(o,'Wire to the right atrium',...LEADS[0][7],gold,-13,-58);name(o,'Wire to the right ventricle',...LEADS[1][9],gold,18)}}
  });
  return{scene,dress,BLOCK,ZOO,times}})();
