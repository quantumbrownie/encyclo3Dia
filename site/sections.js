/* Sections of a page, such as Earth's atmosphere, oceans and mantle. Reading down to one changes the 3D view.
   A page file sets them up with "## Title | show", where show is one of:
     inside  cut the world open. The page needs inside: [[name, outer radius in km, colour], ...] from the centre out
     flow    the same cut, showing plumes: [[side, latitude at the core, latitude at the top], ...] and
             slabs: [[side, latitude where the plate sinks, latitude where it ends, depth in km], ...]
     provinces  the same cut, showing provinces: [[name, small print, side, south, north, height in km], ...]
             A side is "west" or "east". These need slice: [longitude in the middle, half the angle taken out], which fixes where the cut is
     gases   a pie chart of the air. The page needs gases: [[name, percent], ...], and the view marks 100 km up
     heights colours the world by height. The page needs heights: {img, knots: [[grey, metres], ...]}
     sea     fills the low ground with water. It needs heights as well, and sea: the level in metres
     dust    covers the world in a dust storm. The page needs dust: a colour
     moons   steps back to show the moons going round. The page needs moons, from pages with this one as their parent
     clear   thins the haze or cloud away, to show the ground. The page needs under: a picture of the whole ground in site/img
     vents   the same cut as inside, with warm water rising. The page needs vents: [[side, latitude], ...] and slice
     winds, cap, storm, scars, field, aurora, rings, jets, trail  mostly for giant planets and their moons: see giant.js
     spot    a dark storm that comes, drifts and fades: see giant.js
     lava, tide, home, race, echo, beside  for moons: see moons.js
     seasons a year of sunlight. laps  a moon going round its planet: see paths.js
     magnetosphere  steps back to show the space that Earth's magnetic field controls: see magnet.js
     heat, day, umbra, tail, crash  for small, solid worlds: see rocky.js
     any key of VIEWS, below: scenes that one page draws for itself, such as the Sun's (sun.js) and the heart's (heart.js)
     around  turns the world slowly, so that pins on every side come past
     any key of LAYERS in app.js, which is switched on while that section is being read
   Three more settings work with any section, with or without something to show, and are listed by its title:
     say     {title: small print, ...} takes the place of the usual small print
     look    {title: [latitude, longitude, width of the view in world widths], ...} turns the world and moves in or out.
              With null for the latitude and longitude, the world is left as it stands on its own page, which suits views from far away
     pins    {title: [[name, latitude, longitude], ...], ...} marks places. One with the name of a page opens it, and a page's id at the end does the same
   Nothing here is particular to Earth. */
const GAS={Hydrogen:'#4f9be8',Helium:'#f0b429',Nitrogen:'#338ced',Oxygen:'#e76624',Argon:'#00a888','Carbon dioxide':'#d28e05'},GASES=['#e24d8b','#0aac23','#9887ef','#eb6263'];
/* Scenes that a page draws for its own sections. A file loaded after this one adds them with SECTION.add({name: view, ...}). In each view:
     note   the small print under the section. Sections next to each other with the same view show it once
     still  the moment to show, in seconds, where the reader has asked for less movement
     aim    [latitude, longitude, distance from the centre in world radii]: look at this spot instead of the middle, once close enough. A 1 at the end does so from any distance
     shift  [x, y, z]: look at this point of the model instead of its middle, in model widths
     more   more(e) gives HTML to go under the note, such as buttons
     draw   the 3D part (over is drawn after it, for see-through things), and marks, the names and flat drawings over it. Both get o: o.p and o.d are the world's middle and size in the view, o.q its turn, o.a how strongly to draw,
            o.k how far the view has faded in, o.t seconds since it opened, o.scr, o.lab and o.pin, and o.at(x,y,z), a point of the view where the world is 1 across */
