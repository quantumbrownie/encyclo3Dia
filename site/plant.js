/* The plant cell: a palisade cell from a thale cress leaf, built here in code because no openly licensed scan was found.
   Sizes in micrometres. Cell size, chloroplast count and chloroplast volume follow Tolleter and others 2024 (doi 10.1017/qpb.2024.1) and Knoblauch and others 2023.
   y is up, towards the sunny side of the leaf. The slider cuts from the front (z). */
const PLANT={A:23,H:29,SIZE:60,parts:null,
  /* the cell is a box with very round corners. `d` is how far inside the membrane, `n` points out of the cell */
  skin(u,d){const a=this.A-d,h=this.H-d,q=(Math.abs(u.x/a)**3+Math.abs(u.z/a)**3)**(5/3)+Math.abs(u.y/h)**5;return u.clone().multiplyScalar(q**-.2)},
  out(p){const a=this.A,h=this.H,x=Math.abs(p.x/a),z=Math.abs(p.z/a),w=(x**3+z**3)**(2/3);return v3(Math.sign(p.x)*w*x*x/a,Math.abs(p.y/h)**4*Math.sign(p.y)/h,Math.sign(p.z)*w*z*z/a).normalize()},
  /* put everything in place once, always the same way */
  plan(){if(this.parts)return this.parts;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,dir=()=>{const y=rnd()*2-1,t=rnd()*6.2832,r=Math.sqrt(1-y*y);return v3(r*Math.cos(t),y,r*Math.sin(t))};
    /* spread 100 chloroplasts by letting them push each other apart. The nucleus is the first, and stays put */
    const big=[this.skin(v3(-1,.42,.05),0)];while(big.length<101)big.push(this.skin(dir(),0));
    for(let k=0;k<160;k++)for(let i=1;i<big.length;i++){const f=v3();for(let j=0;j<big.length;j++){if(i===j)continue;const w=big[i].clone().sub(big[j]),l=w.length()||.01,r=j?11.5:13;if(l<r)f.addScaledVector(w,(r-l)/l*.16)}big[i]=this.skin(big[i].add(f),0)}
    const place=(p,deep)=>{const n=this.out(p),a=rnd()*6.2832,t=v3(n.y,n.z,n.x).cross(n).normalize(),b=n.clone().cross(t);return{at:p.clone().addScaledVector(n,-deep),p,n,x:t.clone().multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a)),z:t.clone().multiplyScalar(Math.sin(a)).addScaledVector(b,-Math.cos(a))}};
    const nucleus=place(big[0],4.6),green=big.slice(1).map(p=>place(p,2.15)),small=[];
    /* mitochondria and Golgi stacks go in the gaps */
    for(let k=0;k<9000&&small.length<250;k++){const p=this.skin(dir(),0);if(p.distanceTo(big[0])<6.2||green.some(g=>g.p.distanceTo(p)<4.5)||small.some(g=>g.p.distanceTo(p)<1.9))continue;const o=place(p,1.25);o.golgi=small.length%8===0;small.push(o)}
    return this.parts={rnd,dir,nucleus,green,small}},
  /* collects points and triangles for one layer */
  pen(){const P=[],C=[],X=[],S=this.SIZE;return{
    grid(nu,nv,f,c,flip){const o=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){const p=f(i/nu*Math.PI*2,j/nv);P.push(p.x/S,p.y/S,p.z/S);C.push(...c)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*nu+i,b=o+j*nu+(i+1)%nu,d=a+nu,e=b+nu;flip?X.push(a,d,b,b,d,e):X.push(a,b,d,b,e,d)}},
    /* a shape turned round the axis n of a placed part: prof is [distance along n, radius], in order */
    lathe(o,at,prof,c,nu=8,sx=1,sz=1){const m=prof.length-1;this.grid(nu,m,(t,v)=>{const[y,r]=prof[Math.round(v*m)];return at.clone().addScaledVector(o.n,y).addScaledVector(o.x,Math.cos(t)*r*sx).addScaledVector(o.z,Math.sin(t)*r*sz)},c)},
    ball(o,at,a,b,h,c,nu=14,nv=8){this.lathe(o,at,Array.from({length:nv+1},(_,i)=>{const t=i/nv*Math.PI;return[Math.cos(t)*h,Math.sin(t)]}),c,nu,a,b)},
    tube(pts,r,c){const n=pts.length-1,o=pts.map((p,i)=>{const t=pts[Math.min(n,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize(),x=v3(t.y,t.z,t.x).cross(t).normalize();return{p,x,y:t.cross(x)}});this.grid(4,n,(a,v)=>{const q=o[Math.round(v*n)];return q.p.clone().addScaledVector(q.x,Math.cos(a)*r).addScaledVector(q.y,Math.sin(a)*r)},c)},
    done:l=>[new Float32Array(P),new Uint8Array(C),new Uint32Array(X),l.map(([n,p])=>[n,p.x/S,p.y/S,p.z/S])]}},
  sphere:(t,v)=>v3(Math.cos(t)*Math.sin(v*Math.PI),Math.cos(v*Math.PI),Math.sin(t)*Math.sin(v*Math.PI)),
  shell(pen,a,b,c,c2=c){pen.grid(72,54,(t,v)=>this.skin(this.sphere(t,v),a),c);pen.grid(72,54,(t,v)=>this.skin(this.sphere(t,v),b),c2,1)},
  /* the part nearest to a spot, for a label that points at something real */
  near:(list,p)=>list.reduce((a,b)=>a.at.distanceTo(p)<b.at.distanceTo(p)?a:b),
  /* [button, layers it picks out, what it says] */
  PARTS:[['Everything',[],''],
    ['Cell wall',['wall'],'A stiff coat of cellulose, the stuff of cotton and paper. The studs are where thin channels run through to the cells next door.'],
    ['Vacuole',['vacuole'],'A bag of water with salts, sugars and other chemicals in it. It presses outwards and keeps the cell firm.'],
    ['Chloroplasts',['green','grana'],'Where sunlight is turned into sugar. The dark green stacks inside catch the light, and the pale grains are starch, a store of sugar.'],
    ['Nucleus',['nucleus'],'Holds the DNA. The big vacuole pushes it to the side.'],
    ['Mitochondria',['mito'],'They release energy from sugar, as they do in animal cells. Plants need them too, above all at night.'],
    ['ER and Golgi',['er','golgi'],'The ER makes proteins and fats. The Golgi stacks finish them and send them on.']],
  look(e,k){const n=k.slice(6),p=e.pick,cut=e.s0??e.cut[2];if(p&&!p[1].includes(n))return n==='wall'?[.3,1]:[.07,1];
    if(n==='membrane'&&cut<.04)return[.25,1];if(n==='wall')return p?[1,cut<.04?2:0]:cut<.04?[.55,2]:[1,0];if(n==='vacuole')return[1,2];if(n==='green'&&p)return[.9,1];return[1,0]}};
