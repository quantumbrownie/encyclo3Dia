/* The engine: places every entry at its real position in metres, flies between any two, and draws what is in view.
   It knows nothing about particular subjects. Content lives in data/entries.json, shapes in models.js. */
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LY=9.461e15,AU=1.496e11,MAXL=27.1,UP=v3(0,1,0),lg=Math.log10,esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rad=Math.PI/180;

/* ---------- where things are ---------- */
const DAYS=Date.now()/864e5-10957.5; /* days since the year 2000 epoch */
const plane=(a,e,i,om,O,E)=>{const X=a*(Math.cos(E)-e),Y=a*Math.sqrt(1-e*e)*Math.sin(E),w=(om-O)*rad,o=O*rad,I=i*rad,c=Math.cos,s=Math.sin;
  const x=(c(w)*c(o)-s(w)*s(o)*c(I))*X+(-s(w)*c(o)-c(w)*s(o)*c(I))*Y,y=(c(w)*s(o)+s(w)*c(o)*c(I))*X+(-s(w)*s(o)+c(w)*c(o)*c(I))*Y,z=s(w)*s(I)*X+c(w)*s(I)*Y;return v3(x,z,-y)};
const helio=el=>{const[a,e,i,l,om,O,n]=el,M=((l+n*DAYS-om)%360)*rad;let E=M;for(let k=0;k<12;k++)E=M+e*Math.sin(E);return plane(a,e,i,om,O,E).multiplyScalar(AU)};
const onBall=(lat,lon)=>v3(Math.cos(lat*rad)*Math.cos(lon*rad),Math.sin(lat*rad),-Math.cos(lat*rad)*Math.sin(lon*rad));
const PC=3.0857e16,perp=d=>{const u=Math.abs(d.y)>.95?v3(1,0,0):v3(0,1,0);return u.addScaledVector(d,-u.dot(d)).normalize()};
/* orbits round other stars are drawn at a readable slant to our line of sight */
const tiltOf=P=>{const d=P.b.clone().normalize().negate();return new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),perp(d).multiplyScalar(Math.cos(.62)).addScaledVector(d,Math.sin(.62)).normalize())};
/* where a satellite is: its published orbit, carried forward with the drift from Earth's bulge. Good to some tens of kilometres for a week or two, then it slips along its track */
const whereCraft=(o,t)=>{const[ep,inc,raan,ec,argp,M0,n0,nd]=o,d=(t-ep)/864e5,n=n0+nd*d,a=(398600.4418/(n0*T/86400)**2)**(1/3),i=inc*rad,k=1.5*1.08262668e-3*(6378.137/(a*(1-ec*ec)))**2*n0*360,W0=(raan-k*Math.cos(i)*d)*rad,w=(argp+k*(2-2.5*Math.sin(i)**2)*d)*rad,M=(M0+360*(n0*d+nd*d*d))*rad;let E=M;for(let j=0;j<6;j++)E=M+ec*Math.sin(E);
  const v=2*Math.atan2(Math.sqrt(1+ec)*Math.sin(E/2),Math.sqrt(1-ec)*Math.cos(E/2)),r=a*(1-ec*Math.cos(E)),u=v+w,J=t/864e5+2440587.5-2451545,g=(280.46061837+360.98564736629*J)*rad,at=u=>{const x=Math.cos(W0)*Math.cos(u)-Math.sin(W0)*Math.sin(u)*Math.cos(i),y=Math.sin(W0)*Math.cos(u)+Math.cos(W0)*Math.sin(u)*Math.cos(i),z=Math.sin(u)*Math.sin(i),l=Math.atan2(y,x)-g;return[Math.asin(z)/rad,Math.atan2(Math.sin(l),Math.cos(l))/rad]};return[at(u),at(u+.001),r]};
const flyCraft=(e,t)=>{const B=BY.earth,[p,p2,r]=whereCraft(e.craft,t),n=onBall(...p).applyQuaternion(B.q),z=onBall(...p2).applyQuaternion(B.q).sub(n);z.addScaledVector(n,-z.dot(n)).normalize();const x=n.clone().cross(z);e.body=B;e.n=n;e.geo=p;e.b=B.b.clone().addScaledVector(n,r*1000);e.q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,n,z)).multiply(new THREE.Quaternion().setFromAxisAngle(UP,-.62))};
const inOrbit=e=>!!e&&!!(e.craft||e.host&&e.host.craft);
const onOrbit=(e,P,a)=>{const x=e.orbit[3]||0,r=(1-x*x)/(1+x*Math.cos(a)),v=v3(Math.cos(a),0,-Math.sin(a)).multiplyScalar(r).applyAxisAngle(v3(1,0,0),e.orbit[2]*rad);return P.tiltQ?v.applyQuaternion(P.tiltQ):e.equator?v.applyQuaternion(P.q):v};
/* a small moon keeps one end towards its planet */
const facing=(e,P)=>{const x=P.b.clone().sub(e.b).normalize(),y=UP.clone().applyQuaternion(P.q);y.addScaledVector(x,-y.dot(x)).normalize();e.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y)))};
/* the direction on the sky at a position angle measured from north through east */
const perpAt=(e,d,pa=e.pa)=>{if(pa==null)return perp(d);const[r,q]=e.radec||e.sky,n=sky(r,q+.01).sub(sky(r,q-.01)).normalize(),w=sky(r+.001,q).sub(sky(r-.001,q)).normalize();return n.multiplyScalar(Math.cos(pa*rad)).addScaledVector(w,Math.sin(pa*rad)).normalize()};
const ENT=[],BY={};let SUN=v3();
const surface=(body,lat,lon)=>{const n=onBall(lat,lon).applyQuaternion(body.q),north=onBall(Math.min(89.9,lat+.05),lon).applyQuaternion(body.q).sub(n);if(lat>89.8)north.copy(onBall(80,lon+180).applyQuaternion(body.q)).sub(n);
  const z=north.addScaledVector(n,-north.dot(n)).normalize().negate(),x=n.clone().cross(z);return{n,b:body.b.clone().addScaledVector(n,body.size/2),q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,n,z))}};
const FACE={earth:[8,120],mars:[2,-70],moon:[4,0],jupiter:[-6,-54],pluto:[15,180],mercury:[10,140],mimas:[4,-98],tethys:[18,-112],dione:[4,62],io:[-4,80],europa:[4,110],ganymede:[14,-150],callisto:[12,-70],uranus:[22,168],triton:[-20,15],miranda:[-55,20],ariel:[-25,0],umbriel:[-25,0],titania:[-25,0],oberon:[-25,0],sun:[6,0],heart:[6.9,0]};
function locate(e){
  const P=BY[e.parent];e.up=null;e.o=v3();e.q=new THREE.Quaternion();e.b=v3();
  if(e.on){const B=BY[e.on[0]],f=surface(B,e.on[1],e.on[2]);e.body=B;Object.assign(e,{n:f.n,b:f.b,q:f.q});const m=D[e.model]?.base;if(m)e.o=f.n.clone().multiplyScalar(-m*e.size)}
  else if(e.ss)e.b=BY['sagittarius-a'].b.clone();
  else if(e.craft)flyCraft(e,Date.now());
  else if(e.exhibit)setDown(e,HOME_SPOT())
  else if(e.id==='earth');
  else if(e.el)e.b=helio(e.el).add(SUN);
  else if(e.sunpos)e.b=SUN.clone();
  else if(e.gal)e.b=fromGal(...e.gal).multiplyScalar(PC);
  else if(e.orbit){const a=e.id==='moon'?(218.316+13.176396*DAYS)*rad:e.orbit[1];P.reach=Math.max(P.reach||0,e.orbit[0]);if(P.model!=='body'&&!P.tiltQ)P.tiltQ=tiltOf(P);e.b=P.b.clone().add(onOrbit(e,P,a).multiplyScalar(e.orbit[0]))}
  else if(e.sky)e.b=e.sky.spot?e.sky.spot.clone():sky(e.sky[0],e.sky[1]).multiplyScalar(e.sky[2]*LY);
  if(e.model==='moonlet')facing(e,P);
  if(e.model==='body'||e.model==='star'||e.model==='exo'){const p=e.pole?sky(e.pole[0]/15,e.pole[1]):UP.clone();e.q.setFromUnitVectors(UP,p);e.axis=p;
    /* turn the Moon so its near side faces us */
    if(e.id==='moon'){const t=e.b.clone().negate().applyQuaternion(e.q.clone().invert());e.q.multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.atan2(-t.z,t.x)))}}
  if(e.locked)keep(e,P);
  if(e.model==='hole'){const d=e.b.clone().normalize().negate();const i=(e.inc||83)*rad;e.side=perpAt(e,d);e.axis=e.side.clone().multiplyScalar(Math.sin(i)).addScaledVector(d,Math.cos(i)).normalize();e.q.setFromUnitVectors(UP,e.axis)}
  if(e.model==='exo'){const P0=BY[e.parent],s=P0.b.clone().sub(e.b).normalize();e.axis=UP.clone().applyQuaternion(P0.tiltQ);e.q.setFromUnitVectors(UP,e.axis);e.face=s.applyAxisAngle(e.axis,.85).addScaledVector(e.axis,.22).normalize()}
  e.L=lg(e.size*(e.view||(e.on&&e.model==='none'?2:1.6)));e.min=e.on?e.on[0]==='earth'?e.model!=='none'?e.L-.8:Math.max(e.L-.7,2.3):.9:/^(body|exo|star)$/.test(e.model)?lg(e.size*.42):e.model==='hole'?lg(e.size*1.9):e.L-1.3;if(e.ss)e.min=10.7;if(e.mission){e.L=8.69;e.min=.95}if(e.globe)e.min=6.05;if(e.fuse)e.min=-14.3;if(e.trip){e.L=e.trip.L;e.min=lg(e.size)-.35}if(e.con)FIG.place(e);return e}
/* Where small things go when nobody has been anywhere yet: Greenwich */
const HOME_SPOT=()=>({h:BY.earth,f:surface(BY.earth,51.4779,0),body:BY.earth});
/* The parts of an atom. The carbon atom is one of those in the twisted sides of the DNA, and the other elements are beside the reader */
let shown=0;const atomic=e=>!!(e.atom||e.table||e.id==='proton'),atomAt=()=>{const D=BY.dna;return D&&(shown||6)===6?v3(...(D.first||D).exhibit).add(v3(.44*2e-9,0,0)):v3()};
/* Everything is measured from the atom, because a proton's place can't be written down exactly as a distance from the middle of a person */
function setDown(e,{h,f,body}){const c=atomAt(),o=v3(...e.exhibit);/* the woman stands on the man's other side beside an animal, and what is in her goes along */const dna=c.x!==0,side=h.person?v3(-2*BY.human.pair,0,0):v3();if(!atomic(e)){o.sub(c);if(dna!==CELL.hers(e))o.addScaledVector(side,dna?-1:1)}if(dna)c.add(side);e.host=h;e.body=body;e.n=f.n;e.q=f.q;e.up=null;e.b=f.b.clone().addScaledVector(f.n,.85).add(c.add(beside(h)).applyQuaternion(f.q));e.o=o.applyQuaternion(f.q)}
const add=e=>{ENT.push(e);BY[e.id]=e;return e};

/* ---------- which way to look, by scale ---------- */
const look=(d,u)=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(d,v3(),u)),pitch=a=>v3(0,Math.sin(a),Math.cos(a)),mixQ=(a,b,t)=>t<=0?a:t>=1?b:a.clone().slerp(b,t);
let KEY;
const wide=()=>{const GC=BY['milky-way'].b.clone().normalize(),gd=NGP.clone().multiplyScalar(Math.cos(.55)).addScaledVector(GC,-Math.sin(.55)).normalize(),V=BY['virgo-cluster'].b.clone().normalize(),K=BY.laniakea.b.clone().normalize(),vd=V.clone().cross(K).normalize();if(vd.dot(gd)<0)vd.negate();
  KEY=[[7,pitch(.3),UP],[11.5,pitch(.8),UP],[14.5,pitch(.8),UP],[17,pitch(.35),UP],[19.2,pitch(.35),UP],[21,gd,NGP],[22.8,gd,NGP],[24.2,vd,V.clone().sub(K.clone().multiplyScalar(.6)).normalize()],[28,vd,V.clone().sub(K.clone().multiplyScalar(.6)).normalize()]].map(k=>[k[0],look(k[1],k[2]),k[2]])};
const gen=L=>{let i=0;while(i<KEY.length-2&&KEY[i+1][0]<L)i++;const a=KEY[i],b=KEY[i+1],t=ss(L,a[0],b[0]);return[mixQ(a[1],b[1],t),a[2].clone().lerp(b[2],t).normalize()]};
const rise=(e,L)=>{const e0=e.elev||(e.exhibit?.17:e.model&&e.model!=='none'?.3:e.size>e.body.size*.12?1.42:1.02),t=ss(L,e.L+.5,Math.max(e.L+1.9,6.8));return e0+(1.53-e0)*t};
function orient(e,L){const G=gen(L);let q,ax,a,b;
  if(e.trip){const z=lg(e.size);q=TRIP.view(e);if(L<z+4.6&&TRIP.sun)q=mixQ(TRIP.ride(e),q,ss(L,z+2,z+4.4));ax=e.trip.frame==='l2'?UP:v3(...e.trip.up);a=e.trip.frame==='l2'?10.2:14.6;b=a+1.4}
  else if(e.mission){const M=MISSION,u=M.N.clone().cross(M.R);q=look(M.N,u);if(M.O&&L<6)q=mixQ(look(M.ride(),M.N),q,ss(L,3.2,5.6));ax=M.N;a=9.2;b=10.6}
  else if(e.roam){const B=lg(e.body.size);e.now=e.el+(1.555-e.el)*ss(L,B-.5,B-.03);q=e.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP,e.head)).multiply(look(pitch(e.now),UP));ax=e.n;a=B+.7;b=a+1.4}
  else if(e.n){q=e.q.clone();if(e.turn)q.multiply(new THREE.Quaternion().setFromAxisAngle(UP,e.turn*rad*(1-ss(L,e.L+.35,e.L+1.7))));q.multiply(look(pitch(rise(e,L)),UP));ax=e.n;a=Math.max(lg(e.body.size)+.7,e.guest?e.L+.5:-99);b=a+1.4}
  else if(e.con){[q,ax]=FIG.look(e);a=e.Ls+.5;b=a+1.4}
  else if(e.ss){const[d,u]=SS.look();q=look(d,u);ax=u;a=e.L+.9;b=e.L+2.4}
  else if(e.face){q=look(e.face,e.axis);ax=e.axis;a=e.L+.5;b=e.L+1.9}
  else if(e.axis&&(e.model==='body'||e.model==='star'&&e.look)){const f=FACE[e.id]||[8,0];q=look(onBall(...f).applyQuaternion(e.q),e.axis);ax=e.axis;a=e.L+.5;b=e.L+1.9}
  else if(e.model==='hole'){{const d=e.b.clone().normalize().negate();const up=e.eht?perpAt(e,d,0):perp(d);q=look(d,e.pa?up:e.side);ax=e.inc?up:e.axis}a=e.L+.9;b=e.L+2.6}
  else if(e.sky&&!e.sky.far&&e.id!=='milky-way'&&e.id!=='laniakea'&&e.id!=='virgo-cluster'&&!e.group){const d=e.b.clone().normalize().negate();q=look(d,Math.abs(d.y)>.95?v3(1,0,0):UP);ax=UP;a=e.L+.7;b=e.L+2.4}
  else return G;const t=ss(L,a,b);return[mixQ(q,G[0],t),ax.clone().lerp(G[1],t).normalize()]}

