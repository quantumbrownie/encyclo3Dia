/* How pictures and lists arrive, so that the page neither waits nor stops for them. See "Loading" in docs/how-it-works.md.
   Every THREE.TextureLoader goes through PIC. A picture is unpacked away from the page's own thread and handed over one per frame,
   and what the reader is looking at comes before everything else. */
const PIC={on:false,busy:0,quiet:[],wait:[],done:[],calm:[],have:new Set(),low:false,
  /* some old browsers ignore the wish to turn a picture upside down, so try it on two dots */
  can:(async()=>{try{const c=document.createElement('canvas');c.width=1;c.height=2;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#f00';x.fillRect(0,0,1,1);const b=await createImageBitmap(await new Promise(ok=>c.toBlob(ok)),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});x.clearRect(0,0,1,2);x.drawImage(b,0,0);return x.getImageData(0,0,1,2).data[4]===255}catch{return false}})(),
  async unpack(u){const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return createImageBitmap(await r.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})},
  /* put an unpacked picture in a texture. Its memory is given back once it is on the graphics chip, and only its size is kept */
  fill(t,b){const{width,height}=b;t.image=b;t.flipY=false;t.onUpdate=()=>{t.onUpdate=null;b.close();t.image={width,height}};t.needsUpdate=true;dirty=true},
  ask(q){if(q.low&&(!this.on||this.busy||this.wait.length>1)){this.quiet.push(q);return}
    const end=()=>{q.low?this.wait.splice(this.wait.indexOf(q),1):this.busy--;this.next()};
    q.low?this.wait.push(q):this.busy++;
    this.can.then(ok=>ok?this.unpack(q.u):Promise.reject()).then(b=>{this.done.push(()=>{this.fill(q.t,b);this.have.add(q.t);q.t.userData.from=q.u;q.t.addEventListener('dispose',()=>this.drop(q.t));end();q.ok&&q.ok(q.t)});this.hand()},
      /* the plain way, for older browsers and for a picture that failed */
      ()=>this.plain(q.u,q.t,t=>{end();q.ok&&q.ok(t)},x=>{end();q.no&&q.no(x)}))},
  next(){if(this.busy)return;for(const f of this.calm.splice(0))f();while(this.on&&this.quiet.length&&this.wait.length<2)this.ask(this.quiet.shift())},
  /* a page is opening whose pictures were waiting at the back of the line */
  lift(G){const T=new Set();for(const[m]of G.userData.m||[]){for(const k in m)if(m[k]&&m[k].isTexture)T.add(m[k]);for(const k in m.uniforms){const v=m.uniforms[k].value;if(v&&v.isTexture)T.add(v)}}
    const up=this.quiet.filter(q=>T.has(q.t));this.quiet=this.quiet.filter(q=>!T.has(q.t));for(const q of up){q.low=false;this.ask(q)}},
  /* the first page has asked for its pictures, so the others may join the line */
  begin(){if(this.on)return;this.on=true;this.next()},
  hand(){if(this.due)return;this.due=1;requestAnimationFrame(()=>{this.due=0;const f=this.done.shift();if(this.done.length)this.hand();if(f)f()})},
  plain(u,t,ok,no){new THREE.ImageLoader().load(u,i=>{t.image=i;t.needsUpdate=true;ok(t)},undefined,no)},
  /* other files that the open page needs count as well */
  json(u){return this.hold(fetch(u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json()}))},
  hold(p){this.busy++;const end=()=>{this.busy--;this.next()};p.then(end,end);return p},
  /* resolves when nothing the reader is looking at is still on its way, or after so many milliseconds */
  rest(ms){return new Promise(ok=>{setTimeout(ok,ms);requestAnimationFrame(()=>requestAnimationFrame(()=>this.busy?this.calm.push(ok):ok()))})},
  /* A picture that was taken off the graphics chip is fetched again, from the browser's own store, the next time that something it belongs to is drawn */
  gone:new Set(),
  drop(t){t.version=0;t.image=null;t.onUpdate=null;this.gone.add(t)},
  want(t){if(!this.gone.delete(t))return;this.unpack(t.userData.from).then(b=>{this.done.push(()=>this.fill(t,b));this.hand()}).catch(()=>setTimeout(()=>{this.gone.add(t);dirty=true},5000))},
  see(G){for(const[m]of G.userData.m){for(const k in m)if(m[k]&&m[k].isTexture)this.want(m[k]);for(const k in m.uniforms){const v=m.uniforms[k].value;if(v&&v.isTexture)this.want(v)}}},
  again(){for(const t of this.have)this.drop(t)}};
/* keep: the page itself reads this picture's dots, so it has to stay a plain picture */
THREE.TextureLoader.prototype.load=function(u,ok,on,no){const t=new THREE.Texture();u=(this.path||'')+u;if(this.keep)PIC.plain(u,t,q=>ok&&ok(q),no);else PIC.ask({u,t,ok,no,low:PIC.low||this.low});return t};

/* Scenes that only a few pages show have a file each, which comes when such a page opens. The build works out which files a page needs (e.js, from tools/code.mjs),
   and writes them into that page's own address, so there they are here from the start */
const CODE={from:document.currentScript.src.replace(/[^/]*$/,''),here:new Map(),
  has(e){return!e||!e.js||e.js.every(f=>this.here.get(f)===1||!this.here.has(f)&&document.querySelector(`script[data-code="${f}"]`)&&this.here.set(f,1))},
  one(f){const w=this.here.get(f);return w||new Promise((ok,no)=>{const s=document.createElement('script');s.src=this.from+f+'.js';s.async=false;/* in the order they were asked for */s.onload=()=>{this.here.set(f,1);dirty=true;ok()};s.onerror=()=>{this.here.delete(f);s.remove();no(Error(f+'.js did not load'))};document.head.append(s)})},
  get(e){return this.has(e)?Promise.resolve():Promise.all(e.js.map(f=>{const w=this.one(f);if(w!==1){this.here.set(f,w)}return w}))}};
