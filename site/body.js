/* Anatomy. data/body/<layer>.json: q = step size, n = points, c = [points, r, g, b] for each part, v and i = points and triangles as base64 varints (differences, zigzag), l = labels [name, x, y, z, page].
   The layers of the whole body share one frame: 1 = body height, x towards the person's left, y up, z forward. */
/* layers built in code instead of loaded: MADE[layer]() returns [points, colours, triangles, labels] */
const MADE={};
const BODY={P:{},
  bytes(s){const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o},
  need(k){let p=this.P[k];if(p)return p;p=this.P[k]={G:null,l:[]};if(MADE[k]){this.fill(k,p,...MADE[k]());return p}fetch('data/'+(k.includes('/')?k:'body/'+k)+'.json').then(r=>r.json()).then(d=>{const nums=(s,n)=>{const b=this.bytes(s),o=new Int32Array(n);let i=0;for(let j=0;j<n;j++){let v=0,m=1,c;do{c=b[i++];v+=(c&127)*m;m*=128}while(c&128);o[j]=v%2?-(v+1)/2:v/2}return o};
      const V=nums(d.v,d.n*3),I=nums(d.i,d.t*3),P=new Float32Array(d.n*3),C=new Uint8Array(d.n*3),X=new Uint32Array(d.t*3);const at=[0,0,0];for(let j=0;j<V.length;j++){at[j%3]+=V[j];P[j]=at[j%3]*d.q}let k0=0;for(let j=0;j<I.length;j++){k0+=I[j];X[j]=k0}let o=0;for(const[n,r,g,b]of d.c){for(let j=0;j<n;j++){C[o++]=r;C[o++]=g;C[o++]=b}}
      p.parts=d.c;this.fill(k,p,P,C,X,d.l||[])}).catch(()=>{setTimeout(()=>{delete this.P[k];dirty=true},8000)});return p},
  /* points, colours and triangles into something to draw. g: 0 solid, 1 glass (edges only), 2 film (see-through, lit on both sides) */
  fill(k,p,P,C,X,l){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3,true));g.setIndex(new THREE.BufferAttribute(X,1));g.computeVertexNormals();
      const ghost=/^((f-)?(skin|lung)|lungs-shell|cell.membrane)$/.test(k),U=p.U={a:{value:1},g:{value:ghost?1:0},cut:{value:9},ax:{value:v3(0,0,1)},s:{value:/^(heart|(f-)?heartin)$/.test(k)?1:0},b:{value:0},w:{value:-9},hc:{value:v3()}};
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:!ghost,side:THREE.DoubleSide,vertexShader:'attribute vec3 color;uniform float b;uniform vec3 ax;varying vec3 c,n,v;varying float z,far;uniform vec3 hc;void main(){c=color;far=distance(position,hc);z=dot(position,ax);n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position*(1.-b*.05),1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
        fragmentShader:'precision highp float;uniform float a,g,cut,w;varying vec3 c,n,v;varying float z,far;void main(){if(z>cut)discard;vec3 N=normalize(n);float f=dot(N,v);bool back=f<0.;if(back)N=-N;f=abs(f);if(g>.5){float e=pow(1.-f,2.2);if(g>1.5){float d=max(dot(N,normalize(vec3(-.45,.7,.75))),0.);gl_FragColor=vec4(c*(.55+.5*d)+.35*pow(d,30.),a*(.26+.5*e));return;}if(back)discard;gl_FragColor=vec4(c*1.1,a*(.05+.6*e));return;}vec3 l=normalize(vec3(-.45,.7,.75));float d=max(dot(N,l),0.),h=pow(max(dot(N,normalize(l+v)),0.),38.);vec3 k=c*c;k*=.3+.85*d+.22*max(dot(N,vec3(.8,-.1,.3)),0.);k+=h*.12;k*=mix(.62,1.,smoothstep(0.,.45,f));if(back&&cut<8.)k=c*c*.55;if(w>-8.)k+=vec3(1.,.8,.6)*exp(-(far-w)*(far-w)/.0016)*step(c.b,c.r);gl_FragColor=vec4(sqrt(k),a);}'});
      p.m=m;p.G=wrap(G=>{G.add(new THREE.Mesh(g,m))});p.l=l;dirty=true},
  /* w: a bright pulse this far from the heart, at hc. heart.js uses it */
  /* how visible each layer is at the five stops of the slider */
  A:{bone:[1,.13,.16,.16,1],nerve:[1,0,0,1,0],blood:[0,1,.0,0,0],heartin:[0,1,1,.0,0],organ:[1,0,1,0,0],lung:[0,0,.75,0,0],muscle:[1,0,0,0,0],skin:[.55,.8,.8,.8,.35]},
  at(k,u){const a=this.A[k],i=Math.min(3,Math.floor(u));return a[i]+(a[i+1]-a[i])*(u-i)},
  /* the heart squeezes a little over once a second */
  beat(){if(calm)return 0;const t=(performance.now()/860)%1;return Math.exp(-(((t-.12)/.07)**2))*.45+Math.exp(-(((t-.34)/.11)**2))},
  /* the woman's body, in data/body/f-<layer>.json. She stands `pair` metres to the man's left (his other side beside an animal), in his frame and to his scale. f-own is what only shows among the organs: the milk glands and vagina */
  her(n){return n==='lung'?['f-lung','f-own']:['f-'+n]},
  /* beside an animal the man stands on its right, so she stands on his other side */
  pair(){const H=BY.human;return H.pair*(H.host&&H.host.person?-1:1)},
  /* the view is centred between the two, and on one of them once it is closer: 0 him, 1 her */
  who:0,now:0,
  lean(e,L){return .5+(this.now-.5)*(1-ss(L,e.L-.35,e.L-.04))},
  /* zooming or tapping at x on the screen picks whoever stands nearest to it */
  toward(x){const H=BY.human;if(cur!==H||!H.pair||fl)return;const k=v3(this.pair(),0,0).applyQuaternion(H.q).dot(v3(1,0,0).applyQuaternion(cam.quaternion));if(Math.abs(k)>.2)this.who=this.lean(H,L)+(x-cx)/V*10**L/k>.5?1:0;if(calm||L>H.L-.04)this.now=this.who;dirty=true},
  hers(p,d){return v3(this.pair()/BY.human.size*d,0,0).applyQuaternion(BY.human.q).add(p)},
  whole(e){return Object.keys(this.A).every(k=>this.need(k).G)&&(!e.pair||Object.keys(this.A).flatMap(this.her).every(k=>this.need(k).G))},
  put(k,p,d,o,q,cut,beat){const P=this.need(k);if(!P.G)return 0;if(o<.02)return 1;P.U.cut.value=cut;if(P.U.s.value){P.U.b.value=this.beat();if(!calm)flowing=1}put(P.G,p,d,o,0,q);return 1},
  /* the whole body and any single organ share one place, so moving between them is one continuous zoom */
  scene(rel,s){if(this.now!==this.who){this.now+=(this.who-this.now)*.16;if(Math.abs(this.who-this.now)<.004)this.now=this.who;dirty=true}const H=BY.human,from=fl&&fl.from!==cur?fl.from:null,orgs=[cur,from].filter(e=>e&&e.parts&&e.anat);let o=orgs[0],w=1,k=1,cut=0;const ready=o&&o.parts.every(q=>this.need(q).G);
    if(o){const gap=cl(H.L-o.L,.2,.9);if(ready){w=ss(L,o.L+.06*gap,o.L+.5*gap);k=1-ss(L,o.L+.42*gap,o.L+.92*gap)}else k=0}
    if(!cur.anat||from&&!from.anat){const T=[cur.anat?from:cur,from].find(x=>CELL.within(x));if(T){/* very close up, the body is too big to be drawn steadily */const l=Math.max(CELL.top(T).L+.1,-3.6),v=ss(L,l,l+.8);w*=v;k*=v;/* and what lies in front of the place is cut away, so that it is never behind a wall */cut=T.id==='hair'?0:1-ss(L,-.6,.1)}}
    /* the layer the body shows near an organ, blending into the one chosen on its own page */
    const far=o?ss(L,o.L+.35*cl(H.L-o.L,.2,.9),H.L-.02):1,u0=H.u0??0,A=Object.keys(this.A).map(n=>[n,(o?this.at(n,o.stage)*(1-far):0)+this.at(n,u0)*far]);
    if(cut){cam.near=.02+(DIST-.02)*cut;cam.updateProjectionMatrix()}
    if(w>.01&&(!o||cur===H||from===H||L>o.L+.02)){const p=rel(H),d=H.size*s;A.sort((x,y)=>(y[1]>.98)-(x[1]>.98));let any=0;for(const[n,v]of A)if(v>.02){any+=this.put(n,p,d,v*w,H.q,9);if(H.pair)for(const k of this.her(n))this.put(k,this.hers(p,d),d,v*w,H.q,9)}if(!any&&cur===H)put(MODEL(H),p,d,1,0,H.q);if(!any&&o&&ready)k=1}
    if(cut){cam.near=.02;cam.updateProjectionMatrix()}
    if(k>.01)orgs.forEach((e,i)=>{const m=orgs.length>1?i?1-ss(fl.e,.55,1):ss(fl.e,0,.45):1;if(k*m<.02)return;if(w>.01)R.clearDepth();let q=e.q;if(e.swivel)q=q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP,-Math.PI/2*ss(L,e.L+.03,e.L+.42)));for(const n of e.parts)this.put(n,rel(e),e.size*s,k*m,q,e.ctl==='slice'?.5-(e.s0||0)*(e.deepcut||.5):9)});
    /* fetch the close-ups quietly once the body is in, so the first zoom doesn't wait */
    if(cur===H&&!this.soon&&Object.keys(this.A).every(n=>this.need(n).G)){this.soon=1;ENT.filter(e=>e.parts).flatMap(e=>e.parts).forEach((n,i)=>setTimeout(()=>this.need(n),1200+i*500))}},
  marks(e,p0,d,scr,pin,lab){if(e.parts&&L>e.L+.3*cl(BY.human.L-e.L,.2,.9))return;const S=e.parts?[[e.parts[0],1]]:[['muscle',0],['blood',1],['organ',2],['nerve',3],['bone',4]].map(([k,i])=>[k,Math.max(0,1-Math.abs((e.u0??0)-i)*2.2)]);const me=cam.position.clone().sub(p0).normalize().applyQuaternion(e.q.clone().invert()),cut=e.ctl==='slice'?.5-(e.s0||0)*(e.deepcut||.5):9;const both=e.pair?S.flatMap(([k,o])=>[[k,o,0],...this.her(k==='organ'?'lung':k).concat(k==='organ'?'f-organ':[]).map(q=>[q,o,1])]):S,close=L<e.L-.12;for(const[k,o,she]of both){const P=this.P[k],p1=she?this.hers(p0,d):p0;if(o<.35||!P||!P.G)continue;for(const[n,x,y,z,page]of P.l){if(z>cut+.02)continue;/* parts on the far side stay unlabelled */if(!e.parts&&/^(f-)?(muscle|bone)$/.test(k)&&z*me.z<-.004&&Math.abs(me.z)>.25)continue;if(e.solid&&cut>8&&x*me.x+z*me.z<.02||e.solid&&cut<8&&!e.s0&&x*me.x+z*me.z<.02)continue;if(BY[page]===e||she&&!close&&page!=='own')continue;const p=v3(x,y,z).multiplyScalar(d).applyQuaternion(e.q).add(p1);pin(p,3,BY[page]?'#ffd84a':'#fff');lab(n,p,14,9e4+(BY[page]?3e4:n==='Uterus'?6e4:page==='own'?2e4:0)+z*me.z*1e4,BY[page]||0,BY[page]?'#ffe48a':'#fff')}}}};