/* the view drifts from an entry to its parent, and on outwards, once the gap between them is small on screen */
const line=e=>{const c=[];if(e.exhibit||e.guest)return[e.host,...line(e.host)];let p=e.body||BY[e.parent];while(p){c.push(p);p=p.id==='local-group'?BY.laniakea:BY[p.parent]}return c};
function aim(e,L){const o=e.o.clone(),at=v3();let from=(e.Ls||e.L)+.25;if(e.lift&&e.n)at.copy(e.n).multiplyScalar(e.lift*e.size*(1-ss(L,e.L+.5,e.L+1.6)));if(e.pair)at.add(v3(BODY.pair()*BODY.lean(e,L),0,0).applyQuaternion(e.q).multiplyScalar(1-ss(L,e.L+.5,e.L+1.6)));if(e.pan)at.add(e.pan);if(e.trip){const l=e.trip.frame==='l2',S=l?v3():BY.sun.b;at.copy(S).sub(e.b).multiplyScalar(l?.45*ss(L,8.6,9.4):ss(L,10.5,12)*(1-.5*(e.trip.mid?ss(L,13,13.6):0)));from=l?10.2:14.4}if(e.mission){at.copy(MISSION.C).sub(e.b).multiplyScalar(ss(L,7.7,8.6));from=9.2}for(const p of e.up||(e.up=line(e))){const d=p.b.clone().sub(e.b).add(p.o).sub(e.o),gap=d.distanceTo(at);if(gap<1e-18)continue;const s=Math.max(from,lg(gap*3)),t=ss(L,s,s+.8);if(!t)break;at.lerp(d,t);from=s+.8;if(t<1)break}MOONS.centre(e,at);return{b:e.b,o:o.add(at)}}

/* ---------- stage ---------- */
/* without WebGL the rest of this file can't run, so app.js says why */
let no3D=false;const R=(()=>{try{const canvas=$('gl');/* our own context, because three.js always makes one that can be see-through, and the page would show through some shapes */if(self.GPU_ON)return GPU.renderer(canvas);return new THREE.WebGLRenderer({canvas,context:canvas.getContext('webgl2',{alpha:false,antialias:true})})}catch(e){no3D=true;throw e}})();R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false;R.localClippingEnabled=true;
const scene=new THREE.Scene(),root=new THREE.Group(),FOV=36,cam=new THREE.PerspectiveCamera(FOV,1,.02,900);scene.add(root);
const sunL=new THREE.DirectionalLight('#fff',.88);const hemi=new THREE.HemisphereLight('#dfeaff','#6a6e80',.42);for(const c of[sunL.color,hemi.color,hemi.groundColor])c.multiplyScalar(Math.PI);/* three.js divides by pi, so that an intensity of 1 here shows a white wall as white */scene.add(sunL,sunL.target,hemi);
/* see-through parts are drawn from the farthest to the nearest, by where each one's own origin is, and in the order they were made if that is the same. three.js would go by the middle of each shape, which puts parts of one model in another order */
const deep=o=>{const m=cam.matrixWorldInverse.elements,p=o.matrixWorld.elements;return m[2]*p[12]+m[6]*p[13]+m[10]*p[14]};R.setTransparentSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||deep(a.object)-deep(b.object)||a.id-b.id);
const alpha=(G,a,d)=>{for(const[m,[b,tr]]of G.userData.m){if(m.uniforms){const big=m.userData.big;m.uniforms.a.value=m.uniforms.k?a*(big===1&&!G.userData.sky?cl(d*1.7,.06,1):big<1?cl(d*1.15,.05,1):1):a;if(m.uniforms.k){m.uniforms.k.value=PR*(big===1?1:cl(.75+d*.45,.8,1.7));m.uniforms.f.value=DIST}}else{const t=tr||a<.995;m.opacity=b*a;if(m.transparent!==t){m.transparent=t;m.needsUpdate=true}}}};
/* ---------- graphics memory ----------
   Everything drawn goes through put, which notes when. Once the graphics card holds more than tidy.room bytes, the parts that have gone longest
   without being drawn are taken off it. They stay in ordinary memory, and three.js sends them back by itself when they're next drawn. */
const HELD=new Map();let frame=0,tidied=0,lost=0;
const holds=G=>{const S=new Map(),tex=t=>{if(!t||!t.isTexture||t.isRenderTargetTexture)return;const i=t.image;if(i&&i.width)S.set(t,i.width*i.height*(t.type===THREE.FloatType?16:t.type===THREE.HalfFloatType?8:4)*(t.generateMipmaps?1.33:1))};
  G.traverse(q=>{const b=q.geometry;if(b)S.set(b,[...Object.values(b.attributes),b.index].reduce((n,a)=>n+(a?(a.data||a).array.byteLength:0),0));for(const m of[q.material].flat())if(m){for(const k in m)tex(m[k]);for(const k in m.uniforms)[m.uniforms[k].value].flat().forEach(tex)}});return S};
function tidy(){const now=performance.now();if(now-tidied<1500)return;tidied=now;
  const size=new Map(),all=[...HELD].sort((a,b)=>b[1].at-a[1].at).map(([G,h])=>({G,h,S:holds(G)})),bufs=new Set(),mine=b=>[...Object.values(b.attributes),b.index];let sum=0;
  for(const{G,h,S}of all){let more=0;for(const[k,n]of S)if(!size.has(k))more+=n;
    if(h.frame===frame||now-h.at<2000||sum+more<=tidy.room){sum+=more;for(const[k,n]of S){size.set(k,n);if(k.isBufferGeometry)mine(k).forEach(a=>bufs.add(a))}continue}
    HELD.delete(G);for(const k of S.keys())if(!size.has(k)&&!(k.isBufferGeometry&&mine(k).some(a=>a&&bufs.has(a))))k.dispose()}
  tidy.sum=sum}
tidy.room=(Math.min(screen.width,screen.height)<820?250:700)*1e6;
/* phones take the 3D view away from a page that has been in the background. three.js puts back everything but the pictures from PIC */
if(R)$('gl').addEventListener('webglcontextrestored',()=>PIC.again());
/* Build a page's model when the flight to it starts, and have the graphics chip make its drawing programs meanwhile: one for fading in and one for standing still.
   Until they are ready the flight goes on without the model, because drawing it would stop everything until they are. */
let AHEAD=!!R&&R.extensions.has('KHR_parallel_shader_compile');/* without this, making the programs early would only move the stop */
const prepare=e=>{if(e&&e.G&&PIC.gone.size)PIC.see(e.G);if(!e||e.G||!D[e.model]||!AHEAD)return;const G=MODEL(e),go=a=>{alpha(G,a,1);return R.compileAsync(G,cam,scene)};G.userData.wait=performance.now()+1200;
  Promise.all([go(1),go(.5)]).catch(()=>{}).then(()=>{G.userData.wait=0;dirty=true})};
const put=(G,p,d,a,clear,q)=>{if(fl&&G.userData.wait>performance.now()){if(clear)R.clearDepth();return}if(PIC.gone.size)PIC.see(G);HELD.set(G,{at:performance.now(),frame});root.add(G);G.position.copy(p);G.scale.setScalar(d);if(q)G.quaternion.copy(q);alpha(G,a,d);if(clear)R.clearDepth();R.render(scene,cam);root.remove(G)};
const field=(a,b,n,pal,z)=>{const F=[];for(let d=a;d<b;d++){const L=[];for(let i=0;i<n;i++){const q=fib(4999,Math.floor(rnd()*4999)),r=10**(rnd()**.7),c=hex(pal[Math.floor(rnd()*pal.length)]);L.push([q[0]*r,q[1]*r,q[2]*r,z[0]+rnd()**3*z[1],...c,.4+rnd()*.6])}const G=wrap(G=>points(G,L));G.userData.sky=1;F.push([10**d,G])}return F};
const GALS=field(22.2,25.2,170,['#ffd9b0','#b9ccff','#fff'],[2.2,5]);
const SKY=wrap(skyBall);SKY.userData.sky=1;
/* real layers, filled in when their data arrives: naked-eye stars, Gaia stars, planet systems */
let BRIGHT=null,NEARBY=null,GAIA=null,HOSTS=null;const LAY={arms:1,gaia:0,exo:0,bh:0,disc:1,doppler:1,eht:0,clouds:1,night:1,aurora:1,ice:1,sst:0,photo:0,jet:0,sea:0,ocean:0,trade:0,jul:0,jan:0,drift:0,plates:0,quakes:0,volc:0,coast:0},layerOn=(k,e=cur)=>e&&e.set&&(k in e.set||FLOWKEYS.includes(k)||GEOKEYS.includes(k))?!!e.set[k]:!!(LAY[k]||e&&e.layer===k||SECTION.layer===k),lays=()=>{const o={};for(const k in LAY)o[k]=layerOn(k);o.past=cur&&cur.time?PAST.t:-1;o.flow=FLOWKEYS.some(k=>o[k]);o.plain=!!(cur&&(cur.war||cur.realm||cur.ice));if(cur&&cur.stops)for(const k of['night','clouds','aurora'])o[k]=LIVES.layer(k);return o};
const starLayers=D0=>{const S=D0.sky.map(([r,d,D,m,c])=>[sky(r,d),D,m,hex(heat(tempOf(c)))]);BRIGHT=wrap(G=>points(G,S.map(([d,,m,c])=>[d.x*300,d.y*300,d.z*300,cl(8.4-m*1.15,1.2,10),...c,cl(1.15-m*.13,.16,1)])));NEARBY=wrap(G=>points(G,S.filter(s=>s[1]&&s[1]<4000).map(([d,D,m,c])=>[d.x*D/100,d.y*D/100,d.z*D/100,cl(5.4-m*.5,1.5,5),...c,.75])));BRIGHT.userData.sky=NEARBY.userData.sky=1;LENS.U.cat.value=starCells(D0);dirty=true};
const starCells=D0=>{const N=48,K=6,A=new Float32Array(N*6*N*K*4),n=new Uint8Array(6*N*N),cell=(x,y,z)=>{const a=Math.abs(x),b=Math.abs(y),c=Math.abs(z);let f,u,v;if(a>=b&&a>=c){f=x>0?0:1;u=y/a;v=z/a}else if(b>=c){f=y>0?2:3;u=x/b;v=z/b}else{f=z>0?4:5;u=x/c;v=y/c}const i=q=>Math.min(N-1,Math.floor((q*.5+.5)*N));return f*N+i(u)+N*6*i(v)};
  for(const[r,d,,m,c]of[...D0.sky].sort((a,b)=>a[3]-b[3])){const w=sky(r,d),q=v3(w.dot(GX),w.dot(GY),w.dot(GZ)).normalize(),e1=perp(q).multiplyScalar(.009),e2=q.clone().cross(e1),S=new Set([cell(q.x,q.y,q.z)]);for(let i=0;i<8;i++){const p=q.clone().addScaledVector(e1,Math.cos(i*T/8)).addScaledVector(e2,Math.sin(i*T/8));S.add(cell(p.x,p.y,p.z))}
    const b=Math.max(1,Math.round(400*10**(-.15*(m+1.5)))),t=cl(tempOf(c),2500,39000)/40000;for(const k of S){if(n[k]>=K)continue;const x=k%(N*6),y=(k/(N*6)|0)*K+n[k]++;A.set([q.x,q.y,q.z,b+t],(y*N*6+x)*4)}}
  const X=new THREE.DataTexture(A,N*6,N*K,THREE.RGBAFormat,THREE.FloatType);X.minFilter=X.magFilter=THREE.NearestFilter;X.generateMipmaps=false;X.needsUpdate=true;return X};
const gaiaLayer=q=>{const L=[],P=(A,c,z,a)=>{for(let i=0;i<A.length;i+=3){const p=fromGal(A[i]/1000,A[i+1]/1000,A[i+2]/1000);L.push([p.x,p.y,p.z,z,...c,a])}};const mk=()=>{const l=L.splice(0),G=wrap(G=>points(G,l));G.userData.sky=1;return G};P(q.hot,[.56,.76,1],1.7,.6);const a=mk();P(q.cepheids,[1,.82,.4],2.4,.9);GAIA=[a,mk()];dirty=true};
const hostLayer=S=>{HOSTS=wrap(G=>points(G,S.filter(s=>s[3]).map(s=>{const p=sky(s[1]/15,s[2]).multiplyScalar(s[3]/1000);return[p.x,p.y,p.z,2.4,.5,1,.72,.8]})));HOSTS.userData.sky=1;dirty=true};
const DOT=wrap(G=>glow(G,'#fff',1,1)),dot=(p,px,a,c)=>{DOT.userData.m[0][0].color.set(c);put(DOT,p,px/V,a,0)};
const loop3=pts=>wrap(G=>{const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(pts.flatMap(p=>[p.x,p.y,p.z]),3));const l=new THREE.Line(b,new THREE.LineBasicMaterial({color:'#fff',depthWrite:false}));l.frustumCulled=false;G.add(l)});
const orbitOf=e=>e.ring||(e.ring=loop3([...Array(1801)].map((_,i)=>{const t=i/1800*T;if(e.el){const[a,x,I,,om,O]=e.el;return plane(1,x,I,om,O,t)}return onOrbit(e,BY[e.parent],t)})));
/* pictures of anything but the page that is open wait their turn */const MODEL=e=>{if(!e.G){PIC.low=!!cur&&e!==cur&&!(cur.on&&cur.on[0]===e.id);try{e.G=wrap(G=>D[e.model](G,e))}finally{PIC.low=false}}return e.G};

/* background colour of each realm, small to large */
const COL=[[-15,6,30,38],[-10.5,4,24,32],[-8.6,5,28,36],[-7.5,64,20,62],[-5,112,28,52],[-3,96,58,34],[-.5,24,104,146],[3,30,104,150],[6,14,44,92],[8,7,12,30],[14,5,6,16],[20,7,8,22],[24,13,8,26],[28,8,5,16]];
const col=L=>{let i=0;while(i<COL.length-2&&COL[i+1][0]<L)i++;const a=COL[i],b=COL[i+1],t=cl((L-a[0])/(b[0]-a[0]));return[1,2,3].map(k=>a[k]+(b[k]-a[k])*t)};
const isHome=e=>e.id==='earth'||e.body===BY.earth;
/* air colour seen from the ground, where a world has air */
const AIR={mars:[172,122,86],venus:[196,144,78],titan:[178,122,48],lava:[92,36,20],rock:[60,44,38],mild:[92,140,168],ice:[96,118,136],sun:[150,72,14]},airOf=e=>{const b=e.body||e;return AIR[b.id]||AIR[b.look]||(b.model==='star'?AIR.sun:EXO[b.look]?hex(EXO[b.look][1]).map(v=>v*150):null)};
const dayOf=(e,L)=>!inOrbit(e)&&(e.n||e.model==='body'||e.model==='exo')&&airOf(e)?1-ss(L,3.6,Math.min(6,lg((e.body||e).size)-.9)):0,tiny=(e,L)=>e.exhibit?1-ss(L,-2.6,-1):0,mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const bgOf=(e,L)=>e.solo>1?[6,15,34]:e.solo?mix3([6,15,34],col(L),ss(L,3.4,5)):e.fuse?FUSE.bg(L):e.deep?mix3(e.deep,col(L),ss(L,3.4,5)):e.trip?mix3([3,5,11],col(L),e.trip.frame==='l2'?ss(L,9.8,11):ss(L,14.4,15.4)):e.mission?mix3([3,5,11],col(L),ss(L,9,10)):inOrbit(e)&&L<7?[3,5,11]:isHome(e)?col(L):mix3(mix3(col(Math.max(L,13)),airOf(e)||[0,0,0],dayOf(e,L)),col(L),tiny(e,L)),spaceOf=(e,L)=>e.fuse?ss(L,8,8.75):inOrbit(e)||e.mission||e.trip?1:isHome(e)?ss(L,7,9):(1-dayOf(e,L))*(1-tiny(e,L));

