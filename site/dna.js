/* The 3D scenes on the page about DNA. Each works like the ones in ideas.js: built 1 unit across with y up, and set down at the size its section asks for.
   The molecules are real, measured ones: data/dna/ holds them, made by tools/data/dna/make.py. dna.json has
     polymerase, scissors   nm: how wide the molecule is, which is 1 unit in its own file. s: its strands, each from unit number `from`, as [backbone x, y, z, tip of the base x, y, z], or null where it wasn't seen
     helicase, copier, pore nm, as above
     pairs                  atoms [x, y, z in nm, element, strand, 1 for the base], bonds and hydrogen bonds, by atom number
     bands                  chromosomes: [name, length, middle, [[end of a band, how dark it stains], ...]], in millions of letters
     relatives              for the page about evolution: [name, cytochrome c, units that differ from ours] */
const DNA={d:null,on:0,
  /* on a phone the drawing area is wide and low, so a flat scene can be drawn m times bigger there. y moves it up */
  k:m=>W-LX>520?1:m,fit(o,m,y=0){const k=this.k(m);return{...o,d:o.d*k,p:o.at(0,y,0),at:(a,b,c)=>o.at(a*k,b*k+y,c*k)}},
  /* one colour for each letter, wherever it appears */
  C:{A:'#ffd23a',T:'#ff6f92',G:'#58ccff',C:'#7df39a',U:'#ff9d5c'},PAIR:{A:'T',T:'A',G:'C',C:'G'},
  need(){if(!this.on){this.on=1;fetch('data/dna/dna.json').then(r=>r.ok?r.json():Promise.reject()).then(d=>{this.d=d;dirty=true}).catch(()=>setTimeout(()=>{this.on=0;dirty=true},8000))}return this.d},
  /* a made-up run of letters that is always the same */
  letter:i=>'ATGC'[Math.floor(HN(i*.731+3,1.7,4.1)*4)&3],
  /* draws strands: each unit is a piece of backbone and a rung in the colour of its letter. set(lists) takes lists of [backbone x, y, z, tip x, y, z, letter]; null breaks the line */
  strands(G,n,c,r,rung=r*.8){const m=mat(c,{roughness:.4}),b=IDEA.many(G,new THREE.CylinderGeometry(1,1,1,9,1,true),m,n),j=IDEA.many(G,SPS,m,n),k=IDEA.many(G,new THREE.CylinderGeometry(1,1,1,7,1),mat('#fff',{roughness:.45}),n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),A=v3(),B=v3(),D=v3(),S=v3(),col=new THREE.Color(),C=Object.fromEntries(Object.entries(this.C).map(([l,x])=>[l,new THREE.Color(x)]));
    const bar=(q,i,a,e,w)=>{D.copy(e).sub(a);const l=D.length()||1e-6;Q.setFromUnitVectors(UP,D.multiplyScalar(1/l));q.setMatrixAt(i,M.compose(D.multiplyScalar(l/2).add(a),Q,S.set(w,l,w)))};
    return{set(...L){let x=0,y=0,z=0;for(const P of L){let last=null;for(const u of P){if(!u){last=null;continue}A.set(u[0],u[1],u[2]);if(y<n)IDEA.set(j,y++,u[0],u[1],u[2],r);if(last&&x<n){B.set(last[0],last[1],last[2]);bar(b,x++,B,A,r)}if(u[6]&&z<n){B.set(u[3],u[4],u[5]);bar(k,z,A,B,rung);k.setColorAt(z++,C[u[6]]||col.set(u[6]))}last=u}}
      b.count=x;j.count=y;k.count=z;for(const q of[b,j,k])q.instanceMatrix.needsUpdate=true;if(k.instanceColor)k.instanceColor.needsUpdate=true}}},
  /* the two backbones of a double helix, s nm along a line at p in direction u (n is any direction square to it). R is the radius; one full turn is 10.5 letters or 3.57 nm */
  helix(p,u,n,a,R=1){const w=u.clone().cross(n),f=x=>{const c=Math.cos(x)*R,s=Math.sin(x)*R;return[p.x+n.x*c+w.x*s,p.y+n.y*c+w.y*s,p.z+n.z*c+w.z*s]};return[f(a),f(a+2.4)]}};
