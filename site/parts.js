/* Words that point at parts. In a section with a scene (ideas.js), some words name something in the 3D view. Pointing at one, or pressing it, fades everything else back.
   Pressing keeps it that way until it is pressed again, or the reader moves on, presses Escape or presses an empty place in the view.
   A page says which words, in its scene settings:
     points  {section title: {words as written there: part, ...}, ...}. Only the first place they appear is used. They don't become links to other pages as well
   A scene says what its parts are:
     parts   {part: 0, ...}, or {part: [from, to], ...} where it is only there for some of the time. The scene then winds to those seconds, and waits at the end of them
     loop    how many seconds the scene takes before it starts again, where parts have times
   In draw, before put, PARTS.light(o, group, {part: [the objects it is made of], ...}) fades the rest. PARTS.tint(part, colour) gives the colour for a name in the view,
   and PARTS.jump(part) makes that name press the word. shuttle.js has examples. */
const PARTS={
  on:null/* the part picked out, */,idea:''/* the scene it is in */,held:false,k:0/* how far the rest has faded, 0 to 1 */,w:{}/* the same for each part */,map:null/* what each part is made of, in the scene last faded */,n:0/* how many times this has changed */,FADE:.9,
  /* the words of a section, with the ones that name a part marked. link does the same for links */
  words(e,s,link){const P=e.points&&e.points[s.name];if(!P)return link(s.text);let t=s.text,out='';
    for(const[w,p,i]of Object.entries(P).map(([w,p])=>[w,p,s.text.indexOf(w)]).filter(q=>q[2]>=0).sort((a,b)=>a[2]-b[2])){const j=i-(s.text.length-t.length);if(j<0)continue;out+=(j?link(t.slice(0,j)):'')+`<span class="part" role="button" tabindex="0" aria-pressed="false" aria-describedby="parthint" data-part="${esc(p)}">${esc(w)}</span>`;t=t.slice(j+w.length)}
    return out+(t?link(t):'')},
  spec(){const I=cur&&cur.idea&&IDEAS[cur.idea];return I&&I.parts&&this.on in I.parts&&this.idea===cur.idea?I:null},
  set(part,held){if(part===this.on&&held===this.held)return;this.on=part;this.held=!!part&&held;this.idea=part?cur.idea:'';this.n++;for(const q of document.querySelectorAll('.part')){const on=!!part&&q.dataset.part===part&&this.here(q);q.classList.toggle('lit',on);q.setAttribute('aria-pressed',on&&this.held)}dirty=true},
  clear(){if(this.on)this.set(null,false)},
  /* is this word in the section that the view is showing? */
  here:q=>+q.closest('section').dataset.s===SECTION.at&&!!cur&&LIVES.now===LIVES.k,
  press(q){const p=q.dataset.part;this.next=null;if(this.here(q))return this.held&&this.on===p?this.clear():this.set(p,true);
    /* a word further up or down the page: go to its scene first */
    SECTION.go(+q.closest('section').dataset.s);this.next=q},
  jump(part){return{jump:()=>{if(this.held&&this.on===part)this.clear();else this.set(part,true)}}},
  /* before each frame. It also moves the scene's clock t, and gives it back */
  step(dt,t){const q=this.next;if(q&&(!q.isConnected||SECTION.at!==+q.closest('section').dataset.s))this.next=null;else if(q&&this.here(q)&&!fl){this.next=null;this.set(q.dataset.part,true)}
    const I=this.spec();if(this.on&&!I)this.clear();const f=(v,on)=>calm?+!!on:cl(v+(on?dt:-dt)/260);
    const k=f(this.k,this.on);if(k!==this.k){this.k=k;dirty=true}for(const p of new Set([...Object.keys(this.w),...this.on?[this.on]:[]])){const w=f(this.w[p]||0,p===this.on);if(w!==this.w[p])dirty=true;if(w)this.w[p]=w;else delete this.w[p]}
    const s=dt/1000,T1=I&&I.parts[this.on];if(!T1)return t+s;const u=t%I.loop,to=cl(u,...T1);return Math.abs(to-u)>.02?t+(to-u)*(1-Math.exp(-dt/130)):Math.min(t+s,t-u+T1[1])},
  /* the moment to show where the reader has asked for less movement */
  still(I){const T1=this.spec()===I&&I.parts[this.on];return T1?cl(I.still,...T1):I.still},
  tint(part,c){if(!this.k)return c;const w=this.w[part]||0;return w>.5?'#ffd84a':this.k>.5?'#ffffff4d':c},
  /* how strongly to draw a part: 1 as usual, 0 faded right back */
  shown(part){return 1-Math.max(0,this.k-(this.w[part]||0))},
  /* Fade everything in G but the part picked out. A faded thing is drawn after the rest and with a thin copy of its material, because several parts can share one */
  light(o,G,map){if(o.e!==cur||!this.k){if(G.userData.faded){G.userData.faded=0;G.traverse(q=>{const s=q.userData.lit;if(s){q.material=s.m;q.renderOrder=s.r;q.onBeforeRender=s.b;q.onAfterRender=s.c}})}return}
    G.userData.faded=1;this.map=map;const of=new Map();for(const p in map)for(const q of map[p])if(q)of.set(q,[...of.get(q)||[],p]);const thin=G.userData.thin??=new Map();
    const go=(q,up)=>{const L=of.has(q)?[...up,...of.get(q)]:up;if(q.material){const s=q.userData.lit??={m:q.material,r:q.renderOrder,b:q.onBeforeRender,c:q.onAfterRender},m=s.m,d=1-Math.max(0,this.k-Math.max(0,...L.map(p=>this.w[p]||0)))*this.FADE,U=m.uniforms&&m.uniforms.a;
        q.renderOrder=s.r+(d<1?100:0);
        if(d===1){q.material=m;q.onBeforeRender=s.b;q.onAfterRender=s.c}
        else if(U){let was;q.onBeforeRender=()=>{was=U.value;U.value*=d;m.uniformsNeedUpdate=true};q.onAfterRender=()=>{U.value=was;m.uniformsNeedUpdate=true}}
        else{const key=m.uuid+L.join();let c=thin.get(key);if(!c){c=m.clone();c.transparent=true;c.onBeforeCompile=m.onBeforeCompile;if(Object.hasOwn(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;thin.set(key,c)}q.material=c;q.onBeforeRender=()=>{c.opacity=m.opacity*d}}}
      for(const k of q.children)go(k,L)};go(G,[])}};
{const P=document.getElementById('parts'),word=e=>e.target.closest&&e.target.closest('.part'),mouse=e=>e.pointerType==='mouse';
  P.addEventListener('pointerover',e=>{const q=mouse(e)&&word(e);if(q&&!PARTS.held&&PARTS.here(q)&&!fl)PARTS.set(q.dataset.part,false)});
  P.addEventListener('pointerout',e=>{if(mouse(e)&&word(e)&&!PARTS.held)PARTS.clear()});
  P.addEventListener('click',e=>{const q=word(e);if(q)PARTS.press(q)});
  P.addEventListener('keydown',e=>{const q=word(e);if(q&&(e.key==='Enter'||e.key===' ')){e.preventDefault();PARTS.press(q)}});
  addEventListener('keydown',e=>{if(e.key==='Escape')PARTS.clear()});
  /* a press on an empty place in the view. If something changed during the press, it was on a name, which has been dealt with */
  let down=null;const c=document.getElementById('c');c.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,PARTS.n]});c.addEventListener('click',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7&&PARTS.n===down[2])PARTS.clear()})}