MADE['plant/wall']=()=>{const q=PLANT.pen(),{rnd,dir}=PLANT.plan();PLANT.shell(q,-1,0,[205,214,150]);let mark;
  for(let k=0;k<26;k++){const c=PLANT.skin(k?dir():v3(-.2,.97,.03),-1);for(let i=0;i<9;i++){const p=PLANT.skin(c.clone().add(dir().multiplyScalar(1.5*rnd()+.2)),-1),n=PLANT.out(p),t=v3(n.y,n.z,n.x).cross(n).normalize(),o={n,x:t,z:t.clone().cross(n)};q.lathe(o,p,[[.3,0],[.3,.2],[-1.25,.2],[-1.25,0]],[150,120,72],6);if(!k&&!i)mark=p.clone().addScaledVector(n,-1.2)}}
  return q.done([['Cell wall',PLANT.skin(v3(.75,.75,0),-.5)],['Channels to the next cell',mark]])};
MADE['plant/membrane']=()=>{const q=PLANT.pen();PLANT.shell(q,.05,.45,[250,190,90],[104,146,176]);return q.done([['Cell membrane',PLANT.skin(v3(.6,-.95,0),.25)]])};
MADE['plant/vacuole']=()=>{const q=PLANT.pen(),{nucleus,green,small}=PLANT.plan(),D=[[nucleus.p,9.9,8],...green.map(g=>[g.p,3.95,5.3]),...small.map(g=>[g.p,2.1,2])];
  /* the cytoplasm is a thin layer, so everything in it dents the vacuole */
  q.grid(200,150,(t,v)=>{const p=PLANT.skin(PLANT.sphere(t,v),0),n=PLANT.out(p);let d=.8;for(const[c,h,r]of D){const x=p.distanceToSquared(c)/(r*r);if(x<1)d=Math.max(d,.8+(h-.8)*(1-x*x))}return p.addScaledVector(n,-d)},[112,190,240]);return q.done([['Vacuole',v3(3,-5,0)]])};
MADE['plant/green']=()=>{const q=PLANT.pen(),{green}=PLANT.plan();for(const g of green)q.ball(g,g.at,4,3.5,1.6,[92,178,66],18,10);return q.done([['Chloroplast',PLANT.near(green,v3(20,-8,0)).at]])};
MADE['plant/grana']=()=>{const q=PLANT.pen(),{green,rnd}=PLANT.plan();for(const g of green){const at=(x,z,y=0)=>g.at.clone().addScaledVector(g.x,x).addScaledVector(g.z,z).addScaledVector(g.n,y);
    for(let i=0;i<13;i++){const r=3*Math.sqrt((i+.5)/13),a=i*2.4,x=Math.cos(a)*r*1.05,z=Math.sin(a)*r*.9;if(i%7===4){q.ball(g,at(x,z),.62,.5,.36,[240,234,208],8,5);continue}
      const h=.92*Math.sqrt(1-(r/3.8)**2)*(.75+.25*rnd()),w=.36+.1*rnd(),p=[[h,0]];for(let y=h;y>-h+.05;y-=.42)p.push([y,w],[y-.26,w],[y-.34,w*.5]);p.push([p.at(-1)[0],0]);q.lathe(g,at(x,z),p,[30,104,44],6)}}return q.done([])};