Object.assign(IDEAS,(()=>{
  const{parts,many,set,trace}=IDEA,own={},get=(k,f)=>own[k]||(own[k]=f()),GOLD='#ffd84a',OLD='#e6ebf5',NEW='#ff9440',X1=v3(1,0,0);
  const say=(o,t,p,dy=0,c='#fff',pr=9e5)=>{if(o.a>.9)o.lab(t,p,dy,pr,0,c)};
  const turned=(o,y,x=0)=>o.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,0))),from=(o,q)=>(x,y,z)=>v3(x,y,z).multiplyScalar(o.d).applyQuaternion(q).add(o.p);
  /* a protein, see-through so that the DNA inside shows. k is its size in the scene */
  const shell=(o,f,p,k,q,a=1,g=1)=>{const P=BODY.need('dna/'+f);if(!P.G||a<.02)return;P.U.g.value=g;P.m.depthWrite=!g;put(P.G,p,k,o.a*a,0,q)};
  /* where unit x of a strand is: x can be between two of them */
  const slot=(S,x)=>{const i=Math.floor(x)-S.from,u=x-Math.floor(x),a=S.p[i],b=S.p[i+1];if(!a||!b)return u<1e-6&&a?a.slice():null;return a.map((v,k)=>v+(b[k]-v)*u)};
  /* fill in the units that couldn't be seen, as a smooth loop pushed out by `out` */
  const mend=(S,out)=>{for(let i=1;i<S.p.length;i++){if(S.p[i]||!S.p[i-1])continue;let j=i;while(j<S.p.length&&!S.p[j])j++;if(j>=S.p.length)break;const a=S.p[i-1],b=S.p[j];for(let k=i;k<j;k++){const t=(k-i+1)/(j-i+1),h=Math.sin(t*Math.PI);S.p[k]=a.map((v,m)=>v+(b[m]-v)*t+h*out[m%3]+(m>2?h*out[m%3]*.25:0))}i=j}return S};
  /* tiles with a letter on them */
  const tile=l=>pic(128,128,(x,w)=>{x.fillStyle=DNA.C[l];x.fillRect(0,0,w,w);x.fillStyle='#0a1226';x.font='700 92px Archivo,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(l,w/2,w*.55)});
  const tiles=()=>Object.fromEntries('ATGCU'.split('').map(l=>[l,mat('#fff',{map:tile(l),roughness:.5})]));
  /* HBB, the gene for half of the protein that makes blood red: its first 30 words, and what each one stands for */
  const HBB='AUG GUG CAU CUG ACU CCU GAG GAG AAG UCU GCC GUU ACU GCC CUG UGG GGC AAG GUG AAC GUG GAU GAA GUU GGU GGU GAG GCC CUG GGC'.split(' '),
    ACID='Methionine Valine Histidine Leucine Threonine Proline Glutamate Glutamate Lysine Serine Alanine Valine Threonine Alanine Leucine Tryptophan Glycine Lysine Valine Asparagine Valine Aspartate Glutamate Valine Glycine Glycine Glutamate Alanine Leucine Glycine'.split(' ');
  const tint=n=>`hsl(${[...n].reduce((s,c)=>s*7+c.charCodeAt(0),3)*47%360},68%,64%)`;

  return{
  /* ---------- an A-T pair and a G-C pair, atom by atom ---------- */
  letters:{solo:1,get wide(){return 4.1e-9/DNA.k(1.55)},still:2,note:'Measured positions of real atoms (Protein Data Bank 1BNA), with the hydrogen left out. The dashes are the weak bonds that hold each pair together. The colours are not real.',
    draw(o){const d=DNA.need();if(!d)return;o=DNA.fit(o,1.55);const k=1/4.1,S=get('letters',()=>['AT','GC'].map(n=>{const P=d.pairs[n];return parts(G=>{const w=mat(OLD,{roughness:.4}),m=[...n].map(l=>mat(DNA.C[l],{roughness:.35})),of=a=>a[5]?m[a[4]]:w;for(const a of P.a)ball(G,a.slice(0,3),a[3]==='P'?.11:a[5]?.078:.056,of(a),SPS);for(const[i,j]of P.b){const A=P.a[i],B=P.a[j],c=A.slice(0,3).map((v,q)=>(v+B[q])/2);rod(G,A.slice(0,3),c,.03,of(A));rod(G,c,B.slice(0,3),.03,of(B))}})}));
      ['AT','GC'].forEach((n,i)=>{const q=turned(o,.34*Math.sin(o.t*.5+i*.7),.12*Math.sin(o.t*.37)),x=(i?1:-1)*.255,at=(a,z=0)=>v3(a[0],a[1],a[2]+z).multiplyScalar(o.d*k).applyQuaternion(q).add(o.at(x,0,0)),P=d.pairs[n];put(S[i],o.at(x,0,0),o.d*k,o.a,!i,q);
        for(const[a,b]of P.h)trace(o.scr,[at(P.a[a]),at(P.a[b])],'#fff',2.6,o.a*.95,[1,6]);
        const mid=(s,w)=>{const A=P.a.filter(a=>a[4]===s&&a[5]===w),c=[0,1,2].map(j=>A.reduce((t,a)=>t+a[j],0)/A.length);return at(c,.1)};[...n].forEach((l,s)=>say(o,l,mid(s,1),0,'#fff',2e6));say(o,n==='AT'?'Two weak bonds':'Three weak bonds',o.at(x,.17,0),0,'#cfe0ff')})}},

  /* ---------- a chromosome coming undone ---------- */
  packing:{solo:1,bare:1,still:6,note:'Not to scale, and simplified. The loops are based on how DNA folds when a cell is about to divide. The spools are drawn far too big beside the chromosome, so that they can be seen.',
    build(){const o={};o.G=parts(G=>{const n=300,m=13,L=many(G,new THREE.CylinderGeometry(1,1,1,5,1,true),mat('#fff',{roughness:.6}),n*m*2),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),a=v3(),b=v3(),c=new THREE.Color(),c1=new THREE.Color('#8f7bf0'),c2=new THREE.Color('#5ab4f0');let i=0;
          for(const s of[-1,1])for(let k=0;k<n;k++){const u=k/(n-1),y=-.42+.78*u,w=Math.abs(y-.09),x=s*(.052+.052*ss(w,.02,.3)),R=(.034+.058*ss(w,.0,.09))*(1-.45*ss(Math.abs(u-.5),.46,.5))*(.8+.4*rnd()),f=k*.62+s,h=gau()*.02;
            for(let j=0;j<=m;j++){const t=j/m,r=Math.sin(t*Math.PI)**.7*R,g=f+(t-.5)*1.5;b.set(x+Math.cos(g)*r,y+h*Math.sin(t*Math.PI)+(t-.5)*.012,Math.sin(g)*r);if(j){const d=b.clone().sub(a),l=d.length();Q.setFromUnitVectors(UP,d.multiplyScalar(1/l));L.setMatrixAt(i,M.compose(d.multiplyScalar(l/2).add(a),Q,v3(.0042,l*1.05,.0042)));L.setColorAt(i++,c.copy(c1).lerp(c2,.5+.5*Math.sin(u*26+s)).multiplyScalar(.75+.45*rnd()))}a.copy(b)}}
          L.count=i;
          o.path=new THREE.CatmullRomCurve3([[.1,.33,0],[.15,.42,.03],[.24,.43,.08],[.31,.33,.12],[.25,.22,.16],[.29,.1,.2],[.4,.06,.22],[.43,-.06,.24],[.33,-.17,.26],[.3,-.3,.28],[.4,-.45,.3]].map(q=>v3(...q)));
          const his=mat('#e07fb0',{roughness:.5}),dn=mat(GOLD,{roughness:.4});o.spools=[];const N=13;for(let k=0;k<N;k++){const u=.02+.6*(k/(N-1))**1.25,r=.0055+.031*u/.62,g=new THREE.Group();mesh(g,CYL,his,null,[r*.78,r*1.1,r*.78]);const P=[];for(let j=0;j<=40;j++){const t=j/40*1.7*T;P.push([Math.cos(t)*r,(j/40-.5)*r*1.15,Math.sin(t)*r])}tube(g,P,r*.17,dn,80);g.position.copy(o.path.getPointAt(u));g.quaternion.setFromEuler(new THREE.Euler(k*1.3,k*.9,k*.5));G.add(g);o.spools.push(g);o.end=u}
          for(let k=0;k<N-1;k++){const a=.02+.6*(k/(N-1))**1.25,b=.02+.6*((k+1)/(N-1))**1.25,r=(.0055+.031*a/.62)*.17,P=[];for(let j=0;j<=6;j++){const q=o.path.getPointAt(a+(b-a)*j/6);P.push([q.x,q.y,q.z])}tube(G,P,r,dn,14)}
          o.S=DNA.strands(G,260,OLD,.0042,.003)});return o},
    draw(o){const S=get('packing',()=>this.build()),A=[],B=[],n=92;let u0=v3(0,0,1);for(let i=0;i<n;i++){const u=.63+.37*i/(n-1),p=S.path.getPointAt(u),t=S.path.getTangentAt(u),R=.012+.02*ss(i/n,0,.25),f=i*T/10.5+o.t*.9;u0.addScaledVector(t,-u0.dot(t)).normalize();const[a,b]=DNA.helix(p,t,u0,f,R),l=DNA.letter(i),c=[0,1,2].map(k=>(a[k]+b[k])/2);A.push([...a,...c,l]);B.push([...b,...c,DNA.PAIR[l]])}S.S.set(A,B);
      const q=turned(o,.16*Math.sin(o.t*.3)),at=from(o,q);put(S.G,o.p,o.d,o.a,1,q);say(o,'Chromosome',at(-.08,-.47,0),0);say(o,'DNA wound on spools',at(.27,.43,.1),-22,'#ffe48a');say(o,'DNA',at(.33,-.36,.3),W-LX<560?-30:-62,'#ffe48a')}},

  /* ---------- the 23 pairs, with their real lengths and bands ---------- */
  chromosomes:{solo:1,get wide(){return 2.8e-5/DNA.k(1.35)},still:1.2,note:'A man’s set. The lengths, narrow points and dark bands are real. How tightly the DNA is packed changes as a cell divides, so the sizes are only typical. Real chromosomes lie in a jumble, not in rows.',
    /* genes worth pointing out: [name, chromosome, millions of letters along it] */
    GENES:[['Insulin',11,2.2],['Red hair, in most people who have it',16,89.9],['Digesting milk as an adult',2,135.8],['Blue or brown eyes',15,28],['Sickle cell',11,5.2],['Cystic fibrosis',7,117.5],['Starts male development',24,2.8]],
    /* where pair i goes: three rows */
    at:i=>[((i%8)-3.5+(i>15?.5:0))*.118,.225-Math.floor(i/8)*.235],K:1/50/28,/* 50 million letters to a micrometre, 28 micrometres across */
    build(B){const o={};o.G=parts(G=>{const tone=['#f4e9ff','#c9b3ea','#a58ad6','#7f63bd','#5c419c','#d9b7e6','#ecd9f7','#ff9f7a'].map(hex),m=mat('#fff',{vertexColors:true,roughness:.6});
        const add=(c,x,y)=>{const[,len,mid,bd]=B[c],h=len*this.K,n=Math.max(26,Math.round(len/1.7)),v=14,P=[],C=[],I=[];for(const s of[-1,1]){const b0=P.length/3;for(let i=0;i<=n;i++){const t=i/n,Mb=t*len,far=Math.abs(Mb-mid)*this.K,end=Math.min(t,1-t)*h,r0=.0118*(.52+.48*ss(far,0,.011))*Math.sqrt(1-(1-Math.min(1,end/.0105))**2+1e-4),cx=x+s*(.0088+.0028*ss(far,.005,.05)),cy=y+h/2-t*h,k=tone[(bd.find(q=>Mb<=q[0])||bd[bd.length-1])[1]];
              for(let j=0;j<=v;j++){const a=j/v*T,r=r0*(.86+.3*noise(Math.cos(a)*1.7+c*3+s*9,cy*150,Math.sin(a)*1.7));P.push(cx+Math.cos(a)*r,cy,Math.sin(a)*r);C.push(...k);if(i<n&&j<v){const q=b0+i*(v+1)+j;I.push(q,q+1,q+v+1,q+1,q+v+2,q+v+1)}}}}
          const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();mesh(G,g,m)};
        for(let i=0;i<23;i++){const[x,y]=this.at(i);add(i<22?i:22,x-.0265,y);add(i<22?i:23,x+.0265,y)}o.hot=[0,1].map(()=>glow(G,'#ffe36a',.06,1))});return o},
    draw(o){const d=DNA.need();if(!d)return;o=DNA.fit(o,1.35);const S=get('chromosomes',()=>this.build(d.bands)),q=turned(o,.22*Math.sin(o.t*.35)),at=from(o,q),n=Math.floor(o.t/3.4)%this.GENES.length,u=o.t/3.4%1,[name,c,Mb]=this.GENES[n],i=Math.min(23,c)-1,[x,y]=this.at(i),yy=y+d.bands[c-1][1]*this.K/2-Mb*this.K;S.hot.forEach((h,k)=>{h.visible=c<24||!!k;h.position.set(x+(k?.0265:-.0265),yy,.014);h.scale.setScalar(.05*(1+.35*Math.sin(o.t*5))*Math.min(1,ss(u,0,.1),1-ss(u,.92,1))+1e-4)});
      put(S.G,o.p,o.d,o.a,1,q);for(let k=0;k<23;k++){const[a,b]=this.at(k);say(o,k<22?String(k+1):'X, Y',at(a,b-d.bands[k<22?k:22][1]*this.K/2-.02,0),0,'#c3cde0',5e5)}say(o,name,at(x,yy+.03,.02),0,'#ffe48a',2e6)}},

  /* ---------- DNA being copied. Lengths in nm. The fork stays still and the DNA runs through it, towards the left ---------- */
  copying:{solo:1,wide:5e-8,still:9,RATE:8,PIECE:34,note:'The protein machines are real, measured shapes (Protein Data Bank 6XTX and 6TNY), but how they are set out here is simplified, and more of them take part. It runs about six times slower than in your cells, and the pieces on the lower side are really 100 to 200 letters long.',
    /* the middle of the double helix, x nm from the fork; side 1 is up, -1 down */
    axis(x,side){if(x>=0||!side)return[v3(x,0,0),X1.clone()];const l=-x,a=.62,e=5,y=l<e?a*l*l/2/e:a*(l-e/2),s=l<e?a*l/e:a,k=1/Math.sqrt(1+s*s);return[v3(x*.86,side*(y*.9+Math.min(1,l/2)*1),0),v3(k,-side*s*k,0)]},
    draw(o){const w=1/50,S=get('copying',()=>{const s={};s.G=parts(G=>{s.old=DNA.strands(G,420,OLD,.36*w,.24*w);s.neu=DNA.strands(G,260,NEW,.4*w,.24*w)});return s}),v=this.RATE,z=v3(0,0,1),t=o.t+30,run=t*v,F=.34,gap=9,old=[[],[]],neu=[[],[]],i0=Math.ceil(run-88),i1=Math.floor(run+80),LP=this.PIECE;
      const unit=(p,u,a,l,open)=>{const[A,B]=DNA.helix(p,u,z,a),m=[p.x,p.y,p.z],tip=(q,k)=>q.map((c,j)=>c+(m[j]-c)*k);return[A,B].map((q,k)=>[...q.map(c=>c*w),...tip(q,open?.8:1).map(c=>c*w),k?DNA.PAIR[l]:l])};
      /* pieces on the lower side: each is started once enough of the old strand is bare, and is made away from the fork */
      const done=i=>{const j=Math.floor(i/LP),start=(j+1)*LP+gap,u=(run-start)/LP;return i>=(j+1)*LP-u*LP};let work=null;
      for(let i=i0;i<=i1;i++){const x=(i-run)*F,l=DNA.letter(i),a=i*T/10.5-run*T/10.5*.0;if(x>=0){const[p,u]=this.axis(x,0),[A,B]=unit(p,u,a,l);old[0].push(A);old[1].push(B)}
        else{const[p,u]=this.axis(x,1),A=unit(p,u,a,l,x>-gap*F*.7),[q,k]=this.axis(x,-1),B=unit(q,k,a,l,!done(i));old[0].push(A[0]);old[1].push(B[1]);if(x<-gap*F*.7)neu[0].push(A[1]);if(done(i))neu[1].push(B[0]);else neu[1].push(null)}}
      S.old.set(...old);S.neu.set(...neu);put(S.G,o.p,o.d,o.a,1,o.q);
      const at=p=>o.at(p.x*w,p.y*w,p.z*w),d=DNA.need();if(d){shell(o,'helicase',at(v3(5.5,0,0)),d.helicase.nm*w*o.d,o.q);const K=d.copier.nm*w*o.d,arm=(x,side,a)=>{const[p,u]=this.axis(x,side);shell(o,'copier',at(p),K,o.q.clone().multiply(new THREE.Quaternion().setFromUnitVectors(X1,u.clone().negate())).multiply(new THREE.Quaternion().setFromAxisAngle(X1,side>0?0:Math.PI)),a)};
        arm(-gap*F*.7,1,1);const j=Math.floor((run-gap)/LP)-1,u=(run-(j+1)*LP-gap)/LP;arm(((j+1)*LP-u*LP-run)*F,-1,Math.min(ss(u,0,.08),1-ss(u,.93,1)))}
      say(o,'Unzips the DNA',o.at(.14,-.17,0),0,'#ffd0a0');say(o,'Adds matching letters',o.at(-.06,.21,0),0,'#a9ecd0');say(o,'Old strands',o.at(.41,.06,0),0);say(o,'New strand, made in pieces',o.at(-.2,-.4,0),0,'#ffb880')}},

  /* ---------- a gene being read ---------- */
  reading:{solo:1,wide:2.7e-8,still:4,note:'The protein and the shape of the DNA inside it are measured (Protein Data Bank 5FLM, from a cow). The loose ends, and the stretch that was too floppy to see, are drawn in. It runs many times slower than in life.',
    draw(o){const d=DNA.need();if(!d)return;const k=16.166/27,D=d.polymerase,S=get('reading',()=>{const s={};s.G=parts(G=>{s.a=DNA.strands(G,260,OLD,.026,.017);s.b=DNA.strands(G,110,NEW,.03,.018)});mend(D.s.N,[-.02,-.03,.17]);/* where the RNA leaves the protein, carry it on in a loose curl */const R=D.s.R,e=R.p[0],q=[];for(let i=1;i<=46;i++){const t=i*.036,x=e[0]-t*.62-.05*Math.sin(t*5),y=e[1]+.03*t+.09*Math.sin(t*4.2),z=e[2]-.02+.42*t*Math.min(1,t)+.05*Math.cos(t*6);q.unshift([x,y,z,x+.03*Math.cos(i*.7),y-.07,z+.03*Math.sin(i*.7)])}R.p=q.concat(R.p);R.from-=46;return s}),{N,T:M,R}=D.s,u=o.t*3,f=u-Math.floor(u),n0=Math.floor(u),A=[],B=[],C=[];
      for(let x=-41;x<74;x++){const l=DNA.letter(x-n0),a=slot(M,x+f),b=slot(N,40-x-f);A.push(a?[...a,l]:null);if(b)B.push([...b,DNA.PAIR[l]]);if(x>=17&&x<74){const r=slot(R,37-x-f);if(r)C.push([...r,l==='A'?'U':DNA.PAIR[l]])}}
      S.a.set(A,B);S.b.set(C);const y=.35*Math.sin(o.t*.22)-.25,q=turned(o,y,.12),c=[-.1,-.13,0],P=from(o,q),mid=P(...c),at=(x,y,z)=>P(c[0]+x*k,c[1]+y*k,z*k);put(S.G,mid,o.d*k,o.a,1,q);shell(o,'polymerase',mid,o.d*k,q);
      say(o,'DNA, waiting to be read',at(.72,-.1,0),0);say(o,'RNA copy',at(...slot(R,-22).slice(0,3)),20,'#ffb880');say(o,'Reader (RNA polymerase)',at(.1,-.56,0),0,'#b9c8ff')}},

  /* ---------- words of three letters ---------- */
  code:{solo:1,bare:1,still:12.9,STEP:2.4,note:'A simple drawing, not to scale, using the true start of the gene for haemoglobin, the protein that makes blood red. RNA uses U in place of T.',
    build(){const o={};o.G=parts(G=>{o.M=tiles();const b=new THREE.BoxGeometry(.052,.062,.03);o.T=[...Array(30)].map(()=>mesh(G,b,o.M.U));'ATGCU'.split('').forEach((l,i)=>{const q=mesh(G,b,o.M[l]);q.visible=false});const m=mat('#a9b8d6',{roughness:.5});o.R=[0,1,2].map(()=>{const g=new THREE.Group();tube(g,[[0,.05,0],[0,.13,0],[.012,.19,0],[0,.25,0]],.013,m,30);tube(g,[[.004,.17,0],[.035,.15,0],[.045,.18,0],[.01,.2,0]],.009,m,24);g.t=[-1,0,1].map(k=>{const q=mesh(g,new THREE.BoxGeometry(.05,.03,.028),o.M.A,[k*.056,.036,0]);return q});G.add(g);return g});
        o.B=[...Array(16)].map((_,i)=>ball(G,[0,0,0],.031,mat('#fff',{roughness:.3})));o.J=[...Array(16)].map(()=>mesh(G,CYL,m))});
        /* the two halves of the ribosome */o.H=parts(G=>{const g=(c,s,p,k)=>{const b=new THREE.SphereGeometry(1,48,32),q=b.attributes.position;for(let i=0;i<q.count;i++){const v=v3().fromBufferAttribute(q,i),r=.88+.26*fbm(v.x*2.1+k,v.y*2.1,v.z*2.1);q.setXYZ(i,v.x*r,v.y*r,v.z*r)}b.computeVertexNormals();mesh(G,b,mat(c,{transparent:true,opacity:.2,depthWrite:false,roughness:.4}),p,s)};g('#7d9bf0',[.27,.21,.2],[0,-.01,0],3);g('#f2b45e',[.24,.09,.18],[0,-.25,0],8)});return o},
    draw(o){o=DNA.fit(o,1.25);const S=get('code',()=>this.build()),n=Math.floor(o.t/this.STEP)%(HBB.length-2),f=o.t/this.STEP%1,sh=ss(f,.62,.95),cw=.176,X=k=>(k-n-sh)*cw-.088,y0=-.2;let i=0;
      for(let k=n-3;k<n+5;k++)for(let j=0;j<3;j++){const q=S.T[i++],l=HBB[k]&&HBB[k][j];if(!q)break;q.visible=!!l;if(l){q.material=S.M[l];q.position.set(X(k)+(j-1)*.056,y0,0);q.scale.setScalar(ss(.56-Math.abs(q.position.x),0,.05)+1e-4)}}
      while(i<S.T.length)S.T[i++].visible=false;
      const PB={A:'U',U:'A',G:'C',C:'G'};S.R.forEach((g,k)=>{const c=n+k-1;g.visible=c>=0;if(c<0)return;const inn=k===2?0:1,x=X(c);let y=y0,a=x;if(k===1){}else if(k===0){/* the empty one leaves */const u=ss(f,0,.45);a-=.2*u;y+=.12*u;g.visible=u<.95;g.scale.setScalar(1-ss(u,.45,.95)*.97)}g.position.set(a,y,0);if(k)g.scale.setScalar(1);g.t.forEach((q,j)=>q.material=S.M[PB[HBB[c][j]]])});
      const g2=S.R[2],u2=ss(f,.05,.42);{const c=n+1;g2.visible=u2>.01;g2.position.set(X(c)+.16*(1-u2),y0+.36*(1-u2),.12*(1-u2))}
      /* the chain hangs from the newest carrier once it has been handed over */const hand=ss(f,.44,.6),top=k=>v3(X(k),y0+.275,0),head=top(n).lerp(top(n+1),hand),far=q=>v3(head.x+.1*Math.sin(q*.75)*Math.min(1,q/2)-.012*q,head.y+.062*Math.min(q,5)+.03*Math.max(0,q-5),.06*Math.sin(q*1.3)-.03*Math.max(0,q-5)),L=[];
      S.B.forEach((b,k)=>{const c=n+1-k;b.visible=c>=0&&k<9;if(!b.visible)return;let p;if(k===0)p=v3(g2.position.x,g2.position.y+.275,g2.position.z);else p=far(k-1+hand);b.position.copy(p);b.material.color.set(tint(ACID[c]));b.visible=k>0||g2.visible;L.push(b.visible?p:null)});
      S.J.forEach((j,k)=>{const a=L[k],b=L[k+1];j.visible=!!a&&!!b&&(k>0||hand>.5);if(!j.visible)return;j.position.copy(a).add(b).multiplyScalar(.5);j.scale.set(.009,a.distanceTo(b),.009);j.quaternion.setFromUnitVectors(UP,b.clone().sub(a).normalize())});
      const q=turned(o,.12*Math.sin(o.t*.4)),at=from(o,q);put(S.G,o.p,o.d,o.a,1,q);put(S.H,o.p,o.d,o.a,0,q);const w=f<.44?n:n+1;say(o,`${HBB[w]} means ${ACID[w].toLowerCase()}`,at(0,y0-.125,0),0,'#ffe48a');say(o,'RNA copy of the gene',at(.36,y0-.075,0),0,'#cfe0ff');say(o,'Growing protein',at(-.27,.12,0),0)}},

  /* ---------- one changed letter ---------- */
  sickle:{solo:1,wide:4e-5,still:3,note:'The cells are drawn to scale from typical sizes. The letters are the true ones, far too small to see at this scale.',
    build(){const o={};o.G=parts(G=>{const red=mat('#c8322f',{roughness:.42}),P=[];for(let i=0;i<=60;i++){const a=i/60*Math.PI,r=Math.sin(a),h=.5*Math.abs(Math.cos(a))*(.2072+2.0026*r*r-1.1228*r**4)*Math.sign(Math.cos(a));P.push(new THREE.Vector2(Math.max(1e-4,r),h))}const disc=new THREE.LatheGeometry(P,56);
          /* a sickled cell: long, pointed and bent */const bent=profile(t=>{const x=t*2-1,w=Math.max(.004,(1-Math.abs(x)**2.1)**.8);return[0,0,.3*w,.17*w]},60,28),p=bent.attributes.position;for(let i=0;i<p.count;i++){const k=Math.floor(i/29)/60*2-1,a=k*1.05,r=1.18+p.getY(i);p.setXYZ(i,Math.sin(a)*r,Math.cos(a)*r-.95,p.getZ(i))}bent.computeVertexNormals();
          const R=3.9/40;o.A=[...Array(5)].map(()=>mesh(G,disc,red,null,R));o.B=[...Array(5)].map(()=>mesh(G,bent,red,null,R*1.12));
          const M=o.M=tiles(),b=new THREE.BoxGeometry(.07,.08,.02);o.L=['GAG','GTG'].map((s,i)=>[...s].map((l,j)=>mesh(G,b,M[l],[(i?.25:-.25)+(j-1)*.077,.31,0])));for(const l of'CU')mesh(G,b,M[l]).visible=false;o.hot=glow(G,'#ffffff',.24,.8,[.25,.31,-.03])});
      o.at=[[-.12,.1],[.09,.12],[-.02,-.04],[.12,-.13],[-.12,-.17]];return o},
    draw(o){const S=get('sickle',()=>this.build());[S.A,S.B].forEach((L,s)=>L.forEach((b,i)=>{const[x,y]=S.at[i],t=o.t*.5+i*1.9+s;b.position.set((s?.25:-.25)+x*.95+.008*Math.sin(t),y-.02+.012*Math.cos(t*.8),(i%2?-.05:.05));b.rotation.set(s?.3*Math.sin(t*.6)+.1:.9+.5*Math.sin(t*.7),s?.4*Math.sin(t*.5):.3*Math.cos(t*.6),i*1.3+t*.25)}));S.hot.scale.setScalar(.2+.05*Math.sin(o.t*3));put(S.G,o.p,o.d,o.a,1,o.q);
      const low=W-LX<560;say(o,low?'Usual gene':'Usual gene: round, bendy cells',o.at(-.25,.385,0),0);say(o,low?'One letter changed':'One letter changed: stiff, curved cells',o.at(.25,.385,0),0,'#ffe48a')}},

  /* ---------- how a parent's two copies are shuffled ---------- */
  mixing:{solo:1,bare:1,still:10.6,RUN:15,note:'One chromosome out of 23. The colours show which grandparent each part came from. The places where the swaps happen are different every time.',
    build(){const o={};o.G=parts(G=>{const cs=['#ffc83d','#ff7a5c','#4fb0ff','#55dcae'].map(c=>mat(c,{roughness:.4})),r=.034,H=.46;o.P=[0,1].map(p=>[0,1].map(k=>{const c=new THREE.Group(),cut=p?.27:.62;c.seg=[0,1].map(j=>{const g=new THREE.Group(),a=j?H/2-cut*H:H/2,b=j?-H/2:H/2-cut*H,m=cs[p*2+k],q=mesh(g,CYL,m,[0,(a+b)/2,0],[r,a-b,r]);ball(g,[0,j?b:a,0],r,m,SPS);c.add(g);return g});G.add(c);return c}))});return o},
    draw(o){o=DNA.fit(o,1.3);const S=get('mixing',()=>this.build()),t=o.t%this.RUN,swap=ss(t,3,5.6),pick=ss(t,6.6,7.8),join=ss(t,8,10);S.P.forEach((pr,p)=>{const side=p?1:-1,x=k=>side*.27+(k?.075:-.075);pr.forEach((c,k)=>c.seg.forEach((g,j)=>{/* the lower part changes place with its partner's. Then the first of the new pair is kept, and the other one goes */const now=j?k^1:k,mix=j?swap:0,x0=x(k)+(x(now)-x(k))*mix,kept=!now,far=kept?(side*.055-x(0))*join:0;g.position.set(x0+far,kept?0:-.5*pick,j?(k?1:-1)*.09*Math.sin(swap*Math.PI):0);g.visible=kept||pick<.98;g.scale.setScalar(kept?1:1-.6*pick)}))});
      const q=turned(o,.18*Math.sin(o.t*.35)),at=from(o,q);put(S.G,o.p,o.d,o.a*Math.min(ss(t,0,.5),1-ss(t,14.4,15)),1,q);if(join<.5){say(o,'Your mother’s pair',at(-.27,.29,0),0);say(o,'Your father’s pair',at(.27,.29,0),0)}
      if(t>2.6&&t<6.6)say(o,'Matching parts swap',at(0,-.3,0),0,'#ffe48a');else if(t>6.6&&t<9)say(o,'Only one of each pair is passed on',at(0,-.3,0),0,'#ffe48a');else if(t>=9)say(o,'Your pair: a mix of all four grandparents',at(0,-.3,0),0,'#ffe48a')}},

  /* ---------- how much DNA different living things have ---------- */
  sizes:{solo:1,bare:1,still:2,note:'Each block’s volume stands for the number of letter pairs in one full set.',
    L:[['Gut bacterium','4.6 million',4.6e6,'E. coli'],['Fruit fly','About 140 million',1.4e8],['Human','3.1 billion',3.1e9],['Lungfish','91 billion',9.1e10],['Fork fern','160 billion',1.6e11]],
    draw(o){o=DNA.fit(o,1.35);const side=n=>.29*(n/1.6e11)**(1/3),S=get('sizes',()=>{const s={at:[]};let x=-.5;s.G=parts(G=>{const m=mat('#fff',{roughness:.6,map:pic(256,256,(c,w)=>{const L=Object.values(DNA.C).slice(0,4);for(let i=0;i<32;i++)for(let j=0;j<32;j++){c.fillStyle=L[Math.floor(rnd()*4)];c.fillRect(i*8,j*8,8,8);c.fillStyle='#0003';c.fillRect(i*8,j*8,8,1);c.fillRect(i*8,j*8,1,8)}})});this.L.forEach(([,,n])=>{const a=side(n),b=new THREE.BoxGeometry(a,a,a),uv=b.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(.06,a/.29),uv.getY(i)*Math.max(.06,a/.29));x+=a/2+.028;mesh(G,b,m,[x,a/2-.17,0]).rotation.y=.35;s.at.push([x,a]);x+=a/2+.045})});return s}),q=turned(o,.1*Math.sin(o.t*.4)),at=from(o,q);put(S.G,o.p,o.d,o.a,1,q);
      const low=W-LX<560;this.L.forEach(([n,t],i)=>{const[x,a]=S.at[i];if(i===1)say(o,n,at(x,-.17-a*.2,0),16);else say(o,n,at(x,a-.17+a*.2,0),-13,i===2?'#ffe48a':'#fff',1e6-i);if(i>1)say(o,t.replace(' billion',low?' bn':' billion'),at(x,-.17-a*.2,0),16,'#c3cde0')})}},

  /* ---------- X-rays through a fibre of DNA. The picture is worked out from the shape of the helix ---------- */
  photo:{solo:1,wide:.16,still:16,note:'Not the photo itself. This picture is worked out from the shape of the double helix, and it has the same X. The gap in each arm, four rows from the middle, comes from the second strand.',
    /* Cochran, Crick and Vand, 1952: the light on row l is the sum of squared Bessel functions of every n with l = n + 10 m */
    J(n,x){let s=0;const N=40;for(let i=0;i<N;i++){const a=(i+.5)/N*Math.PI;s+=Math.cos(n*a-x*Math.sin(a))}return s/N},
    film(){const n=300,F=new Float32Array(n*n),rows=[];for(let l=0;l<=10;l++){const r=new Float32Array(160);for(let i=0;i<160;i++){const x=i/160*.62*T*.94*3.4/1.02;let v=0;for(const m of[-1,0,1]){const k=l-10*m;if(Math.abs(k)<9)v+=this.J(k,x)**2}r[i]=v*Math.cos(3*Math.PI*l/8)**2*(l===0?.35:1)*(l>8?1.5:1)*Math.exp(-((i/160)**2)*1.1)}rows.push(r)}
      return pic(n,n,(c,w)=>{const D=c.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=(x-n/2)/(n/2),Y=(y-n/2)/(n/2),R=Math.hypot(X,Y),th=Math.atan2(Math.abs(X),Math.abs(Y));let v=0;/* the fibres don't all point quite the same way, which smears each spot along an arc */for(let k=-4;k<=4;k++){const t=th+k*.042,g=Math.exp(-k*k*.16),yy=R*Math.cos(t)*10/.86,xx=Math.abs(R*Math.sin(t))*160/.95;for(let l=Math.max(0,Math.floor(yy)-1);l<=Math.min(10,Math.floor(yy)+2);l++){const i=Math.min(159,xx|0);v+=g*rows[l][i]*Math.exp(-(((yy-l)/.3)**2))}}v=v*1.5+.34*Math.exp(-R*R*5);const hole=ss(R,.055,.075),e=1-ss(R,.93,.97),s=255*(.86-.8*(1-Math.exp(-v*1.15)))*hole+255*(1-hole)*.95,i=(y*n+x)*4;D.data[i]=s*.99;D.data[i+1]=s*.98;D.data[i+2]=s*.94;D.data[i+3]=e*255}c.putImageData(D,0,0)})},
    build(){const o={};o.G=parts(G=>{o.f=lit('#fff',{map:this.film(),transparent:true});o.blank=lit('#cfccc2',{transparent:true});const c=new THREE.CircleGeometry(.29,64);mesh(G,c,o.blank,[0,0,-.302]);mesh(G,c,o.f,[0,0,-.3]);mesh(G,new THREE.TorusGeometry(.293,.007,10,80),mat('#7f8ba0',{metalness:.5,roughness:.35}),[0,0,-.3]);const m=mat('#8d99ad',{metalness:.5,roughness:.35});mesh(G,CYL,m,[0,0,.43],[.035,.16,.035]).rotation.x=Math.PI/2;mesh(G,CYL,mat('#30384a'),[0,0,.345],[.014,.02,.014]).rotation.x=Math.PI/2;
          rod(G,[0,-.12,.12],[0,.12,.12],.0045,mat('#fff',{roughness:.25,emissive:'#9fc4ff',emissiveIntensity:.35}));for(const s of[-1,1])mesh(G,new THREE.BoxGeometry(.035,.02,.02),m,[0,s*.125,.12]);
          o.b=mesh(G,CYL,lit('#a9c9ff',{transparent:true,opacity:.75}),[0,0,.02],[.0028,.64,.0028]);o.b.rotation.x=Math.PI/2;const F=[];for(const[x,y]of[[1,1],[-1,1],[1,-1],[-1,-1]])for(const l of[2,3,5]){F.push([0,0,.12],[x*l*.021,y*l*.025,-.3])}for(const s of[-1,1])F.push([0,0,.12],[0,s*.25,-.3]);o.r=lines(G,F,'#a9c9ff',.4)});return o},
    draw(o){const S=get('photo',()=>this.build()),t=o.t%20,h=62*ss(t,1,13),q=turned(o,.62+.1*Math.sin(o.t*.25),.04),at=from(o,q);for(const m of S.G.userData.m)if(m[0]===S.f)m[1]=[.02+.98*(h/62)**.8,true];put(S.G,o.p,o.d,o.a,1,q);say(o,'X-rays',at(0,.06,.43),0,'#cfe0ff');say(o,'Fibre of DNA',at(0,-.165,.12),0);say(o,`Film, after ${Math.round(h)} hours`,at(0,.335,-.3),0,'#ffe48a')}},

  /* ---------- reading DNA through a hole. Lengths in nm ---------- */
  nanopore:{solo:1,wide:2.6e-8,still:7,RATE:3,note:'The pore is a measured one (Protein Data Bank 7AHL), the first kind that DNA was pulled through. Newer machines use others. The signal is made up, but follows the letters shown.',
    V:{A:.15,G:.4,C:.68,T:.95},
    draw(o){const d=DNA.need();if(!d)return;const w=1/26,D=d.pore,k=D.nm*w,X=-.25,yf=D.foot*k,mid=yf+2.4*w,S=get('nanopore',()=>{const s={};s.G=parts(G=>{const H=[],r0=1.75,m=mat('#f0a45c',{roughness:.5}),ln=[];for(let x=-8;x<=8;x+=.82)for(let z=-8;z<=8;z+=.82){const a=x+gau()*.12+(Math.round(z/.82)%2?.4:0),b=z+gau()*.12,r=Math.hypot(a,b);if(r<r0||r>7.3)continue;for(const y of[-1,1]){H.push([a,y*1.95+gau()*.12,b]);for(const e of[-.13,.13])ln.push([a+e,y*1.8,b],[a+e+gau()*.12,y*.12,b+gau()*.12])}}const q=many(G,SPS,m,H.length);H.forEach((p,i)=>set(q,i,p[0]*w,p[1]*w,p[2]*w,.36*w));lines(G,ln.map(p=>p.map(v=>v*w)),'#ffe2b8',.35);G.position.y=0;s.H=H});s.D=parts(G=>{s.s=DNA.strands(G,90,OLD,.24*w,.17*w)});return s}),
        q=turned(o,.12*Math.sin(o.t*.3),.06),P=from(o,q),run=o.t*this.RATE,A=[],i0=Math.ceil(run-28),i1=Math.floor(run+32);
      for(let i=i0;i<=i1;i++){const s=(i-run)*.5,out=Math.max(0,Math.abs(s-1.5)-7),a=i*.55,x=.32*Math.cos(a)+out*.42*Math.sin(s*.33+.4),z=.32*Math.sin(a)+out*.3*Math.cos(s*.29),y=s*(1-.02*out);A.push([x*w,y*w,z*w,(x+.62*Math.cos(a+1.4))*w,(y+.1)*w,(z+.62*Math.sin(a+1.4))*w,DNA.letter(i)])}S.s.set(A);
      const c=P(X,0,0);put(S.G,P(X,mid,0),o.d,o.a,1,q);put(S.D,P(X,.0,0),o.d,o.a,0,q);shell(o,'pore',c,k*o.d,q);
      /* the current: each letter that passes the narrowest part changes it */
      const at=(u,v)=>o.at(.13+u*.36,-.1+v*.2,.05),lev=i=>this.V[DNA.letter(i)]*.72+this.V[DNA.letter(i+1)]*.14+this.V[DNA.letter(i-1)]*.14,now=run-1.2,L=[],span=W-LX<560?5:9;for(let j=0;j<=160;j++){const u=j/160,x=now-(1-u)*span,i=Math.floor(x),f=x-i,v=lev(i)+(lev(i+1)-lev(i))*ss(f,.86,1);L.push(at(u,v+(HN(j*1.3+Math.floor(o.t*12)*0,x*31,2)-.5)*.07))}
      trace(o.scr,[at(0,-.1),at(1,-.1)],'#7f93a8',1.2,o.a*.8);trace(o.scr,L,GOLD,2,o.a);const e=o.scr(L[160]);if(e.ok){g.save();g.globalAlpha=o.a;g.fillStyle='#fff';g.beginPath();g.arc(e.x,e.y,4,0,T);g.fill();g.restore()}
      if(o.a>.9)for(let i=Math.ceil(now-span);i+1<=now;i++){const z=o.scr(at((i+.5-now+span)/span,-.25));if(z.ok){g.save();g.font='700 15px Archivo,system-ui,sans-serif';g.textAlign='center';g.fillStyle=DNA.C[DNA.letter(i)];g.fillText(DNA.letter(i),z.x,z.y);g.restore()}}
      say(o,'Electric current',at(.5,1.25),0,'#ffe48a');say(o,'Pore',P(X-.2,.13,0),0,'#b9d4ff');say(o,'One strand of DNA',P(X+.02,.4,0),0);say(o,'Membrane',P(X+.08,mid-.17,.1),0,'#ffd0a0')}},

  /* ---------- gene scissors ---------- */
  scissors:{solo:1,wide:2.1e-8,still:3,RUN:13,note:'Measured shapes of the protein, guide and DNA (Protein Data Bank 5F9R). The DNA further out, and one stretch too floppy to see, are drawn in. In life the protein keeps hold of the ends for a while.',
    draw(o){const d=DNA.need();if(!d)return;const D=d.scissors,k=D.nm/21,S=get('scissors',()=>{const s={};s.G=parts(G=>{s.a=DNA.strands(G,240,OLD,.03,.02);s.b=DNA.strands(G,130,NEW,.034,.022)});const{D:N,E}=D.s,p=[];for(let i=E.from;i<N.from+N.p.length;i++)p.push(i<=0?E.p[i-E.from]:i>=N.from?N.p[i-N.from]:null);s.N=mend({from:E.from,p},[.05,.12,.14]);return s}),t=o.t%this.RUN,cut=ss(t,4.2,5.4)*(1-ss(t,9,10.4)),flash=Math.exp(-(((t-4.3)/.35)**2)),C=D.s.C,A=[],B=[],R=[];
      /* the cut comes three letters from the short signal that the protein looks for */
      const off=far=>far?[-.13*cut,.05*cut,0]:[.05*cut,0,0],mv=(p,f)=>{const v=off(f);return p.map((x,i)=>x+v[i%3])};
      for(let i=C.from;i<C.from+C.p.length;i++){if(i===14&&cut>.02)A.push(null);const l=DNA.letter(i);A.push([...mv(C.p[i-C.from],i>13),l])}
      for(let i=S.N.from;i<S.N.from+S.N.p.length;i++){if(i===18&&cut>.02)B.push(null);const l=DNA.PAIR[DNA.letter(31-i)];B.push([...mv(S.N.p[i-S.N.from],i<18),l])}
      const gone=cut;D.s.R.p.forEach((p,i)=>R.push([...mv(p,i<18),i<20?(DNA.PAIR[DNA.letter(30-i)]==='T'?'U':DNA.PAIR[DNA.letter(30-i)]):'#c98a55']));
      S.a.set(A,B);S.b.set(R);const q=turned(o,.3*Math.sin(o.t*.25)+.25,.1),P=from(o,q),c=P(-.03,-.1,0),at=(x,y,z)=>P(-.03+x*k,-.1+y*k,z*k);put(S.G,c,o.d*k,o.a,1,q);shell(o,'scissors',c,o.d*k,q,1-.45*gone);
      const p=C.p[13-C.from];if(flash>.02){const G=get('flash',()=>parts(G=>glow(G,'#ffffff',1,1)));put(G,at(p[0],p[1],p[2]),o.d*.3*flash,o.a,0)}
      say(o,'DNA',at(.95,-.1,0),18);say(o,'Guide',at(.42,.58,0),0,'#ffb880');say(o,'Scissors (Cas9)',at(.1,-.6,0),0,'#ffdca8');if(t>4.2&&t<9)say(o,'Cut',at(p[0],p[1]+.1,p[2]+.1),0,'#ffe48a',2e6)}}};
})());
