/* SPLIT: a dividing cell that the pages about mitosis and meiosis share, and then the 3D scenes of the mitosis page. See ideas.js for what a scene needs.
   Everything moves by formula, so any moment can be drawn on its own. A division runs from u = 0 to 7:
     0 to 1  the nucleus is whole, and its threads are already copied     4 to 5  the halves are pulled apart
     1 to 2  the threads pack up                                          5 to 6  the cell is squeezed in two
     2 to 3  the nucleus opens, and fibres catch the chromosomes          6 to 7  two new nuclei
     3 to 4  the chromosomes stand in line
   In a division, 1 unit is 50 micrometres and the axis runs along x. */
const SPLIT=(()=>{
  const{parts,many}=IDEA,A=v3(),B=v3(),N=v3(),X=v3(),Y=v3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=v3(),mix=(a,b,t)=>a+(b-a)*t;
  /* the length of each human chromosome in millions of letters, and how far along it the centromere is */
  const SIZE=[[249,.5],[242,.39],[198,.46],[190,.26],[182,.27],[171,.35],[159,.38],[145,.31],[138,.31],[134,.3],[135,.4],[133,.27],[114,.16],[107,.16],[102,.19],[90,.41],[83,.3],[80,.23],[59,.45],[64,.44],[47,.26],[51,.3],[156,.39],[57,.18]],LONG=1/50/50;/* 50 million letters to a micrometre */
  /* warm colours came from the mother, cool ones from the father */
  const tone=(from,k)=>new THREE.Color().setHSL(from?(.53+.075*HN(k,2,1)):(.075+.06*HN(k,1,5)),.92,.6+.1*HN(k,3,from));
  const MUM='#ffb93d',DAD='#4db4ff',GREEN='#7df0a8';

  /* ---------- ropes: many bendy rods in one mesh ----------
     set(i, P, n, r, C) puts rod i along the first n points of P, a flat list of x, y, z. r is its radius, or a function of the place along it, 0 to 1. C is a colour, or such a function */
  let THREAD;const thread=()=>THREAD||(THREAD=(()=>{const t=pic(64,128,(x,w,h)=>{x.fillStyle='#f0f0f0';x.fillRect(0,0,w,h);for(let i=0;i<54;i++){const y=HN(i,1,2)*h,a=6+HN(i,2,2)*12,k=HN(i,4,1);x.strokeStyle=k>.5?'#ffffff':'#b4b4b4';x.globalAlpha=.75;x.lineWidth=2+2.5*HN(i,5,5);for(const d of[-h,0,h]){x.beginPath();for(let j=0;j<=16;j++)x.lineTo(j/16*w,y+d+Math.sin(j/16*T+i)*a);x.stroke()}}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})());
  const ropes=(G,n,rings,sides,m,tex=0)=>{const R=rings+8,V=n*R*(sides+1),P=new Float32Array(V*3),O=new Float32Array(V*3),C=new Float32Array(V*3).fill(1),W=new Float32Array(V*2),I=[],cs=[...Array(sides+1)].map((_,j)=>[Math.cos(j/sides*T),Math.sin(j/sides*T)]);
    for(let i=0;i<n;i++)for(let k=0;k<R-1;k++)for(let j=0;j<sides;j++){const a=(i*R+k)*(sides+1)+j,b=a+sides+1;I.push(a,a+1,b,a+1,b+1,b)}
    const g=new THREE.BufferGeometry(),at=(k,A,d)=>{const q=new THREE.BufferAttribute(A,d);q.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,q);return q},qp=at('position',P,3),qn=at('normal',O,3),qc=at('color',C,3),qu=at('uv',W,2);g.setIndex(I);
    const o=mesh(G,g,m);o.frustumCulled=false;const E=[[-1,.02],[-.92,.39],[-.71,.71],[-.38,.925]],white=new THREE.Color('#fff');
    o.set=(i,L,k,r,c)=>{let v=i*R*(sides+1),run=0;const rf=typeof r==='function',cf=typeof c==='function',st=(rings-1)/(k-1),pt=(j,o)=>{const q=j/st,a=Math.min(k-1,Math.floor(q+1e-6)),b=Math.min(k-1,a+1),f=q-a;return o.set(mix(L[a*3],L[b*3],f),mix(L[a*3+1],L[b*3+1],f),mix(L[a*3+2],L[b*3+2],f))};
      pt(0,A);pt(1,B);X.copy(B).sub(A).normalize();N.set(0,1,0);if(Math.abs(X.y)>.9)N.set(1,0,0);
      for(let e=0;e<R;e++){const j=cl(e-4,0,rings-1);pt(j,A);if(j<rings-1){pt(j+1,B);X.copy(B).sub(A)}else{pt(j-1,B);X.copy(A).sub(B)}if(j>0&&j<rings-1){pt(j-1,S);S.sub(A).normalize();X.normalize().sub(S)}X.normalize();N.addScaledVector(X,-N.dot(X)).normalize();Y.crossVectors(X,N);
        const u=j/(rings-1),r0=rf?r(u):r,cap=e<4?E[e]:e>R-5?E[R-1-e]:0,s=cap?cap[0]*(e<4?1:-1):0,rr=r0*(cap?cap[1]:1),q=cf?c(u):c||white;if(e&&tex)run+=e<5||e>R-5?r0*.4:A.distanceTo(B);
        if(cap)A.addScaledVector(X,s*r0);for(let j2=0;j2<=sides;j2++,v++){const[a,b]=cs[j2],x=N.x*a+Y.x*b,y=N.y*a+Y.y*b,z=N.z*a+Y.z*b,l=cap?Math.sqrt(1-Math.min(1,s*s)):1,w=v*3;P[w]=A.x+x*rr;P[w+1]=A.y+y*rr;P[w+2]=A.z+z*rr;O[w]=x*l+X.x*s;O[w+1]=y*l+X.y*s;O[w+2]=z*l+X.z*s;C[w]=q.r;C[w+1]=q.g;C[w+2]=q.b;W[v*2]=j2/sides*2;W[v*2+1]=run*tex}}};
    o.hide=i=>{const a=i*R*(sides+1)*3;P.fill(0,a,a+R*(sides+1)*3)};
    o.done=()=>{qp.needsUpdate=qn.needsUpdate=qc.needsUpdate=true;if(tex)qu.needsUpdate=true};return o};
  /* the stuff of chromosomes. tex is how many times the pattern of threads repeats in one unit */
  const flesh=()=>mat('#fff',{vertexColors:true,roughness:.42,map:thread()});

  /* ---------- thin see-through skins ---------- */
  /* c the colour, glow how strongly the edges show, base how much of the rest. rip from 0 to 1 tears it away in patches */
  const skin=(c,glow=.9,base=.05,pw=2.2)=>new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:new THREE.Color(c)},rip:{value:0},s:{value:new THREE.Vector4(glow,base,pw,0)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec3 n,p,o;void main(){vec4 m=modelViewMatrix*vec4(position,1.);o=position;p=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec3 n,p,o;uniform float a,rip;uniform vec3 c;uniform vec4 s;
void main(){vec3 k=normalize(n),v=normalize(p);float f=1.-abs(dot(k,v)),h=.5+.17*(sin(o.x*61.+sin(o.y*47.)*2.)+sin(o.y*53.+sin(o.z*59.)*2.)+sin(o.z*67.+sin(o.x*43.)*2.));float t=1.-smoothstep(h-.12,h+.02,rip*1.25-.12);
 vec3 l=k*sign(-dot(k,v));float g=pow(max(0.,dot(l,normalize(vec3(-.4,.75,.6)))),30.);gl_FragColor=vec4(c*(.85+.3*f)+g*.35,a*t*(s.y+s.x*pow(f,s.z)+g*.22));}`});
  /* the outside of a cell on its way from one ball to two. The volume stays the same */
  const body=(G,m,R,rows=30,cols=48)=>{const V=(rows+1)*(cols+1)*2,P=new Float32Array(V*3),O=new Float32Array(V*3),I=[];for(let h=0;h<2;h++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=h*(rows+1)*(cols+1)+i*(cols+1)+j,b=a+cols+1;h?I.push(a,a+1,b,a+1,b+1,b):I.push(a,b,a+1,a+1,b,b+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(O,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(I);const o=mesh(G,g,m);o.frustumCulled=false;
    /* d is how far the middle of each half is from the middle, k how soft the waist is. wob adds slow swells */
    o.shape=(d,k,t=0,wob=.012)=>{let r=R;for(let i=0;i<8;i++)r-=(4/3*r**3+2*r*r*d-2/3*d**3-4/3*R**3)/(4*r*r+4*r*d);if(d>=r-1e-4)r=R*.7937;const f=(x,y)=>{const a=Math.hypot(x-d,y)-r,b=Math.hypot(x+d,y)-r,h=k>1e-5?Math.max(k-Math.abs(a-b),0)/k:0;return Math.min(a,b)-h*h*k/4},w=Math.sqrt(Math.max(0,(r+k/4)**2-d*d)),top=d>1e-5?Math.PI-Math.atan2(w,d):Math.PI/2,L=[];
      for(let i=0;i<=rows;i++){const a=i/rows*top,c=Math.cos(a),s=Math.sin(a);let lo=0,hi=c<-1e-6?Math.min(r*2.2,-d/c):r*2.2;for(let q=0;q<18;q++){const e=(lo+hi)/2;f(d+c*e,s*e)<0?lo=e:hi=e}L.push([Math.max(0,d+c*lo),s*lo])}
      let v=0;for(let h=0;h<2;h++){const e=h?-1:1;for(let i=0;i<=rows;i++){const[x,y]=L[i],p=L[Math.max(0,i-1)],q=L[Math.min(rows,i+1)];let nx=q[1]-p[1],ny=p[0]-q[0];if(i===0){nx=1;ny=0}const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;for(let j=0;j<=cols;j++,v+=3){const a=j/cols*T,c=Math.cos(a),s=Math.sin(a),b=1+wob*(Math.sin(x*19*e+c*2.3+t*.7)+Math.sin(s*2.9+x*23*e+t*.53)*.8);P[v]=e*x*(1+(b-1)*.5);P[v+1]=y*c*b;P[v+2]=y*s*b;O[v]=nx*e;O[v+1]=ny*c;O[v+2]=ny*s}}}
      g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;o.r=r;o.waist=w;return o};return o};

  /* ---------- a cell that divides ----------
     L is a list of half chromosomes. Each has
       k, from       which chromosome it is, and 0 for the mother's or 1 for the father's
       len, cen      its length, and how far along it the centromere is
       s             the side it goes to, 1 or -1
       A, B, C, E    the place of its centromere: at the start, when paired (meiosis), in the line, and at the end, measured from the middle of its new cell
       da, dc, de    the direction its long arm points at the start, in the line and at the end
       tint, swap    its colour along its length, before and after the pairs swap parts
       cross         [how far along it swapped, the way to its partner]
       late          how late it reaches the line, 0 to 1
       pair, side    in the first division of meiosis: its two halves stay together, side by side in this direction
       bow, keep, off   how it bends, and how it lies next to its other half at the start, where that carries over from an earlier division
     Settings: R the cell's radius, core its nucleus, end the nucleus of the new cells, whole and close: whether it starts and ends with threads in a nucleus, D how far apart the cells end,
       fibres, bits (mitochondria), points: how much detail, plain: no skin */
  const bow=(k,f)=>v3(HN(k,f,21)-.5,HN(k,f,22)-.5,HN(k,f,23)-.5).multiplyScalar(1.5);
  const cell=(L,o={})=>{const{R=.2,core=.1,end=.078,whole=1,close=1,D=.168,fibres=44,bits=34,points:m=34,thick=.0072,skinny=.0016,pole=.128,far=.03,plain=0,wall='#8fc4ff',nose=0}=o,C={L,R,D,copied:1,kinAt:L.map(()=>v3())},n=L.length,arr=q=>v3(...q),tmp=v3(),tm2=v3(),dd=v3();
    const big=Math.max(...L.map(q=>q.len));L.forEach((q,i)=>{for(const k of['A','B','C','E','da','dc','de'])if(q[k]&&!q[k].isVector3)q[k]=arr(q[k]);q.jc=Math.round(q.cen*(m-1));q.seg=q.len/(m-1);const h=(j,s)=>HN(q.k*3.7+q.from*17.3+j,s,2.3)*T;q.late=q.late??HN(q.k,q.from,8);q.bow=q.bow||bow(q.k,q.pair?0:q.from);
      /* the loose thread it is when the cell isn't dividing: a wandering line inside its own part of the nucleus */
      const web=(c,room,e)=>{const P=new Float32Array(m*3),z=room*.62;for(let j=0;j<m;j++){const u=j/(m-1)*T,f=k=>.55*Math.sin(u*(1.1+.5*HN(q.k,k,1+q.from))+h(k,e))+.5*Math.sin(u*(2.3+HN(q.k,k,3+q.from))+h(k+3,e))+.3*Math.sin(u*(4.1+HN(q.k,k,5+q.from))+h(k+6,e));A.set(c.x*.8+z*f(0),c.y*.8+z*f(1),c.z*.8+z*f(2));const l=A.length();if(l>room*.86)A.multiplyScalar(room*.86/l*(1-.12*HN(j,q.k,1)));P.set([A.x+q.o*.0022,A.y+q.o*.0016,A.z],j*3)}return P};
      q.o=i%2?1:-1;if(whole)q.wa=web(q.A,core,1);if(close)q.we=web(q.E,end,2)});
    C.G=new THREE.Group();const G=C.G;C.rope=ropes(G,n,m,7,flesh(),9);
    if(!plain){C.hide=body(G,skin(wall,.85,.045,2.1),R)}
    C.env=[0,1,2].map(i=>mesh(G,SPH,skin('#b69cff',.75,.10,1.8),null,i?end:core));
    const fm=mat('#fff',{vertexColors:true,roughness:.5,transparent:true,opacity:.92,emissive:'#1f7a48',emissiveIntensity:.55});C.fib=ropes(G,n+fibres,9,5,fm);
    C.kin=many(G,SPS,mat('#f4ffe0',{roughness:.3,emissive:'#b6ff9a',emissiveIntensity:.35}),n);C.cen=[1,-1].map(()=>{const g=new THREE.Group(),y=mat('#ffe96b',{roughness:.35,emissive:'#8a7a20',emissiveIntensity:.5});for(const r of[[0,0,0],[0,0,Math.PI/2]]){const q=mesh(g,CYL,y,r[2]?[.007,.004,0]:null,[.0042,.0105,.0042]);q.rotation.z=r[2]}G.add(g);return g});
    if(!plain){C.belt=mesh(G,new THREE.TorusGeometry(1,.035,8,64).rotateY(Math.PI/2),mat('#ff8a5c',{roughness:.45,emissive:'#7a2a10',emissiveIntensity:.5}))}
    if(bits){C.bits=many(G,new THREE.CapsuleGeometry(.0068,.02,4,8),mat('#e8744e',{roughness:.5,transparent:true,opacity:.6}),bits);C.bq=[...Array(bits)].map((_,i)=>{const p=fib(bits,i),r=.72+.17*HN(i,3,3);return{p:v3(p[0]*r,p[1]*r,p[2]*r),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(HN(i,1,1)*6,HN(i,2,1)*6,HN(i,3,1)*6))}})}
    const green=new THREE.Color(GREEN),pale=new THREE.Color('#58c98c'),P=new Float32Array(m*3),F=new Float32Array(9*3),SR=[...Array(fibres)].map((_,i)=>{const p=fib(fibres,i);return{d:v3(p[0],p[1],p[2]),s:i%2?1:-1,f:HN(i,7,1),p:HN(i,8,1)}});
    /* where the middle of a half chromosome is at moment u */
    const w=thick*.98,mid=(q,u,p,w0=w)=>{const g=ss(u,2.25+.45*q.late,2.75+.25*q.late);p.copy(q.A);if(q.B)p.lerp(q.B,ss(u,1.0,1.55));if(g>0){p.lerp(q.C,g);if(!q.B&&whole)p.x+=q.k%2?-.05*Math.sin(g*Math.PI)*q.late:.05*Math.sin(g*Math.PI)*q.late}
      if(q.stray)p.addScaledVector(q.stray,1-g);const o=q.o*w0,h=g*(1-ss(u,5.4,6));if(q.pair){/* the two halves lie next to each other and go the same way */p.addScaledVector(q.side,o)}else{const l=1-h;p.x+=h*q.s*w0;if(q.off)p.addScaledVector(q.off,l*o);else{p.x+=l*o*.35;p.y+=l*o*.8;p.z+=l*o*.45}}
      p.x+=g*.0028*Math.sin(u*9+q.k*2)*(1-ss(u,3.9,4));const a=ss(u,4+.05*q.late+(q.lag||0),5+.1*q.late+(q.lag||0));if(a>0){const e=ss(u,5.3,6.1);tmp.set(q.s*(C.px(u)-far-.012*(1-cl(Math.hypot(q.C.y,q.C.z)/.1))),q.C.y*.62,q.C.z*.62);tm2.copy(q.E);tm2.x+=q.s*C.d(u);tmp.lerp(tm2,e);if(q.pair)tmp.addScaledVector(q.side,o);p.lerp(tmp,a)}return p};
    C.d=u=>D*ss(u,4.25,5.85);C.px=u=>mix(pole,D+.045,ss(u,4.3,5.4));C.mid=mid;
    /* where the two centrosomes are: they start side by side and move round the nucleus */
    C.pole=(s,u,p)=>{const a=whole?mix(.12,Math.PI/2,ss(u,1.05,2.3)):mix(.9,Math.PI/2,ss(u,1.2,2.2)),r=mix(core*1.12,C.px(u),ss(u,1.4,2.5)),e=ss(u,5.6,6.3);p.set(s*Math.sin(a)*r,Math.cos(a)*r,0);return p.lerp(tm2.set(s*(C.d(u)+.02),end*1.12,0),e)};
    const pl=[v3(),v3()],k0=v3(),cT=[v3(),v3(),v3(),v3(),v3()];
    C.go=(u,t=0)=>{C.u=u;const d=C.d(u),pack=(q,v=u-(q.slow||0))=>(whole?ss(v,1.02+.2*q.late,2.05):1)*(close?1-ss(v,5.75,6.6):1),split=ss(u,5,5.9);
      if(!plain){const k=.13*ss(d/D,0,.25)*(1-ss(d/D,.72,1));C.hide.shape(Math.min(d,D),k,t);C.belt.visible=u>4.7&&u<5.86&&C.hide.waist>.004;if(C.belt.visible)C.belt.scale.set(.1*ss(u,4.7,5),C.hide.waist*.985,C.hide.waist*.985)}
      const U=(i,rip,sc,x)=>{const e=C.env[i],on=rip<.99;e.visible=on;e.material.uniforms.rip.value=rip;e.scale.setScalar(sc);e.position.set(x,0,0)};U(0,whole?ss(u,2,2.5):1,core,0);const re=close?1-ss(u,5.55,6.35):1;U(1,re,end*mix(.8,1,ss(u,5.6,6.6)),d);U(2,re,end*mix(.8,1,ss(u,5.6,6.6)),-d);
      [1,-1].forEach((s,i)=>{C.pole(s,u,pl[i]);C.cen[i].position.copy(pl[i]);C.cen[i].quaternion.setFromAxisAngle(UP,s*.6+t*.05);C.cen[i].visible=!nose});
      L.forEach((q,i)=>{const u=C.u-(q.slow||0),p=pack(q),loose=u>5?q.we:q.wa,tail=.62*ss(u,4,4.35)*(1-ss(u,5.2,5.9)),g=q.B?ss(u,2.3,3):ss(u,2.25+.45*q.late,2.8+.2*q.late),e=ss(u,5.3,6.1),hold=q.cross?ss(u,1.5,1.75)*(1-ss(u,3.98,4.3)):0,spread=1-.52*ss(u,4.02,4.4)*(1-e);
        if(p>.001){/* the packed shape: the middle leads, and the arms follow where it was a moment ago */mid(q,u,k0);for(let j=0;j<5;j++)tail>.01?mid(q,u-tail*j/4*(q.len/.1),cT[j]):cT[j].copy(k0);
          dd.copy(q.da);if(g>0)dd.lerp(q.dc,g);if(e>0)dd.lerp(q.de,e);dd.normalize();tm2.copy(q.bow).multiplyScalar(q.keep?1:1-.55*g);
          const pt=(j,V)=>{const l=(j-q.jc)*q.seg,a=Math.abs(l)/q.len*4*Math.min(1,q.len/.05+.4),b=Math.min(3,Math.floor(a)),f=Math.min(1,a-b);V.copy(cT[b]).lerp(cT[b+1],f).addScaledVector(dd,l*spread).addScaledVector(tm2,l*l/q.len*.62);if(hold){const y=ss(j/(m-1)*q.cross[2],q.cross[0]*q.cross[2]-.09,q.cross[0]*q.cross[2]+.09);V.addScaledVector(q.cross[1],hold*y)}if(tail>.01&&g)V.addScaledVector(q.dc,l*.25*tail);return V};
          pt(q.jc,A);P.set([A.x,A.y,A.z],q.jc*3);for(const s of[1,-1]){B.copy(A.fromArray(P,q.jc*3));for(let j=q.jc+s;j>=0&&j<m;j+=s){pt(j,X).sub(B);X.multiplyScalar(q.seg/(X.length()||1e-6));B.add(X);P[j*3]=B.x;P[j*3+1]=B.y;P[j*3+2]=B.z}}
          C.kinAt[i].fromArray(P,q.jc*3)}
        if(p<.999&&loose){const dx=u>5?q.s*d:0,s=1-p,sw=.0015;for(let j=0;j<m;j++)for(let a=0;a<3;a++){const x=loose[j*3+a]+(a?0:dx)+sw*Math.sin(t*.6+j*.5+a*2+i);P[j*3+a]=p>.001?mix(x,P[j*3+a],p):x}}
        const r=mix(skinny,thick,p**1.4)*(q.s<0&&!q.pair?C.copied:1),c0=q.jc/(m-1),x=q.swap&&u>1.62?q.swap:q.tint;C.rope.set(i,P,m,v=>r*(1-.34*p*Math.exp(-(((v-c0)*q.len/.0062)**2))),x);
        const f=ss(u,2.3+.4*q.late,2.62+.38*q.late)*(1-ss(u,5.1,5.5)),b=ss(u,1.9,2.2)*(1-ss(u,5.4,5.7));if(b>.01&&C.kinAt[i]){const K=C.kinAt[i];Q.identity();C.kin.setMatrixAt(i,M.compose(A.copy(K).add(B.set(q.s*thick*.75*g,0,0)),Q,S.setScalar(thick*.62*b)));
          if(f>.02){const O=pl[q.s>0?0:1];for(let j=0;j<9;j++){const v=j/8*f,h=4*v*(1-v)*.2;A.copy(O).lerp(K,v);const y=K.y-O.y,z=K.z-O.z;A.y+=y*h*1.3;A.z+=z*h*1.3;F[j*3]=A.x;F[j*3+1]=A.y;F[j*3+2]=A.z}C.fib.set(i,F,9,.0021,green)}else C.fib.hide(i)}else{C.kin.setMatrixAt(i,M.makeScale(0,0,0));C.fib.hide(i)}});
      /* the other fibres: some reach past the middle, some feel their way out into the cell. They keep growing and shrinking */
      const grow=ss(u,1.15,2.3)*(1-ss(u,5.6,6.1));SR.forEach((q,i)=>{const O=pl[q.s>0?0:1],cross=i%4<2;if(grow<.02){C.fib.hide(n+i);return}const saw=(t*.33*(.6+q.f)+q.p)%1,l=(u<3?.35+.65*(saw<.8?saw/.8:(1-saw)/.2):.86+.14*Math.sin(t*.8+q.p*9))*grow;
        if(cross&&u>2.05){const f=ss(u,2.1,2.9),rr=mix(.012+.1*q.f,.004+.02*q.f,ss(u,4.9,5.8)),a=q.p*T*3+i,E=-q.s*.035*(1+ss(u,4.2,5)),y=Math.cos(a)*rr,z=Math.sin(a)*rr;for(let j=0;j<9;j++){const v=j/8*l*f,h=Math.sin(Math.min(1,v/.78)*Math.PI/2);F[j*3]=mix(O.x,E,v);F[j*3+1]=O.y+y*h;F[j*3+2]=O.z+z*h}}
        else{const len=(.055+.05*q.f)*l,b=ss(u,2,2.8);A.copy(q.d);A.x=mix(A.x,q.s*Math.abs(A.x)*.7+q.s*.1,b);A.normalize();for(let j=0;j<9;j++){const v=j/8*len;F[j*3]=O.x+A.x*v;F[j*3+1]=O.y+A.y*v+v*v*1.6*(q.p-.5);F[j*3+2]=O.z+A.z*v}}C.fib.set(n+i,F,9,.0012,pale)});
      C.fib.done();C.rope.done();C.kin.instanceMatrix.needsUpdate=true;
      if(bits){const r2=R*.7937;C.bq.forEach((q,i)=>{const s=q.p.x>=0?1:-1;A.copy(q.p).multiplyScalar(R);B.copy(q.p);B.x=q.p.x*1.9-s*.62;const l=B.length();if(l>.86)B.multiplyScalar(.86/l);if(l<.62)B.multiplyScalar(.62/l);B.multiplyScalar(r2);B.x+=s*d;A.lerp(B,ss(d/D,0,.95));A.y+=.004*Math.sin(t*.5+i);A.z+=.004*Math.cos(t*.43+i*2);C.bits.setMatrixAt(i,M.compose(A,q.q,S.setScalar(1)))});C.bits.instanceMatrix.needsUpdate=true}
      return C};
    return C};

  /* a person's 46 chromosomes, ready for mitosis: 92 halves. keep(k, from) can leave some out */
  const even=(i,n)=>{const r=Math.sqrt((i+.5)/n),a=i*2.39996;return[Math.cos(a)*r,Math.sin(a)*r]};
  const crew=({list,core=.1,end=.078,plate=.082,grow=1,tint=tone}={})=>{const K=list||[...Array(46)].map((_,i)=>[i>>1,i&1]),n=K.length,O=K.map((_,i)=>i).sort((a,b)=>SIZE[K[a][0]][0]-SIZE[K[b][0]][0]),L=[];/* the smallest stand in the middle of the line, as they do in life */
    K.forEach(([k,from],i)=>{const[mb,cen]=SIZE[k],p=fib(n,(i*17)%n),r=core*(n<9?.5:.62)*(.55+.45*HN(i,1,9)),e=fib(n,(i*7+3)%n),[y,z]=even(O.indexOf(i),n),a=Math.atan2(z,y)+(HN(i,4,4)-.5)*1.6,c=tint(from,k),d=[HN(i,5,1)-.5,HN(i,6,1)-.5,HN(i,7,1)-.5],de=[HN(i,5,2)-.5,HN(i,6,2)-.5,HN(i,7,2)-.5];
      for(const s of[1,-1])L.push({k,from,i,s,len:mb*LONG*grow,cen,A:[p[0]*r,p[1]*r,p[2]*r],C:[0,y*plate,z*plate],E:[e[0]*end*.45,e[1]*end*.6,e[2]*end*.6],da:d,dc:[0,Math.cos(a),Math.sin(a)],de,tint:c})});return L};
  /* the four strands of each pair on the list, for the first division of meiosis. One strand of each chromosome has swapped its far part with its partner.
     flip(k) says which side the mother's goes to, and same names a pair that goes the same way by mistake */
  const pairs=({list,plate=.075,core=.1,end=.07,grow=1,flip=k=>HN(k,9,4)>.5?1:-1,same=-1,R=.2}={})=>{const n=list.length,O=[...list.keys()].sort((a,b)=>SIZE[list[a]][0]-SIZE[list[b]][0]),L=[];list.forEach((k,i)=>{const[mb,cen]=SIZE[k],[y,z]=n<4?[[0,0],[-.62,.12],[.68,-.1]].slice(n===2?1:0)[O.indexOf(i)]:even(O.indexOf(i),n),a=n<4?(y>0?.35:Math.PI-.35):Math.atan2(z,y)+(HN(k,4,4)-.5)*1.2,dc=v3(0,Math.cos(a),Math.sin(a)),b=fib(n+1,(i*5+1)%(n+1)),u=cen<.45?cen+(1-cen)*(.4+.35*HN(k,2,7)):.76,g=flip(k),d=v3(HN(k,5,1)-.5,HN(k,6,1)-.5,HN(k,7,1)-.5).normalize();
      for(const from of[0,1]){const sg=k===same?1:from?-g:g,e=fib(n+1,(i*3+from+2)%(n+1)),A0=fib(2*n+1,(i*7+from*(n+1)+2)%(2*n+1)),c=[tone(0,k),tone(1,k)],x0=from?-g:g,E=[e[0]*end*.5,(n<4?y*.055:e[1]*end*.62),(n<4?z*.05:e[2]*end*.62)],de=v3(HN(k,5,2)-.5,HN(k,6,2)-.5,HN(k,7,2)-.5).normalize();
        for(const j of[0,1])L.push({k,from,s:sg,pair:1,len:mb*LONG*grow,cen,late:HN(k,3,8),A:v3(...A0).multiplyScalar(core*.55),B:v3(b[0]*core*.5+x0*.008,b[1]*core*.55,b[2]*core*.5),C:v3(x0*.013,y*plate+(k===same&&from?.0:0),z*plate),E:v3(...E),da:d,dc,de,side:v3(1,0,0).cross(dc).multiplyScalar(j?1:1),tint:c[from],swap:j?c[from]:v=>v>u?c[1-from]:c[from],cross:j?null:[u,v3(-x0*.023,0,0),1]})}});return L};
  /* meiosis from w = 0 to 11.7: the first division up to 6, and then both new cells divide again, the other way */
  const quad=(o={})=>{const L=pairs(o),R=.2,D=.168,C=cell(L,{close:0,D,core:o.core||.1,end:.07,bits:o.bits??34,fibres:o.fibres??40}),f=.7937,turn=new THREE.Quaternion().setFromAxisAngle(v3(0,0,1),Math.PI/2),back=turn.clone().invert(),n=o.list.length;
    const two=[1,-1].map(s=>{const l=[];L.filter(q=>q.s===s).forEach((q,i)=>{const z=i>>1,[y,x]=n<4?[[-.7,.7,0][z]*.05,.012*(z-1)]:even(z,n).map(v=>v*.055),a=n<4?(z?0:Math.PI):Math.atan2(x,y),e=fib(n+1,(z*3+i%2)%(n+1)),g=(i%2?1:-1)*(HN(q.k,s,31)>.5?1:-1);l.push({k:q.k,from:q.from,len:q.len,cen:q.cen,s:g,late:HN(q.k,s,8),A:q.E.clone().applyQuaternion(back),C:v3(0,y,x),E:v3(e[0]*.028,e[1]*.036,e[2]*.036),da:q.de.clone().applyQuaternion(back),dc:v3(0,Math.cos(a),Math.sin(a)),de:v3(HN(q.k,s,5)-.5,HN(q.k,s,6)-.5,HN(q.k,s,7)-.5),tint:q.swap,bow:q.bow.clone().multiplyScalar(.45).applyQuaternion(back),keep:1,off:q.side.clone().applyQuaternion(back)})});
        const c=cell(l,{whole:0,R:R*f,D:D*f,core:.075,end:.06,pole:.1,far:.026,bits:Math.round((o.bits??34)*.6),fibres:Math.round((o.fibres??40)*.6)});c.G.position.x=s*D;c.G.quaternion.copy(turn);return c});
    const S={one:C,two,G:parts(G=>G.add(C.G)),H:parts(G=>two.forEach(c=>G.add(c.G)))};
    S.draw=(q,w,t)=>{const x=ss(w,5.95,6.25);if(x<1){C.go(Math.min(w,6.3),t);put(S.G,q.p,q.d,q.a*(1-x*x),1,q.q)}if(x>0){for(const c of two)c.go(Math.max(1.25,w-4.75),t);put(S.H,q.p,q.d,q.a*Math.sqrt(x),1,q.q)}};return S};
  /* go through [seconds, u] pairs */
  const pace=(t,W)=>{for(let i=1;i<W.length;i++)if(t<=W[i][0]){const[a,x]=W[i-1],[b,y]=W[i];return mix(x,y,(t-a)/(b-a))}return W[W.length-1][1]};
  const fade=(t,all,s=.6)=>Math.min(ss(t,0,s),1-ss(t,all-s,all));
  /* words that never move and are never left out */
  const ink=(o,t,p,size,c='#fff',a=1)=>{const q=o.scr(p);if(!q.ok||size<5||a<.02)return;g.save();g.globalAlpha=o.a*a;g.font=`600 ${size}px Archivo,system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#060f22c0';g.strokeText(t,q.x,q.y);g.fillStyle=c;g.fillText(t,q.x,q.y);g.restore()};
  const wide=()=>W-LX>520;
  return{SIZE,LONG,MUM,DAD,GREEN,tone,ropes,flesh,skin,body,cell,crew,pairs,quad,pace,fade,ink,wide,mix,even}})();
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace,fit,turned,say,under}=IDEA,{ropes,flesh,skin,cell,crew,pace,fade,ink,mix,MUM,DAD,GREEN,SIZE,LONG}=SPLIT,own={},get=(k,f)=>own[k]||(own[k]=f());
  /* a whole human cell, and one drawing of it for every scene that needs one */
  const whole=()=>get('whole',()=>{const s={};s.G=parts(G=>{s.C=cell(crew());G.add(s.C.G)});return s});
  const run=(o,u,y=0,x=0,k=1.32,m=1.7,up=0)=>{const q=turned(fit(o,k,m,up),y,x),s=whole();s.C.go(u,o.t);put(s.G,q.p,q.d,q.a,1,q.q);return[q,s.C]};
  const REAL='A drawing worked out from typical sizes, with 46 chromosomes of real human lengths. The colours are added: warm for the mother’s chromosomes, cool for the father’s.';

  const HOUR='The timing is squeezed: in life this takes minutes.';
  /* one stretch of the division, from the pairs in W, seen k times as large. more(q, C, t) adds names */
  const stage=(W,k,m,y,note,more,still,x=.16)=>({solo:1,bare:2,get wide(){return 5e-5/(SPLIT.wide()?k:m)},still,note,draw(o){const all=W[W.length-1][0],t=o.t%all,[q,C]=run({...o,a:o.a*fade(t,all)},pace(t,W),y+.16*Math.sin(o.t*.25),x,k,m);more({...q,a:o.a},C,t)}});
  const P=v3(),pole=(q,C,s)=>{C.pole(s,C.u,P);return q.at(P.x,P.y,P.z)};

  return{
  /* ---------- the whole of mitosis ---------- */
  mdivide:{solo:1,bare:2,get wide(){return 5e-5/(SPLIT.wide()?1.4:1.7)},still:13.6,note:REAL+' In life it takes about an hour.',
    W:[[0,.6],[2,1],[5.5,2],[9.5,3.1],[12.5,3.95],[16,5],[20,6.1],[23.6,7]],STEP:[[1,'The DNA has been copied'],[2,'The threads pack up'],[3,'Fibres catch the chromosomes'],[3.97,'All in line'],[5,'The copies are pulled apart'],[6,'The cell pinches in two'],[9,'Two cells with the same DNA']],
    draw(o){const t=o.t%24.6,u=pace(t,this.W),[q]=run({...o,a:o.a*fade(t,24.6)},u,.26*Math.sin(o.t*.2)+.3,.18,1.4,1.7);under({...q,a:o.a},this.STEP.find(s=>u<=s[0])[1])}},

  /* ---------- a fertilised egg becoming 64 cells ---------- */
  mdouble:{solo:1,bare:2,wide:1.75e-4,still:11.4,note:'A simple model: each round, every cell splits, and the cells push each other into place. Real cells soon stop dividing all at once. The days are typical ones.',
    DAY:['The fertilised egg','Day 1: 2 cells','Day 2: 4 cells','Day 3: 8 cells','Day 4: 16 cells','32 cells','Day 5: 64 cells or more'],
    build(){const s={P:[[v3()]],r:k=>.3*2**(-k/3)};for(let k=0;k<6;k++){const p=s.P[k],r=s.r(k+1),n=p.length,q=[];for(let i=0;i<n;i++){const d=fib(n<3?7:n,(i*5+k*2)%Math.max(n,3));q[i]=p[i].clone().add(v3(d[0]*r*.5,d[1]*r*.5,d[2]*r*.5));q[i+n]=p[i].clone().add(v3(-d[0]*r*.5,-d[1]*r*.5,-d[2]*r*.5))}
          const d=v3();for(let it=0;it<130;it++){for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){d.copy(q[i]).sub(q[j]);const l=d.length()||1e-4,h=r*1.86-l;if(h>0){d.multiplyScalar(h*.42/l);q[i].add(d);q[j].sub(d)}}for(const v of q){v.multiplyScalar(.985);const l=v.length(),m=.375-r;if(l>m)v.multiplyScalar(m/l)}}s.P.push(q)}
        s.G=parts(G=>{const m=skin('#ffc9a0',.8,.13,1.7);s.B=[...Array(64)].map(()=>mesh(G,SPH,m));s.N=many(G,SPS,mat('#ffd36a',{roughness:.4,emissive:'#7a4a10',emissiveIntensity:.4}),64);mesh(G,SPH,skin('#a9d4ff',.6,.02,3),null,.415);mesh(G,SPH,skin('#a9d4ff',.35,.01,3),null,.385)});return s},
    draw(o){const q=turned(fit(o,.9,.98,.045),o.t*.12,.15),S=get('double',()=>this.build()),E=2.3,all=E*7+.8,t=o.t%all,k=Math.min(6,Math.floor(t/E)),f=k?ss(t-k*E,0,1.15):1,n=2**k,h=n/2,p=S.P[k],p0=S.P[Math.max(0,k-1)],r=k?mix(S.r(k-1),S.r(k),f):S.r(0),v=v3();
      S.B.forEach((b,i)=>{b.visible=i<n;if(i<n){v.copy(k?p0[i%h]:p[0]).lerp(p[i],f);b.position.copy(v);b.scale.setScalar(r)}set(S.N,i,v.x,v.y,v.z,i<n?r*.33:0)});S.N.instanceMatrix.needsUpdate=true;put(S.G,q.p,q.d,q.a*fade(t,all),1,q.q);under(q,this.DAY[k])}},

  /* ---------- a day in the life of a cell ---------- */
  mcycle:{solo:1,bare:1,still:9,note:'Typical times for a fast-growing human cell. The hand slows down while the cell divides, so that you can see it. Only four of the 46 chromosomes are drawn.',
    P:[['Growing','11 hours',11,'#5fa8ff'],['Copying its DNA','8 hours',8,'#ffb93d'],['Checking','4 hours',4,'#a98bff'],['Mitosis','1 hour',1,'#7df0a8']],T:[[0,0],[4,11],[8.4,19],[11,23],[17,24],[18,24]],
    build(){const s={};s.G=parts(G=>{let a=0;for(const[,,h,c]of this.P){const b=h/24*T-.03,m=mat(c,{roughness:.4,emissive:c,emissiveIntensity:.18});mesh(G,new THREE.TorusGeometry(.4,.021,12,Math.ceil(b*20),b),m).rotation.z=Math.PI/2-(a+h)/24*T+.015;a+=h}s.H=new THREE.Group();ball(s.H,[0,.4,0],.036,mat('#fff',{roughness:.25}));glow(s.H,'#fff',.16,.7,[0,.4,0]);G.add(s.H)});
        s.C=cell(crew({list:[[0,0],[0,1],[9,0],[9,1]],grow:1.15,core:.095,plate:.045}),{fibres:26,bits:22,skinny:.0032});s.K=parts(G=>G.add(s.C.G));return s},
    draw(o){const q=turned(fit(o,.98,1.12,.02),.1*Math.sin(o.t*.3)),S=get('cycle',()=>this.build()),all=18,t=o.t%all,h=pace(t,this.T),u=h<23?.5:pace(t,[[11,1],[12.4,2.1],[13.6,3.4],[14.2,4],[15.4,5],[17,6.7]]),C=S.C;C.copied=ss(h,11,19);S.H.rotation.z=-h/24*T;C.go(u,o.t);const a=q.a*fade(t,all,.4);put(S.G,q.p,q.d,q.a,1,q.q);put(S.K,q.p,q.d*(.8+.2*ss(h,0,20))*1.05,a,1,q.q);
      let b=0,now=h<11?0:h<19?1:h<23?2:3;this.P.forEach(([n,d,w],i)=>{const m=(b+w/2)/24*T;b+=w;if(i!==now)return;ink(q,n,q.at(0,q.low+.035,0),SPLIT.wide()?17:15,'#ffe48a');ink(q,d,q.at(0,q.low-.02,0),SPLIT.wide()?14:13,'#cfe0ff')})}},

  /* ---------- one chromosome, copied ---------- */
  mcopies:{solo:1,bare:2,get wide(){return 6.4e-6/(SPLIT.wide()?1:1.15)},still:9.5,note:'Simplified. The DNA is really copied while it is still a loose thread, before it packs up like this. The rings are drawn far too big, and a real chromosome has very many.',
    build(){const s={P:new Float32Array(50*3),a:new THREE.Color('#ffc34f'),b:new THREE.Color('#ffd277')};s.G=parts(G=>{s.R=ropes(G,2,50,20,flesh(),7);const m=mat('#ff8f6b',{roughness:.35,emissive:'#6a2410',emissiveIntensity:.4});s.O=[-.31,-.22,-.13,-.02,.09,.2,.3].map(y=>{const q=mesh(G,new THREE.TorusGeometry(1,.075,10,48).rotateX(Math.PI/2),m);q.y=y;return q});s.K=[-1,1].map(()=>mesh(G,SPH,mat('#eaffd0',{roughness:.3,emissive:'#8adf70',emissiveIntensity:.35})))});return s},
    draw(o){const q=turned(fit(o,.94,1.05,.03),.5*Math.sin(o.t*.35),.08),S=get('copies',()=>this.build()),t=o.t%14,r=.062,c=.44,n=50,A=S.a,B=S.b,a=q.a*fade(t,14);
      [-1,1].forEach((s,i)=>{for(let j=0;j<n;j++){const v=j/(n-1),y=(.5-v)*.76,w=ss(t,2.4+3.2*Math.min(Math.abs(v-.22),Math.abs(v-.75))*3.2,3.4+3.2*Math.min(Math.abs(v-.22),Math.abs(v-.75))*3.2),x=s*w*(r*.99*(1-.3*Math.exp(-(((v-c)/.05)**2)))+.028*ss(Math.abs(v-c),.2,.5));S.P.set([x,y+.004*Math.sin(v*9+t),.012*Math.sin(v*6+i)*w],j*3)}S.R.set(i,S.P,n,v=>r*(1-.36*Math.exp(-(((v-c)/.045)**2))),i?B:A)});S.R.done();
      const g=ss(t,7,8.2);S.O.forEach((b,i)=>{const w=ss(g,i*.08,i*.08+.4),v=.5-b.y/.76,f=1+.42*ss(Math.abs(v-c),.2,.5);b.visible=w>.01;b.position.set(0,b.y,0);b.scale.set(r*2.08*f*w+1e-4,r*w,r*1.16*w+1e-4)});S.K.forEach((k,i)=>{k.position.set((i?1:-1)*r*1.24,(.5-c)*.76,0);k.scale.set(.016*ss(t,8.4,9.2)+1e-4,.034*ss(t,8.4,9.2)+1e-4,.034*ss(t,8.4,9.2)+1e-4)});put(S.G,q.p,q.d,a,1,q.q);
      if(t>8.4&&t<13.6)say(q,'Rings hold the halves together',q.at(SPLIT.wide()?.31:.26,.36,0),0,'#ffb79c');if(t>9.2&&t<13.6)say(q,'Handle for the fibres',q.at(-.2,.06,0),0,'#d9ffb8');under(q,t<2.6?'One chromosome':t<7?'It is copied':'Still one chromosome, now with two halves')}},

  /* ---------- the stages, one by one ---------- */
  mpack:stage([[0,.95],[1.2,1.02],[8,2],[10,2.04]],1.95,2.2,.1,REAL,(q,C,t)=>{if(C.u>1.35)say(q,'Centrosome',pole(q,C,1),-17,'#ffe96b');say(q,'Nucleus',q.at(-.075,-.1,0),14,'#d6c6ff');under(q,C.u<1.4?'Loose threads':'Short, thick chromosomes')},6.6),
  mcatch:stage([[0,1.95],[2,2.25],[8.5,3],[10.5,3.2]],1.85,2.1,.2,REAL+' The fibres are bundles, drawn thicker than life.',(q,C,t)=>{say(q,'Centrosome',pole(q,C,-1),-20,'#ffe96b');under(q,C.u<2.35?'The nucleus comes apart':C.u<2.9?'Fibres find the chromosomes':'Every one is caught from both sides')},4.6),
  mlineup:{solo:1,bare:2,get wide(){return 5e-5/(SPLIT.wide()?1.85:2.1)},still:5,note:REAL+' The late one is an example.',
    draw(o){const t=o.t%11,s=whole(),late=s.C.L.filter(q=>q.k===5&&q.from===1),u=mix(3.25,3.9,t/11),slow=u-pace(t,[[0,2.05],[3,2.2],[7.2,3.05],[8,3.25],[11,3.9]]);for(const q of late){q.slow=slow;q.stray=q.stray||v3(-.075,.075,.05)}const[q]=run({...o,a:o.a*fade(t,11)},u,.75+.2*Math.sin(o.t*.25),.16,1.85,2.1),K=s.C.kinAt[s.C.L.indexOf(late[0])],p=q.at(K.x,K.y,K.z);for(const q of late){q.slow=0;delete q.stray}
      const n={...q,a:o.a};if(t>.7&&t<7.4)say(n,'Not attached yet',p,-26,'#ff9d92');under(n,t<7.4?'One is missing, so the rest wait':'All attached: go')}},
  mapart:stage([[0,3.85],[1.6,3.98],[8.5,5],[10,5.2]],1.75,2,.2,REAL+' '+HOUR,(q,C)=>{if(C.u>4.4){say(q,'46',q.at(-C.px(C.u)+.05,.115,0),0,'#ffe48a');say(q,'46',q.at(C.px(C.u)-.05,.115,0),0,'#ffe48a')}under(q,C.u<4.02?'Halves still joined':C.u<4.5?'The halves let go':'One full set to each end')},5.8),

  /* ---------- how a fibre pulls. 1 unit is 240 nanometres ---------- */
  mpull:{solo:1,bare:2,wide:2.3e-7,still:4.6,note:'Shown at about its real speed, one micrometre a minute. The fibre is drawn to scale. The grip and the chromosome are simplified, and a human chromosome is held by about nine fibres on each side.',
    build(){const s={n:30};s.G=parts(G=>{const g=new THREE.SphereGeometry(1,12,9);s.a=many(G,g,mat('#54cf8c',{roughness:.45}),s.n*13);s.b=many(G,g,mat('#b4f5cd',{roughness:.45}),s.n*13);s.J=new THREE.Group();G.add(s.J);/* the chromosome is a heap of spools of DNA, each 11 nanometres wide */const n=2300,H=many(s.J,g,mat('#fff',{roughness:.5}),n),c1=new THREE.Color('#ffb545'),c2=new THREE.Color('#ff8f4a');for(let i=0;i<n;i++){const p=fib(n,i),r=.88+.16*HN(i,1,1)+.1*fbm(p[0]*3+5,p[1]*3,p[2]*3);set(H,i,.5+p[0]*.33*r+.012*HN(i,2,1),p[1]*.35*r+.012*HN(i,3,1),p[2]*.3*r,.0225);H.setColorAt(i,new THREE.Color().copy(c1).lerp(c2,HN(i,4,1)).multiplyScalar(.8+.3*HN(i,5,1)))}mesh(s.J,SPH,mat('#dfffb8',{roughness:.35,transparent:true,opacity:.9}),[.175,0,0],[.03,.15,.15]);const m=mat('#ff8fc4',{roughness:.4});for(let i=0;i<11;i++){const a=i/11*T,c=Math.cos(a),d=Math.sin(a);rod(s.J,[.16,c*.125,d*.125],[.02,c*.112,d*.112],.0055,m);rod(s.J,[.02,c*.112,d*.112],[-.075,c*.062,d*.062],.0055,m);ball(s.J,[-.078,c*.06,d*.06],.013,m,SPS);ball(s.J,[.02,c*.112,d*.112],.008,m,SPS)}});return s},
    draw(o){const q=turned(fit(o,.95,1.08,.02),.32+.1*Math.sin(o.t*.3),.12),S=get('pull',()=>this.build()),t=o.t%11,e=.26-t*.0735,D=8/240,R=11.2/240;let k=0;for(let i=0;i<S.n;i++)for(let j=0;j<13;j++,k++){const a=j/13*T,c=Math.cos(a),d=Math.sin(a);for(const[h,I]of[[0,S.a],[.5,S.b]]){const x=-.62+(i+h+j*3/13/2)*D,s=(x-e)/D+.5*Math.sin(j*2.4+t*2);let X=x,Y=R,z=.0102;if(s>0){const b=.42,n=Math.min(s,4.4);/* the strand bends outwards, and then its pieces float off */X=e+(x-e)*0+Math.sin(n*b)/b*D+(x-e-s*D);Y=R+(1-Math.cos(n*b))/b*D;if(s>4.4){const f=s-4.4;X+=f*D*.35;Y+=f*D*(1+.4*Math.sin(j*5+i));z*=1-ss(f,2,7)}}set(I,k,X,Y*c,Y*d,z)}}
      S.a.instanceMatrix.needsUpdate=S.b.instanceMatrix.needsUpdate=true;S.J.position.x=e;put(S.G,q.p,q.d,q.a*fade(t,11),1,q.q);say(q,'Fibre',q.at(-.42,.075,0),-8,'#b4f5cd');say(q,'Its end peels away',q.at(e+.03,.17,0),-16,'#b4f5cd');say(q,'Grip',q.at(e+.03,-.16,0),14,'#ffb3d8');if(t<8)say(q,'Chromosome',q.at(e+.5,-.02,.3),0,'#fff');under(q,'The chromosome rides the shrinking end')}},

  /* ---------- in two ---------- */
  msplit:stage([[0,4.7],[5.5,5.86],[9.5,6.8],[11,7]],1.4,1.65,.2,REAL+' '+HOUR,(q,C)=>{if(C.hide.waist>.012&&C.u<5.84)say(q,'Belt of protein',q.at(0,C.hide.waist,0),-20,'#ffb79c');if(C.u>6.35)for(const s of[-1,1])say(q,'New nucleus',q.at(s*C.D,-.085,0),16,'#d6c6ff');under(q,C.u<5.84?'The belt tightens':'Two cells')},3.2),
  mplate:{solo:1,bare:2,get wide(){return 5e-5/(SPLIT.wide()?1.25:1.5)},still:6.6,note:'A simplified plant cell with 10 chromosomes, the number in thale cress. The bubbles are drawn too big, and the green parts and the water store are left out.',
    build(){const s={};s.C=cell(crew({list:[0,1,2,3,4].flatMap(k=>[[k,0],[k,1]]),plate:.062,core:.095}),{plain:1,nose:1,D:.135,bits:0,fibres:60});s.G=parts(G=>{G.add(s.C.G);const w=[.27,.2,.17],m=mat('#8fdc8a',{roughness:.5}),e=[];for(const y of[-1,1])for(const z of[-1,1]){e.push([[-w[0],y*w[1],z*w[2]],[w[0],y*w[1],z*w[2]]])}for(const x of[-1,1])for(const y of[-1,1]){e.push([[x*w[0],y*w[1],-w[2]],[x*w[0],y*w[1],w[2]]],[[x*w[0],-w[1],y*w[2]],[x*w[0],w[1],y*w[2]]])}for(const[a,b]of e)limb(G,a,b,.0075,m);
          mesh(G,new THREE.BoxGeometry(w[0]*2,w[1]*2,w[2]*2),mat('#7fd08a',{transparent:true,opacity:.11,depthWrite:false,side:THREE.DoubleSide,roughness:.4}));s.V=[];const h=.0135;for(let y=-w[1]+h;y<w[1];y+=h*1.72)for(let z=-w[2]+h;z<w[2];z+=h*1.72)s.V.push([y,z,Math.hypot(y/w[1],z/w[2])/1.414,HN(y*9,z*9,1)]);s.I=many(G,SPS,mat('#d8ffb0',{roughness:.35}),s.V.length);s.W=mesh(G,new THREE.BoxGeometry(.011,1,1),mat('#a6e08e',{roughness:.5,transparent:true,opacity:.96}));s.w=w});return s},
    draw(o){const q=turned(fit(o,1.25,1.5,.03),.5+.14*Math.sin(o.t*.25),.2),S=get('plate',()=>this.build()),t=o.t%13,u=pace(t,[[0,3.7],[1,4],[4,5.1],[9,5.9],[12,7],[13,7]]);S.C.go(u,o.t);S.V.forEach(([y,z,r,h],i)=>{const a=4+r*5+h*.5,f=ss(t,a-1.1,a),x=(h>.5?1:-1)*(1-f)*.09;set(S.I,i,x,y*(.55+.45*f),z*(.55+.45*f),f>0?.0098*Math.min(1,f*3)*(1-ss(t,a+1.2,a+3)):0)});S.I.instanceMatrix.needsUpdate=true;const g=ss(t,5,10.2);S.W.scale.set(ss(g,0,.1)+1e-3,2*S.w[1]*g+1e-3,2*S.w[2]*g+1e-3);S.W.visible=g>.02;put(S.G,q.p,q.d,q.a*fade(t,13),1,q.q);
      if(t>4.6&&t<9.6)say(q,'New wall',q.at(0,.08+.12*g,0),-16,'#d8ffb0');under(q,t<3.6?'A plant cell pulls its copies apart':t<10?'Bubbles gather and join in the middle':'Two cells with a wall between them')}},

  /* ---------- six cells on a slide, as under an old microscope ---------- */
  mstain:{solo:1,bare:1,still:5,note:'Drawn here in the style of the time, not copied from Flemming’s book. Salamander cells have 24 chromosomes.',
    S:[[1.02,'Resting'],[1.75,'Threads appear'],[2.6,'The nucleus is gone'],[3.8,'In line'],[4.75,'Drawn apart'],[6.05,'Two new cells']],
    build(){const s={};s.G=parts(G=>{mesh(G,new THREE.BoxGeometry(1.12,.74,.02),mat('#f1e7cf',{roughness:.9,emissive:'#f1e7cf',emissiveIntensity:.25}),[0,0,-.09]);const ink0=new THREE.Color('#43205f'),L=()=>crew({list:[...Array(24)].map((_,i)=>[i>>1,i&1]),grow:1.05,tint:()=>ink0,plate:.07});this.S.forEach(([u],i)=>{const c=cell(L(),{fibres:22,bits:0,wall:'#7a5638',D:.15});c.rope.material=new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,map:c.rope.material.map});c.fib.material=mat('#fff',{color:'#8a6a4a',transparent:true,opacity:.5});c.hide.material.uniforms.s.value.set(.75,.06,1.6,0);c.env.forEach(e=>{e.material.uniforms.c.value.set('#8a5a78')});c.go(u,i);c.kin.visible=c.belt.visible=false;c.cen.forEach(q=>q.visible=false);const p=[(i%3-1)*.345,(i<3?.17:-.17),0];c.G.position.set(...p);c.G.scale.set(i>4?.52:.68,i>4?.52:.68,.3);c.G.rotation.z=[.1,-.3,.4,.2,-.15,.12][i];G.add(c.G)});s.O=mesh(G,new THREE.TorusGeometry(.158,.004,8,72),mat('#b5482f',{roughness:.6}))});return s},
    draw(o){const q=turned(fit(o,.92,1),.16*Math.sin(o.t*.3),.03),S=get('stain',()=>this.build()),k=Math.floor(o.t/2.2)%6;S.O.position.set((k%3-1)*.345,(k<3?.17:-.17),.02);put(S.G,q.p,q.d,q.a,1,q.q);under(q,this.S[k][1])}},

  /* ---------- a mistake ---------- */
  mwrong:{solo:1,bare:2,get wide(){return 5e-5/(SPLIT.wide()?1.4:1.7)},still:12,note:REAL+' The mistake, in pink, is an example.',
    build(){const s={},pink=new THREE.Color('#ff4f86'),L=crew();for(const q of L)if(q.k===6&&!q.from){q.tint=pink;q.bad=1;if(q.s<0){q.s=1;q.lag=.18;q.E[1]*=-1}q.C=[0,.03,.075]}s.G=parts(G=>{s.C=cell(L);G.add(s.C.G)});s.i=L.findIndex(q=>q.bad);return s},
    draw(o){const q=turned(fit(o,1.4,1.7),.32+.16*Math.sin(o.t*.25),.16),S=get('wrong',()=>this.build()),t=o.t%15,u=pace(t,[[0,3.3],[2,3.95],[7,5.1],[10,6],[13,7],[15,7]]),C=S.C;C.go(u,o.t);put(S.G,q.p,q.d,q.a*fade(t,15),1,q.q);const K=C.kinAt[S.i];if(u<5.4)say(q,'Both halves go one way',q.at(K.x,K.y,K.z),-26,'#ff9dbd');if(u>5.9){say(q,'45 chromosomes',q.at(-C.D,.17,0),-14);say(q,'47 chromosomes',q.at(C.D,.17,0),-14,'#ff9dbd')}under(q,u<4?'All in line, but one is held wrongly':u<5.9?'One chromosome fails to share':'Neither cell has the right number')}},

  /* ---------- a fly's egg: thousands of nuclei in one cell. 1 unit is 0.6 mm ---------- */
  mfly:{solo:1,bare:2,wide:6.2e-4,still:18.6,note:'A model that splits every nucleus in turn, 13 times. In a real egg some nuclei stay inside, and the last rounds are slower.',
    build(){const s={N:13},n=2**13,F=[...Array(n)].map((_,i)=>fib(n,i).map((v,a)=>v+.018*(HN(i,a,3)-.5))),L=[[...Array(n).keys()]];s.P=[new Float32Array([0,0,0])];let G0=L;for(let k=0;k<13;k++){const next=[],P=new Float32Array(2**(k+1)*3);for(const g of G0){const lo=[9,9,9],hi=[-9,-9,-9];for(const i of g)for(let a=0;a<3;a++){const v=F[i][a]*(a?1:2.6);lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v)}let a=0;for(let b=1;b<3;b++)if(hi[b]-lo[b]>hi[a]-lo[a])a=b;g.sort((x,y)=>F[x][a]-F[y][a]);const h=g.length/2;next.push(g.slice(0,h),g.slice(h))}
          next.forEach((g,i)=>{let x=0,y=0,z=0;for(const j of g){x+=F[j][0];y+=F[j][1];z+=F[j][2]}const l=Math.hypot(x,y,z)/g.length,f=ss(k,1,8),d=mix(1,1/Math.max(l,.05),f)/g.length*(.3+.7*f);P.set([x*d,y*d,z*d],i*3)});s.P.push(P);G0=next}
        s.G=parts(G=>{const b=new THREE.BufferGeometry();s.q=new THREE.BufferAttribute(new Float32Array(n*3),3);s.v=new THREE.BufferAttribute(new Float32Array(n*2),2);b.setAttribute('position',s.q);b.setAttribute('v',s.v);const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},k:{value:1},f:{value:3},px:{value:1}},transparent:true,depthWrite:false,vertexShader:'attribute vec2 v;varying vec3 q;uniform float k,f,px;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*(position/vec3(.1764,.0324,.0324)));float e=dot(n,normalize(-m.xyz));q=vec3(v.y,mix(1.,smoothstep(-.1,.45,e),v.x>9.?0.:step(.13,length(position.yz)/sqrt(max(.02,1.-position.x*position.x/.1764)))),0.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,mod(v.x,10.)*px*k*f/max(.05,-m.z));}',
            fragmentShader:'varying vec3 q;uniform float a;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);float l=.55+.45*sqrt(max(0.,1.-r))-.25*(u.x*.5+u.y*.8);vec3 c=mix(vec3(.35,.72,1.),vec3(1.,.86,.36),q.x);gl_FragColor=vec4(c*l,a*(.08+.92*q.y)*(1.-smoothstep(.75,1.,r)));}'});m.userData.big=1;s.m=m;s.D=new THREE.Points(b,m);s.D.frustumCulled=false;G.add(s.D);mesh(G,SPH,skin('#ffe2b0',.7,.07,2),null,[.44,.2,.2])});return s},
    draw(o){const q=turned(fit(o,1,1.1,.02),.25*Math.sin(o.t*.2),.12),S=get('fly',()=>this.build()),E=1.45,all=13*E+3,t=o.t%all,k=Math.min(12,Math.floor(t/E)),f=t>=13*E?9:(t-k*E)/E,A=S.P[k],B=S.P[k+1],n=2**k,X=[.42,.18,.18],r=.033*2**(-Math.max(0,k-3)*.22);
      for(let i=0;i<n;i++){/* each round starts at the two ends, and a wave runs to the middle */const w=k>6?.35*(1-Math.min(1,Math.abs(A[i*3]))):0,v=ss(f,.18+w,.62+w),hot=ss(f,w,.2+w)*(1-ss(f,.6+w,.95+w));for(let c=0;c<2;c++){const j=i*2+c,s=v>0?1:c?0:1;for(let a=0;a<3;a++)S.q.array[j*3+a]=mix(A[i*3+a],B[j*3+a],v)*X[a];S.v.array[j*2]=s*r*(1-.2*v)+(k<7?10:0);S.v.array[j*2+1]=hot}}
      S.q.needsUpdate=S.v.needsUpdate=true;S.D.geometry.setDrawRange(0,n*2);S.m.uniforms.px.value=2*q.d*V;put(S.G,q.p,q.d,q.a*fade(t,all),1,q.q);const c=f>.55?2*n:n,z=Math.round(Math.log2(c));under(q,`${c.toLocaleString('en')} ${c===1?'nucleus':'nuclei'}`,'#ffe48a',z?`After ${z} round${z>1?'s':''}`:'At the start')}},
}})());
