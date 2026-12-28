/* Earth's magnetosphere, for sections.js: field lines, the edge of the field, the shock in front of it, the solar wind and the radiation belts.
   Distances here are in Earth radii, in axes that follow the Sun: x points at it, and z is as near to magnetic north as it can be.
   The field lines come from tools/data/earth/field.py. The two edges are worked out here, for a solar wind that presses with 2 nanopascals. */
const MAGNET={time:0,
  note:'Worked out from published models for a fairly calm day, with the Sun’s side where it is now. In life all of this is invisible. The colours are not real, and the solar wind moves more than 100 times faster here.',
  POLE:[80.8,-72.7], /* where the axis of the magnet comes out in the north */
  NOSE:10.25,FLARE:.59, /* the edge of the field: Shue and others, 1998 */
  SHOCK:13.5,WIDTH:1.17, /* the shock: Jelínek and others, 2012 */
  BELTS:[[1.25,3,[1,.34,.2],.34],[4,7.3,[1,.6,.25],.3]], /* inner and outer edge, colour, brightness. 1,600 to 12,900 and 19,000 to 40,000 km up */
  edge(th){const r=this.NOSE*(2/(1+Math.cos(th)))**this.FLARE;return[r*Math.cos(th),r*Math.sin(th)]},
  shock(r){return[this.SHOCK-(this.WIDTH*r)**2/4/this.SHOCK,r]},
  /* the axes at this moment, seen from Earth: q turns points into Earth's own axes, and tilt is how far the magnet leans towards the Sun */
  now(){const[lo,la]=HOME.subsolar(Date.now()),x=onBall(la,lo),m=onBall(...this.POLE),y=m.clone().cross(x).normalize(),z=x.clone().cross(y);return{x,y,z,tilt:Math.asin(m.dot(x))/rad,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}},
  /* stand to one side, with the Sun on the left and the tail on the right. The camera's own frame changes as it steps back, so
     find the turn and tilt that look from there at zoom L */
  wide:()=>W-LX<560?17:21,
  stand(e,L){const[q,ax]=orient(e,L),D=ax.clone().cross(this.now().x.applyQuaternion(e.q)).normalize(),iq=q.clone().invert(),see=a=>D.clone().applyAxisAngle(ax,-a).applyQuaternion(iq);let best=0,h=9;
    for(let n=120,mid=0,half=Math.PI,k=0;k<4;k++){for(let i=0;i<=n;i++){const a=mid+(i/n*2-1)*half,v=see(a),x=v.z>0?Math.abs(v.x):9;if(x<h){h=x;best=a}}mid=best;half/=n/4}
    const v=see(best);return[best,Math.atan2(-v.y,v.z)]},
  need(e){if(e.shell||!e.field)return;e.shell=1;fetch('data/field/'+e.field).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{e.shell=d;redraw()}).catch(()=>setTimeout(()=>{e.shell=0;redraw()},8000))},
  at:(x,y,z)=>v3(x,y,z).multiplyScalar(.5), /* a world is 1 across, so its radius is a half */
  loops(e,tilt){const D=e.shell,k=Math.min(D.tilts.length-1,Math.round(Math.abs(tilt)/D.step))*(tilt<0?-1:1);if(e.loop&&e.loop.k===k)return e.loop;if(e.loop)e.loop.G.children[0].geometry.dispose();const T0=D.tilts[Math.abs(k)],n=T0.lines.length-T0.open;
    return e.loop={k,...GIANT.ribbons(T0.lines.map((q,i)=>{const P=[];for(let j=0;j<q.length;j+=3)P.push(this.at(q[j]/100,q[j+1]/100,(k<0?-1:1)*q[j+2]/100));const far=Math.max(...P.map(p=>p.length()))*2;return[P,i>=n?[.5,.42,1]:far>12?[.45,.6,1]:[.4,.85,1],i>=n?14:4+far*.5,i>=n?.6:.7,(i*.618)%1]}),2.1,.26)}},
  /* the wind goes round the edge of the field: each stream is pushed out by as much room as the field takes up */
  wind(){if(this.W)return this.W;const E=[];for(let i=0;i<=160;i++)E.push(this.edge(i/160*2.75));const room=x=>{if(x>=this.NOSE)return 0;let i=0;while(i<E.length-2&&E[i+1][0]>x)i++;const a=E[i],b=E[i+1];return(a[1]+(b[1]-a[1])*cl((a[0]-x)/(a[0]-b[0])))**2},soft=x=>{let s=0,w=0;for(let d=-2.4;d<=2.4;d+=.4){const g=Math.exp(-d*d/2);s+=g*room(x+d);w+=g}return s/w*1.12};
    const X=[];for(let x=30;x>-46;x-=x<16&&x>4?.6:2)X.push([x,soft(x)]);const L=[];[[1.2,6],[5,9],[10,12],[16,14],[23,16]].forEach(([b,n],k)=>{for(let i=0;i<n;i++){const f=(i+.5*(k%2))/n*T;if(k>1&&Math.cos(f)>.5)continue;/* not right in front of your eyes */L.push([X.map(([x,s])=>{const r=Math.sqrt(b*b+s);return this.at(x,r*Math.cos(f),r*Math.sin(f))}),[1,.72,.3],7,.8,(L.length*.618)%1])}});
    return this.W=GIANT.ribbons(L,2.2,.05)},
  /* thin glowing skins, brightest where they are seen edge on, fading out down the tail */
  skins(){if(this.S)return this.S;const spin=(G,P,c,k)=>{const n=96,pos=[],nor=[],idx=[];P.forEach(([x,r],i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let j=0;j<=n;j++){const f=j/n*T,co=Math.cos(f),si=Math.sin(f);pos.push(x/2,r*co/2,r*si/2);nor.push((b[1]-a[1])/d,-(b[0]-a[0])/d*co,-(b[0]-a[0])/d*si);if(i&&j){const q=i*(n+1)+j;idx.push(q-n-2,q-n-1,q-1,q-n-1,q,q-1)}}});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);
      const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:new THREE.Color(...c)},glow:{value:k}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,v;varying float x;void main(){x=position.x*2.;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=q.xyz;gl_Position=projectionMatrix*q;}',
        fragmentShader:'precision highp float;uniform float a,glow;uniform vec3 c;varying vec3 n,v;varying float x;void main(){float e=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*glow*(.05+pow(e,5.))*smoothstep(-44.,-4.,x)*a,1.);}'});const q=new THREE.Mesh(g,m);q.frustumCulled=false;G.add(q)};
    return this.S=wrap(G=>{const A=[],B=[];for(let i=0;i<=80;i++){A.push(this.edge(i/80*2.72));B.push(this.shock(52*(i/80)**1.4))}spin(G,A,[.3,.55,1],.75);spin(G,B,[1,.45,.25],.5)})},
  /* nested shells that follow the field lines: r = L cos² of the magnetic latitude */
  belts(){if(this.B)return this.B;return this.B=wrap(G=>{for(const[a,b,c,k]of this.BELTS)for(let s=0;s<14;s++){const L0=a+(b-a)*s/13,top=Math.min(.95*Math.acos(Math.sqrt(1/L0)),.85),n=24,w=80,pos=[],dat=[],idx=[];for(let i=0;i<=n;i++)for(let j=0;j<=w;j++){const la=(i/n*2-1)*top,f=j/w*T,r=L0*Math.cos(la)**2/2;pos.push(r*Math.cos(la)*Math.cos(f),r*Math.cos(la)*Math.sin(f),r*Math.sin(la));dat.push(i/n*2-1);if(i&&j){const q=i*(w+1)+j;idx.push(q-w-2,q-w-1,q-1,q-w-1,q,q-1)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('d',new THREE.Float32BufferAttribute(dat,1));g.setIndex(idx);g.computeVertexNormals();
      const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},c:{value:new THREE.Color(...c)},glow:{value:k*.5*Math.sin((s+.5)/14*Math.PI)**1.5}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'attribute float d;varying float D;varying vec3 n,v;void main(){D=d;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=q.xyz;gl_Position=projectionMatrix*q;}',
        fragmentShader:'precision highp float;uniform float a,glow;uniform vec3 c;varying float D;varying vec3 n,v;void main(){float e=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*glow*(.18+e*e)*(1.-D*D)*(1.-D*D)*a,1.);}'});const q=new THREE.Mesh(g,m);q.frustumCulled=false;G.add(q)}})},
  tick(dt,on){if(!on||calm||document.hidden)return 0;this.time+=dt/1000;return 1},
  draw(e,p,d,a){const m=SECTION.mix.magnetosphere;if(!m)return;this.need(e);const N=this.now(),q=e.q.clone().multiply(N.q),k=a*ss(m,0,1),size=w=>w*cl(V/560,.6,1.2);
    const tilt=e.q.clone().multiply(new THREE.Quaternion().setFromUnitVectors(v3(0,0,1),onBall(...this.POLE)));put(this.belts(),p,d,k,0,tilt);put(this.skins(),p,d,k,0,q);
    for(const F of[this.wind(),e.shell&&e.shell.tilts?this.loops(e,N.tilt):null])if(F){F.u.t.value=this.time;F.u.still.value=calm?1:0;F.u.res.value.set(W,H);F.u.w.value=size(F.w);put(F.G,p,d,k,0,q)}},
  marks(e,p,d,lab,scr){const N=this.now(),q=e.q.clone().multiply(N.q),small=W-LX<560,at=(x,y,z)=>p.clone().addScaledVector(this.at(x,y,z).applyQuaternion(q),d),/* the point of a ring round the x axis that looks highest or lowest, which is where the skin shows */ring=([x,r],up)=>{let b=null,h=1e9;for(let i=0;i<48;i++){const f=i/48*T,v=at(x,r*Math.cos(f),r*Math.sin(f)),y=up*scr(v).y;if(y<h){h=y;b=v}}return b},say=(t,v,c,dy=0)=>lab(t,v,dy,9e4,0,c);
    say('Solar wind',at(small?15:18,0,0),'#ffc766');say('Bow shock',ring(this.shock(small?12:13),1),'#ff9a70');say('Edge of the field',ring(this.edge(1.7),-1),'#8fb6ff');say('Magnetic tail',at(small?-24:-17,0,3),'#b9a8ff');small?say('Radiation belts',at(-18,0,-7),'#ffb080'):say('Radiation belts',at(0,0,0),'#ffb080',-V*d*3.1)}};
