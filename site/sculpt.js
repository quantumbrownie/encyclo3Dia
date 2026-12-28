/* Turns the description of an animal in data/animals/<id>.json into a smooth skin, with the bones that move it.
   Runs in a worker, so a big animal doesn't stall the view. The format is in docs/how-it-works.md, under "Living animals".
   The skin is where a blend of rounded limbs ends ("smooth union"), found on a fine grid and then pulled exactly onto the surface. */
const SCULPT=(()=>{
  const both=n=>n.includes('*')?[[n.replace('*','L'),-1],[n.replace('*','R'),1]]:[[n,1]];
  const hex=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255].map(v=>v/255)};
  const smooth=(x,a,b)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  /* a limb with three points or more is rounded into a curve */
  const curve=L=>{if(L.length<3)return L.length>1?L:[L[0],L[0]];const Q=L.map(p=>[p[0],p[1],p[2],p[3],p[4]??p[3]]),R=[Q[0]],S=3;for(let i=0;i<Q.length-1;i++){const a=Q[Math.max(0,i-1)],b=Q[i],c=Q[i+1],d=Q[Math.min(Q.length-1,i+2)];for(let j=1;j<=S;j++){const t=j/S;R.push(b.map((_,n)=>{const v=.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t);return n>2?Math.max(v,Math.min(b[n],c[n])*.8):v}))}}return R};
  /* every limb becomes a list of short tapered pieces: two ends, each with half its height and half its width */
  const pieces=(list,bones,tones,k0)=>{const P=[];let limb=0;for(const[name,tone,pts,o={}]of list)for(const[n,s]of both(name)){const q=curve(pts);limb++;for(let i=0;i<q.length-1;i++){const[a,b]=[q[i],q[i+1]],wa=(a[4]??a[3])/a[3],wb=(b[4]??b[3])/b[3];
    P.push({n:limb,b:bones?bones.indexOf(n):0,t:tones?tones.indexOf(tone):0,k:o.k??k0,ax:a[0],ay:a[1],az:a[2]*s,ar:a[3],aw:wa,dx:b[0]-a[0],dy:b[1]-a[1],dz:(b[2]-a[2])*s,dr:b[3]-a[3],dw:wb-wa,v:o.level?1:0,f:o.face&&[o.face[0],o.face[1],o.face[2]*s]})}}
    for(const p of P)p.l2=p.dx*p.dx+p.dy*p.dy+p.dz*p.dz||1e-12;return P};
  const one=(p,x,y,z)=>{const X=x-p.ax,Y=y-p.ay,Z=z-p.az;let t=(X*p.dx+Y*p.dy+Z*p.dz)/p.l2;t=t<0?0:t>1?1:t;const w=p.aw+p.dw*t;if(p.f){/* a thin sheet that faces a given way */const f=p.f,a=X-p.dx*t,b=Y-p.dy*t,c=Z-p.dz*t,n=a*f[0]+b*f[1]+c*f[2],q=a*a+b*b+c*c-n*n,l=Math.sqrt(q+n*n/(w*w)),g=Math.sqrt(q+n*n/(w*w*w*w))/(l||1e-9);return(l-p.ar-p.dr*t)/Math.max(g,.2)}const a=X-p.dx*t,b=p.v?Z-p.dz*t:Y-p.dy*t,c=(p.v?Y-p.dy*t:Z-p.dz*t)/w,l=Math.sqrt(a*a+b*b+c*c),r=p.ar+p.dr*t;/* a flattened piece: divide by the slope, so that distances stay about right */
    if(w>.999&&w<1.001)return l-r;const g=Math.sqrt(a*a+b*b+c*c/(w*w))/(l||1e-9);return(l-r)/Math.max(g,.2)};
  const field=(P,C,x,y,z)=>{let d=1e3;/* pieces of one limb simply join; limbs melt into each other */for(let i=0;i<P.length;i++){const p=P[i];let e=one(p,x,y,z);while(i+1<P.length&&P[i+1].n===p.n)e=Math.min(e,one(P[++i],x,y,z));const k=p.k,h=k-Math.abs(d-e);d=(e<d?e:d)-(h>0?h*h/(4*k):0)}for(let i=0;i<C.length;i++){const p=C[i],e=-one(p,x,y,z),k=p.k,h=k-Math.abs(d-e);d=(e>d?e:d)+(h>0?h*h/(4*k):0)}return d};
  const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)},noise=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-i),v=f(y-j),w=f(z-k),m=(a,b,t)=>a+(b-a)*t;return m(m(m(hash(i,j,k),hash(i+1,j,k),u),m(hash(i,j+1,k),hash(i+1,j+1,k),u),v),m(m(hash(i,j,k+1),hash(i+1,j,k+1),u),m(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v),w)};
  return r=>{
    const bones=Object.keys(r.bones).flatMap(n=>both(n).map(q=>q[0])),tones=Object.keys(r.tones),rgb=tones.map(t=>hex(r.tones[t])),k0=r.blend??.06,P=pieces(r.flesh,bones,tones,k0),C=pieces(r.carve||[],null,null,.01),h=r.cell;
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of P)for(const[x,y,z,s,w]of[[p.ax,p.ay,p.az,p.ar,p.aw],[p.ax+p.dx,p.ay+p.dy,p.az+p.dz,p.ar+p.dr,p.aw+p.dw]])[x,y,z].forEach((v,i)=>{const e=s*(i?Math.max(1,w):1)+p.k*.5+h*2;lo[i]=Math.min(lo[i],v-e);hi[i]=Math.max(hi[i],v+e)});
    const B=4,N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h/B)*B),[nx,ny,nz]=N.map(n=>n+1),V=new Float32Array(nx*ny*nz).fill(1e3),at=(i,j,k)=>i+nx*(j+ny*k),R=h*B*.87+h;
    /* blocks far from the skin are skipped, and the rest look only at the pieces near them */
    const near=(L,x,y,z,m)=>{let d=1e3;const D=L.map(p=>{const e=one(p,x,y,z);if(e<d)d=e;return e});return[L.filter((p,i)=>D[i]<Math.max(d,0)+m+p.k),d]},blocks=[];
    for(let k=0;k<N[2];k+=B)for(let j=0;j<N[1];j+=B)for(let i=0;i<N[0];i+=B){const x=lo[0]+(i+B/2)*h,y=lo[1]+(j+B/2)*h,z=lo[2]+(k+B/2)*h,[L,d]=near(P,x,y,z,R*2.4);if(d>R*2||d<-R*2.5&&!C.length){if(d<0)for(let c=0;c<=B;c++)for(let b=0;b<=B;b++)for(let a=0;a<=B;a++)V[at(i+a,j+b,k+c)]=-1;continue}
      const K=C.filter(p=>one(p,x,y,z)<R*2);blocks.push([i,j,k,L,K,{x,y,z}]);for(let c=0;c<=B;c++)for(let b=0;b<=B;b++)for(let a=0;a<=B;a++)V[at(i+a,j+b,k+c)]=field(L,K,lo[0]+(i+a)*h,lo[1]+(j+b)*h,lo[2]+(k+c)*h)}
    /* one point in every grid cell that the skin passes through, joined to its neighbours */
    const id=new Map(),pos=[],loc=[],idx=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],v=[];
    for(const[I,J,K,L,Q,mid]of blocks)for(let k=K;k<K+B;k++)for(let j=J;j<J+B;j++)for(let i=I;i<I+B;i++){let m=0;for(let c=0;c<8;c++){v[c]=V[at(i+(c&1),j+(c>>1&1),k+(c>>2))];if(v[c]<0)m|=1<<c}if(!m||m===255)continue;let x=0,y=0,z=0,n=0;for(const[a,b]of E)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;n++}
      id.set(at(i,j,k),loc.length);loc.push([L,Q,mid]);pos.push(lo[0]+(i+x/n)*h,lo[1]+(j+y/n)*h,lo[2]+(k+z/n)*h)}
    const step=[1,nx,nx*ny];for(const[I,J,K]of blocks)for(let k=K;k<K+B;k++)for(let j=J;j<J+B;j++)for(let i=I;i<I+B;i++){const o=at(i,j,k),a=V[o]<0;for(let e=0;e<3;e++){if(a===V[o+step[e]]<0)continue;const u=step[(e+1)%3],w=step[(e+2)%3],q=[id.get(o),id.get(o-u),id.get(o-u-w),id.get(o-w)];if(q.some(s=>s===undefined))continue;if(!a)q.reverse();idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
    const n=loc.length,nor=new Float32Array(n*3),col=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),top=hi[1]-lo[1],G=[0,0,0],e=h*.5;
    const grad=(L,Q,x,y,z)=>{G[0]=field(L,Q,x+e,y,z)-field(L,Q,x-e,y,z);G[1]=field(L,Q,x,y+e,z)-field(L,Q,x,y-e,z);G[2]=field(L,Q,x,y,z+e)-field(L,Q,x,y,z-e);const l=Math.hypot(...G)||1;for(let i=0;i<3;i++)G[i]/=l;return l/(2*e)};
    const paint=(r.paint||[]).flatMap(([name,p,soft=.4])=>{const m=p[2]?[1,-1]:[1];return m.map(s=>({c:hex(r.tones[name]),x:p[0],y:p[1],z:p[2]*s,r:p[3],ry:p[4]??p[3],rz:p[5]??p[3],soft}))}),rims=(r.eyes||[]).flatMap(q=>[1,-1].map(s=>[q[1],q[2],q[3]*s,q[4]])),bel=r.belly&&{c:hex(r.tones[r.belly[0]]),a:r.belly[1],b:r.belly[2]};
    const lump=r.fleece&&new Float32Array(n);
    for(let i=0;i<n;i++){const[L,Q,mid]=loc[i];let x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];for(let s=0;s<2;s++){const g=grad(L,Q,x,y,z),d=Math.max(-h,Math.min(h,field(L,Q,x,y,z)/Math.max(g,.5)));x-=G[0]*d;y-=G[1]*d;z-=G[2]*d}grad(L,Q,x,y,z);pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;nor.set(G,i*3);
      /* the nearest pieces decide the colour, and which bones pull this point along */
      const D=L.map(p=>one(p,x,y,z)),m=Math.min(...D),W=new Map(),c=[0,0,0];let t=0;L.forEach((p,j)=>{const w=Math.max(0,1-(D[j]-m)/(p.k*1.1+h));if(!w)return;const q=w*w;W.set(p.b,Math.max(W.get(p.b)||0,q));t+=q*q;for(let u=0;u<3;u++)c[u]+=rgb[p.t][u]*q*q});for(let u=0;u<3;u++)c[u]/=t;
      /* a fleece stands out from the skin in soft lumps: [their width, their height] by colour */
      const fl=r.fleece&&r.fleece[tones[L[D.indexOf(m)].t]];if(fl){const f=fl[0],q=noise(x/f+7,y/f+3,z/f+5)*.65+noise(x/f*2.1,y/f*2.1+9,z/f*2.1)*.35,u=(q-.35)*fl[1];for(let v=0;v<3;v++)pos[i*3+v]+=G[v]*u;lump[i]=q}
      if(bel){const q=smooth(-G[1],bel.a,bel.b)*.9;for(let u=0;u<3;u++)c[u]+=(bel.c[u]-c[u])*q}
      /* markings: patches as on a cow, or stripes as on a tabby cat */
      for(const[kind,tone,o]of r.marks||[]){if(o.only&&!o.only.includes(tones[L[D.indexOf(m)].t]))continue;const u=hex(r.tones[tone]);let q;if(kind==='patches'){const f=o.size;q=smooth(noise(x/f+o.seed,y/f*.8,z/f+(z>0?9:0))+.35*noise(x/f*2.3+4,y/f*2.3,z/f*2.3+o.seed)-.175,o.cut-.02,o.cut+.02)}else{const a=x*Math.cos(o.lean||0)+y*Math.sin(o.lean||0);q=smooth(Math.sin(a/o.gap*6.283+2.2*noise(x/o.gap*.5,y/o.gap*.35,z/o.gap*.5)),o.cut??.1,(o.cut??.1)+.5)*(o.share||.8)*(o.round?1:smooth(G[1],-.6,.1))}for(let v=0;v<3;v++)c[v]+=(u[v]-c[v])*q}
      /* the pleats under a whale's throat */
      if(r.grooves&&y<r.grooves.below+.25){const g=r.grooves,a=Math.abs(((Math.atan2(z,-y)*1.6/g.gap)%1+1)%1-.5)*2,q=smooth(a,.55,.95)*smooth(x,g.from,g.from+2)*(1-smooth(x,g.to-.6,g.to))*smooth(-y,-g.below-.25,-g.below+.15)*.5;for(let v=0;v<3;v++)c[v]*=1-q}
      for(const p of paint){const q=1-smooth(Math.hypot((x-p.x)/p.r,(y-p.y)/p.ry,(z-p.z)/p.rz),1-p.soft,1+p.soft);if(q)for(let u=0;u<3;u++)c[u]+=(p.c[u]-c[u])*q}
      for(const[X,Y,Z,s]of rims){const q=.8*(1-smooth(Math.hypot(x-X,y-Y,z-Z)/s,1.05,1.9));if(q>0)for(let u=0;u<3;u++)c[u]*=1-q}
      const S=[...W].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=S.reduce((s,q)=>s+q[1],0);S.forEach(([b,w],j)=>{si[i*4+j]=b;sw[i*4+j]=w/sum});
      /* skin in a fold gets less light from around it */
      let ao=0;mid.L||(mid.L=P.filter(p=>one(p,mid.x,mid.y,mid.z)<top*.24+R+p.k));for(let s=1;s<=4;s++){const l=top*.028*s*s*.5,q=field(mid.L,[],x+G[0]*l,y+G[1]*l,z+G[2]*l);ao+=Math.max(0,l-q)/l*[0,.34,.28,.2,.18][s]}const g=(1-.6*Math.min(1,ao))*(lump&&lump[i]?.8+.7*lump[i]:1);for(let u=0;u<3;u++)col[i*3+u]=c[u]*g}
    /* eyes and thin lines, such as a mouth, are moved onto the skin nearest to where they were put */
    const onto=(q,sink=0)=>{let[x,y,z]=q;for(let i=0;i<8;i++){const d=field(P,C,x,y,z);grad(P,C,x,y,z);x-=G[0]*(d+sink);y-=G[1]*(d+sink);z-=G[2]*(d+sink)}return[x,y,z]};
    const eyes=(r.eyes||[]).map(([b,x,y,z,s,c,slit])=>[b,...onto([x,y,z],s*.68),s,c,slit,[...G]]),lines=(r.lines||[]).map(([b,c,w,Q])=>[b,c,Q.flatMap((q,i)=>{if(i===Q.length-1)return[[...onto(q,w*.7),w*.4]];const N=Q[i+1];return[0,1,2,3].map(t=>[...onto(q.map((v,j)=>v+(N[j]-v)*t/4),w*.7),i||t?w:w*.4])})]);
    /* loose hairs: [bone, tone, how many, length, thickness, only near this point [x, y, z, reach]] */
    const hairs=[];for(const[name,tone,N,len,th,[X,Y,Z,reach]]of r.hairs||[]){const H=[],near=[];for(let i=0;i<n;i++)if(Math.hypot(pos[i*3]-X,pos[i*3+1]-Y,pos[i*3+2]-Z)<reach)near.push(i);for(let q=0;q<N&&near.length;q++){const i=near[Math.floor(hash(q,1,3)*near.length)],j=a=>(hash(q,a,7)-.5)*.7;H.push(pos[i*3],pos[i*3+1],pos[i*3+2],nor[i*3]+j(1)-.25,nor[i*3+1]+j(2),nor[i*3+2]+j(3),len*(.55+.6*hash(q,5,2)))}hairs.push([name,r.tones[tone],th,H])}
    return{hairs,eyes,lines,pos:new Float32Array(pos),nor,col,idx:new Uint32Array(idx),si,sw,bones}};
})();
if(typeof document==='undefined'&&typeof self!=='undefined'&&typeof importScripts==='function')onmessage=async e=>{const[id,url]=e.data;try{const r=await(await fetch(url)).json();/* a rough one at once, then the finished one */for(const c of[2.2,1]){const m=SCULPT({...r,cell:r.cell*c});postMessage([id,r,m,c===1],[m.pos,m.nor,m.col,m.idx,m.si,m.sw].map(a=>a.buffer))}}catch(x){postMessage([id,null,String(x)])}};
