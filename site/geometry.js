/* The 3D scenes of the Geometry page. Each has the same shape as those in ideas.js: 1 unit across, y up, with the reader on the +z side.
   Everything here is worked out from the shapes themselves. There are no data files. */
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace}=IDEA,GOLD='#ffd84a',BLUE='#5fb4ff',CORAL='#ff7d6b',MINT='#5fd6b0',PALE='#dfe9f7',own={};
  /* a scene's own parts, made the first time it is shown */
  const get=(k,f)=>own[k]||(own[k]=f());
  const turned=(o,y,x=0)=>o.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,0)));
  /* points of a scene that has been turned */
  const from=(o,q)=>(x,y,z)=>v3(x,y,z).multiplyScalar(o.d).applyQuaternion(q).add(o.p);
  const say=(o,t,p,dy=0,c='#fff',pr=9e5)=>{if(o.a>.9)o.lab(t,p,dy,pr,0,c)};
  /* the edges of a solid as thin rods, with a ball at each corner */
  const frame=(G,geo,r,m,dots=1)=>{const p=new THREE.EdgesGeometry(geo).attributes.position,seen=new Set();for(let i=0;i<p.count;i+=2){const A=[p.getX(i),p.getY(i),p.getZ(i)],B=[p.getX(i+1),p.getY(i+1),p.getZ(i+1)];rod(G,A,B,r,m);for(const q of[A,B]){const k=q.map(v=>v.toFixed(3)).join();if(!seen.has(k)&&seen.add(k))ball(G,q,r*dots,m,SPS)}}};
  const glass=(c,o)=>mat(c,{transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide,roughness:.25});
  /* a filled shape on the overlay */
  const fill=(o,P,c,a)=>{const Q=P.map(o.scr);if(Q.some(q=>!q.ok))return;g.save();g.globalAlpha=o.a*a;g.fillStyle=c;g.beginPath();Q.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.fill();g.restore()};
  /* goes from one number to the next, resting at each: K is [[seconds, number], ...] */
  const keys=(K,t)=>{let i=0;while(i<K.length-2&&K[i+1][0]<=t)i++;const[a,u]=K[i],[b,v]=K[i+1];return u+(v-u)*ss(t,a,b)};
  const deg=v=>`${Math.round(v)}°`;

  /* ---------- Pythagoras: 25 blocks that fit the long side's square also fit the other two ---------- */
  const TILES=(()=>{const u=.079,L=[],ox=-2,oy=-1.5;/* the right angle, in blocks from the middle */
    for(let i=0;i<25;i++){const a=i%5+.5,b=Math.floor(i/5)+.5,small=i<9,s=[ox+4-a*.8+b*.6,oy+a*.6+b*.8,Math.atan2(.6,-.8)],k=small?i:i-9,e=small?[ox-.5-k%3,oy+.5+Math.floor(k/3),0]:[ox+.5+k%4,oy-.5-Math.floor(k/4),0];L.push({s,e,small})}
    return{u,L,ox,oy}})();

  /* ---------- a cone cut by a plane: y = m x + c ---------- */
  const CONE={H:.36,T:.55,/* radius over height */
    curve(m,c){const P=[];for(let i=0;i<=360;i++){const f=i/360*T,r=c/(1/this.T-m*Math.cos(f)),y=r/this.T;P.push(Math.abs(y)<=this.H?[r*Math.cos(f),y,r*Math.sin(f)]:null)}return P},
    M:[[0,0],[2.4,0],[3.8,.95],[6.4,.95],[7.8,1/.55],[10.4,1/.55],[11.8,5],[14.6,5],[16,0]],C:[[0,.24],[2.4,.24],[3.8,.17],[6.4,.17],[7.8,.12],[10.4,.12],[11.8,.4],[14.6,.4],[16,.24]]};

  /* ---------- the Menger sponge ---------- */
  const sponge=n=>{let C=[[0,0,0]];for(let k=0;k<n;k++){const N=[],s=1/3**(k+1);for(const c of C)for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)if(!x+!y+!z<2)N.push([c[0]+x*s,c[1]+y*s,c[2]+z*s]);C=N}return C};

  /* ---------- the tesseract: corners are every mix of -1 and 1 in four directions ---------- */
  const HYPER={V:[...Array(16)].map((_,i)=>[0,1,2,3].map(k=>i>>k&1?1:-1)),E:[...Array(16)].flatMap((_,i)=>[0,1,2,3].filter(k=>!(i>>k&1)).map(k=>[i,i|1<<k,k]))};

  return{
  /* ---------- opening view: three of the perfect solids share corners ---------- */
  nested:{solo:1,bare:1,still:3,note:'',
    draw(o){const S=get('nested',()=>parts(G=>{const R=.43;frame(G,new THREE.DodecahedronGeometry(R),.0062,mat(GOLD,{roughness:.35}),2);frame(G,new THREE.BoxGeometry(...[1,1,1].map(()=>2*R/Math.sqrt(3))),.0062,mat(BLUE,{roughness:.35}),1);const t=new THREE.TetrahedronGeometry(R);frame(G,t,.0062,mat(CORAL,{roughness:.35}),1);mesh(G,t,glass(CORAL,.3))}));put(S,o.p,o.d,o.a,1,turned(o,o.t*.16,.12*Math.sin(o.t*.21)))}},

  /* ---------- a point is drawn out into a line, a square and a cube ---------- */
  dimensions:{solo:1,bare:1,still:9,note:'A true point, line or square would be too thin to see, so they are drawn thicker.',
    draw(o){const S=get('dimensions',()=>{const s={};s.G=parts(G=>{s.B=mesh(G,new THREE.BoxGeometry(1,1,1),glass(BLUE,.42));const m=mat(GOLD,{roughness:.35}),w=mat('#fff',{roughness:.3});s.c=[...Array(8)].map(()=>ball(G,[0,0,0],.016,w,SPS));s.e=[...Array(12)].map(()=>mesh(G,CYL,m))});return s}),t=o.t%12,A=.46,x=Math.max(1e-3,ss(t,1.4,3)*A),z=Math.max(1e-3,ss(t,4,5.6)*A),y=Math.max(1e-3,ss(t,6.6,8.2)*A),L=[x,y,z],q=turned(o,.62+o.t*.05,.1);
      S.B.scale.set(x,Math.max(y,.004),z);S.B.visible=z>.01;S.c.forEach((b,i)=>b.position.set((i&1?.5:-.5)*x,(i&2?.5:-.5)*y,(i&4?.5:-.5)*z));let n=0;for(let k=0;k<3;k++)for(let i=0;i<4;i++){const e=S.e[n++],u=[0,1,2].filter(v=>v!==k),P=[0,0,0];P[u[0]]=(i&1?.5:-.5)*L[u[0]];P[u[1]]=(i&2?.5:-.5)*L[u[1]];e.position.set(...P);e.scale.set(.006,L[k],.006);e.rotation.set(k===2?Math.PI/2:0,0,k===0?Math.PI/2:0);e.visible=L[k]>.01}
      put(S.G,o.p,o.d,o.a*Math.min(ss(t,0,.5),1-ss(t,11.4,12)),1,q);say(o,t<1.8?'Point: no size at all':t<4.4?'Line: only length':t<7?'Square: length and width':'Cube: length, width and height',o.at(0,-.455,0),0,'#ffe48a')}},

  /* ---------- how Eratosthenes measured the Earth. The Sun is overhead at Syene, 23.7 degrees north on this ball ---------- */
  shadows:{solo:1,bare:1,still:5,note:'Seen from the side at midsummer noon. The angle is to scale. The sticks and the well are thousands of times too big.',
    draw(o){const R=.45,C=[-.13,-.13],la=24.1*rad,al=la+7.2*rad,S=get('shadows',()=>parts(G=>{const m=mat('#33506e',{roughness:.95}),k=mesh(G,new THREE.SphereGeometry(R,96,64),m,[C[0],C[1],0]);k.rotation.y=-31.5*rad;new THREE.TextureLoader().load('img/earth/relief.jpg',t=>{t.anisotropy=8;m.map=t;m.color.set('#fff');m.needsUpdate=true;dirty=true});const s=mat('#fff',{roughness:.4});for(const a of[al]){const e=v3(Math.cos(a),Math.sin(a),0);rod(G,[C[0]+e.x*R,C[1]+e.y*R,0],[C[0]+e.x*(R+.09),C[1]+e.y*(R+.09),0],.0045,s)}}));put(S,o.p,o.d,o.a,1,o.q);
      const P=(a,r)=>o.at(C[0]+Math.cos(a)*r,C[1]+Math.sin(a)*r,0),top=[C[0]+Math.cos(al)*(R+.09),C[1]+Math.sin(al)*(R+.09)],u=[Math.cos(la),Math.sin(la)],sun=ss(o.t,.2,1.8);
      /* sunlight comes in level with the line from the middle of the Earth through Syene */
      const ray=(x,y,l)=>{const far=.42;trace(o.scr,[o.at(x+u[0]*far,y+u[1]*far,0),o.at(x+u[0]*(far-(far+l)*sun),y+u[1]*(far-(far+l)*sun),0)],GOLD,2,o.a*.9)};
      ray(C[0]+u[0]*R,C[1]+u[1]*R,0);/* past the top of the stick, down to the end of its shadow */const b=top[0]-C[0],c=top[1]-C[1],w=b*u[0]+c*u[1],l=w-Math.sqrt(w*w-(b*b+c*c-R*R));ray(top[0],top[1],l);
      const a=ss(o.t,2,3.2);if(a>0){trace(o.scr,[P(la,R),P(la,R*(1-a))],'#fff',1.6,o.a*.9,[4,5]);trace(o.scr,[P(al,R),P(al,R*(1-a))],'#fff',1.6,o.a*.9,[4,5]);if(a>.95){const Q=[...Array(9)].map((_,i)=>P(la+(al-la)*i/8,R*.62));trace(o.scr,Q,CORAL,3,o.a);say(o,'7.2°',P((la+al)/2,R*.5),0,'#ffb3a8')}}
      say(o,'Syene: no shadow',P(la-.42,R*1.1),0,'#fff');say(o,'Alexandria: a short shadow',o.at(top[0]-.1,top[1]+.05,0),0,'#fff');say(o,'Sunlight',o.at(C[0]+u[0]*(R+.2),C[1]+u[1]*(R+.2)-.04,0),16,'#ffe48a')}},

  /* ---------- the first proof in Euclid's Elements ---------- */
  rulercompass:{solo:1,bare:1,still:10,note:'',
    draw(o){const r=.29,A=[-r/2,-.1],B=[r/2,-.1],top=[0,A[1]+r*Math.sqrt(3)/2],S=get('compass',()=>{const s={};s.G=parts(G=>{const m=mat('#c9d3e2',{metalness:.5,roughness:.3});s.K=new THREE.Group();s.a=mesh(s.K,CYL,m);s.b=mesh(s.K,CYL,m);s.h=ball(s.K,[0,0,0],.016,mat(GOLD,{roughness:.3}),SPS);G.add(s.K);const w=mat('#fff',{roughness:.3});s.D=[A,B,top].map(p=>ball(G,[...p,0],.0105,w,SPS))});return s}),t=o.t%13.5,q=turned(o,-.28+.12*Math.sin(o.t*.3),-.08),at=from(o,q),
      c1=ss(t,1.4,4.6),c2=ss(t,5,8.2),ln=ss(t,.2,1.1),sd=ss(t,8.6,9.8),show=o.a*(1-ss(t,12.9,13.5)),leg=(q,a,b)=>{const u=v3(...a),v=v3(...b);q.position.copy(u).add(v).multiplyScalar(.5);q.scale.set(.0055,u.distanceTo(v),.0055);q.quaternion.setFromUnitVectors(UP,v.sub(u).normalize())};
      const arc=(c,a0,k)=>[...Array(Math.ceil(72*k)+1)].map((_,i)=>{const f=a0+T*Math.min(k,i/72);return at(c[0]+Math.cos(f)*r,c[1]+Math.sin(f)*r,0)});
      const on=t<4.8?[A,0,c1]:[B,Math.PI,c2],k=on[1]+T*on[2],e=[on[0][0]+Math.cos(k)*r,on[0][1]+Math.sin(k)*r];S.K.visible=t>1.1&&t<8.5;const h=[(on[0][0]+e[0])/2,(on[0][1]+e[1])/2,.24];leg(S.a,[...on[0],0],h);leg(S.b,[...e,0],h);S.h.position.set(...h);S.D[1].visible=ln>.95;S.D[2].visible=c2>.68;put(S.G,o.p,o.d,show,1,q);
      if(sd>.01)fill(o,[at(...A,0),at(...B,0),at(...top,0)],GOLD,.2*sd);if(c1>0)trace(o.scr,arc(A,0,c1),BLUE,2,show*.9);if(c2>0)trace(o.scr,arc(B,Math.PI,c2),MINT,2,show*.9);trace(o.scr,[at(...A,0),at(A[0]+r*ln,A[1],0)],sd>0?GOLD:'#fff',2.6,show);
      if(sd>0)for(const p of[A,B])trace(o.scr,[at(...p,0),at(p[0]+(top[0]-p[0])*sd,p[1]+(top[1]-p[1])*sd,0)],GOLD,2.6,show);
      say(o,t<1.3?'Start with a line':t<4.8?'A circle round one end':t<8.4?'A circle round the other end':'Join the ends to where they cross: all three sides are equal',at(0,-.45,0),0,'#ffe48a')}},

  /* ---------- 3, 4 and 5 ---------- */
  pythagoras:{solo:1,bare:1,still:7,note:'One example, with sides of 3, 4 and 5. A proof has to work for every right-angled triangle.',
    draw(o){const{u,L,ox,oy}=TILES,S=get('pythagoras',()=>{const s={};s.G=parts(G=>{s.T=many(G,new THREE.BoxGeometry(1,1,1),mat('#fff',{roughness:.45}),25);L.forEach((q,i)=>s.T.setColorAt(i,new THREE.Color(q.small?CORAL:BLUE)));const h=new THREE.Shape([[0,0],[4,0],[0,3]].map(p=>new THREE.Vector2((ox+p[0])*u,(oy+p[1])*u)));mesh(G,new THREE.ExtrudeGeometry(h,{depth:.03,bevelEnabled:false}),mat(GOLD,{roughness:.4}),[0,0,-.015])});return s}),t=o.t%12,m=new THREE.Matrix4(),q=turned(o,-.3+.1*Math.sin(o.t*.3),-.06),at=from(o,q);
      L.forEach((k,i)=>{const f=ss(t,1.6+i*.09,3.2+i*.09)*(1-ss(t,9.4,11)),x=k.s[0]+(k.e[0]-k.s[0])*f,y=k.s[1]+(k.e[1]-k.s[1])*f;S.T.setMatrixAt(i,m.compose(v3(x*u,y*u,Math.sin(f*Math.PI)*.16),new THREE.Quaternion().setFromAxisAngle(v3(0,0,1),k.s[2]*(1-f)),v3(u*.9,u*.9,u*.45)))});S.T.instanceMatrix.needsUpdate=true;put(S.G,o.p,o.d,o.a,1,q);
      const box=P=>trace(o.scr,[...P,P[0]].map(p=>at((ox+p[0])*u,(oy+p[1])*u,-.02)),'#fff',1.3,o.a*.55);box([[0,0],[-3,0],[-3,3],[0,3]]);box([[0,0],[4,0],[4,-4],[0,-4]]);box([[4,0],[0,3],[3,7],[7,4]]);
      const n=(t2,x,y,c)=>say(o,t2,at((ox+x)*u,(oy+y)*u,.05),0,c);n('3 × 3 = 9',-1.7,-.9,'#ffb3a8');n('4 × 4 = 16',W-LX<560?6.6:5.6,-2,'#a9d6ff');n('5 × 5 = 25',.35,5.6,'#ffe48a')}},

  /* ---------- a wheel lays its rim out along the ground ---------- */
  wheel:{solo:1,bare:1,still:7.4,note:'',
    draw(o){const D=.255,R=D/2,x0=-.465,y0=-.13,S=get('wheel',()=>{const s={};s.G=parts(G=>{s.W=new THREE.Group();const m=mat(PALE,{roughness:.4}),d=mat('#35507a',{roughness:.6});mesh(s.W,new THREE.CylinderGeometry(R*.94,R*.94,.05,72).rotateX(Math.PI/2),d);for(let i=0;i<6;i++){const a=i/6*T;rod(s.W,[0,0,.027],[Math.cos(a)*R*.9,Math.sin(a)*R*.9,.027],.004,m)}ball(s.W,[0,0,.03],.012,m,SPS);G.add(s.W);mesh(G,new THREE.BoxGeometry(.96,.012,.12),mat('#26364f',{roughness:.9}),[0,y0-.0085,0])});return s}),t=o.t%10,f=cl(ss(t,.8,6.2)),x=x0+Math.PI*D*f,q=turned(o,-.2,.04),at=from(o,q);
      S.W.position.set(x,y0+R,0);S.W.rotation.z=-f*T;put(S.G,o.p,o.d,o.a,1,q);
      const piece=(a,b)=>['#ffd84a','#5fb4ff','#ffd84a','#ff7d6b'][Math.min(3,Math.floor(a/D+1e-6))],cuts=[0,D,2*D,3*D,Math.PI*D];
      for(let i=0;i<4;i++){const a=cuts[i],b=cuts[i+1],c=piece(a);const laid=Math.min(b,f*Math.PI*D);if(laid>a)trace(o.scr,[at(x0+a,y0,.03),at(x0+laid,y0,.03)],c,6,o.a);/* what is still on the wheel. Length s along the rim touches the ground when the wheel has rolled s */const s0=Math.max(a,f*Math.PI*D);if(s0<b)trace(o.scr,[...Array(25)].map((_,k)=>{const s=s0+(b-s0)*k/24,w=-Math.PI/2+(s-f*Math.PI*D)/R;return at(x+Math.cos(w)*R,y0+R+Math.sin(w)*R,.03)}),c,6,o.a)}
      trace(o.scr,[at(x0,y0-.06,.03),at(x0+D,y0-.06,.03)],'#fff',1.4,o.a*.8);say(o,'1 width',at(x0+D/2,y0-.06,.03),16);if(f>.66)say(o,'2',at(x0+1.5*D,y0-.06,.03),16);if(f>.96){say(o,'3',at(x0+2.5*D,y0-.06,.03),16);say(o,'and a bit',at(x0+3.02*D,y0-.06,.03),40,'#ffb3a8')}say(o,'π = 3.14159…',at(0,.22,0),0,'#ffe48a')}},

  /* ---------- the five perfect solids ---------- */
  solids:{solo:1,bare:1,still:2,note:'',
    L:[['Tetrahedron','4 triangles',-.31,.2,CORAL],['Cube','6 squares',0,.2,BLUE],['Octahedron','8 triangles',.31,.2,MINT],['Dodecahedron','12 pentagons',-.19,-.2,GOLD],['Icosahedron','20 triangles',.19,-.2,'#b99bff']],
    draw(o){const S=get('solids',()=>{const s={};s.G=parts(G=>{const r=.125,geo=[new THREE.TetrahedronGeometry(r*1.15),new THREE.BoxGeometry(r*1.28,r*1.28,r*1.28),new THREE.OctahedronGeometry(r*1.05),new THREE.DodecahedronGeometry(r),new THREE.IcosahedronGeometry(r)];s.K=this.L.map((l,i)=>{const k=new THREE.Group();mesh(k,geo[i],mat(l[4],{roughness:.42,flatShading:true}));frame(k,geo[i],.0024,mat('#fff',{roughness:.3}));k.position.set(l[2],l[3]+.015,0);G.add(k);return k})});return s});/* a phone has width to spare but no height, so there they stand further apart, with only their names */const slim=W-LX<560,X=slim?1.45:1;S.K.forEach((k,i)=>{k.rotation.set(.35+.2*Math.sin(o.t*.3+i),o.t*.35+i*1.3,0);k.position.x=this.L[i][2]*X});put(S.G,o.p,o.d,o.a,1,o.q);for(const l of this.L){say(o,l[0],o.at(l[2]*X,l[3]-.135,0),slim?7:4);if(!slim)say(o,l[1],o.at(l[2],l[3]-.135,0),27,l[4],8e5)}}},

  /* ---------- slices of a cone ---------- */
  cone:{solo:1,bare:1,still:5,note:'',
    draw(o){const{H,T:k}=CONE,S=get('cone',()=>{const s={};s.G=parts(G=>{const m=glass(BLUE,.26);for(const y of[1,-1]){const c=mesh(G,new THREE.CylinderGeometry(y>0?H*k:0,y>0?0:H*k,H,72,1,true),m,[0,y*H/2,0]);c.renderOrder=1}s.P=new THREE.Group();mesh(s.P,new THREE.PlaneGeometry(1,1),mat('#fff',{transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}));G.add(s.P)});return s}),t=o.t%16,m=keys(CONE.M,t),c=keys(CONE.C,t),q=turned(o,-.72+.14*Math.sin(o.t*.35),.16),at=from(o,q),a=Math.atan(m);
      /* the plane, as a sheet round the part inside the cone */const l=.27+.18*ss(m,.9,3),mx=m<3?-.02:-c/m,my=m<3?m*mx+c:0;S.P.position.set(mx,my,0);S.P.rotation.set(0,0,0);S.P.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(Math.cos(a),Math.sin(a),0),v3(0,0,1),v3(Math.sin(a),-Math.cos(a),0)));S.P.scale.set(l*2,.56,1);{const e=S.P,c=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,y])=>at(...v3(x,y,0).multiply(e.scale).applyQuaternion(e.quaternion).add(e.position).toArray()));trace(o.scr,c,'#fff',1.2,o.a*.6)}put(S.G,o.p,o.d,o.a,1,q);
      for(const y of[1,-1])trace(o.scr,[...Array(73)].map((_,i)=>at(Math.cos(i/72*T)*H*k,y*H,Math.sin(i/72*T)*H*k)),BLUE,1.4,o.a*.7);
      let P=[];const flush=()=>{if(P.length>1)trace(o.scr,P,GOLD,3.4,o.a);P=[]};let was=null;for(const p of CONE.curve(m,c)){if(!p||was&&Math.sign(p[1])!==Math.sign(was[1]))flush();if(p)P.push(at(...p));was=p}flush();
      const n=Math.abs(m)<.01?'Circle: cut straight across':m<1.79?'Ellipse: cut at a slant':m<1.85?'Parabola: cut level with the side':'Hyperbola: cut more steeply still';say(o,n,o.at(0,-.465,0),0,'#ffe48a')}},

  /* ---------- a triangle on a ball: from the North Pole down two lines of longitude 90 degrees apart ---------- */
  ball:{solo:1,bare:1,still:7.5,note:'Worked out for the triangle as drawn. The sides are the shortest routes over the ground.',
    draw(o){const R=.42,S=get('ball',()=>{const s={};s.G=parts(G=>{const m=mat('#33506e',{roughness:.95});mesh(G,new THREE.SphereGeometry(R,96,64),m);new THREE.TextureLoader().load('img/earth/relief.jpg',t=>{t.anisotropy=8;m.map=t;m.color.set('#fff');m.needsUpdate=true;dirty=true});const n=22,b=new THREE.BufferGeometry(),I=[];s.n=n;s.id=(i,j)=>i*(i+1)/2+j;for(let i=0;i<n;i++)for(let j=0;j<=i;j++){I.push(s.id(i,j),s.id(i+1,j),s.id(i+1,j+1));if(j<i)I.push(s.id(i,j),s.id(i+1,j+1),s.id(i,j+1))}b.setAttribute('position',new THREE.BufferAttribute(new Float32Array((n+1)*(n+2)/2*3),3));b.setIndex(I);s.b=b;const q=mesh(G,b,lit(GOLD,{transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false}));q.frustumCulled=false});return s}),
      t=o.t%12,s=keys([[0,14],[1.2,14],[6.5,90],[10,90],[12,14]],t),lo=[-35,55],V=[onBall(90,0),onBall(90-s,lo[0]),onBall(90-s,lo[1])],p=S.b.attributes.position,n=S.n;for(let i=0;i<=n;i++)for(let j=0;j<=i;j++){const v=V[0].clone().multiplyScalar(1-i/n).addScaledVector(V[1],(i-j)/n).addScaledVector(V[2],j/n).normalize().multiplyScalar(R*1.004);p.setXYZ(S.id(i,j),v.x,v.y,v.z)}p.needsUpdate=true;
      /* turned so that the triangle faces the reader, with the pole tipped forwards */const q=turned(o,(-90-10)*rad+.1*Math.sin(o.t*.3)).premultiply(new THREE.Quaternion()),Q=o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),.42)).multiply(o.q.clone().invert().multiply(q)),at=from(o,Q),side=(a,b)=>[...Array(33)].map((_,i)=>{const v=a.clone().lerp(b,i/32).normalize().multiplyScalar(R*1.006);return at(v.x,v.y,v.z)});put(S.G,o.p,o.d,o.a,1,Q);
      for(const[a,b]of[[0,1],[1,2],[2,0]])trace(o.scr,side(V[a],V[b]),GOLD,3,o.a);const base=Math.atan(1/Math.max(1e-6,Math.cos(s*rad)))/rad,e=v=>{const k=v.clone().lerp(V[0].clone().add(V[1]).add(V[2]).normalize(),.17).normalize().multiplyScalar(R*1.01);return at(k.x,k.y,k.z)};
      if(s>34){say(o,'90°',e(V[0]),0);say(o,deg(base),e(V[1]),0);say(o,deg(base),e(V[2]),0)}say(o,`The angles add up to ${deg(90+2*Math.round(base))}`,o.at(0,-.475,0),0,'#ffe48a')}},

  /* ---------- a cube with holes in its holes ---------- */
  sponge:{solo:1,bare:1,still:11,note:'Three rounds of cutting. The real shape goes on for ever.',
    draw(o){const S=get('sponge',()=>[0,1,2,3].map(n=>parts(G=>{const C=sponge(n),s=.52/3**n,q=many(G,new THREE.BoxGeometry(1,1,1),mat(['#ffd84a','#ffc454','#ffab62','#ff9270'][n],{roughness:.6}),C.length),m=new THREE.Matrix4();C.forEach((c,i)=>q.setMatrixAt(i,m.compose(v3(...c).multiplyScalar(.52),new THREE.Quaternion(),v3(s,s,s))))}))),t=o.t%13,n=Math.min(3,Math.floor(t/2.8)),q=turned(o,.6+o.t*.12,.22);put(S[n],o.p,o.d,o.a*Math.min(ss(t,-.1,.3),1-ss(t,12.6,13)),1,q);say(o,['1 cube','20 cubes left out of 27','400 smaller cubes','8,000 smaller cubes'][n],o.at(0,-.475,0),0,'#ffe48a')}},

  /* ---------- a cube of four dimensions ---------- */
  tesseract:{solo:1,bare:1,still:2.2,note:'A true four-dimensional cube, turned in its fourth direction and then flattened into three. Parts further off in that direction are drawn smaller and bluer.',
    draw(o){const S=get('tesseract',()=>{const s={};s.G=parts(G=>{s.v=many(G,SPS,mat('#fff',{roughness:.3}),16);s.e=many(G,CYL,mat('#fff',{roughness:.4}),32)});return s}),w=o.t*.32,u=o.t*.21,near=new THREE.Color(GOLD),far=new THREE.Color('#3f7fe0'),m=new THREE.Matrix4(),P=HYPER.V.map(([x,y,z,a])=>{const x1=x*Math.cos(w)-a*Math.sin(w),a1=x*Math.sin(w)+a*Math.cos(w),y1=y*Math.cos(u)-z*Math.sin(u),z1=y*Math.sin(u)+z*Math.cos(u),k=.4/(2.9-a1);return{p:v3(x1*k,y1*k,z1*k),k:k*1.9,c:near.clone().lerp(far,cl(.5-a1/2.6))}});
      P.forEach((q,i)=>{set(S.v,i,q.p.x,q.p.y,q.p.z,.02*q.k/.4);S.v.setColorAt(i,q.c)});HYPER.E.forEach(([a,b],i)=>{const A=P[a],B=P[b],d=B.p.clone().sub(A.p),l=d.length(),r=.0125*(A.k+B.k)/.8;S.e.setMatrixAt(i,m.compose(A.p.clone().add(B.p).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(UP,d.divideScalar(l)),v3(r,l,r)));S.e.setColorAt(i,A.c.clone().lerp(B.c,.5))});for(const q of[S.v,S.e])q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;put(S.G,o.p,o.d,o.a,1,turned(o,.5+o.t*.05,.3))}},

  /* ---------- what every 3D picture is made of ---------- */
  mesh:{solo:1,bare:1,still:6,note:'',
    draw(o){const S=get('mesh',()=>{const s={},e=BY.tyrannosaurus;s.G=parts(G=>D[e.model](G,e));s.G.updateMatrixWorld(true);s.n=0;const seg=[];s.G.traverse(q=>{if(!q.isMesh)return;s.n+=(q.geometry.index||q.geometry.attributes.position).count/3;const w=new THREE.WireframeGeometry(q.geometry);w.applyMatrix4(q.matrixWorld);seg.push(w)});s.W=parts(G=>{const l=new THREE.LineBasicMaterial({color:'#8fd0ff',transparent:true,opacity:.75});for(const w of seg)G.add(new THREE.LineSegments(w,l))});s.dark=s.G.userData.m.map(([m])=>m);return s}),t=o.t%11,k=ss(t,2.4,4)*(1-ss(t,9.4,10.8)),p=o.p.clone().add(v3(0,-.2*o.d,0).applyQuaternion(o.q)),q=turned(o,o.t*.14-.2),d=o.d*.96;
      /* the skin fades to black, and stays there to hide the far side of the net */S.dark.forEach(m=>{const c=m.userData.c||(m.userData.c=m.color.clone());m.color.copy(c).multiplyScalar(1-.93*k)});put(S.G,p,d,o.a,1,q);if(k>.02)put(S.W,p.clone().addScaledVector(cam.position.clone().sub(p).normalize(),.004*o.d),d,o.a*k,0,q);say(o,k>.5?`${(Math.round(S.n/100)*100).toLocaleString('en')} triangles`:'Tyrannosaurus rex',o.at(0,-.4,0),0,'#ffe48a')}}};
})());