MADE['plant/nucleus']=()=>{const q=PLANT.pen(),{nucleus:g,dir,rnd}=PLANT.plan();q.ball(g,g.at,4.3,4.3,3.9,[126,136,216],40,26);const c=g.at.clone().add(v3(.5,-.3,.8));q.ball(g,c,1.35,1.35,1.35,[186,120,210],18,12);
  for(let i=0;i<34;i++){const u=dir(),r=2.4+.9*rnd();q.ball(g,g.at.clone().addScaledVector(u,r),.5+.3*rnd(),.4,.35,[226,140,178],8,6)}return q.done([['Nucleus',g.at.clone().add(v3(.4,2.4,0))]])};
MADE['plant/mito']=()=>{const q=PLANT.pen(),{small}=PLANT.plan(),L=small.filter(g=>!g.golgi);for(const g of L){const o={n:g.x,x:g.z,z:g.n},p=[];for(let i=0;i<=4;i++){const t=i/4*Math.PI/2;p.push([.6+.42*Math.cos(t),.42*Math.sin(t)])}for(let i=0;i<=4;i++){const t=Math.PI/2+i/4*Math.PI/2;p.push([-.6+.42*Math.cos(t),.42*Math.sin(t)])}q.lathe(o,g.at,p,[236,104,72],9)}
  return q.done([['Mitochondrion',PLANT.near(L,v3(-5,-7,-24)).at]])};
MADE['plant/golgi']=()=>{const q=PLANT.pen(),{small}=PLANT.plan(),L=small.filter(g=>g.golgi);for(const g of L)for(let i=0;i<5;i++){const w=.85-.08*Math.abs(i-1.5),y=(i-2)*.24;q.lathe(g,g.at,[[y+.05,0],[y+.05,w*.6],[y+.2,w],[y+.1,w*1.02],[y-.05,w*.6],[y-.05,0]],[250,200,70],14)}
  return q.done([['Golgi stack',PLANT.near(L,v3(9,7,-24)).at]])};
MADE['plant/er']=()=>{const q=PLANT.pen(),{dir,rnd,nucleus:N}=PLANT.plan(),K=[232,150,196],pt=[];for(let k=0;k<4000&&pt.length<420;k++){const p=PLANT.skin(dir(),.62);if(!pt.some(o=>o.distanceTo(p)<3.6))pt.push(p)}
  /* a net of tubes just under the membrane, joined to sheets around the nucleus */
  const seen=new Set();pt.forEach((p,i)=>{pt.map((o,j)=>[o.distanceToSquared(p),j]).sort((a,b)=>a[0]-b[0]).slice(1,4).forEach(([,j])=>{const id=Math.min(i,j)+'-'+Math.max(i,j);if(seen.has(id))return;seen.add(id);const e=v3(rnd()-.5,rnd()-.5,rnd()-.5);q.tube([0,.25,.5,.75,1].map(t=>PLANT.skin(p.clone().lerp(pt[j],t).addScaledVector(e,Math.sin(t*Math.PI)),.62)),.15,K)})});
  for(let k=0;k<3;k++)q.grid(22,20,(t,v)=>{/* out along the sheet and back a little further from the nucleus */const f=Math.sin(v*Math.PI),r=4.55+k*.6+(v>.5?.22:0),a=(.75+.55*f-k*.08)*(Math.sin(t)>0?1:.9),b=t+k*.5;return N.at.clone().addScaledVector(N.n,-Math.cos(a)*r*.92).addScaledVector(N.x,Math.sin(a)*Math.cos(b)*r).addScaledVector(N.z,Math.sin(a)*Math.sin(b)*r)},K);
  return q.done([['ER',N.at.clone().addScaledVector(N.n,-3.6).add(v3(0,-3.4,-.5))]])};
CTL.plant={range:()=>[0,1,.005],get:()=>cur.s0??cur.cut[2],rate:()=>.2,views:()=>PLANT.PARTS,
  set(u){cur.s0=u;return[u<.02?'Whole':'Sliced '+Math.round(u*100)+'%',cur.pick?cur.pick[2]:cur.slicetext]},view(v){cur.pick=v[1].length?v:null;ctl(this.get())}};
