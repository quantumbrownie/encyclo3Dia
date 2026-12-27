/* Sections of a page, such as Earth's atmosphere, oceans and mantle. Reading down to one changes the 3D view.
   A page file sets them up with "## Title | show", where show is one of:
     inside  cut the world open. The page needs inside: [[name, outer radius in km, colour], ...] from the centre out
     gases   a pie chart of the air. The page needs gases: [[name, percent], ...], and the view marks 100 km up
     any key of LAYERS in app.js, which is switched on while that section is being read
   Nothing here is particular to Earth. */
const GAS={Nitrogen:'#338ced',Oxygen:'#e76624',Argon:'#00a888','Carbon dioxide':'#d28e05'},GASES=['#e24d8b','#0aac23','#9887ef','#eb6263'];
const SECTION={e:null,at:-1,layer:null,show:null,t:0,open:0,air:0,C:null,K:null,
  WIDE:52*Math.PI/180, /* half the angle of the slice taken out */
  html(e,link){return(e.sections||[]).map((s,i)=>`<section data-s="${i}"><h2><button type="button">${esc(s.name)}</button></h2><p>${link(s.text)}</p>${s.show==='gases'?this.pie(e.gases):s.show==='inside'?'<p class="q">The cross section is drawn to scale, so the crust is only a thin line. The colours are not real.</p>':''}</section>`).join('')},
  pie(L){let sum=0,spare=0;const col=L.map(([n])=>GAS[n]||GASES[spare++%GASES.length]),ring=(v,from,c)=>`<circle r="25" pathLength="100" stroke="${c}" stroke-dasharray="${v} 100" stroke-dashoffset="${-from}"/>`;
    return`<figure class="pie"><svg viewBox="-51 -51 102 102" aria-hidden="true"><mask id="sweep" maskUnits="userSpaceOnUse" x="-51" y="-51" width="102" height="102"><circle class="sweep" r="25" pathLength="100" stroke="#fff"/></mask><g mask="url(#sweep)">${L.map(([,v],i)=>{const s=ring(v,sum,col[i]);sum+=v;return s}).join('')}</g></svg><table><caption>Share by volume</caption><tbody>${L.map(([n,v],i)=>`<tr><th scope="row"><i style="background:${col[i]}"></i>${esc(n)}</th><td>${v}%</td></tr>`).join('')}</tbody></table></figure>`},
  /* a new article is on the page */
  reset(){this.go(-1)},
  /* which section is being read: the line it has to cross moves down the panel as you scroll, so the last one can always be reached */
  read(){const P=$('panel'),room=P.scrollHeight-P.clientHeight,box=P.getBoundingClientRect(),top=Math.max(box.top,innerWidth>=820?$('top').getBoundingClientRect().bottom:0),line=top+(box.bottom-top)*cl(.25+P.scrollTop/Math.max(1,room)),L=[...$('parts').children];let i=-1;
    if(P.scrollTop>4)L.forEach((s,k)=>{if(s.getBoundingClientRect().top<line)i=k});
    if(i===L.length-1&&i>=0&&L[i].getBoundingClientRect().bottom<top+20)i=-1;
    for(const f of $('parts').querySelectorAll('.pie')){const b=f.getBoundingClientRect();if(b.top+b.height*.4<box.bottom&&b.bottom>top)f.classList.add('on')}
    this.go(i)},
  go(i){const s=i>=0&&cur&&cur.sections?cur.sections[i]:null;if(i===this.at&&(!s||this.e===cur))return;this.at=i;[...$('parts').children].forEach((q,k)=>q.classList.toggle('on',k===i));
    this.show=s?s.show:null;this.layer=s&&s.show in LAYERS?s.show:null;for(const q of $('layers').children)q.setAttribute('aria-pressed',layerOn(q.dataset.l));
    if(s){if(this.e!==cur){this.e=cur;this.t=this.open=this.air=0}if(this.show==='inside'&&!this.open)this.C=null;if(s.show&&!fl&&Math.abs(L-cur.L)>.12)ZT={L:cur.L}}dirty=true},
  /* opening and closing, before each frame */
  step(dt){if(!this.e)return;const f=(v,on)=>calm?+on:cl(v+(on?dt:-dt)/(on?1300:600)),here=this.e===cur,t=f(this.t,here&&this.show==='inside'),a=f(this.air,here&&this.show==='gases');if(t!==this.t||a!==this.air)dirty=true;this.t=t;this.air=a;this.open=ss(t,0,1);if(!here&&(cur.mission||cur.trip))this.t=this.air=this.open=0;if(!this.open&&this.e.sliced)this.whole(this.e);if(!this.t&&!this.air&&!here)this.e=null},
  whole(e){for(const[m]of MODEL(e).userData.m)m.clippingPlanes=null;e.sliced=0;dirty=true},
  /* clip the slice out of the world's own model. p and d are its place and size in the view */
  cut(e,p,d){if(e!==this.e||!this.open)return;const M=MODEL(e).userData.m.map(m=>m[0]);
    if(!this.C){const inv=e.q.clone().invert(),k=UP.clone().applyQuaternion(cam.quaternion),c=cam.position.clone().sub(p).normalize().applyAxisAngle(k,.26);k.addScaledVector(c,-k.dot(c)).normalize();this.C=c.applyQuaternion(inv);this.K=k.applyQuaternion(inv)}
    const C=this.C.clone().applyQuaternion(e.q),K=this.K.clone().applyQuaternion(e.q),S=K.clone().cross(C),w=Math.max(.002,this.WIDE*this.open);
    this.sides=[1,-1].map(k=>({D:C.clone().multiplyScalar(Math.cos(w)).addScaledVector(S,k*Math.sin(w)),n:C.clone().multiplyScalar(-Math.sin(w)).addScaledVector(S,k*Math.cos(w)),K}));
    const P=this.sides.map(s=>new THREE.Plane(s.n.clone(),-s.n.dot(p)));for(const m of M){m.clippingPlanes=P;m.clipIntersection=true}e.sliced=1},
  /* the two cut faces, and the innermost layer left whole */
  fill(e,p,d,a){if(e!==this.e||!this.open)return;const I=e.inside,R0=I[I.length-1][1],F=e.faces||(e.faces=this.build(I,R0)),name=e.sections[this.at]?.name,U=F.u;U.hi.value=I.findIndex(s=>s[0]===name);U.hk.value=this.open;
    /* the two faces catch the light differently, so the slice reads as a hollow */
    this.sides.forEach((s,i)=>{U.lit.value=i?.66:1.04;put(F.face,p,d,a,0,new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(s.D,s.K,s.D.clone().cross(s.K))))});put(F.ball,p,d*I[0][1]/R0,a,0,cam.quaternion)},
  build(I,R0){const N=I.length,u={a:{value:1},lit:{value:1},hi:{value:-1},hk:{value:0},r:{value:I.map(s=>s[1]/R0)},c:{value:I.map(s=>new THREE.Color(s[2]))}},dim='float dim(float i){return hi<-.5||abs(hi-i)<.5?1.:1.-.2*hk;}',
      face=new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,extensions:{derivatives:true},vertexShader:'varying vec2 q;void main(){q=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`precision highp float;uniform float a,lit,hi,hk,r[${N}];uniform vec3 c[${N}];varying vec2 q;${dim}
void main(){float x=length(q),e=fwidth(x)+1e-5,lo=0.;vec3 o=c[0];for(int i=0;i<${N};i++){float k=clamp((r[i]-x)/max(r[i]-lo,1e-4),0.,1.);vec3 s=c[i]*(.74+.36*k)*dim(float(i));o=i==0?s:mix(o,s,smoothstep(-e,e,x-lo));lo=r[i];}gl_FragColor=vec4(o*lit,a);}`}),
      ball=new THREE.ShaderMaterial({uniforms:u,transparent:true,vertexShader:'varying vec3 n;void main(){n=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;uniform float a,hi,hk;uniform vec3 c[${N}];varying vec3 n;${dim}
void main(){float l=dot(normalize(n),normalize(vec3(-.45,.5,.75)));gl_FragColor=vec4(c[0]*(.72+.34*l)*dim(0.),a);}`});
    return{u,face:wrap(G=>mesh(G,new THREE.CircleGeometry(.5,128,-Math.PI/2,Math.PI),face)),ball:wrap(G=>mesh(G,new THREE.SphereGeometry(.5,64,40),ball))}},
  /* names of the layers beside the world, and the height of the air */
  marks(rel,s,scr){const e=this.e;if(!e||e!==cur||fl)return;const p=rel(e),d=e.size*s,o=scr(p),R1=d/2*V*o.k;if(!o.ok||R1<50||R1>V)return;const font=(w,z)=>{g.font=`${w} ${z}px Archivo,system-ui,sans-serif`},say=(t,x,y,c)=>{g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#04070dcc';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};g.save();g.textBaseline='middle';
    if(this.air){/* a sphere's outline sits a little outside its radius when seen from close by */const D=p.distanceTo(cam.position),rim=r=>r*V*DIST/Math.sqrt(D*D-r*r),a=rim(d/2),b=rim(d/2*(1+1e5/(e.size/2))),h=g.createRadialGradient(o.x,o.y,a-1,o.x,o.y,b);h.addColorStop(0,'#bfe4ffee');h.addColorStop(1,'#7cc4ff55');g.globalAlpha=ss(this.air,0,1);g.strokeStyle=h;g.lineWidth=b-a;g.beginPath();g.arc(o.x,o.y,(a+b)/2,0,T);g.stroke();g.strokeStyle='#d6eeff';g.lineWidth=1;g.beginPath();g.arc(o.x,o.y,b,0,T);g.stroke();
      const q=-.62,x=o.x+Math.cos(q)*b,y=o.y+Math.sin(q)*b;g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y-10);g.stroke();font(600,14);g.textAlign='left';say('100 km up',x+18,y-12,'#fff')}
    if(this.open>.6&&this.sides){const v=cam.position.clone().sub(p),X=v3(1,0,0).applyQuaternion(cam.quaternion),f=this.sides.filter(q=>q.n.dot(v)<-.12*v.length()).sort((a,b)=>Math.abs(b.D.dot(X))-Math.abs(a.D.dot(X)))[0];
      if(f){const I=e.inside,n=I.length,R0=I[n-1][1],side=f.D.dot(X)<0?-1:1,x=o.x+side*(R1*1.06+10),roomy=W-LX>560;let y0=-1e9;g.globalAlpha=ss(this.open,.6,1);g.textAlign=side>0?'left':'right';
        for(let i=n;i--;){const lo=i?I[i-1][1]:0,hi=I[i][1],up=(n>1?-.3+1.35*i/(n-1):0),r=(i?(lo+hi)/2:hi*.55)/R0/2*d,q=scr(p.clone().addScaledVector(f.D,r*Math.cos(up)).addScaledVector(f.K,r*Math.sin(up))),y=Math.max(q.y,y0+(roomy?40:25)),on=I[i][0]===e.sections[this.at]?.name;y0=y;
          g.strokeStyle='#ffffffcc';g.lineWidth=1.2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(x-side*6,y);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(q.x,q.y,2.6,0,T);g.fill();
          font(600,14);say(I[i][0],x,y,on?'#ffd84a':'#fff');if(roomy){const km=v=>(Math.round(v/10)*10).toLocaleString('en');font(400,13);say(i===n-1?`Top ${km(R0-lo)} km`:i?`${km(R0-hi)} to ${km(R0-lo)} km down`:`Below ${km(R0-hi)} km`,x,y+17,'#ffffffd0')}}}}
    g.restore()}};