const VIEWS={};
const SECTION={e:null,at:-1,layer:null,show:null,t:0,open:0,air:0,C:null,K:null,time:0,flow:.6,prov:.6,turn:null,aim:0,mix:{heights:0,sea:0,dust:0,clear:0,winds:0,cap:0,storm:0,scars:0,field:0,aurora:0,rings:0,jets:0,trail:0,lava:0,tide:0,home:0,race:0,echo:0,beside:0,spot:0,seasons:0,laps:0,magnetosphere:0,heat:0,day:0,umbra:0,tail:0,crash:0},led:0,tip:null,pins:null,CUTS:['inside','flow','provinces','vents'],
  COATS:['heights','dust','under','winds','cap','storm','rings','jets','spot','close','hot','tide','heat','umbra'], /* settings that need the surface made ready */
  get cutting(){return this.CUTS.includes(this.show)},
  add(V){for(const k in V){VIEWS[k]=V[k];V[k].t=0;this.mix[k]=0}},
  /* is one of a page's own scenes on, or fading? Then the size rings and the slow swing of the view are left out */
  get own(){return!!this.e&&(this.show in VIEWS||Object.keys(VIEWS).some(k=>this.mix[k]>0))},
  WIDE:52*Math.PI/180, /* half the angle of the slice taken out */
  html(e,link){return(e.sections||[]).map((s,i)=>`<section data-s="${i}">${LIVES.above(e,s)}<h2><button type="button">${esc(s.name)}</button></h2><p>${PARTS.words(e,s,link)}</p>${e.stops?LIVES.below(e,s):s.show==='gases'?this.pie(e.gases):s.show==='heat'?`${ROCKY.key()}<p class="q">${esc((e.say||{})[s.name]||ROCKY.note.heat)}</p>`:e.say&&e.say[s.name]?`<p class="q">${esc(e.say[s.name])}</p>`:s.show==='inside'?'<p class="q">The cross section is drawn to scale'+(e.inside.some(q=>q[0]==='Crust')?', so the crust is only a thin line':'')+'. The colours are not real.</p>':s.show==='flow'?'<p class="q">A simplified drawing: the plumes and plates have typical shapes and places, not measured ones, and they move far faster here than in life.</p>':s.show==='provinces'?'<p class="q">Drawn from earthquake studies. The places and heights are approximate.</p>':s.show==='heights'?this.key(e.heights.knots,e.heights.scale):s.show==='sea'?`<p class="q">An imagined sea, filling today’s ground up to ${Math.abs(e.sea).toLocaleString('en')} m ${e.sea<0?'below':'above'} the average level. The ground has changed since, so the real shores would have differed.</p>`:s.show==='dust'?'<p class="q">An imagined storm, not a picture of a real one.</p>':s.show==='moons'?'<p class="q">The distances are to scale, but the moons are drawn as dots because they would be too small to see. They move thousands of times faster here than in life.</p>':s.show==='magnetosphere'?`<p class="q">${MAGNET.note}</p>`:PATHS.note[s.show]?`<p class="q">${PATHS.note[s.show]}</p>`:ROCKY.note[s.show]?`<p class="q">${ROCKY.note[s.show]}</p>`:VIEWS[s.show]?(s.show!==(e.sections[i-1]||{}).show?`<p class="q">${VIEWS[s.show].note}</p>`:'')+(VIEWS[s.show].more?VIEWS[s.show].more(e):''):GIANT.note[s.show]&&s.show!==(e.sections[i-1]||{}).show?`<p class="q">${GIANT.note[s.show]}</p>`:''}</section>`).join('')},
  /* colours for height, from the lowest ground to the highest, and what they mean */
  RAMP:[[-8000,'#1b0c41'],[-4000,'#6a176e'],[-1500,'#b5324f'],[1500,'#ed6925'],[5000,'#fbb61a'],[12000,'#fcffa4'],[21000,'#ffffff']],
  key(K,z=1){const lo=K[0][1],hi=K[K.length-1][1],km=v=>{const n=Math.round(Math.abs(v)/1000);return n?`${n} km ${v<0?'below':'above'}`:'Average level'},R=this.RAMP.map(r=>[r[0]*z,r[1]]).filter(r=>r[0]>=lo&&r[0]<=hi);return`<div class="ramp"><i style="background:linear-gradient(90deg,${R.map(r=>r[1]).join()})"></i><span>${km(R[0][0])}</span><span>${km(R[R.length-1][0])}</span></div><p class="q">Heights are measured from the average level. The colours are not real, and each covers a wider range the higher it goes.</p>`},
  pie(L){let sum=0,spare=0;const col=L.map(([n])=>GAS[n]||GASES[spare++%GASES.length]),ring=(v,from,c)=>`<circle r="25" pathLength="100" stroke="${c}" stroke-dasharray="${v} 100" stroke-dashoffset="${-from}"/>`;
    return`<figure class="pie"><svg viewBox="-51 -51 102 102" aria-hidden="true"><mask id="sweep" maskUnits="userSpaceOnUse" x="-51" y="-51" width="102" height="102"><circle class="sweep" r="25" pathLength="100" stroke="#fff"/></mask><g mask="url(#sweep)">${L.map(([,v],i)=>{const s=ring(v,sum,col[i]);sum+=v;return s}).join('')}</g></svg><table><caption>Share by volume</caption><tbody>${L.map(([n,v],i)=>`<tr><th scope="row"><i style="background:${col[i]}"></i>${esc(n)}</th><td>${v}%</td></tr>`).join('')}</tbody></table></figure>`},
  /* a new article is on the page */
  reset(){this.go(-1)},
  /* which section is being read: the line it has to cross moves down the panel as you scroll, so the last one can always be reached */
  read(){const P=$('panel'),room=P.scrollHeight-P.clientHeight,box=P.getBoundingClientRect(),top=Math.max(box.top,innerWidth>=820?$('top').getBoundingClientRect().bottom:0),line=top+(box.bottom-top)*(cur&&cur.stops?LIVES.line(P):cl(.25+P.scrollTop/Math.max(1,room))),L=[...$('parts').children];let i=-1;
    if(P.scrollTop>4)L.forEach((s,k)=>{if(s.getBoundingClientRect().top<line)i=k});
    if(i===L.length-1&&i>=0&&L[i].getBoundingClientRect().bottom<top+20)i=-1;
    for(const f of $('parts').querySelectorAll('.pie')){const b=f.getBoundingClientRect();if(b.top+b.height*.4<box.bottom&&b.bottom>top)f.classList.add('on')}
    this.go(i)},
  go(i){const s=i>=0&&cur&&cur.sections?cur.sections[i]:null;if(s&&cur.stops){this.at=i;[...$('parts').children].forEach((q,k)=>q.classList.toggle('on',k===i));return LIVES.go(s)}LIVES.go(null);if(i===this.at&&(!s||this.e===cur))return;const was=this.cutting;this.at=i;if(typeof SOUND!=='undefined')SOUND.stop();document.body.classList.toggle('cut',!!s&&(this.CUTS.includes(s.show)||s.show==='magnetosphere'));[...$('parts').children].forEach((q,k)=>q.classList.toggle('on',k===i));
    this.show=s?s.show:null;this.pins=s&&cur.pins&&cur.pins[s.name]||null;this.layer=s&&s.show in LAYERS?s.show:null;for(const q of $('layers').children)q.setAttribute('aria-pressed',layerOn(q.dataset.l));
    if(s){if(this.e!==cur){this.e=cur;this.t=this.open=this.air=0;for(const k in this.mix)this.mix[k]=0}if(this.cutting&&!this.open)this.C=null;if(s.show&&!this.cutting&&!was&&!fl&&Math.abs(L-cur.L)>.12)ZT={L:cur.L}}
    /* a cut in a fixed place turns to face you, and comes closer where the view is small */
    const v=s&&(s.show==='magnetosphere'?[0,0,MAGNET.wide()]:s.show==='seasons'?[0,0,PATHS.WIDE]:cur.look&&cur.look[s.name]);if(!s)this.pins=null;
    if(v){if(roam)fly(cur);const far=v[0]===null;this.turn=far?0:this.away(v[1]);this.tip=far?0:((FACE[cur.id]||[8,0])[0]-v[0])*rad;this.wide=this.across(v[2]||1.6);if(s.show==='magnetosphere')[this.turn,this.tip]=MAGNET.stand(cur,this.wide);if(s.show==='seasons')[this.turn,this.tip]=PATHS.stand(cur);if(s.show==='home')this.turn=this.away(180-MOONS.aside(cur,this.wide)/rad);this.aim=2;this.led=1;if(s.show in VIEWS)cur.min=Math.min(cur.min,this.wide-.3)}
    else if(this.led&&!this.cutting){this.led=0;if(this.e===cur&&!roam&&!fl){this.turn=this.tip=0;this.aim=0;ZT={L:cur.L}}}
    else if(this.cutting&&!was){if(this.led)this.tip=0;if(cur.slice&&roam)fly(cur);this.turn=cur.slice?this.away(cur.slice[0]):null;this.aim=1}
    else if(was&&!this.cutting){this.aim=0;if(this.e===cur&&!roam&&!fl){if(Math.abs(L-this.near())<.03)ZT={L:cur.L};if(cur.slice&&this.turn===null&&Math.abs(yaw-this.away(cur.slice[0]))<.02||this.turn!==null)this.turn=0}}dirty=true},
  away:lon=>{const a=(lon-(FACE[cur.id]||[8,0])[1])*rad;return Math.atan2(Math.sin(a),Math.cos(a))},
  /* how far out to stand to see this many world widths, also where the view is narrow */
  across(n){const k=V/Math.max(1,W-LX);/* from close by, unless a scene looks at a spot of its own, the ground fills the view, and should stay as big whatever the shape of the screen. The camera touches the ground at half a width over its distance, about a quarter on a computer */if(n<.5&&!(this.show in VIEWS)&&!(this.show==='jets'&&cur.jets.drift))return lg(cur.size*(.5/DIST+(n-.25)*cl(k/.8,.4,1.2)));return lg(cur.size*n*(this.show==='moons'||this.show==='race'?cl(k,.5,2)/* orbits seen from the side are wide and low */:Math.max(1,k)))},
  /* how far out to stand so that the labels fit beside the world */
  near(){const w=W-LX,want=Math.min(V*.46,w/2-(w>560?cur.size>2e8?185:150:104));return cl(lg(cur.size/2*V/want),cur.L-.25,cur.L+.05)},
  /* opening and closing, before each frame */
  step(dt){if(!this.e)return;const f=(v,on)=>calm?+on:cl(v+(on?dt:-dt)/(on?1300:600)),here=this.e===cur,t=f(this.t,here&&this.cutting),a=f(this.air,here&&this.show==='gases');if(t!==this.t||a!==this.air)dirty=true;this.t=t;this.air=a;
    for(const k in this.mix){const m=f(this.mix[k],here&&this.show===k);if(m!==this.mix[k])dirty=true;this.mix[k]=m}MOONS.step(dt);for(const k in VIEWS)if(this.mix[k]){const v=VIEWS[k];v.t=calm?v.still||0:document.hidden?v.t:v.t+dt/1000;if(!calm)dirty=true}else VIEWS[k].t=0;this.lean();if(MAGNET.tick(dt,here&&this.show==='magnetosphere'))dirty=true;if(PATHS.tick(this.e,dt,here?this.show:null))dirty=true;if(ROCKY.tick(this.e,dt,here?this.show:null))dirty=true;if(this.e.coat){const u=this.e.coat;for(const k in this.mix)if(u[k])u[k].value=ss(this.mix[k],0,1);if(this.e.under)u.clear.value=ss(Math.max(this.mix.clear,this.e.air?Math.max(this.mix.cap,this.mix.heat):0),0,1);/* a picture over the pole is part of the ground under the haze */if(this.e.rim)this.e.rim.material.uniforms.fade.value=1-.8*u.clear.value;if(GIANT.tick(this.e,dt,here?this.show:null)||this.mix.dust&&!calm){u.time.value+=dt/1000;dirty=true}}
    if(drag)this.led=0;if(drag||!here||roam&&!fl)this.turn=this.tip=null;if(this.aim&&here&&!fl){ZT={L:this.aim===2?this.wide:this.near()};this.aim=0}
    const k0=calm?1:1-Math.exp(-dt/260);if(this.turn!==null&&!fl){const g=Math.atan2(Math.sin(this.turn-yaw),Math.cos(this.turn-yaw));yaw+=g*k0;if(Math.abs(g)<.004)this.turn=null;dirty=true}if(this.tip!==null&&!fl){const g=this.tip-tilt;tilt+=g*k0;if(Math.abs(g)<.004)this.tip=null;dirty=true}
    if(here&&!calm&&!drag&&!fl&&!roam&&!document.hidden){if(this.show==='around'){yaw+=dt*1.3e-4;dirty=true}if(this.show==='moons')this.orbits(dt)}
    if(this.open){const k=calm?1:1-Math.exp(-dt/220),F=this.show==='flow'||this.show==='vents'?1:this.show==='provinces'?.3:.6,P=this.show==='provinces'?1:.6;if(Math.abs(F-this.flow)+Math.abs(P-this.prov)>.01)dirty=true;this.flow+=(F-this.flow)*k;this.prov+=(P-this.prov)*k;if(!calm&&e_moves(this.e)){this.time+=dt/1000;dirty=true}}
    this.open=ss(t,0,1);if(!here&&(cur.mission||cur.trip))this.t=this.air=this.open=0;if(!this.open&&this.e.sliced)this.whole(this.e);if(!this.t&&!this.air&&!here&&!Object.values(this.mix).some(v=>v))this.e=null},
  /* look at a spot on the world, not its middle, when close to it */
  lean(){const e=this.e;if(e!==cur)return;if(e.model==='organ'){const P=v3();for(const k in VIEWS)if(this.mix[k]&&VIEWS[k].shift)P.addScaledVector(v3(...VIEWS[k].shift),ss(this.mix[k],0,1));e.pan=P.lengthSq()?P.multiplyScalar(e.size).applyQuaternion(e.q):null;return}const A=v3(),near=1-ss(L,lg(e.size*.7),lg(e.size*1.6));let far=0,sum=0,u=0;for(const k in VIEWS){const v=VIEWS[k],w=this.mix[k];if(!w||!v.aim)continue;A.addScaledVector(onBall(v.aim[0],v.aim[1]),w);far+=v.aim[2]*w;u+=w*(v.aim[3]?Math.max(near,ss(w,0,1)):near);sum+=w}
    if(sum)this.spot=A.normalize().multiplyScalar(far/sum);else if(!this.spot)return;if(!sum&&!near){this.spot=null;e.pan=null;return}e.pan=this.spot.clone().multiplyScalar(e.size/2*(sum?u/sum:near)).applyQuaternion(e.q)},
  /* draw a page's own scenes. what is 'draw' or 'marks' */
  scenes(what,e,p,d,a,scr,lab,pin){if(e!==this.e)return;for(const k in VIEWS){const m=this.mix[k],v=VIEWS[k];if(m&&v[what])v[what]({e,p,d,q:e.q,a:a*ss(m,0,1),k:m,t:v.t,on:this.show===k,scr,lab,pin,at:(x,y,z)=>v3(x,y,z).multiplyScalar(d).applyQuaternion(e.q).add(p)})}},
  /* how much of something on or near this world to draw: patches of real ground would cover the colours, the sea and the cut */
  shows(e){if(this.mix.crash&&e!==this.e&&!e.sky)return 1-ss(this.mix.crash,0,.5);if(e.on)return this.e&&e.body===this.e?1-ss(Math.max(this.open,...Object.values(this.mix)),0,.6):1;if(!e.equator)return 1;const P=BY[e.parent];return e===cur||fl&&fl.from===e?1:ss(L,P.L+.12,P.L+.35)*(P===this.e?1-this.mix.seasons:1)},
  /* a world that lies on its side is shown upright while it is cut open, so that the names fit beside it */
  upright(e){return e===this.e?this.open:0},
  /* moons on their way round. The nearer, the faster, as in life: the innermost takes 9 seconds */
  orbits(dt,P=cur){const M=ENT.filter(m=>m.orbit&&m.parent===P.id),r=Math.min(...M.map(m=>m.orbit[0]));for(const m of M){m.orbit[1]+=dt/9000*T*(r/m.orbit[0])**1.5;m.b=P.b.clone().add(onOrbit(m,P,m.orbit[1]).multiplyScalar(m.orbit[0]));if(m.model==='moonlet')facing(m,P);if(m.locked)keep(m,P)}dirty=true},
  /* heights, sea and dust are painted into the world's own surface, so its light and relief stay */
  coat(m,e){const H=e.heights||{},K=H.knots||[[0,-1],[255,1]],C=e.coat={heights:{value:0},sea:{value:0},dust:{value:0},clear:{value:0},winds:{value:0},cap:{value:0},storm:{value:0},scars:{value:0},field:{value:0},aurora:{value:0},rings:{value:0},jets:{value:0},spot:{value:0},time:{value:0},under:{value:null},hmap:{value:null},level:{value:e.sea??0},low:{value:K[0][1]},dusty:{value:new THREE.Color(e.dust||'#c8955f')}};
    const X=e.winds||e.cap||e.storm||e.scars||e.field||e.faint||e.rings||e.jets||e.oval?GIANT.paint(e,C):{head:'',body:''},Y=ROCKY.paint(e,C),Z=MOONS.paint(e,C);
    m.onBeforeCompile=s=>{for(const k in C)s.uniforms['q_'+k]=C[k];const n=v=>`(${Number(v).toFixed(4)})`,step=(L,f)=>L.slice(1).map((b,i)=>f(L[i],b)).join('');
      s.fragmentShader=s.fragmentShader.replace('void main() {',`uniform float q_heights,q_sea,q_dust,q_clear,q_time,q_level,q_low;uniform sampler2D q_hmap,q_under;uniform vec3 q_dusty;
float q_high(float g){float h=${n(K[0][1])};${step(K,(a,b)=>`h=mix(h,${n(b[1])},clamp((g-${n(a[0]/255)})/${n((b[0]-a[0])/255)},0.,1.));`)}return h;}
vec3 q_ramp(float h){vec3 c=vec3(${new THREE.Color(this.RAMP[0][1]).toArray().map(n)});${step(this.RAMP,(a,b)=>`c=mix(c,vec3(${new THREE.Color(b[1]).toArray().map(n)}),clamp((h-${n(a[0])})/${n(b[0]-a[0])},0.,1.));`)}return c;}
float q_h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float q_noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(q_h1(i),q_h1(i+vec3(1,0,0)),f.x),mix(q_h1(i+vec3(0,1,0)),q_h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(q_h1(i+vec3(0,0,1)),q_h1(i+vec3(1,0,1)),f.x),mix(q_h1(i+vec3(0,1,1)),q_h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
${X.head}${Y.head}${Z.head}void main() {float q_wet=0.,q_fog=0.;vec3 q_hot=vec3(0.);`).replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
 if(q_clear>0.){float la=(vMapUv.y-.5)*3.14159,lo=vMapUv.x*6.28318,n=.6*q_noise(vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo))*5.);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(q_under,vMapUv).rgb,smoothstep(n,n+.4,q_clear));}
 if(q_heights+q_sea>0.){vec4 q=texture2D(q_hmap,vMapUv);float h=q_high(q.r);diffuseColor.rgb=mix(diffuseColor.rgb,q_ramp(h/${n(H.scale||1)}),q_heights*.94);
  float up=mix(q_low,q_level,q_sea),d=up-h;q_wet=smoothstep(-40.,40.,d)*smoothstep(.8,.9,q.a)*smoothstep(0.,.05,q_sea);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.12,.36,.46),vec3(.015,.08,.2),smoothstep(0.,2200.,d)),q_wet*.96);}
 if(q_dust>0.){float la=(vMapUv.y-.5)*3.14159,lo=vMapUv.x*6.28318;vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));float t=q_time*.06;p+=.22*vec3(q_noise(p*3.+t),q_noise(p*3.+7.-t),q_noise(p*3.+13.+t));
  float n=q_noise(p*2.6+t*.5)*.55+q_noise(p*6.-t)*.28+q_noise(p*15.+t)*.17;q_fog=smoothstep(1.-q_dust*1.05,1.3-q_dust*1.05,n+.14)*.93;diffuseColor.rgb=mix(diffuseColor.rgb,q_dusty*(.72+.56*n),q_fog);}
