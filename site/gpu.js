/* The WebGPU version: makes the site's own drawing code run on three.js's WebGPU renderer. See "WebGPU" in docs/how-it-works.md.
   It loads after vendor/three.webgpu.min.js, in place of the WebGL three.js, and puts these in THREE:
   ShaderMaterial  reads a program written in GLSL and turns it into nodes, which three.js then writes as WGSL
   Points          WebGPU only has points of one pixel, so each point becomes a small square that faces the viewer
   WebGLRenderer   the WebGPU renderer, under the name the rest of the site knows */
THREE={...THREE};
const GPU=(()=>{
  const T=THREE.TSL,blank=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);blank.minFilter=blank.magFilter=THREE.LinearFilter;blank.needsUpdate=true;
  const TYPE={float:'float',int:'int',bool:'bool',vec2:'vec2',vec3:'vec3',vec4:'vec4',mat3:'mat3',mat4:'mat4'},parsed=new Map();
  /* three.js writes "vec3 a=b;" as a second name for b, so a change to b would change a too. Here it's a copy */
  class Writer extends THREE.TSLEncoder{constructor(){super();this.first=[]}
    emitVariables(node,first=true,top=node.parent?.isProgram){const next=node.next;node.next=null;let s;
      if(top&&node.linker.assignments.length){/* one that belongs to the whole program and changes */s=(first?'const ':'')+node.name+` = prop( '${node.type}', '${node.name}_' )`;if(node.value)this.first.push(`${node.name}.assign( ${this.emitExpression(node.value)} );`)}
      else{s=super.emitVariables(node,first);if(node.value&&!top)s=s.replace(/^((?:const )?\w+ = )([^]*)$/,(m,a,b)=>/^(true|false)$/.test(b)?a+`bool( ${b} ).toVar()`:a+`( ${b} ).toVar()`)}
      node.next=next;return next?s+', '+this.emitVariables(next,false,top):s}}
  /* what a loop repeats always gets braces, and a block by itself an if, because three.js can't read those */
  const brace=s=>{s=s.replace(/([;{}]\s*)\{/g,'$1if(1>0){');for(;;){const m=[...s.matchAll(/for\s*\([^()]*\)\s*(?=[^{\s])/g)].pop();if(!m)return s;const i=m.index+m[0].length;let j=s.indexOf(')',i)+1,d=0;
    for(;;j++){if(s[j]==='{')d++;if(s[j]==='}'&&!--d){j++;break}if(s[j]===';'&&!d){j++;break}}s=s.slice(0,i)+'{'+s.slice(i,j)+'}'+s.slice(j)}};
  /* WGSL can't hand a picture to a function, so a function that takes one is copied for each picture it's called with */
  const spread=s=>{for(;;){const m=s.match(/\b(\w+)\s+(\w+)\s*\(\s*sampler2D\s+(\w+)\s*,?([^)]*)\)\s*\{/);if(!m)return s;let j=m.index+m[0].length,d=1;const i=j;for(;d;j++)d+=s[j]==='{'?1:s[j]==='}'?-1:0;
    const body=s.slice(i,j),rest=s.slice(j),call=new RegExp(`\\b${m[2]}\\s*\\(\\s*(\\w+)\\s*,?`,'g'),each=[...new Set([...rest.matchAll(call)].map(c=>c[1]))];
    s=s.slice(0,m.index)+each.map(t=>`${m[1]} ${m[2]}_${t}(${m[4]}){${body.replace(new RegExp(`\\b${m[3]}\\b`,'g'),t)}`).join('\n')+rest.replace(call,(c,t)=>`${m[2]}_${t}(`)}};
  /* a variable every function of a program can see. three.js would drop it when it's only read in another function */
  const prop=(type,name)=>{const p=T.property(type,name);p.isDeadCode=()=>false;p.generate=b=>b.getPropertyName(b.getVarFromNode(p,name,type,undefined,false,false,undefined,'private'));return p};
  /* one GLSL program as a function that runs its main(), given what its names stand for */
  const read=src=>{let r=parsed.get(src);if(r)return r;const names={uniform:{},varying:{},attribute:{}};
    let s=src.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'').replace(/#(include|extension)[^\n]*/g,'').replace(/precision \w+ \w+;/g,'').replace(/\b(highp|mediump|lowp)\s+/g,'');
    s=s.replace(/\b(uniform|varying|attribute)\s+(\w+)\s+([^;]+);/g,(m,q,t,l)=>{for(const n of l.split(',')){const[,k,c]=n.trim().match(/^(\w+)(?:\[(\w+)\])?$/);names[q][k]={t,n:c}}return''});
    /* the reader of GLSL needs the declarations for textures only, and gets everything else as plain names */
    const decl=Object.entries(names.uniform).filter(([,x])=>/^sampler/.test(x.t)).map(([k,x])=>`uniform ${x.t} ${k};\n`).join('');
    const w=new Writer();let js=new THREE.Transpiler(new THREE.GLSLDecoder(),w).parse(decl+brace(spread(s)));
    const uses=[...js.matchAll(/^import \{([^}]*)\} from 'three\/tsl';/gm)].flatMap(m=>m[1].split(',').map(x=>x.trim())).filter(Boolean);
    js=js.replace(/^import[^\n]*\n/gm,'').replace(/^const gl_FragCoord = [^\n]*\n/gm,'').replace(/^const \w+ = texture\([^\n]*\n/gm,'').replace(/^export /gm,'');
    js=js.replace(/(?<![\w.)])(- )?(\d*\.\d+|\d+\.?)\.([a-z]\w*)\(/g,(m,a,n,f)=>`float( ${a||''}${n} ).${f}(`).replace(/\breturn;/g,'Return();').replace(/const main = [^\n]*\n/,m=>m+w.first.join('\n'));
    parsed.set(src,r={names,js,uses:[...new Set(uses)]});return r};
  const run=(r,has)=>{const all={prop,float:T.float,bool:T.bool,Return:T.Return,...has};for(const u of r.uses)if(!(u in all)&&T[u]!==undefined)all[u]=T[u];const k=Object.keys(all);try{return new Function(...k,r.js+'\nreturn main')(...k.map(n=>all[n]))}catch(e){e.message+='\n'+r.js;throw e}};
  /* three.js's own modelNormalMatrix is for the world, and GLSL programs expect the camera's */
  const mv=new THREE.Matrix4(),tilt=T.uniform(new THREE.Matrix3()).onObjectUpdate(({object:o,camera:c},n)=>n.value.getNormalMatrix(mv.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld)));
  /* materials with the same program share its nodes, and each node asks for its material's own value just before the material is drawn */
  const ids=new Map(),idOf=s=>{if(!ids.has(s))ids.set(s,ids.size);return ids.get(s)};
  const tmp=new THREE.Vector3(),plain=(v,t)=>v.isColor?tmp.set(v.r,v.g,v.b):v===0&&/vec|mat/.test(t)?new({vec2:THREE.Vector2,vec3:THREE.Vector3,vec4:THREE.Vector4,mat3:THREE.Matrix3,mat4:THREE.Matrix4}[t]):v;
  /* the node for one uniform. now(frame) gives its value just before each drawing */
  const input=(k,x,u,now,show,exact)=>{if(x.n){const list=v=>v.map(c=>c.isColor?new THREE.Vector3(c.r,c.g,c.b):c),n=T.uniformArray(list(u.value),x.t).setName('U_'+k),go=n.update.bind(n);n.updateType='object';n.update=f=>{n.array=list(now(f)||u.value);go(f)};return n}
    if(!show){const n=T.uniform(plain(u.value??0,x.t),TYPE[x.t]);n.onObjectUpdate(f=>plain(now(f)??0,x.t));return n}
    const n=T.texture(u.value||blank);n.mergeable=false;n.onObjectUpdate(show);if(!exact)return n;
    const size=T.uniform(new THREE.Vector2(1,1)).onObjectUpdate((f,z)=>{const i=show(f).image;return z.value.set(i.width,i.height)});return{sample:q=>n.load(T.ivec2(T.clamp(T.floor(q.mul(size)),T.vec2(0),size.sub(1))))}};
  /* functions inside a program can't see what comes in per corner or per pixel, so those go into variables first */
  const own=(has,k,type,from)=>{const p=prop(type,k+'_');p.assign(from);has[k]=p};
  class ShaderMaterial extends THREE.NodeMaterial{
    constructor(p={}){super();this.isGPUShader=true;const{vertexShader:v,fragmentShader:f,uniforms:u={},defines:d,extensions:x,...o}=p;this.uniforms=u;this.lights=false;this.fog=false;Object.defineProperty(this,'code',{value:[v,f]});this.clips=!!o.clipping;delete o.clipping;this.setValues(o)}
    static get type(){return'NodeMaterial'}
    customProgramCacheKey(){const s=this.code.join('|');return'glsl'+idOf(s)+(this.dots?'.':'')+(/uniform \w+ [^;]*\[/.test(s)?this.id:'')+this.exact()}
    /* pictures that must not be smoothed are read in another way, so a program is made again when such a picture arrives */
    exact(){let s='';for(const k in this.uniforms){const t=this.uniforms[k].value;if(t&&t.isTexture&&(t.type===THREE.FloatType||t.magFilter===THREE.NearestFilter))s+=k+' '}return s}
/* what a picture's node shows now. If the picture isn't the kind the program was made for, there's none until the next frame */
    show(k){const t=this.uniforms[k]?.value||blank;if(this.exact()===this.made)return t;if(this.vertexNode){this.vertexNode=this.fragmentNode=null;this.needsUpdate=true;self.dispatchEvent(new Event('redraw'))}return this.kind(k)?t:blank}
    kind(k){return(this.made||'').split(' ').includes(k)===this.exact().split(' ').includes(k)}
    setupClipping(b){const c=this.clips?super.setupClipping(b):null;if(c)b.stack.addToStack(c);return c}
    setup(b){if(/instanceMatrix/.test(this.code[0]))columns(b.object);if(!this.vertexNode)this.translate();this.made=this.exact();return super.setup(b)}
    translate(){const V=read(this.code[0]),F=read(this.code[1]),has={},U=this.uniforms;
      for(const[k,x]of Object.entries({...V.names.uniform,...F.names.uniform})){if(!U[k])U[k]={value:null};has[k]=input(k,x,U[k],f=>f.material.uniforms[k]?.value,/^sampler/.test(x.t)?(f=>f.material.show(k)):null,this.exact().split(' ').includes(k))}
      for(const[k,x]of Object.entries({...V.names.varying,...F.names.varying}))has[k]=T.varyingProperty(TYPE[x.t],'V_'+k);
      for(const[k,x]of Object.entries(V.names.attribute))has[k]=T.attribute(k,TYPE[x.t]);
      const sys={projectionMatrix:T.cameraProjectionMatrix,modelViewMatrix:T.modelViewMatrix,modelMatrix:T.modelWorldMatrix,viewMatrix:T.cameraViewMatrix,normalMatrix:tilt,cameraPosition:T.cameraPosition};
      const pos=prop('vec4','gl_Position_'),size=prop('float','gl_PointSize_'),col=prop('vec4','gl_FragColor_'),pc=T.varyingProperty('vec2','V_pointcoord');
      const at={position:'vec3',normal:'vec3',uv:'vec2'};for(const[k,x]of Object.entries(V.names.attribute))at[k]=TYPE[x.t];
      this.vertexNode=T.Fn(()=>{const now={...sys,...has,gl_Position:pos,gl_PointSize:size};
        for(const k in at)if(new RegExp('\\b'+k+'\\b').test(V.js))own(now,k,at[k],T.attribute(k,at[k]));
        if(/instanceMatrix/.test(V.js))own(now,'instanceMatrix','mat4',T.mat4(...[0,1,2,3].map(i=>T.attribute('im'+i,'vec4'))));run(V,now)();
        if(this.dots){const c=T.attribute('corner','vec3').xy;pc.assign(T.vec2(c.x.add(.5),T.float(.5).sub(c.y)));return T.vec4(pos.xy.add(c.mul(size).mul(2).div(T.screenSize).mul(pos.w)),pos.zw)}return pos})();
      this.fragmentNode=T.Fn(()=>{const now={...sys,...has,gl_FragColor:col};const uses=k=>new RegExp('\\b'+k+'\\b').test(F.js);
        if(uses('gl_PointCoord'))own(now,'gl_PointCoord','vec2',pc);if(uses('gl_FragCoord'))own(now,'gl_FragCoord','vec4',T.vec4(T.screenCoordinate.x,T.screenSize.y.sub(T.screenCoordinate.y),0,1));if(uses('gl_FrontFacing'))own(now,'gl_FrontFacing','bool',T.frontFacing);
        for(const[k,x]of Object.entries(F.names.varying))if(uses(k))own(now,k,TYPE[x.t],has[k]);run(F,now)();return col})();}
  }
  /* an attribute that uses another one's numbers, and is sent again whenever that one changes */
  const same=(to,a)=>Object.defineProperty(to,'version',{get:()=>a.version,set:v=>{a.version=v}});
  const square=new THREE.PlaneGeometry(1,1);
  class Points extends THREE.Mesh{
    constructor(g,m){const q=new THREE.InstancedBufferGeometry();q.index=square.index;q.setAttribute('corner',square.attributes.position);
      for(const k in g.attributes){const a=g.attributes[k];q.setAttribute(k,same(new THREE.InstancedBufferAttribute(a.array,a.itemSize,a.normalized),a))}
      const all=g.attributes.position.count;Object.defineProperty(q,'instanceCount',{get:()=>Math.min(all,g.drawRange.count),set(){}});q.setDrawRange=(a,n)=>g.setDrawRange(a,n);q.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);if(m.isGPUShader)m.dots=true;super(q,m);this.frustumCulled=false;this.isDots=true}
  }
  /* a drawing that asks for instanceMatrix gets its four columns as attributes */
  const columns=o=>{const g=o.geometry,m=o.instanceMatrix;if(g.attributes.im0||!m)return;const b=same(new THREE.InstancedInterleavedBuffer(m.array,16,1),m);b.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<4;i++)g.setAttribute('im'+i,new THREE.InterleavedBufferAttribute(b,4,i*4))};
  /* they are there from the start, because the second of two drawings with the same program gets it ready-made, without setup */
  class InstancedMesh extends THREE.InstancedMesh{constructor(g,m,n){super(g,m,n);if(m&&m.isGPUShader&&/instanceMatrix/.test(m.code[0]))columns(this)}}
  THREE.Camera.prototype.updateProjectionMatrix=THREE.Camera.prototype.updateProjectionMatrix||function(){};
  /* SECTION.coat changes the program of a standard material by swapping lines of GLSL. This gives it a short program with the same lines, and hands the results to the material */
  const coat=m=>{const s={uniforms:{},fragmentShader:'void main() {\nvec4 diffuseColor=q_base;\n#include <map_fragment>\nvec3 totalEmissiveRadiance=vec3(0.);\n#include <emissivemap_fragment>\ngl_FragColor=diffuseColor;q_glow=totalEmissiveRadiance;}'};m.onBeforeCompile(s);delete m.onBeforeCompile;
    const F=read('varying vec2 vMapUv;'+s.fragmentShader.replace('float q_wet=0.,q_fog=0.;','q_wet=0.;q_fog=0.;').replace(/#(ifdef|endif)[^\n]*/g,'')),has={};
    if(/\bmap\b/.test(F.js))has.map=input('map',{t:'sampler2D'},{value:m.map},null,()=>m.map||blank);
    for(const[k,x]of Object.entries(F.names.uniform)){const u=s.uniforms[k];has[k]=input(k,x,u,()=>u.value,/^sampler/.test(x.t)?()=>u.value||blank:null)}
    const wet=prop('float','q_wet_'),fog=prop('float','q_fog_'),glow=prop('vec3','q_glow_'),col=prop('vec4','q_color_');
    m.colorNode=T.Fn(()=>{const now={...has,q_wet:wet,q_fog:fog,q_glow:glow,gl_FragColor:col};own(now,'vMapUv','vec2',T.uv());own(now,'q_base','vec4',T.vec4(T.materialColor.rgb,1));run(F,now)();return col})();
    m.roughnessNode=T.mix(T.materialRoughness,.34,wet);m.normalNode=T.normalize(T.mix(T.materialNormal,T.normalView,T.max(wet,fog)));m.emissiveNode=T.materialEmissive.add(glow);m.customProgramCacheKey=()=>'coat'+m.id};
  THREE.ShaderMaterial=ShaderMaterial;THREE.RawShaderMaterial=ShaderMaterial;THREE.Points=Points;THREE.InstancedMesh=InstancedMesh;THREE.WebGLRenderTarget=THREE.RenderTarget;
  /* The page draws a frame in parts: the sky, then far things, then near things. three.js sends each part to the graphics chip as a job of its own,
     and every job loads and stores the whole picture. This joins the parts of a frame into one job, by standing between three.js and the device.
     Values are sent straight away but a job is drawn later, so when something a waiting job uses is about to change, that job goes first */
  const join=dev=>{const Q=dev.queue,make=dev.createCommandEncoder.bind(dev),send=Q.submit.bind(Q),parts=new WeakMap(),fmt=new WeakMap(),wipes=new Map();let job=null;
    const state=()=>({pipe:null,groups:[],vb:[],ib:null,view:null,cut:null,ref:null,mix:null});
    /* A job is noted down first and written when it's sent, because only then is it known whether the frame goes on in another one.
       If it doesn't, the four dots behind each pixel and their depth aren't kept: saving them took longer than drawing most pages */
    const note={};for(const k of['setPipeline','setBindGroup','setVertexBuffer','setIndexBuffer','setViewport','setScissorRect','setStencilReference','setBlendConstant','draw','drawIndexed','drawIndirect','drawIndexedIndirect','executeBundles'])note[k]=(...a)=>{job.list.push(k,a)};
    const start=d=>{job.d=d;job.list=[];job.used=new Set();job.pass=note;join.jobs++;queueMicrotask(last)};
    const flush=end=>{if(!job)return;const j=job,c=j.d.colorAttachments[0],z=j.d.depthStencilAttachment;job=null;if(c.resolveTarget)c.storeOp=z.depthStoreOp=end===true?'discard':'store';
      const enc=make(),p=enc.beginRenderPass(j.d),l=j.list;for(let i=0;i<l.length;i+=2)p[l[i]](...l[i+1]);p.end();send([enc.finish()])},last=()=>flush(true);
    /* there's no way to clear the depth in the middle of a job, so a triangle over the whole picture sets it to "far away" */
    const wipe=()=>{const c=job.d.colorAttachments[0].view,z=job.d.depthStencilAttachment.view,[f,n]=fmt.get(c),[df]=fmt.get(z),k=f+n+df;let w=wipes.get(k);
      if(!w){const module=dev.createShaderModule({code:'@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,1.,1.);}@fragment fn f()->@location(0) vec4f{return vec4f(0.);}'});
        wipes.set(k,w=dev.createRenderPipeline({layout:'auto',vertex:{module},fragment:{module,targets:[{format:f,writeMask:0}]},primitive:{topology:'triangle-list'},depthStencil:{format:df,depthWriteEnabled:true,depthCompare:'always'},multisample:{count:n}}))}
      job.pass.setPipeline(w);job.pass.draw(3)};
    /* what three.js draws into. If its job has gone already, it goes on in a new one that starts from the same picture */
    const pass=()=>{const s=state(),mine=job,use=b=>job.used.add(b),load=o=>{for(const k in o)if(/oadOp$/.test(k)&&o[k])o[k]='load'};
      const P=()=>{if(job===mine)return job.pass;flush();job=mine;load(job.d.colorAttachments[0]);load(job.d.depthStencilAttachment);start(job.d);const p=job.pass;
        if(s.view)p.setViewport(...s.view);if(s.cut)p.setScissorRect(...s.cut);if(s.ref!=null)p.setStencilReference(s.ref);if(s.mix)p.setBlendConstant(s.mix);if(s.pipe)p.setPipeline(s.pipe);s.groups.forEach((g,i)=>{if(g){p.setBindGroup(i,...g);(parts.get(g[0])||[]).forEach(use)}});s.vb.forEach((v,i)=>{if(v){p.setVertexBuffer(i,...v);use(v[0])}});if(s.ib){p.setIndexBuffer(...s.ib);use(s.ib[0])}return p};
      return{
      setPipeline(x){s.pipe=x;P().setPipeline(x)},setBindGroup(i,...g){s.groups[i]=g;P().setBindGroup(i,...g);(parts.get(g[0])||[]).forEach(use)},setVertexBuffer(i,...v){s.vb[i]=v;P().setVertexBuffer(i,...v);use(v[0])},setIndexBuffer(...v){s.ib=v;P().setIndexBuffer(...v);use(v[0])},
      setViewport(...v){s.view=v;P().setViewport(...v)},setScissorRect(...v){s.cut=v;P().setScissorRect(...v)},setStencilReference(v){s.ref=v;P().setStencilReference(v)},setBlendConstant(v){s.mix=v;P().setBlendConstant(v)},
      draw(...a){P().draw(...a)},drawIndexed(...a){P().drawIndexed(...a)},drawIndirect(...a){P().drawIndirect(...a)},drawIndexedIndirect(...a){P().drawIndexedIndirect(...a)},executeBundles(b){P().executeBundles(b)},pushDebugGroup(){},popDebugGroup(){},insertDebugMarker(){},end(){}}};
    dev.createCommandEncoder=o=>{let real=null,own=false;const R=()=>{if(!real){flush();real=make(o);own=true}return real};
      return new Proxy({},{get:(_,k)=>k==='beginRenderPass'?d=>{const c=d.colorAttachments[0],z=d.depthStencilAttachment;
          /* only parts of the main picture are joined. Everything else is a job of its own, in its place in the order */
          if(!c||!z||d.colorAttachments.length>1||d.timestampWrites||d.occlusionQuerySet||!fmt.has(c.view)||!fmt.has(z.view)||z.stencilLoadOp)return (join.jobs++,R().beginRenderPass(d));
          if(job&&job.c===c.view&&job.z===z.view&&c.loadOp==='load'){const[,,w,h]=fmt.get(c.view);job.pass.setViewport(0,0,w,h,0,1);job.pass.setScissorRect(0,0,w,h);if(z.depthLoadOp==='clear')wipe();return pass()}
          flush(c.loadOp==='clear'&&job&&job.c===c.view);job={d:{...d,colorAttachments:[{...c}],depthStencilAttachment:{...z}},c:c.view,z:z.view};start(job.d);return pass()}
        :k==='finish'?()=>own?real.finish():null:(...a)=>R()[k](...a)})};
    Q.submit=l=>{const real=l.filter(Boolean);if(real.length){flush();send(real)}};
    const before=(o,k,f)=>{const g=o[k].bind(o);o[k]=(...a)=>{f(...a);return g(...a)}};
    before(Q,'writeBuffer',b=>{if(job&&job.used.has(b))flush()});before(Q,'writeTexture',()=>flush());before(Q,'copyExternalImageToTexture',()=>flush());before(Q,'onSubmittedWorkDone',last);
    const group=dev.createBindGroup.bind(dev);dev.createBindGroup=d=>{const g=group(d);parts.set(g,d.entries.map(e=>e.resource&&e.resource.buffer).filter(Boolean));return g};
    const tex=dev.createTexture.bind(dev);dev.createTexture=d=>{const t=tex(d),view=t.createView.bind(t);if(d.usage&GPUTextureUsage.RENDER_ATTACHMENT)t.createView=v=>{const x=view(v);fmt.set(x,[t.format,t.sampleCount,t.width,t.height]);return x};before(t,'destroy',()=>flush());return t};
    const buf=dev.createBuffer.bind(dev);dev.createBuffer=d=>{const b=buf(d);before(b,'destroy',()=>flush());return b}};
  join.jobs=0;
  /* the renderer needs a moment to get hold of the graphics chip. Until then nothing is drawn */
  const renderer=canvas=>{const R=new THREE.WebGPURenderer({canvas,antialias:true,alpha:false,forceWebGL:/gpu=webgl/.test(location.search)});R.extensions={has:()=>false};R.on=false;R.init().then(()=>{if(R.backend.isWebGPUBackend){const dev=R.backend.device;/* WebGPU doesn't give the graphics chip back by itself, so engine.js offers to reload the page */dev.lost.then(()=>{R.on=false;canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))});if(!/gpu=parts/.test(location.search))join(dev)}R.on=true;self.dispatchEvent(new Event('redraw'))},e=>{console.error(e)});
    const draw=R.render.bind(R),wipe=R.clearDepth.bind(R),clear=R.clear.bind(R);let fresh=false;
    /* a test browser without a graphics chip can't show a WebGPU canvas, so tests set GPU_SHOT and read the picture from memory */
    if(self.GPU_SHOT){const aim=R.setRenderTarget.bind(R),size=R.setSize.bind(R),rt=new THREE.RenderTarget(4,4,{samples:4});R.setRenderTarget=t=>aim(t||rt);R.setSize=(w,h,q)=>{size(w,h,q);rt.setSize(w,h)};aim(rt);R.shot=async()=>({w:rt.width,h:rt.height,d:await R.readRenderTargetPixelsAsync(rt,0,0,rt.width,rt.height)})}
    /* clearing by itself would be a pass of its own, so it waits for the next drawing */
    /* WebGPU cuts whole groups, not single materials */
    const knife=new THREE.ClippingGroup();R.clippingPlanes=[];
    R.clearDepth=()=>{fresh=true};R.render=(s,c)=>{if(!R.on)return;const all=R.clippingPlanes,G=s===scene?root.children[0]:null,one=G&&G.userData.m?.[0]?.[0].clippingPlanes,cut=G&&(all.length||one);if(cut){knife.clippingPlanes=all.length?all:one;knife.clipIntersection=!all.length;knife.children=[G];knife.parent=root;root.children[0]=knife}R.autoClearDepth=fresh;R.autoClearColor=false;R.autoClearStencil=false;R.autoClear=fresh;fresh=false;draw(s,c);if(cut)root.children[0]=G};R.clear=(...a)=>{if(R.on){fresh=false;clear(...a)}};return R};
  return{renderer,read,run,coat,join}})();
