/* Plain buildings, far around famous landmarks and in the middle of the mapped cities.
   data/skyline/<group>.json, one for landmarks near each other (blocks: "<group>" in their pages): at = latitude and longitude of its origin, c = pieces about 1 km across.
   A piece: x, y = its corner in metres east and north, q = step in metres, k = number of buildings, v = n base64 varints (zigzag). Each building is
   points x 2 + (1 if there is more), height, [base, holes], then the points as steps of q from the point before; each hole starts with its number of points. Heights are in half metres. p: tall ones are pyramids.
   City middles need no file of their own: in data/streets, z holds a height in metres for each outline in b. */
const BLOCKS={P:new Map(),todo:[],busy:0,mat:null,REACH:5000,
  /* one mesh from buildings [height, base, rings]; plan in steps of q metres, heights in half metres. Walls and roofs share their corners, so it stays small */
  mesh(B,q,pyr){let n=0,t=0;for(const[,,R]of B)for(const r of R){n+=r.length;t+=r.length*2}const P=new Int16Array(n*8),C=new Uint8Array(n*8),I=[];let o=0;
    const vert=(x,h,z,c,k)=>{P[o*4]=x;P[o*4+1]=h;P[o*4+2]=z;C[o*4]=c[0]*k;C[o*4+1]=c[1]*k;C[o*4+2]=c[2]*k;C[o*4+3]=255;return o++};
    for(const[h,b,R]of B){const p0=R[0][0],s=Math.abs(Math.sin((h*7+p0[0]*3+p0[1]*5+R[0].length)*12.9898)*43758.5453)%1,tall=cl((h-100)/200,0,1),l=255*(.8+.2*s),c=[(.80-.17*tall)*l,(.755-.075*tall)*l,(.685+.045*tall)*l];
      if(pyr&&h>45){const r=R[0],y=[214,184,128];let mx=0,mz=0;for(const v of r){mx+=v[0]/r.length;mz+=v[1]/r.length}const top=vert(mx,h,mz,y,1),o0=o;for(const v of r)vert(v[0],0,v[1],y,.85);r.forEach((v,j)=>I.push(o0+j,o0+(j+1)%r.length,top));continue}
      const o0=o,all=[];for(const r of R){const a=o,m=r.length;for(const v of r){vert(v[0],b,v[1],c,b?.84:.6);all.push(vert(v[0],h,v[1],c,.95))}for(let j=0;j<m;j++){const u=a+j*2,w=a+(j+1)%m*2;I.push(u,w,w+1,u,w+1,u+1)}}
      const r=R[0];if(R.length===1&&r.length===3){I.push(all[0],all[1],all[2]);continue}
      if(R.length===1&&r.length===4){let g=0;for(let j=0;j<4;j++){const a=r[j],b=r[(j+1)%4],d=r[(j+2)%4];g+=Math.sign((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0]))}if(Math.abs(g)===4){I.push(all[0],all[1],all[2],all[0],all[2],all[3]);continue}}
      const V=R.map(r=>r.map(v=>new THREE.Vector2(v[0],v[1])));for(const f of THREE.ShapeUtils.triangulateShape(V[0],V.slice(1)))I.push(all[f[0]],all[f[1]],all[f[2]])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P.subarray(0,o*4),4));g.setAttribute('color',new THREE.BufferAttribute(C.subarray(0,o*4),4,true));g.setIndex(o<65536?new THREE.BufferAttribute(new Uint16Array(I),1):new THREE.BufferAttribute(new Uint32Array(I),1));
    /* the fourth number only pads the memory, so the size is worked out here */
    const lo=v3(1e9,0,1e9),hi=v3(-1e9,0,-1e9);for(let i=0;i<o;i++){const x=P[i*4],y=P[i*4+1],z=P[i*4+2];if(x<lo.x)lo.x=x;if(x>hi.x)hi.x=x;if(z<lo.z)lo.z=z;if(z>hi.z)hi.z=z;if(y>hi.y)hi.y=y}const box=new THREE.Box3(lo,hi);g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    const m=new THREE.Mesh(g,this.mat||(this.mat=mat('#fff',{vertexColors:true,roughness:.9,flatShading:true,side:THREE.DoubleSide})));m.scale.set(q,.5,q);return m},
  read(d){const a=BLD.nums(d.v,d.n),B=[];let i=0,x=0,z=0;for(let n=0;n<d.k;n++){const f=a[i++],h=a[i++],R=[];let b=0,H=0;if(f&1){b=a[i++];H=a[i++]}for(let r=0;r<=H;r++){const m=r?a[i++]:f>>1,p=[];for(let j=0;j<m;j++){x+=a[i++];z-=a[i++];p.push([x,z])}R.push(p)}B.push([h,b,R])}return B},
  /* a new place: pieces are built one at a time, nearest first, so the view never stops */
  open(key,at){const S=new THREE.Group(),G=new THREE.Group(),f=surface(BY.earth,at[0],at[1]);G.add(S);G.userData={m:[],a:-1};const T={key,S,G,f,at,on:[]};this.P.set(key,T);if(this.P.size>3){const o=[...this.P.values()].sort((a,b)=>(a.used||0)-(b.used||0)).find(q=>q!==T&&q.used);if(o){this.P.delete(o.key);this.todo=this.todo.filter(q=>q.T!==o);for(const m of o.S.children)m.geometry.dispose()}}return T},
  work(){if(this.busy||!this.todo.length)return;this.busy=1;setTimeout(()=>{this.busy=0;const t0=performance.now();do{let k=0,b=1e99;this.todo.forEach((q,i)=>{const e=q.T.eye||[0,0],d=(q.x-e[0])**2+(q.z-e[1])**2;if(d<b){b=d;k=i}});const q=this.todo.splice(k,1)[0];if(!q)break;const m=q.make();m.position.set(q.x0??q.x,-(q.x*q.x+q.z*q.z)/2/6371000,q.z0??q.z);m.userData.t=performance.now();q.T.S.add(m);if(!q.T.G.userData.m.length)q.T.G.userData.m=[[m.material,[1,false]]]}while(performance.now()-t0<7);dirty=true;this.work()},0)},
  far(f){let T=this.P.get(f);if(T)return T;T={key:f,bad:0};this.P.set(f,T);fetch('data/skyline/'+f+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{const T=this.open(f,d.at);for(const c of d.c)this.todo.push({T,x:c.x+500,z:-c.y-500,x0:c.x,z0:-c.y,make:()=>this.mesh(this.read(c),c.q,c.p)});dirty=true}).catch(()=>setTimeout(()=>{this.P.delete(f);dirty=true},8000));return T},
  /* the middle of a city, from its street map. A page with clear: [near, far] draws its own launch pad: buildings within near metres of it are left out, and out to far metres those over 40 m */
  middle(f,i,q){const key=f+'/'+i,T0=this.P.get(key);if(T0)return T0;const T=this.open(key,[q.y,q.x]),o=q.h*111195,cell=new Map(),H=CITY.nums(q.z),own=ENT.filter(e=>e.clear).map(e=>[(e.on[2]-q.x)*Math.cos(q.y*rad)*111195+o,(q.y-e.on[1])*111195+o,...e.clear]);let k=0;
    CITY.rings(q.b,r=>{const h=H[k++]*2;if(!(h>0)||r.length<3||own.some(([x,z,d,D])=>r.some(p=>Math.hypot(p[0]-x,p[1]-z)<(h>80?D:d))))return;const x=Math.floor((r[0][0]-o)/700),z=Math.floor((r[0][1]-o)/700),c=x+','+z;if(!cell.has(c))cell.set(c,[x*700,z*700,[]]);const[X,Z,L]=cell.get(c);L.push([h,0,[r.map(p=>[p[0]-o-X,p[1]-o-Z])]])});
    for(const[X,Z,L]of cell.values())this.todo.push({T,x:X+350,z:Z+350,x0:X,z0:Z,make:()=>this.mesh(L,1)});return T},
  /* which places to show: around the landmark in view, or else the city middle */
  pick(relB){const E=BY.earth,m=10**L,at=(la,lo)=>relB(E.b.clone().addScaledVector(onBall(la,lo).applyQuaternion(E.q),E.size/2)).length()*m;let b=null,d0=1e99;
    for(const e of ENT)if(e.blocks){const d=e===cur?0:at(e.on[1],e.on[2]);if(d<d0){d0=d;b=e}}
    if(b&&d0<this.REACH*.8)return[()=>this.far(b.blocks)];const o=[];
    if(CITY.list)for(const[f,,a,n,C]of CITY.list){const p=CITY.P.get(f);if(!p||!p.c)continue;C.forEach(([y,x,h],i)=>{if(p.c[i].z&&at(y,x)<h*111195*1.5+m*.5)o.push(()=>this.middle(f,i,p.c[i]))})}
    if(!o.length&&b&&d0<this.REACH*1.3)o.push(()=>this.far(b.blocks));return o},
  /* the streets rise out of the map as you come close */
  rise(relB,s){const e=cur&&cur.blocks?cur:null,a=Math.max(3.75,e?e.L+.3:0),k=1-ss(L,a,a+.4);if(k<.01||L<2.2&&(cur.solo||fl&&fl.from.solo)||!isHome(foc())&&!(fl&&isHome(fl.from))||cur.time||cur.globe||cur.deep)return;
    for(const go of this.pick(relB)){const T=go(),now=performance.now();if(!T.G)continue;T.used=now;const p=relB(T.f.b),c=p.clone().negate().multiplyScalar(1/s).applyQuaternion(T.f.q.clone().invert());T.eye=[c.x,c.z];this.work();if(!T.S.children.length)continue;
      for(const m of T.S.children){const u=calm?1:cl((now-m.userData.t)/900,0,1);if(u<1)flowing=1;m.scale.y=.5*Math.max(.004,k*(1-(1-u)**3))}
      if(!BLD.f)R.clearDepth();BLD.f=1;const h=hemi.intensity;hemi.intensity=.5;put(T.G,p,s,1,0,T.f.q);hemi.intensity=h}}};