${X.body}${Y.body}${Z.body}#endif`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=q_hot;`).replace('#include <normal_fragment_maps>',`vec3 q_flat=normal;
#include <normal_fragment_maps>
normal=normalize(mix(normal,q_flat,max(q_wet,q_fog)));`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.34,q_wet);`)};if(self.GPU_ON)GPU.coat(m);GIANT.load(e,C);
    if(e.under)new THREE.TextureLoader().load('img/'+e.under,t=>{t.anisotropy=8;C.under.value=t;redraw()});
    if(H.img)new THREE.TextureLoader().load('img/'+H.img,t=>{t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;C.hmap.value=t;redraw()})},
  /* near a page about real ground there are no clouds in the way. A place with bare: 1 shows the other map of its world as well */
  bare(e){if(e===this.e||!e.coat)return;const c=e.coat.clear.value=cur.body===e&&(cur.bare||cur.model==='land'&&e.air)?1-ss(L,cur.L+.5,cur.L+1):0;if(e.rim)e.rim.material.uniforms.fade.value=1-.8*c},
  whole(e){for(const[m]of MODEL(e).userData.m)m.clippingPlanes=null;e.sliced=0;dirty=true},
  /* clip the slice out of the world's own model. p and d are its place and size in the view */
  cut(e,p,d){if(e!==this.e||!this.open)return;const M=MODEL(e).userData.m.map(m=>m[0]);
    if(!this.C&&e.slice){this.C=onBall(0,e.slice[0]);this.K=v3(0,1,0)}
    if(!this.C){const inv=e.q.clone().invert(),k=UP.clone().applyQuaternion(cam.quaternion),c=cam.position.clone().sub(p).normalize().applyAxisAngle(k,.26);k.addScaledVector(c,-k.dot(c)).normalize();this.C=c.applyQuaternion(inv);this.K=k.applyQuaternion(inv)}
    const C=this.C.clone().applyQuaternion(e.q),K=this.K.clone().applyQuaternion(e.q),S=K.clone().cross(C),w=Math.max(.002,(e.slice?e.slice[1]*rad:this.WIDE)*this.open);
    this.sides=[1,-1].map(k=>({D:C.clone().multiplyScalar(Math.cos(w)).addScaledVector(S,k*Math.sin(w)),n:C.clone().multiplyScalar(-Math.sin(w)).addScaledVector(S,k*Math.cos(w)),K}));
    const P=this.sides.map(s=>new THREE.Plane(s.n.clone(),-s.n.dot(p)));for(const m of M){m.clippingPlanes=P;m.clipIntersection=true}e.sliced=1},
  /* the two cut faces, and the innermost layer left whole */
  fill(e,p,d,a){if(e!==this.e||!this.open)return;const I=e.inside,R0=I[I.length-1][1],F=e.faces||(e.faces=this.build(I,R0,e)),U=F.u;U.h.value=I.map(s=>this.lit(e,s[0])?1:1-.2*this.open);U.t.value=this.time;U.f.value=this.flow;U.v.value=this.prov;
    /* the two faces catch the light differently, so the slice reads as a hollow */
    this.sides.forEach((s,i)=>{U.lit.value=i?e.slice?.86:.66:1.04;U.m.value=F.map[i];put(F.face,p,d,a,0,new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(s.D,s.K,s.D.clone().cross(s.K))))});put(F.ball,p,d*I[0][1]/R0*GIANT.shape(e).y,a,0,cam.quaternion)},
  /* is this layer the one being read about? "Mantle" covers the upper and the lower one */
  lit(e,name){const s=e.sections[this.at];if(!s)return true;const w=this.show==='inside'?s.name.toLowerCase():'mantle';/* a section about the whole inside lights every layer */if(!e.inside.some(q=>q[0].toLowerCase().includes(w)))return true;return name.toLowerCase().includes(w)},
  /* where the mantle starts, in km from the centre */
  core:I=>(I[I.findIndex(s=>/mantle/i.test(s[0]))-1]||[0,0])[1],
  /* what goes on inside the mantle, painted once for each cut face. x runs outwards from the axis and y along it.
     Red: plume. Green: sinking plate. Blue: province. Alpha: how far along its path, from the core up */
  paint(e,side){const w=e.vents?512:192,h=w*2,A=new Uint8Array(w*h*4),I=e.inside,R0=I[I.length-1][1],rc=this.core(I),mine=(L,k)=>(L||[]).filter(q=>q[k]===side),PL=mine(e.plumes,0),SL=mine(e.slabs,0),PR=mine(e.provinces,2),VE=mine(e.vents,0),wet=(I.find(q=>/ocean/i.test(q[0]))||I[0])[1],bed=I[0][1],deg=rad,sm=(a,b,x)=>ss(x,a,b);
    const slab=([,from,to,deep],z)=>{const u=cl(z/deep);return from+(to-from)*(1-(1-u)**2.4)};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=(x+.5)/w*R0,Y=((y+.5)/h*2-1)*R0,r=Math.hypot(X,Y),la=Math.atan2(Y,X)/deg,z=R0-r,t=cl((r-rc)/(R0-rc)),km=r*deg;let p=0,s=0,v=0;
      for(const[,a,b]of PL){const c=a+(b-a)*sm(.1,1,t)+3.2*Math.sin(t*7+a)*t*(1-t)*2,hw=z>1000?340+230*(1-sm(0,.16,t)):110+230*sm(520,1000,z)+260*(1-sm(60,230,z));p=Math.max(p,1-sm(.45,1.1,Math.abs(la-c)*km/hw))}
      for(const q of SL){const d=(slab(q,z+40)-slab(q,Math.max(0,z-40)))/80*km,hw=60+150*sm(600,1100,z)+260*sm(R0-rc-450,R0-rc,z),k=Math.abs(la-slab(q,z))*km/Math.hypot(1,d)/hw,back=(q[1]-la)*Math.sign(q[2]-q[1]);s=Math.max(s,(1-sm(.6,1.15,k))*(1-sm(q[3]-250,q[3]+60,z)),back>-1&&back<26?(1-sm(85,125,z))*(1-sm(16,26,back)):0)}
      for(const[,,,lo,hi,H]of PR){const u=(la-lo)/(hi-lo);if(u>0&&u<1){const top=H*Math.sin(Math.PI*u)**.42*(.88+.12*Math.sin(u*11+H));v=Math.max(v,cl(.5+(top-(r-rc))/110))}}
      /* warm water spreads out as it rises from the sea floor, and stops under the ice */
      let up=t;if(VE.length&&r>bed-2&&r<wet){up=cl((r-bed)/(wet-bed));for(const[,a]of VE)p=Math.max(p,(1-sm(.35,1.1,Math.abs(la-a-1.2*Math.sin(up*6+a))*km/(wet-bed)/(.07+.2*up*up+.5*sm(.86,1,up))))*(1-.45*up))}
      const k=(y*w+x)*4;A[k]=p*255;A[k+1]=s*255;A[k+2]=v*255;A[k+3]=up*255}
    const T1=new THREE.DataTexture(A,w,h,THREE.RGBAFormat);T1.minFilter=T1.magFilter=THREE.LinearFilter;T1.generateMipmaps=false;T1.needsUpdate=true;return T1},
  build(I,R0,e){const N=I.length,u={a:{value:1},lit:{value:1},h:{value:I.map(()=>1)},m:{value:null},rc:{value:this.core(I)/R0},t:{value:0},f:{value:0},v:{value:0},r:{value:I.map(s=>s[1]/R0)},c:{value:I.map(s=>new THREE.Color(s[2]))}},
      face=new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,extensions:{derivatives:true},vertexShader:'varying vec2 q;void main(){q=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`precision highp float;uniform float a,lit,t,f,v,rc,r[${N}],h[${N}];uniform vec3 c[${N}];uniform sampler2D m;varying vec2 q;
void main(){float x=length(q),e=fwidth(x)+1e-5,lo=0.;vec3 o=c[0];for(int i=0;i<${N};i++){float k=clamp((r[i]-x)/max(r[i]-lo,1e-4),0.,1.);vec3 s=c[i]*(.74+.36*k)*h[i];o=i==0?s:mix(o,s,smoothstep(-e,e,x-lo));lo=r[i];}
 vec4 M=texture2D(m,vec2(q.x,q.y*.5+.5));M.rgb*=smoothstep(-e,e,x-rc);float up=.5+.5*sin((M.a*2.5-t*.22)*6.2832),dn=.5+.5*sin((M.a*3.+t*.22)*6.2832);
 o=mix(o,vec3(.43,.17,.5)*(.85+.3*v),smoothstep(.3,.7,M.b)*(.35+.65*v));o=mix(o,mix(vec3(.93,.42,.16),vec3(1.,.76,.34),M.r*(.55+.45*up)),M.r*f);o=mix(o,mix(vec3(.2,.42,.62),vec3(.42,.66,.86),dn*.6),M.g*f);
 gl_FragColor=vec4(o*lit,a);}`}),
      ball=new THREE.ShaderMaterial({uniforms:u,transparent:true,vertexShader:'varying vec3 n;void main(){n=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;uniform float a,h[${N}];uniform vec3 c[${N}];varying vec3 n;
void main(){float l=dot(normalize(n),normalize(vec3(-.45,.5,.75)));gl_FragColor=vec4(c[0]*(.72+.34*l)*h[0],a);}`});
    return{u,map:['east','west'].map(s=>this.paint(e,s)),face:wrap(G=>mesh(G,new THREE.CircleGeometry(.5,128,-Math.PI/2,Math.PI),face).scale.copy(GIANT.shape(e))),ball:wrap(G=>mesh(G,new THREE.SphereGeometry(.5,64,40),ball))}},
  /* names of the layers beside the world, and the height of the air */
  marks(rel,s,scr,pin,lab,faces){const e=this.e;if(!e||e!==cur||fl)return;const p=rel(e),d=e.size*s;if(this.show==='magnetosphere'&&this.mix.magnetosphere>.6)MAGNET.marks(e,p,d,lab,scr);ROCKY.marks(e,p,d,scr);
    if(e.model!=='organ')this.scenes('marks',e,p,d,1,scr,lab,pin);
    if(this.pins&&!roam)for(const[t,la,lo,id]of this.pins){const n=onBall(la,lo).applyQuaternion(e.q),q=p.clone().addScaledVector(onBall(la,lo).multiply(GIANT.shape(e)).applyQuaternion(e.q),d*.502);if(faces(q,n)&&pin(q,4.5,'#ffd84a'))lab(t,q,17,9e4,BY[id]||ENT.find(x=>x.on&&x.on[0]===e.id&&x.name===t)||0,'#ffe48a')}
    GIANT.marks(e,p,d,this.show,lab,faces);PATHS.marks(e,p,d,this.show,scr,lab);MOONS.marks(e,p,d,scr,lab,faces);const o=scr(p),R1=d/2*V*o.k;if(!o.ok||R1<50||R1>V)return;const font=(w,z)=>{g.font=`${w} ${z}px Archivo,system-ui,sans-serif`},say=(t,x,y,c)=>{g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#04070dcc';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};g.save();g.textBaseline='middle';
    if(this.air){/* a sphere's outline sits a little outside its radius when seen from close by */const D=p.distanceTo(cam.position),rim=r=>r*V*DIST/Math.sqrt(D*D-r*r),a=rim(d/2),b=rim(d/2*(1+1e5/(e.size/2)));if(b-a>1){const h=g.createRadialGradient(o.x,o.y,a-1,o.x,o.y,b);h.addColorStop(0,'#bfe4ffee');h.addColorStop(1,'#7cc4ff55');g.globalAlpha=ss(this.air,0,1);g.strokeStyle=h;g.lineWidth=b-a;g.beginPath();g.arc(o.x,o.y,(a+b)/2,0,T);g.stroke();g.strokeStyle='#d6eeff';g.lineWidth=1;g.beginPath();g.arc(o.x,o.y,b,0,T);g.stroke();
      const q=-.62,x=o.x+Math.cos(q)*b,y=o.y+Math.sin(q)*b;g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y-10);g.stroke();font(600,14);g.textAlign='left';say('100 km up',x+18,y-12,'#fff')}}
    if(this.open>.6&&this.sides){const v=cam.position.clone().sub(p),X=v3(1,0,0).applyQuaternion(cam.quaternion),f=this.sides.filter(q=>q.n.dot(v)<-.12*v.length()).sort((a,b)=>Math.abs(b.D.dot(X))-Math.abs(a.D.dot(X)))[0];
      if(this.show==='flow'||this.show==='provinces'){this.name(e,p,d,scr,o,R1,say,font,v,X);g.restore();return}
      if(f){const I=e.inside,n=I.length,R0=I[n-1][1],side=f.D.dot(X)<0?-1:1,x=o.x+side*(R1*1.06+10),roomy=W-LX>560;let y0=-1e9;g.globalAlpha=ss(this.open,.6,1);g.textAlign=side>0?'left':'right';
        for(let i=n;i--;){const lo=i?I[i-1][1]:0,hi=I[i][1],up=(n>1?-.3+1.35*i/(n-1):0),r=(i?(lo+hi)/2:hi*.55)/R0/2*d,q=scr(p.clone().addScaledVector(f.D,r*Math.cos(up)).addScaledVector(f.K,r*Math.sin(up))),y=Math.max(q.y,y0+(roomy?40:25)),on=e.sections[this.at]&&this.lit(e,I[i][0]);y0=y;
          g.strokeStyle='#ffffffcc';g.lineWidth=1.2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(x-side*6,y);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(q.x,q.y,2.6,0,T);g.fill();
          font(600,14);{const w=I[i][0].split(' '),two=w.length>1&&!roomy&&g.measureText(I[i][0]).width>(W-LX)/2-R1*1.06-14;if(two){say(w[0],x,y-8,on?'#ffd84a':'#fff');say(w.slice(1).join(' '),x,y+8,on?'#ffd84a':'#fff')}else say(I[i][0],x,y,on?'#ffd84a':'#fff')}if(roomy){const km=v=>(Math.round(v/10)*10).toLocaleString('en');font(400,13);say(i===n-1?`Top ${km(R0-lo)} km`:i?`${km(R0-hi)} to ${km(R0-lo)} km`:`Below ${km(R0-hi)} km`,x,y+17,'#ffffffd0')}}}}
    g.restore()},
  /* names of the things in the mantle, on the side where each one is */
  name(e,p,d,scr,o,R1,say,font,v,X){const I=e.inside,R0=I[I.length-1][1],roomy=W-LX>560,room=(W-LX)/2-R1*1.06-14,L=[],rc=this.core(I),at=(t,small,side,la,r)=>L.push({t,small,s:this.sides[side==='east'?0:1],la,r});
    if(this.show==='provinces')for(const[t,small,side,a,b,h]of e.provinces||[])at(t,small,side,(a+b)/2,rc+h*.5);
    else{const P=(e.plumes||[])[0],S=(e.slabs||[]).find(q=>!P||q[0]!==P[0]);if(P){at('Hot spot','Volcanoes above a plume',P[0],P[2],R0*.985);at('Plume','Hot rock rising',P[0],P[1]+(P[2]-P[1])*.35,rc+(R0-rc)*.42)}if(S)at('Sinking plate','Cold rock from the surface',S[0],S[1]+(S[2]-S[1])*.93,R0-S[3]*.6)}
    g.globalAlpha=ss(this.open,.6,1);const last={};L.sort((a,b)=>b.la*b.r-a.la*a.r);
    for(const q of L){if(q.s.n.dot(v)>-.05*v.length())continue;const side=q.s.D.dot(X)<0?-1:1,a=q.la*rad,z=scr(p.clone().addScaledVector(q.s.D,q.r/R0/2*d*Math.cos(a)).addScaledVector(q.s.K,q.r/R0/2*d*Math.sin(a))),x=o.x+side*(R1*1.06+10);font(600,14);const w=q.t.split(' '),n=w.length>1&&g.measureText(q.t).width>room?[w.slice(0,-1).join(' '),w[w.length-1]]:[q.t],y=Math.max(z.y,(last[side]??-1e9)+(roomy?42:28));last[side]=y+(n.length-1)*16;
      g.strokeStyle='#ffffffcc';g.lineWidth=1.2;g.beginPath();g.moveTo(z.x,z.y);g.lineTo(x-side*6,y);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(z.x,z.y,2.6,0,T);g.fill();g.textAlign=side>0?'left':'right';n.forEach((s,i)=>say(s,x,y+i*16,'#ffd84a'));
      if(roomy&&q.small){font(400,13);const b=q.small.split(' ');let line='',k=0;for(const c of[...b,null]){if(c===null||g.measureText(line+' '+c).width>room){say(line,x,y+17+16*k++,'#ffffffd0');line=c}else line=line?line+' '+c:c}last[side]=y+16*(k-1)}}}};
/* does anything move inside this world? */
const e_moves=e=>!!(e.plumes||e.slabs||e.vents);
