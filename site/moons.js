/* What sections.js can show on a moon: lava glowing in the dark, tall round plumes, the pull of its planet, the planet in its sky, laps in time with other moons,
   the magnetic answer of a hidden ocean, and other worlds beside it for size. Also sharper pictures of single places, and circles on the ground.
   Settings are described in docs/how-it-works.md, under "Moons" */
const MOONS={KEYS:['heat','tide','home','laps','echo','beside'],t:0,turn:0,laps:0,
  note:{heat:'The places are those of known hot spots. The light is imagined, and every spot is drawn far bigger than it is.',
    tide:'The stretching is drawn about a thousand times bigger than it is, and the orbit far less round. One lap takes a few seconds here.',
    home:'The sizes and the distance are real.',
    laps:'The distances are to scale, but the moons are drawn as dots because they would be too small to see.',
    echo:'A simplified drawing. The real swing takes about 11 hours, not a few seconds.',
    beside:'Drawn to the same scale. They are really far apart.'},
  sec(){const e=SECTION.e,s=e&&e===cur&&e.sections&&e.sections[SECTION.at];return s?s.name:null},
  /* ---- painted into the moon's own surface: one sharper picture at a time, and darkness ---- */
  paint(e,C){let head='',body='';
    if(e.close){Object.assign(C,{near:{value:0},spot:{value:null},mid:{value:v3(1,0,0)},east:{value:v3()},north:{value:v3()},span:{value:.2}});head+='uniform float q_near,q_span;uniform sampler2D q_spot;uniform vec3 q_mid,q_east,q_north;';
      body+=`if(q_near>0.){float la=(vUv.y-.5)*3.14159265,lo=(vUv.x-.5)*6.2831853;vec3 P=vec3(cos(la)*cos(lo),sin(la),-cos(la)*sin(lo));vec2 q=vec2(dot(P,q_east),dot(P,q_north));float l=length(q);
 if(dot(P,q_mid)>0.&&l>1e-6){q*=asin(min(l,1.))/l/q_span;float w=1.-smoothstep(.8,.99,max(abs(q.x),abs(q.y)));if(w>0.)diffuseColor.rgb=mix(diffuseColor.rgb,mapTexelToLinear(texture2D(q_spot,.5+.5*q)).rgb,w*q_near);}}\n`}
    if(e.hot){C.heat={value:0};head+='uniform float q_heat;';body+='diffuseColor.rgb*=1.-.9*q_heat;\n'}
    return{head,body}},
  /* the sharper picture fades in once it has loaded, and out before the next takes its place */
  close(e,dt){const u=e.coat;if(!u||!u.near)return;const t=this.sec(),want=t&&e.close[t]||null,S=e.spots||(e.spots={}),up=want&&u.is===want&&S[want[0]];
    if(want&&!S[want[0]]&&!(want[0]in S)){S[want[0]]=null;new THREE.TextureLoader().load('img/close/'+want[0],q=>{q.anisotropy=8;S[want[0]]=q;redraw()},undefined,()=>setTimeout(()=>{delete S[want[0]];redraw()},8000))}
    const was=u.near.value;u.near.value=calm?+!!up:cl(was+(up?dt/700:-dt/350));if(u.near.value!==was)dirty=true;
    if(want&&u.is!==want&&!u.near.value&&S[want[0]]){const[,la,lo,r]=want;u.is=want;u.spot.value=S[want[0]];u.span.value=r*rad;u.mid.value.copy(onBall(la,lo));u.east.value.set(-Math.sin(lo*rad),0,-Math.cos(lo*rad));u.north.value.set(-Math.sin(la*rad)*Math.cos(lo*rad),Math.cos(la*rad),Math.sin(la*rad)*Math.sin(lo*rad));dirty=true}},
  /* ---- lava seen in the dark. hot: [[latitude, longitude, size], ...], where 1 is an ordinary hot spot ---- */
  embers(e){if(e.ember)return e.ember;const pos=[],off=[],idx=[];e.hot.forEach(([la,lo,k=1],i)=>{const n=onBall(la,lo),x=v3(0,1,0).cross(n).normalize(),y=n.clone().cross(x),r=.0125*Math.sqrt(k)*(1+.5*Math.abs(Math.sin(i*12.9)));for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=n.clone().addScaledVector(x,a*r*2).addScaledVector(y,b*r*2).multiplyScalar(.5035);pos.push(p.x,p.y,p.z);off.push(a,b,i*.618%1,k)}idx.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3)});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('dat',new THREE.Float32BufferAttribute(off,4));g.setIndex(idx);
    const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'attribute vec4 dat;varying vec4 D;void main(){D=dat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float;uniform float a,t;varying vec4 D;void main(){float r=length(D.xy),f=.78+.22*sin(t*(1.3+2.*D.z)+D.z*40.),k=max(0.,1.-r);vec3 c=vec3(1.,.2,.03)*pow(k,2.2)*1.1+vec3(1.,.55,.12)*pow(k,6.)*1.5+vec3(1.,.95,.7)*pow(k,14.)*1.6;gl_FragColor=vec4(c*f*a*min(1.25,.7+.25*D.w),1.);}'});
    const G=wrap(G=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;G.add(q);rim(G,'#8b7f6a',.505,4,.35)});return e.ember={G,u:m.uniforms}},
  /* ---- plumes that rise high and fall back in a ring, like a fountain. jets: {arch: 1, at: [[latitude, longitude, height in km, distance in km where it lands], ...]} ---- */
  arches(e){const J=e.jets,R=e.size/2000,pos=[],nor=[],dat=[],idx=[],N=64,M=22;
    J.at.forEach(([la,lo,h,far],j)=>{const n=onBall(la,lo),x=v3(0,1,0).cross(n).normalize(),y=n.clone().cross(x);for(const[k,b]of[[1,.62],[.9,.34],[.78,.3],[.64,.28],[.48,.27],[.31,.3],[.14,.45]]){const b0=pos.length/3,H=h*(1.06-.3*k*k),at=(u,f)=>{const th=far*k*u/R,z=.5+4*H*u*(1-u)/R/2+.001;return n.clone().multiplyScalar(Math.cos(th)).addScaledVector(x,Math.sin(th)*Math.cos(f)).addScaledVector(y,Math.sin(th)*Math.sin(f)).multiplyScalar(z)};
      for(let i=0;i<=M;i++)for(let s=0;s<=N;s++){const u=.004+.996*i/M,f=s/N*T,p=at(u,f),du=at(u+.002,f).sub(p),df=at(u,f+.01).sub(p),q=du.cross(df).normalize();pos.push(p.x,p.y,p.z);nor.push(q.x,q.y,q.z);dat.push(u,s/N,j*7.3+k*3,b);if(i&&s){const c=b0+i*(N+1)+s;idx.push(c,c-1,c-N-1,c-1,c-N-2,c-N-1)}}}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('dat',new THREE.Float32BufferAttribute(dat,4));g.setIndex(idx);
    const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},c:{value:new THREE.Color(J.color||'#cfe6ff')}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 dat;varying vec4 D;varying vec3 n,v;void main(){D=dat;vec4 q=modelViewMatrix*vec4(position,1.);v=q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}',
      fragmentShader:`precision highp float;uniform float a,t;uniform vec3 c;varying vec4 D;varying vec3 n,v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float o(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(vec2(mod(i.x,w),i.y)),h(vec2(mod(i.x+1.,w),i.y)),f.x),mix(h(vec2(mod(i.x,w),i.y+1.)),h(vec2(mod(i.x+1.,w),i.y+1.)),f.x),f.y);}
void main(){float u=D.x,e=1.-abs(dot(normalize(n),normalize(v))),y=D.y+.012*sin(u*7.-t*.6+D.z)+.007*sin(u*17.+D.y*37.7+D.z),q=.5*o(vec2(y*14.,u*2.2-t*.3+D.z),14.)+.3*o(vec2(y*31.+u*1.7,u*4.1-t*.5+D.z),31.)+.2*o(vec2(y*67.-u*2.3,u*7.3-t*.8+D.z),67.),s=.3+2.2*q*q,k=(.1+.9*e*e)*s*D.w*(1.-.75*u)*(1.-smoothstep(.9,1.,u))*(.55+.45*smoothstep(0.,.25,u))+.5*exp(-u*16.)*D.w;gl_FragColor=vec4(mix(vec3(1.,.72,.42),c,smoothstep(0.,.22,u))*k*.62*a,1.);}`});
    return{G:wrap(G=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;G.add(q)}),u:m.uniforms}},
  /* ---- the ocean's answer: Jupiter's field swings to and fro, and salty water makes a field of its own that points the other way ---- */
  fields(e){if(e.echoes)return e.echoes;const own=[],his=[];for(let i=0;i<10;i++)for(const[j,L]of[1.25,1.75,2.5].entries()){const f=(i+j*.5)/10*T,P=[],end=Math.acos(Math.sqrt(1/L));for(let k=0;k<=40;k++){const w=-end+2*end*k/40,r=L*Math.cos(w)**2/2;P.push(v3(r*Math.sin(w),r*Math.cos(w)*Math.cos(f),r*Math.cos(w)*Math.sin(f)))}own.push([P,[.25,.85,1],2.2+L*.5,1,(i*.618+j*.3)%1])}
    for(let i=0;i<12;i++)for(const r of[1.9,3.1]){const f=(i+(r>2?.5:0))/12*T,P=[];for(let k=0;k<=30;k++)P.push(v3(-3.4+6.8*k/30,r/2*Math.cos(f)*1.3,r/2*Math.sin(f)*1.3));his.push([P,[.72,.45,1],5,.55,(i*.618+r)%1])}
    return e.echoes={own:GIANT.ribbons(own,3,.3),his:GIANT.ribbons(his,2.2,.3)}},
  sway(){return calm?1:Math.sin(this.t*.8)},
  /* ---- how far round its orbit the moon is in the drawing of tides, and how much it is stretched ---- */
  phase(){return calm?0:this.t*T/7},
  knead(e){const k=SECTION.mix.tide*(e.tide||0)*(.5+.5*Math.cos(this.phase()));if(k===(e.kneaded||0))return;e.kneaded=k;MODEL(e).traverse(q=>{if(q.isMesh){const b=q.userData.rest||(q.userData.rest=q.scale.clone());q.scale.set(b.x*(1+k),b.y*(1-k/2),b.z*(1-k/2))}})},
  /* before each frame */
  step(dt){const e=SECTION.e,M=SECTION.mix;if(!e||!e.coat&&!MOONS.KEYS.some(k=>M[k]))return;this.close(e,dt);if(e.tide||e.kneaded)this.knead(e);const show=SECTION.show,here=e===cur;
    if(!M.laps)this.laps=0;if(!here||calm||document.hidden)return;
    if(this.KEYS.includes(show)&&show!=='home'&&show!=='beside'){this.t+=dt/1000;dirty=true}
    if(show==='laps'&&!drag&&!fl&&M.laps>.9){const P=BY[e.parent],w=dt/22000;this.laps+=w;for(const[id,k]of e.laps){const m=BY[id];m.orbit[1]=(m.orbit[1]+w*k*T)%T;m.b=P.b.clone().add(onOrbit(m,P,m.orbit[1]).multiplyScalar(m.orbit[0]));if(m.locked)keep(m,P)}}},
  /* the view is centred on the planet while the laps are shown, and on the whole row of worlds while others stand beside the moon */
  centre(e,at){const M=SECTION.mix;if(e!==SECTION.e)return;if(M.laps)at.lerp(BY[e.parent].b.clone().sub(e.b),ss(M.laps,0,1));
    if(M.beside){const ends=[-.5,.5];for(const[id,x]of e.beside)ends.push(x-BY[id].size/e.size/2,x+BY[id].size/e.size/2);at.addScaledVector(v3(1,0,0).applyQuaternion(cam.quaternion),(Math.min(...ends)+Math.max(...ends))/2*e.size*ss(M.beside,0,1))}},
  /* how far to turn so that the planet looks out from behind its moon, whatever the size of the screen */
  aside(e,wide){const P=BY[e.parent];return Math.asin(Math.min(1,e.size/2/(10**wide*DIST)))+.35*Math.atan(P.size/2/P.b.distanceTo(e.b))},
  draw(e,p,d,a){const M=SECTION.mix,on=k=>a*ss(M[k],0,1),X=v3(1,0,0).applyQuaternion(cam.quaternion);
    if(M.home){const P=BY[e.parent];put(MODEL(P),p.clone().addScaledVector(P.b.clone().sub(e.b),d/e.size),d*P.size/e.size,on('home'),0,P.q)}
    if(M.heat){const F=this.embers(e);F.u.t.value=calm?0:this.t;put(F.G,p,d,on('heat'),0,e.q)}
    if(M.echo){const F=this.fields(e),s=this.sway();for(const[k,b]of[['his',1],['own',1]]){const u=F[k].u;u.t.value=k==='own'?(s>0?-1:1)*-this.t:(s>0?1:-1)*this.t;u.still.value=calm?1:0;u.res.value.set(W,H);u.w.value=F[k].w*cl(V/560,.6,1.2);put(F[k].G,p,d,on('echo')*Math.min(1,Math.abs(s)*1.4)*b,0,e.q)}}
    if(M.beside)for(const[id,x]of e.beside){const E=BY[id];put(MODEL(E),p.clone().addScaledVector(X,x*d),d*E.size/e.size,on('beside'),0,E.q)}},
  marks(e,p,d,scr,lab,faces){const M=SECTION.mix,show=SECTION.show,X=v3(1,0,0).applyQuaternion(cam.quaternion),D=v3(0,-1,0).applyQuaternion(cam.quaternion),P=BY[e.parent];if(roam)return;
    if(show==='home'&&M.home>.5){const s=d/e.size;lab(P.name,p.clone().addScaledVector(P.b.clone().sub(e.b),s).addScaledVector(D,-P.size*s*.4),0,9e5,P,'#fff')}
    if(show==='beside'&&M.beside>.5)for(const[id,x]of e.beside){const E=BY[id];const up=W-LX<560?-1:1;/* above on a phone, where the names would run into each other */lab(E.name,p.clone().addScaledVector(X,x*d).addScaledVector(D,up*d*E.size/e.size*.53),up*15,9e5,E,'#fff')}
    if(show==='echo'&&M.echo>.6){const at=q=>p.clone().addScaledVector(q.applyQuaternion(e.q),d);if(Math.abs(this.sway())>.35){lab('The ocean’s field',at(v3(0,1.02,0)),0,9e5,0,'#8fe9ff');lab('Jupiter’s field, swinging',at(v3(0,-1.3,0)),0,9e5,0,'#d8b8ff')}}
    if(show==='laps'&&M.laps>.8)for(const[id,k]of e.laps){const m=BY[id],n=Math.floor(this.laps*k+1e-6);/* takes the place of the moon's own name */if(n)lab(`${m.name}: ${n} ${n>1?'laps':'lap'}`,p.clone().addScaledVector(m.b.clone().sub(e.b),d/e.size),18,2e6,m,'#ffe48a')}
    const Z=e.zones&&e.zones[this.sec()];if(Z)for(const[t,la,lo,km]of Z){const n=onBall(la,lo),x=v3(0,1,0).cross(n).normalize(),y=n.clone().cross(x),r=km*2000/e.size;let top=null,pen=0;g.save();g.beginPath();for(let i=0;i<=120;i++){const f=i/120*T,q=n.clone().multiplyScalar(Math.cos(r)).addScaledVector(x,Math.sin(r)*Math.cos(f)).addScaledVector(y,Math.sin(r)*Math.sin(f)).applyQuaternion(e.q),w=p.clone().addScaledVector(q,d*.503),z=scr(w);if(!z.ok||!faces(w,q)){pen=0;continue}pen?g.lineTo(z.x,z.y):g.moveTo(z.x,z.y);pen=1;if(!top||z.y<top.y)top={y:z.y,w}}
      g.setLineDash([7,6]);g.lineWidth=1.7;g.strokeStyle='#ffd84add';g.stroke();g.restore();if(top)lab(t,top.w,-12,9e4,0,'#ffe48a')}
    if(show==='tide'&&M.tide>.6)this.lap(e,p,d,scr)},
  /* a dotted outline of the moon at rest, the way to the planet, and a small plan of the orbit */
  lap(e,p,d,scr){const o=scr(p),R1=d/2*V*o.k,P=BY[e.parent],w=v3(1,0,0).applyQuaternion(e.q),z=scr(p.clone().addScaledVector(w,d*.5)),dx=z.x-o.x,side=dx<0?-1:1,f=this.phase(),wide=W-LX>560,say=(t,x,y,c='#fff')=>{g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#04070dcc';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};
    g.save();g.globalAlpha=ss(SECTION.mix.tide,.6,1);g.textBaseline='middle';g.font='600 14px Archivo,system-ui,sans-serif';g.setLineDash([3,5]);g.strokeStyle='#ffffffb0';g.lineWidth=1.3;g.beginPath();g.arc(o.x,o.y,R1*1.004,0,T);g.stroke();g.setLineDash([]);
    const x0=o.x+side*R1*1.14,x1=x0+side*(wide?46:26);g.strokeStyle='#ffd84a';g.lineWidth=2;g.beginPath();g.moveTo(x0,o.y);g.lineTo(x1,o.y);g.moveTo(x1-side*7,o.y-5);g.lineTo(x1,o.y);g.lineTo(x1-side*7,o.y+5);g.stroke();g.textAlign=side>0?'left':'right';if(wide)say('To '+P.name,x1+side*6,o.y,'#ffe48a');else{say('To',x1+side*6,o.y-8,'#ffe48a');say(P.name,x1+side*6,o.y+8,'#ffe48a')}
    /* the plan: the planet sits off-centre in the orbit, so the moon is near it on one side and far on the other */
    const A=wide?58:38,B=A*.92,c=A*.38,cx1=o.x-side*(R1*1.06+A+(wide?64:16)),cy1=o.y,E=(()=>{let q=f;for(let i=0;i<6;i++)q=f+.38*Math.sin(q);return q})(),mx=cx1+side*A*Math.cos(E),my=cy1-B*Math.sin(E),near=.5+.5*Math.cos(f);
    g.strokeStyle='#9fb4d8';g.lineWidth=1.3;g.beginPath();g.ellipse(cx1,cy1,A,B,0,0,T);g.stroke();g.fillStyle=P.color||'#e8c49a';g.beginPath();g.arc(cx1+side*c,cy1,wide?11:7,0,T);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(mx,my,wide?5:4,0,T);g.fill();g.textAlign='center';g.font='400 13px Archivo,system-ui,sans-serif';say(near>.75?'Near: stretched most':near<.25?'Far: eases back':'',cx1,cy1+B+16,'#ffffffe0');g.restore()}};
Object.assign(GIANT.note,MOONS.note);
/* a moon that always turns the same side, longitude 0, to its planet */
const keep=(e,P)=>{facing(e,P);e.axis=UP.clone().applyQuaternion(e.q)};
