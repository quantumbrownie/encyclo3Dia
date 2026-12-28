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
  /* a variable every function of a program can see. three.js would drop it when it's only read in another function */
  const prop=(type,name)=>{const p=T.property(type,name);p.isDeadCode=()=>false;p.generate=b=>b.getPropertyName(b.getVarFromNode(p,name,type,undefined,false,false,undefined,'private'));return p};
  /* one GLSL program as a function that runs its main(), given what its names stand for */
  const read=src=>{let r=parsed.get(src);if(r)return r;const names={uniform:{},varying:{},attribute:{}};
    let s=src.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'').replace(/#(include|extension)[^\n]*/g,'').replace(/precision \w+ \w+;/g,'').replace(/\b(highp|mediump|lowp)\s+/g,'');
    s=s.replace(/\b(uniform|varying|attribute)\s+(\w+)\s+([^;]+);/g,(m,q,t,l)=>{for(const n of l.split(',')){const[,k,c]=n.trim().match(/^(\w+)(?:\[(\w+)\])?$/);names[q][k]={t,n:c}}return''});
    /* the reader of GLSL needs the declarations for textures only, and gets everything else as plain names */
    const decl=Object.entries(names.uniform).filter(([,x])=>/^sampler/.test(x.t)).map(([k,x])=>`uniform ${x.t} ${k};\n`).join('');
    const w=new Writer();let js=new THREE.Transpiler(new THREE.GLSLDecoder(),w).parse(decl+brace(s));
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
  THREE.Camera.prototype.updateProjectionMatrix=THREE.Camera.prototype.updateProjectionMatrix||function(){};
  /* SECTION.coat changes the program of a standard material by swapping lines of GLSL. This gives it a short program with the same lines, and hands the results to the material */
  const coat=m=>{const s={uniforms:{},fragmentShader:'void main() {\nvec4 diffuseColor=q_base;\n#include <map_fragment>\nvec3 totalEmissiveRadiance=vec3(0.);\n#include <emissivemap_fragment>\ngl_FragColor=diffuseColor;q_glow=totalEmissiveRadiance;}'};m.onBeforeCompile(s);delete m.onBeforeCompile;
    const F=read('varying vec2 vMapUv;'+s.fragmentShader.replace('float q_wet=0.,q_fog=0.;','q_wet=0.;q_fog=0.;').replace(/#(ifdef|endif)[^\n]*/g,'')),has={};
    if(/\bmap\b/.test(F.js))has.map=input('map',{t:'sampler2D'},{value:m.map},null,()=>m.map||blank);
    for(const[k,x]of Object.entries(F.names.uniform)){const u=s.uniforms[k];has[k]=input(k,x,u,()=>u.value,/^sampler/.test(x.t)?()=>u.value||blank:null)}
    const wet=prop('float','q_wet_'),fog=prop('float','q_fog_'),glow=prop('vec3','q_glow_'),col=prop('vec4','q_color_');
    m.colorNode=T.Fn(()=>{const now={...has,q_wet:wet,q_fog:fog,q_glow:glow,gl_FragColor:col};own(now,'vMapUv','vec2',T.uv());own(now,'q_base','vec4',T.vec4(T.materialColor.rgb,1));run(F,now)();return col})();
    m.roughnessNode=T.mix(T.materialRoughness,.34,wet);m.normalNode=T.normalize(T.mix(T.materialNormal,T.normalView,T.max(wet,fog)));m.emissiveNode=T.materialEmissive.add(glow);m.customProgramCacheKey=()=>'coat'+m.id};
  THREE.ShaderMaterial=ShaderMaterial;THREE.RawShaderMaterial=ShaderMaterial;THREE.Points=Points;THREE.WebGLRenderTarget=THREE.RenderTarget;
  /* the renderer needs a moment to get hold of the graphics chip. Until then nothing is drawn */
  const renderer=canvas=>{const R=new THREE.WebGPURenderer({canvas,antialias:true,alpha:false,forceWebGL:/gpu=webgl/.test(location.search)});R.extensions={has:()=>false};R.on=false;R.init().then(()=>{R.on=true;self.dispatchEvent(new Event('redraw'))},e=>{console.error(e)});
    const draw=R.render.bind(R),wipe=R.clearDepth.bind(R),clear=R.clear.bind(R);let fresh=false;
    /* a test browser without a graphics chip can't show a WebGPU canvas, so tests set GPU_SHOT and read the picture from memory */
    if(self.GPU_SHOT){const aim=R.setRenderTarget.bind(R),size=R.setSize.bind(R),rt=new THREE.RenderTarget(4,4,{samples:4});R.setRenderTarget=t=>aim(t||rt);R.setSize=(w,h,q)=>{size(w,h,q);rt.setSize(w,h)};aim(rt);R.shot=async()=>({w:rt.width,h:rt.height,d:await R.readRenderTargetPixelsAsync(rt,0,0,rt.width,rt.height)})}
    /* clearing by itself would be a pass of its own, so it waits for the next drawing */
    /* WebGPU cuts whole groups, not single materials */
    const knife=new THREE.ClippingGroup();R.clippingPlanes=[];
    R.clearDepth=()=>{fresh=true};R.render=(s,c)=>{if(!R.on)return;const all=R.clippingPlanes,G=s===scene?root.children[0]:null,one=G&&G.userData.m?.[0]?.[0].clippingPlanes,cut=G&&(all.length||one);if(cut){knife.clippingPlanes=all.length?all:one;knife.clipIntersection=!all.length;knife.children=[G];knife.parent=root;root.children[0]=knife}R.autoClearDepth=fresh;R.autoClearColor=false;R.autoClearStencil=false;R.autoClear=fresh;fresh=false;draw(s,c);if(cut)root.children[0]=G};R.clear=(...a)=>{if(R.on){fresh=false;clear(...a)}};return R};
  return{renderer,read,run,coat}})();
