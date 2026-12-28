/* The shapes of electron orbitals, as smooth solids. Every pixel follows its own line of sight into the atom until it meets the surface
   (there is no mesh), so an edge stays sharp however close the reader comes.
   An orbital has no real edge. The surface drawn is the one that holds 90% of the electron, where the wave is equally strong all over it.
     ORB.look     'solid', 'cut' or 'cloud'. The cloud is the older picture made of dots, D.atom in models.js
     ORB.data     the radial part of an orbital from data/elements.json
     ORB.exact    the radial part for hydrogen, from the formula
     ORB.shape    adds one orbital to a group. Its middle is at 0, and lengths are those of the radial part
     ORB.wave     adds the surface of any other wave, given as a formula
     ORB.near     call before drawing one of these, with its size in the view, so that its outline is soft by just one pixel
     ORB.shells   adds a whole atom with a slice taken out */
const ORB=(()=>{
  const N=512,RGB=c=>new THREE.Vector3(...hex(c)),GOLD=RGB('#ffb03a'),BLUE=RGB('#3f9dff');
  /* the angular parts again, in the graphics card's language and the same order as REAL in models.js. y is the axis */
  const ANG={s:['1.'],p:['y','x','z'],d:['1.5*y*y-.5','2.*x*y','2.*z*y','2.*x*z','x*x-z*z'],f:['.5*y*(5.*y*y-3.)','.7275*x*(5.*y*y-1.)','.7275*z*(5.*y*y-1.)','5.196*x*y*z','2.598*y*(x*x-z*z)','x*(x*x-3.*z*z)','z*(3.*x*x-z*z)']};
  const name=(l,m)=>REAL[l][m][0].replace(/<\/?sub>/g,'');

  /* ---------- the radial part: {max, R}, where R(r) is the height of the wave. The scale of R doesn't matter ---------- */
  const table=(max,u)=>{/* u is r times the wave at 512 places, closer together near the middle: r = max * (i/511)^2 */
    return{max,R(r){const x=Math.sqrt(cl(r/max))*(N-1),i=Math.min(N-2,x|0),f=x-i,a=Math.max(i,.5)/(N-1),b=(i+1)/(N-1);return u[i]/(a*a)*(1-f)+u[i+1]/(b*b)*f}}};
  const data=(S,size)=>{const Q=S[2].map(v=>v*1e-10/size),n=Q.length,U=[.001,.006,...[...Array(71)].map((_,i)=>(i+1)/72),.993,.9985],max=Q[n-1]*1.12;
    /* the share of the electron inside each radius, as a smooth rising curve through the numbers in the file (Fritsch and Carlson's method) */
    const X=[0,...Q.map(r=>Math.sqrt(r/max)),1],Y=[0,...U,1],h=X.slice(1).map((x,i)=>x-X[i]),s=h.map((d,i)=>(Y[i+1]-Y[i])/d),M=X.map((_,i)=>i&&i<X.length-1?2/(1/s[i-1]+1/s[i]):0),D=new Float64Array(N);
    for(let j=0,i=0;j<N;j++){const x=j/(N-1);while(i<h.length-1&&X[i+1]<x)i++;const t=(x-X[i])/h[i];D[j]=Math.max(0,(6*t*t-6*t)*(Y[i]-Y[i+1])/h[i]+(3*t*t-4*t+1)*M[i]+(3*t*t-2*t)*M[i+1])}
    /* its slope is the wave squared. The wave changes sign at each node */
    const w=new Float64Array(N),nodes=S[4].map(v=>v*1e-10/size);for(let j=0;j<N;j++){const x=Math.max(j,.5)/(N-1),r=x*x*max;w[j]=Math.sqrt(D[j]/x)*(nodes.filter(q=>r>q).length%2?-1:1)}
    const u=new Float64Array(N),k=[...Array(57)].map((_,i)=>Math.exp(-(((i-28)/11)**2)/2));for(let j=0;j<N;j++){let a=0,b=0;for(let i=-28;i<=28;i++){const q=j+i;if(q<0||q>=N)continue;a+=w[q]*k[i+28];b+=k[i+28]}u[j]=a/b}
    return table(max,u)};
  /* hydrogen, with lengths in units of a (Bohr's radius) */
  const exact=(n,l,a)=>{const L=(p,q,x)=>{let s=0;for(let i=0;i<=p;i++){let c=1;for(let j=1;j<=p-i;j++)c*=(q+i+j)/j;let f=1;for(let j=1;j<=i;j++)f*=j;s+=(-1)**i*c*x**i/f}return s};return{max:(2*n*n+7*n)*a,R:r=>{const x=2*r/n/a;return Math.exp(-x/2)*x**l*L(n-l-1,2*l+1,x)}}};

  /* how strong the wave is at the surface that holds a share p of the electron */
  const level=(F,f,p=.9)=>{const K=200,A=[];let all=0;const dirs=[...Array(240)].map((_,i)=>Math.abs(f(...fib(240,i))));for(let i=1;i<=K;i++){const x=i/K,r=x*x*F.max,R=Math.abs(F.R(r)),v=r*r*x;for(const d of dirs){const q=R*d,m=q*q*v;all+=m;A.push([q,m])}}A.sort((a,b)=>b[0]-a[0]);let s=0;for(const[q,m]of A)if((s+=m)>all*p)return q;return 0};
  const strip=f=>{const d=new Uint8Array(N*4);for(let i=0;i<N;i++)d.set(f(i/(N-1)),i*4);const t=new THREE.DataTexture(d,N,1,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t};

  const vertex=`varying vec3 P,E,S;void main(){mat3 m=mat3(modelMatrix);float s=dot(m[0],m[0]);E=(cameraPosition-modelMatrix[3].xyz)*m/s;S=normalize(normalize(vec3(-.5,.62,.6))*mat3(modelViewMatrix));P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const head=`varying vec3 P,E,S;uniform float a,B,M,px;uniform vec3 n1,n2;uniform sampler2D t;uniform bool cut;
/* where the line of sight is inside the slice that is taken out */
vec2 gap(vec3 o,vec3 d){if(!cut)return vec2(1e6,1e6);vec2 q=vec2(-1e6,1e6);for(int i=0;i<2;i++){vec3 n=i==0?n1:n2;float k=dot(d,n),h=-dot(o,n)/(abs(k)<1e-5?1e-5:k);if(k>0.)q.x=max(q.x,h);else q.y=min(q.y,h);}return q.x<q.y?q:vec2(1e6,1e6);}
vec3 lit(vec3 c,vec3 n,vec3 d){float k=.5+.5*dot(n,S),f=1.-abs(dot(n,d));vec3 h=normalize(S-d);return c*(.2+.9*k*k)+.3*pow(max(dot(n,h),0.),42.)+c*.5*f*f*f;}
vec2 ball(vec3 o,vec3 d,float r){float b=dot(o,d),h=b*b-dot(o,o)+r*r;if(h<0.)discard;h=sqrt(h);return vec2(max(-b-h,0.),-b+h);}
`;
  const orbital=ang=>surface(`float wave(float r){float x=sqrt(min(r/M,1.))*${N-1}.,i=min(floor(x),${N-2}.);vec4 u=texture2D(t,vec2((i+.5)/${N}.,.5)),v=texture2D(t,vec2((i+1.5)/${N}.,.5));float f=mix(u.r+u.g/255.,v.r+v.g/255.,x-i)*255./128.-1.;return f/(1.0001-abs(f));}
/* how strong the wave is here: 1 at the surface */
float psi(vec3 p){float r=length(p);vec3 q=p/max(r,1e-9);float x=q.x,y=q.y,z=q.z;return wave(r)*(${ang});}`);
  /* the same for any wave: glsl has to give float psi(vec3 p), which is 1 or -1 at the surface */
  const surface=glsl=>head+`uniform vec3 c1,c2;uniform float op;
${glsl}
float at(vec3 p){float v=abs(psi(p));return v/(1.+v)-.5;}
/* where the surface is met. near and best keep the closest miss, to soften the outline */
float near=0.,best=-1.;float hit(vec3 o,vec3 d,float u,float v){float k=(v-u)/80.,x=u;for(int i=0;i<80;i++){x+=k;float f=at(o+d*x);if(f>best&&i<79){best=f;near=x;}if(f>0.){float l=x-k,h=x;for(int j=0;j<7;j++){float m=.5*(l+h);if(at(o+d*m)>0.)h=m;else l=m;}return .5*(l+h);}}return -1.;}
vec3 rise(vec3 p){float e=.004*B;vec2 w=vec2(1.,-1.);return(w.xyy*at(p+w.xyy*e)+w.yyx*at(p+w.yyx*e)+w.yxy*at(p+w.yxy*e)+w.xxx*at(p+w.xxx*e))/(4.*e);}
void main(){vec3 o=E,d=normalize(P-E);vec2 s=ball(o,d,B),q=gap(o,d);float x=-1.,soft=1.;bool flat1=false;
 if(q.x>s.x)x=hit(o,d,s.x,min(q.x,s.y));
 if(x<0.&&q.y>s.x&&q.y<s.y){if(at(o+d*q.y)>0.){x=q.y;flat1=true;}else x=hit(o,d,q.y,s.y);}
 if(x<0.){vec3 r=rise(o+d*near);soft=1.+best/(length(r)*px+1e-9);if(soft<=0.||near==0.)discard;x=near;}vec3 p=o+d*x;float v=psi(p);vec3 c=v>0.?c1:c2;
 if(flat1){float k=log2(abs(v)),l=abs(fract(k*.5+.5)-.5);c=mix(c*.42,mix(c,vec3(1.),.4),clamp(k/5.,0.,1.));c*=1.-.22*(1.-smoothstep(.0,.06,l));}
 else c=lit(c,-normalize(rise(p)),d);
 gl_FragColor=vec4(c,a*soft*mix(op,1.,flat1?0.:pow(1.-abs(dot(normalize(rise(p)),d)),2.)));}`;
  const whole=head+`uniform vec3 c1;vec3 ring(float r){float x=sqrt(min(r/M,1.))*${N-1}.,i=min(floor(x),${N-2}.);return mix(texture2D(t,vec2((i+.5)/${N}.,.5)).rgb,texture2D(t,vec2((i+1.5)/${N}.,.5)).rgb,x-i);}
void main(){vec3 o=E,d=normalize(P-E);vec2 s=ball(o,d,B),q=gap(o,d);if(q.x<=s.x&&q.y>=s.y)discard;if(q.x<=s.x&&q.y>s.x){vec3 p=o+d*q.y;gl_FragColor=vec4(ring(length(p)),a);return;}
 vec3 p=o+d*s.x;gl_FragColor=vec4(lit(c1,normalize(p),d),a);}`;
  const made=(G,frag,u,B,M,t)=>{const U={a:{value:1},px:{value:0},op:{value:1},B:{value:B},M:{value:M},t:{value:t},n1:{value:v3(0,0,1)},n2:{value:v3(0,0,1)},cut:{value:false},...u},m=new THREE.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:frag,transparent:true,depthWrite:false,side:THREE.BackSide}),q=mesh(G,SPH,m,null,1);
    /* a ball a little larger than the shape: its far side is what the lines of sight are drawn through */q.geometry=ballOf(B*1.03);q.U=U;return q},BALLS=new Map(),ballOf=r=>{const k=r.toPrecision(3);if(!BALLS.has(k))BALLS.set(k,new THREE.SphereGeometry(+k*1.01,40,28));return BALLS.get(k)};

  /* one orbital: F is its radial part, l is 's', 'p', 'd' or 'f', and m its place in REAL */
  const shape=(G,F,l,m,p)=>{const f=REAL[l][m][1],top=Math.sqrt(peak(f)/1.02),c=level(F,(x,y,z)=>f(x,y,z)/top,p);let B=F.max;while(B>F.max*.02&&Math.abs(F.R(B))<c)B-=F.max/400;B=Math.min(F.max,B*1.02);
    const q=made(G,orbital(ANG[l][m]),{c1:{value:GOLD},c2:{value:BLUE}},B,F.max,strip(x=>{const v=F.R(x*x*F.max)/c,w=Math.round((v/(1+Math.abs(v))+1)*128*255);return[w/255|0,w%255,0,255]}));q.B=B;
    /* the best way to slice it: through the middle, upright, and across the lobes */let best=-1;for(let i=0;i<4;i++){const a=i*Math.PI/4;let s=0;for(let j=0;j<60;j++){const b=j/60*T;s+=(f(Math.cos(b)*Math.cos(a),Math.sin(b),-Math.cos(b)*Math.sin(a))/top)**2}if(s>best+.01){best=s;q.face=a}}return q};
  /* where a flat face looking along the angle w (0 is +z, a quarter turn is +x) is cut, or a quarter slice with its middle there */
  const slice=(q,w,half)=>{const at=a=>v3(Math.sin(a),0,Math.cos(a));q.U.cut.value=w!==null;if(w===null)return;q.U.n1.value.copy(at(half?w:w+Math.PI/4));q.U.n2.value.copy(at(half?w:w-Math.PI/4))};

  /* a whole atom, cut open: each ring is coloured by the kind of orbital, and brighter where more of the electrons are */
  const shells=(G,sub,size)=>{const F=sub.map(s=>[data(s,size),s[1],hex(SUBC[s[0][1]])]),B=Math.max(...sub.map(s=>s[2][66]))*1e-10/size,K=700,W=F.map(([f])=>{let s=0;for(let i=1;i<K;i++){const x=i/K,r=x*x*f.max;s+=(f.R(r)*r)**2*2*x*f.max/K}return s});
    const D=r=>F.map(([f,o],i)=>r<f.max?o*(f.R(r)*r)**2/W[i]*r:0);/* electrons for each step in the size of the radius */let top=0;for(let i=1;i<N;i++)top=Math.max(top,D(((i/N)**2)*B).reduce((a,b)=>a+b));
    return made(G,whole,{c1:{value:RGB(SUBC[[...sub].sort((a,b)=>b[2][66]-a[2][66])[0][0][1]]).multiplyScalar(.62)}},B,B,strip(x=>{const d=D(Math.max(x*x,1e-6)*B),s=d.reduce((a,b)=>a+b)+1e-12,k=.07+.93*Math.min(1,s/top)**.62;return[0,1,2].map(i=>Math.round(255*cl(d.reduce((a,v,j)=>a+v*F[j][2][i],0)/s*k))).concat(255)}))};

  /* ---------- the pages about elements ---------- */
  const build=(G,e)=>{const p=e.pick||{};if(!p.sub){const q=shells(G,e.sub,e.size);e.orbs=[q];return}
    const S=e.sub.find(s=>s[0]===p.sub),l=S[0][1],F=data(S,e.size);e.orbs=(p.m==null?REAL[l].map((_,i)=>i):[p.m]).map(m=>{const q=shape(G,F,l,m);q.name=name(l,m);return q})};
  const dots=D.atom;D.atom=(G,e)=>{e.orbs=null;return own.look==='cloud'?dots(G,e):build(G,e)};
  /* where each one goes when they are all shown together, in rows */
  const ROWS={3:[[3],[1,2]],5:[[5],[2,3]],7:[[4,3],[2,3,2]]};
  let goal=null;const near=(q,d)=>{q.U.px.value=1.3/(V*PR*d)};
  const wave=(G,glsl,u,B,c)=>made(G,surface(glsl),{c1:{value:RGB(c)},c2:{value:RGB(c)},...u},B,1,null);
  const own={look:'solid',data,exact,shape,shells,slice,near,wave,
    /* just before an atom is drawn */
    tick(e){const k=own.look+(e.pick&&e.pick.sub||'')+(e.pick&&e.pick.m);if(e.orbk!==k){e.orbk=k;e.G=null;e.orbw=undefined}MODEL(e);const O=e.orbs;if(!O)return;const inv=e.q.clone().invert(),eye=cam.position.clone().sub(root0(e)).applyQuaternion(inv),az=Math.atan2(eye.x,eye.z),s=!e.pick||!e.pick.sub;
      if(e.orbw===undefined){e.orbw=az;goal=null;if(!s&&own.look==='cut'&&O.length<2&&O[0].name!=='s'){/* turn the view until the cut can be seen */const q=O[0];let t=q.face+.5-az;t=Math.atan2(Math.sin(t),Math.cos(t));goal=t;e.orbw=az}}
      O.forEach(q=>near(q,e.size/10**L*q.scale.x));O.forEach(q=>slice(q,s||q.name==='s'?own.look==='cut'||s?e.orbw+.42:null:own.look==='cut'?q.face:null,!s&&q.name!=='s'));
      if(goal!==null&&e===cur){if(drag||fl)goal=null;else{const k=calm?1:.14;yaw+=goal*k;goal*=1-k;if(Math.abs(goal)<.004)goal=null;dirty=true}}
      if(O.length>1){const flat=(W-LX)/(bot-top0)>1.25,R=ROWS[O.length][flat?0:1],b=Math.max(...O.map(q=>q.B)),w=Math.max(...R),half=.5*10**e.orbL/e.size,fit=Math.min(half*Math.min(flat?1.6:1,(W-LX)/V)/(w*1.08),half*Math.min(1.3,(bot-top0)/V)/(R.length*(flat&&R.length<2?1.2:1.22)))/b,up=v3(0,1,0).applyQuaternion(cam.quaternion).applyQuaternion(inv),side=v3(1,0,0).applyQuaternion(cam.quaternion).applyQuaternion(inv);let i=0;
        R.forEach((n,y)=>{for(let x=0;x<n;x++){const q=O[i++];q.scale.setScalar(fit);/* cut open, they are turned to show their cut sides */q.rotation.y=own.look==='cut'?e.orbw-.45-q.face:0;q.position.copy(side).multiplyScalar((x-(n-1)/2)*2.12*b*fit).addScaledVector(up,((R.length-1)/2-y)*2.4*b*fit)}})}},
    /* their names, when several are shown */
    names(e,p,d,lab){const O=e.orbs;if(!O||O.length<2||d>8)return;for(const q of O)lab(q.name,q.position.clone().multiplyScalar(d).applyQuaternion(e.q).add(p).addScaledVector(v3(0,-1,0).applyQuaternion(cam.quaternion),q.B*q.scale.x*d*1.02),4,9e5,0,'#fff')},
    /* the buttons, and what the small print says */
    chips(e){const p=e.pick||{},b=(t,k)=>`<button data-look="${k}" aria-pressed="${own.look===k||!p.sub&&k==='solid'&&own.look==='cut'}">${t}</button>`;return b(p.sub?'Solid':'Cut open','solid')+(p.sub?b('Cut open','cut'):'')+b('Cloud of dots','cloud')},
    note(e){const p=e.pick||{};if(own.look==='cloud')return'The clouds follow |<i>ψ</i>|<sup>2</sup> for a lone atom in its lowest state. In a molecule or solid the outer shapes change. '+(p.sub?p.sub[1]==='s'||p.m!=null?'Gold and blue mark opposite signs of the wave.':'Each colour is one orbital.':'Teal is s, gold is p, violet is d and red is f. Full and half-full shells are exactly round.');
      return p.sub?'Each surface holds 90% of the electron and is worked out for this atom. A real orbital fades away with no edge. Gold and blue mark opposite signs of the wave.'+(p.m==null&&p.sub[1]!=='s'?' They all share one centre, and are set apart here so that each can be seen.':'')+(own.look==='cut'?(p.m==null&&p.sub[1]!=='s'?' Each is turned to show its cut side.':'')+' On the cut face, paler means the electron is more likely to be found there.':'')+' In a molecule or solid the outer shapes change.'
        :'The rings are the electron shells, brighter where more of the electrons are. Teal is s, gold is p, violet is d and red is f. The atom is drawn round, and its edge is where the outermost electrons are 90% inside. Pick an orbital to see its shape.'}};
  const root0=e=>{const S=state(),s=1/10**L;return e.b.clone().sub(S.a.b).multiplyScalar(s).add(e.o.clone().sub(S.a.o).multiplyScalar(s))};
  return own})();