/* ---------- close-up map of Earth, drawn from vector outlines around the current spot ---------- */
let MAP=null,mapWait=null;
const loadMap=()=>mapWait||(mapWait=PIC.hold(fetch('data/map.json').then(r=>r.json())).then(m=>{for(const k of['land','urban','lake','river','border'])m[k]=m[k].map(r=>{for(let i=2;i<r.length;i+=2)if(r[i]>180*m.q)r[i]-=360*m.q;else if(r[i]<-180*m.q)r[i]+=360*m.q; /* outlines that cross the date line */
    if(k==='land'){let n=0,yy=r[1];for(let i=2;i<r.length;i+=2){n+=r[i];yy+=r[i+1]}if(Math.abs(n)>300*m.q)r.push(0,-90*m.q-yy,-n,0)} /* Antarctica wraps the pole */
    const P=new Float32Array(r.length);let x=0,y=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<r.length;i+=2){x+=r[i];y+=r[i+1];const X=x/m.q,Y=y/m.q;P[i]=X;P[i+1]=Y;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}return{P,x0,x1,y0,y1}});MAP=m;patches.forEach(p=>p.L=99);dirty=true}).catch(()=>{mapWait=null}));
const patch=(k,px)=>{const c=document.createElement('canvas');c.width=c.height=px;const t=new THREE.CanvasTexture(c);t.anisotropy=8;const n=40,b=new THREE.PlaneGeometry(1,1,n,n),m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}),G=wrap(G=>{const q=new THREE.Mesh(b,m);q.frustumCulled=false;G.add(q)});return{k,px,c,t,n,b,G,L:99,h:1}};
const patches=[patch(6,1024),patch(1.55,1536),patch(.82,2048)];let still=0;
/* outlines as seen from straight above a pole, in degrees from it */
const polar=(r,s)=>r[s]||(r[s]=r.P.map((v,i)=>{const o=r.P[i&~1]*rad,c=90-s*r.P[i|1];return i&1?c*s*Math.cos(o):c*Math.sin(o)}));
function drawPatch(p,at,L){const E=BY.earth,x=p.c.getContext('2d'),N=p.px,h=p.k*10**L,u=at.clone().applyQuaternion(E.q.clone().invert()).normalize(),lat=Math.asin(u.y)/rad,lon=Math.atan2(-u.z,u.x)/rad,dy=Math.min(h/111195,50),dx=Math.min(dy/Math.max(.06,Math.cos(lat*rad)),150),X0=lon-dx,Y1=lat+dy,kx=N/(2*dx),ky=N/(2*dy),PO=Math.abs(lat)>(L<5.75?74:60)?Math.sign(lat):0,co=90-Math.abs(lat),px=co*Math.sin(lon*rad)-dy,py=co*PO*Math.cos(lon*rad)-dy;
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.fillStyle='#34718f';x.fillRect(0,0,N,N);
  const each=(k,line)=>{if(PO){for(const r of MAP[k]){if(90-Math.max(r.y1*PO,r.y0*PO)>co+dy*1.42)continue;const P=polar(r,PO),D=r.P;for(let i=0;i<P.length;i+=2){const a=(P[i]-px)*ky,b=(P[i+1]-py)*ky;/* skip the seam where Antarctica is cut to the pole */i&&!(line&&(D[i+1]<-89||D[i-1]<-89))?x.lineTo(a,b):x.moveTo(a,b)}}return}for(const o of[-360,0,360])for(const r of MAP[k])if(r.x1+o>X0&&r.x0+o<X0+2*dx&&r.y1>Y1-2*dy&&r.y0<Y1){const P=r.P;for(let i=0;i<P.length;i+=2){const a=(P[i]+o-X0)*kx,b=(Y1-P[i+1])*ky;i?x.lineTo(a,b):x.moveTo(a,b)}}};
  const go=(k,fill,st,w)=>{x.beginPath();each(k);if(fill){x.fillStyle=fill;x.fill('evenodd')}if(st){if(PO){x.beginPath();each(k,1)}x.strokeStyle=st;x.lineWidth=w;x.stroke()}},w=N/700;x.lineJoin='round';
  if(PO>0){/* sea ice */const a=-px*ky,b=-py*ky,g=x.createRadialGradient(a,b,0,a,b,11*ky);g.addColorStop(0,'#d9e3ea');g.addColorStop(.72,'#d5e0e8');g.addColorStop(1,'#d5e0e800');x.fillStyle=g;x.fillRect(0,0,N,N)}
  const S=L<5.75?CITY.near(lat,lon,L):[],show=CITY.see(L,S),see=PO||lat<-58||!PHOTOS.can()?0:show,P=see?PHOTOS.plan(p,L,X0,Y1,dx,dy,kx,ky):null,under=!P||!P.full||see<1;p.see=show;if(!PO&&lat>=-58&&show&&PHOTOS.retry())PHOTOS.plan(p,L,X0,Y1,dx,dy,kx,ky);
  if(under)go('land',lat<-62?'#dfe8ec':'#6b6058',P?null:'#8fd0cb',w*1.4);
  /* tint the land with its own colours; the picture is coarse, so this fades out close to the ground, except around real 3D ground, which it has to match */
  const pic=!PO&&lat>-58&&HOME.U.tint.value&&HOME.U.ground.value,t=pic&&under?cur.model==='land'||see===1?1:ss(L,5.1,5.9):0;if(t>0){const I=pic.image,ih=I.height/180;x.save();x.beginPath();each('land');x.clip('evenodd');x.globalAlpha=t;x.imageSmoothingQuality='high';for(const o of[-360,0,360])x.drawImage(I,0,0,I.width,ih*150,(o-180-X0)*kx,(Y1-90)*ky,360*kx,150*ky);x.restore()}
  const line=()=>{x.setLineDash([w*6,w*4]);go('border',null,'#fff6d8',w*1.3);x.setLineDash([])};
  if(see<1){go('urban','#a58c76');go('lake','#5aa9ae');go('river',null,'#62aeb6',w*(dy<4?1.5:.7));line()}
  if(L<5.75){p.city=S.length;if(S.length&&!PO&&see<1)CITY.draw(x,S,X0,Y1,kx,ky,N,L,dy)}
  if(P){PHOTOS.paint(x,P,Y1,ky,see);line()}
  if(L<5.75&&!PO)CITY.drawPhotos(x,S,X0,Y1,kx,ky,N,lat,lon,L);
  x.globalCompositeOperation='destination-in';const q=x.createRadialGradient(N/2,N/2,N*.36,N/2,N/2,N*.5);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');x.fillStyle=q;x.fillRect(0,0,N,N);
  const pos=p.b.attributes.position,uv=p.b.attributes.uv,r=E.size/2;p.c0=u.clone().applyQuaternion(E.q);let i=0;for(let a=0;a<=p.n;a++)for(let b=0;b<=p.n;b++,i++){const fx=b/p.n,fy=a/p.n,X=px+fx*2*dy,Y=py+fy*2*dy,P=(PO?onBall(PO*(90-Math.hypot(X,Y)),Math.atan2(X,Y*PO)/rad):onBall(cl(Y1-fy*2*dy,-90,90),X0+fx*2*dx)).applyQuaternion(E.q).sub(p.c0).multiplyScalar(r/h);pos.setXYZ(i,P.x,P.y,P.z);uv.setXY(i,fx,1-fy)}pos.needsUpdate=uv.needsUpdate=true;p.t.needsUpdate=true;p.L=L;p.h=h;p.lat=lat;p.lon=lon}

/* ---------- state, flight ---------- */
let DIST0=3,CLOCK=0,cur=null,L=8,W=1,H=1,cx=0,cy=0,V=1,top0=0,bot=1,yaw=0,tilt=0,sway=0,fl=null,go=null,hits=[],drag=false,dirty=true,cities=[],cityAt=0,cityKey='',COUNTRIES=[],PLACES=null;
let roam=null,ZT=null,spin=null;const foc=()=>roam||cur;
/* On the way, each end keeps the turn it has close by. Turning to the plane of the galaxy and back again, high up on a long flight, only makes the reader dizzy */
const upTo=(e,l)=>Math.min(L,e.n&&e.body?Math.max(lg(e.body.size)+.7,e.guest?e.L+.5:-99):Math.max(e.L,l));
/* From one turn to the other, always the same way round. Both ends change on the way, and where they are half a turn apart the shorter way round can switch sides */
const swing=(f,a,b,t)=>{if(!f.way||t<=0||t>=1)return mixQ(a,b,t);a=a.clone();b=b.clone();if(a.dot(f.way[0])<0)a.set(-a.x,-a.y,-a.z,-a.w);if(b.dot(f.way[1])<0)b.set(-b.x,-b.y,-b.z,-b.w);
  const w=Math.acos(cl(a.dot(b),-1,1)),s=Math.sin(w);if(s<1e-3)return mixQ(a,b,t);const j=Math.sin((1-t)*w)/s,k=Math.sin(t*w)/s;return a.set(a.x*j+b.x*k,a.y*j+b.y*k,a.z*j+b.z*k,a.w*j+b.w*k).normalize()};
let LEFT=null;/* a turn that is still to be made up after a flight was stopped by hand: [turn, how much of it is left] */
const state=()=>{ /* where the camera is aimed right now, and how it is turned */
  if(!fl){const c=foc(),a=aim(c,L);if(go){a.o.add(go)}let[q,ax]=orient(c,L);if(LEFT)q=q.clone().multiply(mixQ(ONE,LEFT[0],ss(LEFT[1],0,1)));return{a,q,ax,bg:bgOf(c,L),sp:spaceOf(c,L)}}
  const f=fl,s=f.S*f.e,x=f.S-s;let a;
  if(FIG.pan(f)){const q=mixQ(f.q0,orient(f.to,f.to.L)[0],f.e);a={b:SUN,o:v3(0,0,-DIST*10**L).applyQuaternion(q)};return{a,q,ax:orient(f.to,f.to.L)[1],bg:mix3(bgOf(f.from,L),bgOf(f.to,L),f.e),sp:1}}
  if(s<f.top)a={b:f.A.b,o:f.A.o.clone().addScaledVector(f.dir,f.wA/f.r2*Math.sinh(f.rho*s)/Math.cosh(f.rho*s+f.r0))};
  else a={b:f.B.b,o:f.B.o.clone().addScaledVector(f.dir,-f.wB/f.r2*Math.sinh(f.rho*x)/Math.cosh(f.rho*x-f.r1))};
  const t=ss(f.e,.3,.7),[q0,x0]=orient(f.from,upTo(f.from,lg(f.wA))),[q1,x1]=orient(f.to,upTo(f.to,-99)),c0=bgOf(f.from,L),c1=bgOf(f.to,L);let q=swing(f,q0,q1,t);/* turned some other way when it set off */if(f.off&&f.t<.6)q=q.clone().multiply(mixQ(f.off,ONE,ss(f.t,0,.6)));return{a,q,ax:x0.clone().lerp(x1,t).normalize(),bg:mix3(f.bg||c0,c1,t),sp:spaceOf(f.from,L)*(1-t)+spaceOf(f.to,L)*t}};
/* a world that spins on its side is drawn lying over: roll is how far it leans to the right, in degrees */
let ROLL=0;const lean=e=>e.roll?e.roll*rad*(1-ss(L,e.L+.5,e.L+1.9))*(1-SECTION.upright(e)):0,leaning=()=>{if(!fl)return lean(foc());const t=ss(fl.e,.3,.7);return lean(fl.from)*(1-t)+lean(fl.to)*t},
/* a push of the finger, in the world's own directions */pushed=(dx,dy)=>[dx*Math.cos(ROLL)-dy*Math.sin(ROLL),dx*Math.sin(ROLL)+dy*Math.cos(ROLL)];
/* smooth zoom-and-pan path (van Wijk and Nuij), in a form that stays exact over 40 powers of ten */
const labs_=()=>LABS[LABS.length-1];let LABS=[];
const ONE=new THREE.Quaternion(),turnOf=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))))/rad;
/* where a flight is on its path: u goes from 0 to 1 */
const along=(f,u)=>{f.e=u;const s=f.S*u;L=lg(f.wA)+(s<f.top||f.S<1e-6?(Math.log(Math.cosh(f.r0))-Math.log(Math.cosh(f.rho*s+f.r0)))/Math.LN10:(lg(f.wB)-lg(f.wA))+(Math.log(Math.cosh(f.r1))-Math.log(Math.cosh(f.r1-f.rho*(f.S-s))))/Math.LN10)};
/* How long a flight takes, and how that time is shared out. Go along the path once beforehand and add up how much the picture zooms and turns; the flight then
   spends its time where the most happens, so it never whips round in a moment. f.C is the share of the time gone by at each step of the path */
function plan(f){const N=160,l0=L,D=[];along(f,.5);{const a=orient(f.from,upTo(f.from,lg(f.wA)))[0],b=orient(f.to,upTo(f.to,-99))[0];if(a.dot(b)<0)b.set(-b.x,-b.y,-b.z,-b.w);f.way=[a.clone(),b.clone()]}let q0=null,l=0;for(let i=0;i<=N;i++){along(f,i/N);const q=state().q;if(i)D.push(Math.hypot((L-l)/8,turnOf(q,q0)/150)+1e-4);q0=q;l=L}
  let T=0;f.C=[0];for(let i=0;i<N;i++){let s=0,n=0;for(let k=Math.max(0,i-6);k<=Math.min(N-1,i+6);k++){s+=D[k];n++}f.C.push(T+=s/n)}f.C=f.C.map(c=>c/T);
  const all=D.reduce((a,b)=>a+b);f.ms=cl(all*1500,f.least,9000);along(f,0);L=l0}
/* set off turned the way the view is at this moment, and lose the difference on the way */
const carry=q=>{const o=state().q.clone().invert().multiply(q),a=turnOf(o,ONE);fl.off=a>.05?o:null;fl.ms=Math.max(fl.ms,a*14)};
function fly(e,quick){e.pan=null;TRIP.sync(0);if(e.trip){TRIP.load(e);if(TRIP.D[e.trip.file].ready)TRIP.set(e,e.t0)}if(!e.mission)MISSION.sync(0);else MISSION.load(e);const at0=cur&&state(),now=cur?at0.a:aim(e,e.L),from=foc()||e;go=LEFT=null;ZT=spin=null;roam=null;const B=aim(e,e.L),d=B.b.clone().sub(now.b).add(B.o).sub(now.o),D0=d.length(),wA=10**L,wB=10**e.L,rho=1.3,r2=rho*rho;const stay=FIG.on(cur)&&Math.abs(L-cur.L)<1.2&&(cur.con==='all'||FIG.turned()<.02);cur=e;FIG.k=FIG.go=null;const q0=cam.quaternion.clone();if(stay)yaw=tilt=sway=0;
  if(calm||quick){fl=null;L=e.L;yaw=tilt=0;dirty=true;return}
  const u=Math.max(D0,Math.min(wA,wB)*1e-7),b0=(wB/wA-wA/wB+r2*r2*u/wA*(u/wB))*wB/(2*r2*u),b1=(wB/wA-wA/wB-r2*r2*u/wA*(u/wB))*wA/(2*r2*u),r0=-Math.asinh(b0),r1=-Math.asinh(b1),S=(r1-r0)/rho;
  fl={A:now,B,from,to:e,dir:D0?d.multiplyScalar(u/D0/u):v3(),wA,wB,rho,r2,r0,r1,S,top:cl(-r0/rho,0,S),stay,q0,e:0,t:0,/* parts of the body and of a cell fade into each other, which needs a little longer */least:(from.micro||from.anat)&&(e.micro||e.anat)?2600:1200};plan(fl);if(!FIG.pan(fl))carry(at0.q);dirty=true}
