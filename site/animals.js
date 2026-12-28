/* Living animals: model "animal" shows a ready-made model, data/animals/<id>.glb, when its page has "glb",
   or a placeholder when its page has "soon". How to add another animal is in docs/how-it-works.md, under "Living animals". */
const ANIMAL={
  /* a model made or scanned by someone else. It is turned, set to its true length, and put with its feet on the ground */
  code(){return this.lib??=['gltf-loader','meshopt-decoder'].reduce((p,f)=>p.then(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/'+f+'.js';s.onload=ok;s.onerror=()=>no(Error('vendor/'+f+'.js'));document.head.append(s)})),Promise.resolve()).catch(x=>{this.lib=null;throw x})},
  async read(id){await this.code();const L=new THREE.GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);return new Promise((ok,no)=>L.load('data/animals/'+id+'.glb',ok,null,no))},
  async load(e){try{this.stand(e,await this.read(e.id))}catch(x){console.error('animal '+e.id+': '+(x?.message||x));this.soon(e,'The 3D model couldn’t load')}this.fade(e)},
  /* let the page fade everything in and out that was added after it opened */
  fade(e){const A=e.beast_,U=A.root.userData;A.G.traverse(q=>{const m=q.material;if(m&&!U.m.some(z=>z[0]===m))U.m.push([m,[m.opacity,m.transparent]])});U.a=-1;redraw()},
  stand(e,g){const A=e.beast_,o=g.scene,W=new THREE.Group(),[long,turn=0]=e.glb;W.add(o);W.rotation.y=turn;A.G.add(W);
    o.traverse(q=>{if(!q.isMesh)return;q.frustumCulled=false;for(const m of[q.material].flat()){for(const t of[m.map,m.emissiveMap])if(t){t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.needsUpdate=true}if(m.metalness!==undefined)m.metalness=0}});
    if(g.animations.length){A.mix=new THREE.AnimationMixer(o);A.clips={};for(const c of g.animations){const q=A.clips[c.name]=A.mix.clipAction(c);q.play();q.setEffectiveWeight(0)}A.act=e.moves[0][1];A.clips[A.act]?.setEffectiveWeight(1);A.mix.update(0)}
    const P=()=>{W.updateMatrixWorld(true);const inv=A.G.matrixWorld.clone().invert(),p=[],v=v3();o.traverse(q=>{if(!q.isMesh)return;q.skeleton?.update();const n=q.geometry.attributes.position,d=Math.max(1,Math.floor(n.count/6000));for(let i=0;i<n.count;i+=d){v.fromBufferAttribute(n,i);if(q.isSkinnedMesh)q.applyBoneTransform(i,v);v.applyMatrix4(q.matrixWorld).applyMatrix4(inv);p.push(v.x,v.y,v.z)}});return p};
    const B=new THREE.Box3().setFromArray(P()),S=B.getSize(v3()),c=B.getCenter(v3()),k=long/e.size/S.x;W.scale.setScalar(k);W.position.set(-c.x*k,e.deep?-c.y*k:-B.min.y*k,-c.z*k);
    A.dots=P();A.tall=S.y*k;if(e.on&&!e.deep&&!e.ground)this.shadow(A,A.dots);A.ready=A.done=1},
  /* the lower a part is, the darker and sharper its shadow */
  shadow(A,p){const S=1.6,w=256;A.shade.map=pic(w,w,x=>{const n=p.length/3,d=Math.max(1,Math.floor(n/5000));for(let i=0;i<n;i+=d){const y=Math.max(0,p[i*3+1]),R=(.02+.16*y)*w/S,f=.05/(1+y*14);x.globalAlpha=Math.min(1,f*1.6);x.drawImage(SHADE,(p[i*3]/S+.5)*w-R,(p[i*3+2]/S+.5)*w-R,R*2,R*2)}});A.shade.needsUpdate=true;mesh(A.G,new THREE.PlaneGeometry(S,S).rotateX(-Math.PI/2),A.shade,[0,.0015,0])},
  /* no model yet: a frame of the animal's true size, with a line of words that turns to face you */
  soon(e,say='3D model still to come'){const A=e.beast_,[x,y,z]=e.soon||[e.glb[0],e.glb[0]*.6,e.glb[0]*.35],k=1/e.size,G=A.now=new THREE.Group(),M=new THREE.LineBasicMaterial({color:'#e8d9b0',transparent:true,opacity:.8}),b=new THREE.EdgesGeometry(new THREE.BoxGeometry(x*k,y*k,z*k));G.position.y=e.deep?0:y*k/2;G.add(new THREE.LineSegments(b,M));
    const t=pic(1024,160,c=>{c.font='600 66px Archivo,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f4ead0';c.fillText(say,512,84,1000)}),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(.9,.9*160/1024,1);G.add(s);A.G.add(G);A.ready=A.done=1;A.tall=y*k},
  step(dt){const e=cur,A=e.beast_;if(e.model==='animal'&&A?.ready&&A.mix&&!document.hidden)this.move(e,dt)},
  /* the movements that came with a model: fade from one to the next. With reduced motion, each is one still pose */
  move(e,dt){const A=e.beast_;let turn=false;for(const n in A.clips){const q=A.clips[n],w=q.getEffectiveWeight(),go=n===A.act?1:0;if(w!==go){turn=true;q.setEffectiveWeight(calm?go:cl(w+Math.sign(go-w)*dt/450,0,1))}}if(calm){if(!turn)return;const q=A.clips[A.act];q.time=q.getClip().duration*(A.act===e.moves[0][1]?0:.3);A.mix.update(0)}else A.mix.update(dt/1000);dirty=true},
  /* a person of 1.7 m, to compare sizes with */
  async person(e,on){const A=e.beast_;A.who=!!on;ZT={L:on&&e.wide?e.L+lg(e.wide):e.L};if(A.p)A.p.visible=A.who;if(!on||A.p)return;const G=A.p=new THREE.Group();G.scale.setScalar(1/e.size);G.position.set(e.person[0]/e.size,(e.person[2]||0)/e.size,e.person[1]/e.size);A.G.add(G);
    try{G.add((await this.read('person')).scene);this.fade(e)}catch(x){console.error('animal person: '+(x?.message||x));A.G.remove(G);A.p=null}}};
CTL.animal={still:1,range:()=>null,get:()=>0,set:()=>['',''],rate:()=>0,views:e=>[...e.moves||[],...e.person?[['Beside a person','who']]:[]],view(v){const A=cur.beast_;if(!A)return;if(v[1]==='who')ANIMAL.person(cur,!A.who);else A.act=v[1];dirty=true}};
D.animal=(G0,e)=>{const G=new THREE.Group();G0.add(G);G.rotation.y=e.yaw??-.5;e.beast_={G,root:G0,shade:new THREE.MeshBasicMaterial({color:'#000',transparent:true,depthWrite:false,opacity:.75})};mesh(G,SPS,e.beast_.shade).scale.setScalar(1e-6);e.glb?ANIMAL.load(e):ANIMAL.soon(e)};
D.animal.base=0;
const SHADE=pic(64,64,x=>{const q=x.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#000');q.addColorStop(.4,'#000000a0');q.addColorStop(1,'#00000000');x.fillStyle=q;x.fillRect(0,0,64,64)}).image;
