/* The 3D scenes of the Number page. See ideas.js for what a scene needs. Everything here is worked out in code: there are no data files. */
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace,fit,turned,say,under}=IDEA,own={},get=(k,f)=>own[k]||(own[k]=f()),GOLD='#ffd84a',PALE='#ffe48a',BLUE='#5fb4ff',CORAL='#ff7d6b',MINT='#5fd6b0',DIM='#33568c',C=new THREE.Color(),C2=new THREE.Color(),HOT=new THREE.Color('#ffd84a');
  const wide=()=>W-LX>520,big=n=>n.toLocaleString('en'),FONT='Archivo,system-ui,sans-serif';
  const box=(G,w,h,d,m,p)=>mesh(G,new THREE.BoxGeometry(w,h,d),m,p);
  /* how many pixels a length of the scene is at a point of the view */
  const px=(o,p,l)=>{const q=o.scr(p);return q.ok?V*q.k*o.d*l:0};
  /* a number written flat over a point of the scene. Unlike o.lab it is never moved or left out */
  const ink=(o,t,p,size,c='#fff',a=1)=>{const q=o.scr(p);if(!q.ok||size<5||a<.02)return;g.save();g.globalAlpha=o.a*a;g.font=`700 ${size}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(t,q.x,q.y);g.restore()};
  /* a block of x by y by z small cubes, with the lines between them. One small cube is 1 across */
  const CELL=()=>get('cell',()=>{const t=pic(64,64,x=>{x.fillStyle='#fff';x.fillRect(0,0,64,64);x.strokeStyle='#5a6474';x.lineWidth=7;x.strokeRect(0,0,64,64)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t});
  const block=(x,y,z)=>{const b=new THREE.BoxGeometry(x,y,z),u=b.attributes.uv,S=[[z,y],[z,y],[x,z],[x,z],[x,y],[x,y]];for(let i=0;i<24;i++){const s=S[i>>2];u.setXY(i,u.getX(i)*s[0],u.getY(i)*s[1])}return b};
  const grid=c=>mat(c,{map:CELL(),roughness:.5});
  /* fades a scene in and out at the ends of its loop */
  const ends=(t,all)=>Math.min(ss(t,0,.4),1-ss(t,all-.4,all));
  const prime=n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true};

  /* ---------- Hilbert's hotel: where room u is, and how big. Each room is a little smaller than the last, so that all of them fit ---------- */
  const HOTEL={r:.83,n:40,x(u){return -.5+(1-this.r**(u-1))},s(u){return this.r**(u-1)}};

  return{
  /* ---------- opening view: the numbers from 1 to 100 on a coil, ten to a turn ---------- */
  coil:{solo:1,bare:1,still:8.6,elev:.16,note:'The numbers from 1 to 100, ten to each turn, starting at the bottom.',
    P:[['Counting up from 1',()=>1],['Every second number',n=>n%2===0],['Every third number',n=>n%3===0],['Every fifth number',n=>n%5===0],['Square numbers: 1, 4, 9, 16…',n=>Number.isInteger(Math.sqrt(n))],['Prime numbers: 2, 3, 5, 7…',prime]],
    at:i=>{const a=i/10*T;return[Math.sin(a)*.29,-.37+(i-1)/99*.76,Math.cos(a)*.29]},
    draw(o){o=fit(o,.98,.96,.03);const S=get('coil',()=>{const s={};s.G=parts(G=>{tube(G,[...Array(199)].map((_,i)=>this.at(1+i/2)),.0035,mat('#7f9cc9',{roughness:.6}),600);s.B=many(G,new THREE.SphereGeometry(1,20,14),mat('#fff',{roughness:.32}),100)});return s}),each=4.6,k=Math.floor(o.t/each)%this.P.length,v=o.t%each,[t,f]=this.P[k];
      for(let n=1;n<=100;n++){const on=f(n)?ss(v,.2+n*.022,.5+n*.022)*(1-ss(v,each-.35,each)):0;set(S.B,n-1,...this.at(n),.0225+.0125*on);S.B.setColorAt(n-1,C.set(DIM).lerp(HOT,on))}S.B.instanceMatrix.needsUpdate=S.B.instanceColor.needsUpdate=true;
      const q=turned(o,-o.t*.22,.04);put(S.G,o.p,o.d,o.a,1,q.q);say(o,'1',q.at(...this.at(1)),20,'#dfe9ff');say(o,'100',q.at(...this.at(100)),-20,'#dfe9ff');under(o,t,PALE)}},

  /* ---------- how many at a glance ---------- */
  glance:{solo:1,bare:1,still:3.6,elev:.34,note:'The stones show for a little under a second each time.',N:[3,2,4,9,3,13],
    build(){const s={};s.P=this.N.map(n=>{const P=[];let guard=0;while(P.length<n&&guard++<9000){const a=rnd()*T,r=Math.sqrt(rnd())*.33,p=[Math.cos(a)*r,Math.sin(a)*r*.9,rnd()*T,.047+rnd()*.012];if(P.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>.135))P.push(p)}return P});
      s.G=parts(G=>{mesh(G,new THREE.CylinderGeometry(.46,.43,.035,80),mat('#4b3627',{roughness:.8}),[0,-.05,0]);mesh(G,new THREE.TorusGeometry(.455,.016,12,90).rotateX(Math.PI/2),mat('#6d4d35',{roughness:.7}),[0,-.032,0]);
        const m=mat('#dfe6ee',{roughness:.65});s.S=[...Array(13)].map((_,i)=>{const b=new THREE.SphereGeometry(1,26,18),p=b.attributes.position;for(let j=0;j<p.count;j++){const k=.84+.34*fbm(p.getX(j)*1.3+i*7,p.getY(j)*1.3,p.getZ(j)*1.3+3);p.setXYZ(j,p.getX(j)*k,p.getY(j)*k*.62,p.getZ(j)*k*.86)}b.computeVertexNormals();return mesh(G,b,i%3?m:mat(i%2?'#b9c4d2':'#cdbba6',{roughness:.7}))})});return s},
    draw(o){o=fit(o,1,.98,.03);const S=get('glance',()=>this.build()),all=5.2,k=Math.floor(o.t/all)%this.N.length,v=o.t%all,n=this.N[k],see=Math.max(ss(v,.5,.56)*(1-ss(v,1.3,1.36)),ss(v,3,3.15)*(1-ss(v,all-.15,all))),q=turned(o,.05*Math.sin(o.t*.3),.42);
      S.S.forEach((m,i)=>{const p=S.P[k][i];m.visible=!!p&&see>.02;if(p){m.position.set(p[0],-.005,p[1]);m.rotation.y=p[2];m.scale.setScalar(p[3]*see)}});put(S.G,o.p,o.d,o.a,1,q.q);
      under(o,v<1.4?'Look…':v<3?'How many were there?':n<5?`${n}. You didn’t need to count`:`${n}. Too many to see at once`,v<3?'#dfe9ff':PALE)}},

  /* ---------- the Ishango bone, 10 cm long. Three rows of notches run along it ---------- */
  ishango:{solo:1,wide:.106,elev:.12,still:2.4,note:'The numbers of notches are those on the real bone. Their exact places, and the shape of the bone, are simplified.',
    R:[[[11,13,17,19],'11, 13, 17 and 19','All four are prime. That may be chance'],[[3,6,4,8,10,5,5,7],'3 and 6, 4 and 8, 10 and 5','Doubles and halves, perhaps'],[[11,21,19,9],'11, 21, 19 and 9','One more or less than 10 and 20']],
    r:x=>.056+.016*Math.exp(-(((x+.42)/.13)**2))+.01*Math.exp(-(((x-.4)/.1)**2)),
    build(){const s={mid:[]};s.G=parts(G=>{s.K=new THREE.Group();G.add(s.K);const L=[];for(let i=0;i<=60;i++){const x=-.47+i/60*.9,e=Math.min(1,Math.sqrt(1-Math.max(0,(-.42-x)/.055)**2),Math.sqrt(1-Math.max(0,(x-.39)/.045)**2));L.push(new THREE.Vector2(Math.max(.0001,this.r(x)*(e||0)),x))}
        const b=new THREE.LatheGeometry(L,48).rotateZ(-Math.PI/2),p=b.attributes.position,c=[];for(let i=0;i<p.count;i++){const n=fbm(p.getX(i)*9+3,p.getY(i)*26,p.getZ(i)*26),k=.72+.5*n;c.push(.6*k,.43*k,.27*k)}b.setAttribute('color',new THREE.Float32BufferAttribute(c,3));mesh(s.K,b,mat('#fff',{vertexColors:true,roughness:.62}));
        const z=mesh(s.K,new THREE.ConeGeometry(.02,.075,5).rotateZ(-Math.PI/2),mat('#eef6ff',{roughness:.12,transparent:true,opacity:.9,flatShading:true}),[.458,0,0]);z.scale.set(1,1,.6);
        /* the notches: short dark cuts across the bone */const N=this.R.flatMap(q=>q[0]).reduce((a,b)=>a+b),I=many(s.K,new THREE.TorusGeometry(1,.034,5,10,.95).rotateZ(-.475).rotateY(-Math.PI/2),mat('#1f120a',{roughness:1}),N),M=new THREE.Matrix4(),X=v3(1,0,0);let j=0;
        this.R.forEach(([A],k)=>{const gap=2.6,sum=A.reduce((a,b)=>a+b),st=.76/(sum+(A.length-1)*gap);let x=-.385;s.mid[k]=A.map(n=>{const m=x+(n-1)*st/2;for(let i=0;i<n;i++,x+=st){const r=this.r(x)*1.001;I.setMatrixAt(j++,M.compose(v3(x,0,0),new THREE.Quaternion().setFromAxisAngle(X,-k*T/3),v3(Math.min(.09,st*8),r,r)))}x+=gap*st;return m})})});return s},
    draw(o){o=fit(o,1,.97,.04);const S=get('ishango',()=>this.build()),each=5.2,k=Math.floor(o.t/each),v=o.t%each,a=k+ss(v,each-1.2,each),q=turned(o,.1*Math.sin(o.t*.25),.1);S.K.rotation.x=a*T/3;put(S.G,o.p,o.d,o.a,1,q.q);const[A,t,u]=this.R[k%3],f=Math.min(ss(v,0,.4),1-ss(v,each-1.3,each-1));
      if(f>.4)A.forEach((n,i)=>ink(o,n,q.at(S.mid[k%3][i],.115,.03),Math.max(14,px(o,o.p,.05)),PALE,f));if(v<each-1.1)under(o,t,PALE,u)}},

  /* ---------- 2,345 in blocks. 1 unit is 54 small cubes ---------- */
  blocks:{solo:1,bare:1,still:8,elev:.2,note:'Every small cube counts as one.',
    build(){const s={I:[]},u=1/54;s.G=parts(G=>{const add=(geo,m,x,y,z,t0,k)=>{const b=mesh(G,geo,m,[x*u,y*u,z*u],u*.985);s.I.push({b,y:y*u,t0,k})},th=block(10,10,10),hu=block(10,1,10),te=block(1,1,10),on=block(1,1,1),M=[CORAL,BLUE,MINT,GOLD].map(grid);
        for(let i=0;i<2;i++)add(th,M[0],-20.5+i*11.5,5,0,.5+i*.5,0);for(let i=0;i<3;i++)add(hu,M[1],3.5,.5+i*1.3,0,2.2+i*.4,1);for(let i=0;i<4;i++)add(te,M[2],12.2+i*1.7,.5,0,4+i*.3,2);for(let i=0;i<5;i++)add(on,M[3],22.5,.5,4.3-i*1.9,5.8+i*.22,3)});return s},
    draw(o){o=fit(o,1,.98,0);const S=get('blocks',()=>this.build()),all=14,t=o.t%all,q=turned(o,.12+.1*Math.sin(o.t*.25),.34);S.I.forEach(({b,y,t0})=>{const k=ss(t,t0,t0+.5);b.visible=k>0;b.position.y=y-.1+.22*(1-k)});put(S.G,o.p,o.d,o.a*ends(t,all),1,q.q);
      const L=[[-14.7,'2 thousands',12.5,1.5],[3.5,'3 hundreds',6.4,3.3],[14.8,'4 tens',3.6,5.2],[22.5,'5 ones',3.6,6.9]],K=['#ffb3a8','#a9d6ff','#a8efd6',PALE];L.forEach(([x,w,y,t0],i)=>{if(t>t0&&t<all-.5)say(o,w,q.at(x/54,y/54-.1,-.02),wide()?0:[0,-14,0,-14][i],K[i])});
      under(o,t<2.2?'2,000':t<4?'2,000 + 300':t<5.8?'2,000 + 300 + 40':t<7.4?'2,000 + 300 + 40 + 5':'2,345',PALE)}},

  /* ---------- an abacus: an empty column needs a sign of its own ---------- */
  nothing:{solo:1,bare:1,still:5.5,elev:.1,note:'',N:[[27,'Two tens and seven ones'],[270,'Nothing in the ones: 270'],[207,'Nothing in the tens: 207'],[2700,'Nothing in the tens or the ones: 2,700']],
    build(){const s={B:[]};s.G=parts(G=>{const w=mat('#8a5a34',{roughness:.55}),r=mat('#d8e2f0',{roughness:.25,metalness:.2}),X=[-.27,-.09,.09,.27];for(const x of[-.385,.385])box(G,.035,.72,.09,w,[x,.1,0]);for(const y of[-.25,.45])box(G,.8,.035,.09,w,[0,y,0]);
        const bead=new THREE.TorusGeometry(.036,.0225,14,30).rotateX(Math.PI/2);X.forEach((x,c)=>{mesh(G,CYL,r,[x,.1,0],[.007,.7,.007]);s.B.push([...Array(9)].map((_,i)=>mesh(G,bead,mat([CORAL,BLUE,MINT,GOLD][c],{roughness:.3}),[x,0,0])))});s.X=X});return s},
    draw(o){o=fit(o,.92,.86,.045);const S=get('nothing',()=>this.build()),each=4.2,k=Math.floor(o.t/each)%4,p=(k+3)%4,v=o.t%each,dig=n=>String(n).padStart(4,'0').split('').map(Number),A=dig(this.N[p][0]),B=dig(this.N[k][0]),q=turned(o,.22*Math.sin(o.t*.3),.04),h=.045;
      S.B.forEach((L,c)=>L.forEach((b,i)=>{const d=(n)=>i<n?1:0,f=d(A[c])+(d(B[c])-d(A[c]))*ss(v,.1+i*.05,.6+i*.05);b.position.y=(-.208+i*h)+(1-f)*(.65-.045*9+.015)}));put(S.G,o.p,o.d,o.a,1,q.q);
      const z=Math.max(18,px(o,o.p,.09)),show=String(this.N[k][0]).length;if(v>.5)B.forEach((n,c)=>{if(c>=4-show)ink(o,n,q.at(S.X[c],-.325,0),z,n?'#fff':GOLD,ss(v,.5,.9))});if(v>.5)under(o,this.N[k][1],PALE)}},

  /* ---------- the journey of the digits. Drawn on the globe ---------- */
  numerals:{still:9,note:'A simplified path. The digits also travelled other ways, and people went on using older numbers beside them for centuries.',
    P:[[26.22,78.18,'India','१ २ ३','By the 600s'],[33.31,44.36,'Baghdad','\u202d١ ٢ ٣','About 825'],[36.75,5.06,'Béjaïa','1 2 3','Late 1100s'],[43.72,10.4,'Pisa','1 2 3','1202']],
    draw(o){const E=BY.earth,s=1/10**L,B=o.relB(E.b),up=(la,lo)=>onBall(la,lo).applyQuaternion(E.q),at=(n,h=0)=>B.clone().addScaledVector(n,E.size/2*s*(1.001+h)),t=o.t%15,n=this.P.map(p=>up(p[0],p[1]));
      for(let i=0;i<3;i++){const f=ss(t,1+i*2.6,3.2+i*2.6);if(f<=0)continue;const Q=new THREE.Quaternion().setFromUnitVectors(n[i],n[i+1]),I=new THREE.Quaternion(),w=n[i].angleTo(n[i+1]),L0=[];for(let j=0;j<=40*f;j++){const k=j/40;L0.push(at(n[i].clone().applyQuaternion(I.clone().slerp(Q,k)),w*.22*4*k*(1-k)*.5))}trace(o.scr,L0,GOLD,2.6,o.a*.95);if(f<1&&L0.length){const z=o.scr(L0.at(-1));if(z.ok){g.save();g.globalAlpha=o.a;g.fillStyle='#fff';g.beginPath();g.arc(z.x,z.y,4,0,T);g.fill();g.restore()}}}
      this.P.forEach(([, ,w,d,y],i)=>{const a=i?ss(t,2.8+(i-1)*2.6,3.4+(i-1)*2.6):1;if(a<.05)return;const p=at(n[i]),z=o.scr(p);if(!z.ok)return;g.save();g.globalAlpha=o.a*a;g.fillStyle=GOLD;g.strokeStyle='#04070d';g.lineWidth=2;g.beginPath();g.arc(z.x,z.y,5,0,T);g.fill();g.stroke();g.font=`700 ${wide()?25:19}px ${FONT},"Noto Sans Devanagari","Noto Sans Arabic"`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#04070dd0';const v=z.y+(i===2?33:-21);g.strokeText(d,z.x,v);g.fillStyle='#fff';g.fillText(d,z.x,v);g.restore();if(a>.9)say(o,`${w}, ${y.replace('By the','by the').replace('About','about').replace('Late','late')}`,p,i===2?53:19,PALE)})}},

  /* ---------- counting rods: red for what you have, black for what you owe ---------- */
  redblack:{solo:1,bare:1,wide:.4,still:6.6,elev:.3,note:'Red and black mean the opposite of what they do in a modern bank account. The board and the layout are simplified.',S:[[5,3],[3,5],[4,4]],
    build(){const s={};s.G=parts(G=>{box(G,.94,.035,.62,mat('#d8bd8a',{roughness:.75}),[0,-.05,0]);box(G,.98,.05,.66,mat('#6b4a2e',{roughness:.7}),[0,-.075,0]);const r=mat('#e0332b',{roughness:.35}),k=mat('#171b24',{roughness:.3}),b=new THREE.BoxGeometry(.034,.03,.22);s.R=[...Array(5)].map(()=>mesh(G,b,r));s.K=[...Array(5)].map(()=>mesh(G,b,k))});return s},
    draw(o){o=fit(o,.98,.98,.03);const S=get('redblack',()=>this.build()),all=8.4,k=Math.floor(o.t/all)%3,t=o.t%all,[a,b]=this.S[k],m=Math.min(a,b),d=a-b,q=turned(o,.14*Math.sin(o.t*.25),.5),X=i=>-.24+i*.12,go=i=>ss(t,2.6+i*.4,3.5+i*.4),out=i=>1-ss(t,3.5+i*.4,3.9+i*.4),ga=ss(t,5.2,6);
      S.R.forEach((r,i)=>{const on=i<a,z=i<m?out(i):1,x=X(i)+(i>=m?ga*(X(2)+(i-m-(a-m-1)/2)*.12-X(i)):0);r.visible=on&&z>.02&&t>.3+i*.08;r.position.set(x,-.018,-.13+(i>=m?ga*.13:0));r.scale.setScalar(z)});
      S.K.forEach((r,i)=>{const on=i<b,z=i<m?out(i):1,x=X(i)+(i>=m?ga*(X(2)+(i-m-(b-m-1)/2)*.12-X(i)):0);r.visible=on&&z>.02&&t>1.1+i*.08;r.position.set(x+(i<m?go(i)*.03:0),-.018,.13-(i<m?go(i)*.26:ga*.13));r.scale.setScalar(z)});
      put(S.G,o.p,o.d,o.a*ends(t,all),1,q.q);if(t>.4&&t<all-.5){if(t<5){say(o,`Have ${a}`,q.at(-.39,0,-.13),0,'#ff9d92');if(t>1.2)say(o,`Owe ${b}`,q.at(-.39,0,.13),0,'#fff')}under(o,t<2.6?`${a} red and ${b} black`:t<5.6?'Each black rod cancels a red one':`${a} − ${b} = ${d<0?'−'+-d:d}`,PALE)}}},

  /* ---------- a circle on every fraction, and the root of 2 between them all. Zooming in for ever ---------- */
  ford:{solo:1,bare:1,still:6,elev:.06,ALL:26,A:Math.SQRT2,note:'Each circle stands on the line at one fraction. The bigger the number at the bottom of the fraction, the smaller the circle. Neighbouring circles touch but never overlap.',
    build(){const s={n:700};s.G=parts(G=>{const m=new THREE.ShaderMaterial({uniforms:{a:{value:1}},transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,vertexShader:`varying vec2 q;varying vec3 c;void main(){q=position.xy;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float a;varying vec2 q;varying vec3 c;void main(){float r=length(q),w=fwidth(r)+1e-5,i=1.-smoothstep(1.-w,1.,r),e=smoothstep(1.-3.4*w,1.-2.2*w,r)*i;gl_FragColor=vec4(c*(.75+.45*e),a*i*max(e,.24+.2*q.y));if(i<.01)discard;}`});s.M=many(G,new THREE.PlaneGeometry(2,2),m,s.n);s.M.setColorAt(0,C.set('#fff'))});return s},
    draw(o){o=fit(o,1,.98,.04);const S=get('ford',()=>this.build()),t=o.t%this.ALL,Z=.8*Math.exp(Math.max(0,t-1.5)/(this.ALL-1.5)*Math.log((1+Math.SQRT2)**8)),y0=-.36,half=.62/Z,F=[],Q=Math.sqrt(Z/(2*.0022)),q=turned(o,.16*Math.sin(o.t*.2),0),gcd=(a,b)=>b?gcd(b,a%b):a;
      for(let b=1;b<=Q;b++)for(let p=Math.ceil((this.A-half)*b);p<=(this.A+half)*b;p++){if(gcd(p,b)>1)continue;F.push([(p/b-this.A)*Z,Z/(2*b*b),p,b])}/* big circles whose foot is outside still reach into view */
      for(let b=1;b<=12;b++)for(const p of[Math.floor(this.A*b),Math.ceil(this.A*b)]){const x=(p/b-this.A)*Z,r=Z/(2*b*b);if(gcd(p,b)===1&&Math.abs(x)>.62&&Math.abs(x)-r<.6)F.push([x,r,p,b])}
      F.sort((a,b)=>b[1]-a[1]);let n=0;for(const[x,r,,b]of F){if(n>=S.n)break;const f=1-ss(r,.42,1.1);if(f<.01)continue;set(S.M,n,x,y0+r,0,r);S.M.setColorAt(n++,C.setHSL((.56+Math.log(b)*.137)%1,.8,.62).multiplyScalar(f))}S.M.count=n;S.M.instanceMatrix.needsUpdate=S.M.instanceColor.needsUpdate=true;
      const a=ends(t,this.ALL);put(S.G,o.p,o.d,o.a*a,1,q.q);trace(o.scr,[q.at(-.6,y0,0),q.at(.6,y0,0)],'#dfe9ff',1.6,o.a*a*.8);trace(o.scr,[q.at(0,y0-.03,0),q.at(0,.38,0)],GOLD,2.4,o.a*a);say(o,'√2',q.at(0,.38,0),-13,GOLD);
      F.filter(f=>f[1]>.03&&f[1]<.36&&Math.abs(f[0])<.48).slice(0,wide()?9:6).forEach(([x,r,p,b])=>ink(o,`${p}/${b}`,q.at(x,y0+r,0),Math.min(26,px(o,o.p,r*(b>99?.5:.62))),'#fff',a));under(o,Z<3?'Every fraction has its circle':`${big(+(Z/.8).toPrecision(2))} times closer: still no circle on √2`,PALE)}},

  /* ---------- the sieve of Eratosthenes, on the numbers to 100 ---------- */
  sieve:{solo:1,bare:1,still:16,elev:.5,ALL:20,note:'1 goes first, because by the usual rule it isn’t a prime.',K:[[2,1.8,CORAL],[3,5,MINT],[5,8,BLUE],[7,10.6,'#c79bff']],
    draw(o){o=fit(o,.93,.9,.075);const S=get('sieve',()=>{const s={};s.G=parts(G=>{s.B=many(G,new THREE.BoxGeometry(1.7,.6,1.7),mat('#fff',{roughness:.45}),100)});return s}),t=o.t%this.ALL,q=turned(o,.1*Math.sin(o.t*.2),.62),P=[],end=ss(t,13.2,14.2),z=.084;
      for(let n=1;n<=100;n++){const x=((n-1)%10-4.5)*z,y=(Math.floor((n-1)/10)-4.5)*z*.98,k=this.K.find(([p])=>n>p&&n%p===0),t0=n===1?.8:k?k[1]+.3+n*.017:1e9,f=ss(t,t0,t0+.3),dn=ss(t,t0+.35,t0+1.1),now=this.K.find(([p,s])=>p===n&&t>s&&t<s+2.7),on=!k&&n>1?Math.max(end,now?1:0):0;
        set(S.B,n-1,x,on*.02-dn*.22,y,.044*(1-dn)+1e-4);S.B.setColorAt(n-1,on>0?C.set(DIM).lerp(HOT,on):C.set(DIM).lerp(C2.set(k?k[2]:'#8b96a8'),f));if(dn<.6)P.push([n,q.at(x,.016+on*.02-dn*.22,y),1-dn/.6,on>.5])}
      S.B.instanceMatrix.needsUpdate=S.B.instanceColor.needsUpdate=true;const a=ends(t,this.ALL);put(S.G,o.p,o.d,o.a*a,1,q.q);const f=Math.max(9,px(o,o.p,.036));for(const[n,p,k,hot]of P)ink(o,n,p,f,hot?'#1a1405':'#fff',k*a);
      const k=this.K.filter(([,s])=>t>s).at(-1);under(o,t<1.7?'Start with the numbers to 100':t<13.2?`Take away every ${k[0]}${k[0]===2?'nd':k[0]===3?'rd':'th'} number after ${k[0]}`:'The 25 that are left are prime',PALE)}},

  /* ---------- multiplying by i is a quarter turn, and turning steadily makes a wave ---------- */
  quarter:{solo:1,bare:1,still:15,elev:.1,ALL:24,note:'The dashed blue line is the shadow of the gold one on the floor below.',
    draw(o){o=fit(o,.98,.97,.05);const S=get('quarter',()=>{const s={};s.G=parts(G=>{const m=lit(GOLD);s.A=new THREE.Group();mesh(s.A,CYL,m,[.105,0,0],[.0065,.21,.0065]).rotation.z=Math.PI/2;mesh(s.A,new THREE.ConeGeometry(.019,.05,20).rotateZ(-Math.PI/2),m,[.235,0,0]);G.add(s.A);ball(G,[0,0,0],.014,lit('#fff'),SPS);mesh(G,new THREE.CircleGeometry(.26,72),mat('#5fb4ff',{transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide}));mesh(G,new THREE.TorusGeometry(.26,.0022,8,120),lit('#9cc9ff'))});return s}),
      R=.26,t=o.t%this.ALL,A0=10,n=Math.min(4,Math.floor(Math.max(0,t-1)/2.2)),v=t-1-n*2.2,step=n>=4?4:t<1?0:n+ss(v,0,1),w=1.5,run=Math.max(0,t-A0),spin=run<1?run*run/2:run-.5,a=step*Math.PI/2+spin*w,y=ss(t,A0-.6,A0+2),q=turned(o,-.95*y+.07*Math.sin(o.t*.3)*(1-y),.1*y),e=ends(t,this.ALL),F=-.36,at=q.at;
      S.A.rotation.z=a;const sh=.24*y;put(S.G,q.at(0,0,sh),o.d,o.a*e,1,q.q);const X=[[R,0,'1'],[0,R,'i'],[-R,0,'−1'],[0,-R,'−i']];trace(o.scr,[at(-R-.05,0,sh),at(R+.05,0,sh)],'#dfe9ff',1.2,o.a*e*.6);trace(o.scr,[at(0,-R-.05,sh),at(0,R+.05,sh)],'#dfe9ff',1.2,o.a*e*.6);X.forEach(([x,yy,l])=>ink(o,l,at(x*1.25,yy*1.22,sh),Math.max(15,px(o,o.p,.05)),'#fff',e));
      if(run>0){const H=[],D=[];for(let k=0;k<=260;k++){const u=k/260*Math.min(run,8.5),r=run-u,b=2*Math.PI+(r<1?r*r/2:r-.5)*w,z=sh-u*.088;H.push(at(Math.cos(b)*R,Math.sin(b)*R,z));D.push(at(Math.cos(b)*R,F,z))}trace(o.scr,D,BLUE,2.2,o.a*e*.9,[5,5]);trace(o.scr,H,GOLD,3,o.a*e);trace(o.scr,[H[0],D[0]],'#9cc9ff',1,o.a*e*.6,[2,4])}
      under(o,t<1?'Start at 1':n<4?['1 × i = i','i × i = −1','−1 × i = −i','−i × i = 1'][n]:t<A0+1.5?'Four quarter turns, back to 1':'Keep turning, and the shadow is a wave',PALE)}},

  /* ---------- a million, a billion and a trillion cubes of 1 cm. Lengths in metres, seen from further and further away ---------- */
  million:{solo:1,bare:1,still:6.4,elev:.16,note:'Each block is made of cubes 1 cm wide, and everything is to scale. An apple, a person, a house of three storeys and a tower of thirty stand beside them.',
    E:[.1,1,10,100],N:['One thousand','One million','One billion','One trillion'],D:['1,000 seconds: about 17 minutes','A million seconds: about 12 days','A billion seconds: about 32 years','A trillion seconds: about 32,000 years'],
    build(){const s={};const win=(c,l)=>pic(128,128,x=>{x.fillStyle=c;x.fillRect(0,0,128,128);x.fillStyle=l;x.fillRect(34,30,60,64)}),wall=(w,h,d,c,l)=>{const b=block(w,h,d),t=win(c,l);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return[b,mat('#fff',{map:t,roughness:.7})]};
      s.G=parts(G=>{s.F=mesh(G,new THREE.CircleGeometry(.62,80).rotateX(-Math.PI/2),mat('#1d2c49',{roughness:1}),[0,-.27,0]);s.K=[GOLD,CORAL,BLUE,MINT].map(c=>{const k=new THREE.Group();mesh(k,block(10,10,10),grid(c),[5,5,-5]);G.add(k);return k});
        const add=(from,f)=>{const k=new THREE.Group();f(k);k.from=from;G.add(k);return k};s.R=[add(0,k=>{const a=new THREE.Group();D.apple(a);a.position.set(-.055,.04,-.03);a.scale.setScalar(.09);k.add(a)}),add(1,k=>{const a=new THREE.Group();D.person(a);a.position.set(-.5,.85,-.4);a.scale.setScalar(1.7);k.add(a)}),
          add(2,k=>{const[b,m]=wall(4,3,4,'#e6d3b8','#33475f');mesh(k,b,m,[-6.5,4,-5],[1.6,2.66,1.6]);const r=mesh(k,new THREE.ConeGeometry(1,1,4,1).rotateY(Math.PI/4),mat('#a8452f',{roughness:.8}),[-6.5,9,-5],[5,2,5])}),add(3,k=>{const[b,m]=wall(8,30,8,'#8fa3bd','#ffe3a0');mesh(k,b,m,[-34,50,-40],[3.3,100/30,3.3])})]});return s},
    draw(o){o=fit(o,1,1,.06);const S=get('million',()=>this.build()),hold=4,go=1.4,all=4*(hold+go),t=o.t%all,i=Math.floor(t/(hold+go)),v=t-i*(hold+go),f=i<3?ss(v,hold,hold+go):0,lg=i+f,w=.1*10**lg*2.35,k=1/w,q=turned(o,.34+.12*Math.sin(o.t*.2),.12),cx=.1*10**lg*.25;
      S.K.forEach((b,j)=>{const e=this.E[j],s=j<=i?1:j===i+1?ss(f,.35,1):0;b.visible=s>.01;b.position.set((e*.12-cx)*k,-.27,.16);b.scale.setScalar(e/10*k*s)});S.R.forEach((r,j)=>{const s=r.from<=i?1:r.from===i+1?ss(f,.35,1):0;r.visible=s>.01&&(j>0||lg<1.6);r.position.set(-cx*k,-.27,.16);r.scale.setScalar(k*Math.max(.001,s))});
      put(S.G,o.p,o.d,o.a*ends(t,all),1,q.q);const j=f>.5?i+1:i;under(o,this.N[j],PALE,this.D[j]);if(f<.05){const e=this.E[i];say(o,['10 cm','1 m','10 m','100 m'][i],q.at((e*1.12-cx)*k+.03,-.27+e*k/2,.16),0,'#fff')}}},

  /* ---------- the first digits of 1, 2, 4, 8, 16 and so on, doubled 999 times ---------- */
  firstdigit:{solo:1,bare:1,still:6,elev:.12,N:[301, 176, 125, 97, 79, 69, 56, 52, 45],note:'The first 1,000 numbers you get by starting from 1 and doubling. The white lines are what Benford’s law predicts.',
    draw(o){o=fit(o,1,.97,.05);const S=get('firstdigit',()=>{const s={};s.G=parts(G=>{const m=mat('#4f8fe0',{roughness:.4}),h=mat(GOLD,{roughness:.4}),b=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),l=lit('#fff');s.B=this.N.map((_,i)=>mesh(G,b,i?m:h,[(i-4)*.103,-.34,0]));s.L=this.N.map((_,i)=>box(G,.094,.004,.084,l,[(i-4)*.103,-.34+Math.log10(1+1/(i+1))*2.2,0]));box(G,.98,.012,.16,mat('#22365a',{roughness:.8}),[0,-.347,0])});return s}),
      sum=1000,t=o.t%14,q=turned(o,.24+.12*Math.sin(o.t*.25),.08),a=ends(t,14),gr=ss(t,.4,4.4),m=Math.max(1,Math.round(1000*gr)),K=Array(9).fill(0);for(let k=0;k<m;k++)K[Math.floor(10**(k*Math.log10(2)%1)+1e-9)-1]++;S.B.forEach((b,i)=>b.scale.set(.074,Math.max(.001,K[i]/sum*2.2),.074));S.L.forEach(l=>l.visible=t>4.8);put(S.G,o.p,o.d,o.a*a,1,q.q);const z=Math.max(13,px(o,o.p,.045));
      K.forEach((n,i)=>{const x=(i-4)*.103,h=n/sum*2.2;ink(o,i+1,q.at(x,-.385,.05),z,i?'#fff':GOLD,a);ink(o,n,q.at(x,-.34+Math.max(h,t>4.8?Math.log10(1+1/(i+1))*2.2:0)+.034,0),z*.78,i?'#cfe0ff':PALE,a)});under(o,t<4.6?`1, 2, 4, 8, 16… doubled ${big(m-1)} times`:'301 of the 1,000 begin with a 1',PALE)}},

  /* ---------- a hotel with no last room ---------- */
  hotel:{solo:1,bare:1,still:5.6,elev:.08,ALL:21,note:'The rooms are drawn smaller and smaller so that all of them fit. Only the first 40 are really there.',
    build(){const s={};s.G=parts(G=>{const n=HOTEL.n,w=many(G,new THREE.BoxGeometry(.162,.36,.05),mat('#3a5688',{roughness:.7}),n),d=many(G,new THREE.BoxGeometry(.09,.22,.01),mat('#f0c987',{roughness:.6,emissive:'#7a4d10',emissiveIntensity:.5}),n),pawn=new THREE.LatheGeometry([[0,0],[.03,0],[.03,.008],[.021,.022],[.013,.062],[.02,.07],[.012,.074],[.02,.088],[.0225,.1],[.02,.112],[.011,.121],[0,.1235]].map(q=>new THREE.Vector2(...q)),24);
        for(let i=0;i<n;i++){const u=i+1.5,k=HOTEL.s(i+1),x=(HOTEL.x(i+1)+HOTEL.x(i+2))/2,m=new THREE.Matrix4();w.setMatrixAt(i,m.compose(v3(x,.18*k,-.03*k),new THREE.Quaternion(),v3(k,k,k)));w.setColorAt(i,C.set(i%2?'#ffffff':'#cfd9ee'));d.setMatrixAt(i,m.compose(v3(x,.11*k,-.002*k),new THREE.Quaternion(),v3(k,k,k)))}
        s.P=many(G,pawn,mat('#fff',{roughness:.35}),n*2)});return s},
    draw(o){o=fit(o,1,.98,-.02);const S=get('hotel',()=>this.build()),n=HOTEL.n,t=o.t%this.ALL,two=t>=9.5,v=two?t-9.5:t,q=turned(o,.3+.05*Math.sin(o.t*.25),.06),x=u=>HOTEL.x(u)+.085*HOTEL.s(u),M=new THREE.Matrix4(),I=new THREE.Quaternion(),mv=two?ss(v,3,6):ss(v,3,5.2);
      const stand=(i,X,Z,k,c)=>{S.P.setMatrixAt(i,M.compose(v3(X,0,Z),I,v3(k,k,k)));S.P.setColorAt(i,C.set(c))};
      for(let i=1;i<=n;i++){const u=two?i+(i*2-i)*mv:i+mv,k=HOTEL.s(u);stand(i-1,x(u),.045*k+.05*k*Math.sin(Math.PI*mv),k,'#8fc3ff')}
      for(let i=1;i<=n;i++){const u=two?i*2-1:1,k=HOTEL.s(u);if(two){const f=ss(v,5.6+i*.05,7+i*.05),a=ss(v,.8,1.6);stand(n+i-1,x(u),.045*k+(1-f)*.3*k+.02,Math.max(1e-4,k*a),GOLD)}else if(i===1){const f=ss(v,5,6.4),a=ss(v,1.2,1.7);stand(n,x(1)-(1-f)*.02,.045+(1-f)*.24,Math.max(1e-4,a),GOLD)}else stand(n+i-1,0,0,1e-4,GOLD)}
      S.P.instanceMatrix.needsUpdate=S.P.instanceColor.needsUpdate=true;const a=two?ends(v,this.ALL-9.5):ends(v,9.5);put(S.G,q.at(0,-.1,0),o.d,o.a*a,1,q.q);for(let i=1;i<=(wide()?9:6);i++){const k=HOTEL.s(i);ink(o,i,q.at(x(i),-.1+.29*k,.002),px(o,o.p,.045*k),'#fff',a)}
      under(o,two?v<3?'Now endlessly many guests arrive':v<6?'Everyone goes to double their room number':'Every odd room is free, for all of them':v<1.2?'Every room is taken':v<3?'One more guest arrives':v<5.4?'Everyone moves up one room':'Room 1 is free',PALE)}}};
})());