function step(dt){if(fl){const f=fl;f.t=Math.min(1,f.t+dt/f.ms);{/* the time gone by, with a soft start and end, looked up in the plan */const c=ss(f.t,0,1),C=f.C;let i=0,j=C.length-1;while(j-i>1){const m=i+j>>1;C[m]<=c?i=m:j=m}along(f,(i+(c-C[i])/(C[j]-C[i]))/(C.length-1))}const k=1-Math.min(1,dt/(cur.con?110:300));yaw*=k;tilt*=k;if(f.t>=1){L=cur.L;fl=null;if(cur.con)yaw=tilt=0}dirty=true}
  if(LEFT){if((LEFT[1]-=dt/600)<=0)LEFT=null;dirty=true}
  if(go){go.multiplyScalar(Math.exp(-dt/220));if(go.length()<10**L*1e-4)go=null;dirty=true}}
/* taking over by hand mid-flight: settle on whichever end is nearer */
function grab(){if(!fl)return;const{a,q}=state(),f=fl,off=e=>{const c=aim(e,L);return a.b.clone().sub(c.b).add(a.o).sub(c.o)},x=off(f.from),y=off(f.to);fl=null;const back=x.length()<y.length()&&f.from!==f.to;if(back){if(f.from.roam)roam=f.from;else if(f.from.stops&&f.from.id===f.to.id)LIVES.back(f.from);else{cur=f.from;article(cur)}}go=back?x:y;if(go.length()>10**L*2)go.setLength(10**L*2);LEFT=null;const o=state().q.clone().invert().multiply(q);if(turnOf(o,ONE)>.5)LEFT=[o,1]}
const zoom=d=>{grab();L=cl(L+d,foc().min,MAXL);dirty=true};

/* ---------- small things wherever you are ---------- */
/* the everyday-and-smaller entries have no fixed address, so they are set down at the place being viewed */
const FREE={id:'free',size:1,b:v3(),q:new THREE.Quaternion()};
/* Beside an animal rather than in it: where its page puts the person to compare it with. Everything here moves by the same amount, so that a cell stays in its body */
const beside=h=>/^(animal|beast)$/.test(h.model)?h.person?v3(h.person[0]-BY.human.exhibit[0],h.person[2]||0,h.person[1]):h.size>.2?v3(-h.size/2-.9,0,0):v3():v3();
function settle(h){if(!h||h.exhibit||h.guest)return;if(h.solo&&h.on)h={...h,b:surface(BY[h.on[0]],h.on[1],h.on[2]).b};/* a scene hangs a little above its place */if(h.beast_&&h.beast_.who){h.beast_.who=false;if(h.beast_.p)h.beast_.p.visible=false}if(h.stops)h=h.first&&h.first.exhibit&&h.on?{id:'spot',name:pos(h.on[1],h.on[2]),kind:'Spot on Earth',parent:'earth',text:'A spot you saw on Earth.',facts:{},on:h.on,b:h.b,n:h.n,q:h.q,o:h.o,body:h.body,model:'none',size:1e4,L:4,temp:1}:{...h};/* this page moves about, so keep the place where it is now */let f,body;if(h.n){f={b:h.b,n:h.n,q:h.q};body=h.body}else if(/^(body|exo|star)$/.test(h.model)&&h.id!=='solar-system'&&!(h.sys&&h.model==='star'&&L>lg(h.size)+1.2)){const u=cam.position.clone().normalize().applyQuaternion(h.q.clone().invert());f=surface(h,Math.asin(cl(u.y,-1,1))/rad*.7,Math.atan2(-u.z,u.x)/rad);body=h}else{f={b:h.b,n:UP,q:FREE.q};body=FREE}
  ANCH={h,f,body};anchor()}
let ANCH=null;const anchor=()=>{const at=ANCH||HOME_SPOT();for(const e of ENT)if(e.exhibit)setDown(e,at)};
/* ground on worlds that have no street-level map */
let jet=null,SOIL=null;const soilCol=e=>({mars:'#c0703f',moon:'#9b9892',mercury:'#8d857d',venus:'#cf9450',titan:'#a8783a',pluto:'#cdb497',europa:'#d8d0c0',io:'#cfbf62'}[e.id]||(EXO[e.look]?EXO[e.look][1]:e.model==='star'?'#ff9a2e':e.color||'#8a8580')),gassy=e=>/jupiter|saturn|uranus|neptune/.test(e.id)||/mini|giant|cold|hot|ultra/.test(e.look||'')||e.model==='star';
function soil(e,relB){const c=foc(),h=c.n&&c.body===e?c:fl&&fl.from.n&&fl.from.body===e?fl.from:null;if(!h||gassy(e))return;const a=(1-ss(L,3.3,4.8))*(h.guest?ss(L,1.5,3):h.exhibit?ss(L,-2.6,-1.2):1);if(a<.02)return;if(!SOIL)SOIL=wrap(G=>mesh(G,new THREE.CircleGeometry(11,48).rotateX(-Math.PI/2),groundMat()));
  const f=((L%1)+1)%1,u=SOIL.userData.m[0][0].uniforms;u.c.value.set(soilCol(e));u.s.value=10**f*.5;u.f.value=ss(f,.35,1);{const k=.5/10**Math.floor(L),w=v=>((v*k)%1000+1000)%1000;u.o.value.set(w(h.mx||0),w(h.mz||0))}const p=relB(h.exhibit?h.b.clone().addScaledVector(h.n,-.85):h.b);if(p.length()>6)return;put(SOIL,p,1,a,1,h.q)}

/* ---------- light around black holes ---------- */
/* the ray tracer from "Fall into a black hole": every pixel follows one light path through Schwarzschild spacetime.
   Lengths are in units of the horizon radius. Far-off rays use the weak-field bend, so any distance works. */