D.organ=()=>{};
const STRATA=[['Muscles','About 600 muscles move you. They can only pull, so most work in pairs.'],['Heart and blood vessels','The heart pumps about 5 litres a minute, roughly all the blood you have. Red vessels carry blood rich in oxygen, blue ones carry blood that has given it up.'],['Organs','Food passes from the stomach through about 6 metres of small intestine. The liver has hundreds of jobs. The lungs are drawn see-through. The womb, where a baby grows, sits low in the woman’s belly.'],['Brain and nerves','The brain uses about a fifth of your energy at rest. The spinal cord links it to the rest of the body. Smaller nerves aren’t shown.'],['Skeleton','Adults usually have 206 bones. More than half of them are in the hands and feet.']];
CTL.body={range:()=>[0,4,.02],get:()=>cur.u0??0,set(u){cur.u0=u;return STRATA[Math.round(u)]},rate:()=>.55,views:()=>STRATA.map((l,i)=>[l[0],i]),view(v){ctl(v[1])}};
CTL.slice={range:()=>[0,1,.005],get:()=>cur.s0??0,set(u){if(cur.s0!=null&&u!==cur.s0&&SECTION.own)SECTION.go(-1);cur.s0=u;return[u<.02?'Whole':'Sliced '+Math.round(u*100)+'%',cur.slicetext||'']},rate:()=>.22,views:()=>[]};
