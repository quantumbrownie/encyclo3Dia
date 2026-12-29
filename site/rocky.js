/* What sections.js can show on a small, solid world: how hot the ground is, the Sun going round, an eclipse, a tail of gas blown off by sunlight,
   and the crash that may have made the Moon. Settings are described in docs/how-it-works.md. */
const ROCKY={KEYS:['heat','day','umbra','tail','crash'],t:0,on:null,e:null,lon:0,dim:0,
  LAP:30, /* seconds for the Sun to go round once */
  note:{day:'The Sun goes round millions of times faster here than in life.',
    heat:'Worked out from how high the Sun stands, not measured. In life the ground takes a while to warm up and cool down.',
    umbra:'The shadow has its real size and speed, but four hours take about 20 seconds. The Moon is drawn brighter in the shadow than it looks.',
    tail:'The gas is far too faint to see by eye. Only the first part of the tail fits in the view, and its shape is simplified.',
    crash:'Simulated for this page with 12,000 blobs of rock and iron, following one well-known version of the idea. Real studies use many more. The last step, gathering into a moon, isn’t shown.'},
  /* temperatures in °C and their colours, the same on every world so that they can be compared */
  RAMP:[[-180,'#141a4a'],[-90,'#3b2f8f'],[0,'#8a2f86'],[110,'#cf4256'],[270,'#ee6f2d'],[430,'#ffb347'],[480,'#ffdc8c']],
  key(){const R=this.RAMP,a=R[0][0],b=R[R.length-1][0];return`<div class="ramp"><i style="background:linear-gradient(90deg,${R.map(([t,c])=>`${c} ${((t-a)/(b-a)*100).toFixed(1)}%`).join()})"></i><span>−180 °C</span><span>480 °C</span></div>`},
  /* the longitude the Sun is over, and how far through the day it is, from 0 to 1. Mercury's path round the Sun is stretched, so there the Sun
     slows down, and even turns back for a few days each year */
  sunAt(e,f){const D=e.day||{},x=D.stretch||0;if(!x)return(D.back?1:-1)*360*f+(D.from??180);const M=2*T*f;let E=M;for(let i=0;i<9;i++)E-=(E-x*Math.sin(E)-M)/(1-x*Math.cos(E));const v=2*Math.atan2(Math.sqrt(1+x)*Math.sin(E/2),Math.sqrt(1-x)*Math.cos(E/2)),turn=Math.round((M-v)/T)*T;return(v+turn-1.5*M)/rad+(D.from??0)},
  /* how far the Moon is through the shadow, in its own radii: it moves two of them in an hour. The picture waits a little at each end */
  CROSS:3.95,DARK:2.65,PALE:4.65,LOW:.45,
  gone(){return calm?0:cl((this.t%23-1.5)/20,0,1)*2*this.CROSS-this.CROSS},
  part(){return calm?.3:this.t/this.LAP%1},
  tick(e,dt,show){const on=this.KEYS.includes(show)?show:null;if(on&&(on!==this.on||e!==this.e))this.t=0;if(on){this.on=on;this.e=e}else if(!this.on)return 0;const M=SECTION.mix;this.dim=Math.max(...this.KEYS.map(k=>M[k]));if(!this.dim){this.on=null;return 0}
    if(!calm&&!document.hidden)this.t+=dt/1000;
    const v=e.look&&SECTION.at>=0&&e.sections[SECTION.at]&&e.look[e.sections[SECTION.at].name];
    if(on)this.lon=on==='day'?this.sunAt(e,this.part()):on==='heat'?(v?v[1]:0)-48-(calm?0:this.t*4):on==='umbra'?0:on==='tail'?SECTION.led?this.aside(e):this.lon:this.lon;
    if(e.coat&&e.coat.sun)e.coat.sun.value.set(Math.cos(this.lon*rad),0,Math.sin(this.lon*rad));return on&&!calm},
  /* the Sun to the left of the view, and a little on this side of the world. It stays there when you turn the view yourself */
  aside(e){const i=e.q.clone().invert(),f=x=>x.applyQuaternion(cam.quaternion).applyQuaternion(i),s=f(v3(-1,0,0)).addScaledVector(f(v3(0,0,1)),.45);return Math.atan2(-s.z,s.x)/rad},
  /* the light comes from the Sun in these views, in place of over your shoulder */
  light(){if(!this.on||!this.e||this.e!==cur&&!(fl&&fl.from===this.e))return;const M=SECTION.mix,k=ss(Math.max(M.heat,M.day,M.umbra,M.tail),0,1);if(!k)return;const s=onBall(0,this.lon).applyQuaternion(this.e.q);sunL.position.normalize().lerp(s,k).normalize();sunL.intensity=.88+.55*k;hemi.intensity*=1-.88*k},
  paint(e,C){if(!e.heat&&!e.day&&!e.umbra&&!e.tail&&!e.crash)return{head:'',body:''};for(const k of['heat','umbra','crash'])C[k]={value:0};C.sun={value:v3(1,0,0)};C.gone={value:0};const n=v=>`(${Number(v).toFixed(4)})`,K=(e.heat||[0,0]).map(v=>v+273.15),c=v=>new THREE.Color(v).toArray().map(n).join();
    return{head:`uniform float q_heat,q_umbra,q_gone;uniform vec3 q_sun;
vec3 q_warm(float t){vec3 c=vec3(${c(this.RAMP[0][1])});${this.RAMP.slice(1).map((b,i)=>`c=mix(c,vec3(${c(b[1])}),clamp((t-${n(this.RAMP[i][0])})/${n(b[0]-this.RAMP[i][0])},0.,1.));`).join('')}return c;}\n`,
      body:`if(q_heat+q_umbra>0.){float la=(vMapUv.y-.5)*3.14159,lo=(vMapUv.x-.5)*6.28318;vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));
 if(q_heat>0.){float t=pow(${n(K[1]**4/1e8)}+${n((K[0]**4-K[1]**4)/1e8)}*max(0.,dot(p,q_sun)),.25)*100.-273.15,g=dot(diffuseColor.rgb,vec3(.33));vec3 c=q_warm(t);q_hot+=c*(.72+.5*smoothstep(.05,.6,g))*q_heat;diffuseColor.rgb*=1.-.94*q_heat;}
 if(q_umbra>0.){float r=length(vec2(p.z-q_gone,p.y-${n(this.LOW)})),in1=1.-smoothstep(${n(this.DARK-.09)},${n(this.DARK+.09)},r),w=clamp(r/${n(this.DARK)},0.,1.);vec3 red=mix(vec3(.2,.032,.012),vec3(.62,.17,.06),w*w);red=mix(red,vec3(.5,.42,.44),smoothstep(.93,1.,w));
  vec3 k=mix(vec3(mix(.2,1.,pow(smoothstep(${n(this.DARK)},${n(this.PALE)},r),.7))),red,in1);diffuseColor.rgb*=mix(vec3(1.),k,q_umbra);}}\n`}},
  /* gas streaming away from the Sun: soft dots that spread and fade */
  stream(e){if(e.gas)return e.gas;const n=5200,A=new Float32Array(n*4);for(let i=0;i<n;i++){const f=fib(4999,Math.floor(rnd()*4999));A[i*4]=rnd();A[i*4+1]=f[1];A[i*4+2]=f[2];A[i*4+3]=Math.sqrt(rnd())}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('q',new THREE.BufferAttribute(A,4));
    const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},t:{value:0},px:{value:1},c:{value:new THREE.Color(e.tail)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec4 q;uniform float t,px;varying float b;void main(){float f=fract(q.x+t*.05),x=f*f*42.,r=(.5+.075*x)*q.w;vec2 s=normalize(q.yz+1e-4);vec3 p=vec3(x-.3*(1.-q.w*q.w)+.02,s*r);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float z=.5+.09*x;gl_PointSize=clamp(z*length(modelMatrix[0].xyz)*px/-v.z,1.,220.);b=(1.-f)*(1.-f)*smoothstep(0.,.03,f)/(1.+.22*x);}`,
      fragmentShader:`precision highp float;uniform float a;uniform vec3 c;varying float b;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*b*a*.085*max(0.,1.-r)*max(0.,1.-r),1.);}`});
    return e.gas={u:m.uniforms,G:wrap(G=>{const q=new THREE.Points(g,m);q.frustumCulled=false;G.add(q)})}},
  /* the crash: data/moon/crash.bin, made by tools/data/rocky/crash.py. A line of JSON, then for each moment the place of every blob
     in steps of 'q' km (three whole numbers each), then how hot each one is (one byte each) */
  need(e){if(e.blobs)return;e.blobs=1;PIC.hold(fetch('data/'+e.crash).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})).then(b=>{const u=new Uint8Array(b),z=u.indexOf(10),H=JSON.parse(new TextDecoder().decode(u.subarray(0,z))),n=H.n,F=H.t.length,X=new Int16Array(b.slice(z+1,z+1+n*F*6)),U=u.subarray(z+1+n*F*6),k=H.q*1000/e.size;
      const g=new THREE.BufferGeometry(),at=(A,w)=>new THREE.BufferAttribute(A,w).setUsage(THREE.DynamicDrawUsage),P=[0,1,2,3].map(()=>new Float32Array(n*3)),K=[0,1].map(()=>new Float32Array(n)),I=new Float32Array(n);for(let i=0;i<n;i++)I[i]=H.iron[0]<=i&&i<H.iron[1]||H.iron[2]<=i&&i<H.iron[3]?1:0;
      g.setAttribute('position',at(P[0],3));for(const s of[1,2,3])g.setAttribute('p'+s,at(P[s],3));g.setAttribute('h0',at(K[0],1));g.setAttribute('h1',at(K[1],1));g.setAttribute('iron',new THREE.BufferAttribute(I,1));
      const m=new THREE.ShaderMaterial({uniforms:{a:{value:1},f:{value:0},px:{value:1},r:{value:H.r*1000/e.size},R:{value:H.R*1000/e.size},mid:{value:v3()},L:{value:v3()}},transparent:true,vertexShader:`attribute vec3 p1,p2,p3;attribute float h0,h1,iron;uniform float f,px,r,R;uniform vec3 mid;varying float h,k,near;varying vec3 n;void main(){/* a smooth curve through four moments, so that what goes round doesn't cut corners */vec3 p=p1+.5*f*(p2-position+f*(2.*position-5.*p1+4.*p2-p3+f*(3.*(p1-p2)+p3-position)));h=mix(h0,h1,f);k=iron;vec3 o=p-mid;float d=length(o);near=1.-smoothstep(R*1.02,R*1.25,d);n=normalize(normalMatrix*o);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(2.,2.*r*length(modelMatrix[0].xyz)*px/-v.z);}`,
        fragmentShader:`precision highp float;uniform float a;uniform vec3 L;varying float h,k,near;varying vec3 n;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;vec3 s=normalize(mix(vec3(q.x,-q.y,sqrt(1.-d)),n,near*.82));float l=.16+.84*max(0.,dot(s,L));vec3 c=mix(vec3(.46,.40,.35),vec3(.36,.37,.42),k)*l;
 vec3 g=mix(vec3(.55,.06,.01),vec3(1.,.42,.07),smoothstep(.2,.55,h));g=mix(g,vec3(1.,.86,.5),smoothstep(.55,1.,h));c=mix(c,g*(.72+.28*l),smoothstep(.1,.42,h));gl_FragColor=vec4(c,a);}`});
      e.blobs={H,X,U,P,K,g,n,k,u:m.uniforms,i:-1,G:wrap(G=>{const q=new THREE.Points(g,m);q.frustumCulled=false;G.add(q)})};this.t=0;redraw()}).catch(()=>setTimeout(()=>{e.blobs=0;redraw()},8000))},
  /* hours since the two bodies touched. The first few hours go by slowly, and the last moment is held for a while */
  hours(B){const T0=B.H.t,end=T0[T0.length-1],z=B.H.hit;if(calm)return Math.min(end,z+5);const t=this.t%34;return t<14?T0[0]+.3+(z+4.7-T0[0])*t/14:Math.min(end,z+5+(end-z-5)*(t-14)/14)},
  blast(e){const B=e.blobs;if(!B||!B.H)return null;const h=this.hours(B),L=B.H.t;let i=0;while(i<L.length-2&&L[i+1]<=h)i++;B.u.f.value=cl((h-L[i])/(L[i+1]-L[i]));B.h=h-B.H.hit;
    if(i!==B.i){B.i=i;for(const s of[0,1,2,3]){const o=cl(i+s-1,0,L.length-1)*B.n*3,A=B.P[s];for(let j=0;j<B.n*3;j++)A[j]=B.X[o+j]*B.k}for(const s of[0,1]){const Q=B.K[s];for(let j=0;j<B.n;j++)Q[j]=B.U[(i+s)*B.n+j]/255}for(const n of['position','p1','p2','p3','h0','h1'])B.g.attributes[n].needsUpdate=true}
    const M=B.H.mid,o=k=>v3(...M[k]).multiplyScalar(B.k);B.u.mid.value.copy(o(i)).lerp(o(i+1),B.u.f.value);return B},
  /* how much of the world itself to draw */
  whole(e){return e===this.e&&this.on?1-ss(SECTION.mix.crash,0,.5):1},
  draw(e,p,d,a){const M=SECTION.mix;if(e.coat&&e.coat.gone)e.coat.gone.value=this.gone();const px=H/2*(R.getPixelRatio?R.getPixelRatio():1)/Math.tan(cam.fov*rad/2);
    if(M.tail&&e.tail){const S=this.stream(e),x=onBall(0,this.lon+180).applyQuaternion(e.q),y=UP.clone().applyQuaternion(e.q);S.u.t.value=calm?3:this.t;S.u.px.value=px;put(S.G,p,d,a*ss(M.tail,0,1),0,new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y))))}
    if(M.crash&&e.crash){this.need(e);const B=this.blast(e);if(B){B.u.px.value=px;B.u.L.value.set(-.5,.45,.74).normalize();put(B.G,p,d,a*ss(M.crash,.4,1),0,e.q)}}},
  /* what the clock says, under the world */
  words(e){const f=this.part(),D=e.day;if(this.on==='day'&&D){const n=Math.floor(f*D.days)+1;if(D.phases){const k=['New Moon','Crescent','First quarter','Gibbous','Full Moon','Gibbous','Last quarter','Crescent'],w=[.035,.215,.285,.465,.535,.715,.785,.965];let i=0;while(i<8&&f>w[i])i++;return[k[i%8],`Night ${n} of ${Math.round(D.days)}`]}
      return[`Day ${n} of ${Math.round(D.days)}`,D.year&&f>=.5?'Second time round the Sun':D.year?'First time round the Sun':'Counted in Earth days']}
    if(this.on==='umbra'){const x=Math.abs(this.gone()),r=Math.hypot(x,this.LOW),h=(this.gone()+this.CROSS)/2;return[r>this.DARK+1?'Full Moon':r<this.DARK-1?'Total eclipse':'Partial eclipse',`${Math.floor(h)} h ${String(Math.floor(h%1*60)).padStart(2,'0')} min`]}
    if(this.on==='crash'&&e.blobs&&e.blobs.H){const h=e.blobs.h;return[h<0?'Just before the crash':h<1?`${Math.max(1,Math.round(h*60))} minutes after`:`${h.toFixed(h<10?1:0)} hours after`,h<0?'Theia, the smaller one, is about as big as Mars':h<2.2?'':h<8.5?'What’s left of Theia falls back':'A disc of debris goes round the Earth']}return null},
  marks(e,p,d,scr){if(!this.on||e!==this.e||this.dim<.6)return;const w=this.words(e),o=scr(p);if(!w||!o.ok)return;
    if(this.on==='umbra'){/* the edge of the shadow, where it lies over empty space */const k=d/2*V*o.k,c=scr(p.clone().add(onBall(0,90).multiplyScalar(this.gone()*d/2).add(v3(0,this.LOW*d/2,0)).applyQuaternion(e.q)));g.save();g.setLineDash([3,6]);g.strokeStyle='#ff9a7a88';g.lineWidth=1.2;g.beginPath();g.arc(c.x,c.y,this.DARK*k,0,T);g.stroke();g.restore()}
    const R1=this.on==='crash'?V*.41:Math.min(d*.53*V*o.k,V*.44);g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const y=Math.min(o.y+R1+26,o.y+V*.5-34);for(const[t,z,c,q]of[[w[0],17,'#fff',0],[w[1],12.5,'#c9d4e6',20]])if(t){g.font=`${q?500:650} ${z}px Archivo,system-ui,sans-serif`;g.lineWidth=4;g.strokeStyle='#04070dcc';g.strokeText(t,o.x,y+q);g.fillStyle=c;g.fillText(t,o.x,y+q)}g.restore()}};