const LENS=(()=>{const T3=THREE,rt=()=>new T3.WebGLRenderTarget(4,4,{type:T3.HalfFloatType,depthBuffer:false,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter}),A=rt(),B=rt(),C=rt(),D1=rt(),E=rt(),U={res:{value:new T3.Vector2()},ctr:{value:new T3.Vector2()},k:{value:1},cam:{value:v3()},X:{value:v3()},Y:{value:v3()},Z:{value:v3()},G:{value:new T3.Matrix3()},time:{value:0},dop:{value:1},disc:{value:1},sp:{value:1},map:{value:null},cat:{value:null},eht:{value:0},spin:{value:1},knot:{value:v3()},knots:{value:0},boost:{value:0}};
 const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',base={depthTest:false,depthWrite:false,vertexShader:vs},/* WebGPU keeps a picture it drew with the top row first */post={...base,vertexShader:self.GPU_ON?vs.replace('u=uv','u=vec2(uv.x,1.-uv.y)'):vs};
 const trace=new T3.ShaderMaterial({...base,uniforms:U,fragmentShader:`precision highp float;uniform vec2 res,ctr;uniform float k,time,dop,disc,sp,eht,spin,knots,boost;uniform vec3 knot;uniform vec3 cam,X,Y,Z;uniform mat3 G;uniform sampler2D map;uniform highp sampler2D cat;varying vec2 u;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i).x,h3(i+vec3(1,0,0)).x,f.x),mix(h3(i+vec3(0,1,0)).x,h3(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(h3(i+vec3(0,0,1)).x,h3(i+vec3(1,0,1)).x,f.x),mix(h3(i+vec3(0,1,1)).x,h3(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
vec3 planck(float t){t=max(t,300.);vec3 e=1./(exp(14388./(vec3(.63,.54,.45)*t))-1.);return e/vec3(.0159,.0079,.00301);}
/* catalogue stars, looked up from a cube map of cells: each texel is a direction, with brightness and temperature packed in w */
vec3 stars(vec3 q,float g){vec3 a=abs(q),o=vec3(0.);float f;vec2 c;if(a.x>=a.y&&a.x>=a.z){f=q.x>0.?0.:1.;c=q.yz/a.x;}else if(a.y>=a.z){f=q.y>0.?2.:3.;c=q.xz/a.y;}else{f=q.z>0.?4.:5.;c=q.xy/a.z;}
 vec2 e=min(floor((c*.5+.5)*48.),47.);for(int i=0;i<6;i++){vec4 s=texture2D(cat,vec2((f*48.+e.x+.5)/288.,(e.y*6.+float(i)+.5)/288.));if(s.w<=0.)break;float m=floor(s.w),b=m/100.,z=b>1.2?.0026:.0017;vec3 v=q-s.xyz;float r2=dot(v,v);vec3 t=planck((s.w-m)*40000.*g);t/=max(max(t.r,t.g),t.b)+1e-4;o+=t*b*exp(-r2/(z*z));}return o;}
vec3 heavens(vec3 d,float g){g=clamp(g,.02,6.);float I=min(g*g*g,14.);vec3 q=G*d;vec2 w=vec2(.5-atan(q.y,q.x)/6.2831853,.5+asin(clamp(q.z,-1.,1.))/3.1415927);vec3 t=texture2D(map,w).rgb;return (stars(normalize(q),g)*.8+t*t*.5)*I*sp;}
vec4 ring(vec3 p,vec3 L,float En){float r=length(p.xz);if(r<3.||r>11.5)return vec4(0.);float Om=sqrt(.5/(r*r*r)),ut=1./sqrt(1.-1.5/r),g=1./(ut*(En-Om*L.y));g=mix(1./ut,g,dop);float dn=0.;
 for(int i=0;i<2;i++){float ph=fract(time/90.+.5*float(i)),t=(ph-.5)*90.,a=atan(p.z,p.x)-Om*t;vec2 c=vec2(cos(a),sin(a));float s=float(i)*19.;float q=n3(vec3(c*2.2,r*2.6+s))*.45+n3(vec3(c*5.,r*7.+s))*.3+n3(vec3(c*9.,r*19.+s))*.25;dn+=q*(1.-abs(2.*ph-1.));}
 float x=r/3.,F=pow(max(1.-sqrt(1./x),0.)/(x*x*x),.25)/.488,te=6000.*F,ed=smoothstep(3.,3.25,r)*smoothstep(11.5,7.5,r),den=ed*smoothstep(.22,.72,dn);vec3 c=planck(te*g)*1.9;float mx=max(max(c.r,c.g),c.b)+1e-5;c=mx*pow(c/mx,vec3(1.6));return vec4(c*min(1.,14./(mx+1e-5))*(.25+1.3*dn*dn*2.),clamp(den*1.15,0.,.97));}
vec3 heat(float x){return clamp(vec3(2.*x,2.*x-.5,2.*x-1.),0.,1.);}
/* radio glow of thin gas reaching almost to the horizon, for the two holes the Event Horizon Telescope has imaged */
vec4 flow(vec3 p,vec3 L,float En,float mu){float r=length(p.xz);if(r<1.03||r>12.)return vec4(0.);float f=1.-1./r,v2=min(.5/(r-1.),.3),Om=spin*sqrt(v2*f)/r,ut=1./sqrt(f*(1.-v2)),g=1./(ut*(En-Om*L.y));g=mix(1./ut,g,dop);
 float a=atan(p.z,p.x),dn=0.;for(int i=0;i<2;i++){float ph=fract(time/60.+.5*float(i)),t=(ph-.5)*60.,b=a-Om*t;vec2 c=vec2(cos(b),sin(b));float s=float(i)*19.;dn+=(eht>1.5?n3(vec3(c*1.7,r*1.3+s))*.6+n3(vec3(c*4.,r*4.+s))*.4:n3(vec3(c*2.2,r*2.6+s))*.45+n3(vec3(c*5.,r*7.+s))*.3+n3(vec3(c*9.,r*19.+s))*.25)*(1.-abs(2.*ph-1.));}
 float J=smoothstep(1.,1.9,r)*exp(-max(r-1.7,0.)/1.15)+.035*exp(-r/4.),J0=J;if(eht>1.5)J*=.45+1.1*dn;
 if(knots>.5){vec3 q=abs(mod(a-knot+3.14159265,6.2831853)-3.14159265);J*=pow(max(g,.2),-1.6)*((eht>1.5?.62:.1)+dot(vec3(1.05,1.15,.95),exp(-q*q/.13))*smoothstep(1.2,2.,r));}
 float I=J*g*g*g*min(1./max(mu,.05),2.5);if(eht>1.5)return vec4(I);
 /* sharp view: the same flow, drawn as fine streaks in the colours of hot gas */
 float w=exp(-max(r-2.2,0.)/1.9)*smoothstep(1.02,1.7,r)*smoothstep(12.,8.,r);float P=knots>.5?clamp(pow(I/.75/max(w,.05),1.3),.18,2.4):clamp(pow(g*ut,9.),.12,3.);vec3 c=planck((knots>.5?5000.:6100.)*clamp(pow(P,.16),.7,1.2)*pow(w,.3)*g*(knots>.5?pow(max(g,.2),-.5):1.));c/=max(max(c.r,c.g),c.b)+1e-5;c=pow(c,vec3(1.6));
 float b1=(.05*w+(knots>.5?1.1*I*I:2.6*pow(I,1.7)))*(.3+2.7*dn*dn)*P*(knots>.5?10.:6.);return vec4(c*min(b1,14.),clamp(sqrt(w)*smoothstep(.2,.68,dn)*1.05,0.,.8));}
float bend(float s,float b){float w=s/sqrt(b*b+s*s);return w-w*w*w/3.;} // weak-field bend gathered up to distance s along a line passing at b, times 1.5/b
vec3 turn(vec3 v,vec3 x,float a){vec3 q=-(x-v*dot(x,v));float l=length(q);return l<1e-6?v:normalize(v+q/l*tan(a));}
void main(){vec2 p=(u*res-ctr)*k;vec3 d=normalize(p.x*X+p.y*Y+Z),x=cam;
 /* no hole, only the sky seen from something that flies ahead at this share of the speed of light */
 if(boost>0.){float c=dot(d,Z),w=(c-boost)/(1.-boost*c);vec3 o=d-c*Z;float l=length(o);gl_FragColor=vec4(heavens(l>1e-5?w*Z+o/l*sqrt(max(0.,1.-w*w)):Z,sqrt(1.-boost*boost)/(1.-boost*c)),1.);return;}
 float r=length(x),R0=40.;vec3 rh=x/r;float E0=sqrt(1.-1./r),dr=dot(d,rh);vec3 v=normalize(d-dr*rh+rh*dr*E0);float s=length(d-dr*rh+rh*dr*E0),En=E0;vec3 col=vec3(0.);float tr=1.,glow=0.;bool out_=false;
 if(r>R0){float s0=dot(x,v),b=length(x-v*s0);if(b>=R0*.999||s0>0.){float a=1.5/b*(.6666667-bend(s0,b));gl_FragColor=vec4(eht>1.5?vec3(0.):heavens(turn(v,x-v*s0,a),1./En),1.);return;}
  float h=sqrt(R0*R0-b*b);vec3 c=x-v*s0;float a=1.5/b*(bend(-h,b)-bend(s0,b));x=c-v*h;v=turn(v,c,a);r=R0;}
 vec3 L=-cross(x,v)*s;float h2=dot(cross(x,v),cross(x,v));vec3 a=-1.5*h2*x/pow(r,5.);float jit=.85+.3*h1(gl_FragCoord.xy);
 for(int i=0;i<230;i++){float dt=clamp(.11*r*(r<4.?.55:1.),.004,4.);if(i==0)dt*=jit;vec3 xn=x+v*dt+.5*a*dt*dt;float rn=length(xn);vec3 an=-1.5*h2*xn/pow(rn,5.),vn=v+.5*(a+an)*dt;
  if(disc>.5&&eht>.5&&x.y*xn.y<0.){vec4 q=flow(mix(x,xn,x.y/(x.y-xn.y)),L,En,abs(normalize(v).y));if(eht>1.5)glow+=q.r;else{col+=tr*q.a*q.rgb;tr*=1.-q.a;if(tr<.02)break;}}
  if(disc>.5&&eht<.5&&x.y*xn.y<0.){vec4 q=ring(mix(x,xn,x.y/(x.y-xn.y)),L,En);col+=tr*q.a*q.rgb;tr*=1.-q.a;if(tr<.02)break;}
  x=xn;v=vn;a=an;r=rn;if(r<1.&&dot(x,v)<0.)break;if(r>R0&&dot(x,v)>0.){out_=true;break;}}
 if(out_){v=normalize(v);float s1=dot(x,v);vec3 c=x-v*s1;float b=max(length(c),.5);col+=tr*heavens(turn(v,c,1.5/b*(.6666667-bend(s1,b))),dop>.5?1./En:1.);}
 if(eht>1.5)col=vec3(glow);
 gl_FragColor=vec4(min(col,vec3(80.)),1.);}`});
 const blur=new T3.ShaderMaterial({...post,uniforms:{t:{value:null},d:{value:new T3.Vector2()},k:{value:0}},fragmentShader:'uniform sampler2D t;uniform vec2 d;uniform float k;varying vec2 u;vec3 s(vec2 p){vec3 c=texture2D(t,p).rgb;return k>.5?min(max(c-.7,0.),6.):c;}void main(){gl_FragColor=vec4(s(u)*.227+(s(u+d*1.385)+s(u-d*1.385))*.316+(s(u+d*3.23)+s(u-d*3.23))*.0703,1.);}'});
 const beam=new T3.ShaderMaterial({...post,uniforms:{t:{value:null},d:{value:new T3.Vector2()}},fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec3 o=vec3(0.);float n=0.;for(int i=-18;i<=18;i++){float x=float(i)/6.,w=exp(-.5*x*x);o+=w*texture2D(t,u+d*x).rgb;n+=w;}gl_FragColor=vec4(o/n,1.);}'}),photo=new T3.ShaderMaterial({...post,transparent:true,uniforms:{a:{value:null},f:{value:1},gain:{value:1}},fragmentShader:'uniform sampler2D a;uniform float f,gain;varying vec2 u;vec3 heat(float x){return clamp(vec3(2.*x,2.*x-.5,2.*x-1.),0.,1.);}void main(){float x=texture2D(a,u).r*gain;x=x<.65?x:.65+.33*(1.-exp((.65-x)/.33));gl_FragColor=vec4(heat(x),f);}'});
 const comp=new T3.ShaderMaterial({...post,transparent:true,uniforms:{a:{value:A.texture},b:{value:C.texture},c:{value:E.texture},f:{value:1}},fragmentShader:'uniform sampler2D a,b,c;uniform float f;varying vec2 u;void main(){vec3 o=texture2D(a,u).rgb+texture2D(b,u).rgb*.17+texture2D(c,u).rgb*.2;float l=max(max(o.r,o.g),o.b)+1e-5;o*=(1.-exp(-l))/l;o=mix(o,vec3(max(max(o.r,o.g),o.b)),.45*smoothstep(5.,30.,l));gl_FragColor=vec4(pow(o,vec3(1./2.2)),f);}'});
 const quad=new T3.Mesh(new T3.PlaneGeometry(2,2),trace),sc=new T3.Scene(),oc=new T3.Camera();quad.frustumCulled=false;sc.add(quad);return{A,B,C,D:D1,E,U,trace,blur,comp,beam,photo,pass:(m,t)=>{quad.material=m;R.setRenderTarget(t);R.render(sc,oc)},q:.6,key:'',slow:0,n:0}})();
/* the black hole's drawing programs, made during the flight there */
LENS.warm=()=>{if(LENS.warmed||!AHEAD)return;LENS.warmed=1;LENS.wait=performance.now()+1500;const G=new THREE.Group(),b=new THREE.PlaneGeometry(2,2);for(const m of[LENS.trace,LENS.blur,LENS.comp,LENS.photo,LENS.beam])G.add(new THREE.Mesh(b,m));
  R.compileAsync(G,new THREE.Camera()).catch(()=>{}).then(()=>{LENS.wait=0;b.dispose();dirty=true})};
const lensOf=()=>{if(fl&&LENS.wait>performance.now())return null;for(const e of[cur,fl&&fl.from,cur.host,BY[cur.parent],cur.idea&&BY[IDEAS[cur.idea].hole]])if(e&&e.model==='hole'){const px=e.size/10**L*V,a=ss(px,3,9);if(a>.01&&GAIASKY&&!(cur.exhibit&&L<lg(e.size)-1.5))return{e,a}}return null};
/* A scene can draw a hole of its own by giving e a size, a turn (q) and these: plain leaves the reader's switches for the disc and the colours alone, gaze is the way to look,
   near how close the view may come, in horizon radii, and wide how much more than usual fits in the view. With boost there is no hole, only the sky from a ship that flies ahead at that share of the speed of light */
function drawLens(e,p,a,sp){const Z=LENS,U=Z.U,d=e.size/10**L,k=PR*Z.q*Math.min(1,Math.sqrt(9e5/(W*H*PR*PR*Z.q*Z.q))),w=Math.max(8,W*k|0),h=Math.max(8,H*k|0),key=w+','+h;if(key!==Z.key){Z.key=key;Z.A.setSize(w,h);for(const t of[Z.B,Z.C])t.setSize(w>>2||1,h>>2||1);for(const t of[Z.D,Z.E])t.setSize(w>>4||1,h>>4||1)}
  const inv=e.q.clone().invert(),r=x=>x.applyQuaternion(inv);r(U.cam.value.copy(cam.position).sub(p).divideScalar(d/2));const len=U.cam.value.length();const least=e.near||1.35;if(len<least)U.cam.value.multiplyScalar(least/len);const f=q=>r(v3(...q).applyQuaternion(e.gaze||cam.quaternion));U.X.value.copy(f([1,0,0]));U.Y.value.copy(f([0,1,0]));U.Z.value.copy(f([0,0,-1]));
  const g1=r(GX.clone()),g2=r(GY.clone()),g3=r(GZ.clone());U.G.value.set(g1.x,g1.y,g1.z,g2.x,g2.y,g2.z,g3.x,g3.y,g3.z);U.res.value.set(w,h);U.ctr.value.set(cx/W*w,(1-cy/H)*h);U.k.value=W/w/(V*DIST)*(e.wide||1);U.time.value=40+CLOCK*1.6;U.dop.value=e.plain?1:LAY.doppler;U.disc.value=e.disc&&(e.plain||LAY.disc)?1:0;U.sp.value=1;U.boost.value=e.boost||0;PIC.want(U.map.value=GAIASKY);const shot=e.eht&&(LENS.shot??(LAY.eht&&LAY.disc));U.eht.value=e.eht?shot?2:1:0;U.spin.value=e.eht&&e.eht.spin||1;U.knots.value=e.eht&&e.eht.knots?1:0;
  if(e.eht&&e.eht.knots){const d0=e.b.clone().normalize().negate();U.knot.value.set(...e.eht.knots.map(a=>{const n=r(perpAt(e,d0,a));return Math.atan2(n.z,n.x)}))}
  const two=(s,A,B,k)=>{const b=Z.blur.uniforms;b.k.value=k;b.t.value=s.texture;b.d.value.set(1/A.width,0);Z.pass(Z.blur,A);b.k.value=0;b.t.value=A.texture;b.d.value.set(0,1/A.height);Z.pass(Z.blur,B)};
  if(shot){const sg=e.eht.beam*d/2*V*DIST/len/(d/2)/W,go=(s,t,x,y)=>{Z.beam.uniforms.t.value=s.texture;Z.beam.uniforms.d.value.set(x,y);Z.pass(Z.beam,t)};Z.pass(Z.trace,Z.A);two(Z.A,Z.B,Z.C,0);let s=Z.C,t=Z.B;if(sg*w>40){two(Z.C,Z.D,Z.E,0);s=Z.E;t=Z.D}go(s,t,sg,0);go(t,s,0,sg*W/H);Z.photo.uniforms.a.value=s.texture;Z.photo.uniforms.gain.value=e.eht.gain;Z.photo.uniforms.f.value=a*sp;Z.pass(Z.photo,null);R.clearDepth();Z.on=1;return}
  Z.pass(Z.trace,Z.A);two(Z.A,Z.B,Z.C,1);two(Z.C,Z.B,Z.C,0);two(Z.C,Z.D,Z.E,0);two(Z.E,Z.D,Z.E,0);Z.comp.uniforms.f.value=a*sp;Z.pass(Z.comp,null);R.clearDepth();Z.on=1}

/* ---------- drawing ---------- */
const loose=/^(galaxy|andromeda|tri|lmc|virgo|basin|web|nebula|cluster|oort|belt|none)$/;
/* the flight path, drawn over the scene and hidden where a world is in the way */
function mission(relB,scr,pin,lab){const M=MISSION,a=ss(L,5.6,6.8)*(1-ss(L,10.2,10.8));if(a<=0)return;const C=cam.position,B=[BY.earth,BY.moon].map(e=>[relB(e.b).sub(C),e.size/2/10**L]),hid=p=>{const v=p.clone().sub(C),l=v.length();v.divideScalar(l);return B.some(([c,r])=>{const t=c.dot(v);return t>0&&t<l&&c.lengthSq()-t*t<r*r*.97})};
  const run=(P,st,w,al,dash)=>{g.strokeStyle=st;g.lineWidth=w;g.globalAlpha=a*al;g.lineJoin='round';g.setLineDash(dash||[]);g.beginPath();let on=0;for(const v of P){const p=relB(v),q=scr(p);if(!q.ok||Math.abs(q.x)>9e3||Math.abs(q.y)>9e3||hid(p)){on=0;continue}on?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);on=1}g.stroke();g.setLineDash([]);g.globalAlpha=1};
  if(cur.flight.loops&&L<8.3&&M.O.distanceTo(M.M)<2.5e7){const o=[],q=[];for(let t=M.t-4;t<=M.t+4;t+=.03){if(t<M.a||t>M.z)continue;const v=M.at(M.d.orion,t).sub(M.at(M.d.moon,t));if(v.length()<9e7)(t<=M.t?o:q).push(v.add(M.M))}run([M.O,...q],'#fff',1.4,.45);run([...o,M.O],'#ffd84a',2.4,1);if(L>3&&pin(relB(M.O),6,'#ffd84a',1))lab(cur.flight.craft,relB(M.O),-18,2e6,0,'#ffd84a');return}
  run(M.moonway,'#cfd8ea',1.3,.45,[3,5]);const i=M.path.findIndex(p=>p[0]>M.t),k=i<0?M.path.length:i;run([M.O,...M.path.slice(k).map(p=>p[1])],'#fff',1.5,.5);run([...M.path.slice(0,k).map(p=>p[1]),M.O],'#ffd84a',2.6,1);
  if(L>8.2&&a>.5)for(let d=1;d*24<M.z;d++){const v=M.at(M.d.orion,d*24),p=relB(v);if(v.length()<1e8||hid(p)||v.distanceTo(M.at(M.d.moon,d*24))<1e7)continue;if(pin(p,2.6,d*24<=M.t?'#ffd84a':'#c9d0dc'))lab('Day '+(d+1),p,15,40-d,0,d*24<=M.t?'#ffe9a0':'#c9d0dc')}
  if(L>3)if(pin(relB(M.O),6,'#ffd84a',1))lab(cur.flight.craft,relB(M.O),-18,2e6,0,'#ffd84a')}
let BERG=null;
function draw(){
  if(lost)return;frame++;
  FIG.tick();
  MISSION.sync(cur.mission&&(!fl||L>7.2));TRIP.sync(cur.trip&&(!fl||L>(cur.trip.frame==='l2'?7.2:10.8)));for(const e of ENT)if(e.craft)flyCraft(e,Date.now());
  const m=10**L,s=1/m,S=state(),A=S.a,rel=e=>e.b.clone().sub(A.b).multiplyScalar(s).add(e.o.clone().sub(A.o).multiplyScalar(s)),relB=b=>b.clone().sub(A.b).multiplyScalar(s).sub(A.o.clone().multiplyScalar(s)),labs=LABS=[];hits=[];
  cam.quaternion.setFromAxisAngle(S.ax,yaw+sway).multiply(S.q).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),tilt)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0,0,1),ROLL=leaning()));cam.position.set(0,0,DIST).applyQuaternion(cam.quaternion);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();sunL.position.set(-.62,.55,.72).applyQuaternion(cam.quaternion);{const w=cur.model==='exo'?cur:cur.body&&cur.body.model==='exo'?cur.body:null;hemi.intensity=w&&!cur.exhibit?.13:.42;if(w&&!cur.exhibit)sunL.position.copy(BY[w.parent].b).sub(w.b).normalize();if(TRIP.active){hemi.intensity=.2;sunL.position.copy(BY.sun.b).sub(cur.b).normalize()}if(MISSION.active){hemi.intensity=.16;sunL.position.copy(MISSION.sun)}sunL.intensity=.88;ROCKY.light()}PATHS.light();
  const scr=p=>{const q=p.clone().applyMatrix4(cam.matrixWorldInverse),k=DIST/-q.z;return{x:cx+q.x*V*k,y:cy-q.y*V*k,k,ok:q.z<-.05}},lab=(t,p,dy,pr,o,c)=>{const q=scr(p);if(q.ok)labs.push({t,x:q.x,y:q.y+dy*(dy>20?q.k:1),p:pr,o,c})};
  R.setClearColor(`rgb(${S.bg.map(Math.round)})`,1);R.clear();
  const cs=FIG.sky(),ck=cs*(FIG.k||0),at=cs>.01?cam.position:v3(),sk=Math.max(S.sp*(1-ss(L,16.4,17.4))*(cur.ss&&(!fl||SS.on(fl.from))?.34:1)*(1-cs),cs);if(sk>.01){put(SKY,at,1,sk*(1-.55*ck),1);if(BRIGHT&&sk>ck)put(BRIGHT,at,1,sk-ck,0)}
  const shells=(F,al,b)=>{if(al>0)for(const[u,G]of F){const d=u*s,a=al*ss(d,.004,.03)*(1-ss(d,2.5,14)),p=relB(b);if(a>.02&&p.length()<30)put(G,p,d,a,1)}};
  shells(GALS,ss(L,22.3,23.2)*(1-ss(L,25.2,26)),SUN);const K=PC*1000,layer=(G,u,a)=>{if(G&&a>.02){const p=relB(SUN);if(p.length()<40)put(G,p,u*s,a,1)}};
  layer(NEARBY,LY*100,ss(L,16.4,17.2)*(1-ss(L,19.3,20.3))*(1-cs+ck*.35));
  for(const e of[cur,BY[cur.parent],fl&&fl.from])if(e&&e.jet){const d=e.b.clone().normalize().negate(),A1=perpAt({pa:e.jet[1],sky:e.sky},d).multiplyScalar(Math.sin(e.jet[0]*rad)).addScaledVector(d,Math.cos(e.jet[0]*rad)).normalize(),q=new THREE.Quaternion().setFromUnitVectors(UP,A1),p=rel(e);if(p.length()<4){jet||(jet=JET());for(let k=14.67;k<20;k++){const u=10**k*s,a=ss(u,.05,.3)*(1-ss(u,9,30));if(a>.02)put(jet,p,u,a*.9,0,q)}R.clearDepth()}break}
  const lens=lensOf();if(lens)drawLens(lens.e,rel(lens.e),lens.a,S.sp);
  /* on a narrow screen we stand so far back from a Magellanic Cloud that our own galaxy is in the way: see through it */
  const thru=(()=>{if(cur.model!=='lmc')return 1;const a=relB(BY['milky-way'].b).sub(cam.position),b=rel(cur).sub(cam.position);return 1-(1-ss(a.angleTo(b),.8,1.2))*(1-ss(a.length()/b.length(),.8,1.1))})();
  const near=[cur.body||cur,fl&&(fl.from.body||fl.from)],vis=[],me=relB(v3());let mapDone=false;
  const ground=()=>{ /* Earth close-up */
    mapDone=true;if(cur.time||cur.globe)return;const a=(1-ss(L,5.95,6.4))*(cur.deep?ss(L,4,5):1)*(cur.solo||fl&&fl.from.solo?ss(L,1.5,3):1);if(a<=0||!MAP||!isHome(foc())&&!(fl&&isHome(fl.from)))return;const c=v3().sub(me).multiplyScalar(m),r=BY.earth.size/2;if(Math.abs(c.length()-r)>m*3)return;const n=c.clone().normalize();
    for(const p of patches){const far=p.c0?p.c0.angleTo(n)*r/m:9;if(p.k<1){if(L>5.6)continue;/* the sharpest layer waits until the view settles */const key=n.x.toFixed(9)+n.y.toFixed(9)+L.toFixed(3),now=performance.now();if(key!==p.key){p.key=key;p.t0=now}if(far>.03||Math.abs(p.L-L)>.02){if(now-p.t0>140||p.L===99&&!fl)drawPatch(p,n,L);else{clearTimeout(still);still=setTimeout(()=>{dirty=true},170)}}if(p.L!==99&&Math.abs(p.L-L)<.6&&far<.5)put(p.G,relB(p.c0.clone().multiplyScalar(r)),p.h*s,a,1);continue}if((far>p.k*.27||Math.abs(p.L-L)>.22)&&(!fl||Math.abs(L-fl.to.L)<.5||p.L===99||p.k>2&&Math.abs(p.L-L)>.7))drawPatch(p,n,fl&&Math.abs(L-fl.to.L)<.5?fl.to.L:L);
      if(p.L!==99&&Math.abs(p.L-L)<2)put(p.G,relB(p.c0.clone().multiplyScalar(r)),p.h*s,a,1)}};
  const more=[cur,fl&&fl.from].filter(Boolean).flatMap(e=>(e.sys||e.host&&e.host.sys||e.body&&e.body.sys||[]).concat(e.temp?e:[])).filter((e,i,a)=>a.indexOf(e)===i&&!ENT.includes(e)),list=more.length?[...ENT,...more].sort((a,b)=>b.size-a.size):ENT;
  const mis=MISSION.active&&L<7.8?[BY.earth,BY.moon]:TRIP.near();
  if(mis)for(const e of mis.sort((a,b)=>relB(b.b).distanceTo(cam.position)-relB(a.b).distanceTo(cam.position))){const d=e.size*s,p=relB(e.b),D=p.distanceTo(cam.position);if(d*V/D*DIST<.6)continue;if(L>lg(e.size)-.2&&TRIP.active&&D-d<3){put(MODEL(e),p,d,1,0,e.q);continue}cam.near=Math.max(.02,(D-d*.6)*.6);cam.far=(D+d)*1.3;cam.updateProjectionMatrix();if(e===BY.earth)HOME.tick(lays(),8,CLOCK,cam.position.clone().sub(p).applyQuaternion(e.q.clone().invert()).divideScalar(d));put(MODEL(e),p,d,1,0,e.q);cam.near=.02;cam.far=900;cam.updateProjectionMatrix();R.clearDepth();
    const q=scr(p),k=d/2*V*q.k,h=Math.round((e.b.distanceTo(cur.b)-e.size/2)/(L<7||TRIP.active?1e5:1e6))*(L<7||TRIP.active?100:1000);lab(e.name+(L<7||TRIP.active?`, ${h.toLocaleString('en')} km away`:''),p,0,8e5,0,'#fff');const l=labs[labs.length-1];if(q.ok&&l)l.y=k*.75>V?q.y:q.y+k+17}
  if(mis||TRIP.active&&L<lg(cur.size)+3)hemi.intensity=1.05;
  const tuck=CELL.within(cur)||fl&&CELL.within(fl.from),core=tuck&&!cur.micro&&!(fl&&fl.from.micro&&!atomic(cur)),micro=cur.micro||cur.idea&&cur.exhibit||fl&&(fl.from.micro||fl.from.idea&&fl.from.exhibit),anat=cur.anat||fl&&fl.from.anat,organ=cur.parts?cur:fl&&fl.from.parts?fl.from:null;
  /* a scene shown right where the reader was takes that place's part: what stood there comes back on the way out */
  const guest=cur.guest?cur:fl&&fl.from.guest?fl.from:null,yard=!guest?1:Math.max(ss(L,guest.L+1,guest.L+2),!fl||cur.guest&&fl.from.guest?0:cur.guest?1-ss(fl.e,.2,.6):ss(fl.e,.4,.8));
  BLD.f=0;
  for(const e of list){if(guest&&e.exhibit&&e!==cur&&!(fl&&fl.from===e)||yard<.01&&e.id===guest.host.id&&e.model!=='body')continue;if(cs>.01&&(cur.con==='all'||e.model==='star'&&(e.id!=='sun'||ck<cs*.12))||e.ss||e.fuse||e.id==='sun'&&FUSE.hidesSun()||e.micro||(micro||tuck)&&(e.anat||e.exhibit&&e!==cur&&!(fl&&fl.from===e)&&!(core&&atomic(e)))||anat&&(e.anat||e.exhibit&&organ&&(L<organ.L+.3||SECTION.own))||mis&&mis.includes(e)||e.gone||(e.deep||e.model==='country')&&e!==cur&&!(fl&&fl.from===e))continue;if(TRIP.active&&e.trip&&e!==cur)continue;const d=e.size*s,px=d*V;if(L<3.3&&!(e===BY.earth&&inOrbit(cur))&&near.includes(e)&&/^(body|exo|star)$/.test(e.model)&&d>9){e===BY.earth?ground():soil(e,relB);continue}if(e.on||e.model==='none')if(e.model==='none'||px<3)continue;
    const host=near.includes(e)&&/^(body|exo|star)$/.test(e.model)&&(foc().n||fl||e===cur&&e.look&&e.model==='star');if((cur.atom||cur.table)&&e.exhibit&&!e.atom&&e.id!=='proton'&&L<-7.6)continue;if(d>(e.model==='land'||e.model==='country'?150:8)&&!host||d<1e-9&&!e.sky&&!e.orbit)continue;const p=rel(e),len=p.length();if(len>14+d)continue;
    const P=e.id==='sun'?null:e.sky||e.gal?BY.sun:BY[e.parent],sep=P?P.b.distanceTo(e.b)*s:0,twin=e.sky&&!BY[e.parent].group&&BY[e.parent].b.distanceTo(e.b)<BY[e.parent].size*.4,mk=e.id==='sun'?L>9.5&&L<20.3:e.reach&&e.reach*s*V>24&&d<.12?true:(e.sky||e.el||e.orbit)&&!twin&&e.model!=='galaxy'&&sep>.035&&sep<9&&!(e.size>1e23)&&(!e.quiet||e===cur||e.quiet===1&&e.model==='hole'&&layerOn('bh')&&L<22||cur.parent===e.id||fl&&fl.from===e);
    let a=(mk?e.id==='sun'?1-ss(L,19.8,20.3):sep*V<24&&e.reach&&d<.12?ss(e.reach*s*V,24,50):ss(sep*V,10,24):ss(px,3,11))*(host?1:e.model==='land'||e.model==='country'?1-ss(lg(d),1.7,2.1):1-ss(lg(d)-(e===SECTION.e?Math.max(SECTION.mix.cap,e.jets?.drift?SECTION.mix.jets:0):0)/* a pole, or a plume in the wind, is looked at from close by */,e.model==='web'?.5:.28,e.model==='web'||e.model==='atom'?.9:.75))*(e.model==='basin'?1-ss(L,25.7,26.4):e.model==='belt'?ss(px,50,130):1)*(e.id==='milky-way'?thru:1)*SECTION.shows(e)*(yard<1&&e.id===guest.host.id&&e.model!=='body'?yard:1);if(a<=.01)continue;
    const stands=e.on&&e.on[0]==='earth'&&!e.deep&&e.model!=='land'&&L<4.2,inside=e.model==='build'||stands&&!BLD.f?!BLD.f:vis.some(q=>q.p.distanceTo(p)<q.d*.6)&&e.model!=='proton',min=e.id==='sun'?L<16.5?13:9:e.model==='star'&&e.reach?11:e.kind==='Moon'?5:e.model==='body'?(e.size>4e7?12:8.5):6;vis.push({p,d});if(lens&&lens.e===e){if(px>24&&d<1.4)lab(e.name,p,Math.min(px*(e.eht?2.7:e.disc?.9:.75),V*.4)+16,e===cur?1e6:px,e);if(lens.a>.98)continue}
    if(mk&&px<6&&e.model!=='body'&&e.id!=='sun'){if(inside)R.clearDepth();dot(p,e.size>1e19?18:e.model==='voyager'?13:e.size>1e15?26:19,a,e.color||'#fff')}
    else{const far=e===BY.earth&&inOrbit(cur)&&d>40;if(far&&L<-1)continue;if(far){cam.near=d*2e-3;cam.far=d*2;cam.updateProjectionMatrix()}if(e===BY.earth)HOME.tick(lays(),far?8:L,CLOCK,cam.position.clone().sub(p).applyQuaternion(e.q.clone().invert()).divideScalar(d));if(stands)BLD.f=1;if(e.model==='build'){BLD.f=1;BLD.h=hemi.intensity;hemi.intensity=.62;if(px>26||e===cur)BLD.need(e)}if(e.model==='animal'){BLD.h=hemi.intensity;hemi.intensity=.66}if(e.model==='land'){if(px>V*.2||e===cur)LAND.need(e);LAND.tick(e)}if(e.model==='country'){if(e===cur)COUNTRY.need(e);COUNTRY.tick(e)}if(e.model==='titanic')R.clippingPlanes=[new THREE.Plane(e.n.clone(),-e.n.dot(p))];if(e.model==='lifetree'){MODEL(e);if(LIFE.U){LIFE.U.R.value=LIFE.t?LIFE.R(LIFE.t):2;LIFE.U.res.value.set(W,H);LIFE.U.w.value=cl(d*1.25,.35,3)}}if(e.under)SECTION.bare(e);if(e.inside)SECTION.cut(e,p,d);if(e.sub)ORB.tick(e);put(MODEL(e),p,mk?Math.max(d,min/V):e.model==='lifetree'?d*LIFE.zoom():d,a*ROCKY.whole(e),inside,loose.test(e.model)?null:e.tip?e.q.clone().multiply(e.tip):e.q);if(e.inside)SECTION.fill(e,p,d,a);if(e===SECTION.e){GIANT.draw(e,p,d,a);MOONS.draw(e,p,d,a);PATHS.draw(e,p,d,a);MAGNET.draw(e,p,d,a);ROCKY.draw(e,p,d,a);SECTION.scenes('draw',e,p,d,a,scr,lab)}if(e.model==='build'||e.model==='animal')hemi.intensity=BLD.h;if(e.model==='titanic'){if(e.berg){BERG||(BERG=wrap(D.berg));put(BERG,p.clone().add(v3(58,-1,39).applyAxisAngle(UP,.35).multiplyScalar(d/269).applyQuaternion(e.q)),d*46/269,a,0,e.q)}R.clippingPlanes=[]}if(far){cam.near=.02;cam.far=900;cam.updateProjectionMatrix();R.clearDepth()}
    if(e===BY.earth&&!far){const o=a*(cur.globe?1:ss(L,5.75,6.3))*(1-ss(L,8,8.4))*(1-SECTION.open),zs=cl(V/560*cl(d,.6,1.6),.42,1.15);if(o>.02){
      if(cur.war){const Q=WR();Q.load();Q.move();if(Q.G)put(Q.G,p,d,a*(1-ss(L,8,8.4)),0,e.q)}else if(cur.realm)REALM[cur.realm].draw(p,d,a*(1-ss(L,8,8.4)),e.q);else if(cur.ice){ICE.load();if(ICE.ready){ICE.move();put(ICE.G,p,d,a*(1-ss(L,8,8.4)),0,e.q)}}
      else if(cur.time){PAST.load();PAST.move();if(PAST.G&&layerOn('coast')){PAST.m.uniforms.res.value.set(W,H);PAST.m.uniforms.w.value=2.2*zs;put(PAST.G,p,d,o,0,e.q)}if(cur.fossils){DINOS.load();DINOS.move();if(DINOS.G&&PAST.d){DINOS.m.uniforms.z.value=PR*cl(zs*11,8,14);put(DINOS.G,p,d,o,0,e.q)}}}
      else if(GEOKEYS.some(k=>layerOn(k))){GEO.load();for(const k of['plates','quakes','volc'])if(layerOn(k)&&GEO.G[k]){if(k==='plates'){GEO.m.uniforms.res.value.set(W,H);GEO.m.uniforms.w.value=3.4*zs}else GEO[k].uniforms.z.value=PR*cl(zs*1.15,.6,1.3)*(1-.0*L);put(GEO.G[k],p,d,o,0,e.q)}}
      for(const k of FLOWKEYS)if(layerOn(k)){const F=flowOf(k,cur);flowLoad(F);if(F.G){const u=F.m.uniforms;u.t.value=FT;u.res.value.set(W,H);u.w.value=F.w*zs;u.still.value=calm?1:0;put(F.G,p,d,o,0,e.q);flowing=1}}}}if(e.size>1e20&&px<90&&/^(galaxy|andromeda|tri)$/.test(e.model))dot(p,Math.max(px*.9,16),.8*(1-ss(px,45,90)),'#ffe9c4')}
    if(e===BY.earth)ground();else if(host&&L<4.9)soil(e,relB);
    if(!(ROCKY.dim>.3&&e===ROCKY.e)&&(px>24||mk&&(sep*V>24||e.id==='sun'||e.reach*s*V>24))&&d<1.4&&a>.5&&!(e.model==='land'&&(SECTION.pins||e===cur&&L<e.L+.3||e.n.dot(cam.position.clone().sub(p))<=0))&&!(e===BY.earth&&foc().n&&L<7.2)&&!(TRIP.active&&e===cur&&L>lg(e.size)+1.9)){const H0=e.model==='whale'?.17:e.model==='ant'?.24:e.model==='wave'?.4:e.model==='uluru'||e.model==='pyramid'?.12:e.model==='opera'?.2:e.model==='cone'?.3:e.model==='build'||e.model==='land'?.04:.53;if(!(e.orbs&&e.orbs.length>1)&&e.model!=='country')lab(e.mission?e.flight.craft:e.name,p,(e.model==='hair'||e.model==='dna'?V*.2:Math.max(mk?8:0,Math.min(px*H0,d>.8?px*.44:1e9)))+15,e===cur?1e6:px+(mk?6:0),e,e.kind==='Star'&&e.id==='sun'?'#ffd84a':0)}}
  if(!mapDone)ground();
  BLOCKS.rise(relB,s);
  if(GAIA){const a=LAY.gaia?thru*ss(L,18.4,19.2)*(1-ss(L,21.9,22.5)):ss(L,18.8,19.6)*(1-ss(L,20.5,20.95))*(cur.group?.35:.8)*thru;layer(GAIA[0],K,a*cl(K*s*6,.14,1));layer(GAIA[1],K,a)}if(layerOn('exo'))layer(HOSTS,K,ss(L,17,17.8)*(1-ss(L,21.9,22.5)));
  for(const e of list)if((e.el||e.orbit)&&!(MISSION.active&&e.id==='moon')){const P=e.el?BY.sun:BY[e.parent],a0=e.el?e.el[0]*AU:e.orbit[0],r=a0*s;if(r*V<14||r>30)continue;const p=rel(P);if(p.length()>r+12)continue;const a=.48*ss(r*V,14,34)*(1-ss(r,9,30))*SECTION.shows(e)*(P===SECTION.e?1-SECTION.mix.magnetosphere:1)*(e===SECTION.e?1-ROCKY.dim:1);if(a>.01)put(orbitOf(e),p,r,a,0)}


  /* overlay: size rings, pins, labels */
  g.setTransform(PR,0,0,PR,0,0);g.clearRect(0,0,W,H);const far=Math.hypot(W,H);
  const bare=cur.idea&&IDEAS[cur.idea].bare||0;/* 1: its size means nothing, so no scale is shown. 2: only the rings are left out */for(let n=Math.floor(L-2);n<=L+1;n++){const r=10**n/2*s*V;if(bare||SECTION.open||SECTION.own||SECTION.mix.magnetosphere||ROCKY.dim||r<V*.05||r>far||cs-ck>.4)continue;g.globalAlpha=.24*ss(r,V*.05,V*.14);g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(cx,cy,r,0,T);g.stroke();labs.push({ring:n,x:cx-r*.707,y:cy-r*.707,p:-1})}g.globalAlpha=1;
  const pin=(p,r,c,ring)=>{const q=scr(p);if(!q.ok||q.x<0||q.x>W||q.y<top0||q.y>bot)return 0;g.beginPath();g.arc(q.x,q.y,r,0,T);if(ring){g.strokeStyle=c;g.lineWidth=2.5;g.stroke()}else{g.fillStyle=c;g.fill();g.strokeStyle='#04070d';g.lineWidth=1.2;g.stroke()}return 1},faces=(p,n)=>{const v=cam.position.clone().sub(p);return n.dot(v)>.12*v.length()};
  if(cur.sub)ORB.names(cur,rel(cur),cur.size*s,lab);AREA.draw(relB,s);SS.draw(relB,s,scr,pin,lab);FUSE.draw(rel,s,scr,lab);FIG.draw(relB,s,scr,lab);
  if(cur.time&&PAST.d&&L<7.9){const E=BY.earth,go=(v,t,c,pr,dot)=>{const n=v.clone().applyQuaternion(E.q),p=relB(E.b.clone().addScaledVector(n,E.size*.503));if(!faces(p,n))return;if(dot)pin(p,3.5,'#9fe6ff');lab(t,p,dot?14:0,pr,0,c)};
    if(cur.fossils&&DINOS.f)for(const e of ENT)if(e.dino&&PAST.t<=e.lived[0]&&PAST.t>=e.lived[1]){const hot=DINOS.want===e.id,F=DINOS.f[e.genus];F.forEach(([k,v],i)=>{if(i&&!hot)return;const q=PAST.turn(k);if(!q)return;const n=v.clone().applyQuaternion(q).applyQuaternion(E.q),p=relB(E.b.clone().addScaledVector(n,E.size*.5035));if(!faces(p,n))return;if(hot)pin(p,6.5,'#ffd84a',1);if(!i)lab(e.name,p,16,hot?1e6:7e4,e,hot?'#ffd84a':'#fff')})}
    for(const[big,t,la,lo,k]of PAST.d.labels){if(cur.fossils&&!big)continue;const q=PAST.turn(k);if(q)go(onBall(la,lo).applyQuaternion(q),t,big?'#ffe08a':'#9fe6ff',big?9e4:5e4,!big)}
    for(const[t,la,lo,a,b]of[['Panthalassa Ocean',5,-140,175,330],['Tethys Ocean',-8,82,165,255],['Paleo-Tethys Ocean',12,92,256,335]])if(PAST.t>=a&&PAST.t<=b&&!cur.fossils)go(onBall(la,lo),t,'#bfe9ee',8e4)}
  SECTION.marks(rel,s,scr,pin,lab,faces);LIVES.draw(rel,relB,s,scr,pin,lab,faces);
  if(L>6.2&&L<7.9&&!SECTION.open){const say=(t,la,lo,c,pr)=>{const n=onBall(la,lo).applyQuaternion(BY.earth.q),p=relB(BY.earth.b.clone().addScaledVector(n,BY.earth.size*.51));if(faces(p,n))lab(t,p,0,pr,0,c)};for(const k of FLOWKEYS){const F=layerOn(k)&&flowOf(k,cur);if(F&&F.G)for(const[t,la,lo]of F.labels)say(t,la,lo,'#ffe08a',9e4)}
    if(layerOn('plates')||layerOn('drift'))for(const[t,la,lo,v]of GEO.labels)say(layerOn('drift')?t+' · '+v+' cm/yr':t,la,lo,'#ffe08a',9e4)}
  if(LAY.arms&&L>20.35&&L<21.75&&thru>.5)for(const e of ENT)if(e.spot&&e!==cur)lab(e.name,rel(e),0,e===cur?1e6:400,e);
  if(cur.spot&&L<21.8){pin(rel(cur),6,'#ffd84a',1);lab(cur.name,rel(cur),21,1e6,cur,'#ffd84a')}
  if(TRIP.active&&cur.trip)trip(relB,scr,pin,lab);if(MISSION.active&&cur.mission)mission(relB,scr,pin,lab);
  if(cur.ctl==='voyage')voyage(relB,scr,pin,lab,faces);
  const flesh=anat||tuck&&L<3;if(flesh)cur.id==='heart'&&SECTION.own?HEART.scene(rel,s,scr,lab,pin):BODY.scene(rel,s);if(cur.anat&&!SECTION.own&&!fl&&L<cur.L+.4)for(const e of ENT)if(e.micro&&e.parent===cur.id||e.home===cur.id){const p=rel(e);pin(p,4,'#ffd84a');lab(e.name,p,15,3e5,e,'#ffe48a')}if(micro||tuck){if(flesh)R.clearDepth();CELL.scene(rel,s);if(cur.micro&&!fl)CELL.marks(rel,s,scr,pin,lab)}
  /* too small to see from out here, so say where in the body it is */if(tuck&&!fl&&!go&&L>cur.L+1.2&&L<.8){const p=rel(cur);pin(p,4,'#ffd84a');lab(cur.name,p,15,1e6,0,'#ffe48a')}
  if(cur.anat&&!fl&&!SECTION.own){const p=rel(cur),d=cur.size*s;if(p.length()<14)BODY.marks(cur,p,d,scr,pin,lab)}
  if(cur.model==='lifetree'&&!fl){const p=rel(cur),d=cur.size*s;if(p.length()<14)LIFE.marks(cur,p,d*LIFE.zoom(),scr,pin,lab)}
  if(cur.realm&&L<7.9)REALM[cur.realm].marks(relB,scr,pin,lab,faces);
  if(cur.ice&&L<7.9&&ICE.ready)globeMarks(relB,scr,pin,lab,faces);
  if(cur.war&&L<7.9)for(const e of ENT)if(e.battle&&inWar(e)&&WR().t>=e.battle[0]-3&&WR().t<=Math.max(e.battle[1]+3,e.battle[0]+24)){const p=rel(e);if(p.length()<14&&faces(p,e.n)){const now=e.battle[1]-e.battle[0]<400;if(pin(p,now?6:4,'#ffd84a',now))lab(e.short||e.name,p,17,(now?1e5:4e4)-(e.battle[1]-e.battle[0]),e)}}
  if(!cur.time&&!cur.globe&&!cur.stops&&!SECTION.open&&!SECTION.pins&&!MISSION.active&&!TRIP.active)for(const e of list)if(e.on&&!e.stops&&SECTION.shows(e)>.5&&(!e.battle||e===cur)){const B=e.body.size*s,z=e.size*s;if(B*V<170||(e.set||e.id==='gulf-stream')||e!==cur&&(z>2.6||L<e.L-.9||z*V<(B<5?9:2)))continue;if(e.model!=='none'&&z*V>20)continue;const p=rel(e);if(p.length()>12||!faces(p,e.n))continue;const me1=e===cur,out=AREA.shows(e,s);if(out||pin(p,me1?6:3.5,'#ffd84a',me1))lab(e.name,p,out?0:me1?21:16,me1?1e6:60+z*40,e,me1?'#ffd84a':0)}
  if(!cur.time&&!cur.globe&&!cur.idea&&!SECTION.open&&!MISSION.active&&!TRIP.active)for(const e of ENT)if(e.craft&&BY.earth.size*s*V>170&&(e===cur?L>lg(e.size)+1.6:L>5.6)){const p=rel(e);if(p.length()<12&&(e===cur||faces(p,e.n))&&pin(p,e===cur?6:3.5,'#9fe6ff',e===cur))lab(e.short||e.name,p,e===cur?21:16,e===cur?1e6:5e3,e,'#9fe6ff')}
  if(!SECTION.open)if(!cur.time&&!cur.globe&&isHome(foc())&&L>3.3&&!foc().exhibit||fl&&isHome(cur)){const c=v3().sub(me).normalize(),E=BY.earth;
    if(L<6.75&&PLACES&&!cur.idea){const u=c.clone().applyQuaternion(E.q.clone().invert()),la=Math.asin(cl(u.y,-1,1))/rad,lo=Math.atan2(-u.z,u.x)/rad,w=m/111195*.8,key=[la.toFixed(1+cl(6-L,0,2)|0),lo.toFixed(1+cl(6-L,0,2)|0),L.toFixed(1)]+'',now=performance.now();
      if(key!==cityKey&&now-cityAt>180){cityKey=key;cityAt=now;cities=[];const k=1/Math.max(.05,Math.cos(la*rad));for(const r of PLACES.rows){if(Math.abs(r[3]-la)<w&&Math.abs((r[4]-lo+540)%360-180)<w*k){cities.push(r.e||(r.e=cityEntry(r)));if(cities.length>16)break}}}
      if(L<4.95){const seen=new Set(cities.map(e=>e.name).concat(cur.name)),E1=BY.earth;for(const t of CITY.label(la,lo,L)){if(seen.has(t[0]))continue;const v=onBall(t[1],t[2]).applyQuaternion(E1.q),p=relB(E1.b.clone().addScaledVector(v,E1.size/2));if(p.length()<9&&faces(p,v))lab(t[0],p,0,26-t[3]*3,0,t[3]>5?'#cfe8b8':'#f3e9d6')}}
      cities.forEach((e,i)=>{if(e===cur||cur.temp&&e.id===cur.id||LIVES.named(e.name))return;const p=rel(e.dot||e);if(p.length()<9&&faces(p,(e.dot||e).n)&&pin(p,3,'#fff'))lab(e.name,p,14,30-i,e)})}
    else if(L>=6.6&&L<7.7&&!cur.stops)for(const k of COUNTRIES){const z=k.size*s*V;if(z<52||k===cur)continue;const p=rel(k);if(faces(p,k.n)&&cam.position.clone().sub(p).normalize().dot(k.n)>.35)lab(k.name,p,0,z/4,k)}}
  if(L>20.7&&L<22.4&&(cur.id==='milky-way'||cur.id==='sun'||cur.group||cur.spot||cur.quiet||isHome(cur)||cur.id==='local-group')){pin(relB(SUN),5,'#ffd84a',1);lab('Sun and Earth',relB(SUN),20,1e4,BY.sun,'#ffd84a')}
  if(L>=22.9&&L<24.4&&me.length()<4){pin(me,3,'#ffd84a');lab('Milky Way',me,15,1e4,BY['milky-way'],'#ffd84a')}else if(L>=24.4&&me.length()<4){pin(me,3,'#ffd84a');lab('You are here',me,16,1e4,0,'#ffd84a')}
  g.textAlign='center';g.textBaseline='middle';const box=[],F='Archivo,system-ui,sans-serif';
  labs.sort((a,b)=>b.p-a.p);for(const l of labs){const rg=l.ring!==undefined;g.font=(rg?'13px ':'600 14px ')+F;const e=rg?String(l.ring).replace('-','−'):'',w=rg?24+e.length*6:g.measureText(l.t).width;if(l.x<LX-10||l.x>W+20)continue;const x=rg?l.x:cl(l.x,LX+w/2+8,W-w/2-8),y=l.y,b=[x-w/2-4,y-10,x+w/2+4,y+10];
    if(b[0]<LX||b[2]>W||b[1]<top0||b[3]>bot||box.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))continue;box.push(b);
    if(rg){g.fillStyle='#ffffffa8';g.textAlign='left';g.fillText('10',b[0]+4,y);g.font='10px '+F;const w2=g.measureText(e).width;g.fillText(e,b[0]+19,y-5);g.font='13px '+F;g.fillText('m',b[0]+22+w2,y);g.textAlign='center'}
    else{g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#04070dcc';g.strokeText(l.t,x,y);g.fillStyle=l.c||'#fff';g.fillText(l.t,x,y);if(l.o)hits.push([...b,l.o])}}
  $('view').hidden=bare===1;$('view').innerHTML=cs-ck>.5?`<b>${Math.round(2*Math.atan(.5/DIST)/rad)}°</b><i> of sky</i>`:`<b>${fmt(m)}</b><i> across</i>`;{const o=onBody();$('nav').hidden=!o;if(o){const N=o.n.clone().applyQuaternion(cam.quaternion.clone().invert());$('needle').style.transform=`rotate(${Math.atan2(N.x,N.y)}rad)`;if(roam&&W>=820)$('view').append('  '+roam.where())}}CITY.bar(patches[1].lat,patches[1].lon,L,!fl&&isHome(foc())&&!inOrbit(foc())&&!foc().deep&&!foc().exhibit&&!foc().solo&&!cur.time&&!cur.globe);$('front').hidden=!roam&&Math.abs(Math.sin(yaw/2))*2+Math.abs(tilt)<.12&&Math.abs(L-cur.L)<.05||!!fl;
  tidy();
}
let LX=0;
const sig=x=>x>=1e3?(+x.toPrecision(3)).toLocaleString('en'):x>=100?Math.round(x)+'':x>=10?String(+x.toFixed(0)):String(+x.toFixed(1));
const UNIT=[[1e-15,'fm'],[1e-12,'pm'],[1e-9,'nm'],[1e-6,'µm'],[1e-3,'mm'],[1e-2,'cm'],[1,'m'],[1e3,'km'],[1e9,'million km'],[1e12,'billion km'],[LY,'light-years'],[LY*1e6,'million light-years'],[LY*1e9,'billion light-years']];
const fmt=m=>{let u=UNIT[0];for(const q of UNIT)if(m>=q[0]*.995)u=q;return sig(m/u[0])+' '+u[1]};

/* ---------- entries made on the fly ---------- */
const townEntry=r=>locate({id:'p'+r[3]+','+r[4],name:r[0],temp:1,kind:'City or town',place:r,parent:'earth',country:r[1],on:['earth',r[3],r[4]],model:'none',size:cl(Math.sqrt(r[5])*17,9e3,5.5e4),view:1.7,
  text:`${r[0]} is in ${[PLACES.admin[r[2]],(COUNTRIES.find(c=>c.code===r[1])||{}).name].filter((x,i,a)=>x&&x!==r[0]&&a.indexOf(x)===i).join(', ')||'the world'}.`,facts:{Population:'About '+(+r[5].toPrecision(2)).toLocaleString('en'),Position:pos(r[3],r[4])}});
const pos=(a,b)=>`${Math.abs(a).toFixed(2)}° ${a<0?'S':'N'}, ${Math.abs(b).toFixed(2)}° ${b<0?'W':'E'}`;
const cityEntry=r=>{r.e=townEntry(r);AREA.town(r);return r.e};
const spotEntry=(a,b)=>locate({id:'x'+a+','+b,name:pos(a,b),temp:1,kind:'Point on Earth',parent:'earth',on:['earth',a,b],model:'none',size:3e4,view:2,text:'A spot you picked by its coordinates.',facts:{}});

/* ---------- loop and touch ---------- */
let last=0,phase=0;
let puff=0,FT=0,flowing=0;setInterval(()=>{if(cur&&LAY.night&&L<9)dirty=true},60000);
function loop(now){requestAnimationFrame(loop);const raw=now-last,dt=Math.min(50,raw);last=now;if(!cur)return;motion(dt);if(LENS.on){LENS.n++;if(raw>40&&raw<500)LENS.slow++;if(LENS.slow>16&&LENS.q>.24){LENS.q*=.84;LENS.slow=LENS.n=0}else if(LENS.n>90)LENS.slow=LENS.n=0;LENS.on=0}step(dt);SECTION.step(dt);LIVES.step(dt);ANIMAL.step(dt);COUNTRY.step(dt);if(!calm&&!drag&&!cur.on&&!cur.g&&!cur.con&&!roam&&!ZT&&!SECTION.own){CLOCK+=dt/1000;phase+=dt;sway=.22*Math.sin(phase/4200)*cl(10**L/cur.size-.2,.15,1)*(1-.85*SECTION.mix.home)/* less from close up, so that a place stays in view, and less where a planet has to stay beside its moon */;dirty=true}else if(Math.abs(sway)>.001&&!drag){sway*=.94;dirty=true}if(!calm&&(LAY.clouds||cur.craft)&&!fl&&(cur.craft&&!roam||L>6.6)&&L<7.9&&isHome(foc())&&(cur.craft||cur.on||cur.g||roam||ZT)&&!document.hidden){CLOCK+=dt/1000;if(now-puff>66){puff=now;dirty=true}}if(flowing&&!calm&&!document.hidden){FT+=dt/1000;if(!cur.craft&&(cur.on||cur.g||roam||ZT)&&LAY.clouds)CLOCK+=0;dirty=true}if(dirty){dirty=false;flowing=0;draw()}}
/* ---------- moving about, the way a globe app does ----------
   On a world: drag grabs the ground, the wheel or a pinch zooms to the pointer, right-drag or two fingers turn and tilt.
   In space and around objects: drag orbits. */
const pose=()=>{const S=state(),Q=new THREE.Quaternion().setFromAxisAngle(S.ax,yaw+sway).multiply(S.q).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),tilt));return{S,Q}};
const world=()=>{const c=foc();if(!c||fl)return null;const B=c.n?c.body:/^(body|exo|star)$/.test(c.model)&&c.id!=='solar-system'?c:null;return B&&B.q&&B.id!=='free'&&L<lg(B.size)+.8?B:null};
const orbiting=()=>{if(!world())return true;if(roam)return false;return(cur.exhibit||cur.solo||cur.n&&cur.model!=='none')&&L<cur.L+(cur.exhibit?1.4:.8)};
/* north on screen, for the compass */
const onBody=()=>{const B=world();if(!B||(cur.exhibit||cur.craft||cur.solo)&&!roam)return null;const c=foc();return{n:c.n?v3(0,0,-1).applyQuaternion(c.q):v3(0,1,0).applyQuaternion(B.q)}};
function ground0(B,x,y){const{S,Q}=pose(),m=10**L,C=S.a.b.clone().sub(B.b).add(S.a.o).add(v3(0,0,DIST).applyQuaternion(Q).multiplyScalar(m)),d=v3((x-cx)/V/DIST,(cy-y)/V/DIST,-1).applyQuaternion(Q).normalize(),R0=B.size/2,l=C.length(),b=C.dot(d),c=(l-R0)*(l+R0),q=b*b-c;if(q<0||b>0)return{C,Q,n:null};const t=c/(-b+Math.sqrt(q));return{C,Q,t,n:C.clone().addScaledVector(d,t).normalize()}}
const place=(r,n)=>{const u=n.clone().applyQuaternion(r.body.q.clone().invert()),lat=cl(Math.asin(cl(u.y,-1,1))/rad,-89.9999,89.9999),lon=Math.atan2(-u.z,u.x)/rad,f=surface(r.body,lat,lon);if(r.n){/* north swings round at the poles, so there the heading is carried along the ground instead of being tied to north */const w=ss(Math.max(Math.abs(lat),Math.abs(r.on[1])),50,68);if(w&&r.head!=null){const g=v3(-Math.sin(r.head),0,-Math.cos(r.head)).applyQuaternion(r.q).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(r.n,f.n)).applyQuaternion(f.q.clone().invert()),a=Math.atan2(-g.x,-g.z)-r.head;r.head+=Math.atan2(Math.sin(a),Math.cos(a))*w}const d=f.n.clone().sub(r.n).applyQuaternion(r.q.clone().invert()).multiplyScalar(r.body.size/2);r.mx=(r.mx||0)+d.x;r.mz=(r.mz||0)+d.z}r.on=[r.body.id,lat,lon];r.n=f.n;r.b=f.b;r.q=f.q;r.up=null};
/* let go of the entry and hold the ground instead, without the picture jumping */
const n0c=B=>{const h=ground0(B,cx,cy),n=(h.n||h.C.clone().normalize()).clone().applyQuaternion(B.q.clone().invert());return CITY.inner(Math.asin(cl(n.y,-1,1))/rad,Math.atan2(-n.z,n.x)/rad)};
function wander(){const B=world();if(!B)return false;if(roam&&!yaw&&!tilt&&!sway)return true;const h=ground0(B,cx,cy),n=h.n||h.C.clone().normalize(),far=h.C.clone().sub(n.clone().multiplyScalar(B.size/2)).length(),f=v3(0,0,-1).applyQuaternion(h.Q),u=v3(0,1,0).applyQuaternion(h.Q);
  const r={roam:1,id:'roam',body:B,o:v3(),L:-30,size:1,model:'none',min:B.id==='earth'?cur&&cur.globe?6.05:cur&&cur.time?6.45:cur&&cur.on&&cur.model!=='none'?Math.min(3,cur.min):n0c(B)?2.45:3:.7,where(){return pos(this.on[1],this.on[2])}};place(r,n);r.el=cl(Math.asin(cl(-f.dot(n),-1,1)),.1,1.555);const flat=v=>v.clone().addScaledVector(n,-v.dot(n)),g=(r.el<1.3?flat(f):flat(u)).applyQuaternion(r.q.clone().invert());r.head=Math.atan2(-g.x,-g.z);
  roam=r;yaw=tilt=sway=0;go=null;L=lg(far/DIST);for(let i=0;i<8;i++){const c=ground0(B,cx,cy).C,now=c.length()-B.size/2;const want=h.C.length()-B.size/2;L+=lg(Math.max(want,1)/Math.max(now,1))}L=cl(L,r.min,MAXL);dirty=true;return true}
/* turn the world until the grabbed point sits under the pointer again */
function hold(G,x,y){if(!roam)return;for(let i=0;i<5;i++){const h=ground0(roam.body,x,y);if(!h.n)return;if(h.n.distanceTo(G)<1e-12)return;place(roam,roam.n.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(h.n,G)))}dirty=true}
const under=(x,y)=>{const B=world();return B?ground0(B,x,y).n:null};
function zoomTo(d,x,y){grab();if(d<0&&x!=null)BODY.toward(x);spin=null;const map=!orbiting()&&wander();const L0=ZT?ZT.L:L;ZT={L:cl(L0+d,foc().min,MAXL),x,y,G:map&&x!=null?under(x,y):null}}
const turn=(dx,dy)=>{FIG.go=null;if(!orbiting()&&wander()){roam.head-=dx;roam.el=cl(roam.now+dy,.1,1.555)}else{const c=foc();[dx,dy]=pushed(dx,dy);yaw-=dx*1.4;tilt=cl(tilt-dy*1.4,c.n&&L<lg(c.body.size)&&!c.roam?rise(c,L)-1.56:-1.5,c.n&&L<lg(c.body.size)&&!c.roam?rise(c,L)-.07:1.5)}dirty=true};
function motion(dt){if(ZT){const k=1-Math.exp(-dt/95);L+=(ZT.L-L)*k;if(ZT.G)hold(ZT.G,ZT.x,ZT.y);if(ZT.el!=null&&roam){roam.el+=(ZT.el-roam.el)*k;let h=ZT.head-roam.head;h=Math.atan2(Math.sin(h),Math.cos(h));roam.head+=h*k}if(Math.abs(ZT.L-L)<.002&&(ZT.el==null||Math.abs(ZT.el-roam.el)+Math.abs(Math.sin((ZT.head-roam.head)/2))<.004)){L=ZT.L;ZT=null}dirty=true}
  if(spin&&roam){const a=spin.w*dt;place(roam,roam.n.clone().applyAxisAngle(spin.ax,a));spin.w*=Math.exp(-dt/330);if(Math.abs(spin.w)*V*roam.body.size/2/10**L<.004)spin=null;dirty=true}}
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect();if(e.shiftKey||e.altKey)return turn(0,(e.deltaY||e.deltaX)*.003);zoomTo(cl(e.deltaY*(e.deltaMode?18:1),-160,160)*(e.ctrlKey?.009:.0022),e.clientX-r.left,e.clientY-r.top)},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const pts=new Map();let moved=0,G0=null,two=null,trail=[],tapAt=0,tapXY=[0,0];
const pair=()=>{const[a,b]=[...pts.values()];return{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,a:Math.atan2(b[1]-a[1],b[0]-a[0])}};
cv.onpointerdown=e=>{try{cv.setPointerCapture(e.pointerId)}catch{}const r=cv.getBoundingClientRect(),q=[e.clientX-r.left,e.clientY-r.top];pts.set(e.pointerId,q);drag=true;spin=null;trail=[];if(pts.size===1){moved=0;G0=null;cv.turning=e.button===2||e.button===1||e.shiftKey||e.ctrlKey||e.metaKey}else{moved=99;two={...pair(),kind:null};two.s={...two};G0=null}};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const r=cv.getBoundingClientRect(),q=[e.clientX-r.left,e.clientY-r.top],dx=q[0]-p[0],dy=q[1]-p[1];moved+=Math.abs(dx)+Math.abs(dy);pts.set(e.pointerId,q);
  if(pts.size===2){grab();ZT=null;const n=pair(),map=!orbiting()&&wander(),s=two.s;if(!two.kind){const dd=Math.abs(n.d-s.d),da=Math.abs(Math.atan2(Math.sin(n.a-s.a),Math.cos(n.a-s.a)))*s.d/2,my=Math.abs(n.y-s.y);if(Math.max(dd,da,my)<9)return;two.kind=my>1.6*Math.max(dd,da)?'tilt':'pinch';Object.assign(two,n);two.G=map?under(n.x,n.y):null;BODY.toward(n.x);return}
    if(two.kind==='tilt')turn(0,(n.y-two.y)*.006);else{const da=Math.atan2(Math.sin(n.a-two.a),Math.cos(n.a-two.a));if(map)roam.head+=da;else yaw+=da;L=cl(L-lg(n.d/two.d)*(map?1:1.5),foc().min,MAXL);if(two.G)hold(two.G,n.x,n.y)}Object.assign(two,n);dirty=true;return}
  if(pts.size!==1||moved<=6)return;grab();ZT=null;
  if(cv.turning)turn(dx*.006,dy*.006);
  else if(!orbiting()&&wander()){if(!G0)G0=under(q[0]-dx,q[1]-dy);const b=roam.n.clone();if(G0&&under(q[0],q[1]))hold(G0,...q);else{const k=10**L/V/(roam.body.size/2);place(roam,roam.n.clone().addScaledVector(v3(1,0,0).applyQuaternion(cam.quaternion),-dx*k).addScaledVector(v3(0,1,0).applyQuaternion(cam.quaternion),dy*k).normalize());G0=null}trail.push([performance.now(),b,roam.n.clone()]);if(trail.length>6)trail.shift();dirty=true}
  else if(cur.con==='all'){/* the sky itself moves with the finger */const k=1/(V*DIST);yaw+=dx*k/Math.max(.25,Math.cos(tilt));tilt=cl(tilt+dy*k,-1.65,1.45);dirty=true}
  else{const c=foc(),low=c.n&&!c.roam&&L<lg(c.body.size),[ux,uy]=pushed(dx,dy);yaw-=ux*.007;tilt=cl(tilt-uy*.007,low?rise(c,L)-1.56:-1.5,low?rise(c,L)-.07:1.5);dirty=true}};
cv.onpointerup=cv.onpointercancel=e=>{const was=pts.size,q=pts.get(e.pointerId)||[0,0],tap=e.type==='pointerup'&&moved<7&&was===1&&!cv.turning;pts.delete(e.pointerId);drag=pts.size>0;two=null;G0=null;if(was===2){moved=99;return}
  if(trail.length>1&&roam&&!calm){const now=performance.now(),a=trail[0],b=trail.at(-1);if(now-b[0]<60&&b[0]-a[0]>8){const ax=a[1].clone().cross(b[2]),an=ax.length();if(an>1e-13)spin={ax:ax.normalize(),w:Math.asin(cl(an))/(b[0]-a[0]+16)}}}trail=[];
  if(tap){const now=performance.now(),dbl=now-tapAt<330&&Math.hypot(q[0]-tapXY[0],q[1]-tapXY[1])<24;tapAt=dbl?0:now;tapXY=q;const h=hits.find(b=>q[0]>b[0]-8&&q[0]<b[2]+8&&q[1]>b[1]-14&&q[1]<b[3]+14);if(dbl)zoomTo(-.6,...q);else if(h)visit(h[4]);else BODY.toward(q[0])}};
/* compass and tilt buttons */
const face=(head,el)=>{grab();spin=null;if(orbiting()||!wander())return;ZT={L,G:null,head:head??roam.head,el:el??roam.now}};
$('compass').onclick=()=>face(0);$('lean').onclick=()=>{if(!orbiting()&&wander())face(null,roam.now>1.2?.55:1.555)};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName)||e.altKey||e.metaKey||!cur)return;const k=e.key,a={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[k];if(a){e.preventDefault();if(e.shiftKey||e.ctrlKey||orbiting())turn(a[0]*-.12,a[1]*-.1);else if(wander()){const x=cx+a[0]*V*.16,y=cy+a[1]*V*.16,G=under(cx,cy);if(G)hold(G,x,y)}}else if(k==='+'||k==='=')zoomTo(-.3);else if(k==='-'||k==='_')zoomTo(.3);else if(k==='n'||k==='N')face(0);else if(k==='r'||k==='R')fly(cur)});
const size=()=>{PR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;if(size.was!==(size.was=[W,H,PR].join())){cv.width=W*PR;cv.height=H*PR;R.setPixelRatio(PR);R.setSize(W,H,false)}[LX,top0,bot]=LOOK.free(W,H);cx=LX+(W-LX)/2;cy=top0+(bot-top0)/2;V=Math.max(120,Math.min(W-LX-16,bot-top0-8))*LOOK.zoom();DIST=DIST0=H/V/(2*Math.tan(FOV*T/720));cam.fov=FOV;cam.aspect=W/H;cam.setViewOffset(W,H,W/2-cx,H/2-cy,W,H);cam.updateProjectionMatrix();LOOK.place({W,H,cx,cy,V});dirty=true};LOOK.refit=size;
addEventListener('redraw',()=>dirty=true);
/* the browser can take the graphics card away, often when a phone runs short of memory. It usually gives it back, and three.js then sends everything again */
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();lost=setTimeout(()=>{$('note').innerHTML='The 3D view has stopped. <button>Reload the page</button>';$('note').firstElementChild.onclick=()=>location.reload();$('note').hidden=false},4000);$('gl').style.visibility='hidden';g.clearRect(0,0,W,H)});
$('gl').addEventListener('webglcontextrestored',()=>{clearTimeout(lost);lost=0;HELD.clear();$('note').hidden=true;$('gl').style.visibility='';dirty=true});
